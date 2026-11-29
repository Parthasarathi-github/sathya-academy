import type { Metadata } from "next";
import { Suspense } from "react";
import { Guide } from "@/components/portal/Guide";
import { PageSkeleton } from "@/components/portal/PortalShell";
import { adminFlow, guidePages } from "@/content/help";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Guide" };

async function Content() {
  await requireUser("ADMIN");
  return <Guide title="Guide" subtitle="How the portal works — the flow first, then every page and what it is for." flow={adminFlow} pages={guidePages("/admin")} />;
}

export default function GuidePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}
