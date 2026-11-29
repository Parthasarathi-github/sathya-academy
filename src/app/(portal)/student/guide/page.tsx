import type { Metadata } from "next";
import { Suspense } from "react";
import { Guide } from "@/components/portal/Guide";
import { PageSkeleton } from "@/components/portal/PortalShell";
import { studentFlow, guidePages } from "@/content/help";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Help & guide" };

async function Content() {
  await requireUser("STUDENT");
  return <Guide title="Help & guide" subtitle="How to use the app — start with Learn and follow the steps." flow={studentFlow} pages={guidePages("/student")} />;
}

export default function GuidePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}
