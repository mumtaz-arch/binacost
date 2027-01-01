import { useEffect } from "react";

export const MAX_IDR_AMOUNT = 999_000_000_000; // Rp 999 Miliar (safe for JS & Postgres bigint)
export const MAX_EXCEL_ROWS = 500;
export const MAX_EXCEL_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const STRICT_EMAIL_REGEX =
  /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  "gamil.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.con": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahoo.co": "yahoo.co.id",
  "outlok.com": "outlook.com",
  "hotmial.com": "hotmail.com",
};

export function parsePositiveIDR(
  raw: string | number,
  label: string,
  min = 1
): { ok: true; value: number } | { ok: false; error: string } {
  const cleaned = String(raw ?? "").trim();
  if (!cleaned) {
    return { ok: false, error: `${label} wajib diisi.` };
  }
  if (cleaned.includes("-")) {
    return { ok: false, error: `${label} tidak boleh bernilai negatif.` };
  }
  const num = Math.round(Number(cleaned.replace(/[^0-9.]/g, "")));
  if (!Number.isFinite(num) || Number.isNaN(num)) {
    return { ok: false, error: `${label} harus berupa angka yang valid.` };
  }
  if (num < min) {
    return {
      ok: false,
      error: `${label} minimal Rp ${new Intl.NumberFormat("id-ID").format(min)}.`,
    };
  }
  if (num > MAX_IDR_AMOUNT) {
    return { ok: false, error: `${label} melebihi batas maksimum sistem (Rp 999 Miliar).` };
  }
  return { ok: true, value: num };
}

export function validateText(
  raw: string,
  label: string,
  maxLen = 120,
  required = true,
  minLen = 1,
  example?: string
): { ok: true; value: string } | { ok: false; error: string } {
  const value = raw.trim();
  const suffix = example ? ` Contoh: ${example}` : "";
  if (required && !value) {
    return { ok: false, error: `${label} wajib diisi.${suffix}` };
  }
  if (value && value.length < minLen) {
    return {
      ok: false,
      error: `${label} minimal ${minLen} karakter.${suffix}`,
    };
  }
  if (value.length > maxLen) {
    return { ok: false, error: `${label} maksimal ${maxLen} karakter.` };
  }
  return { ok: true, value };
}

export function validateDateISO(
  raw: string,
  label = "Tanggal"
): { ok: true; value: string } | { ok: false; error: string } {
  const value = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { ok: false, error: `${label} tidak valid (gunakan format YYYY-MM-DD).` };
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false, error: `${label} bukan tanggal kalender yang valid.` };
  }
  return { ok: true, value };
}

export function validateEmail(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const value = raw.trim().toLowerCase();
  if (!value) {
    return {
      ok: false,
      error: "Email wajib diisi. Contoh: nama@gmail.com atau nama@perusahaan.co.id",
    };
  }
  if (/\s/.test(value)) {
    return { ok: false, error: "Email tidak boleh mengandung spasi." };
  }
  if (value.length > 150) {
    return { ok: false, error: "Email maksimal 150 karakter." };
  }
  const atParts = value.split("@");
  if (atParts.length !== 2 || !atParts[0]) {
    return {
      ok: false,
      error: "Email harus memakai tanda @ (contoh: nama@gmail.com).",
    };
  }
  const [localPart, domainPart] = atParts;
  if (localPart.startsWith(".") || localPart.endsWith(".") || localPart.includes("..")) {
    return {
      ok: false,
      error: "Bagian sebelum @ tidak valid (jangan diawali/diakhiri titik). Contoh: budi.santoso@gmail.com",
    };
  }
  if (!domainPart || !domainPart.includes(".")) {
    return {
      ok: false,
      error: "Domain email belum lengkap — wajib pakai akhiran seperti .com atau .co.id (contoh: nama@gmail.com).",
    };
  }
  const typoFix = COMMON_DOMAIN_TYPOS[domainPart];
  if (typoFix) {
    return {
      ok: false,
      error: `Domain "${domainPart}" sepertinya salah ketik. Maksud Anda "${localPart}@${typoFix}"?`,
    };
  }
  if (!STRICT_EMAIL_REGEX.test(value)) {
    return {
      ok: false,
      error: "Format email belum valid. Gunakan format benar seperti nama@gmail.com atau nama@perusahaan.id",
    };
  }
  return { ok: true, value };
}

export function validatePassword(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  if (!raw) {
    return { ok: false, error: "Kata sandi wajib diisi (minimal 6 karakter)." };
  }
  if (!raw.trim()) {
    return { ok: false, error: "Kata sandi tidak boleh hanya berisi spasi." };
  }
  if (raw.length < 6) {
    return {
      ok: false,
      error: `Kata sandi minimal 6 karakter (saat ini ${raw.length}/6 karakter).`,
    };
  }
  if (raw.length > 72) {
    return { ok: false, error: "Kata sandi maksimal 72 karakter." };
  }
  return { ok: true, value: raw };
}

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah. Periksa kembali lalu coba lagi.";
  }
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return "Email ini sudah terdaftar. Silakan pindah ke tab Masuk Akun.";
  }
  if (lower.includes("invalid email") || lower.includes("unable to validate email")) {
    return "Format alamat email tidak valid. Gunakan email aktif seperti nama@gmail.com.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Terlalu banyak percobaan dalam waktu singkat. Tunggu 1 menit lalu coba lagi.";
  }
  if (lower.includes("unsupported provider") || lower.includes("provider is not enabled")) {
    return "Login Google sedang dalam aktivasi. Untuk sementara silakan gunakan Email Kerja di bawah.";
  }
  if (lower.includes("password")) {
    return "Kata sandi belum memenuhi syarat (minimal 6 karakter).";
  }
  return message;
}

export function useEscapeKey(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [active, onClose]);
}
