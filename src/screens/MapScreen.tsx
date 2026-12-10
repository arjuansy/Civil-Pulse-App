import React, { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Crosshair, LocateFixed, Square } from "lucide-react-native";
import { CivicReport, ReportCategory } from "../domain/reports";
import { CivicMapView } from "../components/CivicMapView";
import {
  Radius,
  Shadow,
  Size,
  Spacing,
  ThemeColors,
  Typography,
} from "../design/tokens";
import { useTheme } from "../design/ThemeContext";

interface MapScreenProps {
  mapRef: React.RefObject<any>;
  initialRegion: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  };
  reports: CivicReport[];
  selectedReportId: string;
  onSelectReport: (reportId: string) => void;
  categoryColors: Record<ReportCategory, string>;
  isTracking: boolean;
  userLocation?: { latitude: number; longitude: number } | null;
  distanceInterval: number;
  locationError: string | null;
  onToggleTracking: () => void;
  onFocusReport: (report: CivicReport) => void;
  onOpenReportDetail: (report: CivicReport) => void;
  getDistanceStr: (report: CivicReport) => string;
}

type FilterCategory = "Semua" | ReportCategory;

export function MapScreen({
  mapRef,
  initialRegion,
  reports,
  selectedReportId,
  onSelectReport,
  categoryColors,
  isTracking,
  userLocation,
  distanceInterval,
  locationError,
  onToggleTracking,
  onFocusReport,
  onOpenReportDetail,
  getDistanceStr,
}: MapScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [filter, setFilter] = useState<FilterCategory>("Semua");

  const filteredReports = useMemo(
    () => (filter === "Semua" ? reports : reports.filter((r) => r.category === filter)),
    [filter, reports],
  );

  // Sinkronkan kartu bawah dengan daftar yang sedang difilter
  const selectedReport =
    filteredReports.find((r) => r.id === selectedReportId) ??
    filteredReports[0] ??
    null;

  const handleRecenterUser = () => {
    if (!userLocation) return;
    mapRef.current?.animateToRegion(
      {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      },
      350,
    );
  };

  return (
    <View style={styles.container}>
      {/* ── Filter Bar Over Map ──────────────────────────────────────── */}
      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {(["Semua", "Jalan", "Banjir", "Fasilitas"] as FilterCategory[]).map((cat) => {
            const isSelected = filter === cat;
            return (
              <Pressable
                key={cat}
                style={({ pressed }) => [
                  styles.filterChip,
                  isSelected && styles.filterChipSelected,
                  pressed && styles.filterChipPressed,
                ]}
                onPress={() => setFilter(cat)}
                accessibilityRole="button"
                accessibilityLabel={`Filter kategori ${cat}`}
                accessibilityState={{ selected: isSelected }}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isSelected && styles.filterChipTextSelected,
                  ]}
                >
                  {cat === "Semua" ? "Semua Titik" : cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {locationError ? (
        <View style={styles.locationError} accessibilityRole="alert">
          <Text style={styles.locationErrorText}>{locationError}</Text>
        </View>
      ) : null}

      {/* ── Interactive Map ─────────────────────────────────────────── */}
      <View style={styles.mapWrap}>
        <CivicMapView
          mapRef={mapRef}
          initialRegion={initialRegion}
          isTracking={isTracking}
          userLocation={userLocation}
          reports={filteredReports}
          selectedReportId={selectedReport?.id ?? ""}
          onSelectReport={(id) => {
            onSelectReport(id);
            const found = filteredReports.find((r) => r.id === id);
            if (found) onFocusReport(found);
          }}
          categoryColors={categoryColors}
        />

        {/* Floating Map Controls */}
        <View style={styles.floatingControls}>
          <Pressable
            style={({ pressed }) => [
              styles.trackingFab,
              isTracking && styles.trackingFabActive,
              pressed && styles.fabPressed,
            ]}
            onPress={onToggleTracking}
            accessibilityRole="button"
            accessibilityLabel={isTracking ? "Hentikan pelacakan GPS" : "Aktifkan pelacakan GPS"}
          >
            {isTracking ? (
              <Square color={colors.textInverse} size={16} />
            ) : (
              <LocateFixed color={colors.primary} size={18} />
            )}
            <Text style={[styles.trackingFabText, isTracking && styles.trackingFabTextActive]}>
              {isTracking ? `GPS ${distanceInterval}m` : "Aktifkan GPS"}
            </Text>
          </Pressable>

          {isTracking && userLocation ? (
            <Pressable
              style={({ pressed }) => [
                styles.recenterFab,
                pressed && styles.fabPressed,
              ]}
              onPress={handleRecenterUser}
              accessibilityRole="button"
              accessibilityLabel="Pusatkan peta ke lokasi saya"
            >
              <Crosshair color={colors.primary} size={20} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* ── Selected Report Bottom Card / Empty State ───────────────── */}
      {selectedReport ? (
        <View style={styles.bottomCard}>
          <View style={styles.bottomCardHeader}>
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.catBadge,
                  {
                    backgroundColor:
                      selectedReport.category === "Jalan"
                        ? colors.criticalSurface
                        : selectedReport.category === "Banjir"
                        ? colors.infoSurface
                        : colors.warningSurface,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.catBadgeText,
                    {
                      color:
                        selectedReport.category === "Jalan"
                          ? colors.criticalText
                          : selectedReport.category === "Banjir"
                          ? colors.infoText
                          : colors.warningText,
                    },
                  ]}
                >
                  {selectedReport.category.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.timeText}>{selectedReport.reportedAt}</Text>
            </View>
            <Text style={styles.distText}>{getDistanceStr(selectedReport)}</Text>
          </View>

          <Text style={styles.bottomCardTitle} numberOfLines={1}>
            {selectedReport.title}
          </Text>
          <Text style={styles.bottomCardDesc} numberOfLines={2}>
            {selectedReport.description}
          </Text>

          <View style={styles.bottomCardActions}>
            <Pressable
              style={({ pressed }) => [
                styles.detailButton,
                pressed && styles.detailButtonPressed,
              ]}
              onPress={() => onOpenReportDetail(selectedReport)}
              accessibilityRole="button"
              accessibilityLabel={`Lihat rincian laporan ${selectedReport.title}`}
            >
              <Text style={styles.detailButtonText}>Lihat Rincian Laporan Lengkap →</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.bottomCard}>
          <Text style={styles.bottomCardTitle}>Belum Ada Titik pada Kategori Ini</Text>
          <Text style={styles.bottomCardDesc}>
            Tidak ada laporan untuk kategori {filter}. Pilih kategori lain untuk melihat titik di peta.
          </Text>
          <View style={styles.bottomCardActions}>
            <Pressable
              style={({ pressed }) => [
                styles.detailButton,
                pressed && styles.detailButtonPressed,
              ]}
              onPress={() => setFilter("Semua")}
              accessibilityRole="button"
              accessibilityLabel="Tampilkan semua titik laporan di peta"
            >
              <Text style={styles.detailButtonText}>Tampilkan Semua Titik</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bgMain,
    },
    filterBar: {
      backgroundColor: colors.bgSurface,
      paddingVertical: Spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
      zIndex: 10,
    },
    locationError: {
      paddingHorizontal: Spacing.base,
      paddingVertical: Spacing.sm,
      backgroundColor: colors.warningSurface,
      borderBottomWidth: 1,
      borderBottomColor: colors.warningBorder,
    },
    locationErrorText: {
      color: colors.warningText,
      fontSize: 13,
      fontWeight: "600",
      lineHeight: 19,
    },
    filterScroll: {
      paddingHorizontal: Spacing.base,
      gap: Spacing.sm,
    },
    filterChip: {
      paddingHorizontal: Spacing.base,
      minHeight: Size.touchTarget,
      paddingVertical: 8,
      justifyContent: "center",
      borderRadius: Radius.pill,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderDefault,
    },
    filterChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterChipPressed: {
      opacity: 0.8,
      transform: [{ scale: 0.98 }],
    },
    filterChipText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.textSecondary,
    },
    filterChipTextSelected: {
      color: colors.textInverse,
      fontWeight: "700",
    },
    mapWrap: {
      flex: 1,
      position: "relative",
    },
    floatingControls: {
      position: "absolute",
      right: Spacing.base,
      top: Spacing.base,
      alignItems: "flex-end",
      gap: Spacing.sm,
    },
    trackingFab: {
      paddingHorizontal: Spacing.md,
      minHeight: Size.touchTarget,
      paddingVertical: 10,
      borderRadius: Radius.pill,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      ...Shadow.float,
    },
    trackingFabActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    recenterFab: {
      width: Size.touchTarget,
      height: Size.touchTarget,
      borderRadius: 24,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      alignItems: "center",
      justifyContent: "center",
      ...Shadow.float,
    },
    fabPressed: {
      opacity: 0.8,
    },
    trackingFabText: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
    },
    trackingFabTextActive: {
      color: colors.textInverse,
    },
    bottomCard: {
      backgroundColor: colors.bgSurface,
      borderTopLeftRadius: Radius.lg,
      borderTopRightRadius: Radius.lg,
      padding: Spacing.base,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
      ...Shadow.float,
    },
    bottomCardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    badgeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
    },
    catBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
    },
    catBadgeText: {
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 0.4,
    },
    timeText: {
      fontSize: 12,
      color: colors.textMuted,
    },
    distText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.primary,
    },
    bottomCardTitle: {
      ...Typography.h3,
      color: colors.textPrimary,
    },
    bottomCardDesc: {
      fontSize: 14,
      color: colors.textSecondary,
      marginTop: 4,
      lineHeight: 20,
    },
    bottomCardActions: {
      marginTop: Spacing.md,
    },
    detailButton: {
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      backgroundColor: colors.mintLight,
      borderWidth: 1,
      borderColor: colors.sageSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    detailButtonText: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: "700",
    },
    detailButtonPressed: {
      opacity: 0.8,
    },
  });
