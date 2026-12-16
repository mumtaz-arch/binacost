"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, Download, Pencil, Printer, SlidersHorizontal, Trash2, X } from "lucide-react";
import { useCashFlow } from "@/context/CashFlowContext";
import { formatIDR } from "@/lib/calculations";
import { CostCategoryKey } from "@/types/costcontrol";
import { StatusPill } from "@/components/StatusPill";
import { BinaCostLogo } from "@/components/BinaCostLogo";
import { exportCostControlExcel } from "@/lib/excelTemplate";
import { MAX_IDR_AMOUNT, parsePositiveIDR, useEscapeKey, validateText } from "@/lib/validators";

const GROUP_FILTERS = ["Semua", "Upah Kerja", "Konstruksi", "Overhead"] as const;

export default function CostControlPage() {
  const { activeMetrics, permissions, updateRapCategory, updateProject, deleteProject, showToast } =
    useCashFlow();

  const [groupFilter, setGroupFilter] = useState<(typeof GROUP_FILTERS)[number]>("Semua");
  const [editingKey, setEditingKey] = useState<CostCategoryKey | null>(null);
  const [editValue, setEditValue] = useState("");

  // Edit Project modal state (Q4)
  const [showEditProject, setShowEditProject] = useState(false);
  const [confirmFinanceChange, setConfirmFinanceChange] = useState(false);
  const [pName, setPName] = useState("");
  const [pClient, setPClient] = useState("");
  const [pLocation, setPLocation] = useState("");
  const [pSiteManager, setPSiteManager] = useState("");
  const [pSpk, setPSpk] = useState("");
  const [pPpn, setPPpn] = useState("");
  const [pPph, setPPph] = useState("");
  const [pThreshold, setPThreshold] = useState("");
  const [pStatus, setPStatus] = useState<"aktif" | "selesai">("aktif");
  const [editProjError, setEditProjError] = useState("");
  const [savingProj, setSavingProj] = useState(false);
  const [confirmDeleteProj, setConfirmDeleteProj] = useState(false);
  const [deletingProj, setDeletingProj] = useState(false);

  useEscapeKey(showEditProject, () => {
    setShowEditProject(false);
    setConfirmDeleteProj(false);
  });

  if (!activeMetrics) {
    return (
      <div className="rounded-xl bg-white border border-[#e4e7e2] p-8 text-center text-sm text-[#52605b]">
        Belum ada proyek aktif. Tambahkan proyek baru terlebih dahulu.
      </div>
    );
  }

  const { project } = activeMetrics;

  const filtered =
    groupFilter === "Semua"
      ? activeMetrics.categories
      : activeMetrics.categories.filter((c) => c.groupLabel === groupFilter);

  const startEdit = (key: CostCategoryKey, currentRap: number) => {
    setEditingKey(key);
    setEditValue(String(currentRap));
  };

  const saveEdit = (key: CostCategoryKey) => {
    const cleaned = editValue.trim();
    if (cleaned.includes("-")) {
      showToast("Target RAP tidak boleh bernilai negatif", "info");
      return;
    }
    const num = Math.round(Number(cleaned.replace(/[^0-9.]/g, "")));
    if (!Number.isFinite(num) || num < 0 || num > MAX_IDR_AMOUNT) {
      showToast("Target RAP harus antara Rp 0 sampai Rp 999 Miliar", "info");
      return;
    }
    updateRapCategory(project.id, key, num);
    setEditingKey(null);
  };

  const openEditProject = () => {
    setPName(project.name);
    setPClient(project.client);
    setPLocation(project.location);
    setPSiteManager(project.siteManager);
    setPSpk(String(project.spkValue));
    setPPpn(String(project.ppnRate));
    setPPph(String(project.pphRate));
    setPThreshold(String(project.alertThresholdPct));
    setPStatus(project.status);
    setConfirmFinanceChange(false);
    setShowEditProject(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProj) return;
    setEditProjError("");

    const vName = validateText(pName, "Nama proyek", 120);
    if (!vName.ok) return setEditProjError(vName.error);
    const vClient = validateText(pClient, "Nama klien", 100);
    if (!vClient.ok) return setEditProjError(vClient.error);
    const vSpk = parsePositiveIDR(pSpk, "Nilai SPK", 1_000_000);
    if (!vSpk.ok) return setEditProjError(vSpk.error);

    const nextPpn = Number(pPpn);
    const nextPph = Number(pPph);
    const nextThreshold = Number(pThreshold);

    if (!Number.isFinite(nextPpn) || nextPpn < 0 || nextPpn > 30) {
      return setEditProjError("Tarif PPN harus antara 0% sampai 30%.");
    }
    if (!Number.isFinite(nextPph) || nextPph < 0 || nextPph > 30) {
      return setEditProjError("Tarif PPH harus antara 0% sampai 30%.");
    }
    if (nextPpn + nextPph >= 50) {
      return setEditProjError("Total potongan PPN + PPH tidak wajar (harus di bawah 50%).");
    }
    if (!Number.isFinite(nextThreshold) || nextThreshold < 50 || nextThreshold > 100) {
      return setEditProjError("Ambang alert waspada harus antara 50% sampai 100%.");
    }

    const financeChanged =
      vSpk.value !== project.spkValue ||
      nextPpn !== project.ppnRate ||
      nextPph !== project.pphRate;

    if (financeChanged && !confirmFinanceChange) {
      setConfirmFinanceChange(true);
      return;
    }

    setSavingProj(true);
    try {
      await updateProject(project.id, {
        name: vName.value,
        client: vClient.value,
        location: pLocation.trim().slice(0, 100),
        siteManager: pSiteManager.trim().slice(0, 80),
        spkValue: vSpk.value,
        ppnRate: nextPpn,
        pphRate: nextPph,
        alertThresholdPct: nextThreshold,
        status: pStatus,
      });
      setConfirmFinanceChange(false);
      setShowEditProject(false);
    } finally {
      setSavingProj(false);
    }
  };

  const handleExportExcel = () => {
    exportCostControlExcel(activeMetrics, permissions.canViewMargin);
    showToast("Rekap 8 pos biaya berhasil diekspor ke Excel (.xlsx)");
  };

  const printDateStr = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-6 print:space-y-3">
      {/* Print-Only Formal Header (Q5) */}
      <div className="hidden print:block border-b-2 border-[#132a23] pb-2 mb-2">
        <div className="flex items-start justify-between">
          <div>
            <BinaCostLogo variant="full" theme="light" className="mb-1" />
            <div className="text-[10px] font-bold text-[#0f766e]">
              LAPORAN COST CONTROL 8 POS BIAYA | BINACOST
            </div>
            <h1 className="text-lg font-bold text-[#132a23]">
              {project.code} : {project.name}
            </h1>
            <div className="text-xs text-[#52605b] mt-0.5">
              Klien: {project.client} | Lokasi: {project.location} | Site Manager: {project.siteManager}
            </div>
          </div>
          <div className="text-right text-xs">
            <div className="font-semibold text-[#132a23]">Tanggal Cetak: {printDateStr}</div>
            <div className="mt-1">
              <StatusPill status={activeMetrics.status} compact />
            </div>
          </div>
        </div>
      </div>

      {/* Screen Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#132a23]">
              Cost Control 8 Pos Biaya (RAB vs RAP)
            </h1>
            {project.status === "selesai" && (
              <span className="rounded-md bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-800">
                Selesai
              </span>
            )}
          </div>
          <p className="text-sm text-[#52605b] mt-1">
            Struktur mengikuti lembar Cost Control Excel untuk {project.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permissions.canEditSpkRap && (
            <button
              type="button"
              onClick={openEditProject}
              className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#d6dbd4] px-3.5 py-2.5 text-sm font-semibold text-[#132a23] hover:bg-[#f6f7f5] min-h-[44px]"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
              Edit Proyek
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#132a23] px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-[#1d3f35] min-h-[44px]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak / PDF
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#d6dbd4] px-3.5 py-2.5 text-sm font-semibold text-[#132a23] hover:bg-[#f6f7f5] min-h-[44px]"
          >
            <Download className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
            Export Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* SPK / Pajak / Netto Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 print:grid-cols-5">
        {permissions.canViewMargin && (
          <>
            <div className="rounded-xl bg-white border border-[#e4e7e2] p-4 print:p-2.5">
              <div className="text-xs text-[#52605b]">Nilai SPK (RAB)</div>
              <div className="text-base font-bold tabular-nums mt-1 print:text-xs">
                {formatIDR(activeMetrics.spkValue)}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-[#e4e7e2] p-4 print:p-2.5">
              <div className="text-xs text-[#52605b]">
                PPN ({project.ppnRate}%) + PPH ({project.pphRate}%)
              </div>
              <div className="text-base font-bold tabular-nums mt-1 text-[#52605b] print:text-xs">
                {formatIDR(activeMetrics.ppnAmount + activeMetrics.pphAmount)}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-[#e4e7e2] p-4 print:p-2.5">
              <div className="text-xs text-[#52605b]">Nilai Netto</div>
              <div className="text-base font-bold tabular-nums mt-1 print:text-xs">
                {formatIDR(activeMetrics.nettoValue)}
              </div>
            </div>
          </>
        )}
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-4 print:p-2.5">
          <div className="text-xs text-[#52605b]">Total Target RAP</div>
          <div className="text-base font-bold tabular-nums mt-1 print:text-xs">
            {formatIDR(activeMetrics.totalRap)}
          </div>
        </div>
        {permissions.canViewMargin ? (
          <div className="rounded-xl bg-[#132a23] text-white p-4 col-span-2 lg:col-span-1 print:col-span-1 print:p-2.5">
            <div className="text-xs text-emerald-200">Margin Rencana</div>
            <div className="text-base font-bold tabular-nums mt-1 print:text-xs">
              {formatIDR(activeMetrics.marginRencana)}
            </div>
            <div className="text-[11px] text-emerald-300 tabular-nums">
              {activeMetrics.marginRencanaPct.toFixed(1)}% dari SPK
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-white border border-[#e4e7e2] p-4 print:p-2.5">
            <div className="text-xs text-[#52605b]">Total Realisasi</div>
            <div className="text-base font-bold tabular-nums mt-1 print:text-xs">
              {formatIDR(activeMetrics.totalRealisasi)}
            </div>
          </div>
        )}
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        {GROUP_FILTERS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroupFilter(g)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors min-h-[38px] ${
              groupFilter === g
                ? "bg-[#132a23] text-white"
                : "bg-white border border-[#d6dbd4] text-[#52605b] hover:bg-[#f6f7f5]"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {/* Main 8-Category Cost Control Table */}
      <section className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden print:rounded-none">
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full text-left border-collapse print:text-[11px]">
            <thead>
              <tr className="border-b border-[#e4e7e2] bg-[#f9faf8] text-[11px] font-semibold text-[#52605b]">
                <th className="py-3.5 px-4 print:py-2 print:px-2">Kode & Pos Biaya</th>
                <th className="py-3.5 px-4 print:py-2 print:px-2">Kelompok</th>
                <th className="py-3.5 px-4 text-right print:py-2 print:px-2">Target RAP</th>
                <th className="py-3.5 px-4 text-right print:py-2 print:px-2">
                  Budget Wajar ({activeMetrics.physicalPct}%)
                </th>
                <th className="py-3.5 px-4 text-right print:py-2 print:px-2">Realisasi</th>
                <th className="py-3.5 px-4 text-right print:py-2 print:px-2">Variance (Sisa RAP)</th>
                <th className="py-3.5 px-4 w-36 print:py-2 print:px-2 print:w-24">Serapan</th>
                <th className="py-3.5 px-4 print:py-2 print:px-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ec] text-sm print:text-[11px]">
              {filtered.map((c) => {
                const isEditing = editingKey === c.key;
                return (
                  <tr
                    key={c.key}
                    className={
                      c.status === "boncos"
                        ? "bg-red-50/40"
                        : c.status === "waspada"
                        ? "bg-amber-50/30"
                        : "hover:bg-[#f9faf8]"
                    }
                  >
                    <td className="py-3.5 px-4 print:py-1 print:px-2">
                      <div className="font-semibold text-[#132a23]">{c.label}</div>
                      <div className="text-xs text-[#52605b] print:text-[9px]">{c.excelCode}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#52605b] print:py-1 print:px-2">
                      {c.groupLabel}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums print:py-1 print:px-2">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1 print:hidden">
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            aria-label={`Edit Target RAP ${c.label}`}
                            className="w-32 rounded border border-[#0f766e] px-2 py-1 text-right text-xs font-semibold tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => saveEdit(c.key)}
                            aria-label="Simpan RAP"
                            className="p-1.5 rounded bg-[#0f766e] text-white"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            aria-label="Batal edit RAP"
                            className="p-1.5 rounded bg-[#eef0ec] text-[#52605b]"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-medium text-[#132a23]">{formatIDR(c.rap)}</span>
                          {permissions.canEditSpkRap && (
                            <button
                              type="button"
                              onClick={() => startEdit(c.key, c.rap)}
                              aria-label={`Ubah Target RAP ${c.label}`}
                              className="p-1 rounded text-[#52605b] hover:bg-[#eef0ec] hover:text-[#132a23] print:hidden"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-[#52605b] print:py-2 print:px-2">
                      {formatIDR(c.budgetWajar)}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-bold text-[#132a23] print:py-2 print:px-2">
                      {formatIDR(c.realisasi)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right tabular-nums font-semibold print:py-2 print:px-2 ${
                        c.variance < 0 ? "text-red-700" : "text-emerald-700"
                      }`}
                    >
                      {formatIDR(c.variance)}
                    </td>
                    <td className="py-3.5 px-4 print:py-2 print:px-2">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-[#eef0ec] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              c.status === "boncos"
                                ? "bg-red-600"
                                : c.status === "waspada"
                                ? "bg-amber-500"
                                : "bg-[#0f766e]"
                            }`}
                            style={{ width: `${Math.min(100, c.serapanPct)}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold tabular-nums w-11 text-right">
                          {c.serapanPct.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 print:py-2 print:px-2">
                      <StatusPill status={c.status} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#d6dbd4] bg-[#f9faf8] font-bold text-sm print:text-[11px]">
                <td className="py-3.5 px-4 print:py-2 print:px-2" colSpan={2}>
                  Total Keseluruhan ({filtered.length} Pos)
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums print:py-2 print:px-2">
                  {formatIDR(filtered.reduce((s, c) => s + c.rap, 0))}
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums text-[#52605b] print:py-2 print:px-2">
                  {formatIDR(filtered.reduce((s, c) => s + c.budgetWajar, 0))}
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums print:py-2 print:px-2">
                  {formatIDR(filtered.reduce((s, c) => s + c.realisasi, 0))}
                </td>
                <td
                  className={`py-3.5 px-4 text-right tabular-nums print:py-2 print:px-2 ${
                    filtered.reduce((s, c) => s + c.variance, 0) < 0
                      ? "text-red-700"
                      : "text-emerald-700"
                  }`}
                >
                  {formatIDR(filtered.reduce((s, c) => s + c.variance, 0))}
                </td>
                <td className="py-3.5 px-4 print:py-2 print:px-2" colSpan={2}>
                  <span className="text-xs font-semibold text-[#52605b]">
                    Ambang Alert: {project.alertThresholdPct}% RAP
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Modal Edit Proyek (Q4) */}
      {showEditProject && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-edit-project"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 id="modal-edit-project" className="text-lg font-bold text-[#132a23]">
                Edit Pengaturan Proyek
              </h2>
              <button
                type="button"
                onClick={() => setShowEditProject(false)}
                aria-label="Tutup dialog"
                className="p-2 rounded-lg text-[#52605b] hover:bg-[#f6f7f5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="space-y-4">
              <div>
                <label htmlFor="ep-name" className="block text-xs font-semibold mb-1">
                  Nama Proyek
                </label>
                <input
                  id="ep-name"
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ep-client" className="block text-xs font-semibold mb-1">
                    Klien / Owner
                  </label>
                  <input
                    id="ep-client"
                    type="text"
                    required
                    value={pClient}
                    onChange={(e) => setPClient(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ep-loc" className="block text-xs font-semibold mb-1">
                    Lokasi
                  </label>
                  <input
                    id="ep-loc"
                    type="text"
                    value={pLocation}
                    onChange={(e) => setPLocation(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ep-sm" className="block text-xs font-semibold mb-1">
                    Site Manager (PIC Lapangan)
                  </label>
                  <input
                    id="ep-sm"
                    type="text"
                    value={pSiteManager}
                    onChange={(e) => setPSiteManager(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ep-status" className="block text-xs font-semibold mb-1">
                    Status Proyek
                  </label>
                  <select
                    id="ep-status"
                    value={pStatus}
                    onChange={(e) => setPStatus(e.target.value as "aktif" | "selesai")}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                  >
                    <option value="aktif">Aktif Berjalan</option>
                    <option value="selesai">Selesai / Arsip</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-[#eef0ec]">
                <div className="text-xs font-bold text-[#132a23] mb-2">
                  Nilai Kontrak & Parameter Alert
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ep-spk" className="block text-xs font-semibold mb-1">
                      Nilai SPK / RAB (Rp)
                    </label>
                    <input
                      id="ep-spk"
                      type="number"
                      min={1000000}
                      required
                      value={pSpk}
                      onChange={(e) => {
                        setPSpk(e.target.value);
                        setConfirmFinanceChange(false);
                      }}
                      className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="ep-thresh" className="block text-xs font-semibold mb-1">
                      Ambang Alert Waspada (% RAP)
                    </label>
                    <input
                      id="ep-thresh"
                      type="number"
                      min={50}
                      max={100}
                      required
                      value={pThreshold}
                      onChange={(e) => setPThreshold(e.target.value)}
                      className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <label htmlFor="ep-ppn" className="block text-xs font-semibold mb-1">
                      PPN (%)
                    </label>
                    <input
                      id="ep-ppn"
                      type="number"
                      min={0}
                      max={30}
                      step="0.5"
                      value={pPpn}
                      onChange={(e) => {
                        setPPpn(e.target.value);
                        setConfirmFinanceChange(false);
                      }}
                      className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="ep-pph" className="block text-xs font-semibold mb-1">
                      PPH (%)
                    </label>
                    <input
                      id="ep-pph"
                      type="number"
                      min={0}
                      max={30}
                      step="0.5"
                      value={pPph}
                      onChange={(e) => {
                        setPPph(e.target.value);
                        setConfirmFinanceChange(false);
                      }}
                      className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {editProjError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {editProjError}
                </p>
              )}

              {confirmFinanceChange && (
                <div className="rounded-lg bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-bold">Konfirmasi Perubahan Nilai Kontrak / Pajak</div>
                    <p className="mt-0.5">
                      Mengubah SPK, PPN, atau PPH akan otomatis menghitung ulang Nilai Netto, Margin Rencana, dan Margin Aktual proyek. Klik tombol konfirmasi di bawah untuk menyimpan.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#eef0ec]">
                <div>
                  {!confirmDeleteProj ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteProj(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus Proyek
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deletingProj}
                        onClick={async () => {
                          setDeletingProj(true);
                          try {
                            await deleteProject(project.id);
                            setConfirmDeleteProj(false);
                            setShowEditProject(false);
                          } finally {
                            setDeletingProj(false);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {deletingProj ? "Menghapus..." : "Ya, Hapus Permanen"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteProj(false)}
                        className="px-2.5 py-2 rounded-lg text-xs font-semibold text-[#52605b] hover:bg-[#f6f7f5]"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditProject(false);
                      setConfirmDeleteProj(false);
                    }}
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-[#52605b]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingProj || deletingProj}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60 ${
                      confirmFinanceChange
                        ? "bg-amber-600 hover:bg-amber-700"
                        : "bg-[#0f766e] hover:bg-[#0d625c]"
                    }`}
                  >
                    {savingProj
                      ? "Menyimpan..."
                      : confirmFinanceChange
                      ? "Ya, Konfirmasi & Simpan"
                      : "Simpan Perubahan"}
                  </button>
                </div>
              </div>
              {confirmDeleteProj && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  Menghapus proyek ini akan menghapus seluruh pengeluaran, laporan progres, kas masuk, dan data subkon di proyek ini secara permanen.
                </p>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
