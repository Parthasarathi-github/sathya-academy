import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteDoubt, deletePayment } from "@/app/admin-actions";
import { changeStudentDeviceLimit, resetStudentDevices, toggleStudentActive } from "@/app/portal-actions";
import { site } from "@/content/site";
import { Icon } from "@/components/icons";
import { AnswerDoubtForm, PaymentForm, StudentEditForm } from "@/components/portal/admin-forms";
import { courseName, formatDate, formatDay } from "@/components/portal/admin-ui";
import { AdminAction, ResetPasswordButton } from "@/components/portal/forms";
import { BackLink, Card, EmptyState, PageSkeleton, ProgressBar, SectionTitle } from "@/components/portal/PortalShell";
import { Avatar, courseOptions } from "@/components/ui";
import { istDay, studyStreak } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { istDateInput, marks, rupees } from "@/lib/content";
import { prisma } from "@/lib/db";
import { feeSummary, receiptNo } from "@/lib/fees";
import { topicAccuracy } from "@/lib/learning";
import { attemptPercent, studentStats } from "@/lib/progress";

export const metadata: Metadata = { title: "Student" };

const loginUrl = `${site.url}/login`;
const METHOD: Record<string, string> = { CASH: "Cash", UPI: "UPI", BANK: "Bank", CARD: "Card" };

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-sand-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-ink-900">{value}</p>
      {hint && <p className="text-xs text-ink-500">{hint}</p>}
    </div>
  );
}

