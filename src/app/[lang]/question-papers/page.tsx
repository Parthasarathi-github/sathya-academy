import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";
import { LockedButton } from "@/components/LockedButton";
import { PageHeader, Section, reveal } from "@/components/ui";
import { paperGroups } from "@/content/papers";
import { getDictionary } from "@/lib/dictionary";
import { hasLocale, href } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/question-papers">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const p = getDictionary(lang).papers;
  return { title: p.title, description: p.subtitle, alternates: { canonical: `/${lang}/question-papers` } };
}

const resourceIcons: IconName[] = ["file", "book", "clipboard", "download"];

export default async function QuestionPapersPage({ params }: PageProps<"/[lang]/question-papers">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const p = t.papers;
  const resources = Object.values(p.resources);
  const lock = { title: p.lockTitle, text: p.lockText, enroll: p.lockEnroll, login: p.lockLogin, close: p.close };

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} subtitle={p.subtitle}>
        <ul className="mt-9 flex flex-wrap gap-2.5">
          {paperGroups.map((g) => (
            <li key={g.course.slug}>
              <a
                href={`#${g.course.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:border-gold-300 hover:text-gold-300"
              >
                <Icon name={g.course.icon} className="h-4 w-4" />
                {g.course.name[lang]}
              </a>
            </li>
          ))}
        </ul>
      </PageHeader>

      <Section>
        <div className="space-y-14 sm:space-y-20">
          {paperGroups.map((g) => (
            <section key={g.course.slug} id={g.course.slug} className="scroll-mt-36">
              <div {...reveal()} className="flex flex-wrap items-end justify-between gap-4 border-b border-sand-200 pb-5">
                <div className="flex items-center gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-ink-900 text-gold-300">
                    <Icon name={g.course.icon} className="h-6 w-6" />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-ink-900 sm:text-3xl">{g.course.name[lang]}</h2>
                    <p className="text-sm text-ink-500">
                      {g.exams.length} {p.examCount}
                    </p>
                  </div>
                </div>
                <Link href={href(lang, `/courses/${g.course.slug}`)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
                  {p.courseDetails}
                  <Icon name="arrowRight" className="h-4 w-4" />
                </Link>
              </div>

              <div className="swipe mt-6 sm:grid gap-4 sm:mt-8 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
                {g.exams.map((e, i) => (
                  <article
                    key={e.id}
                    {...reveal((i % 3) * 70)}
                    className="group flex flex-col rounded-[1.75rem] border border-sand-200 bg-white p-6 shadow-soft transition hover:-translate-y-1 hover:shadow-lift"
                  >
                    <h3 className="font-display text-xl font-semibold leading-snug text-ink-900">
                      <Link href={href(lang, `/question-papers/${e.id}`)} className="hover:text-brand-700">
                        {e.detail.name[lang]}
                      </Link>
                    </h3>
                    {e.detail.qualification && (
                      <p className="mt-2 flex items-center gap-2 text-xs text-ink-500">
                        <Icon name="graduation" className="h-4 w-4 shrink-0 text-gold-500" />
                        {e.detail.qualification[lang]}
                      </p>
                    )}
                    <ul className="mt-5 flex-1 space-y-1.5">
                      {resources.map((r, k) => (
                        <li key={r.title}>
                          <LockedButton
                            enrollHref={href(lang, `/enroll?course=${g.course.slug}`)}
                            t={lock}
                            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-ink-700 transition hover:bg-sand-100 hover:text-ink-900"
                          >
                            <Icon name={resourceIcons[k]} className="h-4 w-4 shrink-0 text-brand-600" />
                            <span className="flex-1">{r.title}</span>
                            <Icon name="lock" className="h-3.5 w-3.5 text-ink-300" />
                          </LockedButton>
                        </li>
                      ))}
                    </ul>
                    <Link
                      href={href(lang, `/question-papers/${e.id}`)}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-800"
                    >
                      {p.open}
                      <Icon name="arrowRight" className="h-4 w-4 text-gold-300" />
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </Section>
    </>
  );
}
