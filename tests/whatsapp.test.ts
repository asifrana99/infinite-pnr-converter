// WhatsApp message (build plan §11) and share links.
import { describe, expect, test } from "vitest";
import { convert } from "@/lib/pnr/engine";
import { DEFAULT_DISPLAY_OPTIONS } from "@/lib/display/options";
import { DEFAULT_AGENCY } from "@/lib/agency/profile";
import { normalizeWhatsAppNumber, whatsappMessage, whatsappUrl } from "@/lib/format/whatsapp";
import { EIGHT_FLIGHTS, EIGHT_SEGMENTS } from "./fixtures/eight-segments";

const NOW = new Date("2026-11-06T00:00:00Z");
const EK = "1.ALI/MUHAMMAD MR\n1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EK 003 K 12OCT 1 DXBLHR HK1  1520 1935";

describe("whatsappMessage", () => {
  test("matches the plan's §11 format exactly", () => {
    const it = convert(EK, { now: NOW }).itinerary;
    expect(whatsappMessage(it, DEFAULT_DISPLAY_OPTIONS, DEFAULT_AGENCY)).toBe(
      [
        "✈️ *INFINITE JOURNEY*",
        "*FLIGHT ITINERARY*",
        "",
        "Passenger: Muhammad Ali",
        "",
        "Lahore → Dubai",
        "Airline: Emirates",
        "Flight: EK 621",
        "Departure: 12 Oct 2027, 09:00",
        "Arrival: 12 Oct 2027, 11:00",
        "Duration: 3h 00m",
        "",
        "Dubai → London",
        "Airline: Emirates",
        "Flight: EK 003",
        "Departure: 12 Oct 2027, 15:20",
        "Arrival: 12 Oct 2027, 19:35",
        "Duration: 7h 15m",
        "",
        "For bookings and assistance:",
        "03111 147 247",
        "infinitejourney.com.pk",
      ].join("\n"),
    );
  });
  test("never claims a PDF is attached", () => {
    const m = whatsappMessage(convert(EIGHT_SEGMENTS, { now: NOW }).itinerary, DEFAULT_DISPLAY_OPTIONS, DEFAULT_AGENCY);
    expect(m.toLowerCase()).not.toMatch(/attach|pdf/);
  });
  test("8 segments, 5 passengers, journeys, +1 arrival, booking reference", () => {
    const m = whatsappMessage(convert(EIGHT_SEGMENTS, { now: NOW }).itinerary, DEFAULT_DISPLAY_OPTIONS, DEFAULT_AGENCY);
    for (const f of EIGHT_FLIGHTS) expect(m).toContain(`Flight: ${f}`);
    expect(m).toContain(
      "Passengers: Muhammadabdullahibrahim Abdulrahmanalhashimi, Fatimazahra Abdulrahmanalhashimi, Maryam Abdulrahmanalhashimi (infant), Ayesha Khan (child), Ahmed Raza",
    );
    expect(m).toContain("Booking reference: 8SEGPX");
    expect(m).toContain("*Journey 1*");
    expect(m).toContain(
      "New York → Doha\nAirline: Qatar Airways\nFlight: QR 702\nDeparture: 20 Mar 2027, 21:50\nArrival: 21 Mar 2027, 18:05",
    );
  });
  test("assumed arrival, masked names, 12-hour clock, client note, empty contact", () => {
    const it = convert("1.ALI/MUHAMMAD MR\n1  EK 623 K 12OCT 1 LHEDXB HK1  2330 0230", { now: NOW }).itinerary;
    const m = whatsappMessage(
      it,
      { ...DEFAULT_DISPLAY_OPTIONS, maskNames: true, clock12h: true },
      { ...DEFAULT_AGENCY, phone: "", website: "", note: "Reach 3 hours early & carry your passport." },
    );
    expect(m).toContain("Passenger: M***** A**");
    expect(m).toContain("Departure: 12 Oct 2027, 11:30 PM");
    expect(m).toContain("Arrival: 13 Oct 2027, 2:30 AM (date assumed, please confirm)");
    expect(m).toContain("Note: Reach 3 hours early & carry your passport.");
    expect(m).not.toContain("For bookings and assistance");
  });
  test("airport change is flagged", () => {
    const it = convert("1  EK 621 K 12OCT 1 LHEDXB HK1  0900 1100\n2  EY 011 K 12OCT 1 AUHLHR HK1  1520 1935", {
      now: NOW,
    }).itinerary;
    expect(whatsappMessage(it, DEFAULT_DISPLAY_OPTIONS, DEFAULT_AGENCY)).toContain(
      "⚠️ Change of airport: arrive DXB, next flight departs AUH",
    );
  });
});

describe("whatsappUrl", () => {
  test("encodes emoji, &, newlines and round-trips", () => {
    const msg = "✈️ *A & B*\nLine 2 → ok?#";
    const url = whatsappUrl(msg);
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(url).not.toMatch(/[\n &#]/);
    expect(decodeURIComponent(url.split("?text=")[1])).toBe(msg);
    expect(whatsappUrl("hi", "923111147247")).toBe("https://wa.me/923111147247?text=hi");
  });
  test("client numbers: local Pakistani, +, 00, rejects junk", () => {
    expect(normalizeWhatsAppNumber("0311 1147247")).toBe("923111147247");
    expect(normalizeWhatsAppNumber("+92 311 114-7247")).toBe("923111147247");
    expect(normalizeWhatsAppNumber("00971 50 123 4567")).toBe("971501234567");
    expect(normalizeWhatsAppNumber("12345")).toBeNull();
    expect(normalizeWhatsAppNumber("call me")).toBeNull();
    expect(normalizeWhatsAppNumber("")).toBeNull();
  });
});
