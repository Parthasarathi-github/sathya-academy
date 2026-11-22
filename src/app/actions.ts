"use server";

import { z } from "zod";
import { courses } from "@/content/site";
import { prisma } from "@/lib/db";
import { getDictionary, type Dictionary } from "@/lib/dictionary";
import { hasLocale, type Locale } from "@/lib/i18n";

export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Record<string, string>;
};

type ErrorKey = keyof Pick<
  Dictionary["form"],
  "required" | "invalidPhone" | "invalidEmail" | "invalidAge" | "consentRequired"
>;

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const courseSlugs = courses.map((c) => c.slug) as [string, ...string[]];

const phone = z
  .string("required")
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "invalidPhone"));

const requiredText = (max: number) => z.string("required").trim().min(2, "required").max(max);
const optionalText = (max: number) => z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());

const consent = z.literal("on", "consentRequired");

const enquirySchema = z.object({
  name: requiredText(100),
  phone,
  age: z.preprocess(emptyToUndefined, z.coerce.number("invalidAge").int("invalidAge").min(14, "invalidAge").max(70, "invalidAge").optional()),
  city: optionalText(100),
  course: z.enum(courseSlugs, "required"),
  qualification: optionalText(100),
  message: optionalText(1000),
  consent,
});

const enrollmentSchema = z.object({
  name: requiredText(100),
  phone,
  email: z.preprocess(emptyToUndefined, z.email("invalidEmail").max(200).optional()),
  dateOfBirth: z.preprocess(emptyToUndefined, z.coerce.date("required").optional()),
  gender: z.preprocess(emptyToUndefined, z.enum(["male", "female", "other"]).optional()),
  address: optionalText(500),
  qualification: requiredText(100),
  course: z.enum(courseSlugs, "required"),
  consent,
});

function readLocale(formData: FormData): Locale {
  const value = String(formData.get("lang") ?? "en");
  return hasLocale(value) ? value : "en";
}

function toErrors(error: z.ZodError, dict: Dictionary): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    if (errors[field]) continue;
    const key = issue.message as ErrorKey;
    errors[field] = dict.form[key] ?? dict.form.required;
  }
  return errors;
}

// Bots fill every field, including the visually hidden "website" honeypot.
function isSpam(formData: FormData) {
  return String(formData.get("website") ?? "").length > 0;
}

export async function submitEnquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  const lang = readLocale(formData);
  const dict = getDictionary(lang);
  if (isSpam(formData)) return { status: "success", message: dict.form.enquirySuccess };

  const parsed = enquirySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", message: dict.form.error, errors: toErrors(parsed.error, dict) };
  }

  const { consent: _consent, ...data } = parsed.data;
  try {
    await prisma.enquiry.create({ data: { ...data, language: lang } });
  } catch (err) {
    console.error("Failed to save enquiry", err);
    return { status: "error", message: dict.form.serverError };
  }
  return { status: "success", message: dict.form.enquirySuccess };
}

export async function submitEnrollment(_prev: FormState, formData: FormData): Promise<FormState> {
  const lang = readLocale(formData);
  const dict = getDictionary(lang);
  if (isSpam(formData)) return { status: "success", message: dict.form.enrollSuccess };

  const parsed = enrollmentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", message: dict.form.error, errors: toErrors(parsed.error, dict) };
  }

  const { consent: _consent, ...data } = parsed.data;
  try {
    await prisma.enrollment.create({ data: { ...data, language: lang } });
  } catch (err) {
    console.error("Failed to save enrollment", err);
    return { status: "error", message: dict.form.serverError };
  }
  return { status: "success", message: dict.form.enrollSuccess };
}
