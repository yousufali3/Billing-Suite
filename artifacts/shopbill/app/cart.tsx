import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  ActivityIndicator,
  Platform,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { useCart, type CartItem } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { createBill } from "@workspace/api-client-react";

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
}

function CartItemRow({
  item,
  colors,
  onIncrease,
  onDecrease,
  onRemove,
}: {
  item: CartItem;
  colors: ReturnType<typeof useTheme>["colors"];
  onIncrease: () => void;
  onDecrease: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={[styles.itemCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.itemIcon, { backgroundColor: colors.tint + "15" }]}>
        <Feather name="package" size={20} color={colors.tint} />
      </View>
      <View style={styles.itemInfo}>
        <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={1}>
          {item.productName}
        </Text>
        <Text style={[styles.itemPrice, { color: colors.tint }]}>
          {formatCurrency(item.price)} each
        </Text>
        <Text style={[styles.itemSubtotal, { color: colors.textSecondary }]}>
          Subtotal: {formatCurrency(item.price * item.quantity)}
        </Text>
      </View>
      <View style={styles.qtyControl}>
        <Pressable
          style={({ pressed }) => [styles.qtyBtn, { backgroundColor: colors.backgroundTertiary, opacity: pressed ? 0.7 : 1 }]}
          onPress={onDecrease}
        >
          <Feather name="minus" size={16} color={colors.text} />
        </Pressable>
        <Text style={[styles.qtyText, { color: colors.text }]}>{item.quantity}</Text>
        <Pressable
          style={({ pressed }) => [styles.qtyBtn, { backgroundColor: colors.backgroundTertiary, opacity: pressed ? 0.7 : 1 }]}
          onPress={onIncrease}
        >
          <Feather name="plus" size={16} color={colors.text} />
        </Pressable>
      </View>
      <Pressable onPress={onRemove} style={styles.removeBtn}>
        <Feather name="trash-2" size={18} color={colors.danger} />
      </Pressable>
    </View>
  );
}

export default function CartScreen() {
  const { colors } = useTheme();
  const { items, addItem, removeItem, updateQuantity, clearCart, totalAmount, totalItems } = useCart();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [customerName, setCustomerName] = useState("");
  const [loading, setLoading] = useState(false);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const handleCheckout = async () => {
    if (items.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    try {
      const bill = await createBill({
        customerName: customerName.trim() || undefined,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      queryClient.invalidateQueries({ queryKey: ["billing-history"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      clearCart();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace(`/invoice/${bill.id}`);
    } catch {
      Alert.alert("Error", "Failed to complete billing. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Feather name="x" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Cart</Text>
        {items.length > 0 && (
          <Pressable
            onPress={() => {
              Alert.alert("Clear Cart", "Remove all items from cart?", [
                { text: "Cancel", style: "cancel" },
                { text: "Clear", style: "destructive", onPress: () => clearCart() },
              ]);
            }}
          >
            <Text style={[styles.clearText, { color: colors.danger }]}>Clear</Text>
          </Pressable>
        )}
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="shopping-cart" size={56} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Cart is empty</Text>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Scan QR codes or add products manually
          </Text>
          <Pressable
            style={[styles.scanBtn, { backgroundColor: colors.tint }]}
            onPress={() => { router.back(); router.push("/scanner"); }}
          >
            <Feather name="camera" size={18} color="#fff" />
            <Text style={styles.scanBtnText}>Scan Products</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(item) => String(item.productId)}
            renderItem={({ item }) => (
              <CartItemRow
                item={item}
                colors={colors}
                onIncrease={() => updateQuantity(item.productId, item.quantity + 1)}
                onDecrease={() => updateQuantity(item.productId, item.quantity - 1)}
                onRemove={() => removeItem(item.productId)}
              />
            )}
            contentContainerStyle={[styles.list, { paddingBottom: 200 }]}
            showsVerticalScrollIndicator={false}
            scrollEnabled={!!items.length}
          />

          <View style={[styles.checkout, { backgroundColor: colors.backgroundSecondary, borderTopColor: colors.border, paddingBottom: bottomInset + 16 }]}>
            <View style={[styles.customerInput, { backgroundColor: colors.backgroundTertiary, borderColor: colors.border }]}>
              <Feather name="user" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.customerInputText, { color: colors.text }]}
                placeholder="Customer name (optional)"
                placeholderTextColor={colors.textMuted}
                value={customerName}
                onChangeText={setCustomerName}
              />
            </View>

            <View style={styles.summary}>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Items</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>{totalItems}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.totalLabel, { color: colors.text }]}>Total</Text>
                <Text style={[styles.totalValue, { color: colors.tint }]}>{formatCurrency(totalAmount)}</Text>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.checkoutBtn,
                { backgroundColor: colors.tint, opacity: pressed || loading ? 0.85 : 1 },
              ]}
              onPress={handleCheckout}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Feather name="check-circle" size={20} color="#fff" />
                  <Text style={styles.checkoutText}>Complete Billing</Text>
                </>
              )}
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16 },
  closeBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, textAlign: "center", fontSize: 17, fontFamily: "Inter_700Bold" },
  clearText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  list: { paddingHorizontal: 20, gap: 10, paddingTop: 4 },
  itemCard: { flexDirection: "row", alignItems: "center", borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  itemIcon: { width: 40, height: 40, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  itemPrice: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  itemSubtotal: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 2 },
  qtyControl: { flexDirection: "row", alignItems: "center", gap: 8 },
  qtyBtn: { width: 30, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  qtyText: { fontSize: 16, fontFamily: "Inter_700Bold", minWidth: 24, textAlign: "center" },
  removeBtn: { padding: 6 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  scanBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, marginTop: 8 },
  scanBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  checkout: { position: "absolute", left: 0, right: 0, bottom: 0, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 16, gap: 12 },
  customerInput: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, height: 46 },
  customerInputText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  summary: { gap: 4 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  summaryLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  summaryValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  totalLabel: { fontSize: 17, fontFamily: "Inter_700Bold" },
  totalValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  checkoutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 56, borderRadius: 16 },
  checkoutText: { color: "#fff", fontSize: 17, fontFamily: "Inter_700Bold" },
});
