import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { NoticeList } from "@/components/portal/Notices";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Notices" };

async function Notices() {
  const user = await requireUser("STUDENT");
  const notices = await prisma.announcement.findMany({ where: { course: user.course ?? "" }, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], take: 100 });

  return (
    <>
      <Link href="/student" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900">
        ← Home
      </Link>
      <PageTitle title="Notices" subtitle="Updates from the academy." />
      <Card>{notices.length === 0 ? <p className="text-sm text-ink-500">No notices yet.</p> : <NoticeList notices={notices} />}</Card>
    </>
  );
}

export default function NoticesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Notices />
    </Suspense>
  );
}
