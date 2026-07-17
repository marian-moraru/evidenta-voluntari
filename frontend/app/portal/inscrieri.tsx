import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api/client";
import { loadSession } from "../../src/session";
import { theme, radius, spacing } from "../../src/theme";

const TIP_ALL = "Ambulanță SMURD B2";
const TIP_STINGERE = "Autospecială de Stingere";
const TIP_MEMBRU3 = "Ambulanță SMURD B2 ca al treilea membru";

const DURATE_STANDARD = ["12 ore", "16 ore", "tura de noapte"];
const DURATE_MEMBRU3 = ["12 ore", "16 ore", "24 ore", "tura de noapte"];

export default function Inscrieri() {
  const [user, setUser] = useState<any>(null);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [tip, setTip] = useState<string>("");
  const [durata, setDurata] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    (async () => setUser(await loadSession()))();
  }, []);

  const tipOptions = useMemo(() => {
    if (!user) return [];
    const opts = [TIP_ALL];
    if (user.curs_stingere) opts.push(TIP_STINGERE);
    if (user.modul_1 || user.modul_14_saptamani) opts.push(TIP_MEMBRU3);
    return opts;
  }, [user]);

  const durateOptions = tip === TIP_MEMBRU3 ? DURATE_MEMBRU3 : DURATE_STANDARD;

  const submit = async () => {
    setMsg(null);
    if (!tip || !durata || !selectedDate) { setMsg({ text: "Completează toate câmpurile", ok: false }); return; }
    setSubmitting(true);
    try {
      await api.createShift({
        volunteer_id: user.id, tip_tura: tip, durata_tura: durata, data_tura: selectedDate,
      });
      setMsg({ text: "Tura a fost trimisă spre aprobare!", ok: true });
      setTip(""); setDurata("");
    } catch (e: any) {
      setMsg({ text: e.message, ok: false });
    } finally { setSubmitting(false); }
  };

  const calendarInfo = useMemo(() => {
    const now = new Date();
    now.setMonth(now.getMonth() + monthOffset);
    const year = now.getFullYear(); const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDay = (new Date(year, month, 1).getDay() + 6) % 7;
    return { year, month, daysInMonth, startDay, monthName: now.toLocaleDateString("ro-RO", { month: "long", year: "numeric" }) };
  }, [monthOffset]);

  if (!user) return <ActivityIndicator color={theme.brand} style={{ flex: 1 }} />;

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.container} testID="inscrieri-screen">
      <Text style={styles.h1}>Înscrieri Ture</Text>

      <View style={styles.card}>
        <Text style={styles.h2}>Selectează Data</Text>
        <View style={styles.calHead}>
          <Pressable onPress={() => setMonthOffset(monthOffset - 1)} style={styles.calNav}><Ionicons name="chevron-back" size={16} color={theme.text} /></Pressable>
          <Text style={styles.calTitle}>{calendarInfo.monthName}</Text>
          <Pressable onPress={() => setMonthOffset(monthOffset + 1)} style={styles.calNav}><Ionicons name="chevron-forward" size={16} color={theme.text} /></Pressable>
        </View>
        <View style={styles.calWeek}>
          {["L", "Ma", "Mi", "J", "V", "S", "D"].map((d, i) => <Text key={i} style={styles.calWeekText}>{d}</Text>)}
        </View>
        <View style={styles.calGrid}>
          {Array.from({ length: calendarInfo.startDay }).map((_, i) => <View key={`e${i}`} style={styles.calCell} />)}
          {Array.from({ length: calendarInfo.daysInMonth }).map((_, i) => {
            const d = i + 1;
            const iso = `${calendarInfo.year}-${String(calendarInfo.month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const active = iso === selectedDate;
            return (
              <Pressable key={d} onPress={() => setSelectedDate(iso)} style={styles.calCell} testID={`date-${iso}`}>
                <View style={[styles.calDayBox, active && styles.calDayActive]}>
                  <Text style={[styles.calCellText, active && { color: "#fff" }]}>{d}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.selectedDate}>Data aleasă: {selectedDate}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.h2}>Tip Tură</Text>
        <View style={{ gap: 8 }}>
          {tipOptions.map((t) => (
            <Pressable
              key={t}
              onPress={() => { setTip(t); setDurata(""); }}
              style={[styles.optRow, tip === t && styles.optRowActive]}
              testID={`tip-${t}`}
            >
              <View style={[styles.radio, tip === t && styles.radioOn]}>
                {tip === t && <View style={styles.radioDot} />}
              </View>
              <Text style={[styles.optText, tip === t && { color: "#fff" }]}>{t}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {tip !== "" && (
        <View style={styles.card}>
          <Text style={styles.h2}>Durata Tură</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {durateOptions.map((d) => (
              <Pressable
                key={d}
                onPress={() => setDurata(d)}
                style={[styles.chipLg, durata === d && styles.chipLgActive]}
                testID={`durata-${d}`}
              >
                <Text style={[styles.chipLgText, durata === d && { color: "#fff" }]}>{d}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {msg && <Text style={[styles.msg, { color: msg.ok ? theme.success : theme.danger }]}>{msg.text}</Text>}

      <Pressable onPress={submit} disabled={submitting} style={styles.submitBtn} testID="submit-shift-btn">
        {submitting ? <ActivityIndicator color="#fff" /> : (
          <>
            <Ionicons name="send" size={16} color="#fff" />
            <Text style={styles.submitText}>Trimite spre aprobare</Text>
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  h1: { color: theme.text, fontSize: 22, fontWeight: "700" },
  h2: { color: theme.text, fontSize: 14, fontWeight: "700", marginBottom: spacing.sm },
  card: { backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border },
  calHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm },
  calNav: { width: 30, height: 30, borderRadius: radius.pill, backgroundColor: theme.surface2, alignItems: "center", justifyContent: "center" },
  calTitle: { color: theme.text, fontWeight: "700", textTransform: "capitalize" },
  calWeek: { flexDirection: "row", justifyContent: "space-around", marginBottom: 4 },
  calWeekText: { color: theme.textDim, fontSize: 11, width: `${100/7}%`, textAlign: "center" },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: { width: `${100/7}%`, aspectRatio: 1, alignItems: "center", justifyContent: "center", padding: 2 },
  calDayBox: { width: "80%", height: "80%", borderRadius: 8, alignItems: "center", justifyContent: "center" },
  calDayActive: { backgroundColor: theme.brand },
  calCellText: { color: theme.text, fontSize: 12 },
  selectedDate: { color: theme.brand, fontSize: 12, marginTop: 8, fontWeight: "600" },
  optRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: spacing.md, borderRadius: radius.md, backgroundColor: theme.surface2, borderWidth: 1, borderColor: theme.border },
  optRowActive: { backgroundColor: theme.brand, borderColor: theme.brand },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: theme.borderStrong, alignItems: "center", justifyContent: "center" },
  radioOn: { borderColor: "#fff" },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#fff" },
  optText: { color: theme.text, fontSize: 13, flex: 1 },
  chipLg: { paddingHorizontal: 16, height: 40, borderRadius: radius.pill, backgroundColor: theme.surface2, borderWidth: 1, borderColor: theme.border, alignItems: "center", justifyContent: "center" },
  chipLgActive: { backgroundColor: theme.brand, borderColor: theme.brand },
  chipLgText: { color: theme.text, fontSize: 12, fontWeight: "600" },
  msg: { fontSize: 13, textAlign: "center", fontWeight: "600" },
  submitBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: theme.brand, height: 50, borderRadius: radius.pill, marginTop: spacing.sm },
  submitText: { color: "#fff", fontWeight: "700", fontSize: 14 },
});
