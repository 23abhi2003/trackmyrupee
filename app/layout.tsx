import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Track My Rupee — Income • Tracking • Growth",
  description: "Personal spending, income, and person-given interest tracker with auto-generated & editable interest ledger.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600;700&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Philosopher:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="font-body bg-[#061B68] min-h-screen text-foreground overflow-x-hidden"
        style={{ fontFamily: "var(--font-body)" }}
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
