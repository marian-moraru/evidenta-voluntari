export const SUBUNITATI = [
  "Detașamentul de Pompieri Pitești",
  "Detașamentul de Pompieri Câmpulung",
  "Detașamentul de Pompieri Curtea de Argeș",
  "Detașamentul de Pompieri Costești",
  "Secția de Pompieri Topoloveni",
  "Secția de Pompieri Mioveni",
  "Garda de Intervenție Domnești",
  "Garda de Intervenție Rucăr",
  "Garda de Intervenție Vedea",
] as const

// Shift duration -> hours (from the original backend `shift_hours` rules).
export const DURATA_HOURS: Record<string, number> = {
  "12 ore": 12,
  "16 ore": 16,
  "24 ore": 24,
  "tura de noapte": 12,
}

export const DURATA_TURA = Object.keys(DURATA_HOURS)

// Types of shift (activity category during the shift).
export const TIP_TURA = ["Serviciu operativ", "Instruire", "Mentenanță", "Eveniment"]

export function computeShiftHours(durata: string): number {
  return DURATA_HOURS[durata] ?? 0
}

export const STATUS_TURA = {
  ASTEPTARE: "În așteptare",
  APROBATA: "Aprobată",
  RESPINSA: "Respinsă",
} as const

export const STATUS_ACTIVITATE = {
  PLANIFICATA: "Planificată",
  IN_DESFASURARE: "În desfășurare",
  FINALIZATA: "Finalizată",
  ANULATA: "Anulată",
} as const
