import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
  map,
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
import { Camera, Map, Siren } from "lucide-react-native";
import { CivicReport, ReportCategory } from "../domain/reports";
import { DISASTER_ALERTS, DisasterAlert } from "../domain/disasterAlerts";
import { CivicUserSession } from "../storage/secureStore";
import { Colors, Radius, Shadow, Spacing, Typography } from "../design/tokens";

interface HomeScreenProps {
  reports: CivicReport[];
  isLoading: boolean;
  activeSession: CivicUserSession | null;
  onOpenNewReport: () => void;
  onNavigateToMap: (reportId?: string) => void;
  onNavigateToAlerts: () => void;
  onSelectReportDetail: (report: CivicReport) => void;
  getDistanceStr: (report: CivicReport) => string;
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
}: HomeScreenProps) {
  const { width } = useWindowDimensions();
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<ReportCategory | "Semua">("Semua");
  const [filteredReports, setFilteredReports] = useState(reports);
  const searchInput$ = useMemo(() => new Subject<string>(), []);
  const reportChanges$ = useMemo(() => new Subject<CivicReport[]>(), []);
  const categoryChanges$ = useMemo(
    () => new Subject<ReportCategory | "Semua">(),
    [],
  );
  const reportsRef = useRef(reports);
  const categoryFilterRef = useRef(categoryFilter);
  const reduceMotion = useReducedMotion();
  const compactLayout = width < 360;

  useEffect(() => {
    const subscription = combineLatest([
      searchInput$.pipe(debounceTime(250), distinctUntilChanged(), startWith("")),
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

  // Statistics computed from actual data
  const reportStats = useMemo(
    () => ({
      total: reports.length,
      inProgress: reports.filter((report) => report.status === "Sedang Ditangani").length,
      resolved: reports.filter((report) => report.status === "Selesai").length,
    }),
    [reports],
  );

  const latestAlert = DISASTER_ALERTS[0];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={[styles.content, compactLayout && styles.compactContent]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── 1. GREETING & PROFILE ACCESS ────────────────────────────── */}
      <View style={styles.greetingCard}>
        <View style={styles.greetingLeft}>
          <Text style={styles.greetingSub}>Civic Pulse · SDG 11 Kota Berkelanjutan</Text>
          <Text style={styles.greetingName}>
            {activeSession ? `Halo, ${activeSession.namaLengkap}` : "Halo, Warga Peduli Kota"}
          </Text>
          <Text style={styles.greetingDesc}>
            {activeSession
              ? `NIK terverifikasi: ${activeSession.nik.slice(0, 6)}******`
              : "Masuk untuk mencatat rekam jejak laporan partisipatif Anda"}
          </Text>
        </View>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {activeSession ? "CP" : "W"}
          </Text>
        </View>
      </View>

      {/* ── 2. ENVIRONMENTAL / CITY OVERVIEW (SDG 11) ───────────────── */}
      <View style={styles.overviewSection}>
        <Text style={styles.sectionTitle}>Ringkasan Pantauan Kota</Text>
        <Text style={styles.sectionSubtitle}>
          Data agregat infrastruktur &amp; mitigasi bencana terkini
        </Text>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{reportStats.total}</Text>
            <Text style={styles.statLabel}>Total Laporan</Text>
            <Text style={styles.statSub}>di sekitar Anda</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: Colors.warningText }]}>
              {reportStats.inProgress}
            </Text>
            <Text style={styles.statLabel}>Ditangani</Text>
            <Text style={styles.statSub}>disposisi teknis</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: Colors.successText }]}>
              {reportStats.resolved}
            </Text>
            <Text style={styles.statLabel}>Tuntas</Text>
            <Text style={styles.statSub}>diperbaiki</Text>
          </View>
        </View>
      </View>

      {/* ── 3. PRIMARY ACTIONS ──────────────────────────────────────── */}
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
              Kamera aktif dengan bukti foto geotagging &amp; koordinat akurat
            </Text>
          </View>
          <View style={styles.heroIconCircle}>
            <Camera color={Colors.primary} size={22} />
          </View>
        </Pressable>

        <View style={styles.secondaryActionsRow}>
          <Pressable
            style={({ pressed }) => [styles.actionTile, pressed && styles.pressablePressed]}
            onPress={() => onNavigateToMap()}
            accessibilityRole="button"
          >
            <View style={styles.actionTileIconWrap}>
              <Map color={Colors.primary} size={20} />
            </View>
            <Text style={styles.actionTileTitle}>Peta Spasial</Text>
            <Text style={styles.actionTileDesc}>Pantau sebaran titik kerusakan</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.actionTile, pressed && styles.pressablePressed]}
            onPress={onNavigateToAlerts}
            accessibilityRole="button"
          >
            <View style={[styles.actionTileIconWrap, { backgroundColor: Colors.warningSurface }]}>
              <Siren color={Colors.warningText} size={20} />
            </View>
            <Text style={styles.actionTileTitle}>Siaga Bencana</Text>
            <Text style={styles.actionTileDesc}>Peringatan dini BMKG &amp; BPBD</Text>
          </Pressable>
        </View>
      </View>

      {/* ── 4. DISASTER AWARENESS HIGHLIGHT BANNER ───────────────────── */}
      {latestAlert ? (
        <Pressable
          style={({ pressed }) => [
            styles.alertBanner,
            pressed && styles.pressablePressed,
          ]}
          onPress={onNavigateToAlerts}
          accessibilityRole="button"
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

      {/* ── 5. RECENT COMMUNITY REPORTS ─────────────────────────────── */}
      <View style={styles.reportsSection}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>Laporan Warga Terkini</Text>
            <Text style={styles.sectionSubtitle}>
              Transparansi status perbaikan infrastruktur publik
            </Text>
          </View>
          <Pressable onPress={() => onNavigateToMap()}>
            <Text style={styles.viewAllText}>Buka di Peta →</Text>
          </Pressable>
        </View>

        <View style={styles.reportSearchSection}>
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Cari laporan atau lokasi..."
            placeholderTextColor={Colors.textMuted}
            style={styles.searchInput}
            accessibilityLabel="Cari laporan warga"
            returnKeyType="search"
          />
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
                >
                  <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.reportsList}>
          {isLoading ? (
            <ReportSkeleton />
          ) : filteredReports.length === 0 ? (
            <Text style={styles.emptyReports}>Tidak ada laporan yang cocok dengan pencarian.</Text>
          ) : filteredReports.map((report) => {
            const distance = getDistanceStr(report);
            const status = report.status ?? "Sedang Ditangani";
            return (
              <Animated.View key={report.id}>
              <Pressable
                style={({ pressed }) => [
                  styles.reportListItem,
                  pressed && styles.pressablePressed,
                ]}
                onPress={() => onSelectReportDetail(report)}
                accessibilityRole="button"
                accessibilityLabel={`Laporan ${report.title}`}
              >
                <View
                  style={[
                    styles.reportCategoryBar,
                    {
                      backgroundColor:
                        report.category === "Jalan"
                          ? Colors.criticalText
                          : report.category === "Banjir"
                          ? Colors.infoText
                          : Colors.warningText,
                    },
                  ]}
                />
                <View style={styles.reportItemBody}>
                  <View style={styles.reportItemTop}>
                    <Text
                      style={[
                        styles.reportItemCat,
                        {
                          color:
                            report.category === "Jalan"
                              ? Colors.criticalText
                              : report.category === "Banjir"
                              ? Colors.infoText
                              : Colors.warningText,
                        },
                      ]}
                    >
                      {report.category.toUpperCase()}
                    </Text>
                    <Text style={styles.reportItemTime}>{report.reportedAt}</Text>
                  </View>

                  <Text style={styles.reportItemTitle} numberOfLines={1}>
                    {report.title}
                  </Text>
                  <Text style={styles.reportItemDesc} numberOfLines={1}>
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
              </Animated.View>
            );
          })}
        </View>
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
});

