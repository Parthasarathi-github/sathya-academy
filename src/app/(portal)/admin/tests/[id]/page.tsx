import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { addRandomTestQuestions, deleteTest, duplicateTest, removeTestQuestion, shuffleTestQuestions, toggleTestPublished } from "@/app/content-actions";
import { Icon } from "@/components/icons";
import { BackLink, Card, PageSkeleton, SectionTitle, StatCard } from "@/components/portal/PortalShell";
import { courseName, formatDate } from "@/components/portal/admin-ui";
import { EditTestForm, QuestionPicker } from "@/components/portal/admin-forms";
import { AdminAction } from "@/components/portal/forms";
import { buttonClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { istInput, marks, parseAnswers, parseOptions, percent } from "@/lib/content";
import { prisma } from "@/lib/db";
import { chapterOptions, subjectOptions, testScopeLabel } from "@/lib/syllabus";
import { maxMarks, testRanking, testStatus } from "@/lib/tests";

export const metadata: Metadata = { title: "Test" };

const BUCKETS = ["0–20", "20–40", "40–60", "60–80", "80–100"];

function duration(ms: number) {
  const m = Math.round(ms / 60_000);
  return m < 1 ? "<1 min" : `${m} min`;
}

async function TestDetail({ params, searchParams }: PageProps<"/admin/tests/[id]">) {
  await requireUser("ADMIN");
  const id = Number((await params).id);
  const sp = await searchParams;
  const test = Number.isInteger(id)
    ? await prisma.test.findFirst({
        where: { id, ownerId: null },
        include: {
          topic: true,
          subject: true,
          questions: { orderBy: { position: "asc" }, include: { question: { include: { topic: { select: { title: true } } } } } },
          attempts: { where: { submittedAt: { not: null } }, select: { answers: true, score: true, total: true } },
        },
      })
    : null;
  if (!test) notFound();

  const n = test.questions.length;
  const inTest = test.questions.map((q) => q.questionId);
  const [ranking, bank, topics, chapters, subjects] = await Promise.all([
    testRanking(test.id),
    prisma.question.findMany({
      where: { course: test.course, id: { notIn: inTest } },
      orderBy: { createdAt: "desc" },
      take: 1000,
      select: { id: true, textEn: true, textTa: true, difficulty: true, topic: { select: { title: true } } },
    }),
    prisma.topic.findMany({ where: { course: test.course }, orderBy: { position: "asc" }, select: { id: true, title: true } }),
    chapterOptions(test.course),
    subjectOptions(test.course),
  ]);

  // Analytics over each student's first attempt (same basis as the rank list).
  const pcts = ranking.map((r) => percent(r.score, maxMarks(test, n)));
  const avg = pcts.length ? Math.round(pcts.reduce((s, p) => s + p, 0) / pcts.length) : null;
  const buckets = BUCKETS.map((_, i) => pcts.filter((p) => (i === 4 ? p >= 80 : p >= i * 20 && p < (i + 1) * 20)).length);
  const maxBucket = Math.max(1, ...buckets);

  // Per-question correct % across all submitted attempts.
  const qStats = new Map<number, { right: number; seen: number }>();
  for (const a of test.attempts) {
    const ans = parseAnswers(a.answers);
    for (const { question: q } of test.questions) {
      const s = qStats.get(q.id) ?? { right: 0, seen: 0 };
      s.seen++;
      if (ans[q.id] === q.answer) s.right++;
      qStats.set(q.id, s);
    }
  }

  const status = test.published ? testStatus(test) : "DRAFT";
  const created = sp.created !== undefined ? Number(sp.created) : null;
  const asked = Number(sp.asked) || 0;

  return (
    <>
      <BackLink href={`/admin/tests?course=${test.course}`}>All tests</BackLink>

      {created !== null && (
        <p className="mb-5 rounded-2xl bg-brand-50 px-5 py-3 text-sm text-brand-800">
          ✓ Test created with {created} question(s){created < asked && ` — only ${created} matched in the bank`}. Review the questions, then publish.
        </p>
      )}

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-600">
            {courseName(test.course)} · {testScopeLabel(test)}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-ink-900 sm:text-3xl">{test.title}</h1>
          <p className="mt-1 text-sm text-ink-500">
            <b className="text-ink-800">{status.toLowerCase()}</b> · {test.mode === "EXAM" ? `Timed ${test.durationMin} min` : "Practice"} · {n} Qs ·{" "}
            {marks(maxMarks(test, n))} marks · +{marks(test.marksPerQ)}
            {test.negative > 0 && ` / −${marks(test.negative)}`}
            {test.opensAt && ` · opens ${formatDate(test.opensAt)}`}
            {test.closesAt && ` · closes ${formatDate(test.closesAt)}`}
            {test.maxAttempts && ` · ${test.maxAttempts} attempt(s)`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <form action={toggleTestPublished}>
            <input type="hidden" name="id" value={test.id} />
            <button disabled={!test.published && n === 0} className={buttonClass(test.published ? "outline" : "gold", "px-5 py-2.5")}>
              {test.published ? "Unpublish" : "Publish"}
            </button>
          </form>
          <AdminAction action={duplicateTest} id={test.id}>
            Duplicate
          </AdminAction>
          <AdminAction action={shuffleTestQuestions} id={test.id}>
            Shuffle order
          </AdminAction>
          {ranking.length > 0 && (
            <a href={`/api/admin/tests/${test.id}/results`} download className="font-semibold text-brand-700 hover:underline">
              Export CSV
            </a>
          )}
          <AdminAction action={deleteTest} id={test.id} extra={{ back: `/admin/tests?course=${test.course}` }} confirmText={`Delete "${test.title}" and all its results?`}>
            Delete
          </AdminAction>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Students attempted" value={ranking.length} icon="users" hint={`${test.attempts.length} attempts in total`} />
        <StatCard label="Average" value={avg === null ? "—" : `${avg}%`} icon="target" />
        <StatCard label="Highest" value={ranking[0] ? marks(ranking[0].score) : "—"} icon="trophy" hint={ranking[0]?.name} />
        <StatCard label="Questions" value={n} icon="clipboard" />
      </div>

      {ranking.length > 0 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <SectionTitle>Rank list</SectionTitle>
            <ol className="max-h-96 divide-y divide-sand-200 overflow-auto">
              {ranking.map((r) => (
                <li key={r.userId} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${r.rank <= 3 ? "bg-gold-400 text-ink-950" : "bg-sand-200 text-ink-600"}`}>{r.rank}</span>
                  <Link href={`/admin/students/${r.userId}`} className="min-w-0 flex-1 truncate font-medium text-ink-800 hover:text-brand-700">
                    {r.name}
                  </Link>
                  <span className="text-xs text-ink-400">
                    ✓{r.correct} ✗{r.wrong} · {duration(r.timeMs)}
                  </span>
                  <span className="w-14 text-right font-semibold">{marks(r.score)}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card>
            <SectionTitle>Score distribution (%)</SectionTitle>
            <div className="flex h-48 items-end gap-3">
              {buckets.map((b, i) => (
                <div key={BUCKETS[i]} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-semibold text-ink-700">{b}</span>
                  <div className="w-full rounded-t-xl bg-brand-500" style={{ height: `${(b / maxBucket) * 140 + 4}px` }} />
                  <span className="text-[11px] text-ink-500">{BUCKETS[i]}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      <Card className="mt-6">
        <SectionTitle>Questions ({n})</SectionTitle>
        {n === 0 ? (
          <p className="text-sm text-ink-500">No questions yet. Add some at random or pick them from the bank below.</p>
        ) : (
          <ol className="divide-y divide-sand-200">
            {test.questions.map(({ question: q }, i) => {
              const s = qStats.get(q.id);
              const pct = s && s.seen ? percent(s.right, s.seen) : null;
              const options = parseOptions(q.options);
              return (
                <li key={q.id} className="flex items-start gap-3 py-3">
                  <span className="w-7 shrink-0 pt-0.5 text-xs font-semibold text-ink-400">{i + 1}.</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink-900">{q.textEn || q.textTa}</p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      Answer: <b>{"ABCD"[q.answer]}</b> {options[q.answer]?.en || options[q.answer]?.ta} · {q.topic?.title ?? "General"} · {q.difficulty.toLowerCase()}
                    </p>
                  </div>
                  {pct !== null && (
                    <span
                      title="Students who got it right"
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${pct < 40 ? "bg-red-50 text-red-600" : pct < 70 ? "bg-gold-100 text-gold-600" : "bg-brand-50 text-brand-700"}`}
                    >
                      {pct}% right
                    </span>
                  )}
                  <span className="shrink-0 text-xs">
                    <AdminAction action={removeTestQuestion} id={test.id} extra={{ questionId: String(q.id) }}>
                      Remove
                    </AdminAction>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <SectionTitle>Add random questions</SectionTitle>
          <form action={addRandomTestQuestions} className="space-y-4">
            <input type="hidden" name="id" value={test.id} />
            <label className="block text-sm font-medium text-ink-800">
              Chapter
              <select name="topicId" className="mt-1.5 block w-full rounded-xl border border-sand-300 bg-white px-4 py-3 text-sm">
                <option value="">Any chapter</option>
                {chapters.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-ink-800">
              Difficulty
              <select name="difficulty" className="mt-1.5 block w-full rounded-xl border border-sand-300 bg-white px-4 py-3 text-sm">
                <option value="">Any</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-ink-800">
              How many
              <input name="count" type="number" min={1} max={200} defaultValue={10} className="mt-1.5 block w-full rounded-xl border border-sand-300 bg-white px-4 py-3 text-sm" />
            </label>
            <button className={buttonClass("ink", "w-full sm:w-auto")}>
              <Icon name="refresh" className="h-4 w-4" /> Add random
            </button>
          </form>
        </Card>
        <Card>
          <SectionTitle>Pick from the bank</SectionTitle>
          <QuestionPicker
            testId={test.id}
            topics={topics.map((t) => t.title)}
            questions={bank.map((q) => ({ id: q.id, text: q.textEn || q.textTa, topic: q.topic?.title ?? "", difficulty: q.difficulty }))}
          />
        </Card>
      </div>

      <Card className="mt-6">
        <SectionTitle>Settings</SectionTitle>
        <EditTestForm
          id={test.id}
          values={{
            title: test.title,
            instructions: test.instructions,
            mode: test.mode,
            durationMin: test.durationMin ? String(test.durationMin) : "",
            marksPerQ: String(test.marksPerQ),
            negative: String(test.negative),
            opensAt: istInput(test.opensAt),
            closesAt: istInput(test.closesAt),
            maxAttempts: test.maxAttempts ? String(test.maxAttempts) : "",
            kind: test.kind,
            topicId: test.topicId ? String(test.topicId) : "",
            subjectId: test.subjectId ? String(test.subjectId) : "",
          }}
          choices={{ chapters, subjects }}
        />
      </Card>
    </>
  );
}

export default function AdminTestPage(props: PageProps<"/admin/tests/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TestDetail {...props} />
    </Suspense>
  );
}
