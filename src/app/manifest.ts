import type { MetadataRoute } from "next";

/**
 * PWA manifest — the same app installs on Android and iOS.
 * Screens are already responsive, so no separate mobile build exists.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ACADEMIA — your growth companion",
    short_name: "ACADEMIA",
    description:
      "AI mentor, personalised roadmap, smart planner, hackathon and internship discovery, and career readiness in one place.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4f7fa",
    theme_color: "#6689a8",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
