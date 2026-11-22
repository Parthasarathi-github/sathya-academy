import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Avatar, PageHeader, Section, SectionHeading, reveal } from "@/components/ui";
import { about, faculty, site } from "@/content/site";
import { getDictionary } from "@/lib/dictionary";
import { hasLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).about.title, alternates: { canonical: `/${lang}/about` } } : {};
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <PageHeader eyebrow={site.name[lang]} title={t.about.title} subtitle={site.tagline[lang]} />

      <Section>
        <div className="grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:items-start">
          <p {...reveal()} className="font-display text-2xl leading-relaxed text-ink-800 sm:text-[1.75rem]">
            {about.intro[lang]}
          </p>
          <dl className="grid grid-cols-2 gap-4">
            {site.stats.map((s, i) => (
              <div key={s.label.en} {...reveal(i * 80)} className="rounded-[1.5rem] border border-sand-200 bg-white p-6 shadow-soft">
                <dd className="font-display text-4xl font-semibold text-ink-900">
                  {s.value.replace("+", "")}
                  <span className="text-gold-500">+</span>
                </dd>
                <dt className="mt-1 text-sm text-ink-500">{s.label[lang]}</dt>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-2">
          {[
            { icon: "target" as const, title: t.about.mission, text: about.mission[lang], dark: true },
            { icon: "sparkle" as const, title: t.about.vision, text: about.vision[lang], dark: false },
          ].map((b, i) => (
            <article
              key={b.title}
              {...reveal(i * 100)}
              className={`relative overflow-hidden rounded-[1.75rem] p-9 ${b.dark ? "bg-ink-900 text-white" : "border border-sand-200 bg-gold-50"}`}
            >
              {b.dark && <div className="bg-grid-light absolute inset-0 opacity-50" aria-hidden />}
              <span className={`relative grid h-12 w-12 place-items-center rounded-xl ${b.dark ? "bg-white/10 text-gold-300" : "bg-gold-400 text-ink-950"}`}>
                <Icon name={b.icon} className="h-6 w-6" />
              </span>
              <h2 className={`relative mt-6 font-display text-2xl font-semibold ${b.dark ? "" : "text-ink-900"}`}>{b.title}</h2>
              <p className={`relative mt-3 leading-relaxed ${b.dark ? "text-white/70" : "text-ink-600"}`}>{b.text}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section className="bg-white">
        <SectionHeading title={t.about.facultyTitle} align="center" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {faculty.map((f, i) => (
            <article
              key={f.name}
              {...reveal(i * 80)}
              className="group rounded-[1.75rem] border border-sand-200 bg-paper p-7 text-center transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-lift"
            >
              <div className="flex justify-center">
                <Avatar name={f.name} size="lg" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-ink-900">{f.name}</h3>
              <p className="mt-1 text-sm font-medium text-brand-700">{f.subject[lang]}</p>
              <p className="mt-3 inline-block rounded-full bg-white px-3 py-1 text-xs text-ink-500 ring-1 ring-sand-200">{f.experience[lang]}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHeading title={t.about.facilitiesTitle} align="center" />
        <ul className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2">
          {about.facilities.map((f, i) => (
            <li key={f.en} {...reveal(i * 60)} className="flex items-center gap-4 rounded-2xl border border-sand-200 bg-white p-5 shadow-soft">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-900 text-gold-300">
                <Icon name="check" className="h-4 w-4" />
              </span>
              <span className="text-ink-800">{f[lang]}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
