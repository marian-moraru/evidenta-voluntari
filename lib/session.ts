import { cookies } from "next/headers"
import { createAdminClient } from "@/lib/supabase/server"
import type { SessionUser, Volunteer } from "@/lib/types"

const COOKIE_NAME = "voluntar_session"

export async function setSession(volunteerId: string) {
  const jar = await cookies()
  jar.set(COOKIE_NAME, volunteerId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  })
}

export async function clearSession() {
  const jar = await cookies()
  jar.delete(COOKIE_NAME)
}

export async function getCurrentUser(): Promise<Volunteer | null> {
  const jar = await cookies()
  const id = jar.get(COOKIE_NAME)?.value
  if (!id) return null

  const supabase = createAdminClient()
  const { data, error } = await supabase.from("volunteers").select("*").eq("id", id).single()

  if (error || !data) return null
  return data as Volunteer
}

export function toSessionUser(v: Volunteer): SessionUser {
  return {
    id: v.id,
    nume: v.nume,
    prenume: v.prenume,
    rol: v.rol,
    subunitate: v.subunitate,
  }
}
