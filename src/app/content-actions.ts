"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { PortalFormState } from "@/app/portal-actions";
import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/lib/auth";
import { recordActivity } from "@/lib/activity";
import { CSV_COLUMNS, DIFFICULTIES, courseSlugs, grade, parseAnswers, parseCsv, validateQuestion, youtubeId } from "@/lib/content";
import { prisma } from "@/lib/db";
import { renumberCourse, testKinds } from "@/lib/syllabus";
import { mistakeIds } from "@/lib/learning";
import { deletePdf } from "@/lib/storage";
import { bunnyEnabled, bunnyId, createUpload, deleteBunnyVideo, videoExists } from "@/lib/bunny";
import { testStatus } from "@/lib/tests";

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

/* ---------- syllabus: subject → unit → chapter ---------- */

const titleField = (what: string) => z.string().trim().min(2, `Enter a ${what} name.`).max(120);
type NodeType = "subject" | "unit" | "chapter";
const nodeType = (formData: FormData): NodeType | null => {
  const t = formData.get("type");
  return t === "subject" || t === "unit" || t === "chapter" ? t : null;
};

/** Course of any syllabus node (to renumber after a change). */
async function nodeCourse(type: NodeType, id: number) {
  if (type === "subject") return (await prisma.subject.findUnique({ where: { id } }))?.course ?? null;
  if (type === "unit") return (await prisma.unit.findUnique({ where: { id }, include: { subject: true } }))?.subject.course ?? null;
  return (await prisma.topic.findUnique({ where: { id } }))?.course ?? null;
}

export async function createSubject(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({ course, title: titleField("subject"), kind: z.enum(["REGULAR", "CURRENT_AFFAIRS"]).default("REGULAR") })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };
  const last = await prisma.subject.findFirst({ where: { course: parsed.data.course }, orderBy: { position: "desc" } });
  await prisma.subject.create({ data: { ...parsed.data, position: (last?.position ?? 0) + 1 } });
  refresh();
  return { status: "success", message: "Subject added. Now add its units." };
}

export async function createUnit(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({ subjectId: z.coerce.number().int().positive(), title: titleField("unit") })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };
  const subject = await prisma.subject.findUnique({ where: { id: parsed.data.subjectId } });
  if (!subject) return { status: "error", message: "Subject not found." };
  const last = await prisma.unit.findFirst({ where: { subjectId: subject.id }, orderBy: { position: "desc" } });
  await prisma.unit.create({ data: { ...parsed.data, position: (last?.position ?? 0) + 1 } });
  refresh();
  return { status: "success", message: "Unit added." };
}

export async function createTopic(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({ unitId: z.coerce.number().int().positive(), title: titleField("chapter") })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };
  const unit = await prisma.unit.findUnique({ where: { id: parsed.data.unitId }, include: { subject: true } });
  if (!unit) return { status: "error", message: "Unit not found." };
  // Big position puts it last in its unit; renumber fixes the course-wide order.
  await prisma.topic.create({ data: { ...parsed.data, course: unit.subject.course, position: 1_000_000 } });
  await renumberCourse(unit.subject.course);
  refresh();
  return { status: "success", message: "Chapter added." };
}

export async function renameNode(formData: FormData) {
  await requireUser("ADMIN");
  const type = nodeType(formData);
  const id = idOf(formData);
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  if (!type || !id || title.length < 2) return;
  if (type === "subject") await prisma.subject.update({ where: { id }, data: { title } });
  else if (type === "unit") await prisma.unit.update({ where: { id }, data: { title } });
  else await prisma.topic.update({ where: { id }, data: { title } });
  refresh();
}

