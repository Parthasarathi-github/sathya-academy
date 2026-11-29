import type { Metadata } from "next";
import { Suspense } from "react";
import { moveNode } from "@/app/content-actions";
import { Icon } from "@/components/icons";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { CourseTabs, selectedCourse } from "@/components/portal/admin-ui";
import {
  CurrentAffairsMonthForm,
  DeleteNodeButton,
  InlineAddForm,
  type NodeCounts,
  MoveChapterSelect,
  RenameNodeButton,
  SubjectForm,
} from "@/components/portal/content-forms";
import { AdminAction } from "@/components/portal/forms";
import { istDay } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { courseSyllabus } from "@/lib/syllabus";

export const metadata: Metadata = { title: "Syllabus" };

type ChapterCount = { _count: { videos: number; materials: number; questions: number; tests: number } };
const countOf = (chapters: ChapterCount[], extra: Partial<NodeCounts> = {}): NodeCounts => {
  const n = { videos: 0, materials: 0, questions: 0, tests: 0, ...extra };
  for (const { _count: c } of chapters) {
    n.videos += c.videos;
    n.materials += c.materials;
    n.questions += c.questions;
    n.tests += c.tests;
  }
  return n;
};

function MoveButtons({ type, id, first, last }: { type: "subject" | "unit" | "chapter"; id: number; first: boolean; last: boolean }) {
  return (
    <>
      {!first && (
        <AdminAction action={moveNode} id={id} extra={{ type, dir: "up" }}>
          ↑
        </AdminAction>
      )}
      {!last && (
        <AdminAction action={moveNode} id={id} extra={{ type, dir: "down" }}>
          ↓
        </AdminAction>
      )}
    </>
  );
}

