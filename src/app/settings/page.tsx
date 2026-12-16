"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  LogIn,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useCashFlow } from "@/context/CashFlowContext";
import { RolePermissions } from "@/types/costcontrol";
import { useEscapeKey, validateEmail, validatePassword, validateText } from "@/lib/validators";

const PERMISSION_META: { key: keyof RolePermissions; label: string }[] = [
  { key: "canViewMargin", label: "Lihat Margin & SPK" },
  { key: "canEditSpkRap", label: "Ubah SPK & Target RAP" },
  { key: "canInputExpense", label: "Catat Pengeluaran" },
  { key: "canImportExcel", label: "Import Excel" },
  { key: "canInputProgress", label: "Update Progres Fisik" },
  { key: "canManageCashSubcon", label: "Kelola Kas & Subkon" },
  { key: "canManageTeam", label: "Kelola Tim & Role" },
];

const SECURITY_ITEMS = [
  {
    name: "HSTS (Strict-Transport-Security)",
    status: "Aktif di HTTP Header",
    detail: "max-age=63072000; includeSubDomains; preload",
  },
  {
    name: "X-Frame-Options",
    status: "Aktif di HTTP Header",
    detail: "DENY (mencegah serangan clickjacking / iframe tidak sah)",
  },
  {
    name: "Content-Security-Policy (CSP)",
    status: "Aktif di HTTP Header",
    detail: "Membatasi sumber script, style, gambar, koneksi Supabase, dan frame-ancestors 'none'",
  },
  {
    name: "DNSSEC",
    status: "Siap di Level Domain",
    detail: "Diaktifkan di registrar/Cloudflare saat pemasangan domain kustom",
  },
];

