import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { Card, EmptyState, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { chapterProgress } from "@/lib/syllabus";

export const metadata: Metadata = { title: "Current affairs" };

async function CurrentAffairs() {
  const user = await requireUser("STUDENT");
  const course = user.course ?? "";
  const [years, progress] = await Promise.all([
    prisma.unit.findMany({
      where: { subject: { course, kind: "CURRENT_AFFAIRS" } },
      orderBy: [{ subject: { position: "asc" } }, { position: "asc" }],
      select: { id: true, title: true, chapters: { orderBy: { position: "asc" }, select: { id: true, title: true } } },
    }),
    chapterProgress(user.id, course),
  ]);
  const months = years.flatMap((y) => y.chapters);

  return (
    <>
      <PageTitle title="Current affairs" subtitle="Monthly news digest, notes and quiz. Read one month at a time — newest first." />
      {months.length === 0 ? (
        <EmptyState icon="calendar" text="Current affairs will appear here month by month." />
      ) : (
        <div className="space-y-6">
          {years.map((y) => (
            <section key={y.id}>
              <h2 className="mb-3 font-display text-lg font-semibold text-ink-900">{y.title}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {y.chapters.map((m) => {
                  const p = progress.get(m.id);
                  const empty = !p || p.total === 0;
                  const complete = !empty && p.done === p.total;
                  return (
                    <Link key={m.id} href={`/student/learn/chapter/${m.id}`} className="group">
                      <Card className="h-full transition group-hover:border-brand-300">
                        <div className="flex items-center gap-3">
                          <span className={`grid h-10 w-10 place-items-center rounded-xl ${complete ? "bg-brand-500 text-white" : "bg-gold-50 text-gold-600"}`}>
                            <Icon name={complete ? "check" : "calendar"} className="h-5 w-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-ink-900 group-hover:text-brand-700">{m.title}</span>
                            <span className="block text-xs text-ink-500">
                              {empty
                                ? "Coming soon"
                                : [
                                    p.videos.total && `${p.videos.total} classes`,
                                    p.pdfs.total && `${p.pdfs.total} notes`,
                                    p.tests.total && `${p.tests.total} quiz`,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </span>
                          </span>
                          {!empty && <span className="text-xs font-semibold text-ink-500">{p.percent}%</span>}
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export default function CurrentAffairsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CurrentAffairs />
    </Suspense>
  );
}
