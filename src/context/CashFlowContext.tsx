"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_ROLE_GROUPS, SEED_STATE } from "@/data/seed";
import { computeProjectMetrics, ProjectMetrics } from "@/lib/calculations";
import { getSupabaseClient } from "@/lib/supabase";
import {
  CashFlowState,
  CashInflow,
  CompanyWorkspace,
  CostCategoryKey,
  ExpenseEntry,
  Project,
  ProgressReport,
  RoleGroup,
  RolePermissions,
  SubconContract,
  TeamMember,
} from "@/types/costcontrol";

const STORAGE_KEY = "cashflow_cost_control_v2";

interface ToastMessage {
  id: string;
  text: string;
  tone: "success" | "info";
}

interface AuthSessionInfo {
  isAuthenticated: boolean;
  userId: string | null;
  email: string | null;
  fullName: string | null;
  company: CompanyWorkspace | null;
  isReadOnly: boolean;
  trialDaysLeft: number | null;
}

interface CashFlowContextValue {
  state: CashFlowState;
  hydrated: boolean;
  loadingCloud: boolean;
  auth: AuthSessionInfo;
  activeRoleGroup: RoleGroup;
  permissions: RolePermissions;
  activeMetrics: ProjectMetrics | null;
  allMetrics: ProjectMetrics[];
  toast: ToastMessage | null;
  setActiveProjectId: (id: string) => void;
  setActiveRoleGroupId: (roleGroupId: string) => void;
  addProject: (project: Omit<Project, "id">) => Promise<void>;
  updateProject: (
    projectId: string,
    updates: Partial<
      Pick<
        Project,
        | "name"
        | "client"
        | "location"
        | "siteManager"
        | "lt"
        | "lb"
        | "spkValue"
        | "ppnRate"
        | "pphRate"
        | "alertThresholdPct"
        | "status"
      >
    >
  ) => Promise<void>;
  updateRapCategory: (projectId: string, key: CostCategoryKey, amount: number) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  addExpense: (expense: Omit<ExpenseEntry, "id">) => Promise<void>;
  updateExpense: (
    expenseId: string,
    updates: Pick<ExpenseEntry, "date" | "code" | "description" | "category" | "amount" | "vendor">
  ) => Promise<void>;
  deleteExpense: (expenseId: string) => Promise<void>;
  bulkImportExpenses: (entries: Omit<ExpenseEntry, "id">[]) => Promise<void>;
  addProgressReport: (report: Omit<ProgressReport, "id">) => Promise<void>;
  uploadProgressPhoto: (
    projectId: string,
    blob: Blob,
    filename: string,
    previewDataUrl: string
  ) => Promise<{ photoPath: string; photoLabel: string } | null>;
  getSignedPhotoUrl: (photoPath: string) => Promise<string | null>;
  addInflow: (inflow: Omit<CashInflow, "id">) => Promise<void>;
  updateInflow: (
    inflowId: string,
    updates: Pick<CashInflow, "date" | "source" | "description" | "amount">
  ) => Promise<void>;
  deleteInflow: (inflowId: string) => Promise<void>;
  recordSubconPayment: (subconId: string, amount: number, date: string) => Promise<void>;
  addSubconContract: (subcon: Omit<SubconContract, "id">) => Promise<void>;
  updateSubconContract: (
    subconId: string,
    updates: Pick<SubconContract, "name" | "scope" | "contractValue" | "paidAmount">
  ) => Promise<void>;
  deleteSubconContract: (subconId: string) => Promise<void>;
  createRoleGroup: (name: string, perms: RolePermissions) => Promise<void>;
  updateRoleGroupPermission: (
    roleGroupId: string,
    field: keyof RolePermissions,
    value: boolean
  ) => Promise<void>;
  deleteRoleGroup: (roleGroupId: string) => Promise<void>;
  assignMemberRole: (memberId: string, roleGroupId: string) => Promise<void>;
  addTeamMember: (payload: {
    fullName: string;
    email: string;
    password: string;
    roleGroupId: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  seedSampleProjectToCloud: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshCloudData: () => Promise<void>;
  resetDemoData: () => void;
  showToast: (text: string, tone?: "success" | "info") => void;
}

const CashFlowContext = createContext<CashFlowContextValue | null>(null);

const EMPTY_AUTH: AuthSessionInfo = {
  isAuthenticated: false,
  userId: null,
  email: null,
  fullName: null,
  company: null,
  isReadOnly: false,
  trialDaysLeft: null,
};

const EMPTY_STATE: CashFlowState = {
  activeProjectId: "",
  activeRoleGroupId: DEFAULT_ROLE_GROUPS[0].id,
  roleGroups: DEFAULT_ROLE_GROUPS,
  teamMembers: [],
  projects: [],
  expenses: [],
  progressReports: [],
  inflows: [],
  subcons: [],
};

export function CashFlowProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CashFlowState>(EMPTY_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [auth, setAuth] = useState<AuthSessionInfo>(EMPTY_AUTH);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: "success" | "info" = "success") => {
    const id = String(Date.now());
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  const loadCloudWorkspace = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { data: sessionRes } = await supabase.auth.getSession();
    const user = sessionRes.session?.user;
    if (!user) {
      setAuth(EMPTY_AUTH);
      return;
    }

    setLoadingCloud(true);
    try {
      const { data: profile, error: profErr } = await supabase
        .from("profiles")
        .select("id, company_id, role_group_id, full_name, email")
        .eq("id", user.id)
        .maybeSingle();

      if (profErr || !profile) {
        // Auto-bootstrap if user exists in auth (e.g. Google OAuth) but has no profile yet
        const metaName = String(
          user.user_metadata?.full_name ?? user.user_metadata?.name ?? "Owner"
        );
        const metaCompany = String(
          user.user_metadata?.company_name ?? `Workspace ${metaName}`
        );
        await supabase.rpc("bootstrap_workspace", {
          p_company_name: metaCompany,
          p_full_name: metaName,
        });
      }

      const { data: readyProfile } = await supabase
        .from("profiles")
        .select("id, company_id, role_group_id, full_name, email")
        .eq("id", user.id)
        .single();

      if (!readyProfile) {
        setLoadingCloud(false);
        return;
      }

      const companyId = readyProfile.company_id as string;

      const [
        compRes,
        rolesRes,
        membersRes,
        projRes,
        expRes,
        prgRes,
        infRes,
        subRes,
      ] = await Promise.all([
        supabase.from("companies").select("*").eq("id", companyId).single(),
        supabase
          .from("role_groups")
          .select("*")
          .eq("company_id", companyId)
          .order("created_at", { ascending: true }),
        supabase
          .from("profiles")
          .select("id, full_name, email, role_group_id")
          .eq("company_id", companyId),
        supabase
          .from("projects")
          .select("*")
          .eq("company_id", companyId)
          .order("created_at", { ascending: false }),
        supabase
          .from("expenses")
          .select("*")
          .eq("company_id", companyId)
          .order("expense_date", { ascending: false }),
        supabase
          .from("progress_reports")
          .select("*")
          .eq("company_id", companyId)
          .order("week_number", { ascending: false }),
        supabase
          .from("cash_inflows")
          .select("*")
          .eq("company_id", companyId)
          .order("inflow_date", { ascending: false }),
        supabase
          .from("subcon_contracts")
          .select("*")
          .eq("company_id", companyId)
          .order("created_at", { ascending: false }),
      ]);

      const comp = compRes.data;
      const company: CompanyWorkspace | null = comp
        ? {
            id: comp.id,
            name: comp.name,
            planStatus: comp.plan_status,
            trialEndsAt: comp.trial_ends_at,
          }
        : null;

      let trialDaysLeft: number | null = null;
      let isReadOnly = false;
      if (company) {
        const diffMs = new Date(company.trialEndsAt).getTime() - Date.now();
        trialDaysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
        isReadOnly =
          company.planStatus === "expired" ||
          (company.planStatus === "pilot" && diffMs <= 0);
      }

      const roleGroups: RoleGroup[] = (rolesRes.data ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        isSystem: Boolean(r.is_system),
        canViewMargin: Boolean(r.can_view_margin),
        canEditSpkRap: Boolean(r.can_edit_spk_rap),
        canInputExpense: Boolean(r.can_input_expense),
        canImportExcel: Boolean(r.can_import_excel),
        canInputProgress: Boolean(r.can_input_progress),
        canManageCashSubcon: Boolean(r.can_manage_cash_subcon),
        canManageTeam: Boolean(r.can_manage_team),
      }));

      const teamMembers: TeamMember[] = (membersRes.data ?? []).map((m) => ({
        id: m.id,
        fullName: m.full_name,
        email: m.email,
        roleGroupId: m.role_group_id,
      }));

      const projects: Project[] = (projRes.data ?? []).map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        client: p.client,
        location: p.location,
        siteManager: p.site_manager,
        lt: Number(p.lt ?? 0),
        lb: Number(p.lb ?? 0),
        spkValue: Number(p.spk_value ?? 0),
        ppnRate: Number(p.ppn_rate ?? 11),
        pphRate: Number(p.pph_rate ?? 2),
        rapByCategory: p.rap_by_category,
        startDate: p.start_date,
        targetEndDate: p.target_end_date,
        alertThresholdPct: Number(p.alert_threshold_pct ?? 90),
        status: p.status,
      }));

      const expenses: ExpenseEntry[] = (expRes.data ?? []).map((e) => ({
        id: e.id,
        projectId: e.project_id,
        date: e.expense_date,
        code: e.code,
        description: e.description,
        category: e.category,
        amount: Number(e.amount),
        vendor: e.vendor,
        createdBy: e.created_by,
      }));

      const progressReports: ProgressReport[] = (prgRes.data ?? []).map((r) => ({
        id: r.id,
        projectId: r.project_id,
        weekNumber: Number(r.week_number),
        date: r.report_date,
        reportedBy: r.reported_by,
        physicalPct: Number(r.physical_pct),
        notes: r.notes,
        photoLabel: r.photo_label,
        photoPath: r.photo_path || "",
      }));

      const inflows: CashInflow[] = (infRes.data ?? []).map((i) => ({
        id: i.id,
        projectId: i.project_id,
        date: i.inflow_date,
        source: i.source,
        description: i.description,
        amount: Number(i.amount),
      }));

      const subcons: SubconContract[] = (subRes.data ?? []).map((s) => ({
        id: s.id,
        projectId: s.project_id,
        name: s.name,
        scope: s.scope,
        contractValue: Number(s.contract_value),
        paidAmount: Number(s.paid_amount),
        lastPaymentDate: s.last_payment_date,
      }));

      setAuth({
        isAuthenticated: true,
        userId: user.id,
        email: readyProfile.email,
        fullName: readyProfile.full_name,
        company,
        isReadOnly,
        trialDaysLeft,
      });

      setState((prev) => ({
        projects,
        expenses,
        progressReports,
        inflows,
        subcons,
        roleGroups: roleGroups.length > 0 ? roleGroups : DEFAULT_ROLE_GROUPS,
        teamMembers,
        activeProjectId:
          projects.find((p) => p.id === prev.activeProjectId)?.id ??
          projects[0]?.id ??
          "",
        activeRoleGroupId: readyProfile.role_group_id,
      }));
    } catch {
      showToast("Gagal memuat data cloud, periksa koneksi internet Anda", "info");
    } finally {
      setLoadingCloud(false);
    }
  }, [showToast]);

  // Initial hydration: load local demo storage OR Supabase session
  useEffect(() => {
    const supabase = getSupabaseClient();
    let mounted = true;

    async function init() {
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user && mounted) {
          await loadCloudWorkspace();
          setHydrated(true);
          return;
        }
      }

      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw && mounted) {
          const parsed = JSON.parse(raw) as CashFlowState;
          if (parsed && Array.isArray(parsed.projects)) {
            setState({
              ...SEED_STATE,
              ...parsed,
              roleGroups:
                Array.isArray(parsed.roleGroups) && parsed.roleGroups.length > 0
                  ? parsed.roleGroups
                  : DEFAULT_ROLE_GROUPS,
              teamMembers:
                Array.isArray(parsed.teamMembers) && parsed.teamMembers.length > 0
                  ? parsed.teamMembers
                  : SEED_STATE.teamMembers,
            });
          } else {
            setState(SEED_STATE);
          }
        } else if (mounted) {
          setState(SEED_STATE);
        }
      } catch {
        if (mounted) setState(SEED_STATE);
      } finally {
        if (mounted) setHydrated(true);
      }
    }

    init();

    const sub = supabase?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") {
        loadCloudWorkspace();
      } else if (event === "SIGNED_OUT") {
        setAuth(EMPTY_AUTH);
        setState(SEED_STATE);
      }
    });

    return () => {
      mounted = false;
      sub?.data.subscription.unsubscribe();
    };
  }, [loadCloudWorkspace]);

  // Persist demo mode changes to localStorage only when NOT authenticated to cloud
  useEffect(() => {
    if (!hydrated || auth.isAuthenticated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, hydrated, auth.isAuthenticated]);

  const allMetrics = useMemo(
    () =>
      state.projects.map((p) =>
        computeProjectMetrics(
          p,
          state.expenses,
          state.progressReports,
          state.inflows,
          state.subcons
        )
      ),
    [state]
  );

  const activeMetrics = useMemo(() => {
    if (allMetrics.length === 0) return null;
    return (
      allMetrics.find((m) => m.project.id === state.activeProjectId) ?? allMetrics[0]
    );
  }, [allMetrics, state.activeProjectId]);

  const activeRoleGroup = useMemo(() => {
    return (
      state.roleGroups.find((r) => r.id === state.activeRoleGroupId) ??
      state.roleGroups[0] ??
      DEFAULT_ROLE_GROUPS[0]
    );
  }, [state.roleGroups, state.activeRoleGroupId]);

  const permissions: RolePermissions = useMemo(
    () => ({
      canViewMargin: activeRoleGroup.canViewMargin,
      canEditSpkRap: activeRoleGroup.canEditSpkRap && !auth.isReadOnly,
      canInputExpense: activeRoleGroup.canInputExpense && !auth.isReadOnly,
      canImportExcel: activeRoleGroup.canImportExcel && !auth.isReadOnly,
      canInputProgress: activeRoleGroup.canInputProgress && !auth.isReadOnly,
      canManageCashSubcon: activeRoleGroup.canManageCashSubcon && !auth.isReadOnly,
      canManageTeam: activeRoleGroup.canManageTeam && !auth.isReadOnly,
    }),
    [activeRoleGroup, auth.isReadOnly]
  );

  const setActiveProjectId = (id: string) => {
    setState((prev) => ({ ...prev, activeProjectId: id }));
  };

  const setActiveRoleGroupId = (roleGroupId: string) => {
    const target = state.roleGroups.find((r) => r.id === roleGroupId);
    setState((prev) => ({ ...prev, activeRoleGroupId: roleGroupId }));
    if (target) {
      showToast(`Tampilan aktif sebagai role: ${target.name}`, "info");
    }
  };

  const addProject = async (project: Omit<Project, "id">) => {
    if (auth.isAuthenticated && auth.company) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("projects")
          .insert({
            company_id: auth.company.id,
            code: project.code,
            name: project.name,
            client: project.client,
            location: project.location,
            site_manager: project.siteManager,
            lt: project.lt,
            lb: project.lb,
            spk_value: project.spkValue,
            ppn_rate: project.ppnRate,
            pph_rate: project.pphRate,
            alert_threshold_pct: project.alertThresholdPct,
            rap_by_category: project.rapByCategory,
            start_date: project.startDate,
            target_end_date: project.targetEndDate,
            status: project.status,
          })
          .select("id")
          .single();

        if (error || !data) {
          showToast("Gagal menyimpan proyek ke database", "info");
          return;
        }
        setState((prev) => ({
          ...prev,
          projects: [{ ...project, id: data.id }, ...prev.projects],
          activeProjectId: data.id,
        }));
        showToast(`Proyek "${project.name}" tersimpan ke database`);
        return;
      }
    }

    const id = `prj-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      projects: [{ ...project, id }, ...prev.projects],
      activeProjectId: id,
    }));
    showToast(`Proyek "${project.name}" berhasil ditambahkan`);
  };

  const updateProject = async (
    projectId: string,
    updates: Partial<
      Pick<
        Project,
        | "name"
        | "client"
        | "location"
        | "siteManager"
        | "lt"
        | "lb"
        | "spkValue"
        | "ppnRate"
        | "pphRate"
        | "alertThresholdPct"
        | "status"
      >
    >
  ) => {
    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const dbPatch: Record<string, unknown> = {};
        if (updates.name !== undefined) dbPatch.name = updates.name;
        if (updates.client !== undefined) dbPatch.client = updates.client;
        if (updates.location !== undefined) dbPatch.location = updates.location;
        if (updates.siteManager !== undefined) dbPatch.site_manager = updates.siteManager;
        if (updates.lt !== undefined) dbPatch.lt = updates.lt;
        if (updates.lb !== undefined) dbPatch.lb = updates.lb;
        if (updates.spkValue !== undefined) dbPatch.spk_value = updates.spkValue;
        if (updates.ppnRate !== undefined) dbPatch.ppn_rate = updates.ppnRate;
        if (updates.pphRate !== undefined) dbPatch.pph_rate = updates.pphRate;
        if (updates.alertThresholdPct !== undefined)
          dbPatch.alert_threshold_pct = updates.alertThresholdPct;
        if (updates.status !== undefined) dbPatch.status = updates.status;

        const { error } = await supabase
          .from("projects")
          .update(dbPatch)
          .eq("id", projectId);
        if (error) {
          showToast("Gagal memperbarui proyek (periksa izin role Anda)", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, ...updates } : p)),
    }));
    showToast("Pengaturan proyek diperbarui dan margin dihitung ulang");
  };

  const updateRapCategory = async (
    projectId: string,
    key: CostCategoryKey,
    amount: number
  ) => {
    const clean = Math.max(0, amount);
    const targetProj = state.projects.find((p) => p.id === projectId);
    if (!targetProj) return;
    const updatedRap = { ...targetProj.rapByCategory, [key]: clean };

    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase
          .from("projects")
          .update({ rap_by_category: updatedRap })
          .eq("id", projectId);
        if (error) {
          showToast("Gagal memperbarui RAP di database", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, rapByCategory: updatedRap } : p
      ),
    }));
    showToast("Target RAP pos biaya diperbarui");
  };

  const addExpense = async (expense: Omit<ExpenseEntry, "id">) => {
    if (auth.isAuthenticated && auth.company) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("expenses")
          .insert({
            company_id: auth.company.id,
            project_id: expense.projectId,
            expense_date: expense.date,
            code: expense.code,
            description: expense.description,
            category: expense.category,
            amount: expense.amount,
            vendor: expense.vendor,
            created_by: expense.createdBy,
          })
          .select("id")
          .single();
        if (error || !data) {
          showToast("Gagal menyimpan pengeluaran ke database", "info");
          return;
        }
        setState((prev) => ({
          ...prev,
          expenses: [{ ...expense, id: data.id }, ...prev.expenses],
        }));
        showToast("Pengeluaran harian tersimpan dan langsung memotong RAP");
        return;
      }
    }

    const id = `exp-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      expenses: [{ ...expense, id }, ...prev.expenses],
    }));
    showToast("Pengeluaran harian tercatat dan langsung memengaruhi RAP");
  };

  const updateExpense = async (
    expenseId: string,
    updates: Pick<ExpenseEntry, "date" | "code" | "description" | "category" | "amount" | "vendor">
  ) => {
    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase
          .from("expenses")
          .update({
            expense_date: updates.date,
            code: updates.code,
            description: updates.description,
            category: updates.category,
            amount: updates.amount,
            vendor: updates.vendor,
          })
          .eq("id", expenseId);
        if (error) {
          showToast("Gagal memperbarui pengeluaran", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === expenseId ? { ...e, ...updates } : e)),
    }));
    showToast("Pengeluaran diperbarui, realisasi RAP & saldo kas terhitung ulang");
  };

  const deleteExpense = async (expenseId: string) => {
    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase.from("expenses").delete().eq("id", expenseId);
        if (error) {
          showToast("Gagal menghapus pengeluaran", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
    }));
    showToast("Pengeluaran dihapus, realisasi RAP & saldo kas terhitung ulang", "info");
  };

  const bulkImportExpenses = async (entries: Omit<ExpenseEntry, "id">[]) => {
    if (auth.isAuthenticated && auth.company) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const rows = entries.map((e) => ({
          company_id: auth.company!.id,
          project_id: e.projectId,
          expense_date: e.date,
          code: e.code,
          description: e.description,
          category: e.category,
          amount: e.amount,
          vendor: e.vendor,
          created_by: e.createdBy,
        }));
        const { data, error } = await supabase.from("expenses").insert(rows).select("id");
        if (error || !data) {
          showToast("Gagal mengimpor baris Excel ke database", "info");
          return;
        }
        const stamped = entries.map((e, idx) => ({ ...e, id: data[idx].id }));
        setState((prev) => ({
          ...prev,
          expenses: [...stamped, ...prev.expenses],
        }));
        showToast(`${entries.length} baris pengeluaran tersimpan dari template Excel`);
        return;
      }
    }

    const stamped = entries.map((e, idx) => ({
      ...e,
      id: `exp-imp-${Date.now()}-${idx}`,
    }));
    setState((prev) => ({
      ...prev,
      expenses: [...stamped, ...prev.expenses],
    }));
    showToast(`${entries.length} baris pengeluaran berhasil diimpor dari template Excel`);
  };

  const addProgressReport = async (report: Omit<ProgressReport, "id">) => {
    if (auth.isAuthenticated && auth.company) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("progress_reports")
          .insert({
            company_id: auth.company.id,
            project_id: report.projectId,
            week_number: report.weekNumber,
            report_date: report.date,
            reported_by: report.reportedBy,
            physical_pct: report.physicalPct,
            notes: report.notes,
            photo_label: report.photoLabel,
            photo_path: report.photoPath ?? "",
          })
          .select("id")
          .single();
        if (error || !data) {
          showToast("Gagal menyimpan laporan progres", "info");
          return;
        }
        setState((prev) => ({
          ...prev,
          progressReports: [{ ...report, id: data.id }, ...prev.progressReports],
        }));
        showToast(`Progres fisik Minggu ke-${report.weekNumber} (${report.physicalPct}%) tersimpan`);
        return;
      }
    }

    const id = `prg-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      progressReports: [{ ...report, id }, ...prev.progressReports],
    }));
    showToast(`Progres fisik Minggu ke-${report.weekNumber} (${report.physicalPct}%) tersimpan`);
  };

  const uploadProgressPhoto = async (
    projectId: string,
    blob: Blob,
    filename: string,
    previewDataUrl: string
  ): Promise<{ photoPath: string; photoLabel: string } | null> => {
    if (auth.isAuthenticated && auth.company) {
      const supabase = getSupabaseClient();
      if (!supabase) return null;
      const path = `${auth.company.id}/${projectId}/${Date.now()}-${filename}`;
      const { error } = await supabase.storage
        .from("progress-photos")
        .upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (error) {
        showToast("Gagal mengunggah foto ke storage, laporan tetap bisa disimpan tanpa foto", "info");
        return null;
      }
      return { photoPath: path, photoLabel: filename };
    }

    // Preview mode: keep compressed data URL in local state
    return { photoPath: previewDataUrl, photoLabel: filename };
  };

  const getSignedPhotoUrl = async (photoPath: string): Promise<string | null> => {
    if (!photoPath) return null;
    if (photoPath.startsWith("data:image/")) return photoPath;
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const { data, error } = await supabase.storage
      .from("progress-photos")
      .createSignedUrl(photoPath, 3600);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  };

  const addInflow = async (inflow: Omit<CashInflow, "id">) => {
    if (auth.isAuthenticated && auth.company) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("cash_inflows")
          .insert({
            company_id: auth.company.id,
            project_id: inflow.projectId,
            inflow_date: inflow.date,
            source: inflow.source,
            description: inflow.description,
            amount: inflow.amount,
          })
          .select("id")
          .single();
        if (error || !data) {
          showToast("Gagal mencatat dana masuk", "info");
          return;
        }
        setState((prev) => ({
          ...prev,
          inflows: [{ ...inflow, id: data.id }, ...prev.inflows],
        }));
        showToast("Dana masuk tercatat ke database");
        return;
      }
    }

    const id = `inf-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      inflows: [{ ...inflow, id }, ...prev.inflows],
    }));
    showToast("Dana masuk tercatat ke rekap kas proyek");
  };

  const updateInflow = async (
    inflowId: string,
    updates: Pick<CashInflow, "date" | "source" | "description" | "amount">
  ) => {
    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase
          .from("cash_inflows")
          .update({
            inflow_date: updates.date,
            source: updates.source,
            description: updates.description,
            amount: updates.amount,
          })
          .eq("id", inflowId);
        if (error) {
          showToast("Gagal memperbarui dana masuk", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      inflows: prev.inflows.map((i) => (i.id === inflowId ? { ...i, ...updates } : i)),
    }));
    showToast("Dana masuk diperbarui, saldo kas terhitung ulang");
  };

  const deleteInflow = async (inflowId: string) => {
    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase.from("cash_inflows").delete().eq("id", inflowId);
        if (error) {
          showToast("Gagal menghapus dana masuk", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      inflows: prev.inflows.filter((i) => i.id !== inflowId),
    }));
    showToast("Dana masuk dihapus, saldo kas terhitung ulang", "info");
  };

  const recordSubconPayment = async (subconId: string, amount: number, date: string) => {
    const target = state.subcons.find((s) => s.id === subconId);
    if (!target) return;
    const nextPaid = Math.min(target.contractValue, target.paidAmount + amount);

    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase
          .from("subcon_contracts")
          .update({ paid_amount: nextPaid, last_payment_date: date })
          .eq("id", subconId);
        if (error) {
          showToast("Gagal mencatat pembayaran subkon", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      subcons: prev.subcons.map((s) =>
        s.id === subconId ? { ...s, paidAmount: nextPaid, lastPaymentDate: date } : s
      ),
    }));
    showToast("Pembayaran termin subkon berhasil dicatat");
  };

  const addSubconContract = async (subcon: Omit<SubconContract, "id">) => {
    if (auth.isAuthenticated && auth.company) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("subcon_contracts")
          .insert({
            company_id: auth.company.id,
            project_id: subcon.projectId,
            name: subcon.name,
            scope: subcon.scope,
            contract_value: subcon.contractValue,
            paid_amount: subcon.paidAmount,
            last_payment_date: subcon.lastPaymentDate,
          })
          .select("id")
          .single();
        if (error || !data) {
          showToast("Gagal menambah kontrak subkon", "info");
          return;
        }
        setState((prev) => ({
          ...prev,
          subcons: [{ ...subcon, id: data.id }, ...prev.subcons],
        }));
        showToast(`Kontrak subkon "${subcon.name}" tersimpan`);
        return;
      }
    }

    const id = `sub-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      subcons: [{ ...subcon, id }, ...prev.subcons],
    }));
    showToast(`Kontrak subkon "${subcon.name}" berhasil ditambahkan`);
  };

  const updateSubconContract = async (
    subconId: string,
    updates: Pick<SubconContract, "name" | "scope" | "contractValue" | "paidAmount">
  ) => {
    const safePaid = Math.min(updates.contractValue, Math.max(0, updates.paidAmount));
    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase
          .from("subcon_contracts")
          .update({
            name: updates.name,
            scope: updates.scope,
            contract_value: updates.contractValue,
            paid_amount: safePaid,
          })
          .eq("id", subconId);
        if (error) {
          showToast("Gagal memperbarui kontrak subkon", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      subcons: prev.subcons.map((s) =>
        s.id === subconId ? { ...s, ...updates, paidAmount: safePaid } : s
      ),
    }));
    showToast("Kontrak subkon diperbarui, sisa kewajiban terhitung ulang");
  };

  const deleteSubconContract = async (subconId: string) => {
    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase.from("subcon_contracts").delete().eq("id", subconId);
        if (error) {
          showToast("Gagal menghapus kontrak subkon", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      subcons: prev.subcons.filter((s) => s.id !== subconId),
    }));
    showToast("Kontrak subkon dihapus, sisa kewajiban terhitung ulang", "info");
  };

  const createRoleGroup = async (name: string, perms: RolePermissions) => {
    const cleanName = name.trim();
    if (!cleanName) return;

    if (auth.isAuthenticated && auth.company) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("role_groups")
          .insert({
            company_id: auth.company.id,
            name: cleanName,
            is_system: false,
            can_view_margin: perms.canViewMargin,
            can_edit_spk_rap: perms.canEditSpkRap,
            can_input_expense: perms.canInputExpense,
            can_import_excel: perms.canImportExcel,
            can_input_progress: perms.canInputProgress,
            can_manage_cash_subcon: perms.canManageCashSubcon,
            can_manage_team: perms.canManageTeam,
          })
          .select("id")
          .single();
        if (error || !data) {
          showToast("Gagal menambah role group (pastikan nama belum dipakai)", "info");
          return;
        }
        setState((prev) => ({
          ...prev,
          roleGroups: [...prev.roleGroups, { id: data.id, name: cleanName, isSystem: false, ...perms }],
        }));
        showToast(`Role group "${cleanName}" berhasil dibuat`);
        return;
      }
    }

    const id = `role-custom-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      roleGroups: [...prev.roleGroups, { id, name: cleanName, isSystem: false, ...perms }],
    }));
    showToast(`Role group "${cleanName}" berhasil dibuat`);
  };

  const updateRoleGroupPermission = async (
    roleGroupId: string,
    field: keyof RolePermissions,
    value: boolean
  ) => {
    const colMap: Record<keyof RolePermissions, string> = {
      canViewMargin: "can_view_margin",
      canEditSpkRap: "can_edit_spk_rap",
      canInputExpense: "can_input_expense",
      canImportExcel: "can_import_excel",
      canInputProgress: "can_input_progress",
      canManageCashSubcon: "can_manage_cash_subcon",
      canManageTeam: "can_manage_team",
    };

    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase
          .from("role_groups")
          .update({ [colMap[field]]: value })
          .eq("id", roleGroupId);
        if (error) {
          showToast("Gagal mengubah izin role group", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      roleGroups: prev.roleGroups.map((r) =>
        r.id === roleGroupId ? { ...r, [field]: value } : r
      ),
    }));
    showToast("Izin akses role group diperbarui");
  };

  const deleteRoleGroup = async (roleGroupId: string) => {
    const target = state.roleGroups.find((r) => r.id === roleGroupId);
    if (!target || target.isSystem) return;

    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase.from("role_groups").delete().eq("id", roleGroupId);
        if (error) {
          showToast("Role sedang dipakai anggota tim, pindahkan dulu sebelum hapus", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      roleGroups: prev.roleGroups.filter((r) => r.id !== roleGroupId),
      activeRoleGroupId:
        prev.activeRoleGroupId === roleGroupId
          ? prev.roleGroups[0]?.id ?? ""
          : prev.activeRoleGroupId,
    }));
    showToast(`Role group "${target.name}" dihapus`, "info");
  };

  const assignMemberRole = async (memberId: string, roleGroupId: string) => {
    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase
          .from("profiles")
          .update({ role_group_id: roleGroupId })
          .eq("id", memberId);
        if (error) {
          showToast("Gagal mengubah role anggota", "info");
          return;
        }
      }
    }

    setState((prev) => ({
      ...prev,
      teamMembers: prev.teamMembers.map((m) =>
        m.id === memberId ? { ...m, roleGroupId } : m
      ),
      activeRoleGroupId:
        auth.userId === memberId ? roleGroupId : prev.activeRoleGroupId,
    }));
    showToast("Role anggota tim diperbarui");
  };

  const addTeamMember = async (payload: {
    fullName: string;
    email: string;
    password: string;
    roleGroupId: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (!supabase) return { ok: false, error: "Koneksi Supabase belum siap." };
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) return { ok: false, error: "Sesi login habis, silakan masuk ulang." };

      const res = await fetch("/api/team/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { member?: TeamMember; error?: string };
      if (!res.ok || !json.member) {
        return { ok: false, error: json.error ?? "Gagal menambah anggota tim." };
      }

      setState((prev) => ({
        ...prev,
        teamMembers: [...prev.teamMembers, json.member!],
      }));
      showToast(`Akun tim "${json.member.fullName}" berhasil dibuat`);
      return { ok: true };
    }

    // Preview mode fallback
    const demoMember: TeamMember = {
      id: `usr-${Date.now()}`,
      fullName: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      roleGroupId: payload.roleGroupId,
    };
    setState((prev) => ({
      ...prev,
      teamMembers: [...prev.teamMembers, demoMember],
    }));
    showToast(`Anggota tim "${demoMember.fullName}" ditambahkan (mode preview)`);
    return { ok: true };
  };

  const deleteProject = async (projectId: string) => {
    const target = state.projects.find((p) => p.id === projectId);
    if (!target) return;

    if (auth.isAuthenticated) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { error } = await supabase.from("projects").delete().eq("id", projectId);
        if (error) {
          showToast("Gagal menghapus proyek. Pastikan akun memiliki izin Ubah SPK & RAP.", "info");
          return;
        }
      }
    }

    setState((prev) => {
      const remainingProjects = prev.projects.filter((p) => p.id !== projectId);
      return {
        ...prev,
        projects: remainingProjects,
        expenses: prev.expenses.filter((e) => e.projectId !== projectId),
        progressReports: prev.progressReports.filter((r) => r.projectId !== projectId),
        inflows: prev.inflows.filter((i) => i.projectId !== projectId),
        subcons: prev.subcons.filter((s) => s.projectId !== projectId),
        activeProjectId:
          prev.activeProjectId === projectId
            ? remainingProjects[0]?.id ?? ""
            : prev.activeProjectId,
      };
    });
    showToast(`Proyek "${target.name}" berhasil dihapus`, "info");
  };

  const seedSampleProjectToCloud = async () => {
    if (!auth.isAuthenticated || !auth.company) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const sample = SEED_STATE.projects[0];
    const companyId = auth.company.id;

    const { data: createdProject, error: projErr } = await supabase
      .from("projects")
      .insert({
        company_id: companyId,
        code: sample.code,
        name: `${sample.name} (Contoh)`,
        client: sample.client,
        location: sample.location,
        site_manager: sample.siteManager,
        lt: sample.lt,
        lb: sample.lb,
        spk_value: sample.spkValue,
        ppn_rate: sample.ppnRate,
        pph_rate: sample.pphRate,
        rap_by_category: sample.rapByCategory,
        alert_threshold_pct: sample.alertThresholdPct,
        start_date: sample.startDate,
        target_end_date: sample.targetEndDate,
        status: sample.status,
      })
      .select("id")
      .single();

    if (projErr || !createdProject) {
      showToast("Gagal memuat proyek contoh ke cloud", "info");
      return;
    }

    const projectId = createdProject.id as string;
    const sampleExpenses = SEED_STATE.expenses
      .filter((e) => e.projectId === sample.id)
      .map((e) => ({
        company_id: companyId,
        project_id: projectId,
        expense_date: e.date,
        code: e.code,
        description: e.description,
        category: e.category,
        amount: e.amount,
        vendor: e.vendor,
        created_by: e.createdBy,
      }));
    const sampleProgress = SEED_STATE.progressReports
      .filter((r) => r.projectId === sample.id)
      .map((r) => ({
        company_id: companyId,
        project_id: projectId,
        week_number: r.weekNumber,
        report_date: r.date,
        reported_by: r.reportedBy,
        physical_pct: r.physicalPct,
        notes: r.notes,
        photo_label: r.photoLabel ?? null,
      }));
    const sampleInflows = SEED_STATE.inflows
      .filter((i) => i.projectId === sample.id)
      .map((i) => ({
        company_id: companyId,
        project_id: projectId,
        inflow_date: i.date,
        source: i.source,
        description: i.description,
        amount: i.amount,
      }));
    const sampleSubcons = SEED_STATE.subcons
      .filter((s) => s.projectId === sample.id)
      .map((s) => ({
        company_id: companyId,
        project_id: projectId,
        name: s.name,
        scope: s.scope,
        contract_value: s.contractValue,
        paid_amount: s.paidAmount,
        last_payment_date: s.lastPaymentDate,
      }));

    await Promise.all([
      sampleExpenses.length ? supabase.from("expenses").insert(sampleExpenses) : Promise.resolve(),
      sampleProgress.length ? supabase.from("progress_reports").insert(sampleProgress) : Promise.resolve(),
      sampleInflows.length ? supabase.from("cash_inflows").insert(sampleInflows) : Promise.resolve(),
      sampleSubcons.length ? supabase.from("subcon_contracts").insert(sampleSubcons) : Promise.resolve(),
    ]);

    await loadCloudWorkspace();
    setState((prev) => ({ ...prev, activeProjectId: projectId }));
    showToast("Proyek contoh lengkap dimuat (bisa dihapus kapan saja di Edit Proyek)");
  };

  const signOut = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuth(EMPTY_AUTH);
    setState(SEED_STATE);
    showToast("Anda berhasil keluar dari akun", "info");
  };

  const resetDemoData = () => {
    setState(SEED_STATE);
    window.localStorage.removeItem(STORAGE_KEY);
    showToast("Data contoh dikembalikan ke kondisi awal", "info");
  };

  return (
    <CashFlowContext.Provider
      value={{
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
        updateProject,
        deleteProject,
        updateRapCategory,
        addExpense,
        updateExpense,
        deleteExpense,
        bulkImportExpenses,
        addProgressReport,
        uploadProgressPhoto,
        getSignedPhotoUrl,
        addInflow,
        updateInflow,
        deleteInflow,
        recordSubconPayment,
        addSubconContract,
        updateSubconContract,
        deleteSubconContract,
        createRoleGroup,
        updateRoleGroupPermission,
        deleteRoleGroup,
        assignMemberRole,
        addTeamMember,
        seedSampleProjectToCloud,
        signOut,
        refreshCloudData: loadCloudWorkspace,
        resetDemoData,
        showToast,
      }}
    >
      {children}
    </CashFlowContext.Provider>
  );
}

export function useCashFlow() {
  const ctx = useContext(CashFlowContext);
  if (!ctx) {
    throw new Error("useCashFlow must be used inside CashFlowProvider");
  }
  return ctx;
}
