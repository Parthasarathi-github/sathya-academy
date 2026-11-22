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
import { recentLiveClasses } from "@/lib/live";

export const metadata: Metadata = { title: "Classes" };

async function Classes({ searchParams }: { searchParams: PageProps<"/admin/videos">["searchParams"] }) {
  await requireUser("ADMIN");
  const course = await selectedCourse(searchParams);
  const [topics, live, others] = await Promise.all([
    prisma.topic.findMany({
      where: { course },
      orderBy: { position: "asc" },
      include: { videos: { orderBy: [{ classDate: "asc" }, { createdAt: "asc" }] } },
    }),
    recentLiveClasses(course),
    otherCourses(course),
  ]);
  const topicOptions = topics.map((t) => ({ value: String(t.id), label: t.title }));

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
                <div className="text-xs">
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
          Upload the recording to YouTube as <b>Unlisted</b>, copy the link and paste it here. Classes are listed in class-date order.
        </p>
        {topics.length === 0 ? (
          <p className="text-sm text-ink-500">
            First <Link href={`/admin/topics?course=${course}`} className="font-semibold text-brand-700 underline">add a topic</Link> for this course.
          </p>
        ) : (
          <AddVideoForm topics={topicOptions} others={others} />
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
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-400">{t.title}</h3>
                <ul className="mt-1 divide-y divide-sand-200">
                  {t.videos.map((v) => (
                    <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink-900">{v.title}</p>
                        <p className="text-xs text-ink-500">
                          {v.classDate ? formatDay(v.classDate) : "No date"} ·{" "}
                          <a href={`https://youtu.be/${v.key}`} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline">
                            youtu.be/{v.key}
                          </a>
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
