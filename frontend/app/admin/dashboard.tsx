import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { BarChart } from "react-native-gifted-charts";
import { api } from "../../src/api/client";
import { theme, radius, spacing } from "../../src/theme";

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    // 1s skeleton min
    const t0 = Date.now();
    try {
      const s = await api.stats();
      const wait = Math.max(0, 1000 - (Date.now() - t0));
      setTimeout(() => {
        setStats(s);
        setLoading(false);
      }, wait);
    } catch {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.skelWrap} testID="dashboard-skeleton">
        <View style={styles.skelGrid}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <View key={i} style={styles.skelCard} />
          ))}
        </View>
        <View style={styles.skelChart} />
        <ActivityIndicator color={theme.brand} style={{ marginTop: 20 }} />
      </View>
    );
  }

  const cards = [
    { label: "Voluntari Activi", value: stats.total_activi, icon: "people" },
    { label: "Ore Cumulate", value: stats.total_ore, icon: "time" },
    { label: "Activități Finalizate", value: stats.activitati_finalizate, icon: "checkmark-done" },
    { label: "Medie Ore/Voluntar", value: stats.medie_ore, icon: "stats-chart" },
    { label: "Voluntari Noi (30z)", value: stats.voluntari_noi_30, icon: "person-add" },
    { label: "Rată Participare", value: `${stats.rata_participare}%`, icon: "trending-up" },
  ];

  const chartData = (stats.chart_lunar || []).map((d: any) => ({
    value: d.value,
    label: d.label,
    frontColor: theme.brand,
  }));

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} testID="dashboard-screen">
      <Text style={styles.h1}>Dashboard</Text>
      <View style={styles.grid}>
        {cards.map((c, i) => (
          <LinearGradient
            key={i}
            colors={[theme.brand + "1F", theme.danger + "1A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.statCard}
          >
            <View style={styles.statIconWrap}>
              <Ionicons name={c.icon as any} size={18} color={theme.brand} />
            </View>
            <Text style={styles.statValue}>{c.value}</Text>
            <Text style={styles.statLabel}>{c.label}</Text>
          </LinearGradient>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Distribuție lunară activități</Text>
        {chartData.length === 0 ? (
          <Text style={styles.empty}>Nu există date momentan.</Text>
        ) : (
          <BarChart
            data={chartData}
            barWidth={22}
            spacing={18}
            roundedTop
            hideRules
            xAxisThickness={0}
            yAxisThickness={0}
            yAxisTextStyle={{ color: theme.textDim, fontSize: 10 }}
            xAxisLabelTextStyle={{ color: theme.textDim, fontSize: 10 }}
            noOfSections={4}
            maxValue={Math.max(4, ...chartData.map((d: any) => d.value))}
          />
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Top Voluntari</Text>
        {stats.top_voluntari?.length === 0 ? (
          <Text style={styles.empty}>Niciun voluntar înregistrat încă.</Text>
        ) : (
          stats.top_voluntari?.map((v: any) => (
            <View key={v.id} style={styles.row}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{v.prenume?.[0]}{v.nume?.[0]}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowName}>{v.prenume} {v.nume}</Text>
                <Text style={styles.rowSub}>{v.subunitate}</Text>
              </View>
              <Text style={styles.rowVal}>{v.ore_cumulate}h</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  h1: { color: theme.text, fontSize: 22, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  statCard: {
    width: "48%", padding: spacing.lg, borderRadius: radius.md,
    borderWidth: 1, borderColor: theme.border, gap: 6,
  },
  statIconWrap: {
    width: 32, height: 32, borderRadius: radius.pill,
    backgroundColor: theme.surface, alignItems: "center", justifyContent: "center",
    marginBottom: 4,
  },
  statValue: { color: theme.text, fontSize: 22, fontWeight: "700" },
  statLabel: { color: theme.textDim, fontSize: 11 },
  card: {
    backgroundColor: theme.surface, padding: spacing.lg, borderRadius: radius.md,
    borderWidth: 1, borderColor: theme.border,
  },
  cardTitle: { color: theme.text, fontSize: 15, fontWeight: "600", marginBottom: spacing.md },
  empty: { color: theme.textDim, fontSize: 12, textAlign: "center", paddingVertical: spacing.lg },
  row: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: theme.border,
  },
  avatar: {
    width: 36, height: 36, borderRadius: radius.pill,
    backgroundColor: theme.brand + "22", alignItems: "center", justifyContent: "center",
  },
  avatarText: { color: theme.brand, fontWeight: "700", fontSize: 12 },
  rowName: { color: theme.text, fontSize: 13, fontWeight: "600" },
  rowSub: { color: theme.textDim, fontSize: 11 },
  rowVal: { color: theme.brand, fontWeight: "700", fontSize: 14 },
  skelWrap: { flex: 1, padding: spacing.lg, gap: spacing.md, backgroundColor: theme.bg },
  skelGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  skelCard: { width: "48%", height: 90, backgroundColor: theme.surface, borderRadius: radius.md, opacity: 0.6 },
  skelChart: { height: 180, backgroundColor: theme.surface, borderRadius: radius.md, opacity: 0.6 },
});
