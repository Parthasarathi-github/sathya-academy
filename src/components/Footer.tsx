import Link from "next/link";
import type { ReactNode } from "react";
import { policies } from "@/content/policies";
import { courses, site } from "@/content/site";
import { getDictionary } from "@/lib/dictionary";
import { href, type Locale } from "@/lib/i18n";
import { Icon } from "./icons";
import { ArrowIcon, LogoMark, buttonClass } from "./ui";

export function Footer({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const socials = Object.entries(site.social).filter(([, url]) => url);

  return (
    <footer className="relative mt-auto overflow-hidden bg-ink-950 text-white/70">
      <div className="bg-grid-light mask-fade-b absolute inset-0" aria-hidden />
      <div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-brand-500/15 blur-3xl" aria-hidden />

      {/* Closing call to action */}
      <div className="relative mx-auto max-w-6xl px-5 pt-14 sm:pt-20">
        <div className="flex flex-col items-start justify-between gap-8 border-b border-white/10 pb-10 sm:pb-14 lg:flex-row lg:items-end">
          <h2 className="max-w-2xl font-display text-3xl font-semibold leading-tight text-white sm:text-5xl">
            {t.home.heroTitle.a}
            <span className="italic text-gold-300">{t.home.heroTitle.highlight}</span>
            {t.home.heroTitle.b}
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link href={`${href(lang)}#demo`} className={buttonClass("gold")}>
              {t.cta.bookDemo}
              <ArrowIcon />
            </Link>
            <a href={`tel:${site.contact.phoneHref}`} className={buttonClass("outlineLight")}>
              <Icon name="phone" className="h-4 w-4" />
              {t.cta.callUs}
            </a>
          </div>
        </div>
      </div>

      <div className="relative mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-5 py-12 sm:gap-10 sm:py-14 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div className="col-span-2 sm:col-span-1">
          <div className="flex items-center gap-3">
            <LogoMark className="h-11 w-11 [&_rect]:fill-white/10" />
            <p className="font-display text-xl font-semibold text-white">{site.name[lang]}</p>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">{site.tagline[lang]}</p>
          {socials.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2 text-xs">
              {socials.map(([name, url]) => (
                <li key={name}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-white/15 px-3 py-1.5 capitalize transition hover:border-gold-300 hover:text-gold-300"
                  >
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <FooterList
          title={t.footer.quickLinks}
          links={[
            { href: href(lang, "/about"), label: t.nav.about },
            { href: href(lang, "/courses"), label: t.nav.courses },
            { href: href(lang, "/question-papers"), label: t.nav.questionPapers },
            { href: href(lang, "/results"), label: t.nav.results },
            { href: href(lang, "/enroll"), label: t.nav.enroll },
            { href: href(lang, "/contact"), label: t.nav.contact },
          ]}
        />
        <FooterList title={t.footer.courses} links={courses.map((c) => ({ href: href(lang, `/courses/${c.slug}`), label: c.name[lang] }))} />
        <div className="col-span-2 sm:col-span-1">
          <FooterTitle>{t.footer.contact}</FooterTitle>
          <address className="mt-5 space-y-3.5 text-sm not-italic">
            <p className="flex gap-3">
              <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
              {site.contact.address[lang]}
            </p>
            <a href={`tel:${site.contact.phoneHref}`} className="flex gap-3 transition hover:text-white">
              <Icon name="phone" className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
              {site.contact.phone}
            </a>
            <a href={`mailto:${site.contact.email}`} className="flex gap-3 break-all transition hover:text-white">
              <Icon name="mail" className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
              {site.contact.email}
            </a>
            <p className="flex gap-3">
              <Icon name="clock" className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
              {site.contact.hours[lang]}
            </p>
          </address>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {site.name[lang]}. {t.footer.rights}
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {policies.map((p) => (
              <li key={p.slug}>
                <Link href={href(lang, `/policies/${p.slug}`)} className="transition hover:text-white">
                  {p.title[lang]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p
        aria-hidden
        className="pointer-events-none relative -mb-[0.22em] select-none whitespace-nowrap text-center font-display text-[17vw] font-semibold leading-none tracking-tight text-white/[0.04] lg:text-[13rem]"
      >
        {site.shortName}
      </p>
    </footer>
  );
}

function FooterTitle({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white [html[lang=ta]_&]:tracking-normal">{children}</p>;
}

function FooterList({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <FooterTitle>{title}</FooterTitle>
      <ul className="mt-5 space-y-3 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="transition hover:text-gold-300">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
