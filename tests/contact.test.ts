// Contact form backend (build plan §10.6, §14): validation, honeypot, rate limit, forwarding.
import { describe, expect, test, vi } from "vitest";
import { handleContact } from "@/lib/contact/handle";
import { createRateLimiter } from "@/lib/contact/rateLimit";

const good = {
  name: "Ali Raza",
  reply: "0300 1234567",
  message: "The Galileo layout from my office does not convert.",
  website: "",
};
const ok = () => vi.fn(async () => new Response("{}", { status: 200 }));
const deps = (over: Partial<Parameters<typeof handleContact>[2]> = {}) => ({
  endpoint: "https://forms.example/hook",
  token: "secret-token",
  allow: () => true,
  fetch: ok() as unknown as typeof fetch,
  ...over,
});

describe("handleContact", () => {
  test("valid message is forwarded once, with the token and no honeypot field", async () => {
    const f = ok();
    const r = await handleContact(good, "1.1.1.1", deps({ fetch: f as unknown as typeof fetch }));
    expect(r).toMatchObject({ status: 200, body: { ok: true } });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://forms.example/hook");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer secret-token");
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ name: "Ali Raza", reply: "0300 1234567" });
    expect(body).not.toHaveProperty("website");
  });
  test("email replies are accepted too", async () => {
    expect((await handleContact({ ...good, reply: "agent@example.pk" }, "ip", deps())).status).toBe(200);
  });
  test("invalid input returns 400 with field errors and sends nothing", async () => {
    const f = ok();
    const r = await handleContact(
      { name: "A", reply: "hello", message: "short" },
      "ip",
      deps({ fetch: f as unknown as typeof fetch }),
    );
    expect(r.status).toBe(400);
    expect(Object.keys(r.body.fieldErrors ?? {})).toEqual(expect.arrayContaining(["name", "reply", "message"]));
    expect(f).not.toHaveBeenCalled();
  });
  test("honeypot filled: looks like success to the bot, nothing is sent", async () => {
    const f = ok();
    const r = await handleContact(
      { ...good, website: "http://spam.example" },
      "ip",
      deps({ fetch: f as unknown as typeof fetch }),
    );
    expect(r.status).toBe(200);
    expect(f).not.toHaveBeenCalled();
  });
  test("rate limited before anything else", async () => {
    const r = await handleContact(good, "ip", deps({ allow: () => false }));
    expect(r.status).toBe(429);
  });
  test("no endpoint configured: honest 503 pointing to phone and WhatsApp", async () => {
    const r = await handleContact(good, "ip", deps({ endpoint: undefined }));
    expect(r.status).toBe(503);
    expect(r.body.message).toMatch(/WhatsApp/);
  });
  test("endpoint failure: 502, no crash", async () => {
    const r = await handleContact(
      good,
      "ip",
      deps({ fetch: (async () => new Response("", { status: 500 })) as unknown as typeof fetch }),
    );
    expect(r.status).toBe(502);
    const thrown = await handleContact(
      good,
      "ip",
      deps({
        fetch: (async () => {
          throw new Error("down");
        }) as unknown as typeof fetch,
      }),
    );
    expect(thrown.status).toBe(502);
  });
});

describe("createRateLimiter", () => {
  test("allows N per window per key, then blocks until the window passes", () => {
    const l = createRateLimiter(2, 1000);
    expect([l.allow("a", 0), l.allow("a", 10), l.allow("a", 20)]).toEqual([true, true, false]);
    expect(l.allow("b", 20)).toBe(true);
    expect(l.allow("a", 1011)).toBe(true);
  });
});
