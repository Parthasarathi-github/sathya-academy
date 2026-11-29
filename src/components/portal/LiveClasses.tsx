import { Icon } from "@/components/icons";
import { formatDate } from "@/components/portal/admin-ui";
import { currentLiveClasses } from "@/lib/live";

/** Upcoming and running live classes for a course. */
export async function LiveClasses({ course }: { course: string | null }) {
  if (!course) return null;
  const live = await currentLiveClasses(course);
  if (live.length === 0) return null;

  return (
    <section aria-label="Live classes" className="mb-6 space-y-3">
      {live.map((l) => {
        const on = l.isLive;
        return (
          <div
            key={l.id}
            className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-5 shadow-soft ${on ? "border-red-200 bg-red-50" : "border-sand-200 bg-white"}`}
          >
            <div className="min-w-0">
              <p className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${on ? "text-red-600" : "text-gold-600"}`}>
                {on && <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />}
                {on ? "Live now" : "Upcoming live class"}
              </p>
              <p className="mt-1 font-display text-lg font-semibold text-ink-900">{l.title}</p>
              <p className="text-xs text-ink-500">{formatDate(l.startsAt)}</p>
            </div>
            <a
              href={`/student/live/${l.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold ${on ? "bg-red-600 text-white" : "bg-ink-900 text-white"}`}
            >
              <Icon name="video" className="h-4 w-4" /> Join class
            </a>
          </div>
        );
      })}
    </section>
  );
}
