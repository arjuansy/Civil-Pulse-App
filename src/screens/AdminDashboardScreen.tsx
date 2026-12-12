import React, { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  MapPin,
  Siren,
  Wrench,
} from "lucide-react-native";
import { CivicReport } from "../domain/reports";
import { DisasterAlert } from "../domain/disasterAlerts";
import { CivicUserSession } from "../storage/secureStore";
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

interface AdminDashboardScreenProps {
  activeSession: CivicUserSession;
  reports: CivicReport[];
  alerts: DisasterAlert[];
  onOpenModerationQueue: () => void;
  onOpenAlertsManager: () => void;
  onOpenHotspotMap: () => void;
  onSelectReportToModerate: (report: CivicReport) => void;
}

export function AdminDashboardScreen({
  activeSession,
  reports,
  alerts,
  onOpenModerationQueue,
  onOpenAlertsManager,
  onOpenHotspotMap,
  onSelectReportToModerate,
}: AdminDashboardScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const stats = useMemo(() => {
    const waiting = reports.filter(
      (r) => (r.status ?? "Menunggu Verifikasi") === "Menunggu Verifikasi",
    ).length;
    const inProgress = reports.filter((r) => r.status === "Sedang Ditangani").length;
    const resolved = reports.filter((r) => r.status === "Selesai").length;
    const highUrgency = reports.filter((r) => r.severity === "Tinggi").length;

    const byCategory = {
      Jalan: reports.filter((r) => r.category === "Jalan").length,
      Banjir: reports.filter((r) => r.category === "Banjir").length,
      Fasilitas: reports.filter((r) => r.category === "Fasilitas").length,
    };

    const criticalAlerts = alerts.filter((a) => a.level === "Kritis").length;

    return {
      total: reports.length,
      waiting,
      inProgress,
      resolved,
      highUrgency,
      byCategory,
      totalAlerts: alerts.length,
      criticalAlerts,
    };
  }, [alerts, reports]);

  const priorityQueue = useMemo(() => {
    return [...reports]
      .filter((r) => r.status !== "Selesai")
      .sort((a, b) => {
        const aPending = (a.status ?? "Menunggu Verifikasi") === "Menunggu Verifikasi" ? 1 : 0;
        const bPending = (b.status ?? "Menunggu Verifikasi") === "Menunggu Verifikasi" ? 1 : 0;
        if (aPending !== bPending) return bPending - aPending;
        const sevRank = { Tinggi: 3, Sedang: 2, Rendah: 1 };
        return sevRank[b.severity] - sevRank[a.severity];
      })
      .slice(0, 4);
  }, [reports]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Command Banner ──────────────────────────────────────────── */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>COMMAND CENTER · {activeSession.role.toUpperCase()}</Text>
          </View>
          <View style={styles.liveDotRow}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Operasional Aktif</Text>
          </View>
        </View>
        <Text style={styles.heroTitle}>{activeSession.namaLengkap}</Text>
        <Text style={styles.heroSub}>
          {stats.waiting > 0
            ? `${stats.waiting} laporan menunggu verifikasi dan ${stats.highUrgency} berurgensi tinggi.`
            : "Seluruh antrean verifikasi telah ditinjau. Pantau progres lapangan secara berkala."}
        </Text>

        {/* Quick Actions */}
        <View style={styles.quickActionRow}>
          <Pressable
            style={({ pressed }) => [styles.quickBtnPrimary, pressed && styles.pressed]}
            onPress={onOpenModerationQueue}
            accessibilityRole="button"
            accessibilityLabel="Buka antrean moderasi laporan"
          >
            <ClipboardCheck color={LightColors.primaryDark} size={16} />
            <Text style={styles.quickBtnPrimaryText}>Moderasi Laporan</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.quickBtnSecondary, pressed && styles.pressed]}
            onPress={onOpenAlertsManager}
            accessibilityRole="button"
            accessibilityLabel="Kelola dan siarkan peringatan dini"
          >
            <Siren color={LightColors.textInverse} size={16} />
            <Text style={styles.quickBtnSecondaryText}>Kelola Siaga</Text>
          </Pressable>
        </View>
      </View>

      {/* ── KPI Bento Grid (Values Emphasized over Labels) ─────────── */}
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, { borderColor: colors.infoBorder }]}>
          <Clock color={colors.infoText} size={18} />
          <Text style={[styles.kpiValue, Typography.tabularNums, { color: colors.infoText }]}>
            {stats.waiting}
          </Text>
          <Text style={styles.kpiLabel}>Menunggu Verifikasi</Text>
        </View>

        <View style={[styles.kpiCard, { borderColor: colors.warningBorder }]}>
          <Wrench color={colors.warningText} size={18} />
          <Text style={[styles.kpiValue, Typography.tabularNums, { color: colors.warningText }]}>
            {stats.inProgress}
          </Text>
          <Text style={styles.kpiLabel}>Sedang Ditangani</Text>
        </View>

        <View style={[styles.kpiCard, { borderColor: colors.successBorder }]}>
          <CheckCircle2 color={colors.successText} size={18} />
          <Text style={[styles.kpiValue, Typography.tabularNums, { color: colors.successText }]}>
            {stats.resolved}
          </Text>
          <Text style={styles.kpiLabel}>Selesai Tuntas</Text>
        </View>

        <View style={[styles.kpiCard, { borderColor: colors.criticalBorder }]}>
          <AlertTriangle color={colors.criticalText} size={18} />
          <Text style={[styles.kpiValue, Typography.tabularNums, { color: colors.criticalText }]}>
            {stats.totalAlerts}
          </Text>
          <Text style={styles.kpiLabel}>
            Peringatan ({stats.criticalAlerts} Kritis)
          </Text>
        </View>
      </View>

      {/* ── Category Distribution ───────────────────────────────────── */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Distribusi Laporan per Kategori</Text>
          <Pressable
            onPress={onOpenHotspotMap}
            style={({ pressed }) => [styles.inlineLinkBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Buka peta hotspot laporan"
          >
            <MapPin color={colors.primary} size={14} />
            <Text style={styles.inlineLinkText}>Peta Hotspot</Text>
          </Pressable>
        </View>

        {(
          [
            { key: "Jalan", count: stats.byCategory.Jalan, color: colors.catJalan },
            { key: "Banjir", count: stats.byCategory.Banjir, color: colors.catBanjir },
            { key: "Fasilitas", count: stats.byCategory.Fasilitas, color: colors.catFasilitas },
          ] as const
        ).map((cat) => {
          const pct = stats.total > 0 ? Math.round((cat.count / stats.total) * 100) : 0;
          return (
            <View key={cat.key} style={styles.barRow}>
              <View style={styles.barLabelRow}>
                <Text style={styles.barLabel}>{cat.key}</Text>
                <Text style={[styles.barMetric, Typography.tabularNums]}>
                  {cat.count} laporan ({pct}%)
                </Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${Math.max(pct, cat.count > 0 ? 8 : 0)}%`, backgroundColor: cat.color },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>

      {/* ── Priority Queue (Direct Action Without Extra Taps) ──────── */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Antrean Prioritas Lapangan</Text>
          <Pressable
            onPress={onOpenModerationQueue}
            style={({ pressed }) => [styles.inlineLinkBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Lihat seluruh laporan di halaman moderasi"
          >
            <Text style={styles.inlineLinkText}>Semua ({stats.total})</Text>
            <ChevronRight color={colors.primary} size={15} />
          </Pressable>
        </View>

        {priorityQueue.length === 0 ? (
          <View style={styles.emptyQueue}>
            <CheckCircle2 color={colors.successText} size={24} />
            <Text style={styles.emptyQueueTitle}>Semua Laporan Selesai Ditangani</Text>
            <Text style={styles.emptyQueueSub}>
              Tidak ada laporan yang menunggu verifikasi atau masih dalam penanganan.
            </Text>
          </View>
        ) : (
          <View style={styles.queueList}>
            {priorityQueue.map((report) => {
              const status = report.status ?? "Menunggu Verifikasi";
              const isWaiting = status === "Menunggu Verifikasi";
              return (
                <Pressable
                  key={report.id}
                  style={({ pressed }) => [styles.queueItem, pressed && styles.pressed]}
                  onPress={() => onSelectReportToModerate(report)}
                  accessibilityRole="button"
                  accessibilityLabel={`Moderasi laporan ${report.title}, status ${status}`}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.queueBadgeRow}>
                      <View
                        style={[
                          styles.statusChip,
                          {
                            backgroundColor: isWaiting
                              ? colors.infoSurface
                              : colors.warningSurface,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusChipText,
                            { color: isWaiting ? colors.infoText : colors.warningText },
                          ]}
                        >
                          {status}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.urgencyTag,
                          {
                            color:
                              report.severity === "Tinggi"
                                ? colors.criticalText
                                : colors.textSecondary,
                          },
                        ]}
                      >
                        Urgensi {report.severity}
                      </Text>
                    </View>
                    <Text style={styles.queueTitle} numberOfLines={1}>
                      {report.title}
                    </Text>
                    <Text style={styles.queueMeta}>
                      {report.category} · {report.reportedAt}
                    </Text>
                  </View>
                  <ChevronRight color={colors.textMuted} size={18} />
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bgMain,
    },
    content: {
      width: "100%",
      maxWidth: 880,
      alignSelf: "center",
      padding: Spacing.base,
      gap: Spacing.base,
      paddingBottom: Spacing.xxl + 24,
    },
    heroCard: {
      backgroundColor: LightColors.primaryDark,
      borderRadius: Radius.lg,
      padding: Spacing.lg,
      ...Shadow.card,
    },
    heroTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Spacing.sm,
      marginBottom: Spacing.sm,
      flexWrap: "wrap",
    },
    heroBadge: {
      backgroundColor: "rgba(255,255,255,0.2)",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
    },
    heroBadgeText: {
      fontSize: 11,
      fontWeight: "800",
      color: LightColors.textInverse,
      letterSpacing: 0.5,
    },
    liveDotRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    liveDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: "#4ADE80",
    },
    liveText: {
      fontSize: 12,
      fontWeight: "600",
      color: LightColors.mintLight,
    },
    heroTitle: {
      fontSize: 20,
      fontWeight: "800",
      color: LightColors.textInverse,
    },
    heroSub: {
      fontSize: 13,
      lineHeight: 20,
      color: LightColors.mintLight,
      marginTop: 4,
    },
    quickActionRow: {
      flexDirection: "row",
      gap: Spacing.sm,
      marginTop: Spacing.base,
    },
    quickBtnPrimary: {
      flex: 1,
      minHeight: Size.touchTarget,
      borderRadius: Radius.md,
      backgroundColor: LightColors.textInverse,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: Spacing.sm,
    },
    quickBtnPrimaryText: {
      fontSize: 13,
      fontWeight: "800",
      color: LightColors.primaryDark,
    },
    quickBtnSecondary: {
      flex: 1,
      minHeight: Size.touchTarget,
      borderRadius: Radius.md,
      backgroundColor: "rgba(255,255,255,0.16)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.28)",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: Spacing.sm,
    },
    quickBtnSecondaryText: {
      fontSize: 13,
      fontWeight: "700",
      color: LightColors.textInverse,
    },
    kpiGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.sm + 2,
    },
    kpiCard: {
      flexBasis: "48%",
      flexGrow: 1,
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      borderWidth: 1,
      gap: 4,
      ...Shadow.card,
    },
    kpiValue: {
      fontSize: 28,
      fontWeight: "900",
      lineHeight: 34,
      marginTop: 2,
    },
    kpiLabel: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.textSecondary,
    },
    sectionCard: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      gap: Spacing.md,
      ...Shadow.card,
    },
    sectionHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Spacing.sm,
    },
    sectionTitle: {
      ...Typography.h3,
      color: colors.textPrimary,
      flexShrink: 1,
    },
    inlineLinkBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 36,
      paddingHorizontal: 6,
    },
    inlineLinkText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.primary,
    },
    barRow: {
      gap: 6,
    },
    barLabelRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    barLabel: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.textPrimary,
    },
    barMetric: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.textSecondary,
    },
    barTrack: {
      height: 8,
      borderRadius: Radius.pill,
      backgroundColor: colors.bgSubtle,
      overflow: "hidden",
    },
    barFill: {
      height: "100%",
      borderRadius: Radius.pill,
    },
    queueList: {
      gap: Spacing.sm,
    },
    queueItem: {
      minHeight: Size.touchTarget,
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      padding: Spacing.md,
      borderRadius: Radius.md,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    queueBadgeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      marginBottom: 4,
    },
    statusChip: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: Radius.sm,
    },
    statusChipText: {
      fontSize: 11,
      fontWeight: "700",
    },
    urgencyTag: {
      fontSize: 11,
      fontWeight: "700",
    },
    queueTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.textPrimary,
    },
    queueMeta: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    emptyQueue: {
      alignItems: "center",
      paddingVertical: Spacing.lg,
      gap: 6,
    },
    emptyQueueTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.textPrimary,
    },
    emptyQueueSub: {
      fontSize: 12,
      color: colors.textSecondary,
      textAlign: "center",
    },
    pressed: {
      opacity: 0.82,
    },
  });