export default function SettingsPage() {
  const {
    state,
    auth,
    activeRoleGroup,
    permissions,
    setActiveRoleGroupId,
    createRoleGroup,
    updateRoleGroupPermission,
    deleteRoleGroup,
    assignMemberRole,
    addTeamMember,
    resetDemoData,
  } = useCashFlow();

  const [showNewRole, setShowNewRole] = useState(false);
  const [roleName, setRoleName] = useState("");
  const [roleError, setRoleError] = useState("");
  const [newPerms, setNewPerms] = useState<RolePermissions>({
    canViewMargin: false,
    canEditSpkRap: false,
    canInputExpense: true,
    canImportExcel: false,
    canInputProgress: true,
    canManageCashSubcon: false,
    canManageTeam: false,
  });

  // Add Team Member modal state
  const [showNewMember, setShowNewMember] = useState(false);
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberPassword, setMemberPassword] = useState("");
  const [showMemberPassword, setShowMemberPassword] = useState(false);
  const [memberRoleId, setMemberRoleId] = useState("");
  const [memberLoading, setMemberLoading] = useState(false);
  const [memberError, setMemberError] = useState("");

  useEscapeKey(showNewRole, () => setShowNewRole(false));
  useEscapeKey(showNewMember, () => setShowNewMember(false));

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoleError("");
    const vRole = validateText(roleName, "Nama role group", 40);
    if (!vRole.ok) return setRoleError(vRole.error);
    if (
      state.roleGroups.some(
        (r) => r.name.toLowerCase() === vRole.value.toLowerCase()
      )
    ) {
      return setRoleError(`Role "${vRole.value}" sudah ada di workspace ini.`);
    }
    await createRoleGroup(vRole.value, newPerms);
    setRoleName("");
    setShowNewRole(false);
  };

  const handleOpenNewMember = () => {
    const defaultRole =
      state.roleGroups.find((r) => r.name.toLowerCase().includes("admin")) ??
      state.roleGroups[0];
    setMemberRoleId(defaultRole?.id ?? "");
    setMemberError("");
    setShowNewMember(true);
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError("");

    const vName = validateText(memberName, "Nama lengkap", 100);
    if (!vName.ok) return setMemberError(vName.error);
    const vEmail = validateEmail(memberEmail);
    if (!vEmail.ok) return setMemberError(vEmail.error);
    const vPass = validatePassword(memberPassword);
    if (!vPass.ok) {
      return setMemberError(vPass.error);
    }

    setMemberLoading(true);
    try {
      const res = await addTeamMember({
        fullName: vName.value,
        email: vEmail.value,
        password: memberPassword,
        roleGroupId: memberRoleId || state.roleGroups[0]?.id || "",
      });
      if (!res.ok) {
        setMemberError(res.error ?? "Gagal menambah anggota tim.");
        return;
      }
      setMemberName("");
      setMemberEmail("");
      setMemberPassword("");
      setShowNewMember(false);
    } finally {
      setMemberLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132a23]">
            Pengaturan Workspace, Role Group & Keamanan
          </h1>
          <p className="text-sm text-[#52605b] mt-1">
            Atur 3 role default (Owner, Admin Proyek, Site Manager) atau buat role group tambahan sesuai struktur tim Anda.
          </p>
        </div>

        {!auth.isAuthenticated && (
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d625c] min-h-[44px] self-start sm:self-auto"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Masuk / Daftar Pilot 30 Hari
          </Link>
        )}
      </div>

      {/* Workspace & Subscription Status */}
      <section className="rounded-xl bg-[#132a23] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-emerald-300">
            {auth.isAuthenticated ? "Workspace Cloud Multi-Tenant" : "Mode Preview Lokal"}
          </div>
          <div className="text-lg font-bold mt-0.5">
            {auth.isAuthenticated && auth.company
              ? auth.company.name
              : "Preview Demo BinaCost (Belum Login)"}
          </div>
          <p className="text-xs text-emerald-100/80 mt-1">
            {auth.isAuthenticated
              ? auth.company?.planStatus === "active"
                ? "Paket langganan aktif. Seluruh data tersimpan di database cloud terisolasi."
                : `Masa uji coba pilot tersisa ${auth.trialDaysLeft ?? 30} hari. Setelah pilot berakhir, data tetap dapat diekspor.`
              : "Daftar akun pilot gratis 30 hari untuk menyimpan data proyek nyata ke cloud Supabase secara terpisah."}
          </p>
        </div>
        <div className="shrink-0">
          <span className="inline-flex items-center rounded-lg bg-emerald-500/20 border border-emerald-400/30 px-3 py-1.5 text-xs font-semibold text-emerald-200">
            Role Aktif: {activeRoleGroup.name}
          </span>
        </div>
      </section>

      {/* Custom Role Groups Matrix */}
      <section className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#eef0ec] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-[#0f766e]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#132a23]">
                Role Group & Hak Akses ({state.roleGroups.length} Role)
              </h2>
              <p className="text-xs text-[#52605b]">
                Default tersedia Owner, Admin Proyek, dan Site Manager. Owner dapat menambah role kustom sesuai kebutuhan.
              </p>
            </div>
          </div>

          {permissions.canManageTeam && (
            <button
              type="button"
              onClick={() => setShowNewRole(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#132a23] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1d3f35] min-h-[40px] self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Role Group
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e4e7e2] bg-[#f9faf8] text-[11px] font-semibold text-[#52605b]">
                <th className="py-3 px-4 min-w-[160px]">Nama Role</th>
                {PERMISSION_META.map((p) => (
                  <th key={p.key} className="py-3 px-2 text-center">
                    {p.label}
                  </th>
                ))}
                <th className="py-3 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ec] text-xs">
              {state.roleGroups.map((rg) => {
                const isOwnerRole = rg.name.toLowerCase() === "owner";
                return (
                  <tr key={rg.id} className="hover:bg-[#f9faf8]">
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#132a23]">{rg.name}</div>
                      <div className="text-[11px] text-[#52605b]">
                        {rg.isSystem ? "Role Default" : "Role Kustom"}
                      </div>
                    </td>
                    {PERMISSION_META.map((p) => (
                      <td key={p.key} className="py-3 px-2 text-center">
                        <input
                          type="checkbox"
                          checked={rg[p.key]}
                          disabled={isOwnerRole || !permissions.canManageTeam}
                          aria-label={`${rg.name}: ${p.label}`}
                          onChange={(e) =>
                            updateRoleGroupPermission(rg.id, p.key, e.target.checked)
                          }
                          className="h-4 w-4 accent-[#0f766e] rounded"
                        />
                      </td>
                    ))}
                    <td className="py-3 px-3 text-right">
                      {!rg.isSystem && permissions.canManageTeam ? (
                        <button
                          type="button"
                          onClick={() => deleteRoleGroup(rg.id)}
                          aria-label={`Hapus role ${rg.name}`}
                          className="p-1.5 rounded text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#52605b]">Terkunci</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Team Members */}
      <section className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#eef0ec] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#132a23]">
              Daftar Anggota Tim Workspace ({state.teamMembers.length} Akun)
            </h2>
            <p className="text-xs text-[#52605b]">
              Tambahkan akun login untuk Admin Proyek atau Site Manager agar langsung terhubung ke proyek perusahaan ini.
            </p>
          </div>
          {permissions.canManageTeam && (
            <button
              type="button"
              onClick={handleOpenNewMember}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0d625c] min-h-[40px] self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Anggota Tim
            </button>
          )}
        </div>

        <div className="divide-y divide-[#eef0ec]">
          {state.teamMembers.map((member) => (
            <div
              key={member.id}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="text-sm font-semibold text-[#132a23]">
                  {member.fullName}
                </div>
                <div className="text-xs text-[#52605b]">{member.email}</div>
              </div>
              <select
                aria-label={`Role untuk ${member.fullName}`}
                disabled={!permissions.canManageTeam}
                value={member.roleGroupId}
                onChange={(e) => assignMemberRole(member.id, e.target.value)}
                className="rounded-lg border border-[#d6dbd4] bg-[#f6f7f5] px-3 py-1.5 text-xs font-semibold text-[#132a23]"
              >
                {state.roleGroups.map((rg) => (
                  <option key={rg.id} value={rg.id}>
                    {rg.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </section>

      {/* Preview Role Switcher (only when not logged in) */}
      {!auth.isAuthenticated && (
        <section className="rounded-xl bg-white border border-[#e4e7e2] p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#132a23]">
              Uji Coba Tampilan Tiap Role (Mode Preview)
            </h2>
            <p className="text-xs text-[#52605b] mt-0.5">
              Klik salah satu role di bawah untuk melihat bagaimana menu dan tombol otomatis menyesuaikan hak aksesnya.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {state.roleGroups.map((rg) => (
              <button
                key={rg.id}
                type="button"
                onClick={() => setActiveRoleGroupId(rg.id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold min-h-[40px] ${
                  activeRoleGroup.id === rg.id
                    ? "bg-[#132a23] text-white"
                    : "bg-[#f6f7f5] text-[#132a23] border border-[#d6dbd4]"
                }`}
              >
                {rg.name}
              </button>
            ))}
          </div>
          <div className="pt-3 border-t border-[#eef0ec]">
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-2 rounded-lg border border-[#d6dbd4] px-4 py-2 text-xs font-semibold text-[#132a23] hover:bg-[#f6f7f5] min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Data Contoh ke Awal
            </button>
          </div>
        </section>
      )}

      {/* Security Checklist */}
      <section className="rounded-xl bg-white border border-[#e4e7e2] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#0f766e]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#132a23]">
            Standar Keamanan HTTP & Domain
          </h2>
        </div>

        <div className="divide-y divide-[#eef0ec]">
          {SECURITY_ITEMS.map((item) => (
            <div
              key={item.name}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="text-sm font-semibold text-[#132a23]">{item.name}</div>
                <div className="text-xs text-[#52605b] mt-0.5">{item.detail}</div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200 px-2.5 py-1 text-xs font-semibold self-start sm:self-auto shrink-0">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Modal Tambah Role Group */}
      {showNewRole && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-new-role"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 id="modal-new-role" className="text-lg font-bold text-[#132a23]">
                Buat Role Group Baru
              </h2>
              <button
                type="button"
                onClick={() => setShowNewRole(false)}
                aria-label="Tutup dialog"
                className="p-2 rounded-lg text-[#52605b] hover:bg-[#f6f7f5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="space-y-4">
              <div>
                <label htmlFor="custom-role-name" className="block text-xs font-semibold mb-1">
                  Nama Role Group
                </label>
                <input
                  id="custom-role-name"
                  type="text"
                  required
                  placeholder="Contoh: Finance, Quantity Surveyor, Logistik"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                />
              </div>

              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold text-[#132a23] mb-1">
                  Izin Akses Role Ini
                </legend>
                {PERMISSION_META.map((p) => (
                  <label
                    key={p.key}
                    className="flex items-center gap-2.5 text-sm text-[#132a23] py-1"
                  >
                    <input
                      type="checkbox"
                      checked={newPerms[p.key]}
                      onChange={(e) =>
                        setNewPerms((prev) => ({ ...prev, [p.key]: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#0f766e]"
                    />
                    <span>{p.label}</span>
                  </label>
                ))}
              </fieldset>

              {roleError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-800">
                  {roleError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewRole(false)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-[#52605b]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0f766e] text-white"
                >
                  Simpan Role Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Tambah Anggota Tim */}
      {showNewMember && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-new-member"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 id="modal-new-member" className="text-lg font-bold text-[#132a23]">
                Tambah Akun Anggota Tim
              </h2>
              <button
                type="button"
                onClick={() => setShowNewMember(false)}
                aria-label="Tutup dialog"
                className="p-2 rounded-lg text-[#52605b] hover:bg-[#f6f7f5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateMember} noValidate className="space-y-4">
              <div>
                <label htmlFor="new-member-name" className="block text-xs font-semibold mb-1">
                  Nama Lengkap
                </label>
                <input
                  id="new-member-name"
                  type="text"
                  required
                  placeholder="Contoh: Budi Santoso"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    memberName && !validateText(memberName, "Nama lengkap", 100, true, 2).ok
                      ? "border-red-400 bg-red-50/40"
                      : "border-[#d6dbd4]"
                  }`}
                />
                {memberName && !validateText(memberName, "Nama lengkap", 100, true, 2, "Budi Santoso").ok && (
                  <p className="mt-1 text-[11px] font-medium text-red-700">
                    {(validateText(memberName, "Nama lengkap", 100, true, 2, "Budi Santoso") as { ok: false; error: string }).error}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="new-member-email" className="block text-xs font-semibold mb-1">
                  Email Login
                </label>
                <input
                  id="new-member-email"
                  type="email"
                  required
                  placeholder="nama@gmail.com atau budi@perusahaan.co.id"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    memberEmail && !validateEmail(memberEmail).ok
                      ? "border-red-400 bg-red-50/40"
                      : memberEmail && validateEmail(memberEmail).ok
                      ? "border-emerald-400"
                      : "border-[#d6dbd4]"
                  }`}
                />
                {memberEmail && !validateEmail(memberEmail).ok && (
                  <p className="mt-1 text-[11px] font-medium text-red-700">
                    {(validateEmail(memberEmail) as { ok: false; error: string }).error}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="new-member-pass" className="block text-xs font-semibold mb-1">
                  Kata Sandi Awal (min. 6 karakter)
                </label>
                <div className="relative">
                  <input
                    id="new-member-pass"
                    type={showMemberPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="Berikan kata sandi ini ke anggota tim"
                    value={memberPassword}
                    onChange={(e) => setMemberPassword(e.target.value)}
                    className={`w-full rounded-lg border pl-3 pr-10 py-2 text-sm ${
                      memberPassword && !validatePassword(memberPassword).ok
                        ? "border-red-400 bg-red-50/40"
                        : memberPassword && validatePassword(memberPassword).ok
                        ? "border-emerald-400"
                        : "border-[#d6dbd4]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowMemberPassword((prev) => !prev)}
                    aria-label={showMemberPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                    title={showMemberPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                    className="absolute inset-y-0 right-0 flex items-center justify-center px-3 text-[#52605b] hover:text-[#132a23]"
                  >
                    {showMemberPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {memberPassword && !validatePassword(memberPassword).ok && (
                  <p className="mt-1 text-[11px] font-medium text-red-700">
                    {(validatePassword(memberPassword) as { ok: false; error: string }).error}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="new-member-role" className="block text-xs font-semibold mb-1">
                  Role Group
                </label>
                <select
                  id="new-member-role"
                  value={memberRoleId}
                  onChange={(e) => setMemberRoleId(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                >
                  {state.roleGroups.map((rg) => (
                    <option key={rg.id} value={rg.id}>
                      {rg.name}
                    </option>
                  ))}
                </select>
              </div>

              {memberError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-800">
                  {memberError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewMember(false)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-[#52605b]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={memberLoading}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0f766e] text-white disabled:opacity-60"
                >
                  {memberLoading ? "Membuat Akun..." : "Buat Akun Tim"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
