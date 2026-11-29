import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { courses } from "@/content/site";
import { Icon, type IconName } from "@/components/icons";
import { InstallApp } from "@/components/portal/InstallApp";
import { LiveClasses } from "@/components/portal/LiveClasses";
import { NoticeList } from "@/components/portal/Notices";
import { PlanList } from "@/components/portal/PlanList";
import { Card, PageSkeleton, PageTitle, ProgressBar, StatCard } from "@/components/portal/PortalShell";
import { formatDate, formatDay } from "@/components/portal/admin-ui";
import { studyStreak } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { daysAgo, rupees } from "@/lib/content";
import { prisma } from "@/lib/db";
import { feeSummary } from "@/lib/fees";
import { topicAccuracy } from "@/lib/learning";
import { planBetween } from "@/lib/plan";
import { studentStats } from "@/lib/progress";
import { nextLesson } from "@/lib/syllabus";
import { testStatus } from "@/lib/tests";

export const metadata: Metadata = { title: "Home" };

const shortcuts: { href: string; label: string; icon: IconName }[] = [
  { href: "/student/learn", label: "Learn", icon: "play" },
  { href: "/student/tests", label: "Tests", icon: "clipboard" },
  { href: "/student/revision", label: "Revision", icon: "bookmark" },
  { href: "/student/plan", label: "Plan", icon: "calendar" },
  { href: "/student/doubts", label: "Doubts", icon: "chat" },
  { href: "/student/progress", label: "Progress", icon: "chart" },
  { href: "/student/notices", label: "Notices", icon: "bell" },
  { href: "/student/profile", label: "Profile", icon: "users" },
];

