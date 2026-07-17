import React, { useEffect, useMemo, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, Pressable, TextInput, Modal, ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api/client";
import { theme, radius, spacing } from "../../src/theme";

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

function statusColor(s: string) {
  if (s === "Finalizată") return theme.success;
  if (s === "Anulată") return theme.danger;
  if (s === "În desfășurare") return theme.warning;
  return theme.brand;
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
      const payload = {
        ...form,
        nr_maxim_participanti: parseInt(form.nr_maxim_participanti) || 0,
      };
      if (editingId) await api.updateActivity(editingId, payload);
      else await api.createActivity(payload);
      setModalOpen(false); await load();
    } catch (e: any) { setErr(e.message); }
    finally { setSaving(false); }
  };

  const del = async (id: string) => { await api.deleteActivity(id); await load(); };

  // Calendar view
  const calendarInfo = useMemo(() => {
    const now = new Date();
    now.setMonth(now.getMonth() + monthOffset);
    const year = now.getFullYear(); const month = now.getMonth();
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDay = (first.getDay() + 6) % 7; // Monday first
    const dayHasAct: Record<number, number> = {};
    items.forEach((a) => {
      const d = new Date(a.data);
      if (d.getFullYear() === year && d.getMonth() === month) {
        dayHasAct[d.getDate()] = (dayHasAct[d.getDate()] || 0) + 1;
      }
    });
    return { year, month, daysInMonth, startDay, dayHasAct, monthName: now.toLocaleDateString("ro-RO", { month: "long", year: "numeric" }) };
  }, [monthOffset, items]);

  const toggleVol = (id: string) => {
    if (form.volunteer_ids.includes(id)) setForm({ ...form, volunteer_ids: form.volunteer_ids.filter((x) => x !== id) });
    else setForm({ ...form, volunteer_ids: [...form.volunteer_ids, id] });
  };

  return (
    <View style={styles.wrap} testID="activitati-screen">
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <Text style={styles.h1}>Activități</Text>
          <Pressable onPress={openAdd} style={styles.addBtn} testID="add-activity-btn">
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Adaugă</Text>
          </Pressable>
        </View>

        <View style={styles.calCard}>
          <View style={styles.calHead}>
            <Pressable onPress={() => setMonthOffset(monthOffset - 1)} style={styles.calNav}>
              <Ionicons name="chevron-back" size={18} color={theme.text} />
            </Pressable>
            <Text style={styles.calTitle}>{calendarInfo.monthName}</Text>
            <Pressable onPress={() => setMonthOffset(monthOffset + 1)} style={styles.calNav}>
              <Ionicons name="chevron-forward" size={18} color={theme.text} />
            </Pressable>
          </View>
          <View style={styles.calWeek}>
            {["L", "Ma", "Mi", "J", "V", "S", "D"].map((d, i) => (
              <Text key={i} style={styles.calWeekText}>{d}</Text>
            ))}
          </View>
          <View style={styles.calGrid}>
            {Array.from({ length: calendarInfo.startDay }).map((_, i) => (
              <View key={`e${i}`} style={styles.calCell} />
            ))}
            {Array.from({ length: calendarInfo.daysInMonth }).map((_, i) => {
              const d = i + 1;
              const has = calendarInfo.dayHasAct[d];
              return (
                <View key={d} style={styles.calCell}>
                  <Text style={styles.calCellText}>{d}</Text>
                  {has ? <View style={styles.calDot} /> : null}
                </View>
              );
            })}
          </View>
        </View>

        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="calendar-outline" size={40} color={theme.textDim} />
            <Text style={styles.emptyText}>Nu există activități</Text>
          </View>
        ) : (
          items.map((a) => (
            <View key={a.id} style={styles.card}>
              <View style={styles.cardHead}>
                <Text style={styles.cardTitle}>{a.titlu}</Text>
                <View style={[styles.statusBadge, { backgroundColor: statusColor(a.status) + "22" }]}>
                  <Text style={[styles.statusText, { color: statusColor(a.status) }]}>{a.status}</Text>
                </View>
              </View>
              <View style={styles.metaRow}><Ionicons name="calendar-outline" size={13} color={theme.textDim} /><Text style={styles.meta}>{a.data}</Text></View>
              <View style={styles.metaRow}><Ionicons name="location-outline" size={13} color={theme.textDim} /><Text style={styles.meta}>{a.locatie}</Text></View>
              <View style={styles.metaRow}><Ionicons name="time-outline" size={13} color={theme.textDim} /><Text style={styles.meta}>{a.ora_inceput} - {a.ora_sfarsit}</Text></View>
              <View style={styles.metaRow}><Ionicons name="people-outline" size={13} color={theme.textDim} /><Text style={styles.meta}>{a.volunteer_ids?.length || 0} / {a.nr_maxim_participanti} participanți</Text></View>
              <View style={styles.cardActs}>
                <Pressable onPress={() => openEdit(a)} style={styles.iconBtn} testID={`edit-act-${a.id}`}>
                  <Ionicons name="create-outline" size={18} color={theme.brand} />
                </Pressable>
                <Pressable onPress={() => del(a.id)} style={styles.iconBtn} testID={`del-act-${a.id}`}>
                  <Ionicons name="trash-outline" size={18} color={theme.danger} />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{editingId ? "Editează Activitate" : "Adaugă Activitate"}</Text>
              <Pressable onPress={() => setModalOpen(false)}><Ionicons name="close" size={22} color={theme.textDim} /></Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
              <F label="Titlu"><TextInput style={styles.input} value={form.titlu} onChangeText={(t) => setForm({ ...form, titlu: t })} placeholderTextColor={theme.textDim} testID="input-titlu" /></F>
              <F label="Dată (YYYY-MM-DD)"><TextInput style={styles.input} value={form.data} onChangeText={(t) => setForm({ ...form, data: t })} placeholderTextColor={theme.textDim} /></F>
              <F label="Locație"><TextInput style={styles.input} value={form.locatie} onChangeText={(t) => setForm({ ...form, locatie: t })} placeholderTextColor={theme.textDim} /></F>
              <View style={{ flexDirection: "row", gap: spacing.md }}>
                <View style={{ flex: 1 }}><F label="Ora început"><TextInput style={styles.input} value={form.ora_inceput} onChangeText={(t) => setForm({ ...form, ora_inceput: t })} placeholderTextColor={theme.textDim} /></F></View>
                <View style={{ flex: 1 }}><F label="Ora sfârșit"><TextInput style={styles.input} value={form.ora_sfarsit} onChangeText={(t) => setForm({ ...form, ora_sfarsit: t })} placeholderTextColor={theme.textDim} /></F></View>
              </View>
              <F label="Nr. maxim participanți"><TextInput style={styles.input} value={form.nr_maxim_participanti} keyboardType="numeric" onChangeText={(t) => setForm({ ...form, nr_maxim_participanti: t })} placeholderTextColor={theme.textDim} /></F>
              <F label="Status">
                <View style={styles.pickerRow}>
                  {STATUSES.map((s) => (
                    <Pressable key={s} onPress={() => setForm({ ...form, status: s })} style={[styles.chipSm, form.status === s && { backgroundColor: theme.brand, borderColor: theme.brand }]}>
                      <Text style={[styles.chipSmText, form.status === s && { color: "#fff" }]}>{s}</Text>
                    </Pressable>
                  ))}
                </View>
              </F>
              <Text style={styles.sectionTitle}>Voluntari înscriși ({form.volunteer_ids.length})</Text>
              <View style={{ maxHeight: 240 }}>
                <ScrollView nestedScrollEnabled>
                  {volunteers.filter(v => v.rol === "voluntar").map((v) => {
                    const on = form.volunteer_ids.includes(v.id);
                    return (
                      <Pressable key={v.id} onPress={() => toggleVol(v.id)} style={styles.volRow}>
                        <View style={[styles.checkbox, on && styles.checkboxOn]}>
                          {on && <Ionicons name="checkmark" size={12} color="#fff" />}
                        </View>
                        <Text style={styles.volName}>{v.prenume} {v.nume}</Text>
                        <Text style={styles.volSub}>{v.subunitate.split(" ").slice(-1)[0]}</Text>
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
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Salvează</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function F({ label, children }: { label: string; children: any }) {
  return <View style={{ gap: 6 }}><Text style={{ color: theme.textDim, fontSize: 12 }}>{label}</Text>{children}</View>;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  h1: { color: theme.text, fontSize: 22, fontWeight: "700" },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.brand, paddingHorizontal: spacing.md, height: 40, borderRadius: radius.pill },
  addBtnText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  calCard: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: theme.border },
  calHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  calNav: { width: 32, height: 32, borderRadius: radius.pill, backgroundColor: theme.surface2, alignItems: "center", justifyContent: "center" },
  calTitle: { color: theme.text, fontSize: 14, fontWeight: "700", textTransform: "capitalize" },
  calWeek: { flexDirection: "row", justifyContent: "space-around", marginBottom: 6 },
  calWeekText: { color: theme.textDim, fontSize: 11, width: `${100/7}%`, textAlign: "center" },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: { width: `${100/7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  calCellText: { color: theme.text, fontSize: 12 },
  calDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: theme.brand, marginTop: 2 },
  card: { backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, gap: 6 },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { color: theme.text, fontSize: 15, fontWeight: "700", flex: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  statusText: { fontSize: 11, fontWeight: "700" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { color: theme.textDim, fontSize: 12 },
  cardActs: { flexDirection: "row", gap: 8, justifyContent: "flex-end", marginTop: 6 },
  iconBtn: { width: 34, height: 34, borderRadius: radius.pill, backgroundColor: theme.surface2, alignItems: "center", justifyContent: "center" },
  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 8 },
  emptyText: { color: theme.textDim },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: theme.bg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: "92%" },
  modalHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: theme.border },
  modalTitle: { color: theme.text, fontSize: 17, fontWeight: "700" },
  modalFoot: { flexDirection: "row", gap: spacing.md, padding: spacing.lg, borderTopWidth: 1, borderTopColor: theme.border },
  input: { backgroundColor: theme.surface, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44, color: theme.text, fontSize: 13, borderWidth: 1, borderColor: theme.border },
  sectionTitle: { color: theme.text, fontWeight: "700", fontSize: 13, marginTop: 8 },
  pickerRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chipSm: { paddingHorizontal: 12, height: 30, borderRadius: radius.pill, borderWidth: 1, borderColor: theme.border, alignItems: "center", justifyContent: "center", backgroundColor: theme.surface },
  chipSmText: { color: theme.textDim, fontSize: 11, fontWeight: "600" },
  volRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.border },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: theme.borderStrong, alignItems: "center", justifyContent: "center" },
  checkboxOn: { backgroundColor: theme.brand, borderColor: theme.brand },
  volName: { color: theme.text, flex: 1, fontSize: 13 },
  volSub: { color: theme.textDim, fontSize: 11 },
  errText: { color: theme.danger, fontSize: 12 },
  cancelBtn: { flex: 1, height: 46, borderRadius: radius.pill, borderWidth: 1, borderColor: theme.borderStrong, alignItems: "center", justifyContent: "center" },
  cancelText: { color: theme.text, fontWeight: "600" },
  saveBtn: { flex: 1, height: 46, borderRadius: radius.pill, backgroundColor: theme.brand, alignItems: "center", justifyContent: "center" },
  saveText: { color: "#fff", fontWeight: "700" },
});
