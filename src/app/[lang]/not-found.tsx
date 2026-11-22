import Link from "next/link";
import { ArrowIcon, buttonClass } from "@/components/ui";
import { getDictionary } from "@/lib/dictionary";
import { href } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export default async function NotFound() {
  const lang = await getLocale();
  const t = getDictionary(lang);
  return (
    <section className="relative overflow-hidden">
      <div className="bg-grid mask-fade-b absolute inset-0" aria-hidden />
      <div className="relative mx-auto flex max-w-xl flex-col items-center px-5 py-28 text-center">
        <p className="font-display text-[8rem] font-semibold italic leading-none text-ink-900">
          4<span className="text-gold-400">0</span>4
        </p>
        <h1 className="mt-6 font-display text-3xl font-semibold text-ink-900">{t.notFound.title}</h1>
        <p className="mt-3 text-ink-500">{t.notFound.text}</p>
        <Link href={href(lang)} className={buttonClass("ink", "mt-10")}>
          {t.notFound.back}
          <ArrowIcon />
        </Link>
      </div>
    </section>
  );
}
