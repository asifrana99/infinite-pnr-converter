import { handleContact } from "@/lib/contact/handle";
import { createRateLimiter } from "@/lib/contact/rateLimit";

const limiter = createRateLimiter(Number(process.env.CONTACT_RATE_LIMIT_PER_HOUR) || 5, 60 * 60 * 1000);

/** Contact form submission. Messages are forwarded, never stored or logged here. */
export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  let raw: unknown;
  try {
    if (Number(request.headers.get("content-length") ?? 0) > 10_000) throw new Error("too large");
    raw = await request.json();
  } catch {
    return Response.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  const r = await handleContact(raw, ip, {
    endpoint: process.env.CONTACT_FORM_ENDPOINT,
    token: process.env.CONTACT_FORM_TOKEN,
    allow: (k) => limiter.allow(k),
    fetch,
  });
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}
