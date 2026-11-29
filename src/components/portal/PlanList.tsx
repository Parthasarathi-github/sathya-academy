import Link from "next/link";
import type { ReactNode } from "react";
import { formatDay } from "@/components/portal/admin-ui";
import type { PlanItem } from "@/lib/plan";

const STATUS = {
  NOW: { label: "This week", className: "bg-gold-400 text-ink-950" },
  NEXT: { label: "Upcoming", className: "bg-brand-50 text-brand-700" },
  DONE: { label: "Done", className: "bg-sand-100 text-ink-500" },
} as const;

const range = (a: Date, b: Date) => (a.getTime() === b.getTime() ? formatDay(a) : `${formatDay(a)} – ${formatDay(b)}`);

/** Timetable rows. `chapterHref` links the chapter (student → learn page); `actions` adds admin buttons. */
export function PlanList({ items, chapterHref = (id) => `/student/learn/chapter/${id}`, actions }: { items: PlanItem[]; chapterHref?: (id: number) => string; actions?: (item: PlanItem) => ReactNode }) {
  return (
    <ol className="space-y-2">
      {items.map((i) => (
        <li key={i.id} className={`flex flex-wrap items-start gap-3 rounded-2xl border px-4 py-3 ${i.status === "NOW" ? "border-gold-300 bg-gold-50/60" : "border-sand-200 bg-white"}`}>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
              <span className="font-semibold text-ink-700">{range(i.startsOn, i.endsOn)}</span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS[i.status].className}`}>{STATUS[i.status].label}</span>
            </p>
            <p className={`mt-1 text-sm font-semibold ${i.status === "DONE" ? "text-ink-500" : "text-ink-900"}`}>{i.title}</p>
            {i.note && <p className="mt-0.5 whitespace-pre-line text-xs text-ink-500">{i.note}</p>}
            {i.topic && (
              <Link href={chapterHref(i.topic.id)} className="mt-1 inline-block text-xs font-semibold text-brand-700 hover:underline">
                Chapter: {i.topic.title} →
              </Link>
            )}
          </div>
          {actions && <div className="flex gap-3 text-xs">{actions(i)}</div>}
        </li>
      ))}
    </ol>
  );
}
