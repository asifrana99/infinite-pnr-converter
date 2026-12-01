import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Infinite Journey PNR Converter", locale: "en_PK" },
  twitter: { card: "summary_large_image" },
  title: "PNR Converter for Travel Agents – Infinite Journey",
  description:
    "Free PNR converter: turn Amadeus, Sabre, Galileo and Worldspan itinerary lines into a clear flight itinerary with local times and durations. Runs in your browser; nothing is uploaded.",
};

export const viewport: Viewport = { themeColor: "#0b1f3a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 print:hidden rounded-md bg-white px-3 py-2 text-sm font-medium text-navy focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-3 focus:ring-brand/40"
        >
          Skip to the converter
        </a>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
