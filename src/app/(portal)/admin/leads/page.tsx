import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteLeadNote } from "@/app/admin-actions";
import { Icon } from "@/components/icons";
import { LeadNoteForm } from "@/components/portal/admin-forms";
import { StatusBadge, courseName, formatDate, formatDay } from "@/components/portal/admin-ui";
import { AdminAction } from "@/components/portal/forms";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { istDay } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { istDateInput } from "@/lib/content";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Call-back requests" };

const STATUSES = {
  ENQUIRY: ["NEW", "CONTACTED", "DEMO_DONE", "JOINED", "CLOSED"],
  ENROLLMENT: ["PENDING", "CONTACTED", "JOINED", "CLOSED"],
} as const;
const DONE = ["JOINED", "CLOSED"];

type Note = { id: number; text: string; author: string; createdAt: Date };
type Lead = {
  id: number;
  kind: "ENQUIRY" | "ENROLLMENT";
  name: string;
  phone: string;
  course: string;
  status: string;
  createdAt: Date;
  followUpOn: Date | null;
  details: string[];
  notes: Note[];
};

function FollowUpBadge({ date, today }: { date: Date | null; today: string }) {
  if (!date) return null;
  const day = istDateInput(date);
  const tone = day < today ? "bg-red-50 text-red-600" : day === today ? "bg-gold-100 text-gold-600" : "bg-sand-100 text-ink-600";
  const label = day < today ? `Follow-up overdue (${formatDay(date)})` : day === today ? "Call today" : `Call on ${formatDay(date)}`;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tone}`}>
      <Icon name="calendar" className="h-3 w-3" /> {label}
    </span>
  );
}

function LeadItem({ l, today }: { l: Lead; today: string }) {
  const createUrl = `/admin/students?${new URLSearchParams({ name: l.name, phone: l.phone, course: l.course })}`;
  const last = l.notes[0];
  return (
    <li className="py-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-ink-900">{l.name}</span>
            <StatusBadge status={l.status} />
            {!DONE.includes(l.status) && <FollowUpBadge date={l.followUpOn} today={today} />}
          </div>
          <p className="mt-1 text-xs text-ink-500">
            {l.kind === "ENQUIRY" ? "Call-back" : "Enroll"} · {courseName(l.course)} · {formatDate(l.createdAt)}
          </p>
          {l.details.length > 0 && <p className="mt-1 text-xs text-ink-400">{l.details.join(" · ")}</p>}
          {last && (
            <p className="mt-2 line-clamp-2 rounded-xl bg-sand-100/70 px-3 py-2 text-xs text-ink-700">
              <span className="font-semibold text-ink-900">Last note ({formatDate(last.createdAt)}):</span> {last.text}
            </p>
          )}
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
          {l.status !== "JOINED" && (
            <Link href={createUrl} className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-800">
              <Icon name="plus" className="h-3.5 w-3.5" /> Create account
            </Link>
          )}
        </div>
      </div>

      <details className="group mt-3 rounded-2xl border border-sand-200 bg-white">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-xs font-semibold text-ink-700">
          <Icon name="edit" className="h-3.5 w-3.5" />
          {l.notes.length ? `Call notes (${l.notes.length}) · add note` : "Add call note"}
          <span className="ml-auto text-ink-400 group-open:rotate-90">›</span>
        </summary>
        <div className="space-y-4 border-t border-sand-200 p-4">
          {l.notes.length > 0 && (
            <ol className="space-y-3 border-l-2 border-sand-200 pl-4">
              {l.notes.map((n) => (
                <li key={n.id} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-600" />
                  <p className="text-[11px] text-ink-400">
                    {formatDate(n.createdAt)} · {n.author}
                    <span className="ml-3">
                      <AdminAction action={deleteLeadNote} id={n.id} confirmText="Delete this note?">
                        Delete
                      </AdminAction>
                    </span>
                  </p>
                  <p className="whitespace-pre-line text-sm text-ink-800">{n.text}</p>
                </li>
              ))}
            </ol>
          )}
          <LeadNoteForm kind={l.kind} leadId={l.id} status={l.status} statuses={STATUSES[l.kind]} followUpOn={istDateInput(l.followUpOn)} />
        </div>
      </details>
    </li>
  );
}

function LeadList({ leads, empty, today }: { leads: Lead[]; empty: string; today: string }) {
  if (leads.length === 0) return <p className="text-sm text-ink-500">{empty}</p>;
  return (
    <ul className="divide-y divide-sand-200">
      {leads.map((l) => (
        <LeadItem key={`${l.kind}-${l.id}`} l={l} today={today} />
      ))}
    </ul>
  );
}

async function Leads({ searchParams }: { searchParams: PageProps<"/admin/leads">["searchParams"] }) {
  await requireUser("ADMIN");
  const show = (await searchParams).show === "all" ? "all" : "open";
  const statusWhere = show === "open" ? { status: { notIn: DONE } } : {};
  const [enquiries, enrollments] = await Promise.all([
    prisma.enquiry.findMany({ where: statusWhere, orderBy: { createdAt: "desc" }, take: 150 }),
    prisma.enrollment.findMany({ where: statusWhere, orderBy: { createdAt: "desc" }, take: 150 }),
  ]);
  const notes = await prisma.leadNote.findMany({
    where: {
      OR: [
        { kind: "ENQUIRY", leadId: { in: enquiries.map((e) => e.id) } },
        { kind: "ENROLLMENT", leadId: { in: enrollments.map((e) => e.id) } },
      ],
    },
    orderBy: { createdAt: "desc" },
  });
  const notesFor = (kind: string, id: number) => notes.filter((n) => n.kind === kind && n.leadId === id);

  const enrollLeads: Lead[] = enrollments.map((e) => ({
    id: e.id,
    kind: "ENROLLMENT",
    name: e.name,
    phone: e.phone,
    course: e.course,
    status: e.status,
    createdAt: e.createdAt,
    followUpOn: e.followUpOn,
    details: [e.qualification, e.email, e.address].filter((v): v is string => !!v),
    notes: notesFor("ENROLLMENT", e.id),
  }));
  const callbackLeads: Lead[] = enquiries.map((e) => ({
    id: e.id,
    kind: "ENQUIRY",
    name: e.name,
    phone: e.phone,
    course: e.course,
    status: e.status,
    createdAt: e.createdAt,
    followUpOn: e.followUpOn,
    details: [e.city, e.qualification, e.age ? `Age ${e.age}` : null, e.message].filter((v): v is string => !!v),
    notes: notesFor("ENQUIRY", e.id),
  }));

  const today = istDay();
  const due = [...enrollLeads, ...callbackLeads]
    .filter((l) => l.followUpOn && !DONE.includes(l.status) && istDateInput(l.followUpOn) <= today)
    .sort((a, b) => a.followUpOn!.getTime() - b.followUpOn!.getTime());

  return (
    <>
      <PageTitle title="Call-back requests" subtitle="Everyone who filled a form on the website. Call them, note what you discussed, then create their account." />

      <div className="mb-4 flex gap-2">
        {[
          { key: "open", label: "Open" },
          { key: "all", label: "All (incl. joined / closed)" },
        ].map((t) => (
          <Link
            key={t.key}
            href={t.key === "open" ? "/admin/leads" : "/admin/leads?show=all"}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${show === t.key ? "bg-ink-900 text-white" : "bg-sand-100 text-ink-600 hover:bg-sand-200"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="grid gap-6">
        {due.length > 0 && (
          <Card className="border-gold-300 bg-gold-50/60">
            <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-semibold text-ink-900">
              <Icon name="bell" className="h-5 w-5 text-gold-600" /> Follow-ups due today ({due.length})
            </h2>
            <LeadList leads={due} empty="" today={today} />
          </Card>
        )}
        <Card>
          <h2 className="mb-2 font-display text-lg font-semibold text-ink-900">Enrollment requests ({enrollLeads.length})</h2>
          <LeadList leads={enrollLeads} empty="No enrollment requests here." today={today} />
        </Card>
        <Card>
          <h2 className="mb-2 font-display text-lg font-semibold text-ink-900">Call-back / demo requests ({callbackLeads.length})</h2>
          <LeadList leads={callbackLeads} empty="No call-back requests here." today={today} />
        </Card>
      </div>
    </>
  );
}

export default function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Leads searchParams={searchParams} />
    </Suspense>
  );
}
