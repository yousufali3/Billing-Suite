import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { getDashboard } from "@workspace/api-client-react";

function StatCard({ label, value, icon, color, colors }: {
  label: string;
  value: string;
  icon: string;
  color: string;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  return (
    <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.statIcon, { backgroundColor: color + "20" }]}>
        <Feather name={icon as keyof typeof Feather.glyphMap} size={20} color={color} />
      </View>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { totalItems } = useCart();
  const insets = useSafeAreaInsets();

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => getDashboard(),
    refetchInterval: 30_000,
  });

  const handleScan = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/scanner");
  }, []);

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topInset + 16, paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.tint}
          />
        }
      >
        <View style={styles.topRow}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>Good day,</Text>
            <Text style={[styles.shopName, { color: colors.text }]}>{user?.shopName}</Text>
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.cartBtn,
              { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={() => router.push("/cart")}
          >
            <Feather name="shopping-cart" size={20} color="#fff" />
            {totalItems > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{totalItems}</Text>
              </View>
            )}
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={colors.tint} size="large" />
          </View>
        ) : data ? (
          <>
            <View style={styles.statsGrid}>
              <StatCard
                label="Today's Revenue"
                value={formatCurrency(data.todayRevenue)}
                icon="trending-up"
                color={colors.tint}
                colors={colors}
              />
              <StatCard
                label="Bills Today"
                value={String(data.todayBills)}
                icon="file-text"
                color={colors.info}
                colors={colors}
              />
              <StatCard
                label="Total Revenue"
                value={formatCurrency(data.totalRevenue)}
                icon="dollar-sign"
                color={colors.warning}
                colors={colors}
              />
              <StatCard
                label="Total Bills"
                value={String(data.totalBills)}
                icon="check-circle"
                color={colors.success}
                colors={colors}
              />
            </View>

            {data.topProducts.length > 0 && (
              <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Top Products</Text>
                {data.topProducts.map((p, i) => (
                  <View key={p.productId} style={[styles.topProductRow, i < data.topProducts.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight }]}>
                    <View style={[styles.rankBadge, { backgroundColor: colors.tint + "20" }]}>
                      <Text style={[styles.rankText, { color: colors.tint }]}>#{i + 1}</Text>
                    </View>
                    <Text style={[styles.topProductName, { color: colors.text }]} numberOfLines={1}>{p.productName}</Text>
                    <View style={styles.topProductRight}>
                      <Text style={[styles.topProductSold, { color: colors.textSecondary }]}>{p.totalSold} sold</Text>
                      <Text style={[styles.topProductRevenue, { color: colors.tint }]}>{formatCurrency(p.totalRevenue)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {data.recentBills.length > 0 && (
              <View>
                <Text style={[styles.sectionHeader, { color: colors.text }]}>Recent Bills</Text>
                {data.recentBills.map((bill) => (
                  <Pressable
                    key={bill.id}
                    style={({ pressed }) => [
                      styles.billRow,
                      { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
                    ]}
                    onPress={() => router.push(`/invoice/${bill.id}`)}
                  >
                    <View style={styles.billLeft}>
                      <View style={[styles.billIcon, { backgroundColor: colors.tint + "20" }]}>
                        <Feather name="receipt" size={18} color={colors.tint} />
                      </View>
                      <View>
                        <Text style={[styles.billNumber, { color: colors.text }]}>{bill.billNumber}</Text>
                        <Text style={[styles.billTime, { color: colors.textMuted }]}>
                          {bill.customerName || "Walk-in"} · {formatTime(bill.createdAt as string)}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.billAmount, { color: colors.tint }]}>
                      {formatCurrency(bill.totalAmount)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>

      <Pressable
        style={({ pressed }) => [
          styles.scanFab,
          { backgroundColor: colors.tint, opacity: pressed ? 0.9 : 1, bottom: insets.bottom + (Platform.OS === "web" ? 84 : 80) },
        ]}
        onPress={handleScan}
      >
        <Feather name="camera" size={26} color="#fff" />
        <Text style={styles.scanFabText}>Scan & Bill</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  loadingContainer: { paddingTop: 60, alignItems: "center" },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 2 },
  shopName: { fontSize: 22, fontFamily: "Inter_700Bold" },
  cartBtn: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  cartBadge: { position: "absolute", top: -4, right: -4, backgroundColor: "#EF4444", borderRadius: 10, minWidth: 18, height: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  cartBadgeText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 24 },
  statCard: { flex: 1, minWidth: "45%", borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  statIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  section: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 16 },
  topProductRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 10 },
  rankBadge: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  rankText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  topProductName: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  topProductRight: { alignItems: "flex-end", gap: 2 },
  topProductSold: { fontSize: 11, fontFamily: "Inter_400Regular" },
  topProductRevenue: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sectionHeader: { fontSize: 17, fontFamily: "Inter_700Bold", marginBottom: 12 },
  billRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 10 },
  billLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  billIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  billNumber: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  billTime: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  billAmount: { fontSize: 15, fontFamily: "Inter_700Bold" },
  scanFab: { position: "absolute", right: 20, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 16, borderRadius: 20 },
  scanFabText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
