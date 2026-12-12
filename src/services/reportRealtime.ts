import { Subject } from "rxjs";
import { CivicReport } from "../domain/reports";

export const realtimeReports$ = new Subject<CivicReport>();

const CATEGORIES = ["Jalan", "Banjir", "Fasilitas"];
const SEVERITIES = ["Tinggi", "Sedang", "Rendah"];
const STATUSES = ["Menunggu Verifikasi", "Sedang Ditangani", "Selesai"];

export function isCivicReport(value: unknown): value is CivicReport {
  if (typeof value !== "object" || value === null) return false;
  const report = value as Record<string, unknown>;

  return (
    typeof report.id === "string" &&
    report.id.trim().length > 0 &&
    typeof report.title === "string" &&
    report.title.trim().length > 0 &&
    typeof report.description === "string" &&
    typeof report.latitude === "number" &&
    Number.isFinite(report.latitude) &&
    report.latitude >= -90 &&
    report.latitude <= 90 &&
    typeof report.longitude === "number" &&
    Number.isFinite(report.longitude) &&
    report.longitude >= -180 &&
    report.longitude <= 180 &&
    typeof report.reportedAt === "string" &&
    CATEGORIES.includes(String(report.category)) &&
    SEVERITIES.includes(String(report.severity)) &&
    (report.status === undefined || STATUSES.includes(String(report.status)))
  );
}
