# PRD - Evidența Voluntari ISU Argeș

## Overview
Aplicație mobilă (React Native / Expo) pentru Inspectoratul pentru Situații de Urgență Cpt. Puica Nicolae Argeș, dedicată gestionării evidenței voluntarilor, activităților și turelor.

## Tech Stack
- **Frontend**: Expo Router + React Native + TypeScript
- **Backend**: FastAPI + MongoDB (Motor async)
- **Charts**: react-native-gifted-charts
- **Storage**: AsyncStorage (session)
- **Design**: Dark mode #0A0F1E, gradient accents blue/red

## Auth
- 4-digit PIN login (auto-generated, unique)
- Admin seeded with PIN `1234`
- Two roles: `admin`, `voluntar`

## Data Models
- **Volunteers**: nume, prenume, telefon (07XXXXXXXX), subunitate (6 fixed options ISU Argeș), pin (4 digits), status, rol, ore_cumulate, calificări (modul_1/2/14_saptamani/curs_stingere), alte_cursuri (array)
- **Activities**: titlu, data, locatie, ora_inceput/sfarsit, nr_maxim_participanti, status (Planificată/În desfășurare/Finalizată/Anulată)
- **Enrollments**: volunteer_id + activity_id
- **Shifts**: tip_tura, durata_tura, data_tura, status (În așteptare/Confirmată/Respinsă), ore_calculate

## Feature Highlights
- PIN login numeric keypad + 4 animated dots + shake on error
- Admin: Dashboard (6 stat cards + bar chart), Voluntari CRUD (search, filter, bulk delete, PIN eye toggle, auto PIN gen), Activități (calendar + list + multi-select volunteers + **QR check-in**), Aprobare Ture, Arhivă
- Volunteer: Portalul Meu (hero card + quick enroll), Înscrieri Ture (conditional tip based on qualifications), **Scan QR** (camera + manual code fallback), Prezență (history)
- Auto-hours: Activitate → Finalizată → ore adăugate voluntarilor înscriși
- Auto-hours: Shift → Confirmată → ore adăugate voluntarului
- **QR Check-in**: Fiecare activitate are cod unic 6 cifre. Admin afișează QR + cod backup, voluntarul scanează sau introduce manual. Admin poate marca și manual din listă. `checked_in`, `checkin_at`, `checkin_method` stocate pe enrollment.
- **Notificări in-app**: Bell icon în TopHeader cu badge unread. Notificări auto la: activitate nouă (toți activi), tură confirmată/respinsă (voluntar), anunț nou (toți).
- **Anunțuri (admin-only)**: Admin postează cu titlu + body + priority normal/important. Publicare declanșează notificări către toți voluntarii activi. Badge IMPORTANT roșu.
- Conditional shift options:
  - Autospecială de Stingere doar dacă curs_stingere = true
  - Membru 3 doar dacă modul_1 sau modul_14_saptamani = true
  - 24 ore doar pentru "membru 3"

## Business Enhancement
Sistemul calculează automat rata de participare la nivel organizațional și medie ore/voluntar → utile pentru raportare către conducerea ISU și motivarea voluntarilor.

## Files Structure
- `/app/backend/server.py` - FastAPI + MongoDB
- `/app/frontend/app/index.tsx` - PIN login
- `/app/frontend/app/admin/*` - Admin screens
- `/app/frontend/app/portal/*` - Volunteer portal
- `/app/frontend/src/api/client.ts` - API client
- `/app/frontend/src/components/Topbar.tsx` - Topbar navigation
- `/app/frontend/src/theme.ts` - Design tokens
- `/app/frontend/src/session.ts` - AsyncStorage session
