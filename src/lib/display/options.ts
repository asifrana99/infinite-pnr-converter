import { z } from "@/lib/zod";

export const LAYOUTS = [
  { id: "two-lines", label: "Two lines" },
  { id: "two-lines-reordered", label: "Two lines, reordered" },
  { id: "three-lines", label: "Three lines" },
  { id: "three-lines-reordered", label: "Three lines, reordered" },
  { id: "table", label: "Table" },
] as const;
export type LayoutId = (typeof LAYOUTS)[number]["id"];
const LAYOUT_IDS = LAYOUTS.map((l) => l.id) as [LayoutId, ...LayoutId[]];

/** Every field falls back to its default on bad stored data, so old or tampered storage never breaks the page. */
export const displayOptionsSchema = z.object({
  layout: z.enum(LAYOUT_IDS).catch("two-lines"),
  view: z.enum(["formatted", "text"]).catch("formatted"),
  airlineName: z.boolean().catch(true),
  airlineLogo: z.boolean().catch(true),
  duration: z.boolean().catch(true),
  transitTime: z.boolean().catch(true),
  clock12h: z.boolean().catch(false),
  operatedBy: z.boolean().catch(true),
  aircraft: z.boolean().catch(false),
  baggage: z.boolean().catch(true),
  cabin: z.enum(["cabin", "class", "off"]).catch("cabin"),
  status: z.boolean().catch(true),
  timeZone: z.boolean().catch(false),
  maskNames: z.boolean().catch(false),
  /** Ticket numbers from FA/FB lines. */
  tickets: z.boolean().catch(true),
  /** Fare from ticket lines: off unless the agent turns it on. */
  fare: z.boolean().catch(false),
});
export type DisplayOptions = z.infer<typeof displayOptionsSchema>;
export const DEFAULT_DISPLAY_OPTIONS: DisplayOptions = displayOptionsSchema.parse({});

export function parseDisplayOptions(raw: unknown): DisplayOptions {
  return displayOptionsSchema.parse(raw && typeof raw === "object" ? raw : {});
}
