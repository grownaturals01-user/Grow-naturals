import React, { useState, useMemo, useEffect } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { useFinance } from '../../context/FinanceContext';
import {
  ProjectStage,
  ProjectExecutionStatus,
  LandscapingProject,
  DailyMaterialUsed,
  DailyExpenseItem,
  ExpenseCategory,
} from '../../types/landscaping';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { PdfActionButton, EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import {
  Search,
  User,
  Calendar,
  Layers,
  Clock,
  CheckCircle2,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreVertical,
  Plus,
  Play,
  Pause,
  X,
  Edit2,
  Trash2,
  Receipt,
  FileText,
  Filter,
  ArrowRight,
  MapPin,
  Landmark,
  Wallet,
  TrendingUp,
  ArrowDownRight,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Users,
  Compass,
  Coins,
  FileCheck,
  ArrowUpDown,
  LayoutGrid,
  Table as TableIcon,
  Download,
  Building,
  Phone,
  Sparkles,
  ExternalLink,
  Pencil,
  AlertCircle,
  Truck,
  Droplets,
  Sprout,
  Package,
  MoreHorizontal,
  PlayCircle,
} from 'lucide-react';
import { ProjectSummaryPdfModal } from '../modals/ProjectSummaryPdfModal';
import { DateRangePicker, DateRange } from '../common/DateRangePicker';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import { PortfolioPaymentLedger } from './PortfolioPaymentLedger';
import { DailyActivitiesDashboardCard } from '../dashboard/DailyActivitiesDashboardCard';
import { ProjectQuickActionCards } from '../dashboard/ProjectQuickActionCards';
import { BlockToggleButton, CollapsibleBody } from '../common/CollapsibleBlock';

interface ProjectListProps {
  onOpenNewProject: () => void;
}

// Normalized status helper
export const normalizeExecutionStatus = (p: LandscapingProject): ProjectExecutionStatus => {
  if (p.executionStatus) {
    const s = p.executionStatus;
    if (s === 'onprogress') return 'In Progress';
    if (s === 'pending') return 'Pending';
    if (s === 'upcoming') return 'Upcoming';
    if (s === 'hold') return 'On Hold';
    if (s === 'completed') return 'Completed';
    return s;
  }
  if (p.currentStage === 'settlement') return 'Completed';
  if (p.currentStage === 'advance_planning') return 'Upcoming';
  if (p.currentStage === 'daily_operations' || p.currentStage === 'extra_work') return 'In Progress';
  return 'In Progress';
};

// Progress percentage helper
export const getProjectProgressPercent = (project: LandscapingProject): number => {
  if (project.step7Settlement?.projectProgressPercent !== undefined) {
    return project.step7Settlement.projectProgressPercent;
  }
  if (project.step4Planning?.milestones && project.step4Planning.milestones.length > 0) {
    const total = project.step4Planning.milestones.reduce((acc, m) => acc + (m.progressPercent || 0), 0);
    return Math.round(total / project.step4Planning.milestones.length);
  }
  if (project.currentStage === 'settlement') return 100;
  if (project.currentStage === 'advance_planning') return 0;
  if (project.currentStage === 'daily_operations') return 50;
  return 25;
};

export const getDynamicProjectCardBadge = (
  project: LandscapingProject,
  dueAmount: number
): { label: string; pillClass: string; dotClass: string } => {
  const status = normalizeExecutionStatus(project);
  const progress = getProjectProgressPercent(project);
  const isSettled =
    (status === 'Closed & Settled' ||
      status === 'Completed' ||
      Boolean(project.step7Settlement?.isCompleted)) &&
    dueAmount <= 0;

  if (isSettled) {
    return {
      label: 'Settled',
      pillClass: 'bg-[#E2F2E8] text-[#143D2B] border-[#B7DEC4]',
      dotClass: 'bg-[#16A34A]',
    };
  }

  if (status === 'On Hold') {
    return {
      label: 'On Hold',
      pillClass: 'bg-[#FAE8EC] text-[#7D263A] border-[#F2D1D9]',
      dotClass: 'bg-[#E11D48]',
    };
  }

  const isCompletionPending =
    status === 'Completed' ||
    project.currentStage === 'settlement' ||
    (status === 'Pending' &&
      (project.currentStage === 'extra_work' || progress >= 75)) ||
    (status === 'In Progress' && progress >= 90 && dueAmount > 0);

  if (isCompletionPending) {
    return {
      label: 'Completion Pending',
      pillClass: 'bg-[#FEF5DE] text-[#7A5108] border-[#F2D896]',
      dotClass: 'bg-[#D97706]',
    };
  }

  const isPlanning =
    status === 'Upcoming' ||
    (status === 'Pending' &&
      (project.currentStage === 'enquiry' ||
        project.currentStage === 'site_visit' ||
        project.currentStage === 'quotation' ||
        project.currentStage === 'advance_planning')) ||
    (project.currentStage === 'advance_planning' && progress === 0);

  if (isPlanning) {
    return {
      label: 'Planning',
      pillClass: 'bg-[#E8F2FD] text-[#174372] border-[#C2DCFA]',
      dotClass: 'bg-[#2563EB]',
    };
  }

  if (status === 'Pending') {
    return {
      label: 'Pending',
      pillClass: 'bg-[#FDEEE7] text-[#7D3618] border-[#F7CBB8]',
      dotClass: 'bg-[#EA580C]',
    };
  }

  return {
    label: 'In Progress',
    pillClass: 'bg-[#DDF5EA] text-[#165B38] border-[#BBE8D3]',
    dotClass: 'bg-[#22C55E]',
  };
};


export const ProjectList: React.FC<ProjectListProps> = ({ onOpenNewProject }) => {
  const {
    projects,
    expenses,
    companyResources,
    selectProject,
    currency,
    updateProject,
    deleteProject,
    addDailyOperationLog,
    updateDailyOperationLog,
    addExpense,
    updateExpense,
    deleteExpense,
    setCurrentView,
  } = useProjects();
  const {
    transactions: financeTransactions,
    totalBankBalance,
    totalCashInHand,
    upcomingPaymentsTotal,
  } = useFinance();

  // Dashboard Main Tab: Projects Overview vs Payment Ledger vs All Transactions
  const [dashboardTab, setDashboardTab] = useState<'projects' | 'ledger' | 'transactions'>('projects');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'received' | 'expense' | 'transfer'>('all');
  const [txProjectFilter, setTxProjectFilter] = useState<string>('all');
  const [txSearchQuery, setTxSearchQuery] = useState<string>('');

  // Section Toggle States
  const [openBlocks, setOpenBlocks] = useState({
    activeProjects: true,
    dailyOps: true,
    siteOverview: true,
    directory: true,
    projectCards: true,
  });
  const toggleBlock = (key: keyof typeof openBlocks) =>
    setOpenBlocks(prev => ({ ...prev, [key]: !prev[key] }));

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilterTab, setSelectedFilterTab] = useState<'All' | 'In Progress' | 'Pending' | 'Upcoming' | 'On Hold' | 'Completed'>('All');
  const [activeTableStatusFilter, setActiveTableStatusFilter] = useState<'All' | 'In Progress' | 'Pending' | 'Upcoming' | 'On Hold'>('All');
  const [siteOverviewStatusFilter, setSiteOverviewStatusFilter] = useState<'All' | 'In Progress' | 'Pending' | 'Upcoming' | 'On Hold' | 'Completed'>('All');
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [supervisorFilter, setSupervisorFilter] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'this_week' | 'this_month' | 'custom'>('all');
  const [customDateRange, setCustomDateRange] = useState<DateRange>({ startDate: '', endDate: '' });
  const [sortBy, setSortBy] = useState<'priority_active' | 'recent' | 'budget_desc' | 'progress_desc' | 'name_asc'>('priority_active');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [projectCardsPage, setProjectCardsPage] = useState(1);
  const [timeframeFilter, setTimeframeFilter] = useState<'all' | 'today' | 'this_week'>('all');
  const [siteFilter, setSiteFilter] = useState<string>('all');

  // More Filters state
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [budgetRangeFilter, setBudgetRangeFilter] = useState<'all' | 'under_300k' | '300k_600k' | 'above_600k'>('all');
  const [locationFilter, setLocationFilter] = useState<'all' | 'chargeable' | 'waived'>('all');
  const [stageFilter, setStageFilter] = useState<'all' | 'daily_operations' | 'advance_planning' | 'extra_work' | 'settlement'>('all');
  const [profitFilter, setProfitFilter] = useState<'all' | 'profitable' | 'review'>('all');

  // Modals & Edit/Delete States
  const [summaryPdfProject, setSummaryPdfProject] = useState<LandscapingProject | null>(null);
  const [editingProject, setEditingProject] = useState<LandscapingProject | null>(null);
  const [editProjectTitle, setEditProjectTitle] = useState('');
  const [editClientName, setEditClientName] = useState('');
  const [editClientPhone, setEditClientPhone] = useState('');
  const [editClientEmail, setEditClientEmail] = useState('');
  const [editClientCity, setEditClientCity] = useState('');
  const [editClientType, setEditClientType] = useState('');
  const [editSiteAddress, setEditSiteAddress] = useState('');
  const [editLocationType, setEditLocationType] = useState<'Inside Madurai' | 'Outside Madurai'>('Inside Madurai');
  const [editOutstationCharge, setEditOutstationCharge] = useState<number>(0);
  const [editProjectStatus, setEditProjectStatus] = useState<ProjectExecutionStatus>('In Progress');
  const [editProjectStage, setEditProjectStage] = useState<ProjectStage>('daily_operations');
  const [editSupervisorName, setEditSupervisorName] = useState('');
  const [editProjectBudget, setEditProjectBudget] = useState<number>(0);
  const [editProjectNotes, setEditProjectNotes] = useState('');
  const [deleteConfirmProject, setDeleteConfirmProject] = useState<LandscapingProject | null>(null);

  // Daily Operations Material Log Add/Edit/Delete States
  const [showLogMaterialModal, setShowLogMaterialModal] = useState(false);
  const [editingMaterialEntry, setEditingMaterialEntry] = useState<{
    projectId: string;
    logId: string;
    materialId: string;
    materialName: string;
    quantityUsed: number;
    unit: string;
    approxValue: number;
    date: string;
  } | null>(null);
  const [matFormProjectId, setMatFormProjectId] = useState('');
  const [matFormName, setMatFormName] = useState('');
  const [matFormQty, setMatFormQty] = useState<number>(1);
  const [matFormUnit, setMatFormUnit] = useState('kg');
  const [matFormCost, setMatFormCost] = useState<number>(0);
  const [matFormDate, setMatFormDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [deleteMaterialConfirm, setDeleteMaterialConfirm] = useState<{
    projectId: string;
    logId: string;
    materialId: string;
    materialName: string;
  } | null>(null);

  // Daily Operations Sub-View & Petty Cash Add/Edit/Delete States (Front Page Widget)
  const [dailyOpsView, setDailyOpsView] = useState<'all' | 'materials' | 'petty-cash'>('all');
  const [dailyOpsSearch, setDailyOpsSearch] = useState('');
  const [showLogPettyCashModal, setShowLogPettyCashModal] = useState(false);
  const [editingPettyCashEntry, setEditingPettyCashEntry] = useState<{
    source: 'daily-log' | 'global-expense';
    projectId?: string;
    logId?: string;
    expenseId: string;
    category: DailyExpenseItem['category'] | ExpenseCategory;
    description: string;
    amount: number;
    date: string;
  } | null>(null);
  const [pcFormProjectId, setPcFormProjectId] = useState('');
  const [pcFormCategory, setPcFormCategory] = useState<DailyExpenseItem['category']>('Tea & Snacks');
  const [pcFormDescription, setPcFormDescription] = useState('');
  const [pcFormAmount, setPcFormAmount] = useState<number>(0);
  const [pcFormDate, setPcFormDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [deletePettyCashConfirm, setDeletePettyCashConfirm] = useState<{
    source: 'daily-log' | 'global-expense';
    projectId?: string;
    logId?: string;
    expenseId: string;
    description: string;
    amount: number;
  } | null>(null);

  // Active converted projects (excluding kept Enquiry history records)
  const activeConvertedProjects = useMemo(() => {
    return projects.filter(p => p.isConvertedToProject && p.recordType !== 'enquiry');
  }, [projects]);

  // Project Counts specifically requested: Total, Pending, Upcoming, Finished (Completed) + In Progress, On Hold
  const projectCounts = useMemo(() => {
    let total = activeConvertedProjects.length;
    let inProgress = 0;
    let pending = 0;
    let upcoming = 0;
    let onHold = 0;
    let completed = 0;

    activeConvertedProjects.forEach(p => {
      const status = normalizeExecutionStatus(p);
      if (status === 'In Progress') inProgress++;
      else if (status === 'Pending') pending++;
      else if (status === 'Upcoming') upcoming++;
      else if (status === 'On Hold') onHold++;
      else if (status === 'Completed' || status === 'Closed & Settled') completed++;
    });

    return {
      total,
      inProgress,
      pending,
      upcoming,
      onHold,
      completed,
    };
  }, [activeConvertedProjects]);

  // Live Project Financial Snapshot Helper (always reflects current context state)
  const getProjectMetrics = (p: LandscapingProject) => {
    const fin = calculateProjectFinancials(p);
    const contractBudget = fin.totalContractValue || Number(p.step1Enquiry?.estimatedBudget) || 0;
    const paidAmount = fin.totalCollected || 0;
    const dueAmount = Math.max(0, contractBudget - paidAmount);
    const paidPercent = contractBudget > 0 ? Math.min(100, Math.round((paidAmount / contractBudget) * 100)) : 0;
    const profitAmount = contractBudget - (fin.totalExpenses || 0);
    const supervisor = p.step4Planning?.supervisorName?.trim() || 'Unassigned';
    const siteLogsCount = (p.step5DailyOperations || []).length;
    return {
      fin,
      contractBudget,
      paidAmount,
      dueAmount,
      paidPercent,
      profitAmount,
      isProfitPositive: profitAmount >= 0,
      supervisor,
      siteLogsCount,
    };
  };

  // Aggregate Metrics Computed Dynamically from Live Projects & Finance State
  const stats = useMemo(() => {
    let totalPortfolio = 0;
    let totalCollected = 0;
    let totalReceivables = 0;
    let totalExpensesSum = 0;

    activeConvertedProjects.forEach((p) => {
      const m = getProjectMetrics(p);
      totalPortfolio += m.contractBudget;
      totalCollected += m.paidAmount;
      totalReceivables += m.dueAmount;
      totalExpensesSum += m.fin.totalExpenses || 0;
    });

    const activeCrewCount =
      companyResources.filter((r) => r.status === 'active').length ||
      activeConvertedProjects.reduce((sum, p) => {
        const lastLog = p.step5DailyOperations?.[p.step5DailyOperations.length - 1];
        return sum + ((lastLog?.workers?.skilledWorkersCount || 0) + (lastLog?.workers?.unskilledWorkersCount || 0));
      }, 0);

    return {
      totalPortfolio,
      totalCollected,
      activeSites: projectCounts.inProgress,
      deployedCrew: activeCrewCount,
      receivables: totalReceivables,
      upcomingPayments: upcomingPaymentsTotal,
      totalBankBalance,
      cashInHand: totalCashInHand,
      totalIncome: totalCollected,
      totalExpenses: totalExpensesSum,
      totalCount: projectCounts.total,
      inProgressCount: projectCounts.inProgress,
      pendingCount: projectCounts.pending,
      upcomingCount: projectCounts.upcoming,
      onHoldCount: projectCounts.onHold,
      completedCount: projectCounts.completed,
    };
  }, [activeConvertedProjects, projectCounts, companyResources, upcomingPaymentsTotal, totalBankBalance, totalCashInHand]);

  // Computed active projects table slice + status-filtered overview table
  const overviewAnalytics = useMemo(() => {
    const statusPriorityOrder: Record<string, number> = {
      'In Progress': 0,
      'Pending': 1,
      'Upcoming': 2,
      'On Hold': 3,
      'Completed': 4,
      'Closed & Settled': 5,
    };

    const nonCompleted = activeConvertedProjects.filter(
      (p) => normalizeExecutionStatus(p) !== 'Completed' && normalizeExecutionStatus(p) !== 'Closed & Settled'
    );

    const activeSitesTable = nonCompleted
      .filter((p) => {
        if (activeTableStatusFilter === 'All') return true;
        return normalizeExecutionStatus(p) === activeTableStatusFilter;
      })
      .sort((a, b) => {
        const pa = statusPriorityOrder[normalizeExecutionStatus(a)] ?? 9;
        const pb = statusPriorityOrder[normalizeExecutionStatus(b)] ?? 9;
        return pa - pb;
      });

    const filteredSiteOverview = activeConvertedProjects
      .filter((p) => {
        if (siteOverviewStatusFilter === 'All') return true;
        const s = normalizeExecutionStatus(p);
        if (siteOverviewStatusFilter === 'Completed') {
          return s === 'Completed' || s === 'Closed & Settled';
        }
        return s === siteOverviewStatusFilter;
      })
      .sort((a, b) => {
        const pa = statusPriorityOrder[normalizeExecutionStatus(a)] ?? 9;
        const pb = statusPriorityOrder[normalizeExecutionStatus(b)] ?? 9;
        return pa - pb;
      });

    return {
      activeSitesTable,
      nonCompletedCount: nonCompleted.length,
      filteredSiteOverview,
    };
  }, [activeConvertedProjects, activeTableStatusFilter, siteOverviewStatusFilter]);

  // Unified All Transactions across Projects (Receipts, Wages, Daily Expenses, Materials) + Site Expenses + Bank/Cash Register
  interface UnifiedTransactionItem {
    id: string;
    date: string;
    type: 'received' | 'expense' | 'transfer';
    title: string;
    category: string;
    partyOrAccount: string;
    paymentMode: string;
    reference?: string;
    amount: number;
    projectId?: string;
    projectCode?: string;
    projectTitle?: string;
  }

  const allTransactions = useMemo<UnifiedTransactionItem[]>(() => {
    const items: UnifiedTransactionItem[] = [];

    activeConvertedProjects.forEach((p) => {
      const pCode = p.convertedProjectId || p.code;
      const clientName = p.step1Enquiry?.clientName || 'Client';

      // 1. Advance Payment Received
      const adv = Number(p.step4Planning?.advanceReceivedAmount) || 0;
      if (adv > 0) {
        items.push({
          id: `proj-adv-${p.id}`,
          date: p.step4Planning?.advancePaymentDate || p.convertedDate || p.createdAt || '2026-10-01',
          type: 'received',
          title: 'Client Mobilization Advance',
          category: 'Advance Payment',
          partyOrAccount: clientName,
          paymentMode: p.step4Planning?.paymentMode || 'Bank Transfer',
          reference: p.step4Planning?.transactionReference || p.step4Planning?.advanceReceiptNumber,
          amount: adv,
          projectId: p.id,
          projectCode: pCode,
          projectTitle: p.title,
        });
      }

      // 2. Milestone / Part Payments
      (p.step6ExtraWork?.partPayments || []).forEach((pp) => {
        const amt = Number(pp.amount) || 0;
        if (amt > 0) {
          items.push({
            id: `proj-part-${p.id}-${pp.id}`,
            date: pp.date || p.updatedAt || '2026-10-15',
            type: 'received',
            title: pp.milestoneTitle || 'Milestone Part Payment',
            category: 'Client Receipt',
            partyOrAccount: clientName,
            paymentMode: pp.paymentMode || 'Bank Transfer',
            reference: pp.referenceNo || pp.receiptNumber,
            amount: amt,
            projectId: p.id,
            projectCode: pCode,
            projectTitle: p.title,
          });
        }
      });

      // 3. Final Settlement Payment
      const finalAmt = Number(p.step7Settlement?.finalSettlementPaymentReceived) || 0;
      if (finalAmt > 0) {
        items.push({
          id: `proj-settle-${p.id}`,
          date: p.step7Settlement?.settlementPaymentDate || p.step7Settlement?.completionDate || p.updatedAt || '2026-10-28',
          type: 'received',
          title: 'Final Handover Settlement',
          category: 'Final Settlement',
          partyOrAccount: clientName,
          paymentMode: p.step7Settlement?.settlementPaymentMode || 'Bank Transfer',
          reference: p.step7Settlement?.settlementRef || p.step7Settlement?.completionCertificateNumber,
          amount: finalAmt,
          projectId: p.id,
          projectCode: pCode,
          projectTitle: p.title,
        });
      }

      // 4. Daily Operations Logs (Labour, Supervisor, Daily Expenses, Materials)
      (p.step5DailyOperations || []).forEach((log) => {
        const skilledCost = (Number(log.workers?.skilledWorkersCount) || 0) * (Number(log.workers?.skilledDailyWageRate) || 0);
        const unskilledCost = (Number(log.workers?.unskilledWorkersCount) || 0) * (Number(log.workers?.unskilledDailyWageRate) || 0);
        const contractCost = Number(log.workers?.contractLabourAmount) || 0;
        const wageTotal = skilledCost + unskilledCost + contractCost;

        if (wageTotal > 0) {
          items.push({
            id: `log-wage-${p.id}-${log.id}`,
            date: log.date,
            type: 'expense',
            title: `Site Crew Wages (${(log.workers?.skilledWorkersCount || 0) + (log.workers?.unskilledWorkersCount || 0)} workers)`,
            category: 'Labour & Wages',
            partyOrAccount: log.workers?.contractLabourTeamName || 'Daily Site Muster',
            paymentMode: 'Cash / Daily Muster',
            amount: wageTotal,
            projectId: p.id,
            projectCode: pCode,
            projectTitle: p.title,
          });
        }

        const supCost = Number(log.supervisorSalaryAllocation) || 0;
        if (supCost > 0) {
          items.push({
            id: `log-sup-${p.id}-${log.id}`,
            date: log.date,
            type: 'expense',
            title: 'Supervisor Daily Allocation',
            category: 'Supervisor Salary',
            partyOrAccount: p.step4Planning?.supervisorName || 'Site Supervisor',
            paymentMode: 'Salary Allocation',
            amount: supCost,
            projectId: p.id,
            projectCode: pCode,
            projectTitle: p.title,
          });
        }

        (log.expenses || []).forEach((exp) => {
          const expAmt = Number(exp.amount) || 0;
          if (expAmt > 0) {
            items.push({
              id: `log-exp-${p.id}-${log.id}-${exp.id}`,
              date: log.date,
              type: 'expense',
              title: exp.description || exp.category,
              category: exp.category,
              partyOrAccount: 'Site Petty Cash',
              paymentMode: 'Cash',
              amount: expAmt,
              projectId: p.id,
              projectCode: pCode,
              projectTitle: p.title,
            });
          }
        });

        (log.materialsUsed || []).forEach((mat) => {
          const matAmt = Number(mat.approxValue) || 0;
          if (matAmt > 0) {
            items.push({
              id: `log-mat-${p.id}-${log.id}-${mat.id}`,
              date: log.date,
              type: 'expense',
              title: `${mat.materialName} (${mat.quantityUsed} ${mat.unit})`,
              category: 'Materials & Turf',
              partyOrAccount: 'Nursery / Site Stock',
              paymentMode: 'Stock / Vendor',
              amount: matAmt,
              projectId: p.id,
              projectCode: pCode,
              projectTitle: p.title,
            });
          }
        });
      });
    });

    // 5. Global Site & Petty Expenses
    expenses.forEach((exp) => {
      const linkedProj = projects.find((p) => p.id === exp.projectId);
      items.push({
        id: `global-exp-${exp.id}`,
        date: exp.date,
        type: 'expense',
        title: exp.title,
        category: exp.category,
        partyOrAccount: exp.payeeName || 'General Payee',
        paymentMode: exp.paymentMode || 'Cash',
        reference: exp.voucherNo || exp.billInvoiceNo,
        amount: Number(exp.amount) || 0,
        projectId: exp.projectId,
        projectCode: linkedProj ? (linkedProj.convertedProjectId || linkedProj.code) : undefined,
        projectTitle: exp.projectName || linkedProj?.title || 'General Overhead',
      });
    });

    // 6. Bank & Cash Register Transactions (FinanceContext)
    financeTransactions.forEach((ft) => {
      items.push({
        id: `fin-tx-${ft.id}`,
        date: ft.date,
        type: ft.type === 'Income' ? 'received' : ft.type === 'Transfer' ? 'transfer' : 'expense',
        title: ft.description,
        category: ft.subCategory ? `${ft.mainCategory} · ${ft.subCategory}` : ft.mainCategory,
        partyOrAccount:
          ft.type === 'Transfer'
            ? `${ft.fromAccountName || 'Bank'} → ${ft.toAccountName || 'Cash'}`
            : ft.payeeOrPayer || ft.toAccountName || ft.fromAccountName || 'Account',
        paymentMode: ft.toAccountName || ft.fromAccountName || 'Bank / Cash',
        amount: Number(ft.amount) || 0,
      });
    });

    return items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [activeConvertedProjects, projects, expenses, financeTransactions]);

  const txStats = useMemo(() => {
    let receivedCount = 0;
    let expenseCount = 0;
    let transferCount = 0;
    let totalReceived = 0;
    let totalExpense = 0;

    allTransactions.forEach((t) => {
      if (t.type === 'received') {
        receivedCount++;
        totalReceived += t.amount;
      } else if (t.type === 'expense') {
        expenseCount++;
        totalExpense += t.amount;
      } else {
        transferCount++;
      }
    });

    return {
      totalCount: allTransactions.length,
      receivedCount,
      expenseCount,
      transferCount,
      totalReceived,
      totalExpense,
      netFlow: totalReceived - totalExpense,
    };
  }, [allTransactions]);

  const filteredAllTransactions = useMemo(() => {
    return allTransactions.filter((tx) => {
      if (txTypeFilter !== 'all' && tx.type !== txTypeFilter) return false;
      if (txProjectFilter === 'accounts' && tx.projectId) return false;
      if (txProjectFilter !== 'all' && txProjectFilter !== 'accounts' && tx.projectId !== txProjectFilter) return false;
      if (txSearchQuery.trim()) {
        const q = txSearchQuery.toLowerCase().trim();
        const hit =
          tx.title.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          tx.partyOrAccount.toLowerCase().includes(q) ||
          (tx.projectCode || '').toLowerCase().includes(q) ||
          (tx.projectTitle || '').toLowerCase().includes(q) ||
          (tx.reference || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allTransactions, txTypeFilter, txProjectFilter, txSearchQuery]);

  // Count active "More Filters"
  const extraFiltersCount = useMemo(() => {
    let count = 0;
    if (budgetRangeFilter !== 'all') count++;
    if (locationFilter !== 'all') count++;
    if (stageFilter !== 'all') count++;
    if (profitFilter !== 'all') count++;
    return count;
  }, [budgetRangeFilter, locationFilter, stageFilter, profitFilter]);

  // Distinct clients and supervisors
  const distinctClients = useMemo(() => {
    const set = new Set<string>();
    activeConvertedProjects.forEach(p => {
      const name = (p.step1Enquiry?.clientName || '').trim();
      if (name) set.add(name);
    });
    return Array.from(set).sort();
  }, [activeConvertedProjects]);

  const distinctSupervisors = useMemo(() => {
    const set = new Set<string>();
    activeConvertedProjects.forEach(p => {
      const sup = (p.step4Planning?.supervisorName || '').trim() || 'Unassigned';
      set.add(sup);
    });
    return Array.from(set).sort();
  }, [activeConvertedProjects]);

  // Live aggregated Daily Operations Materials & Petty Cash Vouchers across active projects
  const dailyOperationsSummary = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];

    const allMatEntries: Array<{
      projectId: string;
      projectCode: string;
      projectTitle: string;
      logId: string;
      date: string;
      materialId: string;
      materialName: string;
      quantityUsed: number;
      unit: string;
      approxValue: number;
    }> = [];

    const allPettyCashEntries: Array<{
      source: 'daily-log' | 'global-expense';
      projectId?: string;
      projectCode: string;
      projectTitle: string;
      logId?: string;
      expenseId: string;
      date: string;
      category: DailyExpenseItem['category'] | ExpenseCategory;
      description: string;
      amount: number;
      paymentMode?: string;
    }> = [];

    activeConvertedProjects.forEach((p) => {
      if (siteFilter !== 'all' && p.id !== siteFilter) return;
      const pCode = p.convertedProjectId || p.code;
      (p.step5DailyOperations || []).forEach((log) => {
        if (timeframeFilter === 'today' && log.date !== todayStr) return;
        if (timeframeFilter === 'this_week' && log.date < weekAgo) return;

        (log.expenses || []).forEach((exp) => {
          allPettyCashEntries.push({
            source: 'daily-log',
            projectId: p.id,
            projectCode: pCode,
            projectTitle: p.title,
            logId: log.id,
            expenseId: exp.id,
            date: log.date,
            category: exp.category,
            description: exp.description || exp.category,
            amount: Number(exp.amount) || 0,
            paymentMode: 'Site Petty Cash',
          });
        });

        (log.materialsUsed || []).forEach((mat) => {
          allMatEntries.push({
            projectId: p.id,
            projectCode: pCode,
            projectTitle: p.title,
            logId: log.id,
            date: log.date,
            materialId: mat.id,
            materialName: mat.materialName,
            quantityUsed: mat.quantityUsed,
            unit: mat.unit,
            approxValue: Number(mat.approxValue) || 0,
          });
        });
      });
    });

    expenses.forEach((exp) => {
      if (siteFilter !== 'all' && exp.projectId !== siteFilter) return;
      if (timeframeFilter === 'today' && exp.date !== todayStr) return;
      if (timeframeFilter === 'this_week' && exp.date < weekAgo) return;

      const linkedProj = activeConvertedProjects.find((p) => p.id === exp.projectId);
      allPettyCashEntries.push({
        source: 'global-expense',
        projectId: exp.projectId,
        projectCode: linkedProj ? (linkedProj.convertedProjectId || linkedProj.code) : 'GEN',
        projectTitle: exp.projectName || linkedProj?.title || 'General Overhead',
        expenseId: exp.id,
        date: exp.date,
        category: exp.category,
        description: exp.title || exp.category,
        amount: Number(exp.amount) || 0,
        paymentMode: exp.paymentMode || 'Petty Cash',
      });
    });

    const totalMaterialCost = allMatEntries.reduce((s, item) => s + item.approxValue, 0);
    const totalPettyCashCost = allPettyCashEntries.reduce((s, item) => s + item.amount, 0);
    return {
      materials: allMatEntries.sort((a, b) => (b.date || '').localeCompare(a.date || '')),
      totalMaterialCost,
      pettyCash: allPettyCashEntries.sort((a, b) => (b.date || '').localeCompare(a.date || '')),
      totalPettyCashCost,
      pettyCashCount: allPettyCashEntries.length,
    };
  }, [activeConvertedProjects, siteFilter, timeframeFilter, expenses]);

  const filteredDailyOpsItems = useMemo(() => {
    const q = dailyOpsSearch.trim().toLowerCase();
    const items: Array<
      | {
          kind: 'material';
          key: string;
          date: string;
          projectId: string;
          projectCode: string;
          projectTitle: string;
          title: string;
          subtitle: string;
          badge: string;
          amount: number;
          raw: (typeof dailyOperationsSummary.materials)[number];
        }
      | {
          kind: 'petty-cash';
          key: string;
          date: string;
          projectId?: string;
          projectCode: string;
          projectTitle: string;
          title: string;
          subtitle: string;
          badge: string;
          amount: number;
          raw: (typeof dailyOperationsSummary.pettyCash)[number];
        }
    > = [];

    if (dailyOpsView !== 'petty-cash') {
      dailyOperationsSummary.materials.forEach((m) => {
        items.push({
          kind: 'material',
          key: `mat-${m.projectId}-${m.logId}-${m.materialId}`,
          date: m.date,
          projectId: m.projectId,
          projectCode: m.projectCode,
          projectTitle: m.projectTitle,
          title: m.materialName,
          subtitle: `${m.quantityUsed} ${m.unit} · ${m.date}`,
          badge: 'Material',
          amount: m.approxValue,
          raw: m,
        });
      });
    }

    if (dailyOpsView !== 'materials') {
      dailyOperationsSummary.pettyCash.forEach((pc) => {
        items.push({
          kind: 'petty-cash',
          key: `pc-${pc.source}-${pc.projectId || 'gen'}-${pc.logId || 'exp'}-${pc.expenseId}`,
          date: pc.date,
          projectId: pc.projectId,
          projectCode: pc.projectCode,
          projectTitle: pc.projectTitle,
          title: pc.description,
          subtitle: `${pc.paymentMode || 'Petty Cash'} · ${pc.date}`,
          badge: pc.category,
          amount: pc.amount,
          raw: pc,
        });
      });
    }

    const filtered = items.filter((item) => {
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q) ||
        item.projectCode.toLowerCase().includes(q) ||
        item.projectTitle.toLowerCase().includes(q) ||
        item.date.toLowerCase().includes(q)
      );
    });

    filtered.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const totalAmount = filtered.reduce((sum, item) => sum + item.amount, 0);
    return { items: filtered, totalAmount };
  }, [dailyOperationsSummary, dailyOpsView, dailyOpsSearch]);

  // Action Helpers for Edit Project / Quick Status & Stage / Material
  const handleQuickStatusUpdate = (proj: LandscapingProject, nextStatus: ProjectExecutionStatus) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const isCompleted = nextStatus === 'Completed' || nextStatus === 'Closed & Settled';
    updateProject({
      ...proj,
      executionStatus: nextStatus,
      currentStage: isCompleted ? 'settlement' : proj.currentStage,
      step7Settlement: {
        ...proj.step7Settlement,
        isCompleted,
      },
      updatedAt: todayStr,
    });
  };

  const handleQuickStageUpdate = (proj: LandscapingProject, nextStage: ProjectStage) => {
    const todayStr = new Date().toISOString().split('T')[0];
    updateProject({
      ...proj,
      currentStage: nextStage,
      executionStatus: nextStage === 'settlement' ? 'Completed' : proj.executionStatus,
      step7Settlement: {
        ...proj.step7Settlement,
        isCompleted: nextStage === 'settlement' ? true : proj.step7Settlement?.isCompleted,
      },
      updatedAt: todayStr,
    });
  };

  const openEditProjectModal = (proj: LandscapingProject) => {
    const m = getProjectMetrics(proj);
    setEditingProject(proj);
    setEditProjectTitle(proj.title || '');
    setEditClientName(proj.step1Enquiry?.clientName || '');
    setEditClientPhone(proj.step1Enquiry?.phone || '');
    setEditClientEmail(proj.step1Enquiry?.email || '');
    setEditClientCity(proj.step1Enquiry?.city || 'Madurai');
    setEditClientType(proj.step1Enquiry?.clientType || 'Residential Garden');
    setEditSiteAddress(proj.step1Enquiry?.siteAddress || '');
    setEditLocationType(proj.step1Enquiry?.locationType || 'Inside Madurai');
    setEditOutstationCharge(Number(proj.step1Enquiry?.outstationLogisticsCharge) || 0);
    setEditProjectStatus(normalizeExecutionStatus(proj));
    setEditProjectStage(proj.currentStage || 'daily_operations');
    setEditSupervisorName(proj.step4Planning?.supervisorName || '');
    setEditProjectBudget(m.contractBudget);
    setEditProjectNotes(proj.step1Enquiry?.notes || '');
  };

  const handleSaveEditProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    const todayStr = new Date().toISOString().split('T')[0];
    const extraApproved = (editingProject.step6ExtraWork?.extraWorks || [])
      .filter((ew) => ew.status === 'Client Approved' || ew.status === 'Completed')
      .reduce((s, ew) => s + (Number(ew.quotedToClient) || 0), 0);
    const logisticsCharge =
      editLocationType === 'Outside Madurai' ? Math.max(0, Number(editOutstationCharge) || 0) : 0;
    const chargeableDistance = editingProject.step2SiteVisit?.isFreeVisit ? 0 : logisticsCharge;
    const updatedOriginalContract = Math.max(
      0,
      Number(editProjectBudget) - extraApproved - chargeableDistance
    );
    const isCompleted = editProjectStatus === 'Completed' || editProjectStatus === 'Closed & Settled';

    updateProject({
      ...editingProject,
      title: editProjectTitle.trim() || editingProject.title,
      executionStatus: editProjectStatus,
      currentStage: isCompleted ? 'settlement' : editProjectStage,
      originalContractValue: updatedOriginalContract,
      step1Enquiry: {
        ...editingProject.step1Enquiry,
        clientName: editClientName.trim() || editingProject.step1Enquiry.clientName,
        phone: editClientPhone.trim() || editingProject.step1Enquiry.phone,
        email: editClientEmail.trim(),
        city: editClientCity.trim() || editingProject.step1Enquiry.city,
        clientType: editClientType.trim() || editingProject.step1Enquiry.clientType,
        siteAddress: editSiteAddress.trim(),
        locationType: editLocationType,
        outstationLogisticsCharge: logisticsCharge,
        estimatedBudget: Number(editProjectBudget) || editingProject.step1Enquiry.estimatedBudget,
        notes: editProjectNotes,
      },
      step4Planning: {
        ...editingProject.step4Planning,
        supervisorName: editSupervisorName.trim(),
      },
      step7Settlement: {
        ...editingProject.step7Settlement,
        isCompleted,
      },
      updatedAt: todayStr,
    });
    setEditingProject(null);
  };

  const openNewMaterialModal = () => {
    setEditingMaterialEntry(null);
    setMatFormProjectId(siteFilter !== 'all' ? siteFilter : activeConvertedProjects[0]?.id || '');
    setMatFormName('');
    setMatFormQty(1);
    setMatFormUnit('kg');
    setMatFormCost(0);
    setMatFormDate(new Date().toISOString().split('T')[0]);
    setShowLogMaterialModal(true);
  };

  const openEditMaterialModal = (entry: {
    projectId: string;
    logId: string;
    materialId: string;
    materialName: string;
    quantityUsed: number;
    unit: string;
    approxValue: number;
    date: string;
  }) => {
    setEditingMaterialEntry(entry);
    setMatFormProjectId(entry.projectId);
    setMatFormName(entry.materialName);
    setMatFormQty(entry.quantityUsed);
    setMatFormUnit(entry.unit);
    setMatFormCost(entry.approxValue);
    setMatFormDate(entry.date);
    setShowLogMaterialModal(true);
  };

  const handleSaveMaterialEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProject = projects.find((p) => p.id === matFormProjectId);
    if (!targetProject || !matFormName.trim()) return;

    if (editingMaterialEntry) {
      const targetLog = (targetProject.step5DailyOperations || []).find(
        (l) => l.id === editingMaterialEntry.logId
      );
      if (targetLog) {
        const updatedMats: DailyMaterialUsed[] = (targetLog.materialsUsed || []).map((m) =>
          m.id === editingMaterialEntry.materialId
            ? {
                ...m,
                materialName: matFormName.trim(),
                quantityUsed: Number(matFormQty) || 0,
                unit: matFormUnit.trim() || 'units',
                approxValue: Number(matFormCost) || 0,
              }
            : m
        );
        updateDailyOperationLog(targetProject.id, targetLog.id, {
          ...targetLog,
          date: matFormDate || targetLog.date,
          materialsUsed: updatedMats,
        });
      }
    } else {
      const existingLogForDate = (targetProject.step5DailyOperations || []).find(
        (l) => l.date === matFormDate
      );
      const newMatItem: DailyMaterialUsed = {
        id: `mat-${Date.now()}`,
        materialName: matFormName.trim(),
        quantityUsed: Number(matFormQty) || 1,
        unit: matFormUnit.trim() || 'units',
        approxValue: Number(matFormCost) || 0,
      };
      if (existingLogForDate) {
        updateDailyOperationLog(targetProject.id, existingLogForDate.id, {
          ...existingLogForDate,
          materialsUsed: [...(existingLogForDate.materialsUsed || []), newMatItem],
        });
      } else {
        addDailyOperationLog(targetProject.id, {
          date: matFormDate,
          weather: 'Sunny & Clear',
          workSummary: `Material usage: ${newMatItem.materialName} (${newMatItem.quantityUsed} ${newMatItem.unit})`,
          completedTasks: [`Logged material consumption: ${newMatItem.materialName}`],
          workers: {
            skilledWorkersCount: 0,
            skilledDailyWageRate: 850,
            unskilledWorkersCount: 0,
            unskilledDailyWageRate: 550,
            contractLabourAmount: 0,
          },
          supervisorSalaryAllocation: 0,
          expenses: [],
          materialsUsed: [newMatItem],
        });
      }
    }

    setShowLogMaterialModal(false);
    setEditingMaterialEntry(null);
  };

  const handleConfirmDeleteMaterial = () => {
    if (!deleteMaterialConfirm) return;
    const targetProject = projects.find((p) => p.id === deleteMaterialConfirm.projectId);
    const targetLog = targetProject?.step5DailyOperations?.find(
      (l) => l.id === deleteMaterialConfirm.logId
    );
    if (targetProject && targetLog) {
      updateDailyOperationLog(targetProject.id, targetLog.id, {
        ...targetLog,
        materialsUsed: (targetLog.materialsUsed || []).filter(
          (m) => m.id !== deleteMaterialConfirm.materialId
        ),
      });
    }
    setDeleteMaterialConfirm(null);
  };

  // Petty Cash Add / Edit / Delete Handlers (Front Page Widget)
  const openNewPettyCashModal = () => {
    setEditingPettyCashEntry(null);
    setPcFormProjectId(siteFilter !== 'all' ? siteFilter : activeConvertedProjects[0]?.id || '');
    setPcFormCategory('Tea & Snacks');
    setPcFormDescription('');
    setPcFormAmount(0);
    setPcFormDate(new Date().toISOString().split('T')[0]);
    setShowLogPettyCashModal(true);
  };

  const openEditPettyCashModal = (entry: {
    source: 'daily-log' | 'global-expense';
    projectId?: string;
    logId?: string;
    expenseId: string;
    category: DailyExpenseItem['category'] | ExpenseCategory;
    description: string;
    amount: number;
    date: string;
  }) => {
    setEditingPettyCashEntry(entry);
    setPcFormProjectId(entry.projectId || '');
    const validDailyCategories: DailyExpenseItem['category'][] = [
      'Tea & Snacks',
      'Food & Meals',
      'Fuel & Diesel',
      'Local Tempo / Transport',
      'Consumables & Tools',
      'Miscellaneous',
    ];
    const mapExpenseToDailyCategory = (cat: DailyExpenseItem['category'] | ExpenseCategory): DailyExpenseItem['category'] => {
      if (validDailyCategories.includes(cat as DailyExpenseItem['category'])) {
        return cat as DailyExpenseItem['category'];
      }
      if (cat === 'Site Food & Refreshments') return 'Tea & Snacks';
      if (cat === 'Fuel & Machinery') return 'Fuel & Diesel';
      if (cat === 'Transportation') return 'Local Tempo / Transport';
      if (cat === 'Tools & Equipment' || cat === 'Material & Plants') return 'Consumables & Tools';
      return 'Miscellaneous';
    };
    setPcFormCategory(mapExpenseToDailyCategory(entry.category));
    setPcFormDescription(entry.description);
    setPcFormAmount(entry.amount);
    setPcFormDate(entry.date);
    setShowLogPettyCashModal(true);
  };

  const mapDailyToExpenseCategory = (cat: DailyExpenseItem['category']): ExpenseCategory => {
    switch (cat) {
      case 'Tea & Snacks':
      case 'Food & Meals':
        return 'Site Food & Refreshments';
      case 'Fuel & Diesel':
        return 'Fuel & Machinery';
      case 'Local Tempo / Transport':
        return 'Transportation';
      case 'Consumables & Tools':
        return 'Tools & Equipment';
      default:
        return 'Office & Overhead';
    }
  };

  const handleSavePettyCashEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pcFormDescription.trim()) return;

    if (editingPettyCashEntry) {
      if (editingPettyCashEntry.source === 'global-expense') {
        updateExpense(editingPettyCashEntry.expenseId, {
          title: pcFormDescription.trim(),
          category: mapDailyToExpenseCategory(pcFormCategory),
          amount: Number(pcFormAmount) || 0,
          date: pcFormDate,
          notes: pcFormCategory,
        });
      } else if (editingPettyCashEntry.projectId && editingPettyCashEntry.logId) {
        const targetProject = projects.find((p) => p.id === editingPettyCashEntry.projectId);
        const targetLog = targetProject?.step5DailyOperations?.find(
          (l) => l.id === editingPettyCashEntry.logId
        );
        if (targetProject && targetLog) {
          const updatedItem: DailyExpenseItem = {
            id: editingPettyCashEntry.expenseId,
            category: pcFormCategory,
            description: pcFormDescription.trim(),
            amount: Number(pcFormAmount) || 0,
          };

          if (pcFormDate && pcFormDate !== targetLog.date) {
            // Move only this voucher to the target date's log
            updateDailyOperationLog(targetProject.id, targetLog.id, {
              ...targetLog,
              expenses: (targetLog.expenses || []).filter(
                (exp) => exp.id !== editingPettyCashEntry.expenseId
              ),
            });
            const destLog = (targetProject.step5DailyOperations || []).find(
              (l) => l.date === pcFormDate
            );
            if (destLog) {
              updateDailyOperationLog(targetProject.id, destLog.id, {
                ...destLog,
                expenses: [...(destLog.expenses || []), updatedItem],
              });
            } else {
              addDailyOperationLog(targetProject.id, {
                date: pcFormDate,
                weather: 'Sunny & Clear',
                workSummary: `Petty cash voucher: ${updatedItem.category} — ${updatedItem.description}`,
                completedTasks: [`Logged petty cash voucher: ${updatedItem.description}`],
                workers: {
                  skilledWorkersCount: 0,
                  skilledDailyWageRate: 850,
                  unskilledWorkersCount: 0,
                  unskilledDailyWageRate: 550,
                  contractLabourAmount: 0,
                },
                supervisorSalaryAllocation: 0,
                expenses: [updatedItem],
                materialsUsed: [],
              });
            }
          } else {
            const updatedExpenses: DailyExpenseItem[] = (targetLog.expenses || []).map((exp) =>
              exp.id === editingPettyCashEntry.expenseId ? { ...exp, ...updatedItem } : exp
            );
            updateDailyOperationLog(targetProject.id, targetLog.id, {
              ...targetLog,
              expenses: updatedExpenses,
            });
          }
        }
      }
    } else {
      const targetProject = projects.find((p) => p.id === pcFormProjectId);
      if (targetProject) {
        const existingLogForDate = (targetProject.step5DailyOperations || []).find(
          (l) => l.date === pcFormDate
        );
        const newExpItem: DailyExpenseItem = {
          id: `exp-${Date.now()}`,
          category: pcFormCategory,
          description: pcFormDescription.trim(),
          amount: Number(pcFormAmount) || 0,
        };
        if (existingLogForDate) {
          updateDailyOperationLog(targetProject.id, existingLogForDate.id, {
            ...existingLogForDate,
            expenses: [...(existingLogForDate.expenses || []), newExpItem],
          });
        } else {
          addDailyOperationLog(targetProject.id, {
            date: pcFormDate,
            weather: 'Sunny & Clear',
            workSummary: `Petty cash voucher: ${newExpItem.category} — ${newExpItem.description}`,
            completedTasks: [`Logged petty cash voucher: ${newExpItem.description}`],
            workers: {
              skilledWorkersCount: 0,
              skilledDailyWageRate: 850,
              unskilledWorkersCount: 0,
              unskilledDailyWageRate: 550,
              contractLabourAmount: 0,
            },
            supervisorSalaryAllocation: 0,
            expenses: [newExpItem],
            materialsUsed: [],
          });
        }
      } else {
        addExpense({
          date: pcFormDate,
          title: pcFormDescription.trim(),
          category: mapDailyToExpenseCategory(pcFormCategory),
          amount: Number(pcFormAmount) || 0,
          paymentMode: 'Cash',
          payeeName: 'Site Petty Cash',
          status: 'Paid',
          notes: pcFormCategory,
          recordedBy: 'Site Supervisor',
        });
      }
    }

    setShowLogPettyCashModal(false);
    setEditingPettyCashEntry(null);
  };

  const handleConfirmDeletePettyCash = () => {
    if (!deletePettyCashConfirm) return;
    if (deletePettyCashConfirm.source === 'global-expense') {
      deleteExpense(deletePettyCashConfirm.expenseId);
    } else if (deletePettyCashConfirm.projectId && deletePettyCashConfirm.logId) {
      const targetProject = projects.find((p) => p.id === deletePettyCashConfirm.projectId);
      const targetLog = targetProject?.step5DailyOperations?.find(
        (l) => l.id === deletePettyCashConfirm.logId
      );
      if (targetProject && targetLog) {
        updateDailyOperationLog(targetProject.id, targetLog.id, {
          ...targetLog,
          expenses: (targetLog.expenses || []).filter(
            (exp) => exp.id !== deletePettyCashConfirm.expenseId
          ),
        });
      }
    }
    setDeletePettyCashConfirm(null);
  };

  // Filtered and sorted projects
  const filteredProjects = useMemo(() => {
    const list = activeConvertedProjects.filter(p => {
      const code = p.convertedProjectId || p.code || '';
      const m = getProjectMetrics(p);
      const title = p.title || '';
      const clientName = (p.step1Enquiry?.clientName || '').trim();
      const city = p.step1Enquiry?.city || '';
      const phone = p.step1Enquiry?.phone || '';
      const siteAddress = p.step1Enquiry?.siteAddress || '';
      const clientType = p.step1Enquiry?.clientType || '';
      const sourceEnq = p.convertedFromEnquiryId || p.enquiryId || '';
      const supervisor = m.supervisor;
      const status = normalizeExecutionStatus(p);

      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          code.toLowerCase().includes(q) ||
          title.toLowerCase().includes(q) ||
          clientName.toLowerCase().includes(q) ||
          city.toLowerCase().includes(q) ||
          phone.toLowerCase().includes(q) ||
          siteAddress.toLowerCase().includes(q) ||
          clientType.toLowerCase().includes(q) ||
          sourceEnq.toLowerCase().includes(q) ||
          supervisor.toLowerCase().includes(q);
        if (!matches) return false;
      }

      // 2. Status Tab Filter: All, In Progress, Pending, Upcoming, On Hold, Completed
      if (selectedFilterTab !== 'All') {
        if (selectedFilterTab === 'In Progress' && status !== 'In Progress') return false;
        if (selectedFilterTab === 'Pending' && status !== 'Pending') return false;
        if (selectedFilterTab === 'Upcoming' && status !== 'Upcoming') return false;
        if (selectedFilterTab === 'On Hold' && status !== 'On Hold') return false;
        if (selectedFilterTab === 'Completed' && status !== 'Completed' && status !== 'Closed & Settled') return false;
      }

      // 3. Client Filter
      if (clientFilter !== 'all' && clientName !== clientFilter) return false;

      // 4. Supervisor Filter
      if (supervisorFilter !== 'all' && supervisor !== supervisorFilter) return false;

      // 5. Date Range Filter (matches if project enquiry, conversion, or creation date falls within selected range)
      if (customDateRange.startDate || customDateRange.endDate) {
        const candidateDates = [
          p.convertedDate,
          p.step1Enquiry?.enquiryDate,
          p.createdAt,
        ].filter((d): d is string => Boolean(d && /^\d{4}-\d{2}-\d{2}/.test(d))).map(d => d.slice(0, 10));

        if (candidateDates.length === 0) return false;
        const anyDateInRange = candidateDates.some(d => {
          if (customDateRange.startDate && d < customDateRange.startDate) return false;
          if (customDateRange.endDate && d > customDateRange.endDate) return false;
          return true;
        });
        if (!anyDateInRange) return false;
      }

      // 6. More Filters: Budget Range
      if (budgetRangeFilter !== 'all') {
        const budget = m.contractBudget;
        if (budgetRangeFilter === 'under_300k' && budget >= 300000) return false;
        if (budgetRangeFilter === '300k_600k' && (budget < 300000 || budget > 600000)) return false;
        if (budgetRangeFilter === 'above_600k' && budget <= 600000) return false;
      }

      // 7. More Filters: Visit Billing
      if (locationFilter !== 'all') {
        const hasVisitFee =
          !p.step2SiteVisit?.isFreeVisit &&
          ((p.step2SiteVisit?.distanceChargeTotal || 0) > 0 ||
            (p.step1Enquiry?.locationType === 'Outside Madurai' &&
              (Number(p.step1Enquiry?.outstationLogisticsCharge) || 0) > 0));
        if (locationFilter === 'chargeable' && !hasVisitFee) return false;
        if (locationFilter === 'waived' && hasVisitFee) return false;
      }

      // 8. More Filters: Execution Stage
      if (stageFilter !== 'all') {
        if (p.currentStage !== stageFilter) return false;
      }

      // 9. More Filters: Profitability (aligned with card indicator: >= 0 profitable, < 0 review due)
      if (profitFilter !== 'all') {
        if (profitFilter === 'profitable' && !m.isProfitPositive) return false;
        if (profitFilter === 'review' && m.isProfitPositive) return false;
      }

      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'priority_active') {
        const statusRank: Record<string, number> = {
          'In Progress': 0,
          'Pending': 1,
          'Upcoming': 2,
          'On Hold': 3,
          'Completed': 4,
          'Closed & Settled': 5,
        };
        const ra = statusRank[normalizeExecutionStatus(a)] ?? 9;
        const rb = statusRank[normalizeExecutionStatus(b)] ?? 9;
        if (ra !== rb) return ra - rb;
        const dateA = a.convertedDate || a.updatedAt || a.step1Enquiry?.enquiryDate || a.createdAt || '';
        const dateB = b.convertedDate || b.updatedAt || b.step1Enquiry?.enquiryDate || b.createdAt || '';
        return dateB.localeCompare(dateA);
      }
      if (sortBy === 'budget_desc') {
        return getProjectMetrics(b).contractBudget - getProjectMetrics(a).contractBudget;
      }
      if (sortBy === 'progress_desc') {
        return getProjectProgressPercent(b) - getProjectProgressPercent(a);
      }
      if (sortBy === 'name_asc') {
        return (a.title || '').localeCompare(b.title || '');
      }
      const dateA = a.convertedDate || a.updatedAt || a.step1Enquiry?.enquiryDate || a.createdAt || '';
      const dateB = b.convertedDate || b.updatedAt || b.step1Enquiry?.enquiryDate || b.createdAt || '';
      return dateB.localeCompare(dateA);
    });
  }, [
    activeConvertedProjects,
    searchQuery,
    selectedFilterTab,
    clientFilter,
    supervisorFilter,
    customDateRange,
    budgetRangeFilter,
    locationFilter,
    stageFilter,
    profitFilter,
    sortBy,
  ]);

  const PROJECTS_PER_PAGE = 8;

  useEffect(() => {
    setProjectCardsPage(1);
  }, [
    searchQuery,
    selectedFilterTab,
    clientFilter,
    supervisorFilter,
    customDateRange,
    budgetRangeFilter,
    locationFilter,
    stageFilter,
    profitFilter,
    sortBy,
    viewMode,
  ]);

  const totalProjectPages = Math.max(1, Math.ceil(filteredProjects.length / PROJECTS_PER_PAGE));
  const safeProjectPage = Math.min(projectCardsPage, totalProjectPages);
  const projectPageStartIndex = (safeProjectPage - 1) * PROJECTS_PER_PAGE;

  const paginatedProjects = useMemo(
    () => filteredProjects.slice(projectPageStartIndex, projectPageStartIndex + PROJECTS_PER_PAGE),
    [filteredProjects, projectPageStartIndex]
  );

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
    clientFilter !== 'all' ||
    supervisorFilter !== 'all' ||
    selectedFilterTab !== 'All' ||
    customDateRange.startDate ||
    customDateRange.endDate ||
    extraFiltersCount > 0
  );

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedFilterTab('All');
    setClientFilter('all');
    setSupervisorFilter('all');
    setDatePreset('all');
    setCustomDateRange({ startDate: '', endDate: '' });
    setBudgetRangeFilter('all');
    setLocationFilter('all');
    setStageFilter('all');
    setProfitFilter('all');
  };

  const dragScrollStateRef = React.useRef<{
    isDragging: boolean;
    didDrag: boolean;
    startX: number;
    startScrollLeft: number;
  }>({ isDragging: false, didDrag: false, startX: 0, startScrollLeft: 0 });

  const handleTableMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (e.button !== 0 || el.scrollWidth <= el.clientWidth) return;
    if ((e.target as HTMLElement).closest('button, select, input, textarea, a, label')) return;

    dragScrollStateRef.current = {
      isDragging: true,
      didDrag: false,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
    };

    const onMouseMove = (moveEvent: MouseEvent) => {
      const state = dragScrollStateRef.current;
      if (!state.isDragging) return;
      const dx = moveEvent.clientX - state.startX;
      if (Math.abs(dx) > 5) {
        state.didDrag = true;
      }
      if (state.didDrag) {
        el.scrollLeft = state.startScrollLeft - dx;
      }
    };

    const onMouseUp = () => {
      dragScrollStateRef.current.isDragging = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      if (dragScrollStateRef.current.didDrag) {
        setTimeout(() => {
          dragScrollStateRef.current.didDrag = false;
        }, 50);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleTableClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragScrollStateRef.current.didDrag) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  // Status Badge Helper
  const renderStatusBadge = (status: ProjectExecutionStatus) => {
    switch (status) {
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#eaf2fd] text-[#1e60cc] border border-[#cbe0fb]">
            <Play className="w-3 h-3 fill-current text-[#1e60cc]" />
            <span>In Progress</span>
          </span>
        );
      case 'Upcoming':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#f4edfd] text-[#6b35c8] border border-[#e2d5fb]">
            <Calendar className="w-3 h-3 text-[#6b35c8]" />
            <span>Upcoming</span>
          </span>
        );
      case 'On Hold':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#fef4e2] text-[#b36b00] border border-[#fae2b8]">
            <Pause className="w-3 h-3 fill-current text-[#b36b00]" />
            <span>On Hold</span>
          </span>
        );
      case 'Completed':
      case 'Closed & Settled':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#e9f7ee] text-[#1b7a3e] border border-[#c6edcf]">
            <CheckCircle2 className="w-3 h-3 text-[#1b7a3e]" />
            <span>Completed</span>
          </span>
        );
      case 'Pending':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#f0f2f5] text-[#556376] border border-[#dce1e8]">
            <Clock className="w-3 h-3 text-[#556376]" />
            <span>Pending</span>
          </span>
        );
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6 font-sans antialiased text-[#111827] pb-20">
      {/* ========================================================================= */}
      {/* TOP PAGE HEADING                                                          */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-[24px] border border-[#EAE5DC] px-5 py-4 sm:px-6 sm:py-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#DDF0E2] border border-[#CBE4D3] text-[#1B4D2E] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1E2522] truncate">
              Projects
            </h1>
            <p className="text-xs text-[#6B726E] font-medium mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              <span>{projectCounts.total} Total Projects</span>
              <span aria-hidden="true">·</span>
              <span>{projectCounts.inProgress} In Progress</span>
              <span aria-hidden="true">·</span>
              <span>{projectCounts.completed} Completed</span>
              <span aria-hidden="true">·</span>
              <span>{formatCurrency(stats.totalPortfolio, currency)} Portfolio Value</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={onOpenNewProject}
            className="px-4 py-2 bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold rounded-full flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#A7E3BF]" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ROW 1: 5 TOP PASTEL PROJECT KPI CARDS                                     */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Card 1: Soft Mint - Total Projects */}
        <button
          type="button"
          onClick={() => {
            setDashboardTab('projects');
            setSelectedFilterTab('All');
            document.getElementById('project-directory-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className={`text-left bg-[#DDF0E2] border rounded-[22px] p-4 text-[#163B24] flex items-center gap-3.5 transition-all cursor-pointer hover:shadow-xs ${
            selectedFilterTab === 'All' && dashboardTab === 'projects'
              ? 'border-[#163B24]/40 ring-1 ring-[#163B24]/15'
              : 'border-[#CBE4D3]'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
            <Layers className="w-4.5 h-4.5 text-[#1B4D2E]" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#2E573D] block truncate">
              Total Projects
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#112B1B] tabular-nums leading-none">
                {projectCounts.total}
              </span>
              <span className="text-[11px] font-bold text-[#1E6B3B] tabular-nums">
                {formatCurrency(stats.totalPortfolio, currency)}
              </span>
            </div>
          </div>
        </button>

        {/* Card 2: Soft Lavender - Active Projects */}
        <button
          type="button"
          onClick={() => {
            setDashboardTab('projects');
            setSelectedFilterTab('In Progress');
            document.getElementById('project-directory-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className={`text-left bg-[#EAE4FA] border rounded-[22px] p-4 text-[#28184C] flex items-center gap-3.5 transition-all cursor-pointer hover:shadow-xs ${
            selectedFilterTab === 'In Progress' && dashboardTab === 'projects'
              ? 'border-[#28184C]/40 ring-1 ring-[#28184C]/15'
              : 'border-[#DDD4F5]'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
            <PlayCircle className="w-4.5 h-4.5 text-[#4E3596]" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#4B397A] block truncate">
              Active Projects
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#1B0F33] tabular-nums leading-none">
                {projectCounts.inProgress}
              </span>
              <span className="text-[11px] font-bold text-[#2F6E49] tabular-nums">
                {projectCounts.total > 0 ? `${Math.round((projectCounts.inProgress / projectCounts.total) * 100)}%` : '0%'}
              </span>
            </div>
          </div>
        </button>

        {/* Card 3: Soft Peach - Pending / On Hold */}
        <button
          type="button"
          onClick={() => {
            setDashboardTab('projects');
            setSelectedFilterTab(projectCounts.pending === 0 && projectCounts.onHold > 0 ? 'On Hold' : 'Pending');
            document.getElementById('project-directory-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className={`text-left bg-[#FCEAE1] border rounded-[22px] p-4 text-[#3D1D12] flex items-center gap-3.5 transition-all cursor-pointer hover:shadow-xs ${
            (selectedFilterTab === 'Pending' || selectedFilterTab === 'On Hold') && dashboardTab === 'projects'
              ? 'border-[#3D1D12]/40 ring-1 ring-[#3D1D12]/15'
              : 'border-[#F5D8C9]'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
            <Clock className="w-4.5 h-4.5 text-[#7A3B1E]" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#6E3E28] block truncate">
              Pending / On Hold
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#2B150C] tabular-nums leading-none">
                {projectCounts.pending + projectCounts.onHold}
              </span>
              <span className="text-[11px] font-bold text-[#6E3E28] tabular-nums">
                {projectCounts.onHold > 0 ? `${projectCounts.onHold} on hold` : 'Queued'}
              </span>
            </div>
          </div>
        </button>

        {/* Card 4: Soft Sky Blue - Upcoming */}
        <button
          type="button"
          onClick={() => {
            setDashboardTab('projects');
            setSelectedFilterTab('Upcoming');
            document.getElementById('project-directory-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className={`text-left bg-[#DFECFA] border rounded-[22px] p-4 text-[#0F2942] flex items-center gap-3.5 transition-all cursor-pointer hover:shadow-xs ${
            selectedFilterTab === 'Upcoming' && dashboardTab === 'projects'
              ? 'border-[#0F2942]/40 ring-1 ring-[#0F2942]/15'
              : 'border-[#CCE0F6]'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
            <Calendar className="w-4.5 h-4.5 text-[#1B4D7E]" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#2E5072] block truncate">
              Upcoming
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#0B1E30] tabular-nums leading-none">
                {projectCounts.upcoming}
              </span>
              <span className="text-[11px] font-bold text-[#2E5072] tabular-nums">
                Planned
              </span>
            </div>
          </div>
        </button>

        {/* Card 5: Soft Sage Cream - Completed */}
        <button
          type="button"
          onClick={() => {
            setDashboardTab('projects');
            setSelectedFilterTab('Completed');
            document.getElementById('project-directory-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className={`text-left bg-[#ECF4E2] border rounded-[22px] p-4 text-[#163B24] flex items-center gap-3.5 transition-all cursor-pointer hover:shadow-xs col-span-2 sm:col-span-1 ${
            selectedFilterTab === 'Completed' && dashboardTab === 'projects'
              ? 'border-[#163B24]/40 ring-1 ring-[#163B24]/15'
              : 'border-[#D8E7C8]'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4.5 h-4.5 text-[#255939]" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#3A5E47] block truncate">
              Completed
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#112B1B] tabular-nums leading-none">
                {projectCounts.completed}
              </span>
              <span className="text-[11px] font-bold text-[#1E6B3B] tabular-nums">
                {projectCounts.total > 0 ? `${Math.round((projectCounts.completed / projectCounts.total) * 100)}%` : '0%'}
              </span>
            </div>
          </div>
        </button>
      </div>

      {dashboardTab === 'ledger' ? (
        <PortfolioPaymentLedger
          projects={activeConvertedProjects}
          currency={currency}
          onSelectProject={(projectId) => selectProject(projectId)}
        />
      ) : dashboardTab === 'transactions' ? (
        /* ========================================================================= */
        /* ALL TRANSACTIONS TAB VIEW (UNIFIED RECEIPTS, EXPENSES & BANK LEDGER)      */
        /* ========================================================================= */
        <div className="space-y-5 animate-fade-in">
          {/* 6 Financial Overview KPI Cards consolidated inside the Transactions Tab */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-3.5">
            <div
              onClick={() => setCurrentView('pnl-matrix')}
              className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[22px] p-4 text-[#2A1E11] flex flex-col justify-between transition-all hover:shadow-xs cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
                <Landmark className="w-4 h-4 text-[#6B4E1B]" strokeWidth={2} />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#5E4A2C] block truncate">Total Bank Balance</span>
                <div className="text-lg sm:text-xl font-extrabold text-[#1E1A14] tabular-nums truncate">
                  {formatCurrency(stats.totalBankBalance, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#7A6647] truncate">
                  {activeConvertedProjects.length} active site{activeConvertedProjects.length === 1 ? '' : 's'}
                </div>
              </div>
            </div>

            <div
              onClick={() => setCurrentView('daily-ledger')}
              className="bg-[#E9F2FC] border border-[#D6E6F9] rounded-[22px] p-4 text-[#0F2942] flex flex-col justify-between transition-all hover:shadow-xs cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
                <Wallet className="w-4 h-4 text-[#1B4D7E]" strokeWidth={2} />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#2E5072] block truncate">Cash in Hand</span>
                <div className="text-lg sm:text-xl font-extrabold text-[#102438] tabular-nums truncate">
                  {formatCurrency(stats.cashInHand, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#46688A] truncate">
                  {stats.deployedCrew} crew members tracked
                </div>
              </div>
            </div>

            <div
              onClick={() => {
                setDashboardTab('projects');
                setSelectedFilterTab('In Progress');
              }}
              className="bg-[#EFEBFB] border border-[#DFD8F7] rounded-[22px] p-4 text-[#28184C] flex flex-col justify-between transition-all hover:shadow-xs cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
                <Coins className="w-4 h-4 text-[#42307D]" strokeWidth={2} />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#4E3E78] block truncate">Client Receivables</span>
                <div className="text-lg sm:text-xl font-extrabold text-[#1E143B] tabular-nums truncate">
                  {formatCurrency(stats.receivables, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#6B5A96] truncate">Pending milestone billing</div>
              </div>
            </div>

            <div
              onClick={() => {
                setDashboardTab('projects');
                setSelectedFilterTab('Upcoming');
              }}
              className="bg-[#FCECE2] border border-[#F5D8C6] rounded-[22px] p-4 text-[#3D1D12] flex flex-col justify-between transition-all hover:shadow-xs cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
                <Calendar className="w-4 h-4 text-[#7A3B1E]" strokeWidth={2} />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#6E3E28] block truncate">Upcoming Payments</span>
                <div className="text-lg sm:text-xl font-extrabold text-[#2B150C] tabular-nums truncate">
                  {formatCurrency(stats.upcomingPayments, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#8A563E] truncate">Recurring bills & dues</div>
              </div>
            </div>

            <div
              onClick={() => setTxTypeFilter('received')}
              className="bg-[#E2F2E8] border border-[#CBE4D4] rounded-[22px] p-4 text-[#164A31] flex flex-col justify-between transition-all hover:shadow-xs cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
                <TrendingUp className="w-4 h-4 text-[#185437]" strokeWidth={2} />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#2A5C43] block truncate">Total Received</span>
                <div className="text-lg sm:text-xl font-extrabold text-[#123825] tabular-nums truncate">
                  {formatCurrency(txStats.totalReceived, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#3B6E54] truncate">
                  {txStats.receivedCount} inflow entries
                </div>
              </div>
            </div>

            <div
              onClick={() => setTxTypeFilter('expense')}
              className="bg-[#FAE8EC] border border-[#F2D1D9] rounded-[22px] p-4 text-[#3F1221] flex flex-col justify-between transition-all hover:shadow-xs cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
                <ArrowDownRight className="w-4 h-4 text-[#7D263A]" strokeWidth={2} />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#6E2D3D] block truncate">Total Expenses</span>
                <div className="text-lg sm:text-xl font-extrabold text-[#2B0D15] tabular-nums truncate">
                  {formatCurrency(txStats.totalExpense, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#874354] truncate">
                  {txStats.expenseCount} expense entries
                </div>
              </div>
            </div>
          </div>

          {/* Main Unified Transactions Ledger Card */}
          <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[#F1EDE5]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#E9F4ED] text-[#143D2B] flex items-center justify-center shrink-0">
                  <ArrowLeftRight className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
                    All Transactions Ledger
                  </h2>
                  <p className="text-xs text-[#6B726E]">
                    Unified register of client advances, milestone payments, daily site wages, materials & bank entries
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setCurrentView('daily-ledger')}
                  className="px-3.5 py-1.5 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#3B423D] border border-[#E6DFD3] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Daily Ledger
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentView('expenses')}
                  className="px-3.5 py-1.5 rounded-full bg-[#FDF0CC] hover:bg-[#FAE5B0] text-[#7A5108] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Expense</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentView('pnl-matrix')}
                  className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  P&L Matrix
                </button>
              </div>
            </div>

            {/* Filter Controls: Type Tabs + Project Dropdown + Search */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Type Tabs */}
              <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] self-start overflow-x-auto no-scrollbar max-w-full">
                {([
                  { id: 'all', label: 'All', count: txStats.totalCount },
                  { id: 'received', label: 'Received', count: txStats.receivedCount },
                  { id: 'expense', label: 'Expenses', count: txStats.expenseCount },
                  { id: 'transfer', label: 'Transfers', count: txStats.transferCount },
                ] as const).map((tab) => {
                  const isActive = txTypeFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTxTypeFilter(tab.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-black text-white'
                          : 'text-[#4B524E] hover:text-black hover:bg-white/70'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                          isActive ? 'bg-white/20 text-white' : 'bg-white text-[#4B524E]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Project Filter & Search */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-xl">
                <div className="shrink-0">
                  <HeaderStyleDropdown
                    label="Source"
                    icon={<Building className="w-3.5 h-3.5" />}
                    title="Filter by Project or Account"
                    value={txProjectFilter}
                    onChange={(val) => setTxProjectFilter(val)}
                    options={[
                      { value: 'all', label: 'All Projects & Accounts' },
                      { value: 'accounts', label: 'Bank & Cash Accounts Only' },
                      ...activeConvertedProjects.map((p) => ({
                        value: p.id,
                        label: `${p.convertedProjectId || p.code} · ${p.title}`,
                      })),
                    ]}
                    size="sm"
                  />
                </div>

                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#6B726E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={txSearchQuery}
                    onChange={(e) => setTxSearchQuery(e.target.value)}
                    placeholder="Search client, payee, category, project code..."
                    className="w-full pl-9 pr-8 py-2 text-xs bg-[#FAF8F4] border border-[#EAE5DC] rounded-full focus:outline-none focus:border-[#143D2B] text-[#1E2522] placeholder:text-[#8A918D]"
                  />
                  {txSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setTxSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B726E] hover:text-[#1E2522] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Transaction List */}
            {filteredAllTransactions.length === 0 ? (
              <div className="p-10 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2">
                <p className="text-xs font-semibold text-[#6B726E]">
                  No transactions match your current filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTxTypeFilter('all');
                    setTxProjectFilter('all');
                    setTxSearchQuery('');
                  }}
                  className="px-4 py-1.5 rounded-full bg-black text-white text-xs font-bold cursor-pointer"
                >
                  Reset Transaction Filters
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto no-scrollbar border border-[#EFEAE0] rounded-2xl">
                <table className="w-full min-w-[760px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAF8F4] border-b border-[#EFEAE0] text-[11px] font-bold uppercase tracking-wider text-[#6B726E]">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Transaction & Category</th>
                      <th className="py-3 px-4">Project / Source</th>
                      <th className="py-3 px-4">Mode / Payee</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EFE7]">
                    {filteredAllTransactions.map((tx) => {
                      const isReceived = tx.type === 'received';
                      const isTransfer = tx.type === 'transfer';
                      return (
                        <tr
                          key={tx.id}
                          onClick={() => {
                            if (tx.projectId) selectProject(tx.projectId);
                          }}
                          className={`hover:bg-[#FAF8F4] transition-colors ${
                            tx.projectId ? 'cursor-pointer' : ''
                          }`}
                        >
                          <td className="py-3 px-4 font-mono font-semibold text-[#4B524E] whitespace-nowrap tabular-nums">
                            {tx.date}
                          </td>

                          <td className="py-3 px-4 min-w-[200px]">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                                  isReceived
                                    ? 'bg-[#E2F2E8] text-[#165738]'
                                    : isTransfer
                                    ? 'bg-[#DCEBFC] text-[#184B8C]'
                                    : 'bg-[#FBF3E4] text-[#7A5108]'
                                }`}
                              >
                                {isReceived ? (
                                  <ArrowDownLeft className="w-3.5 h-3.5" />
                                ) : isTransfer ? (
                                  <ArrowLeftRight className="w-3.5 h-3.5" />
                                ) : (
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <span className="font-bold text-[#1E2522] block truncate">
                                  {tx.title}
                                </span>
                                <span className="text-[11px] text-[#6B726E] block truncate">
                                  {tx.category}
                                  {tx.reference ? ` · Ref: ${tx.reference}` : ''}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4 min-w-[160px]">
                            {tx.projectCode ? (
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] px-2 py-0.5 rounded-md whitespace-nowrap">
                                  {tx.projectCode}
                                </span>
                                <span className="text-[#4B524E] truncate max-w-[150px] font-medium">
                                  {tx.projectTitle}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[11px] font-semibold text-[#5E4B3C] bg-[#F7F3EC] px-2.5 py-0.5 rounded-md whitespace-nowrap">
                                {tx.projectTitle || 'Finance Account'}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-[#4B524E]">
                            <div className="font-semibold text-[#1E2522] truncate max-w-[160px]">
                              {tx.partyOrAccount}
                            </div>
                            <div className="text-[11px] text-[#6B726E] truncate">
                              {tx.paymentMode}
                            </div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                isReceived
                                  ? 'bg-[#E2F2E8] text-[#165738]'
                                  : isTransfer
                                  ? 'bg-[#DCEBFC] text-[#184B8C]'
                                  : 'bg-[#FCECE2] text-[#9A421E]'
                              }`}
                            >
                              {isReceived ? 'Received' : isTransfer ? 'Transfer' : 'Expense'}
                            </span>
                          </td>

                          <td
                            className={`py-3 px-4 text-right font-extrabold tabular-nums whitespace-nowrap ${
                              isReceived
                                ? 'text-[#165738]'
                                : isTransfer
                                ? 'text-[#184B8C]'
                                : 'text-[#8C3718]'
                            }`}
                          >
                            {isReceived ? '+ ' : isTransfer ? '' : '- '}
                            {formatCurrency(tx.amount, currency)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="pt-2 border-t border-[#F1EDE5] flex items-center justify-between text-[11px] text-[#6B726E] flex-wrap gap-2">
              <span>
                Showing <strong className="text-[#1E2522] tabular-nums">{filteredAllTransactions.length}</strong> of{' '}
                <strong className="text-[#1E2522] tabular-nums">{txStats.totalCount}</strong> transactions
              </span>
              <span>
                Net Flow:{' '}
                <strong
                  className={`tabular-nums font-extrabold ${
                    txStats.netFlow >= 0 ? 'text-[#165738]' : 'text-[#8C3718]'
                  }`}
                >
                  {txStats.netFlow >= 0 ? '+ ' : '- '}
                  {formatCurrency(Math.abs(txStats.netFlow), currency)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      ) : (
        <>
      {/* ========================================================================= */}
      {/* OVERVIEW ROW A: QUICK ACTION CARDS (REMAINING BUDGET & DEADLINES)         */}
      {/* ========================================================================= */}
      <ProjectQuickActionCards
        projects={activeConvertedProjects}
        currency={currency}
        onSelectProject={(projectId) => selectProject(projectId)}
        onNavigateView={(view) => setCurrentView(view)}
        onOpenPaymentLedger={() => setDashboardTab('ledger')}
        onOpenNewProject={onOpenNewProject}
        onOpenLogExpense={openNewPettyCashModal}
      />

      {/* ========================================================================= */}
      {/* OVERVIEW ROW B: TODAY'S ACTIVITIES                                       */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 items-stretch">
        {/* 1. Today's Activities (Multi-Project Daily Operations Dashboard) */}
        <DailyActivitiesDashboardCard className="w-full" />
      </div>

      {/* ========================================================================= */}
      {/* OVERVIEW ROW C: ACTIVE PROJECTS TABLE CARD                                */}
      {/* ========================================================================= */}
      <div className="w-full min-w-0 overflow-x-clip bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div
          onClick={() => toggleBlock('activeProjects')}
          className="flex items-center justify-between gap-3 flex-wrap cursor-pointer select-none"
          title={openBlocks.activeProjects ? 'Collapse Active Projects' : 'Expand Active Projects'}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#DCF0E2] text-[#143D2B] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#1E2522]">
                Active Projects ({overviewAnalytics.activeSitesTable.length})
              </h3>
              <p className="text-[11px] text-[#6B726E]">
                Prioritized with active work sites first · filter by status below
              </p>
            </div>
          </div>

          <div onClick={e => e.stopPropagation()} className="flex items-center gap-2 flex-wrap shrink-0">
            <div className="flex items-center gap-1 bg-[#F7F3EC] border border-[#EFE9DF] p-0.5 rounded-full overflow-x-auto no-scrollbar max-w-full">
              {(['All', 'In Progress', 'Pending', 'Upcoming', 'On Hold'] as const).map((statusOpt) => (
                <button
                  key={statusOpt}
                  type="button"
                  onClick={() => setActiveTableStatusFilter(statusOpt)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                    activeTableStatusFilter === statusOpt
                      ? 'bg-black text-white shadow-2xs'
                      : 'text-[#4B524E] hover:text-black'
                  }`}
                >
                  {statusOpt === 'All' ? `All (${overviewAnalytics.nonCompletedCount})` : statusOpt}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedFilterTab('All');
                document
                  .getElementById('project-directory-section')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="text-xs font-bold text-[#143D2B] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ml-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <BlockToggleButton
              isOpen={openBlocks.activeProjects}
              onToggle={() => toggleBlock('activeProjects')}
              title="Active Projects"
            />
          </div>
        </div>

        <CollapsibleBody isOpen={openBlocks.activeProjects} className="pt-4">
        {overviewAnalytics.activeSitesTable.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#6B726E] bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2">
            <p>
              {activeTableStatusFilter === 'All'
                ? 'No active ongoing projects at the moment.'
                : `No projects with status "${activeTableStatusFilter}".`}
            </p>
            {activeTableStatusFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setActiveTableStatusFilter('All')}
                className="px-3.5 py-1.5 rounded-full bg-black text-white text-xs font-bold cursor-pointer"
              >
                Show All Active Sites
              </button>
            )}
          </div>
        ) : (
          <div
            onMouseDown={handleTableMouseDown}
            onClickCapture={handleTableClickCapture}
            className="w-full max-w-full overflow-x-auto no-scrollbar touch-pan-x touch-pan-y cursor-grab active:cursor-grabbing"
          >
            <table className="w-full min-w-[720px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#F1EDE5] text-[11px] font-semibold text-[#6B726E]">
                  <th className="py-2.5 px-3">Project & Client</th>
                  <th className="py-2.5 px-3 min-w-[170px]">Progress</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Target Completion</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F6F4EF]">
                {overviewAnalytics.activeSitesTable.map((proj) => {
                  const pCode = proj.convertedProjectId || proj.code;
                  const pStatus = normalizeExecutionStatus(proj);
                  const pProgress = getProjectProgressPercent(proj);
                  const targetDate =
                    proj.step4Planning?.milestones?.slice(-1)[0]?.targetEndDate ||
                    proj.step1Enquiry?.targetStartDate ||
                    'Scheduled';

                  return (
                    <tr
                      key={proj.id}
                      onClick={() => selectProject(proj.id)}
                      className="hover:bg-[#FAF8F4] transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-3 min-w-[230px]">
                        <div className="font-bold text-[#1E2522] group-hover:text-black transition-colors">
                          <span className="font-mono text-[11px] font-bold text-[#17593A] mr-1.5">
                            {pCode}
                          </span>
                          {proj.title}
                        </div>
                        <div className="text-[11px] text-[#6B726E] flex items-center flex-wrap gap-x-2.5 gap-y-0.5 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#8A918D] shrink-0" />
                            <span>
                              {proj.step1Enquiry?.clientName || 'Client'} · {proj.step1Enquiry?.city || 'Madurai'}
                            </span>
                          </span>
                          {proj.step1Enquiry?.phone && (
                            <span className="inline-flex items-center gap-1 text-[#374151] font-medium tabular-nums">
                              <Phone className="w-3 h-3 text-[#8A918D] shrink-0" />
                              <span>{proj.step1Enquiry.phone}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-[#1E2522] tabular-nums w-8">
                            {pProgress}%
                          </span>
                          <div className="flex-1 bg-[#EAE5DC] rounded-full h-1.5 overflow-hidden min-w-[90px]">
                            <div
                              style={{ width: `${Math.min(100, Math.max(5, pProgress))}%` }}
                              className="h-full bg-[#6AB584] rounded-full"
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Status for ${proj.title}`}
                          value={pStatus}
                          onChange={(e) => handleQuickStatusUpdate(proj, e.target.value as ProjectExecutionStatus)}
                          className={`pl-3 pr-7 py-1 rounded-full text-[11px] font-bold border cursor-pointer focus:outline-none bg-[length:12px_12px] bg-[position:right_0.55rem_center] ${
                            pStatus === 'In Progress'
                              ? 'bg-[#DDF0E4] text-[#17593A] border-[#BBE8D3]'
                              : pStatus === 'On Hold'
                              ? 'bg-[#FCF3E1] text-[#8C5B0A] border-[#F3E5C8]'
                              : pStatus === 'Upcoming'
                              ? 'bg-[#EFEBFB] text-[#523A96] border-[#DFD8F7]'
                              : pStatus === 'Completed' || pStatus === 'Closed & Settled'
                              ? 'bg-[#E9F7EE] text-[#143D2B] border-[#CBE4D4]'
                              : 'bg-[#F4F3F0] text-[#4B524E] border-[#E6DFD3]'
                          }`}
                        >
                          <option value="In Progress">In Progress</option>
                          <option value="Pending">Pending</option>
                          <option value="Upcoming">Upcoming</option>
                          <option value="On Hold">On Hold</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>
                      <td className="py-3 px-3 text-[#4B524E] tabular-nums whitespace-nowrap">
                        {targetDate}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <EditActionButton
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditProjectModal(proj);
                            }}
                            title="Edit Project"
                          />
                          <DeleteActionButton
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmProject(proj);
                            }}
                            title="Delete Project"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              selectProject(proj.id);
                            }}
                            title="Open Project Workspace"
                            className="w-7 h-7 rounded-lg bg-[#F7F3EC] hover:bg-[#EAE5DC] text-[#143D2B] inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        </CollapsibleBody>
      </div>

      {/* ========================================================================= */}
      {/* ROW 2: DAILY OPERATIONS SUMMARY WIDGET (SIMPLIFIED WITH FILTERS)          */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-[26px] p-5 sm:p-6 border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        {/* Clean Header Row */}
        <div
          onClick={() => toggleBlock('dailyOps')}
          className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 cursor-pointer select-none transition-all ${
            openBlocks.dailyOps ? 'pb-3.5 border-b border-[#F1EDE5]' : ''
          }`}
          title={openBlocks.dailyOps ? 'Collapse Daily Operations Summary' : 'Expand Daily Operations Summary'}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E9F4ED] text-[#143D2B] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-[#1E2522] tracking-tight truncate">
                Daily Operations Summary
              </h3>
              <p className="text-[11px] text-[#6B726E] mt-0.5 tabular-nums truncate">
                {dailyOperationsSummary.materials.length} Materials ({formatCurrency(dailyOperationsSummary.totalMaterialCost, currency)}) ·{' '}
                {dailyOperationsSummary.pettyCashCount} Petty Cash ({formatCurrency(dailyOperationsSummary.totalPettyCashCost, currency)}) · Cash in Hand{' '}
                {formatCurrency(stats.cashInHand, currency)}
              </p>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-2 flex-wrap self-start lg:self-auto text-xs shrink-0"
          >
            <button
              type="button"
              onClick={openNewPettyCashModal}
              className="px-3 py-1.5 rounded-full font-bold bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#143D2B] border border-[#EAE5DC] flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Petty Cash</span>
            </button>

            <button
              type="button"
              onClick={openNewMaterialModal}
              className="px-3.5 py-1.5 rounded-full font-bold bg-black hover:bg-[#1E1E1E] text-white flex items-center gap-1 shadow-2xs transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Material</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('daily-ledger')}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-[#FAF8F4] text-[#4B524E] hover:text-black border border-[#EAE5DC] text-xs font-bold cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>Full Ledger</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <BlockToggleButton
              isOpen={openBlocks.dailyOps}
              onToggle={() => toggleBlock('dailyOps')}
              title="Daily Operations Summary"
            />
          </div>
        </div>

        <CollapsibleBody isOpen={openBlocks.dailyOps} className="pt-4 space-y-4">
          {/* Unified Filter Strip */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
            {/* Segmented Type Filter Tabs */}
            <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] self-start max-w-full overflow-x-auto no-scrollbar">
              {[
                {
                  id: 'all' as const,
                  label: 'All',
                  count: dailyOperationsSummary.materials.length + dailyOperationsSummary.pettyCashCount,
                },
                {
                  id: 'materials' as const,
                  label: 'Materials',
                  count: dailyOperationsSummary.materials.length,
                },
                {
                  id: 'petty-cash' as const,
                  label: 'Petty Cash',
                  count: dailyOperationsSummary.pettyCashCount,
                },
              ].map((tab) => {
                const isSelected = dailyOpsView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDailyOpsView(tab.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums ${
                      isSelected
                        ? 'bg-black text-white shadow-2xs'
                        : 'text-[#4B524E] hover:text-black hover:bg-white/70'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] leading-tight ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-white text-[#4B524E]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search, Timeframe, Site & Reset */}
            <div className="flex flex-wrap items-center gap-2 flex-1 xl:justify-end">
              <div className="relative flex-1 min-w-[180px] sm:max-w-[240px]">
                <Search className="w-3.5 h-3.5 text-[#6B726E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dailyOpsSearch}
                  onChange={(e) => setDailyOpsSearch(e.target.value)}
                  placeholder="Search item, category, site..."
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#FAF8F4] focus:bg-white border border-[#EAE5DC] rounded-full focus:outline-none focus:border-[#143D2B] text-[#1E2522] placeholder:text-[#8A918D]"
                />
                {dailyOpsSearch && (
                  <button
                    type="button"
                    onClick={() => setDailyOpsSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B726E] hover:text-[#1E2522] cursor-pointer"
                    aria-label="Clear daily operations search"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <HeaderStyleDropdown
                label="Timeframe"
                icon={<Calendar className="w-3.5 h-3.5" />}
                title="Filter by Timeframe"
                value={timeframeFilter}
                onChange={(val) => setTimeframeFilter(val as any)}
                options={[
                  { value: 'all', label: 'All Dates Recorded' },
                  { value: 'today', label: 'Today' },
                  { value: 'this_week', label: 'This Week' },
                ]}
                size="sm"
              />

              <HeaderStyleDropdown
                label="Site"
                icon={<MapPin className="w-3.5 h-3.5" />}
                title="Filter by Project Site"
                value={siteFilter}
                onChange={(val) => setSiteFilter(val)}
                options={[
                  {
                    value: 'all',
                    label: `All Project Sites (${activeConvertedProjects.length})`,
                    badge: activeConvertedProjects.length,
                  },
                  ...activeConvertedProjects.map((p) => ({
                    value: p.id,
                    label: `${p.convertedProjectId || p.code} · ${p.title}`,
                  })),
                ]}
                size="sm"
              />

              {(dailyOpsView !== 'all' ||
                dailyOpsSearch.trim() !== '' ||
                timeframeFilter !== 'all' ||
                siteFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setDailyOpsView('all');
                    setDailyOpsSearch('');
                    setTimeframeFilter('all');
                    setSiteFilter('all');
                  }}
                  className="px-2.5 py-1.5 rounded-full bg-[#FAE8EC] hover:bg-[#F5D8DF] border border-[#F2D1D9] text-[#7D263A] text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Filtered Operations Grid */}
          {filteredDailyOpsItems.items.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6B726E] bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2.5">
              <p>No daily operation entries match your current filter selection.</p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={openNewMaterialModal}
                  className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Material</span>
                </button>
                <button
                  type="button"
                  onClick={openNewPettyCashModal}
                  className="px-3.5 py-1.5 rounded-full bg-white hover:bg-[#F1EDE5] text-[#143D2B] border border-[#EAE5DC] text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Petty Cash</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredDailyOpsItems.items.slice(0, 9).map((entry) => (
                  <div
                    key={entry.key}
                    className="bg-[#FAF8F4] border border-[#EAE5DC] hover:border-[#D6CFC2] p-3.5 rounded-[18px] transition-all flex items-start justify-between gap-3 group hover:bg-white hover:shadow-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            entry.kind === 'material'
                              ? 'bg-[#E2F2E8] text-[#164A31]'
                              : 'bg-[#FCF3E1] text-[#7A5108]'
                          }`}
                        >
                          {entry.badge}
                        </span>
                        <span className="text-[11px] font-medium tabular-nums text-[#6B726E]">
                          {entry.date}
                        </span>
                      </div>

                      <h4 className="font-bold text-xs truncate transition-colors text-[#1E2522] group-hover:text-black">
                        {entry.title}
                      </h4>

                      <div className="text-[11px] text-[#6B726E] truncate">
                        {entry.kind === 'material'
                          ? `${entry.raw.quantityUsed} ${entry.raw.unit}`
                          : entry.raw.paymentMode || 'Petty Cash'}
                        {' · '}
                        <button
                          type="button"
                          onClick={() => entry.projectId && selectProject(entry.projectId)}
                          className={`font-semibold text-[#17593A] ${
                            entry.projectId ? 'hover:underline cursor-pointer' : ''
                          }`}
                        >
                          {entry.projectCode}
                        </button>
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-2">
                      <span className="font-extrabold text-xs sm:text-sm tabular-nums block text-[#1E2522]">
                        {formatCurrency(entry.amount, currency)}
                      </span>
                      <div className="flex items-center justify-end gap-1.5">
                        <EditActionButton
                          size="sm"
                          onClick={() =>
                            entry.kind === 'material'
                              ? openEditMaterialModal(entry.raw)
                              : openEditPettyCashModal(entry.raw)
                          }
                          title={entry.kind === 'material' ? 'Edit material log' : 'Edit petty cash voucher'}
                        />
                        <DeleteActionButton
                          size="sm"
                          onClick={() =>
                            entry.kind === 'material'
                              ? setDeleteMaterialConfirm({
                                  projectId: entry.raw.projectId,
                                  logId: entry.raw.logId,
                                  materialId: entry.raw.materialId,
                                  materialName: entry.raw.materialName,
                                })
                              : setDeletePettyCashConfirm({
                                  source: entry.raw.source,
                                  projectId: entry.raw.projectId,
                                  logId: entry.raw.logId,
                                  expenseId: entry.raw.expenseId,
                                  description: entry.raw.description,
                                  amount: entry.raw.amount,
                                })
                          }
                          title={entry.kind === 'material' ? 'Delete material log' : 'Delete petty cash voucher'}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[#F1EDE5] flex items-center justify-between text-[11px] text-[#6B726E] flex-wrap gap-2">
                <span className="tabular-nums">
                  Showing{' '}
                  <strong className="text-[#1E2522]">
                    {Math.min(9, filteredDailyOpsItems.items.length)}
                  </strong>{' '}
                  of <strong className="text-[#1E2522]">{filteredDailyOpsItems.items.length}</strong> entries
                </span>
                <span className="tabular-nums">
                  Filtered Total:{' '}
                  <strong className="text-[#1E2522] font-extrabold">
                    {formatCurrency(filteredDailyOpsItems.totalAmount, currency)}
                  </strong>
                </span>
              </div>
            </>
          )}
        </CollapsibleBody>
      </div>

      {/* ========================================================================= */}
      {/* ROW 4: ACTIVE PROJECT SITES STATUS OVERVIEW TABLE                         */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-[26px] p-4 sm:p-6 border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex flex-col justify-between">
        <div
          onClick={() => toggleBlock('siteOverview')}
          className={`flex items-start sm:items-center justify-between gap-3 flex-wrap cursor-pointer select-none ${
            openBlocks.siteOverview ? 'pb-3.5 border-b border-[#F1EDE5]' : ''
          }`}
          title={openBlocks.siteOverview ? 'Collapse Active Project Sites Status Overview' : 'Expand Active Project Sites Status Overview'}
        >
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-bold text-[#1E2522]">
              Active Project Sites Status Overview ({overviewAnalytics.filteredSiteOverview.length})
            </h3>
            <p className="text-[11px] text-[#6B726E] mt-0.5 leading-snug">
              Real-time site progress, labor deployment, and financial status — filter by work status to prioritize active sites
            </p>
          </div>
          <div onClick={e => e.stopPropagation()} className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenNewProject}
              className="text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] px-3.5 py-1.5 rounded-full transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Job Site</span>
            </button>
            <BlockToggleButton
              isOpen={openBlocks.siteOverview}
              onToggle={() => toggleBlock('siteOverview')}
              title="Active Project Sites Status Overview"
            />
          </div>
        </div>

        <CollapsibleBody isOpen={openBlocks.siteOverview}>
        {/* Quick Status Filter Bar for Site Leads */}
        <div className="pt-3 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] w-full sm:w-auto max-w-full">
            {[
              { key: 'All', label: 'All Sites', count: projectCounts.total },
              { key: 'In Progress', label: 'In Progress', count: projectCounts.inProgress },
              { key: 'Pending', label: 'Pending', count: projectCounts.pending },
              { key: 'Upcoming', label: 'Upcoming', count: projectCounts.upcoming },
              { key: 'On Hold', label: 'On Hold', count: projectCounts.onHold },
              { key: 'Completed', label: 'Completed', count: projectCounts.completed },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSiteOverviewStatusFilter(tab.key as any)}
                className={`px-3 py-1 text-[11px] font-bold rounded-full whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  siteOverviewStatusFilter === tab.key
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#4B524E] hover:text-black'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums leading-none ${
                    siteOverviewStatusFilter === tab.key
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-[#4B524E]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
          {siteOverviewStatusFilter !== 'All' && (
            <button
              type="button"
              onClick={() => setSiteOverviewStatusFilter('All')}
              className="text-[11px] font-bold text-[#1E2522] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <X className="w-3 h-3" />
              <span>Reset Status Filter</span>
            </button>
          )}
        </div>

        {overviewAnalytics.filteredSiteOverview.length === 0 ? (
          <div className="my-4 p-8 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2.5">
            <p className="text-xs font-semibold text-[#6B726E]">
              {activeConvertedProjects.length === 0
                ? 'No active project sites found. Create a new project or convert a confirmed customer enquiry.'
                : `No project sites match status "${siteOverviewStatusFilter}".`}
            </p>
            {activeConvertedProjects.length === 0 ? (
              <button
                type="button"
                onClick={onOpenNewProject}
                className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Job Site</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSiteOverviewStatusFilter('All')}
                className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Show All Sites</span>
              </button>
            )}
          </div>
        ) : (
        <>
        {/* Tablet & Desktop Table View */}
        <div className="hidden md:block overflow-x-auto no-scrollbar my-3">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="text-[11px] text-[#6B726E] font-semibold border-b border-[#F1EDE5]">
                <th className="py-2.5 pr-3 font-semibold">Project &amp; Client</th>
                <th className="py-2.5 px-2 font-semibold">Status</th>
                <th className="py-2.5 px-2 font-semibold">Stage</th>
                <th className="py-2.5 px-2 font-semibold">Crew</th>
                <th className="py-2.5 px-2 font-semibold text-right">Contract</th>
                <th className="py-2.5 px-2 font-semibold text-right">Collected</th>
                <th className="py-2.5 px-2 font-semibold text-right">Progress</th>
                <th className="py-2.5 pl-2 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EDE5]">
              {overviewAnalytics.filteredSiteOverview.map((proj) => {
                const m = getProjectMetrics(proj);
                const pCode = proj.convertedProjectId || proj.code;
                const pStatus = normalizeExecutionStatus(proj);
                const lastLog = proj.step5DailyOperations?.[proj.step5DailyOperations.length - 1];
                const crewCount = lastLog
                  ? (lastLog.workers?.skilledWorkersCount || 0) + (lastLog.workers?.unskilledWorkersCount || 0)
                  : 0;
                const progressPct = getProjectProgressPercent(proj);
                const stageValue: ProjectStage =
                  proj.currentStage === 'settlement' ||
                  proj.currentStage === 'extra_work' ||
                  proj.currentStage === 'advance_planning' ||
                  proj.currentStage === 'daily_operations'
                    ? proj.currentStage
                    : 'daily_operations';

                return (
                  <tr
                    key={proj.id}
                    onClick={() => selectProject(proj.id)}
                    className="hover:bg-[#FAF8F4] transition-colors cursor-pointer group"
                  >
                    <td className="py-3 pr-3">
                      <div className="font-bold text-[#1E2522] group-hover:text-black transition-colors truncate max-w-[240px] lg:max-w-[280px]">
                        <span className="font-mono text-[11px] text-[#17593A] mr-1.5">{pCode}</span>
                        {proj.title}
                      </div>
                      <div className="text-[10px] text-[#6B726E] flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-2.5 h-2.5 text-[#8A918D] shrink-0" />
                          <span>
                            {proj.step1Enquiry?.clientName || 'Client'} · {proj.step1Enquiry?.city || 'Madurai'}
                          </span>
                        </span>
                        {proj.step1Enquiry?.phone && (
                          <span className="inline-flex items-center gap-1 text-[#4B524E] font-medium tabular-nums">
                            <Phone className="w-2.5 h-2.5 text-[#8A918D] shrink-0" />
                            <span>{proj.step1Enquiry.phone}</span>
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label={`Site status for ${proj.title}`}
                        value={pStatus}
                        onChange={(e) => handleQuickStatusUpdate(proj, e.target.value as ProjectExecutionStatus)}
                        className={`pl-3 pr-7 py-1 rounded-full text-[10px] font-bold border cursor-pointer focus:outline-none bg-[length:12px_12px] bg-[position:right_0.55rem_center] ${
                          pStatus === 'In Progress'
                            ? 'bg-[#DDF0E4] text-[#17593A] border-[#BBE8D3]'
                            : pStatus === 'On Hold'
                            ? 'bg-[#FCF3E1] text-[#8C5B0A] border-[#F3E5C8]'
                            : pStatus === 'Upcoming'
                            ? 'bg-[#EFEBFB] text-[#523A96] border-[#DFD8F7]'
                            : pStatus === 'Completed' || pStatus === 'Closed & Settled'
                            ? 'bg-[#E9F7EE] text-[#143D2B] border-[#CBE4D4]'
                            : 'bg-[#F4F3F0] text-[#4B524E] border-[#E6DFD3]'
                        }`}
                      >
                        <option value="In Progress">In Progress</option>
                        <option value="Pending">Pending</option>
                        <option value="Upcoming">Upcoming</option>
                        <option value="On Hold">On Hold</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>

                    <td className="py-3 px-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label={`Stage for ${proj.title}`}
                        value={stageValue}
                        onChange={(e) => handleQuickStageUpdate(proj, e.target.value as ProjectStage)}
                        className="text-[10px] font-bold text-[#184B8C] bg-[#E9F2FC] border border-[#D6E6F9] pl-3 pr-7 py-1 rounded-full whitespace-nowrap cursor-pointer focus:outline-none bg-[length:12px_12px] bg-[position:right_0.55rem_center]"
                      >
                        <option value="advance_planning">Advance &amp; Plan</option>
                        <option value="daily_operations">Daily Operations</option>
                        <option value="extra_work">Extra Work</option>
                        <option value="settlement">Settlement</option>
                      </select>
                    </td>

                    <td className="py-3 px-2 font-semibold text-[#4B524E] tabular-nums whitespace-nowrap">
                      {crewCount > 0 ? `${crewCount} workers` : 'Scheduled'}
                    </td>

                    <td className="py-3 px-2 text-right font-extrabold text-[#1E2522] tabular-nums whitespace-nowrap">
                      {formatCurrency(m.contractBudget, currency)}
                    </td>

                    <td className="py-3 px-2 text-right font-bold tabular-nums whitespace-nowrap">
                      <span className="text-[#17593A] text-xs block">
                        {formatCurrency(m.paidAmount, currency)}
                      </span>
                      <span className="text-[10px] text-[#6B726E] font-medium">
                        {m.paidPercent}%
                      </span>
                    </td>

                    <td className="py-3 px-2 text-right whitespace-nowrap">
                      <span className="text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] px-2.5 py-0.5 rounded-full border border-[#CBE4D4] tabular-nums">
                        {progressPct}%
                      </span>
                    </td>

                    <td className="py-3 pl-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <EditActionButton
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditProjectModal(proj);
                          }}
                          title="Edit Project"
                        />
                        <DeleteActionButton
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteConfirmProject(proj);
                          }}
                          title="Delete Project"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectProject(proj.id);
                          }}
                          title="Open Project Workspace"
                          className="w-7 h-7 rounded-lg bg-[#F7F3EC] hover:bg-[#EAE5DC] text-[#143D2B] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Responsive Card View */}
        <div className="md:hidden space-y-2.5 my-3">
          {overviewAnalytics.filteredSiteOverview.map((proj) => {
            const m = getProjectMetrics(proj);
            const pCode = proj.convertedProjectId || proj.code;
            const pStatus = normalizeExecutionStatus(proj);
            const lastLog = proj.step5DailyOperations?.[proj.step5DailyOperations.length - 1];
            const crewCount = lastLog
              ? (lastLog.workers?.skilledWorkersCount || 0) + (lastLog.workers?.unskilledWorkersCount || 0)
              : 0;
            const progressPct = getProjectProgressPercent(proj);
            const stageValue: ProjectStage =
              proj.currentStage === 'settlement' ||
              proj.currentStage === 'extra_work' ||
              proj.currentStage === 'advance_planning' ||
              proj.currentStage === 'daily_operations'
                ? proj.currentStage
                : 'daily_operations';

            return (
              <div
                key={`mobile-${proj.id}`}
                onClick={() => selectProject(proj.id)}
                className="bg-[#FAF8F4] border border-[#EFE9DF] rounded-2xl p-3.5 space-y-2.5 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1E2522] truncate">
                      <span className="font-mono text-[11px] text-[#17593A] mr-1.5">{pCode}</span>
                      {proj.title}
                    </div>
                    <div className="text-[11px] text-[#6B726E] flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#8A918D] shrink-0" />
                        <span className="truncate">
                          {proj.step1Enquiry?.clientName || 'Client'} · {proj.step1Enquiry?.city || 'Madurai'}
                        </span>
                      </span>
                      {proj.step1Enquiry?.phone && (
                        <span className="inline-flex items-center gap-1 text-[#4B524E] font-medium tabular-nums">
                          <Phone className="w-3 h-3 text-[#8A918D] shrink-0" />
                          <span>{proj.step1Enquiry.phone}</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] px-2 py-0.5 rounded-full border border-[#CBE4D4] tabular-nums shrink-0">
                    {progressPct}%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2" onClick={(e) => e.stopPropagation()}>
                  <select
                    aria-label={`Site status for ${proj.title}`}
                    value={pStatus}
                    onChange={(e) => handleQuickStatusUpdate(proj, e.target.value as ProjectExecutionStatus)}
                    className={`w-full pl-3 pr-7 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer focus:outline-none bg-[length:12px_12px] bg-[position:right_0.55rem_center] ${
                      pStatus === 'In Progress'
                        ? 'bg-[#DDF0E4] text-[#17593A] border-[#BBE8D3]'
                        : pStatus === 'On Hold'
                        ? 'bg-[#FCF3E1] text-[#8C5B0A] border-[#F3E5C8]'
                        : pStatus === 'Upcoming'
                        ? 'bg-[#EFEBFB] text-[#523A96] border-[#DFD8F7]'
                        : pStatus === 'Completed' || pStatus === 'Closed & Settled'
                        ? 'bg-[#E9F7EE] text-[#143D2B] border-[#CBE4D4]'
                        : 'bg-[#F4F3F0] text-[#4B524E] border-[#E6DFD3]'
                    }`}
                  >
                    <option value="In Progress">In Progress</option>
                    <option value="Pending">Pending</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                  </select>

                  <select
                    aria-label={`Stage for ${proj.title}`}
                    value={stageValue}
                    onChange={(e) => handleQuickStageUpdate(proj, e.target.value as ProjectStage)}
                    className="w-full text-[11px] font-bold text-[#184B8C] bg-[#E9F2FC] border border-[#D6E6F9] pl-3 pr-7 py-1.5 rounded-full cursor-pointer focus:outline-none bg-[length:12px_12px] bg-[position:right_0.55rem_center]"
                  >
                    <option value="advance_planning">Advance &amp; Plan</option>
                    <option value="daily_operations">Daily Operations</option>
                    <option value="extra_work">Extra Work</option>
                    <option value="settlement">Settlement</option>
                  </select>
                </div>

                <div className="pt-2 border-t border-[#EFE9DF] flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
                    <span>
                      <span className="text-[#6B726E]">Contract: </span>
                      <strong className="text-[#1E2522]">{formatCurrency(m.contractBudget, currency)}</strong>
                    </span>
                    <span>
                      <span className="text-[#6B726E]">Paid: </span>
                      <strong className="text-[#17593A]">{formatCurrency(m.paidAmount, currency)} ({m.paidPercent}%)</strong>
                    </span>
                    <span className="text-[#4B524E] font-medium">
                      {crewCount > 0 ? `${crewCount} workers` : 'Scheduled'}
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <EditActionButton
                      size="sm"
                      onClick={() => openEditProjectModal(proj)}
                      title="Edit Project"
                    />
                    <DeleteActionButton
                      size="sm"
                      onClick={() => setDeleteConfirmProject(proj)}
                      title="Delete Project"
                    />
                    <button
                      type="button"
                      onClick={() => selectProject(proj.id)}
                      title="Open Project Workspace"
                      aria-label="Open Project Workspace"
                      className="w-6 h-6 rounded-full bg-white border border-[#E6DFD3] hover:bg-[#EAE5DC] text-[#143D2B] inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        </>
        )}

        <div className="pt-2.5 border-t border-[#F1EDE5] flex items-center justify-between flex-wrap gap-2 text-[11px] text-[#6B726E]">
          <span>Click any project row to open comprehensive workspace &amp; milestones</span>
          <span className="font-bold text-[#1E2522]">Grow Naturals Suite</span>
        </div>
        </CollapsibleBody>
      </div>

      {/* ========================================================================= */}
      {/* ROW 5: PROJECT WORKS DIRECTORY (ACTIVE EXECUTION) WITH MORE DETAILS        */}
      {/* ========================================================================= */}
      <div id="project-directory-section" className="bg-white border border-[#EAE5DC] rounded-[24px] p-4 sm:p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] scroll-mt-6">
        <div
          onClick={() => toggleBlock('directory')}
          className={`flex items-center justify-between gap-2.5 flex-wrap cursor-pointer select-none ${
            openBlocks.directory ? 'pb-3 border-b border-[#F1EDE5]' : ''
          }`}
          title={openBlocks.directory ? 'Collapse Project Directory' : 'Expand Project Directory'}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-[#1E2522] flex items-center gap-2 truncate">
              <Search className="w-4 h-4 text-[#143D2B] shrink-0" />
              <span>Project Directory</span>
            </h3>
            <span className="text-[11px] font-bold text-[#4B524E] bg-[#FAF8F4] px-2.5 py-0.5 rounded-full border border-[#EAE5DC] tabular-nums shrink-0">
              {filteredProjects.length} of {activeConvertedProjects.length}
            </span>
          </div>

          <div onClick={e => e.stopPropagation()} className="flex items-center gap-2 shrink-0">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-bold text-[#7D263A] hover:text-[#5B1828] bg-[#FAE8EC] px-2.5 py-1 rounded-full border border-[#F2D1D9] transition-colors flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
            <BlockToggleButton
              isOpen={openBlocks.directory}
              onToggle={() => toggleBlock('directory')}
              title="Project Directory"
            />
          </div>
        </div>

        <CollapsibleBody isOpen={openBlocks.directory} className="pt-3.5 space-y-3">
          {/* Search, Filters Toggle, Sort & View Mode */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#6B726E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search project, client, ID, or location..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm bg-[#FAF8F4] hover:bg-white focus:bg-white border border-[#EAE5DC] rounded-full focus:outline-none focus:ring-2 focus:ring-[#143D2B]/15 focus:border-[#143D2B] transition-all text-[#1E2522] placeholder:text-[#8A918D]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B726E] hover:text-[#1E2522] p-1 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2 flex-wrap shrink-0">
              {(() => {
                const secondaryFilterCount =
                  (clientFilter !== 'all' ? 1 : 0) +
                  (supervisorFilter !== 'all' ? 1 : 0) +
                  (customDateRange.startDate || customDateRange.endDate ? 1 : 0) +
                  extraFiltersCount;

                return (
                  <button
                    type="button"
                    onClick={() => setShowMoreFilters(prev => !prev)}
                    className={`px-3 py-1.5 rounded-full font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border ${
                      showMoreFilters || secondaryFilterCount > 0
                        ? 'bg-black text-white border-black shadow-2xs'
                        : 'bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#4B524E] border-[#E6DFD3]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Filters</span>
                    {secondaryFilterCount > 0 && (
                      <span className="w-4 h-4 rounded-full bg-[#FCF3E1] text-[#143D2B] font-black text-[10px] flex items-center justify-center tabular-nums">
                        {secondaryFilterCount}
                      </span>
                    )}
                    {showMoreFilters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                );
              })()}

              <HeaderStyleDropdown
                label="Sort"
                icon={<ArrowUpDown className="w-3.5 h-3.5" />}
                title="Sort Projects"
                value={sortBy}
                onChange={val => setSortBy(val as any)}
                options={[
                  { value: 'priority_active', label: 'Active Sites First' },
                  { value: 'recent', label: 'Recent Activity' },
                  { value: 'budget_desc', label: 'Highest Budget' },
                  { value: 'progress_desc', label: 'Highest Progress' },
                  { value: 'name_asc', label: 'Project Name (A-Z)' },
                ]}
                size="sm"
              />

              <div className="shrink-0 bg-[#F7F3EC] border border-[#EFE9DF] p-0.5 rounded-full flex items-center">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    viewMode === 'cards' ? 'bg-black text-white shadow-2xs' : 'text-[#4B524E] hover:text-black'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    viewMode === 'table' ? 'bg-black text-white shadow-2xs' : 'text-[#4B524E] hover:text-black'
                  }`}
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Table</span>
                </button>
              </div>
            </div>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar bg-[#F7F3EC] p-1 rounded-2xl sm:rounded-full border border-[#EFE9DF] w-full sm:w-fit max-w-full">
            {[
              { key: 'All', label: 'All', count: projectCounts.total },
              { key: 'In Progress', label: 'In Progress', count: projectCounts.inProgress },
              { key: 'Pending', label: 'Pending', count: projectCounts.pending },
              { key: 'Upcoming', label: 'Upcoming', count: projectCounts.upcoming },
              { key: 'On Hold', label: 'On Hold', count: projectCounts.onHold },
              { key: 'Completed', label: 'Completed', count: projectCounts.completed },
            ].map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedFilterTab(tab.key as any)}
                className={`px-3 py-1 text-xs font-bold rounded-full whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  selectedFilterTab === tab.key
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#4B524E] hover:text-black'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums leading-none ${
                    selectedFilterTab === tab.key
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-[#4B524E]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Unified Collapsible Filters Panel */}
          {showMoreFilters && (
            <div className="p-3.5 bg-[#FAF8F4] border border-[#EAE5DC] rounded-2xl space-y-3 animate-fadeIn">
              <div className="flex flex-wrap items-center gap-2">
                <HeaderStyleDropdown
                  label="Client"
                  icon={<User className="w-3.5 h-3.5" />}
                  title="Filter by Client"
                  value={clientFilter}
                  onChange={val => setClientFilter(val)}
                  options={[
                    { value: 'all', label: 'All Clients', badge: distinctClients.length },
                    ...distinctClients.map(c => ({ value: c, label: c })),
                  ]}
                  size="sm"
                />

                <HeaderStyleDropdown
                  label="Supervisor"
                  icon={<User className="w-3.5 h-3.5" />}
                  title="Filter by Supervisor"
                  value={supervisorFilter}
                  onChange={val => setSupervisorFilter(val)}
                  options={[
                    { value: 'all', label: 'All Supervisors', badge: distinctSupervisors.length },
                    ...distinctSupervisors.map(s => ({ value: s, label: s })),
                  ]}
                  size="sm"
                />

                <DateRangePicker
                  dateRange={customDateRange}
                  onChange={(range, preset) => {
                    setCustomDateRange(range);
                    if (preset) setDatePreset(preset as any);
                  }}
                  totalMatchingCount={filteredProjects.length}
                />

                {(clientFilter !== 'all' ||
                  supervisorFilter !== 'all' ||
                  customDateRange.startDate ||
                  customDateRange.endDate ||
                  extraFiltersCount > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setClientFilter('all');
                      setSupervisorFilter('all');
                      setDatePreset('all');
                      setCustomDateRange({ startDate: '', endDate: '' });
                      setBudgetRangeFilter('all');
                      setLocationFilter('all');
                      setStageFilter('all');
                      setProfitFilter('all');
                    }}
                    className="ml-auto text-[11px] font-bold text-[#7D263A] hover:underline cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2.5 border-t border-[#EAE5DC] text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#5E4B3C] block">Budget</label>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'under_300k', label: '< ₹3L' },
                      { id: '300k_600k', label: '₹3L–₹6L' },
                      { id: 'above_600k', label: '> ₹6L' },
                    ].map(b => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBudgetRangeFilter(b.id as any)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border ${
                          budgetRangeFilter === b.id
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-[#4B524E] border-[#EAE5DC] hover:bg-[#F7F3EC]'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#5E4B3C] block">Visit Billing</label>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'chargeable', label: 'Chargeable' },
                      { id: 'waived', label: 'Waived' },
                    ].map(l => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setLocationFilter(l.id as any)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border ${
                          locationFilter === l.id
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-[#4B524E] border-[#EAE5DC] hover:bg-[#F7F3EC]'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#5E4B3C] block">Stage</label>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'advance_planning', label: 'Planning' },
                      { id: 'daily_operations', label: 'Daily Ops' },
                      { id: 'extra_work', label: 'Extra Work' },
                      { id: 'settlement', label: 'Settlement' },
                    ].map(s => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setStageFilter(s.id as any)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border ${
                          stageFilter === s.id
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-[#4B524E] border-[#EAE5DC] hover:bg-[#F7F3EC]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#5E4B3C] block">Profit Status</label>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'profitable', label: 'Profitable' },
                      { id: 'review', label: 'Review Due' },
                    ].map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setProfitFilter(p.id as any)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border ${
                          profitFilter === p.id
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-[#4B524E] border-[#EAE5DC] hover:bg-[#F7F3EC]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </CollapsibleBody>
      </div>

      {/* ========================================================================= */}
      {/* MAIN PROJECTS DISPLAY: CARDS / TABLE BLOCK                                */}
      {/* ========================================================================= */}
      <div className="bg-white border border-[#EAE5DC] rounded-[26px] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div
          onClick={() => toggleBlock('projectCards')}
          className={`flex items-center justify-between gap-3 flex-wrap cursor-pointer select-none ${
            openBlocks.projectCards ? 'pb-3.5 border-b border-[#F1EDE5]' : ''
          }`}
          title={openBlocks.projectCards ? 'Collapse Project Cards & List' : 'Expand Project Cards & List'}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E9F4ED] text-[#143D2B] flex items-center justify-center shrink-0">
              <LayoutGrid className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#1E2522]">
                Project Cards &amp; Execution List ({filteredProjects.length})
              </h3>
              <p className="text-[11px] text-[#6B726E] mt-0.5">
                {viewMode === 'cards' ? 'Card grid view' : 'Detailed table view'} of filtered active job sites
              </p>
            </div>
          </div>
          <div onClick={e => e.stopPropagation()} className="flex items-center gap-2 shrink-0">
            <BlockToggleButton
              isOpen={openBlocks.projectCards}
              onToggle={() => toggleBlock('projectCards')}
              title="Project Cards & Execution List"
            />
          </div>
        </div>

        <CollapsibleBody isOpen={openBlocks.projectCards} className="pt-4">
      {filteredProjects.length === 0 ? (
        activeConvertedProjects.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-[#EAE5DC] rounded-[24px] p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E9F7EE] border border-[#CBE4D4] text-[#17593A] flex items-center justify-center mx-auto">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-bold text-[#1E2522]">No Active Projects Yet</h4>
              <p className="text-xs text-[#6B726E] max-w-md mx-auto mt-1">
                Create a new landscaping job site directly or convert a confirmed enquiry from the Enquiries Pipeline.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenNewProject}
              className="px-4 py-2 bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold rounded-full transition-all shadow-2xs cursor-pointer inline-flex items-center gap-1.5 mx-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Job Site</span>
            </button>
          </div>
        ) : (
          <div className="bg-white border-2 border-dashed border-[#EAE5DC] rounded-[24px] p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8] text-[#6B4E1B] flex items-center justify-center mx-auto">
              <Filter className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-bold text-[#1E2522]">No Projects Match Your Filter Criteria</h4>
              <p className="text-xs text-[#6B726E] max-w-md mx-auto mt-1">
                Try adjusting your search terms, switching the status tab, or clearing your active filters to view all projects.
              </p>
            </div>
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-4 py-2 bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold rounded-full transition-all shadow-2xs cursor-pointer inline-flex items-center gap-1.5 mx-auto"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear All Filters</span>
            </button>
          </div>
        )
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {paginatedProjects.map(project => {
            const code = project.convertedProjectId || project.code;
            const enquiryRef = project.convertedFromEnquiryId || project.enquiryId;
            const m = getProjectMetrics(project);
            const status = normalizeExecutionStatus(project);

            const contractBudget = m.contractBudget;
            const paidPercent = m.paidPercent;
            const dueAmount = m.dueAmount;
            const supervisorName = m.supervisor;
            const siteLogsCount = m.siteLogsCount;
            const profitAmount = m.profitAmount;
            const isProfitPositive = m.isProfitPositive;
            const statusBadge = getDynamicProjectCardBadge(project, dueAmount);
            const visitsCount =
              (project.siteVisits?.length || 0) + (project.siteVisitAppointments?.length || 0);

            return (
              <div
                key={project.id}
                onClick={() => selectProject(project.id)}
                className="group bg-white border border-[#EAE5DC] hover:border-[#D6CFC2] rounded-[22px] p-4 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5 min-w-0">
                  {/* Top Row: Project Code + Source & Dynamic Status Badge */}
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="font-mono font-bold text-[#5C6661] shrink-0">
                        {code}
                      </span>
                      {enquiryRef && (
                        <>
                          <span aria-hidden="true" className="text-[#C5BEB2]">·</span>
                          <span className="font-semibold text-[#17593A] truncate">
                            {enquiryRef}
                          </span>
                        </>
                      )}
                    </div>
                    <span
                      title={`Status: ${statusBadge.label} (${status})`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap shrink-0 ${statusBadge.pillClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusBadge.dotClass}`} aria-hidden="true" />
                      <span>{statusBadge.label}</span>
                    </span>
                  </div>

                  {/* Title & Client / City */}
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#1E2522] group-hover:text-black transition-colors line-clamp-1 leading-snug">
                      {project.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#6B726E] mt-0.5 truncate">
                      <span className="font-medium text-[#4B524E] truncate">
                        {project.step1Enquiry?.clientName || 'Client'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#8A918D] shrink-0" />
                        <span className="truncate">{project.step1Enquiry?.city || 'Madurai'}</span>
                      </span>
                    </div>
                  </div>

                  {/* Compact Budget & Supervisor Summary */}
                  <div className="bg-[#FAF8F4] px-3 py-2.5 rounded-xl border border-[#EFE9DF] space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#6B726E]">Budget</span>
                      <span className="font-bold text-[#1E2522] tabular-nums">
                        {formatCurrency(contractBudget, currency)}
                      </span>
                    </div>

                    <div className="w-full bg-[#EAE5DC] rounded-full h-1.5 overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, Math.max(4, paidPercent))}%` }}
                        className="bg-gradient-to-r from-[#8FD3C7] via-[#B4D8E7] to-[#E8A8D8] h-full rounded-full transition-all"
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-[#185437] font-semibold">
                        {paidPercent}% paid
                      </span>
                      <span className="text-[#6B726E]">
                        {dueAmount > 0 ? `${formatCurrency(dueAmount, currency)} due` : 'Settled'}
                      </span>
                    </div>

                    <div className="pt-1.5 border-t border-[#EFE9DF] flex items-center justify-between gap-2 text-[11px] text-[#6B726E]">
                      <span className="flex items-center gap-1 min-w-0 truncate font-medium text-[#4B524E]">
                        <User className="w-3 h-3 text-[#8A918D] shrink-0" />
                        <span className="truncate">{supervisorName}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {siteLogsCount} logs{visitsCount > 0 ? ` · ${visitsCount} visits` : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Simplified Footer Actions */}
                <div className="pt-2.5 border-t border-[#F1EDE5] flex items-center justify-between gap-2">
                  <div className="text-[11px] flex items-center gap-1 min-w-0">
                    <span className="text-[#6B726E]">Profit:</span>
                    <span
                      className={`font-bold tabular-nums truncate ${
                        isProfitPositive ? 'text-[#185437]' : 'text-[#7D263A]'
                      }`}
                    >
                      {isProfitPositive ? '' : '- '}
                      {formatCurrency(Math.abs(profitAmount), currency)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                    <PdfActionButton
                      size="sm"
                      onClick={() => setSummaryPdfProject(project)}
                      title="Download PDF Summary"
                      className="!bg-[#EFEBFB] hover:!bg-[#E4DDF8] !text-[#42307D] !border-[#DFD8F7]"
                    />

                    <EditActionButton
                      size="sm"
                      onClick={() => openEditProjectModal(project)}
                      title="Edit Project"
                    />

                    <DeleteActionButton
                      size="sm"
                      onClick={() => setDeleteConfirmProject(project)}
                      title="Delete Project"
                    />

                    <button
                      type="button"
                      onClick={() => selectProject(project.id)}
                      title="Open project"
                      aria-label="Open project"
                      className="w-6 h-6 rounded-full bg-[#F7F3EC] hover:bg-[#EAE5DC] text-[#1E2522] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ========================================================================= */
        /* MAIN PROJECTS DISPLAY: DETAILED TABLE VIEW                                */
        /* ========================================================================= */
        <div className="bg-white border border-[#EAE5DC] rounded-[24px] shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[960px] text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F4] border-b border-[#EAE5DC] text-[11px] font-extrabold uppercase tracking-wider text-[#6B726E]">
                  <th className="py-3.5 px-4 font-bold">PROJECT ID</th>
                  <th className="py-3.5 px-4 font-bold min-w-[200px]">PROJECT & CLIENT</th>
                  <th className="py-3.5 px-4 font-bold">STATUS</th>
                  <th className="py-3.5 px-4 font-bold min-w-[130px]">PROGRESS</th>
                  <th className="py-3.5 px-4 font-bold">SUPERVISOR</th>
                  <th className="py-3.5 px-4 font-bold text-right">BUDGET</th>
                  <th className="py-3.5 px-4 font-bold text-right">PAID</th>
                  <th className="py-3.5 px-4 font-bold text-right">BALANCE DUE</th>
                  <th className="py-3.5 px-4 font-bold text-right">PROFIT</th>
                  <th className="py-3.5 px-4 text-right font-bold">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE5] text-xs text-[#1E2522]">
                {paginatedProjects.map(project => {
                  const code = project.convertedProjectId || project.code;
                  const m = getProjectMetrics(project);
                  const status = normalizeExecutionStatus(project);
                  const progress = getProjectProgressPercent(project);
                  const contractBudget = m.contractBudget;
                  const paidAmount = m.paidAmount;
                  const dueAmount = m.dueAmount;
                  const profitAmount = m.profitAmount;
                  const isProfitPositive = m.isProfitPositive;
                  const supervisor = m.supervisor;

                  return (
                    <tr
                      key={project.id}
                      onClick={() => selectProject(project.id)}
                      className="hover:bg-[#FAF8F4] transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-[#1E2522] whitespace-nowrap">
                        {code}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-[#1E2522] group-hover:text-black transition-colors">
                          {project.title}
                        </div>
                        <div className="text-[11px] text-[#6B726E] flex items-center gap-1.5 mt-0.5">
                          <User className="w-3 h-3 text-[#8A918D]" />
                          <span>{project.step1Enquiry?.clientName}</span>
                          <span>·</span>
                          <span>{project.step1Enquiry?.city || 'Madurai'}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Execution status for ${project.title}`}
                          value={status}
                          onChange={(e) => handleQuickStatusUpdate(project, e.target.value as ProjectExecutionStatus)}
                          className={`pl-3 pr-7 py-1 rounded-full text-xs font-bold border cursor-pointer focus:outline-none bg-[length:12px_12px] bg-[position:right_0.55rem_center] ${
                            status === 'In Progress'
                              ? 'bg-[#eaf2fd] text-[#1e60cc] border-[#cbe0fb]'
                              : status === 'Upcoming'
                              ? 'bg-[#f4edfd] text-[#6b35c8] border-[#e2d5fb]'
                              : status === 'On Hold'
                              ? 'bg-[#fef4e2] text-[#b36b00] border-[#fae2b8]'
                              : status === 'Completed' || status === 'Closed & Settled'
                              ? 'bg-[#e9f7ee] text-[#1b7a3e] border-[#c6edcf]'
                              : 'bg-[#f0f2f5] text-[#556376] border-[#dce1e8]'
                          }`}
                        >
                          <option value="In Progress">In Progress</option>
                          <option value="Pending">Pending</option>
                          <option value="Upcoming">Upcoming</option>
                          <option value="On Hold">On Hold</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span className="font-bold text-[#1E2522] tabular-nums text-[11px]">
                            {progress}%
                          </span>
                          <div className="w-full bg-[#E5EFE8] rounded-full h-1.5 overflow-hidden">
                            <div
                              style={{ width: `${Math.min(100, progress)}%` }}
                              className="bg-[#143D2B] h-full rounded-full"
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-medium text-[#4B524E] whitespace-nowrap">
                        {supervisor}
                      </td>

                      <td className="py-3.5 px-4 text-right tabular-nums font-bold text-[#1E2522] whitespace-nowrap">
                        {formatCurrency(contractBudget, currency)}
                      </td>

                      <td className="py-3.5 px-4 text-right tabular-nums font-bold text-[#17593A] whitespace-nowrap">
                        {formatCurrency(paidAmount, currency)}
                      </td>

                      <td className="py-3.5 px-4 text-right tabular-nums font-bold text-[#6B726E] whitespace-nowrap">
                        {formatCurrency(dueAmount, currency)}
                      </td>

                      <td className="py-3.5 px-4 text-right tabular-nums font-bold whitespace-nowrap">
                        <span className={isProfitPositive ? 'text-[#17593A]' : 'text-[#7D263A]'}>
                          {isProfitPositive ? '+' : '-'} {formatCurrency(Math.abs(profitAmount), currency)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <EditActionButton
                            onClick={e => {
                              e.stopPropagation();
                              openEditProjectModal(project);
                            }}
                            title="Edit Project"
                          />
                          <DeleteActionButton
                            onClick={e => {
                              e.stopPropagation();
                              setDeleteConfirmProject(project);
                            }}
                            title="Delete Project"
                          />
                          <PdfActionButton
                            onClick={e => {
                              e.stopPropagation();
                              setSummaryPdfProject(project);
                            }}
                            title="Download PDF Summary"
                          />
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              selectProject(project.id);
                            }}
                            className="px-3 py-1 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full flex items-center gap-1 cursor-pointer"
                          >
                            <span>Open</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Carousel Pagination & Footer Summary */}
      {filteredProjects.length > 0 && (
        <div className="flex items-center justify-between flex-wrap gap-3 pt-4 mt-4 border-t border-[#F1EDE5] text-[11px] text-[#6B726E]">
          <span className="tabular-nums">
            Showing{' '}
            <strong className="text-[#1E2522]">
              {projectPageStartIndex + 1}–{Math.min(projectPageStartIndex + PROJECTS_PER_PAGE, filteredProjects.length)}
            </strong>{' '}
            of <strong className="text-[#1E2522]">{filteredProjects.length}</strong> projects
          </span>

          {totalProjectPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeProjectPage <= 1}
                onClick={() => setProjectCardsPage(p => Math.max(1, p - 1))}
                aria-label="Previous projects page"
                className="w-7 h-7 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-0.5 rounded-full border border-[#EFE9DF]">
                {Array.from({ length: totalProjectPages }, (_, idx) => idx + 1).map(pageNum => {
                  const isActivePage = pageNum === safeProjectPage;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setProjectCardsPage(pageNum)}
                      aria-label={`Page ${pageNum}`}
                      aria-current={isActivePage ? 'page' : undefined}
                      className={`min-w-[24px] h-6 px-2 rounded-full text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                        isActivePage
                          ? 'bg-black text-white shadow-2xs'
                          : 'text-[#4B524E] hover:text-black hover:bg-white/70'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={safeProjectPage >= totalProjectPages}
                onClick={() => setProjectCardsPage(p => Math.min(totalProjectPages, p + 1))}
                aria-label="Next projects page"
                className="w-7 h-7 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
        </CollapsibleBody>
      </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PROJECT SUMMARY PDF REPORT                                          */}
      {/* ========================================================================= */}
      {summaryPdfProject && (
        <ProjectSummaryPdfModal
          project={summaryPdfProject}
          allProjects={activeConvertedProjects}
          currency={currency}
          onClose={() => setSummaryPdfProject(null)}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL: LOG OR EDIT MATERIAL CONSUMPTION                                   */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={showLogMaterialModal}
        onClose={() => {
          setShowLogMaterialModal(false);
          setEditingMaterialEntry(null);
        }}
        title={editingMaterialEntry ? 'Edit Site Material Log' : 'Log Site Material'}
        subtitle="Persist material usage directly to project daily operations"
        icon={<Package className="w-5 h-5 text-[#143D2B]" />}
        defaultMode="popup"
        popupWidth="max-w-lg"
      >
        <form onSubmit={handleSaveMaterialEntry} className="p-5 space-y-3.5 text-xs">
          <div>
            <label className="block font-bold text-[#4B524E] mb-1">Material Name & Spec *</label>
            <input
              type="text"
              placeholder="e.g. Organic Vermicompost / Red Soil Blend"
              value={matFormName}
              onChange={(e) => setMatFormName(e.target.value)}
              required
              className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Target Project Site</label>
              <select
                value={matFormProjectId}
                onChange={(e) => setMatFormProjectId(e.target.value)}
                disabled={Boolean(editingMaterialEntry)}
                className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] disabled:opacity-60"
              >
                {activeConvertedProjects.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.convertedProjectId || p.code} · {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Date</label>
              <input
                type="date"
                value={matFormDate}
                onChange={(e) => setMatFormDate(e.target.value)}
                required
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Quantity *</label>
              <input
                type="number"
                min={0.1}
                step="any"
                value={matFormQty}
                onChange={(e) => setMatFormQty(Number(e.target.value))}
                required
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] tabular-nums"
              />
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Unit</label>
              <input
                type="text"
                value={matFormUnit}
                onChange={(e) => setMatFormUnit(e.target.value)}
                placeholder="kg / sq ft"
                required
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Total Cost ({currency})</label>
              <input
                type="number"
                min={0}
                value={matFormCost}
                onChange={(e) => setMatFormCost(Number(e.target.value))}
                required
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => {
                setShowLogMaterialModal(false);
                setEditingMaterialEntry(null);
              }}
              className="px-4 py-2 font-bold text-[#4B524E] hover:bg-[#F7F3EC] rounded-full cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold bg-black hover:bg-[#1E1E1E] text-white rounded-full shadow-2xs cursor-pointer"
            >
              {editingMaterialEntry ? 'Update Material Log' : 'Save Material Log'}
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* ========================================================================= */}
      {/* MODAL: DELETE MATERIAL CONFIRMATION                                       */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(deleteMaterialConfirm)}
        onClose={() => setDeleteMaterialConfirm(null)}
        title="Delete Material Log"
        subtitle="Remove this material entry from daily site operations"
        icon={<Trash2 className="w-5 h-5 text-[#7D263A]" />}
        defaultMode="popup"
        popupWidth="max-w-md"
      >
        <div className="p-5 space-y-4 text-xs">
          <p className="text-[#4B524E]">
            Are you sure you want to delete <strong className="text-[#1E2522]">{deleteMaterialConfirm?.materialName}</strong> from daily operations?
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => setDeleteMaterialConfirm(null)}
              className="px-4 py-2 font-bold text-[#4B524E] hover:bg-[#F7F3EC] rounded-full cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteMaterial}
              className="px-4 py-2 font-bold bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded-full cursor-pointer"
            >
              Delete Entry
            </button>
          </div>
        </div>
      </AdaptiveModalShell>

      {/* ========================================================================= */}
      {/* MODAL: LOG OR EDIT PETTY CASH VOUCHER (FRONT PAGE WIDGET)                 */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={showLogPettyCashModal}
        onClose={() => {
          setShowLogPettyCashModal(false);
          setEditingPettyCashEntry(null);
        }}
        title={editingPettyCashEntry ? 'Edit Petty Cash Voucher' : 'Log Petty Cash Voucher'}
        subtitle="Record tea, fuel, transport, or consumables directly to daily site operations"
        icon={<Receipt className="w-5 h-5 text-[#143D2B]" />}
        defaultMode="popup"
        popupWidth="max-w-lg"
      >
        <form onSubmit={handleSavePettyCashEntry} className="p-5 space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Expense Category</label>
              <select
                value={pcFormCategory}
                onChange={(e) => setPcFormCategory(e.target.value as DailyExpenseItem['category'])}
                className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] text-[#1E2522] font-bold focus:outline-none focus:border-[#143D2B]"
              >
                <option value="Tea & Snacks">Tea &amp; Snacks</option>
                <option value="Food & Meals">Food &amp; Meals</option>
                <option value="Fuel & Diesel">Fuel &amp; Diesel</option>
                <option value="Local Tempo / Transport">Local Tempo / Transport</option>
                <option value="Consumables & Tools">Consumables &amp; Tools</option>
                <option value="Miscellaneous">Miscellaneous</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Date</label>
              <input
                type="date"
                value={pcFormDate}
                onChange={(e) => setPcFormDate(e.target.value)}
                required
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#4B524E] mb-1">Voucher Description / Note *</label>
            <input
              type="text"
              placeholder="e.g. Morning crew tea & snacks, Auto tempo carting, Hardware tape..."
              value={pcFormDescription}
              onChange={(e) => setPcFormDescription(e.target.value)}
              required
              className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Target Project Site</label>
              <select
                value={pcFormProjectId}
                onChange={(e) => setPcFormProjectId(e.target.value)}
                disabled={Boolean(editingPettyCashEntry)}
                className="w-full px-3 py-2 border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] disabled:opacity-60"
              >
                {activeConvertedProjects.length === 0 ? (
                  <option value="">General Petty Cash Overhead</option>
                ) : (
                  activeConvertedProjects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.convertedProjectId || p.code} · {p.title}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Amount ({currency}) *</label>
              <input
                type="number"
                min={0}
                value={pcFormAmount}
                onChange={(e) => setPcFormAmount(Number(e.target.value))}
                required
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => {
                setShowLogPettyCashModal(false);
                setEditingPettyCashEntry(null);
              }}
              className="px-4 py-2 font-bold text-[#4B524E] hover:bg-[#F7F3EC] rounded-full cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold bg-black hover:bg-[#1E1E1E] text-white rounded-full shadow-2xs cursor-pointer"
            >
              {editingPettyCashEntry ? 'Update Voucher' : 'Save Voucher'}
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* ========================================================================= */}
      {/* MODAL: DELETE PETTY CASH CONFIRMATION                                     */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(deletePettyCashConfirm)}
        onClose={() => setDeletePettyCashConfirm(null)}
        title="Delete Petty Cash Voucher"
        subtitle="Remove this petty cash expense entry"
        icon={<Trash2 className="w-5 h-5 text-[#7D263A]" />}
        defaultMode="popup"
        popupWidth="max-w-md"
      >
        <div className="p-5 space-y-4 text-xs">
          <p className="text-[#4B524E]">
            Are you sure you want to delete <strong className="text-[#1E2522]">{deletePettyCashConfirm?.description}</strong> ({formatCurrency(deletePettyCashConfirm?.amount || 0, currency)})?
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => setDeletePettyCashConfirm(null)}
              className="px-4 py-2 font-bold text-[#4B524E] hover:bg-[#F7F3EC] rounded-full cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeletePettyCash}
              className="px-4 py-2 font-bold bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded-full cursor-pointer"
            >
              Delete Voucher
            </button>
          </div>
        </div>
      </AdaptiveModalShell>

      {/* ========================================================================= */}
      {/* MODAL: EDIT PROJECT                                                       */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(editingProject)}
        onClose={() => setEditingProject(null)}
        title="Edit Project Details"
        subtitle={editingProject ? `${editingProject.convertedProjectId || editingProject.code} · Update project metadata, status & supervisor` : ''}
        icon={<Pencil className="w-5 h-5 text-[#7A5108]" />}
        defaultMode="popup"
        popupWidth="max-w-xl"
      >
        <form onSubmit={handleSaveEditProject} className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-bold text-[#4B524E] mb-1">Project Title *</label>
            <input
              type="text"
              required
              value={editProjectTitle}
              onChange={(e) => setEditProjectTitle(e.target.value)}
              className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-semibold"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Client Name *</label>
              <input
                type="text"
                required
                value={editClientName}
                onChange={(e) => setEditClientName(e.target.value)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Client Phone</label>
              <input
                type="text"
                value={editClientPhone}
                onChange={(e) => setEditClientPhone(e.target.value)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Client Email</label>
              <input
                type="email"
                value={editClientEmail}
                onChange={(e) => setEditClientEmail(e.target.value)}
                placeholder="client@example.com"
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">City / Location</label>
              <input
                type="text"
                value={editClientCity}
                onChange={(e) => setEditClientCity(e.target.value)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Property / Client Type</label>
              <input
                type="text"
                value={editClientType}
                onChange={(e) => setEditClientType(e.target.value)}
                placeholder="Residential Garden, Commercial, Resort..."
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Site Location Zone</label>
              <select
                value={editLocationType}
                onChange={(e) => setEditLocationType(e.target.value as 'Inside Madurai' | 'Outside Madurai')}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-bold"
              >
                <option value="Inside Madurai">Inside Madurai</option>
                <option value="Outside Madurai">Outside Madurai</option>
              </select>
            </div>
          </div>

          {editLocationType === 'Outside Madurai' && (
            <div>
              <label className="block font-bold text-[#7A5108] mb-1">Outstation Logistics Charge ({currency})</label>
              <input
                type="number"
                min={0}
                value={editOutstationCharge}
                onChange={(e) => setEditOutstationCharge(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-[#F3E5C8] bg-[#FCF3E1]/50 rounded-xl text-[#1E2522] font-bold tabular-nums"
              />
            </div>
          )}

          <div>
            <label className="block font-bold text-[#4B524E] mb-1">Site Address</label>
            <input
              type="text"
              value={editSiteAddress}
              onChange={(e) => setEditSiteAddress(e.target.value)}
              placeholder="Street, area or landmark..."
              className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Execution Status</label>
              <select
                value={editProjectStatus}
                onChange={(e) => setEditProjectStatus(e.target.value as ProjectExecutionStatus)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-bold"
              >
                <option value="In Progress">In Progress</option>
                <option value="Pending">Pending</option>
                <option value="Upcoming">Upcoming</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Workflow Stage</label>
              <select
                value={editProjectStage}
                onChange={(e) => setEditProjectStage(e.target.value as ProjectStage)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-bold"
              >
                <option value="advance_planning">Advance & Mobilization Planning</option>
                <option value="daily_operations">Daily Site Operations</option>
                <option value="extra_work">Extra Work & Part Payments</option>
                <option value="settlement">Completion & Settlement</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Assigned Site Supervisor</label>
              <input
                type="text"
                value={editSupervisorName}
                onChange={(e) => setEditSupervisorName(e.target.value)}
                placeholder="e.g. Karthik Raja"
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Total Contract Budget ({currency})</label>
              <input
                type="number"
                min={0}
                value={editProjectBudget}
                onChange={(e) => setEditProjectBudget(Number(e.target.value))}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-bold tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#4B524E] mb-1">Scope / Site Notes</label>
            <textarea
              rows={2}
              value={editProjectNotes}
              onChange={(e) => setEditProjectNotes(e.target.value)}
              className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => setEditingProject(null)}
              className="px-4 py-2 font-bold text-[#4B524E] hover:bg-[#F7F3EC] rounded-full cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold bg-black hover:bg-[#1E1E1E] text-white rounded-full cursor-pointer"
            >
              Save Project Changes
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* ========================================================================= */}
      {/* MODAL: DELETE PROJECT CONFIRMATION                                        */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(deleteConfirmProject)}
        onClose={() => setDeleteConfirmProject(null)}
        title="Delete Project Record"
        subtitle="This permanently removes the project and its associated site logs"
        icon={<Trash2 className="w-5 h-5 text-[#7D263A]" />}
        defaultMode="popup"
        popupWidth="max-w-md"
      >
        <div className="p-5 space-y-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#FAE8EC] border border-[#F2D1D9] text-[#5B1828]">
            Are you sure you want to permanently delete{' '}
            <strong>
              {deleteConfirmProject?.convertedProjectId || deleteConfirmProject?.code} · {deleteConfirmProject?.title}
            </strong>
            ?
          </div>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => setDeleteConfirmProject(null)}
              className="px-4 py-2 font-bold text-[#4B524E] hover:bg-[#F7F3EC] rounded-full cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleteConfirmProject) {
                  deleteProject(deleteConfirmProject.id);
                }
                setDeleteConfirmProject(null);
              }}
              className="px-5 py-2 font-bold bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded-full cursor-pointer"
            >
              Delete Project
            </button>
          </div>
        </div>
      </AdaptiveModalShell>
    </div>
  );
};
