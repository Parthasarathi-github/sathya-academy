import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/portal-actions";
import { Icon } from "@/components/icons";
import { Card, PageSkeleton, PageTitle, ProgressBar, SectionTitle, StatCard } from "@/components/portal/PortalShell";
import { courseName, formatDate, formatDay } from "@/components/portal/admin-ui";
import { ProfileForm } from "@/components/portal/student-forms";
import { Avatar, buttonClass } from "@/components/ui";
import { site } from "@/content/site";
import { requireUser } from "@/lib/auth";
import { studyStreak } from "@/lib/activity";
import { percent, rupees } from "@/lib/content";
import { prisma } from "@/lib/db";
import { feeSummary, receiptNo } from "@/lib/fees";

export const metadata: Metadata = { title: "My profile" };

async function Profile() {
  const me = await requireUser("STUDENT");
  const [user, fees, streak] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: me.id },
      select: { email: true, city: true, createdAt: true, devices: { orderBy: { lastSeenAt: "desc" }, select: { id: true, label: true, lastSeenAt: true } } },
    }),
    feeSummary(me.id),
    studyStreak(me.id),
  ]);

  return (
    <>
      <PageTitle title="My profile" subtitle="Your details, fees and devices." />

      <Card tone="dark" className="flex flex-wrap items-center gap-5">
        <Avatar name={me.name} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl font-semibold">{me.name}</h2>
          <p className="mt-1 text-sm text-white/60">
            {courseName(me.course)} · ID {me.username}
          </p>
          <p className="mt-1 text-xs text-white/40">Joined {formatDay(user.createdAt)}</p>
        </div>
        <div className="flex w-full gap-8 border-t border-white/10 pt-4 sm:w-auto sm:gap-6 sm:border-0 sm:pt-0 sm:text-center">
          <div>
            <p className="font-display text-2xl font-semibold text-gold-300">{streak.current}</p>
            <p className="text-xs text-white/50">day streak</p>
          </div>
          <div>
            <p className="font-display text-2xl font-semibold">{streak.totalDays}</p>
            <p className="text-xs text-white/50">study days</p>
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Contact details</SectionTitle>
          <dl className="mb-5 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-ink-500">Phone</dt>
              <dd className="font-medium text-ink-900">{me.phone ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">Course</dt>
              <dd className="font-medium text-ink-900">{courseName(me.course)}</dd>
            </div>
          </dl>
          <ProfileForm email={user.email ?? ""} city={user.city ?? ""} />
          <p className="mt-4 text-xs text-ink-400">To change your name, phone or course, please contact the office.</p>
        </Card>

        <Card>
          <SectionTitle>Fees</SectionTitle>
          {fees.total === 0 && fees.payments.length === 0 ? (
            <p className="text-sm text-ink-500">Fee details will appear here once the office updates them.</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <StatCard label="Course fee" value={rupees(fees.total)} icon="receipt" />
                <StatCard label="Paid" value={rupees(fees.paid)} icon="check" />
                <StatCard label="Balance" value={rupees(fees.balance)} icon="clock" />
              </div>
              {fees.total > 0 && <ProgressBar value={percent(fees.paid, fees.total)} label="Fees paid" className="mt-4" />}
              {fees.dueOn && (
                <p className={`mt-4 rounded-2xl px-4 py-3 text-sm ${fees.overdue ? "bg-red-50 text-red-700" : "bg-gold-50 text-ink-700"}`}>
                  {fees.overdue ? "Overdue since" : "Next payment due on"} <b>{formatDay(fees.dueOn)}</b>. Pay at the office or contact {site.contact.phone}.
                </p>
              )}
              {fees.payments.length > 0 && (
                <ul className="mt-5 divide-y divide-sand-200">
                  {fees.payments.map((p) => (
                    <li key={p.id}>
                      <Link href={`/student/fees/receipt/${p.id}`} className="flex items-center gap-3 py-3 text-sm hover:text-brand-700">
                        <Icon name="receipt" className="h-4 w-4 text-ink-400" />
                        <span className="flex-1">
                          {formatDay(p.paidOn)} <span className="text-xs text-ink-400">· {receiptNo(p.id)}</span>
                        </span>
                        <span className="font-semibold">{rupees(p.amount)} →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </Card>

        <Card>
          <SectionTitle>Security</SectionTitle>
          <p className="text-sm text-ink-600">Your account works on one device at a time to keep classes private.</p>
          <ul className="mt-3 divide-y divide-sand-200">
            {user.devices.map((d) => (
              <li key={d.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="font-medium text-ink-800">{d.label}</span>
                <span className="text-xs text-ink-400">Last used {formatDate(d.lastSeenAt)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-400">Changed your phone? Ask the office to reset your device.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/change-password" className={buttonClass("outline")}>
              <Icon name="lock" className="h-4 w-4" /> Change password
            </Link>
            <form action={logout}>
              <button className={buttonClass("outline")}>
                <Icon name="logout" className="h-4 w-4" /> Log out
              </button>
            </form>
          </div>
        </Card>

        <Card>
          <SectionTitle>Help</SectionTitle>
          <div className="space-y-3 text-sm">
            <Link href="/student/doubts" className="flex items-center gap-3 rounded-2xl bg-sand-100/70 px-4 py-3 font-medium text-ink-800 hover:bg-sand-200">
              <Icon name="chat" className="h-5 w-5 text-brand-600" /> Ask a doubt to your teacher
            </Link>
            <a href={`https://wa.me/${site.contact.whatsapp}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl bg-sand-100/70 px-4 py-3 font-medium text-ink-800 hover:bg-sand-200">
              <Icon name="phone" className="h-5 w-5 text-brand-600" /> WhatsApp the office
            </a>
            <p className="text-xs text-ink-500">{site.contact.hours.en}</p>
          </div>
        </Card>
      </div>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Profile />
    </Suspense>
  );
}
