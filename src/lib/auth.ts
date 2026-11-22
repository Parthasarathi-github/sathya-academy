import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/db";

export const SESSION_COOKIE = "sa_session";
const SESSION_DAYS = 30;
const DEVICE_COOKIE = "sa_device";
const DEVICE_COOKIE_DAYS = 400; // browsers' maximum; refreshed on every login

export type Role = "STUDENT" | "ADMIN";
export type CurrentUser = {
  id: number;
  name: string;
  username: string;
  phone: string | null;
  role: Role;
  course: string | null;
  mustChangePassword: boolean;
};

export const homeFor = (role: Role) => (role === "ADMIN" ? "/admin" : "/student");

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function deviceLabel(userAgent: string) {
  const os = /android/i.test(userAgent)
    ? "Android"
    : /iphone|ipad/i.test(userAgent)
      ? "iPhone/iPad"
      : /windows/i.test(userAgent)
        ? "Windows"
        : /mac os/i.test(userAgent)
          ? "Mac"
          : /linux/i.test(userAgent)
            ? "Linux"
            : "Unknown device";
  const browser = /edg\//i.test(userAgent)
    ? "Edge"
    : /chrome|crios/i.test(userAgent)
      ? "Chrome"
      : /firefox|fxios/i.test(userAgent)
        ? "Firefox"
        : /safari/i.test(userAgent)
          ? "Safari"
          : "Browser";
  return `${os} · ${browser}`;
}

/**
 * Students may only log in from registered browsers (User.maxDevices, default 1).
 * The first login(s) register the browser; after that, other browsers are refused
 * until an admin resets the devices or allows another one.
 */
export async function checkStudentDevice(userId: number, maxDevices: number): Promise<boolean> {
  const jar = await cookies();
  const key = jar.get(DEVICE_COOKIE)?.value ?? randomBytes(32).toString("base64url");
  const keyHash = hashToken(key);

  const known = await prisma.device.findUnique({ where: { userId_keyHash: { userId, keyHash } } });
  if (known) {
    await prisma.device.update({ where: { id: known.id }, data: { lastSeenAt: new Date() } });
  } else {
    const count = await prisma.device.count({ where: { userId } });
    if (count >= maxDevices) return false;
    const userAgent = (await headers()).get("user-agent") ?? "";
    await prisma.device.create({ data: { userId, keyHash, label: deviceLabel(userAgent) } });
  }

  jar.set(DEVICE_COOKIE, key, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DEVICE_COOKIE_DAYS * 24 * 60 * 60,
  });
  return true;
}

export async function createSession(userId: number, role: Role) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const userAgent = (await headers()).get("user-agent")?.slice(0, 300) ?? null;

  await prisma.$transaction([
    // Students may stay logged in on one device only; a new login signs out the old one.
    ...(role === "STUDENT" ? [prisma.session.deleteMany({ where: { userId } })] : []),
    prisma.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } }),
    prisma.session.create({ data: { id: hashToken(token), userId, userAgent, expiresAt } }),
    prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } }),
  ]);

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { id: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

/** Returns the logged-in user, or null. Reads the request cookie, so call it inside <Suspense>. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Session checks compare against the current time, so they must run per request, never in a prerender.
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date() || !session.user.active) return null;

  const { id, name, username, phone, role, course, mustChangePassword } = session.user;
  return { id, name, username, phone, role: role as Role, course, mustChangePassword };
}

/**
 * Guards a portal page or server action. Redirects to /login when signed out,
 * to the user's own portal on a role mismatch, and to /change-password on first login.
 */
export async function requireUser(role?: Role, { allowPasswordChange = false } = {}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword && !allowPasswordChange) redirect("/change-password");
  if (role && user.role !== role) redirect(homeFor(user.role));
  return user;
}
