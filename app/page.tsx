"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Delete, ShieldCheck, LogIn } from "lucide-react"
import { Button } from "@/components/ui"
import { apiPost } from "@/lib/fetcher"
import type { SessionUser } from "@/lib/types"

export default function LoginPage() {
  const router = useRouter()
  const [pin, setPin] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const press = (d: string) => {
    setError("")
    if (pin.length >= 4) return
    setPin((p) => p + d)
  }
  const back = () => {
    setError("")
    setPin((p) => p.slice(0, -1))
  }

  async function submit() {
    if (pin.length < 4) {
      setError("Introduceți codul PIN din 4 cifre")
      return
    }
    setLoading(true)
    setError("")
    try {
      const { user } = await apiPost<{ user: SessionUser }>("/api/auth/login", { pin })
      router.push(user.rol === "admin" ? "/admin" : "/portal")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Autentificare eșuată")
      setPin("")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-xl border-2 border-ink bg-primary text-primary-foreground shadow-hard-ink">
            <ShieldCheck className="h-9 w-9" />
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-navy">Evidența Voluntari</h1>
          <p className="mt-1 text-sm text-muted-foreground">ISU Argeș — Autentificare cu PIN</p>
        </div>

        <div className="rounded-xl border-2 border-ink bg-card p-6 shadow-hard-ink">
          <div className="mb-5 flex justify-center gap-3">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`h-4 w-4 rounded-full border-2 border-ink ${i < pin.length ? "bg-primary" : "bg-muted"}`}
              />
            ))}
          </div>

          {error && (
            <p className="mb-3 rounded-md border-2 border-danger/40 bg-danger/10 px-3 py-2 text-center text-sm font-medium text-danger">
              {error}
            </p>
          )}

          <div className="grid grid-cols-3 gap-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button
                key={d}
                onClick={() => press(d)}
                className="rounded-md border-2 border-ink bg-card py-4 text-xl font-bold shadow-hard hover:bg-muted"
              >
                {d}
              </button>
            ))}
            <button
              onClick={back}
              aria-label="Șterge"
              className="flex items-center justify-center rounded-md border-2 border-ink bg-muted py-4 shadow-hard hover:bg-accent"
            >
              <Delete className="h-5 w-5" />
            </button>
            <button
              onClick={() => press("0")}
              className="rounded-md border-2 border-ink bg-card py-4 text-xl font-bold shadow-hard hover:bg-muted"
            >
              0
            </button>
            <button
              onClick={submit}
              disabled={loading}
              aria-label="Autentificare"
              className="flex items-center justify-center rounded-md border-2 border-ink bg-primary py-4 text-primary-foreground shadow-hard hover:bg-primary-dark disabled:opacity-50"
            >
              <LogIn className="h-5 w-5" />
            </button>
          </div>

          <Button onClick={submit} disabled={loading} className="mt-5 w-full">
            {loading ? "Se verifică..." : "Intră în cont"}
          </Button>
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Demo: admin <span className="font-semibold text-foreground">1234</span> · voluntar{" "}
          <span className="font-semibold text-foreground">1111</span>
        </p>
      </div>
    </main>
  )
}
