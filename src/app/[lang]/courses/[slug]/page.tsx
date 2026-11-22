import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { Icon, type IconName } from "@/components/icons";
import { ArrowIcon, PageHeader, Section, buttonClass, courseOptions, reveal } from "@/components/ui";
import { courses, getCourse, site } from "@/content/site";
import { getDictionary } from "@/lib/dictionary";
import { hasLocale, href, type Bi, type Locale } from "@/lib/i18n";

export function generateStaticParams() {
  return courses.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/courses/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const course = getCourse(slug);
  if (!hasLocale(lang) || !course) return {};
  return {
    title: `${course.name[lang]} Online Coaching`,
    description: course.summary[lang],
    alternates: { canonical: `/${lang}/courses/${slug}` },
  };
}

function Block({ title, icon, items, lang, index }: { title: string; icon: IconName; items: Bi[]; lang: Locale; index: number }) {
  return (
    <section {...reveal(index * 60)} className="rounded-[1.75rem] border border-sand-200 bg-white p-7 shadow-soft sm:p-8">
      <h2 className="flex items-center gap-3 font-display text-xl font-semibold text-ink-900">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
          <Icon name={icon} className="h-5 w-5" />
        </span>
        {title}
      </h2>
      <ul className="mt-5 space-y-3">
        {items.map((i) => (
          <li key={i.en} className="flex gap-3 text-ink-700">
            <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-gold-500" />
            <span>{i[lang]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function CoursePage({ params }: PageProps<"/[lang]/courses/[slug]">) {
  const { lang, slug } = await params;
  const course = getCourse(slug);
  if (!hasLocale(lang) || !course) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <PageHeader eyebrow={t.home.eyebrow.courses} title={course.name[lang]} subtitle={course.summary[lang]}>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <span className="mr-2 grid h-12 w-12 place-items-center rounded-2xl bg-gold-400 text-ink-950">
            <Icon name={course.icon} className="h-6 w-6" />
          </span>
          {course.exams.map((e) => (
            <span key={e} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-white/85">
              {e}
            </span>
          ))}
        </div>
      </PageHeader>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <p {...reveal()} className="font-display text-xl leading-relaxed text-ink-800 sm:text-2xl">
              {course.description[lang]}
            </p>
            <Block title={t.course.eligibility} icon="users" items={course.eligibility} lang={lang} index={0} />
            <Block title={t.course.pattern} icon="clipboard" items={course.pattern} lang={lang} index={1} />
            <Block title={t.course.syllabus} icon="book" items={course.syllabus} lang={lang} index={2} />
            <Block title={t.course.features} icon="award" items={course.features} lang={lang} index={3} />
            <p className="flex items-start gap-2 text-xs text-ink-400">
              <Icon name="newspaper" className="h-4 w-4 shrink-0" />
              {t.course.verifyNote}
            </p>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            <div className="relative overflow-hidden rounded-[1.75rem] bg-ink-900 p-7 text-white shadow-lift">
              <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gold-400/20 blur-3xl" aria-hidden />
              <p className="relative flex items-center gap-2 font-display text-3xl font-semibold text-gold-300">
                <Icon name="wallet" className="h-7 w-7" />
                {t.course.affordable}
              </p>
              <p className="relative mt-2 text-sm leading-relaxed text-white/65">{t.course.affordableText}</p>
              <div className="relative mt-6 border-t border-white/10 pt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-white/50 [html[lang=ta]_&]:tracking-normal">{t.course.included}</p>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {t.home.appFeatures.map((f) => (
                    <li key={f} className="flex gap-2.5">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
              <Link href={`${href(lang, "/enroll")}?course=${course.slug}`} className={buttonClass("gold", "relative mt-7 w-full")}>
                {t.cta.enrollNow}
                <ArrowIcon />
              </Link>
              <a href={`tel:${site.contact.phoneHref}`} className={buttonClass("outlineLight", "relative mt-3 w-full")}>
                <Icon name="phone" className="h-4 w-4" />
                {t.cta.callUs}
              </a>
            </div>
            <div className="rounded-[1.75rem] border border-sand-200 bg-white p-7 shadow-soft">
              <h2 className="mb-2 font-display text-xl font-semibold text-ink-900">{t.cta.bookDemo}</h2>
              <EnquiryForm lang={lang} t={{ form: t.form }} courseOptions={courseOptions(lang)} defaultCourse={course.slug} />
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
