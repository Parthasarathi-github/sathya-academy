import Link from "next/link";
import { courses } from "@/content/site";
import { prisma } from "@/lib/db";

export const courseName = (slug: string | null) => courses.find((c) => c.slug === slug)?.name.en ?? slug ?? "—";

/** The other courses (and their topics) for "also add to" choices on common classes and notices. */
export async function otherCourses(current: string) {
  const topics = await prisma.topic.findMany({ where: { course: { not: current } }, orderBy: { position: "asc" }, select: { id: true, title: true, course: true } });
  return courses
    .filter((c) => c.slug !== current)
    .map((c) => ({
      slug: c.slug,
      name: c.name.en,
      topics: topics.filter((t) => t.course === c.slug).map((t) => ({ value: String(t.id), label: t.title })),
    }));
}

/** Reads `?course=` and falls back to the first course. */
export async function selectedCourse(searchParams: Promise<Record<string, string | string[] | undefined>>) {
  const value = (await searchParams).course;
  return courses.find((c) => c.slug === value)?.slug ?? courses[0].slug;
}

export function CourseTabs({ basePath, active }: { basePath: string; active: string }) {
  return (
    <nav aria-label="Course" className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-2">
        {courses.map((c) => {
          const on = c.slug === active;
          return (
            <li key={c.slug}>
              <Link
                href={`${basePath}?course=${c.slug}`}
                aria-current={on ? "page" : undefined}
                className={`block whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${on ? "border-ink-900 bg-ink-900 text-white" : "border-sand-300 bg-white text-ink-600 hover:border-ink-400"}`}
              >
                {c.name.en}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export const formatDay = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export const formatDate = (d: Date) =>
  d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

const statusTone: Record<string, string> = {
  NEW: "bg-gold-100 text-gold-600",
  PENDING: "bg-gold-100 text-gold-600",
  CONTACTED: "bg-brand-50 text-brand-700",
  DEMO_DONE: "bg-brand-50 text-brand-700",
  JOINED: "bg-ink-900 text-white",
  CLOSED: "bg-sand-100 text-ink-500",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${statusTone[status] ?? "bg-sand-100 text-ink-500"}`}>
      {status.replace("_", " ").toLowerCase()}
    </span>
  );
}
