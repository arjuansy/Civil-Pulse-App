import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CameraType, CameraView } from "expo-camera";
import { RefreshCw, X } from "lucide-react-native";
import { saveReportPhoto } from "../storage/reportFileManager";
import { LightColors, Radius, Spacing, Typography } from "../design/tokens";

interface CivicCameraModalProps {
  visible: boolean;
  onClose: () => void;
  onPhotoSaved: (fileInfo: { fileName: string; localUri: string }) => void;
}

export function CivicCameraModal({
  visible,
  onClose,
  onPhotoSaved,
}: CivicCameraModalProps) {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>("back");
  const [isCapturing, setIsCapturing] = useState(false);

  const toggleCameraFacing = () => {
    setFacing((current) => (current === "back" ? "front" : "back"));
  };

  const handleCapture = async () => {
    if (!cameraRef.current || isCapturing) return;

    try {
      setIsCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });

      if (photo?.uri) {
        const savedFile = await saveReportPhoto(
          photo.uri,
          `bukti_kamera_${Date.now()}.jpg`,
        );

        // Langsung kembali ke form laporan tanpa pop-up penghambat
        onPhotoSaved(savedFile);
        onClose();
      }
    } catch (error) {
      console.error("[Camera] Gagal mengambil foto:", error);
      Alert.alert(
        "Gagal Mengambil Foto",
        "Terjadi kesalahan saat memproses gambar dari kamera. Silakan coba lagi.",
      );
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="fullScreen"
    >
      <View style={styles.container}>
        <CameraView ref={cameraRef} facing={facing} style={StyleSheet.absoluteFill}>
          {/* ── TOP OVERLAY ───────────────────────────────────────────── */}
          <View
            style={[
              styles.topOverlay,
              { paddingTop: Math.max(insets.top + Spacing.md, Spacing.xl) },
            ]}
          >
            <View style={styles.statusPill} accessibilityRole="text">
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>KAMERA AKTIF</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup kamera"
              style={({ pressed }) => [styles.controlBtn, pressed && styles.controlBtnPressed]}
              onPress={onClose}
            >
              <X color={LightColors.textInverse} size={20} />
            </Pressable>
          </View>

          {/* ── FOCUS GUIDE ───────────────────────────────────────────── */}
          <View style={styles.focusArea}>
            <View style={styles.focusFrame}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
            </View>
            <View style={styles.focusHintContainer}>
              <Text style={styles.focusHint}>
                Arahkan kamera ke titik kerusakan atau lokasi bencana
              </Text>
            </View>
          </View>

          {/* ── BOTTOM CONTROLS ───────────────────────────────────────── */}
          <View
            style={[
              styles.bottomControls,
              { paddingBottom: Math.max(insets.bottom + Spacing.lg, Spacing.xxl) },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ganti kamera depan atau belakang"
              style={({ pressed }) => [styles.controlBtn, pressed && styles.controlBtnPressed]}
              onPress={toggleCameraFacing}
            >
              <RefreshCw color={LightColors.textInverse} size={20} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ambil foto bukti laporan"
              style={({ pressed }) => [
                styles.shutterOuter,
                isCapturing && styles.shutterDisabled,
                pressed && !isCapturing && styles.shutterPressed,
              ]}
              onPress={handleCapture}
              disabled={isCapturing}
            >
              {isCapturing ? (
                <ActivityIndicator color={LightColors.primary} size="small" />
              ) : (
                <View style={styles.shutterInner} />
              )}
            </Pressable>

            <View style={{ width: 48 }} />
          </View>
        </CameraView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  topOverlay: {
    paddingHorizontal: Spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: "rgba(0,0,0,0.65)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: LightColors.cameraLiveDot,
  },
  statusText: {
    color: LightColors.textInverse,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  controlBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(0,0,0,0.60)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.20)",
  },
  controlBtnPressed: {
    opacity: 0.7,
  },
  focusArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.base,
  },
  focusFrame: {
    width: 240,
    height: 240,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 24,
    height: 24,
    borderColor: "rgba(255,255,255,0.85)",
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
  focusHintContainer: {
    paddingHorizontal: Spacing.base,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: "rgba(0,0,0,0.62)",
    maxWidth: 280,
  },
  focusHint: {
    ...Typography.caption,
    color: LightColors.textInverse,
    textAlign: "center",
  },
  bottomControls: {
    paddingHorizontal: Spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: LightColors.textInverse,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  shutterInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: LightColors.textInverse,
  },
  shutterDisabled: {
    opacity: 0.45,
  },
  shutterPressed: {
    transform: [{ scale: 0.94 }],
  },
});
