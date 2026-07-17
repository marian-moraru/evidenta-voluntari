import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireUser, requireAdmin } from "@/lib/guard"

export async function GET() {
  const guard = await requireUser()
  if ("error" in guard) return guard.error

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ announcements: data ?? [] })
}

export async function POST(req: Request) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error
  const { user } = guard

  const body = await req.json().catch(() => null)
  if (!body?.title || !body?.body) {
    return NextResponse.json({ error: "Titlu și conținut obligatorii" }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("announcements")
    .insert({
      title: body.title,
      body: body.body,
      priority: body.priority ?? "normal",
      created_by: user.id,
    })
    .select("*")
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Fan-out a notification to all active volunteers.
  const { data: vols } = await supabase.from("volunteers").select("id").eq("status", "activ")
  if (vols?.length) {
    await supabase.from("notifications").insert(
      vols.map((v) => ({
        volunteer_id: v.id,
        type: "announcement",
        title: body.title,
        body: body.body,
        ref_id: data.id,
      })),
    )
  }

  return NextResponse.json({ announcement: data }, { status: 201 })
}
