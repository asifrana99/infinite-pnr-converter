import { contactSchema } from "./schema";

export interface ContactDeps {
  /** Where messages are forwarded (form service or webhook), from CONTACT_FORM_ENDPOINT. */
  endpoint?: string;
  /** Optional bearer token for the endpoint, from CONTACT_FORM_TOKEN. Never sent to the browser. */
  token?: string;
  allow: (key: string) => boolean;
  fetch: typeof fetch;
}

export interface ContactResult {
  status: number;
  body: { ok: boolean; message: string; fieldErrors?: Record<string, string[]> };
}

/** Pure request logic for POST /api/contact (unit-tested without a server). */
export async function handleContact(raw: unknown, ip: string, deps: ContactDeps): Promise<ContactResult> {
  if (!deps.allow(ip))
    return { status: 429, body: { ok: false, message: "Too many messages. Please try again later or call us." } };
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success)
    return {
      status: 400,
      body: { ok: false, message: "Please check the form.", fieldErrors: parsed.error.flatten().fieldErrors },
    };
  // Honeypot filled: pretend success, send nothing.
  if (parsed.data.website) return { status: 200, body: { ok: true, message: "Thank you. We will reply soon." } };
  if (!deps.endpoint)
    return {
      status: 503,
      body: { ok: false, message: "The contact form is not set up yet. Please call or message us on WhatsApp." },
    };
  try {
    const res = await deps.fetch(deps.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(deps.token ? { Authorization: `Bearer ${deps.token}` } : {}),
      },
      body: JSON.stringify({
        name: parsed.data.name,
        reply: parsed.data.reply,
        message: parsed.data.message,
        source: "Infinite Journey PNR Converter contact form",
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`endpoint ${res.status}`);
    return { status: 200, body: { ok: true, message: "Thank you. We will reply soon." } };
  } catch {
    return {
      status: 502,
      body: { ok: false, message: "Your message could not be sent. Please call or message us on WhatsApp." },
    };
  }
}
