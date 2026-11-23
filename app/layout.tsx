import type { Metadata } from "next";
import { Lato, Roboto } from "next/font/google";
import "./globals.css";
import { SessionProvider } from "next-auth/react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";

// Brand faces (Amala brand guidelines v2.5.1): Roboto for headings, Lato for body. next/font
// self-hosts the files at build time, so no request goes to Google from a reader's device.
// Roboto has no 600 weight; `font-semibold` headings resolve to the 700 file.
const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-roboto",
});
const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-lato",
});

export const metadata: Metadata = {
  title: { default: "Amala Curriculum", template: "%s - Amala Curriculum" },
  description:
    "A design tool with the curriculum built in - understand, navigate, and design transformative learning.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${roboto.variable} ${lato.variable}`}>
      <body className="flex min-h-screen flex-col bg-paper font-body text-dark-navy antialiased">
        <SessionProvider>
          <SiteHeader />
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </SessionProvider>
      </body>
    </html>
  );
}
