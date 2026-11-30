import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { site } from "@/content/site";
import { Icon } from "@/components/icons";
import { Card, EmptyState, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { courseName, formatDate } from "@/components/portal/admin-ui";
import { CreateStudentForm } from "@/components/portal/forms";
import { Avatar, courseOptions } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { rupees } from "@/lib/content";
import { prisma } from "@/lib/db";
import { summarise } from "@/lib/fees";

export const metadata: Metadata = { title: "Students" };

const loginUrl = `${site.url}/login`;

async function Students({ searchParams }: { searchParams: PageProps<"/admin/students">["searchParams"] }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const pick = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : undefined);
  const defaults = { name: pick("name"), phone: pick("phone"), course: pick("course") };
  const q = pick("q")?.trim() ?? "";
  const c = pick("c") ?? "";
  const show = pick("show") ?? "";

  const [students, paid] = await Promise.all([
    prisma.user.findMany({
      where: {
        role: "STUDENT",
        ...(c ? { course: c } : {}),
        ...(q ? { OR: [{ name: { contains: q } }, { username: { contains: q } }, { phone: { contains: q } }, { city: { contains: q } }] } : {}),
        ...(show === "inactive" ? { active: false } : show === "active" ? { active: true } : {}),
      },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, username: true, phone: true, course: true, city: true, active: true, mustChangePassword: true, lastLoginAt: true, feeTotal: true, feeDueOn: true },
    }),
    prisma.payment.groupBy({ by: ["userId"], _sum: { amount: true } }),
  ]);
  const paidBy = new Map(paid.map((p) => [p.userId, p._sum.amount ?? 0]));
  const rows = students
    .map((s) => ({ ...s, fees: summarise(s, paidBy.get(s.id) ?? 0) }))
    .filter((s) => (show === "dues" ? s.fees.balance > 0 : show === "overdue" ? s.fees.overdue : true));

  const filters = [
    { key: "", label: "All" },
    { key: "active", label: "Active" },
    { key: "inactive", label: "Inactive" },
    { key: "dues", label: "Fee pending" },
    { key: "overdue", label: "Overdue" },
  ];
  const href = (over: Record<string, string>) => {
    const sp = new URLSearchParams({ ...(q ? { q } : {}), ...(c ? { c } : {}), ...(show ? { show } : {}), ...over });
    for (const [k, v] of [...sp.entries()]) if (!v) sp.delete(k);
    const s = sp.toString();
    return `/admin/students${s ? `?${s}` : ""}`;
  };

  const fromLead = !!defaults.name;
  const addForm = (
    <Card className={fromLead ? "mb-6" : "mt-6"}>
      <h2 className="mb-5 font-display text-lg font-semibold text-ink-900">Add a student</h2>
      <CreateStudentForm courseOptions={courseOptions("en")} loginUrl={loginUrl} defaults={defaults} />
    </Card>
  );

  return (
    <>
      <PageTitle
        title="Students"
        subtitle="Search, open a profile to manage fees, devices and passwords."
        action={
          <a href="/api/admin/students-export" download className="inline-flex items-center gap-2 rounded-full border border-sand-300 bg-white px-4 py-2 text-sm font-semibold text-ink-700 hover:border-ink-400">
            <Icon name="download" className="h-4 w-4" /> Export CSV
          </a>
        }
      />

      {fromLead && addForm}
      <Card>
        <form className="flex flex-wrap gap-2" action="/admin/students">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search name, ID, phone, town…"
            aria-label="Search students"
            className="w-full min-w-0 rounded-full border border-sand-300 bg-white px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none sm:w-auto sm:flex-1"
          />
          <select name="c" defaultValue={c} aria-label="Course" className="min-w-0 flex-1 rounded-full border sm:flex-none border-sand-300 bg-white px-3 py-2.5 text-sm">
            <option value="">All courses</option>
            {courseOptions("en").map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {show && <input type="hidden" name="show" value={show} />}
          <button className="rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white">Search</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <Link
              key={f.key}
              href={href({ show: f.key })}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${show === f.key ? "bg-ink-900 text-white" : "bg-sand-100 text-ink-600 hover:bg-sand-200"}`}
            >
              {f.label}
            </Link>
          ))}
        </div>

        <h2 className="mt-6 font-display text-lg font-semibold text-ink-900">
          {rows.length} student{rows.length === 1 ? "" : "s"}
        </h2>
        {rows.length === 0 ? (
          <div className="mt-4">
            <EmptyState icon="users" text={q || c || show ? "No students match." : "No students yet. Add the first one below."} />
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-sand-200">
            {rows.map((s) => (
              <li key={s.id}>
                <Link href={`/admin/students/${s.id}`} className="group flex items-center gap-3 py-3">
                  <Avatar name={s.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-900 group-hover:text-brand-700">
                      {s.name}
                      {!s.active && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">Inactive</span>}
                      {s.active && s.mustChangePassword && <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[11px] font-semibold text-gold-600">Password not set</span>}
                    </p>
                    <p className="truncate text-xs text-ink-500">
                      @{s.username} · {s.phone ?? "—"} · {courseName(s.course)}
                      {s.city && ` · ${s.city}`}
                    </p>
                    <p className="text-xs text-ink-400">Last login {s.lastLoginAt ? formatDate(s.lastLoginAt) : "never"}</p>
                  </div>
                  <div className="hidden text-right text-xs sm:block">
                    {s.fees.total > 0 ? (
                      s.fees.balance > 0 ? (
                        <p className={`font-semibold ${s.fees.overdue ? "text-red-600" : "text-gold-600"}`}>
                          {rupees(s.fees.balance)} {s.fees.overdue ? "overdue" : "due"}
                        </p>
                      ) : (
                        <p className="font-semibold text-brand-700">Fees paid</p>
                      )
                    ) : (
                      <p className="text-ink-400">Fee not set</p>
                    )}
                  </div>
                  <Icon name="arrowRight" className="h-4 w-4 text-ink-300 group-hover:text-ink-900" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {!fromLead && addForm}
    </>
  );
}

export default function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Students searchParams={searchParams} />
    </Suspense>
  );
}
