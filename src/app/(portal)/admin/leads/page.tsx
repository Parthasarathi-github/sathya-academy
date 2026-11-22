import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { StatusBadge, courseName, formatDate } from "@/components/portal/admin-ui";
import { Icon } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Call-back requests" };

type Lead = {
  id: number;
  kind: "Call-back" | "Enroll";
  name: string;
  phone: string;
  course: string;
  status: string;
  createdAt: Date;
  details: string[];
};

function LeadList({ leads, empty }: { leads: Lead[]; empty: string }) {
  if (leads.length === 0) return <p className="text-sm text-ink-500">{empty}</p>;
  return (
    <ul className="divide-y divide-sand-200">
      {leads.map((l) => {
        const createUrl = `/admin/students?${new URLSearchParams({ name: l.name, phone: l.phone, course: l.course })}`;
        return (
          <li key={`${l.kind}-${l.id}`} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-ink-900">{l.name}</span>
                <StatusBadge status={l.status} />
              </div>
              <p className="mt-1 text-xs text-ink-500">
                {courseName(l.course)} · {formatDate(l.createdAt)}
              </p>
              {l.details.length > 0 && <p className="mt-1 text-xs text-ink-400">{l.details.join(" · ")}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a href={`tel:+91${l.phone}`} className="inline-flex items-center gap-1.5 rounded-full border border-sand-200 px-3 py-1.5 text-xs font-semibold text-ink-700 hover:border-ink-300">
                <Icon name="phone" className="h-3.5 w-3.5" /> {l.phone}
              </a>
              <a
                href={`https://wa.me/91${l.phone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-sand-200 px-3 py-1.5 text-xs font-semibold text-ink-700 hover:border-ink-300"
              >
                WhatsApp
              </a>
              <Link href={createUrl} className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-800">
                <Icon name="plus" className="h-3.5 w-3.5" /> Create account
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

async function Leads() {
  await requireUser("ADMIN");
  const [enquiries, enrollments] = await Promise.all([
    prisma.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.enrollment.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  ]);

  const enrollLeads: Lead[] = enrollments.map((e) => ({
    id: e.id,
    kind: "Enroll",
    name: e.name,
    phone: e.phone,
    course: e.course,
    status: e.status,
    createdAt: e.createdAt,
    details: [e.qualification, e.email, e.address].filter((v): v is string => !!v),
  }));
  const callbackLeads: Lead[] = enquiries.map((e) => ({
    id: e.id,
    kind: "Call-back",
    name: e.name,
    phone: e.phone,
    course: e.course,
    status: e.status,
    createdAt: e.createdAt,
    details: [e.city, e.qualification, e.age ? `Age ${e.age}` : null, e.message].filter((v): v is string => !!v),
  }));

  return (
    <>
      <PageTitle title="Call-back requests" subtitle="Everyone who filled a form on the website. Call them, then create their account." />
      <div className="grid gap-6">
        <Card>
          <h2 className="mb-2 font-display text-lg font-semibold text-ink-900">Enrollment requests ({enrollLeads.length})</h2>
          <LeadList leads={enrollLeads} empty="No enrollment requests yet." />
        </Card>
        <Card>
          <h2 className="mb-2 font-display text-lg font-semibold text-ink-900">Call-back / demo requests ({callbackLeads.length})</h2>
          <LeadList leads={callbackLeads} empty="No call-back requests yet." />
        </Card>
      </div>
    </>
  );
}

export default function LeadsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Leads />
    </Suspense>
  );
}
