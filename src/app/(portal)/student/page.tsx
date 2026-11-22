import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { courses } from "@/content/site";
import { Icon, type IconName } from "@/components/icons";
import { InstallApp } from "@/components/portal/InstallApp";
import { LiveClasses } from "@/components/portal/LiveClasses";
import { NoticeList } from "@/components/portal/Notices";
import { Card, PageSkeleton, PageTitle, StatCard } from "@/components/portal/PortalShell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { studentStats } from "@/lib/progress";

export const metadata: Metadata = { title: "Home" };

const shortcuts: { href: string; label: string; text: string; icon: IconName }[] = [
  { href: "/student/videos", label: "Watch classes", text: "Recorded lessons for your course", icon: "play" },
  { href: "/student/tests", label: "Take a test", text: "Question bank & mock tests", icon: "clipboard" },
  { href: "/student/materials", label: "Study materials", text: "Syllabus, notes & PDFs", icon: "book" },
  { href: "/student/progress", label: "My progress", text: "Scores and completion", icon: "chart" },
  { href: "/student/notices", label: "Notices", text: "Updates from the academy", icon: "bell" },
];

async function Dashboard() {
  const user = await requireUser("STUDENT");
  const course = courses.find((c) => c.slug === user.course);
  const [stats, nextVideo, notices] = await Promise.all([
    studentStats(user.id, user.course),
    // First class (in course order) the student has not completed yet.
    prisma.video.findFirst({
      where: { topic: { course: user.course ?? "" }, views: { none: { userId: user.id, completed: true } } },
      orderBy: [{ topic: { position: "asc" } }, { classDate: "asc" }, { createdAt: "asc" }],
      include: { topic: true },
    }),
    prisma.announcement.findMany({ where: { course: user.course ?? "" }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);

  return (
    <>
      <PageTitle title={`Hello, ${user.name.split(" ")[0]} 👋`} subtitle={course ? `Your course: ${course.name.en}` : "Welcome to your learning portal."} />
      <InstallApp />
      <LiveClasses course={user.course} />

      {notices.length > 0 && (
        <Card className="mb-6">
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

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Classes completed" value={`${stats.videosDone}/${stats.videosTotal}`} icon="play" />
        <StatCard label="Tests taken" value={stats.testsTaken} icon="clipboard" />
        <StatCard label="Average score" value={stats.avg === null ? "—" : `${stats.avg}%`} icon="target" />
        <StatCard label="Course completion" value={`${stats.completion}%`} icon="chart" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card tone="dark" className="relative overflow-hidden">
          <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/25 blur-3xl" />
          <p className="relative text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">{nextVideo ? `Up next · ${nextVideo.topic.title}` : "Continue watching"}</p>
          <h2 className="relative mt-3 font-display text-2xl font-semibold">
            {nextVideo ? nextVideo.title : stats.videosTotal ? "All classes completed 🎉" : "Your classes will appear here"}
          </h2>
          <p className="relative mt-2 max-w-md text-sm text-white/60">
            {nextVideo
              ? "Pick up from the next class you have not finished."
              : "Once the academy adds recorded classes for your course, they appear here in order."}
          </p>
          <Link
            href={nextVideo ? `/student/videos/${nextVideo.id}` : "/student/videos"}
            className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-gold-400 px-5 py-2.5 text-sm font-semibold text-ink-950"
          >
            <Icon name="play" className="h-4 w-4" /> {nextVideo ? "Watch now" : "Go to classes"}
          </Link>
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold text-ink-900">Quick access</h2>
          <ul className="mt-4 divide-y divide-sand-200">
            {shortcuts.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="group flex items-center gap-4 py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon name={s.icon} className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink-900">{s.label}</span>
                    <span className="block truncate text-xs text-ink-500">{s.text}</span>
                  </span>
                  <Icon name="arrowRight" className="h-4 w-4 text-ink-300 transition group-hover:translate-x-1 group-hover:text-ink-900" />
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/change-password" className="mt-4 flex items-center gap-2 text-xs font-semibold text-ink-500 hover:text-ink-900">
            <Icon name="lock" className="h-4 w-4" /> Change password
          </Link>
        </Card>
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