async function Dashboard() {
  const user = await requireUser("STUDENT");
  const c = user.course ?? "";
  const course = courses.find((x) => x.slug === user.course);
  const [stats, streak, next, notices, tests, weak, fees, answered, week] = await Promise.all([
    studentStats(user.id, user.course),
    studyStreak(user.id),
    nextLesson(user.id, c),

    prisma.announcement.findMany({ where: { course: c }, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], take: 3 }),
    prisma.test.findMany({
      where: { course: c, published: true, ownerId: null, attempts: { none: { userId: user.id, submittedAt: { not: null } } } },
      orderBy: [{ closesAt: "asc" }, { createdAt: "desc" }],
      take: 10,
      select: { id: true, title: true, mode: true, durationMin: true, opensAt: true, closesAt: true, _count: { select: { questions: true } } },
    }),
    topicAccuracy(user.id),
    feeSummary(user.id),
    prisma.doubt.count({ where: { userId: user.id, answeredAt: { not: null, gte: daysAgo(7) } } }),
    planBetween(c, 0, 7),
  ]);
  const pending = tests.filter((t) => t._count.questions > 0 && testStatus(t) !== "CLOSED").slice(0, 4);
  const weakTopics = weak.filter((t) => t.attempted >= 3 && t.accuracy < 70).slice(0, 3);

  return (
    <>
      <PageTitle title={`Hello, ${user.name.split(" ")[0]} 👋`} subtitle={course ? `Your course: ${course.name.en}` : "Welcome to your learning portal."} />
      <InstallApp />

      {fees.dueOn && (
        <Link
          href="/student/profile"
          className={`mb-6 flex items-center gap-3 rounded-2xl px-5 py-4 text-sm ${fees.overdue ? "bg-red-50 text-red-700" : "bg-gold-50 text-ink-800"}`}
        >
          <Icon name="receipt" className="h-5 w-5 shrink-0" />
          <span className="flex-1">
            Fee balance <b>{rupees(fees.balance)}</b> {fees.overdue ? "was due on" : "is due on"} <b>{formatDay(fees.dueOn)}</b>.
          </span>
          <span className="font-semibold">Details →</span>
        </Link>
      )}
      {answered > 0 && (
        <Link href="/student/doubts" className="mb-6 flex items-center gap-3 rounded-2xl bg-brand-50 px-5 py-4 text-sm text-brand-800">
          <Icon name="chat" className="h-5 w-5 shrink-0" />
          <span className="flex-1">
            Your teacher answered {answered} doubt{answered === 1 ? "" : "s"} this week.
          </span>
          <span className="font-semibold">Read →</span>
        </Link>
      )}

      <LiveClasses course={user.course} />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card tone="dark" className="relative overflow-hidden">
          <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/25 blur-3xl" />
          <p className="relative text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">{next ? "Continue learning" : "Your syllabus"}</p>
          <h2 className="relative mt-3 font-display text-2xl font-semibold">
            {next ? next.title : stats.videosTotal ? "All caught up 🎉" : "Your classes will appear here"}
          </h2>
          {next && (
            <p className="relative mt-1 text-sm text-white/60">
              {next.label} · {next.progress.done}/{next.progress.total} steps done
            </p>
          )}
          <div className="relative mt-4 max-w-sm">
            <div className="flex justify-between text-xs text-white/60">
              <span>Course progress</span>
              <span>
                {stats.videosDone}/{stats.videosTotal} classes
              </span>
            </div>
            <ProgressBar value={stats.completion} label="Course progress" tone="gold" className="mt-1.5 !bg-white/10" />
          </div>
          <Link
            href={next ? `/student/learn/chapter/${next.id}` : "/student/learn"}
            className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-gold-400 px-5 py-2.5 text-sm font-semibold text-ink-950"
          >
            <Icon name="play" className="h-4 w-4" /> {next ? "Continue chapter" : "Open syllabus"}
          </Link>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-400">Study streak</p>
              <p className="mt-2 flex items-baseline gap-2 font-display text-4xl font-semibold text-ink-900">
                {streak.current}
                <span className="text-base font-medium text-ink-500">day{streak.current === 1 ? "" : "s"}</span>
              </p>
            </div>
            <span className={`grid h-12 w-12 place-items-center rounded-2xl ${streak.studiedToday ? "bg-gold-400 text-ink-950" : "bg-sand-100 text-ink-400"}`}>
              <Icon name="flame" className="h-6 w-6" />
            </span>
          </div>
          <div className="mt-5 flex gap-1.5" aria-label="Last 14 days">
            {streak.last14.map((d) => (
              <span key={d.day} title={d.day} className={`h-7 flex-1 rounded-md ${d.active ? "bg-brand-500" : "bg-sand-200"}`} />
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-500">
            {streak.studiedToday ? "Done for today — great! " : "Watch a class or take a test today to keep your streak. "}
            Best: {streak.best} days.
          </p>
        </Card>
      </div>

      {week.length > 0 && (
        <Card className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-900">
              <Icon name="calendar" className="h-5 w-5 text-gold-500" /> This week&apos;s plan
            </h2>
            <Link href="/student/plan" className="text-sm font-semibold text-brand-700 hover:underline">
              Full plan
            </Link>
          </div>
          <PlanList items={week} />
        </Card>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">        <StatCard label="Classes completed" value={`${stats.videosDone}/${stats.videosTotal}`} icon="play" />
        <StatCard label="Tests taken" value={stats.testsTaken} icon="clipboard" />
        <StatCard label="Average score" value={stats.avg === null ? "—" : `${stats.avg}%`} icon="target" />
        <StatCard label="Accuracy" value={stats.accuracy === null ? "—" : `${stats.accuracy}%`} icon="check" hint={`${stats.questionsSolved} questions answered`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink-900">Tests for you</h2>
            <Link href="/student/tests" className="text-sm font-semibold text-brand-700 hover:underline">
              All tests
            </Link>
          </div>
          {pending.length === 0 ? (
            <p className="text-sm text-ink-500">You are all caught up. Build a quick practice quiz from the Tests page.</p>
          ) : (
            <ul className="divide-y divide-sand-200">
              {pending.map((t) => {
                const s = testStatus(t);
                return (
                  <li key={t.id}>
                    <Link href={`/student/tests/${t.id}`} className="group flex items-center gap-3 py-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-50 text-gold-600">
                        <Icon name="clipboard" className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink-900">{t.title}</span>
                        <span className="block text-xs text-ink-500">
                          {t._count.questions} Qs · {t.mode === "EXAM" ? `${t.durationMin} min` : "Practice"}
                          {s === "UPCOMING" && t.opensAt && ` · opens ${formatDate(t.opensAt)}`}
                          {s === "OPEN" && t.closesAt && ` · closes ${formatDate(t.closesAt)}`}
                        </span>
                      </span>
                      <Icon name="arrowRight" className="h-4 w-4 text-ink-300 group-hover:text-ink-900" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink-900">Focus areas</h2>
            <Link href="/student/progress" className="text-sm font-semibold text-brand-700 hover:underline">
              My progress
            </Link>
          </div>
          {weakTopics.length === 0 ? (
            <p className="text-sm text-ink-500">Take a few tests — we&apos;ll show the topics that need more practice here.</p>
          ) : (
            <ul className="space-y-4">
              {weakTopics.map((t) => (
                <li key={t.topicId}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-ink-800">{t.title}</span>
                    <span className="text-ink-500">{t.accuracy}%</span>
                  </div>
                  <ProgressBar value={t.accuracy} label={t.title} tone={t.accuracy < 40 ? "red" : "gold"} className="mt-1.5" />
                </li>
              ))}
              <li>
                <Link href="/student/revision" className="text-sm font-semibold text-brand-700 hover:underline">
                  Revise my mistakes →
                </Link>
              </li>
            </ul>
          )}
        </Card>
      </div>

      {notices.length > 0 && (
        <Card className="mt-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-900">
              <Icon name="bell" className="h-5 w-5 text-gold-500" /> Notice board
            </h2>
            <Link href="/student/notices" className="text-sm font-semibold text-brand-700 hover:underline">
              See all
            </Link>
          </div>
          <NoticeList notices={notices} />
        </Card>
      )}

      <div className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {shortcuts.map((s) => (
          <Link key={s.href} href={s.href} className="flex flex-col items-center gap-2 rounded-2xl bg-white p-3 text-center ring-1 ring-sand-200 transition hover:ring-ink-300">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <Icon name={s.icon} className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold text-ink-700">{s.label}</span>
          </Link>
        ))}
      </div>
    </>
  );
}

export default function StudentHome() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}
