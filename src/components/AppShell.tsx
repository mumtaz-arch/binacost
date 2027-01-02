"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FolderPlus,
  HardHat,
  Home,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  ShieldEllipsis,
  Wallet,
  X,
} from "lucide-react";
import { useCashFlow } from "@/context/CashFlowContext";
import { COST_CATEGORIES, CostCategoryKey } from "@/types/costcontrol";
import { StatusPill } from "./StatusPill";
import { BinaCostLogo } from "./BinaCostLogo";
import { parsePositiveIDR, useEscapeKey, validateText } from "@/lib/validators";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    hydrated,
    loadingCloud,
    auth,
    activeRoleGroup,
    permissions,
    activeMetrics,
    allMetrics,
    toast,
    setActiveProjectId,
    setActiveRoleGroupId,
    addProject,
    signOut,
    resetDemoData,
  } = useCashFlow();

  const isSuperAdmin =
    (auth.isAuthenticated && auth.email?.toLowerCase() === "mumtaz.ntt@gmail.com") ||
    pathname === "/super-admin";

  useEffect(() => {
    if (isSuperAdmin && pathname !== "/super-admin" && pathname !== "/login") {
      router.replace("/super-admin");
    }
  }, [isSuperAdmin, pathname, router]);

  const [collapsed, setCollapsed] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem("cashflow_sidebar_collapsed") === "1") {
        setCollapsed(true);
      }
      const params = new URLSearchParams(window.location.search);
      if (params.get("preview") === "0") {
        setPreviewMode(false);
        window.sessionStorage.removeItem("binacost_preview_mode");
      } else if (
        params.get("preview") === "1" ||
        window.sessionStorage.getItem("binacost_preview_mode") === "1"
      ) {
        setPreviewMode(true);
        window.sessionStorage.setItem("binacost_preview_mode", "1");
      }
    } catch {
      // Ignore storage errors
    }
    const onEnterPreview = () => {
      setPreviewMode(true);
      try {
        window.sessionStorage.setItem("binacost_preview_mode", "1");
      } catch {
        // Ignore storage errors
      }
    };
    const onExitPreview = () => {
      setPreviewMode(false);
      try {
        window.sessionStorage.removeItem("binacost_preview_mode");
      } catch {
        // Ignore storage errors
      }
    };
    window.addEventListener("binacost:enter-preview", onEnterPreview);
    window.addEventListener("binacost:exit-preview", onExitPreview);
    return () => {
      window.removeEventListener("binacost:enter-preview", onEnterPreview);
      window.removeEventListener("binacost:exit-preview", onExitPreview);
    };
  }, [pathname]);

  const exitPreviewMode = () => {
    setPreviewMode(false);
    try {
      window.sessionStorage.removeItem("binacost_preview_mode");
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event("binacost:exit-preview"));
    router.push("/");
  };

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("cashflow_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const [showNewProject, setShowNewProject] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [formName, setFormName] = useState("");
  const [formClient, setFormClient] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formSiteManager, setFormSiteManager] = useState("");
  const [formSpk, setFormSpk] = useState("950000000");
  const [formRapPct, setFormRapPct] = useState("78");
  const [formError, setFormError] = useState("");

  useEscapeKey(showNewProject, () => setShowNewProject(false));

  // Full-bleed standalone layout for /login and public Landing Page (unauthenticated /)
  const isPublicLanding =
    pathname === "/" && hydrated && !loadingCloud && !auth.isAuthenticated && !previewMode;

  if (pathname === "/login" || isPublicLanding) {
    return (
      <>
        {children}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 rounded-lg bg-[#132a23] text-white px-4 py-3 text-sm font-medium shadow-lg border border-emerald-500/30 max-w-sm"
          >
            {toast.text}
          </div>
        )}
      </>
    );
  }

  const navItems = isSuperAdmin
    ? [
        {
          href: "/super-admin",
          label: "Kelola Pelanggan",
          mobileLabel: "Pelanggan",
          icon: ShieldEllipsis,
          visible: true,
        },
      ]
    : [
        { href: "/", label: "Ringkasan", mobileLabel: "Ringkasan", icon: LayoutDashboard, visible: true },
        { href: "/cost-control", label: "8 Pos RAP", mobileLabel: "8 Pos RAP", icon: Layers, visible: true },
        { href: "/expenses", label: "Pengeluaran Harian", mobileLabel: "Belanja", icon: ReceiptText, visible: true },
        { href: "/progress", label: "Progres Lapangan", mobileLabel: "Progres", icon: HardHat, visible: true },
        {
          href: "/cashflow",
          label: "Kas & Subkon",
          mobileLabel: "Kas",
          icon: Wallet,
          visible: permissions.canManageCashSubcon || permissions.canViewMargin,
        },
        {
          href: "/settings",
          label: "Pengaturan & Role",
          mobileLabel: "Setelan",
          icon: ShieldCheck,
          visible: true,
        },
      ].filter((item) => item.visible);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProject) return;
    setFormError("");

    const vName = validateText(formName, "Nama proyek", 120);
    if (!vName.ok) return setFormError(vName.error);
    const vClient = validateText(formClient, "Nama klien", 100);
    if (!vClient.ok) return setFormError(vClient.error);
    const vSpk = parsePositiveIDR(formSpk, "Nilai SPK", 1_000_000);
    if (!vSpk.ok) return setFormError(vSpk.error);

    const rapPct = Number(formRapPct);
    if (!Number.isFinite(rapPct) || rapPct < 40 || rapPct > 95) {
      return setFormError("Target Total RAP harus antara 40% sampai 95% dari SPK.");
    }

    const totalRapTarget = Math.round((vSpk.value * rapPct) / 100);
    const weights: Record<CostCategoryKey, number> = {
      upah_borong_bangunan: 0.27,
      upah_harian: 0.05,
      upah_borong_item: 0.08,
      supplier_terpasang: 0.16,
      material_bangunan: 0.34,
      penunjang_lain: 0.05,
      overhead_lingkungan: 0.025,
      overhead_lain: 0.025,
    };

    const rapByCategory = {} as Record<CostCategoryKey, number>;
    COST_CATEGORIES.forEach((c) => {
      rapByCategory[c.key] = Math.round(totalRapTarget * weights[c.key]);
    });

    setSavingProject(true);
    try {
      await addProject({
        code: `PRJ-${2601 + state.projects.length}`,
        name: vName.value,
        client: vClient.value,
        location: formLocation.trim().slice(0, 100) || "Jabodetabek",
        siteManager: formSiteManager.trim().slice(0, 80) || "Tim Lapangan",
        lt: 150,
        lb: 200,
        spkValue: vSpk.value,
        ppnRate: 11,
        pphRate: 2,
        alertThresholdPct: 90,
        startDate: new Date().toISOString().slice(0, 10),
        targetEndDate: "2027-06-30",
        status: "aktif",
        rapByCategory,
      });

      setFormName("");
      setFormClient("");
      setFormLocation("");
      setFormSiteManager("");
      setFormError("");
      setShowNewProject(false);
    } finally {
      setSavingProject(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7f5] text-[#132a23] flex flex-col lg:flex-row">
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#132a23] text-white border-r border-[#1f3d33] print:hidden transition-[width] duration-200 ${
          collapsed ? "lg:w-[76px]" : "lg:w-64"
        }`}
      >
        <div
          className={`pt-6 pb-5 border-b border-white/10 ${
            collapsed ? "px-3 flex justify-center" : "px-5"
          }`}
        >
          <Link
            href={isSuperAdmin ? "/super-admin" : "/"}
            onClick={(e) => {
              if (!isSuperAdmin && !auth.isAuthenticated) {
                e.preventDefault();
                exitPreviewMode();
              }
            }}
            title={
              isSuperAdmin
                ? "BinaCost Admin"
                : !auth.isAuthenticated
                ? "Kembali ke Halaman Utama BinaCost"
                : "BinaCost"
            }
            className="flex items-center gap-3"
          >
            <BinaCostLogo variant="icon" theme="dark" className="shrink-0 ring-1 ring-white/15 rounded-[14px]" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-base font-bold tracking-tight text-white truncate">
                  {isSuperAdmin
                    ? "BinaCost Admin"
                    : auth.isAuthenticated && auth.company
                    ? auth.company.name
                    : "BinaCost"}
                </div>
                <div className="text-[11px] text-emerald-200/80 truncate">
                  {isSuperAdmin
                    ? "Platform Super Admin"
                    : auth.isAuthenticated
                    ? auth.company?.planStatus === "active"
                      ? "Langganan Aktif"
                      : `Pilot ${auth.trialDaysLeft ?? 30} Hari Tersisa`
                    : "Cost Control Konstruksi"}
                </div>
              </div>
            )}
          </Link>
        </div>

        <nav aria-label="Menu utama" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={`flex items-center rounded-lg text-sm font-medium transition-colors ${
                  collapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5"
                } ${
                  active
                    ? "bg-[#0f766e] text-white"
                    : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className={`border-t border-white/10 space-y-2.5 ${collapsed ? "p-3" : "p-4"}`}>
          {!hydrated ? (
            <div className="h-10 rounded-lg bg-white/5 animate-pulse" aria-hidden="true" />
          ) : auth.isAuthenticated ? (
            collapsed ? (
              <button
                type="button"
                onClick={signOut}
                title="Keluar Akun"
                aria-label="Keluar Akun"
                className="w-full flex items-center justify-center p-2.5 rounded-lg bg-white/10 text-white hover:bg-white/20"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <div className="rounded-lg bg-white/5 p-3 space-y-2">
                <div className="text-xs font-semibold text-white truncate">
                  {auth.fullName ?? auth.email}
                </div>
                <div className="text-[11px] text-emerald-200/80">
                  Role:{" "}
                  <span className="font-semibold text-white">
                    {isSuperAdmin ? "Super Admin" : activeRoleGroup.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={signOut}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md text-xs font-semibold bg-white/10 text-white hover:bg-white/20"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Keluar Akun
                </button>
              </div>
            )
          ) : collapsed ? (
            <>
              <Link
                href="/login"
                title="Masuk / Daftar Pilot"
                aria-label="Masuk / Daftar Pilot"
                className="w-full flex items-center justify-center p-2.5 rounded-lg bg-emerald-500 text-[#0c1f1a] hover:bg-emerald-400"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={resetDemoData}
                title="Reset Data Contoh"
                aria-label="Reset Data Contoh"
                className="w-full flex items-center justify-center p-2.5 rounded-lg text-emerald-100/80 hover:text-white hover:bg-white/10 border border-white/10"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={exitPreviewMode}
                title="Kembali ke Beranda"
                aria-label="Kembali ke Beranda"
                className="w-full flex items-center justify-center p-2.5 rounded-lg text-emerald-100/80 hover:text-white hover:bg-white/10 border border-white/10"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <div className="rounded-lg bg-white/5 p-3">
                <label
                  htmlFor="sidebar-role-select"
                  className="block text-[11px] font-medium text-emerald-200/80 mb-1.5"
                >
                  Coba Hak Akses Role
                </label>
                <select
                  id="sidebar-role-select"
                  value={activeRoleGroup.id}
                  onChange={(e) => setActiveRoleGroupId(e.target.value)}
                  className="w-full rounded-md bg-[#0e201a] border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-white"
                >
                  {state.roleGroups.map((rg) => (
                    <option key={rg.id} value={rg.id}>
                      {rg.name}
                    </option>
                  ))}
                </select>
              </div>

              <Link
                href="/login"
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold bg-emerald-500 text-[#0c1f1a] hover:bg-emerald-400 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Masuk / Daftar Pilot
              </Link>

              <button
                type="button"
                onClick={resetDemoData}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium text-emerald-100/80 hover:text-white hover:bg-white/10 transition-colors border border-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Data Contoh
              </button>

              <button
                type="button"
                onClick={exitPreviewMode}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium text-emerald-100/80 hover:text-white hover:bg-white/10 transition-colors border border-white/10"
              >
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                Kembali ke Beranda
              </button>
            </>
          )}

          {/* Collapse / Expand Sidebar Toggle */}
          <button
            type="button"
            onClick={toggleSidebar}
            title={collapsed ? "Perluas menu" : "Kecilkan menu"}
            aria-label={collapsed ? "Perluas sidebar" : "Kecilkan sidebar"}
            className={`w-full flex items-center rounded-lg text-xs font-medium text-emerald-200/80 hover:text-white hover:bg-white/10 transition-colors ${
              collapsed ? "justify-center p-2.5" : "justify-center gap-2 py-2 px-3"
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                <span>Kecilkan Menu</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-0">
        {auth.isReadOnly && (
          <div className="bg-amber-600 text-white px-4 py-2 text-xs font-semibold text-center">
            Masa pilot 30 hari berakhir (mode baca saja). Data tetap aman dan dapat diekspor ke CSV. Hubungi admin untuk aktivasi langganan.
          </div>
        )}

        {/* Sticky Top Context Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#e4e7e2] print:hidden">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href={isSuperAdmin ? "/super-admin" : "/"}
                onClick={(e) => {
                  if (!isSuperAdmin && !auth.isAuthenticated) {
                    e.preventDefault();
                    exitPreviewMode();
                  }
                }}
                className="lg:hidden shrink-0 rounded-lg overflow-hidden"
                aria-label="Beranda BinaCost"
              >
                <BinaCostLogo variant="icon" theme="light" />
              </Link>

              {isSuperAdmin ? (
                <span className="text-sm font-bold text-[#132a23]">
                  Console Super Admin
                </span>
              ) : !hydrated || loadingCloud ? (
                <div
                  className="h-9 w-52 sm:w-64 rounded-lg bg-[#eef0ec] animate-pulse"
                  aria-label="Memuat daftar proyek"
                />
              ) : allMetrics.length > 0 && activeMetrics ? (
                <div className="flex items-center gap-2 min-w-0">
                  <label htmlFor="project-switcher" className="sr-only">
                    Pilih Proyek Aktif
                  </label>
                  <select
                    id="project-switcher"
                    value={activeMetrics.project.id}
                    onChange={(e) => setActiveProjectId(e.target.value)}
                    className="max-w-[190px] sm:max-w-[320px] truncate rounded-lg border border-[#d6dbd4] bg-[#f6f7f5] px-3 py-2 text-sm font-semibold text-[#132a23] focus:bg-white"
                  >
                    {allMetrics.map((m) => (
                      <option key={m.project.id} value={m.project.id}>
                        {m.project.code} : {m.project.name}
                      </option>
                    ))}
                  </select>
                  <div className="hidden sm:block">
                    <StatusPill status={activeMetrics.status} compact />
                  </div>
                </div>
              ) : (
                <span className="text-sm font-semibold text-[#52605b]">
                  Belum ada proyek aktif
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!auth.isAuthenticated && (
                <>
                  <button
                    type="button"
                    onClick={exitPreviewMode}
                    title="Kembali ke halaman utama BinaCost"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6dbd4] bg-white px-3 py-2 text-xs font-semibold text-[#52605b] hover:text-[#132a23] hover:bg-[#f6f7f5] transition-colors min-h-[40px]"
                  >
                    <Home className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Beranda</span>
                  </button>
                  <Link
                    href="/login"
                    className="lg:hidden inline-flex items-center gap-1 rounded-lg border border-[#d6dbd4] bg-white px-3 py-2 text-xs font-semibold text-[#132a23] min-h-[40px]"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    Masuk
                  </Link>
                </>
              )}

              {!isSuperAdmin && permissions.canEditSpkRap && (
                <button
                  type="button"
                  onClick={() => setShowNewProject(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#132a23] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1d3f35] transition-colors min-h-[40px]"
                >
                  <FolderPlus className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Proyek Baru</span>
                  <span className="sm:hidden">Proyek</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {!isSuperAdmin && (!hydrated || loadingCloud) ? (
            <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Memuat workspace BinaCost">
              <div className="space-y-2">
                <div className="h-3.5 w-48 rounded bg-[#e4e7e2]" />
                <div className="h-7 w-72 rounded bg-[#dce1db]" />
              </div>
              <div className="h-32 rounded-xl bg-white border border-[#e4e7e2]" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-24 rounded-xl bg-white border border-[#e4e7e2]" />
                <div className="h-24 rounded-xl bg-white border border-[#e4e7e2]" />
                <div className="h-24 rounded-xl bg-white border border-[#e4e7e2]" />
                <div className="h-24 rounded-xl bg-white border border-[#e4e7e2]" />
              </div>
              <div className="h-64 rounded-xl bg-white border border-[#e4e7e2]" />
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#e4e7e2] px-1 py-1.5 print:hidden"
      >
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${Math.min(5, navItems.length)}, minmax(0, 1fr))` }}
        >
          {navItems.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-1.5 rounded-lg min-h-[48px] text-[11px] font-semibold transition-colors ${
                  active ? "text-[#0f766e] bg-emerald-50" : "text-[#52605b]"
                }`}
              >
                <Icon className="h-4 w-4 mb-0.5" aria-hidden="true" />
                <span>{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* New Project Modal */}
      {showNewProject && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-new-project-title"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 id="modal-new-project-title" className="text-lg font-bold text-[#132a23]">
                Tambah Proyek Baru
              </h2>
              <button
                type="button"
                onClick={() => setShowNewProject(false)}
                aria-label="Tutup dialog"
                className="p-2 rounded-lg text-[#52605b] hover:bg-[#f6f7f5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label
                  htmlFor="new-proj-name"
                  className="block text-xs font-semibold text-[#132a23] mb-1"
                >
                  Nama Proyek
                </label>
                <input
                  id="new-proj-name"
                  type="text"
                  required
                  placeholder="Contoh: Pembangunan Rumah 2 Lantai BSD"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="new-proj-client"
                    className="block text-xs font-semibold text-[#132a23] mb-1"
                  >
                    Nama Klien / Owner
                  </label>
                  <input
                    id="new-proj-client"
                    type="text"
                    required
                    placeholder="Bpk. / PT ..."
                    value={formClient}
                    onChange={(e) => setFormClient(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-proj-loc"
                    className="block text-xs font-semibold text-[#132a23] mb-1"
                  >
                    Lokasi
                  </label>
                  <input
                    id="new-proj-loc"
                    type="text"
                    placeholder="Jakarta Selatan"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="new-proj-spk"
                    className="block text-xs font-semibold text-[#132a23] mb-1"
                  >
                    Nilai Kontrak / SPK (Rp)
                  </label>
                  <input
                    id="new-proj-spk"
                    type="number"
                    min={1000000}
                    required
                    value={formSpk}
                    onChange={(e) => setFormSpk(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-proj-rap"
                    className="block text-xs font-semibold text-[#132a23] mb-1"
                  >
                    Target Total RAP (% dari SPK)
                  </label>
                  <input
                    id="new-proj-rap"
                    type="number"
                    min={40}
                    max={95}
                    required
                    value={formRapPct}
                    onChange={(e) => setFormRapPct(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-proj-sm"
                  className="block text-xs font-semibold text-[#132a23] mb-1"
                >
                  Site Manager (PIC Lapangan)
                </label>
                <input
                  id="new-proj-sm"
                  type="text"
                  placeholder="Nama penanggung jawab progres mingguan"
                  value={formSiteManager}
                  onChange={(e) => setFormSiteManager(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProject(false)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-[#52605b] hover:bg-[#f6f7f5]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingProject}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0f766e] text-white hover:bg-[#0d625c] disabled:opacity-60"
                >
                  {savingProject ? "Menyimpan..." : "Simpan Proyek"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 rounded-lg bg-[#132a23] text-white px-4 py-3 text-sm font-medium shadow-lg border border-emerald-500/30 max-w-sm"
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
