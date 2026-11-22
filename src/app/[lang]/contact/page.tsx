import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { Icon, type IconName } from "@/components/icons";
import { PageHeader, Section, courseOptions, reveal } from "@/components/ui";
import { site } from "@/content/site";
import { getDictionary } from "@/lib/dictionary";
import { hasLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).contact.title, alternates: { canonical: `/${lang}/contact` } } : {};
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const c = site.contact;

  const items: { icon: IconName; label: string; value: string; href?: string }[] = [
    { icon: "pin", label: t.contact.address, value: c.address[lang] },
    { icon: "phone", label: t.contact.phone, value: c.phone, href: `tel:${c.phoneHref}` },
    { icon: "mail", label: t.contact.email, value: c.email, href: `mailto:${c.email}` },
    { icon: "clock", label: t.contact.hours, value: c.hours[lang] },
  ];

  return (
    <>
      <PageHeader eyebrow={t.home.location} title={t.contact.title} subtitle={t.contact.subtitle} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] [&>*]:min-w-0">
          <div className="space-y-6">
            <ul className="grid gap-4 sm:grid-cols-2">
              {items.map((i, idx) => (
                <li key={i.label} {...reveal(idx * 70)} className="rounded-[1.5rem] border border-sand-200 bg-white p-6 shadow-soft">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-ink-900 text-gold-300">
                    <Icon name={i.icon} className="h-5 w-5" />
                  </span>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-ink-400 [html[lang=ta]_&]:tracking-normal">{i.label}</p>
                  {i.href ? (
                    <a href={i.href} className="mt-1 block break-words font-semibold text-ink-900 hover:text-brand-600">
                      {i.value}
                    </a>
                  ) : (
                    <p className="mt-1 font-semibold text-ink-900">{i.value}</p>
                  )}
                </li>
              ))}
            </ul>
            <a
              {...reveal(120)}
              href={`https://wa.me/${c.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-[1.75rem] bg-ink-900 p-6 text-white shadow-lift sm:gap-6 sm:p-8"
            >
              <div className="bg-grid-light absolute inset-0 opacity-50" aria-hidden />
              <div className="relative min-w-0">
                <p className="font-display text-xl font-semibold sm:text-2xl">{t.cta.whatsapp}</p>
                <p className="mt-1 text-sm text-white/60">{c.phone}</p>
              </div>
              <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#1fae5b] transition group-hover:scale-110">
                <Icon name="arrowUpRight" className="h-6 w-6" />
              </span>
            </a>
          </div>
          <div className="h-fit rounded-[1.75rem] border border-sand-200 bg-white p-7 shadow-lift sm:p-10">
            <h2 className="font-display text-2xl font-semibold text-ink-900">{t.contact.formTitle}</h2>
            <p className="mb-2 mt-2 text-sm text-ink-500">{t.home.demoSubtitle}</p>
            <EnquiryForm lang={lang} t={{ form: t.form }} courseOptions={courseOptions(lang)} showMessage />
          </div>
        </div>
      </Section>
    </>
  );
}
