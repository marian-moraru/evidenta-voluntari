import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/guard"

export async function GET() {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const supabase = createAdminClient()
  const [{ data: volunteers }, { data: activities }, { data: shifts }] = await Promise.all([
    supabase.from("volunteers").select("id,status,subunitate,ore_cumulate,rol"),
    supabase.from("activities").select("id,status,data"),
    supabase.from("shifts").select("id,status,ore_calculate"),
  ])

  const vols = volunteers ?? []
  const acts = activities ?? []
  const shf = shifts ?? []

  const totalVoluntari = vols.filter((v) => v.rol !== "admin").length
  const activi = vols.filter((v) => v.status === "activ" && v.rol !== "admin").length
  const inactivi = vols.filter((v) => v.status === "inactiv").length
  const oreTotale = vols.reduce((s, v) => s + (v.ore_cumulate ?? 0), 0)

  const today = new Date().toISOString().slice(0, 10)
  const activitatiViitoare = acts.filter((a) => a.data >= today).length

  const perSubunitate: Record<string, { voluntari: number; ore: number }> = {}
  for (const v of vols) {
    if (v.rol === "admin") continue
    const key = v.subunitate || "Nespecificat"
    perSubunitate[key] = perSubunitate[key] ?? { voluntari: 0, ore: 0 }
    perSubunitate[key].voluntari += 1
    perSubunitate[key].ore += v.ore_cumulate ?? 0
  }

  const tureAsteptare = shf.filter((s) => s.status === "În așteptare").length
  const tureAprobate = shf.filter((s) => s.status === "Aprobată").length

  return NextResponse.json({
    stats: {
      totalVoluntari,
      activi,
      inactivi,
      oreTotale: Math.round(oreTotale * 100) / 100,
      totalActivitati: acts.length,
      activitatiViitoare,
      tureAsteptare,
      tureAprobate,
      perSubunitate: Object.entries(perSubunitate)
        .map(([subunitate, val]) => ({ subunitate, ...val }))
        .sort((a, b) => b.voluntari - a.voluntari),
    },
  })
}
