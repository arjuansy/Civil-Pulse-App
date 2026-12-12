import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MapPin, Save, Trash2, X, ZoomIn } from "lucide-react-native";
import {
  CivicReport,
  ReportSeverity,
  ReportStatus,
} from "../domain/reports";
import {
  LightColors,
  Radius,
  Shadow,
  Size,
  Spacing,
  ThemeColors,
  Typography,
} from "../design/tokens";
import { useTheme } from "../design/ThemeContext";
import type { ReportModerationPatch } from "../store/useCivicStore";

interface AdminReportModerationModalProps {
  visible: boolean;
  report: CivicReport | null;
  distance: string;
  onClose: () => void;
  onSaveModeration: (reportId: string, patch: ReportModerationPatch) => void;
  onDeleteReport: (reportId: string) => void;
  onFocusMap?: () => void;
}

const STATUS_OPTIONS: ReportStatus[] = [
  "Menunggu Verifikasi",
  "Sedang Ditangani",
  "Selesai",
];

const SEVERITY_OPTIONS: ReportSeverity[] = ["Rendah", "Sedang", "Tinggi"];

export function AdminReportModerationModal({
  visible,
  report,
  distance,
  onClose,
  onSaveModeration,
  onDeleteReport,
  onFocusMap,
}: AdminReportModerationModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [status, setStatus] = useState<ReportStatus>("Menunggu Verifikasi");
  const [severity, setSeverity] = useState<ReportSeverity>("Sedang");
  const [adminNote, setAdminNote] = useState("");
  const [isPhotoPreviewOpen, setIsPhotoPreviewOpen] = useState(false);

  useEffect(() => {
    if (!report) return;
    setStatus(report.status ?? "Menunggu Verifikasi");
    setSeverity(report.severity);
    setAdminNote(report.adminNote ?? "");
    setIsPhotoPreviewOpen(false);
  }, [report]);

  if (!report) return null;

  const handleSave = () => {
    onSaveModeration(report.id, {
      status,
      severity,
      adminNote: adminNote.trim(),
    });
    onClose();
  };

  const confirmDelete = () => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(`Hapus laporan "${report.title}" secara permanen?`)) {
        onDeleteReport(report.id);
        onClose();
      }
      return;
    }

    Alert.alert(
      "Hapus Laporan",
      `Apakah Anda yakin ingin menghapus laporan "${report.title}" (misalnya karena duplikat atau tidak valid)?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus Laporan",
          style: "destructive",
          onPress: () => {
            onDeleteReport(report.id);
            onClose();
          },
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Header */}
        <View
          style={[
            styles.headerWrap,
            { paddingTop: Platform.OS === "android" ? Math.max(insets.top, 0) : 0 },
          ]}
        >
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerBadge}>MODERASI LAPORAN ADMIN</Text>
              <Text style={styles.headerTitle} numberOfLines={2}>
                {report.title}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Tutup modal moderasi laporan"
            >
              <X color={colors.textSecondary} size={20} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          style={styles.scrollBody}
          contentContainerStyle={styles.scrollInner}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Photo Evidence */}
          {report.photoUri ? (
            <Pressable
              style={styles.photoBox}
              onPress={() => setIsPhotoPreviewOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Lihat foto bukti laporan dalam ukuran penuh"
            >
              <Image
                source={{ uri: report.photoUri }}
                style={styles.photo}
                resizeMode="cover"
              />
              <View style={styles.photoBadge}>
                <ZoomIn color={LightColors.textInverse} size={13} />
                <Text style={styles.photoBadgeText}>Ketuk untuk perbesar</Text>
              </View>
            </Pressable>
          ) : null}

          {/* Citizen Report Summary */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>RINGKASAN LAPORAN WARGA</Text>
            <Text style={styles.descText}>{report.description}</Text>
            <View style={styles.metaGrid}>
              <Text style={styles.metaLine}>
                Kategori: <Text style={styles.metaStrong}>{report.category}</Text> · Dilaporkan:{" "}
                <Text style={styles.metaStrong}>{report.reportedAt}</Text>
              </Text>
              <Text style={[styles.metaLine, Typography.tabularNums]}>
                Koordinat: {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)} ({distance})
              </Text>
            </View>
            {onFocusMap ? (
              <Pressable
                style={({ pressed }) => [styles.mapLinkBtn, pressed && styles.pressed]}
                onPress={() => {
                  onClose();
                  onFocusMap();
                }}
                accessibilityRole="button"
                accessibilityLabel="Lihat titik laporan di peta hotspot"
              >
                <MapPin color={colors.primary} size={15} />
                <Text style={styles.mapLinkText}>Lihat Lokasi di Peta</Text>
              </Pressable>
            ) : null}
          </View>

          {/* Status Selector */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>1. STATUS PENANGANAN</Text>
            <View style={styles.optionStack} accessibilityRole="radiogroup">
              {STATUS_OPTIONS.map((item) => {
                const selected = status === item;
                return (
                  <Pressable
                    key={item}
                    style={({ pressed }) => [
                      styles.radioCard,
                      selected && styles.radioCardSelected,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => setStatus(item)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={`Ubah status menjadi ${item}`}
                  >
                    <View
                      style={[
                        styles.radioDot,
                        selected && styles.radioDotSelected,
                      ]}
                    />
                    <Text
                      style={[
                        styles.radioText,
                        selected && styles.radioTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Severity Selector */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>2. TINGKAT URGENSI</Text>
            <View style={styles.chipRow} accessibilityRole="radiogroup">
              {SEVERITY_OPTIONS.map((item) => {
                const selected = severity === item;
                return (
                  <Pressable
                    key={item}
                    style={({ pressed }) => [
                      styles.severityChip,
                      selected && styles.severityChipSelected,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => setSeverity(item)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={`Ubah urgensi menjadi ${item}`}
                  >
                    <Text
                      style={[
                        styles.severityChipText,
                        selected && styles.severityChipTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Officer Note */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>3. CATATAN TINDAK LANJUT PETUGAS</Text>
            <TextInput
              style={styles.noteInput}
              value={adminNote}
              onChangeText={setAdminNote}
              multiline
              numberOfLines={3}
              maxLength={280}
              placeholder="Contoh: Tim PU telah dikerahkan untuk penanganan sementara..."
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Catatan tindak lanjut petugas"
            />
            <Text style={[styles.charCount, Typography.tabularNums]}>
              {adminNote.length}/280 karakter
            </Text>
          </View>

          {/* Danger Zone */}
          <Pressable
            style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
            onPress={confirmDelete}
            accessibilityRole="button"
            accessibilityLabel="Hapus laporan ini dari sistem"
          >
            <Trash2 color={colors.criticalText} size={17} />
            <Text style={styles.deleteBtnText}>Hapus Laporan (Moderasi Spam/Duplikat)</Text>
          </Pressable>
        </ScrollView>

        {/* Footer Save Bar */}
        <View
          style={[
            styles.footerWrap,
            { paddingBottom: Math.max(insets.bottom, Spacing.base) },
          ]}
        >
          <View style={styles.footerInner}>
            <Pressable
              style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}
              onPress={handleSave}
              accessibilityRole="button"
              accessibilityLabel="Simpan perubahan moderasi laporan"
            >
              <Save color={colors.textInverse} size={17} />
              <Text style={styles.saveBtnText}>Simpan Perubahan Status</Text>
            </Pressable>
          </View>
        </View>

        {/* Fullscreen Photo Lightbox */}
        <Modal
          visible={isPhotoPreviewOpen && Boolean(report.photoUri)}
          transparent
          animationType="fade"
          onRequestClose={() => setIsPhotoPreviewOpen(false)}
        >
          <View style={styles.lightboxBackdrop}>
            <Pressable
              style={[
                styles.lightboxCloseBtn,
                { top: Math.max(insets.top + Spacing.md, Spacing.xl) },
              ]}
              onPress={() => setIsPhotoPreviewOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Tutup pratinjau foto"
            >
              <X color={LightColors.textInverse} size={22} />
            </Pressable>
            {report.photoUri ? (
              <Pressable
                style={styles.lightboxImageWrap}
                onPress={() => setIsPhotoPreviewOpen(false)}
              >
                <Image
                  source={{ uri: report.photoUri }}
                  style={styles.lightboxImage}
                  resizeMode="contain"
                />
              </Pressable>
            ) : null}
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bgMain,
    },
    headerWrap: {
      backgroundColor: colors.bgSurface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    header: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      paddingHorizontal: Spacing.lg,
      paddingVertical: Spacing.md,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Spacing.sm,
    },
    headerBadge: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.warningText,
      letterSpacing: 0.6,
      marginBottom: 2,
    },
    headerTitle: {
      ...Typography.h2,
      fontSize: 17,
      color: colors.textPrimary,
    },
    closeBtn: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.bgSubtle,
      alignItems: "center",
      justifyContent: "center",
    },
    scrollBody: {
      flex: 1,
    },
    scrollInner: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      padding: Spacing.base,
      gap: Spacing.base,
      paddingBottom: Spacing.xl,
    },
    photoBox: {
      height: 190,
      borderRadius: Radius.lg,
      overflow: "hidden",
      backgroundColor: colors.bgSubtle,
    },
    photo: {
      width: "100%",
      height: "100%",
    },
    photoBadge: {
      position: "absolute",
      bottom: 10,
      left: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: Radius.sm,
      backgroundColor: "rgba(0,0,0,0.75)",
    },
    photoBadgeText: {
      color: LightColors.textInverse,
      fontSize: 12,
      fontWeight: "700",
    },
    card: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      ...Shadow.card,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
      letterSpacing: 0.5,
      marginBottom: Spacing.sm + 2,
    },
    descText: {
      ...Typography.body,
      color: colors.textPrimary,
      marginBottom: Spacing.sm,
    },
    metaGrid: {
      gap: 4,
      paddingTop: Spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    metaLine: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    metaStrong: {
      fontWeight: "700",
      color: colors.textPrimary,
    },
    mapLinkBtn: {
      marginTop: Spacing.md,
      minHeight: Size.buttonHeightSm,
      borderRadius: Radius.sm,
      backgroundColor: colors.mintLight,
      borderWidth: 1,
      borderColor: colors.sageSoft,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    mapLinkText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.primary,
    },
    optionStack: {
      gap: Spacing.sm,
    },
    radioCard: {
      minHeight: Size.touchTarget,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSubtle,
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm + 2,
    },
    radioCardSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.mintLight,
    },
    radioDot: {
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: colors.textMuted,
    },
    radioDotSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primary,
    },
    radioText: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.textPrimary,
    },
    radioTextSelected: {
      color: colors.primary,
      fontWeight: "700",
    },
    chipRow: {
      flexDirection: "row",
      gap: Spacing.sm,
    },
    severityChip: {
      flex: 1,
      minHeight: Size.touchTarget,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSubtle,
      alignItems: "center",
      justifyContent: "center",
    },
    severityChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    severityChipText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.textSecondary,
    },
    severityChipTextSelected: {
      color: colors.textInverse,
    },
    noteInput: {
      minHeight: 88,
      textAlignVertical: "top",
      borderRadius: Radius.sm,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSubtle,
      padding: Spacing.md,
      fontSize: 14,
      color: colors.textPrimary,
    },
    charCount: {
      marginTop: 6,
      fontSize: 12,
      color: colors.textMuted,
      textAlign: "right",
    },
    deleteBtn: {
      minHeight: Size.buttonHeight,
      borderRadius: Radius.md,
      backgroundColor: colors.criticalSurface,
      borderWidth: 1,
      borderColor: colors.criticalBorder,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
    },
    deleteBtnText: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.criticalText,
    },
    footerWrap: {
      backgroundColor: colors.bgSurface,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
      paddingTop: Spacing.md,
      paddingHorizontal: Spacing.base,
    },
    footerInner: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
    },
    saveBtn: {
      minHeight: Size.buttonHeight,
      borderRadius: Radius.md,
      backgroundColor: colors.primary,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.sm,
    },
    saveBtnText: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.textInverse,
    },
    pressed: {
      opacity: 0.82,
    },
    lightboxBackdrop: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.92)",
      justifyContent: "center",
      alignItems: "center",
    },
    lightboxCloseBtn: {
      position: "absolute",
      right: Spacing.base,
      zIndex: 10,
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: "rgba(255, 255, 255, 0.18)",
      alignItems: "center",
      justifyContent: "center",
    },
    lightboxImageWrap: {
      width: "100%",
      height: "100%",
      justifyContent: "center",
      alignItems: "center",
      padding: Spacing.base,
    },
    lightboxImage: {
      width: "100%",
      height: "80%",
    },
  });
