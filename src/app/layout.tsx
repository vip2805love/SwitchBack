import type { Metadata } from "next";
import { Geist, IBM_Plex_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import "./globals.css";

// Geist for the UI, IBM Plex Mono for booking IDs. next/font self-hosts both.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Switchback — Booking workspace",
  description:
    "Luca's booking workspace for six cycling tours: overview, bookings manager and new-booking flow.",
};

// @modal renders intercepted detail/new-booking routes as drawers over
// the current page. On a hard load it falls back to default.tsx (null).
export default function RootLayout({
  children,
  modal,
}: {
  children: ReactNode;
  modal: ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${plexMono.variable} min-h-screen bg-page font-sans`}>
        <SiteHeader />
        {children}
        {modal}
      </body>
    </html>
  );
}
