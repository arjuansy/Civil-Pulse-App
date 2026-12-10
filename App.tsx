import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

// Domain & Geo
import {
  CivicReport,
  createDemoReports,
  ReportCategory,
} from "./src/domain/reports";
import { formatDistance, haversineDistanceMeters } from "./src/geo/haversine";

// Hooks
import { useLocationTracking } from "./src/hooks/useLocationTracking";
import {
  CivicPermissionType,
  useJustInTimePermissions,
} from "./src/hooks/useJustInTimePermissions";

// Storage
import {
  CivicUserSession,
  getActiveSession,
  logoutUser,
} from "./src/storage/secureStore";

// Design Tokens & Theme
import {
  Radius,
  Size,
  Spacing,
  ThemeColors,
  Typography,
} from "./src/design/tokens";
import { ThemeProvider, useTheme } from "./src/design/ThemeContext";

// Components & Modals
import { CivicCameraModal } from "./src/components/CivicCameraModal";
import { ReportDetailModal } from "./src/components/ReportDetailModal";
import { NewReportModal } from "./src/components/NewReportModal";
import { BottomNavBar, ActiveNavTab } from "./src/components/BottomNavBar";

// Screens
import { HomeScreen } from "./src/screens/HomeScreen";
import { MapScreen } from "./src/screens/MapScreen";
import { AlertsScreen } from "./src/screens/AlertsScreen";
import { VaultProfileScreen } from "./src/screens/VaultProfileScreen";
import { LoginScreen } from "./src/screens/LoginScreen";
import { isCivicReport, realtimeReports$ } from "./src/services/reportRealtime";

const REPORTS_WEBSOCKET_URL = process.env.EXPO_PUBLIC_CIVIC_REPORTS_WS_URL;

const DEFAULT_CENTER = {
  latitude: -6.9175,
  longitude: 107.6191,
};

