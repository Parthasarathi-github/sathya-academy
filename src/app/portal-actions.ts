"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { courses } from "@/content/site";
import { checkStudentDevice, createSession, destroySession, homeFor, requireUser, type Role } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generatePassword, hashPassword, verifyPassword } from "@/lib/password";

export type PortalFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Record<string, string>;
  credentials?: { name: string; username: string; password: string; phone: string | null };
};

const fieldErrors = (error: z.ZodError) =>
  Object.fromEntries(error.issues.map((i) => [String(i.path[0]), i.message]));

/* ---------- login ---------- */

// Simple in-memory lockout: 5 wrong passwords locks that username for 15 minutes.
const failedLogins = new Map<string, { count: number; until: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

// Compared against when the username does not exist, so response time does not reveal valid usernames.
const DUMMY_HASH = "scrypt$16384$00000000000000000000000000000000$" + "0".repeat(128);

export async function login(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { status: "error", message: "Enter your username and password." };

  const lock = failedLogins.get(username);
  if (lock && lock.count >= MAX_ATTEMPTS && lock.until > Date.now()) {
    return { status: "error", message: "Too many wrong attempts. Please try again after 15 minutes." };
  }

  const user = await prisma.user.findUnique({ where: { username } });
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !ok) {
    const count = (lock && lock.until > Date.now() ? lock.count : 0) + 1;
    failedLogins.set(username, { count, until: Date.now() + LOCK_MS });
    return { status: "error", message: "Wrong username or password." };
  }
  if (!user.active) return { status: "error", message: "Your account is inactive. Please contact the academy." };

  failedLogins.delete(username);
  if (user.role === "STUDENT" && !(await checkStudentDevice(user.id, user.maxDevices))) {
    return {
      status: "error",
      message: "This account is registered on another device. Please call the academy to use a new device.",
    };
  }
  await createSession(user.id, user.role as Role);
  redirect(user.mustChangePassword ? "/change-password" : homeFor(user.role as Role));
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

/* ---------- change password ---------- */

const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    next: z.string().min(8, "Use at least 8 characters.").max(100),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { path: ["confirm"], message: "Passwords do not match." })
  .refine((d) => d.next !== d.current, { path: ["next"], message: "Choose a different password." });

export async function changePassword(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  const user = await requireUser(undefined, { allowPasswordChange: true });
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const record = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(parsed.data.current, record.passwordHash))) {
    return { status: "error", errors: { current: "Current password is wrong." } };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.next), mustChangePassword: false },
  });
  redirect(homeFor(user.role));
}

/* ---------- admin: students ---------- */

const courseSlugs = courses.map((c) => c.slug) as [string, ...string[]];

const studentSchema = z.object({
  name: z.string().trim().min(2, "Enter the student's name.").max(100),
  phone: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, ""))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number.")),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => v || undefined)
    .pipe(z.string().regex(/^[a-z0-9._-]{3,30}$/, "3–30 letters, numbers, dot, dash or underscore.").optional()),
  course: z.enum(courseSlugs, "Select a course."),
});

export async function createStudent(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const parsed = studentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error) };

  const { name, phone, course } = parsed.data;
  const username = parsed.data.username ?? phone;
  if (await prisma.user.findUnique({ where: { username } })) {
    return { status: "error", errors: { username: "This username is already taken." } };
  }

  const password = generatePassword();
  const open = { phone, status: { notIn: ["JOINED", "CLOSED"] } };
  await prisma.$transaction([
    prisma.user.create({
      data: { name, phone, username, course, role: "STUDENT", passwordHash: await hashPassword(password) },
    }),
    // Their website requests are now handled, so they stop counting as pending.
    prisma.enquiry.updateMany({ where: open, data: { status: "JOINED" } }),
    prisma.enrollment.updateMany({ where: open, data: { status: "JOINED" } }),
  ]);
  refresh();
  return { status: "success", message: "Student account created.", credentials: { name, username, password, phone } };
}

async function findStudent(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return null;
  return prisma.user.findFirst({ where: { id, role: "STUDENT" } });
}

export async function resetStudentPassword(_prev: PortalFormState, formData: FormData): Promise<PortalFormState> {
  await requireUser("ADMIN");
  const student = await findStudent(formData);
  if (!student) return { status: "error", message: "Student not found." };

  const password = generatePassword();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: student.id },
      data: { passwordHash: await hashPassword(password), mustChangePassword: true },
    }),
    prisma.session.deleteMany({ where: { userId: student.id } }),
  ]);
  return {
    status: "success",
    message: "Password reset.",
    credentials: { name: student.name, username: student.username, password, phone: student.phone },
  };
}

export async function resetStudentDevices(formData: FormData) {
  await requireUser("ADMIN");
  const student = await findStudent(formData);
  if (!student) return;

  // The next login registers whichever device the student uses.
  await prisma.$transaction([
    prisma.device.deleteMany({ where: { userId: student.id } }),
    prisma.session.deleteMany({ where: { userId: student.id } }),
  ]);
  refresh();
}

export async function changeStudentDeviceLimit(formData: FormData) {
  await requireUser("ADMIN");
  const student = await findStudent(formData);
  const delta = Number(formData.get("delta"));
  if (!student || (delta !== 1 && delta !== -1)) return;

  const maxDevices = Math.min(5, Math.max(1, student.maxDevices + delta));
  const registered = await prisma.device.count({ where: { userId: student.id } });
  await prisma.$transaction([
    prisma.user.update({ where: { id: student.id }, data: { maxDevices } }),
    // Lowering the limit below the registered count clears the devices so the student re-registers.
    ...(registered > maxDevices
      ? [prisma.device.deleteMany({ where: { userId: student.id } }), prisma.session.deleteMany({ where: { userId: student.id } })]
      : []),
  ]);
  refresh();
}

export async function toggleStudentActive(formData: FormData) {
  await requireUser("ADMIN");
  const student = await findStudent(formData);
  if (!student) return;

  await prisma.$transaction([
    prisma.user.update({ where: { id: student.id }, data: { active: !student.active } }),
    ...(student.active ? [prisma.session.deleteMany({ where: { userId: student.id } })] : []),
  ]);
  refresh();
}
