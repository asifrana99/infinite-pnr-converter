import { z } from "@/lib/zod";

export const MAX_LOGO_BYTES = 200 * 1024;
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

export const agencyProfileSchema = z.object({
  name: z.string().trim().max(80, "Keep the name under 80 characters."),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^[+\d\s()-]*$/, "Use digits, spaces and + ( ) - only."),
  website: z
    .string()
    .trim()
    .max(100)
    .regex(/^$|^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i, "Enter a web address, e.g. example.com.pk"),
  note: z.string().max(500, "Keep the note under 500 characters."),
  /** Stored only in this browser. PNG/JPEG/WebP data URL (PDF-compatible). */
  logoDataUrl: z
    .string()
    .max(Math.ceil(MAX_LOGO_BYTES * 1.4))
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/)
    .optional(),
  remember: z.boolean(),
});
export type AgencyProfile = z.infer<typeof agencyProfileSchema>;

export const DEFAULT_AGENCY: AgencyProfile = {
  name: process.env.NEXT_PUBLIC_AGENCY_NAME || "Infinite Journey",
  phone: process.env.NEXT_PUBLIC_AGENCY_PHONE || "03111 147 247",
  website: process.env.NEXT_PUBLIC_AGENCY_WEBSITE || "infinitejourney.com.pk",
  note: "",
  logoDataUrl: undefined,
  remember: true,
};

/** Stored value -> profile; anything invalid falls back to the default profile. */
export function parseAgencyProfile(raw: unknown): AgencyProfile {
  const r = agencyProfileSchema.safeParse(raw);
  return r.success ? r.data : DEFAULT_AGENCY;
}

/** "https://www.example.com/" -> "www.example.com" for display. */
export const displayWebsite = (w: string) => w.replace(/^https?:\/\//i, "").replace(/\/$/, "");
