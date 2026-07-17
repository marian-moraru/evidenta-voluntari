import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireUser } from "@/lib/guard"

export async function POST(req: Request) {
  const guard = await requireUser()
  if ("error" in guard) return guard.error
  const { user } = guard

  const { code } = await req.json().catch(() => ({ code: "" }))
  if (!code) return NextResponse.json({ error: "Cod lipsă" }, { status: 400 })

  const supabase = createAdminClient()
  const { data: activity } = await supabase
    .from("activities")
    .select("*")
    .eq("checkin_code", String(code).trim().toUpperCase())
    .maybeSingle()

  if (!activity) return NextResponse.json({ error: "Cod invalid" }, { status: 404 })

  // Ensure enrollment exists (auto-enroll on check-in if capacity allows).
  const { data: existing } = await supabase
    .from("enrollments")
    .select("*")
    .eq("activity_id", activity.id)
    .eq("volunteer_id", user.id)
    .maybeSingle()

  if (!existing) {
    const { error: insErr } = await supabase
      .from("enrollments")
      .insert({ volunteer_id: user.id, activity_id: activity.id, checked_in: true, checkin_at: new Date().toISOString(), checkin_method: "qr" })
    if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 })
  } else {
    if (existing.checked_in) {
      return NextResponse.json({ error: "Prezența a fost deja înregistrată", activity }, { status: 409 })
    }
    const { error: updErr } = await supabase
      .from("enrollments")
      .update({ checked_in: true, checkin_at: new Date().toISOString(), checkin_method: "qr" })
      .eq("id", existing.id)
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, activity })
}
