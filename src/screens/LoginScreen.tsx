import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  CheckSquare,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
  Square,
} from "lucide-react-native";
import {
  CivicUserSession,
  DEMO_ACCOUNT,
  loginUser,
  registerUser,
} from "../storage/secureStore";
import { Colors, Radius, Shadow, Size, Spacing, Typography } from "../design/tokens";

interface LoginScreenProps {
  onLoginSuccess: (session: CivicUserSession) => void;
  initialDataError?: string | null;
}

type AuthMode = "login" | "register";

export function LoginScreen({ onLoginSuccess, initialDataError }: LoginScreenProps) {
  const isWeb = Platform.OS === "web";

  const [mode, setMode] = useState<AuthMode>("login");
  const [namaLengkap, setNamaLengkap] = useState("");
  const [nik, setNik] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [konfirmasiKataSandi, setKonfirmasiKataSandi] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFeedback(null);
    setShowPassword(false);
  };

  const handleFillDemo = () => {
    setMode("login");
    setNik(DEMO_ACCOUNT.nik);
    setKataSandi(DEMO_ACCOUNT.kataSandi);
    setFeedback({
      type: "success",
      text: `Akun demo diisi (${DEMO_ACCOUNT.namaLengkap}). Tekan Masuk untuk melanjutkan.`,
    });
  };

  const handleLogin = async () => {
    if (isSubmitting) return;
    setFeedback(null);
    setIsSubmitting(true);

    try {
      const result = await loginUser(nik, kataSandi, rememberMe);
      if (!result.success || !result.session) {
        setFeedback({ type: "error", text: result.message });
        return;
      }
      onLoginSuccess(result.session);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async () => {
    if (isSubmitting) return;
    setFeedback(null);
    setIsSubmitting(true);

    try {
      const result = await registerUser({
        namaLengkap,
        nik,
        kataSandi,
        konfirmasiKataSandi,
      });
      if (!result.success) {
        setFeedback({ type: "error", text: result.message });
        return;
      }

      setMode("login");
      setKataSandi("");
      setKonfirmasiKataSandi("");
      setFeedback({ type: "success", text: result.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* ── Brand Header ──────────────────────────────────────────── */}
          <View style={styles.brandHeader}>
            <View style={styles.logoBadge}>
              <ShieldCheck color={Colors.primary} size={28} />
            </View>
            <Text style={styles.appTitle}>Civic Pulse</Text>
            <Text style={styles.appSubtitle}>
              Pelaporan Infrastruktur &amp; Siaga Bencana Warga
            </Text>
          </View>

          {/* ── Auth Card ─────────────────────────────────────────────── */}
          <View style={styles.card}>
            {/* Mode Switcher */}
            <View style={styles.tabRow}>
              <Pressable
                style={[styles.tabBtn, mode === "login" && styles.tabBtnActive]}
                onPress={() => switchMode("login")}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === "login" }}
              >
                <Text
                  style={[
                    styles.tabText,
                    mode === "login" && styles.tabTextActive,
                  ]}
                >
                  Masuk
                </Text>
              </Pressable>
              <Pressable
                style={[styles.tabBtn, mode === "register" && styles.tabBtnActive]}
                onPress={() => switchMode("register")}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === "register" }}
              >
                <Text
                  style={[
                    styles.tabText,
                    mode === "register" && styles.tabTextActive,
                  ]}
                >
                  Daftar Akun
                </Text>
              </Pressable>
            </View>

            <Text style={styles.cardTitle}>
              {mode === "login" ? "Masuk ke Akun Warga" : "Buat Akun Warga Baru"}
            </Text>
            <Text style={styles.cardSubtitle}>
              {mode === "login"
                ? "Gunakan NIK dan kata sandi yang terdaftar di perangkat Anda."
                : "Kredensial akan disimpan aman di perangkat menggunakan Expo SecureStore."}
            </Text>

            {initialDataError ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorBannerText}>{initialDataError}</Text>
              </View>
            ) : null}

            {feedback ? (
              <View
                style={
                  feedback.type === "error"
                    ? styles.errorBanner
                    : styles.successBanner
                }
                accessibilityRole="alert"
              >
                <Text
                  style={
                    feedback.type === "error"
                      ? styles.errorBannerText
                      : styles.successBannerText
                  }
                >
                  {feedback.text}
                </Text>
              </View>
            ) : null}

            {mode === "register" ? (
              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Nama Lengkap</Text>
                <TextInput
                  style={styles.textInput}
                  value={namaLengkap}
                  onChangeText={setNamaLengkap}
                  placeholder="Contoh: Siti Rahmawati"
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="words"
                  accessibilityLabel="Nama lengkap"
                />
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Nomor Induk Kependudukan (16 Digit)</Text>
              <TextInput
                style={styles.textInput}
                value={nik}
                onChangeText={(val) => setNik(val.replace(/[^0-9]/g, ""))}
                keyboardType="numeric"
                maxLength={16}
                placeholder="Masukkan 16 digit NIK"
                placeholderTextColor={Colors.textMuted}
                accessibilityLabel="Nomor Induk Kependudukan"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Kata Sandi</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  value={kataSandi}
                  onChangeText={setKataSandi}
                  secureTextEntry={!showPassword}
                  placeholder="Minimal 4 karakter"
                  placeholderTextColor={Colors.textMuted}
                  accessibilityLabel="Kata sandi"
                />
                <Pressable
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword((prev) => !prev)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                  }
                >
                  {showPassword ? (
                    <EyeOff color={Colors.textSecondary} size={18} />
                  ) : (
                    <Eye color={Colors.textSecondary} size={18} />
                  )}
                </Pressable>
              </View>
            </View>

            {mode === "register" ? (
              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Konfirmasi Kata Sandi</Text>
                <TextInput
                  style={styles.textInput}
                  value={konfirmasiKataSandi}
                  onChangeText={setKonfirmasiKataSandi}
                  secureTextEntry={!showPassword}
                  placeholder="Ulangi kata sandi"
                  placeholderTextColor={Colors.textMuted}
                  accessibilityLabel="Konfirmasi kata sandi"
                />
              </View>
            ) : (
              <Pressable
                style={styles.rememberRow}
                onPress={() => setRememberMe((prev) => !prev)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: rememberMe }}
              >
                {rememberMe ? (
                  <CheckSquare color={Colors.primary} size={20} />
                ) : (
                  <Square color={Colors.textMuted} size={20} />
                )}
                <Text style={styles.rememberText}>
                  Ingat Saya (auto-login via{" "}
                  {isWeb ? "browser storage" : "SecureStore"})
                </Text>
              </Pressable>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                isSubmitting && styles.primaryBtnDisabled,
                pressed && !isSubmitting && styles.pressed,
              ]}
              onPress={mode === "login" ? handleLogin : handleRegister}
              disabled={isSubmitting}
              accessibilityRole="button"
            >
              {isSubmitting ? (
                <ActivityIndicator color={Colors.textInverse} size="small" />
              ) : (
                <>
                  <Lock color={Colors.textInverse} size={16} />
                  <Text style={styles.primaryBtnText}>
                    {mode === "login" ? "Masuk ke Civic Pulse" : "Daftar Akun Baru"}
                  </Text>
                </>
              )}
            </Pressable>

            {mode === "login" ? (
              <Pressable
                style={({ pressed }) => [
                  styles.demoBtn,
                  pressed && styles.pressed,
                ]}
                onPress={handleFillDemo}
                accessibilityRole="button"
              >
                <Sparkles color={Colors.primary} size={15} />
                <Text style={styles.demoBtnText}>
                  Isi Akun Demo ({DEMO_ACCOUNT.nik.slice(-4)} / {DEMO_ACCOUNT.kataSandi})
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* ── Security Footer Note ──────────────────────────────────── */}
          <View style={styles.securityNote}>
            <Text style={styles.securityNoteTitle}>
              {isWeb
                ? "Mode Web · Penyimpanan Lokal Browser"
                : "Proteksi Expo SecureStore"}
            </Text>
            <Text style={styles.securityNoteDesc}>
              {isWeb
                ? "Di browser, kredensial & sesi disimpan di localStorage agar tetap aktif saat refresh. Pada perangkat Android/iOS, data dienkripsi di Keystore/Keychain."
                : "Token autentikasi, NIK, dan kredensial terenkripsi di Android Keystore / iOS Keychain."}
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.bgMain,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: Spacing.base,
  },
  container: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
  },
  brandHeader: {
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    backgroundColor: Colors.mintLight,
    borderWidth: 1,
    borderColor: Colors.sageSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  appTitle: {
    ...Typography.h1,
    fontSize: 24,
    color: Colors.primary,
  },
  appSubtitle: {
    ...Typography.caption,
    marginTop: 4,
    textAlign: "center",
  },
  card: {
    backgroundColor: Colors.bgSurface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    ...Shadow.card,
  },
  tabRow: {
    flexDirection: "row",
    backgroundColor: Colors.bgSubtle,
    borderRadius: Radius.md,
    padding: 4,
    marginBottom: Spacing.base,
  },
  tabBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBtnActive: {
    backgroundColor: Colors.bgSurface,
    ...Shadow.card,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.primary,
    fontWeight: "700",
  },
  cardTitle: {
    ...Typography.h2,
    fontSize: 18,
  },
  cardSubtitle: {
    ...Typography.caption,
    marginTop: 4,
    marginBottom: Spacing.md,
    lineHeight: 18,
  },
  errorBanner: {
    backgroundColor: Colors.criticalSurface,
    borderWidth: 1,
    borderColor: Colors.criticalBorder,
    borderRadius: Radius.sm,
    padding: Spacing.sm + 2,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    color: Colors.criticalText,
    fontSize: 13,
    fontWeight: "600",
  },
  successBanner: {
    backgroundColor: Colors.mintLight,
    borderWidth: 1,
    borderColor: Colors.sageSoft,
    borderRadius: Radius.sm,
    padding: Spacing.sm + 2,
    marginBottom: Spacing.md,
  },
  successBannerText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "600",
  },
  fieldGroup: {
    marginBottom: Spacing.md,
  },
  inputLabel: {
    ...Typography.captionMedium,
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  textInput: {
    minHeight: Size.touchTarget,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    backgroundColor: Colors.bgSubtle,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: Size.touchTarget,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    backgroundColor: Colors.bgSubtle,
  },
  passwordInput: {
    flex: 1,
    minHeight: Size.touchTarget,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  eyeBtn: {
    minWidth: Size.touchTarget,
    minHeight: Size.touchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    minHeight: 40,
    marginBottom: Spacing.md,
  },
  rememberText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  primaryBtn: {
    minHeight: Size.touchTarget,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    marginTop: 4,
  },
  primaryBtnDisabled: {
    opacity: 0.7,
  },
  primaryBtnText: {
    color: Colors.textInverse,
    fontSize: 15,
    fontWeight: "700",
  },
  demoBtn: {
    minHeight: 44,
    borderRadius: Radius.sm,
    backgroundColor: Colors.mintLight,
    borderWidth: 1,
    borderColor: Colors.sageSoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: Spacing.sm,
  },
  demoBtnText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.82,
  },
  securityNote: {
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.bgSurface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  securityNoteTitle: {
    ...Typography.captionMedium,
    color: Colors.primary,
    marginBottom: 2,
  },
  securityNoteDesc: {
    ...Typography.caption,
    fontSize: 12,
    lineHeight: 17,
  },
});
