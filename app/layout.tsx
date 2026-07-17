import type { Metadata, Viewport } from "next"
import { Plus_Jakarta_Sans, Manrope } from "next/font/google"
import "./globals.css"

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
})

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Evidența Voluntari — ISU Argeș",
  description:
    "Platformă de evidență a voluntarilor, activităților și turelor pentru ISU Argeș.",
}

export const viewport: Viewport = {
  themeColor: "#dc2626",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ro" className={`${jakarta.variable} ${manrope.variable} bg-background`}>
      <body className="font-sans">{children}</body>
    </html>
  )
}
