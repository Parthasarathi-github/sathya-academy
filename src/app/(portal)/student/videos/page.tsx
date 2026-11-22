import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { LiveClasses } from "@/components/portal/LiveClasses";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { formatDay } from "@/components/portal/admin-ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Classes" };

async function Videos() {
  const user = await requireUser("STUDENT");
  const topics = await prisma.topic.findMany({
    where: { course: user.course ?? "", videos: { some: {} } },
    orderBy: { position: "asc" },
    include: {
      videos: {
        orderBy: [{ classDate: "asc" }, { createdAt: "asc" }],
        include: { views: { where: { userId: user.id } } },
      },
    },
  });
  // Class numbers run across topics: topic 2 continues after topic 1's last class.
  const offsets = topics.map((_, i) => topics.slice(0, i).reduce((s, t) => s + t.videos.length, 0));

  return (
    <>
      <PageTitle title="Classes" subtitle="Join today's live class, or watch the recorded classes from the start." />
      <LiveClasses course={user.course} />

      {topics.length === 0 ? (
        <Card className="py-12 text-center">
          <Icon name="play" className="mx-auto h-8 w-8 text-gold-500" />
          <p className="mt-3 text-sm text-ink-500">Recorded classes will appear here after the first class.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {topics.map((t, ti) => {
            const done = t.videos.filter((v) => v.views[0]?.completed).length;
            return (
              <Card key={t.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-lg font-semibold text-ink-900">{t.title}</h2>
                  <span className="text-xs text-ink-500">
                    {done}/{t.videos.length} done
                  </span>
                </div>
                <ul className="mt-2 divide-y divide-sand-200">
                  {t.videos.map((v, vi) => {
                    const view = v.views[0];
                    return (
                      <li key={v.id}>
                        <Link href={`/student/videos/${v.id}`} className="group flex items-center gap-4 py-3">
                          <span
                            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${view?.completed ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-600"}`}
                          >
                            <Icon name={view?.completed ? "check" : "play"} className="h-5 w-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-ink-900">
                              Class {offsets[ti] + vi + 1}: {v.title}
                            </span>
                            <span className="block text-xs text-ink-500">
                              {v.classDate ? formatDay(v.classDate) : ""}
                              {view && !view.completed && " · Started"}
                            </span>
                          </span>
                          <Icon name="arrowRight" className="h-4 w-4 text-ink-300 transition group-hover:translate-x-1 group-hover:text-ink-900" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function VideosPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Videos />
    </Suspense>
  );
}
