import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { fontVariables } from "@/app/fonts";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { RevealObserver } from "@/components/RevealObserver";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { site } from "@/content/site";
import { getDictionary } from "@/lib/dictionary";
import { hasLocale, locales } from "@/lib/i18n";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = { themeColor: "#082429" };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const title = `${site.name[lang]} — Online Coaching for TNPSC, SSC, RRB, Banking, Police & TET`;
  return {
    metadataBase: new URL(site.url),
    title: { default: title, template: `%s | ${site.name[lang]}` },
    description: site.description[lang],
    alternates: { canonical: `/${lang}`, languages: { en: "/en", ta: "/ta" } },
    openGraph: { type: "website", siteName: site.name[lang], title, description: site.description[lang], locale: lang === "ta" ? "ta_IN" : "en_IN" },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <html
      lang={lang}
      className={`${fontVariables} scroll-smooth`}
    >
      <body className="flex min-h-screen flex-col bg-paper font-sans text-ink-800 antialiased">
        <Header lang={lang} />
        <main className="flex-1">{children}</main>
        <Footer lang={lang} />
        <RevealObserver />
        <WhatsAppButton label={t.cta.whatsapp} message={`Hi ${site.shortName}, I would like to know about your courses.`} />
      </body>
    </html>
  );
}
