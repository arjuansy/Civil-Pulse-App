import React, { useMemo, useState } from "react";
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
import { Camera, MapPin, Trash2, X, ZoomIn } from "lucide-react-native";
import { CivicReport, ReportCategory, ReportSeverity } from "../domain/reports";
import { saveReportFile } from "../storage/reportFileManager";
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

interface NewReportModalProps {
  visible: boolean;
  userCoords: { latitude: number; longitude: number } | null;
  onClose: () => void;
  onOpenLiveCamera: () => void;
  capturedPhotoUri: string | null;
  onClearPhoto: () => void;
  onReportCreated: (newReport: CivicReport) => void;
}

const MAX_TITLE_LENGTH = 80;
const MAX_DESC_LENGTH = 400;

const CATEGORIES: { key: ReportCategory; label: string; desc: string }[] = [
  { key: "Jalan", label: "Jalan & Drainase", desc: "Jalan berlubang, gorong-gorong tersumbat" },
  { key: "Banjir", label: "Banjir & Genangan", desc: "Luapan air sungai, genangan tinggi" },
  { key: "Fasilitas", label: "Fasilitas Publik", desc: "PJU padam, trotoar amblas, taman rusak" },
];

const SEVERITIES: { key: ReportSeverity; label: string }[] = [
  { key: "Rendah", label: "Rendah" },
  { key: "Sedang", label: "Sedang" },
  { key: "Tinggi", label: "Tinggi (Darurat)" },
];

