import type { Metadata } from "next";
import { hotelsOpenGraph } from "@/lib/site";
import { HotelCityPage } from "@/components/hotels/HotelCityPage";

export const metadata: Metadata = {
  title: "Madinah Hotels Near Masjid an-Nabawi by Category – Infinite Journey",
  description:
    "Find Madinah hotels for Umrah groups by category, distance from Masjid an-Nabawi, and walking or shuttle access. Every distance shows its source.",
  alternates: { canonical: "/hotels/madinah" },
  openGraph: hotelsOpenGraph("/hotels/madinah"),
};

export default function MadinahHotelsPage() {
  return <HotelCityPage city="madinah" />;
}
