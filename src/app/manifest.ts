import type { MetadataRoute } from "next";
import { site } from "@/content/site";

// Lets students "install" the portal on their phone's home screen (no separate app).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/student",
    name: site.name.en,
    short_name: site.name.en.split(" ")[0],
    description: "Classes, tests and study materials for students.",
    start_url: "/student",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fbf8f2",
    theme_color: "#082429",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
