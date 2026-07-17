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
    if (pin.length === 4 && !loading) {
      submit(pin);
    }
  }, [pin]);

  const submit = async (code: string) => {
    setLoading(true);
    setError("");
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
    } finally {
      setLoading(false);
    }
  };

  const press = (k: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (k === "del") {
      setPin((p) => p.slice(0, -1));
      setError("");
      return;
    }
    if (pin.length < 4) {
      setPin((p) => p + k);
      setError("");
    }
  };

  const keys = ["1","2","3","4","5","6","7","8","9","","0","del"];

  return (
    <SafeAreaView style={styles.safe} testID="pin-login-screen">
      <LinearGradient
        colors={[theme.bg, "#0e1428", theme.bg]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.logoWrap}>
            <LinearGradient
              colors={[theme.brand + "40", theme.danger + "30"]}
              style={styles.logoBg}
            >
              <Ionicons name="shield-checkmark" size={44} color={theme.brand} />
            </LinearGradient>
          </View>
          <Text style={styles.title}>Evidența Voluntari</Text>
          <Text style={styles.subtitle}>ISU Cpt. Puica Nicolae Argeș</Text>
        </View>

        <Animated.View style={[styles.dots, { transform: [{ translateX: shake }] }]}>
          {[0, 1, 2, 3].map((i) => {
            const filled = pin.length > i;
            return (
              <View
                key={i}
                testID={`pin-dot-${i}`}
                style={[
                  styles.dot,
                  filled && styles.dotFilled,
                  error && styles.dotError,
                ]}
              />
            );
          })}
        </Animated.View>

        {error ? <Text style={styles.errText} testID="pin-error">{error}</Text> : <Text style={styles.hint}>Introduceți codul PIN</Text>}

        <View style={styles.keypad} testID="pin-keypad">
          {keys.map((k, idx) => {
            if (k === "") return <View key={idx} style={styles.key} />;
            if (k === "del") {
              return (
                <Pressable
                  key={idx}
                  onPress={() => press("del")}
                  style={({ pressed }) => [styles.key, styles.keyGhost, pressed && { opacity: 0.6 }]}
                  testID="pin-key-delete"
                >
                  <Ionicons name="backspace-outline" size={26} color={theme.textDim} />
                </Pressable>
              );
            }
            return (
              <Pressable
                key={idx}
                onPress={() => press(k)}
                style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
                testID={`pin-key-${k}`}
              >
                <Text style={styles.keyText}>{k}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  container: { flex: 1, padding: spacing.xl, alignItems: "center", justifyContent: "space-between" },
  header: { alignItems: "center", marginTop: spacing.xl },
  logoWrap: { marginBottom: spacing.lg },
  logoBg: {
    width: 88, height: 88, borderRadius: radius.lg,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: theme.borderStrong,
  },
  title: { color: theme.text, fontSize: 24, fontWeight: "700", letterSpacing: 0.3 },
  subtitle: { color: theme.textDim, fontSize: 12, marginTop: 4 },
  dots: { flexDirection: "row", gap: 18, marginVertical: spacing.md },
  dot: {
    width: 16, height: 16, borderRadius: radius.pill,
    backgroundColor: theme.surface, borderWidth: 1.5, borderColor: theme.borderStrong,
  },
  dotFilled: { backgroundColor: theme.brand, borderColor: theme.brand },
  dotError: { backgroundColor: theme.danger, borderColor: theme.danger },
  errText: { color: theme.danger, fontSize: 13, marginBottom: spacing.md, height: 18 },
  hint: { color: theme.textDim, fontSize: 12, marginBottom: spacing.md, height: 18 },
  keypad: {
    flexDirection: "row", flexWrap: "wrap", justifyContent: "center",
    gap: spacing.md, width: 280, marginBottom: spacing.xl,
  },
  key: {
    width: 78, height: 78, borderRadius: radius.pill,
    backgroundColor: theme.surface, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: theme.border,
  },
  keyGhost: { backgroundColor: "transparent", borderColor: "transparent" },
  keyPressed: { backgroundColor: theme.brand + "22", borderColor: theme.brand },
  keyText: { color: theme.text, fontSize: 28, fontWeight: "600" },
});
