import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireUser } from "@/lib/guard"

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireUser()
  if ("error" in guard) return guard.error
  const { user } = guard

  const { id } = await params
  const supabase = createAdminClient()

  const { data: activity } = await supabase.from("activities").select("*").eq("id", id).single()
  if (!activity) return NextResponse.json({ error: "Activitate inexistentă" }, { status: 404 })

  if (activity.nr_maxim_participanti > 0) {
    const { count } = await supabase
      .from("enrollments")
      .select("*", { count: "exact", head: true })
      .eq("activity_id", id)
    if ((count ?? 0) >= activity.nr_maxim_participanti) {
      return NextResponse.json({ error: "Numărul maxim de participanți a fost atins" }, { status: 409 })
    }
  }

  const { data, error } = await supabase
    .from("enrollments")
    .insert({ volunteer_id: user.id, activity_id: id })
    .select("*")
    .single()

  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "Deja înscris" }, { status: 409 })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ enrollment: data }, { status: 201 })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireUser()
  if ("error" in guard) return guard.error
  const { user } = guard

  const { id } = await params
  const supabase = createAdminClient()
  const { error } = await supabase.from("enrollments").delete().eq("activity_id", id).eq("volunteer_id", user.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
