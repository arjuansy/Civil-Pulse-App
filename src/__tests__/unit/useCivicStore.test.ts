import { CivicReport } from "../../domain/reports";
import { DISASTER_ALERTS, DisasterAlert } from "../../domain/disasterAlerts";
import {
  selectActiveAdminTab,
  selectActiveTab,
  selectAlerts,
  selectLastCapturedPhotoUri,
  selectRealtimeStatus,
  selectReportById,
  selectReports,
  selectReportsByCategory,
  selectSelectedReportId,
  useCivicStore,
} from "../../store/useCivicStore";

describe("Zustand UDF Store: useCivicStore", () => {
  beforeEach(() => {
    useCivicStore.getState().resetStore();
  });

  it("menginisialisasi state awal dengan 4 laporan demo, peringatan awal, dan tab beranda", () => {
    const state = useCivicStore.getState();

    expect(selectReports(state)).toHaveLength(4);
    expect(selectAlerts(state)).toHaveLength(DISASTER_ALERTS.length);
    expect(selectSelectedReportId(state)).toBe("report-1");
    expect(selectActiveTab(state)).toBe("beranda");
    expect(selectActiveAdminTab(state)).toBe("dashboard");
    expect(selectRealtimeStatus(state)).toBe("connecting");
    expect(selectLastCapturedPhotoUri(state)).toBeNull();
  });

  it("menambahkan laporan baru secara immutable tanpa Direct State Mutation", () => {
    const previousReportsRef = useCivicStore.getState().reports;
    const newReport: CivicReport = {
      id: "lapor-999",
      title: "Pohon tumbang menutup jalur sepeda",
      category: "Fasilitas",
      severity: "Tinggi",
      description: "Dahan besar tumbang setelah hujan deras sore hari.",
      latitude: -6.918,
      longitude: 107.62,
      reportedAt: "Baru saja",
      status: "Menunggu Verifikasi",
    };

    useCivicStore.getState().upsertReport(newReport);

    const updatedState = useCivicStore.getState();
    const updatedReports = selectReports(updatedState);

    // Pastikan referensi array baru (bebas Direct State Mutation)
    expect(updatedReports).not.toBe(previousReportsRef);
    expect(previousReportsRef).toHaveLength(4);
    expect(updatedReports).toHaveLength(5);
    expect(updatedReports[0]).toEqual(newReport);
    expect(selectReportById("lapor-999")(updatedState)).toEqual(newReport);
  });

  it("memperbarui laporan yang sudah ada tanpa menggandakan ID dan tetap immutable", () => {
    const beforeReports = useCivicStore.getState().reports;
    const existing = beforeReports[0];

    useCivicStore.getState().upsertReport({
      ...existing,
      status: "Selesai",
      title: "Jalan berlubang sudah ditambal",
    });

    const afterState = useCivicStore.getState();
    const afterReports = selectReports(afterState);

    expect(afterReports).not.toBe(beforeReports);
    expect(afterReports).toHaveLength(beforeReports.length);
    expect(selectReportById(existing.id)(afterState)?.status).toBe("Selesai");
    expect(beforeReports[0].status).toBe("Sedang Ditangani");
  });

  it("memperbarui status, prioritas, dan catatan tindak lanjut petugas via updateReportModeration", () => {
    const beforeReports = useCivicStore.getState().reports;
    const updated = useCivicStore.getState().updateReportModeration("report-2", {
      status: "Selesai",
      severity: "Rendah",
      adminNote: "Pompa penyedot sudah selesai, jalan kembali kering.",
    });

    expect(updated).not.toBeNull();
    expect(updated?.status).toBe("Selesai");
    expect(updated?.severity).toBe("Rendah");
    expect(updated?.adminNote).toBe(
      "Pompa penyedot sudah selesai, jalan kembali kering.",
    );
    expect(updated?.updatedAt).toBe("Diperbarui petugas baru saja");

    const afterState = useCivicStore.getState();
    expect(selectReports(afterState)).not.toBe(beforeReports);
    expect(selectReportById("report-2")(afterState)?.status).toBe("Selesai");
    expect(
      useCivicStore.getState().updateReportModeration("tidak-ada", { status: "Selesai" }),
    ).toBeNull();
  });

  it("mengelola peringatan dini bencana secara immutable (tambah, ubah level, hapus)", () => {
    const beforeAlerts = useCivicStore.getState().alerts;
    const newAlert: DisasterAlert = {
      id: "alert-admin-1",
      title: "Siaga 1 Genangan Jl. Soekarno Hatta",
      category: "Banjir",
      level: "Kritis",
      location: "Kec. Lowokwaru",
      source: "BPBD Kota",
      timeAgo: "Baru saja",
      summary: "Genangan 60 cm menutup jalur utama.",
      recommendedAction: "Hindari jalur utama dan gunakan rute alternatif.",
    };

    useCivicStore.getState().addDisasterAlert(newAlert);
    expect(selectAlerts(useCivicStore.getState())).not.toBe(beforeAlerts);
    expect(selectAlerts(useCivicStore.getState())[0].id).toBe("alert-admin-1");

    useCivicStore.getState().updateDisasterAlertLevel("alert-admin-1", "Waspada");
    expect(selectAlerts(useCivicStore.getState())[0].level).toBe("Waspada");

    useCivicStore.getState().removeDisasterAlert("alert-admin-1");
    expect(
      selectAlerts(useCivicStore.getState()).some((a) => a.id === "alert-admin-1"),
    ).toBe(false);
  });

  it("menghapus laporan dan memperbarui selectedReportId jika laporan terpilih dihapus", () => {
    useCivicStore.getState().setSelectedReportId("report-1");
    useCivicStore.getState().removeReport("report-1");

    const state = useCivicStore.getState();
    expect(selectReports(state)).toHaveLength(3);
    expect(selectReportById("report-1")(state)).toBeNull();
    expect(selectSelectedReportId(state)).toBe("report-2");
  });

  it("memfilter laporan secara presisi melalui selector selectReportsByCategory", () => {
    const state = useCivicStore.getState();

    expect(selectReportsByCategory("Semua")(state)).toHaveLength(4);
    expect(selectReportsByCategory("Jalan")(state)).toHaveLength(1);
    expect(selectReportsByCategory("Banjir")(state)).toHaveLength(1);
    expect(selectReportsByCategory("Fasilitas")(state)).toHaveLength(2);
  });

  it("mengelola state navigasi warga/admin, koneksi realtime, foto kamera, dan resetStore", () => {
    const store = useCivicStore.getState();
    store.setActiveTab("peta");
    store.setActiveAdminTab("moderasi");
    store.setRealtimeStatus("offline");
    store.setLastCapturedPhotoUri("file:///sandbox/evidence.jpg");

    expect(selectActiveTab(useCivicStore.getState())).toBe("peta");
    expect(selectActiveAdminTab(useCivicStore.getState())).toBe("moderasi");
    expect(selectRealtimeStatus(useCivicStore.getState())).toBe("offline");
    expect(selectLastCapturedPhotoUri(useCivicStore.getState())).toBe(
      "file:///sandbox/evidence.jpg",
    );

    useCivicStore.getState().resetStore();

    expect(selectActiveTab(useCivicStore.getState())).toBe("beranda");
    expect(selectActiveAdminTab(useCivicStore.getState())).toBe("dashboard");
    expect(selectRealtimeStatus(useCivicStore.getState())).toBe("connecting");
    expect(selectLastCapturedPhotoUri(useCivicStore.getState())).toBeNull();
  });
});
