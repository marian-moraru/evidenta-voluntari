import { NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/session"
import type { Volunteer } from "@/lib/types"

export async function requireUser(): Promise<{ user: Volunteer } | { error: NextResponse }> {
  const user = await getCurrentUser()
  if (!user) {
    return { error: NextResponse.json({ error: "Neautentificat" }, { status: 401 }) }
  }
  return { user }
}

export async function requireAdmin(): Promise<{ user: Volunteer } | { error: NextResponse }> {
  const user = await getCurrentUser()
  if (!user) {
    return { error: NextResponse.json({ error: "Neautentificat" }, { status: 401 }) }
  }
  if (user.rol !== "admin") {
    return { error: NextResponse.json({ error: "Acces interzis" }, { status: 403 }) }
  }
  return { user }
}
