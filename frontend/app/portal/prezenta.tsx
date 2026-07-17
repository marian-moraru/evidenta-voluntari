import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api/client";
import { loadSession } from "../../src/session";
import { theme, radius, spacing } from "../../src/theme";

export default function Prezenta() {
  const [enrolls, setEnrolls] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"activitati" | "ture">("activitati");

  useEffect(() => {
    (async () => {
      const s = await loadSession();
      if (!s) return;
      try {
        const [en, sh] = await Promise.all([api.enrollmentsByVolunteer(s.id), api.shiftsByVolunteer(s.id)]);
        setEnrolls(en); setShifts(sh);
      } finally { setLoading(false); }
    })();
  }, []);

  const totalHours = shifts.filter(s => s.status === "Confirmată").reduce((sum, s) => sum + (s.ore_calculate || 0), 0);
  const meta = (s: string) => {
    if (s === "Confirmată" || s === "Finalizată") return { color: theme.success, bg: "#D1FAE5", icon: "checkmark-circle" };
    if (s === "Respinsă" || s === "Anulată") return { color: theme.brand, bg: "#FEE2E2", icon: "close-circle" };
    return { color: theme.warning, bg: "#FEF3C7", icon: "hourglass" };
  };

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.container} testID="prezenta-screen" showsVerticalScrollIndicator={false}>
      <View>
        <Text style={styles.h1}>Prezență</Text>
        <Text style={styles.h1Sub}>Istoric complet</Text>
      </View>

      <View style={styles.stripStats}>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{enrolls.length}</Text>
          <Text style={styles.statLbl}>Activități</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{shifts.length}</Text>
          <Text style={styles.statLbl}>Ture</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.ink, borderColor: theme.borderInk }]}>
          <Text style={[styles.statVal, { color: theme.onDark }]}>{totalHours}h</Text>
          <Text style={[styles.statLbl, { color: theme.onDark, opacity: 0.7 }]}>Ore ture</Text>
        </View>
      </View>

      <View style={styles.segmentWrap}>
        {[
          { k: "activitati", label: "Activități", count: enrolls.length },
          { k: "ture", label: "Ture", count: shifts.length },
        ].map((s: any) => (
          <Pressable key={s.k} onPress={() => setTab(s.k)} style={[styles.segment, tab === s.k && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === s.k && styles.segmentTextActive]}>{s.label}</Text>
            <View style={[styles.segmentBadge, tab === s.k && styles.segmentBadgeActive]}>
              <Text style={[styles.segmentBadgeText, tab === s.k && { color: theme.ink }]}>{s.count}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
      ) : tab === "activitati" ? (
        enrolls.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="calendar-outline" size={36} color={theme.inkLight} />
            <Text style={styles.emptyText}>Nicio activitate</Text>
          </View>
        ) : enrolls.map((e) => {
          const m = meta(e.activity?.status);
          return (
            <View key={e.id} style={styles.card}>
              <View style={styles.dateBadge}>
                <Text style={styles.dateDay}>{e.activity?.data?.slice(8, 10)}</Text>
                <Text style={styles.dateMonth}>{e.activity?.data?.slice(5, 7)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{e.activity?.titlu}</Text>
                <Text style={styles.metaText} numberOfLines={1}>{e.activity?.locatie}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: m.bg, borderColor: m.color }]}>
                <Ionicons name={m.icon as any} size={11} color={m.color} />
                <Text style={[styles.badgeText, { color: m.color }]}>{e.activity?.status}</Text>
              </View>
            </View>
          );
        })
      ) : (
        shifts.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="time-outline" size={36} color={theme.inkLight} />
            <Text style={styles.emptyText}>Nicio tură</Text>
          </View>
        ) : shifts.map((s) => {
          const m = meta(s.status);
          return (
            <View key={s.id} style={styles.card}>
              <View style={styles.dateBadge}>
                <Text style={styles.dateDay}>{s.data_tura?.slice(8, 10)}</Text>
                <Text style={styles.dateMonth}>{s.data_tura?.slice(5, 7)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{s.tip_tura}</Text>
                <Text style={styles.metaText}>{s.durata_tura} · {s.ore_calculate}h</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: m.bg, borderColor: m.color }]}>
                <Ionicons name={m.icon as any} size={11} color={m.color} />
                <Text style={[styles.badgeText, { color: m.color }]}>{s.status}</Text>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  h1: { color: theme.ink, fontSize: 26, fontWeight: "900", letterSpacing: -0.8 },
  h1Sub: { color: theme.inkDim, fontSize: 11, fontWeight: "600", marginTop: 2 },

  stripStats: { flexDirection: "row", gap: spacing.sm },
  statBox: { flex: 1, backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 2, borderColor: theme.borderInk, alignItems: "center" },
  statVal: { color: theme.ink, fontSize: 22, fontWeight: "900", letterSpacing: -0.6 },
  statLbl: { color: theme.inkDim, fontSize: 10, fontWeight: "700", marginTop: 2 },

  segmentWrap: { flexDirection: "row", backgroundColor: theme.surface, borderRadius: radius.pill, padding: 4, borderWidth: 2, borderColor: theme.borderInk, gap: 4 },
  segment: { flex: 1, height: 36, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: radius.pill },
  segmentActive: { backgroundColor: theme.ink },
  segmentText: { color: theme.ink, fontSize: 12, fontWeight: "700" },
  segmentTextActive: { color: theme.onDark },
  segmentBadge: { backgroundColor: theme.bgAlt, paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.pill, minWidth: 20, alignItems: "center" },
  segmentBadgeActive: { backgroundColor: theme.onDark },
  segmentBadgeText: { color: theme.ink, fontSize: 10, fontWeight: "800" },

  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 8 },
  emptyText: { color: theme.inkDim, fontSize: 12, fontWeight: "600" },

  card: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 2, borderColor: theme.borderInk },
  dateBadge: { width: 42, height: 42, borderRadius: radius.sm, backgroundColor: theme.bg, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  dateDay: { color: theme.ink, fontSize: 14, fontWeight: "900", lineHeight: 16 },
  dateMonth: { color: theme.inkDim, fontSize: 9, fontWeight: "700" },
  name: { color: theme.ink, fontSize: 13, fontWeight: "800" },
  metaText: { color: theme.inkDim, fontSize: 10, marginTop: 2, fontWeight: "600" },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1.5 },
  badgeText: { fontSize: 9, fontWeight: "800" },
});
