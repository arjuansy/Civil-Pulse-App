import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Building2,
  MapPin,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react-native";
import { AlertLevel, DisasterAlert } from "../domain/disasterAlerts";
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

interface AdminAlertsScreenProps {
  alerts: DisasterAlert[];
  onPublishAlert: (alert: DisasterAlert) => void;
  onUpdateAlertLevel: (alertId: string, level: AlertLevel) => void;
  onDeleteAlert: (alertId: string) => void;
}

const ALERT_LEVELS: AlertLevel[] = ["Kritis", "Waspada", "Informasi"];
const ALERT_CATEGORIES: DisasterAlert["category"][] = [
  "Banjir",
  "Cuaca Ekstrem",
  "Gempa & Longsor",
  "Infrastruktur Kritis",
];

export function AdminAlertsScreen({
  alerts,
  onPublishAlert,
  onUpdateAlertLevel,
  onDeleteAlert,
}: AdminAlertsScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [selectedFilter, setSelectedFilter] = useState<"Semua" | AlertLevel>("Semua");
  const [isComposerOpen, setIsComposerOpen] = useState(false);

  // Composer Form State
  const [title, setTitle] = useState("");
  const [level, setLevel] = useState<AlertLevel>("Waspada");
  const [category, setCategory] = useState<DisasterAlert["category"]>("Banjir");
  const [location, setLocation] = useState("");
  const [source, setSource] = useState("BPBD & Command Center Kota");
  const [summary, setSummary] = useState("");
  const [recommendedAction, setRecommendedAction] = useState("");
  const [formErrors, setFormErrors] = useState<{
    title?: string;
    location?: string;
    summary?: string;
    recommendedAction?: string;
  }>({});

  const filteredAlerts = useMemo(
    () =>
      selectedFilter === "Semua"
        ? alerts
        : alerts.filter((a) => a.level === selectedFilter),
    [alerts, selectedFilter],
  );

  const resetForm = () => {
    setTitle("");
    setLevel("Waspada");
    setCategory("Banjir");
    setLocation("");
    setSource("BPBD & Command Center Kota");
    setSummary("");
    setRecommendedAction("");
    setFormErrors({});
  };

  const handlePublish = () => {
    const nextErrors: typeof formErrors = {};
    if (title.trim().length < 5) {
      nextErrors.title = "Judul peringatan minimal 5 karakter.";
    }
    if (location.trim().length < 3) {
      nextErrors.location = "Lokasi terdampak wajib diisi.";
    }
    if (summary.trim().length < 10) {
      nextErrors.summary = "Ringkasan situasi minimal 10 karakter.";
    }
    if (recommendedAction.trim().length < 10) {
      nextErrors.recommendedAction = "Langkah mitigasi warga minimal 10 karakter.";
    }

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const newAlert: DisasterAlert = {
      id: `alert-${Date.now()}`,
      title: title.trim(),
      level,
      category,
      location: location.trim(),
      source: source.trim() || "BPBD & Command Center Kota",
      timeAgo: "Baru saja",
      summary: summary.trim(),
      recommendedAction: recommendedAction.trim(),
    };

    onPublishAlert(newAlert);
    resetForm();
    setIsComposerOpen(false);
  };

  const confirmDeleteAlert = useCallback(
    (alert: DisasterAlert) => {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        if (window.confirm(`Cabut peringatan "${alert.title}"?`)) {
          onDeleteAlert(alert.id);
        }
        return;
      }

      Alert.alert(
        "Cabut Peringatan Dini",
        `Hapus peringatan "${alert.title}" dari papan siaga warga?`,
        [
          { text: "Batal", style: "cancel" },
          {
            text: "Cabut Peringatan",
            style: "destructive",
            onPress: () => onDeleteAlert(alert.id),
          },
        ],
      );
    },
    [onDeleteAlert],
  );

  const renderHeader = () => (
    <View style={styles.headerSections}>
      <View style={styles.bannerCard}>
        <View style={styles.bannerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerEyebrow}>MANAJEMEN PERINGATAN DINI</Text>
            <Text style={styles.bannerTitle}>Papan Siaga Bencana Kota</Text>
            <Text style={styles.bannerSub}>
              Peringatan yang disiarkan di sini langsung tampil pada layar Siaga seluruh warga.
            </Text>
          </View>
        </View>
        <Pressable
          style={({ pressed }) => [styles.publishCta, pressed && styles.pressed]}
          onPress={() => setIsComposerOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Siarkan peringatan dini bencana baru"
        >
          <Plus color={LightColors.primaryDark} size={18} strokeWidth={2.8} />
          <Text style={styles.publishCtaText}>Siarkan Peringatan Dini Baru</Text>
        </Pressable>
      </View>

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
                pressed && styles.pressed,
              ]}
              onPress={() => setSelectedFilter(lvl)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Filter kelola peringatan level ${lvl}`}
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

  const renderItem = useCallback(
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
          <View style={styles.cardTopRow}>
            <View style={[styles.levelBadge, { backgroundColor: levelBg }]}>
              <Text style={[styles.levelBadgeText, { color: levelColor }]}>
                {alert.level.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.timestampText}>{alert.timeAgo}</Text>
          </View>

          <Text style={styles.alertTitle}>{alert.title}</Text>

          <View style={styles.metaList}>
            <View style={styles.metaRow}>
              <MapPin size={14} color={colors.textSecondary} />
              <Text style={styles.metaText}>{alert.location}</Text>
            </View>
            <View style={styles.metaRow}>
              <Building2 size={14} color={colors.textSecondary} />
              <Text style={styles.metaText}>{alert.source}</Text>
            </View>
          </View>

          <Text style={styles.summaryText}>{alert.summary}</Text>

          {/* Admin Level Switcher + Delete */}
          <View style={styles.adminControlsBox}>
            <Text style={styles.adminControlsLabel}>Ubah Level Status:</Text>
            <View style={styles.levelSwitchRow}>
              {ALERT_LEVELS.map((lvl) => {
                const active = alert.level === lvl;
                return (
                  <Pressable
                    key={lvl}
                    style={({ pressed }) => [
                      styles.levelSwitchBtn,
                      active && styles.levelSwitchBtnActive,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => onUpdateAlertLevel(alert.id, lvl)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`Ubah level peringatan ${alert.title} ke ${lvl}`}
                  >
                    <Text
                      style={[
                        styles.levelSwitchText,
                        active && styles.levelSwitchTextActive,
                      ]}
                    >
                      {lvl}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={({ pressed }) => [styles.deleteAlertBtn, pressed && styles.pressed]}
              onPress={() => confirmDeleteAlert(alert)}
              accessibilityRole="button"
              accessibilityLabel={`Cabut peringatan ${alert.title}`}
            >
              <Trash2 color={colors.criticalText} size={15} />
              <Text style={styles.deleteAlertBtnText}>Cabut Peringatan</Text>
            </Pressable>
          </View>
        </View>
      );
    },
    [colors, confirmDeleteAlert, onUpdateAlertLevel, styles],
  );

  const renderEmpty = () => (
    <View style={styles.emptyBox}>
      <ShieldCheck color={colors.successText} size={28} />
      <Text style={styles.emptyTitle}>Tidak Ada Peringatan Level {selectedFilter}</Text>
      <Text style={styles.emptyDesc}>
        Anda dapat menyiarkan peringatan dini baru menggunakan tombol di atas.
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        contentContainerStyle={styles.content}
        data={filteredAlerts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
        showsVerticalScrollIndicator={false}
      />

      {/* ── Modal Siarkan Peringatan Baru ───────────────────────────── */}
      <Modal
        visible={isComposerOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsComposerOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalScreen}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View
            style={[
              styles.modalHeaderWrap,
              { paddingTop: Platform.OS === "android" ? Math.max(insets.top, 0) : 0 },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Siarkan Peringatan Dini Baru</Text>
                <Text style={styles.modalSub}>
                  Informasi akan langsung muncul di layar Siaga warga
                </Text>
              </View>
              <Pressable
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
                onPress={() => setIsComposerOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Tutup form peringatan dini baru"
              >
                <X color={colors.textSecondary} size={20} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.modalBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.formCard}>
              <Text style={styles.inputLabel}>Level Peringatan</Text>
              <View style={styles.chipRow}>
                {ALERT_LEVELS.map((lvl) => {
                  const selected = level === lvl;
                  return (
                    <Pressable
                      key={lvl}
                      style={[styles.choiceChip, selected && styles.choiceChipSelected]}
                      onPress={() => setLevel(lvl)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={`Pilih level peringatan ${lvl}`}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          selected && styles.choiceChipTextSelected,
                        ]}
                      >
                        {lvl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Kategori Bencana</Text>
              <View style={styles.categoryWrap}>
                {ALERT_CATEGORIES.map((cat) => {
                  const selected = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      style={[
                        styles.catChip,
                        selected && styles.choiceChipSelected,
                      ]}
                      onPress={() => setCategory(cat)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={`Pilih kategori ${cat}`}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          selected && styles.choiceChipTextSelected,
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Judul Peringatan *</Text>
              <TextInput
                style={[styles.textInput, formErrors.title && styles.inputError]}
                value={title}
                onChangeText={(v) => {
                  setTitle(v);
                  if (formErrors.title) setFormErrors((p) => ({ ...p, title: undefined }));
                }}
                placeholder="Contoh: Siaga 1 Banjir Bandang Aliran Sungai"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Judul peringatan dini"
              />
              {formErrors.title ? (
                <Text style={styles.errorText} accessibilityRole="alert">
                  {formErrors.title}
                </Text>
              ) : null}

              <Text style={styles.inputLabel}>Wilayah / Lokasi Terdampak *</Text>
              <TextInput
                style={[styles.textInput, formErrors.location && styles.inputError]}
                value={location}
                onChangeText={(v) => {
                  setLocation(v);
                  if (formErrors.location) setFormErrors((p) => ({ ...p, location: undefined }));
                }}
                placeholder="Contoh: Kec. Klojen & Bantaran Sungai Brantas"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Lokasi terdampak peringatan"
              />
              {formErrors.location ? (
                <Text style={styles.errorText} accessibilityRole="alert">
                  {formErrors.location}
                </Text>
              ) : null}

              <Text style={styles.inputLabel}>Instansi / Sumber Resmi</Text>
              <TextInput
                style={styles.textInput}
                value={source}
                onChangeText={setSource}
                placeholder="BPBD & Command Center Kota"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Instansi sumber peringatan"
              />

              <Text style={styles.inputLabel}>Ringkasan Situasi *</Text>
              <TextInput
                style={[
                  styles.textInput,
                  styles.textArea,
                  formErrors.summary && styles.inputError,
                ]}
                value={summary}
                onChangeText={(v) => {
                  setSummary(v);
                  if (formErrors.summary) setFormErrors((p) => ({ ...p, summary: undefined }));
                }}
                multiline
                numberOfLines={3}
                placeholder="Jelaskan kondisi terkini di lapangan..."
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Ringkasan situasi peringatan"
              />
              {formErrors.summary ? (
                <Text style={styles.errorText} accessibilityRole="alert">
                  {formErrors.summary}
                </Text>
              ) : null}

              <Text style={styles.inputLabel}>Langkah Mitigasi Mandiri Warga *</Text>
              <TextInput
                style={[
                  styles.textInput,
                  styles.textArea,
                  formErrors.recommendedAction && styles.inputError,
                ]}
                value={recommendedAction}
                onChangeText={(v) => {
                  setRecommendedAction(v);
                  if (formErrors.recommendedAction) {
                    setFormErrors((p) => ({ ...p, recommendedAction: undefined }));
                  }
                }}
                multiline
                numberOfLines={3}
                placeholder="Panduan tindakan keselamatan yang harus dilakukan warga..."
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Langkah mitigasi mandiri warga"
              />
              {formErrors.recommendedAction ? (
                <Text style={styles.errorText} accessibilityRole="alert">
                  {formErrors.recommendedAction}
                </Text>
              ) : null}
            </View>
          </ScrollView>

          <View
            style={[
              styles.modalFooter,
              { paddingBottom: Math.max(insets.bottom, Spacing.base) },
            ]}
          >
            <Pressable
              style={({ pressed }) => [styles.submitBtn, pressed && styles.pressed]}
              onPress={handlePublish}
              accessibilityRole="button"
              accessibilityLabel="Terbitkan peringatan dini sekarang"
            >
              <Send color={colors.textInverse} size={17} />
              <Text style={styles.submitBtnText}>Terbitkan Peringatan Dini</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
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
      gap: Spacing.md,
      marginBottom: Spacing.base,
    },
    bannerCard: {
      backgroundColor: LightColors.primaryDark,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      gap: Spacing.md,
      ...Shadow.card,
    },
    bannerTop: {
      flexDirection: "row",
      alignItems: "flex-start",
    },
    bannerEyebrow: {
      fontSize: 11,
      fontWeight: "800",
      color: LightColors.mintLight,
      letterSpacing: 0.6,
      marginBottom: 4,
    },
    bannerTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: LightColors.textInverse,
    },
    bannerSub: {
      fontSize: 13,
      lineHeight: 19,
      color: LightColors.mintLight,
      marginTop: 4,
    },
    publishCta: {
      minHeight: Size.touchTarget,
      borderRadius: Radius.md,
      backgroundColor: LightColors.textInverse,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
    },
    publishCtaText: {
      fontSize: 14,
      fontWeight: "800",
      color: LightColors.primaryDark,
    },
    filterRow: {
      flexDirection: "row",
      gap: Spacing.sm,
      paddingRight: Spacing.base,
    },
    filterPill: {
      paddingHorizontal: Spacing.base,
      minHeight: Size.touchTarget,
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
      gap: Spacing.sm,
      ...Shadow.card,
    },
    cardTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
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
    timestampText: {
      fontSize: 12,
      color: colors.textMuted,
    },
    alertTitle: {
      ...Typography.h3,
      color: colors.textPrimary,
    },
    metaList: {
      gap: 4,
    },
    metaRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    metaText: {
      fontSize: 13,
      color: colors.textSecondary,
      flexShrink: 1,
    },
    summaryText: {
      fontSize: 14,
      lineHeight: 21,
      color: colors.textPrimary,
    },
    adminControlsBox: {
      marginTop: Spacing.xs,
      paddingTop: Spacing.sm + 2,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
      gap: Spacing.sm,
    },
    adminControlsLabel: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.textSecondary,
    },
    levelSwitchRow: {
      flexDirection: "row",
      gap: Spacing.xs + 2,
    },
    levelSwitchBtn: {
      flex: 1,
      minHeight: 40,
      borderRadius: Radius.sm,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      alignItems: "center",
      justifyContent: "center",
    },
    levelSwitchBtnActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    levelSwitchText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.textSecondary,
    },
    levelSwitchTextActive: {
      color: colors.textInverse,
    },
    deleteAlertBtn: {
      minHeight: 42,
      borderRadius: Radius.sm,
      backgroundColor: colors.criticalSurface,
      borderWidth: 1,
      borderColor: colors.criticalBorder,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    deleteAlertBtnText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.criticalText,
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
    emptyTitle: {
      ...Typography.h3,
      color: colors.textPrimary,
      textAlign: "center",
    },
    emptyDesc: {
      fontSize: 13,
      color: colors.textSecondary,
      textAlign: "center",
    },
    modalScreen: {
      flex: 1,
      backgroundColor: colors.bgMain,
    },
    modalHeaderWrap: {
      backgroundColor: colors.bgSurface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    modalHeader: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      paddingHorizontal: Spacing.lg,
      paddingVertical: Spacing.md,
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
    },
    modalTitle: {
      ...Typography.h2,
      color: colors.textPrimary,
    },
    modalSub: {
      ...Typography.caption,
      color: colors.textSecondary,
    },
    closeBtn: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.bgSubtle,
      alignItems: "center",
      justifyContent: "center",
    },
    modalBody: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      padding: Spacing.base,
      paddingBottom: Spacing.xl,
    },
    formCard: {
      backgroundColor: colors.bgSurface,
      borderRadius: Radius.lg,
      padding: Spacing.base,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
      gap: Spacing.xs + 2,
    },
    inputLabel: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.textPrimary,
      marginTop: Spacing.sm,
    },
    chipRow: {
      flexDirection: "row",
      gap: Spacing.sm,
    },
    categoryWrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.sm,
    },
    choiceChip: {
      flex: 1,
      minHeight: 44,
      borderRadius: Radius.sm,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSubtle,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: Spacing.sm,
    },
    catChip: {
      minHeight: 44,
      borderRadius: Radius.sm,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSubtle,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: Spacing.md,
    },
    choiceChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    choiceChipText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.textSecondary,
    },
    choiceChipTextSelected: {
      color: colors.textInverse,
    },
    textInput: {
      minHeight: Size.inputHeight,
      borderRadius: Radius.sm,
      borderWidth: 1,
      borderColor: colors.borderDefault,
      backgroundColor: colors.bgSubtle,
      paddingHorizontal: Spacing.md,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.textPrimary,
    },
    textArea: {
      minHeight: 84,
      textAlignVertical: "top",
    },
    inputError: {
      borderColor: colors.criticalText,
      borderWidth: 1.5,
    },
    errorText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.criticalText,
    },
    modalFooter: {
      backgroundColor: colors.bgSurface,
      borderTopWidth: 1,
      borderTopColor: colors.borderSubtle,
      paddingTop: Spacing.md,
      paddingHorizontal: Spacing.base,
    },
    submitBtn: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      minHeight: Size.buttonHeight,
      borderRadius: Radius.md,
      backgroundColor: colors.primary,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.sm,
    },
    submitBtnText: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.textInverse,
    },
    pressed: {
      opacity: 0.82,
    },
  });
