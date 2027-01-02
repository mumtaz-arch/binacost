"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Play,
  ShieldCheck,
} from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { useCashFlow } from "@/context/CashFlowContext";
import { BinaCostLogo } from "@/components/BinaCostLogo";
import {
  translateAuthError,
  validateEmail,
  validatePassword,
  validateText,
} from "@/lib/validators";

const RIGHT_BENEFITS = [
  "Kontrol RAB vs RAP di 8 pos biaya standar kontraktor Indonesia",
  "Alarm Indikasi Boncos Dini (Progres Fisik vs Serapan Biaya)",
  "Update progres & foto lapangan dari HP oleh Site Manager",
  "Hak akses multi-role — margin Owner terkunci dari tim lapangan",
  "Import template Excel (.xlsx) & cetak laporan PDF 1 halaman",
];

export default function LoginPage() {
  const router = useRouter();
  const { refreshCloudData, showToast } = useCashFlow();

  const [mode, setMode] = useState<"login" | "register">("login");

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "register") {
        setMode("register");
      }
      const prefillEmail = params.get("email");
      if (prefillEmail) {
        setEmail(prefillEmail.trim());
      }
    } catch {
      // Ignore URL parse issues
    }
  }, []);

  const [companyName, setCompanyName] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [touched, setTouched] = useState<{
    companyName: boolean;
    fullName: boolean;
    email: boolean;
    password: boolean;
  }>({
    companyName: false,
    fullName: false,
    email: false,
    password: false,
  });

  const companyCheck = validateText(
    companyName,
    "Nama perusahaan",
    100,
    true,
    2,
    "PT Bangun Karya Mandiri"
  );
  const nameCheck = validateText(fullName, "Nama lengkap", 100, true, 2, "Budi Santoso");
  const emailCheck = validateEmail(email);
  const passwordCheck = validatePassword(password);

  const companyError =
    mode === "register" && touched.companyName && !companyCheck.ok ? companyCheck.error : "";
  const nameError =
    mode === "register" && touched.fullName && !nameCheck.ok ? nameCheck.error : "";
  const emailError = touched.email && !emailCheck.ok ? emailCheck.error : "";
  const passwordError = touched.password && !passwordCheck.ok ? passwordCheck.error : "";

  const isFormValid =
    emailCheck.ok &&
    passwordCheck.ok &&
    (mode === "login" || (companyCheck.ok && nameCheck.ok));

  const switchMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setErrorMsg("");
    setTouched({
      companyName: false,
      fullName: false,
      email: false,
      password: false,
    });
  };

  const handleBackToLanding = () => {
    try {
      window.sessionStorage.removeItem("binacost_preview_mode");
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event("binacost:exit-preview"));
    router.push("/");
  };

  const handleGoogleLogin = async () => {
    setErrorMsg("");
    const supabase = getSupabaseClient();
    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg("Konfigurasi Supabase belum tersedia di environment ini.");
      return;
    }

    setOauthLoading(true);
    try {
      const redirectTo = `${window.location.origin}/`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        setErrorMsg(translateAuthError(error.message));
        setOauthLoading(false);
      }
    } catch {
      setErrorMsg("Gagal memulai login Google. Coba lagi sebentar.");
      setOauthLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setTouched({
      companyName: true,
      fullName: true,
      email: true,
      password: true,
    });

    if (!isFormValid) {
      setErrorMsg("Periksa kembali kolom yang masih bertanda merah di atas.");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg("Konfigurasi Supabase belum tersedia di environment ini.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: emailCheck.ok ? emailCheck.value : email.trim().toLowerCase(),
          password,
        });
        if (error) {
          setErrorMsg(translateAuthError(error.message));
          return;
        }
        await refreshCloudData();
        showToast("Berhasil masuk ke workspace BinaCost");
        router.push("/");
      } else {
        const cleanCompany = companyCheck.ok ? companyCheck.value : companyName.trim();
        const cleanName = nameCheck.ok ? nameCheck.value : fullName.trim();
        const cleanEmail = emailCheck.ok ? emailCheck.value : email.trim().toLowerCase();

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              company_name: cleanCompany,
              full_name: cleanName,
            },
          },
        });
        if (error) {
          setErrorMsg(translateAuthError(error.message));
          return;
        }

        if (data.session) {
          await supabase.rpc("bootstrap_workspace", {
            p_company_name: cleanCompany,
            p_full_name: cleanName,
          });
          await refreshCloudData();
          showToast("Workspace pilot 30 hari siap digunakan");
          router.push("/");
        } else {
          showToast(
            "Akun berhasil dibuat. Silakan cek email verifikasi atau langsung masuk.",
            "info"
          );
          switchMode("login");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const fieldBorder = (hasErr: boolean, isValid: boolean, isTouched: boolean) =>
    hasErr
      ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-2 focus:ring-red-100"
      : isTouched && isValid
      ? "border-emerald-400 focus:border-[#0f766e] focus:ring-2 focus:ring-emerald-100"
      : "border-[#d6dbd4] focus:border-[#0f766e] focus:ring-2 focus:ring-emerald-100";

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#132a23]">
      {/* Minimal Top Bar (Calendly-style) */}
      <header className="h-16 border-b border-[#e4e7e2] bg-white px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
        <button
          type="button"
          onClick={handleBackToLanding}
          title="Kembali ke Beranda BinaCost"
          className="text-left hover:opacity-90 transition-opacity cursor-pointer"
        >
          <BinaCostLogo variant="full" theme="light" />
        </button>

        <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
          <button
            type="button"
            onClick={handleBackToLanding}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-[#52605b] hover:text-[#132a23] hover:bg-[#f6f7f5] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Beranda</span>
          </button>
          <Link
            href="/?preview=1"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#d6dbd4] font-semibold text-[#132a23] hover:bg-[#f6f7f5] transition-colors"
          >
            <Play className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
            <span className="hidden sm:inline">Preview Tanpa Login</span>
            <span className="sm:hidden">Preview</span>
          </Link>
        </div>
      </header>

      {/* Full-Viewport 2-Column Split (Calendly-inspired) */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Column: Clean Focused Auth Form */}
        <section className="lg:col-span-6 flex items-center justify-center px-5 py-10 sm:px-10 lg:px-14 bg-white">
          <div className="w-full max-w-[420px]">
            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#132a23]">
                {mode === "login" ? "Masuk ke Workspace" : "Buat Akun Pilot Gratis"}
              </h1>
              <p className="mt-1.5 text-sm text-[#52605b]">
                {mode === "login"
                  ? "Pantau RAB vs RAP, kas proyek, dan progres lapangan Anda."
                  : "Tanpa kartu kredit. Akses penuh 30 hari, upgrade kapan saja."}
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#f6f7f5] border border-[#e4e7e2] mb-6">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === "login"
                    ? "bg-white text-[#132a23] shadow-xs"
                    : "text-[#52605b] hover:text-[#132a23]"
                }`}
              >
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === "register"
                    ? "bg-white text-[#132a23] shadow-xs"
                    : "text-[#52605b] hover:text-[#132a23]"
                }`}
              >
                Daftar Pilot 30 Hari
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {mode === "register" && (
                <>
                  <div>
                    <label htmlFor="reg-company" className="block text-xs font-semibold text-[#132a23] mb-1.5">
                      Nama Perusahaan Kontraktor
                    </label>
                    <input
                      id="reg-company"
                      type="text"
                      required
                      maxLength={100}
                      placeholder="Contoh: PT Bangun Karya Mandiri"
                      value={companyName}
                      onChange={(e) => {
                        setCompanyName(e.target.value);
                        if (!touched.companyName) setTouched((t) => ({ ...t, companyName: true }));
                      }}
                      onBlur={() => setTouched((t) => ({ ...t, companyName: true }))}
                      aria-invalid={Boolean(companyError)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-all ${fieldBorder(
                        Boolean(companyError),
                        companyCheck.ok,
                        touched.companyName
                      )}`}
                    />
                    {companyError && (
                      <p className="mt-1 flex items-start gap-1.5 text-[11px] font-medium text-red-700">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{companyError}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-semibold text-[#132a23] mb-1.5">
                      Nama Lengkap Owner
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      maxLength={100}
                      placeholder="Contoh: Budi Santoso"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (!touched.fullName) setTouched((t) => ({ ...t, fullName: true }));
                      }}
                      onBlur={() => setTouched((t) => ({ ...t, fullName: true }))}
                      aria-invalid={Boolean(nameError)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-all ${fieldBorder(
                        Boolean(nameError),
                        nameCheck.ok,
                        touched.fullName
                      )}`}
                    />
                    {nameError && (
                      <p className="mt-1 flex items-start gap-1.5 text-[11px] font-medium text-red-700">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{nameError}</span>
                      </p>
                    )}
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#132a23] mb-1.5">
                  Email Kerja
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="nama@gmail.com atau nama@perusahaan.co.id"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (!touched.email) setTouched((t) => ({ ...t, email: true }));
                  }}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  aria-invalid={Boolean(emailError)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-all ${fieldBorder(
                    Boolean(emailError),
                    emailCheck.ok,
                    touched.email
                  )}`}
                />
                {emailError ? (
                  <p className="mt-1 flex items-start gap-1.5 text-[11px] font-medium text-red-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{emailError}</span>
                  </p>
                ) : touched.email && emailCheck.ok ? (
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Format email valid</span>
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#132a23] mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    maxLength={72}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    placeholder="Minimal 6 karakter"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (!touched.password) setTouched((t) => ({ ...t, password: true }));
                    }}
                    onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                    aria-invalid={Boolean(passwordError)}
                    className={`w-full rounded-xl border pl-3.5 pr-10 py-2.5 text-sm outline-none transition-all ${fieldBorder(
                      Boolean(passwordError),
                      passwordCheck.ok,
                      touched.password
                    )}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                    title={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                    className="absolute inset-y-0 right-0 flex items-center justify-center px-3 text-[#52605b] hover:text-[#132a23] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {passwordError ? (
                  <p className="mt-1 flex items-start gap-1.5 text-[11px] font-medium text-red-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{passwordError}</span>
                  </p>
                ) : touched.password && passwordCheck.ok ? (
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Kata sandi memenuhi syarat</span>
                  </p>
                ) : null}
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || oauthLoading}
                className="w-full py-3 px-4 rounded-xl bg-[#0f766e] text-white text-sm font-semibold hover:bg-[#0d625c] disabled:opacity-60 min-h-[46px] inline-flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>
                  {loading
                    ? "Memproses..."
                    : mode === "login"
                    ? "Lanjut dengan Email"
                    : "Buat Workspace Pilot 30 Hari"}
                </span>
              </button>
            </form>

            {/* OR Divider */}
            <div className="relative flex items-center justify-center my-5">
              <div className="w-full border-t border-[#e4e7e2]" />
              <span className="bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-[#6b7a74] shrink-0">
                atau
              </span>
              <div className="w-full border-t border-[#e4e7e2]" />
            </div>

            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={oauthLoading || loading}
              className="w-full py-2.5 px-4 rounded-xl bg-white border border-[#d6dbd4] text-[#132a23] text-sm font-semibold hover:bg-[#f6f7f5] disabled:opacity-60 min-h-[46px] inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
              <span>
                {oauthLoading
                  ? "Menghubungkan ke Google..."
                  : mode === "login"
                  ? "Lanjutkan dengan Google"
                  : "Daftar Cepat dengan Google"}
              </span>
            </button>

            {/* Bottom Toggle */}
            <div className="mt-6 text-center text-xs text-[#52605b]">
              {mode === "login" ? (
                <>
                  Belum punya workspace?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="font-bold text-[#0f766e] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>Daftar Pilot 30 Hari</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <>
                  Sudah punya akun?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-bold text-[#0f766e] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>Masuk di sini</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Right Column: Calm High-Trust Benefits Panel (Calendly-style) */}
        <aside className="lg:col-span-6 bg-[#f3f7f4] border-t lg:border-t-0 lg:border-l border-[#e4e7e2] flex items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-[460px]">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/80 border border-emerald-200 text-xs font-bold text-[#0f766e]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              Pilot Gratis 30 Hari • All-in Tim
            </span>

            <h2 className="mt-5 text-2xl sm:text-[28px] font-bold tracking-tight text-[#132a23] leading-snug">
              Kendalikan biaya proyek tanpa ribet rumus Excel lagi
            </h2>

            <ul className="mt-6 space-y-3.5 text-sm text-[#132a23]">
              {RIGHT_BENEFITS.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="h-5 w-5 rounded-full bg-emerald-100 text-[#0f766e] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="leading-relaxed font-medium text-[#243b33]">{item}</span>
                </li>
              ))}
            </ul>

            {/* Compact Trust & Pricing Reassurance Card */}
            <div className="mt-9 rounded-2xl bg-[#071e16] text-white p-5 shadow-md">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Keamanan Data Perusahaan Terisolasi (RLS)</span>
              </div>
              <p className="mt-2 text-xs text-emerald-100/80 leading-relaxed">
                Setiap perusahaan kontraktor mendapat workspace terpisah dengan enkripsi HTTPS, HSTS, dan penyimpanan foto privat.
              </p>
              <div className="mt-4 pt-3.5 border-t border-white/10 grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-sm font-bold text-white tabular-nums">30 Hari</div>
                  <div className="text-[10px] text-emerald-200/75">Pilot Gratis</div>
                </div>
                <div className="border-x border-white/10">
                  <div className="text-sm font-bold text-emerald-400 tabular-nums">Rp 199rb</div>
                  <div className="text-[10px] text-emerald-200/75">/bln all-in</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-white">Multi-Role</div>
                  <div className="text-[10px] text-emerald-200/75">Owner–Site</div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
