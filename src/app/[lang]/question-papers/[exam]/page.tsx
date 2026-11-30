import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { Icon, type IconName } from "@/components/icons";
import { LockedButton } from "@/components/LockedButton";
import { PageHeader, Section, courseOptions, reveal } from "@/components/ui";
import { paperTotal } from "@/content/exams";
import { getPaperExam, paperExams } from "@/content/papers";
import { getDictionary } from "@/lib/dictionary";
import { hasLocale, href } from "@/lib/i18n";

export function generateStaticParams() {
  return paperExams.map((e) => ({ exam: e.id }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/question-papers/[exam]">): Promise<Metadata> {
  const { lang, exam: id } = await params;
  const exam = getPaperExam(id);
  if (!hasLocale(lang) || !exam) return {};
  const p = getDictionary(lang).papers;
  return {
    title: `${exam.detail.name[lang]} — ${p.resources.previous.title}`,
    description: p.subtitle,
    alternates: { canonical: `/${lang}/question-papers/${id}` },
  };
}

const resourceIcons: IconName[] = ["file", "book", "clipboard", "download"];

export default async function ExamPapersPage({ params }: PageProps<"/[lang]/question-papers/[exam]">) {
  const { lang, exam: id } = await params;
  const exam = getPaperExam(id);
  if (!hasLocale(lang) || !exam) notFound();
  const t = getDictionary(lang);
  const p = t.papers;
  const { detail, course } = exam;
  const lock = { title: p.lockTitle, text: p.lockText, enroll: p.lockEnroll, login: p.lockLogin, close: p.close };
  const enrollHref = href(lang, `/enroll?course=${course.slug}`);
  const siblings = paperExams.filter((e) => e.course.slug === course.slug && e.id !== id);
  const unitLabel = { marks: t.course.marks, questions: t.course.questions, qm: t.course.queMarks };

  return (
    <>
      <PageHeader eyebrow={`${p.eyebrow} · ${course.name[lang]}`} title={detail.name[lang]} subtitle={p.subtitle}>
        <nav aria-label="Breadcrumb" className="mt-8 flex flex-wrap items-center gap-2 text-sm text-white/60">
          <Link href={href(lang, "/question-papers")} className="hover:text-gold-300">
            {t.nav.questionPapers}
          </Link>
          <span aria-hidden>/</span>
          <Link href={`${href(lang, "/question-papers")}#${course.slug}`} className="hover:text-gold-300">
            {course.name[lang]}
          </Link>
        </nav>
      </PageHeader>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="space-y-12">
            {/* Resources — visible to all, unlocked after enrolling */}
            <div className="grid gap-5 sm:grid-cols-2">
              {Object.values(p.resources).map((r, i) => (
                <article key={r.title} {...reveal(i * 70)} className="flex flex-col rounded-[1.75rem] border border-sand-200 bg-white p-6 shadow-soft">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                      <Icon name={resourceIcons[i]} className="h-5 w-5" />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-2.5 py-1 text-[11px] font-semibold text-gold-600">
                      <Icon name="lock" className="h-3 w-3" />
                      {p.studentsOnly}
                    </span>
                  </div>
                  <h2 className="mt-5 font-display text-xl font-semibold text-ink-900">{r.title}</h2>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-500">{r.text}</p>
                  <LockedButton
                    enrollHref={enrollHref}
                    t={lock}
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-800"
                  >
                    {p.view}
                    <Icon name="arrowRight" className="h-4 w-4 text-gold-300" />
                  </LockedButton>
                </article>
              ))}
            </div>

            {/* Public exam pattern */}
            {detail.papers.length > 0 && (
              <section {...reveal()}>
                <h2 className="font-display text-2xl font-semibold text-ink-900">{p.pattern}</h2>
                {detail.qualification && (
                  <p className="mt-2 flex items-center gap-2 text-sm text-ink-600">
                    <Icon name="graduation" className="h-4 w-4 text-gold-500" />
                    {t.course.qualification}: <span className="font-semibold text-ink-900">{detail.qualification[lang]}</span>
                  </p>
                )}
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {detail.papers.map((paper) => {
                    const total = paperTotal(paper);
                    return (
                      <div key={paper.title.en} className="overflow-hidden rounded-xl border border-sand-200 bg-white text-sm">
                        <p className="bg-ink-900 px-4 py-2 font-semibold text-gold-300">{paper.title[lang]}</p>
                        <table className="w-full text-left">
                          <thead className="bg-sand-100 text-xs uppercase text-ink-500 [html[lang=ta]_&]:normal-case">
                            <tr>
                              <th className="px-4 py-2 font-semibold">{t.course.subject}</th>
                              <th className="px-4 py-2 text-right font-semibold">{unitLabel[paper.unit]}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {paper.rows.map(([topic, value]) => (
                              <tr key={topic.en} className="border-t border-sand-100">
                                <td className="px-4 py-2">{topic[lang]}</td>
                                <td className="px-4 py-2 text-right tabular-nums">{value}</td>
                              </tr>
                            ))}
                            {total && paper.rows.length > 1 && (
                              <tr className="border-t border-sand-200 font-semibold text-ink-900">
                                <td className="px-4 py-2">{t.course.total}</td>
                                <td className="px-4 py-2 text-right tabular-nums">{total}</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    );
                  })}
                </div>
                <Link href={href(lang, `/courses/${course.slug}`)} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
                  {p.courseDetails}
                  <Icon name="arrowRight" className="h-4 w-4" />
                </Link>
              </section>
            )}

            {siblings.length > 0 && (
              <section {...reveal()}>
                <h2 className="font-display text-2xl font-semibold text-ink-900">{p.otherExams}</h2>
                <ul className="mt-5 flex flex-wrap gap-2.5">
                  {siblings.map((s) => (
                    <li key={s.id}>
                      <Link
                        href={href(lang, `/question-papers/${s.id}`)}
                        className="inline-flex items-center gap-2 rounded-full border border-sand-200 bg-white px-4 py-2 text-sm font-medium text-ink-800 shadow-soft transition hover:border-brand-300 hover:text-brand-700"
                      >
                        <Icon name="file" className="h-4 w-4 text-gold-500" />
                        {s.detail.name[lang]}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-32 lg:self-start">
            <div className="overflow-hidden rounded-[1.75rem] border border-sand-200 bg-white shadow-lift">
              <div className="bg-ink-900 px-6 py-5 text-white">
                <h2 className="font-display text-xl font-semibold">{p.formTitle}</h2>
                <p className="mt-1 text-sm text-white/65">{p.formText}</p>
              </div>
              <div className="p-6">
                <EnquiryForm lang={lang} t={{ form: t.form }} courseOptions={courseOptions(lang)} defaultCourse={course.slug} />
              </div>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
