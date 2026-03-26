import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { useTheme } from "@/context/ThemeContext";
import { useCart } from "@/context/CartContext";
import { getProducts, deleteProduct } from "@workspace/api-client-react";
import type { Product } from "@workspace/api-client-react";

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
}

function ProductCard({
  item,
  colors,
  onAddToCart,
  onEdit,
  onDelete,
}: {
  item: Product;
  colors: ReturnType<typeof useTheme>["colors"];
  onAddToCart: (item: Product) => void;
  onEdit: (item: Product) => void;
  onDelete: (item: Product) => void;
}) {
  const categoryColor = colors.info;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardLeft}>
        <View style={[styles.productIcon, { backgroundColor: colors.tint + "15" }]}>
          <Feather name="package" size={22} color={colors.tint} />
        </View>
        <View style={styles.productInfo}>
          <Text style={[styles.productName, { color: colors.text }]} numberOfLines={1}>
            {item.name}
          </Text>
          {item.category ? (
            <View style={[styles.categoryBadge, { backgroundColor: categoryColor + "20" }]}>
              <Text style={[styles.categoryText, { color: categoryColor }]}>{item.category}</Text>
            </View>
          ) : null}
          {item.stock !== null && item.stock !== undefined ? (
            <Text style={[styles.stockText, { color: item.stock <= 5 ? colors.danger : colors.textMuted }]}>
              {item.stock} in stock
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.cardRight}>
        <Text style={[styles.price, { color: colors.tint }]}>{formatCurrency(item.price)}</Text>
        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }]}
            onPress={() => onAddToCart(item)}
          >
            <Feather name="plus-circle" size={20} color={colors.tint} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }]}
            onPress={() => onEdit(item)}
          >
            <Feather name="edit-2" size={18} color={colors.textSecondary} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }]}
            onPress={() => onDelete(item)}
          >
            <Feather name="trash-2" size={18} color={colors.danger} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default function ProductsScreen() {
  const { colors } = useTheme();
  const { addItem } = useCart();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data: products, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["products", search],
    queryFn: () => getProducts({ search: search || undefined }),
    staleTime: 10_000,
  });

  const handleAddToCart = useCallback(
    (product: Product) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      addItem({
        productId: product.id,
        productName: product.name,
        price: product.price,
        qrCode: product.qrCode,
      });
      Alert.alert("Added!", `${product.name} added to cart`, [{ text: "OK" }]);
    },
    [addItem]
  );

  const handleEdit = useCallback((product: Product) => {
    router.push({ pathname: "/edit-product", params: { id: String(product.id) } });
  }, []);

  const handleDelete = useCallback(
    (product: Product) => {
      Alert.alert("Delete Product", `Delete "${product.name}"?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            try {
              await deleteProduct(product.id);
              queryClient.invalidateQueries({ queryKey: ["products"] });
            } catch {
              Alert.alert("Error", "Failed to delete product");
            }
          },
        },
      ]);
    },
    [queryClient]
  );

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 16 }]}>
        <Text style={[styles.title, { color: colors.text }]}>Products</Text>
        <Pressable
          style={({ pressed }) => [
            styles.addBtn,
            { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.push("/add-product")}
        >
          <Feather name="plus" size={20} color="#fff" />
        </Pressable>
      </View>

      <View style={[styles.searchBar, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]}>
        <Feather name="search" size={16} color={colors.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search products..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <Pressable onPress={() => setSearch("")}>
            <Feather name="x" size={16} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.tint} size="large" />
        </View>
      ) : (
        <FlatList
          data={products ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ProductCard
              item={item}
              colors={colors}
              onAddToCart={handleAddToCart}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          )}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + (Platform.OS === "web" ? 84 : 80) },
          ]}
          scrollEnabled={!!(products && products.length > 0)}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.tint} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="package" size={48} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No products yet</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Add your first product to start billing
              </Text>
              <Pressable
                style={[styles.emptyBtn, { backgroundColor: colors.tint }]}
                onPress={() => router.push("/add-product")}
              >
                <Text style={styles.emptyBtnText}>Add Product</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  addBtn: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  searchBar: { flexDirection: "row", alignItems: "center", marginHorizontal: 20, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, height: 46, gap: 10, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  list: { paddingHorizontal: 20, gap: 10 },
  card: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 16, borderWidth: 1, padding: 14 },
  cardLeft: { flexDirection: "row", alignItems: "center", flex: 1, gap: 12 },
  productIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  productInfo: { flex: 1, gap: 4 },
  productName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  categoryBadge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  categoryText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  stockText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  cardRight: { alignItems: "flex-end", gap: 8 },
  price: { fontSize: 16, fontFamily: "Inter_700Bold" },
  actions: { flexDirection: "row", gap: 4 },
  iconBtn: { padding: 6 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  emptyBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  emptyBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
