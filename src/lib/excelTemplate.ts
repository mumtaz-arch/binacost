import * as XLSX from "xlsx";
import { COST_CATEGORIES, CostCategoryKey } from "@/types/costcontrol";
import { ProjectMetrics } from "@/lib/calculations";
import { MAX_EXCEL_FILE_BYTES, MAX_EXCEL_ROWS, MAX_IDR_AMOUNT } from "@/lib/validators";

export interface ParsedExpenseRow {
  rowNumber: number;
  date: string;
  code: string;
  category: CostCategoryKey;
  categoryLabel: string;
  description: string;
  amount: number;
  vendor: string;
  error?: string;
}

export function downloadUniformExcelTemplate(projectCode: string) {
  const wb = XLSX.utils.book_new();

  const sampleRows = [
    ["Tanggal (YYYY-MM-DD)", "Uraian Pengeluaran", "Kode Pos Biaya", "Nominal (Rp)", "Vendor / Penerima"],
    ["2026-12-15", "Pembelian semen 50 sak & pasir 1 truk", "KN-01", 6850000, "TB Sinar Makmur"],
    ["2026-12-15", "Upah harian 4 pekerja bantu bongkar material", "UK-02", 1400000, "Tim Harian Lapangan"],
    ["2026-12-15", "Token listrik proyek & air bersih mingguan", "OH-02", 750000, "Kas Kecil Proyek"],
  ];

  const wsData = XLSX.utils.aoa_to_sheet(sampleRows);
  wsData["!cols"] = [
    { wch: 22 },
    { wch: 42 },
    { wch: 16 },
    { wch: 16 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, wsData, "PENGELUARAN");

  const refRows = [
    ["Kode Pos Biaya", "Kelompok", "Nama Pos Biaya (Sesuai Cost Control)"],
    ...COST_CATEGORIES.map((c) => [c.excelCode, c.groupLabel, c.label]),
  ];
  const wsRef = XLSX.utils.aoa_to_sheet(refRows);
  wsRef["!cols"] = [{ wch: 16 }, { wch: 16 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, wsRef, "KODE_POS_BIAYA");

  XLSX.writeFile(wb, `BinaCost_Template_Pengeluaran_${projectCode}.xlsx`);
}

export function exportCostControlExcel(metrics: ProjectMetrics, includeMargin: boolean) {
  const { project } = metrics;
  const wb = XLSX.utils.book_new();

  const summaryRows: (string | number)[][] = [
    ["LAPORAN COST CONTROL 8 POS BIAYA — BINACOST"],
    ["Kode Proyek", project.code, "", "Lokasi", project.location],
    ["Nama Proyek", project.name, "", "Site Manager", project.siteManager],
    ["Klien / Owner", project.client, "", "Progres Fisik", `${metrics.physicalPct}%`],
    ...(includeMargin
      ? [
          ["Nilai SPK (RAB)", metrics.spkValue, "", "Total Target RAP", metrics.totalRap],
          [
            `PPN (${project.ppnRate}%) + PPH (${project.pphRate}%)`,
            metrics.ppnAmount + metrics.pphAmount,
            "",
            "Margin Rencana",
            metrics.marginRencana,
          ],
          ["Nilai Netto", metrics.nettoValue, "", "Margin Aktual", metrics.marginAktual],
        ]
      : [["Total Target RAP", metrics.totalRap, "", "Total Realisasi", metrics.totalRealisasi]]),
    [],
    [
      "Kode",
      "Kelompok",
      "Pos Biaya",
      "Target RAP (Rp)",
      `Budget Wajar ${metrics.physicalPct}% (Rp)`,
      "Realisasi (Rp)",
      "Variance / Sisa RAP (Rp)",
      "Serapan (%)",
      "Status",
    ],
  ];

  const categoryRows = metrics.categories.map((c) => [
    c.excelCode,
    c.groupLabel,
    c.label,
    c.rap,
    c.budgetWajar,
    c.realisasi,
    c.variance,
    Number(c.serapanPct.toFixed(1)),
    c.status.toUpperCase(),
  ]);

  const totalRow = [
    "",
    "TOTAL",
    `${metrics.categories.length} Pos Biaya`,
    metrics.totalRap,
    metrics.budgetWajar,
    metrics.totalRealisasi,
    metrics.totalRap - metrics.totalRealisasi,
    Number(metrics.serapanRapPct.toFixed(1)),
    metrics.status.toUpperCase(),
  ];

  const allRows = [...summaryRows, ...categoryRows, totalRow];
  const ws = XLSX.utils.aoa_to_sheet(allRows);

  // Set clean column widths so nothing truncates in Excel
  ws["!cols"] = [
    { wch: 16 },
    { wch: 24 },
    { wch: 28 },
    { wch: 20 },
    { wch: 22 },
    { wch: 20 },
    { wch: 22 },
    { wch: 14 },
    { wch: 12 },
  ];

  // Apply Indonesian number formatting (#,##0) on currency cells
  const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
  const headerRowIdx = summaryRows.length - 1;
  for (let R = 0; R <= range.e.r; R++) {
    for (let C = 0; C <= range.e.c; C++) {
      const addr = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = ws[addr];
      if (!cell || typeof cell.v !== "number") continue;
      if (R > headerRowIdx && C === 7) {
        cell.z = '0.0"%"';
      } else {
        cell.z = "#,##0";
      }
    }
  }

  XLSX.utils.book_append_sheet(wb, ws, "COST CONTROL");
  XLSX.writeFile(wb, `BinaCost_CostControl_${project.code}.xlsx`);
}

function normalizeDateCell(raw: unknown): string {
  if (typeof raw === "number" && raw > 20000 && raw < 80000) {
    // Excel serial date
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed) {
      const m = String(parsed.m).padStart(2, "0");
      const d = String(parsed.d).padStart(2, "0");
      return `${parsed.y}-${m}-${d}`;
    }
  }
  const str = String(raw ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }
  return str;
}

function matchCategory(rawCodeOrName: string) {
  const norm = rawCodeOrName.trim().toLowerCase();
  return COST_CATEGORIES.find(
    (c) =>
      c.excelCode.toLowerCase() === norm ||
      c.label.toLowerCase() === norm ||
      c.shortLabel.toLowerCase() === norm ||
      c.key.toLowerCase() === norm
  );
}

export async function parseExpenseWorkbook(file: File): Promise<ParsedExpenseRow[]> {
  if (file.size > MAX_EXCEL_FILE_BYTES) {
    throw new Error("Ukuran file Excel terlalu besar (maksimal 5 MB).");
  }
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) return [];

  const ws = wb.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "" });
  if (rows.length <= 1) return [];
  if (rows.length - 1 > MAX_EXCEL_ROWS) {
    throw new Error(`Maksimal ${MAX_EXCEL_ROWS} baris per sekali import agar proses tetap cepat.`);
  }

  const results: ParsedExpenseRow[] = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!Array.isArray(r) || r.every((cell) => String(cell ?? "").trim() === "")) {
      continue;
    }

    const rowNumber = i + 1;
    const rawDate = normalizeDateCell(r[0]);
    const description = String(r[1] ?? "").trim();
    const rawCode = String(r[2] ?? "").trim();
    const rawAmount =
      typeof r[3] === "number"
        ? Math.round(r[3])
        : Number(String(r[3] ?? "").replace(/[^0-9-]/g, ""));
    const vendor = String(r[4] ?? "").trim() || "Kas Lapangan";

    const errors: string[] = [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      errors.push("Format tanggal harus YYYY-MM-DD");
    }
    if (!description) {
      errors.push("Uraian kosong");
    }
    const matchedCat = matchCategory(rawCode);
    if (!matchedCat) {
      errors.push(`Kode pos "${rawCode || "-"}" tidak dikenal (pakai UK-01..OH-02)`);
    }
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      errors.push("Nominal harus angka positif");
    } else if (rawAmount > MAX_IDR_AMOUNT) {
      errors.push("Nominal melebihi batas maksimum (Rp 999 Miliar)");
    }
    if (description.length > 200) {
      errors.push("Uraian maksimal 200 karakter");
    }

    results.push({
      rowNumber,
      date: rawDate || "-",
      code: matchedCat?.excelCode ?? (rawCode || "-"),
      category: matchedCat?.key ?? "material_bangunan",
      categoryLabel: matchedCat?.shortLabel ?? "Tidak valid",
      description: description || "-",
      amount: Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 0,
      vendor,
      error: errors.length > 0 ? errors.join("; ") : undefined,
    });
  }

  return results;
}
