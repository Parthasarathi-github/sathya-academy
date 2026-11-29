import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageSkeleton, PageTitle, StatCard } from "@/components/portal/PortalShell";
import { StatusBadge, courseName, formatDate } from "@/components/portal/admin-ui";
import { Icon } from "@/components/icons";
import { istDay } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { daysAgo, rupees } from "@/lib/content";
import { prisma } from "@/lib/db";
import { monthStartIST } from "@/lib/fees";
import { attemptPercent } from "@/lib/progress";

export const metadata: Metadata = { title: "Admin dashboard" };

async function getDashboardData() {
  const weekAgo = daysAgo(7);
  return Promise.all([
    prisma.user.count({ where: { role: "STUDENT", active: true } }),
    prisma.enquiry.count({ where: { status: "NEW" } }),
    prisma.enrollment.count({ where: { status: "PENDING" } }),
    Promise.all([
      prisma.enquiry.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.enrollment.count({ where: { createdAt: { gte: weekAgo } } }),
    ]).then(([a, b]) => a + b),
    prisma.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.enrollment.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    Promise.all([
      prisma.activity.count({ where: { day: istDay(), user: { role: "STUDENT" } } }),
      prisma.payment.aggregate({ where: { paidOn: { gte: monthStartIST() } }, _sum: { amount: true } }).then((r) => r._sum.amount ?? 0),
      prisma.doubt.count({ where: { answeredAt: null } }),
      prisma.attempt.count({ where: { submittedAt: { gte: weekAgo } } }),
      prisma.attempt.findMany({
        where: { submittedAt: { not: null }, test: { ownerId: null } },
        orderBy: { submittedAt: "desc" },
        take: 6,
        include: { user: { select: { id: true, name: true } }, test: { select: { id: true, title: true, marksPerQ: true } } },
      }),
    ]),
  ]);
}

async function Dashboard() {
  const user = await requireUser("ADMIN");
  const [activeStudents, newEnquiries, pendingEnrollments, leadsThisWeek, recentEnquiries, recentEnrollments, [activeToday, feesMonth, openDoubts, attemptsWeek, recentAttempts]] =
    await getDashboardData();

  const recent = [
    ...recentEnquiries.map((e) => ({ ...e, kind: "Call-back" })),
    ...recentEnrollments.map((e) => ({ ...e, kind: "Enroll" })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 6);

  return (
    <>
      <PageTitle
        title={`Welcome, ${user.name.split(" ")[0]}`}
        subtitle="Here is what is happening at the academy."
        action={
          <Link href="/admin/students" className="inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-800">
            <Icon name="plus" className="h-4 w-4" /> Add student
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Active students" value={activeStudents} icon="users" />
        <StatCard label="New call-back requests" value={newEnquiries} icon="phone" hint="Waiting for a call" />
        <StatCard label="Pending enrollments" value={pendingEnrollments} icon="inbox" hint="Waiting for a call" />
        <StatCard label="Leads this week" value={leadsThisWeek} icon="chart" hint="From the website" />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Studied today" value={activeToday} icon="flame" hint={`of ${activeStudents} students`} />
        <StatCard label="Fees this month" value={rupees(feesMonth)} icon="receipt" hint="Collected" />
        <StatCard label="Open doubts" value={openDoubts} icon="chat" hint="Waiting for a reply" />
        <StatCard label="Tests this week" value={attemptsWeek} icon="clipboard" hint="Attempts submitted" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-ink-900">Latest test results</h2>
            <Link href="/admin/tests" className="text-sm font-semibold text-ink-600 hover:text-ink-900">
              Tests
            </Link>
          </div>
          {recentAttempts.length === 0 ? (
            <p className="mt-6 text-sm text-ink-500">No academy tests taken yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-sand-200">
              {recentAttempts.map((a) => {
                const pct = attemptPercent(a, a.test.marksPerQ);
                return (
                  <li key={a.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="min-w-0 flex-1">
                      <Link href={`/admin/students/${a.user.id}`} className="block truncate font-semibold text-ink-900 hover:text-brand-700">
                        {a.user.name}
                      </Link>
                      <Link href={`/admin/tests/${a.test.id}`} className="block truncate text-xs text-ink-500 hover:text-ink-800">
                        {a.test.title}
                      </Link>
                    </span>
                    <span className={`font-semibold ${pct >= 60 ? "text-brand-700" : pct >= 35 ? "text-gold-600" : "text-red-600"}`}>{pct}%</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold text-ink-900">Quick actions</h2>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {[
              { href: "/admin/videos", label: "Add a class", icon: "video" as const },
              { href: "/admin/tests", label: "Create a test", icon: "clipboard" as const },
              { href: "/admin/questions", label: "Add questions", icon: "target" as const },
              { href: "/admin/notices", label: "Post a notice", icon: "bell" as const },
              { href: "/admin/doubts", label: "Reply to doubts", icon: "chat" as const },
              { href: "/admin/fees", label: "Fee dues", icon: "receipt" as const },
            ].map((q) => (
              <Link key={q.href} href={q.href} className="flex items-center gap-2 rounded-xl border border-sand-200 px-3 py-2.5 font-semibold text-ink-700 hover:border-ink-400">
                <Icon name={q.icon} className="h-4 w-4 text-brand-700" /> {q.label}
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-ink-900">Latest from the website</h2>
          <Link href="/admin/leads" className="text-sm font-semibold text-ink-600 hover:text-ink-900">
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="mt-6 text-sm text-ink-500">No requests yet. They will appear here as soon as someone fills a form on the website.</p>
        ) : (
          <ul className="mt-4 divide-y divide-sand-200">
            {recent.map((r) => (
              <li key={`${r.kind}-${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink-900">{r.name}</span>
                  <span className="block truncate text-xs text-ink-500">
                    {r.kind} · {courseName(r.course)} · {formatDate(r.createdAt)}
                  </span>
                </span>
                <a href={`tel:+91${r.phone}`} className="text-sm font-medium text-brand-700">
                  {r.phone}
                </a>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

export default function AdminHome() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}
