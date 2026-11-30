import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { courses, type Course } from "@/content/site";
import type { Dictionary } from "@/lib/dictionary";
import { href, type Locale } from "@/lib/i18n";
import { Icon } from "./icons";

/* ---------- helpers ---------- */

/** Spread onto an element to fade it up when scrolled into view. */
export function reveal(delayMs = 0) {
  return { "data-reveal": "", style: { "--reveal-delay": `${delayMs}ms` } as CSSProperties };
}

type ButtonVariant = "gold" | "ink" | "outline" | "outlineLight";
const buttonVariants: Record<ButtonVariant, string> = {
  gold: "bg-gold-400 text-ink-950 shadow-[0_8px_24px_-8px_rgb(243_169_44/0.7)] hover:bg-gold-300",
  ink: "bg-ink-900 text-white hover:bg-ink-800",
  outline: "border border-ink-900/15 text-ink-900 hover:border-ink-900/40 hover:bg-white",
  outlineLight: "border border-white/25 text-white hover:border-white/60 hover:bg-white/5",
};

export function buttonClass(variant: ButtonVariant = "gold", extra = "") {
  return `group inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 ${buttonVariants[variant]} ${extra}`;
}

export function ArrowIcon() {
  return <Icon name="arrowRight" className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />;
}

