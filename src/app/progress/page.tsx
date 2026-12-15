"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Camera, CheckCircle2, Eye, HardHat, X } from "lucide-react";
import { useCashFlow } from "@/context/CashFlowContext";
import { formatIDR } from "@/lib/calculations";
import { compressImageForUpload } from "@/lib/imageCompress";
import { useEscapeKey, validateDateISO, validateText } from "@/lib/validators";

export default function ProgressPage() {
  const {
    state,
    activeMetrics,
    permissions,
    addProgressReport,
    uploadProgressPhoto,
    getSignedPhotoUrl,
  } = useCashFlow();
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
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [formError, setFormError] = useState("");

  // Sync slider whenever user switches active project or saves a new report
  useEffect(() => {
    setPhysicalPct(Math.min(100, currentPct + 4));
    setFormError("");
  }, [project?.id, currentPct]);

  // Optional compressed photo state (Q3)
  const [preparedPhoto, setPreparedPhoto] = useState<{
    blob: Blob;
    filename: string;
    previewDataUrl: string;
  } | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Lightbox viewer for private signed photo URL
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [viewerTitle, setViewerTitle] = useState("");
  const [loadingPhotoId, setLoadingPhotoId] = useState<string | null>(null);

  useEscapeKey(Boolean(viewerUrl), () => setViewerUrl(null));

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

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setPhotoError("");
    if (!file) {
      setPreparedPhoto(null);
      return;
    }
    try {
      const compressed = await compressImageForUpload(file);
      setPreparedPhoto(compressed);
    } catch (err) {
      setPreparedPhoto(null);
      setPhotoError(err instanceof Error ? err.message : "Gagal memproses foto.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const vDate = validateDateISO(date, "Tanggal laporan");
    if (!vDate.ok) return setFormError(vDate.error);
    const vNotes = validateText(notes, "Catatan pekerjaan lapangan", 500);
    if (!vNotes.ok) return setFormError(vNotes.error);

    setSubmitting(true);
    try {
      let photoPath = "";
      let photoLabel = "";

      if (preparedPhoto) {
        const uploaded = await uploadProgressPhoto(
          project.id,
          preparedPhoto.blob,
          preparedPhoto.filename,
          preparedPhoto.previewDataUrl
        );
        if (uploaded) {
          photoPath = uploaded.photoPath;
          photoLabel = uploaded.photoLabel;
        }
      }

      await addProgressReport({
        projectId: project.id,
        weekNumber: nextWeek,
        date: vDate.value,
        reportedBy: project.siteManager,
        physicalPct: Math.min(100, Math.max(0, physicalPct)),
        notes: vNotes.value,
        photoLabel: photoLabel || "Tanpa lampiran foto",
        photoPath,
      });
      setNotes("");
      setPreparedPhoto(null);
      setPhotoError("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenPhoto = async (id: string, photoPath: string, label: string) => {
    setLoadingPhotoId(id);
    try {
      const signed = await getSignedPhotoUrl(photoPath);
      if (signed) {
        setViewerTitle(label);
        setViewerUrl(signed);
      }
    } finally {
      setLoadingPhotoId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#132a23]">
          Update Progres Fisik Mingguan
        </h1>
        <p className="text-sm text-[#52605b] mt-1">
          Ringan untuk input Site Manager ({project.siteManager}) dari HP. Foto lapangan bersifat opsional dan otomatis dikompres sebelum diunggah ke storage privat.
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
              {permissions.canViewMargin && (
                <div className="flex justify-between tabular-nums">
                  <span>Nilai Prestasi ({physicalPct}% x SPK)</span>
                  <span className="font-semibold">{formatIDR(previewPrestasi)}</span>
                </div>
              )}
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

            {/* Optional Auto-Compressed Photo Upload */}
            <div className="space-y-2">
              <label className="flex items-center gap-2.5 rounded-lg border border-dashed border-[#cbd5e1] px-3.5 py-3 text-xs font-semibold text-[#132a23] hover:border-[#0f766e] hover:bg-[#f6f7f5]">
                <Camera className="h-4 w-4 text-[#0f766e] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {preparedPhoto
                    ? `Siap unggah: ${preparedPhoto.filename} (${Math.round(preparedPhoto.blob.size / 1024)} KB)`
                    : "Lampirkan Foto Lapangan (Opsional, auto-kompres maks 3 MB)"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoSelect}
                  className="sr-only"
                />
              </label>

              {preparedPhoto && (
                <div className="relative rounded-lg overflow-hidden border border-[#e4e7e2] bg-[#f6f7f5]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preparedPhoto.previewDataUrl}
                    alt="Pratinjau foto progres"
                    className="w-full h-36 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPreparedPhoto(null)}
                    aria-label="Hapus lampiran foto"
                    className="absolute top-2 right-2 p-1 rounded-md bg-[#132a23]/80 text-white hover:bg-[#132a23]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {photoError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {photoError}
                </p>
              )}
            </div>

              {formError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

            <button
              type="submit"
              disabled={!permissions.canInputProgress || submitting}
              className="w-full py-3 px-4 rounded-lg bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#0d625c] disabled:opacity-50 min-h-[46px]"
            >
              {submitting ? "Menyimpan Laporan..." : `Simpan Laporan Minggu ke-${nextWeek}`}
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
              Foto tersimpan di storage privat perusahaan dan dibuka melalui tautan aman sementara (signed URL).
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
                    {item.photoPath ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenPhoto(item.id, item.photoPath!, item.photoLabel)
                        }
                        disabled={loadingPhotoId === item.id}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#0f766e] hover:underline"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        {loadingPhotoId === item.id
                          ? "Memuat foto..."
                          : `Lihat Foto (${item.photoLabel})`}
                      </button>
                    ) : (
                      <span className="text-[#52605b]">{item.photoLabel}</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Private Photo Signed URL Lightbox Modal */}
      {viewerUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto progres lapangan"
        >
          <div className="bg-white rounded-xl max-w-2xl w-full overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-[#e4e7e2] flex items-center justify-between">
              <span className="text-sm font-bold text-[#132a23] truncate">{viewerTitle}</span>
              <button
                type="button"
                onClick={() => setViewerUrl(null)}
                aria-label="Tutup pratinjau foto"
                className="p-1.5 rounded-lg text-[#52605b] hover:bg-[#f6f7f5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="bg-black/5 p-3 flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={viewerUrl}
                alt={viewerTitle}
                className="max-h-[75vh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
