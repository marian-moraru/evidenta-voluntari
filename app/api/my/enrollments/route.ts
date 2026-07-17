import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireUser } from "@/lib/guard"

export async function GET() {
  const guard = await requireUser()
  if ("error" in guard) return guard.error
  const { user } = guard

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("enrollments")
    .select("*, activity:activities(*)")
    .eq("volunteer_id", user.id)
    .order("data_inscrierii", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ enrollments: data ?? [] })
}
