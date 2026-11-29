"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";
import { helpFor } from "@/content/help";

/** "How this page works" box at the top of every portal page. Text lives in src/content/help.ts. */
export function PageHelp() {
  const pathname = usePathname();
  const h = helpFor(pathname);
  if (!h) return null;
  const guide = pathname.startsWith("/admin") ? "/admin/guide" : "/student/guide";
  return (
    <details className="group mb-6 rounded-2xl border border-brand-100 bg-brand-50/50 text-sm print:hidden">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 font-semibold text-brand-700 [&::-webkit-details-marker]:hidden">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-600 text-[11px] font-bold text-white">?</span>
        How this page works
        <span className="ml-auto text-xs font-medium text-brand-700/70 group-open:hidden">Show</span>
        <span className="ml-auto hidden text-xs font-medium text-brand-700/70 group-open:inline">Hide</span>
      </summary>
      <div className="space-y-4 border-t border-brand-100 px-4 pb-4 pt-3 text-ink-700">
        <p>
          <b className="text-ink-900">{h.title}:</b> {h.purpose}
        </p>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">What you can do</p>
          <ul className="mt-1.5 space-y-1">
            {h.can.map((c) => (
              <li key={c} className="flex gap-2">
                <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>
        {h.links && h.links.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Linked pages</p>
            <ul className="mt-1.5 space-y-1">
              {h.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="font-semibold text-brand-700 hover:underline">
                    {l.label} →
                  </Link>{" "}
                  <span className="text-ink-500">{l.why}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {h.tip && (
          <p className="rounded-xl bg-gold-50 px-3 py-2 text-ink-700">
            <b className="text-gold-600">Tip:</b> {h.tip}
          </p>
        )}
        {!pathname.endsWith("/guide") && (
          <Link href={guide} className="inline-block text-xs font-semibold text-ink-500 hover:text-ink-900">
            See how all pages work together →
          </Link>
        )}
      </div>
    </details>
  );
}
