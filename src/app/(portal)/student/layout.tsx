import { PortalShell } from "@/components/portal/PortalShell";
import type { PortalNavItem } from "@/components/portal/PortalNav";

const items: PortalNavItem[] = [
  { href: "/student", label: "Home", icon: "home" },
  { href: "/student/learn", label: "Learn", icon: "play" },
  { href: "/student/tests", label: "Tests", icon: "clipboard" },
  { href: "/student/revision", label: "Revision", icon: "bookmark" },
  { href: "/student/plan", label: "Study plan", icon: "calendar", bottom: false },
  { href: "/student/current-affairs", label: "Current affairs", icon: "newspaper", bottom: false },
  { href: "/student/videos", label: "All classes", icon: "video", bottom: false },
  { href: "/student/materials", label: "PDFs", icon: "book", bottom: false },
  { href: "/student/doubts", label: "Doubts", icon: "chat", bottom: false },
  { href: "/student/progress", label: "Progress", icon: "chart", bottom: false },
  { href: "/student/notices", label: "Notices", icon: "bell", bottom: false },
  { href: "/student/profile", label: "Profile", icon: "users" },
  { href: "/student/guide", label: "Help & guide", icon: "flag", bottom: false },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell title="Student" items={items} mobileNav="bottom">
      {children}
    </PortalShell>
  );
}
