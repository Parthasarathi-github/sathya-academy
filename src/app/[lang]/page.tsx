import Link from "next/link";
import { notFound } from "next/navigation";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { Icon } from "@/components/icons";
import {
  AchieverCard,
  ArrowIcon,
  Avatar,
  CourseCard,
  Eyebrow,
  Section,
  SectionHeading,
  TestimonialCard,
  buttonClass,
  courseOptions,
  reveal,
} from "@/components/ui";
import { achievers, courses, site, testimonials, whyChooseUs } from "@/content/site";
import { getDictionary } from "@/lib/dictionary";
import { hasLocale, href } from "@/lib/i18n";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const h = t.home;
  const exams = [...new Set(courses.flatMap((c) => c.exams))];
  const featuredAchiever = achievers[0];

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="bg-grid mask-fade-b absolute inset-0" aria-hidden />
        <div className="absolute -left-40 top-10 h-[28rem] w-[28rem] rounded-full bg-brand-200/40 blur-3xl" aria-hidden />
        <div className="absolute -right-20 top-40 h-[24rem] w-[24rem] rounded-full bg-gold-200/50 blur-3xl" aria-hidden />

        <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-5 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:pb-28 lg:pt-20">
          <div>
            <p {...reveal()} className="inline-flex items-center gap-2.5 rounded-full border border-sand-300 bg-white/80 py-1.5 pl-2 pr-4 text-xs font-semibold text-ink-700 shadow-soft backdrop-blur">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping-slow absolute inline-flex h-full w-full rounded-full bg-gold-400" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-gold-500" />
              </span>
              {h.heroTag} 2026 · {t.anytime}
            </p>

            <h1 {...reveal(80)} className="mt-7 font-display text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-ink-900 sm:text-6xl lg:text-[4.1rem] [html[lang=ta]_&]:text-[2rem] [html[lang=ta]_&]:leading-[1.3] sm:[html[lang=ta]_&]:text-5xl lg:[html[lang=ta]_&]:text-[3.2rem]">
              {h.heroTitle.a}
              <span className="relative whitespace-nowrap italic text-brand-600">
                {h.heroTitle.highlight}
                <svg viewBox="0 0 300 16" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-gold-400" aria-hidden>
                  <path d="M3 11C70 4 150 2 297 8" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </span>
              {h.heroTitle.b}
            </h1>

            <p {...reveal(160)} className="mt-7 max-w-xl text-base leading-relaxed text-ink-500 sm:text-lg">
              {site.description[lang]}
            </p>

            <div {...reveal(240)} className="mt-9 flex flex-wrap gap-3">
              <a href="#demo" className={buttonClass("gold")}>
                {t.cta.bookDemo}
                <ArrowIcon />
              </a>
              <Link href={href(lang, "/courses")} className={buttonClass("outline")}>
                {t.cta.allCourses}
              </Link>
            </div>

            <div {...reveal(320)} className="mt-10 flex items-center gap-4">
              <div className="flex -space-x-2">
                {testimonials.slice(0, 3).map((tm) => (
                  <Avatar key={tm.name} name={tm.name} size="sm" />
                ))}
                <span className="grid h-10 w-10 place-items-center rounded-full bg-gold-400 text-ink-950 ring-4 ring-white">
                  <Icon name="star" className="h-4 w-4" />
                </span>
              </div>
              <p className="text-sm leading-snug text-ink-500">
                <span className="block font-display text-lg font-semibold text-ink-900">{site.stats[1].value}</span>
                {h.trustText}
              </p>
            </div>
          </div>

          {/* Composed preview */}
          <div {...reveal(200)} className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden>
            <div className="relative overflow-hidden rounded-[2rem] bg-ink-900 p-7 text-white shadow-lift sm:p-8">
              <div className="bg-grid-light absolute inset-0 opacity-60" />
              <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-500/40 blur-3xl" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300 [html[lang=ta]_&]:tracking-normal">{h.preview.test}</span>
                  <Icon name="chart" className="h-5 w-5 text-white/50" />
                </div>
                <div className="mt-6 flex items-center gap-6">
                  <div className="relative h-32 w-32 shrink-0">
                    <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                      <circle cx="60" cy="60" r="50" fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="10" />
                      <circle cx="60" cy="60" r="50" fill="none" stroke="url(#ring)" strokeWidth="10" strokeLinecap="round" strokeDasharray="314" strokeDashoffset="44" />
                      <defs>
                        <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0" stopColor="#f7c15a" />
                          <stop offset="1" stopColor="#3fb8ad" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 grid place-items-center text-center">
                      <div>
                        <p className="font-display text-3xl font-semibold">86</p>
                        <p className="text-[10px] uppercase tracking-wider text-white/50">/ 100</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 space-y-4">
                    {[
                      { label: h.preview.score, value: 86 },
                      { label: h.preview.accuracy, value: 92 },
                    ].map((m) => (
                      <div key={m.label}>
                        <div className="flex justify-between text-xs text-white/60">
                          <span>{m.label}</span>
                          <span className="font-semibold text-white">{m.value}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-white/10">
                          <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-gold-300" style={{ width: `${m.value}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-7 flex items-end gap-1.5">
                  {[40, 55, 48, 65, 60, 78, 86].map((v, i) => (
                    <div key={i} className={`flex-1 rounded-t-md ${i === 6 ? "bg-gold-300" : "bg-white/15"}`} style={{ height: `${v * 0.7}px` }} />
                  ))}
                </div>
              </div>
            </div>

            <div className="animate-float absolute -left-4 -top-8 w-64 rounded-2xl border border-sand-200 bg-white p-4 shadow-lift sm:-left-10">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-brand-600 [html[lang=ta]_&]:tracking-normal">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-gold-400 text-ink-950">
                  <Icon name="play" className="h-2.5 w-2.5" />
                </span>
                {h.preview.watching}
              </p>
              <p className="mt-2 font-semibold text-ink-900">{h.preview.lesson}</p>
              <div className="mt-2.5 h-1 rounded-full bg-sand-200">
                <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-brand-400 to-gold-400" />
              </div>
              <p className="mt-1.5 text-xs text-ink-500">{h.preview.resume}</p>
            </div>

            {featuredAchiever && (
              <div className="animate-float absolute -bottom-8 -right-2 flex items-center gap-3 rounded-2xl border border-sand-200 bg-white p-3 pr-5 shadow-lift [animation-delay:1.5s] sm:-right-8">
                <Avatar name={featuredAchiever.name} size="sm" />
                <div>
                  <p className="text-sm font-semibold text-ink-900">{featuredAchiever.name}</p>
                  <p className="flex items-center gap-1 text-xs font-semibold text-gold-600">
                    <Icon name="check" className="h-3.5 w-3.5" />
                    {h.preview.selected} · {featuredAchiever.exam}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------- Exam marquee ---------- */}
      <div className="mask-fade-x overflow-hidden border-y border-ink-800 bg-ink-950 py-5" aria-hidden>
        <div className="animate-marquee flex w-max gap-12">
          {[...exams, ...exams].map((e, i) => (
            <span key={i} className="flex items-center gap-12 whitespace-nowrap font-display text-xl text-white/80">
              {e}
              <Icon name="sparkle" className="h-4 w-4 text-gold-400" />
            </span>
          ))}
        </div>
      </div>

      {/* ---------- Stats ---------- */}
      <section className="border-b border-sand-200 bg-white">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 px-5 lg:grid-cols-4">
          {site.stats.map((s, i) => (
            <div
              key={s.label.en}
              {...reveal(i * 80)}
              className={`flex flex-col-reverse gap-1 py-10 sm:py-12 ${i % 2 === 1 ? "pl-6 sm:pl-10" : ""} ${i > 0 ? "lg:border-l lg:border-sand-200 lg:pl-10" : ""} ${i % 2 === 1 ? "border-l border-sand-200" : ""}`}
            >
              <dt className="text-sm text-ink-500">{s.label[lang]}</dt>
              <dd className="font-display text-4xl font-semibold text-ink-900 sm:text-5xl">
                {s.value.replace("+", "")}
                <span className="text-gold-500">+</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------- Courses ---------- */}
      <Section>
        <SectionHeading
          eyebrow={h.eyebrow.courses}
          title={h.coursesTitle}
          subtitle={h.coursesSubtitle}
          action={
            <Link href={href(lang, "/courses")} className={buttonClass("outline", "self-start md:self-auto")}>
              {h.viewAll}
              <ArrowIcon />
            </Link>
          }
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c, i) => (
            <CourseCard key={c.slug} course={c} lang={lang} t={t} index={i} />
          ))}
        </div>
      </Section>

      {/* ---------- Method ---------- */}
      <section className="relative overflow-hidden bg-ink-900 py-20 text-white sm:py-28">
        <div className="bg-grid-light mask-fade-b absolute inset-0" aria-hidden />
        <div className="absolute -left-32 bottom-0 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-5">
          <SectionHeading eyebrow={h.eyebrow.method} title={h.methodTitle} subtitle={h.methodSubtitle} tone="light" />
          <ol className="grid gap-px overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {h.method.map((m, i) => (
              <li key={m.title} {...reveal(i * 100)} className="group relative bg-ink-900 p-8 transition hover:bg-ink-800">
                <span className="font-display text-5xl font-semibold italic text-gold-300/90">0{i + 1}</span>
                <h3 className="mt-8 font-display text-2xl font-semibold">{m.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/60">{m.text}</p>
                <span className="absolute inset-x-8 bottom-0 h-px origin-left scale-x-0 bg-gold-300 transition-transform duration-500 group-hover:scale-x-100" />
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Why us (bento) ---------- */}
      <Section>
        <SectionHeading eyebrow={h.eyebrow.why} title={h.whyTitle} align="center" />
        <div className="grid gap-5 md:grid-cols-3">
          {whyChooseUs.map((w, i) => {
            const big = i === 0 || i === 5;
            return (
              <article
                key={w.title.en}
                {...reveal(i * 70)}
                className={`group relative overflow-hidden rounded-[1.75rem] p-8 transition duration-300 hover:-translate-y-1 ${
                  big ? "bg-gradient-to-br from-brand-600 to-ink-800 text-white md:col-span-2" : "border border-sand-200 bg-white shadow-soft hover:shadow-lift"
                }`}
              >
                {big && <div className="bg-grid-light absolute inset-0 opacity-50" aria-hidden />}
                <span className={`relative grid h-12 w-12 place-items-center rounded-xl ${big ? "bg-white/10 text-gold-300" : "bg-brand-50 text-brand-700"}`}>
                  <Icon name={w.icon} className="h-6 w-6" />
                </span>
                <h3 className={`relative mt-6 font-display text-xl font-semibold ${big ? "sm:text-2xl" : "text-ink-900"}`}>{w.title[lang]}</h3>
                <p className={`relative mt-2 max-w-md text-sm leading-relaxed ${big ? "text-white/70" : "text-ink-500"}`}>{w.text[lang]}</p>
              </article>
            );
          })}
        </div>
      </Section>

      {/* ---------- How to join ---------- */}
      <Section className="bg-sand-100">
        <SectionHeading
          eyebrow={h.eyebrow.join}
          title={h.joinTitle}
          subtitle={h.joinSubtitle}
          action={
            <Link href={href(lang, "/enroll")} className={buttonClass("ink", "self-start md:self-auto")}>
              {t.cta.enrollNow}
              <ArrowIcon />
            </Link>
          }
        />
        <ol className="grid gap-5 md:grid-cols-3">
          {t.enroll.steps.map((s, i) => (
            <li
              key={s}
              {...reveal(i * 100)}
              className="relative overflow-hidden rounded-[1.75rem] border border-sand-200 bg-white p-7 shadow-soft"
            >
              <div className="flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink-900 text-gold-300">
                  <Icon name={(["phone", "users", "play"] as const)[i] ?? "check"} className="h-5 w-5" />
                </span>
                <span className="font-display text-4xl font-semibold italic text-sand-300">0{i + 1}</span>
              </div>
              <p className="mt-6 font-medium leading-relaxed text-ink-800">{s}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* ---------- Achievers ---------- */}
      <Section>
        <SectionHeading
          eyebrow={h.eyebrow.results}
          title={h.resultsTitle}
          action={
            <Link href={href(lang, "/results")} className={buttonClass("outline", "self-start md:self-auto")}>
              {h.viewAll}
              <ArrowIcon />
            </Link>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {achievers.slice(0, 6).map((a, i) => (
            <AchieverCard key={a.name + a.exam} name={a.name} post={a.post[lang]} exam={a.exam} year={a.year} index={i} />
          ))}
        </div>
      </Section>

      {/* ---------- Testimonials ---------- */}
      <Section className="bg-white">
        <SectionHeading eyebrow={h.eyebrow.testimonials} title={h.testimonialsTitle} align="center" />
        <div className="grid gap-6 lg:grid-cols-3">
          {testimonials.map((tm, i) => (
            <TestimonialCard key={tm.name + tm.course} name={tm.name} course={tm.course} text={tm.text[lang]} index={i} featured={i === 0} />
          ))}
        </div>
      </Section>

      {/* ---------- App ---------- */}
      <Section>
        <div className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-gold-100 via-paper to-brand-50 px-6 py-14 sm:px-14">
          <div className="bg-grid absolute inset-0 opacity-70" aria-hidden />
          <div className="relative grid items-center gap-14 lg:grid-cols-2">
            <div {...reveal()}>
              <Eyebrow>{h.eyebrow.app}</Eyebrow>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight text-ink-900 sm:text-4xl">{h.appTitle}</h2>
              <p className="mt-4 text-ink-500 sm:text-lg">{h.appText}</p>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {h.appFeatures.map((f) => (
                  <li key={f} className="flex items-center gap-3 text-sm font-medium text-ink-800">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink-900 text-gold-300">
                      <Icon name="check" className="h-3.5 w-3.5" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/login"
                prefetch={false}
                className="mt-9 inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-800"
              >
                <Icon name="user" className="h-4 w-4 text-gold-300" />
                {h.appSoon}
              </Link>
            </div>

            {/* Phone mockup */}
            <div {...reveal(150)} className="flex justify-center" aria-hidden>
              <div className="relative w-64 rotate-[4deg] rounded-[2.75rem] bg-ink-950 p-3 shadow-[0_40px_80px_-24px_rgb(4_22_26/0.55)]">
                <div className="absolute left-1/2 top-5 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-ink-950" />
                <div className="overflow-hidden rounded-[2.2rem] bg-paper">
                  <div className="bg-ink-900 px-5 pb-6 pt-12 text-white">
                    <p className="text-[11px] text-white/60">{site.shortName}</p>
                    <p className="mt-1 font-display text-lg font-semibold">{courses[0].name[lang]}</p>
                    <div className="mt-4 h-1.5 rounded-full bg-white/15">
                      <div className="h-full w-2/3 rounded-full bg-gold-300" />
                    </div>
                  </div>
                  <div className="space-y-2.5 p-4">
                    {[
                      { icon: "play" as const, label: h.appFeatures[0] },
                      { icon: "file" as const, label: h.appFeatures[1] },
                      { icon: "clipboard" as const, label: h.appFeatures[2] },
                      { icon: "chart" as const, label: h.appFeatures[3] },
                    ].map((row, i) => (
                      <div key={row.label} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-soft">
                        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${i === 0 ? "bg-gold-400 text-ink-950" : "bg-brand-50 text-brand-700"}`}>
                          <Icon name={row.icon} className="h-4 w-4" />
                        </span>
                        <span className="truncate text-xs font-medium text-ink-800">{row.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* ---------- Demo ---------- */}
      <Section id="demo" className="pt-0 sm:pt-0">
        <div className="grid overflow-hidden rounded-[2.25rem] border border-sand-200 bg-white shadow-lift lg:grid-cols-[0.9fr_1.1fr]">
          <div className="relative overflow-hidden bg-ink-900 p-8 text-white sm:p-12">
            <div className="bg-grid-light absolute inset-0 opacity-60" aria-hidden />
            <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-gold-400/20 blur-3xl" aria-hidden />
            <div className="relative">
              <Eyebrow tone="light">{h.eyebrow.demo}</Eyebrow>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight sm:text-4xl">{h.demoTitle}</h2>
              <p className="mt-4 text-white/65">{h.demoSubtitle}</p>
              <ul className="mt-8 space-y-4">
                {h.demoPoints.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-sm text-white/85">
                    <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" />
                    {p}
                  </li>
                ))}
              </ul>
              <div className="mt-10 space-y-3 border-t border-white/10 pt-8 text-sm">
                <a href={`tel:${site.contact.phoneHref}`} className="flex items-center gap-3 text-white/85 hover:text-gold-300">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10">
                    <Icon name="phone" className="h-4 w-4" />
                  </span>
                  {site.contact.phone}
                </a>
                <p className="flex items-center gap-3 text-white/85">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10">
                    <Icon name="pin" className="h-4 w-4" />
                  </span>
                  {site.contact.address[lang]}
                </p>
              </div>
            </div>
          </div>
          <div className="p-6 sm:p-12">
            <EnquiryForm lang={lang} t={{ form: t.form }} courseOptions={courseOptions(lang)} />
          </div>
        </div>
      </Section>
    </>
  );
}
