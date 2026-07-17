import { Stack } from "expo-router";
import { View, StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import TopHeader from "../../src/components/TopHeader";
import BottomTabs from "../../src/components/BottomTabs";
import { theme } from "../../src/theme";

export default function AdminLayout() {
  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <StatusBar style="dark" />
        <TopHeader greeting="ISU Argeș" subtitle="Panou Administrator" />
        <View style={styles.content}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }} />
        </View>
        <BottomTabs role="admin" />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  content: { flex: 1 },
});
