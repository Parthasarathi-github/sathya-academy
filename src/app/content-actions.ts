"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { PortalFormState } from "@/app/portal-actions";
import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/lib/auth";
import { CSV_COLUMNS, courseSlugs, grade, parseAnswers, parseCsv, validateQuestion, youtubeId } from "@/lib/content";
import { prisma } from "@/lib/db";
import { deletePdf } from "@/lib/storage";

const fieldErrors = (error: z.ZodError) =>
  Object.fromEntries(error.issues.map((i) => [String(i.path[0]), i.message]));

const idOf = (formData: FormData, key = "id") => {
  const id = Number(formData.get(key));
  return Number.isInteger(id) && id > 0 ? id : null;
};

/** `datetime-local` values are entered in India time. */
const istDate = (value: string) => {
  const d = new Date(`${value}:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d;
};

const course = z.enum(courseSlugs, "Select a course.");
const optionalId = z
  .string()
  .optional()
  .transform((v) => (v ? Number(v) : null))
  .pipe(z.number().int().positive().nullable());

async function topicInCourse(topicId: number | null, courseSlug: string) {
  if (topicId === null) return true;
  return !!(await prisma.topic.findFirst({ where: { id: topicId, course: courseSlug } }));
}

/** Extra courses ticked in "Also for" (common classes/notices); excludes the main course. */
const alsoCourses = (formData: FormData, main: string) =>
  [...new Set(formData.getAll("alsoCourses").map(String))].filter((c) => c !== main && (courseSlugs as readonly string[]).includes(c));

const courseList = (slugs: string[]) => (slugs.length > 1 ? `${slugs.length} courses` : "this course");

/* ---------- topics ---------- */

export async function createTopic(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({ course, title: z.string().trim().min(2, "Enter a topic name.").max(120) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const last = await prisma.topic.findFirst({ where: { course: parsed.data.course }, orderBy: { position: "desc" } });
  await prisma.topic.create({ data: { ...parsed.data, position: (last?.position ?? 0) + 1 } });
  refresh();
  return { status: "success", message: "Topic added." };
}

export async function renameTopic(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  if (!id || title.length < 2) return;
  await prisma.topic.update({ where: { id }, data: { title } });
  refresh();
}

export async function moveTopic(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const topic = id && (await prisma.topic.findUnique({ where: { id } }));
  if (!topic) return;
  const up = formData.get("dir") === "up";
  const neighbour = await prisma.topic.findFirst({
    where: { course: topic.course, position: up ? { lt: topic.position } : { gt: topic.position } },
    orderBy: { position: up ? "desc" : "asc" },
  });
  if (!neighbour) return;
  await prisma.$transaction([
    prisma.topic.update({ where: { id: topic.id }, data: { position: neighbour.position } }),
    prisma.topic.update({ where: { id: neighbour.id }, data: { position: topic.position } }),
  ]);
  refresh();
}

export async function deleteTopic(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  // Only empty topics can be deleted so classes and PDFs are never lost by accident.
  const [videos, materials] = await Promise.all([
    prisma.video.count({ where: { topicId: id } }),
    prisma.material.count({ where: { topicId: id } }),
  ]);
  if (videos || materials) return;
  await prisma.topic.delete({ where: { id } });
  refresh();
}

/* ---------- recorded classes ---------- */

export async function addVideo(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({
      topicId: z.coerce.number("Select a topic.").int().positive("Select a topic."),
      title: z.string().trim().min(2, "Enter a class title.").max(150),
      url: z.string().trim().min(1, "Paste the YouTube link."),
      classDate: z.string().optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const key = youtubeId(parsed.data.url);
  if (!key) return { status: "error", errors: { url: "This is not a valid YouTube link." } };
  const topic = await prisma.topic.findUnique({ where: { id: parsed.data.topicId } });
  if (!topic) return { status: "error", errors: { topicId: "Topic not found." } };
  const classDate = parsed.data.classDate ? new Date(`${parsed.data.classDate}T00:00:00+05:30`) : null;

  // Common class: the same recording can also be listed under a topic of other courses (one per course).
  const alsoIds = [...new Set(formData.getAll("alsoTopic").map(Number))].filter((n) => Number.isInteger(n) && n > 0);
  const alsoTopics = alsoIds.length ? await prisma.topic.findMany({ where: { id: { in: alsoIds }, course: { not: topic.course } } }) : [];
  const topicIds = [topic.id, ...alsoTopics.filter((t, i, all) => all.findIndex((x) => x.course === t.course) === i).map((t) => t.id)];

  await prisma.video.createMany({
    data: topicIds.map((topicId) => ({
      topicId,
      title: parsed.data.title,
      key,
      classDate: classDate && !Number.isNaN(classDate.getTime()) ? classDate : null,
    })),
  });
  refresh();
  return {
    status: "success",
    message: topicIds.length > 1 ? `Class video added to ${topicIds.length} courses. Students can watch it now.` : "Class video added. Students can watch it now.",
  };
}

export async function deleteVideo(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  await prisma.video.deleteMany({ where: { id } });
  refresh();
}

/* ---------- live class ---------- */

export async function scheduleLiveClass(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({
      course,
      title: z.string().trim().min(2, "Enter the class title.").max(150),
      url: z.url({ protocol: /^https$/, error: "Paste the full https:// meeting link." }),
      startsAt: z.string().min(1, "Pick the date and time."),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const startsAt = istDate(parsed.data.startsAt);
  if (!startsAt) return { status: "error", errors: { startsAt: "Pick a valid date and time." } };

  const slugs = [parsed.data.course, ...alsoCourses(formData, parsed.data.course)];
  await prisma.liveClass.createMany({ data: slugs.map((c) => ({ ...parsed.data, course: c, startsAt })) });
  refresh();
  return { status: "success", message: `Live class scheduled for ${courseList(slugs)}. Students see the Join button.` };
}

export async function deleteLiveClass(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  await prisma.liveClass.deleteMany({ where: { id } });
  refresh();
}

/* ---------- announcements ---------- */

export async function createAnnouncement(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({
      course,
      title: z.string().trim().min(2, "Enter a short heading.").max(150),
      body: z.string().trim().max(2000, "Keep the message under 2000 characters."),
    })
    .safeParse({ course: formData.get("course"), title: formData.get("title"), body: formData.get("body") ?? "" });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const slugs = [parsed.data.course, ...alsoCourses(formData, parsed.data.course)];
  await prisma.announcement.createMany({ data: slugs.map((c) => ({ ...parsed.data, course: c })) });
  refresh();
  return { status: "success", message: `Notice posted to ${courseList(slugs)}.` };
}

export async function deleteAnnouncement(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  await prisma.announcement.deleteMany({ where: { id } });
  refresh();
}

/* ---------- materials ---------- */

export async function deleteMaterial(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const material = id && (await prisma.material.findUnique({ where: { id } }));
  if (!material) return;
  await prisma.material.delete({ where: { id: material.id } });
  await deletePdf(material.storedName);
  refresh();
}

/* ---------- question bank ---------- */

export async function addQuestion(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const get = (k: string) => String(formData.get(k) ?? "");
  const courseSlug = course.safeParse(get("course"));
  if (!courseSlug.success) return { status: "error", message: "Select a course." };
  const topicId = optionalId.safeParse(get("topicId") || undefined);
  if (!topicId.success || !(await topicInCourse(topicId.data, courseSlug.data))) return { status: "error", message: "Topic not found." };

  const q = validateQuestion({
    textEn: get("textEn"),
    textTa: get("textTa"),
    options: ["a", "b", "c", "d"].map((l) => ({ en: get(`${l}_en`), ta: get(`${l}_ta`) })),
    answer: get("answer"),
    explanationEn: get("explanationEn"),
    explanationTa: get("explanationTa"),
  });
  if (typeof q === "string") return { status: "error", message: q };

  await prisma.question.create({
    data: { ...q, options: JSON.stringify(q.options), course: courseSlug.data, topicId: topicId.data },
  });
  refresh();
  return { status: "success", message: "Question added to the bank." };
}

export type ImportState = PortalFormState & { added?: number; rowErrors?: string[] };

export async function importQuestions(_prev: ImportState, formData: FormData): Promise<ImportState> {
  await requireUser("ADMIN");
  const courseSlug = course.safeParse(formData.get("course"));
  if (!courseSlug.success) return { status: "error", message: "Select a course." };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { status: "error", message: "Choose a CSV file." };

  const rows = parseCsv(await file.text());
  const header = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  const col = Object.fromEntries(CSV_COLUMNS.map((c) => [c, header.indexOf(c)]));
  const has = (c: string) => header.includes(c);
  const missing = ["question", "a", "b", "c", "d"].filter((b) => !has(`${b}_en`) && !has(`${b}_ta`)).map((b) => `${b}_en / ${b}_ta`);
  if (!has("answer")) missing.push("answer");
  if (missing.length) {
    return { status: "error", message: `Missing columns: ${missing.join(", ")}. Download the template and keep its first row.` };
  }
  if (rows.length === 0) return { status: "error", message: "The file has no questions." };
  if (rows.length > 2000) return { status: "error", message: "Upload at most 2000 questions per file." };

  const topics = await prisma.topic.findMany({ where: { course: courseSlug.data } });
  const topicByName = new Map(topics.map((t) => [t.title.trim().toLowerCase(), t.id]));

  const rowErrors: string[] = [];
  const data: Prisma.QuestionCreateManyInput[] = [];
  rows.forEach((r, i) => {
    const cell = (c: (typeof CSV_COLUMNS)[number]) => (col[c] >= 0 ? (r[col[c]] ?? "") : "");
    const line = i + 2;
    const topicName = cell("topic").trim();
    const topicId = topicName ? topicByName.get(topicName.toLowerCase()) : null;
    if (topicId === undefined) return rowErrors.push(`Row ${line}: topic "${topicName}" does not exist — add it on the Topics page first.`);

    const q = validateQuestion({
      textEn: cell("question_en"),
      textTa: cell("question_ta"),
      options: ["a", "b", "c", "d"].map((l) => ({ en: cell(`${l}_en` as never), ta: cell(`${l}_ta` as never) })),
      answer: cell("answer"),
      explanationEn: cell("explanation_en"),
      explanationTa: cell("explanation_ta"),
    });
    if (typeof q === "string") return rowErrors.push(`Row ${line}: ${q}`);
    data.push({ ...q, options: JSON.stringify(q.options), course: courseSlug.data, topicId });
  });

  // All-or-nothing, so fixing the file and uploading again never creates duplicates.
  if (rowErrors.length) {
    return { status: "error", message: `Nothing was added. Fix these ${rowErrors.length} row(s) and upload again.`, rowErrors: rowErrors.slice(0, 30) };
  }
  await prisma.question.createMany({ data });
  refresh();
  return { status: "success", message: `${data.length} question(s) added to the bank.`, added: data.length };
}

export async function deleteQuestion(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  await prisma.question.deleteMany({ where: { id } });
  refresh();
}

/* ---------- tests ---------- */

export async function createTest(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({
      course,
      title: z.string().trim().min(2, "Enter a test name.").max(150),
      mode: z.enum(["EXAM", "PRACTICE"], "Choose a test type."),
      topicId: optionalId,
      count: z.coerce.number("Enter how many questions.").int().min(1, "At least 1 question.").max(200, "At most 200 questions."),
      durationMin: z
        .string()
        .optional()
        .transform((v) => (v ? Number(v) : null))
        .pipe(z.number("Enter minutes.").int().min(1).max(300, "At most 300 minutes.").nullable()),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const { course: courseSlug, title, mode, topicId, count, durationMin } = parsed.data;
  if (mode === "EXAM" && !durationMin) return { status: "error", errors: { durationMin: "Timed exams need a duration." } };
  if (!(await topicInCourse(topicId, courseSlug))) return { status: "error", errors: { topicId: "Topic not found." } };

  const pool = await prisma.question.findMany({
    where: { course: courseSlug, ...(topicId ? { topicId } : {}) },
    select: { id: true },
  });
  if (pool.length === 0) return { status: "error", message: "No questions in the bank for this course/topic yet. Add questions first." };

  // Random pick without replacement (Fisher–Yates).
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked = pool.slice(0, count);

  await prisma.test.create({
    data: {
      course: courseSlug,
      title,
      mode,
      topicId,
      durationMin: mode === "EXAM" ? durationMin : null,
      questions: { create: picked.map((q, position) => ({ questionId: q.id, position })) },
    },
  });
  refresh();
  return {
    status: "success",
    message: `Test created with ${picked.length} question(s)${picked.length < count ? ` (only ${picked.length} available)` : ""}. Publish it when ready.`,
  };
}

export async function toggleTestPublished(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const test = id && (await prisma.test.findUnique({ where: { id } }));
  if (!test) return;
  await prisma.test.update({ where: { id: test.id }, data: { published: !test.published } });
  refresh();
}

export async function deleteTest(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  await prisma.test.deleteMany({ where: { id } });
  refresh();
}

/* ---------- student ---------- */

export async function setVideoCompleted(formData: FormData) {
  const user = await requireUser("STUDENT");
  const id = idOf(formData);
  const completed = formData.get("completed") === "1";
  const video = id && (await prisma.video.findFirst({ where: { id, topic: { course: user.course ?? "" } } }));
  if (!video) return;
  await prisma.videoView.upsert({
    where: { userId_videoId: { userId: user.id, videoId: video.id } },
    create: { userId: user.id, videoId: video.id, completed },
    update: { completed, lastSeenAt: new Date() },
  });
  refresh();
}

/** Grace period after the timer ends, for slow networks during auto-submit. */
const SUBMIT_GRACE_MS = 2 * 60 * 1000;

export async function startAttempt(formData: FormData) {
  const user = await requireUser("STUDENT");
  const id = idOf(formData);
  const test = id
    ? await prisma.test.findFirst({
        where: { id, course: user.course ?? "", published: true },
        include: { _count: { select: { questions: true } } },
      })
    : null;
  if (!test) redirect("/student/tests");

  // Resume an unfinished attempt if it is still running.
  const open = await prisma.attempt.findFirst({ where: { testId: test.id, userId: user.id, submittedAt: null }, orderBy: { startedAt: "desc" } });
  if (open && (!test.durationMin || Date.now() < open.startedAt.getTime() + test.durationMin * 60_000)) {
    redirect(`/student/tests/attempt/${open.id}`);
  }
  if (open) await finishAttempt(open.id, user.id, parseAnswers(open.answers));

  const attempt = await prisma.attempt.create({ data: { testId: test.id, userId: user.id, total: test._count.questions } });
  redirect(`/student/tests/attempt/${attempt.id}`);
}

async function finishAttempt(attemptId: number, userId: number, answers: Record<string, number>) {
  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, userId },
    include: { test: { include: { questions: { include: { question: { select: { id: true, answer: true } } } } } } },
  });
  if (!attempt || attempt.submittedAt) return attempt;

  const questions = attempt.test.questions.map((tq) => tq.question);
  const valid = new Set(questions.map((q) => String(q.id)));
  const clean = Object.fromEntries(
    Object.entries(answers).filter(([k, v]) => valid.has(k) && Number.isInteger(v) && v >= 0 && v <= 3),
  );
  return prisma.attempt.update({
    where: { id: attempt.id },
    data: { answers: JSON.stringify(clean), score: grade(questions, clean), total: questions.length, submittedAt: new Date() },
  });
}

/** Saves answers while the student works, so a refresh or dropped network loses nothing. */
export async function saveAttemptAnswers(attemptId: number, answers: Record<string, number>) {
  const user = await requireUser("STUDENT");
  const attempt = await prisma.attempt.findFirst({ where: { id: attemptId, userId: user.id, submittedAt: null }, include: { test: true } });
  if (!attempt) return;
  if (attempt.test.durationMin && Date.now() > attempt.startedAt.getTime() + attempt.test.durationMin * 60_000 + SUBMIT_GRACE_MS) return;
  await prisma.attempt.update({ where: { id: attempt.id }, data: { answers: JSON.stringify(answers ?? {}) } });
}

export async function submitAttempt(attemptId: number, answers: Record<string, number>) {
  const user = await requireUser("STUDENT");
  const attempt = await prisma.attempt.findFirst({ where: { id: attemptId, userId: user.id }, include: { test: true } });
  if (!attempt) redirect("/student/tests");

  // After the deadline, only answers saved before time ran out are counted.
  const late =
    attempt.test.durationMin && Date.now() > attempt.startedAt.getTime() + attempt.test.durationMin * 60_000 + SUBMIT_GRACE_MS;
  await finishAttempt(attempt.id, user.id, late ? parseAnswers(attempt.answers) : (answers ?? {}));
  redirect(`/student/tests/result/${attempt.id}`);
}
