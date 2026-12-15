import { useEffect } from "react";

export const MAX_IDR_AMOUNT = 999_000_000_000; // Rp 999 Miliar (safe for JS & Postgres bigint)
export const MAX_EXCEL_ROWS = 500;
export const MAX_EXCEL_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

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
  required = true
): { ok: true; value: string } | { ok: false; error: string } {
  const value = raw.trim();
  if (required && !value) {
    return { ok: false, error: `${label} wajib diisi.` };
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
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.length > 150) {
    return { ok: false, error: "Format alamat email tidak valid." };
  }
  return { ok: true, value };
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