function ReportSkeleton() {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0.7);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    if (reduceMotion) return;
    opacity.value = withRepeat(withTiming(0.85, { duration: 700 }), -1, true);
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgMain,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    width: "100%",
    maxWidth: 920,
    alignSelf: "center",
    padding: Spacing.base,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxl + 24,
  },
  compactContent: {
    paddingHorizontal: Spacing.md,
  },
  greetingCard: {
    backgroundColor: Colors.primaryDark,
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
    fontWeight: "800",
    color: Colors.sageSoft,
    letterSpacing: 0.6,
  },
  greetingName: {
    fontSize: 19,
    fontWeight: "800",
    color: Colors.textInverse,
    marginTop: 4,
  },
  greetingDesc: {
    fontSize: 14,
    color: Colors.mintLight,
    marginTop: 2,
    lineHeight: 20,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.sageSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: "800",
  },
  overviewSection: {
    backgroundColor: Colors.bgSurface,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    ...Shadow.card,
  },
  sectionTitle: {
    ...Typography.h2,
    fontSize: 16,
  },
  sectionSubtitle: {
    ...Typography.caption,
    fontSize: 14,
    marginTop: 2,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  statsGrid: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.bgSubtle,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 22,
    fontWeight: "900",
    color: Colors.primary,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.textPrimary,
    marginTop: 2,
  },
  statSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  actionsSection: {
    gap: Spacing.sm,
  },
  primaryActionHero: {
    backgroundColor: Colors.primary,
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
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    marginBottom: 6,
  },
  heroBadgeText: {
    color: Colors.textInverse,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.textInverse,
  },
  heroDesc: {
    fontSize: 14,
    color: Colors.mintLight,
    marginTop: 3,
    lineHeight: 20,
  },
  heroIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.bgSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryActionsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  actionTile: {
    flex: 1,
    backgroundColor: Colors.bgSurface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    ...Shadow.card,
  },
  actionTileIconWrap: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    backgroundColor: Colors.mintLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  actionTileTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  actionTileDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  alertBanner: {
    backgroundColor: Colors.warningSurface,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
  },
  alertBannerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  alertPill: {
    backgroundColor: Colors.warningSurface,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  alertPillText: {
    color: Colors.warningText,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  alertTime: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.textPrimary,
  },
  alertSummary: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
    lineHeight: 20,
  },
  alertActionRow: {
    marginTop: 8,
  },
  alertActionLink: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.warningText,
  },
  reportsSection: {
    gap: Spacing.sm,
  },
  reportSearchSection: {
    gap: Spacing.sm,
  },
  searchInput: {
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    backgroundColor: Colors.bgSurface,
    color: Colors.textPrimary,
    fontSize: 16,
  },
  filterList: {
    gap: Spacing.sm,
    paddingRight: Spacing.md,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    minHeight: 48,
    paddingVertical: 8,
    justifyContent: "center",
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    backgroundColor: Colors.bgSurface,
  },
  filterChipSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  filterChipPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  filterChipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
  },
  filterChipTextSelected: {
    color: Colors.textInverse,
  },
  emptyReports: {
    padding: Spacing.base,
    color: Colors.textSecondary,
    backgroundColor: Colors.bgSurface,
    borderRadius: Radius.md,
    textAlign: "center",
    fontSize: 14,
  },
  skeletonCard: {
    minHeight: 112,
    flexDirection: "row",
    overflow: "hidden",
    borderRadius: Radius.md,
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  skeletonBar: {
    width: 5,
    backgroundColor: Colors.primary,
  },
  skeletonBody: {
    flex: 1,
    justifyContent: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  skeletonShortLine: {
    width: "28%",
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.bgSubtle,
  },
  skeletonLongLine: {
    width: "78%",
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.bgSubtle,
  },
  skeletonMediumLine: {
    width: "55%",
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.bgSubtle,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.primary,
  },
  reportsList: {
    gap: Spacing.sm,
  },
  reportListItem: {
    backgroundColor: Colors.bgSurface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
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
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  reportItemTime: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  reportItemTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.textPrimary,
    marginTop: 4,
  },
  reportItemDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  reportItemBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  reportStatusChip: {
    backgroundColor: Colors.bgSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  reportStatusText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  reportItemDist: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.primary,
  },
  pressablePressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
});
