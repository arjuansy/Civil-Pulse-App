import React, { useMemo, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, ZoomIn } from "lucide-react-native";
import { CivicReport } from "../domain/reports";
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

interface ReportDetailModalProps {
  visible: boolean;
  report: CivicReport | null;
  distance: string;
  onClose: () => void;
  onFocusMap?: () => void;
}

export function ReportDetailModal({
  visible,
  report,
  distance,
  onClose,
  onFocusMap,
}: ReportDetailModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [isPhotoPreviewOpen, setIsPhotoPreviewOpen] = useState(false);

  if (!report) return null;

  const status = report.status ?? "Sedang Ditangani";
  const statusColor =
    status === "Selesai"
      ? colors.success
      : status === "Sedang Ditangani"
      ? colors.warning
      : colors.info;
  const statusTextColor =
    status === "Selesai"
      ? colors.successText
      : status === "Sedang Ditangani"
      ? colors.warningText
      : colors.infoText;
  const statusBg =
    status === "Selesai"
      ? colors.successSurface
      : status === "Sedang Ditangani"
      ? colors.warningSurface
      : colors.infoSurface;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.scrim}>
        <Pressable
          style={styles.scrimTouch}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Tutup panel rincian laporan"
        />
        <View
          style={[
            styles.sheetContainer,
            { paddingBottom: Math.max(insets.bottom + Spacing.base, Spacing.xl) },
          ]}
        >
          <View style={styles.handle} />

          {/* Sheet Header */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.categoryPill,
                    {
                      backgroundColor:
                        report.category === "Jalan"
                          ? colors.criticalSurface
                          : report.category === "Banjir"
                          ? colors.infoSurface
                          : colors.warningSurface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryPillText,
                      {
                        color:
                          report.category === "Jalan"
                            ? colors.criticalText
                            : report.category === "Banjir"
                            ? colors.infoText
                            : colors.warningText,
                      },
                    ]}
                  >
                    {report.category.toUpperCase()}
                  </Text>
                </View>

                <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                  <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                  <Text style={[styles.statusText, { color: statusTextColor }]}>
                    {status}
                  </Text>
                </View>
              </View>

              <Text style={styles.title}>{report.title}</Text>
            </View>

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && styles.btnPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Tutup rincian laporan"
            >
              <X color={colors.textSecondary} size={20} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollBody} showsVerticalScrollIndicator={false}>
            {report.photoUri ? (
              <Pressable
                style={styles.photoContainer}
                onPress={() => setIsPhotoPreviewOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={`Lihat foto bukti laporan ${report.title} dalam ukuran penuh`}
              >
                <Image
                  source={{ uri: report.photoUri }}
                  style={styles.photo}
                  resizeMode="cover"
                />
                <View style={styles.photoTag}>
                  <ZoomIn color={LightColors.textInverse} size={13} />
                  <Text style={styles.photoTagText}>Ketuk untuk lihat foto</Text>
                </View>
              </Pressable>
            ) : null}

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Deskripsi &amp; Situasi Lapangan</Text>
              <Text style={styles.descText}>{report.description}</Text>
            </View>

            {report.adminNote ? (
              <View style={styles.officerNoteCard}>
                <Text style={styles.officerNoteLabel}>Catatan Tindak Lanjut Petugas</Text>
                <Text style={styles.officerNoteText}>{report.adminNote}</Text>
                {report.updatedAt ? (
                  <Text style={styles.officerNoteTime}>{report.updatedAt}</Text>
                ) : null}
              </View>
            ) : null}

            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Jarak dari Anda</Text>
                <Text style={[styles.infoVal, { color: colors.primary, fontWeight: "700" }]}>
                  {distance}
                </Text>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Waktu Dilaporkan</Text>
                <Text style={styles.infoVal}>{report.reportedAt}</Text>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Tingkat Prioritas</Text>
                <Text
                  style={[
                    styles.infoVal,
                    {
                      color:
                        report.severity === "Tinggi"
                          ? colors.criticalText
                          : report.severity === "Sedang"
                          ? colors.warningText
                          : colors.textSecondary,
                      fontWeight: "700",
                    },
                  ]}
                >
                  {report.severity}
                </Text>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Koordinat Lokasi</Text>
                <Text style={[styles.infoVal, Typography.tabularNums]} numberOfLines={1}>
                  {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
                </Text>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Progres Penanganan</Text>
              <View style={styles.timelineBox}>
                <View style={styles.timelineItem}>
                  <View style={[styles.timelineNode, styles.timelineNodeDone]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.timelineTitle}>Laporan Diterima Sistem</Text>
                    <Text style={styles.timelineSub}>
                      Tercatat dengan lokasi dan akun warga terverifikasi
                    </Text>
                  </View>
                </View>
                <View style={styles.timelineLine} />
                <View style={styles.timelineItem}>
                  <View
                    style={[
                      styles.timelineNode,
                      status !== "Menunggu Verifikasi"
                        ? styles.timelineNodeDone
                        : styles.timelineNodePending,
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.timelineTitle}>Disposisi Tim Lapangan</Text>
                    <Text style={styles.timelineSub}>
                      Petugas teknis melakukan inspeksi ke lokasi
                    </Text>
                  </View>
                </View>
                <View style={styles.timelineLine} />
                <View style={styles.timelineItem}>
                  <View
                    style={[
                      styles.timelineNode,
                      status === "Selesai"
                        ? styles.timelineNodeDone
                        : styles.timelineNodePending,
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.timelineTitle}>Perbaikan Tuntas</Text>
                    <Text style={styles.timelineSub}>
                      Infrastruktur kembali aman &amp; berfungsi normal
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </ScrollView>

          <View style={styles.footerRow}>
            {onFocusMap ? (
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryActionBtn,
                  pressed && styles.btnPressed,
                ]}
                onPress={() => {
                  onClose();
                  onFocusMap();
                }}
                accessibilityRole="button"
                accessibilityLabel="Lihat lokasi laporan ini di peta"
              >
                <Text style={styles.secondaryActionText}>Fokuskan di Peta</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={({ pressed }) => [
                styles.primaryActionBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup rincian laporan"
            >
              <Text style={styles.primaryActionText}>Tutup</Text>
            </Pressable>
          </View>
        </View>

        {/* Modal Pratinjau Foto Layar Penuh */}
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
                accessibilityRole="button"
                accessibilityLabel="Ketuk untuk menutup pratinjau foto"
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
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    scrim: {
      flex: 1,
      backgroundColor: colors.scrim,
      justifyContent: "flex-end",
    },
    scrimTouch: {
      flex: 1,
    },
    sheetContainer: {
      backgroundColor: colors.bgSurface,
      borderTopLeftRadius: Radius.xl,
      borderTopRightRadius: Radius.xl,
      paddingHorizontal: Spacing.lg,
      paddingTop: Spacing.md,
      maxHeight: "85%",
      ...Shadow.float,
    },
    handle: {
      width: 40,
      height: 5,
      borderRadius: Radius.pill,
      backgroundColor: colors.borderDefault,
      alignSelf: "center",
      marginBottom: Spacing.md,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: Spacing.sm,
      paddingBottom: Spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    badgeRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: Spacing.sm,
      marginBottom: 6,
    },
    categoryPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
    },
    categoryPillText: {
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 0.4,
    },
    statusBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
    },
    statusDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    statusText: {
      fontSize: 12,
      fontWeight: "700",
    },
    title: {
      ...Typography.h2,
      color: colors.textPrimary,
      letterSpacing: -0.2,
    },
    closeBtn: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.bgSubtle,
      alignItems: "center",
      justifyContent: "center",
    },
    btnPressed: {
      opacity: 0.8,
    },
    scrollBody: {
      marginVertical: Spacing.md,
    },
    photoContainer: {
      marginBottom: Spacing.md,
      borderRadius: Radius.md,
      overflow: "hidden",
      height: 190,
      backgroundColor: colors.bgSubtle,
    },
    photo: {
      width: "100%",
      height: "100%",
    },
    photoTag: {
      position: "absolute",
      bottom: 8,
      left: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: Radius.sm,
      backgroundColor: "rgba(0,0,0,0.72)",
    },
    photoTagText: {
      color: LightColors.textInverse,
      fontSize: 12,
      fontWeight: "600",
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
    section: {
      marginBottom: Spacing.md,
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.textMuted,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 6,
    },
    descText: {
      ...Typography.body,
      color: colors.textPrimary,
    },
    officerNoteCard: {
      backgroundColor: colors.mintLight,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: colors.sageSoft,
      padding: Spacing.md,
      marginBottom: Spacing.md,
      gap: 4,
    },
    officerNoteLabel: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.primary,
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    officerNoteText: {
      fontSize: 13,
      lineHeight: 20,
      color: colors.textPrimary,
      fontWeight: "500",
    },
    officerNoteTime: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 2,
    },
    infoCard: {
      backgroundColor: colors.bgSubtle,
      borderRadius: Radius.md,
      padding: Spacing.md,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      marginBottom: Spacing.md,
    },
    infoRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 6,
      gap: Spacing.sm,
    },
    infoKey: {
      fontSize: 13,
      color: colors.textSecondary,
    },
    infoVal: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.textPrimary,
      flexShrink: 1,
      textAlign: "right",
    },
    infoDivider: {
      height: 1,
      backgroundColor: colors.borderDefault,
    },
    timelineBox: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      padding: Spacing.md,
    },
    timelineItem: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: Spacing.md,
    },
    timelineNode: {
      width: 12,
      height: 12,
      borderRadius: 6,
      marginTop: 5,
    },
    timelineNodeDone: {
      backgroundColor: colors.primary,
    },
    timelineNodePending: {
      backgroundColor: colors.borderDefault,
    },
    timelineLine: {
      width: 2,
      height: 16,
      backgroundColor: colors.borderDefault,
      marginLeft: 5,
      marginVertical: 2,
    },
    timelineTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.textPrimary,
    },
    timelineSub: {
      fontSize: 12,
      lineHeight: 18,
      color: colors.textSecondary,
      marginTop: 2,
    },
    footerRow: {
      flexDirection: "row",
      gap: Spacing.md,
      paddingTop: Spacing.xs,
    },
    primaryActionBtn: {
      flex: 1,
      height: Size.buttonHeight,
      borderRadius: Radius.sm,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryActionText: {
      color: colors.textInverse,
      fontSize: 14,
      fontWeight: "700",
    },
    secondaryActionBtn: {
      flex: 1,
      height: Size.buttonHeight,
      borderRadius: Radius.sm,
      backgroundColor: colors.mintLight,
      borderWidth: 1,
      borderColor: colors.sageSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryActionText: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: "700",
    },
  });
