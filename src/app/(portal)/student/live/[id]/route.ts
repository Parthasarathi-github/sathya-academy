import { recordActivity } from "@/lib/activity";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

// "Join class" goes through here: marks the student present, then opens the meeting link.
export async function GET(request: Request, { params }: RouteContext<"/student/live/[id]">) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT" || user.mustChangePassword) return Response.redirect(new URL("/login", request.url), 303);

  const id = Number((await params).id);
  const live = Number.isInteger(id) ? await prisma.liveClass.findFirst({ where: { id, course: user.course ?? "" } }) : null;
  if (!live) return Response.redirect(new URL("/student/videos", request.url), 303);

  await prisma.liveAttendance.upsert({
    where: { liveClassId_userId: { liveClassId: live.id, userId: user.id } },
    create: { liveClassId: live.id, userId: user.id },
    update: {},
  });
  await recordActivity(user.id);
  return Response.redirect(live.url, 303);
}
