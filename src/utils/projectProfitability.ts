import { Transaction } from '../types/finance';
import {
  INITIAL_LABOUR_RECORDS,
  INITIAL_PROJECTS,
  LabourAttendanceRecord,
  STORAGE_DYNAMIC_PROJECTS_KEY,
  STORAGE_LABOUR_KEY,
  WorkLocationProject,
} from '../types/labour';
import { loadLandscapingProjects } from '../data/initialBrochures';

export interface ProjectExpenseDetail {
  id: string;
  date: string;
  description: string;
  category: string;
  materialCategory?: string;
  paidTo?: string;
  amount: number;
}

export interface ProjectIncomeDetail {
  id: string;
  date: string;
  description: string;
  category: string;
  paidTo?: string;
  amount: number;
}

export interface ActiveProjectProfitability {
  key: string;
  projectName: string;
  projectType: string;
  location?: string;
  supervisor?: string;
  budgetEstimate?: number;
  statusLabel: string;
  projectIncome: number;
  incomeCount: number;
  laborCost: number;
  laborPaid: number;
  laborPending: number;
  laborShiftCount: number;
  materialExpenses: number;
  materialExpenseCount: number;
  materialBreakdown: Record<string, number>;
  totalCost: number;
  netProfit: number;
  marginPercent: number | null;
  incomeDetails: ProjectIncomeDetail[];
  expenseDetails: ProjectExpenseDetail[];
}

export interface ProjectProfitabilityAggregate {
  projects: ActiveProjectProfitability[];
  totalIncome: number;
  totalLaborCost: number;
  totalLaborPending: number;
  totalMaterialExpenses: number;
  totalCost: number;
  totalNetProfit: number;
  overallMarginPercent: number | null;
  activeCount: number;
  profitableCount: number;
  lossCount: number;
}

function normalizeProjectKey(name: string): string {
  return name.trim().toLowerCase();
}

export function loadAllWorkProjects(): WorkLocationProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_DYNAMIC_PROJECTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_PROJECTS;
}

export function loadAllLabourRecords(): LabourAttendanceRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_LABOUR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_LABOUR_RECORDS;
}

function isLabourExpenseTx(tx: Transaction): boolean {
  const cat = (tx.category || '').toLowerCase();
  const sub = (tx.subcategory || '').toLowerCase();
  return (
    cat === 'payroll & labour' ||
    sub === 'daily wages' ||
    sub === 'labour advance'
  );
}

