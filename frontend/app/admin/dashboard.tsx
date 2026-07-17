import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api/client";
import { theme, radius, spacing } from "../../src/theme";

/**
 * ISU Command Dashboard — asymmetric compact layout.
 * - HERO CARD (aurora glass) with mega KPI = Ore Cumulate
 * - KPI STRIP (3 mini blocks)
 * - CALENDAR HEATMAP (last 6 weeks × 7 days)
 * - TOP VOLUNTARI (compact list, max 3)
 * All fits within ~1.5 phone screens; not stack of large cards.
 */
export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const t0 = Date.now();
    try {
      const [s, a] = await Promise.all([api.stats(), api.listActivities()]);
      const wait = Math.max(0, 900 - (Date.now() - t0));
      setTimeout(() => { setStats(s); setActivities(a); setLoading(false); }, wait);
    } catch { setLoading(false); }
  };

  // Build 6-week heatmap: past 42 days ending today
  const heatmap = useMemo(() => {
    const days: { date: string; count: number }[] = [];
    const today = new Date();
    for (let i = 41; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const count = activities.filter((a) => a.data === iso).length;
      days.push({ date: iso, count });
    }
    // group into 6 columns of 7 (weeks)
    const cols: typeof days[] = [];
    for (let c = 0; c < 6; c++) cols.push(days.slice(c * 7, (c + 1) * 7));
    return cols;
  }, [activities]);

  const heatColor = (n: number) => {
    if (n === 0) return theme.bgAlt;
    if (n === 1) return "#FED7AA";
    if (n === 2) return "#FDBA74";
    if (n === 3) return "#FB923C";
    return theme.brand;
  };

  if (loading) {
    return (
      <View style={styles.skelWrap} testID="dashboard-skeleton">
        <View style={styles.skelHero} />
        <View style={styles.skelStrip}>
          <View style={styles.skelMini} /><View style={styles.skelMini} /><View style={styles.skelMini} />
        </View>
        <View style={styles.skelBig} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} testID="dashboard-screen" showsVerticalScrollIndicator={false}>
      {/* === HERO AURORA CARD === */}
      <View style={styles.hero} testID="hero-card">
        <LinearGradient
          colors={[theme.auroraA, theme.auroraB, theme.auroraC]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.heroInner}>
          <View style={styles.heroTop}>
            <View style={styles.heroTag}>
              <View style={styles.heroDot} />
              <Text style={styles.heroTagText}>OPERAȚIUNI ACTIVE</Text>
            </View>
            <Text style={styles.heroDate}>{new Date().toLocaleDateString("ro-RO", { day: "numeric", month: "short" })}</Text>
          </View>
          <View>
            <Text style={styles.heroLabel}>Ore cumulate total</Text>
            <View style={styles.heroValueRow}>
              <Text style={styles.heroValue} testID="hero-total-ore">{stats.total_ore}</Text>
              <Text style={styles.heroUnit}>h</Text>
            </View>
            <View style={styles.heroFootRow}>
              <View style={styles.heroFootItem}>
                <Text style={styles.heroFootNum}>{stats.medie_ore}h</Text>
                <Text style={styles.heroFootLbl}>medie/voluntar</Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroFootItem}>
                <Text style={styles.heroFootNum}>{stats.rata_participare}%</Text>
                <Text style={styles.heroFootLbl}>rată participare</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* === KPI STRIP (3 mini blocks) === */}
      <View style={styles.strip}>
        <MiniKPI label="Voluntari activi" value={stats.total_activi} icon="people" color={theme.info} testID="kpi-activi" />
        <MiniKPI label="Activități" value={stats.activitati_finalizate} icon="checkmark-done" color={theme.success} testID="kpi-activitati" />
        <MiniKPI label="Noi 30z" value={stats.voluntari_noi_30} icon="trending-up" color={theme.brand} testID="kpi-noi" />
      </View>

      {/* === CALENDAR HEATMAP (compact) === */}
      <View style={styles.blockCard}>
        <View style={styles.blockHead}>
          <Text style={styles.blockTitle}>Ultimele 6 săptămâni</Text>
          <Text style={styles.blockSub}>heatmap</Text>
        </View>
        <View style={styles.heatWrap}>
          <View style={styles.heatLabels}>
            {["L","M","M","J","V","S","D"].map((d, i) => (
              <View key={i} style={styles.heatLblCell}><Text style={styles.heatLbl}>{d}</Text></View>
            ))}
          </View>
          <View style={styles.heatGrid}>
            {heatmap.map((week, ci) => (
              <View key={ci} style={styles.heatCol}>
                {week.map((day, di) => (
                  <View key={di} style={[styles.heatCell, { backgroundColor: heatColor(day.count) }]} />
                ))}
              </View>
            ))}
          </View>
        </View>
        <View style={styles.heatLegend}>
          <Text style={styles.legendLbl}>mai puțin</Text>
          <View style={[styles.legendCell, { backgroundColor: theme.bgAlt }]} />
          <View style={[styles.legendCell, { backgroundColor: "#FED7AA" }]} />
          <View style={[styles.legendCell, { backgroundColor: "#FDBA74" }]} />
          <View style={[styles.legendCell, { backgroundColor: "#FB923C" }]} />
          <View style={[styles.legendCell, { backgroundColor: theme.brand }]} />
          <Text style={styles.legendLbl}>mai mult</Text>
        </View>
      </View>

      {/* === TOP VOLUNTARI (compact) === */}
      <View style={styles.blockCard}>
        <View style={styles.blockHead}>
          <Text style={styles.blockTitle}>Top voluntari</Text>
          <Text style={styles.blockSub}>după ore</Text>
        </View>
        {(!stats.top_voluntari || stats.top_voluntari.length === 0) ? (
          <View style={styles.emptyMini}>
            <Ionicons name="people-outline" size={22} color={theme.inkLight} />
            <Text style={styles.emptyText}>Fără voluntari încă</Text>
          </View>
        ) : (
          stats.top_voluntari.slice(0, 3).map((v: any, i: number) => (
            <View key={v.id} style={[styles.topRow, i === Math.min(stats.top_voluntari.length, 3) - 1 && { borderBottomWidth: 0 }]}>
              <Text style={styles.topRank}>{String(i + 1).padStart(2, "0")}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.topName}>{v.prenume} {v.nume}</Text>
                <Text style={styles.topSub} numberOfLines={1}>{v.subunitate}</Text>
              </View>
              <Text style={styles.topHours}>{v.ore_cumulate}h</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function MiniKPI({ label, value, icon, color, testID }: { label: string; value: any; icon: any; color: string; testID?: string }) {
  return (
    <View style={styles.mini} testID={testID}>
      <View style={[styles.miniIcon, { backgroundColor: color + "18" }]}>
        <Ionicons name={icon} size={13} color={color} />
      </View>
      <Text style={styles.miniValue}>{value}</Text>
      <Text style={styles.miniLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },

  // Hero
  hero: {
    borderRadius: radius.lg,
    borderWidth: 2, borderColor: theme.borderInk,
    overflow: "hidden",
    shadowColor: "#0B1220", shadowOffset: { width: 3, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 0, elevation: 4,
  },
  heroInner: { padding: spacing.lg, gap: spacing.md },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroTag: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.22)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  heroDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.onDark },
  heroTagText: { color: theme.onDark, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  heroDate: { color: theme.onDark, fontSize: 11, fontWeight: "700", opacity: 0.85 },
  heroLabel: { color: theme.onDark, fontSize: 12, fontWeight: "700", opacity: 0.85, letterSpacing: 0.5, textTransform: "uppercase" },
  heroValueRow: { flexDirection: "row", alignItems: "flex-end", gap: 4, marginTop: 2 },
  heroValue: { color: theme.onDark, fontSize: 56, fontWeight: "900", letterSpacing: -2, lineHeight: 60 },
  heroUnit: { color: theme.onDark, fontSize: 22, fontWeight: "800", opacity: 0.75, marginBottom: 8 },
  heroFootRow: { flexDirection: "row", alignItems: "center", marginTop: 4, gap: spacing.md },
  heroFootItem: { flex: 1 },
  heroFootNum: { color: theme.onDark, fontSize: 18, fontWeight: "800" },
  heroFootLbl: { color: theme.onDark, fontSize: 10, fontWeight: "600", opacity: 0.75, textTransform: "uppercase", letterSpacing: 0.5 },
  heroDivider: { width: 1.5, height: 30, backgroundColor: theme.onDark, opacity: 0.35 },

  // Strip
  strip: { flexDirection: "row", gap: spacing.sm },
  mini: {
    flex: 1,
    backgroundColor: theme.surface,
    borderRadius: radius.md,
    borderWidth: 2, borderColor: theme.borderInk,
    padding: spacing.md,
    gap: 4,
    shadowColor: "#0B1220", shadowOffset: { width: 2, height: 3 },
    shadowOpacity: 0.1, shadowRadius: 0, elevation: 2,
  },
  miniIcon: { width: 26, height: 26, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  miniValue: { color: theme.ink, fontSize: 22, fontWeight: "900", letterSpacing: -0.8 },
  miniLabel: { color: theme.inkDim, fontSize: 10, fontWeight: "600" },

  // Block card
  blockCard: {
    backgroundColor: theme.surface,
    borderRadius: radius.md,
    borderWidth: 2, borderColor: theme.borderInk,
    padding: spacing.md,
    shadowColor: "#0B1220", shadowOffset: { width: 2, height: 3 },
    shadowOpacity: 0.1, shadowRadius: 0, elevation: 2,
  },
  blockHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: spacing.sm },
  blockTitle: { color: theme.ink, fontSize: 14, fontWeight: "800" },
  blockSub: { color: theme.inkDim, fontSize: 10, fontWeight: "600" },

  // Heatmap
  heatWrap: { flexDirection: "row", gap: 6, alignItems: "center" },
  heatLabels: { gap: 3, paddingVertical: 0 },
  heatLblCell: { height: 24, justifyContent: "center", width: 14 },
  heatLbl: { color: theme.inkLight, fontSize: 9, fontWeight: "700", textAlign: "center" },
  heatGrid: { flex: 1, flexDirection: "row", gap: 4 },
  heatCol: { flex: 1, gap: 3 },
  heatCell: { height: 24, borderRadius: 4, borderWidth: 1, borderColor: theme.border },
  heatLegend: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: spacing.sm, justifyContent: "flex-end" },
  legendCell: { width: 10, height: 10, borderRadius: 2, borderWidth: 0.5, borderColor: theme.border },
  legendLbl: { color: theme.inkLight, fontSize: 9, fontWeight: "600" },

  // Top voluntari
  topRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: theme.border },
  topRank: { color: theme.brand, fontSize: 14, fontWeight: "900", width: 24 },
  topName: { color: theme.ink, fontSize: 13, fontWeight: "700" },
  topSub: { color: theme.inkDim, fontSize: 10, marginTop: 1 },
  topHours: { color: theme.ink, fontSize: 15, fontWeight: "800" },
  emptyMini: { alignItems: "center", padding: spacing.md, gap: 6 },
  emptyText: { color: theme.inkDim, fontSize: 11 },

  // Skeleton
  skelWrap: { flex: 1, padding: spacing.lg, gap: spacing.md, backgroundColor: theme.bg },
  skelHero: { height: 200, backgroundColor: theme.bgAlt, borderRadius: radius.lg, borderWidth: 2, borderColor: theme.border, opacity: 0.7 },
  skelStrip: { flexDirection: "row", gap: spacing.sm },
  skelMini: { flex: 1, height: 80, backgroundColor: theme.bgAlt, borderRadius: radius.md, borderWidth: 2, borderColor: theme.border, opacity: 0.6 },
  skelBig: { height: 180, backgroundColor: theme.bgAlt, borderRadius: radius.md, borderWidth: 2, borderColor: theme.border, opacity: 0.6 },
});
