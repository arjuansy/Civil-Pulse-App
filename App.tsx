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
import { CivicReport, ReportCategory } from "./src/domain/reports";
import { AlertLevel, DisasterAlert } from "./src/domain/disasterAlerts";
import { formatDistance, haversineDistanceMeters } from "./src/geo/haversine";

// Store (Zustand UDF - Single Source of Truth + Precision Selectors)
import {
  DEFAULT_CITY_CENTER,
  ReportModerationPatch,
  selectActiveAdminTab,
  selectActiveTab,
  selectAlerts,
  selectIsReportsLoading,
  selectLastCapturedPhotoUri,
  selectRealtimeStatus,
  selectReports,
  selectSelectedReportId,
  useCivicStore,
} from "./src/store/useCivicStore";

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
  isAdminRole,
  logoutUser,
} from "./src/storage/secureStore";

// Design Tokens & Theme
import {
  LightColors,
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
import { BottomNavBar } from "./src/components/BottomNavBar";
import { AdminBottomNavBar } from "./src/components/AdminBottomNavBar";
import { AdminReportModerationModal } from "./src/components/AdminReportModerationModal";

// Screens
import { HomeScreen } from "./src/screens/HomeScreen";
import { MapScreen } from "./src/screens/MapScreen";
import { AlertsScreen } from "./src/screens/AlertsScreen";
import { VaultProfileScreen } from "./src/screens/VaultProfileScreen";
import { LoginScreen } from "./src/screens/LoginScreen";
import { AdminLoginScreen } from "./src/screens/AdminLoginScreen";
import { AdminDashboardScreen } from "./src/screens/AdminDashboardScreen";
import { AdminReportsScreen } from "./src/screens/AdminReportsScreen";
import { AdminAlertsScreen } from "./src/screens/AdminAlertsScreen";
import { isCivicReport, realtimeReports$ } from "./src/services/reportRealtime";

const REPORTS_WEBSOCKET_URL = process.env.EXPO_PUBLIC_CIVIC_REPORTS_WS_URL;

const INITIAL_REGION = {
  ...DEFAULT_CITY_CENTER,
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

  // ── Zustand Precision Selectors (UDF Single Source of Truth) ───────────────
  const allReports = useCivicStore(selectReports);
  const allAlerts = useCivicStore(selectAlerts);
  const selectedReportId = useCivicStore(selectSelectedReportId);
  const activeTab = useCivicStore(selectActiveTab);
  const activeAdminTab = useCivicStore(selectActiveAdminTab);
  const realtimeStatus = useCivicStore(selectRealtimeStatus);
  const isReportsLoading = useCivicStore(selectIsReportsLoading);
  const lastCapturedPhotoUri = useCivicStore(selectLastCapturedPhotoUri);

  const upsertReport = useCivicStore((s) => s.upsertReport);
  const updateReportModeration = useCivicStore((s) => s.updateReportModeration);
  const removeReport = useCivicStore((s) => s.removeReport);
  const addDisasterAlert = useCivicStore((s) => s.addDisasterAlert);
  const updateDisasterAlertLevel = useCivicStore((s) => s.updateDisasterAlertLevel);
  const removeDisasterAlert = useCivicStore((s) => s.removeDisasterAlert);
  const setSelectedReportId = useCivicStore((s) => s.setSelectedReportId);
  const setActiveTab = useCivicStore((s) => s.setActiveTab);
  const setActiveAdminTab = useCivicStore((s) => s.setActiveAdminTab);
  const setRealtimeStatus = useCivicStore((s) => s.setRealtimeStatus);
  const setReportsLoading = useCivicStore((s) => s.setReportsLoading);
  const setLastCapturedPhotoUri = useCivicStore((s) => s.setLastCapturedPhotoUri);
  const resetStore = useCivicStore((s) => s.resetStore);

  const mapRef = useRef<any>(null);
  const reportSocketRef = useRef<WebSocket | null>(null);
  const [isOnline, setIsOnline] = useState<boolean | null>(null);

  // ── Local Ephemeral UI Modal & Auth Portal States ──────────────────────────
  const [authPortal, setAuthPortal] = useState<"warga" | "admin">("warga");
  const [isNewReportModalOpen, setIsNewReportModalOpen] = useState(false);
  const [selectedDetailReport, setSelectedDetailReport] = useState<CivicReport | null>(null);
  const [selectedAdminReport, setSelectedAdminReport] = useState<CivicReport | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // ── LBS & Tracking ─────────────────────────────────────────────────────────
  const {
    location,
    isTracking,
    distanceInterval,
    error: locationError,
    startTracking,
    stopTracking,
  } = useLocationTracking();

  const [initialDataError, setInitialDataError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(state.isConnected === true && state.isInternetReachable !== false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const subscription = realtimeReports$.subscribe((report) => {
      upsertReport(report);
    });
    return () => subscription.unsubscribe();
  }, [upsertReport]);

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
  }, [isOnline, setRealtimeStatus]);

  // ── SecureStore State ──────────────────────────────────────────────────────
  const [activeSession, setActiveSession] = useState<CivicUserSession | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const isAdminSession = activeSession ? isAdminRole(activeSession.role) : false;

  const pendingReportsCount = useMemo(
    () =>
      allReports.filter(
        (report) => (report.status ?? "Menunggu Verifikasi") === "Menunggu Verifikasi",
      ).length,
    [allReports],
  );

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

  // Sinkronkan status izin nyata saat tab Akun dibuka (baik Warga maupun Admin)
  useEffect(() => {
    const isProfileTab = isAdminSession
      ? activeAdminTab === "akun"
      : activeTab === "vault";
    if (!isProfileTab) return;
    void checkStatus("camera");
    void checkStatus("location");
    void checkStatus("storage");
  }, [activeAdminTab, activeTab, checkStatus, isAdminSession]);

  // Android hardware Back button: kembali ke halaman utama sebelum keluar aplikasi
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!activeSession) {
        if (authPortal === "admin") {
          setAuthPortal("warga");
          return true;
        }
        return false;
      }
      if (isCameraActive) {
        setIsCameraActive(false);
        return true;
      }
      if (isAdminSession) {
        if (selectedAdminReport) {
          setSelectedAdminReport(null);
          return true;
        }
        if (activeAdminTab !== "dashboard") {
          setActiveAdminTab("dashboard");
          return true;
        }
        return false;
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
  }, [
    activeAdminTab,
    activeSession,
    activeTab,
    authPortal,
    isAdminSession,
    isCameraActive,
    isNewReportModalOpen,
    selectedAdminReport,
    selectedDetailReport,
    setActiveAdminTab,
    setActiveTab,
  ]);

  // Animasi kamera peta saat lokasi pengguna berubah dan sedang di tab peta
  useEffect(() => {
    const isMapTab = isAdminSession
      ? activeAdminTab === "peta"
      : activeTab === "peta";
    if (!location || !isMapTab) return;
    mapRef.current?.animateToRegion(
      {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      },
      500,
    );
  }, [location, activeTab, activeAdminTab, isAdminSession]);

  // ── Helper Jarak Haversine ─────────────────────────────────────────────────
  const getDistanceStr = useCallback(
    (report: CivicReport): string => {
      if (!location) return "Aktifkan lokasi";
      return formatDistance(haversineDistanceMeters(location.coords, report));
    },
    [location],
  );

  const focusReportOnMap = useCallback(
    (report: CivicReport) => {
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
    },
    [setSelectedReportId],
  );

  const openNewReport = useCallback(() => setIsNewReportModalOpen(true), []);
  const navigateToAlerts = useCallback(() => setActiveTab("siaga"), [setActiveTab]);
  const navigateToMap = useCallback(
    (reportId?: string) => {
      if (reportId) setSelectedReportId(reportId);
      setActiveTab("peta");
    },
    [setActiveTab, setSelectedReportId],
  );
  const selectReportDetail = useCallback((report: CivicReport) => {
    setSelectedDetailReport(report);
  }, []);
  const handleClearPhoto = useCallback(
    () => setLastCapturedPhotoUri(null),
    [setLastCapturedPhotoUri],
  );

  const handleRefreshReports = useCallback(() => {
    setReportsLoading(false);
  }, [setReportsLoading]);

  // ── Admin Handlers ─────────────────────────────────────────────────────────
  const handleSaveReportModeration = useCallback(
    (reportId: string, patch: ReportModerationPatch) => {
      const updated = updateReportModeration(reportId, patch);
      if (updated) {
        realtimeReports$.next(updated);
        const socket = reportSocketRef.current;
        if (socket?.readyState === WebSocket.OPEN) {
          try {
            socket.send(JSON.stringify({ type: "report.upsert", report: updated }));
          } catch (error) {
            console.warn("Gagal mengirim pembaruan moderasi melalui WebSocket:", error);
          }
        }
      }
      setSelectedAdminReport(null);
    },
    [updateReportModeration],
  );

  const handleDeleteAdminReport = useCallback(
    (reportId: string) => {
      removeReport(reportId);
      setSelectedAdminReport(null);
    },
    [removeReport],
  );

  const handlePublishAlert = useCallback(
    (alert: DisasterAlert) => {
      addDisasterAlert(alert);
    },
    [addDisasterAlert],
  );

  const handleUpdateAlertLevel = useCallback(
    (alertId: string, level: AlertLevel) => {
      updateDisasterAlertLevel(alertId, level);
    },
    [updateDisasterAlertLevel],
  );

  const handleDeleteAlert = useCallback(
    (alertId: string) => {
      removeDisasterAlert(alertId);
    },
    [removeDisasterAlert],
  );

  // ── Handlers Logout dengan Konfirmasi ──────────────────────────────────────
  const executeLogout = async () => {
    const success = await logoutUser();
    if (!success) {
      Alert.alert("Logout Gagal", "Sebagian sesi tidak berhasil dihapus.");
      return;
    }
    setSelectedAdminReport(null);
    setSelectedDetailReport(null);
    setAuthPortal("warga");
    setActiveSession(null);
    resetStore();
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
        {authPortal === "admin" ? (
          <AdminLoginScreen
            onLoginSuccess={(session) => {
              setActiveSession(session);
              setActiveAdminTab("dashboard");
              setAuthPortal("warga");
            }}
            onBackToCitizenLogin={() => setAuthPortal("warga")}
          />
        ) : (
          <LoginScreen
            onLoginSuccess={(session) => {
              setActiveSession(session);
              setActiveTab("beranda");
              setActiveAdminTab("dashboard");
            }}
            onOpenAdminLogin={() => setAuthPortal("admin")}
            initialDataError={initialDataError}
          />
        )}
      </SafeAreaView>
    );
  }

  // ── ADMIN COMMAND CENTER SHELL ─────────────────────────────────────────────
  if (isAdminSession) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
        <StatusBar style={isDark ? "light" : "dark"} />

        {/* ── ADMIN TOP APP BAR ──────────────────────────────────────────── */}
        <View style={styles.topAppBar}>
          <View style={styles.brandRow}>
            <View style={[styles.brandBadge, styles.adminBrandBadge]}>
              <Text style={styles.adminBrandBadgeText}>CP</Text>
            </View>
            <View>
              <Text style={styles.brandTitle}>Civic Pulse</Text>
              <Text style={styles.adminBrandSub}>COMMAND CENTER · ADMIN</Text>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.adminQueuePill,
              pendingReportsCount > 0 && styles.adminQueuePillAlert,
              pressed && styles.pressed,
            ]}
            onPress={() => setActiveAdminTab("moderasi")}
            accessibilityRole="button"
            accessibilityLabel={
              pendingReportsCount > 0
                ? `${pendingReportsCount} laporan menunggu verifikasi. Ketuk untuk membuka antrean moderasi.`
                : "Semua laporan terverifikasi. Ketuk untuk membuka daftar moderasi."
            }
          >
            <View
              style={[
                styles.gpsDot,
                pendingReportsCount > 0
                  ? styles.adminQueueDotAlert
                  : styles.gpsDotActive,
              ]}
            />
            <Text
              style={[
                styles.adminQueueText,
                pendingReportsCount > 0
                  ? styles.adminQueueTextAlert
                  : styles.gpsTextActive,
              ]}
            >
              {pendingReportsCount > 0
                ? `${pendingReportsCount} Menunggu`
                : "Terverifikasi"}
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

        {/* ── ADMIN MAIN CONTENT AREA ────────────────────────────────────── */}
        <View style={styles.screenArea}>
          {activeAdminTab === "dashboard" && (
            <AdminDashboardScreen
              activeSession={activeSession}
              reports={allReports}
              alerts={allAlerts}
              onOpenModerationQueue={() => setActiveAdminTab("moderasi")}
              onOpenAlertsManager={() => setActiveAdminTab("peringatan")}
              onOpenHotspotMap={() => setActiveAdminTab("peta")}
              onSelectReportToModerate={(report) => setSelectedAdminReport(report)}
            />
          )}

          {activeAdminTab === "moderasi" && (
            <AdminReportsScreen
              reports={allReports}
              getDistanceStr={getDistanceStr}
              onSelectReportToModerate={(report) => setSelectedAdminReport(report)}
            />
          )}

          {activeAdminTab === "peringatan" && (
            <AdminAlertsScreen
              alerts={allAlerts}
              onPublishAlert={handlePublishAlert}
              onUpdateAlertLevel={handleUpdateAlertLevel}
              onDeleteAlert={handleDeleteAlert}
            />
          )}

          {activeAdminTab === "peta" && (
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
              onOpenReportDetail={(report) => setSelectedAdminReport(report)}
              getDistanceStr={getDistanceStr}
            />
          )}

          {activeAdminTab === "akun" && (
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

        {/* ── ADMIN BOTTOM NAVIGATION BAR ────────────────────────────────── */}
        <AdminBottomNavBar
          activeTab={activeAdminTab}
          pendingCount={pendingReportsCount}
          onSelectTab={(tab) => setActiveAdminTab(tab)}
        />

        {/* ── ADMIN MODALS ───────────────────────────────────────────────── */}
        <AdminReportModerationModal
          visible={selectedAdminReport !== null}
          report={selectedAdminReport}
          distance={selectedAdminReport ? getDistanceStr(selectedAdminReport) : "--"}
          onClose={() => setSelectedAdminReport(null)}
          onSaveModeration={handleSaveReportModeration}
          onDeleteReport={handleDeleteAdminReport}
          onFocusMap={() => {
            if (selectedAdminReport) {
              focusReportOnMap(selectedAdminReport);
              setActiveAdminTab("peta");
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

  // ── CITIZEN SHELL (TIDAK DIUBAH) ───────────────────────────────────────────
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
    adminBrandBadge: {
      backgroundColor: LightColors.primaryDark,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    brandBadgeText: {
      color: colors.textInverse,
      fontSize: 14,
      fontWeight: "900",
      letterSpacing: 0.5,
    },
    adminBrandBadgeText: {
      color: LightColors.textInverse,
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
    adminBrandSub: {
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.6,
      color: colors.warningText,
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
    adminQueuePill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: Spacing.md,
      minHeight: Size.buttonHeightSm,
      borderRadius: Radius.pill,
      backgroundColor: colors.successSurface,
      borderWidth: 1,
      borderColor: colors.successBorder,
    },
    adminQueuePillAlert: {
      backgroundColor: colors.warningSurface,
      borderColor: colors.warningBorder,
    },
    adminQueueDotAlert: {
      backgroundColor: colors.warningText,
    },
    adminQueueText: {
      fontSize: 12,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    adminQueueTextAlert: {
      color: colors.warningText,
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
