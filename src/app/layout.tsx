import type { Metadata, Viewport } from "next";
import { Public_Sans } from "next/font/google";
import "./globals.css";
import { InkLens } from "@/components/InkLens";

const sans = Public_Sans({ subsets: ["latin"], variable: "--font-public-sans", display: "swap" });
const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "CampusMart: buy and sell on campus", template: "%s · CampusMart" },
  description: "Second-hand textbooks, calculators, society merch and tutoring from student sellers. Reserve online and collect on campus.",
  openGraph: { siteName: "CampusMart", type: "website", locale: "en_PK" },
};

export const viewport: Viewport = { themeColor: "#f2efe6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body><InkLens />{children}</body>
    </html>
  );
}
