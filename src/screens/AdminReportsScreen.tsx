import React, { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  CheckCircle2,
  ClipboardCheck,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react-native";
import { CivicReport, ReportStatus } from "../domain/reports";
import {
  Radius,
  Shadow,
  Size,
  Spacing,
  ThemeColors,
  Typography,
} from "../design/tokens";
import { useTheme } from "../design/ThemeContext";

interface AdminReportsScreenProps {
  reports: CivicReport[];
  getDistanceStr: (report: CivicReport) => string;
  onSelectReportToModerate: (report: CivicReport) => void;
}

type StatusFilter = "Semua" | ReportStatus | "Prioritas Tinggi";

const STATUS_FILTERS: StatusFilter[] = [
  "Semua",
  "Menunggu Verifikasi",
  "Sedang Ditangani",
  "Selesai",
  "Prioritas Tinggi",
];

export function AdminReportsScreen({
  reports,
  getDistanceStr,
  onSelectReportToModerate,
}: AdminReportsScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [query, setQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<StatusFilter>("Semua");

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((report) => {
      const status = report.status ?? "Menunggu Verifikasi";
      const matchesFilter =
        selectedFilter === "Semua"
          ? true
          : selectedFilter === "Prioritas Tinggi"
          ? report.severity === "Tinggi"
          : status === selectedFilter;

      if (!matchesFilter) return false;
      if (!q) return true;

      return (
        report.title.toLowerCase().includes(q) ||
        report.description.toLowerCase().includes(q) ||
        report.category.toLowerCase().includes(q) ||
        (report.adminNote?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, reports, selectedFilter]);

  const renderHeader = () => (
    <View style={styles.headerSections}>
      <View style={styles.titleBlock}>
        <Text style={styles.screenTitle}>Moderasi Laporan Warga</Text>
        <Text style={styles.screenSubtitle}>
          Pilih laporan untuk memperbarui status penanganan, tingkat urgensi, atau catatan petugas.
        </Text>
      </View>

      {/* Search Box */}
      <View style={styles.searchWrap}>
        <Search color={colors.textMuted} size={18} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Cari judul, kategori, atau catatan petugas..."
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Cari laporan untuk dimoderasi"
        />
        {query.length > 0 ? (
          <Pressable
            style={styles.clearBtn}
            onPress={() => setQuery("")}
            accessibilityRole="button"
            accessibilityLabel="Bersihkan pencarian laporan"
          >
            <X color={colors.textSecondary} size={16} />
          </Pressable>
        ) : null}
      </View>

      {/* Status Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {STATUS_FILTERS.map((filter) => {
          const isSelected = selectedFilter === filter;
          return (
            <Pressable
              key={filter}
              style={({ pressed }) => [
                styles.filterPill,
                isSelected && styles.filterPillSelected,
                pressed && styles.pressed,
              ]}
              onPress={() => setSelectedFilter(filter)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Filter moderasi ${filter}`}
            >
              <Text
                style={[
                  styles.filterPillText,
                  isSelected && styles.filterPillTextSelected,
                ]}
              >
                {filter}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderItem = useCallback(
    ({ item: report }: { item: CivicReport }) => {
      const status = report.status ?? "Menunggu Verifikasi";
      const statusBg =
        status === "Selesai"
          ? colors.successSurface
          : status === "Sedang Ditangani"
          ? colors.warningSurface
          : colors.infoSurface;
      const statusColor =
        status === "Selesai"
          ? colors.successText
          : status === "Sedang Ditangani"
          ? colors.warningText
          : colors.infoText;

      return (
        <View style={styles.reportCard}>
          <View style={styles.cardTopRow}>
            <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
              <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                {status}
              </Text>
            </View>
            <Text
              style={[
                styles.severityText,
                {
                  color:
                    report.severity === "Tinggi"
                      ? colors.criticalText
                      : report.severity === "Sedang"
                      ? colors.warningText
                      : colors.textSecondary,
                },
              ]}
            >
              Urgensi {report.severity}
            </Text>
          </View>

          <Text style={styles.reportTitle}>{report.title}</Text>
          <Text style={styles.reportDesc} numberOfLines={2}>
            {report.description}
          </Text>

          {report.adminNote ? (
            <View style={styles.noteBox}>
              <Text style={styles.noteLabel}>Catatan Petugas:</Text>
              <Text style={styles.noteText} numberOfLines={2}>
                {report.adminNote}
              </Text>
            </View>
          ) : null}

          <View style={styles.cardFooter}>
            <Text style={styles.metaText}>
              {report.category} · {getDistanceStr(report)} · {report.reportedAt}
            </Text>
            <Pressable
              style={({ pressed }) => [styles.moderateBtn, pressed && styles.pressed]}
              onPress={() => onSelectReportToModerate(report)}
              accessibilityRole="button"
              accessibilityLabel={`Kelola laporan ${report.title}`}
            >
              <SlidersHorizontal color={colors.textInverse} size={14} />
              <Text style={styles.moderateBtnText}>Kelola</Text>
            </Pressable>
          </View>
        </View>
      );
    },
    [colors, getDistanceStr, onSelectReportToModerate, styles],
  );

  const renderEmpty = () => (
    <View style={styles.emptyBox}>
      <View style={styles.emptyIconWrap}>
        {reports.length === 0 ? (
          <CheckCircle2 color={colors.successText} size={26} />
        ) : (
          <ClipboardCheck color={colors.primary} size={26} />
        )}
      </View>
      <Text style={styles.emptyTitle}>Tidak Ada Laporan yang Cocok</Text>
      <Text style={styles.emptyDesc}>
        Coba ubah filter status atau kata kunci pencarian untuk melihat laporan lainnya.
      </Text>
      {(query.length > 0 || selectedFilter !== "Semua") ? (
        <Pressable
          style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
          onPress={() => {
            setQuery("");
            setSelectedFilter("Semua");
          }}
          accessibilityRole="button"
          accessibilityLabel="Reset filter moderasi laporan"
        >
          <Text style={styles.resetBtnText}>Tampilkan Semua Laporan</Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={filteredReports}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={renderEmpty}
      ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
      showsVerticalScrollIndicator={false}
    />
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
      paddingBottom: Spacing.xxl + 24,
    },
    headerSections: {
      gap: Spacing.md,
      marginBottom: Spacing.base,
    },
    titleBlock: {
      gap: 4,
    },
    screenTitle: {
      ...Typography.h2,
      color: colors.textPrimary,
    },
    screenSubtitle: {
      ...Typography.caption,
      color: colors.textSecondary,
      lineHeight: 19,
    },
    searchWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      minHeight: Size.touchTarget,
      paddingHorizontal: Spacing.md,
      borderRadius: Radius.md,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderDefault,
    },
    searchInput: {
      flex: 1,
      minHeight: Size.touchTarget,
      fontSize: 14,
      color: colors.textPrimary,
    },
    clearBtn: {
      minWidth: 36,
      minHeight: 36,
      alignItems: "center",
      justifyContent: "center",
    },
    filterRow: {
      flexDirection: "row",
      gap: Spacing.sm,
      paddingRight: Spacing.base,
    },
    filterPill: {
      paddingHorizontal: Spacing.md + 2,
      minHeight: Size.touchTarget,
      justifyContent: "center",
      borderRadius: Radius.pill,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderDefault,
    },
    filterPillSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterPillText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.textSecondary,
    },
    filterPillTextSelected: {
      color: colors.textInverse,
      fontWeight: "700",
    },
    reportCard: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      gap: Spacing.sm,
      ...Shadow.card,
    },
    cardTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Spacing.sm,
    },
    statusBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
    },
    statusBadgeText: {
      fontSize: 12,
      fontWeight: "700",
    },
    severityText: {
      fontSize: 12,
      fontWeight: "700",
    },
    reportTitle: {
      ...Typography.h3,
      color: colors.textPrimary,
    },
    reportDesc: {
      fontSize: 13,
      lineHeight: 20,
      color: colors.textSecondary,
    },
    noteBox: {
      padding: Spacing.sm + 2,
      borderRadius: Radius.sm,
      backgroundColor: colors.bgSubtle,
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
      gap: 2,
    },
    noteLabel: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.primary,
      textTransform: "uppercase",
    },
    noteText: {
      fontSize: 12,
      lineHeight: 18,
      color: colors.textPrimary,
    },
    cardFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Spacing.sm,
      paddingTop: Spacing.xs,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
    },
    metaText: {
      flex: 1,
      fontSize: 12,
      color: colors.textMuted,
    },
    moderateBtn: {
      minHeight: 40,
      paddingHorizontal: Spacing.md,
      borderRadius: Radius.sm,
      backgroundColor: colors.primary,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    moderateBtnText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.textInverse,
    },
    emptyBox: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.xl,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      alignItems: "center",
      gap: Spacing.sm,
    },
    emptyIconWrap: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.mintLight,
      alignItems: "center",
      justifyContent: "center",
    },
    emptyTitle: {
      ...Typography.h3,
      color: colors.textPrimary,
      textAlign: "center",
    },
    emptyDesc: {
      fontSize: 13,
      color: colors.textSecondary,
      textAlign: "center",
      maxWidth: 300,
    },
    resetBtn: {
      marginTop: Spacing.xs,
      minHeight: Size.buttonHeightSm,
      paddingHorizontal: Spacing.base,
      borderRadius: Radius.sm,
      backgroundColor: colors.mintLight,
      borderWidth: 1,
      borderColor: colors.sageSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    resetBtnText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.primary,
    },
    pressed: {
      opacity: 0.82,
    },
  });
