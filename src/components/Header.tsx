import Link from "next/link";
import { paperGroups } from "@/content/papers";
import { courses, site } from "@/content/site";
import { getDictionary } from "@/lib/dictionary";
import { href, type Locale } from "@/lib/i18n";
import { Icon } from "./icons";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu, type NavItem, NavLinks } from "./Navigation";
import { LogoMark } from "./ui";

export function Header({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const items: NavItem[] = [
    { href: href(lang), label: t.nav.home },
    {
      href: href(lang, "/courses"),
      label: t.nav.courses,
      children: [
        ...courses.map((c) => ({
          href: href(lang, `/courses/${c.slug}`),
          label: c.name[lang],
          children: (c.details ?? []).map((d) => ({ href: `${href(lang, `/courses/${c.slug}`)}#${d.id}`, label: shortName(d.name[lang]) })),
        })),
        { href: href(lang, "/courses"), label: t.cta.allCourses },
      ],
    },
    {
      href: href(lang, "/question-papers"),
      label: t.nav.questionPapers,
      children: [
        ...paperGroups.map((g) => ({
          href: `${href(lang, "/question-papers")}#${g.course.slug}`,
          label: g.course.name[lang],
          children: g.exams.map((e) => ({ href: href(lang, `/question-papers/${e.id}`), label: shortName(e.detail.name[lang]) })),
        })),
        { href: href(lang, "/question-papers"), label: t.nav.allPapers },
      ],
    },
    { href: href(lang, "/results"), label: t.nav.results },
    { href: href(lang, "/contact"), label: t.nav.contact },
    { href: href(lang, "/about"), label: t.nav.about },
  ];
  const cta = { href: href(lang, "/enroll"), label: t.nav.enroll };
  // Tamil labels are longer, so the full desktop nav needs a wider screen and tighter spacing.
  const bp =
    lang === "ta"
      ? { show: "2xl:flex", showInline: "2xl:inline-flex", hide: "2xl:hidden", link: "px-2 text-[13px]" }
      : { show: "xl:flex gap-1", showInline: "xl:inline-flex", hide: "xl:hidden", link: "px-3 text-sm" };

  return (
    <header className="sticky top-0 z-40">
      <div className="bg-ink-950 text-[13px] text-white/75">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-2">
          <p className="hidden items-center gap-2 sm:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-gold-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gold-400" />
            </span>
            <span className="font-medium text-gold-200">
              {t.home.heroTag} 2026
            </span>
          </p>
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end sm:gap-5">
            <a href={`tel:${site.contact.phoneHref}`} className="flex items-center gap-1.5 whitespace-nowrap transition hover:text-white">
              <Icon name="phone" className="h-3.5 w-3.5" />
              {site.contact.phone}
            </a>
            <a href={`mailto:${site.contact.email}`} className="hidden items-center gap-1.5 transition hover:text-white md:flex">
              <Icon name="mail" className="h-3.5 w-3.5" />
              {site.contact.email}
            </a>
            <Link
              href="/login"
              prefetch={false}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/10 px-3 py-1 font-semibold text-white transition hover:bg-white/20"
            >
              <Icon name="user" className="h-3.5 w-3.5 text-gold-300" />
              {t.nav.login}
            </Link>
          </div>
        </div>
      </div>
      <div className="border-b border-sand-200/80 bg-paper/85 backdrop-blur-xl">
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3.5">
          <Link href={href(lang)} className="flex min-w-0 items-center gap-3">
            <LogoMark className="h-10 w-10 shrink-0 sm:h-11 sm:w-11" />
            <span className="min-w-0 leading-tight">
              <span className="block font-display text-base font-semibold leading-tight text-ink-900 sm:text-xl 2xl:whitespace-nowrap [html[lang=ta]_&]:sm:text-lg">{site.name[lang]}</span>
              <span className="hidden text-[11px] sm:block font-medium uppercase tracking-[0.2em] text-ink-400 [html[lang=ta]_&]:tracking-normal">
                {t.home.location}
              </span>
            </span>
          </Link>
          <nav className={`hidden items-center ${bp.show}`} aria-label="Main">
            <NavLinks items={items} linkClassName={bp.link} />
          </nav>
          <div className="flex shrink-0 items-center gap-2.5">
            <LanguageSwitcher current={lang} />
            <Link
              href={cta.href}
              className={`group hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-800 ${bp.showInline}`}
            >
              {cta.label}
              <Icon name="arrowRight" className="h-4 w-4 text-gold-300 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <MobileMenu items={items} menuLabel={t.nav.menu} cta={cta} className={bp.hide} />
          </div>
        </div>
      </div>
    </header>
  );
}

/** "SSC CGL — Combined Graduate Level" → "SSC CGL" (keeps menus compact). */
function shortName(name: string) {
  return name.split(" — ")[0];
}
