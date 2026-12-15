import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Unbounded, Inter, IBM_Plex_Sans_Arabic } from "next/font/google";

const display = Unbounded({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["300", "400", "500", "600"], variable: "--font-ar", display: "swap" });

export const metadata: Metadata = {
  title: "Hadaya Liwa | هدايا ليوا",
  description: "Corporate gift boxes from Al Dhafra producers, filled together as a cooperative.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${arabic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
