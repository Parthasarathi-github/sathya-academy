import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/icons";
import { BackLink, Card, PageSkeleton, ProgressBar } from "@/components/portal/PortalShell";
import { formatDay } from "@/components/portal/admin-ui";
import { ChapterPracticeButton } from "@/components/portal/student-forms";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { attemptPercent } from "@/lib/progress";

export const metadata: Metadata = { title: "Chapter" };

function Step({ n, icon, title, hint, done, children }: { n: number; icon: IconName; title: string; hint: string; done: boolean; children: React.ReactNode }) {
  return (
    <Card>
      <div className="flex items-start gap-4">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${done ? "bg-brand-500 text-white" : "bg-gold-50 text-gold-600"}`}>
          {done ? <Icon name="check" className="h-5 w-5" /> : <Icon name={icon} className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-400">Step {n}</p>
          <h2 className="font-display text-lg font-semibold text-ink-900">{title}</h2>
          <p className="text-xs text-ink-500">{hint}</p>
        </div>
      </div>
      <div className="mt-3 sm:pl-15">{children}</div>
    </Card>
  );
}

function Row({ href, done, title, meta }: { href: string; done: boolean; title: string; meta?: string }) {
  return (
    <li>
      <Link href={href} className="group flex items-center gap-3 py-2.5">
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${done ? "border-brand-500 bg-brand-500 text-white" : "border-sand-300"}`}>
          {done && <Icon name="check" className="h-3.5 w-3.5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block text-sm font-medium ${done ? "text-ink-500" : "text-ink-900"} group-hover:text-brand-700`}>{title}</span>
          {meta && <span className="block text-xs text-ink-400">{meta}</span>}
        </span>
        <Icon name="arrowRight" className="h-4 w-4 text-ink-300 group-hover:text-ink-900" />
      </Link>
    </li>
  );
}

