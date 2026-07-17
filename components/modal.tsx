"use client"

import type { ReactNode } from "react"
import { X } from "lucide-react"

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto p-4">
      <div className="absolute inset-0 bg-navy/40" onClick={onClose} />
      <div className="relative z-10 my-8 w-full max-w-lg rounded-xl border-2 border-ink bg-card shadow-hard-ink">
        <div className="flex items-center justify-between border-b-2 border-ink px-5 py-3">
          <h2 className="font-display text-lg font-bold text-navy">{title}</h2>
          <button onClick={onClose} aria-label="Închide" className="rounded-md p-1 hover:bg-muted">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
