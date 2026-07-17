import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { requireAdmin } from "@/lib/guard"

async function generateUniquePin(supabase: ReturnType<typeof createAdminClient>): Promise<string> {
  for (let i = 0; i < 1000; i++) {
    const pin = String(Math.floor(Math.random() * 10000)).padStart(4, "0")
    const { data } = await supabase.from("volunteers").select("id").eq("pin", pin).maybeSingle()
    if (!data) return pin
  }
  throw new Error("Nu s-a putut genera un PIN unic")
}

export async function GET(req: Request) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const { searchParams } = new URL(req.url)
  const status = searchParams.get("status")
  const subunitate = searchParams.get("subunitate")
  const search = searchParams.get("search")

  const supabase = createAdminClient()
  let query = supabase.from("volunteers").select("*").order("created_at", { ascending: false })

  if (status) query = query.eq("status", status)
  if (subunitate) query = query.eq("subunitate", subunitate)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let rows = data ?? []
  if (search) {
    const s = search.toLowerCase()
    rows = rows.filter(
      (v) =>
        v.nume.toLowerCase().includes(s) ||
        v.prenume.toLowerCase().includes(s) ||
        v.telefon.includes(s) ||
        v.pin.includes(s),
    )
  }

  return NextResponse.json({ volunteers: rows })
}

export async function POST(req: Request) {
  const guard = await requireAdmin()
  if ("error" in guard) return guard.error

  const body = await req.json().catch(() => null)
  if (!body?.nume || !body?.prenume || !body?.telefon || !body?.subunitate) {
    return NextResponse.json({ error: "Câmpuri obligatorii lipsă" }, { status: 400 })
  }

  const supabase = createAdminClient()
  const pin = body.pin?.trim() || (await generateUniquePin(supabase))

  const { data, error } = await supabase
    .from("volunteers")
    .insert({
      nume: body.nume,
      prenume: body.prenume,
      telefon: body.telefon,
      seria_luna: body.seria_luna ?? null,
      seria_an: body.seria_an ?? null,
      subunitate: body.subunitate,
      pin,
      status: body.status ?? "activ",
      rol: body.rol ?? "voluntar",
      modul_1: !!body.modul_1,
      modul_2: !!body.modul_2,
      modul_14_saptamani: !!body.modul_14_saptamani,
      curs_stingere: !!body.curs_stingere,
      alte_cursuri: body.alte_cursuri ?? [],
    })
    .select("*")
    .single()

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "PIN-ul există deja" }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ volunteer: data }, { status: 201 })
}
