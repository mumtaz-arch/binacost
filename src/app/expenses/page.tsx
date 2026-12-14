"use client";

import React, { useMemo, useState } from "react";
import { FileSpreadsheet, Plus, Search, Upload, X } from "lucide-react";
import { useCashFlow } from "@/context/CashFlowContext";
import { formatIDR } from "@/lib/calculations";
import { COST_CATEGORIES, CostCategoryKey } from "@/types/costcontrol";

export default function ExpensesPage() {
  const { state, activeMetrics, activeRoleGroup, permissions, addExpense, bulkImportExpenses } =
    useCashFlow();
  const project = activeMetrics?.project;

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Add Expense Form state
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<CostCategoryKey>("material_bangunan");
  const [description, setDescription] = useState("");
  const [vendor, setVendor] = useState("");
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState("");

  const projectExpenses = useMemo(() => {
    if (!project) return [];
    return state.expenses
      .filter((e) => e.projectId === project.id)
      .filter((e) => (catFilter === "all" ? true : e.category === catFilter))
      .filter((e) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (
          e.description.toLowerCase().includes(q) ||
          e.vendor.toLowerCase().includes(q) ||
          e.code.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.expenses, project, catFilter, query]);

  if (!project) {
    return (
      <div className="rounded-xl bg-white border border-[#e4e7e2] p-8 text-center text-sm text-[#52605b]">
        Belum ada proyek aktif. Tambahkan proyek baru terlebih dahulu.
      </div>
    );
  }

  const filteredTotal = projectExpenses.reduce((sum, e) => sum + e.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount.replace(/[^0-9]/g, ""));
    if (!description.trim() || !numeric || numeric <= 0) {
      setFormError("Uraian pengeluaran dan nominal valid wajib diisi.");
      return;
    }

    const meta = COST_CATEGORIES.find((c) => c.key === category)!;
    addExpense({
      projectId: project.id,
      date,
      code: meta.excelCode,
      description: description.trim(),
      category,
      amount: numeric,
      vendor: vendor.trim() || "Kas Lapangan",
      createdBy: activeRoleGroup.name,
    });

    setDescription("");
    setVendor("");
    setAmount("");
    setFormError("");
    setShowAddModal(false);
  };

  const handleSimulateExcelImport = () => {
    const today = new Date().toISOString().slice(0, 10);
    bulkImportExpenses([
      {
        projectId: project.id,
        date: today,
        code: "KN-01",
        description: "[Import Excel] Semen Tiga Roda 50 sak & pasir bangka 1 truk",
        category: "material_bangunan",
        amount: 6_850_000,
        vendor: "TB Sinar Makmur",
        createdBy: "Import Excel",
      },
      {
        projectId: project.id,
        date: today,
        code: "UK-02",
        description: "[Import Excel] Upah harian 4 pekerja bantu bongkar material",
        category: "upah_harian",
        amount: 1_400_000,
        vendor: "Tim Harian Lapangan",
        createdBy: "Import Excel",
      },
      {
        projectId: project.id,
        date: today,
        code: "OH-02",
        description: "[Import Excel] Token listrik proyek & air bersih mingguan",
        category: "overhead_lain",
        amount: 750_000,
        vendor: "Kas Kecil Proyek",
        createdBy: "Import Excel",
      },
    ]);
    setShowImportModal(false);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed: Parameters<typeof bulkImportExpenses>[0] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim());
        if (cols.length < 4) continue;
        const [tgl, uraian, kode, nominalStr, vend] = cols;
        const val = Number(nominalStr.replace(/[^0-9]/g, ""));
        if (!uraian || !val) continue;
        const matched =
          COST_CATEGORIES.find(
            (c) => c.excelCode.toLowerCase() === kode.toLowerCase()
          ) ?? COST_CATEGORIES[4];
        parsed.push({
          projectId: project.id,
          date: tgl || new Date().toISOString().slice(0, 10),
          code: matched.excelCode,
          description: uraian,
          category: matched.key,
          amount: val,
          vendor: vend || "Import CSV",
          createdBy: "Import Excel",
        });
      }
      if (parsed.length > 0) {
        bulkImportExpenses(parsed);
        setShowImportModal(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132a23]">
            Buku Pengeluaran Harian
          </h1>
          <p className="text-sm text-[#52605b] mt-1">
            Setiap pengeluaran yang dicatat langsung memotong sisa RAP di pos biaya terkait untuk {project.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permissions.canImportExcel && (
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#d6dbd4] px-3.5 py-2.5 text-sm font-semibold text-[#132a23] hover:bg-[#f6f7f5] min-h-[44px]"
            >
              <FileSpreadsheet className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
              Import Template Excel
            </button>
          )}
          {permissions.canInputExpense && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d625c] min-h-[44px]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Catat Pengeluaran
            </button>
          )}
        </div>
      </div>

      {/* Filter & Total Strip */}
      <div className="rounded-xl bg-white border border-[#e4e7e2] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="h-4 w-4 text-[#52605b] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Cari uraian, vendor, atau kode..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-lg border border-[#d6dbd4] pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <select
            aria-label="Filter pos biaya"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-lg border border-[#d6dbd4] bg-[#f6f7f5] px-3 py-2 text-sm font-medium text-[#132a23]"
          >
            <option value="all">Semua 8 Pos Biaya</option>
            {COST_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.excelCode} : {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="text-right border-t md:border-t-0 pt-2 md:pt-0 border-[#eef0ec]">
          <div className="text-[11px] font-medium text-[#52605b]">
            Total Terfilter ({projectExpenses.length} transaksi)
          </div>
          <div className="text-base font-bold tabular-nums text-[#132a23]">
            {formatIDR(filteredTotal)}
          </div>
        </div>
      </div>

      {/* Expense Table */}
      <section className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden">
        {projectExpenses.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#132a23]">
              Belum ada pengeluaran yang cocok dengan filter ini.
            </p>
            <p className="text-xs text-[#52605b] mt-1">
              Catat pengeluaran harian baru atau impor dari template Excel.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e4e7e2] bg-[#f9faf8] text-[11px] font-semibold text-[#52605b]">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Pos Biaya</th>
                  <th className="py-3 px-4">Uraian Pengeluaran</th>
                  <th className="py-3 px-4">Vendor / Penerima</th>
                  <th className="py-3 px-4 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0ec] text-sm">
                {projectExpenses.map((exp) => {
                  const meta = COST_CATEGORIES.find((c) => c.key === exp.category);
                  return (
                    <tr key={exp.id} className="hover:bg-[#f9faf8]">
                      <td className="py-3 px-4 tabular-nums text-xs text-[#52605b] whitespace-nowrap">
                        {exp.date}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#f6f7f5] border border-[#e4e7e2] px-2 py-0.5 text-xs font-semibold text-[#132a23]">
                          {exp.code} | {meta?.shortLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-[#132a23]">{exp.description}</td>
                      <td className="py-3 px-4 text-xs text-[#52605b]">
                        <div>{exp.vendor}</div>
                        <div className="text-[11px]">Input: {exp.createdBy}</div>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-bold text-[#132a23] whitespace-nowrap">
                        {formatIDR(exp.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add Expense Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-add-expense"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 id="modal-add-expense" className="text-lg font-bold text-[#132a23]">
                Catat Pengeluaran Harian
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Tutup dialog"
                className="p-2 rounded-lg text-[#52605b] hover:bg-[#f6f7f5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exp-date" className="block text-xs font-semibold mb-1">
                    Tanggal
                  </label>
                  <input
                    id="exp-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="exp-amount" className="block text-xs font-semibold mb-1">
                    Nominal (Rp)
                  </label>
                  <input
                    id="exp-amount"
                    type="number"
                    min={1000}
                    required
                    placeholder="2500000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="exp-cat" className="block text-xs font-semibold mb-1">
                  Pos Biaya (8 Kategori Excel)
                </label>
                <select
                  id="exp-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CostCategoryKey)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                >
                  {COST_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.groupLabel} : {c.label} ({c.excelCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="exp-desc" className="block text-xs font-semibold mb-1">
                  Uraian Pengeluaran
                </label>
                <input
                  id="exp-desc"
                  type="text"
                  required
                  placeholder="Contoh: Pembelian besi D10 40 batang"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="exp-vendor" className="block text-xs font-semibold mb-1">
                  Toko / Mandor / Penerima
                </label>
                <input
                  id="exp-vendor"
                  type="text"
                  placeholder="TB Sinar Makmur / Mandor Slamet"
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-[#52605b] hover:bg-[#f6f7f5]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0f766e] text-white hover:bg-[#0d625c]"
                >
                  Simpan Pengeluaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import Excel Modal */}
      {showImportModal && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-import-excel"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="modal-import-excel" className="text-lg font-bold text-[#132a23]">
                Import Template Excel Seragam
              </h2>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                aria-label="Tutup dialog"
                className="p-2 rounded-lg text-[#52605b] hover:bg-[#f6f7f5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-[#52605b]">
              Unggah file CSV dengan kolom: <code className="font-semibold">Tanggal, Uraian, Kode (UK-01..OH-02), Nominal, Vendor</code>. Atau coba simulasi impor langsung 3 baris data contoh.
            </p>

            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#cbd5e1] rounded-xl p-6 text-center hover:border-[#0f766e] hover:bg-[#f6f7f5] transition-colors">
              <Upload className="h-6 w-6 text-[#0f766e] mb-2" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#132a23]">
                Pilih File CSV Template
              </span>
              <span className="text-xs text-[#52605b] mt-0.5">Format .csv (UTF-8)</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="sr-only"
              />
            </label>

            <div className="pt-2 border-t border-[#eef0ec] flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSimulateExcelImport}
                className="w-full py-2.5 px-4 rounded-lg bg-[#132a23] text-white text-sm font-semibold hover:bg-[#1d3f35]"
              >
                Simulasi Import 3 Baris Data Contoh
              </button>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="w-full py-2 px-4 rounded-lg text-xs font-semibold text-[#52605b] hover:bg-[#f6f7f5]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
