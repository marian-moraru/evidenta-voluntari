import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/guard"

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const { id } = await params
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("enrollments")
    .select("*, volunteer:volunteers(*)")
    .eq("activity_id", id)
    .order("data_inscrierii", { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ participants: data ?? [] })
}
