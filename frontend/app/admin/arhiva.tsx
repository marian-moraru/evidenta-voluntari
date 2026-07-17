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
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.h1}>Arhivă Activități</Text>
        <Text style={styles.subtitle}>Activități finalizate (istoric)</Text>
        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="archive-outline" size={40} color={theme.textDim} />
            <Text style={styles.emptyText}>Nicio activitate finalizată încă</Text>
          </View>
        ) : items.map((a) => (
          <View key={a.id} style={styles.card}>
            <View style={styles.rowHead}>
              <Text style={styles.name}>{a.titlu}</Text>
              <View style={styles.badge}><Text style={styles.badgeText}>Finalizată</Text></View>
            </View>
            <Text style={styles.meta}>{a.data} · {a.ora_inceput}-{a.ora_sfarsit}</Text>
            <Text style={styles.meta}>{a.locatie} · {a.volunteer_ids?.length || 0} participanți</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  h1: { color: theme.text, fontSize: 22, fontWeight: "700" },
  subtitle: { color: theme.textDim, fontSize: 12, marginTop: -8 },
  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 8 },
  emptyText: { color: theme.textDim },
  card: { backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, gap: 4 },
  rowHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { color: theme.text, fontWeight: "700", fontSize: 14, flex: 1 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: theme.success + "22" },
  badgeText: { color: theme.success, fontSize: 11, fontWeight: "700" },
  meta: { color: theme.textDim, fontSize: 12 },
});
