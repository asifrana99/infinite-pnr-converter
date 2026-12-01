/** Home page FAQ, also emitted as FAQPage structured data. Original copy. */
export const FAQ: { q: string; a: string }[] = [
  {
    q: "Is my PNR sent to a server?",
    a: "No. The converter runs in your browser tab. The PNR text is not uploaded, logged or saved. Only your agency branding and display choices are remembered, and only on your device.",
  },
  {
    q: "Which GDS formats does it read?",
    a: "Amadeus and Sabre itinerary displays have basic support. Galileo/Travelport and Worldspan are experimental. If a layout has no GDS-specific markers, the flights are still read but the GDS is shown as not identified rather than guessed.",
  },
  {
    q: "Is this connected to the airline or GDS?",
    a: "No. It only reads the text you paste. It cannot check seat availability, ticket status or schedule changes. Always confirm details with the airline or the issuing agency.",
  },
  {
    q: "Why is a year shown when my PNR has none?",
    a: "GDS screens print dates without a year. The tool uses the next date that has not passed yet, and later flights never go back in time.",
  },
  {
    q: "Why is an arrival date marked as assumed?",
    a: "When a flight line does not print the arrival day (such as +1), the tool assumes the same day and moves it forward only if the flight would otherwise land before it took off. Use Edit on the flight to confirm or correct it.",
  },
  {
    q: "How are flight durations worked out?",
    a: "Each local time is converted to an exact moment using the airport's time zone, including daylight-saving changes, and the duration is the difference between the two moments.",
  },
  {
    q: "Can I send the itinerary as a PDF on WhatsApp?",
    a: "Download the PDF, then attach it in WhatsApp. The Share via WhatsApp button sends the itinerary as a text message, because a share link cannot carry files.",
  },
];
