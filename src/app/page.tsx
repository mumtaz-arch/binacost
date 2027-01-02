"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  HardHat,
  ReceiptText,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCashFlow } from "@/context/CashFlowContext";
import { formatCompactIDR, formatIDR } from "@/lib/calculations";
import { StatusPill } from "@/components/StatusPill";
import { LandingPage } from "@/components/LandingPage";

export default function DashboardPage() {
  const {
    activeMetrics,
    allMetrics,
    state,
    hydrated,
    loadingCloud,
    auth,
    activeRoleGroup,
    permissions,
    setActiveProjectId,
    seedSampleProjectToCloud,
  } = useCashFlow();

  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("preview") === "0") {
        window.sessionStorage.removeItem("binacost_preview_mode");
        setPreviewMode(false);
      } else if (
        params.get("preview") === "1" ||
        window.sessionStorage.getItem("binacost_preview_mode") === "1"
      ) {
        setPreviewMode(true);
      }
    } catch {
      // Ignore storage errors
    }
    const onEnterPreview = () => setPreviewMode(true);
    const onExitPreview = () => setPreviewMode(false);
    window.addEventListener("binacost:enter-preview", onEnterPreview);
    window.addEventListener("binacost:exit-preview", onExitPreview);
    return () => {
      window.removeEventListener("binacost:enter-preview", onEnterPreview);
      window.removeEventListener("binacost:exit-preview", onExitPreview);
    };
  }, []);

  const handleEnterPreview = () => {
    setPreviewMode(true);
    try {
      window.sessionStorage.setItem("binacost_preview_mode", "1");
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event("binacost:enter-preview"));
  };

  if (hydrated && !loadingCloud && !auth.isAuthenticated && !previewMode) {
    return <LandingPage onEnterPreview={handleEnterPreview} />;
  }

  if (!activeMetrics) {
    return (
      <div className="rounded-xl bg-white border border-[#e4e7e2] p-8 sm:p-10 text-center max-w-xl mx-auto mt-8 space-y-4">
        <h1 className="text-xl font-bold text-[#132a23]">
          Selamat datang di {auth.company?.name ?? "BinaCost"}
        </h1>
        <p className="text-sm text-[#52605b]">
          Workspace Anda sudah aktif dengan masa pilot 30 hari. Buat proyek pertama melalui tombol Proyek Baru di kanan atas, atau muat 1 proyek contoh sesuai struktur Excel untuk mulai mencoba.
        </p>
        {permissions.canEditSpkRap && (
          <button
            type="button"
            onClick={seedSampleProjectToCloud}
            className="inline-flex items-center justify-center rounded-lg bg-[#0f766e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d625c] min-h-[44px]"
          >
            Muat 1 Proyek Contoh (Sesuai Excel)
          </button>
        )}
      </div>
    );
  }

  const { project } = activeMetrics;

  const chartData = activeMetrics.categories.map((c) => ({
    name: c.shortLabel,
    rap: Math.round(c.rap / 1_000_000),
    wajar: Math.round(c.budgetWajar / 1_000_000),
    realisasi: Math.round(c.realisasi / 1_000_000),
  }));

  const gapPct = activeMetrics.serapanRapPct - activeMetrics.physicalPct;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0f766e]">
            {project.code} | {project.location} | Site Manager: {project.siteManager}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#132a23] mt-1">
            {project.name}
          </h1>
          <p className="text-sm text-[#52605b] mt-1">
            Klien: {project.client} (LT {project.lt} m2 / LB {project.lb} m2)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/expenses"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d625c] transition-colors min-h-[44px]"
          >
            <ReceiptText className="h-4 w-4" aria-hidden="true" />
            Catat Pengeluaran
          </Link>
          <Link
            href="/progress"
            className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#d6dbd4] px-4 py-2.5 text-sm font-semibold text-[#132a23] hover:bg-[#f6f7f5] transition-colors min-h-[44px]"
          >
            <HardHat className="h-4 w-4" aria-hidden="true" />
            Update Progres
          </Link>
        </div>
      </div>

      {/* Role Focus Banner for Site Manager */}
      {!permissions.canViewMargin && (
        <div className="rounded-xl bg-[#132a23] text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold">Mode {activeRoleGroup.name} Aktif</div>
            <p className="text-xs text-emerald-100/80 mt-0.5">
              Fokus operasional lapangan: update progres mingguan dan catat pengeluaran harian. Nilai kontrak & margin Owner disembunyikan sesuai hak akses role.
            </p>
          </div>
          <Link
            href="/progress"
            className="inline-flex items-center justify-center rounded-lg bg-emerald-500 text-[#0c1f1a] px-4 py-2 text-xs font-bold hover:bg-emerald-400 shrink-0 min-h-[40px]"
          >
            Buka Form Progres Minggu Ini
          </Link>
        </div>
      )}

      {/* Signature Visual Anchor: Indikasi Boncos Dini (Progres Fisik vs Serapan RAP) */}
      <section
        aria-label="Monitor Indikasi Boncos Dini"
        className="rounded-xl bg-white border border-[#e4e7e2] p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#eef0ec]">
          <div>
            <h2 className="text-base font-bold text-[#132a23]">
              Deteksi Indikasi Boncos Dini (Progres Fisik vs Serapan RAP)
            </h2>
            <p className="text-xs text-[#52605b] mt-0.5">
              Membandingkan biaya yang sudah keluar dengan budget wajar berdasarkan progres lapangan minggu ke-{activeMetrics.latestProgress?.weekNumber ?? 0}.
            </p>
          </div>
          <StatusPill status={activeMetrics.status} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="text-[#132a23]">Progres Fisik Lapangan</span>
                <span className="tabular-nums text-[#0f766e]">
                  {activeMetrics.physicalPct.toFixed(1)}% (Budget Wajar: {formatIDR(activeMetrics.budgetWajar)})
                </span>
              </div>
              <div className="h-3.5 w-full rounded-md bg-[#eef0ec] overflow-hidden">
                <div
                  className="h-full bg-[#0f766e] rounded-md transition-all duration-300"
                  style={{ width: `${Math.min(100, activeMetrics.physicalPct)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="text-[#132a23]">Serapan Biaya Aktual terhadap RAP</span>
                <span
                  className={`tabular-nums ${
                    activeMetrics.indikasiBoncosDini ? "text-red-700" : "text-emerald-700"
                  }`}
                >
                  {activeMetrics.serapanRapPct.toFixed(1)}% (Realisasi: {formatIDR(activeMetrics.totalRealisasi)})
                </span>
              </div>
              <div className="h-3.5 w-full rounded-md bg-[#eef0ec] overflow-hidden">
                <div
                  className={`h-full rounded-md transition-all duration-300 ${
                    activeMetrics.status === "boncos"
                      ? "bg-red-600"
                      : activeMetrics.indikasiBoncosDini
                      ? "bg-amber-500"
                      : "bg-[#132a23]"
                  }`}
                  style={{ width: `${Math.min(100, activeMetrics.serapanRapPct)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            {activeMetrics.indikasiBoncosDini ? (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-4">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-bold text-amber-950">
                      Biaya Lari {gapPct.toFixed(1)}% Lebih Cepat dari Progres
                    </div>
                    <p className="text-xs text-amber-900 mt-1">
                      Realisasi melebihi budget wajar sebesar{" "}
                      <span className="font-bold tabular-nums">
                        {formatIDR(activeMetrics.selisihBoncosDini)}
                      </span>
                      . Segera audit pos yang paling besar sebelum melewati total RAP.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-bold text-emerald-950">
                      Serapan Biaya Masih Lebih Hemat dari Progres
                    </div>
                    <p className="text-xs text-emerald-900 mt-1">
                      Realisasi berada{" "}
                      <span className="font-bold tabular-nums">
                        {formatIDR(Math.abs(activeMetrics.selisihBoncosDini))}
                      </span>{" "}
                      di bawah batas budget wajar pada progres {activeMetrics.physicalPct}%.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4 Core Financial KPIs (Margin & SPK hidden when role lacks canViewMargin) */}
      <section aria-label="Ringkasan Keuangan Proyek" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {permissions.canViewMargin && (
          <div className="rounded-xl bg-white border border-[#e4e7e2] p-5">
            <div className="text-xs font-medium text-[#52605b]">Nilai Kontrak (SPK / RAB)</div>
            <div className="text-xl font-bold tabular-nums text-[#132a23] mt-1.5">
              {formatIDR(activeMetrics.spkValue)}
            </div>
            <div className="text-xs text-[#52605b] mt-2 flex items-center justify-between">
              <span>Netto (setelah PPN/PPH)</span>
              <span className="font-semibold tabular-nums text-[#132a23]">
                {formatCompactIDR(activeMetrics.nettoValue)}
              </span>
            </div>
          </div>
        )}

        <div className="rounded-xl bg-white border border-[#e4e7e2] p-5">
          <div className="text-xs font-medium text-[#52605b]">Target RAP vs Realisasi</div>
          <div className="text-xl font-bold tabular-nums text-[#132a23] mt-1.5">
            {formatIDR(activeMetrics.totalRealisasi)}
          </div>
          <div className="text-xs text-[#52605b] mt-2 flex items-center justify-between">
            <span>Dari Total RAP</span>
            <span className="font-semibold tabular-nums text-[#132a23]">
              {formatCompactIDR(activeMetrics.totalRap)} ({activeMetrics.serapanRapPct.toFixed(0)}%)
            </span>
          </div>
        </div>

        {permissions.canViewMargin && (
          <div className="rounded-xl bg-white border border-[#e4e7e2] p-5">
            <div className="text-xs font-medium text-[#52605b]">Margin Rencana vs Aktual</div>
            <div className="text-xl font-bold tabular-nums text-[#132a23] mt-1.5 flex items-center gap-1.5">
              {formatIDR(activeMetrics.marginAktual)}
              {activeMetrics.marginAktual >= 0 ? (
                <TrendingUp className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" aria-hidden="true" />
              )}
            </div>
            <div className="text-xs text-[#52605b] mt-2 flex items-center justify-between">
              <span>Margin Rencana ({activeMetrics.marginRencanaPct.toFixed(1)}%)</span>
              <span className="font-semibold tabular-nums text-[#132a23]">
                {formatCompactIDR(activeMetrics.marginRencana)}
              </span>
            </div>
          </div>
        )}

        {(permissions.canManageCashSubcon || permissions.canViewMargin) && (
          <div className="rounded-xl bg-white border border-[#e4e7e2] p-5">
            <div className="text-xs font-medium text-[#52605b]">Saldo Kas Proyek</div>
            <div
              className={`text-xl font-bold tabular-nums mt-1.5 ${
                activeMetrics.saldoKas < 0 ? "text-red-700" : "text-[#132a23]"
              }`}
            >
              {formatIDR(activeMetrics.saldoKas)}
            </div>
            <div className="text-xs text-[#52605b] mt-2 flex items-center justify-between">
              <span>Sisa Kewajiban Subkon</span>
              <span className="font-semibold tabular-nums text-[#132a23]">
                {formatCompactIDR(activeMetrics.sisaKewajibanSubkon)}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Chart + Critical Alerts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-8 rounded-xl bg-white border border-[#e4e7e2] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-[#132a23]">
                Perbandingan RAP vs Realisasi di 8 Pos Biaya
              </h2>
              <p className="text-xs text-[#52605b]">
                Angka dalam Juta Rupiah sesuai struktur Cost Control Excel.
              </p>
            </div>
            <Link
              href="/cost-control"
              className="text-xs font-semibold text-[#0f766e] hover:underline inline-flex items-center gap-1"
            >
              Lihat Tabel Lengkap
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0ec" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#52605b" }}
                  angle={-18}
                  textAnchor="end"
                  interval={0}
                  height={50}
                />
                <YAxis tick={{ fontSize: 11, fill: "#52605b" }} unit=" Jt" />
                <Tooltip
                  formatter={(value) => [`Rp ${value} Jt`, ""]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e4e7e2",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="rap" name="Target RAP" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="realisasi" name="Realisasi" fill="#132a23" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-4 rounded-xl bg-white border border-[#e4e7e2] p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="text-base font-bold text-[#132a23]">Pos Biaya Perlu Perhatian</h2>
            <p className="text-xs text-[#52605b]">
              Otomatis tersaring dari ambang batas {project.alertThresholdPct}% RAP dan progres fisik.
            </p>
          </div>

          <div className="space-y-2.5 flex-1">
            {[...activeMetrics.boncosCategories, ...activeMetrics.waspadaCategories].length === 0 ? (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900">
                Seluruh 8 pos biaya berada di zona aman dan sesuai dengan progres fisik lapangan.
              </div>
            ) : (
              [...activeMetrics.boncosCategories, ...activeMetrics.waspadaCategories].map((cat) => (
                <div
                  key={cat.key}
                  className={`rounded-lg border p-3 ${
                    cat.status === "boncos"
                      ? "bg-red-50/70 border-red-200"
                      : "bg-amber-50/70 border-amber-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#132a23]">{cat.label}</span>
                    <StatusPill status={cat.status} compact />
                  </div>
                  <div className="mt-1.5 text-xs text-[#52605b] flex justify-between tabular-nums">
                    <span>Realisasi: {formatCompactIDR(cat.realisasi)}</span>
                    <span>RAP: {formatCompactIDR(cat.rap)}</span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold tabular-nums text-[#132a23]">
                    {cat.variance < 0
                      ? `Melewati RAP sebesar ${formatIDR(Math.abs(cat.variance))}`
                      : `Terserap ${cat.serapanPct.toFixed(1)}% (lebih cepat dari progres ${activeMetrics.physicalPct}%)`}
                  </div>
                </div>
              ))
            )}
          </div>

          <Link
            href="/cost-control"
            className="mt-4 w-full inline-flex items-center justify-center rounded-lg border border-[#d6dbd4] py-2.5 text-xs font-semibold text-[#132a23] hover:bg-[#f6f7f5]"
          >
            Audit Semua 8 Pos Biaya
          </Link>
        </section>
      </div>

      {/* Multi-Project Health Table */}
      <section className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#eef0ec] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#132a23]">Pantauan Lintas Proyek Aktif</h2>
            <p className="text-xs text-[#52605b]">
              Klik proyek mana saja untuk melihat detail 8 pos biaya dan kasnya.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#52605b] tabular-nums">
            {allMetrics.length} Proyek
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#eef0ec] bg-[#f9faf8] text-[11px] font-semibold text-[#52605b]">
                <th className="py-3 px-4">Proyek</th>
                <th className="py-3 px-4 text-right">SPK / RAB</th>
                <th className="py-3 px-4 text-right">Total RAP</th>
                <th className="py-3 px-4 text-right">Realisasi</th>
                <th className="py-3 px-4 text-right">Progres</th>
                <th className="py-3 px-4 text-right">Saldo Kas</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ec] text-sm">
              {allMetrics.map((m) => {
                const isSelected = m.project.id === state.activeProjectId;
                return (
                  <tr
                    key={m.project.id}
                    className={`transition-colors ${
                      isSelected ? "bg-emerald-50/40" : "hover:bg-[#f9faf8]"
                    }`}
                  >
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setActiveProjectId(m.project.id)}
                        className="text-left group"
                      >
                        <div className="font-semibold text-[#132a23] group-hover:text-[#0f766e]">
                          {m.project.name}
                        </div>
                        <div className="text-xs text-[#52605b]">
                          {m.project.code} | {m.project.client}
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium">
                      {formatCompactIDR(m.spkValue)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#52605b]">
                      {formatCompactIDR(m.totalRap)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold">
                      {formatCompactIDR(m.totalRealisasi)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#0f766e]">
                      {m.physicalPct}%
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium">
                      {formatCompactIDR(m.saldoKas)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusPill status={m.status} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
