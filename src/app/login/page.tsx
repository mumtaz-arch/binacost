"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock } from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { useCashFlow } from "@/context/CashFlowContext";
import { BinaCostLogo } from "@/components/BinaCostLogo";

export default function LoginPage() {
  const router = useRouter();
  const { refreshCloudData, showToast } = useCashFlow();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [companyName, setCompanyName] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const supabase = getSupabaseClient();
    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg("Konfigurasi Supabase belum tersedia di environment ini.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        await refreshCloudData();
        showToast("Berhasil masuk ke workspace BinaCost");
        router.push("/");
      } else {
        if (!companyName.trim() || !fullName.trim()) {
          setErrorMsg("Nama perusahaan dan nama lengkap wajib diisi.");
          return;
        }
        if (password.length < 6) {
          setErrorMsg("Kata sandi minimal 6 karakter.");
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              company_name: companyName.trim(),
              full_name: fullName.trim(),
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }

        if (data.session) {
          await supabase.rpc("bootstrap_workspace", {
            p_company_name: companyName.trim(),
            p_full_name: fullName.trim(),
          });
          await refreshCloudData();
          showToast("Workspace pilot 30 hari siap digunakan");
          router.push("/");
        } else {
          showToast(
            "Akun berhasil dibuat. Silakan cek email verifikasi atau langsung masuk.",
            "info"
          );
          setMode("login");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7f5] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-2xl overflow-hidden bg-white border border-[#e4e7e2] shadow-sm">
        {/* Left Brand Context Panel */}
        <div className="md:col-span-5 bg-[#132a23] text-white p-7 sm:p-8 flex flex-col justify-between gap-8">
          <div>
            <BinaCostLogo variant="full" theme="dark" />

            <h1 className="text-2xl font-bold tracking-tight mt-8 leading-snug">
              Kendalikan RAB vs RAP dan Cegah Boncos Lebih Awal
            </h1>
            <p className="text-xs text-emerald-100/80 mt-3 leading-relaxed">
              Workspace terpisah untuk setiap perusahaan kontraktor. Dilengkapi 3 role default (Owner, Admin Proyek, Site Manager) dan pengaturan custom role group.
            </p>
          </div>

          <ul className="space-y-2.5 text-xs text-emerald-100/90">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Pilot gratis 30 hari, data tersimpan aman di cloud</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Struktur 8 pos biaya sesuai template Excel proyek</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Mobile-friendly untuk input progres Site Manager</span>
            </li>
          </ul>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-7 sm:p-8 flex flex-col justify-center">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#f6f7f5] border border-[#e4e7e2] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg("");
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === "login"
                  ? "bg-white text-[#132a23] shadow-xs"
                  : "text-[#52605b] hover:text-[#132a23]"
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMsg("");
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === "register"
                  ? "bg-white text-[#132a23] shadow-xs"
                  : "text-[#52605b] hover:text-[#132a23]"
              }`}
            >
              Daftar Pilot 30 Hari
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label htmlFor="reg-company" className="block text-xs font-semibold mb-1">
                    Nama Perusahaan Kontraktor
                  </label>
                  <input
                    id="reg-company"
                    type="text"
                    required
                    placeholder="Contoh: PT Bangun Karya Mandiri"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-semibold mb-1">
                    Nama Lengkap Owner
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    placeholder="Nama Anda"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2.5 text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold mb-1">
                Email Kerja
              </label>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="nama@perusahaan.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold mb-1">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] pl-3 pr-10 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  title={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  className="absolute inset-y-0 right-0 flex items-center justify-center px-3 text-[#52605b] hover:text-[#132a23]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#0d625c] disabled:opacity-60 min-h-[44px] inline-flex items-center justify-center gap-2"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {loading
                ? "Memproses..."
                : mode === "login"
                ? "Masuk ke Workspace"
                : "Buat Workspace Pilot 30 Hari"}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#eef0ec] flex items-center justify-between text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-semibold text-[#52605b] hover:text-[#132a23]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke Preview Tanpa Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
