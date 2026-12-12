import { CivicReport, createDemoReports } from "../../domain/reports";
import { haversineDistanceMeters } from "../../geo/haversine";
import { isCivicReport } from "../../services/reportRealtime";

describe("Domain Utility: createDemoReports", () => {
  const center = { latitude: -7.9211, longitude: 112.5993 };

  it("menghasilkan 4 laporan demo di sekitar titik pusat yang diberikan", () => {
    const reports = createDemoReports(center);
    expect(reports).toHaveLength(4);

    for (const report of reports) {
      const distance = haversineDistanceMeters(center, report);
      expect(distance).toBeGreaterThan(200);
      expect(distance).toBeLessThan(600);
    }
  });

  it("mengembalikan salinan objek baru di setiap pemanggilan (immutability)", () => {
    const first = createDemoReports(center);
    const second = createDemoReports(center);

    expect(first).not.toBe(second);
    expect(first[0]).not.toBe(second[0]);
    expect(first[0]).toEqual(second[0]);
  });
});

describe("Realtime Validator: isCivicReport", () => {
  const validReport: CivicReport = {
    id: "lapor-101",
    title: "Jalan berlubang dekat simpang",
    category: "Jalan",
    severity: "Tinggi",
    description: "Lubang sedalam 20 cm membahayakan pengendara motor.",
    latitude: -6.9175,
    longitude: 107.6191,
    reportedAt: "Baru saja",
    status: "Menunggu Verifikasi",
  };

  it("menerima payload CivicReport yang valid", () => {
    expect(isCivicReport(validReport)).toBe(true);
    expect(
      isCivicReport({
        ...validReport,
        photoUri: "file:///sandbox/photo.jpg",
        reporterNik: "3273010101990001",
      }),
    ).toBe(true);
  });

  it("menolak payload null, primitif, atau field wajib yang tidak valid", () => {
    expect(isCivicReport(null)).toBe(false);
    expect(isCivicReport("invalid")).toBe(false);
    expect(isCivicReport({ ...validReport, id: "" })).toBe(false);
    expect(isCivicReport({ ...validReport, category: "Lainnya" })).toBe(false);
    expect(isCivicReport({ ...validReport, severity: "Kritis" })).toBe(false);
    expect(isCivicReport({ ...validReport, latitude: 120 })).toBe(false);
    expect(isCivicReport({ ...validReport, longitude: -200 })).toBe(false);
    expect(isCivicReport({ ...validReport, status: "Dihapus" })).toBe(false);
  });
});
