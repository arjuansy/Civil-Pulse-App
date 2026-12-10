import React, { useMemo } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Check, Moon, Settings, Smartphone, Sun } from "lucide-react-native";
import { CivicUserSession } from "../storage/secureStore";
import { CivicPermissionType, PermissionState } from "../hooks/useJustInTimePermissions";
import {
  Radius,
  Shadow,
  Size,
  Spacing,
  ThemeColors,
  Typography,
} from "../design/tokens";
import { ThemePreference, useTheme } from "../design/ThemeContext";

interface VaultProfileScreenProps {
  activeSession: CivicUserSession | null;
  onLogout: () => void;
  initialDataError: string | null;
  onOpenCamera: () => void;
  permissionStatuses: Record<CivicPermissionType, PermissionState>;
  onRequestPermission: (type: CivicPermissionType) => void;
  onOpenDeviceSettings: () => void;
}

const PERMISSION_LABELS: Record<PermissionState, string> = {
  granted: "Diizinkan",
  denied: "Belum diizinkan",
  blocked: "Diblokir di perangkat",
  undetermined: "Belum diatur",
};

export function VaultProfileScreen({
  activeSession,
  onLogout,
  initialDataError,
  onOpenCamera,
  permissionStatuses,
  onRequestPermission,
  onOpenDeviceSettings,
}: VaultProfileScreenProps) {
  const { colors, preference, setPreference } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isWeb = Platform.OS === "web";

  const isCameraGranted = permissionStatuses.camera === "granted";
  const isLocationGranted = permissionStatuses.location === "granted";
  const isStorageGranted = permissionStatuses.storage === "granted";

  const themeOptions: { key: ThemePreference; label: string; icon: React.ReactNode }[] = [
    {
      key: "system",
      label: "Otomatis",
      icon: (
        <Smartphone
          size={16}
          color={preference === "system" ? colors.textInverse : colors.textSecondary}
        />
      ),
    },
    {
      key: "light",
      label: "Terang",
      icon: (
        <Sun
          size={16}
          color={preference === "light" ? colors.textInverse : colors.textSecondary}
        />
      ),
    },
    {
      key: "dark",
      label: "Gelap",
      icon: (
        <Moon
          size={16}
          color={preference === "dark" ? colors.textInverse : colors.textSecondary}
        />
      ),
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── 1. AKUN WARGA ─────────────────────────────────────────────── */}
      <View style={styles.cardSection}>
        <View style={styles.sectionBadge}>
          <Text style={styles.sectionBadgeText}>AKUN WARGA</Text>
        </View>
        <Text style={styles.sectionTitle}>Profil &amp; Keamanan Akun</Text>
        <Text style={styles.sectionSubtitle}>
          {isWeb
            ? "Sesi login Anda tersimpan di penyimpanan lokal browser pada perangkat ini."
            : "Sesi login Anda dilindungi enkripsi bawaan perangkat (Keystore / Keychain)."}
        </Text>

        {initialDataError ? (
          <Text style={styles.storageError} accessibilityRole="alert">
            {initialDataError}
          </Text>
        ) : null}

        <View style={styles.sessionStatusBox}>
          <Text style={styles.sessionBoxTitle}>Informasi Sesi Aktif</Text>
          {activeSession ? (
            <View style={styles.sessionData}>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionKey}>Nama</Text>
                <Text style={styles.sessionVal}>{activeSession.namaLengkap}</Text>
              </View>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionKey}>NIK</Text>
                <Text style={[styles.sessionVal, Typography.tabularNums]}>
                  {activeSession.nik.slice(0, 4)}••••••••{activeSession.nik.slice(-4)}
                </Text>
              </View>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionKey}>Penyimpanan</Text>
                <Text style={styles.sessionVal}>
                  {isWeb ? "Penyimpanan Browser" : "Enkripsi Perangkat"}
                </Text>
              </View>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionKey}>Waktu Masuk</Text>
                <Text style={styles.sessionVal}>
                  {new Date(activeSession.waktuLogin).toLocaleString("id-ID")}
                </Text>
              </View>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionKey}>Peran</Text>
                <Text style={[styles.sessionVal, { color: colors.primary, fontWeight: "700" }]}>
                  {activeSession.role.toUpperCase()}
                </Text>
              </View>
              <Pressable
                style={({ pressed }) => [
                  styles.logoutBtn,
                  pressed && styles.actionPressed,
                ]}
                onPress={onLogout}
                accessibilityRole="button"
                accessibilityLabel="Keluar dari akun warga"
              >
                <Text style={styles.dangerBtnText}>Keluar dari Akun</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.sessionEmptyText}>
              Belum ada sesi aktif. Masuk terlebih dahulu untuk mengelola laporan Anda.
            </Text>
          )}
        </View>
      </View>

      {/* ── 2. TAMPILAN / TEMA ────────────────────────────────────────── */}
      <View style={styles.cardSection}>
        <View style={styles.sectionBadge}>
          <Text style={styles.sectionBadgeText}>TAMPILAN</Text>
        </View>
        <Text style={styles.sectionTitle}>Tema Aplikasi</Text>
        <Text style={styles.sectionSubtitle}>
          Pilih mode gelap untuk kenyamanan mata saat melapor pada malam hari.
        </Text>

        <View style={styles.themeRow} accessibilityRole="radiogroup">
          {themeOptions.map((opt) => {
            const selected = preference === opt.key;
            return (
              <Pressable
                key={opt.key}
                style={({ pressed }) => [
                  styles.themeBtn,
                  selected && styles.themeBtnSelected,
                  pressed && styles.actionPressed,
                ]}
                onPress={() => setPreference(opt.key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`Tema ${opt.label}`}
              >
                {opt.icon}
                <Text style={[styles.themeBtnText, selected && styles.themeBtnTextSelected]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ── 3. IZIN APLIKASI ──────────────────────────────────────────── */}
      <View style={styles.cardSection}>
        <View style={styles.sectionBadge}>
          <Text style={styles.sectionBadgeText}>IZIN APLIKASI</Text>
        </View>
        <Text style={styles.sectionTitle}>Privasi &amp; Akses Perangkat</Text>
        <Text style={styles.sectionSubtitle}>
          Izin hanya diminta saat Anda menggunakan fitur terkait. Anda dapat mengatur ulang kapan saja.
        </Text>

        <View style={styles.permissionsList}>
          {/* Kamera */}
          <View style={styles.permItem}>
            <View style={{ flex: 1, paddingRight: Spacing.sm }}>
              <Text style={styles.permName}>Kamera</Text>
              <Text style={styles.permStatus}>
                {PERMISSION_LABELS[permissionStatuses.camera]}
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: Spacing.xs + 2 }}>
              <Pressable
                style={({ pressed }) => [
                  isCameraGranted ? styles.permActionBtnGranted : styles.permActionBtnPrimary,
                  pressed && !isCameraGranted && styles.actionPressed,
                ]}
                onPress={() => onRequestPermission("camera")}
                disabled={isCameraGranted}
                accessibilityRole="button"
                accessibilityState={{ disabled: isCameraGranted }}
                accessibilityLabel={
                  isCameraGranted ? "Izin kamera telah aktif" : "Aktifkan izin kamera"
                }
              >
                {isCameraGranted ? <Check color={colors.successText} size={14} /> : null}
                <Text
                  style={
                    isCameraGranted ? styles.permActionTextGranted : styles.permActionTextPrimary
                  }
                >
                  {isCameraGranted ? "Telah Aktif" : "Aktifkan"}
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.permActionBtn, pressed && styles.actionPressed]}
                onPress={onOpenCamera}
                accessibilityRole="button"
                accessibilityLabel="Buka kamera laporan"
              >
                <Text style={styles.permActionText}>Buka</Text>
              </Pressable>
            </View>
          </View>

          {/* Lokasi */}
          <View style={styles.permItem}>
            <View style={{ flex: 1, paddingRight: Spacing.sm }}>
              <Text style={styles.permName}>Lokasi GPS</Text>
              <Text style={styles.permStatus}>
                {PERMISSION_LABELS[permissionStatuses.location]}
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                isLocationGranted ? styles.permActionBtnGranted : styles.permActionBtnPrimary,
                pressed && !isLocationGranted && styles.actionPressed,
              ]}
              onPress={() => onRequestPermission("location")}
              disabled={isLocationGranted}
              accessibilityRole="button"
              accessibilityState={{ disabled: isLocationGranted }}
              accessibilityLabel={
                isLocationGranted ? "Izin lokasi GPS telah aktif" : "Aktifkan izin lokasi GPS"
              }
            >
              {isLocationGranted ? <Check color={colors.successText} size={14} /> : null}
              <Text
                style={
                  isLocationGranted ? styles.permActionTextGranted : styles.permActionTextPrimary
                }
              >
                {isLocationGranted ? "Telah Aktif" : "Aktifkan"}
              </Text>
            </Pressable>
          </View>

          {/* Storage */}
          <View style={styles.permItem}>
            <View style={{ flex: 1, paddingRight: Spacing.sm }}>
              <Text style={styles.permName}>Galeri &amp; Media</Text>
              <Text style={styles.permStatus}>
                {PERMISSION_LABELS[permissionStatuses.storage]}
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                isStorageGranted ? styles.permActionBtnGranted : styles.permActionBtnPrimary,
                pressed && !isStorageGranted && styles.actionPressed,
              ]}
              onPress={() => onRequestPermission("storage")}
              disabled={isStorageGranted}
              accessibilityRole="button"
              accessibilityState={{ disabled: isStorageGranted }}
              accessibilityLabel={
                isStorageGranted
                  ? "Izin galeri dan media telah aktif"
                  : "Aktifkan izin galeri dan media"
              }
            >
              {isStorageGranted ? <Check color={colors.successText} size={14} /> : null}
              <Text
                style={
                  isStorageGranted ? styles.permActionTextGranted : styles.permActionTextPrimary
                }
              >
                {isStorageGranted ? "Telah Aktif" : "Aktifkan"}
              </Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.settingsRedirectBtn,
            pressed && styles.actionPressed,
          ]}
          onPress={onOpenDeviceSettings}
          accessibilityRole="button"
          accessibilityLabel="Buka pengaturan aplikasi di perangkat"
        >
          <Settings color={colors.textSecondary} size={18} />
          <Text style={styles.settingsRedirectText}>Buka Pengaturan Perangkat</Text>
        </Pressable>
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
    cardSection: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      ...Shadow.card,
    },
    sectionBadge: {
      backgroundColor: colors.mintLight,
      alignSelf: "flex-start",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.sm,
      marginBottom: 8,
    },
    sectionBadgeText: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
      letterSpacing: 0.5,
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
      marginTop: 4,
      marginBottom: Spacing.md,
      lineHeight: 19,
    },
    storageError: {
      color: colors.criticalText,
      backgroundColor: colors.criticalSurface,
      borderRadius: Radius.sm,
      padding: Spacing.sm,
      fontSize: 13,
      fontWeight: "600",
      marginBottom: Spacing.md,
    },
    logoutBtn: {
      minHeight: Size.buttonHeight,
      marginTop: Spacing.md,
      backgroundColor: colors.criticalSurface,
      borderRadius: Radius.sm,
      borderWidth: 1,
      borderColor: colors.criticalBorder,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: Spacing.md,
    },
    dangerBtnText: {
      color: colors.criticalText,
      fontSize: 14,
      fontWeight: "700",
    },
    sessionStatusBox: {
      padding: Spacing.md,
      borderRadius: Radius.md,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    sessionBoxTitle: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.textPrimary,
      marginBottom: 8,
    },
    sessionData: {
      gap: 6,
    },
    sessionRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: Spacing.sm,
    },
    sessionKey: {
      fontSize: 13,
      color: colors.textSecondary,
    },
    sessionVal: {
      flexShrink: 1,
      fontSize: 13,
      fontWeight: "600",
      color: colors.textPrimary,
      textAlign: "right",
    },
    sessionEmptyText: {
      fontSize: 14,
      color: colors.textMuted,
      lineHeight: 20,
    },
    themeRow: {
      flexDirection: "row",
      gap: Spacing.sm,
    },
    themeBtn: {
      flex: 1,
      minHeight: Size.touchTarget,
      borderRadius: Radius.md,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: Spacing.sm,
    },
    themeBtnSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    themeBtnText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.textSecondary,
    },
    themeBtnTextSelected: {
      color: colors.textInverse,
    },
    permissionsList: {
      gap: Spacing.sm,
    },
    permItem: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      padding: Spacing.md,
      borderRadius: Radius.md,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderDefault,
    },
    permName: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.textPrimary,
    },
    permStatus: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    permActionBtn: {
      paddingHorizontal: 12,
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      backgroundColor: colors.mintLight,
      borderWidth: 1,
      borderColor: colors.sageSoft,
      justifyContent: "center",
      alignItems: "center",
    },
    permActionBtnPrimary: {
      paddingHorizontal: 14,
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
    },
    permActionBtnGranted: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      paddingHorizontal: 12,
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      backgroundColor: colors.successSurface,
      borderWidth: 1,
      borderColor: colors.successBorder,
    },
    permActionText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.primary,
    },
    permActionTextPrimary: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.textInverse,
    },
    permActionTextGranted: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.successText,
    },
    settingsRedirectBtn: {
      marginTop: Spacing.md,
      minHeight: Size.buttonHeight,
      borderRadius: Radius.sm,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
    },
    settingsRedirectText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.textSecondary,
      flexShrink: 1,
    },
    actionPressed: {
      opacity: 0.8,
    },
  });
