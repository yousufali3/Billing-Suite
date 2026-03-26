import React, { useState, useCallback } from "react";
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
  Modal,
  Dimensions,
} from "react-native";
import { router } from "expo-router";
import { X, Info, Camera, CheckCircle } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { CameraView, useCameraPermissions } from "expo-camera";

import { useTheme } from "@/context/ThemeContext";
import { createProduct } from "@workspace/api-client-react";

const { width } = Dimensions.get("window");
const SCAN_SIZE = width * 0.6;

export default function AddProductScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [scanDone, setScanDone] = useState(false);

  const [permission, requestPermission] = useCameraPermissions();

  const handleSave = async () => {
    if (!name.trim()) { Alert.alert("Error", "Product name is required"); return; }
    const priceNum = parseFloat(price);
    if (!price || isNaN(priceNum) || priceNum < 0) { Alert.alert("Error", "Enter a valid price"); return; }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLoading(true);
    try {
      await createProduct({
        name: name.trim(),
        price: priceNum,
        category: category.trim() || undefined,
        stock: stock ? parseInt(stock, 10) : undefined,
        qrCode: qrCode.trim() || undefined,
      } as Parameters<typeof createProduct>[0]);
      queryClient.invalidateQueries({ queryKey: ["products"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      Alert.alert("Error", "Failed to create product");
    } finally {
      setLoading(false);
    }
  };

  const openScanner = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert("Permission Required", "Camera permission is needed to scan QR codes.");
        return;
      }
    }
    setScanDone(false);
    setShowScanner(true);
  };

  const handleQrScanned = useCallback(({ data }: { data: string }) => {
    if (scanDone) return;
    setScanDone(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setQrCode(data);
    setShowScanner(false);
  }, [scanDone]);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <X size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Add Product</Text>
        <Pressable
          style={({ pressed }) => [
            styles.saveBtn,
            { backgroundColor: colors.tint, opacity: pressed || loading ? 0.8 : 1 },
          ]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveBtnText}>Save</Text>}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomInset + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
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

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>QR / Barcode</Text>
            <View style={styles.qrRow}>
              <View style={[styles.qrInputWrap, { backgroundColor: colors.backgroundSecondary, borderColor: qrCode ? colors.tint : colors.border }]}>
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Scan or leave empty to auto-generate"
                  placeholderTextColor={colors.textMuted}
                  value={qrCode}
                  onChangeText={(t) => setQrCode(t)}
                  autoCapitalize="none"
                />
                {qrCode ? (
                  <Pressable onPress={() => setQrCode("")} style={styles.clearQr}>
                    <X size={14} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>
              <Pressable
                style={[styles.scanQrBtn, { backgroundColor: colors.tint }]}
                onPress={openScanner}
              >
                <Camera size={20} color="#fff" />
              </Pressable>
            </View>
            {qrCode ? (
              <View style={styles.qrScannedRow}>
                <CheckCircle size={13} color={colors.success} />
                <Text style={[styles.qrScannedText, { color: colors.success }]} numberOfLines={1}>
                  {qrCode}
                </Text>
              </View>
            ) : (
              <View style={styles.qrHintRow}>
                <Info size={13} color={colors.textMuted} />
                <Text style={[styles.qrHintText, { color: colors.textMuted }]}>
                  A QR code will be auto-generated if left empty
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <Modal visible={showScanner} animationType="slide" onRequestClose={() => setShowScanner(false)}>
        <View style={[styles.scanModal, { backgroundColor: "#000" }]}>
          <CameraView
            style={StyleSheet.absoluteFillObject}
            facing="back"
            onBarcodeScanned={scanDone ? undefined : handleQrScanned}
            barcodeScannerSettings={{
              barcodeTypes: ["qr", "code128", "code39", "ean13", "ean8", "upc_a", "upc_e"],
            }}
          />
          <View style={StyleSheet.absoluteFillObject}>
            <View style={[styles.modalTop, { paddingTop: (Platform.OS === "web" ? 67 : insets.top) + 16 }]}>
              <Pressable onPress={() => setShowScanner(false)} style={styles.modalClose}>
                <X size={24} color="#fff" />
              </Pressable>
              <Text style={styles.modalTitle}>Scan Product QR / Barcode</Text>
              <View style={{ width: 40 }} />
            </View>

            <View style={styles.scanArea}>
              <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} />
              <View style={{ flexDirection: "row", height: SCAN_SIZE }}>
                <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} />
                <View style={[styles.scanFrame, { width: SCAN_SIZE, height: SCAN_SIZE }]}>
                  <View style={[styles.corner, styles.topLeft, { borderColor: colors.tint }]} />
                  <View style={[styles.corner, styles.topRight, { borderColor: colors.tint }]} />
                  <View style={[styles.corner, styles.bottomLeft, { borderColor: colors.tint }]} />
                  <View style={[styles.corner, styles.bottomRight, { borderColor: colors.tint }]} />
                </View>
                <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} />
              </View>
              <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)" }} />
            </View>

            <View style={styles.modalBottom}>
              <Text style={styles.modalHint}>Point camera at any QR code or barcode on the product</Text>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16 },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, textAlign: "center", fontSize: 17, fontFamily: "Inter_700Bold" },
  saveBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 10, minWidth: 60, alignItems: "center" },
  saveBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  scroll: { paddingHorizontal: 20, paddingTop: 8 },
  form: { gap: 20 },
  field: { gap: 8 },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  inputWrap: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, height: 54, justifyContent: "center" },
  input: { fontSize: 16, fontFamily: "Inter_400Regular", flex: 1 },
  qrRow: { flexDirection: "row", gap: 10 },
  qrInputWrap: { flex: 1, flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, height: 54 },
  clearQr: { padding: 4 },
  scanQrBtn: { width: 54, height: 54, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  qrScannedRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  qrScannedText: { fontSize: 12, fontFamily: "Inter_500Medium", flex: 1 },
  qrHintRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  qrHintText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  scanModal: { flex: 1 },
  modalTop: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 12 },
  modalClose: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  modalTitle: { flex: 1, textAlign: "center", color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  scanArea: { flex: 1 },
  scanFrame: { position: "relative" },
  corner: { position: "absolute", width: 28, height: 28, borderWidth: 3 },
  topLeft: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 4 },
  topRight: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 4 },
  bottomLeft: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 4 },
  bottomRight: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 4 },
  modalBottom: { paddingHorizontal: 24, paddingVertical: 32, alignItems: "center" },
  modalHint: { color: "rgba(255,255,255,0.75)", fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
