import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { BottomNavBar } from "../../components/BottomNavBar";
import { ThemeProvider } from "../../design/ThemeContext";

describe("Integration Test: BottomNavBar", () => {
  it("merender seluruh tab navigasi, tombol Lapor, dan memicu callback sesuai pilihan", async () => {
    const onSelectTab = jest.fn();
    const onOpenReportModal = jest.fn();

    await render(
      <ThemeProvider>
        <BottomNavBar
          activeTab="beranda"
          onSelectTab={onSelectTab}
          onOpenReportModal={onOpenReportModal}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText("Beranda")).toBeTruthy();
    expect(screen.getByText("Peta")).toBeTruthy();
    expect(screen.getByText("Lapor")).toBeTruthy();
    expect(screen.getByText("Siaga")).toBeTruthy();
    expect(screen.getByText("Akun")).toBeTruthy();

    // Verifikasi accessibilityState tab aktif
    expect(screen.getByLabelText("Menu Beranda").props.accessibilityState).toEqual({
      selected: true,
    });
    expect(screen.getByLabelText("Menu Peta Komunitas").props.accessibilityState).toEqual({
      selected: false,
    });

    // Berpindah tab & menekan tombol Lapor Baru
    await fireEvent.press(screen.getByLabelText("Menu Peta Komunitas"));
    expect(onSelectTab).toHaveBeenCalledWith("peta");

    await fireEvent.press(screen.getByLabelText("Menu Siaga Bencana"));
    expect(onSelectTab).toHaveBeenCalledWith("siaga");

    await fireEvent.press(screen.getByLabelText("Menu Akun Warga"));
    expect(onSelectTab).toHaveBeenCalledWith("vault");

    await fireEvent.press(screen.getByLabelText("Buat Laporan Baru"));
    expect(onOpenReportModal).toHaveBeenCalledTimes(1);
  });
});
