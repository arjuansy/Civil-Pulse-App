interface BrowserFile {
  content: string;
  uri: string;
}

const SANDBOX_DIR_NAME = "civic_reports_sandbox";
const browserFiles = new Map<string, BrowserFile>();
const sandboxUri = `browser-memory://${SANDBOX_DIR_NAME}/`;

export function getSandboxDirectoryUri(): string {
  return "Memori sementara browser (hilang saat halaman dimuat ulang)";
}

export async function ensureSandboxDirectory(): Promise<string> {
  return sandboxUri;
}

export function getReportFileUri(fileName: string): string {
  return browserFiles.get(fileName)?.uri ?? `${sandboxUri}${encodeURIComponent(fileName)}`;
}

export async function saveReportFile(
  fileName: string,
  content: string,
): Promise<string> {
  const uri = fileName.endsWith(".svg")
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(content)}`
    : `${sandboxUri}${encodeURIComponent(fileName)}`;
  browserFiles.set(fileName, { content, uri });
  return uri;
}

export async function readReportFile(fileName: string): Promise<string> {
  const file = browserFiles.get(fileName);
  if (!file) {
    throw new Error(`Berkas "${fileName}" tidak ditemukan di penyimpanan sesi browser.`);
  }
  return file.content;
}

export async function listReportFiles(): Promise<string[]> {
  return Array.from(browserFiles.keys());
}

export async function deleteReportFile(fileName: string): Promise<boolean> {
  browserFiles.delete(fileName);
  return true;
}

export async function saveReportPhoto(
  sourceUri: string,
  customName?: string,
): Promise<{ fileName: string; localUri: string; size?: number }> {
  const fileName = customName ?? `foto_laporan_${Date.now()}.jpg`;
  browserFiles.set(fileName, { content: "", uri: sourceUri });
  return { fileName, localUri: sourceUri };
}

export async function createDummyReportPhoto(
  title: string = "Kerusakan Jalan",
): Promise<{ fileName: string; localUri: string }> {
  const timestamp = Date.now();
  const fileName = `dummy_foto_${timestamp}.svg`;
  const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
    <rect width="400" height="300" fill="#2d3748"/>
    <text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-size="20" font-family="sans-serif">CIVIC PULSE BUKTI FOTO</text>
    <text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" fill="#ef6b52" font-size="16" font-family="sans-serif">${title}</text>
  </svg>`;
  const localUri = await saveReportFile(fileName, svgContent);
  return { fileName, localUri };
}
