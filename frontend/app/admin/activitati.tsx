import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable, TextInput, Modal, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api/client";
import { theme, radius, spacing } from "../../src/theme";
import CheckinModal from "../../src/components/CheckinModal";

const STATUSES = ["Planificată", "În desfășurare", "Finalizată", "Anulată"];

interface ActForm {
  titlu: string; data: string; locatie: string;
  ora_inceput: string; ora_sfarsit: string;
  nr_maxim_participanti: string; status: string;
  volunteer_ids: string[];
}

const emptyForm: ActForm = {
  titlu: "", data: new Date().toISOString().slice(0, 10), locatie: "",
  ora_inceput: "08:00", ora_sfarsit: "16:00",
  nr_maxim_participanti: "10", status: "Planificată", volunteer_ids: [],
};

function statusMeta(s: string) {
  if (s === "Finalizată") return { color: theme.success, bg: "#D1FAE5" };
  if (s === "Anulată") return { color: theme.brand, bg: "#FEE2E2" };
  if (s === "În desfășurare") return { color: theme.warning, bg: "#FEF3C7" };
  return { color: theme.info, bg: "#DBEAFE" };
}

export default function Activitati() {
  const [items, setItems] = useState<any[]>([]);
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ActForm>(emptyForm);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0);
  const [tab, setTab] = useState<"lista" | "calendar">("lista");
  const [checkinFor, setCheckinFor] = useState<any | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [a, v] = await Promise.all([api.listActivities(), api.listVolunteers()]);
      setItems(a); setVolunteers(v);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditingId(null); setForm(emptyForm); setErr(""); setModalOpen(true); };
  const openEdit = (a: any) => {
    setEditingId(a.id);
    setForm({
      titlu: a.titlu, data: a.data, locatie: a.locatie,
      ora_inceput: a.ora_inceput, ora_sfarsit: a.ora_sfarsit,
      nr_maxim_participanti: String(a.nr_maxim_participanti),
      status: a.status, volunteer_ids: a.volunteer_ids || [],
    });
    setErr(""); setModalOpen(true);
  };

  const save = async () => {
    setErr("");
    if (!form.titlu || !form.locatie || !form.data) { setErr("Titlu, dată, locație obligatorii"); return; }
    setSaving(true);
    try {
      const payload = { ...form, nr_maxim_participanti: parseInt(form.nr_maxim_participanti) || 0 };
      if (editingId) await api.updateActivity(editingId, payload);
      else await api.createActivity(payload);
      setModalOpen(false); await load();
    } catch (e: any) { setErr(e.message); }
    finally { setSaving(false); }
  };

  const del = async (id: string) => { await api.deleteActivity(id); await load(); };

  const calendarInfo = useMemo(() => {
    const now = new Date();
    now.setMonth(now.getMonth() + monthOffset);
    const year = now.getFullYear(); const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDay = (new Date(year, month, 1).getDay() + 6) % 7;
    const dayHasAct: Record<number, number> = {};
    items.forEach((a) => {
      const d = new Date(a.data);
      if (d.getFullYear() === year && d.getMonth() === month) dayHasAct[d.getDate()] = (dayHasAct[d.getDate()] || 0) + 1;
    });
    return { year, month, daysInMonth, startDay, dayHasAct, monthName: now.toLocaleDateString("ro-RO", { month: "long", year: "numeric" }) };
  }, [monthOffset, items]);

  const toggleVol = (id: string) => {
    if (form.volunteer_ids.includes(id)) setForm({ ...form, volunteer_ids: form.volunteer_ids.filter((x) => x !== id) });
    else setForm({ ...form, volunteer_ids: [...form.volunteer_ids, id] });
  };

  return (
    <View style={styles.wrap} testID="activitati-screen">
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <Text style={styles.h1}>Activități</Text>
            <Text style={styles.h1Sub}>{items.length} total · {items.filter(i => i.status === "Planificată").length} planificate</Text>
          </View>
          <Pressable onPress={openAdd} style={styles.addBtn} testID="add-activity-btn">
            <Ionicons name="add" size={18} color={theme.onDark} />
            <Text style={styles.addBtnText}>Adaugă</Text>
          </Pressable>
        </View>

        {/* Segmented control */}
        <View style={styles.segmentWrap}>
          {[
            { k: "lista", label: "Listă", icon: "list-outline" },
            { k: "calendar", label: "Calendar", icon: "calendar-outline" },
          ].map((s: any) => (
            <Pressable key={s.k} onPress={() => setTab(s.k)} style={[styles.segment, tab === s.k && styles.segmentActive]}>
              <Ionicons name={s.icon} size={14} color={tab === s.k ? theme.onDark : theme.ink} />
              <Text style={[styles.segmentText, tab === s.k && styles.segmentTextActive]}>{s.label}</Text>
            </Pressable>
          ))}
        </View>

        {tab === "calendar" ? (
          <View style={styles.calCard}>
            <View style={styles.calHead}>
              <Pressable onPress={() => setMonthOffset(monthOffset - 1)} style={styles.calNav}><Ionicons name="chevron-back" size={16} color={theme.ink} /></Pressable>
              <Text style={styles.calTitle}>{calendarInfo.monthName}</Text>
              <Pressable onPress={() => setMonthOffset(monthOffset + 1)} style={styles.calNav}><Ionicons name="chevron-forward" size={16} color={theme.ink} /></Pressable>
            </View>
            <View style={styles.calWeek}>
              {["L", "Ma", "Mi", "J", "V", "S", "D"].map((d, i) => <Text key={i} style={styles.calWeekText}>{d}</Text>)}
            </View>
            <View style={styles.calGrid}>
              {Array.from({ length: calendarInfo.startDay }).map((_, i) => <View key={`e${i}`} style={styles.calCell} />)}
              {Array.from({ length: calendarInfo.daysInMonth }).map((_, i) => {
                const d = i + 1;
                const has = calendarInfo.dayHasAct[d];
                return (
                  <View key={d} style={styles.calCell}>
                    <View style={[styles.calDayBox, has && styles.calDayBoxActive]}>
                      <Text style={[styles.calCellText, has && { color: theme.onDark, fontWeight: "800" }]}>{d}</Text>
                      {has ? <Text style={styles.calCount}>{has}</Text> : null}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="calendar-outline" size={36} color={theme.inkLight} />
            <Text style={styles.emptyText}>Nicio activitate</Text>
          </View>
        ) : (
          items.map((a) => {
            const meta = statusMeta(a.status);
            return (
              <View key={a.id} style={styles.card}>
                <View style={styles.cardHead}>
                  <View style={styles.dateBadge}>
                    <Text style={styles.dateDay}>{a.data.slice(8, 10)}</Text>
                    <Text style={styles.dateMonth}>{a.data.slice(5, 7)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{a.titlu}</Text>
                    <View style={styles.metaRow}>
                      <Ionicons name="location-outline" size={11} color={theme.inkDim} />
                      <Text style={styles.metaText} numberOfLines={1}>{a.locatie}</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Ionicons name="time-outline" size={11} color={theme.inkDim} />
                      <Text style={styles.metaText}>{a.ora_inceput} - {a.ora_sfarsit}</Text>
                      <Text style={styles.metaDot}>·</Text>
                      <Ionicons name="people-outline" size={11} color={theme.inkDim} />
                      <Text style={styles.metaText}>{a.volunteer_ids?.length || 0}/{a.nr_maxim_participanti}</Text>
                    </View>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: meta.bg, borderColor: meta.color }]}>
                    <Text style={[styles.statusText, { color: meta.color }]}>{a.status}</Text>
                  </View>
                </View>
                <View style={styles.cardActs}>
                  <Pressable onPress={() => setCheckinFor(a)} style={[styles.iconBtn, { backgroundColor: theme.info + "18", borderColor: theme.info }]} testID={`checkin-${a.id}`}>
                    <Ionicons name="qr-code-outline" size={14} color={theme.info} />
                  </Pressable>
                  <Pressable onPress={() => openEdit(a)} style={styles.iconBtn} testID={`edit-act-${a.id}`}>
                    <Ionicons name="create-outline" size={14} color={theme.ink} />
                  </Pressable>
                  <Pressable onPress={() => del(a.id)} style={[styles.iconBtn, { backgroundColor: theme.brand }]} testID={`del-act-${a.id}`}>
                    <Ionicons name="trash-outline" size={14} color={theme.onDark} />
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{editingId ? "Editează activitate" : "Activitate nouă"}</Text>
              <Pressable onPress={() => setModalOpen(false)} style={styles.iconBtnSm}><Ionicons name="close" size={18} color={theme.ink} /></Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
              <F label="Titlu"><TextInput style={styles.input} value={form.titlu} onChangeText={(t) => setForm({ ...form, titlu: t })} placeholderTextColor={theme.inkLight} testID="input-titlu" /></F>
              <F label="Dată (YYYY-MM-DD)"><TextInput style={styles.input} value={form.data} onChangeText={(t) => setForm({ ...form, data: t })} placeholderTextColor={theme.inkLight} /></F>
              <F label="Locație"><TextInput style={styles.input} value={form.locatie} onChangeText={(t) => setForm({ ...form, locatie: t })} placeholderTextColor={theme.inkLight} /></F>
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <View style={{ flex: 1 }}><F label="Ora început"><TextInput style={styles.input} value={form.ora_inceput} onChangeText={(t) => setForm({ ...form, ora_inceput: t })} placeholderTextColor={theme.inkLight} /></F></View>
                <View style={{ flex: 1 }}><F label="Ora sfârșit"><TextInput style={styles.input} value={form.ora_sfarsit} onChangeText={(t) => setForm({ ...form, ora_sfarsit: t })} placeholderTextColor={theme.inkLight} /></F></View>
              </View>
              <F label="Nr. maxim participanți"><TextInput style={styles.input} value={form.nr_maxim_participanti} keyboardType="numeric" onChangeText={(t) => setForm({ ...form, nr_maxim_participanti: t })} placeholderTextColor={theme.inkLight} /></F>
              <F label="Status">
                <View style={styles.pickerRow}>
                  {STATUSES.map((s) => (
                    <Pressable key={s} onPress={() => setForm({ ...form, status: s })} style={[styles.chipSm, form.status === s && styles.chipSmActive]}>
                      <Text style={[styles.chipSmText, form.status === s && { color: theme.onDark }]}>{s}</Text>
                    </Pressable>
                  ))}
                </View>
              </F>
              <Text style={styles.sectionTitle}>Voluntari înscriși ({form.volunteer_ids.length})</Text>
              <View style={{ maxHeight: 240, borderWidth: 1.5, borderColor: theme.borderInk, borderRadius: radius.sm, backgroundColor: theme.surface }}>
                <ScrollView nestedScrollEnabled>
                  {volunteers.filter(v => v.rol === "voluntar").map((v) => {
                    const on = form.volunteer_ids.includes(v.id);
                    return (
                      <Pressable key={v.id} onPress={() => toggleVol(v.id)} style={styles.volRow}>
                        <View style={[styles.checkbox, on && styles.checkboxOn]}>{on && <Ionicons name="checkmark" size={12} color={theme.onDark} />}</View>
                        <Text style={styles.volName}>{v.prenume} {v.nume}</Text>
                        <Text style={styles.volSub} numberOfLines={1}>{v.subunitate.split(" ").slice(-1)[0]}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
              {err ? <Text style={styles.errText}>{err}</Text> : null}
            </ScrollView>
            <View style={styles.modalFoot}>
              <Pressable style={styles.cancelBtn} onPress={() => setModalOpen(false)}><Text style={styles.cancelText}>Anulează</Text></Pressable>
              <Pressable style={styles.saveBtn} disabled={saving} onPress={save} testID="save-activity-btn">
                {saving ? <ActivityIndicator color={theme.onDark} /> : <Text style={styles.saveText}>Salvează</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <CheckinModal open={!!checkinFor} onClose={() => { setCheckinFor(null); load(); }} activity={checkinFor} />
    </View>
  );
}

function F({ label, children }: { label: string; children: any }) {
  return (<View style={{ gap: 6 }}><Text style={styles.fieldLbl}>{label}</Text>{children}</View>);
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  h1: { color: theme.ink, fontSize: 26, fontWeight: "900", letterSpacing: -0.8 },
  h1Sub: { color: theme.inkDim, fontSize: 11, fontWeight: "600", marginTop: 2 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.ink, paddingHorizontal: 14, height: 40, borderRadius: radius.pill, borderWidth: 2, borderColor: theme.borderInk },
  addBtnText: { color: theme.onDark, fontWeight: "800", fontSize: 12 },

  segmentWrap: { flexDirection: "row", backgroundColor: theme.surface, borderRadius: radius.pill, padding: 4, borderWidth: 2, borderColor: theme.borderInk, gap: 4 },
  segment: { flex: 1, height: 36, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: radius.pill },
  segmentActive: { backgroundColor: theme.ink },
  segmentText: { color: theme.ink, fontSize: 12, fontWeight: "700" },
  segmentTextActive: { color: theme.onDark },

  calCard: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 2, borderColor: theme.borderInk },
  calHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm },
  calNav: { width: 34, height: 34, borderRadius: radius.sm, backgroundColor: theme.bgAlt, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: theme.borderInk },
  calTitle: { color: theme.ink, fontSize: 15, fontWeight: "800", textTransform: "capitalize" },
  calWeek: { flexDirection: "row", justifyContent: "space-around", marginBottom: 4 },
  calWeekText: { color: theme.inkDim, fontSize: 10, width: `${100/7}%`, textAlign: "center", fontWeight: "700" },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: { width: `${100/7}%`, aspectRatio: 1, padding: 2 },
  calDayBox: { flex: 1, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "transparent" },
  calDayBoxActive: { backgroundColor: theme.brand, borderColor: theme.borderInk },
  calCellText: { color: theme.ink, fontSize: 12, fontWeight: "600" },
  calCount: { color: theme.onDark, fontSize: 8, fontWeight: "700", position: "absolute", bottom: 2, right: 4 },

  card: { backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 2, borderColor: theme.borderInk, gap: spacing.sm },
  cardHead: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  dateBadge: { width: 46, height: 46, borderRadius: radius.sm, backgroundColor: theme.bg, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  dateDay: { color: theme.ink, fontSize: 16, fontWeight: "900", lineHeight: 18 },
  dateMonth: { color: theme.inkDim, fontSize: 9, fontWeight: "700" },
  cardTitle: { color: theme.ink, fontSize: 14, fontWeight: "800", marginBottom: 3 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  metaText: { color: theme.inkDim, fontSize: 11, fontWeight: "600" },
  metaDot: { color: theme.inkLight, marginHorizontal: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1.5 },
  statusText: { fontSize: 9, fontWeight: "800", letterSpacing: 0.3 },
  cardActs: { flexDirection: "row", gap: 6, justifyContent: "flex-end" },
  iconBtn: { width: 30, height: 30, borderRadius: radius.sm, backgroundColor: theme.bgAlt, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: theme.borderInk },

  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 8 },
  emptyText: { color: theme.inkDim, fontSize: 12, fontWeight: "600" },

  modalBg: { flex: 1, backgroundColor: "rgba(11,18,32,0.5)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: theme.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: "92%", borderTopWidth: 2, borderColor: theme.borderInk },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.inkLight, alignSelf: "center", marginTop: 10 },
  modalHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.border },
  modalTitle: { color: theme.ink, fontSize: 18, fontWeight: "900", letterSpacing: -0.4 },
  iconBtnSm: { width: 30, height: 30, borderRadius: radius.sm, backgroundColor: theme.bgAlt, alignItems: "center", justifyContent: "center" },
  modalFoot: { flexDirection: "row", gap: spacing.sm, padding: spacing.lg, borderTopWidth: 1, borderTopColor: theme.border },
  input: { backgroundColor: theme.surface, borderRadius: radius.sm, paddingHorizontal: spacing.md, height: 44, color: theme.ink, fontSize: 13, borderWidth: 1.5, borderColor: theme.borderInk, fontWeight: "600" },
  fieldLbl: { color: theme.inkDim, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  sectionTitle: { color: theme.ink, fontWeight: "800", fontSize: 12, marginTop: 8, textTransform: "uppercase", letterSpacing: 0.5 },
  pickerRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chipSm: { paddingHorizontal: 12, height: 32, borderRadius: radius.pill, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center", backgroundColor: theme.surface },
  chipSmActive: { backgroundColor: theme.ink },
  chipSmText: { color: theme.ink, fontSize: 11, fontWeight: "700" },
  volRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.border },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center", backgroundColor: theme.surface },
  checkboxOn: { backgroundColor: theme.ink },
  volName: { color: theme.ink, flex: 1, fontSize: 13, fontWeight: "600" },
  volSub: { color: theme.inkDim, fontSize: 10 },
  errText: { color: theme.brand, fontSize: 12, fontWeight: "700" },
  cancelBtn: { flex: 1, height: 46, borderRadius: radius.pill, borderWidth: 2, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center", backgroundColor: theme.surface },
  cancelText: { color: theme.ink, fontWeight: "800" },
  saveBtn: { flex: 1, height: 46, borderRadius: radius.pill, backgroundColor: theme.ink, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: theme.borderInk },
  saveText: { color: theme.onDark, fontWeight: "800" },
});
