import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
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

// Design Tokens
import { Colors, Radius, Shadow, Size, Spacing, Typography } from "./src/design/tokens";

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

const CATEGORY_COLORS: Record<ReportCategory, string> = {
  Jalan: Colors.catJalan,
  Banjir: Colors.catBanjir,
  Fasilitas: Colors.catFasilitas,
};

export default function App() {
  return (
    <SafeAreaProvider>
      <CivicPulseApp />
    </SafeAreaProvider>
  );
}

function CivicPulseApp() {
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

  // ── LBS & Tracking (Milestone 1) ───────────────────────────────────────────
  const {
    location,
    isTracking,
    distanceInterval,
    error: locationError,
    startTracking,
    stopTracking,
  } = useLocationTracking();

  const center = location?.coords ?? DEFAULT_CENTER;
  const initialReports = useMemo(
    () => createDemoReports(center),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [center.latitude, center.longitude],
  );

  // Daftar laporan aktif (menggabungkan demo reports + laporan baru dari user)
  const [allReports, setAllReports] = useState<CivicReport[]>([]);
  const [isReportsLoading, setIsReportsLoading] = useState(true);
  const [initialDataError, setInitialDataError] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState("report-1");

  useEffect(() => {
    setAllReports((current) => {
      const demoReportIds = new Set(initialReports.map((report) => report.id));
      const userReports = current.filter((report) => !demoReportIds.has(report.id));
      return [...userReports, ...initialReports];
    });
    setIsReportsLoading(false);
  }, [initialReports]);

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

  // ── SecureStore State (Milestone 2.1) ───────────────────────────────────────
  const [activeSession, setActiveSession] = useState<CivicUserSession | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // ── JIT Permissions (Milestone 2.3) ────────────────────────────────────────
  const {
    statuses: permissionStatuses,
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
  const getDistanceStr = useCallback((report: CivicReport): string => {
    if (!location) return "Aktifkan lokasi";
    return formatDistance(haversineDistanceMeters(location.coords, report));
  }, [location]);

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

  // ── Handlers SecureStore ───────────────────────────────────────────────────
  const handleLogout = async () => {
    const success = await logoutUser();
    if (!success) {
      Alert.alert("Logout Gagal", "Sebagian kredensial tidak berhasil dihapus.");
      return;
    }
    setActiveSession(null);
    setActiveTab("beranda");
    Alert.alert(
      "Logout",
      Platform.OS === "web"
        ? "Sesi browser telah dihapus."
        : "Kredensial dan sesi berhasil dihapus dari SecureStore.",
    );
  };

  // ── Handlers JIT Permissions & Kamera ──────────────────────────────────────
  const handlePermissionRequest = async (type: CivicPermissionType) => {
    const granted = await requestJustInTime(type);
    if (granted) {
      Alert.alert("Izin Diberikan", `Izin untuk ${type} berhasil diaktifkan.`);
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
  };

  const connectionLabel =
    realtimeStatus === "offline"
      ? "Offline · data lokal"
      : realtimeStatus === "connected"
      ? "Live"
      : realtimeStatus === "connecting" || realtimeStatus === "reconnecting"
      ? "Menyambungkan"
      : "Mode demo lokal";

  if (isAuthLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
        <StatusBar style="dark" />
        <View style={styles.authLoadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.authLoadingText}>Memeriksa sesi SecureStore...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!activeSession) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right", "bottom"]}>
        <StatusBar style="dark" />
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
      <StatusBar style="dark" />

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

        {/* Live Tracking GPS Pill */}
        <View style={[styles.gpsPill, isTracking && styles.gpsPillActive]}>
          <View style={[styles.gpsDot, isTracking && styles.gpsDotActive]} />
          <Text style={[styles.gpsText, isTracking && styles.gpsTextActive]}>
            {isTracking ? `GPS ${distanceInterval}m` : "GPS Nonaktif"}
          </Text>
        </View>
      </View>
      <View
        style={[
          styles.connectionBanner,
          realtimeStatus === "connected" && styles.connectionBannerConnected,
          realtimeStatus === "offline" && styles.connectionBannerOffline,
        ]}
        accessibilityRole="text"
        accessibilityLabel={`Status koneksi: ${connectionLabel}`}
      >
        <View
          style={[
            styles.connectionDot,
            realtimeStatus === "connected" && styles.connectionDotConnected,
            realtimeStatus === "offline" && styles.connectionDotOffline,
          ]}
        />
        <Text style={styles.connectionText}>{connectionLabel}</Text>
      </View>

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
          />
        )}

        {activeTab === "peta" && (
          <MapScreen
            mapRef={mapRef}
            initialRegion={INITIAL_REGION}
            reports={allReports}
            selectedReportId={selectedReportId}
            onSelectReport={(id) => setSelectedReportId(id)}
            categoryColors={CATEGORY_COLORS}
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
      {/* 1. Modal Buat Laporan Baru */}
      <NewReportModal
        visible={isNewReportModalOpen}
        userCoords={location?.coords ?? null}
        onClose={() => setIsNewReportModalOpen(false)}
        onOpenLiveCamera={handleOpenCamera}
        capturedPhotoUri={lastCapturedPhotoUri}
        onReportCreated={handleNewReportCreated}
      />

      {/* 2. Modal Rincian Laporan Komunitas */}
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

      {/* 3. Modal Kamera Lapangan Terintegrasi */}
      <CivicCameraModal
        visible={isCameraActive}
        onClose={() => setIsCameraActive(false)}
        onPhotoSaved={(saved) => setLastCapturedPhotoUri(saved.localUri)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bgSurface,
  },
  topAppBar: {
    height: 60,
    paddingHorizontal: Spacing.base,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  connectionBanner: {
    minHeight: 24,
    paddingHorizontal: Spacing.base,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.bgSubtle,
  },
  connectionBannerConnected: {
    backgroundColor: Colors.successSurface,
  },
  connectionBannerOffline: {
    backgroundColor: Colors.warningSurface,
  },
  connectionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  connectionDotConnected: {
    backgroundColor: Colors.success,
  },
  connectionDotOffline: {
    backgroundColor: Colors.warning,
  },
  connectionText: {
    fontSize: 10,
    fontWeight: "700",
    color: Colors.textSecondary,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm + 2,
  },
  brandBadge: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  brandBadgeText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  brandSub: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.primary,
  },
  gpsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.bgSubtle,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
  },
  gpsPillActive: {
    backgroundColor: Colors.successSurface,
    borderColor: Colors.successBorder,
  },
  gpsDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.textMuted,
  },
  gpsDotActive: {
    backgroundColor: Colors.success,
  },
  gpsText: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.textMuted,
  },
  gpsTextActive: {
    color: Colors.success,
  },
  screenArea: {
    flex: 1,
  },
  authLoadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.bgMain,
  },
  authLoadingText: {
    ...Typography.captionMedium,
    color: Colors.textSecondary,
  },
});
