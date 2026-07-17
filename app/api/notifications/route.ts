import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireUser } from "@/lib/guard"

export async function GET() {
  const guard = await requireUser()
  if ("error" in guard) return guard.error
  const { user } = guard

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("volunteer_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const unread = (data ?? []).filter((n) => !n.read).length
  return NextResponse.json({ notifications: data ?? [], unread })
}

export async function POST() {
  // Mark all as read.
  const guard = await requireUser()
  if ("error" in guard) return guard.error
  const { user } = guard

  const supabase = createAdminClient()
  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("volunteer_id", user.id)
    .eq("read", false)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
