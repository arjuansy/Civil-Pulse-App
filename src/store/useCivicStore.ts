import { create } from "zustand";
import {
  CivicReport,
  createDemoReports,
  ReportCategory,
  ReportSeverity,
  ReportStatus,
} from "../domain/reports";
import {
  AlertLevel,
  DISASTER_ALERTS,
  DisasterAlert,
} from "../domain/disasterAlerts";
import type { ActiveNavTab } from "../components/BottomNavBar";

export type AdminNavTab = "dashboard" | "moderasi" | "peringatan" | "peta" | "akun";

export type RealtimeStatus =
  | "local"
  | "connecting"
  | "connected"
  | "offline"
  | "reconnecting";

export const DEFAULT_CITY_CENTER = {
  latitude: -6.9175,
  longitude: 107.6191,
};

export interface ReportModerationPatch {
  status?: ReportStatus;
  severity?: ReportSeverity;
  adminNote?: string;
}

export interface CivicState {
  reports: CivicReport[];
  alerts: DisasterAlert[];
  selectedReportId: string;
  activeTab: ActiveNavTab;
  activeAdminTab: AdminNavTab;
  realtimeStatus: RealtimeStatus;
  isReportsLoading: boolean;
  lastCapturedPhotoUri: string | null;

  // Pure UDF Actions (Zero Direct State Mutation)
  initializeDemoReports: (center?: { latitude: number; longitude: number }) => void;
  upsertReport: (report: CivicReport) => void;
  updateReportModeration: (reportId: string, patch: ReportModerationPatch) => CivicReport | null;
  removeReport: (reportId: string) => void;
  addDisasterAlert: (alert: DisasterAlert) => void;
  updateDisasterAlertLevel: (alertId: string, level: AlertLevel) => void;
  removeDisasterAlert: (alertId: string) => void;
  setSelectedReportId: (reportId: string) => void;
  setActiveTab: (tab: ActiveNavTab) => void;
  setActiveAdminTab: (tab: AdminNavTab) => void;
  setRealtimeStatus: (status: RealtimeStatus) => void;
  setReportsLoading: (loading: boolean) => void;
  setLastCapturedPhotoUri: (uri: string | null) => void;
  resetStore: () => void;
}

const createInitialSnapshot = () => {
  const demoReports = createDemoReports(DEFAULT_CITY_CENTER);
  const initialAlerts = DISASTER_ALERTS.map((item) => ({ ...item }));
  return {
    reports: demoReports,
    alerts: initialAlerts,
    selectedReportId: demoReports[0]?.id ?? "",
    activeTab: "beranda" as ActiveNavTab,
    activeAdminTab: "dashboard" as AdminNavTab,
    realtimeStatus: "connecting" as RealtimeStatus,
    isReportsLoading: false,
    lastCapturedPhotoUri: null as string | null,
  };
};

export const useCivicStore = create<CivicState>((set, get) => ({
  ...createInitialSnapshot(),

  initializeDemoReports: (center = DEFAULT_CITY_CENTER) =>
    set(() => {
      const nextReports = createDemoReports(center);
      return {
        reports: nextReports,
        selectedReportId: nextReports[0]?.id ?? "",
      };
    }),

  upsertReport: (report) =>
    set((state) => {
      const exists = state.reports.some((item) => item.id === report.id);
      const nextReports = exists
        ? state.reports.map((item) => (item.id === report.id ? { ...report } : item))
        : [{ ...report }, ...state.reports];
      return {
        reports: nextReports,
      };
    }),

  updateReportModeration: (reportId, patch) => {
    const existing = get().reports.find((item) => item.id === reportId);
    if (!existing) return null;

    const updatedReport: CivicReport = {
      ...existing,
      status: patch.status ?? existing.status,
      severity: patch.severity ?? existing.severity,
      adminNote:
        patch.adminNote !== undefined
          ? patch.adminNote.trim() || undefined
          : existing.adminNote,
      updatedAt: "Diperbarui petugas baru saja",
    };

    set((state) => ({
      reports: state.reports.map((item) =>
        item.id === reportId ? updatedReport : item,
      ),
    }));

    return updatedReport;
  },

  removeReport: (reportId) =>
    set((state) => {
      const nextReports = state.reports.filter((item) => item.id !== reportId);
      const nextSelectedId =
        state.selectedReportId === reportId
          ? nextReports[0]?.id ?? ""
          : state.selectedReportId;
      return {
        reports: nextReports,
        selectedReportId: nextSelectedId,
      };
    }),

  addDisasterAlert: (alert) =>
    set((state) => ({
      alerts: [{ ...alert }, ...state.alerts],
    })),

  updateDisasterAlertLevel: (alertId, level) =>
    set((state) => ({
      alerts: state.alerts.map((item) =>
        item.id === alertId
          ? { ...item, level, timeAgo: "Diperbarui baru saja" }
          : item,
      ),
    })),

  removeDisasterAlert: (alertId) =>
    set((state) => ({
      alerts: state.alerts.filter((item) => item.id !== alertId),
    })),

  setSelectedReportId: (reportId) => set({ selectedReportId: reportId }),

  setActiveTab: (tab) => set({ activeTab: tab }),

  setActiveAdminTab: (tab) => set({ activeAdminTab: tab }),

  setRealtimeStatus: (status) => set({ realtimeStatus: status }),

  setReportsLoading: (loading) => set({ isReportsLoading: loading }),

  setLastCapturedPhotoUri: (uri) => set({ lastCapturedPhotoUri: uri }),

  resetStore: () => set(createInitialSnapshot()),
}));

// ── Precision Selectors ───────────────────────────────────────────────────────
export const selectReports = (state: CivicState) => state.reports;
export const selectAlerts = (state: CivicState) => state.alerts;
export const selectSelectedReportId = (state: CivicState) => state.selectedReportId;
export const selectActiveTab = (state: CivicState) => state.activeTab;
export const selectActiveAdminTab = (state: CivicState) => state.activeAdminTab;
export const selectRealtimeStatus = (state: CivicState) => state.realtimeStatus;
export const selectIsReportsLoading = (state: CivicState) => state.isReportsLoading;
export const selectLastCapturedPhotoUri = (state: CivicState) => state.lastCapturedPhotoUri;

export const selectReportById = (reportId: string) => (state: CivicState) =>
  state.reports.find((item) => item.id === reportId) ?? null;

export const selectReportsByCategory = (category: ReportCategory | "Semua") => (
  state: CivicState,
) =>
  category === "Semua"
    ? state.reports
    : state.reports.filter((item) => item.category === category);
