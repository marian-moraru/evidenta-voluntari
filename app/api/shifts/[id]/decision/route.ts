import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/guard"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const { id } = await params
  const { decision } = await req.json().catch(() => ({ decision: "" }))
  if (!["aproba", "respinge"].includes(decision)) {
    return NextResponse.json({ error: "Decizie invalidă" }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data: shift } = await supabase.from("shifts").select("*").eq("id", id).single()
  if (!shift) return NextResponse.json({ error: "Tură inexistentă" }, { status: 404 })

  if (shift.status !== "În așteptare") {
    return NextResponse.json({ error: "Tura a fost deja procesată" }, { status: 409 })
  }

  const newStatus = decision === "aproba" ? "Aprobată" : "Respinsă"
  const { data: updated, error } = await supabase
    .from("shifts")
    .update({ status: newStatus })
    .eq("id", id)
    .select("*")
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // On approval, accumulate hours on the volunteer.
  if (decision === "aproba" && shift.ore_calculate > 0) {
    const { data: vol } = await supabase
      .from("volunteers")
      .select("ore_cumulate")
      .eq("id", shift.volunteer_id)
      .single()
    const newTotal = (vol?.ore_cumulate ?? 0) + shift.ore_calculate
    await supabase.from("volunteers").update({ ore_cumulate: newTotal }).eq("id", shift.volunteer_id)
  }

  // Notify the volunteer.
  await supabase.from("notifications").insert({
    volunteer_id: shift.volunteer_id,
    type: "shift",
    title: decision === "aproba" ? "Tură aprobată" : "Tură respinsă",
    body:
      decision === "aproba"
        ? `Tura din ${shift.data_tura} (${shift.ore_calculate}h) a fost aprobată.`
        : `Tura din ${shift.data_tura} a fost respinsă.`,
    ref_id: id,
  })

  return NextResponse.json({ shift: updated })
}
