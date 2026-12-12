import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { VaultProfileScreen } from "../../screens/VaultProfileScreen";
import { ThemeProvider } from "../../design/ThemeContext";
import { CivicUserSession } from "../../storage/secureStore";

describe("Integration Test: VaultProfileScreen", () => {
  const sampleSession: CivicUserSession = {
    nik: "3573011203990004",
    namaLengkap: "Budi Santoso",
    role: "warga",
    waktuLogin: "2026-12-10T08:00:00.000Z",
    token: "mock-session-token",
  };

  it("menampilkan label izin dinamis ('Aktifkan' vs 'Telah Aktif'), tema, dan memicu callback", async () => {
    const onLogout = jest.fn();
    const onOpenCamera = jest.fn();
    const onRequestPermission = jest.fn();
    const onOpenDeviceSettings = jest.fn();

    await render(
      <ThemeProvider>
        <VaultProfileScreen
          activeSession={sampleSession}
          onLogout={onLogout}
          initialDataError={null}
          onOpenCamera={onOpenCamera}
          permissionStatuses={{
            camera: "granted",
            location: "denied",
            storage: "undetermined",
          }}
          onRequestPermission={onRequestPermission}
          onOpenDeviceSettings={onOpenDeviceSettings}
        />
      </ThemeProvider>,
    );

    // Profil & NIK tersamarkan tampil
    expect(screen.getByText("Budi Santoso")).toBeTruthy();
    expect(screen.getByText("3573••••••••0004")).toBeTruthy();

    // Kamera granted -> label "Telah Aktif" dan disabled
    const cameraPermBtn = screen.getByLabelText("Izin kamera telah aktif");
    expect(cameraPermBtn.props.accessibilityState).toEqual({ disabled: true });

    // Lokasi denied -> label "Aktifkan" dan memicu requestJustInTime("location")
    const locationPermBtn = screen.getByLabelText("Aktifkan izin lokasi GPS");
    await fireEvent.press(locationPermBtn);
    expect(onRequestPermission).toHaveBeenCalledWith("location");

    // Ganti tema ke Gelap
    const darkThemeBtn = screen.getByLabelText("Tema Gelap");
    await fireEvent.press(darkThemeBtn);
    expect(darkThemeBtn.props.accessibilityState).toEqual({ checked: true });

    // Tombol pengaturan perangkat & logout
    await fireEvent.press(screen.getByLabelText("Buka pengaturan aplikasi di perangkat"));
    expect(onOpenDeviceSettings).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText("Keluar dari akun warga"));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