const avatarGradients = [
  "from-brand-400 to-ink-700",
  "from-gold-300 to-gold-600",
  "from-ink-600 to-ink-900",
  "from-brand-300 to-brand-700",
];

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const sizes = { sm: "h-10 w-10 text-sm", md: "h-12 w-12 text-base", lg: "h-20 w-20 text-2xl" }[size];
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-display font-semibold text-white ring-4 ring-white ${sizes} ${avatarGradients[hash % avatarGradients.length]}`}
      aria-hidden
    >
      {initials}
    </span>
  );
}

/* ---------- brand ---------- */

export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="12" className="fill-ink-900" />
      <path d="M10 27.5c3.3-1.6 6.6-1.6 10 .6 3.4-2.2 6.7-2.2 10-.6V13c-3.3-1.6-6.6-1.6-10 .6-3.4-2.2-6.7-2.2-10-.6v14.5z" className="fill-none stroke-gold-300" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M20 13.6v14.5" className="stroke-gold-300" strokeWidth="1.8" />
      <circle cx="30" cy="9.5" r="2.2" className="fill-brand-300" />
    </svg>
  );
}

/* ---------- layout ---------- */

export function Eyebrow({ children, tone = "dark" }: { children: ReactNode; tone?: "dark" | "light" }) {
  return (
    <p
      className={`inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] [html[lang=ta]_&]:tracking-normal ${
        tone === "light" ? "text-gold-300" : "text-brand-600"
      }`}
    >
      <span className="h-px w-7 bg-current" />
      {children}
    </p>
  );
}

export function PageHeader({ eyebrow, title, subtitle, children }: { eyebrow?: string; title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-ink-900 text-white">
      <div className="bg-grid-light mask-fade-b absolute inset-0" aria-hidden />
      <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl" aria-hidden />
      <div className="absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-gold-400/15 blur-3xl" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-14 sm:pb-20 sm:pt-20">
        {eyebrow && <Eyebrow tone="light">{eyebrow}</Eyebrow>}
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">{title}</h1>
        {subtitle && <p className="mt-5 max-w-2xl text-base text-white/70 sm:text-lg">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

export function Section({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`relative scroll-mt-24 py-14 sm:py-28 ${className}`}>
      <div className="relative mx-auto max-w-6xl px-5">{children}</div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  tone = "dark",
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  tone?: "dark" | "light";
  action?: ReactNode;
}) {
  const center = align === "center";
  return (
    <div {...reveal()} className={`mb-8 flex flex-col gap-5 sm:mb-16 sm:gap-6 ${center ? "items-center text-center" : "md:flex-row md:items-end md:justify-between"}`}>
      <div className={center ? "max-w-2xl" : "max-w-2xl"}>
        {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
        <h2 className={`mt-4 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[2.75rem] ${tone === "light" ? "text-white" : "text-ink-900"}`}>
          {title}
        </h2>
        {subtitle && <p className={`mt-4 text-base sm:text-lg ${tone === "light" ? "text-white/65" : "text-ink-500"}`}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------- cards ---------- */

export function CourseCard({ course, lang, t, index = 0 }: { course: Course; lang: Locale; t: Dictionary; index?: number }) {
  return (
    <Link
      {...reveal(index * 80)}
      href={href(lang, `/courses/${course.slug}`)}
      className="group relative flex flex-col overflow-hidden rounded-[1.75rem] border border-sand-200 bg-white p-7 shadow-soft transition duration-300 hover:-translate-y-1.5 hover:border-brand-200 hover:shadow-lift"
    >
      <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-brand-50 transition-transform duration-500 group-hover:scale-[1.8]" aria-hidden />
      <div className="relative flex items-start justify-between">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-ink-900 text-gold-300 shadow-lg shadow-ink-900/20">
          <Icon name={course.icon} className="h-7 w-7" />
        </span>
        <span className="grid h-10 w-10 place-items-center rounded-full border border-sand-200 bg-white text-ink-700 transition duration-300 group-hover:rotate-45 group-hover:border-gold-400 group-hover:bg-gold-400 group-hover:text-ink-950">
          <Icon name="arrowUpRight" className="h-4 w-4" />
        </span>
      </div>
      <h3 className="relative mt-7 font-display text-2xl font-semibold text-ink-900">{course.name[lang]}</h3>
      <p className="relative mt-2 flex-1 text-sm leading-relaxed text-ink-500">{course.summary[lang]}</p>
      <ul className="relative mt-5 flex flex-wrap gap-1.5">
        {course.exams.map((e) => (
          <li key={e} className="rounded-full border border-sand-200 bg-paper px-2.5 py-1 text-xs font-medium text-ink-700">
            {e}
          </li>
        ))}
      </ul>
      <div className="relative mt-6 flex items-center justify-between border-t border-dashed border-sand-300 pt-4 text-sm">
        <span className="flex items-center gap-1.5 font-medium text-brand-700">
          <Icon name="wallet" className="h-4 w-4" />
          {t.course.affordable}
        </span>
        <span className="font-semibold text-ink-900 transition-colors group-hover:text-gold-600">{t.cta.viewCourse}</span>
      </div>
    </Link>
  );
}

export function AchieverCard({ name, post, exam, year, index = 0 }: { name: string; post: string; exam: string; year: number; index?: number }) {
  return (
    <article
      {...reveal(index * 70)}
      className="relative flex items-center gap-4 overflow-hidden rounded-[1.5rem] border border-sand-200 bg-white p-5 shadow-soft transition hover:shadow-lift"
    >
      <Avatar name={name} />
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink-900">{name}</p>
        <p className="text-sm text-brand-700">{post}</p>
        <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-2 py-0.5 text-[11px] font-semibold text-gold-600">
          <Icon name="star" className="h-3 w-3" />
          {exam} · {year}
        </p>
      </div>
    </article>
  );
}

export function TestimonialCard({ name, course, text, index = 0, featured = false }: { name: string; course: string; text: string; index?: number; featured?: boolean }) {
  return (
    <figure
      {...reveal(index * 90)}
      className={`relative flex flex-col rounded-[1.75rem] p-8 ${featured ? "bg-ink-900 text-white" : "border border-sand-200 bg-white text-ink-800 shadow-soft"}`}
    >
      <Icon name="quote" className={`h-9 w-9 ${featured ? "text-gold-300" : "text-brand-300"}`} />
      <blockquote className={`mt-5 flex-1 font-display text-lg leading-relaxed ${featured ? "text-white/90" : "text-ink-800"}`}>{text}</blockquote>
      <figcaption className="mt-7 flex items-center gap-3">
        <Avatar name={name} />
        <span>
          <span className={`block font-semibold ${featured ? "text-white" : "text-ink-900"}`}>{name}</span>
          <span className={`block text-sm ${featured ? "text-white/60" : "text-ink-500"}`}>{course}</span>
        </span>
      </figcaption>
    </figure>
  );
}

/* ---------- form option helpers ---------- */

export function courseOptions(lang: Locale) {
  return courses.map((c) => ({ value: c.slug, label: c.name[lang] }));
}
