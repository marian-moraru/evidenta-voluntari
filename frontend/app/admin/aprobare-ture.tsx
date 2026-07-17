import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api/client";
import { theme, radius, spacing } from "../../src/theme";

export default function AprobareTure() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("În așteptare");

  const load = async () => {
    setLoading(true);
    try { setItems(await api.listShifts()); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const act = async (id: string, action: "approve" | "reject") => {
    if (action === "approve") await api.approveShift(id);
    else await api.rejectShift(id);
    await load();
  };

  const counts = {
    pending: items.filter(s => s.status === "În așteptare").length,
    confirmed: items.filter(s => s.status === "Confirmată").length,
    rejected: items.filter(s => s.status === "Respinsă").length,
  };

  const filtered = filter ? items.filter((s) => s.status === filter) : items;

  const meta = (s: string) => {
    if (s === "Confirmată") return { color: theme.success, bg: "#D1FAE5" };
    if (s === "Respinsă") return { color: theme.brand, bg: "#FEE2E2" };
    return { color: theme.warning, bg: "#FEF3C7" };
  };

  return (
    <View style={styles.wrap} testID="aprobare-ture-screen">
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View>
          <Text style={styles.h1}>Aprobare ture</Text>
          <Text style={styles.h1Sub}>{counts.pending} în așteptare</Text>
        </View>

        <View style={styles.stripStats}>
          <MiniStat label="În așteptare" value={counts.pending} color={theme.warning} />
          <MiniStat label="Confirmate" value={counts.confirmed} color={theme.success} />
          <MiniStat label="Respinse" value={counts.rejected} color={theme.brand} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {[
            { k: "", label: "Toate" },
            { k: "În așteptare", label: "În așteptare" },
            { k: "Confirmată", label: "Confirmate" },
            { k: "Respinsă", label: "Respinse" },
          ].map((s) => (
            <Pressable key={s.k || "all"} onPress={() => setFilter(s.k)} style={[styles.chip, filter === s.k && styles.chipActive]}>
              <Text style={[styles.chipText, filter === s.k && styles.chipTextActive]}>{s.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {loading ? (
          <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="checkmark-done-outline" size={36} color={theme.inkLight} />
            <Text style={styles.emptyText}>Nicio tură {filter ? "în această categorie" : ""}</Text>
          </View>
        ) : (
          filtered.map((s) => {
            const m = meta(s.status);
            return (
              <View key={s.id} style={styles.card} testID={`shift-${s.id}`}>
                <View style={styles.rowHead}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {(s.volunteer?.prenume?.[0] || "").toUpperCase()}{(s.volunteer?.nume?.[0] || "").toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{s.volunteer?.prenume} {s.volunteer?.nume}</Text>
                    <Text style={styles.sub} numberOfLines={1}>{s.volunteer?.subunitate}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: m.bg, borderColor: m.color }]}>
                    <Text style={[styles.statusText, { color: m.color }]}>{s.status}</Text>
                  </View>
                </View>
                <View style={styles.shiftDetails}>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLbl}>Tip</Text>
                    <Text style={styles.detailVal} numberOfLines={1}>{s.tip_tura}</Text>
                  </View>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLbl}>Durată</Text>
                    <Text style={styles.detailVal}>{s.durata_tura}</Text>
                  </View>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailLbl}>Data</Text>
                    <Text style={styles.detailVal}>{s.data_tura}</Text>
                  </View>
                  <View style={styles.detailBoxAccent}>
                    <Text style={styles.detailLblAccent}>Ore</Text>
                    <Text style={styles.detailValAccent}>{s.ore_calculate}h</Text>
                  </View>
                </View>
                {s.status === "În așteptare" && (
                  <View style={styles.actionRow}>
                    <Pressable onPress={() => act(s.id, "reject")} style={styles.rejectBtn} testID={`reject-${s.id}`}>
                      <Ionicons name="close" size={16} color={theme.ink} />
                      <Text style={styles.rejectText}>Respinge</Text>
                    </Pressable>
                    <Pressable onPress={() => act(s.id, "approve")} style={styles.approveBtn} testID={`approve-${s.id}`}>
                      <Ionicons name="checkmark" size={16} color={theme.onDark} />
                      <Text style={styles.approveText}>Confirmă</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.miniStat}>
      <View style={[styles.miniStatDot, { backgroundColor: color }]} />
      <Text style={styles.miniStatVal}>{value}</Text>
      <Text style={styles.miniStatLbl}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  h1: { color: theme.ink, fontSize: 26, fontWeight: "900", letterSpacing: -0.8 },
  h1Sub: { color: theme.inkDim, fontSize: 11, fontWeight: "600", marginTop: 2 },

  stripStats: { flexDirection: "row", gap: spacing.sm },
  miniStat: { flex: 1, backgroundColor: theme.surface, borderRadius: radius.sm, padding: spacing.sm, borderWidth: 1.5, borderColor: theme.borderInk },
  miniStatDot: { width: 6, height: 6, borderRadius: 3, marginBottom: 4 },
  miniStatVal: { color: theme.ink, fontSize: 20, fontWeight: "900", letterSpacing: -0.6 },
  miniStatLbl: { color: theme.inkDim, fontSize: 10, fontWeight: "600" },

  filters: { gap: spacing.sm, paddingVertical: 2 },
  chip: { paddingHorizontal: 14, height: 32, borderRadius: radius.pill, backgroundColor: theme.surface, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  chipActive: { backgroundColor: theme.ink },
  chipText: { color: theme.ink, fontSize: 11, fontWeight: "700" },
  chipTextActive: { color: theme.onDark },

  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 8 },
  emptyText: { color: theme.inkDim, fontSize: 12, fontWeight: "600" },

  card: { backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 2, borderColor: theme.borderInk, gap: spacing.sm },
  rowHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: theme.bgAlt, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  avatarText: { color: theme.ink, fontWeight: "900", fontSize: 12 },
  name: { color: theme.ink, fontWeight: "800", fontSize: 14 },
  sub: { color: theme.inkDim, fontSize: 11, marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1.5 },
  statusText: { fontSize: 9, fontWeight: "800", letterSpacing: 0.3 },

  shiftDetails: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  detailBox: { flex: 1, minWidth: "22%", backgroundColor: theme.bg, padding: 8, borderRadius: radius.sm, borderWidth: 1, borderColor: theme.border },
  detailLbl: { color: theme.inkDim, fontSize: 9, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  detailVal: { color: theme.ink, fontSize: 11, fontWeight: "700", marginTop: 2 },
  detailBoxAccent: { flex: 1, minWidth: "22%", backgroundColor: theme.ink, padding: 8, borderRadius: radius.sm },
  detailLblAccent: { color: theme.onDark, fontSize: 9, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, opacity: 0.7 },
  detailValAccent: { color: theme.onDark, fontSize: 13, fontWeight: "900", marginTop: 2 },

  actionRow: { flexDirection: "row", gap: spacing.sm },
  approveBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: theme.ink, borderRadius: radius.pill, height: 42, borderWidth: 2, borderColor: theme.borderInk },
  approveText: { color: theme.onDark, fontWeight: "800", fontSize: 13 },
  rejectBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: theme.surface, borderRadius: radius.pill, height: 42, borderWidth: 2, borderColor: theme.borderInk },
  rejectText: { color: theme.ink, fontWeight: "800", fontSize: 13 },
});
