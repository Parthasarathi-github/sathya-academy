import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteLiveClass, deleteVideo } from "@/app/content-actions";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { CourseTabs, formatDate, formatDay, otherCourses, selectedCourse } from "@/components/portal/admin-ui";
import { AddVideoForm, LiveClassForm } from "@/components/portal/content-forms";
import { AdminAction } from "@/components/portal/forms";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { bunnyEnabled, latestStatuses } from "@/lib/bunny";
import { chapterLabel } from "@/lib/syllabus";
import { recentLiveClasses } from "@/lib/live";

export const metadata: Metadata = { title: "Classes" };

function BunnyStatus({ status }: { status?: { label: string; progress: number; ready: boolean } }) {
  if (!status) return <span className="font-semibold text-ink-600">Bunny video</span>;
  const tone = status.ready ? "bg-brand-50 text-brand-700" : status.label.includes("ailed") ? "bg-red-50 text-red-700" : "bg-gold-50 text-gold-600";
  return (
    <span className={`rounded-full px-2 py-0.5 font-semibold ${tone}`}>
      Bunny · {status.label}
      {!status.ready && status.progress > 0 && status.progress < 100 ? ` ${status.progress}%` : ""}
    </span>
  );
}

async function Classes({ searchParams }: { searchParams: PageProps<"/admin/videos">["searchParams"] }) {
  await requireUser("ADMIN");
  const course = await selectedCourse(searchParams);
  const [topics, live, others] = await Promise.all([
    prisma.topic.findMany({
      where: { course },
      orderBy: { position: "asc" },
      include: { videos: { orderBy: [{ classDate: "asc" }, { createdAt: "asc" }] }, unit: { select: { title: true, subject: { select: { title: true } } } } },
    }),
    recentLiveClasses(course),
    otherCourses(course),
  ]);
  const topicOptions = topics.map((t) => ({ value: String(t.id), label: chapterLabel(t) }));
  const bunny = bunnyEnabled();
  const statuses = topics.some((t) => t.videos.some((v) => v.provider === "BUNNY")) ? await latestStatuses() : new Map();
  const joined = live.length
    ? new Map(
        (await prisma.liveAttendance.groupBy({ by: ["liveClassId"], where: { liveClassId: { in: live.map((l) => l.id) } }, _count: true })).map((r) => [
          r.liveClassId,
          r._count,
        ]),
      )
    : new Map<number, number>();

  return (
    <>
      <PageTitle title="Classes" subtitle="Share the live class link, then add the recording so later students can watch it." />
      <CourseTabs basePath="/admin/videos" active={course} />

      <Card>
        <h2 className="mb-1 font-display text-lg font-semibold text-ink-900">Live class</h2>
        <p className="mb-5 text-xs text-ink-500">Students of this course see a Join button from now until 3 hours after the start time.</p>
        <LiveClassForm course={course} others={others} />
        {live.length > 0 && (
          <ul className="mt-6 divide-y divide-sand-200 border-t border-sand-200">
            {live.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink-900">{l.title}</p>
                  <p className="truncate text-xs text-ink-500">
                    {formatDate(l.startsAt)} ·{" "}
                    <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline">
                      {l.url}
                    </a>
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-700">{joined.get(l.id) ?? 0} joined</span>
                  <AdminAction action={deleteLiveClass} id={l.id} confirmText="Remove this live class?">
                    Remove
                  </AdminAction>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-6">
        <h2 className="mb-1 font-display text-lg font-semibold text-ink-900">Add a recorded class</h2>
        <p className="mb-5 text-xs text-ink-500">
          {bunny ? (
            <>
              Pick the recording file and press <b>Upload &amp; add class</b> — it goes straight to Bunny Stream (safe, no ads, no download link).
              Students can watch after a few minutes of processing. YouTube links still work too.
            </>
          ) : (
            <>
              Upload the recording to YouTube as <b>Unlisted</b>, copy the link and paste it here. (Add the Bunny settings to upload videos directly.)
            </>
          )}{" "}
          Classes are listed in class-date order.
        </p>
        {topics.length === 0 ? (
          <p className="text-sm text-ink-500">
            First <Link href={`/admin/topics?course=${course}`} className="font-semibold text-brand-700 underline">add a chapter</Link> for this course.
          </p>
        ) : (
          <AddVideoForm topics={topicOptions} others={others} bunny={bunny} />
        )}
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold text-ink-900">Recorded classes</h2>
        {topics.every((t) => t.videos.length === 0) ? (
          <p className="mt-4 text-sm text-ink-500">No recorded classes yet.</p>
        ) : (
          topics
            .filter((t) => t.videos.length > 0)
            .map((t) => (
              <div key={t.id} className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-400">{chapterLabel(t)}</h3>
                <ul className="mt-1 divide-y divide-sand-200">
                  {t.videos.map((v) => (
                    <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink-900">{v.title}</p>
                        <p className="text-xs text-ink-500">
                          {v.classDate ? formatDay(v.classDate) : "No date"} ·{" "}
                          {v.provider === "BUNNY" ? (
                            <BunnyStatus status={statuses.get(v.key)} />
                          ) : (
                            <a href={`https://youtu.be/${v.key}`} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline">
                              youtu.be/{v.key}
                            </a>
                          )}
                        </p>
                      </div>
                      <div className="text-xs">
                        <AdminAction action={deleteVideo} id={v.id} confirmText={`Delete "${v.title}"? Students' watch history for it is also removed.`}>
                          Delete
                        </AdminAction>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))
        )}
      </Card>
    </>
  );
}

export default function ClassesPage({ searchParams }: PageProps<"/admin/videos">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Classes searchParams={searchParams} />
    </Suspense>
  );
}
