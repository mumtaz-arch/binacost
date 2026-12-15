"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useCashFlow } from "@/context/CashFlowContext";
import { formatIDR } from "@/lib/calculations";
import {
  downloadUniformExcelTemplate,
  ParsedExpenseRow,
  parseExpenseWorkbook,
} from "@/lib/excelTemplate";
import { COST_CATEGORIES, CostCategoryKey, ExpenseEntry } from "@/types/costcontrol";
import {
  parsePositiveIDR,
  useEscapeKey,
  validateDateISO,
  validateText,
} from "@/lib/validators";

export default function ExpensesPage() {
  const {
    state,
    activeMetrics,
    activeRoleGroup,
    permissions,
    addExpense,
    updateExpense,
    deleteExpense,
    bulkImportExpenses,
  } = useCashFlow();
  const project = activeMetrics?.project;

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseEntry | null>(null);

  // Import Excel state (Q2)
  const [showImportModal, setShowImportModal] = useState(false);
  const [parsedRows, setParsedRows] = useState<ParsedExpenseRow[]>([]);
  const [importFileName, setImportFileName] = useState("");
  const [importError, setImportError] = useState("");

  // Add/Edit Expense Form state
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<CostCategoryKey>("material_bangunan");
  const [description, setDescription] = useState("");
  const [vendor, setVendor] = useState("");
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState("");
  const [savingExpense, setSavingExpense] = useState(false);

  useEscapeKey(showAddModal, () => setShowAddModal(false));
  useEscapeKey(Boolean(deleteTarget), () => setDeleteTarget(null));
  useEscapeKey(showImportModal, () => setShowImportModal(false));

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

  const openAddModal = () => {
    setEditingExpense(null);
    setDate(new Date().toISOString().slice(0, 10));
    setCategory("material_bangunan");
    setDescription("");
    setVendor("");
    setAmount("");
    setFormError("");
    setShowAddModal(true);
  };

  const openEditModal = (exp: ExpenseEntry) => {
    setEditingExpense(exp);
    setDate(exp.date);
    setCategory(exp.category);
    setDescription(exp.description);
    setVendor(exp.vendor);
    setAmount(String(exp.amount));
    setFormError("");
    setShowAddModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingExpense) return;
    setFormError("");

    const vDate = validateDateISO(date, "Tanggal pengeluaran");
    if (!vDate.ok) return setFormError(vDate.error);
    const vDesc = validateText(description, "Uraian pengeluaran", 200);
    if (!vDesc.ok) return setFormError(vDesc.error);
    const vAmt = parsePositiveIDR(amount, "Nominal pengeluaran", 1000);
    if (!vAmt.ok) return setFormError(vAmt.error);

    const meta = COST_CATEGORIES.find((c) => c.key === category)!;
    setSavingExpense(true);
    try {
      if (editingExpense) {
        await updateExpense(editingExpense.id, {
          date: vDate.value,
          code: meta.excelCode,
          description: vDesc.value,
          category,
          amount: vAmt.value,
          vendor: vendor.trim().slice(0, 100) || "Kas Lapangan",
        });
      } else {
        await addExpense({
          projectId: project.id,
          date: vDate.value,
          code: meta.excelCode,
          description: vDesc.value,
          category,
          amount: vAmt.value,
          vendor: vendor.trim().slice(0, 100) || "Kas Lapangan",
          createdBy: activeRoleGroup.name,
        });
      }

      setShowAddModal(false);
      setEditingExpense(null);
    } finally {
      setSavingExpense(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteExpense(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleWorkbookUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError("");
    setImportFileName(file.name);
    try {
      const rows = await parseExpenseWorkbook(file);
      if (rows.length === 0) {
        setImportError("File tidak memiliki baris data pengeluaran (hanya header/kosong).");
        setParsedRows([]);
        return;
      }
      setParsedRows(rows);
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : "File tidak dapat dibaca. Pastikan formatnya .xlsx atau .csv sesuai template."
      );
      setParsedRows([]);
    }
  };

  const validImportRows = parsedRows.filter((r) => !r.error);
  const errorImportRows = parsedRows.filter((r) => Boolean(r.error));

  const handleCommitImport = async () => {
    if (validImportRows.length === 0) return;
    await bulkImportExpenses(
      validImportRows.map((r) => ({
        projectId: project.id,
        date: r.date,
        code: r.code,
        description: r.description,
        category: r.category,
        amount: r.amount,
        vendor: r.vendor,
        createdBy: "Import Excel",
      }))
    );
    setParsedRows([]);
    setImportFileName("");
    setShowImportModal(false);
  };

  const handleSimulateExcelImport = async () => {
    const today = new Date().toISOString().slice(0, 10);
    await bulkImportExpenses([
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132a23]">
            Buku Pengeluaran Harian
          </h1>
          <p className="text-sm text-[#52605b] mt-1">
            Setiap perubahan pengeluaran langsung menghitung ulang realisasi pos biaya dan saldo kas {project.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permissions.canImportExcel && (
            <button
              type="button"
              onClick={() => {
                setParsedRows([]);
                setImportFileName("");
                setImportError("");
                setShowImportModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#d6dbd4] px-3.5 py-2.5 text-sm font-semibold text-[#132a23] hover:bg-[#f6f7f5] min-h-[44px]"
            >
              <FileSpreadsheet className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
              Import Excel (.xlsx)
            </button>
          )}
          {permissions.canInputExpense && (
            <button
              type="button"
              onClick={openAddModal}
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
                  {permissions.canInputExpense && (
                    <th className="py-3 px-4 text-right">Aksi</th>
                  )}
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
                      {permissions.canInputExpense && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(exp)}
                              aria-label={`Edit pengeluaran ${exp.description}`}
                              className="p-1.5 rounded-lg text-[#52605b] hover:bg-[#eef0ec] hover:text-[#132a23]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(exp)}
                              aria-label={`Hapus pengeluaran ${exp.description}`}
                              className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / Edit Expense Modal */}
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
                {editingExpense ? "Edit Pengeluaran Harian" : "Catat Pengeluaran Harian"}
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
                  disabled={savingExpense}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0f766e] text-white hover:bg-[#0d625c] disabled:opacity-60"
                >
                  {savingExpense
                    ? "Menyimpan..."
                    : editingExpense
                    ? "Simpan Perubahan"
                    : "Simpan Pengeluaran"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-del-expense"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-sm w-full p-6 shadow-xl space-y-4">
            <h2 id="modal-del-expense" className="text-base font-bold text-[#132a23]">
              Hapus Pengeluaran Ini?
            </h2>
            <p className="text-xs text-[#52605b]">
              <span className="font-semibold text-[#132a23]">{deleteTarget.description}</span> (
              {formatIDR(deleteTarget.amount)}) akan dihapus. Total realisasi pos biaya dan saldo kas akan otomatis dihitung ulang.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[#52605b] hover:bg-[#f6f7f5]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Excel (.xlsx / .csv) Validated Modal (Q2) */}
      {showImportModal && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-import-excel"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-2xl w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 id="modal-import-excel" className="text-lg font-bold text-[#132a23]">
                Import Template Excel Seragam (.xlsx / .csv)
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

            <div className="rounded-lg bg-[#f6f7f5] border border-[#e4e7e2] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#52605b]">
                Gunakan template seragam dengan 8 kode pos biaya (<code className="font-semibold text-[#132a23]">UK-01..OH-02</code>) agar validasi otomatis tanpa salah kolom.
              </div>
              <button
                type="button"
                onClick={() => downloadUniformExcelTemplate(project.code)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#d6dbd4] px-3 py-2 text-xs font-semibold text-[#132a23] hover:bg-emerald-50 shrink-0"
              >
                <Download className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
                Download Template .xlsx
              </button>
            </div>

            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#cbd5e1] rounded-xl p-6 text-center hover:border-[#0f766e] hover:bg-[#f6f7f5] transition-colors">
              <Upload className="h-6 w-6 text-[#0f766e] mb-2" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#132a23]">
                {importFileName ? `File dipilih: ${importFileName}` : "Pilih File Excel (.xlsx) atau CSV"}
              </span>
              <span className="text-xs text-[#52605b] mt-0.5">
                Sistem akan memeriksa error setiap baris sebelum disimpan
              </span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,text/csv"
                onChange={handleWorkbookUpload}
                className="sr-only"
              />
            </label>

            {importError && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-800">
                {importError}
              </div>
            )}

            {/* Validation Preview Table */}
            {parsedRows.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                  <span className="text-emerald-700 inline-flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {validImportRows.length} baris valid siap disimpan
                  </span>
                  {errorImportRows.length > 0 && (
                    <span className="text-red-700 inline-flex items-center gap-1">
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      {errorImportRows.length} baris bermasalah (akan dilewati)
                    </span>
                  )}
                </div>

                <div className="max-h-56 overflow-y-auto rounded-lg border border-[#e4e7e2]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[#f9faf8] sticky top-0 border-b border-[#e4e7e2]">
                      <tr>
                        <th className="py-2 px-2.5">Baris</th>
                        <th className="py-2 px-2.5">Tanggal</th>
                        <th className="py-2 px-2.5">Pos</th>
                        <th className="py-2 px-2.5">Uraian</th>
                        <th className="py-2 px-2.5 text-right">Nominal</th>
                        <th className="py-2 px-2.5">Validasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef0ec]">
                      {parsedRows.map((row) => (
                        <tr
                          key={row.rowNumber}
                          className={row.error ? "bg-red-50/70" : "bg-white"}
                        >
                          <td className="py-2 px-2.5 tabular-nums">{row.rowNumber}</td>
                          <td className="py-2 px-2.5 tabular-nums whitespace-nowrap">{row.date}</td>
                          <td className="py-2 px-2.5 whitespace-nowrap">{row.code}</td>
                          <td className="py-2 px-2.5">{row.description}</td>
                          <td className="py-2 px-2.5 text-right tabular-nums">
                            {formatIDR(row.amount)}
                          </td>
                          <td className="py-2 px-2.5">
                            {row.error ? (
                              <span className="text-red-700 font-semibold">{row.error}</span>
                            ) : (
                              <span className="text-emerald-700 font-semibold">Valid</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-[#eef0ec] flex flex-col sm:flex-row justify-between gap-2">
              <button
                type="button"
                onClick={handleSimulateExcelImport}
                className="py-2 px-3.5 rounded-lg border border-[#d6dbd4] text-xs font-semibold text-[#132a23] hover:bg-[#f6f7f5]"
              >
                Simulasi Import 3 Baris Contoh
              </button>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="py-2 px-4 rounded-lg text-xs font-semibold text-[#52605b] hover:bg-[#f6f7f5]"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={validImportRows.length === 0}
                  onClick={handleCommitImport}
                  className="py-2 px-4 rounded-lg bg-[#0f766e] text-white text-xs font-semibold hover:bg-[#0d625c] disabled:opacity-50"
                >
                  Simpan {validImportRows.length} Baris Valid
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
