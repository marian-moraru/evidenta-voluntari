import React, { useEffect, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, Pressable, TextInput,
  Modal, ActivityIndicator, Switch,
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
    try { setItems(await api.listVolunteers()); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditingId(null); setForm(emptyForm); setInitialForm(emptyForm); setErr(""); setModalOpen(true); };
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
    if (!/^07\d{8}$/.test(form.telefon)) { setErr("Telefon: 10 cifre, începe cu 07"); return; }
    setSaving(true);
    try {
      if (editingId) await api.updateVolunteer(editingId, form);
      else await api.createVolunteer(form);
      setModalOpen(false); await load();
    } catch (e: any) { setErr(e.message); }
    finally { setSaving(false); }
  };

  const del = async (id: string) => { await api.deleteVolunteer(id); await load(); };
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
    if (newCourse.trim()) { setForm({ ...form, alte_cursuri: [...form.alte_cursuri, newCourse.trim()] }); setNewCourse(""); }
  };
  const removeCourse = (i: number) => { setForm({ ...form, alte_cursuri: form.alte_cursuri.filter((_, idx) => idx !== i) }); };

  const statusColor = (s: string) => s === "activ" ? theme.success : s === "suspendat" ? theme.warning : theme.inkDim;

  return (
    <View style={styles.wrap} testID="voluntari-screen">
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <Text style={styles.h1}>Voluntari</Text>
            <Text style={styles.h1Sub}>{items.length} total · {items.filter(v => v.status === "activ").length} activi</Text>
          </View>
          <Pressable onPress={openAdd} style={styles.addBtn} testID="add-volunteer-btn">
            <Ionicons name="add" size={18} color={theme.onDark} />
            <Text style={styles.addBtnText}>Adaugă</Text>
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={15} color={theme.inkDim} />
          <TextInput
            value={search} onChangeText={setSearch}
            placeholder="Caută nume, prenume, subunitate..."
            placeholderTextColor={theme.inkLight}
            style={styles.searchInput}
            testID="search-input"
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {[
            { k: "", label: "Toți" },
            { k: "activ", label: "Activi" },
            { k: "inactiv", label: "Inactivi" },
            { k: "suspendat", label: "Suspendați" },
          ].map((s) => (
            <Pressable key={s.k || "all"} onPress={() => setFilterStatus(s.k)} style={[styles.chip, filterStatus === s.k && styles.chipActive]}>
              <Text style={[styles.chipText, filterStatus === s.k && styles.chipTextActive]}>{s.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {selected.size > 0 && (
          <Pressable onPress={bulkDel} style={styles.bulkDel} testID="bulk-delete-btn">
            <Ionicons name="trash" size={15} color={theme.onDark} />
            <Text style={styles.bulkDelText}>Șterge {selected.size} selectați</Text>
          </Pressable>
        )}

        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="shield-outline" size={36} color={theme.inkLight} />
            <Text style={styles.emptyText}>Niciun voluntar</Text>
          </View>
        ) : (
          filtered.map((v) => {
            const sel = selected.has(v.id);
            const showPin = showPinFor.has(v.id);
            const initials = `${(v.prenume?.[0] || "").toUpperCase()}${(v.nume?.[0] || "").toUpperCase()}`;
            return (
              <View key={v.id} style={styles.card} testID={`volunteer-${v.id}`}>
                <Pressable onPress={() => { const n = new Set(selected); n.has(v.id) ? n.delete(v.id) : n.add(v.id); setSelected(n); }} style={[styles.checkbox, sel && styles.checkboxOn]}>
                  {sel && <Ionicons name="checkmark" size={13} color={theme.onDark} />}
                </Pressable>
                <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name}>{v.prenume} {v.nume}</Text>
                    {v.rol === "admin" && <View style={styles.adminBadge}><Text style={styles.adminBadgeText}>ADMIN</Text></View>}
                  </View>
                  <Text style={styles.sub}>{v.telefon}</Text>
                  <View style={styles.metaRow}>
                    <View style={[styles.statusDot, { backgroundColor: statusColor(v.status) }]} />
                    <Text style={styles.metaText}>{v.status}</Text>
                    <Text style={styles.metaDivider}>·</Text>
                    <Text style={styles.metaText}>{v.ore_cumulate}h</Text>
                    <Text style={styles.metaDivider}>·</Text>
                    <Text style={styles.metaTextPin}>PIN {showPin ? v.pin : "••••"}</Text>
                    <Pressable onPress={() => togglePin(v.id)} testID={`toggle-pin-${v.id}`} hitSlop={8}>
                      <Ionicons name={showPin ? "eye-off-outline" : "eye-outline"} size={13} color={theme.inkDim} />
                    </Pressable>
                  </View>
                </View>
                <View style={styles.actions}>
                  <Pressable onPress={() => openEdit(v)} style={styles.iconBtn} testID={`edit-${v.id}`}>
                    <Ionicons name="create-outline" size={16} color={theme.ink} />
                  </Pressable>
                  <Pressable onPress={() => del(v.id)} style={[styles.iconBtn, { backgroundColor: theme.brand }]} testID={`delete-${v.id}`}>
                    <Ionicons name="trash-outline" size={16} color={theme.onDark} />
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
              <Text style={styles.modalTitle}>{editingId ? "Editează voluntar" : "Voluntar nou"}</Text>
              <Pressable onPress={() => setModalOpen(false)} style={styles.iconBtnSm}>
                <Ionicons name="close" size={18} color={theme.ink} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
              <Field label="Nume">
                <TextInput style={styles.input} value={form.nume} onChangeText={(t) => setForm({ ...form, nume: t })} placeholderTextColor={theme.inkLight} testID="input-nume" />
              </Field>
              <Field label="Prenume">
                <TextInput style={styles.input} value={form.prenume} onChangeText={(t) => setForm({ ...form, prenume: t })} placeholderTextColor={theme.inkLight} testID="input-prenume" />
              </Field>
              <Field label="Telefon (07XXXXXXXX)">
                <TextInput style={styles.input} value={form.telefon} keyboardType="phone-pad" maxLength={10} onChangeText={(t) => setForm({ ...form, telefon: t })} placeholderTextColor={theme.inkLight} testID="input-telefon" />
              </Field>
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <View style={{ flex: 1 }}><Field label="Seria - Luna"><PickerBtn value={form.seria_luna} options={LUNI} onChange={(v) => setForm({ ...form, seria_luna: v })} /></Field></View>
                <View style={{ flex: 1 }}><Field label="Seria - An"><PickerBtn value={form.seria_an} options={ANI} onChange={(v) => setForm({ ...form, seria_an: v })} /></Field></View>
              </View>
              <Field label="Subunitate"><PickerBtn value={form.subunitate} options={SUBUNITATI} onChange={(v) => setForm({ ...form, subunitate: v })} /></Field>
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <View style={{ flex: 1 }}><Field label="Status"><PickerBtn value={form.status} options={["activ", "inactiv", "suspendat"]} onChange={(v) => setForm({ ...form, status: v })} /></Field></View>
                <View style={{ flex: 1 }}><Field label="Rol"><PickerBtn value={form.rol} options={["voluntar", "admin"]} onChange={(v) => setForm({ ...form, rol: v })} /></Field></View>
              </View>

              <Text style={styles.sectionTitle}>Calificări</Text>
              {[
                { k: "modul_1", label: "Modul I" },
                { k: "modul_2", label: "Modul II" },
                { k: "modul_14_saptamani", label: "Modul 14 săptămâni" },
                { k: "curs_stingere", label: "Curs Stingere" },
              ].map((c) => (
                <View key={c.k} style={styles.switchRow}>
                  <Text style={styles.switchLabel}>{c.label}</Text>
                  <Switch value={(form as any)[c.k]} onValueChange={(v) => setForm({ ...form, [c.k]: v } as any)} trackColor={{ true: theme.ink, false: theme.borderMuted }} thumbColor={theme.surface} testID={`switch-${c.k}`} />
                </View>
              ))}

              <Text style={styles.sectionTitle}>Alte cursuri</Text>
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <TextInput style={[styles.input, { flex: 1 }]} value={newCourse} onChangeText={setNewCourse} placeholder="Nume curs..." placeholderTextColor={theme.inkLight} />
                <Pressable onPress={addCourse} style={styles.addSmallBtn}><Ionicons name="add" size={18} color={theme.onDark} /></Pressable>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {form.alte_cursuri.map((c, i) => (
                  <Pressable key={i} onPress={() => removeCourse(i)} style={styles.courseTag}>
                    <Text style={styles.courseText}>{c}</Text>
                    <Ionicons name="close" size={12} color={theme.inkDim} />
                  </Pressable>
                ))}
              </View>

              {err ? <Text style={styles.errText}>{err}</Text> : null}
            </ScrollView>
            <View style={styles.modalFoot}>
              <Pressable style={styles.cancelBtn} onPress={() => setModalOpen(false)}><Text style={styles.cancelText}>Anulează</Text></Pressable>
              <Pressable style={[styles.saveBtn, (editingId && !isDirty) && { opacity: 0.4 }]} disabled={saving || (editingId !== null && !isDirty)} onPress={save} testID="save-volunteer-btn">
                {saving ? <ActivityIndicator color={theme.onDark} /> : <Text style={styles.saveText}>Salvează</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Field({ label, children }: { label: string; children: any }) {
  return (<View style={{ gap: 6 }}><Text style={styles.fieldLbl}>{label}</Text>{children}</View>);
}

function PickerBtn({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable style={styles.input} onPress={() => setOpen(true)}>
        <Text style={{ color: theme.ink, fontSize: 13, fontWeight: "600" }} numberOfLines={1}>{value}</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.pickerBg} onPress={() => setOpen(false)}>
          <View style={styles.pickerCard}>
            <ScrollView>
              {options.map((o) => (
                <Pressable key={o} onPress={() => { onChange(o); setOpen(false); }} style={styles.pickerItem}>
                  <Text style={{ color: value === o ? theme.brand : theme.ink, fontSize: 13, fontWeight: value === o ? "800" : "600" }}>{o}</Text>
                  {value === o && <Ionicons name="checkmark" size={16} color={theme.brand} />}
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
  container: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  h1: { color: theme.ink, fontSize: 26, fontWeight: "900", letterSpacing: -0.8 },
  h1Sub: { color: theme.inkDim, fontSize: 11, fontWeight: "600", marginTop: 2 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.ink, paddingHorizontal: 14, height: 40, borderRadius: radius.pill, borderWidth: 2, borderColor: theme.borderInk },
  addBtnText: { color: theme.onDark, fontWeight: "800", fontSize: 12 },

  searchWrap: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: theme.surface, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44, borderWidth: 2, borderColor: theme.borderInk },
  searchInput: { flex: 1, color: theme.ink, fontSize: 13 },

  filters: { gap: spacing.sm, paddingVertical: 2 },
  chip: { paddingHorizontal: 14, height: 32, borderRadius: radius.pill, backgroundColor: theme.surface, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: theme.borderInk, flexShrink: 0 },
  chipActive: { backgroundColor: theme.ink },
  chipText: { color: theme.ink, fontSize: 11, fontWeight: "700" },
  chipTextActive: { color: theme.onDark },

  bulkDel: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: theme.brand, borderRadius: radius.pill, height: 42, borderWidth: 2, borderColor: theme.borderInk },
  bulkDelText: { color: theme.onDark, fontWeight: "800", fontSize: 12 },

  card: { flexDirection: "row", gap: 10, backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 2, borderColor: theme.borderInk, alignItems: "center" },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center", backgroundColor: theme.surface },
  checkboxOn: { backgroundColor: theme.ink },
  avatar: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: theme.bgAlt, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  avatarText: { color: theme.ink, fontWeight: "900", fontSize: 12 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { color: theme.ink, fontWeight: "800", fontSize: 14 },
  adminBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.xs, backgroundColor: theme.brand },
  adminBadgeText: { color: theme.onDark, fontSize: 8, fontWeight: "900", letterSpacing: 0.5 },
  sub: { color: theme.inkDim, fontSize: 11, marginTop: 1 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4, flexWrap: "wrap" },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  metaText: { color: theme.inkDim, fontSize: 10, fontWeight: "600" },
  metaTextPin: { color: theme.ink, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  metaDivider: { color: theme.inkLight, fontSize: 10 },
  actions: { gap: 6 },
  iconBtn: { width: 32, height: 32, borderRadius: radius.sm, backgroundColor: theme.bgAlt, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: theme.borderInk },
  iconBtnSm: { width: 30, height: 30, borderRadius: radius.sm, backgroundColor: theme.bgAlt, alignItems: "center", justifyContent: "center" },
  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 8 },
  emptyText: { color: theme.inkDim, fontSize: 12, fontWeight: "600" },

  modalBg: { flex: 1, backgroundColor: "rgba(11,18,32,0.5)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: theme.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: "92%", borderTopWidth: 2, borderColor: theme.borderInk },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.inkLight, alignSelf: "center", marginTop: 10 },
  modalHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.border },
  modalTitle: { color: theme.ink, fontSize: 18, fontWeight: "900", letterSpacing: -0.4 },
  modalFoot: { flexDirection: "row", gap: spacing.sm, padding: spacing.lg, borderTopWidth: 1, borderTopColor: theme.border },

  input: { backgroundColor: theme.surface, borderRadius: radius.sm, paddingHorizontal: spacing.md, height: 44, color: theme.ink, fontSize: 13, borderWidth: 1.5, borderColor: theme.borderInk, justifyContent: "center", fontWeight: "600" },
  fieldLbl: { color: theme.inkDim, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  sectionTitle: { color: theme.ink, fontWeight: "800", fontSize: 13, marginTop: 8, textTransform: "uppercase", letterSpacing: 0.5 },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: theme.border },
  switchLabel: { color: theme.ink, fontSize: 13, fontWeight: "600" },
  addSmallBtn: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: theme.ink, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: theme.borderInk },
  courseTag: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.surface, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1.5, borderColor: theme.borderInk },
  courseText: { color: theme.ink, fontSize: 11, fontWeight: "700" },
  errText: { color: theme.brand, fontSize: 12, fontWeight: "700" },
  cancelBtn: { flex: 1, height: 46, borderRadius: radius.pill, borderWidth: 2, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center", backgroundColor: theme.surface },
  cancelText: { color: theme.ink, fontWeight: "800" },
  saveBtn: { flex: 1, height: 46, borderRadius: radius.pill, backgroundColor: theme.ink, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: theme.borderInk },
  saveText: { color: theme.onDark, fontWeight: "800" },
  pickerBg: { flex: 1, backgroundColor: "rgba(11,18,32,0.6)", justifyContent: "center", padding: spacing.xl },
  pickerCard: { backgroundColor: theme.surface, borderRadius: radius.md, maxHeight: "70%", borderWidth: 2, borderColor: theme.borderInk },
  pickerItem: { padding: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.border, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
