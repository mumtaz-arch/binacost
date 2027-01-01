"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  HardHat,
  Layers,
  Lock,
  Play,
  Printer,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { BinaCostLogo } from "./BinaCostLogo";

interface LandingPageProps {
  onEnterPreview: () => void;
}

const SAMPLE_ROWS = [
  { code: "UK-01", name: "Upah Borong Bangunan", rap: "Rp 195,0 Jt", real: "Rp 112,0 Jt", pct: 57, status: "Aman" as const },
  { code: "UK-02", name: "Upah Harian Lapangan", rap: "Rp 38,0 Jt", real: "Rp 44,5 Jt", pct: 117, status: "Boncos" as const },
  { code: "KN-01", name: "Material Bangunan", rap: "Rp 235,0 Jt", real: "Rp 175,0 Jt", pct: 74, status: "Waspada" as const },
  { code: "KN-02", name: "Penunjang & Alat Kerja", rap: "Rp 32,0 Jt", real: "Rp 35,2 Jt", pct: 110, status: "Boncos" as const },
];

const FAQS = [
  {
    q: "Apakah tim lapangan harus paham akuntansi untuk pakai BinaCost?",
    a: "Tidak perlu. Tampilan BinaCost dibuat langsung mengikuti struktur 8 pos biaya kontraktor (Material, Upah Borong, Upah Harian, Subkon, Penunjang, Overhead). Site Manager cukup geser persen progres dan unggah foto dari HP dalam 30 detik.",
  },
  {
    q: "Apakah Site Manager atau Admin Proyek bisa melihat margin keuntungan Owner?",
    a: "Bisa dikunci. BinaCost dilengkapi pengaturan hak akses (Role Group). Secara default, Site Manager hanya bisa update progres fisik dan catat belanja tanpa melihat nilai SPK, kontrak, atau margin perusahaan.",
  },
  {
    q: "Saya sudah terlanjur mencatat di Excel, apakah harus input ulang dari nol?",
    a: "Tidak perlu. Anda tinggal unduh template Excel (.xlsx) seragam dari BinaCost, tempel data transaksi proyek, lalu import. Sistem akan memvalidasi otomatis baris yang salah sebelum disimpan.",
  },
  {
    q: "Bagaimana skema Pilot Gratis 30 Hari? Apakah data hilang setelah 30 hari?",
    a: "Anda bebas mencoba seluruh fitur penuh untuk 1–2 proyek aktif selama 30 hari tanpa kartu kredit. Jika masa pilot selesai, data tidak dihapus — akun hanya beralih ke mode baca dan laporan tetap bisa diekspor kapan saja.",
  },
];

