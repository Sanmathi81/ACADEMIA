import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";

import "./globals.css";

/* Body copy is Inter; headings are Plus Jakarta Sans. Both are self-hosted by
   next/font at build time, so there is no third-party request at runtime. */
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "600", "700"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: {
    default: "ACADEMIA — your growth companion",
    template: "%s · ACADEMIA",
  },
  description:
    "ACADEMIA is a student growth companion: an AI mentor, a personalised roadmap, a smart planner, hackathon and internship discovery, and honest career readiness tracking.",
  applicationName: "ACADEMIA",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "ACADEMIA", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6689a8",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
