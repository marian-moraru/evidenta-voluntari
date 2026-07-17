import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api/client";
import { theme, radius, spacing } from "../../src/theme";

export default function Arhiva() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const all = await api.listActivities();
        setItems(all.filter((a: any) => a.status === "Finalizată"));
      } finally { setLoading(false); }
    })();
  }, []);

  return (
    <View style={styles.wrap} testID="arhiva-screen">
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View>
          <Text style={styles.h1}>Arhivă</Text>
          <Text style={styles.h1Sub}>{items.length} activități finalizate</Text>
        </View>
        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="archive-outline" size={36} color={theme.inkLight} />
            <Text style={styles.emptyText}>Nicio activitate finalizată</Text>
          </View>
        ) : items.map((a) => (
          <View key={a.id} style={styles.card}>
            <View style={styles.rowHead}>
              <View style={styles.dateBadge}>
                <Text style={styles.dateDay}>{a.data.slice(8, 10)}</Text>
                <Text style={styles.dateMonth}>{a.data.slice(5, 7)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{a.titlu}</Text>
                <Text style={styles.meta} numberOfLines={1}>{a.locatie}</Text>
                <Text style={styles.meta}>{a.ora_inceput}-{a.ora_sfarsit} · {a.volunteer_ids?.length || 0} participanți</Text>
              </View>
              <View style={styles.badge}>
                <Ionicons name="checkmark-done" size={12} color={theme.success} />
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  h1: { color: theme.ink, fontSize: 26, fontWeight: "900", letterSpacing: -0.8 },
  h1Sub: { color: theme.inkDim, fontSize: 11, fontWeight: "600", marginTop: 2 },
  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 8 },
  emptyText: { color: theme.inkDim, fontSize: 12, fontWeight: "600" },
  card: { backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 2, borderColor: theme.borderInk },
  rowHead: { flexDirection: "row", gap: 10, alignItems: "center" },
  dateBadge: { width: 46, height: 46, borderRadius: radius.sm, backgroundColor: theme.bg, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  dateDay: { color: theme.ink, fontSize: 16, fontWeight: "900", lineHeight: 18 },
  dateMonth: { color: theme.inkDim, fontSize: 9, fontWeight: "700" },
  name: { color: theme.ink, fontWeight: "800", fontSize: 14 },
  meta: { color: theme.inkDim, fontSize: 11, marginTop: 2, fontWeight: "600" },
  badge: { width: 30, height: 30, borderRadius: radius.pill, backgroundColor: "#D1FAE5", borderWidth: 1.5, borderColor: theme.success, alignItems: "center", justifyContent: "center" },
});
