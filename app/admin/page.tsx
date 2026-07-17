"use client"

import useSWR from "swr"
import { Users, UserCheck, Clock, CalendarDays, ClipboardList } from "lucide-react"
import { fetcher } from "@/lib/fetcher"
import { Card } from "@/components/ui"

interface Stats {
  totalVoluntari: number
  activi: number
  inactivi: number
  oreTotale: number
  totalActivitati: number
  activitatiViitoare: number
  tureAsteptare: number
  tureAprobate: number
  perSubunitate: { subunitate: string; voluntari: number; ore: number }[]
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number | string
  accent?: boolean
}) {
  return (
    <Card className={accent ? "bg-primary text-primary-foreground" : ""}>
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-xs font-semibold uppercase tracking-wide ${accent ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
            {label}
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold">{value}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-lg border-2 border-ink ${accent ? "bg-primary-dark" : "bg-muted"}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </Card>
  )
}

export default function AdminDashboard() {
  const { data, isLoading } = useSWR<{ stats: Stats }>("/api/stats", fetcher)
  const s = data?.stats

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-navy">Panou de control</h1>
        <p className="text-sm text-muted-foreground">Prezentare generală a activității voluntarilor</p>
      </div>

      {isLoading || !s ? (
        <p className="text-sm text-muted-foreground">Se încarcă...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={Users} label="Total voluntari" value={s.totalVoluntari} accent />
            <StatCard icon={UserCheck} label="Voluntari activi" value={s.activi} />
            <StatCard icon={Clock} label="Ore cumulate" value={s.oreTotale} />
            <StatCard icon={CalendarDays} label="Activități viitoare" value={s.activitatiViitoare} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <StatCard icon={CalendarDays} label="Total activități" value={s.totalActivitati} />
            <StatCard icon={ClipboardList} label="Ture în așteptare" value={s.tureAsteptare} />
            <StatCard icon={ClipboardList} label="Ture aprobate" value={s.tureAprobate} />
          </div>

          <Card>
            <h2 className="mb-4 font-display text-lg font-bold text-navy">Distribuție pe subunități</h2>
            {s.perSubunitate.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nu există date.</p>
            ) : (
              <div className="space-y-3">
                {s.perSubunitate.map((row) => {
                  const max = Math.max(...s.perSubunitate.map((r) => r.voluntari), 1)
                  return (
                    <div key={row.subunitate}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="font-medium">{row.subunitate}</span>
                        <span className="text-muted-foreground">
                          {row.voluntari} voluntari · {Math.round(row.ore)} ore
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-muted">
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${(row.voluntari / max) * 100}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
