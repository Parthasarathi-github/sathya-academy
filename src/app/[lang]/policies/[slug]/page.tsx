import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, Section } from "@/components/ui";
import { site } from "@/content/site";
import { getPolicy, policies } from "@/content/policies";
import { hasLocale } from "@/lib/i18n";

export function generateStaticParams() {
  return policies.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/policies/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const policy = getPolicy(slug);
  return hasLocale(lang) && policy ? { title: policy.title[lang], alternates: { canonical: `/${lang}/policies/${slug}` } } : {};
}

export default async function PolicyPage({ params }: PageProps<"/[lang]/policies/[slug]">) {
  const { lang, slug } = await params;
  const policy = getPolicy(slug);
  if (!hasLocale(lang) || !policy) notFound();

  return (
    <>
      <PageHeader eyebrow={site.name[lang]} title={policy.title[lang]} />
      <Section>
        <article className="mx-auto max-w-3xl divide-y divide-sand-200 rounded-[1.75rem] border border-sand-200 bg-white px-7 shadow-soft sm:px-12">
          {policy.sections.map((s, i) => (
            <section key={s.heading.en} className="py-8">
              <h2 className="flex items-baseline gap-3 font-display text-xl font-semibold text-ink-900">
                <span className="text-sm text-gold-500">{String(i + 1).padStart(2, "0")}</span>
                {s.heading[lang]}
              </h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-ink-600">{s.body[lang]}</p>
            </section>
          ))}
        </article>
      </Section>
    </>
  );
}