/** Swap a subject / unit / chapter with its previous or next sibling. */
export async function moveNode(formData: FormData) {
  await requireUser("ADMIN");
  const type = nodeType(formData);
  const id = idOf(formData);
  if (!type || !id) return;
  const up = formData.get("dir") === "up";
  const order = up ? ("desc" as const) : ("asc" as const);

  if (type === "subject") {
    const node = await prisma.subject.findUnique({ where: { id } });
    if (!node) return;
    const other = await prisma.subject.findFirst({
      where: { course: node.course, position: up ? { lt: node.position } : { gt: node.position } },
      orderBy: { position: order },
    });
    if (!other) return;
    await prisma.$transaction([
      prisma.subject.update({ where: { id: node.id }, data: { position: other.position } }),
      prisma.subject.update({ where: { id: other.id }, data: { position: node.position } }),
    ]);
  } else if (type === "unit") {
    const node = await prisma.unit.findUnique({ where: { id } });
    if (!node) return;
    const other = await prisma.unit.findFirst({
      where: { subjectId: node.subjectId, position: up ? { lt: node.position } : { gt: node.position } },
      orderBy: { position: order },
    });
    if (!other) return;
    await prisma.$transaction([
      prisma.unit.update({ where: { id: node.id }, data: { position: other.position } }),
      prisma.unit.update({ where: { id: other.id }, data: { position: node.position } }),
    ]);
  } else {
    const node = await prisma.topic.findUnique({ where: { id } });
    if (!node) return;
    const other = await prisma.topic.findFirst({
      where: { course: node.course, unitId: node.unitId, position: up ? { lt: node.position } : { gt: node.position } },
      orderBy: { position: order },
    });
    if (!other) return;
    await prisma.$transaction([
      prisma.topic.update({ where: { id: node.id }, data: { position: other.position } }),
      prisma.topic.update({ where: { id: other.id }, data: { position: node.position } }),
    ]);
  }
  const c = await nodeCourse(type, id);
  if (c) await renumberCourse(c);
  refresh();
}

/** Move a chapter (with all its classes, PDFs, questions) into another unit of the same course. */
export async function moveChapterToUnit(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const unitId = idOf(formData, "unitId");
  if (!id || !unitId) return;
  const [chapter, unit] = await Promise.all([
    prisma.topic.findUnique({ where: { id } }),
    prisma.unit.findUnique({ where: { id: unitId }, include: { subject: true } }),
  ]);
  if (!chapter || !unit || unit.subject.course !== chapter.course || chapter.unitId === unitId) return;
  await prisma.topic.update({ where: { id }, data: { unitId, position: 1_000_000 } });
  await renumberCourse(chapter.course);
  refresh();
}

/** Deletes only empty nodes, so classes and PDFs are never lost by accident. */
/**
 * Deletes a subject / unit / chapter. Non-empty nodes need `confirm=DELETE` and then everything inside goes:
 * chapters, classes, PDFs (files too), chapter/subject tests with their results, plan rows, and questions —
 * except questions still used by a test that is not being deleted (e.g. a full mock); those are kept unassigned.
 */
