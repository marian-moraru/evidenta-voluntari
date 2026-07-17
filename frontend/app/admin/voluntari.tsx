import React, { useEffect, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, Pressable, TextInput,
  Modal, ActivityIndicator, Switch, Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api, SUBUNITATI, LUNI, ANI } from "../../src/api/client";
import { theme, radius, spacing } from "../../src/theme";

interface VolunteerForm {
  nume: string; prenume: string; telefon: string;
  seria_luna: string; seria_an: string;
  subunitate: string; status: string; rol: string;
  modul_1: boolean; modul_2: boolean; modul_14_saptamani: boolean;
  curs_stingere: boolean; alte_cursuri: string[];
}

const emptyForm: VolunteerForm = {
  nume: "", prenume: "", telefon: "",
  seria_luna: LUNI[0], seria_an: ANI[5],
  subunitate: SUBUNITATI[0], status: "activ", rol: "voluntar",
  modul_1: false, modul_2: false, modul_14_saptamani: false,
  curs_stingere: false, alte_cursuri: [],
};

export default function Voluntari() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showPinFor, setShowPinFor] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<VolunteerForm>(emptyForm);
  const [initialForm, setInitialForm] = useState<VolunteerForm>(emptyForm);
  const [newCourse, setNewCourse] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.listVolunteers();
      setItems(data);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditingId(null); setForm(emptyForm); setInitialForm(emptyForm); setErr(""); setModalOpen(true);
  };
  const openEdit = (v: any) => {
    const f: VolunteerForm = {
      nume: v.nume, prenume: v.prenume, telefon: v.telefon,
      seria_luna: v.seria_luna || LUNI[0], seria_an: v.seria_an || ANI[5],
      subunitate: v.subunitate, status: v.status, rol: v.rol,
      modul_1: !!v.modul_1, modul_2: !!v.modul_2,
      modul_14_saptamani: !!v.modul_14_saptamani, curs_stingere: !!v.curs_stingere,
      alte_cursuri: v.alte_cursuri || [],
    };
    setEditingId(v.id); setForm(f); setInitialForm(f); setErr(""); setModalOpen(true);
  };

  const isDirty = JSON.stringify(form) !== JSON.stringify(initialForm);

  const save = async () => {
    setErr("");
    if (!form.nume || !form.prenume) { setErr("Nume și prenume obligatorii"); return; }
    if (!/^07\d{8}$/.test(form.telefon)) { setErr("Telefonul trebuie să înceapă cu 07 și să aibă 10 cifre"); return; }
    setSaving(true);
    try {
      if (editingId) await api.updateVolunteer(editingId, form);
      else await api.createVolunteer(form);
      setModalOpen(false);
      await load();
    } catch (e: any) { setErr(e.message); }
    finally { setSaving(false); }
  };

  const del = async (id: string) => {
    await api.deleteVolunteer(id); await load();
  };

  const bulkDel = async () => {
    if (selected.size === 0) return;
    await api.bulkDeleteVolunteers(Array.from(selected));
    setSelected(new Set()); await load();
  };

  const togglePin = (id: string) => {
    const n = new Set(showPinFor);
    n.has(id) ? n.delete(id) : n.add(id);
    setShowPinFor(n);
  };

  const filtered = items.filter((v) => {
    const q = search.toLowerCase();
    const matchQ = !q || v.nume.toLowerCase().includes(q) || v.prenume.toLowerCase().includes(q) || v.subunitate.toLowerCase().includes(q);
    const matchS = !filterStatus || v.status === filterStatus;
    return matchQ && matchS;
  });

  const addCourse = () => {
    if (newCourse.trim()) {
      setForm({ ...form, alte_cursuri: [...form.alte_cursuri, newCourse.trim()] });
      setNewCourse("");
    }
  };
  const removeCourse = (i: number) => {
    setForm({ ...form, alte_cursuri: form.alte_cursuri.filter((_, idx) => idx !== i) });
  };

  return (
    <View style={styles.wrap} testID="voluntari-screen">
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <Text style={styles.h1}>Voluntari</Text>
          <Pressable onPress={openAdd} style={styles.addBtn} testID="add-volunteer-btn">
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Adaugă</Text>
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={theme.textDim} />
          <TextInput
            value={search} onChangeText={setSearch}
            placeholder="Caută după nume, prenume, subunitate..."
            placeholderTextColor={theme.textDim}
            style={styles.searchInput}
            testID="search-input"
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {["", "activ", "inactiv", "suspendat"].map((s) => (
            <Pressable
              key={s || "all"}
              onPress={() => setFilterStatus(s)}
              style={[styles.chip, filterStatus === s && styles.chipActive]}
            >
              <Text style={[styles.chipText, filterStatus === s && styles.chipTextActive]}>
                {s ? s : "Toți"}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {selected.size > 0 && (
          <Pressable onPress={bulkDel} style={styles.bulkDel} testID="bulk-delete-btn">
            <Ionicons name="trash" size={16} color="#fff" />
            <Text style={styles.bulkDelText}>Șterge selectați ({selected.size})</Text>
          </Pressable>
        )}

        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="shield-outline" size={40} color={theme.textDim} />
            <Text style={styles.emptyText}>Nu există voluntari</Text>
          </View>
        ) : (
          filtered.map((v) => {
            const sel = selected.has(v.id);
            const showPin = showPinFor.has(v.id);
            return (
              <View key={v.id} style={styles.card} testID={`volunteer-${v.id}`}>
                <Pressable
                  onPress={() => {
                    const n = new Set(selected);
                    n.has(v.id) ? n.delete(v.id) : n.add(v.id);
                    setSelected(n);
                  }}
                  style={[styles.checkbox, sel && styles.checkboxOn]}
                >
                  {sel && <Ionicons name="checkmark" size={14} color="#fff" />}
                </Pressable>
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name}>{v.prenume} {v.nume}</Text>
                    <View style={[styles.badge, v.rol === "admin" && { backgroundColor: theme.danger + "22" }]}>
                      <Text style={[styles.badgeText, v.rol === "admin" && { color: theme.danger }]}>{v.rol}</Text>
                    </View>
                  </View>
                  <Text style={styles.sub}>{v.telefon} · {v.subunitate}</Text>
                  <View style={styles.pinRow}>
                    <Text style={styles.pinLabel}>PIN:</Text>
                    <Text style={styles.pinVal}>{showPin ? v.pin : "••••"}</Text>
                    <Pressable onPress={() => togglePin(v.id)} testID={`toggle-pin-${v.id}`}>
                      <Ionicons name={showPin ? "eye-off-outline" : "eye-outline"} size={16} color={theme.textDim} />
                    </Pressable>
                    <Text style={styles.oreTag}>{v.ore_cumulate}h</Text>
                  </View>
                </View>
                <View style={styles.actions}>
                  <Pressable onPress={() => openEdit(v)} style={styles.iconBtn} testID={`edit-${v.id}`}>
                    <Ionicons name="create-outline" size={18} color={theme.brand} />
                  </Pressable>
                  <Pressable onPress={() => del(v.id)} style={styles.iconBtn} testID={`delete-${v.id}`}>
                    <Ionicons name="trash-outline" size={18} color={theme.danger} />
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
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{editingId ? "Editează Voluntar" : "Adaugă Voluntar"}</Text>
              <Pressable onPress={() => setModalOpen(false)}>
                <Ionicons name="close" size={22} color={theme.textDim} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
              <Field label="Nume">
                <TextInput style={styles.input} value={form.nume} onChangeText={(t) => setForm({ ...form, nume: t })} placeholderTextColor={theme.textDim} testID="input-nume" />
              </Field>
              <Field label="Prenume">
                <TextInput style={styles.input} value={form.prenume} onChangeText={(t) => setForm({ ...form, prenume: t })} placeholderTextColor={theme.textDim} testID="input-prenume" />
              </Field>
              <Field label="Telefon (07XXXXXXXX)">
                <TextInput style={styles.input} value={form.telefon} keyboardType="phone-pad" maxLength={10} onChangeText={(t) => setForm({ ...form, telefon: t })} placeholderTextColor={theme.textDim} testID="input-telefon" />
              </Field>
              <View style={{ flexDirection: "row", gap: spacing.md }}>
                <View style={{ flex: 1 }}>
                  <Field label="Seria - Luna">
                    <PickerBtn value={form.seria_luna} options={LUNI} onChange={(v) => setForm({ ...form, seria_luna: v })} />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Seria - An">
                    <PickerBtn value={form.seria_an} options={ANI} onChange={(v) => setForm({ ...form, seria_an: v })} />
                  </Field>
                </View>
              </View>
              <Field label="Subunitate">
                <PickerBtn value={form.subunitate} options={SUBUNITATI} onChange={(v) => setForm({ ...form, subunitate: v })} />
              </Field>
              <View style={{ flexDirection: "row", gap: spacing.md }}>
                <View style={{ flex: 1 }}>
                  <Field label="Status">
                    <PickerBtn value={form.status} options={["activ", "inactiv", "suspendat"]} onChange={(v) => setForm({ ...form, status: v })} />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Rol">
                    <PickerBtn value={form.rol} options={["voluntar", "admin"]} onChange={(v) => setForm({ ...form, rol: v })} />
                  </Field>
                </View>
              </View>

              <Text style={styles.sectionTitle}>Calificări</Text>
              {[
                { k: "modul_1", label: "Modul I" },
                { k: "modul_2", label: "Modul II" },
                { k: "modul_14_saptamani", label: "Modul (14 săptămâni)" },
                { k: "curs_stingere", label: "Curs Stingere" },
              ].map((c) => (
                <View key={c.k} style={styles.switchRow}>
                  <Text style={styles.switchLabel}>{c.label}</Text>
                  <Switch
                    value={(form as any)[c.k]}
                    onValueChange={(v) => setForm({ ...form, [c.k]: v } as any)}
                    trackColor={{ true: theme.brand, false: theme.surface2 }}
                    thumbColor="#fff"
                    testID={`switch-${c.k}`}
                  />
                </View>
              ))}

              <Text style={styles.sectionTitle}>Alte Cursuri</Text>
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <TextInput style={[styles.input, { flex: 1 }]} value={newCourse} onChangeText={setNewCourse} placeholder="Nume curs..." placeholderTextColor={theme.textDim} />
                <Pressable onPress={addCourse} style={styles.addSmallBtn}><Ionicons name="add" size={18} color="#fff" /></Pressable>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                {form.alte_cursuri.map((c, i) => (
                  <Pressable key={i} onPress={() => removeCourse(i)} style={styles.courseTag}>
                    <Text style={styles.courseText}>{c}</Text>
                    <Ionicons name="close" size={12} color={theme.textDim} />
                  </Pressable>
                ))}
              </View>

              {err ? <Text style={styles.errText}>{err}</Text> : null}
            </ScrollView>
            <View style={styles.modalFoot}>
              <Pressable style={styles.cancelBtn} onPress={() => setModalOpen(false)}>
                <Text style={styles.cancelText}>Anulează</Text>
              </Pressable>
              <Pressable
                style={[styles.saveBtn, (editingId && !isDirty) && { opacity: 0.4 }]}
                disabled={saving || (editingId !== null && !isDirty)}
                onPress={save}
                testID="save-volunteer-btn"
              >
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Salvează</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Field({ label, children }: { label: string; children: any }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: theme.textDim, fontSize: 12 }}>{label}</Text>
      {children}
    </View>
  );
}

function PickerBtn({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable style={styles.input} onPress={() => setOpen(true)}>
        <Text style={{ color: theme.text, fontSize: 13 }} numberOfLines={1}>{value}</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.pickerBg} onPress={() => setOpen(false)}>
          <View style={styles.pickerCard}>
            <ScrollView>
              {options.map((o) => (
                <Pressable key={o} onPress={() => { onChange(o); setOpen(false); }} style={styles.pickerItem}>
                  <Text style={{ color: value === o ? theme.brand : theme.text, fontSize: 14 }}>{o}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  h1: { color: theme.text, fontSize: 22, fontWeight: "700" },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.brand, paddingHorizontal: spacing.md, height: 40, borderRadius: radius.pill },
  addBtnText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: theme.surface, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44, borderWidth: 1, borderColor: theme.border },
  searchInput: { flex: 1, color: theme.text, fontSize: 13 },
  filters: { gap: spacing.sm, paddingVertical: 4 },
  chip: { paddingHorizontal: 14, height: 32, borderRadius: radius.pill, backgroundColor: theme.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.border, flexShrink: 0 },
  chipActive: { backgroundColor: theme.brand, borderColor: theme.brand },
  chipText: { color: theme.textDim, fontSize: 12, fontWeight: "600" },
  chipTextActive: { color: "#fff" },
  bulkDel: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: theme.danger, borderRadius: radius.pill, height: 40 },
  bulkDelText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  card: { flexDirection: "row", gap: spacing.md, backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, alignItems: "center" },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: theme.borderStrong, alignItems: "center", justifyContent: "center" },
  checkboxOn: { backgroundColor: theme.brand, borderColor: theme.brand },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { color: theme.text, fontWeight: "700", fontSize: 14 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: theme.brand + "22" },
  badgeText: { color: theme.brand, fontSize: 10, fontWeight: "700" },
  sub: { color: theme.textDim, fontSize: 11, marginTop: 2 },
  pinRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  pinLabel: { color: theme.textDim, fontSize: 11 },
  pinVal: { color: theme.text, fontSize: 12, fontWeight: "700", letterSpacing: 2 },
  oreTag: { marginLeft: "auto", color: theme.brand, fontWeight: "700", fontSize: 12 },
  actions: { gap: 6 },
  iconBtn: { width: 34, height: 34, borderRadius: radius.pill, backgroundColor: theme.surface2, alignItems: "center", justifyContent: "center" },
  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 8 },
  emptyText: { color: theme.textDim },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: theme.bg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: "92%" },
  modalHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: theme.border },
  modalTitle: { color: theme.text, fontSize: 17, fontWeight: "700" },
  modalFoot: { flexDirection: "row", gap: spacing.md, padding: spacing.lg, borderTopWidth: 1, borderTopColor: theme.border },
  input: { backgroundColor: theme.surface, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44, color: theme.text, fontSize: 13, borderWidth: 1, borderColor: theme.border, justifyContent: "center" },
  sectionTitle: { color: theme.text, fontWeight: "700", fontSize: 13, marginTop: 8 },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 4 },
  switchLabel: { color: theme.text, fontSize: 13 },
  addSmallBtn: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: theme.brand, alignItems: "center", justifyContent: "center" },
  courseTag: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.surface2, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill },
  courseText: { color: theme.text, fontSize: 12 },
  errText: { color: theme.danger, fontSize: 12 },
  cancelBtn: { flex: 1, height: 46, borderRadius: radius.pill, borderWidth: 1, borderColor: theme.borderStrong, alignItems: "center", justifyContent: "center" },
  cancelText: { color: theme.text, fontWeight: "600" },
  saveBtn: { flex: 1, height: 46, borderRadius: radius.pill, backgroundColor: theme.brand, alignItems: "center", justifyContent: "center" },
  saveText: { color: "#fff", fontWeight: "700" },
  pickerBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: spacing.xl },
  pickerCard: { backgroundColor: theme.surface, borderRadius: radius.md, maxHeight: "70%", borderWidth: 1, borderColor: theme.border },
  pickerItem: { padding: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.border },
});
