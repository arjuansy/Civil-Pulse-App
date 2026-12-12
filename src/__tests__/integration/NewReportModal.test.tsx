import React from "react";
import { Alert } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { NewReportModal } from "../../components/NewReportModal";
import { ThemeProvider } from "../../design/ThemeContext";
import * as reportFileManager from "../../storage/reportFileManager";

describe("Integration Test: NewReportModal", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("menampilkan pesan validasi inline ketika formulir dikirim dalam keadaan kosong", async () => {
    const onReportCreated = jest.fn();

    await render(
      <ThemeProvider>
        <NewReportModal
          visible={true}
          userCoords={{ latitude: -6.9175, longitude: 107.6191 }}
          onClose={jest.fn()}
          onOpenLiveCamera={jest.fn()}
          capturedPhotoUri={null}
          onClearPhoto={jest.fn()}
          onReportCreated={onReportCreated}
        />
      </ThemeProvider>,
    );

    await fireEvent.press(screen.getByLabelText("Kirim laporan kerusakan"));

    expect(screen.getByText("Judul laporan wajib diisi secara singkat.")).toBeTruthy();
    expect(screen.getByText("Deskripsi kondisi lapangan wajib diisi.")).toBeTruthy();
    expect(onReportCreated).not.toHaveBeenCalled();
  });

  it("menyimpan file laporan, memanggil onReportCreated, dan mereset foto saat input valid", async () => {
    const saveSpy = jest
      .spyOn(reportFileManager, "saveReportFile")
      .mockResolvedValue("file:///sandbox/laporan_test.json");
    jest.spyOn(Alert, "alert").mockImplementation(() => {});

    const onReportCreated = jest.fn();
    const onClearPhoto = jest.fn();
    const onClose = jest.fn();

    await render(
      <ThemeProvider>
        <NewReportModal
          visible={true}
          userCoords={{ latitude: -7.9211, longitude: 112.5993 }}
          onClose={onClose}
          onOpenLiveCamera={jest.fn()}
          capturedPhotoUri="file:///sandbox/foto_bukti.jpg"
          onClearPhoto={onClearPhoto}
          onReportCreated={onReportCreated}
        />
      </ThemeProvider>,
    );

    // Verifikasi pratinjau foto dapat ditekan untuk membuka lightbox
    await fireEvent.press(screen.getByLabelText("Lihat foto bukti dalam ukuran penuh"));
    expect(screen.getByLabelText("Tutup pratinjau foto")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Tutup pratinjau foto"));

    // Isi form laporan valid
    await fireEvent.changeText(
      screen.getByLabelText("Judul laporan singkat"),
      "Aspal amblas depan halte",
    );
    await fireEvent.changeText(
      screen.getByLabelText("Deskripsi kondisi lapangan"),
      "Kedalaman sekitar 20 cm dan membahayakan pengendara motor saat hujan.",
    );
    await fireEvent.press(screen.getByLabelText("Tingkat urgensi Tinggi (Darurat)"));
    await fireEvent.press(screen.getByLabelText("Kirim laporan kerusakan"));

    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledTimes(1);
      expect(onReportCreated).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Aspal amblas depan halte",
          severity: "Tinggi",
          latitude: -7.9211,
          longitude: 112.5993,
          photoUri: "file:///sandbox/foto_bukti.jpg",
        }),
      );
      expect(onClearPhoto).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
