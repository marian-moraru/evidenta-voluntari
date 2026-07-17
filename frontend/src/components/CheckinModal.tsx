import React, { useEffect, useState } from "react";
import { View, Text, Modal, StyleSheet, Pressable, ScrollView, ActivityIndicator, Share, Platform } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../api/client";
import { theme, radius, spacing } from "../theme";

interface Props {
  open: boolean;
  onClose: () => void;
  activity: any | null;
}

export default function CheckinModal({ open, onClose, activity }: Props) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"qr" | "manual">("qr");

  const load = async () => {
    if (!activity) return;
    setLoading(true);
    try { setItems(await api.listCheckins(activity.id)); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (open) load(); }, [open, activity?.id]);

  const toggleManual = async (vid: string) => {
    if (!activity) return;
    try {
      await api.manualCheckin(activity.id, vid);
      await load();
    } catch (e: any) { console.warn(e.message); }
  };

  if (!activity) return null;
  const qrPayload = `ISU:${activity.id}:${activity.checkin_code}`;
  const checkedCount = items.filter((i) => i.enrollment.checked_in).length;

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.bg}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom }]}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Check-in</Text>
              <Text style={styles.subtitle} numberOfLines={1}>{activity.titlu}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}><Ionicons name="close" size={18} color={theme.ink} /></Pressable>
          </View>

          <View style={styles.tabs}>
            <Pressable onPress={() => setTab("qr")} style={[styles.tab, tab === "qr" && styles.tabActive]}>
              <Ionicons name="qr-code-outline" size={14} color={tab === "qr" ? theme.onDark : theme.ink} />
              <Text style={[styles.tabText, tab === "qr" && styles.tabTextActive]}>QR Code</Text>
            </Pressable>
            <Pressable onPress={() => setTab("manual")} style={[styles.tab, tab === "manual" && styles.tabActive]}>
              <Ionicons name="list-outline" size={14} color={tab === "manual" ? theme.onDark : theme.ink} />
              <Text style={[styles.tabText, tab === "manual" && styles.tabTextActive]}>Manual ({checkedCount}/{items.length})</Text>
            </Pressable>
          </View>

          {tab === "qr" ? (
            <ScrollView contentContainerStyle={styles.qrBody}>
              <Text style={styles.qrInstr}>Voluntarii scanează codul de mai jos din aplicație pentru check-in</Text>
              <View style={styles.qrFrame}>
                <QRCode value={qrPayload} size={220} backgroundColor={theme.surface} color={theme.ink} />
              </View>
              <View style={styles.codeBox}>
                <Text style={styles.codeLbl}>COD MANUAL</Text>
                <Text style={styles.codeVal}>{activity.checkin_code}</Text>
                <Text style={styles.codeHint}>Cod backup dacă QR nu funcționează</Text>
              </View>
              <Text style={styles.qrMeta}>{activity.data} · {activity.locatie}</Text>
            </ScrollView>
          ) : (
            <ScrollView contentContainerStyle={styles.manualBody}>
              {loading ? (
                <ActivityIndicator color={theme.brand} style={{ marginTop: 30 }} />
              ) : items.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="people-outline" size={36} color={theme.inkLight} />
                  <Text style={styles.emptyText}>Niciun voluntar înscris</Text>
                </View>
              ) : items.map((it) => {
                const v = it.volunteer;
                const on = it.enrollment.checked_in;
                const method = it.enrollment.checkin_method;
                return (
                  <Pressable key={v.id} onPress={() => toggleManual(v.id)} style={[styles.volRow, on && styles.volRowOn]} testID={`manual-checkin-${v.id}`}>
                    <View style={[styles.checkBox, on && styles.checkBoxOn]}>
                      {on && <Ionicons name="checkmark" size={14} color={theme.onDark} />}
                    </View>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{(v.prenume?.[0]||"").toUpperCase()}{(v.nume?.[0]||"").toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.volName}>{v.prenume} {v.nume}</Text>
                      <Text style={styles.volSub}>{v.subunitate}</Text>
                    </View>
                    {on && method === "qr" && (
                      <View style={styles.qrTag}><Ionicons name="qr-code" size={10} color={theme.info} /><Text style={styles.qrTagText}>QR</Text></View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: "rgba(11,18,32,0.55)", justifyContent: "flex-end" },
  sheet: { backgroundColor: theme.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: "92%", borderTopWidth: 2, borderColor: theme.borderInk },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.inkLight, alignSelf: "center", marginTop: 10 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.border, gap: 10 },
  title: { color: theme.ink, fontSize: 18, fontWeight: "900", letterSpacing: -0.4 },
  subtitle: { color: theme.inkDim, fontSize: 11, marginTop: 2, fontWeight: "600" },
  closeBtn: { width: 30, height: 30, borderRadius: radius.sm, backgroundColor: theme.bgAlt, alignItems: "center", justifyContent: "center" },

  tabs: { flexDirection: "row", padding: spacing.md, gap: 6 },
  tab: { flex: 1, height: 38, borderRadius: radius.pill, backgroundColor: theme.surface, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6 },
  tabActive: { backgroundColor: theme.ink },
  tabText: { color: theme.ink, fontSize: 12, fontWeight: "800" },
  tabTextActive: { color: theme.onDark },

  qrBody: { alignItems: "center", padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  qrInstr: { color: theme.inkDim, fontSize: 12, textAlign: "center", fontWeight: "600" },
  qrFrame: { padding: spacing.lg, backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 2, borderColor: theme.borderInk },
  codeBox: { alignItems: "center", padding: spacing.md, backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 2, borderColor: theme.borderInk, minWidth: 200 },
  codeLbl: { color: theme.inkDim, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  codeVal: { color: theme.ink, fontSize: 32, fontWeight: "900", letterSpacing: 6, marginVertical: 4 },
  codeHint: { color: theme.inkLight, fontSize: 10, fontWeight: "600" },
  qrMeta: { color: theme.inkDim, fontSize: 11, fontWeight: "700" },

  manualBody: { padding: spacing.md, gap: 8, paddingBottom: spacing.xl },
  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 6 },
  emptyText: { color: theme.inkDim, fontSize: 12, fontWeight: "600" },
  volRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: spacing.md, backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1.5, borderColor: theme.border },
  volRowOn: { backgroundColor: "#F0FDF4", borderColor: theme.success },
  checkBox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center", backgroundColor: theme.surface },
  checkBoxOn: { backgroundColor: theme.success, borderColor: theme.success },
  avatar: { width: 34, height: 34, borderRadius: radius.pill, backgroundColor: theme.bgAlt, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  avatarText: { color: theme.ink, fontWeight: "900", fontSize: 11 },
  volName: { color: theme.ink, fontSize: 13, fontWeight: "800" },
  volSub: { color: theme.inkDim, fontSize: 10, marginTop: 2, fontWeight: "600" },
  qrTag: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: theme.info + "18" },
  qrTagText: { color: theme.info, fontSize: 9, fontWeight: "800" },
});
