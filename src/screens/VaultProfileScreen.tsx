import React from "react";
import {
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Settings } from "lucide-react-native";
import { CivicUserSession } from "../storage/secureStore";
import { CivicPermissionType, PermissionState } from "../hooks/useJustInTimePermissions";
import { Colors, Radius, Shadow, Size, Spacing, Typography } from "../design/tokens";

interface VaultProfileScreenProps {
  inputNik: string;
  setInputNik: (v: string) => void;
  inputPassword: string;
  setInputPassword: (v: string) => void;
  activeSession: CivicUserSession | null;
  onLogin: () => void;
  onLogout: () => void;
  initialDataError: string | null;
  onOpenCamera: () => void;
  permissionStatuses: Record<CivicPermissionType, PermissionState>;
  onRequestPermission: (type: CivicPermissionType) => void;
  onOpenDeviceSettings: () => void;
}

export function VaultProfileScreen({
  inputNik,
  setInputNik,
  inputPassword,
  setInputPassword,
  activeSession,
  onLogin,
  onLogout,
  initialDataError,
  onOpenCamera,
  permissionStatuses,
  onRequestPermission,
  onOpenDeviceSettings,
}: VaultProfileScreenProps) {
  const isWeb = Platform.OS === "web";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── 1. ACCOUNT LOGIN & SECURE STORE ──────────────────────────── */}
      <View style={styles.cardSection}>
        <View style={styles.sectionBadge}>
          <Text style={styles.sectionBadgeText}>1. AKUN WARGA · EXPO SECURESTORE</Text>
        </View>
        <Text style={styles.sectionTitle}>
          {activeSession
            ? "Akun Warga Aktif"
            : isWeb
            ? "Login Demo Browser"
            : "Login Warga"}
        </Text>
        <Text style={styles.sectionSubtitle}>
          {isWeb
            ? "Mode web hanya menyimpan sesi sementara di memori tab. Jangan gunakan kredensial nyata."
            : "Sesi autentikasi disimpan dengan Expo SecureStore di Android Keystore atau iOS Keychain."}
        </Text>

        {initialDataError ? (
          <Text style={styles.storageError} accessibilityRole="alert">
            {initialDataError}
          </Text>
        ) : null}

        {!activeSession ? (
          <View style={styles.formBox}>
            <Text style={styles.inputLabel}>Nomor Induk Kependudukan (16 Digit NIK)</Text>
            <TextInput
              style={styles.textInput}
              value={inputNik}
              onChangeText={setInputNik}
              keyboardType="numeric"
              maxLength={16}
              placeholder="Masukkan 16 digit NIK Anda"
              placeholderTextColor={Colors.textMuted}
              accessibilityLabel="Nomor Induk Kependudukan"
            />

            <Text style={styles.inputLabel}>Kata Sandi Akses</Text>
            <TextInput
              style={styles.textInput}
              value={inputPassword}
              onChangeText={setInputPassword}
              secureTextEntry
              placeholder="Masukkan kata sandi"
              placeholderTextColor={Colors.textMuted}
              accessibilityLabel="Kata sandi akun"
            />

            <Text style={styles.formHint}>
              NIK harus 16 digit dan kata sandi minimal 4 karakter.
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.actionPressed,
              ]}
              onPress={onLogin}
              accessibilityRole="button"
              accessibilityLabel={
                isWeb ? "Masuk ke sesi demo browser" : "Masuk dengan Expo SecureStore"
              }
            >
              <Text style={styles.primaryBtnText}>
                {isWeb ? "Masuk Demo" : "Masuk Aman"}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Session state, without exposing the stored token */}
        <View style={styles.sessionStatusBox}>
          <Text style={styles.sessionBoxTitle}>
            {isWeb ? "Status Sesi Browser:" : "Status Sesi SecureStore:"}
          </Text>
          {activeSession ? (
            <View style={styles.sessionData}>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionKey}>NIK:</Text>
                <Text style={styles.sessionVal}>
                  {activeSession.nik.slice(0, 4)}••••••••{activeSession.nik.slice(-4)}
                </Text>
              </View>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionKey}>Penyimpanan:</Text>
                <Text style={styles.sessionVal}>
                  {isWeb ? "Memori tab sementara" : "Keystore / Keychain"}
                </Text>
              </View>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionKey}>Waktu Login:</Text>
                <Text style={styles.sessionVal}>
                  {new Date(activeSession.waktuLogin).toLocaleString("id-ID")}
                </Text>
              </View>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionKey}>Peran:</Text>
                <Text style={[styles.sessionVal, { color: Colors.primary, fontWeight: "700" }]}>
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
                accessibilityLabel="Keluar dan hapus sesi tersimpan"
              >
                <Text style={styles.dangerBtnText}>Keluar dari Akun</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.sessionEmptyText}>
              {isWeb
                ? "Belum ada sesi aktif. Masuk untuk memulai sesi demo."
                : "Belum ada sesi tersimpan. Masuk untuk menyimpan sesi autentikasi dengan aman."}
            </Text>
          )}
        </View>
      </View>

      {/* ── 2. RUNTIME PERMISSIONS (JUST-IN-TIME) ─────────────────────── */}
      <View style={styles.cardSection}>
        <View style={styles.sectionBadge}>
          <Text style={styles.sectionBadgeText}>2. RUNTIME PERMISSIONS (JIT)</Text>
        </View>
        <Text style={styles.sectionTitle}>Izin Sesuai Kebutuhan</Text>
        <Text style={styles.sectionSubtitle}>
          Prinsip privasi minim: Izin hanya diminta saat fitur diakses. Jika ditolak permanen, aplikasi mengarahkan ke pengaturan perangkat.
        </Text>

        <View style={styles.permissionsList}>
          {/* Kamera */}
          <View style={styles.permItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.permName}>Kamera</Text>
              <Text style={styles.permStatus}>Status: {permissionStatuses.camera}</Text>
            </View>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Pressable
                style={styles.permActionBtn}
                onPress={() => onRequestPermission("camera")}
              >
                <Text style={styles.permActionText}>Cek Izin</Text>
              </Pressable>
              <Pressable
                style={[styles.permActionBtn, { backgroundColor: Colors.primary }]}
                onPress={onOpenCamera}
              >
                <Text style={[styles.permActionText, { color: Colors.textInverse }]}>
                  Buka Kamera
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Lokasi */}
          <View style={styles.permItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.permName}>Lokasi GPS</Text>
              <Text style={styles.permStatus}>Status: {permissionStatuses.location}</Text>
            </View>
            <Pressable
              style={[styles.permActionBtn, { backgroundColor: Colors.primary }]}
              onPress={() => onRequestPermission("location")}
            >
              <Text style={[styles.permActionText, { color: Colors.textInverse }]}>
                Minta Izin
              </Text>
            </Pressable>
          </View>

          {/* Storage */}
          <View style={styles.permItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.permName}>Galeri / Storage</Text>
              <Text style={styles.permStatus}>Status: {permissionStatuses.storage}</Text>
            </View>
            <Pressable
              style={[styles.permActionBtn, { backgroundColor: Colors.primary }]}
              onPress={() => onRequestPermission("storage")}
            >
              <Text style={[styles.permActionText, { color: Colors.textInverse }]}>
                Minta Izin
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
        >
          <Settings color={Colors.textSecondary} size={18} />
          <Text style={styles.settingsRedirectText}>Buka Pengaturan Perangkat (App Settings)</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgMain,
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
    backgroundColor: Colors.bgSurface,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    ...Shadow.card,
  },
  sectionBadge: {
    backgroundColor: Colors.mintLight,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    marginBottom: 6,
  },
  sectionBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  sectionTitle: {
    ...Typography.h2,
    fontSize: 16,
  },
  sectionSubtitle: {
    ...Typography.caption,
    marginTop: 2,
    marginBottom: Spacing.md,
    lineHeight: 16,
  },
  storageError: {
    color: Colors.criticalText,
    backgroundColor: Colors.criticalSurface,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    fontSize: 12,
    fontWeight: "600",
    marginBottom: Spacing.md,
  },
  formBox: {
    gap: Spacing.xs,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.textSecondary,
    marginTop: 6,
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: Colors.bgSubtle,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    minHeight: Size.inputHeight,
    fontSize: 16,
    color: Colors.textPrimary,
  },
  formHint: {
    fontSize: 12,
    lineHeight: 18,
    color: Colors.textSecondary,
  },
  primaryBtn: {
    width: "100%",
    height: Size.buttonHeight,
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: "700",
  },
  logoutBtn: {
    minHeight: Size.buttonHeight,
    marginTop: Spacing.md,
    backgroundColor: Colors.criticalSurface,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.criticalBorder,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.md,
  },
  dangerBtnText: {
    color: Colors.criticalText,
    fontSize: 14,
    fontWeight: "700",
  },
  sessionStatusBox: {
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.bgSubtle,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  sessionBoxTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  sessionData: {
    gap: 4,
  },
  sessionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  sessionKey: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  sessionVal: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "600",
    color: Colors.textPrimary,
    textAlign: "right",
  },
  sessionEmptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    lineHeight: 20,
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
    backgroundColor: Colors.bgSubtle,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
  },
  permName: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  permStatus: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    textTransform: "capitalize",
  },
  permActionBtn: {
    paddingHorizontal: 10,
    minHeight: 48,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    backgroundColor: Colors.mintLight,
    borderWidth: 1,
    borderColor: Colors.sageSoft,
    justifyContent: "center",
  },
  permActionText: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.primary,
  },
  settingsRedirectBtn: {
    marginTop: Spacing.md,
    height: Size.buttonHeight,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bgSubtle,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  settingsRedirectText: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  actionPressed: {
    opacity: 0.8,
  },
});
