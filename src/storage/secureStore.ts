import * as SecureStore from "./secureStoreAdapter";

/**
 * Kunci penyimpanan standar untuk data sensitif Civic Pulse.
 * Aturan SecureStore: Kunci hanya boleh mengandung alfanumerik, '.', '-', dan '_'.
 */
export const SECURE_KEYS = {
  AUTH_TOKEN: "civic_pulse_auth_token",
  USER_NIK: "civic_pulse_user_nik",
  USER_CREDENTIALS: "civic_pulse_credentials",
  USER_SESSION: "civic_pulse_session",
} as const;

export type SecureKeyType = (typeof SECURE_KEYS)[keyof typeof SECURE_KEYS] | string;

export interface CivicUserSession {
  nik: string;
  namaLengkap: string;
  token: string;
  role: "warga" | "petugas" | "admin";
  waktuLogin: string;
}

export interface StoredCivicCredential {
  nik: string;
  namaLengkap: string;
  passwordHash: string;
  role: "warga" | "petugas" | "admin";
  createdAt: string;
}

export const DEMO_ACCOUNT = {
  nik: "3273010101010001",
  namaLengkap: "Budi Santoso (Demo)",
  kataSandi: "123456",
  role: "warga" as const,
};

export const DEMO_ADMIN_ACCOUNT = {
  nik: "9900112233440001",
  namaLengkap: "Admin Command Center (BPBD)",
  kataSandi: "admin123",
  role: "admin" as const,
};

export const MIN_PASSWORD_LENGTH = 6;

export function isAdminRole(role?: CivicUserSession["role"] | null): boolean {
  return role === "admin" || role === "petugas";
}

/**
 * Menghasilkan hash deterministik sederhana dengan salt NIK agar kata sandi
 * tidak disimpan dalam bentuk teks polos di perangkat lokal (demo/offline).
 * Catatan produksi: verifikasi dan hashing (Argon2/bcrypt) harus dipindah ke backend.
 */
