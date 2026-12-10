import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import {
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  of,
  startWith,
  Subject,
  switchMap,
} from "rxjs";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Camera, Map, Search, SearchX, Siren, X } from "lucide-react-native";
import { CivicReport, ReportCategory } from "../domain/reports";
import { DISASTER_ALERTS } from "../domain/disasterAlerts";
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

interface HomeScreenProps {
  reports: CivicReport[];
  isLoading: boolean;
  activeSession: CivicUserSession | null;
  onOpenNewReport: () => void;
  onNavigateToMap: (reportId?: string) => void;
  onNavigateToAlerts: () => void;
  onSelectReportDetail: (report: CivicReport) => void;
  getDistanceStr: (report: CivicReport) => string;
  onRefresh?: () => Promise<void> | void;
}

function getInitials(name?: string | null): string {
  if (!name) return "W";
  const cleaned = name.replace(/\(.*?\)/g, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "W";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const HomeScreen = memo(function HomeScreen({
  reports,
  isLoading,
  activeSession,
  onOpenNewReport,
  onNavigateToMap,
  onNavigateToAlerts,
  onSelectReportDetail,
  getDistanceStr,
  onRefresh,
}: HomeScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { width } = useWindowDimensions();

  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<ReportCategory | "Semua">("Semua");
  const [filteredReports, setFilteredReports] = useState(reports);
  const [refreshing, setRefreshing] = useState(false);

  const searchInput$ = useMemo(() => new Subject<string>(), []);
  const reportChanges$ = useMemo(() => new Subject<CivicReport[]>(), []);
  const categoryChanges$ = useMemo(
    () => new Subject<ReportCategory | "Semua">(),
    [],
  );
  const reportsRef = useRef(reports);
  const categoryFilterRef = useRef(categoryFilter);
  const compactLayout = width < 360;

  useEffect(() => {
    const subscription = combineLatest([
      searchInput$.pipe(debounceTime(200), distinctUntilChanged(), startWith("")),
      reportChanges$.pipe(startWith(reportsRef.current)),
      categoryChanges$.pipe(startWith(categoryFilterRef.current)),
    ])
      .pipe(
        switchMap(([query, currentReports, currentCategory]) =>
          of(
            currentReports.filter((report) => {
              const normalizedQuery = query.trim().toLocaleLowerCase();
              const matchesQuery =
                normalizedQuery.length === 0 ||
                `${report.title} ${report.description} ${report.category}`
                  .toLocaleLowerCase()
                  .includes(normalizedQuery);
              const matchesCategory =
                currentCategory === "Semua" || report.category === currentCategory;
              return matchesQuery && matchesCategory;
            }),
          ),
        ),
      )
      .subscribe(setFilteredReports);
    return () => subscription.unsubscribe();
  }, [categoryChanges$, reportChanges$, searchInput$]);

  useEffect(() => {
    reportsRef.current = reports;
    categoryFilterRef.current = categoryFilter;
    reportChanges$.next(reports);
    categoryChanges$.next(categoryFilter);
  }, [categoryChanges$, categoryFilter, reportChanges$, reports]);

  useEffect(() => {
    searchInput$.next(searchText);
  }, [searchInput$, searchText]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setTimeout(() => setRefreshing(false), 350);
    }
  }, [onRefresh]);

  const handleResetFilters = useCallback(() => {
    setSearchText("");
    setCategoryFilter("Semua");
  }, []);

  const reportStats = useMemo(
    () => ({
      total: reports.length,
      inProgress: reports.filter((report) => report.status === "Sedang Ditangani").length,
      resolved: reports.filter((report) => report.status === "Selesai").length,
    }),
    [reports],
  );

  const latestAlert = DISASTER_ALERTS[0];
  const hasActiveFilter = searchText.trim().length > 0 || categoryFilter !== "Semua";

  const renderHeader = () => (
    <View style={styles.headerSections}>
      {/* ── 1. GREETING (No duplicate app branding) ─────────────────── */}
      <View style={styles.greetingCard}>
        <View style={styles.greetingLeft}>
          <Text style={styles.greetingSub}>SELAMAT DATANG KEMBALI</Text>
          <Text style={styles.greetingName}>
            {activeSession ? `Halo, ${activeSession.namaLengkap}` : "Halo, Warga Peduli Kota"}
          </Text>
          <Text style={styles.greetingDesc}>
            {activeSession
              ? `NIK terverifikasi: ${activeSession.nik.slice(0, 6)}******`
              : "Masuk untuk mencatat rekam jejak laporan partisipatif Anda"}
          </Text>
        </View>
        <View
          style={styles.avatarCircle}
          accessibilityLabel={`Inisial pengguna ${getInitials(activeSession?.namaLengkap)}`}
        >
          <Text style={styles.avatarText}>
            {getInitials(activeSession?.namaLengkap)}
          </Text>
        </View>
      </View>

      {/* ── 2. CITY OVERVIEW (SDG 11) ───────────────────────────────── */}
      <View style={styles.overviewSection}>
        <Text style={styles.sectionTitle}>Ringkasan Pantauan Kota</Text>
        <Text style={styles.sectionSubtitle}>
          Data agregat infrastruktur &amp; mitigasi bencana terkini
        </Text>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, Typography.tabularNums]}>
              {reportStats.total}
            </Text>
            <Text style={styles.statLabel}>Total</Text>
            <Text style={styles.statSub}>di sekitar Anda</Text>
          </View>
          <View style={styles.statCard}>
            <Text
              style={[
                styles.statNumber,
                Typography.tabularNums,
                { color: colors.warningText },
              ]}
            >
              {reportStats.inProgress}
            </Text>
            <Text style={styles.statLabel}>Ditangani</Text>
            <Text style={styles.statSub}>disposisi teknis</Text>
          </View>
          <View style={styles.statCard}>
            <Text
              style={[
                styles.statNumber,
                Typography.tabularNums,
                { color: colors.successText },
              ]}
            >
              {reportStats.resolved}
            </Text>
            <Text style={styles.statLabel}>Tuntas</Text>
            <Text style={styles.statSub}>diperbaiki</Text>
          </View>
        </View>
      </View>

      {/* ── 3. PRIMARY & QUICK ACTIONS ──────────────────────────────── */}
      <View style={styles.actionsSection}>
        <Pressable
          style={({ pressed }) => [
            styles.primaryActionHero,
            pressed && styles.pressablePressed,
          ]}
          onPress={onOpenNewReport}
          accessibilityRole="button"
          accessibilityLabel="Laporkan kerusakan infrastruktur baru"
        >
          <View style={styles.heroLeft}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>PARTISIPASI WARGA</Text>
            </View>
            <Text style={styles.heroTitle}>Lapor Kerusakan Baru</Text>
            <Text style={styles.heroDesc}>
              Lampirkan foto lokasi &amp; koordinat agar cepat ditindaklanjuti
            </Text>
          </View>
          <View style={styles.heroIconCircle}>
            <Camera color={LightColors.primary} size={22} />
          </View>
        </Pressable>

        <View style={styles.secondaryActionsRow}>
          <Pressable
            style={({ pressed }) => [styles.actionTile, pressed && styles.pressablePressed]}
            onPress={() => onNavigateToMap()}
            accessibilityRole="button"
            accessibilityLabel="Buka peta sebaran titik kerusakan"
          >
            <View style={styles.actionTileIconWrap}>
              <Map color={colors.primary} size={20} />
            </View>
            <Text style={styles.actionTileTitle}>Peta Spasial</Text>
            <Text style={styles.actionTileDesc}>Pantau sebaran titik kerusakan</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.actionTile, pressed && styles.pressablePressed]}
            onPress={onNavigateToAlerts}
            accessibilityRole="button"
            accessibilityLabel="Buka peringatan dini siaga bencana"
          >
            <View style={[styles.actionTileIconWrap, { backgroundColor: colors.warningSurface }]}>
              <Siren color={colors.warningText} size={20} />
            </View>
            <Text style={styles.actionTileTitle}>Siaga Bencana</Text>
            <Text style={styles.actionTileDesc}>Peringatan dini BMKG &amp; BPBD</Text>
          </Pressable>
        </View>
      </View>

      {/* ── 4. DISASTER AWARENESS HIGHLIGHT BANNER ──────────────────── */}
      {latestAlert ? (
        <Pressable
          style={({ pressed }) => [
            styles.alertBanner,
            pressed && styles.pressablePressed,
          ]}
          onPress={onNavigateToAlerts}
          accessibilityRole="button"
          accessibilityLabel={`Peringatan ${latestAlert.level}: ${latestAlert.title}`}
        >
          <View style={styles.alertBannerHeader}>
            <View style={styles.alertPill}>
              <Text style={styles.alertPillText}>{latestAlert.level.toUpperCase()}</Text>
            </View>
            <Text style={styles.alertTime}>{latestAlert.timeAgo}</Text>
          </View>
          <Text style={styles.alertTitle}>{latestAlert.title}</Text>
          <Text style={styles.alertSummary} numberOfLines={2}>
            {latestAlert.summary}
          </Text>
          <View style={styles.alertActionRow}>
            <Text style={styles.alertActionLink}>Lihat Panduan Mitigasi Lengkap →</Text>
          </View>
        </Pressable>
      ) : null}

      {/* ── 5. RECENT REPORTS HEADER + SEARCH & FILTERS ─────────────── */}
      <View style={styles.reportsHeaderWrap}>
        <View style={styles.sectionHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Laporan Warga Terkini</Text>
            <Text style={styles.sectionSubtitleNoMargin}>
              Transparansi status perbaikan infrastruktur publik
            </Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.viewAllBtn, pressed && styles.pressablePressed]}
            onPress={() => onNavigateToMap()}
            accessibilityRole="button"
            accessibilityLabel="Buka semua laporan di peta"
          >
            <Text style={styles.viewAllText}>Buka di Peta →</Text>
          </Pressable>
        </View>

        <View style={styles.reportSearchSection}>
          <View style={styles.searchWrap}>
            <Search color={colors.textMuted} size={18} style={styles.searchIcon} />
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Cari laporan atau lokasi..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              accessibilityLabel="Cari laporan warga"
              returnKeyType="search"
            />
            {searchText.length > 0 ? (
              <Pressable
                onPress={() => setSearchText("")}
                style={styles.clearSearchBtn}
                accessibilityRole="button"
                accessibilityLabel="Hapus kata kunci pencarian"
              >
                <X color={colors.textSecondary} size={18} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterList}
            keyboardShouldPersistTaps="handled"
          >
            {(["Semua", "Jalan", "Banjir", "Fasilitas"] as const).map((category) => {
              const selected = categoryFilter === category;
              return (
                <Pressable
                  key={category}
                  onPress={() => setCategoryFilter(category)}
                  style={({ pressed }) => [
                    styles.filterChip,
                    selected && styles.filterChipSelected,
                    pressed && styles.filterChipPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Filter kategori ${category}`}
                >
                  <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </View>
  );

  const renderReportItem = useCallback(
    ({ item: report }: { item: CivicReport }) => {
      const distance = getDistanceStr(report);
      const status = report.status ?? "Sedang Ditangani";
      const catColor =
        report.category === "Jalan"
          ? colors.criticalText
          : report.category === "Banjir"
          ? colors.infoText
          : colors.warningText;

      return (
        <Pressable
          style={({ pressed }) => [
            styles.reportListItem,
            pressed && styles.pressablePressed,
          ]}
          onPress={() => onSelectReportDetail(report)}
          accessibilityRole="button"
          accessibilityLabel={`Laporan ${report.title}, kategori ${report.category}, status ${status}`}
        >
          <View style={[styles.reportCategoryBar, { backgroundColor: catColor }]} />
          <View style={styles.reportItemBody}>
            <View style={styles.reportItemTop}>
              <Text style={[styles.reportItemCat, { color: catColor }]}>
                {report.category.toUpperCase()}
              </Text>
              <Text style={styles.reportItemTime}>{report.reportedAt}</Text>
            </View>

            <Text style={styles.reportItemTitle} numberOfLines={1}>
              {report.title}
            </Text>
            <Text style={styles.reportItemDesc} numberOfLines={2}>
              {report.description}
            </Text>

            <View style={styles.reportItemBottom}>
              <View style={styles.reportStatusChip}>
                <Text style={styles.reportStatusText}>{status}</Text>
              </View>
              <Text style={styles.reportItemDist}>{distance}</Text>
            </View>
          </View>
        </Pressable>
      );
    },
    [colors, getDistanceStr, onSelectReportDetail, styles],
  );

  const renderEmpty = () => {
    if (isLoading) return <ReportSkeleton colors={colors} />;
    return (
      <View style={styles.emptyBox}>
        <View style={styles.emptyIconCircle}>
          <SearchX color={colors.primary} size={24} />
        </View>
        <Text style={styles.emptyTitle}>Laporan Tidak Ditemukan</Text>
        <Text style={styles.emptyDesc}>
          {hasActiveFilter
            ? "Tidak ada laporan yang cocok dengan kata kunci atau kategori yang dipilih."
            : "Belum ada laporan warga di sekitar area ini."}
        </Text>
        {hasActiveFilter ? (
          <Pressable
            style={({ pressed }) => [styles.resetFilterBtn, pressed && styles.pressablePressed]}
            onPress={handleResetFilters}
            accessibilityRole="button"
            accessibilityLabel="Reset pencarian dan filter kategori"
          >
            <Text style={styles.resetFilterText}>Reset Pencarian &amp; Filter</Text>
          </Pressable>
        ) : null}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <FlatList
        data={isLoading ? [] : filteredReports}
        keyExtractor={(item) => item.id}
        renderItem={renderReportItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
        contentContainerStyle={[styles.content, compactLayout && styles.compactContent]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />
    </KeyboardAvoidingView>
  );
});

function ReportSkeleton({ colors }: { colors: ThemeColors }) {
  const styles = useMemo(() => createStyles(colors), [colors]);
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0.65);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    if (reduceMotion) return;
    opacity.value = withRepeat(withTiming(0.9, { duration: 700 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity, reduceMotion]);

  return (
    <Animated.View style={[styles.skeletonCard, animatedStyle]} accessibilityLabel="Memuat laporan">
      <View style={styles.skeletonBar} />
      <View style={styles.skeletonBody}>
        <View style={styles.skeletonShortLine} />
        <View style={styles.skeletonLongLine} />
        <View style={styles.skeletonMediumLine} />
      </View>
    </Animated.View>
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
      maxWidth: 920,
      alignSelf: "center",
      padding: Spacing.base,
      paddingBottom: Spacing.xxl + 24,
    },
    compactContent: {
      paddingHorizontal: Spacing.md,
    },
    headerSections: {
      gap: Spacing.lg,
      marginBottom: Spacing.sm,
    },
    greetingCard: {
      backgroundColor: LightColors.primaryDark,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      ...Shadow.card,
    },
    greetingLeft: {
      flex: 1,
      paddingRight: Spacing.md,
    },
    greetingSub: {
      fontSize: 12,
      fontWeight: "700",
      color: LightColors.sageSoft,
      letterSpacing: 0.6,
    },
    greetingName: {
      fontSize: 20,
      fontWeight: "800",
      color: LightColors.textInverse,
      marginTop: 4,
    },
    greetingDesc: {
      fontSize: 13,
      color: LightColors.mintLight,
      marginTop: 3,
      lineHeight: 19,
    },
    avatarCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: LightColors.primary,
      borderWidth: 2,
      borderColor: LightColors.sageSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: {
      color: LightColors.textInverse,
      fontSize: 15,
      fontWeight: "800",
    },
    overviewSection: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      ...Shadow.card,
    },
    sectionTitle: {
      ...Typography.h2,
      fontSize: 17,
      color: colors.textPrimary,
    },
    sectionSubtitle: {
      ...Typography.caption,
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 2,
      marginBottom: Spacing.md,
      lineHeight: 19,
    },
    sectionSubtitleNoMargin: {
      ...Typography.caption,
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 2,
      lineHeight: 19,
    },
    statsGrid: {
      flexDirection: "row",
      gap: Spacing.sm,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.bgSubtle,
      borderRadius: Radius.md,
      padding: Spacing.md,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      alignItems: "center",
    },
    statNumber: {
      fontSize: 24,
      fontWeight: "900",
      color: colors.primary,
    },
    statLabel: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.textPrimary,
      marginTop: 2,
    },
    statSub: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 1,
      textAlign: "center",
    },
    actionsSection: {
      gap: Spacing.sm,
    },
    primaryActionHero: {
      backgroundColor: LightColors.primary,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      ...Shadow.card,
    },
    heroLeft: {
      flex: 1,
      paddingRight: Spacing.md,
    },
    heroBadge: {
      backgroundColor: "rgba(255,255,255,0.22)",
      alignSelf: "flex-start",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
      marginBottom: 6,
    },
    heroBadgeText: {
      color: LightColors.textInverse,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 0.6,
    },
    heroTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: LightColors.textInverse,
    },
    heroDesc: {
      fontSize: 14,
      color: LightColors.mintLight,
      marginTop: 3,
      lineHeight: 20,
    },
    heroIconCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: LightColors.bgSurface,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryActionsRow: {
      flexDirection: "row",
      gap: Spacing.sm,
    },
    actionTile: {
      flex: 1,
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.md,
      padding: Spacing.md,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      ...Shadow.card,
    },
    actionTileIconWrap: {
      width: 40,
      height: 40,
      borderRadius: Radius.sm,
      backgroundColor: colors.mintLight,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: Spacing.sm,
    },
    actionTileTitle: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.textPrimary,
    },
    actionTileDesc: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 2,
      lineHeight: 19,
    },
    alertBanner: {
      backgroundColor: colors.warningSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      borderWidth: 1,
      borderColor: colors.warningBorder,
    },
    alertBannerHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 6,
    },
    alertPill: {
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.warningBorder,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
    },
    alertPillText: {
      color: colors.warningText,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 0.5,
    },
    alertTime: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    alertTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.textPrimary,
    },
    alertSummary: {
      fontSize: 14,
      color: colors.textSecondary,
      marginTop: 4,
      lineHeight: 20,
    },
    alertActionRow: {
      marginTop: 8,
    },
    alertActionLink: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.warningText,
    },
    reportsHeaderWrap: {
      gap: Spacing.sm,
    },
    sectionHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Spacing.sm,
    },
    viewAllBtn: {
      minHeight: Size.buttonHeightSm,
      paddingHorizontal: Spacing.sm,
      justifyContent: "center",
    },
    viewAllText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.primary,
    },
    reportSearchSection: {
      gap: Spacing.sm,
    },
    searchWrap: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: Size.inputHeight,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSurface,
      paddingLeft: Spacing.md,
    },
    searchIcon: {
      marginRight: Spacing.sm,
    },
    searchInput: {
      flex: 1,
      minHeight: Size.inputHeight,
      color: colors.textPrimary,
      fontSize: 15,
      paddingRight: Spacing.sm,
    },
    clearSearchBtn: {
      width: Size.touchTarget,
      height: Size.touchTarget,
      alignItems: "center",
      justifyContent: "center",
    },
    filterList: {
      gap: Spacing.sm,
      paddingRight: Spacing.md,
    },
    filterChip: {
      paddingHorizontal: Spacing.base,
      minHeight: Size.touchTarget,
      paddingVertical: 8,
      justifyContent: "center",
      borderRadius: Radius.pill,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSurface,
    },
    filterChipSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primary,
    },
    filterChipPressed: {
      opacity: 0.8,
      transform: [{ scale: 0.98 }],
    },
    filterChipText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: "700",
    },
    filterChipTextSelected: {
      color: colors.textInverse,
    },
    emptyBox: {
      padding: Spacing.xl,
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      alignItems: "center",
      gap: Spacing.sm,
    },
    emptyIconCircle: {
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
    },
    emptyDesc: {
      ...Typography.caption,
      fontSize: 13,
      color: colors.textSecondary,
      textAlign: "center",
      maxWidth: 280,
    },
    resetFilterBtn: {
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
    resetFilterText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.primary,
    },
    skeletonCard: {
      minHeight: 112,
      flexDirection: "row",
      overflow: "hidden",
      borderRadius: Radius.md,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    skeletonBar: {
      width: 5,
      backgroundColor: colors.primary,
    },
    skeletonBody: {
      flex: 1,
      justifyContent: "center",
      gap: Spacing.sm,
      padding: Spacing.md,
    },
    skeletonShortLine: {
      width: "28%",
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.bgSubtle,
    },
    skeletonLongLine: {
      width: "78%",
      height: 14,
      borderRadius: 6,
      backgroundColor: colors.bgSubtle,
    },
    skeletonMediumLine: {
      width: "55%",
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.bgSubtle,
    },
    reportListItem: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      flexDirection: "row",
      overflow: "hidden",
      ...Shadow.card,
    },
    reportCategoryBar: {
      width: 5,
    },
    reportItemBody: {
      flex: 1,
      padding: Spacing.md,
    },
    reportItemTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    reportItemCat: {
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 0.4,
    },
    reportItemTime: {
      fontSize: 12,
      color: colors.textMuted,
    },
    reportItemTitle: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.textPrimary,
      marginTop: 4,
    },
    reportItemDesc: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 3,
      lineHeight: 19,
    },
    reportItemBottom: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: Spacing.sm,
    },
    reportStatusChip: {
      backgroundColor: colors.bgSubtle,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
      borderWidth: 1,
      borderColor: colors.borderDefault,
    },
    reportStatusText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.textSecondary,
    },
    reportItemDist: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.primary,
    },
    pressablePressed: {
      opacity: 0.82,
    },
  });
