import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { formatDay } from "@/components/portal/admin-ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "PDFs" };

async function Materials() {
  const user = await requireUser("STUDENT");
  const topics = await prisma.topic.findMany({
    where: { course: user.course ?? "", materials: { some: {} } },
    orderBy: { position: "asc" },
    include: { materials: { orderBy: { createdAt: "asc" } } },
  });

  return (
    <>
      <PageTitle title="Study materials" subtitle="Notes and PDFs for your course. Read them here anytime." />
      {topics.length === 0 ? (
        <Card className="py-12 text-center">
          <Icon name="book" className="mx-auto h-8 w-8 text-gold-500" />
          <p className="mt-3 text-sm text-ink-500">PDFs will appear here once the academy uploads them.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {topics.map((t) => (
            <Card key={t.id}>
              <h2 className="font-display text-lg font-semibold text-ink-900">{t.title}</h2>
              <ul className="mt-2 divide-y divide-sand-200">
                {t.materials.map((m) => (
                  <li key={m.id}>
                    <Link href={`/student/materials/${m.id}`} className="group flex items-center gap-4 py-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-50 text-gold-600">
                        <Icon name="file" className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-ink-900">{m.title}</span>
                        <span className="block text-xs text-ink-500">Added {formatDay(m.createdAt)}</span>
                      </span>
                      <Icon name="arrowRight" className="h-4 w-4 text-ink-300 transition group-hover:translate-x-1 group-hover:text-ink-900" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

export default function MaterialsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Materials />
    </Suspense>
  );
}
