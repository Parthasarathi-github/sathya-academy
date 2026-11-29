import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { Icon } from "@/components/icons";
import { Card, EmptyState, PageSkeleton, PageTitle, SectionTitle } from "@/components/portal/PortalShell";
import { formatDate } from "@/components/portal/admin-ui";
import { PracticeBuilderForm } from "@/components/portal/student-forms";
import { requireUser } from "@/lib/auth";
import { marks } from "@/lib/content";
import { prisma } from "@/lib/db";
import { mistakeIds } from "@/lib/learning";
import { attemptPercent } from "@/lib/progress";
import { chapterOptions, testScopeLabel } from "@/lib/syllabus";
import { testStatus, type TestStatus } from "@/lib/tests";

export const metadata: Metadata = { title: "Tests" };

type TestItem = {
  id: number;
  title: string;
  mode: string;
  durationMin: number | null;
  marksPerQ: number;
  negative: number;
  opensAt: Date | null;
  closesAt: Date | null;
  maxAttempts: number | null;
  kind: string;
  topic: { title: string; unit: { subject: { kind: string } } | null } | null;
  subject: { title: string } | null;
  _count: { questions: number };
  attempts: { id: number; score: number | null; total: number; submittedAt: Date | null }[];
};

function TestCard({ t, status }: { t: TestItem; status: TestStatus }) {
  const done = t.attempts.filter((a) => a.submittedAt);
  const open = t.attempts.find((a) => !a.submittedAt);
  const best = done.length ? Math.max(...done.map((a) => attemptPercent(a, t.marksPerQ))) : null;
  const left = t.maxAttempts ? Math.max(0, t.maxAttempts - done.length) : null;
  return (
    <Link href={`/student/tests/${t.id}`} className="group block">
      <Card className="flex h-full flex-col transition group-hover:-translate-y-0.5 group-hover:border-ink-300">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${t.mode === "EXAM" ? "bg-ink-900 text-white" : "bg-gold-100 text-gold-600"}`}>
            {t.mode === "EXAM" ? `Timed · ${t.durationMin} min` : "Practice"}
          </span>
          {status === "UPCOMING" && <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">Opens {t.opensAt && formatDate(t.opensAt)}</span>}
          {status === "OPEN" && t.closesAt && <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-600">Closes {formatDate(t.closesAt)}</span>}
          {open && <span className="rounded-full bg-gold-400 px-2.5 py-0.5 text-[11px] font-semibold text-ink-950">In progress</span>}
          {best !== null && <span className="ml-auto text-xs font-semibold text-brand-700">Best {best}%</span>}
        </div>
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{testScopeLabel(t)}</p>
        <h3 className="mt-1 font-display text-lg font-semibold text-ink-900">{t.title}</h3>
        <p className="mt-1 text-xs text-ink-500">
          {t._count.questions} questions · {marks(t._count.questions * t.marksPerQ)} marks
          {t.negative > 0 && ` · −${marks(t.negative)} per wrong`}
        </p>
        <p className="mt-auto pt-4 text-xs font-semibold text-ink-600">
          {status === "CLOSED"
            ? done.length
              ? "Closed · view your result"
              : "Closed"
            : left === 0
              ? "No attempts left"
              : open
                ? "Resume →"
                : done.length
                  ? `Attempted ${done.length}×${left !== null ? ` · ${left} left` : ""} →`
                  : `Start${left !== null ? ` · ${left} attempt${left === 1 ? "" : "s"}` : ""} →`}
        </p>
      </Card>
    </Link>
  );
}

async function Tests() {
  const user = await requireUser("STUDENT");
  const course = user.course ?? "";
  const include = {
    topic: { select: { title: true, unit: { select: { subject: { select: { kind: true } } } } } },
    subject: { select: { title: true } },
    _count: { select: { questions: true } },
    attempts: { where: { userId: user.id }, orderBy: { startedAt: "desc" as const }, select: { id: true, score: true, total: true, submittedAt: true } },
  };
  const [tests, own, topics, mistakes, saved] = await Promise.all([
    prisma.test.findMany({ where: { course, published: true, ownerId: null }, orderBy: { createdAt: "desc" }, include }),
    prisma.test.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: "desc" }, take: 6, include }),
    prisma.topic.findMany({ where: { course, questions: { some: {} } }, select: { id: true } }),
    mistakeIds(user.id),
    prisma.bookmark.count({ where: { userId: user.id } }),
  ]);
  const withQuestions = new Set(topics.map((t) => String(t.id)));
  const topicOptions = (await chapterOptions(course)).filter((o) => withQuestions.has(o.value)).map(({ value, label }) => ({ value, label }));

  const withStatus = tests.map((t) => ({ t, status: testStatus(t) }));
  const upcoming = withStatus.filter((x) => x.status === "UPCOMING");
  const open = withStatus.filter((x) => x.status === "OPEN");
  const isCA = (t: TestItem) => t.kind === "CHAPTER" && t.topic?.unit?.subject.kind === "CURRENT_AFFAIRS";
  const groups = [
    { title: "Full mock tests", hint: "Real exam pattern across all subjects.", list: open.filter((x) => x.t.kind === "MOCK") },
    { title: "Previous year papers", hint: "Actual past questions — know the exam.", list: open.filter((x) => x.t.kind === "PYQ") },
    { title: "Subject tests", hint: "After finishing a subject.", list: open.filter((x) => x.t.kind === "SUBJECT") },
    { title: "Chapter tests", hint: "After every chapter.", list: open.filter((x) => x.t.kind === "CHAPTER" && !isCA(x.t)) },
    { title: "Current affairs quizzes", hint: "Monthly news quiz.", list: open.filter((x) => isCA(x.t)) },
  ];
  const closed = withStatus.filter((x) => x.status === "CLOSED");

  const section = (title: string, list: typeof withStatus, empty?: string, hint?: string) =>
    list.length > 0 || empty ? (
      <section className="mt-8">
        <SectionTitle>{title}</SectionTitle>
        {hint && <p className="-mt-2 mb-4 text-xs text-ink-500">{hint}</p>}
        {list.length === 0 ? (
          <EmptyState icon="clipboard" text={empty ?? ""} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.map(({ t, status }) => (
              <TestCard key={t.id} t={t} status={status} />
            ))}
          </div>
        )}
      </section>
    ) : null;

  return (
    <>
      <PageTitle
        title="Tests"
        subtitle="Chapter tests, subject tests, full mocks and previous year papers — plus your own practice."
        action={
          <Link href="/student/revision" className="inline-flex items-center gap-2 rounded-full border border-sand-300 bg-white px-4 py-2 text-sm font-semibold text-ink-700 hover:border-ink-400">
            <Icon name="bookmark" className="h-4 w-4" /> Revision notebook
          </Link>
        }
      />

      <Card tone="dark" className="relative overflow-hidden">
        <div aria-hidden className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gold-400/20 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-start">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">Build your own</p>
            <h2 className="mt-2 font-display text-2xl font-semibold">Quick practice</h2>
            <p className="mt-2 text-sm text-white/60">Pick a chapter and number of questions. Practise your mistakes until they become strengths.</p>
          </div>
          <div className="rounded-2xl bg-white p-5 text-ink-900">
            <PracticeBuilderForm topics={topicOptions} mistakes={mistakes.length} saved={saved} />
          </div>
        </div>
      </Card>

      {tests.length === 0 && own.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon="clipboard" text="No tests yet. Mock tests appear here when the academy publishes them." />
        </div>
      ) : (
        <>
          {groups.map((g) => (
            <Fragment key={g.title}>{section(g.title, g.list, undefined, g.hint)}</Fragment>
          ))}
          {section("Coming up", upcoming)}
          {own.length > 0 && (
            <section className="mt-8">
              <SectionTitle>My recent practice</SectionTitle>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {own.map((t) => (
                  <TestCard key={t.id} t={t} status="OPEN" />
                ))}
              </div>
            </section>
          )}
          {section("Past tests", closed)}
        </>
      )}
    </>
  );
}

export default function TestsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Tests />
    </Suspense>
  );
}
