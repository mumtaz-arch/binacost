"use client";

import React, { useState } from "react";
import { Check, Download, Pencil, X } from "lucide-react";
import { useCashFlow } from "@/context/CashFlowContext";
import { formatIDR } from "@/lib/calculations";
import { CostCategoryKey } from "@/types/costcontrol";
import { StatusPill } from "@/components/StatusPill";

const GROUP_FILTERS = ["Semua", "Upah Kerja", "Konstruksi", "Overhead"] as const;

export default function CostControlPage() {
  const { activeMetrics, permissions, updateRapCategory, showToast } = useCashFlow();

  const [groupFilter, setGroupFilter] = useState<(typeof GROUP_FILTERS)[number]>("Semua");
  const [editingKey, setEditingKey] = useState<CostCategoryKey | null>(null);
  const [editValue, setEditValue] = useState("");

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
    const num = Number(editValue.replace(/[^0-9]/g, ""));
    if (!Number.isNaN(num) && num >= 0) {
      updateRapCategory(project.id, key, num);
    }
    setEditingKey(null);
  };

  const handleExportCsv = () => {
    const header = [
      "Kode",
      "Kelompok",
      "Pos Biaya",
      "Target RAP",
      "Budget Wajar",
      "Realisasi",
      "Variance (RAP - Realisasi)",
      "Serapan (%)",
      "Status",
    ];
    const rows = activeMetrics.categories.map((c) => [
      c.excelCode,
      c.groupLabel,
      c.label,
      c.rap,
      c.budgetWajar,
      c.realisasi,
      c.variance,
      c.serapanPct.toFixed(1),
      c.status.toUpperCase(),
    ]);
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cost-control-${project.code.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Rekap 8 pos biaya berhasil diekspor ke CSV");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132a23]">
            Cost Control 8 Pos Biaya (RAB vs RAP)
          </h1>
          <p className="text-sm text-[#52605b] mt-1">
            Struktur mengikuti lembar Cost Control Excel untuk {project.name}. Klik ikon pensil untuk menyesuaikan target RAP.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#d6dbd4] px-4 py-2.5 text-sm font-semibold text-[#132a23] hover:bg-[#f6f7f5] min-h-[44px] self-start sm:self-auto"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {/* SPK / Pajak / Netto Summary Strip (matches Excel top block) */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
          <div className="text-xs text-[#52605b]">Nilai SPK (RAB)</div>
          <div className="text-base font-bold tabular-nums mt-1">{formatIDR(activeMetrics.spkValue)}</div>
        </div>
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
          <div className="text-xs text-[#52605b]">
            PPN ({project.ppnRate}%) + PPH ({project.pphRate}%)
          </div>
          <div className="text-base font-bold tabular-nums mt-1 text-[#52605b]">
            {formatIDR(activeMetrics.ppnAmount + activeMetrics.pphAmount)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
          <div className="text-xs text-[#52605b]">Nilai Netto</div>
          <div className="text-base font-bold tabular-nums mt-1">{formatIDR(activeMetrics.nettoValue)}</div>
        </div>
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
          <div className="text-xs text-[#52605b]">Total Target RAP</div>
          <div className="text-base font-bold tabular-nums mt-1">{formatIDR(activeMetrics.totalRap)}</div>
        </div>
        <div className="rounded-xl bg-[#132a23] text-white p-4 col-span-2 lg:col-span-1">
          <div className="text-xs text-emerald-200">Margin Rencana</div>
          <div className="text-base font-bold tabular-nums mt-1">
            {formatIDR(activeMetrics.marginRencana)}
          </div>
          <div className="text-[11px] text-emerald-300 tabular-nums">
            {activeMetrics.marginRencanaPct.toFixed(1)}% dari SPK
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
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
      <section className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e4e7e2] bg-[#f9faf8] text-[11px] font-semibold text-[#52605b]">
                <th className="py-3.5 px-4">Kode & Pos Biaya</th>
                <th className="py-3.5 px-4">Kelompok</th>
                <th className="py-3.5 px-4 text-right">Target RAP</th>
                <th className="py-3.5 px-4 text-right">
                  Budget Wajar ({activeMetrics.physicalPct}%)
                </th>
                <th className="py-3.5 px-4 text-right">Realisasi</th>
                <th className="py-3.5 px-4 text-right">Variance (Sisa RAP)</th>
                <th className="py-3.5 px-4 w-36">Serapan</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ec] text-sm">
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
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#132a23]">{c.label}</div>
                      <div className="text-xs text-[#52605b]">{c.excelCode}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#52605b]">
                      {c.groupLabel}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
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
                              className="p-1 rounded text-[#52605b] hover:bg-[#eef0ec] hover:text-[#132a23]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-[#52605b]">
                      {formatIDR(c.budgetWajar)}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-bold text-[#132a23]">
                      {formatIDR(c.realisasi)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right tabular-nums font-semibold ${
                        c.variance < 0 ? "text-red-700" : "text-emerald-700"
                      }`}
                    >
                      {formatIDR(c.variance)}
                    </td>
                    <td className="py-3.5 px-4">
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
                    <td className="py-3.5 px-4">
                      <StatusPill status={c.status} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#d6dbd4] bg-[#f9faf8] font-bold text-sm">
                <td className="py-3.5 px-4" colSpan={2}>
                  Total Keseluruhan ({filtered.length} Pos)
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums">
                  {formatIDR(filtered.reduce((s, c) => s + c.rap, 0))}
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums text-[#52605b]">
                  {formatIDR(filtered.reduce((s, c) => s + c.budgetWajar, 0))}
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums">
                  {formatIDR(filtered.reduce((s, c) => s + c.realisasi, 0))}
                </td>
                <td
                  className={`py-3.5 px-4 text-right tabular-nums ${
                    filtered.reduce((s, c) => s + c.variance, 0) < 0
                      ? "text-red-700"
                      : "text-emerald-700"
                  }`}
                >
                  {formatIDR(filtered.reduce((s, c) => s + c.variance, 0))}
                </td>
                <td className="py-3.5 px-4" colSpan={2}>
                  <span className="text-xs font-semibold text-[#52605b]">
                    Ambang Alert: {project.alertThresholdPct}% RAP
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
