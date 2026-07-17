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
    try { await api.enroll(user.id, aid); await load(); }
    catch (e: any) { console.warn(e.message); }
  };

  if (loading || !user) return <View style={{ flex: 1, backgroundColor: theme.bg, justifyContent: "center" }}><ActivityIndicator color={theme.brand} /></View>;

  const enrolledIds = new Set(enrolls.map((e) => e.activity_id));
  const upcoming = activities.filter((a) => a.status === "Planificată" && !enrolledIds.has(a.id));
  const mine = enrolls.map((e) => e.activity).filter(Boolean);
  const initials = `${(user.prenume?.[0] || "").toUpperCase()}${(user.nume?.[0] || "").toUpperCase()}`;
  const totalActivities = mine.length;
  const upcomingMine = mine.filter((a: any) => a.status === "Planificată" || a.status === "În desfășurare").length;

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.container} testID="portal-screen" showsVerticalScrollIndicator={false}>
      {/* HERO CARD */}
      <View style={styles.hero}>
        <LinearGradient colors={[theme.auroraA, theme.auroraB, theme.auroraC]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={styles.heroInner}>
          <View style={styles.heroTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroName}>{user.prenume} {user.nume}</Text>
              <Text style={styles.heroSub} numberOfLines={1}>{user.subunitate}</Text>
              <View style={styles.statusPill}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>{user.status.toUpperCase()}</Text>
              </View>
            </View>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{user.ore_cumulate}<Text style={styles.statUnit}>h</Text></Text>
              <Text style={styles.statLbl}>ore cumulate</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{totalActivities}</Text>
              <Text style={styles.statLbl}>activități</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{upcomingMine}</Text>
              <Text style={styles.statLbl}>viitoare</Text>
            </View>
          </View>
        </View>
      </View>

      {/* QUALIFICATIONS */}
      <View style={styles.block}>
        <Text style={styles.blockTitle}>Calificări</Text>
        <View style={styles.qualRow}>
          <QualBadge active={user.modul_1} label="Modul I" />
          <QualBadge active={user.modul_2} label="Modul II" />
          <QualBadge active={user.modul_14_saptamani} label="14 săpt." />
          <QualBadge active={user.curs_stingere} label="Stingere" />
        </View>
      </View>

      {/* QUICK ENROLL */}
      <View style={styles.block}>
        <View style={styles.blockHead}>
          <Text style={styles.blockTitle}>Înscriere rapidă</Text>
          <Text style={styles.blockSub}>{upcoming.length} disponibile</Text>
        </View>
        {upcoming.length === 0 ? (
          <Text style={styles.emptyIn}>Nicio activitate nouă</Text>
        ) : upcoming.slice(0, 3).map((a) => (
          <View key={a.id} style={styles.actRow}>
            <View style={styles.dateBadge}>
              <Text style={styles.dateDay}>{a.data.slice(8, 10)}</Text>
              <Text style={styles.dateMonth}>{a.data.slice(5, 7)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.actTitle}>{a.titlu}</Text>
              <Text style={styles.actMeta} numberOfLines={1}>{a.locatie} · {a.ora_inceput}-{a.ora_sfarsit}</Text>
            </View>
            <Pressable onPress={() => enroll(a.id)} style={styles.enrollBtn} testID={`enroll-${a.id}`}>
              <Ionicons name="add" size={14} color={theme.onDark} />
            </Pressable>
          </View>
        ))}
      </View>

      {/* MY ACTIVITIES */}
      <View style={styles.block}>
        <View style={styles.blockHead}>
          <Text style={styles.blockTitle}>Activitățile mele</Text>
          <Text style={styles.blockSub}>{mine.length} total</Text>
        </View>
        {mine.length === 0 ? (
          <Text style={styles.emptyIn}>Nu ești înscris încă</Text>
        ) : mine.slice(0, 5).map((a: any) => (
          <View key={a.id} style={styles.actRow}>
            <View style={styles.dateBadge}>
              <Text style={styles.dateDay}>{a.data.slice(8, 10)}</Text>
              <Text style={styles.dateMonth}>{a.data.slice(5, 7)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.actTitle}>{a.titlu}</Text>
              <Text style={styles.actMeta} numberOfLines={1}>{a.locatie}</Text>
            </View>
            <View style={styles.statusTag}>
              <Text style={styles.statusTagText}>{a.status}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function QualBadge({ active, label }: { active: boolean; label: string }) {
  return (
    <View style={[styles.qualBadge, active && styles.qualBadgeActive]}>
      <Ionicons name={active ? "checkmark-circle" : "close-circle-outline"} size={13} color={active ? theme.success : theme.inkLight} />
      <Text style={[styles.qualLbl, active && { color: theme.ink, fontWeight: "800" }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },

  hero: { borderRadius: radius.lg, borderWidth: 2, borderColor: theme.borderInk, overflow: "hidden", shadowColor: "#0B1220", shadowOffset: { width: 3, height: 4 }, shadowOpacity: 0.15, shadowRadius: 0, elevation: 4 },
  heroInner: { padding: spacing.md, gap: spacing.md },
  heroTop: { flexDirection: "row", gap: 10, alignItems: "center" },
  avatar: { width: 56, height: 56, borderRadius: radius.pill, backgroundColor: "rgba(255,255,255,0.9)", borderWidth: 2, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  avatarText: { color: theme.ink, fontWeight: "900", fontSize: 20 },
  heroName: { color: theme.onDark, fontSize: 18, fontWeight: "900", letterSpacing: -0.4 },
  heroSub: { color: theme.onDark, fontSize: 11, opacity: 0.85, marginTop: 2, fontWeight: "600" },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(255,255,255,0.9)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, alignSelf: "flex-start", marginTop: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.success },
  statusText: { color: theme.ink, fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
  statsRow: { flexDirection: "row", backgroundColor: "rgba(255,255,255,0.15)", borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" },
  statBox: { flex: 1, alignItems: "center" },
  statVal: { color: theme.onDark, fontSize: 22, fontWeight: "900", letterSpacing: -0.8 },
  statUnit: { fontSize: 12, fontWeight: "700" },
  statLbl: { color: theme.onDark, fontSize: 9, fontWeight: "700", opacity: 0.8, letterSpacing: 0.5, textTransform: "uppercase", marginTop: 2 },
  statDivider: { width: 1.5, backgroundColor: theme.onDark, opacity: 0.35 },

  block: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 2, borderColor: theme.borderInk, gap: spacing.sm },
  blockHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  blockTitle: { color: theme.ink, fontSize: 14, fontWeight: "800" },
  blockSub: { color: theme.inkDim, fontSize: 10, fontWeight: "600" },

  qualRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  qualBadge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: theme.bg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: theme.border },
  qualBadgeActive: { backgroundColor: "#D1FAE5", borderColor: theme.success },
  qualLbl: { color: theme.inkDim, fontSize: 11, fontWeight: "600" },

  actRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  dateBadge: { width: 42, height: 42, borderRadius: radius.sm, backgroundColor: theme.bg, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  dateDay: { color: theme.ink, fontSize: 14, fontWeight: "900", lineHeight: 16 },
  dateMonth: { color: theme.inkDim, fontSize: 9, fontWeight: "700" },
  actTitle: { color: theme.ink, fontSize: 13, fontWeight: "800" },
  actMeta: { color: theme.inkDim, fontSize: 10, marginTop: 2, fontWeight: "600" },
  enrollBtn: { width: 34, height: 34, borderRadius: radius.pill, backgroundColor: theme.ink, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: theme.borderInk },
  statusTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: theme.bgAlt, borderWidth: 1, borderColor: theme.border },
  statusTagText: { color: theme.inkDim, fontSize: 9, fontWeight: "800" },
  emptyIn: { color: theme.inkDim, fontSize: 12, textAlign: "center", paddingVertical: spacing.md, fontWeight: "600" },
});
