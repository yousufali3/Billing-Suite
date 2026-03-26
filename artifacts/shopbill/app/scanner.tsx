import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
  Platform,
  Dimensions,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";

import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { getProductByQr } from "@workspace/api-client-react";

const { width } = Dimensions.get("window");
const SCAN_SIZE = width * 0.65;

export default function ScannerScreen() {
  const { colors } = useTheme();
  const { addItem, totalItems } = useCart();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastScanned, setLastScanned] = useState<string | null>(null);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const handleBarCodeScanned = useCallback(
    async ({ data }: { data: string }) => {
      if (scanned || loading || data === lastScanned) return;
      setScanned(true);
      setLoading(true);
      setLastScanned(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      try {
        const product = await getProductByQr(data);
        addItem({
          productId: product.id,
          productName: product.name,
          price: product.price,
          qrCode: product.qrCode,
        });
        Alert.alert(
          "Product Added!",
          `${product.name} — ₹${product.price.toFixed(2)}`,
          [
            {
              text: "Continue Scanning",
              onPress: () => {
                setScanned(false);
                setLoading(false);
              },
            },
            {
              text: "View Cart",
              onPress: () => router.push("/cart"),
            },
          ]
        );
      } catch {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert("Not Found", "No product found for this QR code.", [
          {
            text: "Try Again",
            onPress: () => {
              setScanned(false);
              setLoading(false);
              setLastScanned(null);
            },
          },
        ]);
      }
    },
    [scanned, loading, lastScanned, addItem]
  );

  if (!permission) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: "#000" }]}>
        <ActivityIndicator color={colors.tint} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: "#000", paddingTop: topInset }]}>
        <Feather name="camera-off" size={48} color="#fff" />
        <Text style={styles.permText}>Camera permission required</Text>
        <Pressable style={[styles.permBtn, { backgroundColor: colors.tint }]} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Grant Permission</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} style={styles.cancelLink}>
          <Text style={styles.cancelLinkText}>Cancel</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: "#000" }]}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ["qr", "code128", "code39", "ean13", "ean8", "upc_a"],
        }}
      />

      <View style={StyleSheet.absoluteFillObject}>
        <View style={[styles.topBar, { paddingTop: topInset + 16 }]}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.closeBtn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name="x" size={24} color="#fff" />
          </Pressable>
          <Text style={styles.scanTitle}>Scan QR Code</Text>
          <Pressable
            onPress={() => router.push("/cart")}
            style={({ pressed }) => [styles.cartBtn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name="shopping-cart" size={22} color="#fff" />
            {totalItems > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{totalItems}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <View style={styles.scanArea}>
          <View style={[styles.overlay, { backgroundColor: "rgba(0,0,0,0.55)" }]} />
          <View style={styles.scanRow}>
            <View style={[styles.overlay, { backgroundColor: "rgba(0,0,0,0.55)" }]} />
            <View style={[styles.scanFrame, { width: SCAN_SIZE, height: SCAN_SIZE }]}>
              <View style={[styles.corner, styles.topLeft, { borderColor: colors.tint }]} />
              <View style={[styles.corner, styles.topRight, { borderColor: colors.tint }]} />
              <View style={[styles.corner, styles.bottomLeft, { borderColor: colors.tint }]} />
              <View style={[styles.corner, styles.bottomRight, { borderColor: colors.tint }]} />
              {loading && (
                <View style={styles.scanLoading}>
                  <ActivityIndicator color={colors.tint} size="large" />
                </View>
              )}
            </View>
            <View style={[styles.overlay, { backgroundColor: "rgba(0,0,0,0.55)" }]} />
          </View>
          <View style={[styles.overlay, { backgroundColor: "rgba(0,0,0,0.55)" }]} />
        </View>

        <View style={[styles.bottomBar, { paddingBottom: bottomInset + 24 }]}>
          <Text style={styles.hint}>
            {loading ? "Looking up product..." : "Point camera at a product QR code"}
          </Text>
          {totalItems > 0 && (
            <Pressable
              style={({ pressed }) => [
                styles.viewCartBtn,
                { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
              ]}
              onPress={() => router.push("/cart")}
            >
              <Feather name="shopping-cart" size={18} color="#fff" />
              <Text style={styles.viewCartText}>{totalItems} item{totalItems !== 1 ? "s" : ""} in cart</Text>
              <Feather name="arrow-right" size={16} color="#fff" />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center", gap: 20, padding: 24 },
  permText: { color: "#fff", fontSize: 18, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  permBtn: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 14 },
  permBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  cancelLink: { marginTop: 8 },
  cancelLinkText: { color: "rgba(255,255,255,0.6)", fontSize: 15 },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 12 },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  scanTitle: { color: "#fff", fontSize: 17, fontFamily: "Inter_700Bold" },
  cartBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  cartBadge: { position: "absolute", top: -2, right: -2, backgroundColor: "#EF4444", borderRadius: 8, minWidth: 16, height: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 2 },
  cartBadgeText: { color: "#fff", fontSize: 9, fontFamily: "Inter_700Bold" },
  scanArea: { flex: 1 },
  overlay: { flex: 1 },
  scanRow: { flexDirection: "row", height: SCAN_SIZE },
  scanFrame: { position: "relative" },
  corner: { position: "absolute", width: 28, height: 28, borderWidth: 3 },
  topLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 4 },
  topRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 4 },
  bottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 4 },
  bottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 4 },
  scanLoading: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.3)" },
  bottomBar: { paddingHorizontal: 24, paddingTop: 24, alignItems: "center", gap: 16 },
  hint: { color: "rgba(255,255,255,0.8)", fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  viewCartBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 16 },
  viewCartText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1 },
});
