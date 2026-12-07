import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Landmark, Map, Plus, Siren, UserRound } from "lucide-react-native";
import { Colors, Radius, Shadow, Size, Spacing } from "../design/tokens";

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
  return (
    <View style={styles.navBarContainer}>
      {/* Tab 1: Beranda */}
      <Pressable
        style={({ pressed }) => [styles.navItem, pressed && styles.navItemPressed]}
        onPress={() => onSelectTab("beranda")}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === "beranda" }}
        accessibilityLabel="Menu Beranda"
      >
        <Landmark color={activeTab === "beranda" ? Colors.primary : Colors.textMuted} size={22} />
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
        <Map color={activeTab === "peta" ? Colors.primary : Colors.textMuted} size={22} />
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
          <Plus color={Colors.textInverse} size={22} strokeWidth={3} />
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
        <Siren color={activeTab === "siaga" ? Colors.primary : Colors.textMuted} size={22} />
        <Text style={[styles.navLabel, activeTab === "siaga" && styles.navLabelActive]}>
          Siaga
        </Text>
      </Pressable>

      {/* Tab 4: Akun (keeps the existing vault route key) */}
      <Pressable
        style={({ pressed }) => [styles.navItem, pressed && styles.navItemPressed]}
        onPress={() => onSelectTab("vault")}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === "vault" }}
        accessibilityLabel="Menu Akun Warga"
      >
        <UserRound color={activeTab === "vault" ? Colors.primary : Colors.textMuted} size={22} />
        <Text style={[styles.navLabel, activeTab === "vault" && styles.navLabelActive]}>
          Akun
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  navBarContainer: {
    height: 64,
    backgroundColor: Colors.bgSurface,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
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
  },
  navItemPressed: {
    opacity: 0.72,
  },
  navLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.textMuted,
    marginTop: 2,
  },
  navLabelActive: {
    color: Colors.primary,
    fontWeight: "800",
  },
  centerActionWrap: {
    width: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  centerActionButton: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow.float,
    marginTop: -16,
  },
  centerActionPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  centerActionLabel: {
    color: Colors.textInverse,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
});
