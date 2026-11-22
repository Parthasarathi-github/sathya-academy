import { PortalShell } from "@/components/portal/PortalShell";
import type { PortalNavItem } from "@/components/portal/PortalNav";

const items: PortalNavItem[] = [
  { href: "/student", label: "Home", icon: "home" },
  { href: "/student/videos", label: "Classes", icon: "play" },
  { href: "/student/tests", label: "Tests", icon: "clipboard" },
  { href: "/student/materials", label: "PDFs", icon: "book" },
  { href: "/student/progress", label: "Progress", icon: "chart" },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell title="Student" items={items} mobileNav="bottom">
      {children}
    </PortalShell>
  );
}
