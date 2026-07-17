import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireUser } from "@/lib/guard"
import { computeShiftHours } from "@/lib/constants"

export async function GET(req: Request) {
  const guard = await requireUser()
  if ("error" in guard) return guard.error
  const { user } = guard

  const { searchParams } = new URL(req.url)
  const status = searchParams.get("status")
  const mine = searchParams.get("mine")

  const supabase = createAdminClient()
  let query = supabase
    .from("shifts")
    .select("*, volunteer:volunteers(id,nume,prenume,subunitate)")
    .order("created_at", { ascending: false })

  // Non-admins can only see their own shifts.
  if (user.rol !== "admin" || mine === "1") {
    query = query.eq("volunteer_id", user.id)
  }
  if (status) query = query.eq("status", status)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ shifts: data ?? [] })
}

export async function POST(req: Request) {
  const guard = await requireUser()
  if ("error" in guard) return guard.error
  const { user } = guard

  const body = await req.json().catch(() => null)
  if (!body?.tip_tura || !body?.durata_tura || !body?.data_tura) {
    return NextResponse.json({ error: "Câmpuri obligatorii lipsă" }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("shifts")
    .insert({
      volunteer_id: user.id,
      tip_tura: body.tip_tura,
      durata_tura: body.durata_tura,
      data_tura: body.data_tura,
      status: "În așteptare",
      ore_calculate: computeShiftHours(body.durata_tura),
    })
    .select("*")
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ shift: data }, { status: 201 })
}