export async function deleteNode(formData: FormData) {
  await requireUser("ADMIN");
  const type = nodeType(formData);
  const id = idOf(formData);
  if (!type || !id) return;
  const c = await nodeCourse(type, id);
  if (!c) return;

  const topicIds = (
    await prisma.topic.findMany({
      where: type === "chapter" ? { id } : type === "unit" ? { unitId: id } : { unit: { subjectId: id } },
      select: { id: true },
    })
  ).map((t) => t.id);
  const testWhere = { OR: [{ topicId: { in: topicIds } }, ...(type === "subject" ? [{ subjectId: id }] : [])] };
  const [tests, materials, bunnyVideos, contentCount, unitCount] = await Promise.all([
    prisma.test.findMany({ where: testWhere, select: { id: true } }),
    prisma.material.findMany({ where: { topicId: { in: topicIds } }, select: { storedName: true } }),
    prisma.video.findMany({ where: { topicId: { in: topicIds }, provider: "BUNNY" }, select: { key: true } }),
    prisma.topic.count({
      where: { id: { in: topicIds }, OR: [{ videos: { some: {} } }, { materials: { some: {} } }, { questions: { some: {} } }, { tests: { some: {} } }] },
    }),
    type === "subject" ? prisma.unit.count({ where: { subjectId: id } }) : 0,
  ]);
  const empty = contentCount === 0 && tests.length === 0 && (type === "chapter" || topicIds.length === 0) && unitCount === 0;
  if (!empty && formData.get("confirm") !== "DELETE") return;

  const testIds = tests.map((t) => t.id);
  await prisma.$transaction([
    prisma.test.deleteMany({ where: { id: { in: testIds } } }),
    prisma.question.deleteMany({ where: { topicId: { in: topicIds }, tests: { none: { testId: { notIn: testIds } } } } }),
    prisma.studyPlanItem.deleteMany({ where: { topicId: { in: topicIds } } }),
    prisma.topic.deleteMany({ where: { id: { in: topicIds } } }),
    ...(type === "unit" ? [prisma.unit.deleteMany({ where: { id } })] : []),
    ...(type === "subject" ? [prisma.subject.deleteMany({ where: { id } })] : []),
  ]);
  await Promise.all(materials.map((m) => deletePdf(m.storedName)));
  await cleanupBunny(bunnyVideos.map((v) => v.key));
  await renumberCourse(c);
  refresh();
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Current affairs: one chapter per month under Current Affairs → year. Creates the subject/year if missing. */
export async function addCurrentAffairsMonth(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({ course, month: z.string().regex(/^\d{4}-\d{2}$/, "Pick a month.") })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };
  const [year, m] = parsed.data.month.split("-").map(Number);
  if (m < 1 || m > 12) return { status: "error", errors: { month: "Pick a month." } };
  const courseSlug = parsed.data.course;

  let subject = await prisma.subject.findFirst({ where: { course: courseSlug, kind: "CURRENT_AFFAIRS" }, orderBy: { position: "asc" } });
  if (!subject) {
    const last = await prisma.subject.findFirst({ where: { course: courseSlug }, orderBy: { position: "desc" } });
    subject = await prisma.subject.create({
      data: { course: courseSlug, title: "Current Affairs", kind: "CURRENT_AFFAIRS", position: (last?.position ?? 0) + 1 },
    });
  }
  let unit = await prisma.unit.findFirst({ where: { subjectId: subject.id, title: String(year) } });
  if (!unit) {
    // Newest year first.
    const units = await prisma.unit.findMany({ where: { subjectId: subject.id }, orderBy: { position: "asc" } });
    unit = await prisma.unit.create({ data: { subjectId: subject.id, title: String(year), position: 0 } });
    await prisma.$transaction(units.map((u, i) => prisma.unit.update({ where: { id: u.id }, data: { position: i + 2 } })));
  }
  const title = `${MONTHS[m - 1]} ${year}`;
  if (await prisma.topic.findFirst({ where: { unitId: unit.id, title } })) return { status: "error", errors: { month: `${title} is already added.` } };

  // Newest month first inside the year.
  const months = await prisma.topic.findMany({ where: { unitId: unit.id }, select: { id: true, title: true } });
  const all = [...months, { id: 0, title }].sort((a, b) => MONTHS.indexOf(b.title.split(" ")[0]) - MONTHS.indexOf(a.title.split(" ")[0]));
  await prisma.topic.create({ data: { course: courseSlug, unitId: unit.id, title, position: 1_000_000 + all.findIndex((x) => x.id === 0) } });
  await prisma.$transaction(
    all.filter((x) => x.id !== 0).map((x) => prisma.topic.update({ where: { id: x.id }, data: { position: 1_000_000 + all.indexOf(x) } })),
  );
  await renumberCourse(courseSlug);
  refresh();
  return { status: "success", message: `${title} added. Upload its PDF and create its quiz under this chapter.` };
}
/* ---------- study plan (batch timetable) ---------- */

