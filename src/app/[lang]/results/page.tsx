import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AchieverCard, PageHeader, Section, SectionHeading, TestimonialCard } from "@/components/ui";
import { achievers, testimonials } from "@/content/site";
import { getDictionary } from "@/lib/dictionary";
import { hasLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/results">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).results.title, alternates: { canonical: `/${lang}/results` } } : {};
}

export default async function ResultsPage({ params }: PageProps<"/[lang]/results">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <PageHeader eyebrow={t.home.eyebrow.results} title={t.results.title} subtitle={t.results.subtitle} />
      <Section>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {achievers.map((a, i) => (
            <AchieverCard key={a.name + a.exam} name={a.name} post={a.post[lang]} exam={a.exam} year={a.year} index={i} />
          ))}
        </div>
      </Section>
      <Section className="bg-white">
        <SectionHeading eyebrow={t.home.eyebrow.testimonials} title={t.home.testimonialsTitle} align="center" />
        <div className="grid gap-6 lg:grid-cols-3">
          {testimonials.map((tm, i) => (
            <TestimonialCard key={tm.name + tm.course} name={tm.name} course={tm.course} text={tm.text[lang]} index={i} featured={i === 0} />
          ))}
        </div>
      </Section>
    </>
  );
}
