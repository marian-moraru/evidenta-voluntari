import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, Pressable, StyleSheet, Modal, ScrollView, ActivityIndicator, TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../api/client";
import { loadSession } from "../session";
import { theme, radius, spacing } from "../theme";

export function NotificationBell() {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  const refresh = useCallback(async () => {
    const s = await loadSession();
    if (!s) return;
    setUser(s);
    try {
      const c = await api.unreadCount(s.id);
      setCount(c.count || 0);
    } catch {}
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 15000);
    return () => clearInterval(t);
  }, [refresh]);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        testID="notif-bell"
        style={({ pressed }) => [styles.bellBtn, pressed && { backgroundColor: theme.bgAlt }]}
      >
        <Ionicons name="notifications-outline" size={18} color={theme.ink} />
        {count > 0 && (
          <View style={styles.badge} testID="notif-badge">
            <Text style={styles.badgeText}>{count > 9 ? "9+" : count}</Text>
          </View>
        )}
      </Pressable>
      <NotificationSheet open={open} onClose={() => { setOpen(false); refresh(); }} user={user} />
    </>
  );
}

function NotificationSheet({ open, onClose, user }: { open: boolean; onClose: () => void; user: any }) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<"all" | "anunt">("all");
  const [items, setItems] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState("normal");
  const [posting, setPosting] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [n, a] = await Promise.all([api.notifications(user.id), api.listAnnouncements()]);
      setItems(n);
      setAnnouncements(a);
    } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { if (open) load(); }, [open, load]);

  const markAll = async () => {
    if (!user) return;
    await api.markAllRead(user.id);
    await load();
  };

  const tap = async (n: any) => {
    if (!n.read) {
      await api.markRead(n.id);
      await load();
    }
  };

  const post = async () => {
    if (!title.trim() || !body.trim()) return;
    setPosting(true);
    try {
      await api.createAnnouncement({ title: title.trim(), body: body.trim(), priority, created_by: user.id });
      setTitle(""); setBody(""); setPriority("normal"); setShowComposer(false);
      await load();
    } catch (e: any) { console.warn(e.message); }
    finally { setPosting(false); }
  };

  const delAnn = async (aid: string) => {
    await api.deleteAnnouncement(aid, user.id);
    await load();
  };

  const notifIcon = (t: string) => {
    if (t === "announcement") return { icon: "megaphone", color: theme.brand };
    if (t === "shift_confirmed") return { icon: "checkmark-circle", color: theme.success };
    if (t === "shift_rejected") return { icon: "close-circle", color: theme.brand };
    if (t === "activity_new") return { icon: "calendar", color: theme.info };
    return { icon: "notifications", color: theme.inkDim };
  };

  const isAdmin = user?.rol === "admin";

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.bg}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom }]}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <Text style={styles.title}>Notificări</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {tab === "all" && (
                <Pressable onPress={markAll} style={styles.headBtn}>
                  <Ionicons name="checkmark-done" size={13} color={theme.ink} />
                  <Text style={styles.headBtnText}>Marchează</Text>
                </Pressable>
              )}
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={18} color={theme.ink} />
              </Pressable>
            </View>
          </View>

          <View style={styles.tabs}>
            <Pressable onPress={() => setTab("all")} style={[styles.tab, tab === "all" && styles.tabActive]} testID="tab-all">
              <Text style={[styles.tabText, tab === "all" && styles.tabTextActive]}>Toate ({items.length})</Text>
            </Pressable>
            <Pressable onPress={() => setTab("anunt")} style={[styles.tab, tab === "anunt" && styles.tabActive]} testID="tab-anunturi">
              <Text style={[styles.tabText, tab === "anunt" && styles.tabTextActive]}>Anunțuri ({announcements.length})</Text>
            </Pressable>
          </View>

          {isAdmin && tab === "anunt" && !showComposer && (
            <Pressable onPress={() => setShowComposer(true)} style={styles.postBtn} testID="post-announcement-btn">
              <Ionicons name="add" size={16} color={theme.onDark} />
              <Text style={styles.postBtnText}>Postează anunț nou</Text>
            </Pressable>
          )}

          {isAdmin && tab === "anunt" && showComposer && (
            <View style={styles.composer}>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Titlu anunț"
                placeholderTextColor={theme.inkLight}
                style={styles.composerTitle}
                testID="ann-title"
              />
              <TextInput
                value={body}
                onChangeText={setBody}
                placeholder="Conținut..."
                placeholderTextColor={theme.inkLight}
                style={styles.composerBody}
                multiline
                numberOfLines={3}
                testID="ann-body"
              />
              <View style={styles.priorityRow}>
                {[{ k: "normal", label: "Normal" }, { k: "important", label: "Important" }].map((p) => (
                  <Pressable key={p.k} onPress={() => setPriority(p.k)} style={[styles.prChip, priority === p.k && (p.k === "important" ? styles.prChipDanger : styles.prChipActive)]}>
                    <Text style={[styles.prChipText, priority === p.k && { color: theme.onDark }]}>{p.label}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Pressable onPress={() => { setShowComposer(false); setTitle(""); setBody(""); }} style={styles.cancelBtn}>
                  <Text style={styles.cancelText}>Anulează</Text>
                </Pressable>
                <Pressable onPress={post} disabled={posting} style={styles.saveBtn} testID="submit-announcement">
                  {posting ? <ActivityIndicator color={theme.onDark} /> : <Text style={styles.saveText}>Publică</Text>}
                </Pressable>
              </View>
            </View>
          )}

          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollBody}>
            {loading ? (
              <ActivityIndicator color={theme.brand} style={{ marginTop: 30 }} />
            ) : tab === "all" ? (
              items.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="notifications-off-outline" size={36} color={theme.inkLight} />
                  <Text style={styles.emptyText}>Nicio notificare</Text>
                </View>
              ) : items.map((n) => {
                const meta = notifIcon(n.type);
                return (
                  <Pressable key={n.id} onPress={() => tap(n)} style={[styles.notifRow, !n.read && styles.notifRowUnread]}>
                    <View style={[styles.notifIcon, { backgroundColor: meta.color + "18" }]}>
                      <Ionicons name={meta.icon as any} size={16} color={meta.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.notifTitle, !n.read && { fontWeight: "900" }]}>{n.title}</Text>
                      {n.body ? <Text style={styles.notifBody}>{n.body}</Text> : null}
                      <Text style={styles.notifTime}>{new Date(n.created_at).toLocaleString("ro-RO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</Text>
                    </View>
                    {!n.read && <View style={styles.unreadDot} />}
                  </Pressable>
                );
              })
            ) : (
              announcements.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="megaphone-outline" size={36} color={theme.inkLight} />
                  <Text style={styles.emptyText}>Niciun anunț postat</Text>
                </View>
              ) : announcements.map((a) => (
                <View key={a.id} style={[styles.annCard, a.priority === "important" && styles.annCardImportant]}>
                  <View style={styles.annHead}>
                    {a.priority === "important" && (
                      <View style={styles.importantBadge}>
                        <Ionicons name="alert-circle" size={11} color={theme.onDark} />
                        <Text style={styles.importantText}>IMPORTANT</Text>
                      </View>
                    )}
                    <Text style={styles.annTitle}>{a.title}</Text>
                    {isAdmin && (
                      <Pressable onPress={() => delAnn(a.id)} testID={`del-ann-${a.id}`} hitSlop={8}>
                        <Ionicons name="trash-outline" size={15} color={theme.brand} />
                      </Pressable>
                    )}
                  </View>
                  <Text style={styles.annBody}>{a.body}</Text>
                  <Text style={styles.annTime}>{new Date(a.created_at).toLocaleString("ro-RO", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</Text>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bellBtn: {
    width: 40, height: 40, borderRadius: radius.sm,
    backgroundColor: theme.surface, borderWidth: 2, borderColor: theme.borderInk,
    alignItems: "center", justifyContent: "center",
  },
  badge: {
    position: "absolute", top: -4, right: -4, minWidth: 18, height: 18,
    borderRadius: 9, backgroundColor: theme.brand, alignItems: "center", justifyContent: "center",
    paddingHorizontal: 4, borderWidth: 1.5, borderColor: theme.bg,
  },
  badgeText: { color: theme.onDark, fontSize: 9, fontWeight: "900" },

  bg: { flex: 1, backgroundColor: "rgba(11,18,32,0.55)", justifyContent: "flex-end" },
  sheet: { backgroundColor: theme.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: "88%", borderTopWidth: 2, borderColor: theme.borderInk },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.inkLight, alignSelf: "center", marginTop: 10 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.border },
  title: { color: theme.ink, fontSize: 18, fontWeight: "900", letterSpacing: -0.4 },
  headBtn: { flexDirection: "row", gap: 4, alignItems: "center", paddingHorizontal: 10, height: 30, borderRadius: radius.pill, borderWidth: 1.5, borderColor: theme.borderInk, backgroundColor: theme.surface },
  headBtnText: { color: theme.ink, fontSize: 11, fontWeight: "800" },
  closeBtn: { width: 30, height: 30, borderRadius: radius.sm, backgroundColor: theme.bgAlt, alignItems: "center", justifyContent: "center" },

  tabs: { flexDirection: "row", padding: spacing.md, gap: 6 },
  tab: { flex: 1, height: 36, borderRadius: radius.pill, backgroundColor: theme.surface, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  tabActive: { backgroundColor: theme.ink },
  tabText: { color: theme.ink, fontSize: 12, fontWeight: "800" },
  tabTextActive: { color: theme.onDark },

  postBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginHorizontal: spacing.md, marginBottom: spacing.sm, backgroundColor: theme.ink, height: 42, borderRadius: radius.pill, borderWidth: 2, borderColor: theme.borderInk },
  postBtnText: { color: theme.onDark, fontWeight: "800", fontSize: 12 },

  composer: { marginHorizontal: spacing.md, marginBottom: spacing.sm, padding: spacing.md, backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 2, borderColor: theme.borderInk, gap: 8 },
  composerTitle: { backgroundColor: theme.bg, borderRadius: radius.sm, paddingHorizontal: spacing.md, height: 42, color: theme.ink, fontSize: 13, borderWidth: 1.5, borderColor: theme.borderInk, fontWeight: "700" },
  composerBody: { backgroundColor: theme.bg, borderRadius: radius.sm, padding: spacing.md, color: theme.ink, fontSize: 12, borderWidth: 1.5, borderColor: theme.borderInk, minHeight: 70, textAlignVertical: "top" },
  priorityRow: { flexDirection: "row", gap: 6 },
  prChip: { paddingHorizontal: 12, height: 30, borderRadius: radius.pill, backgroundColor: theme.surface, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center" },
  prChipActive: { backgroundColor: theme.ink },
  prChipDanger: { backgroundColor: theme.brand, borderColor: theme.brand },
  prChipText: { color: theme.ink, fontSize: 11, fontWeight: "700" },
  cancelBtn: { flex: 1, height: 40, borderRadius: radius.pill, borderWidth: 1.5, borderColor: theme.borderInk, alignItems: "center", justifyContent: "center", backgroundColor: theme.surface },
  cancelText: { color: theme.ink, fontWeight: "800", fontSize: 12 },
  saveBtn: { flex: 1, height: 40, borderRadius: radius.pill, backgroundColor: theme.ink, alignItems: "center", justifyContent: "center" },
  saveText: { color: theme.onDark, fontWeight: "800", fontSize: 12 },

  scrollBody: { padding: spacing.md, gap: 8, paddingBottom: spacing.xl },
  emptyBox: { alignItems: "center", padding: spacing.xxl, gap: 6 },
  emptyText: { color: theme.inkDim, fontSize: 12, fontWeight: "600" },

  notifRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: spacing.md, backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1.5, borderColor: theme.border },
  notifRowUnread: { borderColor: theme.borderInk, backgroundColor: theme.bg },
  notifIcon: { width: 32, height: 32, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  notifTitle: { color: theme.ink, fontSize: 13, fontWeight: "700" },
  notifBody: { color: theme.inkDim, fontSize: 11, marginTop: 2, fontWeight: "600" },
  notifTime: { color: theme.inkLight, fontSize: 10, marginTop: 4, fontWeight: "600" },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.brand, marginTop: 4 },

  annCard: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 2, borderColor: theme.borderInk, gap: 6 },
  annCardImportant: { borderColor: theme.brand },
  annHead: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  importantBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: theme.brand, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.xs },
  importantText: { color: theme.onDark, fontSize: 9, fontWeight: "900", letterSpacing: 0.5 },
  annTitle: { color: theme.ink, fontSize: 14, fontWeight: "800", flex: 1 },
  annBody: { color: theme.ink, fontSize: 12, lineHeight: 18, fontWeight: "500" },
  annTime: { color: theme.inkLight, fontSize: 10, fontWeight: "600" },
});
