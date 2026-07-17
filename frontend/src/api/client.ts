const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

async function req(path: string, options: RequestInit = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = data?.detail || data?.message || `Eroare ${res.status}`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return data;
}

export const api = {
  login: (pin: string) => req("/auth/login", { method: "POST", body: JSON.stringify({ pin }) }),
  me: (id: string) => req(`/auth/me/${id}`),

  listVolunteers: () => req("/volunteers"),
  createVolunteer: (v: any) => req("/volunteers", { method: "POST", body: JSON.stringify(v) }),
  updateVolunteer: (id: string, v: any) => req(`/volunteers/${id}`, { method: "PUT", body: JSON.stringify(v) }),
  deleteVolunteer: (id: string) => req(`/volunteers/${id}`, { method: "DELETE" }),
  bulkDeleteVolunteers: (ids: string[]) => req("/volunteers/bulk-delete", { method: "POST", body: JSON.stringify({ ids }) }),

  listActivities: () => req("/activities"),
  createActivity: (a: any) => req("/activities", { method: "POST", body: JSON.stringify(a) }),
  updateActivity: (id: string, a: any) => req(`/activities/${id}`, { method: "PUT", body: JSON.stringify(a) }),
  deleteActivity: (id: string) => req(`/activities/${id}`, { method: "DELETE" }),

  enroll: (volunteer_id: string, activity_id: string) =>
    req("/enrollments", { method: "POST", body: JSON.stringify({ volunteer_id, activity_id }) }),
  enrollmentsByVolunteer: (vid: string) => req(`/enrollments/by-volunteer/${vid}`),

  createShift: (s: any) => req("/shifts", { method: "POST", body: JSON.stringify(s) }),
  listShifts: (status?: string) => req(`/shifts${status ? `?status=${encodeURIComponent(status)}` : ""}`),
  shiftsByVolunteer: (vid: string) => req(`/shifts/by-volunteer/${vid}`),
  approveShift: (sid: string) => req(`/shifts/${sid}/approve`, { method: "POST" }),
  rejectShift: (sid: string) => req(`/shifts/${sid}/reject`, { method: "POST" }),

  stats: () => req("/stats/dashboard"),
  subunitati: () => req("/meta/subunitati"),

  // Announcements
  listAnnouncements: () => req("/announcements"),
  createAnnouncement: (a: any) => req("/announcements", { method: "POST", body: JSON.stringify(a) }),
  deleteAnnouncement: (id: string, by_id: string) => req(`/announcements/${id}?by_id=${by_id}`, { method: "DELETE" }),

  // Notifications
  notifications: (vid: string, unread_only = false) => req(`/notifications/by-volunteer/${vid}${unread_only ? "?unread_only=true" : ""}`),
  unreadCount: (vid: string) => req(`/notifications/unread-count/${vid}`),
  markRead: (nid: string) => req(`/notifications/${nid}/mark-read`, { method: "POST" }),
  markAllRead: (vid: string) => req(`/notifications/mark-all-read/${vid}`, { method: "POST" }),

  // Check-in
  qrCheckin: (aid: string, volunteer_id: string, code: string) =>
    req(`/activities/${aid}/checkin`, { method: "POST", body: JSON.stringify({ volunteer_id, code }) }),
  manualCheckin: (aid: string, volunteer_id: string) =>
    req(`/activities/${aid}/manual-checkin`, { method: "POST", body: JSON.stringify({ volunteer_id }) }),
  listCheckins: (aid: string) => req(`/activities/${aid}/checkins`),
};

export const SUBUNITATI = [
  "Detașamentul de Pompieri Pitești",
  "Detașamentul de Pompieri Bradu",
  "Detașamentul de Pompieri Curtea de Argeș",
  "Detașamentul de Pompieri Câmpulung",
  "Secția de Pompieri Costești",
  "Secția de Pompieri Topoloveni",
];

export const LUNI = ["Ianuarie", "Februarie", "Martie", "Aprilie", "Mai", "Iunie", "Iulie", "August", "Septembrie", "Octombrie", "Noiembrie", "Decembrie"];
export const ANI = Array.from({ length: 10 }, (_, i) => `${new Date().getFullYear() - 5 + i}`);
