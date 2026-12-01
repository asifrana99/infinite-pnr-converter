import { z } from "@/lib/zod";

/** Contact form. `website` is a honeypot: hidden from people, filled in by bots. */
export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(80, "Keep the name under 80 characters."),
  reply: z
    .string()
    .trim()
    .min(5, "Enter a phone number or email so we can reply.")
    .max(120)
    .refine(
      (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^[+\d][\d\s()-]{6,}$/.test(v),
      "Enter a valid phone number or email address.",
    ),
  message: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters.")
    .max(2000, "Keep the message under 2,000 characters."),
  website: z.string().max(200).optional().default(""),
});
export type ContactInput = z.infer<typeof contactSchema>;