async function Chapter({ params }: { params: PageProps<"/student/learn/chapter/[id]">["params"] }) {
  const user = await requireUser("STUDENT");
  const id = Number((await params).id);
  const course = user.course ?? "";
  const chapter = Number.isInteger(id)
    ? await prisma.topic.findFirst({
        where: { id, course },
        include: {
          unit: { include: { subject: true } },
          videos: { orderBy: [{ classDate: "asc" }, { createdAt: "asc" }], include: { views: { where: { userId: user.id } } } },
          materials: { orderBy: { createdAt: "asc" }, include: { views: { where: { userId: user.id } } } },
          tests: {
            where: { published: true, ownerId: null },
            orderBy: { createdAt: "asc" },
            include: {
              _count: { select: { questions: true } },
              attempts: { where: { userId: user.id, submittedAt: { not: null } }, select: { score: true, total: true } },
            },
          },
          _count: { select: { questions: true } },
        },
      })
    : null;
  if (!chapter) notFound();

  const [prev, next] = await Promise.all([
    prisma.topic.findFirst({ where: { course, position: { lt: chapter.position } }, orderBy: { position: "desc" }, select: { id: true, title: true } }),
    prisma.topic.findFirst({ where: { course, position: { gt: chapter.position } }, orderBy: { position: "asc" }, select: { id: true, title: true } }),
  ]);

  const videosDone = chapter.videos.filter((v) => v.views[0]?.completed).length;
  const pdfsDone = chapter.materials.filter((m) => m.views.length).length;
  const testsDone = chapter.tests.filter((t) => t.attempts.length).length;
  const total = chapter.videos.length + chapter.materials.length + chapter.tests.length;
  const done = videosDone + pdfsDone + testsDone;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const subject = chapter.unit?.subject;
  const ca = subject?.kind === "CURRENT_AFFAIRS";
  const steps = [chapter.videos.length && "videos", chapter.materials.length && "pdfs", chapter.tests.length && "tests", chapter._count.questions && "practice"].filter(Boolean);
  const stepNo = (key: string) => steps.indexOf(key) + 1;

  return (
    <>
      <BackLink href={ca ? "/student/current-affairs" : subject ? `/student/learn/subject/${subject.id}` : "/student/learn"}>
        {ca ? "Current affairs" : (subject?.title ?? "Learn")}
      </BackLink>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-600">
            {[subject?.title, chapter.unit?.title].filter(Boolean).join(" · ")}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-ink-900 sm:text-3xl">{chapter.title}</h1>
        </div>
        {total > 0 && (
          <div className="w-full max-w-xs">
            <div className="flex justify-between text-xs text-ink-500">
              <span>
                {done}/{total} steps
              </span>
              <span className="font-semibold text-ink-800">{percent}%</span>
            </div>
            <ProgressBar value={percent} label="Chapter progress" className="mt-1.5" />
          </div>
        )}
      </div>

      {total === 0 && chapter._count.questions === 0 ? (
        <Card className="py-10 text-center">
          <Icon name="clock" className="mx-auto h-8 w-8 text-gold-500" />
          <p className="mt-3 text-sm text-ink-500">This chapter&apos;s classes and notes will be added soon.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {chapter.videos.length > 0 && (
            <Step n={stepNo("videos")} icon="play" title="Watch the classes" hint="Tap “Mark as completed” after each class." done={videosDone === chapter.videos.length}>
              <ul className="divide-y divide-sand-200">
                {chapter.videos.map((v) => (
                  <Row
                    key={v.id}
                    href={`/student/videos/${v.id}`}
                    done={!!v.views[0]?.completed}
                    title={v.title}
                    meta={[v.classDate && formatDay(v.classDate), v.views[0] && !v.views[0].completed && "Started"].filter(Boolean).join(" · ")}
                  />
                ))}
              </ul>
            </Step>
          )}
          {chapter.materials.length > 0 && (
            <Step n={stepNo("pdfs")} icon="book" title={ca ? "Read this month’s notes" : "Read the notes"} hint="Revise the key points from the class." done={pdfsDone === chapter.materials.length}>
              <ul className="divide-y divide-sand-200">
                {chapter.materials.map((m) => (
                  <Row key={m.id} href={`/student/materials/${m.id}`} done={m.views.length > 0} title={m.title} meta={m.views[0] ? `Opened ${formatDay(m.views[0].openedAt)}` : undefined} />
                ))}
              </ul>
            </Step>
          )}
          {chapter.tests.length > 0 && (
            <Step n={stepNo("tests")} icon="clipboard" title={ca ? "Take the monthly quiz" : "Take the chapter test"} hint="Check how much you remember." done={testsDone === chapter.tests.length}>
              <ul className="divide-y divide-sand-200">
                {chapter.tests.map((t) => {
                  const best = t.attempts.length ? Math.max(...t.attempts.map((a) => attemptPercent(a, t.marksPerQ))) : null;
                  return (
                    <Row
                      key={t.id}
                      href={`/student/tests/${t.id}`}
                      done={best !== null}
                      title={t.title}
                      meta={`${t._count.questions} Qs${t.mode === "EXAM" ? ` · ${t.durationMin} min` : " · practice"}${best !== null ? ` · best ${best}%` : ""}`}
                    />
                  );
                })}
              </ul>
            </Step>
          )}
          {chapter._count.questions > 0 && (
            <Step n={stepNo("practice")} icon="target" title="Practise more" hint={`${chapter._count.questions} questions in the bank for this chapter. A new random set every time.`} done={false}>
              <ChapterPracticeButton topicId={chapter.id} questions={chapter._count.questions} />
            </Step>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Link href={`/student/learn/chapter/${prev.id}`} className="rounded-2xl border border-sand-200 bg-white p-4 text-sm hover:border-ink-400">
            <span className="block text-xs text-ink-500">← Previous chapter</span>
            <span className="font-semibold text-ink-900">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/student/learn/chapter/${next.id}`} className="rounded-2xl border border-sand-200 bg-white p-4 text-right text-sm hover:border-ink-400">
            <span className="block text-xs text-ink-500">Next chapter →</span>
            <span className="font-semibold text-ink-900">{next.title}</span>
          </Link>
        )}
      </div>
    </>
  );
}

export default function ChapterPage({ params }: PageProps<"/student/learn/chapter/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Chapter params={params} />
    </Suspense>
  );
}