export function LandingPage({ onEnterPreview }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#f6f7f5] text-[#132a23] selection:bg-emerald-200 selection:text-[#132a23]">
      {/* Sticky Minimal Top Navigation (Ramp / Mercury inspired) */}
      <header className="sticky top-0 z-40 bg-[#f6f7f5]/90 backdrop-blur-md border-b border-[#e4e7e2]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0" aria-label="BinaCost Beranda">
            <BinaCostLogo variant="full" theme="light" />
          </Link>

          <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52605b]">
            <a href="#perbandingan" className="hover:text-[#132a23] transition-colors">
              Masalah & Solusi
            </a>
            <a href="#fitur" className="hover:text-[#132a23] transition-colors">
              Fitur Utama
            </a>
            <a href="#harga" className="hover:text-[#132a23] transition-colors">
              Harga
            </a>
            <a href="#faq" className="hover:text-[#132a23] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="px-3.5 py-2 rounded-lg text-sm font-semibold text-[#132a23] hover:bg-[#e8ece7] transition-colors"
            >
              Masuk
            </Link>
            <Link
              href="/login?mode=register"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#132a23] text-white text-sm font-semibold hover:bg-[#1c3d33] transition-colors"
            >
              <span>Mulai Pilot</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* HERO SECTION */}
        <section className="pt-14 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-6">
          <div className="max-w-[1160px] mx-auto">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#dce2da] text-xs font-semibold text-[#0f766e] shadow-2xs mb-6">
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                <span>Aplikasi Cost Control Proyek Konstruksi Indonesia</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#132a23] leading-[1.12]">
                Pantau RAB vs RAP 8 Pos.{" "}
                <span className="text-[#0f766e]">Deteksi Proyek Boncos</span> Lebih Awal.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#52605b] leading-relaxed max-w-2xl mx-auto">
                BinaCost menyatukan pengeluaran harian, progres fisik HP Site Manager, serta rekap kas &amp; sisa bayar subkon dalam satu dashboard — agar proyek tidak baru ketahuan tekor saat serah terima.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/login?mode=register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0f766e] text-white text-sm sm:text-base font-semibold hover:bg-[#0d625c] transition-colors shadow-sm min-h-[48px]"
                >
                  <span>Mulai Pilot Gratis 30 Hari</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={onEnterPreview}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-[#d6dbd4] text-[#132a23] text-sm sm:text-base font-semibold hover:bg-[#f0f3ef] transition-colors min-h-[48px]"
                >
                  <Play className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
                  <span>Coba Preview Tanpa Login</span>
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#52605b]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
                  Gratis 30 hari tanpa kartu kredit
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
                  Import &amp; Export Excel (.xlsx)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
                  Multi-role (Owner, Admin, Site Manager)
                </span>
              </div>
            </div>

            {/* LIVE PRODUCT SHOWCASE WINDOW (Mobbin B2B Finance SaaS Signature) */}
            <div className="mt-12 sm:mt-16 rounded-2xl border border-[#dce2da] bg-white shadow-xl shadow-[#132a23]/5 overflow-hidden">
              {/* Browser Chrome Bar */}
              <div className="px-4 py-3 bg-[#132a23] text-emerald-100/80 flex items-center justify-between gap-3 border-b border-white/10">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
                </div>
                <div className="px-3 py-1 rounded-md bg-white/10 text-[11px] font-medium text-white/90 tracking-wide">
                  binacost.web.id — PRJ-2601 • Rumah Tinggal 2 Lantai Kemang
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-200 text-[11px] font-semibold border border-red-400/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                  Indikasi Boncos
                </span>
              </div>

              {/* Inner Product Preview */}
              <div className="p-5 sm:p-7 bg-[#f9faf8] space-y-5">
                {/* Indikasi Boncos Dini Bar */}
                <div className="rounded-xl bg-white border border-[#e4e7e2] p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                  <div className="lg:col-span-7 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#132a23]">
                        Deteksi Indikasi Boncos Dini (Progres Fisik vs Serapan RAP)
                      </span>
                      <span className="text-xs font-semibold text-[#52605b]">Minggu ke-18</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-[#52605b]">Progres Fisik Lapangan</span>
                        <span className="text-[#0f766e] tabular-nums">58.0% (Budget Wajar: Rp 403,7 Jt)</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#eef0ec] overflow-hidden">
                        <div className="h-full w-[58%] rounded-full bg-[#0f766e]" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-[#52605b]">Serapan Biaya Aktual terhadap RAP</span>
                        <span className="text-red-700 tabular-nums">68.8% (Realisasi: Rp 479,0 Jt)</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#eef0ec] overflow-hidden">
                        <div className="h-full w-[68.8%] rounded-full bg-red-600" />
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-bold text-amber-950">
                        Biaya Lari 10.8% Lebih Cepat dari Progres
                      </p>
                      <p className="text-xs text-amber-900/90 mt-1 leading-relaxed">
                        Realisasi melebihi budget wajar sebesar <strong className="tabular-nums">Rp 75.320.000</strong>. Pos Upah Harian &amp; Penunjang sudah melewati RAP.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4 KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
                    <p className="text-[11px] font-semibold text-[#52605b]">Nilai Kontrak (SPK / RAB)</p>
                    <p className="text-lg sm:text-xl font-bold text-[#132a23] mt-1 tabular-nums">Rp 880.000.000</p>
                    <p className="text-[11px] text-[#52605b] mt-1 tabular-nums">Netto: Rp 774,4 Jt</p>
                  </div>
                  <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
                    <p className="text-[11px] font-semibold text-[#52605b]">Realisasi vs Target RAP</p>
                    <p className="text-lg sm:text-xl font-bold text-[#132a23] mt-1 tabular-nums">Rp 479.000.000</p>
                    <p className="text-[11px] text-amber-700 font-semibold mt-1 tabular-nums">68.8% dari RAP Rp 696 Jt</p>
                  </div>
                  <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
                    <p className="text-[11px] font-semibold text-[#52605b]">Estimasi Margin Rencana</p>
                    <p className="text-lg sm:text-xl font-bold text-[#0f766e] mt-1 tabular-nums">Rp 78.400.000</p>
                    <p className="text-[11px] text-[#52605b] mt-1">Terkunci khusus Owner</p>
                  </div>
                  <div className="rounded-xl bg-[#132a23] text-white p-4">
                    <p className="text-[11px] font-semibold text-emerald-200/80">Saldo Kas Proyek Saat Ini</p>
                    <p className="text-lg sm:text-xl font-bold mt-1 tabular-nums">Rp 70.000.000</p>
                    <p className="text-[11px] text-emerald-200/80 mt-1 tabular-nums">Sisa Subkon: Rp 153,0 Jt</p>
                  </div>
                </div>

                {/* Compact 8-Pos Preview Table */}
                <div className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#eef0ec] flex items-center justify-between">
                    <span className="text-xs font-bold text-[#132a23]">
                      Ringkasan Pos Biaya (Struktur 8 Pos Standar Kontraktor)
                    </span>
                    <button
                      type="button"
                      onClick={onEnterPreview}
                      className="text-xs font-semibold text-[#0f766e] hover:underline inline-flex items-center gap-1"
                    >
                      Buka Tabel Lengkap
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-[#f6f7f5] text-[#52605b] border-b border-[#eef0ec]">
                          <th className="py-2.5 px-4 font-semibold">Pos Biaya</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Target RAP</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Realisasi</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Serapan</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef0ec]">
                        {SAMPLE_ROWS.map((row) => (
                          <tr key={row.code}>
                            <td className="py-2.5 px-4 font-semibold text-[#132a23]">
                              <span className="text-[10px] font-bold text-[#52605b] mr-2">{row.code}</span>
                              {row.name}
                            </td>
                            <td className="py-2.5 px-4 text-right tabular-nums text-[#52605b]">{row.rap}</td>
                            <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-[#132a23]">{row.real}</td>
                            <td className="py-2.5 px-4 text-right tabular-nums font-semibold">{row.pct}%</td>
                            <td className="py-2.5 px-4 text-right">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  row.status === "Boncos"
                                    ? "bg-red-50 text-red-700 border border-red-200"
                                    : row.status === "Waspada"
                                    ? "bg-amber-50 text-amber-800 border border-amber-200"
                                    : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    row.status === "Boncos"
                                      ? "bg-red-600"
                                      : row.status === "Waspada"
                                      ? "bg-amber-500"
                                      : "bg-emerald-600"
                                  }`}
                                />
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BEFORE VS AFTER COMPARISON */}
        <section id="perbandingan" className="py-16 sm:py-20 px-4 sm:px-6 bg-white border-y border-[#e4e7e2]">
          <div className="max-w-[1160px] mx-auto">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0f766e]">
                Kenapa Pindah dari Excel Manual
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#132a23]">
                Proyek kelihatan lancar, tapi kenapa margin sering habis di akhir?
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Old Way */}
              <div className="rounded-2xl bg-[#f6f7f5] border border-[#e4e7e2] p-6 sm:p-7">
                <div className="text-sm font-bold text-[#52605b] mb-5">
                  Cara Lama (Excel + Grup WhatsApp)
                </div>
                <ul className="space-y-3.5 text-sm text-[#52605b]">
                  {[
                    "Nota belanja tercecer di grup WA dan baru direkap seminggu kemudian.",
                    "Progres fisik lapangan tidak dibandingkan dengan uang yang sudah keluar.",
                    "Rumus Excel rawan rusak dan file versi kantor vs lapangan sering beda.",
                    "Bingung sisa kewajiban subkon hingga rawan terjadi kelebihan bayar.",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <X className="h-4 w-4 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* BinaCost Way */}
              <div className="rounded-2xl bg-white border-2 border-[#0f766e]/30 p-6 sm:p-7 shadow-sm">
                <div className="text-sm font-bold text-[#0f766e] mb-5">
                  Dengan BinaCost (Real-Time &amp; Terkontrol)
                </div>
                <ul className="space-y-3.5 text-sm text-[#132a23]">
                  {[
                    "Alarm Indikasi Boncos Dini langsung menyala begitu serapan RAP mendahului progres fisik.",
                    "Site Manager cukup update progres & foto dari HP dalam 30 detik — tanpa melihat margin Owner.",
                    "Import transaksi dari template Excel (.xlsx) dengan validasi error otomatis per baris.",
                    "Sisa kontrak tiap mandor/subkon tercatat rapi dengan proteksi anti kelebihan bayar.",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#0f766e] shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 4 CORE FEATURES BENTO GRID */}
        <section id="fitur" className="py-16 sm:py-20 px-4 sm:px-6">
          <div className="max-w-[1160px] mx-auto">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0f766e]">
                Fitur Utama Phase 1
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#132a23]">
                Fokus menuntaskan kontrol biaya proyek tanpa menu ERP yang rumit
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                {
                  icon: Layers,
                  title: "Kontrol 8 Pos Biaya (RAB vs RAP)",
                  desc: "Pecah anggaran ke 8 pos standar kontraktor (Material, Upah Borong, Upah Harian, Subkon, Penunjang, Overhead). Target RAP bisa diedit inline dengan kalkulasi variance & status Aman/Waspada/Boncos otomatis.",
                },
                {
                  icon: FileSpreadsheet,
                  title: "Buku Pengeluaran & Import Excel (.xlsx)",
                  desc: "Admin Proyek dapat mencatat belanja harian atau mengunggah file Excel seragam. Baris yang salah format langsung ditandai merah sebelum disimpan agar data proyek selalu bersih.",
                },
                {
                  icon: HardHat,
                  title: "Progres HP Site Manager + Foto Privat",
                  desc: "Dirancang ringan untuk HP di lokasi proyek. Geser slider progres mingguan, lihat simulasi dampak ke budget wajar secara live, dan unggah foto dokumentasi ke storage privat perusahaan.",
                },
                {
                  icon: Wallet,
                  title: "Kas Masuk, Sisa Subkon & Cetak PDF 1 Klik",
                  desc: "Catat termin klien/investor, pantau sisa bayar tiap subkon dengan validasi anti kelebihan bayar, lalu export Excel (.xlsx) atau cetak PDF A4 landscape 1 halaman siap meeting.",
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-2xl bg-white border border-[#e4e7e2] p-6 sm:p-7 flex flex-col justify-between gap-4 hover:border-[#0f766e]/40 transition-colors"
                  >
                    <div>
                      <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-[#0f766e]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-4 text-lg font-bold text-[#132a23]">{feat.title}</h3>
                      <p className="mt-2 text-sm text-[#52605b] leading-relaxed">{feat.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3-Step Horizontal Rail */}
            <div className="mt-12 rounded-2xl bg-white border border-[#e4e7e2] p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0f766e] mb-6">
                Mulai dalam 3 Langkah Cepat
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    step: "01",
                    title: "Daftar Workspace Perusahaan",
                    desc: "Buat akun gratis pilot 30 hari dalam 1 menit — data perusahaan Anda terisolasi penuh dengan RLS.",
                  },
                  {
                    step: "02",
                    title: "Input Proyek atau Import Excel",
                    desc: "Masukkan nilai SPK & target RAP 8 pos, atau muat 1 proyek contoh lengkap untuk uji coba instan.",
                  },
                  {
                    step: "03",
                    title: "Undang Tim & Pantau Tiap Minggu",
                    desc: "Tambahkan akun Admin Proyek & Site Manager di Pengaturan, lalu pantau alarm boncos secara real-time.",
                  },
                ].map((s) => (
                  <div key={s.step} className="flex items-start gap-3.5">
                    <span className="text-sm font-bold tabular-nums px-2.5 py-1 rounded-lg bg-[#132a23] text-emerald-300 shrink-0">
                      {s.step}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-[#132a23]">{s.title}</h4>
                      <p className="mt-1 text-xs text-[#52605b] leading-relaxed">{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* TRANSPARENT PRICING */}
        <section id="harga" className="py-16 sm:py-20 px-4 sm:px-6 bg-white border-y border-[#e4e7e2]">
          <div className="max-w-[960px] mx-auto">
            <div className="text-center max-w-xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0f766e]">
                Harga Sederhana &amp; Transparan
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#132a23]">
                Coba dulu di proyek asli, baru bayar kalau terbukti membantu
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Pilot Free */}
              <div className="rounded-2xl bg-[#f6f7f5] border border-[#dce2da] p-7 flex flex-col justify-between">
                <div>
                  <span className="inline-block px-2.5 py-1 rounded-md bg-white border border-[#dce2da] text-xs font-bold text-[#132a23]">
                    Pilot Uji Coba
                  </span>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-bold text-[#132a23] tabular-nums">Rp 0</span>
                    <span className="text-sm font-medium text-[#52605b]">/ 30 hari pertama</span>
                  </div>
                  <p className="mt-2 text-xs text-[#52605b]">
                    Cocok untuk uji coba langsung di 1–2 proyek aktif bersama tim Anda.
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-[#132a23]">
                    {[
                      "Akses penuh semua fitur Cost Control 8 pos",
                      "Multi-role (Owner, Admin Proyek, Site Manager)",
                      "Import Template Excel & Export PDF 1 halaman",
                      "Tanpa kartu kredit & tanpa komitmen awal",
                    ].map((item) => (
                      <li key={item} className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 text-[#0f766e] shrink-0" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/login?mode=register"
                  className="mt-8 w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white border border-[#132a23] text-[#132a23] text-sm font-semibold hover:bg-[#132a23] hover:text-white transition-colors"
                >
                  Mulai Pilot Gratis 30 Hari
                </Link>
              </div>

              {/* Pro Monthly */}
              <div className="rounded-2xl bg-[#132a23] text-white p-7 flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-block px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-xs font-bold text-emerald-300">
                      Langganan Kontraktor
                    </span>
                    <span className="text-xs font-semibold text-emerald-200/80">All-in per perusahaan</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-bold tabular-nums">Rp 199.000</span>
                    <span className="text-sm font-medium text-emerald-100/75">/ bulan</span>
                  </div>
                  <p className="mt-2 text-xs text-emerald-100/80">
                    Bukan dihitung per user — satu harga untuk seluruh tim proyek di perusahaan Anda.
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-emerald-50">
                    {[
                      "Semua fitur Pilot + kelola multi-proyek aktif",
                      "Custom Role Group sesuai struktur perusahaan",
                      "Storage foto proyek privat terenkripsi (Signed URL)",
                      "Bantuan setup Excel awal & dukungan via WhatsApp",
                    ].map((item) => (
                      <li key={item} className="flex items-center gap-2.5">
                        <Check className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/login?mode=register"
                  className="mt-8 w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 text-[#0c1f1a] text-sm font-bold hover:bg-emerald-400 transition-colors"
                >
                  <span>Daftar &amp; Mulai Gratis 30 Hari</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section id="faq" className="py-16 sm:py-20 px-4 sm:px-6">
          <div className="max-w-[780px] mx-auto">
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0f766e]">
                Pertanyaan Umum
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#132a23]">
                Yang sering ditanyakan owner kontraktor
              </h2>
            </div>

            <div className="mt-8 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-sm font-bold text-[#132a23] hover:bg-[#fafbf9] transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#52605b] shrink-0 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-[#52605b] leading-relaxed border-t border-[#f0f2ee] pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FINAL CTA BANNER */}
        <section className="pb-16 sm:pb-20 px-4 sm:px-6">
          <div className="max-w-[1160px] mx-auto rounded-2xl bg-[#132a23] text-white p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 mb-2">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Isolasi Data Perusahaan (RLS) • HTTPS • HSTS • CSP</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Jangan tunggu proyek selesai baru tahu pos mana yang bocor.
              </h2>
              <p className="mt-2 text-sm text-emerald-100/80">
                Daftar workspace gratis 30 hari sekarang dan rasakan rapinya kontrol biaya 8 pos proyek Anda.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
              <Link
                href="/login?mode=register"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-500 text-[#0c1f1a] text-sm font-bold hover:bg-emerald-400 transition-colors"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Mulai Pilot Gratis 30 Hari</span>
              </Link>
              <button
                type="button"
                onClick={onEnterPreview}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 text-white text-sm font-semibold hover:bg-white/15 border border-white/15 transition-colors"
              >
                <Printer className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>Lihat Demo Interaktif</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* CLEAN FOOTER */}
      <footer className="border-t border-[#e4e7e2] bg-white py-8 px-4 sm:px-6">
        <div className="max-w-[1160px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#52605b]">
          <div className="flex items-center gap-3">
            <BinaCostLogo variant="icon" theme="light" />
            <span>
              <strong className="text-[#132a23]">BinaCost</strong> — Cost Control Proyek Konstruksi Indonesia.
            </span>
          </div>
          <div className="flex items-center gap-5 font-medium">
            <a
              href="https://www.instagram.com/binacost.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#132a23] transition-colors"
            >
              Instagram @binacost.id
            </a>
            <Link href="/login" className="hover:text-[#132a23] transition-colors">
              Masuk
            </Link>
            <Link href="/login?mode=register" className="hover:text-[#132a23] transition-colors">
              Daftar Pilot 30 Hari
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