export function NewReportModal({
  visible,
  userCoords,
  onClose,
  onOpenLiveCamera,
  capturedPhotoUri,
  onClearPhoto,
  onReportCreated,
}: NewReportModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [category, setCategory] = useState<ReportCategory>("Jalan");
  const [severity, setSeverity] = useState<ReportSeverity>("Sedang");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPhotoPreviewOpen, setIsPhotoPreviewOpen] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; description?: string; submit?: string }>({});

  const validate = (): boolean => {
    const nextErrors: { title?: string; description?: string } = {};
    if (!title.trim()) {
      nextErrors.title = "Judul laporan wajib diisi secara singkat.";
    } else if (title.trim().length < 5) {
      nextErrors.title = "Judul laporan minimal 5 karakter.";
    }

    if (!description.trim()) {
      nextErrors.description = "Deskripsi kondisi lapangan wajib diisi.";
    } else if (description.trim().length < 10) {
      nextErrors.description = "Berikan deskripsi minimal 10 karakter agar petugas mudah menindaklanjuti.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!validate()) return;

    try {
      setIsSubmitting(true);
      setErrors({});
      const reportId = `lapor-${Date.now()}`;
      const lat = userCoords?.latitude ?? -6.9175;
      const lng = userCoords?.longitude ?? 107.6191;

      const reportObject: CivicReport = {
        id: reportId,
        title: title.trim(),
        category,
        severity,
        description: description.trim(),
        latitude: lat,
        longitude: lng,
        reportedAt: "Baru saja",
        status: "Menunggu Verifikasi",
        photoUri: capturedPhotoUri ?? undefined,
      };

      const fileName = `laporan_${reportId}.json`;
      await saveReportFile(fileName, JSON.stringify(reportObject, null, 2));

      onReportCreated(reportObject);

      setTitle("");
      setDescription("");
      setCategory("Jalan");
      setSeverity("Sedang");
      setErrors({});
      setIsPhotoPreviewOpen(false);
      onClearPhoto();
      onClose();

      if (Platform.OS !== "web") {
        Alert.alert(
          "Laporan Terkirim",
          "Terima kasih atas partisipasi Anda. Laporan telah tercatat dan siap diverifikasi.",
        );
      }
    } catch (error) {
      console.error("Gagal menyimpan laporan baru:", error);
      setErrors({
        submit: "Terjadi kendala saat menyimpan laporan. Silakan coba beberapa saat lagi.",
      });
    } finally {
      setIsSubmitting(false);
    }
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
        {/* Header Bar */}
        <View
          style={[
            styles.headerWrap,
            { paddingTop: Platform.OS === "android" ? Math.max(insets.top, 0) : 0 },
          ]}
        >
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Buat Laporan Baru</Text>
              <Text style={styles.headerSubtitle}>Bantu percepat perbaikan fasilitas kota</Text>
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && styles.pressablePressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Tutup formulir buat laporan"
            >
              <X color={colors.textSecondary} size={20} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          style={styles.scrollContent}
          contentContainerStyle={styles.scrollInner}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {errors.submit ? (
            <View style={styles.submitErrorBanner} accessibilityRole="alert">
              <Text style={styles.submitErrorText}>{errors.submit}</Text>
            </View>
          ) : null}

          {/* Langkah 1: Kategori */}
          <View style={styles.formSection}>
            <Text style={styles.sectionHeading}>1. KATEGORI KERUSAKAN</Text>
            <View style={styles.categoryGrid} accessibilityRole="radiogroup">
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat.key;
                return (
                  <Pressable
                    key={cat.key}
                    style={({ pressed }) => [
                      styles.categoryCard,
                      isSelected && styles.categoryCardSelected,
                      pressed && styles.pressablePressed,
                    ]}
                    onPress={() => setCategory(cat.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${cat.label}: ${cat.desc}`}
                  >
                    <View style={styles.radioRow}>
                      <View
                        style={[
                          styles.radioDot,
                          isSelected && styles.radioDotSelected,
                        ]}
                      />
                      <Text
                        style={[
                          styles.categoryName,
                          isSelected && styles.categoryNameSelected,
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </View>
                    <Text style={styles.categoryDesc}>{cat.desc}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Langkah 2: Bukti Foto Kamera */}
          <View style={styles.formSection}>
            <Text style={styles.sectionHeading}>2. FOTO BUKTI LAPANGAN (OPSIONAL)</Text>
            {capturedPhotoUri ? (
              <View style={styles.photoPreviewBox}>
                <Pressable
                  style={styles.photoTapArea}
                  onPress={() => setIsPhotoPreviewOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Lihat foto bukti dalam ukuran penuh"
                >
                  <Image
                    source={{ uri: capturedPhotoUri }}
                    style={styles.photoPreview}
                    resizeMode="cover"
                  />
                  <View style={styles.photoOverlayBadge}>
                    <ZoomIn color={LightColors.textInverse} size={13} />
                    <Text style={styles.photoOverlayText}>Ketuk untuk lihat foto</Text>
                  </View>
                </Pressable>
                <View style={styles.photoActionsRow}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.removePhotoBtn,
                      pressed && styles.pressablePressed,
                    ]}
                    onPress={onClearPhoto}
                    accessibilityRole="button"
                    accessibilityLabel="Hapus foto bukti"
                  >
                    <Trash2 color={LightColors.textInverse} size={16} />
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [
                      styles.retakeBtn,
                      pressed && styles.pressablePressed,
                    ]}
                    onPress={onOpenLiveCamera}
                    accessibilityRole="button"
                    accessibilityLabel="Ambil ulang foto bukti"
                  >
                    <Text style={styles.retakeBtnText}>Ambil Ulang</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                style={({ pressed }) => [
                  styles.cameraTriggerBox,
                  pressed && styles.pressablePressed,
                ]}
                onPress={onOpenLiveCamera}
                accessibilityRole="button"
                accessibilityLabel="Buka kamera untuk mengambil foto bukti"
              >
                <View style={styles.cameraIconCircle}>
                  <Camera color={colors.primary} size={24} />
                </View>
                <Text style={styles.cameraTriggerTitle}>Ambil Foto di Lokasi</Text>
                <Text style={styles.cameraTriggerSub}>
                  Foto langsung membantu petugas memverifikasi kondisi kerusakan lebih cepat
                </Text>
              </Pressable>
            )}
          </View>

          {/* Langkah 3: Konfirmasi Lokasi GPS */}
          <View style={styles.formSection}>
            <Text style={styles.sectionHeading}>3. LOKASI KEJADIAN</Text>
            <View style={styles.locationConfirmBox}>
              <View style={styles.locationIconWrap}>
                <MapPin color={colors.primary} size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.locationTitle}>
                  {userCoords ? "Koordinat GPS Terkunci" : "Menggunakan Lokasi Kota Default"}
                </Text>
                <Text style={styles.locationCoords}>
                  {userCoords
                    ? `${userCoords.latitude.toFixed(5)}, ${userCoords.longitude.toFixed(5)}`
                    : "-6.91750, 107.61910 · Aktifkan GPS di tab Peta untuk akurasi lebih tinggi"}
                </Text>
              </View>
            </View>
          </View>

          {/* Langkah 4: Rincian & Prioritas */}
          <View style={styles.formSection}>
            <Text style={styles.sectionHeading}>4. DETAIL LAPORAN</Text>

            <View style={styles.labelRow}>
              <Text style={styles.inputLabel}>
                Judul Laporan <Text style={styles.requiredMark}>*</Text>
              </Text>
              <Text style={styles.charCount}>
                {title.length}/{MAX_TITLE_LENGTH}
              </Text>
            </View>
            <TextInput
              style={[styles.textInput, errors.title && styles.textInputError]}
              placeholder="Contoh: Aspal amblas depan halte bus"
              placeholderTextColor={colors.textMuted}
              value={title}
              maxLength={MAX_TITLE_LENGTH}
              onChangeText={(val) => {
                setTitle(val);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              accessibilityLabel="Judul laporan singkat"
            />
            {errors.title ? (
              <Text style={styles.inlineError} accessibilityRole="alert">
                {errors.title}
              </Text>
            ) : null}

            <View style={styles.labelRow}>
              <Text style={styles.inputLabel}>
                Deskripsi Kondisi <Text style={styles.requiredMark}>*</Text>
              </Text>
              <Text style={styles.charCount}>
                {description.length}/{MAX_DESC_LENGTH}
              </Text>
            </View>
            <TextInput
              style={[
                styles.textInput,
                styles.textArea,
                errors.description && styles.textInputError,
              ]}
              placeholder="Jelaskan dampak kerusakan, perkiraan ukuran, atau potensi bahaya..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={4}
              maxLength={MAX_DESC_LENGTH}
              value={description}
              onChangeText={(val) => {
                setDescription(val);
                if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              accessibilityLabel="Deskripsi kondisi lapangan"
            />
            {errors.description ? (
              <Text style={styles.inlineError} accessibilityRole="alert">
                {errors.description}
              </Text>
            ) : null}

            <Text style={styles.inputLabel}>Tingkat Urgensi</Text>
            <View style={styles.severityRow} accessibilityRole="radiogroup">
              {SEVERITIES.map((s) => {
                const isSelected = severity === s.key;
                return (
                  <Pressable
                    key={s.key}
                    style={({ pressed }) => [
                      styles.severityChip,
                      isSelected && styles.severityChipSelected,
                      pressed && styles.pressablePressed,
                    ]}
                    onPress={() => setSeverity(s.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`Tingkat urgensi ${s.label}`}
                  >
                    <Text
                      style={[
                        styles.severityText,
                        isSelected && styles.severityTextSelected,
                      ]}
                    >
                      {s.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* Submit Bar */}
        <View
          style={[
            styles.submitBarWrap,
            { paddingBottom: Math.max(insets.bottom, Spacing.base) },
          ]}
        >
          <View style={styles.submitBar}>
            <Pressable
              style={({ pressed }) => [
                styles.submitButton,
                isSubmitting && { opacity: 0.6 },
                pressed && !isSubmitting && styles.pressablePressed,
              ]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="Kirim laporan kerusakan"
            >
              <Text style={styles.submitButtonText}>
                {isSubmitting ? "Mengirim Laporan..." : "Kirim Laporan"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Modal Pratinjau Foto Layar Penuh */}
        <Modal
          visible={isPhotoPreviewOpen && Boolean(capturedPhotoUri)}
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

            {capturedPhotoUri ? (
              <Pressable
                style={styles.lightboxImageWrap}
                onPress={() => setIsPhotoPreviewOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Ketuk untuk menutup pratinjau foto"
              >
                <Image
                  source={{ uri: capturedPhotoUri }}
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
      minHeight: 64,
      paddingHorizontal: Spacing.lg,
      paddingVertical: Spacing.sm,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Spacing.sm,
    },
    headerTitle: {
      ...Typography.h2,
      color: colors.textPrimary,
    },
    headerSubtitle: {
      ...Typography.caption,
      color: colors.primary,
    },
    closeBtn: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.bgSubtle,
      alignItems: "center",
      justifyContent: "center",
    },
    pressablePressed: {
      opacity: 0.8,
    },
    scrollContent: {
      flex: 1,
    },
    scrollInner: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      padding: Spacing.base,
      paddingBottom: Spacing.xl,
    },
    submitErrorBanner: {
      backgroundColor: colors.criticalSurface,
      borderWidth: 1,
      borderColor: colors.criticalBorder,
      borderRadius: Radius.md,
      padding: Spacing.md,
      marginBottom: Spacing.base,
    },
    submitErrorText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.criticalText,
      lineHeight: 19,
    },
    formSection: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      marginBottom: Spacing.base,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      ...Shadow.card,
    },
    sectionHeading: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
      letterSpacing: 0.6,
      marginBottom: Spacing.md,
    },
    categoryGrid: {
      gap: Spacing.sm,
    },
    categoryCard: {
      minHeight: Size.touchTarget,
      padding: Spacing.md,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSubtle,
    },
    categoryCardSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.mintLight,
    },
    radioRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      marginBottom: 2,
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
    categoryName: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.textPrimary,
    },
    categoryNameSelected: {
      color: colors.primary,
    },
    categoryDesc: {
      ...Typography.caption,
      color: colors.textSecondary,
      paddingLeft: 24,
      marginTop: 2,
    },
    cameraTriggerBox: {
      borderWidth: 2,
      borderColor: colors.borderDefault,
      borderStyle: "dashed",
      borderRadius: Radius.md,
      padding: Spacing.lg,
      alignItems: "center",
      backgroundColor: colors.bgSubtle,
      minHeight: 132,
      justifyContent: "center",
    },
    cameraIconCircle: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: colors.mintLight,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: Spacing.sm,
    },
    cameraTriggerTitle: {
      ...Typography.h3,
      color: colors.textPrimary,
    },
    cameraTriggerSub: {
      ...Typography.caption,
      color: colors.textSecondary,
      textAlign: "center",
      marginTop: 4,
      maxWidth: 280,
    },
    photoPreviewBox: {
      borderRadius: Radius.md,
      overflow: "hidden",
      height: 200,
      position: "relative",
    },
    photoTapArea: {
      width: "100%",
      height: "100%",
    },
    photoPreview: {
      width: "100%",
      height: "100%",
    },
    photoOverlayBadge: {
      position: "absolute",
      top: 10,
      left: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: Radius.sm,
      backgroundColor: "rgba(18, 76, 61, 0.88)",
    },
    photoOverlayText: {
      color: LightColors.textInverse,
      fontSize: 12,
      fontWeight: "700",
    },
    photoActionsRow: {
      position: "absolute",
      bottom: 10,
      right: 10,
      flexDirection: "row",
      gap: Spacing.sm,
    },
    removePhotoBtn: {
      width: 48,
      height: 48,
      borderRadius: Radius.sm,
      backgroundColor: "rgba(180, 35, 35, 0.88)",
      alignItems: "center",
      justifyContent: "center",
    },
    retakeBtn: {
      minHeight: 48,
      paddingHorizontal: Spacing.md,
      borderRadius: Radius.sm,
      backgroundColor: "rgba(0,0,0,0.78)",
      alignItems: "center",
      justifyContent: "center",
    },
    retakeBtnText: {
      color: LightColors.textInverse,
      fontSize: 12,
      fontWeight: "700",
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
    locationConfirmBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: Radius.md,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    locationIconWrap: {
      width: 40,
      height: 40,
      borderRadius: Radius.sm,
      backgroundColor: colors.mintLight,
      alignItems: "center",
      justifyContent: "center",
    },
    locationTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.textPrimary,
    },
    locationCoords: {
      fontSize: 12,
      lineHeight: 18,
      color: colors.textSecondary,
      marginTop: 2,
    },
    labelRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 10,
      marginBottom: 6,
    },
    inputLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.textPrimary,
      marginTop: 8,
      marginBottom: 6,
    },
    requiredMark: {
      color: colors.criticalText,
      fontWeight: "700",
    },
    charCount: {
      fontSize: 12,
      color: colors.textMuted,
      ...Typography.tabularNums,
    },
    textInput: {
      minHeight: Size.inputHeight,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      borderRadius: Radius.sm,
      paddingHorizontal: Spacing.md,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.textPrimary,
    },
    textInputError: {
      borderColor: colors.criticalText,
      borderWidth: 1.5,
    },
    textArea: {
      minHeight: 96,
      textAlignVertical: "top",
    },
    inlineError: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.criticalText,
      marginTop: 4,
      marginBottom: 4,
      lineHeight: 17,
    },
    severityRow: {
      flexDirection: "row",
      gap: Spacing.sm,
      marginTop: 4,
    },
    severityChip: {
      flex: 1,
      minHeight: Size.touchTarget,
      paddingVertical: 12,
      paddingHorizontal: 6,
      borderRadius: Radius.sm,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      alignItems: "center",
      justifyContent: "center",
    },
    severityChipSelected: {
      backgroundColor: colors.mintLight,
      borderColor: colors.primary,
    },
    severityText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.textSecondary,
      textAlign: "center",
    },
    severityTextSelected: {
      color: colors.primary,
      fontWeight: "700",
    },
    submitBarWrap: {
      backgroundColor: colors.bgSurface,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
      paddingTop: Spacing.md,
      paddingHorizontal: Spacing.base,
    },
    submitBar: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
    },
    submitButton: {
      height: Size.buttonHeight,
      borderRadius: Radius.sm,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      ...Shadow.card,
    },
    submitButtonText: {
      color: colors.textInverse,
      fontSize: 15,
      fontWeight: "800",
      letterSpacing: 0.2,
    },
  });
