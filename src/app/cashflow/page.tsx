"use client";

import React, { useMemo, useState } from "react";
import { ArrowDownLeft, Pencil, Plus, Trash2, Wallet, X } from "lucide-react";
import { useCashFlow } from "@/context/CashFlowContext";
import { formatIDR } from "@/lib/calculations";
import { CashInflow, SubconContract } from "@/types/costcontrol";
import {
  parsePositiveIDR,
  useEscapeKey,
  validateDateISO,
  validateText,
} from "@/lib/validators";

export default function CashflowSubconPage() {
  const {
    state,
    activeMetrics,
    permissions,
    addInflow,
    updateInflow,
    deleteInflow,
    recordSubconPayment,
    addSubconContract,
    updateSubconContract,
    deleteSubconContract,
  } = useCashFlow();
  const project = activeMetrics?.project;

  const projectInflows = useMemo(
    () =>
      project
        ? state.inflows
            .filter((i) => i.projectId === project.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [state.inflows, project]
  );

  const projectSubcons = useMemo(
    () => (project ? state.subcons.filter((s) => s.projectId === project.id) : []),
    [state.subcons, project]
  );

  // Inflow add/edit modal
  const [showInflowModal, setShowInflowModal] = useState(false);
  const [editingInflow, setEditingInflow] = useState<CashInflow | null>(null);
  const [inflowSource, setInflowSource] = useState<"klien" | "investor">("klien");
  const [inflowDesc, setInflowDesc] = useState("");
  const [inflowAmount, setInflowAmount] = useState("");
  const [inflowDate, setInflowDate] = useState(new Date().toISOString().slice(0, 10));
  const [deleteInflowTarget, setDeleteInflowTarget] = useState<CashInflow | null>(null);

  // Subcon payment modal
  const [paySubconId, setPaySubconId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));

  // Subcon add/edit modal
  const [showSubconModal, setShowSubconModal] = useState(false);
  const [editingSubcon, setEditingSubcon] = useState<SubconContract | null>(null);
  const [subName, setSubName] = useState("");
  const [subScope, setSubScope] = useState("");
  const [subValue, setSubValue] = useState("");
  const [subPaid, setSubPaid] = useState("0");
  const [deleteSubconTarget, setDeleteSubconTarget] = useState<SubconContract | null>(null);
  const [modalError, setModalError] = useState("");
  const [savingCash, setSavingCash] = useState(false);

  useEscapeKey(showInflowModal, () => setShowInflowModal(false));
  useEscapeKey(Boolean(paySubconId), () => setPaySubconId(null));
  useEscapeKey(showSubconModal, () => setShowSubconModal(false));
  useEscapeKey(Boolean(deleteInflowTarget), () => setDeleteInflowTarget(null));
  useEscapeKey(Boolean(deleteSubconTarget), () => setDeleteSubconTarget(null));

  if (!activeMetrics || !project) {
    return (
      <div className="rounded-xl bg-white border border-[#e4e7e2] p-8 text-center text-sm text-[#52605b]">
        Belum ada proyek aktif. Tambahkan proyek baru terlebih dahulu.
      </div>
    );
  }

  if (!permissions.canManageCashSubcon && !permissions.canViewMargin) {
    return (
      <div className="rounded-xl bg-white border border-[#e4e7e2] p-8 text-center text-sm text-[#52605b]">
        Role Anda tidak memiliki akses ke halaman Rekap Kas & Subkon. Hubungi Owner jika memerlukan izin tambahan.
      </div>
    );
  }

  const activeSubconForPay = projectSubcons.find((s) => s.id === paySubconId);

  const openAddInflow = () => {
    setEditingInflow(null);
    setInflowSource("klien");
    setInflowDesc("");
    setInflowAmount("");
    setInflowDate(new Date().toISOString().slice(0, 10));
    setShowInflowModal(true);
  };

  const openEditInflow = (inf: CashInflow) => {
    setEditingInflow(inf);
    setInflowSource(inf.source);
    setInflowDesc(inf.description);
    setInflowAmount(String(inf.amount));
    setInflowDate(inf.date);
    setShowInflowModal(true);
  };

  const handleSaveInflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingCash) return;
    setModalError("");

    const vDate = validateDateISO(inflowDate, "Tanggal dana masuk");
    if (!vDate.ok) return setModalError(vDate.error);
    const vDesc = validateText(inflowDesc, "Keterangan dana masuk", 180);
    if (!vDesc.ok) return setModalError(vDesc.error);
    const vAmt = parsePositiveIDR(inflowAmount, "Nominal dana masuk", 10_000);
    if (!vAmt.ok) return setModalError(vAmt.error);

    setSavingCash(true);
    try {
      if (editingInflow) {
        await updateInflow(editingInflow.id, {
          date: vDate.value,
          source: inflowSource,
          description: vDesc.value,
          amount: vAmt.value,
        });
      } else {
        await addInflow({
          projectId: project.id,
          date: vDate.value,
          source: inflowSource,
          description: vDesc.value,
          amount: vAmt.value,
        });
      }
      setShowInflowModal(false);
      setEditingInflow(null);
    } finally {
      setSavingCash(false);
    }
  };

  const handlePaySubcon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paySubconId || !activeSubconForPay || savingCash) return;
    setModalError("");

    const vDate = validateDateISO(payDate, "Tanggal pembayaran");
    if (!vDate.ok) return setModalError(vDate.error);
    const vAmt = parsePositiveIDR(payAmount, "Nominal pembayaran", 1000);
    if (!vAmt.ok) return setModalError(vAmt.error);

    const sisa = activeSubconForPay.contractValue - activeSubconForPay.paidAmount;
    if (vAmt.value > sisa) {
      return setModalError(
        `Nominal bayar melebihi sisa kewajiban (${formatIDR(sisa)}).`
      );
    }

    setSavingCash(true);
    try {
      await recordSubconPayment(paySubconId, vAmt.value, vDate.value);
      setPayAmount("");
      setPaySubconId(null);
    } finally {
      setSavingCash(false);
    }
  };

  const openAddSubcon = () => {
    setEditingSubcon(null);
    setSubName("");
    setSubScope("");
    setSubValue("");
    setSubPaid("0");
    setModalError("");
    setShowSubconModal(true);
  };

  const openEditSubcon = (sub: SubconContract) => {
    setEditingSubcon(sub);
    setSubName(sub.name);
    setSubScope(sub.scope);
    setSubValue(String(sub.contractValue));
    setSubPaid(String(sub.paidAmount));
    setModalError("");
    setShowSubconModal(true);
  };

  const handleSaveSubcon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingCash) return;
    setModalError("");

    const vName = validateText(subName, "Nama mandor/subkon", 100);
    if (!vName.ok) return setModalError(vName.error);
    const vScope = validateText(subScope, "Lingkup pekerjaan", 150);
    if (!vScope.ok) return setModalError(vScope.error);
    const vVal = parsePositiveIDR(subValue, "Nilai kontrak", 100_000);
    if (!vVal.ok) return setModalError(vVal.error);

    const paid = Number(subPaid.replace(/[^0-9]/g, "")) || 0;
    if (paid < 0 || paid > vVal.value) {
      return setModalError("Nominal sudah dibayar tidak boleh melebihi nilai kontrak.");
    }

    setSavingCash(true);
    try {
      if (editingSubcon) {
        await updateSubconContract(editingSubcon.id, {
          name: vName.value,
          scope: vScope.value,
          contractValue: vVal.value,
          paidAmount: paid,
        });
      } else {
        await addSubconContract({
          projectId: project.id,
          name: vName.value,
          scope: vScope.value,
          contractValue: vVal.value,
          paidAmount: paid,
          lastPaymentDate: new Date().toISOString().slice(0, 10),
        });
      }
      setShowSubconModal(false);
      setEditingSubcon(null);
    } finally {
      setSavingCash(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132a23]">
            Rekap Kas & Sisa Subkon / Mandor
          </h1>
          <p className="text-sm text-[#52605b] mt-1">
            Ringkasan arus kas masuk (Klien & Investor) vs pengeluaran serta rincian sisa kontrak borongan untuk {project.name}.
          </p>
        </div>

        {permissions.canManageCashSubcon && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddInflow}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d625c] min-h-[44px]"
            >
              <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
              Catat Dana Masuk
            </button>
            <button
              type="button"
              onClick={openAddSubcon}
              className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#d6dbd4] px-3.5 py-2.5 text-sm font-semibold text-[#132a23] hover:bg-[#f6f7f5] min-h-[44px]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Subkon
            </button>
          </div>
        )}
      </div>

      {/* Rekap Kas 4 Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-5">
          <div className="text-xs text-[#52605b]">Dana Masuk Klien (Termin)</div>
          <div className="text-xl font-bold tabular-nums text-emerald-700 mt-1">
            {formatIDR(activeMetrics.totalInflowKlien)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-5">
          <div className="text-xs text-[#52605b]">Dana Investor / Talangan</div>
          <div className="text-xl font-bold tabular-nums text-[#132a23] mt-1">
            {formatIDR(activeMetrics.totalInflowInvestor)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e4e7e2] p-5">
          <div className="text-xs text-[#52605b]">Total Pengeluaran 8 Pos</div>
          <div className="text-xl font-bold tabular-nums text-[#132a23] mt-1">
            {formatIDR(activeMetrics.totalRealisasi)}
          </div>
        </div>
        <div className="rounded-xl bg-[#132a23] text-white p-5">
          <div className="text-xs text-emerald-200 flex items-center gap-1.5">
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            Saldo Kas Proyek Saat Ini
          </div>
          <div className="text-xl font-bold tabular-nums mt-1">
            {formatIDR(activeMetrics.saldoKas)}
          </div>
        </div>
      </section>

      {/* Rincian Subkon / Sisa */}
      <section className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#eef0ec] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#132a23]">
              Rincian Kontrak Subkon & Mandor (Sheet RINCIAN SUB / SISA)
            </h2>
            <p className="text-xs text-[#52605b]">
              Total sisa kewajiban ke mandor dan subkon:{" "}
              <span className="font-bold text-[#132a23] tabular-nums">
                {formatIDR(activeMetrics.sisaKewajibanSubkon)}
              </span>
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e4e7e2] bg-[#f9faf8] text-[11px] font-semibold text-[#52605b]">
                <th className="py-3 px-4">Mandor / Subkon</th>
                <th className="py-3 px-4 text-right">Nilai Kontrak</th>
                <th className="py-3 px-4 text-right">Sudah Dibayar</th>
                <th className="py-3 px-4 text-right">Sisa Kewajiban</th>
                <th className="py-3 px-4 w-32">Progres Bayar</th>
                {permissions.canManageCashSubcon && (
                  <th className="py-3 px-4 text-right">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ec] text-sm">
              {projectSubcons.map((sub) => {
                const sisa = sub.contractValue - sub.paidAmount;
                const pct =
                  sub.contractValue > 0 ? (sub.paidAmount / sub.contractValue) * 100 : 0;
                return (
                  <tr key={sub.id} className="hover:bg-[#f9faf8]">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#132a23]">{sub.name}</div>
                      <div className="text-xs text-[#52605b]">{sub.scope}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-medium">
                      {formatIDR(sub.contractValue)}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-emerald-700 font-semibold">
                      {formatIDR(sub.paidAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-bold text-[#132a23]">
                      {formatIDR(sisa)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-[#eef0ec] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0f766e]"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold tabular-nums w-9 text-right">
                          {pct.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    {permissions.canManageCashSubcon && (
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {sisa > 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPaySubconId(sub.id);
                                setPayAmount(String(Math.min(sisa, 15_000_000)));
                              }}
                              className="rounded-lg border border-[#d6dbd4] px-2.5 py-1.5 text-xs font-semibold text-[#132a23] hover:bg-[#132a23] hover:text-white transition-colors"
                            >
                              Bayar
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-emerald-700 mr-1">
                              Lunas
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditSubcon(sub)}
                            aria-label={`Edit subkon ${sub.name}`}
                            className="p-1.5 rounded-lg text-[#52605b] hover:bg-[#eef0ec]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteSubconTarget(sub)}
                            aria-label={`Hapus subkon ${sub.name}`}
                            className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Riwayat Dana Masuk */}
      <section className="rounded-xl bg-white border border-[#e4e7e2] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#eef0ec]">
          <h2 className="text-base font-bold text-[#132a23]">
            Riwayat Dana Masuk (Klien & Investor)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e4e7e2] bg-[#f9faf8] text-[11px] font-semibold text-[#52605b]">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Sumber</th>
                <th className="py-3 px-4">Keterangan</th>
                <th className="py-3 px-4 text-right">Nominal</th>
                {permissions.canManageCashSubcon && (
                  <th className="py-3 px-4 text-right">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ec] text-sm">
              {projectInflows.map((inf) => (
                <tr key={inf.id} className="hover:bg-[#f9faf8]">
                  <td className="py-3 px-4 tabular-nums text-xs text-[#52605b]">{inf.date}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                        inf.source === "klien"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      {inf.source === "klien" ? "Klien" : "Investor / Talangan"}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-[#132a23]">{inf.description}</td>
                  <td className="py-3 px-4 text-right tabular-nums font-bold text-emerald-700">
                    +{formatIDR(inf.amount)}
                  </td>
                  {permissions.canManageCashSubcon && (
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditInflow(inf)}
                          aria-label={`Edit dana masuk ${inf.description}`}
                          className="p-1.5 rounded-lg text-[#52605b] hover:bg-[#eef0ec]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteInflowTarget(inf)}
                          aria-label={`Hapus dana masuk ${inf.description}`}
                          className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Tambah / Edit Dana Masuk */}
      {showInflowModal && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-inflow"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 id="modal-inflow" className="text-lg font-bold text-[#132a23]">
                {editingInflow ? "Edit Dana Masuk" : "Catat Dana Masuk"}
              </h2>
              <button
                type="button"
                onClick={() => setShowInflowModal(false)}
                aria-label="Tutup dialog"
                className="p-2 rounded-lg text-[#52605b] hover:bg-[#f6f7f5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveInflow} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inf-src" className="block text-xs font-semibold mb-1">
                    Sumber Dana
                  </label>
                  <select
                    id="inf-src"
                    value={inflowSource}
                    onChange={(e) => setInflowSource(e.target.value as "klien" | "investor")}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                  >
                    <option value="klien">Klien (Termin)</option>
                    <option value="investor">Investor / Talangan</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="inf-date" className="block text-xs font-semibold mb-1">
                    Tanggal
                  </label>
                  <input
                    id="inf-date"
                    type="date"
                    value={inflowDate}
                    onChange={(e) => setInflowDate(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="inf-amt" className="block text-xs font-semibold mb-1">
                  Nominal Masuk (Rp)
                </label>
                <input
                  id="inf-amt"
                  type="number"
                  min={10000}
                  required
                  placeholder="150000000"
                  value={inflowAmount}
                  onChange={(e) => setInflowAmount(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="inf-desc" className="block text-xs font-semibold mb-1">
                  Keterangan
                </label>
                <input
                  id="inf-desc"
                  type="text"
                  required
                  placeholder="Contoh: Pencairan Termin 3 (Progres 60%)"
                  value={inflowDesc}
                  onChange={(e) => setInflowDesc(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                />
              </div>
              {modalError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {modalError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInflowModal(false)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-[#52605b]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0f766e] text-white"
                >
                  {editingInflow ? "Simpan Perubahan" : "Simpan Dana Masuk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Bayar Subkon */}
      {activeSubconForPay && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-pay-subcon"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 id="modal-pay-subcon" className="text-lg font-bold text-[#132a23]">
                Catat Pembayaran Subkon
              </h2>
              <button
                type="button"
                onClick={() => setPaySubconId(null)}
                aria-label="Tutup dialog"
                className="p-2 rounded-lg text-[#52605b] hover:bg-[#f6f7f5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-[#52605b] mb-4">
              {activeSubconForPay.name} | Sisa kewajiban:{" "}
              <span className="font-bold text-[#132a23] tabular-nums">
                {formatIDR(activeSubconForPay.contractValue - activeSubconForPay.paidAmount)}
              </span>
            </p>
            <form onSubmit={handlePaySubcon} className="space-y-4">
              <div>
                <label htmlFor="sub-pay-amt" className="block text-xs font-semibold mb-1">
                  Nominal Bayar (Rp)
                </label>
                <input
                  id="sub-pay-amt"
                  type="number"
                  min={1000}
                  max={activeSubconForPay.contractValue - activeSubconForPay.paidAmount}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="sub-pay-date" className="block text-xs font-semibold mb-1">
                  Tanggal Pembayaran
                </label>
                <input
                  id="sub-pay-date"
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                />
              </div>
              {modalError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {modalError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaySubconId(null)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-[#52605b]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0f766e] text-white"
                >
                  Simpan Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Subkon */}
      {showSubconModal && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-new-subcon"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 id="modal-new-subcon" className="text-lg font-bold text-[#132a23]">
                {editingSubcon ? "Edit Kontrak Subkon / Mandor" : "Tambah Kontrak Subkon / Mandor"}
              </h2>
              <button
                type="button"
                onClick={() => setShowSubconModal(false)}
                aria-label="Tutup dialog"
                className="p-2 rounded-lg text-[#52605b] hover:bg-[#f6f7f5]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveSubcon} className="space-y-4">
              <div>
                <label htmlFor="new-sub-name" className="block text-xs font-semibold mb-1">
                  Nama Mandor / Subkontraktor
                </label>
                <input
                  id="new-sub-name"
                  type="text"
                  required
                  placeholder="Contoh: Mandor Asep / CV Baja Mandiri"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="new-sub-scope" className="block text-xs font-semibold mb-1">
                  Lingkup Pekerjaan
                </label>
                <input
                  id="new-sub-scope"
                  type="text"
                  required
                  placeholder="Contoh: Pasang keramik & sanitair"
                  value={subScope}
                  onChange={(e) => setSubScope(e.target.value)}
                  className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-sub-val" className="block text-xs font-semibold mb-1">
                    Nilai Kontrak (Rp)
                  </label>
                  <input
                    id="new-sub-val"
                    type="number"
                    min={100000}
                    required
                    placeholder="75000000"
                    value={subValue}
                    onChange={(e) => setSubValue(e.target.value)}
                    className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                {editingSubcon && (
                  <div>
                    <label htmlFor="new-sub-paid" className="block text-xs font-semibold mb-1">
                      Sudah Dibayar (Rp)
                    </label>
                    <input
                      id="new-sub-paid"
                      type="number"
                      min={0}
                      value={subPaid}
                      onChange={(e) => setSubPaid(e.target.value)}
                      className="w-full rounded-lg border border-[#d6dbd4] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                )}
              </div>
              {modalError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {modalError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubconModal(false)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-[#52605b]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0f766e] text-white"
                >
                  {editingSubcon ? "Simpan Perubahan" : "Simpan Kontrak"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmations */}
      {deleteInflowTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-sm w-full p-6 shadow-xl space-y-4">
            <h2 className="text-base font-bold text-[#132a23]">Hapus Dana Masuk Ini?</h2>
            <p className="text-xs text-[#52605b]">
              <span className="font-semibold text-[#132a23]">{deleteInflowTarget.description}</span> (
              {formatIDR(deleteInflowTarget.amount)}) akan dihapus dan saldo kas otomatis dihitung ulang.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteInflowTarget(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[#52605b]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteInflow(deleteInflowTarget.id);
                  setDeleteInflowTarget(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteSubconTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#132a23]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-[#e4e7e2] max-w-sm w-full p-6 shadow-xl space-y-4">
            <h2 className="text-base font-bold text-[#132a23]">Hapus Kontrak Subkon Ini?</h2>
            <p className="text-xs text-[#52605b]">
              Kontrak <span className="font-semibold text-[#132a23]">{deleteSubconTarget.name}</span> akan dihapus dan total sisa kewajiban subkon otomatis dihitung ulang.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteSubconTarget(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[#52605b]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteSubconContract(deleteSubconTarget.id);
                  setDeleteSubconTarget(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
