import { courseName } from "@/components/portal/admin-ui";
import { getCurrentUser } from "@/lib/auth";
import { csvResponse, istDateInput } from "@/lib/content";
import { prisma } from "@/lib/db";
import { summarise } from "@/lib/fees";

/** All students with contact and fee position, for Excel. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Not allowed.", { status: 403 });
  const [students, paid] = await Promise.all([
    prisma.user.findMany({ where: { role: "STUDENT" }, orderBy: { createdAt: "asc" } }),
    prisma.payment.groupBy({ by: ["userId"], _sum: { amount: true } }),
  ]);
  const paidBy = new Map(paid.map((p) => [p.userId, p._sum.amount ?? 0]));
  const rows = students.map((s) => {
    const f = summarise(s, paidBy.get(s.id) ?? 0);
    return [
      s.name,
      s.username,
      s.phone ?? "",
      s.email ?? "",
      s.city ?? "",
      courseName(s.course),
      s.active ? "Active" : "Inactive",
      istDateInput(s.createdAt),
      s.lastLoginAt ? istDateInput(s.lastLoginAt) : "",
      f.total,
      f.paid,
      f.balance,
      istDateInput(f.dueOn),
      f.overdue ? "Yes" : "",
    ];
  });
  return csvResponse("students.csv", [
    ["Name", "Student ID", "Phone", "Email", "Town", "Course", "Status", "Joined", "Last login", "Fee total", "Paid", "Balance", "Due on", "Overdue"],
    ...rows,
  ]);
}
