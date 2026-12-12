import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Building2, MapPin, PhoneCall, ShieldCheck } from "lucide-react-native";
import { DisasterAlert, AlertLevel } from "../domain/disasterAlerts";
import { selectAlerts, useCivicStore } from "../store/useCivicStore";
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

export function AlertsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const alerts = useCivicStore(selectAlerts);
  const [selectedFilter, setSelectedFilter] = useState<"Semua" | AlertLevel>("Semua");

  const filteredAlerts = useMemo(
    () =>
      selectedFilter === "Semua"
        ? alerts
        : alerts.filter((a) => a.level === selectedFilter),
    [alerts, selectedFilter],
  );

  const handleEmergencyCall = useCallback(async (number: string, label: string) => {
    const url = `tel:${number}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert(
          `Hubungi ${number}`,
          `Silakan hubungi ${number} (${label}) melalui aplikasi telepon di perangkat Anda.`,
        );
      }
    } catch {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.alert(`Hubungi ${number} (${label}) melalui telepon Anda.`);
      } else {
        Alert.alert(
          `Hubungi ${number}`,
          `Tidak dapat membuka dialer secara otomatis. Hubungi ${number} (${label}) secara manual.`,
        );
      }
    }
  }, []);

  const renderHeader = () => (
    <View style={styles.headerSections}>
      {/* ── Banner Header ────────────────────────────────────────────── */}
      <View style={styles.headerNotice}>
        <View style={styles.headerNoticeTop}>
          <View style={styles.badgeSource}>
            <Text style={styles.badgeSourceText}>SUMBER RESMI TERINTEGRASI</Text>
          </View>
        </View>
        <Text style={styles.headerNoticeTitle}>
          Pusat Informasi &amp; Peringatan Dini Bencana
        </Text>
        <Text style={styles.headerNoticeDesc}>
          Pantauan mitigasi bencana berbasis komunitas untuk mendukung target{" "}
          <Text style={{ fontWeight: "700" }}>SDG 11.5</Text> (pengurangan risiko bencana perkotaan).
        </Text>
      </View>

      {/* ── Filter Pills ─────────────────────────────────────────────── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {(["Semua", "Kritis", "Waspada", "Informasi"] as ("Semua" | AlertLevel)[]).map((lvl) => {
          const isSelected = selectedFilter === lvl;
          return (
            <Pressable
              key={lvl}
              style={({ pressed }) => [
                styles.filterPill,
                isSelected && styles.filterPillSelected,
                pressed && styles.filterPillPressed,
              ]}
              onPress={() => setSelectedFilter(lvl)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Filter peringatan level ${lvl}`}
            >
              <Text
                style={[
                  styles.filterPillText,
                  isSelected && styles.filterPillTextSelected,
                ]}
              >
                {lvl}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderAlertItem = useCallback(
    ({ item: alert }: { item: DisasterAlert }) => {
      const isCritical = alert.level === "Kritis";
      const isWarning = alert.level === "Waspada";

      const levelColor = isCritical
        ? colors.criticalText
        : isWarning
        ? colors.warningText
        : colors.infoText;

      const levelBg = isCritical
        ? colors.criticalSurface
        : isWarning
        ? colors.warningSurface
        : colors.infoSurface;

      const levelBorder = isCritical
        ? colors.criticalBorder
        : isWarning
        ? colors.warningBorder
        : colors.infoBorder;

      return (
        <View style={[styles.alertCard, { borderColor: levelBorder }]}>
          <View style={styles.alertCardTop}>
            <View style={[styles.levelBadge, { backgroundColor: levelBg }]}>
              <Text style={[styles.levelBadgeText, { color: levelColor }]}>
                {alert.level.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.alertTimestamp}>{alert.timeAgo}</Text>
          </View>

          <Text style={styles.alertCardTitle}>{alert.title}</Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItemRow}>
              <MapPin size={15} color={colors.textSecondary} />
              <Text style={styles.metaItem}>{alert.location}</Text>
            </View>
            <View style={styles.metaItemRow}>
              <Building2 size={15} color={colors.textSecondary} />
              <Text style={styles.metaItem}>{alert.source}</Text>
            </View>
          </View>

          <Text style={styles.alertCardSummary}>{alert.summary}</Text>

          <View style={styles.actionGuideBox}>
            <Text style={styles.actionGuideTitle}>Langkah Mitigasi Mandiri Warga</Text>
            <Text style={styles.actionGuideText}>{alert.recommendedAction}</Text>
          </View>
        </View>
      );
    },
    [colors, styles],
  );

  const renderEmpty = () => (
    <View style={styles.emptyBox}>
      <View style={styles.emptyIconCircle}>
        <ShieldCheck color={colors.successText} size={26} />
      </View>
      <Text style={styles.emptyTitle}>
        Tidak Ada Peringatan Level {selectedFilter}
      </Text>
      <Text style={styles.emptyDesc}>
        Saat ini tidak ada peringatan aktif dengan status {selectedFilter} di wilayah Anda.
      </Text>
      <Pressable
        style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
        onPress={() => setSelectedFilter("Semua")}
        accessibilityRole="button"
        accessibilityLabel="Tampilkan semua peringatan bencana"
      >
        <Text style={styles.resetBtnText}>Tampilkan Semua Peringatan</Text>
      </Pressable>
    </View>
  );

  const renderFooter = () => (
    <View style={styles.emergencyCard}>
      <Text style={styles.emergencyTitle}>Panggilan Darurat Kota</Text>
      <Text style={styles.emergencyDesc}>
        Ketuk salah satu nomor di bawah untuk langsung menghubungi layanan darurat:
      </Text>
      <View style={styles.emergencyNumbers}>
        <Pressable
          style={({ pressed }) => [
            styles.emergencyItem,
            pressed && styles.pressed,
          ]}
          onPress={() => handleEmergencyCall("112", "Layanan Darurat Terpadu")}
          accessibilityRole="button"
          accessibilityLabel="Telepon 112 Layanan Darurat Terpadu"
        >
          <View style={styles.emergencyTopRow}>
            <PhoneCall color={colors.criticalText} size={18} />
            <Text style={[styles.emergencyNum, Typography.tabularNums]}>112</Text>
          </View>
          <Text style={styles.emergencyLabel}>Layanan Darurat Terpadu</Text>
          <Text style={styles.emergencyCta}>Ketuk untuk menelepon</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.emergencyItem,
            pressed && styles.pressed,
          ]}
          onPress={() => handleEmergencyCall("113", "Dinas Pemadam & Penyelamatan")}
          accessibilityRole="button"
          accessibilityLabel="Telepon 113 Dinas Pemadam dan Penyelamatan"
        >
          <View style={styles.emergencyTopRow}>
            <PhoneCall color={colors.criticalText} size={18} />
            <Text style={[styles.emergencyNum, Typography.tabularNums]}>113</Text>
          </View>
          <Text style={styles.emergencyLabel}>Pemadam &amp; Penyelamatan</Text>
          <Text style={styles.emergencyCta}>Ketuk untuk menelepon</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={filteredAlerts}
      keyExtractor={(item) => item.id}
      renderItem={renderAlertItem}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={renderEmpty}
      ListFooterComponent={renderFooter}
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
      gap: Spacing.base,
      marginBottom: Spacing.base,
    },
    headerNotice: {
      backgroundColor: LightColors.primaryDark,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      ...Shadow.card,
    },
    headerNoticeTop: {
      flexDirection: "row",
      marginBottom: 8,
    },
    badgeSource: {
      backgroundColor: "rgba(255,255,255,0.22)",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
    },
    badgeSourceText: {
      color: LightColors.textInverse,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 0.5,
    },
    headerNoticeTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: LightColors.textInverse,
      lineHeight: 24,
    },
    headerNoticeDesc: {
      fontSize: 14,
      color: LightColors.mintLight,
      marginTop: 4,
      lineHeight: 20,
    },
    filterRow: {
      flexDirection: "row",
      gap: Spacing.sm,
      paddingRight: Spacing.base,
    },
    filterPill: {
      paddingHorizontal: Spacing.base,
      minHeight: Size.touchTarget,
      paddingVertical: 8,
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
    filterPillPressed: {
      opacity: 0.8,
      transform: [{ scale: 0.98 }],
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
    alertCard: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      borderWidth: 1,
      ...Shadow.card,
    },
    alertCardTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    levelBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
    },
    levelBadgeText: {
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 0.5,
    },
    alertTimestamp: {
      fontSize: 12,
      color: colors.textMuted,
    },
    alertCardTitle: {
      ...Typography.h3,
      fontSize: 16,
      color: colors.textPrimary,
    },
    metaRow: {
      flexDirection: "column",
      gap: 4,
      marginTop: 8,
      marginBottom: 10,
    },
    metaItemRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.xs + 2,
    },
    metaItem: {
      flexShrink: 1,
      fontSize: 13,
      color: colors.textSecondary,
      fontWeight: "500",
      lineHeight: 19,
    },
    alertCardSummary: {
      fontSize: 14,
      color: colors.textPrimary,
      lineHeight: 22,
    },
    actionGuideBox: {
      marginTop: Spacing.md,
      padding: Spacing.md,
      borderRadius: Radius.md,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    actionGuideTitle: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
      marginBottom: 4,
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    actionGuideText: {
      fontSize: 14,
      color: colors.textPrimary,
      lineHeight: 21,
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
    emptyIconCircle: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.successSurface,
      alignItems: "center",
      justifyContent: "center",
    },
    emptyTitle: {
      ...Typography.h3,
      color: colors.textPrimary,
      textAlign: "center",
    },
    emptyDesc: {
      ...Typography.caption,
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
    emergencyCard: {
      marginTop: Spacing.base,
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      ...Shadow.card,
    },
    emergencyTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.textPrimary,
    },
    emergencyDesc: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 4,
      marginBottom: Spacing.md,
      lineHeight: 19,
    },
    emergencyNumbers: {
      flexDirection: "row",
      gap: Spacing.md,
    },
    emergencyItem: {
      flex: 1,
      minHeight: 96,
      backgroundColor: colors.criticalSurface,
      borderRadius: Radius.md,
      padding: Spacing.md,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.criticalBorder,
    },
    emergencyTopRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    emergencyNum: {
      fontSize: 24,
      fontWeight: "900",
      color: colors.criticalText,
    },
    emergencyLabel: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.textPrimary,
      textAlign: "center",
      marginTop: 4,
    },
    emergencyCta: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.criticalText,
      marginTop: 2,
    },
    pressed: {
      opacity: 0.82,
    },
  });
