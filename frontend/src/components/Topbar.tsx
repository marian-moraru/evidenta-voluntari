import React from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, usePathname } from "expo-router";
import { theme, radius, spacing } from "../theme";
import { clearSession } from "../session";

type NavItem = { label: string; path: string; icon: keyof typeof Ionicons.glyphMap };

interface TopbarProps {
  role: "admin" | "voluntar";
}

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", path: "/admin/dashboard", icon: "grid-outline" },
  { label: "Voluntari", path: "/admin/voluntari", icon: "people-outline" },
  { label: "Activități", path: "/admin/activitati", icon: "calendar-outline" },
  { label: "Aprobare Ture", path: "/admin/aprobare-ture", icon: "checkmark-circle-outline" },
  { label: "Arhivă", path: "/admin/arhiva", icon: "archive-outline" },
];

const VOL_NAV: NavItem[] = [
  { label: "Portalul Meu", path: "/portal/portal", icon: "person-circle-outline" },
  { label: "Înscrieri Ture", path: "/portal/inscrieri", icon: "add-circle-outline" },
  { label: "Prezență", path: "/portal/prezenta", icon: "time-outline" },
];

export default function Topbar({ role }: TopbarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const nav = role === "admin" ? ADMIN_NAV : VOL_NAV;

  const handleLogout = async () => {
    await clearSession();
    router.replace("/");
  };

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 6 }]} testID="topbar">
      <View style={styles.headerRow}>
        <View style={styles.logoRow}>
          <View style={styles.logoIcon}>
            <Ionicons name="shield-checkmark" size={20} color={theme.brand} />
          </View>
          <View>
            <Text style={styles.logoText}>Evidența</Text>
            <Text style={styles.logoSub}>Voluntari</Text>
          </View>
        </View>
        <Pressable
          onPress={handleLogout}
          testID="logout-btn"
          style={({ pressed }) => [styles.logoutBtn, pressed && { backgroundColor: theme.danger }]}
        >
          <Ionicons name="log-out-outline" size={20} color="#fff" />
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
      >
        {nav.map((n) => {
          const active = pathname === n.path;
          return (
            <Pressable
              key={n.path}
              onPress={() => router.push(n.path as any)}
              testID={`nav-${n.label.toLowerCase().replace(/\s/g, "-")}`}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Ionicons name={n.icon} size={14} color={active ? "#fff" : theme.textDim} />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{n.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: "rgba(10,15,30,0.92)",
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    zIndex: 50,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoIcon: {
    width: 36, height: 36, borderRadius: radius.md,
    backgroundColor: theme.surface, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: theme.borderStrong,
  },
  logoText: { color: theme.text, fontSize: 15, fontWeight: "700", letterSpacing: 0.3 },
  logoSub: { color: theme.textDim, fontSize: 11, letterSpacing: 0.5 },
  logoutBtn: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: theme.surface, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: theme.borderStrong,
  },
  tabsRow: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, height: 36, borderRadius: radius.pill,
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border,
    flexShrink: 0,
  },
  chipActive: { backgroundColor: theme.brand, borderColor: theme.brand },
  chipText: { color: theme.textDim, fontSize: 12.5, fontWeight: "600" },
  chipTextActive: { color: "#fff" },
});
