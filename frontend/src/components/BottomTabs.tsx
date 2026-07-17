import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, usePathname } from "expo-router";
import { theme, radius, spacing } from "../theme";

type NavItem = { label: string; path: string; icon: keyof typeof Ionicons.glyphMap };

const ADMIN_NAV: NavItem[] = [
  { label: "Panou", path: "/admin/dashboard", icon: "grid-outline" },
  { label: "Voluntari", path: "/admin/voluntari", icon: "people-outline" },
  { label: "Activități", path: "/admin/activitati", icon: "calendar-outline" },
  { label: "Ture", path: "/admin/aprobare-ture", icon: "checkmark-done-outline" },
  { label: "Arhivă", path: "/admin/arhiva", icon: "archive-outline" },
];
const VOL_NAV: NavItem[] = [
  { label: "Portal", path: "/portal/portal", icon: "person-circle-outline" },
  { label: "Înscriere", path: "/portal/inscrieri", icon: "add-circle-outline" },
  { label: "Scan", path: "/portal/scan", icon: "qr-code-outline" },
  { label: "Prezență", path: "/portal/prezenta", icon: "time-outline" },
];

export default function BottomTabs({ role }: { role: "admin" | "voluntar" }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const nav = role === "admin" ? ADMIN_NAV : VOL_NAV;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]} testID="bottom-tabs">
      <View style={styles.inner}>
        {nav.map((n) => {
          const active = pathname === n.path;
          const testId = `tab-${n.label.toLowerCase().replace(/\s/g, "-")}`;
          return (
            <Pressable
              key={n.path}
              onPress={() => router.push(n.path as any)}
              style={styles.tab}
              testID={testId}
            >
              <View style={[styles.iconPill, active && styles.iconPillActive]}>
                <Ionicons
                  name={n.icon}
                  size={20}
                  color={active ? theme.onDark : theme.ink}
                />
              </View>
              <Text style={[styles.label, active && styles.labelActive]}>{n.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: theme.surface,
    borderTopWidth: 2,
    borderTopColor: theme.borderInk,
    paddingTop: 6,
    paddingHorizontal: 6,
  },
  inner: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "flex-start",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 4,
    gap: 3,
  },
  iconPill: {
    width: 44,
    height: 28,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  iconPillActive: {
    backgroundColor: theme.ink,
  },
  label: {
    color: theme.inkDim,
    fontSize: 10,
    fontWeight: "600",
  },
  labelActive: {
    color: theme.ink,
    fontWeight: "800",
  },
});
