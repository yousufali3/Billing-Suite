import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { getBill } from "@workspace/api-client-react";

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function InvoiceScreen() {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const billId = parseInt(id, 10);

  const { data: bill, isLoading } = useQuery({
    queryKey: ["bill", billId],
    queryFn: () => getBill(billId),
    enabled: !isNaN(billId),
  });

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.tint} size="large" />
      </View>
    );
  }

  if (!bill) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.text }]}>Invoice not found</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Invoice</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomInset + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.invoice, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
          <View style={[styles.invoiceHeader, { borderBottomColor: colors.border }]}>
            <View style={[styles.logo, { backgroundColor: colors.tint }]}>
              <Feather name="shopping-bag" size={22} color="#fff" />
            </View>
            <View style={styles.shopInfo}>
              <Text style={[styles.shopName, { color: colors.text }]}>{user?.shopName}</Text>
              <Text style={[styles.shopOwner, { color: colors.textSecondary }]}>{user?.name}</Text>
            </View>
            <View style={[styles.paidBadge, { backgroundColor: colors.success + "20" }]}>
              <Feather name="check-circle" size={12} color={colors.success} />
              <Text style={[styles.paidText, { color: colors.success }]}>PAID</Text>
            </View>
          </View>

          <View style={[styles.invoiceMeta, { borderBottomColor: colors.border }]}>
            <View style={styles.metaCol}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>Invoice No.</Text>
              <Text style={[styles.metaValue, { color: colors.text }]}>{bill.billNumber}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>Date</Text>
              <Text style={[styles.metaValue, { color: colors.text }]}>{formatDate(bill.createdAt as string)}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>Time</Text>
              <Text style={[styles.metaValue, { color: colors.text }]}>{formatTime(bill.createdAt as string)}</Text>
            </View>
            {bill.customerName ? (
              <View style={styles.metaCol}>
                <Text style={[styles.metaLabel, { color: colors.textMuted }]}>Customer</Text>
                <Text style={[styles.metaValue, { color: colors.text }]}>{bill.customerName}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.itemsSection}>
            <View style={[styles.itemsHeader, { borderBottomColor: colors.borderLight }]}>
              <Text style={[styles.colItem, { color: colors.textMuted }]}>ITEM</Text>
              <Text style={[styles.colQty, { color: colors.textMuted }]}>QTY</Text>
              <Text style={[styles.colPrice, { color: colors.textMuted }]}>PRICE</Text>
              <Text style={[styles.colTotal, { color: colors.textMuted }]}>TOTAL</Text>
            </View>
            {bill.items.map((item, i) => (
              <View
                key={item.id}
                style={[
                  styles.itemRow,
                  i < bill.items.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
                ]}
              >
                <Text style={[styles.colItem, { color: colors.text }]} numberOfLines={2}>{item.productName}</Text>
                <Text style={[styles.colQty, { color: colors.textSecondary }]}>{item.quantity}</Text>
                <Text style={[styles.colPrice, { color: colors.textSecondary }]}>{formatCurrency(item.price)}</Text>
                <Text style={[styles.colTotal, { color: colors.text }]}>{formatCurrency(item.subtotal)}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.totalSection, { borderTopColor: colors.border }]}>
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Subtotal</Text>
              <Text style={[styles.totalValue, { color: colors.text }]}>{formatCurrency(bill.totalAmount)}</Text>
            </View>
            <View style={[styles.grandTotal, { borderTopColor: colors.borderLight }]}>
              <Text style={[styles.grandLabel, { color: colors.text }]}>Total</Text>
              <Text style={[styles.grandValue, { color: colors.tint }]}>{formatCurrency(bill.totalAmount)}</Text>
            </View>
          </View>

          <View style={[styles.invoiceFooter, { borderTopColor: colors.border }]}>
            <Text style={[styles.footerText, { color: colors.textMuted }]}>Thank you for your business!</Text>
            <Text style={[styles.footerSubtext, { color: colors.textMuted }]}>Powered by ShopBill</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.doneBtn,
            { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.replace("/(tabs)")}
        >
          <Feather name="home" size={18} color="#fff" />
          <Text style={styles.doneBtnText}>Back to Dashboard</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.newBillBtn,
            { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
          ]}
          onPress={() => { router.replace("/(tabs)"); setTimeout(() => router.push("/scanner"), 100); }}
        >
          <Feather name="camera" size={18} color={colors.tint} />
          <Text style={[styles.newBillBtnText, { color: colors.tint }]}>New Bill</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { fontSize: 16, fontFamily: "Inter_500Medium" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16 },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, textAlign: "center", fontSize: 17, fontFamily: "Inter_700Bold" },
  scroll: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  invoice: { borderRadius: 20, borderWidth: 1, overflow: "hidden" },
  invoiceHeader: { flexDirection: "row", alignItems: "center", padding: 20, gap: 14, borderBottomWidth: 1 },
  logo: { width: 44, height: 44, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  shopInfo: { flex: 1 },
  shopName: { fontSize: 16, fontFamily: "Inter_700Bold" },
  shopOwner: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  paidBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  paidText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  invoiceMeta: { flexDirection: "row", flexWrap: "wrap", borderBottomWidth: 1, padding: 16, gap: 16 },
  metaCol: { minWidth: "45%", gap: 4 },
  metaLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 },
  metaValue: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  itemsSection: { paddingHorizontal: 16 },
  itemsHeader: { flexDirection: "row", paddingVertical: 10, borderBottomWidth: 1 },
  itemRow: { flexDirection: "row", paddingVertical: 12, alignItems: "flex-start" },
  colItem: { flex: 2, fontSize: 12, fontFamily: "Inter_500Medium" },
  colQty: { flex: 0.6, fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },
  colPrice: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "right" },
  colTotal: { flex: 1, fontSize: 12, fontFamily: "Inter_600SemiBold", textAlign: "right" },
  totalSection: { borderTopWidth: 1, padding: 16, gap: 8 },
  totalRow: { flexDirection: "row", justifyContent: "space-between" },
  totalLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  totalValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  grandTotal: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, paddingTop: 8 },
  grandLabel: { fontSize: 17, fontFamily: "Inter_700Bold" },
  grandValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  invoiceFooter: { borderTopWidth: 1, paddingVertical: 16, alignItems: "center", gap: 4 },
  footerText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  footerSubtext: { fontSize: 11, fontFamily: "Inter_400Regular" },
  doneBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 54, borderRadius: 16 },
  doneBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  newBillBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 54, borderRadius: 16, borderWidth: 1 },
  newBillBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
