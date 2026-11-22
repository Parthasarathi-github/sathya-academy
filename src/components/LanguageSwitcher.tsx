"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type Locale } from "@/lib/i18n";

const short: Record<Locale, string> = { en: "EN", ta: "தமிழ்" };

export function LanguageSwitcher({ current }: { current: Locale }) {
  const pathname = usePathname() ?? `/${current}`;
  const rest = pathname.replace(/^\/[^/]+/, "");

  return (
    <div className="flex items-center rounded-full border border-sand-200 bg-white p-1 text-xs font-semibold" role="group" aria-label="Language">
      {locales.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest}`}
          hrefLang={l}
          lang={l}
          aria-current={l === current ? "true" : undefined}
          className={`rounded-full px-3 py-1.5 transition ${l === current ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-900"}`}
        >
          {short[l]}
        </Link>
      ))}
    </div>
  );
}
