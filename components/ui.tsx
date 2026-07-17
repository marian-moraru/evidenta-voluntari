import type { ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, ReactNode } from "react"

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ")
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-lg border-2 border-ink bg-card p-5 shadow-hard", className)}>{children}</div>
  )
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost" | "danger" | "navy"
  size?: "sm" | "md"
}

export function Button({ variant = "primary", size = "md", className, children, ...props }: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-md border-2 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
  const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-4 py-2.5 text-sm" }
  const variants = {
    primary: "border-ink bg-primary text-primary-foreground hover:bg-primary-dark shadow-hard",
    navy: "border-ink bg-navy text-navy-foreground hover:opacity-90 shadow-hard",
    outline: "border-ink bg-card text-foreground hover:bg-muted shadow-hard",
    ghost: "border-transparent bg-transparent text-foreground hover:bg-muted",
    danger: "border-ink bg-card text-danger hover:bg-danger hover:text-primary-foreground shadow-hard",
  }
  return (
    <button className={cn(base, sizes[size], variants[variant], className)} {...props}>
      {children}
    </button>
  )
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-md border-2 border-ink bg-card px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary",
        className,
      )}
      {...props}
    />
  )
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full rounded-md border-2 border-ink bg-card px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </label>
  )
}

const badgeStyles: Record<string, string> = {
  activ: "bg-success/15 text-success border-success/40",
  inactiv: "bg-muted text-muted-foreground border-border",
  "În așteptare": "bg-warning/15 text-warning border-warning/40",
  Aprobată: "bg-success/15 text-success border-success/40",
  Respinsă: "bg-danger/15 text-danger border-danger/40",
  Planificată: "bg-info/15 text-info border-info/40",
  "În desfășurare": "bg-warning/15 text-warning border-warning/40",
  Finalizată: "bg-success/15 text-success border-success/40",
  Anulată: "bg-danger/15 text-danger border-danger/40",
  admin: "bg-navy text-navy-foreground border-ink",
  urgent: "bg-danger/15 text-danger border-danger/40",
  normal: "bg-muted text-muted-foreground border-border",
}

export function Badge({ children, tone }: { children: ReactNode; tone?: string }) {
  const style = (tone && badgeStyles[tone]) || "bg-muted text-muted-foreground border-border"
  return (
    <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold", style)}>
      {children}
    </span>
  )
}
