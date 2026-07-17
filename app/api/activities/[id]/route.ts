import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireUser, requireAdmin } from "@/lib/guard"

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireUser()
  if ("error" in guard) return guard.error

  const { id } = await params
  const supabase = createAdminClient()
  const { data, error } = await supabase.from("activities").select("*").eq("id", id).single()
  if (error) return NextResponse.json({ error: "Activitate inexistentă" }, { status: 404 })

  const { count: inscrisi } = await supabase
    .from("enrollments")
    .select("*", { count: "exact", head: true })
    .eq("activity_id", id)
  const { count: prezenti } = await supabase
    .from("enrollments")
    .select("*", { count: "exact", head: true })
    .eq("activity_id", id)
    .eq("checked_in", true)

  return NextResponse.json({ activity: { ...data, nr_inscrisi: inscrisi ?? 0, nr_prezenti: prezenti ?? 0 } })
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const allowed = [
    "titlu",
    "data",
    "locatie",
    "ora_inceput",
    "ora_sfarsit",
    "nr_maxim_participanti",
    "status",
  ]
  const update: Record<string, unknown> = {}
  for (const key of allowed) if (key in body) update[key] = body[key]

  const supabase = createAdminClient()
  const { data, error } = await supabase.from("activities").update(update).eq("id", id).select("*").single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ activity: data })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const { id } = await params
  const supabase = createAdminClient()
  const { error } = await supabase.from("activities").delete().eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
