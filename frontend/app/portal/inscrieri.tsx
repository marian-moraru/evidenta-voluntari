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

  useEffect(() => { (async () => setUser(await loadSession()))(); }, []);

  const tipOptions = useMemo(() => {
    if (!user) return [];
    const opts: { key: string; icon: any; desc: string }[] = [{ key: TIP_ALL, icon: "medkit-outline", desc: "Disponibil pentru toți" }];
    if (user.curs_stingere) opts.push({ key: TIP_STINGERE, icon: "flame-outline", desc: "Necesită curs stingere" });
    if (user.modul_1 || user.modul_14_saptamani) opts.push({ key: TIP_MEMBRU3, icon: "people-outline", desc: "Al treilea membru echipaj" });
    return opts;
  }, [user]);

  const durateOptions = tip === TIP_MEMBRU3 ? DURATE_MEMBRU3 : DURATE_STANDARD;

  const submit = async () => {
    setMsg(null);
    if (!tip || !durata || !selectedDate) { setMsg({ text: "Completează toate câmpurile", ok: false }); return; }
    setSubmitting(true);
    try {
      await api.createShift({ volunteer_id: user.id, tip_tura: tip, durata_tura: durata, data_tura: selectedDate });
      setMsg({ text: "Tură trimisă spre aprobare!", ok: true });
      setTip(""); setDurata("");
    } catch (e: any) { setMsg({ text: e.message, ok: false }); }
    finally { setSubmitting(false); }
  };

  const calendarInfo = useMemo(() => {
    const now = new Date();
    now.setMonth(now.getMonth() + monthOffset);
    const year = now.getFullYear(); const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDay = (new Date(year, month, 1).getDay() + 6) % 7;
    return { year, month, daysInMonth, startDay, monthName: now.toLocaleDateString("ro-RO", { month: "long", year: "numeric" }) };
  }, [monthOffset]);

  if (!user) return <View style={{ flex: 1, backgroundColor: theme.bg, justifyContent: "center" }}><ActivityIndicator color={theme.brand} /></View>;

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.container} testID="inscrieri-screen" showsVerticalScrollIndicator={false}>
      <View>
        <Text style={styles.h1}>Înscriere tură</Text>
        <Text style={styles.h1Sub}>Selectează data, tipul și durata</Text>
      </View>

      {/* Step 1: Date */}
      <View style={styles.block}>
        <View style={styles.stepHead}>
          <View style={styles.stepNum}><Text style={styles.stepNumText}>1</Text></View>
          <Text style={styles.stepTitle}>Data</Text>
          <Text style={styles.stepValue}>{selectedDate}</Text>
        </View>
        <View style={styles.calHead}>
          <Pressable onPress={() => setMonthOffset(monthOffset - 1)} style={styles.calNav}><Ionicons name="chevron-back" size={14} color={theme.ink} /></Pressable>
          <Text style={styles.calTitle}>{calendarInfo.monthName}</Text>
          <Pressable onPress={() => setMonthOffset(monthOffset + 1)} style={styles.calNav}><Ionicons name="chevron-forward" size={14} color={theme.ink} /></Pressable>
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
                  <Text style={[styles.calCellText, active && { color: theme.onDark, fontWeight: "900" }]}>{d}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Step 2: Tip */}
      <View style={styles.block}>
        <View style={styles.stepHead}>
          <View style={styles.stepNum}><Text style={styles.stepNumText}>2</Text></View>
          <Text style={styles.stepTitle}>Tip tură</Text>
        </View>
        <View style={{ gap: 8 }}>
          {tipOptions.map((t) => (
            <Pressable key={t.key} onPress={() => { setTip(t.key); setDurata(""); }} style={[styles.tipRow, tip === t.key && styles.tipRowActive]} testID={`tip-${t.key}`}>
              <View style={[styles.tipIcon, tip === t.key && { backgroundColor: theme.onDark }]}>
                <Ionicons name={t.icon} size={16} color={tip === t.key ? theme.ink : theme.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.tipTitle, tip === t.key && { color: theme.onDark }]}>{t.key}</Text>
                <Text style={[styles.tipDesc, tip === t.key && { color: theme.onDark, opacity: 0.8 }]}>{t.desc}</Text>
              </View>
              <View style={[styles.radio, tip === t.key && styles.radioOn]}>
                {tip === t.key && <View style={styles.radioDot} />}
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Step 3: Durata */}
      {tip !== "" && (
        <View style={styles.block}>
          <View style={styles.stepHead}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>3</Text></View>
            <Text style={styles.stepTitle}>Durata</Text>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {durateOptions.map((d) => (
              <Pressable key={d} onPress={() => setDurata(d)} style={[styles.duratChip, durata === d && styles.duratChipActive]} testID={`durata-${d}`}>
                <Text style={[styles.duratChipText, durata === d && { color: theme.onDark }]}>{d}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {msg && (
        <View style={[styles.msgBox, { backgroundColor: msg.ok ? "#D1FAE5" : "#FEE2E2", borderColor: msg.ok ? theme.success : theme.brand }]}>
          <Ionicons name={msg.ok ? "checkmark-circle" : "alert-circle"} size={16} color={msg.ok ? theme.success : theme.brand} />
          <Text style={[styles.msgText, { color: msg.ok ? theme.success : theme.brand }]}>{msg.text}</Text>
        </View>
      )}

      <Pressable onPress={submit} disabled={submitting} style={styles.submitBtn} testID="submit-shift-btn">
        {submitting ? <ActivityIndicator color={theme.onDark} /> : (
          <>
            <Ionicons name="send" size={16} color={theme.onDark} />
            <Text style={styles.submitText}>Trimite spre aprobare</Text>
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  h1: { color: theme.ink, fontSize: 26, fontWeight: "900", letterSpacing: -0.8 },
  h1Sub: { color: theme.inkDim, fontSize: 11, fontWeight: "600", marginTop: 2 },

  block: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 2, borderColor: theme.borderInk },
  stepHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: spacing.sm },
  stepNum: { width: 24, height: 24, borderRadius: radius.pill, backgroundColor: theme.ink, alignItems: "center", justifyContent: "center" },
  stepNumText: { color: theme.onDark, fontSize: 11, fontWeight: "900" },
  stepTitle: { color: theme.ink, fontSize: 14, fontWeight: "800", flex: 1 },
  stepValue: { color: theme.brand, fontSize: 11, fontWeight: "800" },

  calHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  calNav: { width: 30, height: 30, borderRadius: radius.sm, backgroundColor: theme.bgAlt, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.borderInk },
  calTitle: { color: theme.ink, fontWeight: "800", textTransform: "capitalize", fontSize: 13 },
  calWeek: { flexDirection: "row" },
  calWeekText: { color: theme.inkDim, fontSize: 10, width: `${100/7}%`, textAlign: "center", fontWeight: "700" },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: { width: `${100/7}%`, aspectRatio: 1, padding: 2 },
  calDayBox: { flex: 1, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  calDayActive: { backgroundColor: theme.ink },
  calCellText: { color: theme.ink, fontSize: 12, fontWeight: "600" },

  tipRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: spacing.md, borderRadius: radius.sm, backgroundColor: theme.bg, borderWidth: 1.5, borderColor: theme.borderInk },
  tipRowActive: { backgroundColor: theme.ink, borderColor: theme.ink },
  tipIcon: { width: 32, height: 32, borderRadius: radius.sm, backgroundColor: theme.bgAlt, alignItems: "center", justifyContent: "center" },
  tipTitle: { color: theme.ink, fontSize: 12, fontWeight: "800" },
  tipDesc: { color: theme.inkDim, fontSize: 10, marginTop: 2, fontWeight: "600" },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center", backgroundColor: theme.surface },
  radioOn: { borderColor: theme.onDark, backgroundColor: theme.ink },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.onDark },

  duratChip: { paddingHorizontal: 16, height: 40, borderRadius: radius.pill, backgroundColor: theme.bg, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  duratChipActive: { backgroundColor: theme.ink, borderColor: theme.ink },
  duratChipText: { color: theme.ink, fontSize: 12, fontWeight: "700" },

  msgBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: spacing.md, borderRadius: radius.sm, borderWidth: 1.5 },
  msgText: { fontSize: 12, fontWeight: "700", flex: 1 },
  submitBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: theme.ink, height: 52, borderRadius: radius.pill, borderWidth: 2, borderColor: theme.borderInk },
  submitText: { color: theme.onDark, fontWeight: "800", fontSize: 14 },
});
