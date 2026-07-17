import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api/client";
import { theme, radius, spacing } from "../../src/theme";

export default function AprobareTure() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("");

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.listShifts();
      setItems(data);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const act = async (id: string, action: "approve" | "reject") => {
    if (action === "approve") await api.approveShift(id);
    else await api.rejectShift(id);
    await load();
  };

  const filtered = filter ? items.filter((s) => s.status === filter) : items;

  const color = (s: string) => s === "Confirmată" ? theme.success : s === "Respinsă" ? theme.danger : theme.warning;

  return (
    <View style={styles.wrap} testID="aprobare-ture-screen">
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.h1}>Aprobare Ture</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {["", "În așteptare", "Confirmată", "Respinsă"].map((s) => (
            <Pressable key={s || "all"} onPress={() => setFilter(s)} style={[styles.chip, filter === s && styles.chipActive]}>
              <Text style={[styles.chipText, filter === s && styles.chipTextActive]}>{s || "Toate"}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="checkmark-done-outline" size={40} color={theme.textDim} />
            <Text style={styles.emptyText}>Nu există ture</Text>
          </View>
        ) : (
          filtered.map((s) => (
            <View key={s.id} style={styles.card} testID={`shift-${s.id}`}>
              <View style={styles.rowHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{s.volunteer?.prenume} {s.volunteer?.nume}</Text>
                  <Text style={styles.sub}>{s.volunteer?.subunitate}</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: color(s.status) + "22" }]}>
                  <Text style={[styles.badgeText, { color: color(s.status) }]}>{s.status}</Text>
                </View>
              </View>
              <View style={styles.metaRow}><Ionicons name="car-outline" size={13} color={theme.textDim} /><Text style={styles.meta}>{s.tip_tura}</Text></View>
              <View style={styles.metaRow}><Ionicons name="time-outline" size={13} color={theme.textDim} /><Text style={styles.meta}>{s.durata_tura} · {s.ore_calculate}h</Text></View>
              <View style={styles.metaRow}><Ionicons name="calendar-outline" size={13} color={theme.textDim} /><Text style={styles.meta}>{s.data_tura}</Text></View>
              {s.status === "În așteptare" && (
                <View style={styles.actionRow}>
                  <Pressable onPress={() => act(s.id, "reject")} style={styles.rejectBtn} testID={`reject-${s.id}`}>
                    <Ionicons name="close" size={16} color="#fff" />
                    <Text style={styles.btnText}>Respinge</Text>
                  </Pressable>
                  <Pressable onPress={() => act(s.id, "approve")} style={styles.approveBtn} testID={`approve-${s.id}`}>
                    <Ionicons name="checkmark" size={16} color="#fff" />
                    <Text style={styles.btnText}>Confirmă</Text>
                  </Pressable>
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  h1: { color: theme.text, fontSize: 22, fontWeight: "700" },
  filters: { gap: spacing.sm, paddingVertical: 4 },
  chip: { paddingHorizontal: 14, height: 32, borderRadius: radius.pill, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  chipActive: { backgroundColor: theme.brand, borderColor: theme.brand },
  chipText: { color: theme.textDim, fontSize: 12, fontWeight: "600" },
  chipTextActive: { color: "#fff" },
  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 8 },
  emptyText: { color: theme.textDim },
  card: { backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, gap: 6 },
  rowHead: { flexDirection: "row", alignItems: "center" },
  name: { color: theme.text, fontWeight: "700", fontSize: 14 },
  sub: { color: theme.textDim, fontSize: 11 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  badgeText: { fontSize: 11, fontWeight: "700" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { color: theme.textDim, fontSize: 12 },
  actionRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.sm },
  approveBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: theme.brand, borderRadius: radius.pill, height: 42 },
  rejectBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: theme.danger, borderRadius: radius.pill, height: 42 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
});
