import { jsonLd } from "@/lib/site";

/**
 * Structured data. Built only from our own dataset and escaped ("<" -> <), which is the
 * pattern Next.js documents for JSON-LD; no user input reaches it.
 */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
