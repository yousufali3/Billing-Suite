import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Platform,
  Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { useTheme } from "@/context/ThemeContext";
import { getProduct, updateProduct } from "@workspace/api-client-react";

export default function EditProductScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const productId = parseInt(id, 10);

  const { data: product, isLoading: productLoading } = useQuery({
    queryKey: ["product", productId],
    queryFn: () => getProduct(productId),
    enabled: !isNaN(productId),
  });

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setName(product.name);
      setPrice(String(product.price));
      setCategory(product.category ?? "");
      setStock(product.stock != null ? String(product.stock) : "");
    }
  }, [product]);

  const handleSave = async () => {
    if (!name.trim()) { Alert.alert("Error", "Product name is required"); return; }
    const priceNum = parseFloat(price);
    if (!price || isNaN(priceNum) || priceNum < 0) { Alert.alert("Error", "Enter a valid price"); return; }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSaving(true);
    try {
      await updateProduct(productId, {
        name: name.trim(),
        price: priceNum,
        category: category.trim() || undefined,
        stock: stock ? parseInt(stock, 10) : undefined,
      });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product", productId] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      Alert.alert("Error", "Failed to update product");
    } finally {
      setSaving(false);
    }
  };

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  if (productLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.tint} size="large" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Edit Product</Text>
        <Pressable
          style={({ pressed }) => [styles.saveBtn, { backgroundColor: colors.tint, opacity: pressed || saving ? 0.8 : 1 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>Save</Text>}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomInset + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {product && (
          <View style={[styles.qrCard, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
            <Feather name="grid" size={16} color={colors.textMuted} />
            <Text style={[styles.qrCode, { color: colors.textMuted }]} numberOfLines={1}>{product.qrCode}</Text>
          </View>
        )}

        <View style={styles.form}>
          {[
            { label: "Product Name *", placeholder: "e.g. Coca Cola 500ml", value: name, setter: setName, keyboard: "default" as const },
            { label: "Price (₹) *", placeholder: "0.00", value: price, setter: setPrice, keyboard: "decimal-pad" as const },
            { label: "Category", placeholder: "e.g. Beverages, Snacks", value: category, setter: setCategory, keyboard: "default" as const },
            { label: "Stock Quantity", placeholder: "Leave empty if not tracking", value: stock, setter: setStock, keyboard: "number-pad" as const },
          ].map((f) => (
            <View key={f.label} style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>{f.label}</Text>
              <View style={[styles.inputWrap, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder={f.placeholder}
                  placeholderTextColor={colors.textMuted}
                  value={f.value}
                  onChangeText={f.setter}
                  keyboardType={f.keyboard}
                  autoCapitalize={f.keyboard === "default" ? "words" : "none"}
                />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16 },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, textAlign: "center", fontSize: 17, fontFamily: "Inter_700Bold" },
  saveBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 10, minWidth: 60, alignItems: "center" },
  saveBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  scroll: { paddingHorizontal: 20, paddingTop: 8 },
  qrCard: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 20 },
  qrCode: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular" },
  form: { gap: 20 },
  field: { gap: 8 },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  inputWrap: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, height: 54, justifyContent: "center" },
  input: { fontSize: 16, fontFamily: "Inter_400Regular" },
});
