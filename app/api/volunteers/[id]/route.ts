import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/guard"

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const { id } = await params
  const supabase = createAdminClient()
  const { data, error } = await supabase.from("volunteers").select("*").eq("id", id).single()
  if (error) return NextResponse.json({ error: "Voluntar inexistent" }, { status: 404 })
  return NextResponse.json({ volunteer: data })
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const { id } = await params
  const body = await req.json().catch(() => ({}))

  const allowed = [
    "nume",
    "prenume",
    "telefon",
    "seria_luna",
    "seria_an",
    "subunitate",
    "status",
    "rol",
    "ore_cumulate",
    "modul_1",
    "modul_2",
    "modul_14_saptamani",
    "curs_stingere",
    "alte_cursuri",
    "pin",
  ]
  const update: Record<string, unknown> = {}
  for (const key of allowed) {
    if (key in body) update[key] = body[key]
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase.from("volunteers").update(update).eq("id", id).select("*").single()
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "PIN-ul există deja" }, { status: 409 })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ volunteer: data })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const { id } = await params
  const supabase = createAdminClient()
  const { error } = await supabase.from("volunteers").delete().eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
