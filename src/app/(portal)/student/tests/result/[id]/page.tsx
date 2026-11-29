import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { startAttempt } from "@/app/content-actions";
import { Icon } from "@/components/icons";
import { BackLink, Card, PageSkeleton, ProgressBar, SectionTitle, StatCard } from "@/components/portal/PortalShell";
import { BiText, BookmarkButton } from "@/components/portal/TestRunner";
import { buttonClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { LETTERS, marks, parseAnswers, parseOptions, percent } from "@/lib/content";
import { prisma } from "@/lib/db";
import { attemptPercent } from "@/lib/progress";
import { maxMarks, percentile, testRanking, testStatus } from "@/lib/tests";

export const metadata: Metadata = { title: "Result" };

const FILTERS = [
  { key: "all", label: "All" },
  { key: "wrong", label: "Wrong" },
  { key: "skipped", label: "Skipped" },
  { key: "correct", label: "Correct" },
] as const;
type Filter = (typeof FILTERS)[number]["key"];

function duration(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return m ? `${m}m ${s % 60}s` : `${s}s`;
}

async function Result({ params, searchParams }: PageProps<"/student/tests/result/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const show = (await searchParams).show;
  const filter = (FILTERS.find((f) => f.key === show)?.key ?? "all") as Filter;
  const user = await requireUser("STUDENT");
  const attempt = await prisma.attempt.findFirst({
    where: { id, userId: user.id, submittedAt: { not: null } },
    include: {
      test: {
        include: {
          questions: { orderBy: { position: "asc" }, include: { question: { include: { topic: { select: { title: true } } } } } },
          attempts: { where: { userId: user.id, submittedAt: { not: null } }, select: { id: true } },
        },
      },
    },
  });
  if (!attempt) notFound();
  const test = attempt.test;

  const answers = parseAnswers(attempt.answers);
  const questions = test.questions.map((tq) => tq.question);
  const correct = attempt.correct ?? questions.filter((q) => answers[q.id] === q.answer).length;
  const wrong = attempt.wrong ?? questions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== q.answer).length;
  const skipped = attempt.total - correct - wrong;
  const score = attempt.score ?? 0;
  const pct = attemptPercent(attempt, test.marksPerQ);
  const timeMs = (attempt.submittedAt?.getTime() ?? 0) - attempt.startedAt.getTime();

  const [bookmarks, ranking] = await Promise.all([
    prisma.bookmark.findMany({ where: { userId: user.id, questionId: { in: questions.map((q) => q.id) } }, select: { questionId: true } }),
    test.ownerId === null ? testRanking(test.id) : Promise.resolve([]),
  ]);
  const saved = new Set(bookmarks.map((b) => b.questionId));
  const mine = ranking.find((r) => r.userId === user.id);
  const isFirst = mine?.attemptId === attempt.id;

  // Topic-wise breakdown of this attempt
  const topics = new Map<string, { correct: number; total: number }>();
  for (const q of questions) {
    const key = q.topic?.title ?? "General";
    const t = topics.get(key) ?? { correct: 0, total: 0 };
    t.total++;
    if (answers[q.id] === q.answer) t.correct++;
    topics.set(key, t);
  }
  const topicRows = [...topics.entries()].map(([title, s]) => ({ title, ...s, pct: percent(s.correct, s.total) })).sort((a, b) => a.pct - b.pct);

  const canRetake = test.ownerId === user.id || (testStatus(test) === "OPEN" && (!test.maxAttempts || test.attempts.length < test.maxAttempts));
  const verdict = pct >= 80 ? "Excellent work! 🎉" : pct >= 60 ? "Good job — keep going!" : pct >= 40 ? "Decent. Revise the wrong ones." : "Keep practising — you'll get there.";

  const shown = test.questions.filter(({ question: q }) => {
    const c = answers[q.id];
    if (filter === "wrong") return c !== undefined && c !== q.answer;
    if (filter === "skipped") return c === undefined;
    if (filter === "correct") return c === q.answer;
    return true;
  });

  return (
    <>
      <BackLink href={test.ownerId ? "/student/tests" : `/student/tests/${test.id}`}>{test.ownerId ? "All tests" : "Test details"}</BackLink>

      <Card tone="dark" className="relative overflow-hidden">
        <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <div
            className="grid h-28 w-28 shrink-0 place-items-center rounded-full"
            style={{ background: `conic-gradient(var(--color-gold-400) ${Math.max(0, pct) * 3.6}deg, rgb(255 255 255 / 0.12) 0deg)` }}
          >
            <div className="grid h-[5.5rem] w-[5.5rem] place-items-center rounded-full bg-ink-950 text-center">
              <span className="font-display text-2xl font-semibold">{pct}%</span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">{test.mode === "EXAM" ? "Mock test result" : "Practice result"}</p>
            <h1 className="mt-1 font-display text-2xl font-semibold sm:text-3xl">{test.title}</h1>
            <p className="mt-1 text-sm text-white/70">{verdict}</p>
            <p className="mt-3 font-display text-lg">
              {marks(score)} <span className="text-white/50">/ {marks(maxMarks(test, attempt.total))} marks</span>
            </p>
          </div>
          {mine && isFirst && (
            <div className="rounded-2xl bg-white/10 px-5 py-4 text-center">
              <Icon name="trophy" className="mx-auto h-6 w-6 text-gold-300" />
              <p className="mt-1 font-display text-2xl font-semibold">#{mine.rank}</p>
              <p className="text-xs text-white/60">
                of {ranking.length} · top {100 - percentile(mine.rank, ranking.length) || 1}%
              </p>
            </div>
          )}
        </div>
      </Card>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Correct" value={String(correct)} icon="check" hint={test.marksPerQ !== 1 ? `+${marks(correct * test.marksPerQ)} marks` : undefined} />
        <StatCard label="Wrong" value={String(wrong)} icon="close" hint={test.negative > 0 ? `−${marks(wrong * test.negative)} marks` : undefined} />
        <StatCard label="Skipped" value={String(skipped)} icon="flag" />
        <StatCard label="Time taken" value={duration(timeMs)} icon="clock" hint={attempt.total ? `${duration(timeMs / attempt.total)} per question` : undefined} />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {wrong > 0 && (
          <Link href="/student/revision?tab=mistakes" className={buttonClass("gold")}>
            <Icon name="refresh" className="h-4 w-4" /> Practise my mistakes
          </Link>
        )}
        {canRetake && (
          <form action={startAttempt}>
            <input type="hidden" name="id" value={test.id} />
            <button className={buttonClass("outline")}>Retake test</button>
          </form>
        )}
        {mine && !isFirst && <p className="self-center text-xs text-ink-500">Rank is based on your first attempt (#{mine.rank}).</p>}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Topic-wise</SectionTitle>
          <ul className="space-y-4">
            {topicRows.map((t) => (
              <li key={t.title}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-ink-800">{t.title}</span>
                  <span className="text-ink-500">
                    {t.correct}/{t.total} · {t.pct}%
                  </span>
                </div>
                <ProgressBar value={t.pct} label={t.title} tone={t.pct < 40 ? "red" : t.pct < 70 ? "gold" : "brand"} className="mt-1.5" />
              </li>
            ))}
          </ul>
        </Card>

        {ranking.length > 0 && (
          <Card>
            <SectionTitle>Leaderboard</SectionTitle>
            <ol className="divide-y divide-sand-200">
              {ranking.slice(0, 10).map((r) => (
                <li key={r.userId} className={`flex items-center gap-3 py-2.5 text-sm ${r.userId === user.id ? "font-semibold text-brand-700" : "text-ink-700"}`}>
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${r.rank <= 3 ? "bg-gold-400 text-ink-950" : "bg-sand-200 text-ink-600"}`}>{r.rank}</span>
                  <span className="min-w-0 flex-1 truncate">{r.userId === user.id ? `${r.name} (you)` : r.name}</span>
                  <span className="text-xs text-ink-400">{duration(r.timeMs)}</span>
                  <span className="w-14 text-right">{marks(r.score)}</span>
                </li>
              ))}
            </ol>
            {mine && mine.rank > 10 && (
              <p className="mt-3 border-t border-sand-200 pt-3 text-sm font-semibold text-brand-700">
                You: #{mine.rank} · {marks(mine.score)} marks
              </p>
            )}
          </Card>
        )}
      </div>

      <Card className="mt-6">
        <SectionTitle
          action={
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <Link
                  key={f.key}
                  href={f.key === "all" ? `?` : `?show=${f.key}`}
                  scroll={false}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === f.key ? "bg-ink-900 text-white" : "bg-sand-100 text-ink-600 hover:bg-sand-200"}`}
                >
                  {f.label}
                </Link>
              ))}
            </div>
          }
        >
          Answer review
        </SectionTitle>
        {shown.length === 0 && <p className="text-sm text-ink-500">Nothing here.</p>}
        <ol className="space-y-5">
          {shown.map(({ question: q, position }) => {
            const n = test.questions.findIndex((tq) => tq.position === position);
            const chosen = answers[q.id];
            const options = parseOptions(q.options);
            const status = chosen === undefined ? "Skipped" : chosen === q.answer ? "Correct" : "Wrong";
            return (
              <li key={q.id} className="border-t border-sand-200 pt-4 first:border-0 first:pt-0">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="text-ink-400">Q{n + 1}</span>
                  <span className={status === "Correct" ? "text-brand-700" : status === "Wrong" ? "text-red-600" : "text-ink-400"}>{status}</span>
                  {q.topic && <span className="font-normal text-ink-400">· {q.topic.title}</span>}
                  <span className="ml-auto">
                    <BookmarkButton questionId={q.id} initial={saved.has(q.id)} compact />
                  </span>
                </div>
                <BiText en={q.textEn} ta={q.textTa} lang="both" className="mt-1 block text-sm font-semibold text-ink-900" />
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {options.map((o, i) => (
                    <li
                      key={i}
                      className={`flex gap-2 rounded-xl border px-3 py-2 text-xs ${i === q.answer ? "border-brand-400 bg-brand-50 font-semibold" : i === chosen ? "border-red-300 bg-red-50" : "border-sand-200"}`}
                    >
                      <span>{LETTERS[i]}.</span>
                      <BiText en={o.en} ta={o.ta} lang="both" />
                      {i === chosen && <span className="ml-auto shrink-0 text-[10px] uppercase text-ink-400">your answer</span>}
                    </li>
                  ))}
                </ul>
                {(q.explanationEn || q.explanationTa) && (
                  <BiText en={q.explanationEn} ta={q.explanationTa} lang="both" className="mt-2 block rounded-xl bg-sand-100/70 px-3 py-2 text-xs text-ink-700" />
                )}
              </li>
            );
          })}
        </ol>
      </Card>
    </>
  );
}

export default function ResultPage(props: PageProps<"/student/tests/result/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Result {...props} />
    </Suspense>
  );
}
