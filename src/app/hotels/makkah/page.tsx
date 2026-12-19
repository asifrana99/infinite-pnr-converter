import type { Metadata } from "next";
import { hotelsOpenGraph } from "@/lib/site";
import { HotelCityPage } from "@/components/hotels/HotelCityPage";

export const metadata: Metadata = {
  title: "Makkah Hotels Near Haram by Star Category – Infinite Journey",
  description:
    "Find Makkah hotels for Umrah groups by category, distance from Masjid al-Haram, and walking or shuttle access. Every distance shows its source.",
  alternates: { canonical: "/hotels/makkah" },
  openGraph: hotelsOpenGraph("/hotels/makkah"),
};

export default function MakkahHotelsPage() {
  return <HotelCityPage city="makkah" />;
}
