import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowIcon, CourseCard, PageHeader, Section, buttonClass } from "@/components/ui";
import { courses } from "@/content/site";
import { getDictionary } from "@/lib/dictionary";
import { hasLocale, href } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/courses">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).home.coursesTitle, alternates: { canonical: `/${lang}/courses` } } : {};
}

export default async function CoursesPage({ params }: PageProps<"/[lang]/courses">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <PageHeader eyebrow={t.home.eyebrow.courses} title={t.home.coursesTitle} subtitle={t.home.coursesSubtitle}>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link href={`${href(lang, "/")}#demo`} className={buttonClass("gold")}>
            {t.cta.bookDemo}
            <ArrowIcon />
          </Link>
          <Link href={href(lang, "/enroll")} className={buttonClass("outlineLight")}>
            {t.cta.enrollNow}
          </Link>
        </div>
      </PageHeader>
      <Section>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c, i) => (
            <CourseCard key={c.slug} course={c} lang={lang} t={t} index={i} />
          ))}
        </div>
      </Section>
    </>
  );
}
