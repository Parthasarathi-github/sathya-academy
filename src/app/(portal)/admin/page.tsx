import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageSkeleton, PageTitle, StatCard } from "@/components/portal/PortalShell";
import { StatusBadge, courseName, formatDate } from "@/components/portal/admin-ui";
import { Icon } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Admin dashboard" };

async function getDashboardData() {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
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
  ]);
}

async function Dashboard() {
  const user = await requireUser("ADMIN");
  const [activeStudents, newEnquiries, pendingEnrollments, leadsThisWeek, recentEnquiries, recentEnrollments] = await getDashboardData();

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
