"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import useSWR from "swr"
import { Bell, LogOut, Menu, ShieldCheck, X } from "lucide-react"
import { fetcher, apiPost } from "@/lib/fetcher"
import { cn } from "@/components/ui"
import type { Notification, SessionUser } from "@/lib/types"

export interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

export function AppShell({
  user,
  nav,
  children,
}: {
  user: SessionUser
  nav: NavItem[]
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  const { data, mutate } = useSWR<{ notifications: Notification[]; unread: number }>(
    "/api/notifications",
    fetcher,
    { refreshInterval: 20000 },
  )

  async function logout() {
    await apiPost("/api/auth/logout")
    router.push("/")
  }

  async function markRead() {
    await apiPost("/api/notifications")
    mutate()
  }

  const NavLinks = ({ onClick }: { onClick?: () => void }) => (
    <>
      {nav.map((item) => {
        const active = pathname === item.href
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onClick}
            className={cn(
              "flex items-center gap-3 rounded-md border-2 px-3 py-2.5 text-sm font-semibold transition-colors",
              active
                ? "border-ink bg-primary text-primary-foreground shadow-hard"
                : "border-transparent text-foreground hover:bg-muted",
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
            {item.label}
          </Link>
        )
      })}
    </>
  )

  return (
    <div className="flex min-h-screen bg-muted">
      {/* Sidebar (desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r-2 border-ink bg-card p-4 lg:flex">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-ink bg-primary text-primary-foreground">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-sm font-extrabold leading-tight text-navy">Evidența Voluntari</p>
            <p className="text-xs text-muted-foreground">ISU Argeș</p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1.5">
          <NavLinks />
        </nav>
        <button
          onClick={logout}
          className="mt-4 flex items-center gap-3 rounded-md border-2 border-ink px-3 py-2.5 text-sm font-semibold text-danger hover:bg-danger hover:text-primary-foreground"
        >
          <LogOut className="h-5 w-5" /> Deconectare
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b-2 border-ink bg-card px-4 py-3">
          <button className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Meniu">
            <Menu className="h-6 w-6" />
          </button>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-navy">
              {user.prenume} {user.nume}
            </p>
            <p className="truncate text-xs text-muted-foreground">{user.subunitate}</p>
          </div>
          <div className="relative">
            <button
              onClick={() => {
                setNotifOpen((o) => !o)
                if (!notifOpen && data?.unread) markRead()
              }}
              className="relative flex h-10 w-10 items-center justify-center rounded-md border-2 border-ink bg-card shadow-hard"
              aria-label="Notificări"
            >
              <Bell className="h-5 w-5" />
              {(data?.unread ?? 0) > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-ink bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {data!.unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-12 z-30 max-h-96 w-80 overflow-auto rounded-md border-2 border-ink bg-card shadow-hard-ink">
                <div className="border-b-2 border-ink px-3 py-2 font-display text-sm font-bold">Notificări</div>
                {(data?.notifications ?? []).length === 0 && (
                  <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nicio notificare</p>
                )}
                {(data?.notifications ?? []).map((n) => (
                  <div key={n.id} className="border-b border-border px-3 py-2.5 last:border-0">
                    <p className="text-sm font-semibold">{n.title}</p>
                    {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col border-r-2 border-ink bg-card p-4">
            <div className="mb-6 flex items-center justify-between">
              <span className="font-display font-extrabold text-navy">Meniu</span>
              <button onClick={() => setMobileOpen(false)} aria-label="Închide">
                <X className="h-6 w-6" />
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-1.5">
              <NavLinks onClick={() => setMobileOpen(false)} />
            </nav>
            <button
              onClick={logout}
              className="mt-4 flex items-center gap-3 rounded-md border-2 border-ink px-3 py-2.5 text-sm font-semibold text-danger"
            >
              <LogOut className="h-5 w-5" /> Deconectare
            </button>
          </aside>
        </div>
      )}
    </div>
  )
}
