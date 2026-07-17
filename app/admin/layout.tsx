import { redirect } from "next/navigation"
import { getCurrentUser, toSessionUser } from "@/lib/session"
import { AppShell, type NavItem } from "@/components/app-shell"
import { LayoutDashboard, Users, CalendarDays, ClipboardCheck, Megaphone } from "lucide-react"

const nav: NavItem[] = [
  { href: "/admin", label: "Panou de control", icon: LayoutDashboard },
  { href: "/admin/voluntari", label: "Voluntari", icon: Users },
  { href: "/admin/activitati", label: "Activități", icon: CalendarDays },
  { href: "/admin/ture", label: "Aprobare ture", icon: ClipboardCheck },
  { href: "/admin/anunturi", label: "Anunțuri", icon: Megaphone },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect("/")
  if (user.rol !== "admin") redirect("/portal")

  return (
    <AppShell user={toSessionUser(user)} nav={nav}>
      {children}
    </AppShell>
  )
}
