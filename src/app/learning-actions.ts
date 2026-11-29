"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { PortalFormState } from "@/app/portal-actions";
import { requireUser } from "@/lib/auth";
import { recordActivity } from "@/lib/activity";
import { prisma } from "@/lib/db";

/* Student-side learning tools: saved questions, class notes, doubts, profile. */

/** Saves / un-saves a question for revision. Returns the new state. */
export async function toggleBookmark(questionId: number): Promise<boolean> {
  const user = await requireUser("STUDENT");
  if (!Number.isInteger(questionId)) return false;
  const question = await prisma.question.findFirst({ where: { id: questionId, course: user.course ?? "" }, select: { id: true } });
  if (!question) return false;
  const key = { userId_questionId: { userId: user.id, questionId } };
  if (await prisma.bookmark.findUnique({ where: key })) {
    await prisma.bookmark.delete({ where: key });
    return false;
  }
  await prisma.bookmark.create({ data: { userId: user.id, questionId } });
  return true;
}

/** Autosaved private note on a class video (empty text deletes it). */
export async function saveVideoNote(videoId: number, body: string): Promise<{ ok: boolean }> {
  const user = await requireUser("STUDENT");
  const text = String(body ?? "").slice(0, 5000);
  const video = await prisma.video.findFirst({ where: { id: videoId, topic: { course: user.course ?? "" } }, select: { id: true } });
  if (!video) return { ok: false };
  const key = { userId_videoId: { userId: user.id, videoId } };
  if (!text.trim()) await prisma.videoNote.deleteMany({ where: { userId: user.id, videoId } });
  else await prisma.videoNote.upsert({ where: key, create: { userId: user.id, videoId, body: text }, update: { body: text } });
  return { ok: true };
}

const MAX_OPEN_DOUBTS = 10;

export async function askDoubt(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  const user = await requireUser("STUDENT");
  const parsed = z
    .object({
      question: z.string().trim().min(10, "Please describe your doubt (at least 10 characters).").max(2000, "Keep it under 2000 characters."),
      videoId: z
        .string()
        .optional()
        .transform((v) => (v ? Number(v) : null)),
    })
    .safeParse({ question: formData.get("question") ?? "", videoId: formData.get("videoId") || undefined });
  if (!parsed.success) return { status: "error", errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };

  const open = await prisma.doubt.count({ where: { userId: user.id, answeredAt: null } });
  if (open >= MAX_OPEN_DOUBTS) return { status: "error", message: `You have ${open} unanswered doubts. Please wait for replies before asking more.` };

  const videoId =
    parsed.data.videoId && (await prisma.video.findFirst({ where: { id: parsed.data.videoId, topic: { course: user.course ?? "" } }, select: { id: true } }))
      ? parsed.data.videoId
      : null;
  await prisma.doubt.create({ data: { userId: user.id, course: user.course ?? "", question: parsed.data.question, videoId } });
  await recordActivity(user.id);
  refresh();
  return { status: "success", message: "Doubt sent. Your teacher will reply here soon." };
}

export async function updateMyProfile(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  const user = await requireUser("STUDENT");
  const parsed = z
    .object({
      email: z.union([z.literal(""), z.email("Enter a valid email.").max(120)]),
      city: z.string().trim().max(60, "Too long."),
    })
    .safeParse({ email: String(formData.get("email") ?? "").trim(), city: formData.get("city") ?? "" });
  if (!parsed.success) return { status: "error", errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  await prisma.user.update({ where: { id: user.id }, data: { email: parsed.data.email || null, city: parsed.data.city || null } });
  refresh();
  return { status: "success", message: "Profile saved." };
}
