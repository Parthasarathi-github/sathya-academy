import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { courseName, formatDay } from "@/components/portal/admin-ui";
import { Card, EmptyState, PageSkeleton, PageTitle, SectionTitle } from "@/components/portal/PortalShell";
import { site } from "@/content/site";
import { requireUser } from "@/lib/auth";
import { rupees } from "@/lib/content";
import { prisma } from "@/lib/db";
import { monthStartIST, receiptNo, summarise } from "@/lib/fees";

export const metadata: Metadata = { title: "Fees" };

const METHOD: Record<string, string> = { CASH: "Cash", UPI: "UPI", BANK: "Bank", CARD: "Card" };

function Kpi({ label, value, tone = "ink" }: { label: string; value: string; tone?: "ink" | "brand" | "red" | "gold" }) {
  const color = { ink: "text-ink-900", brand: "text-brand-700", red: "text-red-600", gold: "text-gold-600" }[tone];
  return (
    <div className="rounded-2xl border border-sand-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</p>
      <p className={`mt-1 font-display text-2xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}

async function Fees() {
  await requireUser("ADMIN");
  const month = monthStartIST();
  const [students, paid, thisMonth, recent] = await Promise.all([
    prisma.user.findMany({ where: { role: "STUDENT", active: true, feeTotal: { gt: 0 } }, select: { id: true, name: true, phone: true, course: true, feeTotal: true, feeDueOn: true } }),
    prisma.payment.groupBy({ by: ["userId"], _sum: { amount: true } }),
    prisma.payment.aggregate({ where: { paidOn: { gte: month } }, _sum: { amount: true }, _count: true }),
    prisma.payment.findMany({ orderBy: [{ paidOn: "desc" }, { id: "desc" }], take: 25, include: { user: { select: { id: true, name: true } } } }),
  ]);
  const paidBy = new Map(paid.map((p) => [p.userId, p._sum.amount ?? 0]));
  const all = students.map((s) => ({ ...s, f: summarise(s, paidBy.get(s.id) ?? 0) }));
  const dues = all
    .filter((s) => s.f.balance > 0)
    .sort((a, b) => Number(b.f.overdue) - Number(a.f.overdue) || (a.f.dueOn?.getTime() ?? Infinity) - (b.f.dueOn?.getTime() ?? Infinity));
  const totalDue = dues.reduce((s, d) => s + d.f.balance, 0);
  const overdue = dues.filter((d) => d.f.overdue);
  const expected = all.reduce((s, d) => s + d.f.total, 0);
  const collected = all.reduce((s, d) => s + d.f.paid, 0);

  return (
    <>
      <PageTitle title="Fees" subtitle="Collections, pending dues and receipts. Record payments from a student's profile." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Collected this month" value={rupees(thisMonth._sum.amount ?? 0)} tone="brand" />
        <Kpi label="Pending (all)" value={rupees(totalDue)} tone="gold" />
        <Kpi label="Overdue students" value={String(overdue.length)} tone={overdue.length ? "red" : "ink"} />
        <Kpi label="Collected overall" value={expected ? `${Math.round((collected / expected) * 100)}%` : "—"} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Pending dues ({dues.length})</SectionTitle>
          {dues.length === 0 ? (
            <EmptyState icon="check" text="No pending fees. 🎉" />
          ) : (
            <ul className="divide-y divide-sand-200">
              {dues.map((d) => (
                <li key={d.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/students/${d.id}`} className="text-sm font-semibold text-ink-900 hover:text-brand-700">
                      {d.name}
                    </Link>
                    <p className="text-xs text-ink-500">
                      {courseName(d.course)}
                      {d.f.dueOn && ` · ${d.f.overdue ? "overdue since" : "due"} ${formatDay(d.f.dueOn)}`}
                    </p>
                  </div>
                  <span className={`text-sm font-semibold ${d.f.overdue ? "text-red-600" : "text-gold-600"}`}>{rupees(d.f.balance)}</span>
                  {d.phone && (
                    <a
                      href={`https://wa.me/91${d.phone}?text=${encodeURIComponent(`Hi ${d.name}, a gentle reminder from ${site.shortName}: ${rupees(d.f.balance)} course fee is pending${d.f.dueOn ? ` (due ${formatDay(d.f.dueOn)})` : ""}. Thank you!`)}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Send WhatsApp reminder"
                      className="rounded-full bg-brand-50 p-2 text-brand-700 hover:bg-brand-100"
                    >
                      <Icon name="chat" className="h-4 w-4" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <SectionTitle>Recent payments</SectionTitle>
          {recent.length === 0 ? (
            <EmptyState icon="receipt" text="No payments recorded yet." />
          ) : (
            <ul className="divide-y divide-sand-200 text-sm">
              {recent.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/students/${p.user.id}`} className="font-medium text-ink-800 hover:text-brand-700">
                      {p.user.name}
                    </Link>
                    <p className="text-xs text-ink-400">
                      {formatDay(p.paidOn)} · {METHOD[p.method] ?? p.method}
                    </p>
                  </div>
                  <span className="font-semibold text-ink-900">{rupees(p.amount)}</span>
                  <Link href={`/admin/fees/receipt/${p.id}`} className="text-xs font-semibold text-brand-700 hover:underline">
                    {receiptNo(p.id)}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-ink-400">{thisMonth._count} payment(s) this month.</p>
        </Card>
      </div>
    </>
  );
}

export default function FeesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Fees />
    </Suspense>
  );
}
