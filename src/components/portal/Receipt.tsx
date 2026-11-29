import { site } from "@/content/site";
import { LogoMark } from "@/components/ui";
import { courseName, formatDay } from "@/components/portal/admin-ui";
import { rupees } from "@/lib/content";
import { receiptNo } from "@/lib/fees";

const METHODS: Record<string, string> = { CASH: "Cash", UPI: "UPI", BANK: "Bank transfer", CARD: "Card" };

type Props = {
  payment: { id: number; amount: number; method: string; reference: string; note: string; paidOn: Date };
  student: { name: string; username: string; phone: string | null; course: string | null };
  balance: number;
};

/** Printable fee receipt (A5-ish card; prints cleanly with the browser's "Save as PDF"). */
export function Receipt({ payment, student, balance }: Props) {
  const rows = [
    ["Student", student.name],
    ["Student ID", student.username],
    ["Phone", student.phone ?? "—"],
    ["Course", courseName(student.course)],
    ["Payment mode", METHODS[payment.method] ?? payment.method],
    ...(payment.reference ? [["Reference", payment.reference]] : []),
    ...(payment.note ? [["For", payment.note]] : []),
  ];
  return (
    <article className="mx-auto max-w-xl rounded-3xl border border-sand-300 bg-white p-8 print:max-w-none print:rounded-none print:border-0 print:p-0">
      <header className="flex items-start gap-4 border-b border-dashed border-sand-300 pb-6">
        <LogoMark className="h-12 w-12 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-semibold text-ink-900">{site.name.en}</p>
          <p className="text-xs leading-relaxed text-ink-500">
            {site.contact.address.en}
            <br />
            {site.contact.phone} · {site.contact.email}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-400">Receipt</p>
          <p className="font-display text-lg font-semibold text-ink-900">{receiptNo(payment.id)}</p>
          <p className="text-xs text-ink-500">{formatDay(payment.paidOn)}</p>
        </div>
      </header>

      <dl className="divide-y divide-sand-200 py-4 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2">
            <dt className="text-ink-500">{k}</dt>
            <dd className="text-right font-medium text-ink-900">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="flex items-center justify-between rounded-2xl bg-ink-950 px-5 py-4 text-white print:border print:border-ink-900 print:bg-white print:text-ink-900">
        <span className="text-sm">Amount received</span>
        <span className="font-display text-2xl font-semibold">{rupees(payment.amount)}</span>
      </div>
      <p className="mt-3 text-right text-xs text-ink-500">Balance after this payment: {rupees(balance)}</p>

      <footer className="mt-10 flex items-end justify-between text-xs text-ink-400">
        <span>Computer-generated receipt.</span>
        <span className="border-t border-ink-300 px-6 pt-1 text-ink-500">Authorised signature</span>
      </footer>
    </article>
  );
}
