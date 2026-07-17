import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/server"
import { setSession, toSessionUser } from "@/lib/session"
import type { Volunteer } from "@/lib/types"

export async function POST(req: Request) {
  const { pin } = await req.json().catch(() => ({ pin: "" }))

  if (!pin || typeof pin !== "string") {
    return NextResponse.json({ error: "PIN invalid" }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase.from("volunteers").select("*").eq("pin", pin.trim()).maybeSingle()

  if (error) {
    return NextResponse.json({ error: "Eroare de server" }, { status: 500 })
  }
  if (!data) {
    return NextResponse.json({ error: "PIN incorect" }, { status: 401 })
  }

  const volunteer = data as Volunteer
  if (volunteer.status === "inactiv") {
    return NextResponse.json({ error: "Cont inactiv. Contactați administratorul." }, { status: 403 })
  }

  await setSession(volunteer.id)
  return NextResponse.json({ user: toSessionUser(volunteer) })
}
