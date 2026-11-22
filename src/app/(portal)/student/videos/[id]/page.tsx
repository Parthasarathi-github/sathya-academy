import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { setVideoCompleted } from "@/app/content-actions";
import { Icon } from "@/components/icons";
import { PageSkeleton } from "@/components/portal/PortalShell";
import { formatDay } from "@/components/portal/admin-ui";
import { VideoPlayer } from "@/components/portal/student-media";
import { buttonClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Watch class" };

async function Watch({ params }: { params: PageProps<"/student/videos/[id]">["params"] }) {
  const user = await requireUser("STUDENT");
  const id = Number((await params).id);
  const course = user.course ?? "";
  const video = Number.isInteger(id) ? await prisma.video.findFirst({ where: { id, topic: { course } }, include: { topic: true } }) : null;
  if (!video) notFound();

  const view = await prisma.videoView.upsert({
    where: { userId_videoId: { userId: user.id, videoId: video.id } },
    create: { userId: user.id, videoId: video.id },
    update: { lastSeenAt: new Date() },
  });

  // Previous / next in the same order as the class list.
  const all = await prisma.video.findMany({
    where: { topic: { course } },
    orderBy: [{ topic: { position: "asc" } }, { classDate: "asc" }, { createdAt: "asc" }],
    select: { id: true, title: true },
  });
  const index = all.findIndex((v) => v.id === video.id);
  const prev = all[index - 1];
  const next = all[index + 1];

  return (
    <>
      <Link href="/student/videos" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900">
        ← All classes
      </Link>
      <VideoPlayer videoKey={video.key} title={video.title} watermark={`${user.name} · ${user.phone ?? user.username}`} />

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-gold-600">
            {video.topic.title} · Class {index + 1}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-ink-900">{video.title}</h1>
          {video.classDate && <p className="text-sm text-ink-500">Class date: {formatDay(video.classDate)}</p>}
        </div>
        <form action={setVideoCompleted}>
          <input type="hidden" name="id" value={video.id} />
          <input type="hidden" name="completed" value={view.completed ? "0" : "1"} />
          <button type="submit" className={buttonClass(view.completed ? "outline" : "ink", "px-5 py-2.5")}>
            <Icon name="check" className="h-4 w-4" /> {view.completed ? "Completed — undo" : "Mark as completed"}
          </button>
        </form>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Link href={`/student/videos/${prev.id}`} className="rounded-2xl border border-sand-200 bg-white p-4 text-sm hover:border-ink-400">
            <span className="block text-xs text-ink-500">← Previous</span>
            <span className="font-semibold text-ink-900">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/student/videos/${next.id}`} className="rounded-2xl border border-sand-200 bg-white p-4 text-right text-sm hover:border-ink-400">
            <span className="block text-xs text-ink-500">Next →</span>
            <span className="font-semibold text-ink-900">{next.title}</span>
          </Link>
        )}
      </div>
    </>
  );
}

export default function WatchPage({ params }: PageProps<"/student/videos/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Watch params={params} />
    </Suspense>
  );
}
