import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { ThemeProvider } from "../../design/ThemeContext";
import { AdminLoginScreen } from "../../screens/AdminLoginScreen";
import { AdminDashboardScreen } from "../../screens/AdminDashboardScreen";
import { AdminReportsScreen } from "../../screens/AdminReportsScreen";
import { AdminAlertsScreen } from "../../screens/AdminAlertsScreen";
import { AdminReportModerationModal } from "../../components/AdminReportModerationModal";
import {
  CivicUserSession,
  DEMO_ACCOUNT,
  DEMO_ADMIN_ACCOUNT,
} from "../../storage/secureStore";
import { useCivicStore } from "../../store/useCivicStore";

const ADMIN_SESSION: CivicUserSession = {
  nik: DEMO_ADMIN_ACCOUNT.nik,
  namaLengkap: DEMO_ADMIN_ACCOUNT.namaLengkap,
  role: "admin",
  token: "token-admin-test",
  waktuLogin: "2026-12-12T10:00:00.000Z",
};

describe("Integration Test: Admin Portal (Auth, Dashboard, Moderasi, Peringatan)", () => {
  beforeEach(() => {
    useCivicStore.getState().resetStore();
  });

  it("AdminLoginScreen menolak akun warga (RBAC) dan mengizinkan login akun admin demo", async () => {
    const onLoginSuccess = jest.fn();
    const onBackToCitizenLogin = jest.fn();

    await render(
      <ThemeProvider>
        <AdminLoginScreen
          onLoginSuccess={onLoginSuccess}
          onBackToCitizenLogin={onBackToCitizenLogin}
        />
      </ThemeProvider>,
    );

    // 1. Coba masuk menggunakan kredensial akun warga -> harus ditolak oleh RBAC
    await fireEvent.changeText(
      screen.getByLabelText("ID Petugas atau NIP Admin 16 digit"),
      DEMO_ACCOUNT.nik,
    );
    await fireEvent.changeText(
      screen.getByLabelText("Kata sandi admin"),
      DEMO_ACCOUNT.kataSandi,
    );
    await fireEvent.press(screen.getByLabelText("Masuk ke Portal Admin"));

    await waitFor(() => {
      expect(
        screen.getByText(/tidak memiliki hak akses Admin atau Petugas/i),
      ).toBeTruthy();
    });
    expect(onLoginSuccess).not.toHaveBeenCalled();

    // 2. Gunakan autofill akun admin demo lalu masuk -> harus berhasil
    await fireEvent.press(
      screen.getByLabelText("Isi formulir dengan akun admin demo"),
    );
    await fireEvent.press(screen.getByLabelText("Masuk ke Portal Admin"));

    await waitFor(() => {
      expect(onLoginSuccess).toHaveBeenCalledTimes(1);
    });
    expect(onLoginSuccess.mock.calls[0][0].role).toBe("admin");
    expect(onLoginSuccess.mock.calls[0][0].nik).toBe(DEMO_ADMIN_ACCOUNT.nik);
  });

  it("AdminDashboardScreen menampilkan KPI ringkas dan memicu navigasi aksi cepat", async () => {
    const onOpenModerationQueue = jest.fn();
    const onOpenAlertsManager = jest.fn();
    const onOpenHotspotMap = jest.fn();
    const onSelectReportToModerate = jest.fn();
    const { reports, alerts } = useCivicStore.getState();

    await render(
      <ThemeProvider>
        <AdminDashboardScreen
          activeSession={ADMIN_SESSION}
          reports={reports}
          alerts={alerts}
          onOpenModerationQueue={onOpenModerationQueue}
          onOpenAlertsManager={onOpenAlertsManager}
          onOpenHotspotMap={onOpenHotspotMap}
          onSelectReportToModerate={onSelectReportToModerate}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText(DEMO_ADMIN_ACCOUNT.namaLengkap)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Buka antrean moderasi laporan"));
    expect(onOpenModerationQueue).toHaveBeenCalledTimes(1);

    await fireEvent.press(
      screen.getByLabelText("Kelola dan siarkan peringatan dini"),
    );
    expect(onOpenAlertsManager).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText("Buka peta hotspot laporan"));
    expect(onOpenHotspotMap).toHaveBeenCalledTimes(1);
  });

  it("AdminReportsScreen memfilter laporan dengan pencarian dan memicu callback moderasi", async () => {
    const reports = useCivicStore.getState().reports;
    const onSelectReportToModerate = jest.fn();

    await render(
      <ThemeProvider>
        <AdminReportsScreen
          reports={reports}
          getDistanceStr={() => "120 m"}
          onSelectReportToModerate={onSelectReportToModerate}
        />
      </ThemeProvider>,
    );

    await fireEvent.changeText(
      screen.getByLabelText("Cari laporan untuk dimoderasi"),
      "Genangan",
    );
    expect(screen.getByText(/Genangan air setinggi trotoar/i)).toBeTruthy();

    await fireEvent.press(
      screen.getByLabelText("Kelola laporan Genangan air setinggi trotoar"),
    );
    expect(onSelectReportToModerate).toHaveBeenCalledTimes(1);
    expect(onSelectReportToModerate.mock.calls[0][0].id).toBe(reports[1].id);
  });

  it("AdminReportModerationModal memperbarui status, catatan petugas, dan menyimpan perubahan", async () => {
    const reports = useCivicStore.getState().reports;
    const onSaveModeration = jest.fn();
    const onDeleteReport = jest.fn();
    const onClose = jest.fn();

    await render(
      <ThemeProvider>
        <AdminReportModerationModal
          visible={true}
          report={reports[1]}
          distance="120 m"
          onClose={onClose}
          onSaveModeration={onSaveModeration}
          onDeleteReport={onDeleteReport}
        />
      </ThemeProvider>,
    );

    await fireEvent.press(screen.getByText("Selesai"));
    await fireEvent.changeText(
      screen.getByLabelText("Catatan tindak lanjut petugas"),
      "Saluran sudah dibersihkan dan air surut.",
    );
    await fireEvent.press(
      screen.getByLabelText("Simpan perubahan moderasi laporan"),
    );

    expect(onSaveModeration).toHaveBeenCalledWith(reports[1].id, {
      status: "Selesai",
      severity: reports[1].severity,
      adminNote: "Saluran sudah dibersihkan dan air surut.",
    });
  });

  it("AdminAlertsScreen memvalidasi form dan menerbitkan peringatan dini bencana baru", async () => {
    const onPublishAlert = jest.fn();
    const onUpdateAlertLevel = jest.fn();
    const onDeleteAlert = jest.fn();
    const alerts = useCivicStore.getState().alerts;

    await render(
      <ThemeProvider>
        <AdminAlertsScreen
          alerts={alerts}
          onPublishAlert={onPublishAlert}
          onUpdateAlertLevel={onUpdateAlertLevel}
          onDeleteAlert={onDeleteAlert}
        />
      </ThemeProvider>,
    );

    // Buka modal siaran peringatan dini baru
    await fireEvent.press(
      screen.getByLabelText("Siarkan peringatan dini bencana baru"),
    );

    // Submit kosong -> validasi inline muncul
    await fireEvent.press(
      screen.getByLabelText("Terbitkan peringatan dini sekarang"),
    );
    expect(screen.getByText(/Judul peringatan minimal/i)).toBeTruthy();
    expect(onPublishAlert).not.toHaveBeenCalled();

    // Isi field lengkap
    await fireEvent.changeText(
      screen.getByLabelText("Judul peringatan dini"),
      "Siaga 1 Banjir Sungai Brantas",
    );
    await fireEvent.changeText(
      screen.getByLabelText("Lokasi terdampak peringatan"),
      "Kec. Klojen & Lowokwaru",
    );
    await fireEvent.changeText(
      screen.getByLabelText("Ringkasan situasi peringatan"),
      "Debit air meningkat cepat akibat hujan deras di hulu.",
    );
    await fireEvent.changeText(
      screen.getByLabelText("Langkah mitigasi mandiri warga"),
      "Segera evakuasi barang berharga ke tempat lebih tinggi.",
    );

    await fireEvent.press(
      screen.getByLabelText("Terbitkan peringatan dini sekarang"),
    );

    expect(onPublishAlert).toHaveBeenCalledTimes(1);
    expect(onPublishAlert.mock.calls[0][0].title).toBe(
      "Siaga 1 Banjir Sungai Brantas",
    );
    expect(onPublishAlert.mock.calls[0][0].location).toBe(
      "Kec. Klojen & Lowokwaru",
    );
  });
});