export function computeActiveProjectsProfitability(params: {
  transactions: Transaction[];
  includePrivateVault?: boolean;
  workProjects?: WorkLocationProject[];
  labourRecords?: LabourAttendanceRecord[];
}): ProjectProfitabilityAggregate {
  const {
    transactions,
    includePrivateVault = false,
    workProjects = loadAllWorkProjects(),
    labourRecords = loadAllLabourRecords(),
  } = params;

  const landscapingProjects = loadLandscapingProjects();

  const inactiveKeys = new Set<string>();
  const projectMetaMap = new Map<
    string,
    {
      name: string;
      type: string;
      location?: string;
      supervisor?: string;
      budgetEstimate?: number;
      statusLabel: string;
    }
  >();

  // 1. Seed from WorkLocationProject (active projects)
  workProjects.forEach((p) => {
    const key = normalizeProjectKey(p.name);
    if (!key) return;
    if (p.active === false) {
      inactiveKeys.add(key);
      return;
    }
    projectMetaMap.set(key, {
      name: p.name.trim(),
      type: p.type || 'Work Site',
      location: p.location,
      supervisor: p.supervisor,
      statusLabel: 'Active',
    });
  });

  // 2. Merge LandscapingProjects (excluding Completed)
  landscapingProjects.forEach((lp) => {
    const key = normalizeProjectKey(lp.projectName);
    if (!key) return;
    if (lp.status === 'Completed') {
      inactiveKeys.add(key);
      projectMetaMap.delete(key);
      return;
    }
    const existing = projectMetaMap.get(key);
    projectMetaMap.set(key, {
      name: existing?.name || lp.projectName.trim(),
      type: existing?.type || 'Landscaping Site',
      location: existing?.location || lp.siteLocation,
      supervisor: existing?.supervisor || lp.clientName,
      budgetEstimate: lp.budgetEstimate > 0 ? lp.budgetEstimate : existing?.budgetEstimate,
      statusLabel: lp.status || existing?.statusLabel || 'Active',
    });
  });

  // 3. Include any projectName referenced in active labour records or transactions (unless explicitly inactive)
  labourRecords.forEach((rec) => {
    const rawName = (rec.projectName || '').trim();
    const key = normalizeProjectKey(rawName);
    if (!key || inactiveKeys.has(key)) return;
    if (!projectMetaMap.has(key)) {
      projectMetaMap.set(key, {
        name: rawName,
        type: 'Operational Site',
        statusLabel: 'Active',
      });
    }
  });

  transactions.forEach((tx) => {
    const rawName = (tx.projectName || '').trim();
    const key = normalizeProjectKey(rawName);
    if (!key || inactiveKeys.has(key)) return;
    if (!projectMetaMap.has(key)) {
      projectMetaMap.set(key, {
        name: rawName,
        type: 'Project',
        statusLabel: 'Active',
      });
    }
  });

  // 4. Initialize accumulation buckets for each active project
  const bucketMap = new Map<string, ActiveProjectProfitability>();
  projectMetaMap.forEach((meta, key) => {
    bucketMap.set(key, {
      key,
      projectName: meta.name,
      projectType: meta.type,
      location: meta.location,
      supervisor: meta.supervisor,
      budgetEstimate: meta.budgetEstimate,
      statusLabel: meta.statusLabel,
      projectIncome: 0,
      incomeCount: 0,
      laborCost: 0,
      laborPaid: 0,
      laborPending: 0,
      laborShiftCount: 0,
      materialExpenses: 0,
      materialExpenseCount: 0,
      materialBreakdown: {},
      totalCost: 0,
      netProfit: 0,
      marginPercent: null,
      incomeDetails: [],
      expenseDetails: [],
    });
  });

  // 5. Aggregate Labour Attendance Costs per active project
  labourRecords.forEach((rec) => {
    const key = normalizeProjectKey(rec.projectName || '');
    const bucket = bucketMap.get(key);
    if (!bucket) return;

    const salary = Number(rec.salaryAmount || 0);
    const paid = Number(rec.advanceAmount || 0) + Number(rec.paidAmount || 0);
    const pending = Number(rec.balanceSalary ?? Math.max(0, salary - paid));

    bucket.laborCost += salary;
    bucket.laborPaid += Math.min(salary, paid);
    bucket.laborPending += pending;
    if (rec.present || salary > 0) {
      bucket.laborShiftCount += 1;
    }
  });

  // 6. Aggregate Project Income & Material / Direct Site Expenses from Finance Transactions
  transactions.forEach((tx) => {
    const isPrivate =
      tx.isPrivate ||
      tx.privacyLevel === 'private_vault' ||
      tx.accountId === 'wallet_secret_1';
    if (isPrivate && !includePrivateVault) return;

    const key = normalizeProjectKey(tx.projectName || '');
    if (!key) return;
    const bucket = bucketMap.get(key);
    if (!bucket) return;

    if (tx.type === 'income') {
      const amount = Number(tx.amount || 0);
      bucket.projectIncome += amount;
      bucket.incomeCount += 1;
      bucket.incomeDetails.push({
        id: tx.id,
        date: tx.date,
        description: tx.description,
        category: tx.category,
        paidTo: tx.paidTo,
        amount,
      });
    } else if (tx.type === 'expense') {
      const amount = Number(tx.amount || 0);
      if (isLabourExpenseTx(tx)) {
        // Explicit project-tagged payroll/wage expense not duplicated in attendance
        bucket.laborCost += amount;
        bucket.laborPaid += amount;
      } else {
        bucket.materialExpenses += amount;
        bucket.materialExpenseCount += 1;
        const matLabel = tx.materialCategory || tx.subcategory || tx.category || 'Site Material';
        bucket.materialBreakdown[matLabel] =
          (bucket.materialBreakdown[matLabel] || 0) + amount;
        bucket.expenseDetails.push({
          id: tx.id,
          date: tx.date,
          description: tx.description,
          category: tx.category,
          materialCategory: tx.materialCategory,
          paidTo: tx.paidTo,
          amount,
        });
      }
    }
  });

  // 7. Finalize net profit, margins, and sort newest details first
  const projects: ActiveProjectProfitability[] = Array.from(bucketMap.values()).map((b) => {
    const totalCost = b.laborCost + b.materialExpenses;
    const netProfit = b.projectIncome - totalCost;
    const marginPercent =
      b.projectIncome > 0
        ? Math.round(((netProfit / b.projectIncome) * 100) * 10) / 10
        : null;

    return {
      ...b,
      totalCost,
      netProfit,
      marginPercent,
      incomeDetails: b.incomeDetails.sort((x, y) => (y.date || '').localeCompare(x.date || '')),
      expenseDetails: b.expenseDetails.sort((x, y) => (y.date || '').localeCompare(x.date || '')),
    };
  });

  const totalIncome = projects.reduce((s, p) => s + p.projectIncome, 0);
  const totalLaborCost = projects.reduce((s, p) => s + p.laborCost, 0);
  const totalLaborPending = projects.reduce((s, p) => s + p.laborPending, 0);
  const totalMaterialExpenses = projects.reduce((s, p) => s + p.materialExpenses, 0);
  const totalCost = totalLaborCost + totalMaterialExpenses;
  const totalNetProfit = totalIncome - totalCost;
  const overallMarginPercent =
    totalIncome > 0
      ? Math.round(((totalNetProfit / totalIncome) * 100) * 10) / 10
      : null;

  const profitableCount = projects.filter((p) => p.netProfit > 0).length;
  const lossCount = projects.filter((p) => p.netProfit < 0).length;

  return {
    projects,
    totalIncome,
    totalLaborCost,
    totalLaborPending,
    totalMaterialExpenses,
    totalCost,
    totalNetProfit,
    overallMarginPercent,
    activeCount: projects.length,
    profitableCount,
    lossCount,
  };
}
