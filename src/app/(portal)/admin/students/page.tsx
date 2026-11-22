import type { Metadata } from "next";
import { Suspense } from "react";
import { changeStudentDeviceLimit, resetStudentDevices, toggleStudentActive } from "@/app/portal-actions";
import { site } from "@/content/site";
import { Icon } from "@/components/icons";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { courseName, formatDate } from "@/components/portal/admin-ui";
import { AdminAction, CreateStudentForm, ResetPasswordButton } from "@/components/portal/forms";
import { Avatar, courseOptions } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Students" };

const loginUrl = `${site.url}/login`;

async function Students({ searchParams }: { searchParams: PageProps<"/admin/students">["searchParams"] }) {
  await requireUser("ADMIN");
  const params = await searchParams;
  const pick = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : undefined);
  const defaults = { name: pick("name"), phone: pick("phone"), course: pick("course") };

  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    orderBy: { createdAt: "desc" },
    include: { devices: { orderBy: { createdAt: "asc" } } },
  });

  return (
    <>
      <PageTitle title="Students" subtitle="Create a login after the call-back and share it with the student." />

      <Card>
        <h2 className="mb-5 font-display text-lg font-semibold text-ink-900">Add a student</h2>
        <CreateStudentForm courseOptions={courseOptions("en")} loginUrl={loginUrl} defaults={defaults} />
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold text-ink-900">All students ({students.length})</h2>
        {students.length === 0 ? (
          <p className="mt-4 text-sm text-ink-500">No students yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-sand-200">
            {students.map((s) => (
              <li key={s.id} className="grid gap-3 py-4 md:grid-cols-[1fr_auto] md:items-start">
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar name={s.name} size="sm" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink-900">{s.name}</span>
                      {!s.active && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">Inactive</span>}
                      {s.active && s.mustChangePassword && (
                        <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[11px] font-semibold text-gold-600">Password not set</span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink-500">
                      @{s.username} · {s.phone ?? "—"} · {courseName(s.course)}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-400">
                      Joined {formatDate(s.createdAt)} · Last login {s.lastLoginAt ? formatDate(s.lastLoginAt) : "never"}
                    </p>
                    <div className="mt-2 rounded-xl bg-sand-100/70 px-3 py-2 text-xs text-ink-600">
                      <p className="flex flex-wrap items-center gap-x-2 font-semibold text-ink-800">
                        <Icon name="monitor" className="h-3.5 w-3.5" />
                        Devices {s.devices.length}/{s.maxDevices}
                        {s.devices.length === 0 && <span className="font-normal text-ink-400">— registers on next login</span>}
                      </p>
                      {s.devices.map((d) => (
                        <p key={d.id} className="mt-0.5 text-ink-500">
                          {d.label} · last used {formatDate(d.lastSeenAt)}
                        </p>
                      ))}
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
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
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-start gap-4 pl-[52px] md:pl-0">
                  <ResetPasswordButton id={s.id} loginUrl={loginUrl} />
                  <form action={toggleStudentActive}>
                    <input type="hidden" name="id" value={s.id} />
                    <button
                      type="submit"
                      className={`text-xs font-semibold underline-offset-2 hover:underline ${s.active ? "text-red-600" : "text-brand-700"}`}
                    >
                      {s.active ? "Deactivate" : "Activate"}
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

export default function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Students searchParams={searchParams} />
    </Suspense>
  );
}
