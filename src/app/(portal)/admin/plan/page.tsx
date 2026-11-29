import type { Metadata } from "next";
import { Suspense } from "react";
import { clearPlan, deletePlanItem } from "@/app/content-actions";
import { Card, EmptyState, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { PlanList } from "@/components/portal/PlanList";
import { CourseTabs, selectedCourse } from "@/components/portal/admin-ui";
import { GeneratePlanForm, PlanItemForm } from "@/components/portal/content-forms";
import { AdminAction } from "@/components/portal/forms";
import { istDay } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { coursePlan } from "@/lib/plan";
import { chapterOptions } from "@/lib/syllabus";

export const metadata: Metadata = { title: "Study plan" };

async function Plan({ searchParams }: { searchParams: PageProps<"/admin/plan">["searchParams"] }) {
  await requireUser("ADMIN");
  const course = await selectedCourse(searchParams);
  const [items, chapters] = await Promise.all([coursePlan(course), chapterOptions(course)]);
  const options = chapters.map(({ value, label }) => ({ value, label }));

  return (
    <>
      <PageTitle title="Study plan" subtitle="The batch timetable. Students see “this week” on their home page and the full plan in the portal." />
      <CourseTabs basePath="/admin/plan" active={course} />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-6">
          <Card>
            <h2 className="mb-1 font-display text-lg font-semibold text-ink-900">Quick fill</h2>
            <p className="mb-4 text-xs text-ink-500">Schedules every chapter not yet in the plan, in syllabus order. Sundays are skipped.</p>
            <GeneratePlanForm course={course} today={istDay()} />
          </Card>
          <Card>
            <h2 className="mb-4 font-display text-lg font-semibold text-ink-900">Add one row</h2>
            <PlanItemForm course={course} chapters={options} />
          </Card>
        </div>

        <Card className="h-fit">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-ink-900">Plan ({items.length})</h2>
            {items.length > 0 && (
              <div className="text-xs">
                <AdminAction action={clearPlan} id={0} extra={{ course }} confirmText="Remove the whole study plan for this course?">
                  Clear all
                </AdminAction>
              </div>
            )}
          </div>
          {items.length === 0 ? (
            <EmptyState icon="calendar" text="No plan yet. Use Quick fill to build one from the syllabus." />
          ) : (
            <PlanList
              items={items}
              chapterHref={(id) => `/admin/topics?course=${course}#c${id}`}
              actions={(i) => (
                <AdminAction action={deletePlanItem} id={i.id} confirmText={`Remove "${i.title}" from the plan?`}>
                  Remove
                </AdminAction>
              )}
            />
          )}
        </Card>
      </div>
    </>
  );
}

export default function PlanPage({ searchParams }: PageProps<"/admin/plan">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Plan searchParams={searchParams} />
    </Suspense>
  );
}
