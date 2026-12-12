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
  ArrowLeft,
  CheckSquare,
  Eye,
  EyeOff,
  Lock,
  ShieldAlert,
  Sparkles,
  Square,
} from "lucide-react-native";
import {
  CivicUserSession,
  DEMO_ADMIN_ACCOUNT,
  MIN_PASSWORD_LENGTH,
  loginAdmin,
} from "../storage/secureStore";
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

interface AdminLoginScreenProps {
  onLoginSuccess: (session: CivicUserSession) => void;
  onBackToCitizenLogin: () => void;
}

export function AdminLoginScreen({
  onLoginSuccess,
  onBackToCitizenLogin,
}: AdminLoginScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [adminId, setAdminId] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleFillDemoAdmin = () => {
    setAdminId(DEMO_ADMIN_ACCOUNT.nik);
    setKataSandi(DEMO_ADMIN_ACCOUNT.kataSandi);
    setFeedback({
      type: "success",
      text: `Akun admin demo diisi (${DEMO_ADMIN_ACCOUNT.namaLengkap}). Tekan Masuk Portal Admin.`,
    });
  };

  const handleAdminLogin = async () => {
    if (isSubmitting) return;
    setFeedback(null);
    setIsSubmitting(true);

    try {
      const result = await loginAdmin(adminId, kataSandi, rememberMe);
      if (!result.success || !result.session) {
        setFeedback({ type: "error", text: result.message });
        return;
      }
      onLoginSuccess(result.session);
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
          {/* ── Back to Citizen Portal ──────────────────────────────── */}
          <Pressable
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            onPress={onBackToCitizenLogin}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke halaman login warga"
          >
            <ArrowLeft color={colors.primary} size={18} />
            <Text style={styles.backBtnText}>Kembali ke Login Warga</Text>
          </Pressable>

          {/* ── Command Center Header ───────────────────────────────── */}
          <View style={styles.brandHeader}>
            <View style={styles.adminIconBadge}>
              <ShieldAlert color={LightColors.textInverse} size={28} />
            </View>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText}>PORTAL ADMIN &amp; PETUGAS</Text>
            </View>
            <Text style={styles.appTitle}>Civic Pulse Command Center</Text>
            <Text style={styles.appSubtitle}>
              Moderasi laporan warga, pembaruan status lapangan, dan penyiaran peringatan dini bencana.
            </Text>
          </View>

          {/* ── Auth Card ───────────────────────────────────────────── */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Masuk sebagai Admin / Petugas</Text>
            <Text style={styles.cardSubtitle}>
              Hanya akun dengan otorisasi Admin atau Petugas yang dapat mengakses dasbor komando.
            </Text>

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

            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>ID Petugas / NIP Admin (16 Digit)</Text>
              <TextInput
                style={styles.textInput}
                value={adminId}
                onChangeText={(val) => setAdminId(val.replace(/[^0-9]/g, ""))}
                keyboardType="numeric"
                maxLength={16}
                placeholder="Masukkan 16 digit ID Admin"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="ID Petugas atau NIP Admin 16 digit"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Kata Sandi Admin</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  value={kataSandi}
                  onChangeText={setKataSandi}
                  secureTextEntry={!showPassword}
                  placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Kata sandi admin"
                />
                <Pressable
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword((prev) => !prev)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword
                      ? "Sembunyikan kata sandi admin"
                      : "Tampilkan kata sandi admin"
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

            <Pressable
              style={styles.rememberRow}
              onPress={() => setRememberMe((prev) => !prev)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: rememberMe }}
              accessibilityLabel="Simpan sesi admin di perangkat ini"
            >
              {rememberMe ? (
                <CheckSquare color={colors.primary} size={20} />
              ) : (
                <Square color={colors.textMuted} size={20} />
              )}
              <Text style={styles.rememberText}>
                Simpan sesi admin di perangkat ini
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                isSubmitting && styles.primaryBtnDisabled,
                pressed && !isSubmitting && styles.pressed,
              ]}
              onPress={handleAdminLogin}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="Masuk ke Portal Admin"
            >
              {isSubmitting ? (
                <ActivityIndicator color={LightColors.textInverse} size="small" />
              ) : (
                <>
                  <Lock color={LightColors.textInverse} size={16} />
                  <Text style={styles.primaryBtnText}>Masuk Portal Admin</Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.demoBtn, pressed && styles.pressed]}
              onPress={handleFillDemoAdmin}
              accessibilityRole="button"
              accessibilityLabel="Isi formulir dengan akun admin demo"
            >
              <Sparkles color={colors.warningText} size={16} />
              <Text style={styles.demoBtnText}>
                Isi Akun Admin Demo ({DEMO_ADMIN_ACCOUNT.nik.slice(-4)} / {DEMO_ADMIN_ACCOUNT.kataSandi})
              </Text>
            </Pressable>
          </View>

          <View style={styles.rbacNotice}>
            <Text style={styles.rbacNoticeTitle}>Kontrol Akses Berbasis Peran (RBAC)</Text>
            <Text style={styles.rbacNoticeDesc}>
              Akun warga biasa tidak dapat masuk melalui portal ini. Seluruh tindakan verifikasi status, moderasi, dan penyiaran peringatan dini dicatat atas identitas sesi petugas aktif.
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
    backBtn: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.xs + 2,
      minHeight: Size.touchTarget,
      paddingHorizontal: Spacing.sm,
      marginBottom: Spacing.sm,
    },
    backBtnText: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.primary,
    },
    brandHeader: {
      alignItems: "center",
      marginBottom: Spacing.lg,
    },
    adminIconBadge: {
      width: 58,
      height: 58,
      borderRadius: Radius.lg,
      backgroundColor: LightColors.primaryDark,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: Spacing.sm,
      ...Shadow.card,
    },
    rolePill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.pill,
      backgroundColor: colors.warningSurface,
      borderWidth: 1,
      borderColor: colors.warningBorder,
      marginBottom: Spacing.xs + 2,
    },
    rolePillText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.warningText,
      letterSpacing: 0.6,
    },
    appTitle: {
      ...Typography.h1,
      fontSize: 22,
      color: colors.textPrimary,
      textAlign: "center",
    },
    appSubtitle: {
      ...Typography.caption,
      color: colors.textSecondary,
      marginTop: 4,
      textAlign: "center",
      lineHeight: 19,
    },
    card: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.lg,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      ...Shadow.card,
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
      lineHeight: 19,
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
      backgroundColor: LightColors.primaryDark,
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
      color: LightColors.textInverse,
      fontSize: 15,
      fontWeight: "700",
    },
    demoBtn: {
      minHeight: Size.touchTarget,
      borderRadius: Radius.sm,
      backgroundColor: colors.warningSurface,
      borderWidth: 1,
      borderColor: colors.warningBorder,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      marginTop: Spacing.sm,
      paddingHorizontal: Spacing.sm,
    },
    demoBtnText: {
      color: colors.warningText,
      fontSize: 13,
      fontWeight: "700",
    },
    pressed: {
      opacity: 0.82,
    },
    rbacNotice: {
      marginTop: Spacing.md,
      padding: Spacing.md,
      borderRadius: Radius.md,
      backgroundColor: colors.bgSurface,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    },
    rbacNoticeTitle: {
      ...Typography.captionMedium,
      color: colors.primary,
      marginBottom: 2,
    },
    rbacNoticeDesc: {
      ...Typography.caption,
      color: colors.textSecondary,
      lineHeight: 18,
    },
  });
