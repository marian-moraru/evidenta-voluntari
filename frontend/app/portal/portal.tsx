import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api/client";
import { loadSession, saveSession } from "../../src/session";
import { theme, radius, spacing } from "../../src/theme";

export default function Portal() {
  const [user, setUser] = useState<any>(null);
  const [enrolls, setEnrolls] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const s = await loadSession();
    if (!s) return;
    setLoading(true);
    try {
      const [me, en, acts] = await Promise.all([
        api.me(s.id),
        api.enrollmentsByVolunteer(s.id),
        api.listActivities(),
      ]);
      setUser(me);
      await saveSession(me);
      setEnrolls(en);
      setActivities(acts);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const enroll = async (aid: string) => {
    try {
      await api.enroll(user.id, aid);
      await load();
    } catch (e: any) { console.warn(e.message); }
  };

  if (loading || !user) return <ActivityIndicator color={theme.brand} style={{ flex: 1 }} />;

  const enrolledIds = new Set(enrolls.map((e) => e.activity_id));
  const upcoming = activities.filter((a) => a.status === "Planificată" && !enrolledIds.has(a.id));
  const mine = enrolls.map((e) => e.activity).filter(Boolean);

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.container} testID="portal-screen">
      <LinearGradient colors={[theme.brand + "1F", theme.danger + "1A"]} style={styles.hero}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.prenume?.[0]}{user.nume?.[0]}</Text>
        </View>
        <Text style={styles.name}>{user.prenume} {user.nume}</Text>
        <Text style={styles.sub}>{user.subunitate}</Text>
        <View style={styles.statsRow}>
          <View style={styles.stat}><Text style={styles.statVal}>{user.ore_cumulate}h</Text><Text style={styles.statLabel}>Ore</Text></View>
          <View style={styles.stat}><Text style={styles.statVal}>{mine.length}</Text><Text style={styles.statLabel}>Activități</Text></View>
          <View style={styles.stat}><Text style={styles.statVal}>{user.status}</Text><Text style={styles.statLabel}>Status</Text></View>
        </View>
      </LinearGradient>

      <View style={styles.card}>
        <Text style={styles.h2}>Înscriere Rapidă</Text>
        {upcoming.length === 0 ? (
          <Text style={styles.empty}>Nu există activități noi disponibile</Text>
        ) : upcoming.map((a) => (
          <View key={a.id} style={styles.actRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.actTitle}>{a.titlu}</Text>
              <Text style={styles.actMeta}>{a.data} · {a.locatie}</Text>
            </View>
            <Pressable onPress={() => enroll(a.id)} style={styles.enrollBtn} testID={`enroll-${a.id}`}>
              <Text style={styles.enrollText}>Înscrie-mă</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.h2}>Activitățile Mele</Text>
        {mine.length === 0 ? (
          <Text style={styles.empty}>Nu ești înscris la nicio activitate</Text>
        ) : mine.map((a: any) => (
          <View key={a.id} style={styles.actRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.actTitle}>{a.titlu}</Text>
              <Text style={styles.actMeta}>{a.data} · {a.locatie}</Text>
            </View>
            <View style={styles.badge}><Text style={styles.badgeText}>{a.status}</Text></View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  hero: { padding: spacing.xl, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, alignItems: "center", gap: 6 },
  avatar: { width: 66, height: 66, borderRadius: radius.pill, backgroundColor: theme.brand + "33", alignItems: "center", justifyContent: "center", marginBottom: 4 },
  avatarText: { color: theme.brand, fontSize: 22, fontWeight: "700" },
  name: { color: theme.text, fontSize: 18, fontWeight: "700" },
  sub: { color: theme.textDim, fontSize: 12 },
  statsRow: { flexDirection: "row", gap: spacing.xl, marginTop: spacing.md },
  stat: { alignItems: "center" },
  statVal: { color: theme.text, fontSize: 18, fontWeight: "700" },
  statLabel: { color: theme.textDim, fontSize: 10, marginTop: 2 },
  card: { backgroundColor: theme.surface, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, gap: spacing.sm },
  h2: { color: theme.text, fontSize: 15, fontWeight: "700", marginBottom: 4 },
  empty: { color: theme.textDim, fontSize: 12, textAlign: "center", paddingVertical: spacing.md },
  actRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: theme.border },
  actTitle: { color: theme.text, fontSize: 13, fontWeight: "600" },
  actMeta: { color: theme.textDim, fontSize: 11, marginTop: 2 },
  enrollBtn: { paddingHorizontal: 14, height: 34, borderRadius: radius.pill, backgroundColor: theme.brand, alignItems: "center", justifyContent: "center" },
  enrollText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: theme.surface2 },
  badgeText: { color: theme.textDim, fontSize: 10, fontWeight: "700" },
});
