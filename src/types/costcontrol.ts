export type CostGroupKey = "upah_kerja" | "konstruksi" | "overhead";

export type CostCategoryKey =
  | "upah_borong_bangunan"
  | "upah_harian"
  | "upah_borong_item"
  | "supplier_terpasang"
  | "material_bangunan"
  | "penunjang_lain"
  | "overhead_lingkungan"
  | "overhead_lain";

export interface CostCategoryMeta {
  key: CostCategoryKey;
  label: string;
  shortLabel: string;
  group: CostGroupKey;
  groupLabel: string;
  excelCode: string;
}

export const COST_CATEGORIES: CostCategoryMeta[] = [
  {
    key: "upah_borong_bangunan",
    label: "Upah Borong Bangunan",
    shortLabel: "Borong Bangunan",
    group: "upah_kerja",
    groupLabel: "Upah Kerja",
    excelCode: "UK-01",
  },
  {
    key: "upah_harian",
    label: "Upah Harian",
    shortLabel: "Upah Harian",
    group: "upah_kerja",
    groupLabel: "Upah Kerja",
    excelCode: "UK-02",
  },
  {
    key: "upah_borong_item",
    label: "Upah Borong Item",
    shortLabel: "Borong Item",
    group: "upah_kerja",
    groupLabel: "Upah Kerja",
    excelCode: "UK-03",
  },
  {
    key: "supplier_terpasang",
    label: "Supplier / Terpasang",
    shortLabel: "Supplier/Terpasang",
    group: "upah_kerja",
    groupLabel: "Upah Kerja",
    excelCode: "UK-04",
  },
  {
    key: "material_bangunan",
    label: "Bangunan (Material)",
    shortLabel: "Material Bangunan",
    group: "konstruksi",
    groupLabel: "Konstruksi",
    excelCode: "KN-01",
  },
  {
    key: "penunjang_lain",
    label: "Penunjang / Lain-lain",
    shortLabel: "Penunjang",
    group: "konstruksi",
    groupLabel: "Konstruksi",
    excelCode: "KN-02",
  },
  {
    key: "overhead_lingkungan",
    label: "Lingkungan / Keamanan",
    shortLabel: "Lingkungan",
    group: "overhead",
    groupLabel: "Overhead",
    excelCode: "OH-01",
  },
  {
    key: "overhead_lain",
    label: "Overhead Lain-lain",
    shortLabel: "Overhead Lain",
    group: "overhead",
    groupLabel: "Overhead",
    excelCode: "OH-02",
  },
];

export type HealthStatus = "aman" | "waspada" | "boncos";

export type UserRole = "owner" | "admin" | "site_manager";

export interface RolePermissions {
  canViewMargin: boolean;
  canEditSpkRap: boolean;
  canInputExpense: boolean;
  canImportExcel: boolean;
  canInputProgress: boolean;
  canManageCashSubcon: boolean;
  canManageTeam: boolean;
}

export interface RoleGroup extends RolePermissions {
  id: string;
  name: string;
  isSystem: boolean;
}

export interface CompanyWorkspace {
  id: string;
  name: string;
  planStatus: "pilot" | "active" | "expired";
  trialEndsAt: string;
}

export interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  roleGroupId: string;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  client: string;
  location: string;
  siteManager: string;
  lt: number;
  lb: number;
  spkValue: number;
  ppnRate: number;
  pphRate: number;
  rapByCategory: Record<CostCategoryKey, number>;
  startDate: string;
  targetEndDate: string;
  alertThresholdPct: number;
  status: "aktif" | "selesai";
}

export interface ExpenseEntry {
  id: string;
  projectId: string;
  date: string;
  code: string;
  description: string;
  category: CostCategoryKey;
  amount: number;
  vendor: string;
  createdBy: string;
}

export interface ProgressReport {
  id: string;
  projectId: string;
  weekNumber: number;
  date: string;
  reportedBy: string;
  physicalPct: number;
  notes: string;
  photoLabel: string;
  photoPath?: string;
}

export interface CashInflow {
  id: string;
  projectId: string;
  date: string;
  source: "klien" | "investor";
  description: string;
  amount: number;
}

export interface SubconContract {
  id: string;
  projectId: string;
  name: string;
  scope: string;
  contractValue: number;
  paidAmount: number;
  lastPaymentDate: string;
}

export interface CashFlowState {
  projects: Project[];
  expenses: ExpenseEntry[];
  progressReports: ProgressReport[];
  inflows: CashInflow[];
  subcons: SubconContract[];
  roleGroups: RoleGroup[];
  teamMembers: TeamMember[];
  activeProjectId: string;
  activeRoleGroupId: string;
}