const planDate = (v: string) => {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00+05:30`) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};

export async function createPlanItem(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({
      course,
      startsOn: z.string().min(1, "Pick the start date."),
      endsOn: z.string().optional(),
      title: z.string().trim().min(2, "What is taught in this period?").max(150),
      note: z.string().trim().max(1000).default(""),
      topicId: optionalId,
    })
    .safeParse({ ...Object.fromEntries(formData), note: formData.get("note") ?? "" });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };
  const { startsOn: s, endsOn: e, topicId, ...rest } = parsed.data;
  const startsOn = planDate(s);
  const endsOn = e ? planDate(e) : startsOn;
  if (!startsOn) return { status: "error", errors: { startsOn: "Pick a valid date." } };
  if (!endsOn || endsOn < startsOn) return { status: "error", errors: { endsOn: "Must be on or after the start date." } };
  if (!(await topicInCourse(topicId, rest.course))) return { status: "error", errors: { topicId: "Chapter not found." } };
  await prisma.studyPlanItem.create({ data: { ...rest, topicId, startsOn, endsOn } });
  refresh();
  return { status: "success", message: "Added to the study plan." };
}

/** Fills the plan from the syllabus: one chapter every N days (Sundays skipped), for chapters not planned yet. */
export async function generatePlan(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = z
    .object({
      course,
      startsOn: z.string().min(1, "Pick the start date."),
      days: z.coerce.number("Enter days per chapter.").int().min(1, "At least 1 day.").max(30, "At most 30 days."),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };
  const start = planDate(parsed.data.startsOn);
  if (!start) return { status: "error", errors: { startsOn: "Pick a valid date." } };

  const planned = new Set(
    (await prisma.studyPlanItem.findMany({ where: { course: parsed.data.course, topicId: { not: null } }, select: { topicId: true } })).map((p) => p.topicId),
  );
  const chapters = (
    await prisma.topic.findMany({
      where: { course: parsed.data.course, OR: [{ unitId: null }, { unit: { subject: { kind: "REGULAR" } } }] },
      orderBy: { position: "asc" },
      select: { id: true, title: true, unit: { select: { title: true, subject: { select: { title: true } } } } },
    })
  ).filter((c) => !planned.has(c.id));
  if (chapters.length === 0) return { status: "error", message: "Every chapter is already in the plan." };

  const DAY = 86_400_000;
  // IST weekday: shift to IST before reading the UTC day.
  const isSunday = (d: Date) => new Date(d.getTime() + 5.5 * 3_600_000).getUTCDay() === 0;
  let day = start;
  const rows = chapters.map((c) => {
    while (isSunday(day)) day = new Date(day.getTime() + DAY);
    const startsOn = day;
    let left = parsed.data.days - 1;
    let end = day;
    while (left > 0) {
      end = new Date(end.getTime() + DAY);
      if (!isSunday(end)) left--;
    }
    day = new Date(end.getTime() + DAY);
    return {
      course: parsed.data.course,
      startsOn,
      endsOn: end,
      title: c.title,
      note: c.unit ? `${c.unit.subject.title} · ${c.unit.title}` : "",
      topicId: c.id,
    };
  });
  await prisma.studyPlanItem.createMany({ data: rows });
  refresh();
  return { status: "success", message: `${rows.length} chapters scheduled. Edit or remove any row below.` };
}

export async function deletePlanItem(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  await prisma.studyPlanItem.deleteMany({ where: { id } });
  refresh();
}

export async function clearPlan(formData: FormData) {
  await requireUser("ADMIN");
  const c = course.safeParse(formData.get("course"));
  if (!c.success) return;
  await prisma.studyPlanItem.deleteMany({ where: { course: c.data } });
  refresh();
}

/* ---------- recorded classes ---------- */

/** Bunny videos no longer used by any class (a common class shares one video) are deleted from Bunny too. */
async function cleanupBunny(keys: string[]) {
  if (!keys.length) return;
  const used = new Set((await prisma.video.findMany({ where: { provider: "BUNNY", key: { in: keys } }, select: { key: true } })).map((v) => v.key));
  await Promise.all([...new Set(keys)].filter((k) => !used.has(k)).map(deleteBunnyVideo));
}

/** Step 1 of a Bunny upload: creates the video in Bunny and returns a signed, time-limited upload permit. */
export async function startVideoUpload(title: string) {
  await requireUser("ADMIN");
  if (!bunnyEnabled()) return { error: "Bunny Stream is not set up yet." } as const;
  try {
    return await createUpload(title.trim().slice(0, 150) || "Class video");
  } catch {
    return { error: "Could not reach Bunny Stream. Check the Bunny settings and try again." } as const;
  }
}

export async function addVideo(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const bunny = formData.get("source") === "bunny";
  const parsed = z
    .object({
      topicId: z.coerce.number("Select a topic.").int().positive("Select a topic."),
      title: z.string().trim().min(2, "Enter a class title.").max(150),
      url: z.string().trim().min(1, bunny ? "Upload the video file or paste the Bunny video ID." : "Paste the YouTube link."),
      classDate: z.string().optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const key = bunny ? bunnyId(parsed.data.url) : youtubeId(parsed.data.url);
  if (!key) return { status: "error", errors: { url: bunny ? "This is not a valid Bunny video ID." : "This is not a valid YouTube link." } };
  if (bunny && !(await videoExists(key))) return { status: "error", errors: { url: "This video was not found in your Bunny library." } };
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
      provider: bunny ? "BUNNY" : "YOUTUBE",
      key,
      classDate: classDate && !Number.isNaN(classDate.getTime()) ? classDate : null,
    })),
  });
  refresh();
  const ready = bunny ? "Students can watch it once Bunny finishes processing (a few minutes)." : "Students can watch it now.";
  return {
    status: "success",
    message: topicIds.length > 1 ? `Class video added to ${topicIds.length} courses. ${ready}` : `Class video added. ${ready}`,
  };
}

export async function deleteVideo(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const video = id && (await prisma.video.findUnique({ where: { id } }));
  if (!video) return;
  await prisma.video.delete({ where: { id: video.id } });
  if (video.provider === "BUNNY") await cleanupBunny([video.key]);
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
  const pinned = formData.get("pinned") === "on";
  await prisma.announcement.createMany({ data: slugs.map((c) => ({ ...parsed.data, course: c, pinned })) });
  refresh();
  return { status: "success", message: `Notice posted to ${courseList(slugs)}.` };
}

export async function toggleAnnouncementPin(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const notice = id && (await prisma.announcement.findUnique({ where: { id } }));
  if (!notice) return;
  await prisma.announcement.update({ where: { id: notice.id }, data: { pinned: !notice.pinned } });
  refresh();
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

  const q = questionFromForm(formData);
  if (typeof q === "string") return { status: "error", message: q };

  await prisma.question.create({
    data: { ...q, options: JSON.stringify(q.options), course: courseSlug.data, topicId: topicId.data },
  });
  refresh();
  return { status: "success", message: "Question added to the bank." };
}

function questionFromForm(formData: FormData) {
  const get = (k: string) => String(formData.get(k) ?? "");
  return validateQuestion({
    textEn: get("textEn"),
    textTa: get("textTa"),
    options: ["a", "b", "c", "d"].map((l) => ({ en: get(`${l}_en`), ta: get(`${l}_ta`) })),
    answer: get("answer"),
    explanationEn: get("explanationEn"),
    explanationTa: get("explanationTa"),
    difficulty: get("difficulty"),
  });
}

/** Edits a question in place; tests that use it show the corrected version (also in old results). */
export async function updateQuestion(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const existing = id && (await prisma.question.findUnique({ where: { id } }));
  if (!existing) return { status: "error", message: "Question not found." };
  const topicId = optionalId.safeParse(String(formData.get("topicId") ?? "") || undefined);
  if (!topicId.success || !(await topicInCourse(topicId.data, existing.course))) return { status: "error", message: "Topic not found." };

  const q = questionFromForm(formData);
  if (typeof q === "string") return { status: "error", message: q };

  await prisma.question.update({ where: { id: existing.id }, data: { ...q, options: JSON.stringify(q.options), topicId: topicId.data } });
  refresh();
  return { status: "success", message: "Question saved." };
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
      difficulty: cell("difficulty"),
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

const optionalInt = (min: number, max: number, message: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .pipe(z.number(message).int(message).min(min, message).max(max, message).nullable());

const testSettings = z.object({
  title: z.string().trim().min(2, "Enter a test name.").max(150),
  instructions: z.string().trim().max(2000, "Keep instructions under 2000 characters.").default(""),
  mode: z.enum(["EXAM", "PRACTICE"], "Choose a test type."),
  durationMin: optionalInt(1, 300, "Enter 1–300 minutes."),
  marksPerQ: z.coerce.number("Enter marks per question.").min(0.25, "At least 0.25 marks.").max(10, "At most 10 marks."),
  negative: z.coerce.number("Enter the negative mark (0 for none).").min(0, "Cannot be below 0.").max(10, "At most 10."),
  opensAt: z.string().optional(),
  closesAt: z.string().optional(),
  maxAttempts: optionalInt(1, 20, "Enter 1–20 (or leave empty for unlimited)."),
});

/** Validates the shared test settings (create + edit). */
function parseTestSettings(formData: FormData) {
  const raw = Object.fromEntries(formData);
  const parsed = testSettings.safeParse({ ...raw, instructions: raw.instructions ?? "" });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { opensAt: o, closesAt: c, ...rest } = parsed.data;
  const opensAt = o ? istDate(o) : null;
  const closesAt = c ? istDate(c) : null;
  if (o && !opensAt) return { errors: { opensAt: "Pick a valid date and time." } };
  if (c && !closesAt) return { errors: { closesAt: "Pick a valid date and time." } };
  if (opensAt && closesAt && closesAt <= opensAt) return { errors: { closesAt: "Must be after the opening time." } };
  if (rest.mode === "EXAM" && !rest.durationMin) return { errors: { durationMin: "Timed exams need a duration." } };
  return { data: { ...rest, durationMin: rest.mode === "EXAM" ? rest.durationMin : null, opensAt, closesAt } };
}

const shuffle = <T,>(list: T[]) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

/** kind + chapter/subject of a test, checked to belong to the course. */
async function parseClassification(
  formData: FormData,
  courseSlug: string,
): Promise<{ data: { kind: string; topicId: number | null; subjectId: number | null }; errors?: undefined } | { data?: undefined; errors: Record<string, string> }> {
  const kind = String(formData.get("kind") ?? "CHAPTER");
  if (!(testKinds as string[]).includes(kind)) return { errors: { kind: "Choose what the test covers." } };
  const topicId = kind === "CHAPTER" ? idOf(formData, "topicId") : null;
  const subjectId = kind === "SUBJECT" ? idOf(formData, "subjectId") : null;
  if (kind === "CHAPTER" && !(topicId && (await prisma.topic.findFirst({ where: { id: topicId, course: courseSlug } }))))
    return { errors: { topicId: "Select a chapter." } };
  if (kind === "SUBJECT" && !(subjectId && (await prisma.subject.findFirst({ where: { id: subjectId, course: courseSlug } }))))
    return { errors: { subjectId: "Select a subject." } };
  return { data: { kind, topicId, subjectId } };
}

/** Question pool for a test: its chapter, its subject, or the whole course. */
function poolWhere(courseSlug: string, c: { topicId: number | null; subjectId: number | null }): Prisma.QuestionWhereInput {
  if (c.topicId) return { course: courseSlug, topicId: c.topicId };
  if (c.subjectId) return { course: courseSlug, topic: { unit: { subjectId: c.subjectId } } };
  return { course: courseSlug };
}

/** Random pick spread evenly across subjects (round-robin), so a mock test covers the whole syllabus. */
function balancedPick(pool: { id: number; subjectId: number | null }[], count: number) {
  const groups = [...Map.groupBy(shuffle(pool), (q) => q.subjectId ?? 0).values()];
  const picked: { id: number }[] = [];
  for (let i = 0; picked.length < count && groups.some((g) => g.length > i); i++) {
    for (const g of groups) if (g[i] && picked.length < count) picked.push(g[i]);
  }
  return shuffle(picked);
}

export async function createTest(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const settings = parseTestSettings(formData);
  if (!settings.data) return { status: "error", errors: settings.errors };
  const parsed = z
    .object({
      course,
      difficulty: z.enum(["", ...DIFFICULTIES]).default(""),
      count: z.coerce.number("Enter how many questions.").int().min(0, "0 or more.").max(200, "At most 200 questions."),
    })
    .safeParse({ ...Object.fromEntries(formData), difficulty: formData.get("difficulty") ?? "" });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const { course: courseSlug, difficulty, count } = parsed.data;
  const cls = await parseClassification(formData, courseSlug);
  if (!cls.data) return { status: "error", errors: cls.errors };

  const pool = await prisma.question.findMany({
    where: { ...poolWhere(courseSlug, cls.data), ...(difficulty ? { difficulty } : {}) },
    select: { id: true, topic: { select: { unit: { select: { subjectId: true } } } } },
  });
  if (count > 0 && pool.length === 0) {
    return { status: "error", message: "No questions match in the bank. Add questions first, or create with 0 and pick them by hand." };
  }
  const picked =
    cls.data.kind === "MOCK"
      ? balancedPick(pool.map((q) => ({ id: q.id, subjectId: q.topic?.unit?.subjectId ?? null })), count)
      : shuffle(pool).slice(0, count);

  const test = await prisma.test.create({
    data: {
      ...settings.data,
      ...cls.data,
      course: courseSlug,
      published: formData.get("publish") === "on" && picked.length > 0,
      questions: { create: picked.map((q, position) => ({ questionId: q.id, position })) },
    },
  });
  redirect(`/admin/tests/${test.id}?created=${picked.length}&asked=${count}`);
}

export async function updateTest(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const test = id && (await prisma.test.findFirst({ where: { id, ownerId: null } }));
  if (!test) return { status: "error", message: "Test not found." };
  const settings = parseTestSettings(formData);
  if (!settings.data) return { status: "error", errors: settings.errors };
  const cls = await parseClassification(formData, test.course);
  if (!cls.data) return { status: "error", errors: cls.errors };
  await prisma.test.update({ where: { id: test.id }, data: { ...settings.data, ...cls.data } });
  refresh();
  return { status: "success", message: "Test settings saved." };
}

/** Hand-picked questions from the bank, appended to the end of the test. */
export async function addTestQuestions(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const test = id && (await prisma.test.findUnique({ where: { id }, include: { questions: { select: { questionId: true, position: true } } } }));
  if (!test) return;
  const have = new Set(test.questions.map((q) => q.questionId));
  const ids = [...new Set(formData.getAll("qid").map(Number))].filter((n) => Number.isInteger(n) && !have.has(n));
  const valid = await prisma.question.findMany({ where: { id: { in: ids }, course: test.course }, select: { id: true } });
  const start = Math.max(-1, ...test.questions.map((q) => q.position)) + 1;
  const order = new Map(ids.map((qid, i) => [qid, i]));
  await prisma.testQuestion.createMany({
    data: valid.map((q) => ({ testId: test.id, questionId: q.id, position: start + (order.get(q.id) ?? 0) })),
  });
  refresh();
}

/** Adds N more random questions (not already in the test) matching the filters. */
export async function addRandomTestQuestions(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const test = id && (await prisma.test.findUnique({ where: { id }, include: { questions: { select: { questionId: true, position: true } } } }));
  if (!test) return;
  const count = Math.min(200, Math.max(0, Number(formData.get("count")) || 0));
  const topicId = Number(formData.get("topicId")) || null;
  const difficulty = String(formData.get("difficulty") ?? "");
  const pool = await prisma.question.findMany({
    where: {
      course: test.course,
      id: { notIn: test.questions.map((q) => q.questionId) },
      ...(topicId ? { topicId } : {}),
      ...((DIFFICULTIES as readonly string[]).includes(difficulty) ? { difficulty } : {}),
    },
    select: { id: true },
  });
  const start = Math.max(-1, ...test.questions.map((q) => q.position)) + 1;
  await prisma.testQuestion.createMany({
    data: shuffle(pool)
      .slice(0, count)
      .map((q, i) => ({ testId: test.id, questionId: q.id, position: start + i })),
  });
  refresh();
}

export async function removeTestQuestion(formData: FormData) {
  await requireUser("ADMIN");
  const testId = idOf(formData);
  const questionId = idOf(formData, "questionId");
  if (!testId || !questionId) return;
  await prisma.testQuestion.deleteMany({ where: { testId, questionId } });
  refresh();
}

export async function shuffleTestQuestions(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  const rows = shuffle(await prisma.testQuestion.findMany({ where: { testId: id } }));
  await prisma.$transaction(
    rows.map((r, position) => prisma.testQuestion.update({ where: { testId_questionId: { testId: id, questionId: r.questionId } }, data: { position } })),
  );
  refresh();
}

/** Copies a test (settings + same questions) as a new draft — e.g. for a re-test. */
export async function duplicateTest(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const test = id && (await prisma.test.findFirst({ where: { id, ownerId: null }, include: { questions: true } }));
  if (!test) return;
  const copy = await prisma.test.create({
    data: {
      course: test.course,
      kind: test.kind,
      topicId: test.topicId,
      subjectId: test.subjectId,
      title: `${test.title} (copy)`.slice(0, 150),
      instructions: test.instructions,
      mode: test.mode,
      durationMin: test.durationMin,
      marksPerQ: test.marksPerQ,
      negative: test.negative,
      maxAttempts: test.maxAttempts,
      questions: { create: test.questions.map((q) => ({ questionId: q.questionId, position: q.position })) },
    },
  });
  redirect(`/admin/tests/${copy.id}`);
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
  if (formData.get("back")) redirect(String(formData.get("back")).startsWith("/admin/") ? String(formData.get("back")) : "/admin/tests");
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
  await recordActivity(user.id);
  refresh();
}

/** Grace period after the timer ends, for slow networks during auto-submit. */
const SUBMIT_GRACE_MS = 2 * 60 * 1000;

/** Tests a student may open: published academy tests of their course, or their own practice quizzes. */
const visibleTests = (user: { id: number; course: string | null }) => ({
  course: user.course ?? "",
  OR: [{ published: true, ownerId: null }, { ownerId: user.id }],
});

export async function startAttempt(formData: FormData) {
  const user = await requireUser("STUDENT");
  const id = idOf(formData);
  const test = id
    ? await prisma.test.findFirst({
        where: { id, ...visibleTests(user) },
        include: { _count: { select: { questions: true } } },
      })
    : null;
  if (!test || test._count.questions === 0) redirect("/student/tests");

  // Resume an unfinished attempt if it is still running.
  const open = await prisma.attempt.findFirst({ where: { testId: test.id, userId: user.id, submittedAt: null }, orderBy: { startedAt: "desc" } });
  if (open && (!test.durationMin || Date.now() < open.startedAt.getTime() + test.durationMin * 60_000)) {
    redirect(`/student/tests/attempt/${open.id}`);
  }
  if (open) await finishAttempt(open.id, user.id, parseAnswers(open.answers));

  if (testStatus(test) !== "OPEN") redirect("/student/tests");
  if (test.maxAttempts) {
    const used = await prisma.attempt.count({ where: { testId: test.id, userId: user.id, submittedAt: { not: null } } });
    if (used >= test.maxAttempts) redirect("/student/tests");
  }

  const attempt = await prisma.attempt.create({ data: { testId: test.id, userId: user.id, total: test._count.questions } });
  await recordActivity(user.id);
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
  const result = grade(questions, clean, attempt.test);
  await recordActivity(userId);
  return prisma.attempt.update({
    where: { id: attempt.id },
    data: { answers: JSON.stringify(clean), ...result, total: questions.length, submittedAt: new Date() },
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

/** Student builds a personal quiz from the bank, their mistakes or saved questions, and starts it at once. */
export async function createPracticeQuiz(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  const user = await requireUser("STUDENT");
  const courseSlug = user.course ?? "";
  const parsed = z
    .object({
      source: z.enum(["bank", "mistakes", "saved"], "Choose where questions come from."),
      topicId: optionalId,
      difficulty: z.enum(["", ...DIFFICULTIES]).default(""),
      count: z.coerce.number("Choose the number of questions.").int().min(5, "At least 5.").max(100, "At most 100."),
      timer: z.coerce.number().int().min(0).max(180).default(0),
    })
    .safeParse({ ...Object.fromEntries(formData), difficulty: formData.get("difficulty") ?? "" });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };
  const { source, topicId, difficulty, count, timer } = parsed.data;

  const filter = { course: courseSlug, ...(topicId ? { topicId } : {}), ...(difficulty ? { difficulty } : {}) };
  let ids: number[];
  if (source === "mistakes") {
    const wrong = await mistakeIds(user.id);
    const ok = await prisma.question.findMany({ where: { id: { in: wrong }, ...filter }, select: { id: true } });
    ids = ok.map((q) => q.id);
  } else if (source === "saved") {
    const saved = await prisma.bookmark.findMany({ where: { userId: user.id, question: filter }, select: { questionId: true } });
    ids = saved.map((b) => b.questionId);
  } else {
    ids = (await prisma.question.findMany({ where: filter, select: { id: true } })).map((q) => q.id);
  }
  if (ids.length === 0) {
    const why = { bank: "No questions match these filters yet.", mistakes: "No mistakes to practise — great job!", saved: "You have not saved any questions yet." };
    return { status: "error", message: why[source] };
  }
  const picked = shuffle(ids).slice(0, count);
  const label = { bank: "Question bank", mistakes: "My mistakes", saved: "Saved questions" }[source];

  const test = await prisma.test.create({
    data: {
      course: courseSlug,
      topicId,
      ownerId: user.id,
      title: `${label} · ${picked.length} Qs`,
      mode: timer > 0 ? "EXAM" : "PRACTICE",
      durationMin: timer > 0 ? timer : null,
      questions: { create: picked.map((questionId, position) => ({ questionId, position })) },
    },
  });
  const attempt = await prisma.attempt.create({ data: { testId: test.id, userId: user.id, total: picked.length } });
  await recordActivity(user.id);
  redirect(`/student/tests/attempt/${attempt.id}`);
}
