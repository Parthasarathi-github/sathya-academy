import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EnrollForm, EnrollFormFromQuery } from "@/components/forms/EnrollForm";
import { Icon } from "@/components/icons";
import { PageHeader, Section, buttonClass, courseOptions } from "@/components/ui";
import { site } from "@/content/site";
import { getDictionary } from "@/lib/dictionary";
import { hasLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/enroll">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).enroll.title, alternates: { canonical: `/${lang}/enroll` } } : {};
}

export default async function EnrollPage({ params }: PageProps<"/[lang]/enroll">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const formProps = {
    lang,
    t: { form: t.form },
    courseOptions: courseOptions(lang),
  };
  const { contact } = site;

  return (
    <>
      <PageHeader eyebrow={t.home.heroTag} title={t.enroll.title} subtitle={t.enroll.subtitle} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
          <div className="rounded-[1.75rem] border border-sand-200 bg-white p-6 shadow-lift sm:p-10">
            <Suspense fallback={<EnrollForm {...formProps} />}>
              <EnrollFormFromQuery {...formProps} />
            </Suspense>
          </div>
          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[1.75rem] border border-sand-200 bg-white p-7 shadow-soft">
              <h2 className="font-display text-xl font-semibold text-ink-900">{t.enroll.stepsTitle}</h2>
              <ol className="relative mt-6 space-y-5 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-sand-300">
                {t.enroll.steps.map((s, i) => (
                  <li key={s} className="relative flex gap-4 text-sm text-ink-700">
                    <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink-900 font-display text-sm font-semibold text-gold-300 ring-4 ring-white">
                      {i + 1}
                    </span>
                    <span className="pt-1.5">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="relative overflow-hidden rounded-[1.75rem] bg-ink-900 p-7 text-white shadow-lift">
              <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-gold-400/20 blur-3xl" aria-hidden />
              <h2 className="relative font-display text-xl font-semibold">{t.enroll.talkTitle}</h2>
              <p className="relative mt-2 text-sm text-white/65">{t.enroll.talkText}</p>
              <a href={`tel:${contact.phoneHref}`} className={buttonClass("gold", "relative mt-6 w-full")}>
                <Icon name="phone" className="h-4 w-4" />
                {contact.phone}
              </a>
              <a
                href={`https://wa.me/${contact.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass("outlineLight", "relative mt-3 w-full")}
              >
                {t.cta.whatsapp}
                <Icon name="arrowUpRight" className="h-4 w-4" />
              </a>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
