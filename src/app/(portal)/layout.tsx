import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/app/fonts";
import { site } from "@/content/site";
import "../globals.css";

export const viewport: Viewport = { themeColor: "#082429" };

export const metadata: Metadata = {
  title: { default: `Portal | ${site.name.en}`, template: `%s | ${site.name.en}` },
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: site.name.en.split(" ")[0], statusBarStyle: "default" },
};

export default function PortalRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-screen bg-paper font-sans text-ink-800 antialiased">{children}</body>
    </html>
  );
}
