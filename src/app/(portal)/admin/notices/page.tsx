import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteAnnouncement, toggleAnnouncementPin } from "@/app/content-actions";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { CourseTabs, otherCourses, selectedCourse } from "@/components/portal/admin-ui";
import { AnnouncementForm } from "@/components/portal/content-forms";
import { AdminAction } from "@/components/portal/forms";
import { NoticeList } from "@/components/portal/Notices";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Notices" };

async function Notices({ searchParams }: { searchParams: PageProps<"/admin/notices">["searchParams"] }) {
  await requireUser("ADMIN");
  const course = await selectedCourse(searchParams);
  const [notices, others] = await Promise.all([
    prisma.announcement.findMany({ where: { course }, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], take: 100 }),
    otherCourses(course),
  ]);

  return (
    <>
      <PageTitle title="Notices" subtitle="Post updates like class time changes, test dates or holidays. Students see them on their home page." />
      <CourseTabs basePath="/admin/notices" active={course} />

      <Card>
        <h2 className="mb-5 font-display text-lg font-semibold text-ink-900">Post a notice</h2>
        <AnnouncementForm course={course} others={others} />
      </Card>

      <Card className="mt-6">
        <h2 className="mb-5 font-display text-lg font-semibold text-ink-900">Posted notices ({notices.length})</h2>
        {notices.length === 0 ? (
          <p className="text-sm text-ink-500">No notices for this course yet.</p>
        ) : (
          <NoticeList
            notices={notices}
            action={(n) => (
              <div className="flex shrink-0 gap-3 text-xs">
                <AdminAction action={toggleAnnouncementPin} id={n.id}>
                  {n.pinned ? "Unpin" : "Pin"}
                </AdminAction>
                <AdminAction action={deleteAnnouncement} id={n.id} confirmText="Delete this notice? (Only for this course.)">
                  Delete
                </AdminAction>
              </div>
            )}
          />
        )}
      </Card>
    </>
  );
}

export default function NoticesPage({ searchParams }: PageProps<"/admin/notices">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Notices searchParams={searchParams} />
    </Suspense>
  );
}
