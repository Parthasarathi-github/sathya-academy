"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { PortalFormState } from "@/app/portal-actions";
import { requireUser } from "@/lib/auth";
import { courseSlugs } from "@/lib/content";
import { prisma } from "@/lib/db";
import { receiptNo } from "@/lib/fees";

/* Admin: student profile, fees, doubts. */

const fieldErrors = (error: z.ZodError) => Object.fromEntries(error.issues.map((i) => [String(i.path[0]), i.message]));

const idOf = (formData: FormData, key = "id") => {
  const id = Number(formData.get(key));
  return Number.isInteger(id) && id > 0 ? id : null;
};

/** `<input type="date">` value as midnight India time. */
const istDay = (value: string) => {
  const d = new Date(`${value}T00:00:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d;
};

const optionalDate = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const d = istDay(v);
    if (!d) ctx.addIssue({ code: "custom", message: "Pick a valid date." });
    return d;
  });

export async function updateStudent(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id || !(await prisma.user.findFirst({ where: { id, role: "STUDENT" } }))) return { status: "error", message: "Student not found." };
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Enter the student's name.").max(100),
      phone: z
        .string()
        .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, ""))
        .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number.")),
      course: z.enum(courseSlugs, "Select a course."),
      email: z.union([z.literal(""), z.email("Enter a valid email.").max(120)]),
      city: z.string().trim().max(60),
      feeTotal: z.coerce.number("Enter the fee in rupees.").int("Whole rupees only.").min(0).max(10_000_000),
      feeDueOn: optionalDate,
      adminNote: z.string().trim().max(2000),
    })
    .safeParse({
      ...Object.fromEntries(formData),
      email: String(formData.get("email") ?? "").trim(),
      city: formData.get("city") ?? "",
      adminNote: formData.get("adminNote") ?? "",
      feeTotal: formData.get("feeTotal") || "0",
    });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };
  const { email, city, ...rest } = parsed.data;
  await prisma.user.update({ where: { id }, data: { ...rest, email: email || null, city: city || null } });
  refresh();
  return { status: "success", message: "Student details saved." };
}

export async function recordPayment(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const userId = idOf(formData, "userId");
  if (!userId || !(await prisma.user.findFirst({ where: { id: userId, role: "STUDENT" } }))) return { status: "error", message: "Select a student." };
  const parsed = z
    .object({
      amount: z.coerce.number("Enter the amount.").int("Whole rupees only.").min(1, "Enter the amount.").max(10_000_000),
      method: z.enum(["CASH", "UPI", "BANK", "CARD"], "Choose how it was paid."),
      paidOn: z.string().min(1, "Pick the date.").transform((v, ctx) => {
        const d = istDay(v);
        if (!d) ctx.addIssue({ code: "custom", message: "Pick a valid date." });
        return d as Date;
      }),
      reference: z.string().trim().max(100),
      note: z.string().trim().max(500),
      nextDueOn: optionalDate,
    })
    .safeParse({ ...Object.fromEntries(formData), reference: formData.get("reference") ?? "", note: formData.get("note") ?? "" });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const { nextDueOn, ...data } = parsed.data;
  const [payment] = await prisma.$transaction([
    prisma.payment.create({ data: { ...data, userId } }),
    ...(nextDueOn !== null || formData.get("clearDue") === "on"
      ? [prisma.user.update({ where: { id: userId }, data: { feeDueOn: nextDueOn } })]
      : []),
  ]);
  refresh();
  return { status: "success", message: `Payment saved. Receipt no. ${receiptNo(payment.id)}.` };
}

export async function deletePayment(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  await prisma.payment.deleteMany({ where: { id } });
  refresh();
}

export async function answerDoubt(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const id = idOf(formData);
  const answer = String(formData.get("answer") ?? "").trim();
  if (!id) return { status: "error", message: "Doubt not found." };
  if (answer.length < 2) return { status: "error", errors: { answer: "Write a reply." } };
  if (answer.length > 4000) return { status: "error", errors: { answer: "Keep the reply under 4000 characters." } };
  await prisma.doubt.update({ where: { id }, data: { answer, answeredAt: new Date() } });
  refresh();
  return { status: "success", message: "Reply sent." };
}

export async function deleteDoubt(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  await prisma.doubt.deleteMany({ where: { id } });
  refresh();
}

/* ---------- leads: call notes ---------- */

const LEAD_STATUSES = {
  ENQUIRY: ["NEW", "CONTACTED", "DEMO_DONE", "JOINED", "CLOSED"],
  ENROLLMENT: ["PENDING", "CONTACTED", "JOINED", "CLOSED"],
} as const;

/** Saves a call note and optionally updates the lead's status and next follow-up date. */
export async function addLeadNote(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  const admin = await requireUser("ADMIN");
  const kind = formData.get("kind") === "ENROLLMENT" ? "ENROLLMENT" : "ENQUIRY";
  const leadId = idOf(formData, "leadId");
  const lead = leadId && (kind === "ENQUIRY" ? await prisma.enquiry.findUnique({ where: { id: leadId } }) : await prisma.enrollment.findUnique({ where: { id: leadId } }));
  if (!lead) return { status: "error", message: "Request not found." };

  const parsed = z
    .object({
      text: z.string().trim().max(2000, "Keep the note under 2000 characters."),
      status: z.union([z.literal(""), z.enum(LEAD_STATUSES[kind], "Choose a status.")]),
      followUpOn: optionalDate,
    })
    .safeParse({ text: formData.get("text") ?? "", status: formData.get("status") ?? "", followUpOn: formData.get("followUpOn") ?? "" });
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };
  const { text, status, followUpOn } = parsed.data;
  const clearFollowUp = formData.get("clearFollowUp") === "on" || status === "JOINED" || status === "CLOSED";
  if (!text && !status && !followUpOn && !clearFollowUp) return { status: "error", errors: { text: "Write what you discussed." } };

  const data = {
    ...(status ? { status } : {}),
    ...(followUpOn ? { followUpOn } : clearFollowUp ? { followUpOn: null } : {}),
  };
  await prisma.$transaction([
    ...(text ? [prisma.leadNote.create({ data: { kind, leadId: lead.id, text, author: admin.name } })] : []),
    ...(Object.keys(data).length
      ? [kind === "ENQUIRY" ? prisma.enquiry.update({ where: { id: lead.id }, data }) : prisma.enrollment.update({ where: { id: lead.id }, data })]
      : []),
  ]);
  refresh();
  return { status: "success", message: text ? "Note saved." : "Updated." };
}

export async function deleteLeadNote(formData: FormData) {
  await requireUser("ADMIN");
  const id = idOf(formData);
  if (!id) return;
  await prisma.leadNote.deleteMany({ where: { id } });
  refresh();
}
