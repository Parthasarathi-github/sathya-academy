import "server-only";
import { prisma } from "@/lib/db";

/**
 * Syllabus = Subject → Unit → Chapter. A chapter is the `Topic` table.
 * `Topic.position` is the order across the whole course, so existing
 * `orderBy: { position }` queries follow the syllabus order.
 */

export const SUBJECT_KINDS = { REGULAR: "Subject", CURRENT_AFFAIRS: "Current affairs" } as const;

export const TEST_KINDS = {
  CHAPTER: "Chapter test",
  SUBJECT: "Subject test",
  MOCK: "Full mock test",
  PYQ: "Previous year paper",
} as const;
export type TestKind = keyof typeof TEST_KINDS;
export const testKinds = Object.keys(TEST_KINDS) as TestKind[];

/** "Chapter test · Polity", "Full mock test"… for test lists. */
export function testScopeLabel(t: { kind: string; topic?: { title: string } | null; subject?: { title: string } | null }) {
  const kind = TEST_KINDS[t.kind as TestKind] ?? "Test";
  const scope = t.kind === "CHAPTER" ? t.topic?.title : t.kind === "SUBJECT" ? t.subject?.title : null;
  return scope ? `${kind} · ${scope}` : kind;
}

/** Full tree for a course with content counts (admin syllabus page, student learn page). */
export async function courseSyllabus(course: string) {
  return prisma.subject.findMany({
    where: { course },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    include: {
      units: {
        orderBy: [{ position: "asc" }, { id: "asc" }],
        include: {
          chapters: {
            orderBy: { position: "asc" },
            include: { _count: { select: { videos: true, materials: true, questions: true, tests: true } } },
          },
        },
      },
      _count: { select: { tests: true } },
    },
  });
}
export type SyllabusTree = Awaited<ReturnType<typeof courseSyllabus>>;

const pathOf = (subject: string, unit: string, chapter: string) =>
  unit === "General" || unit === subject ? `${subject} › ${chapter}` : `${subject} › ${unit} › ${chapter}`;

/** "Subject › Unit › Chapter" labels for chapter dropdowns, in syllabus order. */
export async function chapterOptions(course: string | { not: string }) {
  const chapters = await prisma.topic.findMany({
    where: { course },
    orderBy: { position: "asc" },
    select: { id: true, title: true, course: true, unit: { select: { title: true, subject: { select: { title: true } } } } },
  });
  return chapters.map((c) => ({
    value: String(c.id),
    label: c.unit ? pathOf(c.unit.subject.title, c.unit.title, c.title) : c.title,
    course: c.course,
  }));
}

/** Subject dropdown options for a course. */
export async function subjectOptions(course: string) {
  const subjects = await prisma.subject.findMany({ where: { course }, orderBy: { position: "asc" }, select: { id: true, title: true } });
  return subjects.map((s) => ({ value: String(s.id), label: s.title }));
}

/** Short "Subject › Chapter" label for one chapter (lists, results). */
export function chapterLabel(t: { title: string; unit?: { title: string; subject: { title: string } } | null } | null) {
  if (!t) return "";
  return t.unit ? pathOf(t.unit.subject.title, t.unit.title, t.title) : t.title;
}

/** Re-number subjects, units and chapters 1..n so the course-wide chapter order follows the tree. */
export async function renumberCourse(course: string) {
  const [subjects, loose] = await Promise.all([
    prisma.subject.findMany({
      where: { course },
      orderBy: [{ position: "asc" }, { id: "asc" }],
      select: {
        id: true,
        position: true,
        units: {
          orderBy: [{ position: "asc" }, { id: "asc" }],
          select: { id: true, position: true, chapters: { orderBy: [{ position: "asc" }, { id: "asc" }], select: { id: true, position: true } } },
        },
      },
    }),
    prisma.topic.findMany({ where: { course, unitId: null }, orderBy: { position: "asc" }, select: { id: true, position: true } }),
  ]);

  const updates = [];
  let n = 0;
  for (const [si, s] of subjects.entries()) {
    if (s.position !== si + 1) updates.push(prisma.subject.update({ where: { id: s.id }, data: { position: si + 1 } }));
    for (const [ui, u] of s.units.entries()) {
      if (u.position !== ui + 1) updates.push(prisma.unit.update({ where: { id: u.id }, data: { position: ui + 1 } }));
      for (const c of u.chapters) {
        n++;
        if (c.position !== n) updates.push(prisma.topic.update({ where: { id: c.id }, data: { position: n } }));
      }
    }
  }
  for (const c of loose) {
    n++;
    if (c.position !== n) updates.push(prisma.topic.update({ where: { id: c.id }, data: { position: n } }));
  }
  if (updates.length) await prisma.$transaction(updates);
}

/* ---------- student progress through the syllabus ---------- */

export type Tally = { done: number; total: number };
export type ChapterProgress = { videos: Tally; pdfs: Tally; tests: Tally; done: number; total: number; percent: number };

const pct = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0);

/** Lesson-checklist progress of every chapter in the student's course: classes watched, PDFs opened, tests attempted. */
export async function chapterProgress(userId: number, course: string) {
  const chapters = await prisma.topic.findMany({
    where: { course },
    orderBy: { position: "asc" },
    select: {
      id: true,
      videos: { select: { id: true, views: { where: { userId, completed: true }, select: { userId: true } } } },
      materials: { select: { id: true, views: { where: { userId }, select: { userId: true } } } },
      tests: {
        where: { published: true, ownerId: null },
        select: { id: true, attempts: { where: { userId, submittedAt: { not: null } }, select: { id: true }, take: 1 } },
      },
    },
  });
  const map = new Map<number, ChapterProgress>();
  for (const c of chapters) {
    const videos = { done: c.videos.filter((v) => v.views.length).length, total: c.videos.length };
    const pdfs = { done: c.materials.filter((m) => m.views.length).length, total: c.materials.length };
    const tests = { done: c.tests.filter((t) => t.attempts.length).length, total: c.tests.length };
    const done = videos.done + pdfs.done + tests.done;
    const total = videos.total + pdfs.total + tests.total;
    map.set(c.id, { videos, pdfs, tests, done, total, percent: pct(done, total) });
  }
  return map;
}

/** Sum chapter progress over a list of chapter ids (unit / subject / course totals). */
export function sumProgress(progress: Map<number, ChapterProgress>, chapterIds: number[]) {
  let done = 0;
  let total = 0;
  for (const id of chapterIds) {
    const p = progress.get(id);
    if (p) {
      done += p.done;
      total += p.total;
    }
  }
  return { done, total, percent: pct(done, total) };
}

/**
 * Where the student should continue: the first chapter (in syllabus order, current-affairs excluded)
 * that still has an unwatched class / unopened PDF / unattempted test.
 */
export async function nextLesson(userId: number, course: string) {
  const progress = await chapterProgress(userId, course);
  const chapters = await prisma.topic.findMany({
    where: { course, OR: [{ unitId: null }, { unit: { subject: { kind: "REGULAR" } } }] },
    orderBy: { position: "asc" },
    select: { id: true, title: true, unit: { select: { title: true, subject: { select: { title: true } } } } },
  });
  const chapter = chapters.find((c) => {
    const p = progress.get(c.id);
    return p && p.total > 0 && p.done < p.total;
  });
  return chapter ? { ...chapter, label: chapterLabel(chapter), progress: progress.get(chapter.id)! } : null;
}
