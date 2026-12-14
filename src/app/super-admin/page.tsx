"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Building2, CheckCircle2, Clock, Lock, RefreshCw, ShieldAlert } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";
import { useCashFlow } from "@/context/CashFlowContext";

interface TenantSummary {
  id: string;
  name: string;
  planStatus: "pilot" | "active" | "expired";
  trialEndsAt: string;
  trialDaysLeft: number;
  createdAt: string;
  ownerName: string;
  ownerEmail: string;
  memberCount: number;
  projectCount: number;
  expenseCount: number;
  progressCount: number;
}

export default function SuperAdminPage() {
  const { auth, showToast } = useCashFlow();
  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadTenants = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const supabase = getSupabaseClient();
      if (!supabase) {
        setErrorMsg("Konfigurasi Supabase belum tersedia.");
        return;
      }
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        setErrorMsg("Silakan masuk terlebih dahulu dengan akun Super Admin Anda.");
        return;
      }

      const res = await fetch("/api/super-admin/tenants", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = (await res.json()) as { tenants?: TenantSummary[]; error?: string };
      if (!res.ok) {
        setErrorMsg(json.error ?? "Akses ditolak.");
        return;
      }
      setTenants(json.tenants ?? []);
    } catch {
      setErrorMsg("Gagal memuat daftar workspace pelanggan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTenants();
  }, [loadTenants, auth.isAuthenticated]);

  const handleAction = async (
    companyId: string,
    action: "activate" | "extend_pilot_30" | "expire"
  ) => {
    setBusyId(companyId);
    try {
      const supabase = getSupabaseClient();
      const token = (await supabase?.auth.getSession())?.data.session?.access_token;
      if (!token) return;

      const res = await fetch("/api/super-admin/tenants", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ companyId, action }),
      });

      if (!res.ok) {
        showToast("Gagal memperbarui status workspace", "info");
        return;
      }

      showToast(
        action === "activate"
          ? "Langganan workspace diaktifkan"
          : action === "extend_pilot_30"
          ? "Masa pilot diperpanjang +30 hari"
          : "Workspace dikunci ke mode Read-Only (Expired)"
      );
      await loadTenants();
    } finally {
      setBusyId(null);
    }
  };

  if (!loading && errorMsg) {
    return (
      <div className="max-w-lg mx-auto mt-10 rounded-xl bg-white border border-[#e4e7e2] p-8 text-center space-y-4">
        <div className="h-12 w-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-[#132a23]">Panel Khusus Super Admin</h1>
        <p className="text-sm text-[#52605b]">{errorMsg}</p>
        <div className="flex justify-center gap-2 pt-2">
          <Link
            href="/login"
            className="rounded-lg bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Masuk Akun Super Admin
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-[#d6dbd4] px-4 py-2.5 text-sm font-semibold text-[#132a23]"
          >
            Kembali
          </Link>
        </div>
      </div>
    );
  }

  const totalCompanies = tenants.length;
  const activeCount = tenants.filter((t) => t.planStatus === "active").length;
  const pilotCount = tenants.filter((t) => t.planStatus === "pilot").length;
  const totalUsers = tenants.reduce((s, t) => s + t.memberCount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0f766e]">PLATFORM CONTROL</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#132a23] mt-0.5">
            Super Admin | Monitoring Pelanggan CashFlow
          </h1>
          <p className="text-sm text-[#52605b] mt-1">
            Pantau aktivitas proyek pilot, sisa hari uji coba, dan kontrol aktivasi langganan semua perusahaan.
          </p>
        </div>

        <button
          type="button"
          onClick={loadTenants}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#d6dbd4] px-3.5 py-2.5 text-sm font-semibold text-[#132a23] hover:bg-[#f6f7f5] min-h-[44px] self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Muat Ulang
        </button>
      </div>

      {/* Platform KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
          <div className="text-xs text-[#52605b]">Total Perusahaan</div>
          <div className="text-2xl font-bold tabular-nums mt-1">{totalCompanies}</div>
        </div>
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
          <div className="text-xs text-[#52605b]">Dalam Masa Pilot</div>
          <div className="text-2xl font-bold tabular-nums text-amber-700 mt-1">{pilotCount}</div>
        </div>
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
          <div className="text-xs text-[#52605b]">Langganan Aktif</div>
          <div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">{activeCount}</div>
        </div>
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-4">
          <div className="text-xs text-[#52605b]">Total Akun User</div>
          <div className="text-2xl font-bold tabular-nums mt-1">{totalUsers}</div>
        </div>
      </section>

      {/* Tenants Table */}
      <section className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#eef0ec] flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#132a23]">Daftar Workspace Perusahaan</h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[#52605b]">Memuat data pelanggan...</div>
        ) : tenants.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#52605b]">
            Belum ada perusahaan yang mendaftar.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e4e7e2] bg-[#f9faf8] text-[11px] font-semibold text-[#52605b]">
                  <th className="py-3 px-4">Perusahaan & Owner</th>
                  <th className="py-3 px-4">Status Paket</th>
                  <th className="py-3 px-4 text-center">Akun</th>
                  <th className="py-3 px-4 text-center">Proyek</th>
                  <th className="py-3 px-4 text-center">Belanja</th>
                  <th className="py-3 px-4 text-center">Progres</th>
                  <th className="py-3 px-4 text-right">Kontrol Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0ec] text-sm">
                {tenants.map((t) => (
                  <tr key={t.id} className="hover:bg-[#f9faf8]">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#132a23]">{t.name}</div>
                      <div className="text-xs text-[#52605b]">
                        {t.ownerName} ({t.ownerEmail})
                      </div>
                      <div className="text-[11px] text-[#52605b] tabular-nums">
                        Daftar: {t.createdAt.slice(0, 10)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {t.planStatus === "active" ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200 px-2.5 py-1 text-xs font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Aktif
                        </span>
                      ) : t.planStatus === "pilot" ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200 px-2.5 py-1 text-xs font-semibold tabular-nums">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Pilot ({t.trialDaysLeft} hr)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-red-50 text-red-800 ring-1 ring-inset ring-red-200 px-2.5 py-1 text-xs font-semibold">
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          Expired (Read-Only)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center tabular-nums font-semibold">
                      {t.memberCount}
                    </td>
                    <td className="py-3.5 px-4 text-center tabular-nums font-semibold">
                      {t.projectCount}
                    </td>
                    <td className="py-3.5 px-4 text-center tabular-nums font-semibold text-[#0f766e]">
                      {t.expenseCount}
                    </td>
                    <td className="py-3.5 px-4 text-center tabular-nums font-semibold">
                      {t.progressCount}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === t.id || t.planStatus === "active"}
                          onClick={() => handleAction(t.id, "activate")}
                          className="rounded-lg bg-emerald-600 text-white px-2.5 py-1.5 text-xs font-semibold hover:bg-emerald-700 disabled:opacity-40"
                        >
                          Aktifkan
                        </button>
                        <button
                          type="button"
                          disabled={busyId === t.id}
                          onClick={() => handleAction(t.id, "extend_pilot_30")}
                          className="rounded-lg border border-[#d6dbd4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#132a23] hover:bg-[#f6f7f5] disabled:opacity-40"
                        >
                          +30 Hr
                        </button>
                        <button
                          type="button"
                          disabled={busyId === t.id || t.planStatus === "expired"}
                          onClick={() => handleAction(t.id, "expire")}
                          className="rounded-lg border border-red-200 bg-red-50 text-red-800 px-2.5 py-1.5 text-xs font-semibold hover:bg-red-100 disabled:opacity-40"
                        >
                          Kunci
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
