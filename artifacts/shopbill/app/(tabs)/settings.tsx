import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";

import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

type ThemeMode = "light" | "dark" | "system";

function SettingRow({
  icon,
  label,
  value,
  onPress,
  colors,
  danger,
}: {
  icon: string;
  label: string;
  value?: string;
  onPress: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
  danger?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.75 : 1 },
      ]}
      onPress={onPress}
    >
      <View style={[styles.rowIcon, { backgroundColor: (danger ? colors.danger : colors.tint) + "20" }]}>
        <Feather
          name={icon as keyof typeof Feather.glyphMap}
          size={18}
          color={danger ? colors.danger : colors.tint}
        />
      </View>
      <Text style={[styles.rowLabel, { color: danger ? colors.danger : colors.text }]}>{label}</Text>
      {value ? <Text style={[styles.rowValue, { color: colors.textSecondary }]}>{value}</Text> : null}
      <Feather name="chevron-right" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const { colors, mode, setMode, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  const handleTheme = () => {
    const options: ThemeMode[] = ["system", "light", "dark"];
    const labels = ["System", "Light", "Dark"];
    Alert.alert("Appearance", "Choose a theme", [
      ...options.map((opt, i) => ({
        text: labels[i] + (mode === opt ? " ✓" : ""),
        onPress: () => setMode(opt),
      })),
      { text: "Cancel", style: "cancel" as const },
    ]);
  };

  const themeLabel = mode === "system" ? "System" : mode === "dark" ? "Dark" : "Light";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topInset + 16, paddingBottom: bottomInset + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>

        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.tint }]}>
            <Text style={styles.avatarText}>
              {user?.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: colors.text }]}>{user?.name}</Text>
            <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>{user?.email}</Text>
            <Text style={[styles.profileShop, { color: colors.tint }]}>{user?.shopName}</Text>
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>PREFERENCES</Text>
        <View style={styles.group}>
          <SettingRow
            icon={isDark ? "moon" : "sun"}
            label="Appearance"
            value={themeLabel}
            onPress={handleTheme}
            colors={colors}
          />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>BILLING</Text>
        <View style={styles.group}>
          <SettingRow
            icon="shopping-cart"
            label="View Cart"
            onPress={() => router.push("/cart")}
            colors={colors}
          />
          <SettingRow
            icon="file-text"
            label="Invoice History"
            onPress={() => router.push("/(tabs)/history")}
            colors={colors}
          />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>ACCOUNT</Text>
        <View style={styles.group}>
          <SettingRow
            icon="log-out"
            label="Sign Out"
            onPress={handleLogout}
            colors={colors}
            danger
          />
        </View>

        <Text style={[styles.version, { color: colors.textMuted }]}>ShopBill v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 24 },
  profileCard: { flexDirection: "row", alignItems: "center", borderRadius: 16, borderWidth: 1, padding: 16, gap: 14, marginBottom: 28 },
  avatar: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 22, fontFamily: "Inter_700Bold" },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 17, fontFamily: "Inter_700Bold" },
  profileEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  profileShop: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 8 },
  group: { gap: 8, marginBottom: 24 },
  row: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, padding: 14, gap: 12 },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  rowValue: { fontSize: 14, fontFamily: "Inter_400Regular" },
  version: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 8 },
});
