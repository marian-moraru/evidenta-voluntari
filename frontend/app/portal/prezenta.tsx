import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api/client";
import { loadSession } from "../../src/session";
import { theme, radius, spacing } from "../../src/theme";

export default function Prezenta() {
  const [enrolls, setEnrolls] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const s = await loadSession();
      if (!s) return;
      try {
        const [en, sh] = await Promise.all([
          api.enrollmentsByVolunteer(s.id),
          api.shiftsByVolunteer(s.id),
        ]);
        setEnrolls(en);
        setShifts(sh);
      } finally { setLoading(false); }
    })();
  }, []);

  const color = (s: string) => s === "Confirmată" || s === "Finalizată" ? theme.success : s === "Respinsă" || s === "Anulată" ? theme.danger : theme.warning;

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.container} testID="prezenta-screen">
      <Text style={styles.h1}>Prezență</Text>

      <View style={styles.section}>
        <Text style={styles.h2}>Activități</Text>
        {loading ? <ActivityIndicator color={theme.brand} /> : enrolls.length === 0 ? (
          <Text style={styles.empty}>Nicio activitate în istoric</Text>
        ) : enrolls.map((e) => (
          <View key={e.id} style={styles.card}>
            <View style={styles.rowHead}>
              <Text style={styles.name}>{e.activity?.titlu}</Text>
              <View style={[styles.badge, { backgroundColor: color(e.activity?.status) + "22" }]}>
                <Text style={[styles.badgeText, { color: color(e.activity?.status) }]}>{e.activity?.status}</Text>
              </View>
            </View>
            <Text style={styles.meta}>{e.activity?.data} · {e.activity?.locatie}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.h2}>Ture</Text>
        {loading ? null : shifts.length === 0 ? (
          <Text style={styles.empty}>Nicio tură în istoric</Text>
        ) : shifts.map((s) => (
          <View key={s.id} style={styles.card}>
            <View style={styles.rowHead}>
              <Text style={styles.name}>{s.tip_tura}</Text>
              <View style={[styles.badge, { backgroundColor: color(s.status) + "22" }]}>
                <Text style={[styles.badgeText, { color: color(s.status) }]}>{s.status}</Text>
              </View>
            </View>
            <Text style={styles.meta}>{s.data_tura} · {s.durata_tura} · {s.ore_calculate}h</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  h1: { color: theme.text, fontSize: 22, fontWeight: "700" },
  h2: { color: theme.text, fontSize: 15, fontWeight: "700", marginBottom: spacing.sm },
  section: { gap: spacing.sm },
  empty: { color: theme.textDim, fontSize: 12, textAlign: "center", paddingVertical: spacing.md },
  card: { backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, gap: 4 },
  rowHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { color: theme.text, fontSize: 13, fontWeight: "700", flex: 1 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  badgeText: { fontSize: 10, fontWeight: "700" },
  meta: { color: theme.textDim, fontSize: 11 },
});
