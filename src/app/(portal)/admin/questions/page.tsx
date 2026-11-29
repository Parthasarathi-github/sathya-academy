import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteQuestion } from "@/app/content-actions";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { CourseTabs, selectedCourse } from "@/components/portal/admin-ui";
import { AddQuestionForm, ImportQuestionsForm } from "@/components/portal/content-forms";
import { AdminAction } from "@/components/portal/forms";
import { EditQuestionToggle } from "@/components/portal/admin-forms";
import { requireUser } from "@/lib/auth";
import { DIFFICULTIES, LETTERS, difficultyTone, parseOptions } from "@/lib/content";
import { prisma } from "@/lib/db";
import { chapterLabel } from "@/lib/syllabus";

export const metadata: Metadata = { title: "Question bank" };

const PAGE_SIZE = 50;

async function Questions({ searchParams }: { searchParams: PageProps<"/admin/questions">["searchParams"] }) {
  await requireUser("ADMIN");
  const course = await selectedCourse(searchParams);
  const params = await searchParams;
  const topicFilter = typeof params.topic === "string" ? params.topic : "";
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const diff = typeof params.d === "string" && (DIFFICULTIES as readonly string[]).includes(params.d) ? params.d : "";
  const page = Math.max(1, Number(params.page) || 1);

  const topics = await prisma.topic.findMany({
    where: { course },
    orderBy: { position: "asc" },
    include: { _count: { select: { questions: true } }, unit: { select: { title: true, subject: { select: { title: true } } } } },
  });
  const where = {
    course,
    ...(topicFilter === "none" ? { topicId: null } : topicFilter ? { topicId: Number(topicFilter) } : {}),
    ...(diff ? { difficulty: diff } : {}),
    ...(q ? { OR: [{ textEn: { contains: q } }, { textTa: { contains: q } }, { options: { contains: q } }, ...(/^\d+$/.test(q) ? [{ id: Number(q) }] : [])] } : {}),
  };
  const [total, questions, allCount] = await Promise.all([
    prisma.question.count({ where }),
    prisma.question.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { topic: true, _count: { select: { tests: true } } },
    }),
    prisma.question.count({ where: { course } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const topicOptions = topics.map((t) => ({ value: String(t.id), label: chapterLabel(t) }));
  const link = (extra: Record<string, string>) =>
    `/admin/questions?${new URLSearchParams({ course, ...(topicFilter ? { topic: topicFilter } : {}), ...(q ? { q } : {}), ...(diff ? { d: diff } : {}), ...extra })}`;

  return (
    <>
      <PageTitle title="Question bank" subtitle="MCQs in English and Tamil. Tests are built from these questions." />
      <CourseTabs basePath="/admin/questions" active={course} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-display text-lg font-semibold text-ink-900">Bulk upload (Excel → CSV)</h2>
          <ImportQuestionsForm course={course} />
        </Card>
        <Card>
          <details>
            <summary className="cursor-pointer font-display text-lg font-semibold text-ink-900">Add one question</summary>
            <div className="mt-4">
              <AddQuestionForm course={course} topics={topicOptions} />
            </div>
          </details>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold text-ink-900">Questions ({allCount})</h2>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {[{ value: "", label: `All (${allCount})` }, ...topics.map((t) => ({ value: String(t.id), label: `${chapterLabel(t)} (${t._count.questions})` })), { value: "none", label: "No chapter" }].map(
            (f) => (
              <Link
                key={f.value}
                href={`/admin/questions?${new URLSearchParams({ course, ...(f.value ? { topic: f.value } : {}) })}`}
                className={`rounded-full border px-3 py-1.5 font-semibold ${f.value === topicFilter ? "border-ink-900 bg-ink-900 text-white" : "border-sand-300 text-ink-600"}`}
              >
                {f.label}
              </Link>
            ),
          )}
        </div>

        <form action="/admin/questions" className="mt-3 flex flex-wrap gap-2">
          <input type="hidden" name="course" value={course} />
          {topicFilter && <input type="hidden" name="topic" value={topicFilter} />}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search text or #id…"
            aria-label="Search questions"
            className="min-w-0 flex-1 rounded-full border border-sand-300 bg-white px-4 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          <select name="d" defaultValue={diff} aria-label="Difficulty" className="rounded-full border border-sand-300 bg-white px-3 py-2 text-sm">
            <option value="">Any difficulty</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d[0] + d.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
          <button className="rounded-full bg-ink-900 px-5 py-2 text-sm font-semibold text-white">Filter</button>
        </form>
        {(q || diff) && (
          <p className="mt-2 text-xs text-ink-500">
            {total} match{total === 1 ? "" : "es"} ·{" "}
            <Link href={`/admin/questions?${new URLSearchParams({ course, ...(topicFilter ? { topic: topicFilter } : {}) })}`} className="font-semibold text-brand-700">
              Clear
            </Link>
          </p>
        )}

        {questions.length === 0 ? (
          <p className="mt-4 text-sm text-ink-500">No questions here yet.</p>
        ) : (
          <ol className="mt-2 divide-y divide-sand-200">
            {questions.map((qn) => {
              const options = parseOptions(qn.options);
              return (
                <li key={qn.id} className="py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                        #{qn.id} · {qn.topic?.title ?? "No topic"}
                        <span className={`rounded-full px-2 py-0.5 normal-case tracking-normal ${difficultyTone[qn.difficulty] ?? "bg-sand-100 text-ink-600"}`}>
                          {qn.difficulty[0] + qn.difficulty.slice(1).toLowerCase()}
                        </span>
                        {qn._count.tests > 0 && <span className="normal-case tracking-normal">in {qn._count.tests} test{qn._count.tests === 1 ? "" : "s"}</span>}
                      </p>
                      {qn.textEn && <p className="mt-1 font-semibold text-ink-900">{qn.textEn}</p>}
                      {qn.textTa && <p className="mt-0.5 text-ink-700">{qn.textTa}</p>}
                      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                        {options.map((o, i) => (
                          <li key={i} className={`rounded-lg px-2 py-1 text-xs ${i === qn.answer ? "bg-brand-50 font-semibold text-brand-800" : "text-ink-600"}`}>
                            {LETTERS[i]}. {[o.en, o.ta].filter(Boolean).join(" / ")}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex shrink-0 gap-4 text-xs">
                      <EditQuestionToggle
                        topics={topicOptions}
                        question={{
                          id: qn.id,
                          topicId: qn.topicId,
                          textEn: qn.textEn,
                          textTa: qn.textTa,
                          options,
                          answer: qn.answer,
                          explanationEn: qn.explanationEn,
                          explanationTa: qn.explanationTa,
                          difficulty: qn.difficulty,
                        }}
                      />
                      <AdminAction action={deleteQuestion} id={qn.id} confirmText="Delete this question? It is also removed from tests.">
                        Delete
                      </AdminAction>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm">
            {page > 1 ? <Link href={link({ page: String(page - 1) })} className="font-semibold text-brand-700">← Newer</Link> : <span />}
            <span className="text-xs text-ink-500">
              Page {page} of {pages}
            </span>
            {page < pages ? <Link href={link({ page: String(page + 1) })} className="font-semibold text-brand-700">Older →</Link> : <span />}
          </div>
        )}
      </Card>
    </>
  );
}

export default function QuestionsPage({ searchParams }: PageProps<"/admin/questions">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Questions searchParams={searchParams} />
    </Suspense>
  );
}
