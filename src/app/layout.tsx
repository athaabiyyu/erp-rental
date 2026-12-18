import type { Metadata } from "next";
import { Instrument_Sans, Spline_Sans_Mono, Wix_Madefor_Display } from "next/font/google";
import "./globals.css";

const displayFont = Wix_Madefor_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
});
const sansFont = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});
const monoFont = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "ERP Rental, Travel & Tour",
  description: "Aplikasi internal untuk booking, penagihan, biaya, kas, dan armada.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable} font-sans`}>{children}</body>
    </html>
  );
}
