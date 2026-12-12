import React, { useMemo, useState } from "react";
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
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
} from "lucide-react-native";
import {
  CivicUserSession,
  DEMO_ACCOUNT,
  MIN_PASSWORD_LENGTH,
  loginUser,
  registerUser,
} from "../storage/secureStore";
import {
  Radius,
  Shadow,
  Size,
  Spacing,
  ThemeColors,
  Typography,
} from "../design/tokens";
import { useTheme } from "../design/ThemeContext";

interface LoginScreenProps {
  onLoginSuccess: (session: CivicUserSession) => void;
  onOpenAdminLogin?: () => void;
  initialDataError?: string | null;
}

type AuthMode = "login" | "register";

export function LoginScreen({
  onLoginSuccess,
  onOpenAdminLogin,
  initialDataError,
}: LoginScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
              <ShieldCheck color={colors.primary} size={28} />
            </View>
            <Text style={styles.appTitle}>Civic Pulse</Text>
            <Text style={styles.appSubtitle}>
              Pelaporan Infrastruktur &amp; Siaga Bencana Warga
            </Text>
          </View>

          {/* ── Auth Card ─────────────────────────────────────────────── */}
          <View style={styles.card}>
            {/* Mode Switcher */}
            <View style={styles.tabRow} accessibilityRole="tablist">
              <Pressable
                style={[styles.tabBtn, mode === "login" && styles.tabBtnActive]}
                onPress={() => switchMode("login")}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === "login" }}
                accessibilityLabel="Mode Masuk"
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
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === "register" }}
                accessibilityLabel="Mode Daftar Akun"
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
                : "Data akun Anda disimpan aman di perangkat ini untuk mempermudah pelaporan."}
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
                  placeholderTextColor={colors.textMuted}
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
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Nomor Induk Kependudukan 16 digit"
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
                  placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
                  placeholderTextColor={colors.textMuted}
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
                    <EyeOff color={colors.textSecondary} size={18} />
                  ) : (
                    <Eye color={colors.textSecondary} size={18} />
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
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Konfirmasi kata sandi"
                />
              </View>
            ) : (
              <Pressable
                style={styles.rememberRow}
                onPress={() => setRememberMe((prev) => !prev)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: rememberMe }}
                accessibilityLabel="Ingat saya agar tetap masuk otomatis"
              >
                {rememberMe ? (
                  <CheckSquare color={colors.primary} size={20} />
                ) : (
                  <Square color={colors.textMuted} size={20} />
                )}
                <Text style={styles.rememberText}>
                  Tetap masuk di perangkat ini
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
              accessibilityLabel={
                mode === "login" ? "Masuk ke Civic Pulse" : "Daftar akun warga baru"
              }
            >
              {isSubmitting ? (
                <ActivityIndicator color={colors.textInverse} size="small" />
              ) : (
                <>
                  <Lock color={colors.textInverse} size={16} />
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
                accessibilityLabel="Isi formulir dengan akun demo"
              >
                <Sparkles color={colors.primary} size={16} />
                <Text style={styles.demoBtnText}>
                  Isi Akun Demo ({DEMO_ACCOUNT.nik.slice(-4)} / {DEMO_ACCOUNT.kataSandi})
                </Text>
              </Pressable>
            ) : null}

            {onOpenAdminLogin ? (
              <Pressable
                style={({ pressed }) => [
                  styles.adminPortalBtn,
                  pressed && styles.pressed,
                ]}
                onPress={onOpenAdminLogin}
                accessibilityRole="button"
                accessibilityLabel="Buka halaman login khusus admin dan petugas"
              >
                <ShieldAlert color={colors.textSecondary} size={16} />
                <Text style={styles.adminPortalBtnText}>
                  Masuk sebagai Admin / Petugas
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* ── Security Footer Note ──────────────────────────────────── */}
          <View style={styles.securityNote}>
            <Text style={styles.securityNoteTitle}>
              {isWeb
                ? "Mode Browser · Penyimpanan Lokal"
                : "Privasi & Keamanan Perangkat"}
            </Text>
            <Text style={styles.securityNoteDesc}>
              {isWeb
                ? "Di browser, sesi disimpan secara lokal agar tidak hilang saat halaman dimuat ulang. Di aplikasi Android/iOS, data dilindungi enkripsi perangkat."
                : "Sesi login dan identitas Anda dilindungi enkripsi bawaan Android Keystore / iOS Keychain."}
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.bgMain,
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
      backgroundColor: colors.mintLight,
      borderWidth: 1,
      borderColor: colors.sageSoft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: Spacing.sm,
    },
    appTitle: {
      ...Typography.h1,
      color: colors.primary,
    },
    appSubtitle: {
      ...Typography.caption,
      color: colors.textSecondary,
      marginTop: 4,
      textAlign: "center",
    },
    card: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.lg,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      ...Shadow.card,
    },
    tabRow: {
      flexDirection: "row",
      backgroundColor: colors.bgSubtle,
      borderRadius: Radius.md,
      padding: 4,
      marginBottom: Spacing.base,
    },
    tabBtn: {
      flex: 1,
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      alignItems: "center",
      justifyContent: "center",
    },
    tabBtnActive: {
      backgroundColor: colors.bgSurface,
      ...Shadow.card,
    },
    tabText: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.textSecondary,
    },
    tabTextActive: {
      color: colors.primary,
      fontWeight: "700",
    },
    cardTitle: {
      ...Typography.h2,
      color: colors.textPrimary,
    },
    cardSubtitle: {
      ...Typography.caption,
      color: colors.textSecondary,
      marginTop: 4,
      marginBottom: Spacing.md,
    },
    errorBanner: {
      backgroundColor: colors.criticalSurface,
      borderWidth: 1,
      borderColor: colors.criticalBorder,
      borderRadius: Radius.sm,
      padding: Spacing.md,
      marginBottom: Spacing.md,
    },
    errorBannerText: {
      color: colors.criticalText,
      fontSize: 13,
      fontWeight: "600",
      lineHeight: 19,
    },
    successBanner: {
      backgroundColor: colors.mintLight,
      borderWidth: 1,
      borderColor: colors.sageSoft,
      borderRadius: Radius.sm,
      padding: Spacing.md,
      marginBottom: Spacing.md,
    },
    successBannerText: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: "600",
      lineHeight: 19,
    },
    fieldGroup: {
      marginBottom: Spacing.md,
    },
    inputLabel: {
      ...Typography.captionMedium,
      color: colors.textPrimary,
      marginBottom: 6,
    },
    textInput: {
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSubtle,
      paddingHorizontal: Spacing.md,
      fontSize: 14,
      color: colors.textPrimary,
    },
    passwordWrap: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSubtle,
    },
    passwordInput: {
      flex: 1,
      minHeight: Size.touchTarget,
      paddingHorizontal: Spacing.md,
      fontSize: 14,
      color: colors.textPrimary,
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
      minHeight: Size.touchTarget,
      marginBottom: Spacing.sm,
    },
    rememberText: {
      fontSize: 13,
      color: colors.textSecondary,
      flex: 1,
    },
    primaryBtn: {
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      backgroundColor: colors.primary,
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
      color: colors.textInverse,
      fontSize: 15,
      fontWeight: "700",
    },
    demoBtn: {
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      backgroundColor: colors.mintLight,
      borderWidth: 1,
      borderColor: colors.sageSoft,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      marginTop: Spacing.sm,
    },
    demoBtnText: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: "700",
    },
    adminPortalBtn: {
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.xs + 2,
      marginTop: Spacing.md,
    },
    adminPortalBtnText: {
      color: colors.textSecondary,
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
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    securityNoteTitle: {
      ...Typography.captionMedium,
      color: colors.primary,
      marginBottom: 2,
    },
    securityNoteDesc: {
      ...Typography.caption,
      color: colors.textSecondary,
    },
  });
