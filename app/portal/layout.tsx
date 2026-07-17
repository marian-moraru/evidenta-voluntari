import { redirect } from "next/navigation"
import { getCurrentUser, toSessionUser } from "@/lib/session"
import { AppShell, type NavItem } from "@/components/app-shell"
import { Home, CalendarDays, Clock, QrCode, User } from "lucide-react"

const nav: NavItem[] = [
  { href: "/portal", label: "Acasă", icon: Home },
  { href: "/portal/activitati", label: "Activități", icon: CalendarDays },
  { href: "/portal/ture", label: "Turele mele", icon: Clock },
  { href: "/portal/checkin", label: "Check-in QR", icon: QrCode },
  { href: "/portal/profil", label: "Profilul meu", icon: User },
]

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect("/")

  return (
    <AppShell user={toSessionUser(user)} nav={nav}>
      {children}
    </AppShell>
  )
}
