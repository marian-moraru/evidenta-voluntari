import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, Animated } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../src/api/client";
import { saveSession, loadSession } from "../src/session";
import { theme, radius, spacing } from "../src/theme";

export default function LoginPin() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      const s = await loadSession();
      if (s?.rol === "admin") router.replace("/admin/dashboard");
      else if (s?.rol === "voluntar") router.replace("/portal/portal");
    })();
  }, []);

  useEffect(() => {
    if (pin.length === 4 && !loading) submit(pin);
  }, [pin]);

  const submit = async (code: string) => {
    setLoading(true); setError("");
    try {
      const user = await api.login(code);
      await saveSession(user);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (user.rol === "admin") router.replace("/admin/dashboard");
      else router.replace("/portal/portal");
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(e.message || "PIN invalid");
      Animated.sequence([
        Animated.timing(shake, { toValue: 10, duration: 60, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -10, duration: 60, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 8, duration: 60, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start();
      setTimeout(() => setPin(""), 400);
    } finally { setLoading(false); }
  };

  const press = (k: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (k === "del") { setPin((p) => p.slice(0, -1)); setError(""); return; }
    if (pin.length < 4) { setPin((p) => p + k); setError(""); }
  };

  const keys = ["1","2","3","4","5","6","7","8","9","","0","del"];

  return (
    <SafeAreaView style={styles.safe} testID="pin-login-screen">
      <View style={styles.container}>
        {/* Hero aurora card with logo */}
        <View style={styles.heroWrap}>
          <View style={styles.heroCard}>
            <LinearGradient
              colors={[theme.auroraA, theme.auroraB, theme.auroraC]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.heroInner}>
              <View style={styles.shield}>
                <Ionicons name="shield" size={30} color={theme.ink} />
              </View>
              <Text style={styles.heroKicker}>ISU CPT. PUICA NICOLAE</Text>
              <Text style={styles.heroTitle}>Evidența{"\n"}Voluntari</Text>
              <Text style={styles.heroTag}>ARGEȘ · 2026</Text>
            </View>
          </View>
        </View>

        {/* PIN dots */}
        <Animated.View style={[styles.dots, { transform: [{ translateX: shake }] }]}>
          {[0, 1, 2, 3].map((i) => {
            const filled = pin.length > i;
            return (
              <View
                key={i}
                testID={`pin-dot-${i}`}
                style={[styles.dot, filled && styles.dotFilled, error && styles.dotError]}
              />
            );
          })}
        </Animated.View>
        {error ? <Text style={styles.errText} testID="pin-error">{error}</Text> : <Text style={styles.hint}>Introduceți codul PIN</Text>}

        {/* Keypad */}
        <View style={styles.keypad} testID="pin-keypad">
          {keys.map((k, idx) => {
            if (k === "") return <View key={idx} style={styles.keySpace} />;
            if (k === "del") {
              return (
                <Pressable key={idx} onPress={() => press("del")} style={({ pressed }) => [styles.key, styles.keyDel, pressed && { backgroundColor: theme.bgAlt }]} testID="pin-key-delete">
                  <Ionicons name="backspace-outline" size={22} color={theme.ink} />
                </Pressable>
              );
            }
            return (
              <Pressable key={idx} onPress={() => press(k)} style={({ pressed }) => [styles.key, pressed && styles.keyPressed]} testID={`pin-key-${k}`}>
                <Text style={styles.keyText}>{k}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.footer}>Autentificare securizată prin PIN unic</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  container: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.lg, alignItems: "center" },

  heroWrap: { width: "100%", marginBottom: spacing.md },
  heroCard: {
    borderRadius: radius.lg,
    borderWidth: 2, borderColor: theme.borderInk,
    overflow: "hidden",
    shadowColor: "#0B1220", shadowOffset: { width: 4, height: 5 },
    shadowOpacity: 0.15, shadowRadius: 0, elevation: 6,
  },
  heroInner: { padding: spacing.lg, gap: 4 },
  shield: {
    width: 46, height: 46, borderRadius: radius.sm,
    backgroundColor: "rgba(255,255,255,0.85)", borderWidth: 2, borderColor: theme.borderInk,
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  heroKicker: { color: "rgba(255,255,255,0.85)", fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  heroTitle: { color: theme.onDark, fontSize: 34, fontWeight: "900", lineHeight: 36, letterSpacing: -1.2 },
  heroTag: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontWeight: "700", letterSpacing: 2, marginTop: 4 },

  dots: { flexDirection: "row", gap: 14, marginTop: spacing.md, marginBottom: spacing.sm },
  dot: { width: 14, height: 14, borderRadius: radius.pill, backgroundColor: "transparent", borderWidth: 2, borderColor: theme.borderInk },
  dotFilled: { backgroundColor: theme.ink, borderColor: theme.ink },
  dotError: { backgroundColor: theme.danger, borderColor: theme.danger },
  errText: { color: theme.danger, fontSize: 12, height: 16, fontWeight: "700" },
  hint: { color: theme.inkDim, fontSize: 12, height: 16 },

  keypad: {
    flexDirection: "row", flexWrap: "wrap", justifyContent: "center",
    gap: 10, width: 260, marginTop: spacing.md,
  },
  key: {
    width: 76, height: 66, borderRadius: radius.md,
    backgroundColor: theme.surface, alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: theme.borderInk,
    shadowColor: "#0B1220", shadowOffset: { width: 2, height: 3 },
    shadowOpacity: 0.1, shadowRadius: 0, elevation: 2,
  },
  keyDel: { backgroundColor: theme.bgAlt },
  keySpace: { width: 76, height: 66 },
  keyPressed: { backgroundColor: theme.ink, transform: [{ translateX: 2 }, { translateY: 3 }] },
  keyText: { color: theme.ink, fontSize: 26, fontWeight: "800" },

  footer: { color: theme.inkLight, fontSize: 10, marginTop: spacing.md, letterSpacing: 0.5 },
});
