import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireUser, requireAdmin } from "@/lib/guard"

function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let out = ""
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export async function GET() {
  const guard = await requireUser()
  if ("error" in guard) return guard.error

  const supabase = createAdminClient()
  const { data: activities, error } = await supabase
    .from("activities")
    .select("*")
    .order("data", { ascending: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data: enrollments } = await supabase.from("enrollments").select("activity_id, checked_in")

  const counts = new Map<string, { inscrisi: number; prezenti: number }>()
  for (const e of enrollments ?? []) {
    const c = counts.get(e.activity_id) ?? { inscrisi: 0, prezenti: 0 }
    c.inscrisi += 1
    if (e.checked_in) c.prezenti += 1
    counts.set(e.activity_id, c)
  }

  const rows = (activities ?? []).map((a) => ({
    ...a,
    nr_inscrisi: counts.get(a.id)?.inscrisi ?? 0,
    nr_prezenti: counts.get(a.id)?.prezenti ?? 0,
  }))

  return NextResponse.json({ activities: rows })
}

export async function POST(req: Request) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const body = await req.json().catch(() => null)
  if (!body?.titlu || !body?.data || !body?.locatie || !body?.ora_inceput || !body?.ora_sfarsit) {
    return NextResponse.json({ error: "Câmpuri obligatorii lipsă" }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("activities")
    .insert({
      titlu: body.titlu,
      data: body.data,
      locatie: body.locatie,
      ora_inceput: body.ora_inceput,
      ora_sfarsit: body.ora_sfarsit,
      nr_maxim_participanti: Number(body.nr_maxim_participanti) || 0,
      status: body.status ?? "Planificată",
      checkin_code: randomCode(),
    })
    .select("*")
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ activity: data }, { status: 201 })
}
