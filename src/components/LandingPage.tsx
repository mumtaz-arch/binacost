"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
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
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { BinaCostLogo } from "./BinaCostLogo";

interface LandingPageProps {
  onEnterPreview: () => void;
}

const SCALE_OPTIONS = [
  {
    id: "small",
    title: "1–2 Proyek Aktif",
    sub: "Kontraktor & pemborong",
  },
  {
    id: "medium",
    title: "3–10 Proyek & Tim",
    sub: "CV / PT konstruksi",
  },
  {
    id: "subcon",
    title: "Kas & Sisa Subkon",
    sub: "Kontrol mandor & termin",
  },
] as const;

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
  const router = useRouter();
  const [selectedScale, setSelectedScale] = useState<(typeof SCALE_OPTIONS)[number]["id"]>("small");
  const [heroEmail, setHeroEmail] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleHeroStart = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroEmail.trim();
    const query = trimmed
      ? `/login?mode=register&email=${encodeURIComponent(trimmed)}`
      : "/login?mode=register";
    router.push(query);
  };

  return (
    <div className="min-h-screen bg-[#f6f7f5] text-[#132a23] selection:bg-emerald-200 selection:text-[#132a23]">
      {/* Sticky Deep Emerald Navigation (Expensify-inspired) */}
      <header className="sticky top-0 z-40 bg-[#071e16]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0" aria-label="BinaCost Beranda">
            <BinaCostLogo variant="full" theme="dark" />
          </Link>

          <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-7 text-sm font-medium text-emerald-100/80">
            <a href="#preview-sistem" className="hover:text-white transition-colors">
              Lihat Dashboard
            </a>
            <a href="#perbandingan" className="hover:text-white transition-colors">
              Masalah &amp; Solusi
            </a>
            <a href="#fitur" className="hover:text-white transition-colors">
              Fitur Utama
            </a>
            <a href="#harga" className="hover:text-white transition-colors">
              Harga
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="px-3.5 py-2 rounded-full text-sm font-semibold text-emerald-100 hover:bg-white/10 hover:text-white transition-colors"
            >
              Masuk
            </Link>
            <Link
              href="/login?mode=register"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 text-[#062016] text-sm font-bold hover:bg-emerald-400 transition-colors"
            >
              <span>Mulai Pilot</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* EXPENSIFY-INSPIRED DEEP EMERALD HUMAN-CENTRIC HERO */}
        <section className="relative overflow-hidden bg-[#071e16] text-white">
          {/* Subtle architectural radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 h-[560px] w-[560px] rounded-full bg-emerald-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-1/4 h-[320px] w-[420px] rounded-full bg-teal-500/10 blur-3xl"
          />

          <div className="relative max-w-[1180px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 lg:pt-12 pb-0">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-end">
              {/* Left Column: Expensify Conversion Flow */}
              <div className="lg:col-span-7 pb-10 lg:pb-14">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-emerald-300 mb-4">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>Cost Control Proyek Konstruksi Indonesia</span>
                </div>

                <h1 className="text-3xl sm:text-5xl lg:text-[50px] font-bold tracking-tight leading-[1.08] text-white">
                  Cara <span className="text-emerald-400 italic font-extrabold">termudah</span> cegah proyek boncos lebih awal.
                </h1>

                {/* 3 Crisp Checkmarks */}
                <ul className="mt-5 space-y-2.5 text-sm sm:text-[15px] text-emerald-50/90">
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                    <span>
                      <strong className="text-white">Struktur 8 Pos RAB vs RAP.</strong> Material, Upah Borong, Upah Harian, Subkon, Penunjang, dan Overhead.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                    <span>
                      <strong className="text-white">Alarm Indikasi Boncos Dini.</strong> Bandingkan progres fisik lapangan vs serapan biaya aktual secara otomatis.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                    <span>
                      <strong className="text-white">Import Excel (.xlsx) &amp; Multi-Role.</strong> Pindah dari Excel dalam 5 menit, margin Owner terkunci dari tim lapangan.
                    </span>
                  </li>
                </ul>

                {/* Interactive "Saya ingin mengelola:" 3-card selector */}
                <div className="mt-7">
                  <p className="text-xs font-semibold text-emerald-200/80 mb-2.5">
                    Saya ingin mengelola:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {SCALE_OPTIONS.map((opt) => {
                      const active = selectedScale === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedScale(opt.id)}
                          className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer ${
                            active
                              ? "bg-[#0e3226] border-emerald-400 shadow-sm shadow-emerald-950/50"
                              : "bg-white/[0.04] border-white/15 hover:bg-white/[0.08]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                                active ? "border-emerald-400 bg-emerald-400" : "border-white/40"
                              }`}
                              aria-hidden="true"
                            >
                              {active && <span className="h-1.5 w-1.5 rounded-full bg-[#071e16]" />}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-white leading-snug">{opt.title}</div>
                          <div className="text-[11px] text-emerald-100/70 mt-0.5">{opt.sub}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Expensify Pill Email Input + CTA */}
                <form
                  onSubmit={handleHeroStart}
                  className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-0 sm:bg-white sm:rounded-full sm:p-1.5 max-w-xl shadow-lg shadow-black/20"
                >
                  <label htmlFor="hero-email-input" className="sr-only">
                    Email kerja Anda
                  </label>
                  <input
                    id="hero-email-input"
                    type="email"
                    placeholder="Masukkan email kerja Anda..."
                    value={heroEmail}
                    onChange={(e) => setHeroEmail(e.target.value)}
                    className="flex-1 rounded-full bg-white text-[#132a23] placeholder:text-[#6b7a74] px-5 py-3 sm:py-2.5 text-sm outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#062016] font-bold text-sm px-6 py-3 sm:py-2.5 transition-colors shrink-0 cursor-pointer"
                  >
                    <span>Mulai Pilot Gratis</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>

                {/* Google Quick Sign-Up + Live Preview */}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-emerald-100/80">
                  <Link
                    href="/login?mode=register"
                    className="inline-flex items-center gap-2 hover:text-white transition-colors"
                  >
                    <span>Atau daftar cepat dengan</span>
                    <span className="h-7 w-7 rounded-full bg-white flex items-center justify-center shadow-xs">
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3a7.17 7.17 0 0 1-10.67-3.76H1.4v3.09A12 12 0 0 0 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.39 14.33A7.22 7.22 0 0 1 5.01 12c0-.81.14-1.6.38-2.33V6.58H1.4A12 12 0 0 0 0 12c0 1.94.46 3.77 1.4 5.42l3.99-3.09Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.4 6.58l3.99 3.09A7.16 7.16 0 0 1 12 4.77Z"
                        />
                      </svg>
                    </span>
                  </Link>

                  <span className="text-white/25 hidden sm:inline">|</span>

                  <button
                    type="button"
                    onClick={onEnterPreview}
                    className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 hover:text-emerald-200 transition-colors cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>Coba Preview Tanpa Login</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Human-Centric Cutout Contractor Portrait + Floating BinaCost UI Cards */}
              <div className="lg:col-span-5 relative flex items-end justify-center self-stretch min-h-[460px] sm:min-h-[540px] lg:min-h-[580px]">
                {/* Soft emerald halo behind portrait */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-8 left-1/2 -translate-x-1/2 h-[360px] w-[360px] sm:h-[430px] sm:w-[430px] rounded-full bg-gradient-to-tr from-emerald-500/25 via-teal-400/15 to-transparent blur-2xl"
                />

                {/* Cutout Portrait (Transparent PNG) — aligned top-to-bottom with left column */}
                <img
                  src="/images/hero-contractor.png"
                  alt="Owner dan Project Manager Kontraktor Indonesia menggunakan BinaCost"
                  className="relative z-10 h-[460px] sm:h-[540px] lg:h-[600px] xl:h-[620px] w-auto object-contain object-bottom select-none drop-shadow-[0_24px_38px_rgba(0,0,0,0.45)]"
                />

                {/* Floating UI Card 1: Indikasi Boncos Dini (Shoulder/Chest Right, zero face overlap) */}
                <div className="hidden sm:block absolute top-[34%] -right-2 xl:-right-6 z-20 w-[205px] rounded-xl bg-white text-[#132a23] p-3.5 shadow-2xl shadow-black/35 border border-white/60">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#52605b]">
                      Indikasi Boncos
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                      <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                      +10.8%
                    </span>
                  </div>
                  <div className="space-y-1.5 text-[11px]">
                    <div>
                      <div className="flex justify-between font-semibold">
                        <span className="text-[#52605b]">Progres Fisik</span>
                        <span className="text-[#0f766e] tabular-nums">58.0%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#eef0ec] mt-1 overflow-hidden">
                        <div className="h-full w-[58%] rounded-full bg-[#0f766e]" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-semibold">
                        <span className="text-[#52605b]">Serapan RAP</span>
                        <span className="text-red-600 tabular-nums">68.8%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#eef0ec] mt-1 overflow-hidden">
                        <div className="h-full w-[68.8%] rounded-full bg-red-600" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating UI Card 2: Saldo Kas & Status Pos (Bottom-Left) */}
                <div className="absolute bottom-6 left-0 lg:-left-6 z-20 w-[215px] rounded-xl bg-[#0e2d22]/95 backdrop-blur-md text-white p-3.5 shadow-2xl shadow-black/40 border border-emerald-400/25">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-emerald-200/80">
                    <span>PRJ-2601 • Kemang</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                      Live
                    </span>
                  </div>
                  <div className="mt-1.5 text-lg font-bold tabular-nums text-white">
                    Rp 70.000.000
                  </div>
                  <div className="text-[11px] text-emerald-100/75">Saldo Kas Proyek Aktif</div>
                  <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[10px]">
                    <span className="text-emerald-100/80">Upah Harian</span>
                    <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-200 font-bold border border-red-400/30">
                      Boncos 117%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Trust Bar (Expensify signature strip) */}
          <div className="relative z-20 bg-[#0b2a20] border-t border-white/10 py-3.5 px-4 sm:px-6">
            <div className="max-w-[1180px] mx-auto flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-medium text-emerald-100/90 text-center">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Gratis Pilot 30 Hari Tanpa Kartu Kredit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Isolasi Data Perusahaan (RLS) &amp; Enkripsi HTTPS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Siap Pakai untuk Pemborong, CV &amp; PT Konstruksi
              </span>
            </div>
          </div>
        </section>

        {/* LIVE PRODUCT SHOWCASE WINDOW */}
        <section id="preview-sistem" className="py-14 sm:py-20 px-4 sm:px-6">
          <div className="max-w-[1160px] mx-auto">
            <div className="max-w-2xl mx-auto text-center mb-10">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0f766e]">
                Tampilan Dashboard BinaCost
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#132a23]">
                Satu layar untuk lihat kesehatan biaya &amp; kas seluruh proyek
              </h2>
            </div>

            <div className="rounded-2xl border border-[#dce2da] bg-white shadow-xl shadow-[#132a23]/5 overflow-hidden">
              {/* Browser Chrome Bar */}
              <div className="px-4 py-3 bg-[#132a23] text-emerald-100/80 flex items-center justify-between gap-3 border-b border-white/10">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
                </div>
                <div className="px-3 py-1 rounded-md bg-white/10 text-[11px] font-medium text-white/90 tracking-wide truncate">
                  binacost.web.id — PRJ-2601 • Rumah Tinggal 2 Lantai Kemang
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-200 text-[11px] font-semibold border border-red-400/30 shrink-0">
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
                      className="text-xs font-semibold text-[#0f766e] hover:underline inline-flex items-center gap-1 cursor-pointer"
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

        {/* HUMAN-CENTRIC SITE MANAGER FIELD WORKFLOW SPOTLIGHT */}
        <section className="py-16 sm:py-20 px-4 sm:px-6">
          <div className="max-w-[1160px] mx-auto">
            <div className="rounded-3xl bg-gradient-to-br from-[#ebf3ee] via-white to-[#f6f7f5] border border-[#dce2da] overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                {/* Left: Cutout Site Manager Portrait with Floating Mobile Status */}
                <div className="lg:col-span-5 relative flex items-end justify-center pt-10 px-6 bg-gradient-to-t from-[#dfece4] to-transparent min-h-[380px] sm:min-h-[430px]">
                  <img
                    src="/images/site-manager.png"
                    alt="Site Manager Kontraktor Indonesia melaporkan progres proyek dari HP"
                    className="relative z-10 h-[360px] sm:h-[410px] w-auto object-contain object-bottom select-none drop-shadow-[0_18px_28px_rgba(19,42,35,0.18)]"
                  />

                  {/* Floating Field Update Pill */}
                  <div className="absolute bottom-5 right-4 sm:right-6 z-20 rounded-xl bg-white/95 backdrop-blur-sm border border-[#dce2da] shadow-lg p-3 w-[205px]">
                    <div className="flex items-center justify-between text-[10px] font-bold text-[#0f766e]">
                      <span className="inline-flex items-center gap-1">
                        <Smartphone className="h-3 w-3" aria-hidden="true" />
                        Input HP Lapangan
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                        Minggu 19
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-[#52605b]">Progres Fisik</span>
                      <span className="text-base font-bold text-[#132a23] tabular-nums">72.0%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#eef0ec] mt-1 overflow-hidden">
                      <div className="h-full w-[72%] rounded-full bg-[#0f766e]" />
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 text-[10px] text-[#52605b]">
                      <Camera className="h-3 w-3 text-[#0f766e]" aria-hidden="true" />
                      <span>Foto dokumentasi terlampir</span>
                    </div>
                  </div>
                </div>

                {/* Right: Field Workflow Copy */}
                <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#0f766e] mb-4">
                    <HardHat className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Khusus Tim Lapangan &amp; Site Manager</span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#132a23] leading-snug">
                    Site Manager lapor dari HP dalam 30 detik. Margin Owner tetap aman terkunci.
                  </h2>

                  <p className="mt-3 text-sm sm:text-base text-[#52605b] leading-relaxed">
                    Tidak perlu lagi kejar-kejaran laporan di grup WhatsApp. Site Manager cukup geser slider progres fisik dan foto kondisi lapangan dari HP — dashboard Owner langsung menghitung ulang budget wajar secara real-time.
                  </p>

                  <ul className="mt-6 space-y-3 text-sm text-[#132a23]">
                    {[
                      "Simulasi dampak progres ke Cost Control langsung terlihat sebelum disimpan.",
                      "Foto progres tersimpan di storage privat perusahaan (Signed URL terenkripsi).",
                      "Hak akses ketat: Site Manager tidak bisa melihat Nilai SPK, kontrak, atau margin Owner.",
                    ].map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-[#0f766e] shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="font-medium">{point}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onEnterPreview}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#132a23] text-white text-sm font-semibold hover:bg-[#1c3d33] transition-colors cursor-pointer"
                    >
                      <span>Coba Mode Site Manager di Preview</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 CORE FEATURES BENTO GRID */}
        <section id="fitur" className="pb-16 sm:pb-20 px-4 sm:px-6">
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
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-sm font-bold text-[#132a23] hover:bg-[#fafbf9] transition-colors cursor-pointer"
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
          <div className="max-w-[1160px] mx-auto rounded-2xl bg-[#071e16] text-white p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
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
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 text-white text-sm font-semibold hover:bg-white/15 border border-white/15 transition-colors cursor-pointer"
              >
                <Printer className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>Lihat Demo Interaktif</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* PROPER B2B SAAS DEEP EMERALD FOOTER */}
      <footer className="bg-[#071e16] text-emerald-100/80 border-t border-white/10">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
            {/* Brand & Positioning */}
            <div className="lg:col-span-4 space-y-4">
              <Link href="/" className="inline-block" aria-label="BinaCost Beranda">
                <BinaCostLogo variant="full" theme="dark" />
              </Link>
              <p className="text-xs sm:text-sm text-emerald-100/75 leading-relaxed max-w-xs">
                Aplikasi Cost Control RAB vs RAP 8 pos biaya untuk kontraktor, pemborong, dan CV/PT konstruksi Indonesia.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-medium text-emerald-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                <span>Isolasi Data Perusahaan (RLS) • HTTPS</span>
              </div>
            </div>

            {/* Produk */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
                Produk
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <a href="#preview-sistem" className="hover:text-white transition-colors">
                    Tampilan Dashboard
                  </a>
                </li>
                <li>
                  <a href="#perbandingan" className="hover:text-white transition-colors">
                    Excel vs BinaCost
                  </a>
                </li>
                <li>
                  <a href="#fitur" className="hover:text-white transition-colors">
                    Fitur Utama 8 Pos
                  </a>
                </li>
                <li>
                  <a href="#harga" className="hover:text-white transition-colors">
                    Harga &amp; Pilot 30 Hari
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-white transition-colors">
                    Pertanyaan Umum (FAQ)
                  </a>
                </li>
              </ul>
            </div>

            {/* Akses Aplikasi */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
                Akses Cepat
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link href="/login" className="hover:text-white transition-colors">
                    Masuk Akun
                  </Link>
                </li>
                <li>
                  <Link href="/login?mode=register" className="hover:text-white transition-colors">
                    Daftar Pilot Gratis
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-white transition-colors">
                    Preview Tanpa Login
                  </Link>
                </li>
              </ul>
            </div>

            {/* Komunitas & Info */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
                Ikuti &amp; Hubungi
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <a
                    href="https://wa.me/6285119527587?text=Halo%20BinaCost%2C%20saya%20ingin%20tanya%20tentang%20Cost%20Control%20proyek%20konstruksi"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-emerald-300 hover:text-emerald-200 font-medium transition-colors"
                  >
                    <span>WhatsApp +62 851-1952-7587</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.instagram.com/binacost.id/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-emerald-300 hover:text-emerald-200 font-medium transition-colors"
                  >
                    <span>Instagram @binacost.id</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
                <li className="text-xs text-emerald-100/70 leading-relaxed pt-1">
                  Butuh bantuan migrasi template Excel proyek Anda? Chat WhatsApp kami atau daftar Pilot 30 Hari untuk onboarding langsung.
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Legal Strip */}
          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-100/60">
            <p>&copy; {new Date().getFullYear()} BinaCost (binacost.web.id). Seluruh hak cipta dilindungi.</p>
            <p>Dirancang khusus untuk kontraktor Indonesia &bull; Pilot 30 hari tanpa kartu kredit</p>
          </div>
        </div>
      </footer>

      {/* Fixed Floating WhatsApp Button (Bottom Right) */}
      <a
        href="https://wa.me/6285119527587?text=Halo%20BinaCost%2C%20saya%20ingin%20tanya%20tentang%20Cost%20Control%20proyek%20konstruksi"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Hubungi BinaCost via WhatsApp"
        title="Chat WhatsApp BinaCost"
        className="fixed bottom-5 right-5 z-50 group inline-flex items-center gap-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white p-3.5 sm:px-4 sm:py-3 shadow-lg shadow-black/25 hover:shadow-xl hover:-translate-y-0.5 transition-all"
      >
        <svg
          className="h-6 w-6 shrink-0 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.91c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.87 11.87 0 0 0 5.73 1.46h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.18-3.47-8.4Zm-8.46 18.3h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.87 9.87 0 0 1-1.52-5.23c0-5.46 4.45-9.9 9.93-9.9 2.65 0 5.14 1.03 7.01 2.91a9.84 9.84 0 0 1 2.9 7c0 5.47-4.45 9.86-9.91 9.86Zm5.44-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
        </svg>
        <span className="hidden sm:inline text-xs font-bold tracking-wide pr-0.5">
          Chat WhatsApp
        </span>
      </a>
    </div>
  );
}
