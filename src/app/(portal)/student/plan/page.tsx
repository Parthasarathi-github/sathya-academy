import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, EmptyState, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { PlanList } from "@/components/portal/PlanList";
import { requireUser } from "@/lib/auth";
import { coursePlan } from "@/lib/plan";

export const metadata: Metadata = { title: "Study plan" };

async function Plan() {
  const user = await requireUser("STUDENT");
  const items = await coursePlan(user.course ?? "");
  const upcoming = items.filter((i) => i.status !== "DONE");
  const done = items.filter((i) => i.status === "DONE");

  return (
    <>
      <PageTitle title="Study plan" subtitle="Your batch timetable. Keep up with the class — finish each chapter in its week." />
      {items.length === 0 ? (
        <EmptyState icon="calendar" text="Your teacher has not published the study plan yet." />
      ) : (
        <div className="space-y-6">
          {upcoming.length > 0 && (
            <Card>
              <h2 className="mb-4 font-display text-lg font-semibold text-ink-900">Now &amp; upcoming</h2>
              <PlanList items={upcoming} />
            </Card>
          )}
          {done.length > 0 && (
            <Card>
              <details>
                <summary className="cursor-pointer font-display text-lg font-semibold text-ink-900">Completed weeks ({done.length})</summary>
                <div className="mt-4">
                  <PlanList items={done} />
                </div>
              </details>
            </Card>
          )}
        </div>
      )}
    </>
  );
}

export default function StudentPlanPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Plan />
    </Suspense>
  );
}