async function Syllabus({ searchParams }: { searchParams: PageProps<"/admin/topics">["searchParams"] }) {
  await requireUser("ADMIN");
  const course = await selectedCourse(searchParams);
  const [subjects, loose] = await Promise.all([
    courseSyllabus(course),
    prisma.topic.findMany({
      where: { course, unitId: null },
      orderBy: { position: "asc" },
      include: { _count: { select: { videos: true, materials: true, questions: true, tests: true } } },
    }),
  ]);
  const unitOptions = subjects.flatMap((s) => s.units.map((u) => ({ value: String(u.id), label: `${s.title} › ${u.title}` })));
  const chapterCount = subjects.reduce((n, s) => n + s.units.reduce((m, u) => m + u.chapters.length, 0), 0) + loose.length;
  const chapterNo = new Map(subjects.flatMap((s) => s.units.flatMap((u) => u.chapters)).map((c, i) => [c.id, i + 1]));

  return (
    <>
      <PageTitle
        title="Syllabus"
        subtitle="Build each course as Subject → Unit → Chapter. Classes, PDFs, questions and chapter tests are added under a chapter."
      />
      <CourseTabs basePath="/admin/topics" active={course} />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.8fr]">
        <div className="space-y-6">
          <Card className="h-fit">
            <h2 className="mb-4 font-display text-lg font-semibold text-ink-900">Add a subject</h2>
            <SubjectForm course={course} />
          </Card>
          <Card className="h-fit">
            <h2 className="mb-1 flex items-center gap-2 font-display text-lg font-semibold text-ink-900">
              <Icon name="newspaper" className="h-5 w-5 text-gold-500" /> Current affairs
            </h2>
            <p className="mb-4 text-xs text-ink-500">Adds “Current Affairs → year → month”. Then upload the month’s PDF and make a quiz for it.</p>
            <CurrentAffairsMonthForm course={course} month={istDay().slice(0, 7)} />
          </Card>
          <Card className="h-fit bg-sand-100/60">
            <h2 className="font-display text-base font-semibold text-ink-900">How to plan a course</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-ink-600">
              <li>
                <b>Subject</b> = exam paper section (History, Polity, Aptitude, Tamil…).
              </li>
              <li>
                <b>Unit</b> = a block of the official syllabus (e.g. “Indian National Movement”).
              </li>
              <li>
                <b>Chapter</b> = one lesson: 1–3 classes + notes PDF + a 10–20 question chapter test.
              </li>
              <li>Students see this exact order with a checklist and % complete for every chapter.</li>
              <li>Make subject tests and full mocks from the Tests page; they pick questions from this tree.</li>
            </ul>
          </Card>
        </div>

        <div className="space-y-4">
          <p className="text-sm text-ink-500">
            {subjects.length} subjects · {subjects.reduce((n, s) => n + s.units.length, 0)} units · {chapterCount} chapters
          </p>
          {subjects.length === 0 && loose.length === 0 && (
            <Card className="py-10 text-center text-sm text-ink-500">No syllabus yet. Start by adding a subject.</Card>
          )}

          {subjects.map((s, si) => {
            const ca = s.kind === "CURRENT_AFFAIRS";
            return (
              <Card key={s.id} className="!p-0 overflow-hidden">
                <div className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${ca ? "bg-gold-50" : "bg-brand-50/60"}`}>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                      {ca ? "Current affairs" : `Subject ${si + 1}`}
                    </p>
                    <h2 className="font-display text-lg font-semibold text-ink-900">{s.title}</h2>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    <MoveButtons type="subject" id={s.id} first={si === 0} last={si === subjects.length - 1} />
                    <RenameNodeButton type="subject" id={s.id} title={s.title} />
                    <DeleteNodeButton
                      type="subject"
                      id={s.id}
                      title={s.title}
                      counts={countOf(
                        s.units.flatMap((u) => u.chapters),
                        { units: s.units.length, chapters: s.units.reduce((n, u) => n + u.chapters.length, 0), tests: s._count.tests },
                      )}
                    />
                  </div>
                </div>

                <div className="divide-y divide-sand-200">
                  {s.units.map((u, ui) => (
                    <div key={u.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-ink-800">
                          <span className="text-ink-400">{ca ? "" : `Unit ${ui + 1} · `}</span>
                          {u.title}
                        </h3>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                          <MoveButtons type="unit" id={u.id} first={ui === 0} last={ui === s.units.length - 1} />
                          <RenameNodeButton type="unit" id={u.id} title={u.title} />
                          <DeleteNodeButton type="unit" id={u.id} title={u.title} counts={countOf(u.chapters, { chapters: u.chapters.length })} />
                        </div>
                      </div>

                      {u.chapters.length > 0 && (
                        <ol className="mt-2 space-y-1.5">
                          {u.chapters.map((c, ci) => {
                            return (
                              <li key={c.id} id={`c${c.id}`} className="flex scroll-mt-24 flex-wrap items-center justify-between gap-2 rounded-xl border border-sand-200 bg-white px-3 py-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-ink-900">
                                    <span className="text-ink-400">{chapterNo.get(c.id)}.</span> {c.title}
                                  </p>
                                  <p className="text-[11px] text-ink-500">
                                    {c._count.videos} classes · {c._count.materials} PDFs · {c._count.questions} questions · {c._count.tests} tests
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                  <MoveButtons type="chapter" id={c.id} first={ci === 0} last={ci === u.chapters.length - 1} />
                                  <RenameNodeButton type="chapter" id={c.id} title={c.title} />
                                  {unitOptions.length > 1 && <MoveChapterSelect id={c.id} unitId={u.id} units={unitOptions} />}
                                  <DeleteNodeButton type="chapter" id={c.id} title={c.title} counts={countOf([c])} />
                                </div>
                              </li>
                            );
                          })}
                        </ol>
                      )}
                      <div className="mt-2">
                        <InlineAddForm kind="chapter" parentId={u.id} placeholder={ca ? "Month, e.g. March 2026" : "New chapter name"} />
                      </div>
                    </div>
                  ))}
                  <div className="bg-sand-100/40 px-5 py-3">
                    <InlineAddForm kind="unit" parentId={s.id} placeholder={ca ? "Year, e.g. 2026" : "New unit name"} />
                  </div>
                </div>
              </Card>
            );
          })}

          {loose.length > 0 && (
            <Card>
              <h2 className="font-display text-base font-semibold text-ink-900">Chapters without a unit ({loose.length})</h2>
              <p className="text-xs text-ink-500">Move each one into a unit so students see it in the right place.</p>
              <ul className="mt-3 space-y-1.5">
                {loose.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sand-200 px-3 py-2">
                    <span className="text-sm text-ink-900">{c.title}</span>
                    <div className="flex items-center gap-3 text-xs">
                      <RenameNodeButton type="chapter" id={c.id} title={c.title} />
                      {unitOptions.length > 0 && <MoveChapterSelect id={c.id} unitId={null} units={unitOptions} />}
                      <DeleteNodeButton type="chapter" id={c.id} title={c.title} counts={countOf([c])} />
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

export default function SyllabusPage({ searchParams }: PageProps<"/admin/topics">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Syllabus searchParams={searchParams} />
    </Suspense>
  );
}
