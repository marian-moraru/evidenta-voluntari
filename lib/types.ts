export interface Volunteer {
  id: string
  nume: string
  prenume: string
  telefon: string
  seria_luna: string | null
  seria_an: string | null
  subunitate: string
  pin: string
  status: string
  rol: string
  ore_cumulate: number
  modul_1: boolean
  modul_2: boolean
  modul_14_saptamani: boolean
  curs_stingere: boolean
  alte_cursuri: string[]
  created_at: string
}

export interface Activity {
  id: string
  titlu: string
  data: string
  locatie: string
  ora_inceput: string
  ora_sfarsit: string
  nr_maxim_participanti: number
  status: string
  checkin_code: string
  created_at: string
  // computed
  nr_inscrisi?: number
  nr_prezenti?: number
}

export interface Enrollment {
  id: string
  volunteer_id: string
  activity_id: string
  data_inscrierii: string
  checked_in: boolean
  checkin_at: string | null
  checkin_method: string | null
}

export interface Announcement {
  id: string
  title: string
  body: string
  priority: string
  created_by: string | null
  created_at: string
}

export interface Notification {
  id: string
  volunteer_id: string
  type: string
  title: string
  body: string
  ref_id: string | null
  read: boolean
  created_at: string
}

export interface Shift {
  id: string
  volunteer_id: string
  tip_tura: string
  durata_tura: string
  data_tura: string
  status: string
  ore_calculate: number
  created_at: string
  // joined
  volunteer?: Volunteer
}

export interface SessionUser {
  id: string
  nume: string
  prenume: string
  rol: string
  subunitate: string
}
