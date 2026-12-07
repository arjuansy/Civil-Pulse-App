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
    typeof report.title === "string" &&
    typeof report.description === "string" &&
    typeof report.latitude === "number" &&
    Number.isFinite(report.latitude) &&
    typeof report.longitude === "number" &&
    Number.isFinite(report.longitude) &&
    typeof report.reportedAt === "string" &&
    CATEGORIES.includes(String(report.category)) &&
    SEVERITIES.includes(String(report.severity)) &&
    (report.status === undefined || STATUSES.includes(String(report.status)))
  );
}
