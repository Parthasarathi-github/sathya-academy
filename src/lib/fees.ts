import "server-only";
import { prisma } from "@/lib/db";

export type FeeSummary = { total: number; paid: number; balance: number; dueOn: Date | null; overdue: boolean };

export function summarise(user: { feeTotal: number; feeDueOn: Date | null }, paid: number, now = Date.now()): FeeSummary {
  const balance = Math.max(0, user.feeTotal - paid);
  return {
    total: user.feeTotal,
    paid,
    balance,
    dueOn: balance > 0 ? user.feeDueOn : null,
    overdue: balance > 0 && !!user.feeDueOn && user.feeDueOn.getTime() < now,
  };
}

export async function feeSummary(userId: number): Promise<FeeSummary & { payments: Awaited<ReturnType<typeof payments>> }> {
  const [user, list] = await Promise.all([prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { feeTotal: true, feeDueOn: true } }), payments(userId)]);
  return { ...summarise(user, list.reduce((s, p) => s + p.amount, 0)), payments: list };
}

const payments = (userId: number) => prisma.payment.findMany({ where: { userId }, orderBy: [{ paidOn: "desc" }, { id: "desc" }] });

/** Start of the current month in IST, as a UTC Date. */
export function monthStartIST(now = Date.now()) {
  const ist = new Date(now + 5.5 * 3600_000);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), 1) - 5.5 * 3600_000);
}

export const receiptNo = (id: number) => `SA-${String(id).padStart(5, "0")}`;

/** Payment + student + balance right after that payment. Pass `userId` to restrict to one student. */
export async function receiptData(paymentId: number, userId?: number) {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, ...(userId ? { userId } : {}) },
    include: { user: { select: { name: true, username: true, phone: true, course: true, feeTotal: true } } },
  });
  if (!payment) return null;
  const upTo = await prisma.payment.aggregate({
    where: { userId: payment.userId, OR: [{ paidOn: { lt: payment.paidOn } }, { paidOn: payment.paidOn, id: { lte: payment.id } }] },
    _sum: { amount: true },
  });
  return { payment, student: payment.user, balance: Math.max(0, payment.user.feeTotal - (upTo._sum.amount ?? 0)) };
}
