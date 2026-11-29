import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink, PageSkeleton } from "@/components/portal/PortalShell";
import { PrintButton } from "@/components/portal/PrintButton";
import { Receipt } from "@/components/portal/Receipt";
import { requireUser } from "@/lib/auth";
import { receiptData } from "@/lib/fees";

export const metadata: Metadata = { title: "Fee receipt" };

async function StudentReceipt({ params }: { params: PageProps<"/student/fees/receipt/[id]">["params"] }) {
  const user = await requireUser("STUDENT");
  const id = Number((await params).id);
  const data = Number.isInteger(id) ? await receiptData(id, user.id) : null;
  if (!data) notFound();
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <BackLink href="/student/profile">My profile</BackLink>
        <PrintButton />
      </div>
      <Receipt {...data} />
    </>
  );
}

export default function StudentReceiptPage({ params }: PageProps<"/student/fees/receipt/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StudentReceipt params={params} />
    </Suspense>
  );
}
