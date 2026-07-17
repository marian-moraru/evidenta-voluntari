import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator, TextInput, Linking } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { api } from "../../src/api/client";
import { loadSession } from "../../src/session";
import { theme, radius, spacing } from "../../src/theme";

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [user, setUser] = useState<any>(null);
  const [manualCode, setManualCode] = useState("");
  const [processing, setProcessing] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    (async () => setUser(await loadSession()))();
  }, []);

  const submitCode = async (activityId: string, code: string) => {
    if (!user) return;
    setProcessing(true);
    try {
      const res = await api.qrCheckin(activityId, user.id, code);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setResult({ ok: true, text: res.already ? "Deja marcat ca prezent" : "Check-in reușit!" });
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setResult({ ok: false, text: e.message || "Cod invalid" });
    } finally {
      setProcessing(false);
      setTimeout(() => { setScanned(false); setResult(null); lock.current = false; }, 2500);
    }
  };

  const onQR = ({ data }: { data: string }) => {
    if (lock.current || scanned) return;
    lock.current = true;
    setScanned(true);
    const parts = data.split(":");
    if (parts.length !== 3 || parts[0] !== "ISU") {
      setResult({ ok: false, text: "Cod QR necunoscut" });
      setTimeout(() => { setScanned(false); setResult(null); lock.current = false; }, 2000);
      return;
    }
    submitCode(parts[1], parts[2]);
  };

  const submitManual = async () => {
    if (!manualCode.trim() || !user) return;
    // Manual code is just 6 digits — need to find matching activity
    // Use lightweight approach: try all activities, find one with matching code
    setProcessing(true);
    try {
      const acts = await api.listActivities();
      const target = acts.find((a: any) => a.checkin_code === manualCode.trim());
      if (!target) {
        setResult({ ok: false, text: "Cod inexistent" });
        setProcessing(false);
        return;
      }
      const res = await api.qrCheckin(target.id, user.id, manualCode.trim());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setResult({ ok: true, text: res.already ? "Deja marcat" : `Check-in reușit la ${target.titlu}!` });
      setManualCode("");
    } catch (e: any) {
      setResult({ ok: false, text: e.message || "Eroare" });
    } finally { setProcessing(false); }
  };

  if (!permission) {
    return <View style={styles.centered}><ActivityIndicator color={theme.brand} /></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permWrap} testID="scan-permission">
        <View style={styles.permIcon}>
          <Ionicons name="camera-outline" size={48} color={theme.brand} />
        </View>
        <Text style={styles.permTitle}>Acces cameră</Text>
        <Text style={styles.permBody}>
          Pentru a scana codul QR de check-in la activitate, aplicația are nevoie de acces la cameră.
        </Text>
        {permission.canAskAgain ? (
          <Pressable onPress={requestPermission} style={styles.permBtn} testID="request-perm-btn">
            <Text style={styles.permBtnText}>Permite acces</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => Linking.openSettings()} style={styles.permBtn} testID="open-settings-btn">
            <Text style={styles.permBtnText}>Deschide Setări</Text>
          </Pressable>
        )}
        <View style={styles.manualBox}>
          <Text style={styles.manualLbl}>Sau introduceți codul manual</Text>
          <View style={styles.manualRow}>
            <TextInput
              value={manualCode}
              onChangeText={setManualCode}
              placeholder="6 cifre"
              placeholderTextColor={theme.inkLight}
              keyboardType="numeric"
              maxLength={6}
              style={styles.manualInput}
              testID="manual-code-input"
            />
            <Pressable onPress={submitManual} disabled={processing || manualCode.length !== 6} style={[styles.submitBtn, (processing || manualCode.length !== 6) && { opacity: 0.5 }]}>
              {processing ? <ActivityIndicator color={theme.onDark} /> : <Text style={styles.submitBtnText}>OK</Text>}
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap} testID="scan-screen">
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        onBarcodeScanned={scanned ? undefined : onQR}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      />
      <View style={styles.overlay}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={theme.onDark} />
          </Pressable>
          <Text style={styles.topTitle}>Scanează QR</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.frameWrap}>
          <View style={styles.frame}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
        </View>

        <View style={styles.bottom}>
          <Text style={styles.hint}>Îndreptă camera spre codul QR afișat de admin</Text>
          <View style={styles.manualBoxLive}>
            <Text style={styles.manualLblLive}>Sau introduceți codul manual</Text>
            <View style={styles.manualRow}>
              <TextInput
                value={manualCode}
                onChangeText={setManualCode}
                placeholder="6 cifre"
                placeholderTextColor={theme.inkLight}
                keyboardType="numeric"
                maxLength={6}
                style={styles.manualInput}
                testID="manual-code-input-live"
              />
              <Pressable onPress={submitManual} disabled={processing || manualCode.length !== 6} style={[styles.submitBtn, (processing || manualCode.length !== 6) && { opacity: 0.5 }]}>
                {processing ? <ActivityIndicator color={theme.onDark} /> : <Text style={styles.submitBtnText}>OK</Text>}
              </Pressable>
            </View>
          </View>
        </View>

        {result && (
          <View style={styles.resultOverlay}>
            <View style={[styles.resultCard, { borderColor: result.ok ? theme.success : theme.brand }]}>
              <Ionicons name={result.ok ? "checkmark-circle" : "close-circle"} size={48} color={result.ok ? theme.success : theme.brand} />
              <Text style={styles.resultText}>{result.text}</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#000" },
  centered: { flex: 1, backgroundColor: theme.bg, justifyContent: "center", alignItems: "center" },

  permWrap: { flex: 1, backgroundColor: theme.bg, padding: spacing.xl, alignItems: "center", justifyContent: "center", gap: spacing.md },
  permIcon: { width: 90, height: 90, borderRadius: radius.lg, backgroundColor: theme.surface, borderWidth: 2, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  permTitle: { color: theme.ink, fontSize: 22, fontWeight: "900", letterSpacing: -0.5 },
  permBody: { color: theme.inkDim, fontSize: 13, textAlign: "center", lineHeight: 20, paddingHorizontal: spacing.md, fontWeight: "600" },
  permBtn: { backgroundColor: theme.ink, paddingHorizontal: spacing.xl, height: 46, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: theme.borderInk, marginTop: 4 },
  permBtnText: { color: theme.onDark, fontWeight: "800", fontSize: 13 },
  manualBox: { marginTop: spacing.xl, width: "100%", padding: spacing.md, backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 2, borderColor: theme.borderInk, gap: 8 },
  manualLbl: { color: theme.inkDim, fontSize: 11, fontWeight: "700", textAlign: "center", letterSpacing: 0.5, textTransform: "uppercase" },
  manualRow: { flexDirection: "row", gap: 8 },
  manualInput: { flex: 1, backgroundColor: theme.bg, borderRadius: radius.sm, paddingHorizontal: spacing.md, height: 44, color: theme.ink, fontSize: 15, fontWeight: "700", borderWidth: 1.5, borderColor: theme.borderInk, letterSpacing: 4, textAlign: "center" },
  submitBtn: { width: 60, height: 44, borderRadius: radius.sm, backgroundColor: theme.ink, alignItems: "center", justifyContent: "center" },
  submitBtnText: { color: theme.onDark, fontWeight: "900" },

  overlay: { flex: 1, justifyContent: "space-between" },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: spacing.lg, paddingTop: 60 },
  backBtn: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  topTitle: { color: theme.onDark, fontSize: 16, fontWeight: "800" },

  frameWrap: { alignItems: "center", justifyContent: "center", flex: 1 },
  frame: { width: 240, height: 240, position: "relative" },
  corner: { position: "absolute", width: 32, height: 32, borderColor: theme.onDark, borderWidth: 4 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },

  bottom: { padding: spacing.lg, paddingBottom: 40, gap: spacing.md, backgroundColor: "rgba(0,0,0,0.35)" },
  hint: { color: theme.onDark, fontSize: 13, textAlign: "center", fontWeight: "600" },
  manualBoxLive: { padding: spacing.md, backgroundColor: theme.bg, borderRadius: radius.md, borderWidth: 2, borderColor: theme.onDark, gap: 8 },
  manualLblLive: { color: theme.inkDim, fontSize: 10, fontWeight: "700", textAlign: "center", letterSpacing: 0.5, textTransform: "uppercase" },

  resultOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(11,18,32,0.7)" },
  resultCard: { padding: spacing.xl, backgroundColor: theme.bg, borderRadius: radius.lg, borderWidth: 3, alignItems: "center", gap: 12, minWidth: 260 },
  resultText: { color: theme.ink, fontSize: 14, fontWeight: "800", textAlign: "center" },
});
