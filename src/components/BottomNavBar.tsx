import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Landmark, Map, Plus, Siren, UserRound } from "lucide-react-native";
import { Radius, Shadow, Spacing, ThemeColors } from "../design/tokens";
import { useTheme } from "../design/ThemeContext";

export type ActiveNavTab = "beranda" | "peta" | "siaga" | "vault";

interface BottomNavBarProps {
  activeTab: ActiveNavTab;
  onSelectTab: (tab: ActiveNavTab) => void;
  onOpenReportModal: () => void;
}

export function BottomNavBar({
  activeTab,
  onSelectTab,
  onOpenReportModal,
}: BottomNavBarProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.navBarContainer} accessibilityRole="tablist">
      {/* Tab 1: Beranda */}
      <Pressable
        style={({ pressed }) => [styles.navItem, pressed && styles.navItemPressed]}
        onPress={() => onSelectTab("beranda")}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === "beranda" }}
        accessibilityLabel="Menu Beranda"
      >
        <Landmark color={activeTab === "beranda" ? colors.primary : colors.textMuted} size={22} />
        <Text style={[styles.navLabel, activeTab === "beranda" && styles.navLabelActive]}>
          Beranda
        </Text>
      </Pressable>

      {/* Tab 2: Peta */}
      <Pressable
        style={({ pressed }) => [styles.navItem, pressed && styles.navItemPressed]}
        onPress={() => onSelectTab("peta")}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === "peta" }}
        accessibilityLabel="Menu Peta Komunitas"
      >
        <Map color={activeTab === "peta" ? colors.primary : colors.textMuted} size={22} />
        <Text style={[styles.navLabel, activeTab === "peta" && styles.navLabelActive]}>
          Peta
        </Text>
      </Pressable>

      {/* Center Action: Lapor Baru (+) */}
      <View style={styles.centerActionWrap}>
        <Pressable
          style={({ pressed }) => [
            styles.centerActionButton,
            pressed && styles.centerActionPressed,
          ]}
          onPress={onOpenReportModal}
          accessibilityRole="button"
          accessibilityLabel="Buat Laporan Baru"
        >
          <Plus color={colors.textInverse} size={20} strokeWidth={3} />
          <Text style={styles.centerActionLabel}>Lapor</Text>
        </Pressable>
      </View>

      {/* Tab 3: Siaga */}
      <Pressable
        style={({ pressed }) => [styles.navItem, pressed && styles.navItemPressed]}
        onPress={() => onSelectTab("siaga")}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === "siaga" }}
        accessibilityLabel="Menu Siaga Bencana"
      >
        <Siren color={activeTab === "siaga" ? colors.primary : colors.textMuted} size={22} />
        <Text style={[styles.navLabel, activeTab === "siaga" && styles.navLabelActive]}>
          Siaga
        </Text>
      </Pressable>

      {/* Tab 4: Akun */}
      <Pressable
        style={({ pressed }) => [styles.navItem, pressed && styles.navItemPressed]}
        onPress={() => onSelectTab("vault")}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === "vault" }}
        accessibilityLabel="Menu Akun Warga"
      >
        <UserRound color={activeTab === "vault" ? colors.primary : colors.textMuted} size={22} />
        <Text style={[styles.navLabel, activeTab === "vault" && styles.navLabelActive]}>
          Akun
        </Text>
      </Pressable>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    navBarContainer: {
      height: 68,
      backgroundColor: colors.bgSurface,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-around",
      paddingHorizontal: Spacing.xs,
      ...Shadow.float,
    },
    navItem: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      height: "100%",
      minHeight: 48,
    },
    navItemPressed: {
      opacity: 0.72,
    },
    navLabel: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.textMuted,
      marginTop: 2,
    },
    navLabelActive: {
      color: colors.primary,
      fontWeight: "800",
    },
    centerActionWrap: {
      width: 64,
      alignItems: "center",
      justifyContent: "center",
    },
    centerActionButton: {
      width: 54,
      height: 54,
      borderRadius: Radius.lg,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      ...Shadow.float,
      marginTop: -14,
    },
    centerActionPressed: {
      opacity: 0.85,
      transform: [{ scale: 0.96 }],
    },
    centerActionLabel: {
      color: colors.textInverse,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.2,
    },
  });
