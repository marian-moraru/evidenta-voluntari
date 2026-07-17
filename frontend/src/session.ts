import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "voluntar_session";

export async function saveSession(user: any) {
  await AsyncStorage.setItem(KEY, JSON.stringify(user));
}
export async function loadSession(): Promise<any | null> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}
export async function clearSession() {
  await AsyncStorage.removeItem(KEY);
}
