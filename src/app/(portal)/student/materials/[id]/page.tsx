import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/portal/PortalShell";
import { PdfViewer } from "@/components/portal/student-media";
import { recordActivity } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Read PDF" };

async function Read({ params }: { params: PageProps<"/student/materials/[id]">["params"] }) {
  const user = await requireUser("STUDENT");
  const id = Number((await params).id);
  const material = Number.isInteger(id)
    ? await prisma.material.findFirst({ where: { id, topic: { course: user.course ?? "" } }, include: { topic: true } })
    : null;
  if (!material) notFound();
  await Promise.all([
    prisma.materialView.upsert({
      where: { userId_materialId: { userId: user.id, materialId: material.id } },
      create: { userId: user.id, materialId: material.id },
      update: {},
    }),
    recordActivity(user.id),
  ]);

  return (
    <>
      <Link href={`/student/learn/chapter/${material.topicId}`} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900">
        ← {material.topic.title}
      </Link>
      <p className="text-xs font-semibold uppercase tracking-wide text-gold-600">{material.topic.title}</p>
      <h1 className="mb-5 mt-1 font-display text-2xl font-semibold text-ink-900">{material.title}</h1>
      <PdfViewer url={`/api/materials/${material.id}`} watermark={`${user.name} · ${user.phone ?? user.username}`} />
    </>
  );
}

export default function ReadPage({ params }: PageProps<"/student/materials/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Read params={params} />
    </Suspense>
  );
}
