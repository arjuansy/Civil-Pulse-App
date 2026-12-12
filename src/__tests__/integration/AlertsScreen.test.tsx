import React from "react";
import { Linking } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { AlertsScreen } from "../../screens/AlertsScreen";
import { ThemeProvider } from "../../design/ThemeContext";
import { DISASTER_ALERTS } from "../../domain/disasterAlerts";
import { useCivicStore } from "../../store/useCivicStore";

describe("Integration Test: AlertsScreen", () => {
  beforeEach(() => {
    useCivicStore.getState().resetStore();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("menampilkan daftar peringatan dini, memfilter level, dan mereset empty state", async () => {
    await render(
      <ThemeProvider>
        <AlertsScreen />
      </ThemeProvider>,
    );

    // Semua peringatan awal tampil
    expect(screen.getByText("Pusat Informasi & Peringatan Dini Bencana")).toBeTruthy();
    expect(screen.getByText(DISASTER_ALERTS[0].title)).toBeTruthy();

    // Filter ke level Kritis (tidak ada alert level Kritis di dataset contoh -> tampil empty state)
    await fireEvent.press(screen.getByLabelText("Filter peringatan level Kritis"));
    expect(screen.getByText("Tidak Ada Peringatan Level Kritis")).toBeTruthy();

    // Ketuk CTA reset untuk mengembalikan semua peringatan
    await fireEvent.press(screen.getByLabelText("Tampilkan semua peringatan bencana"));
    expect(screen.getByText(DISASTER_ALERTS[0].title)).toBeTruthy();
  });

  it("memanggil Linking.openURL('tel:112') saat tombol panggilan darurat 112 ditekan", async () => {
    const canOpenSpy = jest.spyOn(Linking, "canOpenURL").mockResolvedValue(true);
    const openUrlSpy = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined as never);

    await render(
      <ThemeProvider>
        <AlertsScreen />
      </ThemeProvider>,
    );

    await fireEvent.press(screen.getByLabelText("Telepon 112 Layanan Darurat Terpadu"));

    await waitFor(() => {
      expect(canOpenSpy).toHaveBeenCalledWith("tel:112");
      expect(openUrlSpy).toHaveBeenCalledWith("tel:112");
    });
  });
});