function hashPassword(nik: string, password: string): string {
  const input = `civic_pulse_v1:${nik}:${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `v1$${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

export async function saveSecure(
  key: SecureKeyType,
  value: string | object,
): Promise<boolean> {
  try {
    const stringValue = typeof value === "object" ? JSON.stringify(value) : value;
    await SecureStore.setItemAsync(key, stringValue);
    return true;
  } catch (error) {
    console.error(`[SecureStore] Gagal menyimpan data untuk kunci "${key}":`, error);
    return false;
  }
}

export async function getSecure<T = string>(
  key: SecureKeyType,
  parseJson: boolean = false,
): Promise<T | null> {
  try {
    const value = await SecureStore.getItemAsync(key);
    if (!value) {
      return null;
    }

    if (parseJson) {
      try {
        return JSON.parse(value) as T;
      } catch {
        return value as unknown as T;
      }
    }

    return value as unknown as T;
  } catch (error) {
    console.error(`[SecureStore] Gagal membaca data untuk kunci "${key}":`, error);
    return null;
  }
}

export async function deleteSecure(key: SecureKeyType): Promise<boolean> {
  try {
    await SecureStore.deleteItemAsync(key);
    return true;
  } catch (error) {
    console.error(`[SecureStore] Gagal menghapus data untuk kunci "${key}":`, error);
    return false;
  }
}

async function getOrSeedCredentials(): Promise<StoredCivicCredential[]> {
  const existing = await getSecure<StoredCivicCredential[]>(
    SECURE_KEYS.USER_CREDENTIALS,
    true,
  );
  const now = new Date().toISOString();

  const demoCitizenCred: StoredCivicCredential = {
    nik: DEMO_ACCOUNT.nik,
    namaLengkap: DEMO_ACCOUNT.namaLengkap,
    passwordHash: hashPassword(DEMO_ACCOUNT.nik, DEMO_ACCOUNT.kataSandi),
    role: DEMO_ACCOUNT.role,
    createdAt: now,
  };

  const demoAdminCred: StoredCivicCredential = {
    nik: DEMO_ADMIN_ACCOUNT.nik,
    namaLengkap: DEMO_ADMIN_ACCOUNT.namaLengkap,
    passwordHash: hashPassword(DEMO_ADMIN_ACCOUNT.nik, DEMO_ADMIN_ACCOUNT.kataSandi),
    role: DEMO_ADMIN_ACCOUNT.role,
    createdAt: now,
  };

  if (Array.isArray(existing) && existing.length > 0) {
    const nextCredentials = [...existing];
    let changed = false;

    if (!nextCredentials.some((item) => item.nik === DEMO_ACCOUNT.nik)) {
      nextCredentials.push(demoCitizenCred);
      changed = true;
    }
    if (!nextCredentials.some((item) => item.nik === DEMO_ADMIN_ACCOUNT.nik)) {
      nextCredentials.push(demoAdminCred);
      changed = true;
    }

    if (changed) {
      await saveSecure(SECURE_KEYS.USER_CREDENTIALS, nextCredentials);
    }
    return nextCredentials;
  }

  const seeded = [demoCitizenCred, demoAdminCred];
  await saveSecure(SECURE_KEYS.USER_CREDENTIALS, seeded);
  return seeded;
}

export async function registerUser(params: {
  namaLengkap: string;
  nik: string;
  kataSandi: string;
  konfirmasiKataSandi: string;
}): Promise<{ success: boolean; message: string }> {
  const cleanName = params.namaLengkap.trim();
  const cleanNik = params.nik.trim();

  if (cleanName.length < 3) {
    return {
      success: false,
      message: "Nama lengkap minimal 3 karakter.",
    };
  }

  if (cleanNik.length !== 16 || !/^\d+$/.test(cleanNik)) {
    return {
      success: false,
      message: "NIK harus berjumlah 16 digit angka.",
    };
  }

  if (!params.kataSandi || params.kataSandi.length < MIN_PASSWORD_LENGTH) {
    return {
      success: false,
      message: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`,
    };
  }

  if (params.kataSandi !== params.konfirmasiKataSandi) {
    return {
      success: false,
      message: "Konfirmasi kata sandi tidak cocok.",
    };
  }

  const credentials = await getOrSeedCredentials();
  const alreadyExists = credentials.some((item) => item.nik === cleanNik);
  if (alreadyExists) {
    return {
      success: false,
      message: "NIK sudah terdaftar. Silakan masuk menggunakan akun tersebut.",
    };
  }

  const newCredential: StoredCivicCredential = {
    nik: cleanNik,
    namaLengkap: cleanName,
    passwordHash: hashPassword(cleanNik, params.kataSandi),
    role: "warga",
    createdAt: new Date().toISOString(),
  };

  const saved = await saveSecure(SECURE_KEYS.USER_CREDENTIALS, [
    ...credentials,
    newCredential,
  ]);

  if (!saved) {
    return {
      success: false,
      message: "Gagal menyimpan akun baru ke perangkat.",
    };
  }

  return {
    success: true,
    message: "Registrasi berhasil! Akun tersimpan aman. Silakan masuk.",
  };
}

async function persistSessionIfNeeded(
  matched: StoredCivicCredential,
  rememberMe: boolean,
): Promise<{ success: boolean; message: string; session?: CivicUserSession }> {
  const token = `jwt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  const sessionData: CivicUserSession = {
    nik: matched.nik,
    namaLengkap: matched.namaLengkap,
    token,
    role: matched.role,
    waktuLogin: new Date().toISOString(),
  };

  if (rememberMe) {
    const savedToken = await saveSecure(SECURE_KEYS.AUTH_TOKEN, token);
    const savedNik = await saveSecure(SECURE_KEYS.USER_NIK, matched.nik);
    const savedSession = await saveSecure(SECURE_KEYS.USER_SESSION, sessionData);

    if (!savedToken || !savedNik || !savedSession) {
      return {
        success: false,
        message: "Gagal menyimpan sesi ke penyimpanan aman.",
      };
    }

    return {
      success: true,
      message: "Login berhasil. Sesi Anda tersimpan aman di perangkat.",
      session: sessionData,
    };
  }

  await deleteSecure(SECURE_KEYS.AUTH_TOKEN);
  await deleteSecure(SECURE_KEYS.USER_NIK);
  await deleteSecure(SECURE_KEYS.USER_SESSION);

  return {
    success: true,
    message: "Login berhasil (sesi sementara tanpa disimpan permanen).",
    session: sessionData,
  };
}

export async function loginUser(
  nik: string,
  kataSandi: string,
  rememberMe: boolean = true,
): Promise<{ success: boolean; message: string; session?: CivicUserSession }> {
  const cleanNik = nik.trim();
  if (cleanNik.length !== 16 || !/^\d+$/.test(cleanNik)) {
    return {
      success: false,
      message: "NIK harus berjumlah 16 digit angka.",
    };
  }

  if (!kataSandi || kataSandi.length < MIN_PASSWORD_LENGTH) {
    return {
      success: false,
      message: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`,
    };
  }

  const credentials = await getOrSeedCredentials();
  const matched = credentials.find((item) => item.nik === cleanNik);

  if (!matched || matched.passwordHash !== hashPassword(cleanNik, kataSandi)) {
    return {
      success: false,
      message: "NIK atau kata sandi tidak sesuai.",
    };
  }

  return persistSessionIfNeeded(matched, rememberMe);
}

export async function loginAdmin(
  adminId: string,
  kataSandi: string,
  rememberMe: boolean = true,
): Promise<{ success: boolean; message: string; session?: CivicUserSession }> {
  const cleanId = adminId.trim();
  if (cleanId.length !== 16 || !/^\d+$/.test(cleanId)) {
    return {
      success: false,
      message: "ID Admin / NIP harus berjumlah 16 digit angka.",
    };
  }

  if (!kataSandi || kataSandi.length < MIN_PASSWORD_LENGTH) {
    return {
      success: false,
      message: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`,
    };
  }

  const credentials = await getOrSeedCredentials();
  const matched = credentials.find((item) => item.nik === cleanId);

  if (!matched || matched.passwordHash !== hashPassword(cleanId, kataSandi)) {
    return {
      success: false,
      message: "ID Admin atau kata sandi tidak sesuai.",
    };
  }

  if (!isAdminRole(matched.role)) {
    return {
      success: false,
      message: "Akses ditolak. Akun ini tidak memiliki hak akses Admin atau Petugas.",
    };
  }

  return persistSessionIfNeeded(matched, rememberMe);
}

export async function logoutUser(): Promise<boolean> {
  const deletedToken = await deleteSecure(SECURE_KEYS.AUTH_TOKEN);
  const deletedNik = await deleteSecure(SECURE_KEYS.USER_NIK);
  const deletedSession = await deleteSecure(SECURE_KEYS.USER_SESSION);

  return deletedToken && deletedNik && deletedSession;
}

export async function getActiveSession(): Promise<CivicUserSession | null> {
  return await getSecure<CivicUserSession>(SECURE_KEYS.USER_SESSION, true);
}
