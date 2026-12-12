import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  ClipboardCheck,
  LayoutDashboard,
  Map,
  Siren,
  UserCog,
} from "lucide-react-native";
import { Radius, Shadow, Spacing, ThemeColors, Typography } from "../design/tokens";
import { useTheme } from "../design/ThemeContext";
import type { AdminNavTab } from "../store/useCivicStore";

interface AdminBottomNavBarProps {
  activeTab: AdminNavTab;
  pendingCount: number;
  onSelectTab: (tab: AdminNavTab) => void;
}

export function AdminBottomNavBar({
  activeTab,
  pendingCount,
  onSelectTab,
}: AdminBottomNavBarProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const tabs: {
    key: AdminNavTab;
    label: string;
    a11yLabel: string;
    badge?: number;
    icon: (color: string) => React.ReactNode;
  }[] = [
    {
      key: "dashboard",
      label: "Ringkasan",
      a11yLabel: "Menu Ringkasan Admin",
      icon: (color) => <LayoutDashboard color={color} size={21} />,
    },
    {
      key: "moderasi",
      label: "Moderasi",
      a11yLabel: `Menu Moderasi Laporan${pendingCount > 0 ? `, ${pendingCount} menunggu` : ""}`,
      badge: pendingCount > 0 ? pendingCount : undefined,
      icon: (color) => <ClipboardCheck color={color} size={21} />,
    },
    {
      key: "peringatan",
      label: "Siaga",
      a11yLabel: "Menu Kelola Peringatan Dini",
      icon: (color) => <Siren color={color} size={21} />,
    },
    {
      key: "peta",
      label: "Peta",
      a11yLabel: "Menu Peta Hotspot Admin",
      icon: (color) => <Map color={color} size={21} />,
    },
    {
      key: "akun",
      label: "Akun",
      a11yLabel: "Menu Akun Admin",
      icon: (color) => <UserCog color={color} size={21} />,
    },
  ];

  return (
    <View style={styles.navBarContainer} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        const iconColor = isActive ? colors.primary : colors.textMuted;

        return (
          <Pressable
            key={tab.key}
            style={({ pressed }) => [styles.navItem, pressed && styles.navItemPressed]}
            onPress={() => onSelectTab(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tab.a11yLabel}
          >
            <View style={styles.iconWrap}>
              {tab.icon(iconColor)}
              {tab.badge !== undefined ? (
                <View style={styles.badge}>
                  <Text style={[styles.badgeText, Typography.tabularNums]}>
                    {tab.badge > 99 ? "99+" : tab.badge}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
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
    iconWrap: {
      position: "relative",
      alignItems: "center",
      justifyContent: "center",
    },
    badge: {
      position: "absolute",
      top: -6,
      right: -12,
      minWidth: 18,
      height: 18,
      borderRadius: Radius.pill,
      backgroundColor: colors.critical,
      paddingHorizontal: 4,
      alignItems: "center",
      justifyContent: "center",
    },
    badgeText: {
      color: colors.textInverse,
      fontSize: 10,
      fontWeight: "800",
    },
    navLabel: {
      fontSize: 11,
      fontWeight: "600",
      color: colors.textMuted,
      marginTop: 3,
    },
    navLabelActive: {
      color: colors.primary,
      fontWeight: "800",
    },
  });