const INITIAL_REGION = {
  ...DEFAULT_CENTER,
  latitudeDelta: 0.012,
  longitudeDelta: 0.012,
};

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <CivicPulseApp />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function CivicPulseApp() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const categoryColors = useMemo<Record<ReportCategory, string>>(
    () => ({
      Jalan: colors.catJalan,
      Banjir: colors.catBanjir,
      Fasilitas: colors.catFasilitas,
    }),
    [colors.catBanjir, colors.catFasilitas, colors.catJalan],
  );

  const mapRef = useRef<any>(null);
  const reportSocketRef = useRef<WebSocket | null>(null);
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<
    "local" | "connecting" | "connected" | "offline" | "reconnecting"
  >("connecting");

  // ── Navigation State ───────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<ActiveNavTab>("beranda");

  // ── Modal States ───────────────────────────────────────────────────────────
  const [isNewReportModalOpen, setIsNewReportModalOpen] = useState(false);
  const [selectedDetailReport, setSelectedDetailReport] = useState<CivicReport | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [lastCapturedPhotoUri, setLastCapturedPhotoUri] = useState<string | null>(null);

  // ── LBS & Tracking ─────────────────────────────────────────────────────────
  const {
    location,
    isTracking,
    distanceInterval,
    error: locationError,
    startTracking,
    stopTracking,
  } = useLocationTracking();

  // Anchor demo reports once so markers do not drift every time GPS updates
  const demoAnchorRef = useRef<{ latitude: number; longitude: number } | null>(null);
  if (!demoAnchorRef.current) {
    demoAnchorRef.current = location?.coords
      ? { latitude: location.coords.latitude, longitude: location.coords.longitude }
      : DEFAULT_CENTER;
  }

  const initialReports = useMemo(
    () => createDemoReports(demoAnchorRef.current ?? DEFAULT_CENTER),
    [],
  );

  const [allReports, setAllReports] = useState<CivicReport[]>(initialReports);
  const [isReportsLoading, setIsReportsLoading] = useState(false);
  const [initialDataError, setInitialDataError] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState("report-1");

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(state.isConnected === true && state.isInternetReachable !== false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const subscription = realtimeReports$.subscribe((report) => {
      setAllReports((current) => {
        const existingIndex = current.findIndex((item) => item.id === report.id);
        if (existingIndex === -1) return [report, ...current];
        return current.map((item) => (item.id === report.id ? report : item));
      });
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (isOnline === null) return;
    if (!isOnline) {
      setRealtimeStatus("offline");
      return;
    }
    if (!REPORTS_WEBSOCKET_URL) {
      setRealtimeStatus("local");
      return;
    }

    let disposed = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let retryDelay = 1000;
    let socket: WebSocket | undefined;

    const scheduleReconnect = () => {
      if (disposed) return;
      setRealtimeStatus("reconnecting");
      retryTimer = setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 30000);
    };

    const connect = () => {
      if (disposed) return;
      setRealtimeStatus(retryDelay === 1000 ? "connecting" : "reconnecting");
      try {
        socket = new WebSocket(REPORTS_WEBSOCKET_URL);
      } catch (error) {
        console.warn("Gagal membuka koneksi WebSocket laporan:", error);
        scheduleReconnect();
        return;
      }
      reportSocketRef.current = socket;
      socket.onopen = () => {
        if (disposed) return;
        retryDelay = 1000;
        setRealtimeStatus("connected");
      };
      socket.onmessage = (event) => {
        if (disposed) return;
        try {
          const payload: unknown = JSON.parse(String(event.data));
          const report =
            typeof payload === "object" && payload !== null && "report" in payload
              ? payload.report
              : payload;
          if (isCivicReport(report)) {
            realtimeReports$.next(report);
          } else {
            console.warn("Pesan WebSocket laporan diabaikan: format tidak valid.");
          }
        } catch (error) {
          console.warn("Gagal membaca pesan WebSocket laporan:", error);
        }
      };
      socket.onerror = () => {
        if (!disposed) setRealtimeStatus("reconnecting");
      };
      socket.onclose = () => {
        if (reportSocketRef.current === socket) reportSocketRef.current = null;
        scheduleReconnect();
      };
    };

    connect();
    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (reportSocketRef.current === socket) reportSocketRef.current = null;
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
      }
      socket?.close();
    };
  }, [isOnline]);

  // ── SecureStore State ──────────────────────────────────────────────────────
  const [activeSession, setActiveSession] = useState<CivicUserSession | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // ── JIT Permissions ────────────────────────────────────────────────────────
  const {
    statuses: permissionStatuses,
    checkStatus,
    requestJustInTime,
    openDeviceSettings,
  } = useJustInTimePermissions();

  // Inisialisasi sesi autentikasi tersimpan
  useEffect(() => {
    async function loadInitialData() {
      try {
        const session = await getActiveSession();
        setActiveSession(session);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Kesalahan tidak diketahui.";
        setInitialDataError(`Gagal memuat data awal: ${message}`);
        console.error("Gagal memuat data awal:", err);
      } finally {
        setIsAuthLoading(false);
      }
    }
    loadInitialData();
  }, []);

  // Sinkronkan status izin nyata saat tab Akun dibuka
  useEffect(() => {
    if (activeTab !== "vault") return;
    void checkStatus("camera");
    void checkStatus("location");
    void checkStatus("storage");
  }, [activeTab, checkStatus]);

  // Android hardware Back button: kembali ke Beranda sebelum keluar aplikasi
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (isCameraActive) {
        setIsCameraActive(false);
        return true;
      }
      if (selectedDetailReport) {
        setSelectedDetailReport(null);
        return true;
      }
      if (isNewReportModalOpen) {
        setIsNewReportModalOpen(false);
        return true;
      }
      if (activeTab !== "beranda") {
        setActiveTab("beranda");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeTab, isCameraActive, isNewReportModalOpen, selectedDetailReport]);

  // Animasi kamera peta saat lokasi pengguna berubah dan sedang di tab peta
  useEffect(() => {
    if (!location || activeTab !== "peta") return;
    mapRef.current?.animateToRegion(
      {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      },
      500,
    );
  }, [location, activeTab]);

  // ── Helper Jarak Haversine ─────────────────────────────────────────────────
  const getDistanceStr = useCallback(
    (report: CivicReport): string => {
      if (!location) return "Aktifkan lokasi";
      return formatDistance(haversineDistanceMeters(location.coords, report));
    },
    [location],
  );

  const focusReportOnMap = useCallback((report: CivicReport) => {
    setSelectedReportId(report.id);
    mapRef.current?.animateToRegion(
      {
        latitude: report.latitude,
        longitude: report.longitude,
        latitudeDelta: 0.008,
        longitudeDelta: 0.008,
      },
      350,
    );
  }, []);

  const openNewReport = useCallback(() => setIsNewReportModalOpen(true), []);
  const navigateToAlerts = useCallback(() => setActiveTab("siaga"), []);
  const navigateToMap = useCallback((reportId?: string) => {
    if (reportId) setSelectedReportId(reportId);
    setActiveTab("peta");
  }, []);
  const selectReportDetail = useCallback((report: CivicReport) => {
    setSelectedDetailReport(report);
  }, []);
  const handleClearPhoto = useCallback(() => setLastCapturedPhotoUri(null), []);

  const handleRefreshReports = useCallback(() => {
    setIsReportsLoading(false);
  }, []);

  // ── Handlers Logout dengan Konfirmasi ──────────────────────────────────────
  const executeLogout = async () => {
    const success = await logoutUser();
    if (!success) {
      Alert.alert("Logout Gagal", "Sebagian sesi tidak berhasil dihapus.");
      return;
    }
    setActiveSession(null);
    setActiveTab("beranda");
  };

  const handleLogout = () => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm("Apakah Anda yakin ingin keluar dari akun Civic Pulse?")) {
        void executeLogout();
      }
      return;
    }

    Alert.alert(
      "Keluar dari Akun",
      "Apakah Anda yakin ingin keluar dan menghapus sesi tersimpan di perangkat ini?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Keluar",
          style: "destructive",
          onPress: () => {
            void executeLogout();
          },
        },
      ],
    );
  };

  // ── Handlers JIT Permissions & Kamera ──────────────────────────────────────
  const handlePermissionRequest = async (type: CivicPermissionType) => {
    const granted = await requestJustInTime(type);
    if (granted) {
      Alert.alert("Izin Aktif", `Akses ${type} berhasil diaktifkan.`);
    }
  };

  const handleOpenCamera = async () => {
    const granted = await requestJustInTime("camera");
    if (granted) {
      setIsCameraActive(true);
    }
  };

  const handleNewReportCreated = (newReport: CivicReport) => {
    realtimeReports$.next(newReport);
    const socket = reportSocketRef.current;
    if (socket?.readyState === WebSocket.OPEN) {
      try {
        socket.send(JSON.stringify({ type: "report.upsert", report: newReport }));
      } catch (error) {
        console.warn("Gagal mengirim laporan melalui WebSocket:", error);
      }
    }
    setSelectedReportId(newReport.id);
    setLastCapturedPhotoUri(null);
  };

  // Tampilkan banner koneksi hanya ketika offline atau sedang menyambungkan ulang
  const showConnectionBanner =
    realtimeStatus === "offline" || realtimeStatus === "reconnecting";
  const connectionLabel =
    realtimeStatus === "offline"
      ? "Offline · menggunakan data lokal"
      : "Menyambungkan kembali ke server...";

  if (isAuthLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={styles.authLoadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.authLoadingText}>Memuat sesi akun Anda...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!activeSession) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <LoginScreen
          onLoginSuccess={(session) => {
            setActiveSession(session);
            setActiveTab("beranda");
          }}
          initialDataError={initialDataError}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* ── TOP APP BAR ──────────────────────────────────────────────────── */}
      <View style={styles.topAppBar}>
        <View style={styles.brandRow}>
          <View style={styles.brandBadge}>
            <Text style={styles.brandBadgeText}>CP</Text>
          </View>
          <View>
            <Text style={styles.brandTitle}>Civic Pulse</Text>
            <Text style={styles.brandSub}>SDG 11 Kota Berkelanjutan</Text>
          </View>
        </View>

        {/* Interactive Live Tracking GPS Pill */}
        <Pressable
          style={({ pressed }) => [
            styles.gpsPill,
            isTracking && styles.gpsPillActive,
            pressed && styles.pressed,
          ]}
          onPress={() => {
            if (isTracking) {
              setActiveTab("peta");
            } else {
              void startTracking();
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={
            isTracking
              ? `GPS aktif interval ${distanceInterval} meter. Ketuk untuk membuka peta.`
              : "GPS nonaktif. Ketuk untuk mengaktifkan pelacakan GPS."
          }
        >
          <View style={[styles.gpsDot, isTracking && styles.gpsDotActive]} />
          <Text style={[styles.gpsText, isTracking && styles.gpsTextActive]}>
            {isTracking ? `GPS ${distanceInterval}m` : "Aktifkan GPS"}
          </Text>
        </Pressable>
      </View>

      {showConnectionBanner ? (
        <View
          style={[
            styles.connectionBanner,
            realtimeStatus === "offline" && styles.connectionBannerOffline,
          ]}
          accessibilityRole="alert"
          accessibilityLabel={`Status koneksi: ${connectionLabel}`}
        >
          <View
            style={[
              styles.connectionDot,
              realtimeStatus === "offline" && styles.connectionDotOffline,
            ]}
          />
          <Text style={styles.connectionText}>{connectionLabel}</Text>
        </View>
      ) : null}

      {/* ── MAIN CONTENT AREA (TAB VIEW SWITCHER) ────────────────────────── */}
      <View style={styles.screenArea}>
        {activeTab === "beranda" && (
          <HomeScreen
            reports={allReports}
            isLoading={isReportsLoading}
            activeSession={activeSession}
            onOpenNewReport={openNewReport}
            onNavigateToMap={navigateToMap}
            onNavigateToAlerts={navigateToAlerts}
            onSelectReportDetail={selectReportDetail}
            getDistanceStr={getDistanceStr}
            onRefresh={handleRefreshReports}
          />
        )}

        {activeTab === "peta" && (
          <MapScreen
            mapRef={mapRef}
            initialRegion={INITIAL_REGION}
            reports={allReports}
            selectedReportId={selectedReportId}
            onSelectReport={(id) => setSelectedReportId(id)}
            categoryColors={categoryColors}
            isTracking={isTracking}
            userLocation={location?.coords ?? null}
            distanceInterval={distanceInterval}
            locationError={locationError}
            onToggleTracking={isTracking ? stopTracking : startTracking}
            onFocusReport={focusReportOnMap}
            onOpenReportDetail={(report) => setSelectedDetailReport(report)}
            getDistanceStr={getDistanceStr}
          />
        )}

        {activeTab === "siaga" && <AlertsScreen />}

        {activeTab === "vault" && (
          <VaultProfileScreen
            activeSession={activeSession}
            onLogout={handleLogout}
            initialDataError={initialDataError}
            onOpenCamera={handleOpenCamera}
            permissionStatuses={permissionStatuses}
            onRequestPermission={handlePermissionRequest}
            onOpenDeviceSettings={openDeviceSettings}
          />
        )}
      </View>

      {/* ── BOTTOM NAVIGATION BAR ────────────────────────────────────────── */}
      <BottomNavBar
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        onOpenReportModal={() => setIsNewReportModalOpen(true)}
      />

      {/* ── MODALS ──────────────────────────────────────────────────────── */}
      <NewReportModal
        visible={isNewReportModalOpen}
        userCoords={location?.coords ?? null}
        onClose={() => setIsNewReportModalOpen(false)}
        onOpenLiveCamera={handleOpenCamera}
        capturedPhotoUri={lastCapturedPhotoUri}
        onClearPhoto={handleClearPhoto}
        onReportCreated={handleNewReportCreated}
      />

      <ReportDetailModal
        visible={selectedDetailReport !== null}
        report={selectedDetailReport}
        distance={selectedDetailReport ? getDistanceStr(selectedDetailReport) : "--"}
        onClose={() => setSelectedDetailReport(null)}
        onFocusMap={() => {
          if (selectedDetailReport) {
            focusReportOnMap(selectedDetailReport);
            setActiveTab("peta");
          }
        }}
      />

      <CivicCameraModal
        visible={isCameraActive}
        onClose={() => setIsCameraActive(false)}
        onPhotoSaved={(saved) => setLastCapturedPhotoUri(saved.localUri)}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.bgSurface,
    },
    topAppBar: {
      minHeight: Size.headerHeight,
      paddingHorizontal: Spacing.base,
      paddingVertical: Spacing.sm,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.bgSurface,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSubtle,
    },
    connectionBanner: {
      minHeight: 32,
      paddingHorizontal: Spacing.base,
      paddingVertical: 6,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.bgSubtle,
    },
    connectionBannerOffline: {
      backgroundColor: colors.warningSurface,
    },
    connectionDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: colors.primary,
    },
    connectionDotOffline: {
      backgroundColor: colors.warningText,
    },
    connectionText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.warningText,
    },
    brandRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm + 2,
    },
    brandBadge: {
      width: 38,
      height: 38,
      borderRadius: Radius.md,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    brandBadgeText: {
      color: colors.textInverse,
      fontSize: 14,
      fontWeight: "900",
      letterSpacing: 0.5,
    },
    brandTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.textPrimary,
      letterSpacing: -0.2,
    },
    brandSub: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.primary,
    },
    gpsPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: Spacing.md,
      minHeight: Size.buttonHeightSm,
      borderRadius: Radius.pill,
      backgroundColor: colors.bgSubtle,
      borderWidth: 1,
      borderColor: colors.borderDefault,
    },
    gpsPillActive: {
      backgroundColor: colors.successSurface,
      borderColor: colors.successBorder,
    },
    gpsDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: colors.textMuted,
    },
    gpsDotActive: {
      backgroundColor: colors.successText,
    },
    gpsText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.textSecondary,
    },
    gpsTextActive: {
      color: colors.successText,
    },
    pressed: {
      opacity: 0.8,
    },
    screenArea: {
      flex: 1,
    },
    authLoadingWrap: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.sm,
      backgroundColor: colors.bgMain,
    },
    authLoadingText: {
      ...Typography.captionMedium,
      color: colors.textSecondary,
    },
  });
