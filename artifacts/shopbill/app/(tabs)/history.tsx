import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Platform,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import { useTheme } from "@/context/ThemeContext";
import { getBillingHistory } from "@workspace/api-client-react";
import type { Bill } from "@workspace/api-client-react";

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

function BillItem({ item, colors }: { item: Bill; colors: ReturnType<typeof useTheme>["colors"] }) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
      ]}
      onPress={() => router.push(`/invoice/${item.id}`)}
    >
      <View style={styles.cardTop}>
        <View style={[styles.iconWrap, { backgroundColor: colors.tint + "20" }]}>
          <Feather name="receipt" size={18} color={colors.tint} />
        </View>
        <View style={styles.cardInfo}>
          <Text style={[styles.billNum, { color: colors.text }]}>{item.billNumber}</Text>
          <Text style={[styles.billSub, { color: colors.textMuted }]}>
            {item.customerName ?? "Walk-in"} · {item.items.length} item{item.items.length !== 1 ? "s" : ""}
          </Text>
        </View>
        <View style={styles.cardRight}>
          <Text style={[styles.amount, { color: colors.tint }]}>{formatCurrency(item.totalAmount)}</Text>
          <View style={[styles.statusBadge, { backgroundColor: colors.success + "20" }]}>
            <Text style={[styles.statusText, { color: colors.success }]}>Paid</Text>
          </View>
        </View>
      </View>
      <View style={[styles.cardFooter, { borderTopColor: colors.borderLight }]}>
        <Feather name="calendar" size={12} color={colors.textMuted} />
        <Text style={[styles.dateText, { color: colors.textMuted }]}>
          {formatDate(item.createdAt as string)} at {formatTime(item.createdAt as string)}
        </Text>
        <Feather name="chevron-right" size={14} color={colors.textMuted} style={styles.chevron} />
      </View>
    </Pressable>
  );
}

export default function HistoryScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["billing-history"],
    queryFn: () => getBillingHistory({ page: 1, limit: 50 }),
  });

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 16 }]}>
        <Text style={[styles.title, { color: colors.text }]}>Invoices</Text>
        {data?.total ? (
          <View style={[styles.countBadge, { backgroundColor: colors.tint + "20" }]}>
            <Text style={[styles.countText, { color: colors.tint }]}>{data.total} total</Text>
          </View>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.tint} size="large" />
        </View>
      ) : (
        <FlatList
          data={data?.bills ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <BillItem item={item} colors={colors} />}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + (Platform.OS === "web" ? 84 : 80) },
          ]}
          scrollEnabled={!!(data?.bills && data.bills.length > 0)}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.tint} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="file-text" size={48} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No invoices yet</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Complete your first billing to see invoices here
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  countBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  countText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  list: { paddingHorizontal: 20, gap: 10 },
  card: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  cardTop: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  iconWrap: { width: 40, height: 40, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  cardInfo: { flex: 1 },
  billNum: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  billSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  cardRight: { alignItems: "flex-end", gap: 4 },
  amount: { fontSize: 15, fontFamily: "Inter_700Bold" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  cardFooter: { flexDirection: "row", alignItems: "center", borderTopWidth: 1, paddingHorizontal: 14, paddingVertical: 8, gap: 6 },
  dateText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular" },
  chevron: { marginLeft: "auto" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
