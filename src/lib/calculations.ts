import {
  COST_CATEGORIES,
  CashInflow,
  CostCategoryKey,
  ExpenseEntry,
  HealthStatus,
  Project,
  ProgressReport,
  SubconContract,
} from "@/types/costcontrol";

export interface CategorySummary {
  key: CostCategoryKey;
  label: string;
  shortLabel: string;
  groupLabel: string;
  excelCode: string;
  rap: number;
  realisasi: number;
  budgetWajar: number;
  variance: number; // RAP - Realisasi (negatif = boncos)
  serapanPct: number;
  earlyOverrun: boolean;
  status: HealthStatus;
}

export interface ProjectMetrics {
  project: Project;
  spkValue: number;
  ppnAmount: number;
  pphAmount: number;
  nettoValue: number;
  totalRap: number;
  totalRealisasi: number;
  physicalPct: number;
  marginRencana: number;
  marginRencanaPct: number;
  nilaiPrestasi: number;
  budgetWajar: number;
  marginAktual: number;
  serapanRapPct: number;
  indikasiBoncosDini: boolean;
  selisihBoncosDini: number; // Realisasi - Budget Wajar
  totalInflowKlien: number;
  totalInflowInvestor: number;
  totalInflow: number;
  saldoKas: number;
  totalKontrakSubkon: number;
  totalBayarSubkon: number;
  sisaKewajibanSubkon: number;
  status: HealthStatus;
  categories: CategorySummary[];
  boncosCategories: CategorySummary[];
  waspadaCategories: CategorySummary[];
  latestProgress: ProgressReport | null;
}

export function formatIDR(value: number): string {
  const abs = Math.abs(Math.round(value));
  const formatted = new Intl.NumberFormat("id-ID").format(abs);
  return value < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatCompactIDR(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace(".", ",")} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace(".", ",")} Jt`;
  }
  return formatIDR(value);
}

export function computeProjectMetrics(
  project: Project,
  expenses: ExpenseEntry[],
  progressReports: ProgressReport[],
  inflows: CashInflow[],
  subcons: SubconContract[]
): ProjectMetrics {
  const projExpenses = expenses.filter((e) => e.projectId === project.id);
  const projProgress = progressReports
    .filter((p) => p.projectId === project.id)
    .sort((a, b) => b.weekNumber - a.weekNumber);
  const projInflows = inflows.filter((i) => i.projectId === project.id);
  const projSubcons = subcons.filter((s) => s.projectId === project.id);

  const latestProgress = projProgress[0] ?? null;
  const physicalPct = latestProgress ? latestProgress.physicalPct : 0;

  const spkValue = project.spkValue;
  const ppnAmount = Math.round((spkValue * project.ppnRate) / 100);
  const pphAmount = Math.round((spkValue * project.pphRate) / 100);
  const nettoValue = spkValue - ppnAmount - pphAmount;

  const categories: CategorySummary[] = COST_CATEGORIES.map((meta) => {
    const rap = project.rapByCategory[meta.key] ?? 0;
    const realisasi = projExpenses
      .filter((e) => e.category === meta.key)
      .reduce((acc, cur) => acc + cur.amount, 0);
    const budgetWajar = Math.round((physicalPct / 100) * rap);
    const variance = rap - realisasi;
    const serapanPct = rap > 0 ? (realisasi / rap) * 100 : 0;
    const earlyOverrun = physicalPct > 0 && realisasi > budgetWajar * 1.08;

    let status: HealthStatus = "aman";
    if (realisasi > rap && rap > 0) {
      status = "boncos";
    } else if (serapanPct >= project.alertThresholdPct || earlyOverrun) {
      status = "waspada";
    }

    return {
      key: meta.key,
      label: meta.label,
      shortLabel: meta.shortLabel,
      groupLabel: meta.groupLabel,
      excelCode: meta.excelCode,
      rap,
      realisasi,
      budgetWajar,
      variance,
      serapanPct,
      earlyOverrun,
      status,
    };
  });

  const totalRap = categories.reduce((sum, c) => sum + c.rap, 0);
  const totalRealisasi = categories.reduce((sum, c) => sum + c.realisasi, 0);
  const marginRencana = spkValue - totalRap;
  const marginRencanaPct = spkValue > 0 ? (marginRencana / spkValue) * 100 : 0;
  const nilaiPrestasi = Math.round((physicalPct / 100) * spkValue);
  const budgetWajar = Math.round((physicalPct / 100) * totalRap);
  const marginAktual = nilaiPrestasi - totalRealisasi;
  const serapanRapPct = totalRap > 0 ? (totalRealisasi / totalRap) * 100 : 0;

  const selisihBoncosDini = totalRealisasi - budgetWajar;
  const indikasiBoncosDini = physicalPct > 0 && totalRealisasi > budgetWajar;

  const totalInflowKlien = projInflows
    .filter((i) => i.source === "klien")
    .reduce((sum, i) => sum + i.amount, 0);
  const totalInflowInvestor = projInflows
    .filter((i) => i.source === "investor")
    .reduce((sum, i) => sum + i.amount, 0);
  const totalInflow = totalInflowKlien + totalInflowInvestor;
  const saldoKas = totalInflow - totalRealisasi;

  const totalKontrakSubkon = projSubcons.reduce((s, c) => s + c.contractValue, 0);
  const totalBayarSubkon = projSubcons.reduce((s, c) => s + c.paidAmount, 0);
  const sisaKewajibanSubkon = totalKontrakSubkon - totalBayarSubkon;

  const boncosCategories = categories.filter((c) => c.status === "boncos");
  const waspadaCategories = categories.filter((c) => c.status === "waspada");

  let status: HealthStatus = "aman";
  if (totalRealisasi > totalRap || boncosCategories.length > 0) {
    status = "boncos";
  } else if (
    serapanRapPct >= project.alertThresholdPct ||
    indikasiBoncosDini ||
    waspadaCategories.length > 0
  ) {
    status = "waspada";
  }

  return {
    project,
    spkValue,
    ppnAmount,
    pphAmount,
    nettoValue,
    totalRap,
    totalRealisasi,
    physicalPct,
    marginRencana,
    marginRencanaPct,
    nilaiPrestasi,
    budgetWajar,
    marginAktual,
    serapanRapPct,
    indikasiBoncosDini,
    selisihBoncosDini,
    totalInflowKlien,
    totalInflowInvestor,
    totalInflow,
    saldoKas,
    totalKontrakSubkon,
    totalBayarSubkon,
    sisaKewajibanSubkon,
    status,
    categories,
    boncosCategories,
    waspadaCategories,
    latestProgress,
  };
}
