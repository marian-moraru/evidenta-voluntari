import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { theme, radius, spacing } from "../theme";
import { clearSession } from "../session";
import { NotificationBell } from "./NotificationBell";

interface Props {
  greeting?: string;
  subtitle?: string;
}

export default function TopHeader({ greeting = "Evidența Voluntari", subtitle }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const onLogout = async () => {
    await clearSession();
    router.replace("/");
  };

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 6 }]} testID="top-header">
      <View style={styles.row}>
        <View style={styles.logoWrap}>
          <View style={styles.logoBox}>
            <Ionicons name="shield" size={16} color={theme.brand} />
          </View>
          <View>
            <Text style={styles.title} numberOfLines={1}>{greeting}</Text>
            {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
          </View>
        </View>
        <View style={styles.actions}>
          <NotificationBell />
          <Pressable
            onPress={onLogout}
            testID="logout-btn"
            style={({ pressed }) => [styles.logoutBtn, pressed && { backgroundColor: theme.brand, borderColor: theme.brand }]}
          >
            <Ionicons name="log-out-outline" size={18} color={theme.ink} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: theme.bg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  logoWrap: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  logoBox: {
    width: 34, height: 34, borderRadius: radius.sm,
    backgroundColor: theme.surface, borderWidth: 2, borderColor: theme.borderInk,
    alignItems: "center", justifyContent: "center",
  },
  title: { color: theme.ink, fontSize: 15, fontWeight: "800", letterSpacing: -0.2 },
  subtitle: { color: theme.inkDim, fontSize: 11, marginTop: 1 },
  actions: { flexDirection: "row", gap: 8, alignItems: "center" },
  logoutBtn: {
    width: 40, height: 40, borderRadius: radius.sm,
    backgroundColor: theme.surface, borderWidth: 2, borderColor: theme.borderInk,
    alignItems: "center", justifyContent: "center",
  },
});