async function Student({ params }: { params: PageProps<"/admin/students/[id]">["params"] }) {
  await requireUser("ADMIN");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const s = await prisma.user.findFirst({
    where: { id, role: "STUDENT" },
    include: { devices: { orderBy: { createdAt: "asc" } } },
  });
  if (!s) notFound();

  const [stats, streak, topics, fees, attendance, liveTotal, doubts] = await Promise.all([
    studentStats(s.id, s.course),
    studyStreak(s.id),
    topicAccuracy(s.id),
    feeSummary(s.id),
    prisma.liveAttendance.findMany({ where: { userId: s.id }, orderBy: { joinedAt: "desc" }, take: 10, include: { liveClass: { select: { title: true, startsAt: true } } } }),
    prisma.liveClass.count({ where: { course: s.course ?? "", startsAt: { gte: s.createdAt } } }),
    prisma.doubt.findMany({ where: { userId: s.id }, orderBy: { createdAt: "desc" }, take: 10, include: { video: { select: { id: true, title: true } } } }),
  ]);
  const attendedTotal = await prisma.liveAttendance.count({ where: { userId: s.id } });
  const academyAttempts = stats.attempts.filter((a) => a.test.ownerId === null);
  const weak = topics.filter((t) => t.attempted >= 3).sort((a, b) => a.accuracy - b.accuracy).slice(0, 5);
  const today = istDay();

  return (
    <>
      <BackLink href="/admin/students">All students</BackLink>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Avatar name={s.name} />
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 font-display text-2xl font-semibold text-ink-900">
            {s.name}
            {!s.active && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">Inactive</span>}
            {s.active && s.mustChangePassword && <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold text-gold-600">Password not set</span>}
          </h1>
          <p className="text-sm text-ink-500">
            @{s.username} · {courseName(s.course)} · Joined {formatDay(s.createdAt)} · Last login {s.lastLoginAt ? formatDate(s.lastLoginAt) : "never"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {s.phone && (
            <>
              <a href={`tel:${s.phone}`} className="inline-flex items-center gap-1.5 rounded-full border border-sand-300 bg-white px-4 py-2 text-sm font-semibold text-ink-700 hover:border-ink-400">
                <Icon name="phone" className="h-4 w-4" /> Call
              </a>
              <a
                href={`https://wa.me/91${s.phone}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
              >
                <Icon name="chat" className="h-4 w-4" /> WhatsApp
              </a>
            </>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Classes watched" value={`${stats.videosDone}/${stats.videosTotal}`} hint={`${stats.completion}% complete`} />
        <Stat label="Average score" value={stats.avg === null ? "—" : `${stats.avg}%`} hint={`${stats.testsTaken} tests taken`} />
        <Stat label="Accuracy" value={stats.accuracy === null ? "—" : `${stats.accuracy}%`} hint={`${stats.questionsSolved} questions answered`} />
        <Stat label="Study streak" value={`${streak.current} day${streak.current === 1 ? "" : "s"}`} hint={`Best ${streak.best} · ${streak.totalDays} days total`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card>
            <SectionTitle>Fees</SectionTitle>
            {fees.total === 0 ? (
              <p className="text-sm text-ink-500">Course fee not set yet — enter it in “Details” below.</p>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-ink-400">Total</p>
                    <p className="font-semibold text-ink-900">{rupees(fees.total)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-400">Paid</p>
                    <p className="font-semibold text-brand-700">{rupees(fees.paid)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-400">Balance</p>
                    <p className={`font-semibold ${fees.overdue ? "text-red-600" : fees.balance ? "text-gold-600" : "text-brand-700"}`}>{rupees(fees.balance)}</p>
                  </div>
                </div>
                <ProgressBar value={Math.min(100, Math.round((fees.paid / fees.total) * 100))} label="Fees paid" className="mt-3" />
                {fees.dueOn && (
                  <p className={`mt-2 text-xs font-semibold ${fees.overdue ? "text-red-600" : "text-ink-500"}`}>
                    {fees.overdue ? "Overdue since" : "Next due"} {formatDay(fees.dueOn)}
                  </p>
                )}
              </>
            )}

            {fees.payments.length > 0 && (
              <ul className="mt-4 divide-y divide-sand-200 text-sm">
                {fees.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                    <span className="font-semibold text-ink-900">{rupees(p.amount)}</span>
                    <span className="text-xs text-ink-500">
                      {formatDay(p.paidOn)} · {METHOD[p.method] ?? p.method}
                      {p.reference && ` · ${p.reference}`}
                      {p.note && ` · ${p.note}`}
                    </span>
                    <span className="ml-auto flex gap-3 text-xs">
                      <Link href={`/admin/fees/receipt/${p.id}`} className="font-semibold text-brand-700 hover:underline">
                        {receiptNo(p.id)}
                      </Link>
                      <AdminAction action={deletePayment} id={p.id} confirmText={`Delete payment ${receiptNo(p.id)} of ${rupees(p.amount)}?`}>
                        Delete
                      </AdminAction>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <details className="mt-4 rounded-2xl border border-sand-200 bg-sand-100/50 p-4" open={fees.total > 0 && fees.payments.length === 0}>
              <summary className="cursor-pointer text-sm font-semibold text-ink-900">+ Record a payment</summary>
              <div className="mt-4">
                <PaymentForm userId={s.id} today={today} balance={fees.balance} />
              </div>
            </details>
          </Card>

          <Card>
            <SectionTitle>Test history</SectionTitle>
            {stats.attempts.length === 0 ? (
              <EmptyState icon="clipboard" text="No tests taken yet." />
            ) : (
              <ul className="divide-y divide-sand-200 text-sm">
                {stats.attempts.slice(0, 15).map((a) => {
                  const pct = attemptPercent(a, a.test.marksPerQ);
                  return (
                    <li key={a.id} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink-800">
                          {a.test.ownerId === null ? (
                            <Link href={`/admin/tests/${a.testId}`} className="hover:text-brand-700">
                              {a.test.title}
                            </Link>
                          ) : (
                            <>Self practice · {a.test.title}</>
                          )}
                        </p>
                        <p className="text-xs text-ink-400">
                          {a.submittedAt && formatDate(a.submittedAt)} · {a.correct ?? 0} right · {a.wrong ?? 0} wrong
                        </p>
                      </div>
                      <span className={`font-semibold ${pct >= 60 ? "text-brand-700" : pct >= 35 ? "text-gold-600" : "text-red-600"}`}>
                        {marks(a.score ?? 0)} · {pct}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            {academyAttempts.length > 0 && (
              <p className="mt-3 text-xs text-ink-400">{academyAttempts.length} academy test attempts · rest are self practice.</p>
            )}
          </Card>

          <Card>
            <SectionTitle>Doubts</SectionTitle>
            {doubts.length === 0 ? (
              <EmptyState icon="chat" text="No doubts asked." />
            ) : (
              <ul className="space-y-4">
                {doubts.map((d) => (
                  <li key={d.id} className="rounded-2xl border border-sand-200 p-4">
                    <p className="text-xs text-ink-400">
                      {formatDate(d.createdAt)}
                      {d.video && ` · ${d.video.title}`}
                      {!d.answer && <span className="ml-2 rounded-full bg-gold-100 px-2 py-0.5 font-semibold text-gold-600">Open</span>}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-ink-900">{d.question}</p>
                    <div className="mt-3">
                      <AnswerDoubtForm id={d.id} answer={d.answer} />
                    </div>
                    <div className="mt-2 text-right text-xs">
                      <AdminAction action={deleteDoubt} id={d.id} confirmText="Delete this doubt?">
                        Delete
                      </AdminAction>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <SectionTitle>Study days (last 14)</SectionTitle>
            <div className="flex gap-1">
              {streak.last14.map((d) => (
                <span key={d.day} title={d.day} className={`h-6 flex-1 rounded ${d.active ? "bg-brand-600" : "bg-sand-200"}`} />
              ))}
            </div>
            <p className="mt-2 text-xs text-ink-500">{streak.studiedToday ? "Studied today." : "Not studied today yet."}</p>
          </Card>

          <Card>
            <SectionTitle>Weak topics</SectionTitle>
            {weak.length === 0 ? (
              <p className="text-sm text-ink-500">Needs at least 3 answered questions in a topic.</p>
            ) : (
              <ul className="space-y-3">
                {weak.map((t) => (
                  <li key={t.topicId}>
                    <div className="flex justify-between text-sm">
                      <span className="truncate text-ink-800">{t.title}</span>
                      <span className="font-semibold text-ink-900">{t.accuracy}%</span>
                    </div>
                    <ProgressBar value={t.accuracy} label={`${t.title} accuracy`} tone={t.accuracy < 40 ? "red" : t.accuracy < 70 ? "gold" : "brand"} className="mt-1" />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <SectionTitle>Live classes</SectionTitle>
            <p className="text-sm text-ink-600">
              Joined <b>{attendedTotal}</b> of {liveTotal} live classes since joining.
            </p>
            {attendance.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-xs text-ink-500">
                {attendance.map((a) => (
                  <li key={a.liveClassId} className="flex justify-between gap-2">
                    <span className="truncate text-ink-700">{a.liveClass.title}</span>
                    <span className="shrink-0">{formatDay(a.liveClass.startsAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <SectionTitle>Login &amp; devices</SectionTitle>
            <p className="text-sm text-ink-600">
              Devices {s.devices.length}/{s.maxDevices}
              {s.devices.length === 0 && <span className="text-ink-400"> — registers on next login</span>}
            </p>
            {s.devices.map((d) => (
              <p key={d.id} className="mt-1 flex items-center gap-1.5 text-xs text-ink-500">
                <Icon name="monitor" className="h-3.5 w-3.5" /> {d.label} · last used {formatDate(d.lastSeenAt)}
              </p>
            ))}
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
              {s.devices.length > 0 && (
                <AdminAction action={resetStudentDevices} id={s.id} confirmText="Remove all registered devices? The student's next login registers the new device.">
                  Reset device
                </AdminAction>
              )}
              {s.maxDevices < 5 && (
                <AdminAction action={changeStudentDeviceLimit} id={s.id} extra={{ delta: "1" }}>
                  Allow +1 device
                </AdminAction>
              )}
              {s.maxDevices > 1 && (
                <AdminAction action={changeStudentDeviceLimit} id={s.id} extra={{ delta: "-1" }}>
                  Allow −1 device
                </AdminAction>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-start gap-4 border-t border-sand-200 pt-4">
              <ResetPasswordButton id={s.id} loginUrl={loginUrl} />
              <form action={toggleStudentActive}>
                <input type="hidden" name="id" value={s.id} />
                <button type="submit" className={`text-xs font-semibold underline-offset-2 hover:underline ${s.active ? "text-red-600" : "text-brand-700"}`}>
                  {s.active ? "Deactivate" : "Activate"}
                </button>
              </form>
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <SectionTitle>Details</SectionTitle>
        <StudentEditForm
          courses={courseOptions("en")}
          values={{
            id: s.id,
            name: s.name,
            phone: s.phone ?? "",
            course: s.course ?? "",
            email: s.email ?? "",
            city: s.city ?? "",
            feeTotal: s.feeTotal ? String(s.feeTotal) : "",
            feeDueOn: istDateInput(s.feeDueOn),
            adminNote: s.adminNote,
          }}
        />
      </Card>
    </>
  );
}

export default function StudentPage({ params }: PageProps<"/admin/students/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Student params={params} />
    </Suspense>
  );
}
