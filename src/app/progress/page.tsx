"use client";

import React, { useMemo, useState } from "react";
import { Camera, CheckCircle2, HardHat } from "lucide-react";
import { useCashFlow } from "@/context/CashFlowContext";
import { formatIDR } from "@/lib/calculations";

export default function ProgressPage() {
  const { state, activeMetrics, permissions, addProgressReport } = useCashFlow();
  const project = activeMetrics?.project;

  const history = useMemo(
    () =>
      project
        ? state.progressReports
            .filter((r) => r.projectId === project.id)
            .sort((a, b) => b.weekNumber - a.weekNumber)
        : [],
    [state.progressReports, project]
  );

  const nextWeek = (history[0]?.weekNumber ?? 0) + 1;
  const currentPct = activeMetrics?.physicalPct ?? 0;

  const [physicalPct, setPhysicalPct] = useState<number>(Math.min(100, currentPct + 4));
  const [notes, setNotes] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  if (!activeMetrics || !project) {
    return (
      <div className="rounded-xl bg-white border border-[#e4e7e2] p-8 text-center text-sm text-[#52605b]">
        Belum ada proyek aktif. Tambahkan proyek baru terlebih dahulu.
      </div>
    );
  }

  const previewBudgetWajar = Math.round((physicalPct / 100) * activeMetrics.totalRap);
  const previewPrestasi = Math.round((physicalPct / 100) * activeMetrics.spkValue);
  const willTriggerOverrun = activeMetrics.totalRealisasi > previewBudgetWajar;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) return;
    addProgressReport({
      projectId: project.id,
      weekNumber: nextWeek,
      date,
      reportedBy: project.siteManager,
      physicalPct: Math.min(100, Math.max(0, physicalPct)),
      notes: notes.trim(),
      photoLabel: photoName || `foto-progres-minggu-${nextWeek}.jpg`,
    });
    setNotes("");
    setPhotoName("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#132a23]">
          Update Progres Fisik Mingguan
        </h1>
        <p className="text-sm text-[#52605b] mt-1">
          Dirancang ringan untuk input Site Manager ({project.siteManager}) dari HP. Progres fisik otomatis menghitung ulang budget wajar dan indikasi boncos dini.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mobile-friendly Site Manager Input Form */}
        <section className="lg:col-span-5 rounded-xl bg-white border border-[#e4e7e2] p-5 sm:p-6">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#eef0ec]">
            <div className="h-9 w-9 rounded-lg bg-[#0f766e]/10 text-[#0f766e] flex items-center justify-center">
              <HardHat className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#132a23]">
                Laporan Minggu ke-{nextWeek}
              </h2>
              <p className="text-xs text-[#52605b]">
                Progres terakhir: {currentPct}%
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 pt-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="progress-slider" className="text-xs font-semibold text-[#132a23]">
                  Total Progres Fisik Kumulatif (%)
                </label>
                <span className="text-lg font-bold tabular-nums text-[#0f766e]">
                  {physicalPct}%
                </span>
              </div>
              <input
                id="progress-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={physicalPct}
                onChange={(e) => setPhysicalPct(Number(e.target.value))}
                className="w-full accent-[#0f766e] h-2"
              />
              <div className="flex justify-between text-[11px] text-[#52605b] mt-1 tabular-nums">
                <span>0%</span>
                <span>Sebelumnya: {currentPct}%</span>
                <span>100%</span>
              </div>
            </div>

            {/* Live Impact Preview */}
            <div
              className={`rounded-lg border p-3.5 text-xs space-y-1.5 ${
                willTriggerOverrun
                  ? "bg-amber-50 border-amber-200 text-amber-950"
                  : "bg-emerald-50 border-emerald-200 text-emerald-950"
              }`}
            >
              <div className="font-bold">Simulasi Dampak ke Cost Control:</div>
              <div className="flex justify-between tabular-nums">
                <span>Nilai Prestasi ({physicalPct}% x SPK)</span>
                <span className="font-semibold">{formatIDR(previewPrestasi)}</span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span>Budget Wajar ({physicalPct}% x RAP)</span>
                <span className="font-semibold">{formatIDR(previewBudgetWajar)}</span>
              </div>
              <div className="pt-1 border-t border-black/10 font-semibold">
                {willTriggerOverrun
                  ? "Status: Realisasi masih di atas budget wajar (Waspada Boncos Dini)"
                  : "Status: Realisasi berada di bawah budget wajar (Aman)"}
              </div>
            </div>

            <div>
              <label htmlFor="prg-date" className="block text-xs font-semibold mb-1">
                Tanggal Laporan
              </label>
              <input
                id="prg-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prg-notes" className="block text-xs font-semibold mb-1">
                Catatan Pekerjaan Lapangan
              </label>
              <textarea
                id="prg-notes"
                rows={3}
                required
                placeholder="Contoh: Pemasangan rangka atap selesai 100%, mulai pasang genteng dan acian dinding luar."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="flex items-center gap-2.5 rounded-lg border border-dashed border-[#cbd5e1] px-3.5 py-3 text-xs font-semibold text-[#132a23] hover:border-[#0f766e] hover:bg-[#f6f7f5]">
                <Camera className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
                <span>
                  {photoName ? `Foto terlampir: ${photoName}` : "Lampirkan Foto Bukti Lapangan (opsional)"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? "")}
                  className="sr-only"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={!permissions.canInputProgress}
              className="w-full py-3 px-4 rounded-lg bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#0d625c] disabled:opacity-50 min-h-[46px]"
            >
              Simpan Laporan Minggu ke-{nextWeek}
            </button>
          </form>
        </section>

        {/* Progress History Timeline */}
        <section className="lg:col-span-7 rounded-xl bg-white border border-[#e4e7e2] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#132a23]">
              Riwayat Progres Mingguan ({history.length} laporan)
            </h2>
            <p className="text-xs text-[#52605b]">
              Setiap update tersimpan sebagai jejak audit untuk review Owner.
            </p>
          </div>

          {history.length === 0 ? (
            <div className="rounded-lg bg-[#f6f7f5] p-6 text-center text-xs text-[#52605b]">
              Belum ada laporan progres untuk proyek ini.
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((item, idx) => (
                <article
                  key={item.id}
                  className={`rounded-lg border p-4 ${
                    idx === 0
                      ? "border-[#0f766e]/40 bg-emerald-50/30"
                      : "border-[#e4e7e2] bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 text-[#0f766e] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-bold text-[#132a23]">
                        Minggu ke-{item.weekNumber}
                      </span>
                      <span className="text-xs text-[#52605b] tabular-nums">
                        ({item.date})
                      </span>
                    </div>
                    <span className="rounded-md bg-[#132a23] text-white px-2.5 py-0.5 text-xs font-bold tabular-nums">
                      {item.physicalPct}% Fisik
                    </span>
                  </div>
                  <p className="text-sm text-[#132a23] mt-2">{item.notes}</p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#52605b]">
                    <span>Pelapor: {item.reportedBy}</span>
                    <span className="font-medium text-[#0f766e]">
                      Lampiran: {item.photoLabel}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
