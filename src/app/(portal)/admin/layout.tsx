import { PortalShell } from "@/components/portal/PortalShell";
import type { PortalNavItem } from "@/components/portal/PortalNav";

const items: PortalNavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "home" },
  { href: "/admin/leads", label: "Call-backs", icon: "inbox" },
  { href: "/admin/students", label: "Students", icon: "users" },
  { href: "/admin/topics", label: "Topics", icon: "book" },
  { href: "/admin/videos", label: "Classes", icon: "video" },
  { href: "/admin/materials", label: "PDFs", icon: "file" },
  { href: "/admin/questions", label: "Question bank", icon: "target" },
  { href: "/admin/tests", label: "Tests", icon: "clipboard" },
  { href: "/admin/notices", label: "Notices", icon: "bell" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell title="Admin" items={items} mobileNav="pills">
      {children}
    </PortalShell>
  );
}
