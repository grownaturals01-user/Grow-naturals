import React, { useState, useMemo } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { PnlExportService } from '../../utils/pnlExportService';
import { PnLExportModal } from '../modals/PnLExportModal';
import { ProjectSummaryPdfModal } from '../modals/ProjectSummaryPdfModal';
import { ProjectCostBreakdownDrawer } from '../modals/ProjectCostBreakdownDrawer';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { DateRangePicker, DateRange } from '../common/DateRangePicker';
import { LandscapingProject } from '../../types/landscaping';
import {
  ArrowLeft,
  Download,
  ChevronRight,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Filter,
  Search,
  FileSpreadsheet,
  FileText,
  Printer,
  X,
  ExternalLink,
  Eye,
  Check,
  BarChart3,
  Coins,
  ArrowUpRight,
  Landmark,
  Wallet,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';

type ViewMode = 'cards' | 'table';
type MarginChartType = 'line' | 'bar';
type FilterFilterMode = 'all' | 'warning' | 'overbudget' | 'healthy' | 'profitable';

export const PnLAnalyticsView: React.FC = () => {
  const { projects, setCurrentView, selectProject, currency } = useProjects();
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportProjectId, setExportProjectId] = useState<string | undefined>(projects[0]?.id);
  const [filterMode, setFilterMode] = useState<FilterFilterMode>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [marginChartType, setMarginChartType] = useState<MarginChartType>('line');
  const [inspectingProject, setInspectingProject] = useState<LandscapingProject | null>(null);
  const [costDrawerProjectId, setCostDrawerProjectId] = useState<string | null>(null);
  const [showSummaryPdfModal, setShowSummaryPdfModal] = useState(false);
  const [summaryPdfProject, setSummaryPdfProject] = useState<LandscapingProject | null>(null);
  const [exportSuccessMessage, setExportSuccessMessage] = useState<string | null>(null);

  const costDrawerProject = useMemo(
    () => projects.find(p => p.id === costDrawerProjectId) || null,
    [projects, costDrawerProjectId]
  );

  // Date Range state for filtering projects by start/estimated dates
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: '',
    endDate: '',
  });

  // Available min/max dates across projects
  const { datasetMinDate, datasetMaxDate } = useMemo(() => {
    if (projects.length === 0) return { datasetMinDate: undefined, datasetMaxDate: undefined };
    const dates: string[] = [];
    projects.forEach(p => {
      if (p.step1Enquiry?.enquiryDate) dates.push(p.step1Enquiry.enquiryDate);
      if (p.step4Planning?.milestones?.[0]?.startDate) dates.push(p.step4Planning.milestones[0].startDate);
      if (p.step4Planning?.advancePaymentDate) dates.push(p.step4Planning.advancePaymentDate);
      const lastMilestone = p.step4Planning?.milestones?.[p.step4Planning.milestones.length - 1];
      if (lastMilestone?.targetEndDate) dates.push(lastMilestone.targetEndDate);
      if (p.step7Settlement?.completionDate) dates.push(p.step7Settlement.completionDate);
    });
    if (dates.length === 0) return { datasetMinDate: undefined, datasetMaxDate: undefined };
    dates.sort();
    return {
      datasetMinDate: dates[0],
      datasetMaxDate: dates[dates.length - 1],
    };
  }, [projects]);

  // Project Analytics Computation
  const projectAnalytics = useMemo(() => {
    return projects.map(p => {
      const fin = calculateProjectFinancials(p);
      const budgetAllocated = fin.totalContractValue;
      const expensesIncurred = fin.totalExpenses;
      const burnPercent = budgetAllocated > 0 ? (expensesIncurred / budgetAllocated) * 100 : 0;
      const roundedBurn = Math.round(burnPercent * 10) / 10;
      const isOverBudget = roundedBurn >= 100;
      const isWarning = roundedBurn >= 80;
      const budgetRemaining = Math.max(0, budgetAllocated - expensesIncurred);
      const budgetOverrun = isOverBudget ? expensesIncurred - budgetAllocated : 0;

      return {
        project: p,
        fin,
        budgetAllocated,
        expensesIncurred,
        burnPercent: roundedBurn,
        isOverBudget,
        isWarning,
        budgetRemaining,
        budgetOverrun,
      };
    });
  }, [projects]);

  // Overall Aggregate Financials
  const portfolioTotals = useMemo(() => {
    let totalContractPortfolio = 0;
    let totalCollections = 0;
    let totalLabourCost = 0;
    let totalMaterialsCost = 0;
    let totalDailySiteExpenses = 0;
    let totalExpenses = 0;
    let totalProfit = 0;
    let totalOutstanding = 0;

    projectAnalytics.forEach(({ fin }) => {
      totalContractPortfolio += fin.totalContractValue;
      totalCollections += fin.totalCollected;
      totalLabourCost += fin.expenseBreakdown.totalLabourCost;
      totalMaterialsCost += fin.expenseBreakdown.materialsUsedTotal;
      totalDailySiteExpenses += fin.expenseBreakdown.totalDailySiteExpenses + fin.expenseBreakdown.supervisorSalaryTotal;
      totalExpenses += fin.totalExpenses;
      totalProfit += fin.realizedProfit;
      totalOutstanding += fin.outstandingReceivable;
    });

    const overallMargin = totalCollections > 0 ? (totalProfit / totalCollections) * 100 : 0;
    const portfolioBurn = totalContractPortfolio > 0 ? Math.round((totalExpenses / totalContractPortfolio) * 100) : 0;

    return {
      totalContractPortfolio,
      totalCollections,
      totalLabourCost,
      totalMaterialsCost,
      totalDailySiteExpenses,
      totalExpenses,
      totalProfit,
      totalOutstanding,
      overallMargin: Math.round(overallMargin * 10) / 10,
      portfolioBurn,
    };
  }, [projectAnalytics]);

  // Filtered Analytics based on search, filterMode, and dateRange
  const filteredAnalytics = useMemo(() => {
    const inRange = (dateStr?: string) => {
      if (!dateStr) return false;
      const normalized = dateStr.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return false;
      if (dateRange.startDate && normalized < dateRange.startDate) return false;
      if (dateRange.endDate && normalized > dateRange.endDate) return false;
      return true;
    };

    const hasDateFilter = Boolean(dateRange.startDate || dateRange.endDate);

    return projectAnalytics.filter(item => {
      const p = item.project;
      const query = searchTerm.toLowerCase().trim();

      // Search Query
      if (query) {
        const matches =
          p.title.toLowerCase().includes(query) ||
          p.code.toLowerCase().includes(query) ||
          p.step1Enquiry?.clientName.toLowerCase().includes(query) ||
          (p.step1Enquiry?.city || '').toLowerCase().includes(query) ||
          (p.step4Planning?.paymentMode || '').toLowerCase().includes(query);

        if (!matches) return false;
      }

      // Filter Mode
      if (filterMode === 'warning' && !item.isWarning) return false;
      if (filterMode === 'overbudget' && !item.isOverBudget) return false;
      if (filterMode === 'healthy' && item.isWarning) return false;
      if (filterMode === 'profitable' && item.fin.realizedProfit <= 0) return false;

      // Date Range Filtering: matches any ledger payment, daily log, milestone start, or enquiry date in range
      if (hasDateFilter) {
        const candidateDates: Array<string | undefined> = [
          p.step4Planning?.advancePaymentDate,
          p.step4Planning?.milestones?.[0]?.startDate,
          p.step1Enquiry?.enquiryDate,
          p.step2SiteVisit?.visitDate,
          p.step7Settlement?.settlementPaymentDate,
          p.step7Settlement?.completionDate,
          ...(p.step6ExtraWork?.partPayments || []).map(pp => pp.date),
          ...(p.step5DailyOperations || []).map(log => log.date),
          ...(p.step6ExtraWork?.extraWorks || []).map(ew => ew.approvedDate || ew.requestedDate),
        ];
        const anyMatch = candidateDates.some(dt => inRange(dt));
        if (!anyMatch) return false;
      }

      return true;
    });
  }, [projectAnalytics, searchTerm, filterMode, dateRange]);

  const warningProjects = useMemo(() => projectAnalytics.filter(pa => pa.isWarning), [projectAnalytics]);
  const overBudgetProjects = useMemo(() => projectAnalytics.filter(pa => pa.isOverBudget), [projectAnalytics]);
  const healthyProjects = useMemo(() => projectAnalytics.filter(pa => !pa.isWarning), [projectAnalytics]);

  const isDateRangeActive = Boolean(dateRange.startDate || dateRange.endDate);

  // Top-Level KPI Summary Calculations for Currently Selected Date Range
  const dateRangeFinancials = useMemo(() => {
    let rangeRevenue = 0;
    let rangeExpenses = 0;
    let rangeLabourCost = 0;
    let rangeMaterialsCost = 0;
    let rangeSiteOpsCost = 0;
    let totalContractValueInRange = 0;
    let matchingProjectsCount = 0;

    filteredAnalytics.forEach(({ project, fin }) => {
      let projectHadActivity = false;

      // 1. REVENUE (Collections / Cash Inflow in date range)
      if (!isDateRangeActive) {
        // If no date range filter is active, aggregate total collected across filtered projects
        rangeRevenue += fin.totalCollected;
        projectHadActivity = true;
      } else {
        // Advance payment
        const advAmount = Number(project.step4Planning?.advanceReceivedAmount) || 0;
        const advDate = project.step4Planning?.advancePaymentDate || project.step4Planning?.milestones?.[0]?.startDate || project.step1Enquiry?.enquiryDate;
        if (advAmount > 0) {
          const inRange = (!dateRange.startDate || (advDate && advDate >= dateRange.startDate)) &&
                          (!dateRange.endDate || (advDate && advDate <= dateRange.endDate));
          if (inRange) {
            rangeRevenue += advAmount;
            projectHadActivity = true;
          }
        }

        // Part payments
        (project.step6ExtraWork?.partPayments || []).forEach(pp => {
          const amt = Number(pp.amount) || 0;
          const inRange = (!dateRange.startDate || (pp.date && pp.date >= dateRange.startDate)) &&
                          (!dateRange.endDate || (pp.date && pp.date <= dateRange.endDate));
          if (inRange) {
            rangeRevenue += amt;
            projectHadActivity = true;
          }
        });

        // Final settlement payment
        const settlementAmt = Number(project.step7Settlement?.finalSettlementPaymentReceived) || 0;
        const settlementDate = project.step7Settlement?.settlementPaymentDate;
        if (settlementAmt > 0) {
          const inRange = (!dateRange.startDate || (settlementDate && settlementDate >= dateRange.startDate)) &&
                          (!dateRange.endDate || (settlementDate && settlementDate <= dateRange.endDate));
          if (inRange) {
            rangeRevenue += settlementAmt;
            projectHadActivity = true;
          }
        }
      }

      // 2. EXPENSES (Direct site expenses in date range)
      if (!isDateRangeActive) {
        // If no date range filter, use total expenses for the project
        rangeExpenses += fin.totalExpenses;
        rangeLabourCost += fin.expenseBreakdown.totalLabourCost;
        rangeMaterialsCost += fin.expenseBreakdown.materialsUsedTotal;
        rangeSiteOpsCost += (fin.expenseBreakdown.totalDailySiteExpenses + fin.expenseBreakdown.supervisorSalaryTotal);
      } else {
        // When date range is selected, sum daily operation logs strictly within [startDate, endDate]
        (project.step5DailyOperations || []).forEach(log => {
          const inRange = (!dateRange.startDate || (log.date && log.date >= dateRange.startDate)) &&
                          (!dateRange.endDate || (log.date && log.date <= dateRange.endDate));
          if (inRange) {
            projectHadActivity = true;
            const skilled = (log.workers?.skilledWorkersCount || 0) * (log.workers?.skilledDailyWageRate || 0);
            const unskilled = (log.workers?.unskilledWorkersCount || 0) * (log.workers?.unskilledDailyWageRate || 0);
            const contract = Number(log.workers?.contractLabourAmount) || 0;
            const labor = skilled + unskilled + contract;

            const supervisor = Number(log.supervisorSalaryAllocation) || 0;
            const expenses = (log.expenses || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
            const materials = (log.materialsUsed || []).reduce((sum, m) => sum + (Number(m.approxValue) || 0), 0);

            const logTotal = labor + supervisor + expenses + materials;
            rangeExpenses += logTotal;
            rangeLabourCost += labor;
            rangeMaterialsCost += materials;
            rangeSiteOpsCost += (supervisor + expenses);
          }
        });
      }

      if (!isDateRangeActive || projectHadActivity) {
        totalContractValueInRange += fin.totalContractValue;
        matchingProjectsCount++;
      }
    });

    const netProfit = rangeRevenue - rangeExpenses;
    const marginPercent = rangeRevenue > 0 ? (netProfit / rangeRevenue) * 100 : 0;
    const roundedMargin = Math.round(marginPercent * 10) / 10;
    const expenseRatio = rangeRevenue > 0 ? Math.round((rangeExpenses / rangeRevenue) * 100) : 0;

    return {
      revenue: rangeRevenue,
      expenses: rangeExpenses,
      netProfit,
      marginPercent: roundedMargin,
      expenseRatio,
      labourCost: rangeLabourCost,
      materialsCost: rangeMaterialsCost,
      siteOpsCost: rangeSiteOpsCost,
      contractValue: totalContractValueInRange,
      matchingProjectsCount,
      isDateRangeActive,
    };
  }, [filteredAnalytics, dateRange, isDateRangeActive]);

  // Profit Margin Trend (defaults to last 6 months; adapts to selected months, quarters, or custom date range)
  const marginTrend = useMemo(() => {
    const today = new Date();
    const refYear = today.getFullYear() >= 2026 ? today.getFullYear() : 2026;
    const refMonthIdx = today.getFullYear() >= 2026 ? today.getMonth() : 10;
    const currentMonthKey = `${refYear}-${String(refMonthIdx + 1).padStart(2, '0')}`;

    type TrendBucket = {
      key: string;
      label: string;
      fullLabel: string;
      collected: number;
      expenses: number;
      profit: number;
      marginPercent: number;
      activeProjects: number;
      hasActivity: boolean;
    };

    const normalizeDate = (dateStr?: string) => {
      if (!dateStr || typeof dateStr !== 'string') return '';
      const match = dateStr.match(/^(\d{4}-\d{2}-\d{2})/);
      return match ? match[1] : '';
    };

    const isWithinActiveRange = (ymd: string) => {
      if (!ymd) return false;
      if (dateRange.startDate && ymd < dateRange.startDate) return false;
      if (dateRange.endDate && ymd > dateRange.endDate) return false;
      return true;
    };

    const buildTrailingSixMonths = (anchorYear: number, anchorMonthIndex: number): TrendBucket[] => {
      const list: TrendBucket[] = [];
      for (let offset = 5; offset >= 0; offset--) {
        const d = new Date(anchorYear, anchorMonthIndex - offset, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const shortMonth = d.toLocaleDateString('en-US', { month: 'short' });
        const shortYear = String(d.getFullYear()).slice(-2);
        const fullLabel = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        list.push({
          key,
          label: `${shortMonth} '${shortYear}`,
          fullLabel,
          collected: 0,
          expenses: 0,
          profit: 0,
          marginPercent: 0,
          activeProjects: 0,
          hasActivity: false,
        });
      }
      return list;
    };

    const buildMonthRange = (startYmd: string, endYmd: string): TrendBucket[] => {
      const [sy, sm] = startYmd.split('-').map(Number);
      const [ey, em] = endYmd.split('-').map(Number);
      const list: TrendBucket[] = [];
      let cur = new Date(sy, sm - 1, 1);
      const last = new Date(ey, em - 1, 1);
      let guard = 0;
      while (cur <= last && guard < 18) {
        const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`;
        const shortMonth = cur.toLocaleDateString('en-US', { month: 'short' });
        const shortYear = String(cur.getFullYear()).slice(-2);
        const fullLabel = cur.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        list.push({
          key,
          label: `${shortMonth} '${shortYear}`,
          fullLabel,
          collected: 0,
          expenses: 0,
          profit: 0,
          marginPercent: 0,
          activeProjects: 0,
          hasActivity: false,
        });
        cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
        guard++;
      }
      return list;
    };

    // Determine single-month weekly mode vs multi-month mode
    const effectiveStart = dateRange.startDate || datasetMinDate || '';
    const effectiveEnd = dateRange.endDate || datasetMaxDate || '';
    const isSingleMonthSelection =
      isDateRangeActive &&
      Boolean(effectiveStart && effectiveEnd) &&
      effectiveStart.slice(0, 7) === effectiveEnd.slice(0, 7);

    const buildWeeklyMonthBuckets = (monthKey: string): TrendBucket[] => {
      const [yr, mo] = monthKey.split('-').map(Number);
      const monthName = new Date(yr, mo - 1, 1).toLocaleDateString('en-US', { month: 'short' });
      const lastDay = new Date(yr, mo, 0).getDate();
      const ranges = [
        { key: 'W1', label: 'Wk 1', fullLabel: `${monthName} 1–7, ${yr}` },
        { key: 'W2', label: 'Wk 2', fullLabel: `${monthName} 8–14, ${yr}` },
        { key: 'W3', label: 'Wk 3', fullLabel: `${monthName} 15–21, ${yr}` },
        { key: 'W4', label: 'Wk 4', fullLabel: `${monthName} 22–${lastDay}, ${yr}` },
      ];
      return ranges.map(r => ({
        ...r,
        collected: 0,
        expenses: 0,
        profit: 0,
        marginPercent: 0,
        activeProjects: 0,
        hasActivity: false,
      }));
    };

    const getBucketKeyForDate = (ymd: string) => {
      if (!ymd) return '';
      if (isSingleMonthSelection) {
        const day = Number(ymd.slice(8, 10));
        if (day <= 7) return 'W1';
        if (day <= 14) return 'W2';
        if (day <= 21) return 'W3';
        return 'W4';
      }
      return ymd.slice(0, 7);
    };

    const populateBuckets = (buckets: TrendBucket[]) => {
      const bucketMap = new Map(buckets.map(b => [b.key, b]));
      const activePerBucket = new Map<string, Set<string>>();
      buckets.forEach(b => activePerBucket.set(b.key, new Set<string>()));

      filteredAnalytics.forEach(({ project }) => {
        // 1. Cash Inflows
        const advAmount = Number(project.step4Planning?.advanceReceivedAmount) || 0;
        const advYmd = normalizeDate(
          project.step4Planning?.advancePaymentDate ||
            project.step4Planning?.milestones?.[0]?.startDate ||
            project.step1Enquiry?.enquiryDate
        );
        if (advAmount > 0 && isWithinActiveRange(advYmd)) {
          const bk = getBucketKeyForDate(advYmd);
          if (bucketMap.has(bk)) {
            bucketMap.get(bk)!.collected += advAmount;
            activePerBucket.get(bk)!.add(project.id);
          }
        }

        (project.step6ExtraWork?.partPayments || []).forEach(pp => {
          const amt = Number(pp.amount) || 0;
          const ymd = normalizeDate(pp.date);
          if (amt > 0 && isWithinActiveRange(ymd)) {
            const bk = getBucketKeyForDate(ymd);
            if (bucketMap.has(bk)) {
              bucketMap.get(bk)!.collected += amt;
              activePerBucket.get(bk)!.add(project.id);
            }
          }
        });

        const settlementAmt = Number(project.step7Settlement?.finalSettlementPaymentReceived) || 0;
        const settlementYmd = normalizeDate(
          project.step7Settlement?.settlementPaymentDate || project.step7Settlement?.completionDate
        );
        if (settlementAmt > 0 && isWithinActiveRange(settlementYmd)) {
          const bk = getBucketKeyForDate(settlementYmd);
          if (bucketMap.has(bk)) {
            bucketMap.get(bk)!.collected += settlementAmt;
            activePerBucket.get(bk)!.add(project.id);
          }
        }

        // 2. Site Expenses
        (project.step5DailyOperations || []).forEach(log => {
          const ymd = normalizeDate(log.date);
          if (!isWithinActiveRange(ymd)) return;
          const bk = getBucketKeyForDate(ymd);
          if (!bucketMap.has(bk)) return;

          const skilled = (log.workers?.skilledWorkersCount || 0) * (log.workers?.skilledDailyWageRate || 0);
          const unskilled = (log.workers?.unskilledWorkersCount || 0) * (log.workers?.unskilledDailyWageRate || 0);
          const contract = Number(log.workers?.contractLabourAmount) || 0;
          const labor = skilled + unskilled + contract;
          const supervisor = Number(log.supervisorSalaryAllocation) || 0;
          const expenses = (log.expenses || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
          const materials = (log.materialsUsed || []).reduce((sum, mat) => sum + (Number(mat.approxValue) || 0), 0);
          const logTotal = labor + supervisor + expenses + materials;

          if (logTotal > 0) {
            bucketMap.get(bk)!.expenses += logTotal;
            activePerBucket.get(bk)!.add(project.id);
          }
        });

        const distCharge = project.step2SiteVisit?.isFreeVisit
          ? 0
          : Number(project.step2SiteVisit?.distanceChargeTotal) || 0;
        const visitYmd = normalizeDate(project.step2SiteVisit?.visitDate);
        if (distCharge > 0 && isWithinActiveRange(visitYmd)) {
          const bk = getBucketKeyForDate(visitYmd);
          if (bucketMap.has(bk)) {
            bucketMap.get(bk)!.expenses += distCharge;
            activePerBucket.get(bk)!.add(project.id);
          }
        }

        (project.step6ExtraWork?.extraWorks || [])
          .filter(ew => ew.status === 'Client Approved' || ew.status === 'In Progress' || ew.status === 'Completed')
          .forEach(ew => {
            const cost = Number(ew.estimatedInternalCost) || 0;
            const ymd = normalizeDate(ew.approvedDate || ew.requestedDate);
            if (cost > 0 && isWithinActiveRange(ymd)) {
              const bk = getBucketKeyForDate(ymd);
              if (bucketMap.has(bk)) {
                bucketMap.get(bk)!.expenses += cost;
                activePerBucket.get(bk)!.add(project.id);
              }
            }
          });
      });

      buckets.forEach(b => {
        b.profit = b.collected - b.expenses;
        b.hasActivity = b.collected > 0 || b.expenses > 0;
        b.activeProjects = activePerBucket.get(b.key)?.size || 0;
        b.marginPercent =
          b.collected > 0 ? Math.round(((b.collected - b.expenses) / b.collected) * 1000) / 10 : 0;
      });

      return buckets;
    };

    let buckets: TrendBucket[];
    let chartTitle = '6-Month Profit Margin Trend';
    let rangeLabel = '';

    if (isSingleMonthSelection) {
      const monthKey = effectiveStart.slice(0, 7);
      const [yr, mo] = monthKey.split('-').map(Number);
      const monthTitle = new Date(yr, mo - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      buckets = populateBuckets(buildWeeklyMonthBuckets(monthKey));
      chartTitle = 'Weekly Profit Margin Trend';
      rangeLabel = monthTitle;
    } else if (isDateRangeActive && effectiveStart && effectiveEnd) {
      buckets = populateBuckets(buildMonthRange(effectiveStart, effectiveEnd));
      chartTitle = 'Profit Margin Trend';
      rangeLabel =
        buckets.length >= 2
          ? `${buckets[0].fullLabel} – ${buckets[buckets.length - 1].fullLabel}`
          : buckets[0]?.fullLabel || '';
    } else {
      buckets = populateBuckets(buildTrailingSixMonths(refYear, refMonthIdx));
      if (!buckets.some(b => b.hasActivity) && filteredAnalytics.length > 0) {
        const activityMonths: string[] = [];
        filteredAnalytics.forEach(({ project }) => {
          const candidates = [
            project.step4Planning?.advancePaymentDate,
            project.step7Settlement?.settlementPaymentDate,
            project.step7Settlement?.completionDate,
            ...(project.step6ExtraWork?.partPayments || []).map(pp => pp.date),
            ...(project.step5DailyOperations || []).map(log => log.date),
            project.step1Enquiry?.enquiryDate,
          ];
          candidates.forEach(dt => {
            const ymd = normalizeDate(dt);
            const m = ymd.slice(0, 7);
            if (m && m <= currentMonthKey) activityMonths.push(m);
          });
        });
        if (activityMonths.length > 0) {
          activityMonths.sort();
          const latest = activityMonths[activityMonths.length - 1];
          const [yr, mo] = latest.split('-').map(Number);
          if (yr && mo) {
            buckets = populateBuckets(buildTrailingSixMonths(yr, mo - 1));
          }
        }
      }
      rangeLabel = buckets.length >= 2 ? `${buckets[0].fullLabel} – ${buckets[buckets.length - 1].fullLabel}` : '';
    }

    const activeBuckets = buckets.filter(b => b.collected > 0);
    const avgMargin =
      activeBuckets.length > 0
        ? Math.round((activeBuckets.reduce((sum, b) => sum + b.marginPercent, 0) / activeBuckets.length) * 10) / 10
        : 0;
    const latestActive = [...buckets].reverse().find(b => b.hasActivity) || buckets[buckets.length - 1];

    return {
      points: buckets,
      avgMargin,
      latestMargin: latestActive?.marginPercent ?? 0,
      chartTitle,
      rangeLabel,
    };
  }, [filteredAnalytics, dateRange, isDateRangeActive, datasetMinDate, datasetMaxDate]);

  // Quick period helpers for Date Range Filter Bar above the P&L Matrix
  const activePeriodYear = useMemo(() => {
    if (dateRange.startDate) {
      const y = Number(dateRange.startDate.slice(0, 4));
      if (!isNaN(y) && y > 2000) return y;
    }
    const now = new Date();
    return now.getFullYear() >= 2026 ? now.getFullYear() : 2026;
  }, [dateRange.startDate]);

  const formatYMD = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const selectQuarterRange = (quarter: 1 | 2 | 3 | 4) => {
    const startMonth = (quarter - 1) * 3;
    const start = formatYMD(new Date(activePeriodYear, startMonth, 1));
    const end = formatYMD(new Date(activePeriodYear, startMonth + 3, 0));
    if (dateRange.startDate === start && dateRange.endDate === end) {
      setDateRange({ startDate: '', endDate: '' });
    } else {
      setDateRange({ startDate: start, endDate: end });
    }
  };

  const selectMonthRange = (monthIndex: number) => {
    if (monthIndex < 0) {
      setDateRange({ startDate: '', endDate: '' });
      return;
    }
    const start = formatYMD(new Date(activePeriodYear, monthIndex, 1));
    const end = formatYMD(new Date(activePeriodYear, monthIndex + 1, 0));
    setDateRange({ startDate: start, endDate: end });
  };

  const selectLastSixMonths = () => {
    const now = new Date();
    const refY = now.getFullYear() >= 2026 ? now.getFullYear() : 2026;
    const refM = now.getFullYear() >= 2026 ? now.getMonth() : 10;
    const start = formatYMD(new Date(refY, refM - 5, 1));
    const end = formatYMD(new Date(refY, refM + 1, 0));
    setDateRange({ startDate: start, endDate: end });
  };

  const selectedMonthValue = useMemo(() => {
    if (!dateRange.startDate || !dateRange.endDate) return '';
    if (dateRange.startDate.slice(0, 7) !== dateRange.endDate.slice(0, 7)) return '';
    const [yr, mo] = dateRange.startDate.split('-').map(Number);
    const expectedStart = formatYMD(new Date(yr, mo - 1, 1));
    const expectedEnd = formatYMD(new Date(yr, mo, 0));
    if (dateRange.startDate === expectedStart && dateRange.endDate === expectedEnd) {
      return String(mo - 1);
    }
    return '';
  }, [dateRange.startDate, dateRange.endDate]);

  const activeQuarterNumber = useMemo(() => {
    if (!dateRange.startDate || !dateRange.endDate) return null;
    for (const q of [1, 2, 3, 4] as const) {
      const sm = (q - 1) * 3;
      if (
        dateRange.startDate === formatYMD(new Date(activePeriodYear, sm, 1)) &&
        dateRange.endDate === formatYMD(new Date(activePeriodYear, sm + 3, 0))
      ) {
        return q;
      }
    }
    return null;
  }, [dateRange.startDate, dateRange.endDate, activePeriodYear]);

  const isLastSixMonthsActive = useMemo(() => {
    const now = new Date();
    const refY = now.getFullYear() >= 2026 ? now.getFullYear() : 2026;
    const refM = now.getFullYear() >= 2026 ? now.getMonth() : 10;
    const start = formatYMD(new Date(refY, refM - 5, 1));
    const end = formatYMD(new Date(refY, refM + 1, 0));
    return dateRange.startDate === start && dateRange.endDate === end;
  }, [dateRange.startDate, dateRange.endDate]);

  // Export Complete Portfolio P&L to CSV
  const handleExportCsv = () => {
    if (filteredAnalytics.length === 0) return;

    const headers = [
      'Project Code',
      'Project Title',
      'Client Name',
      'Client Contact',
      'Site City / Address',
      'Contract Budget Value',
      'Cash Inflow (Collected)',
      'Outstanding Receivable',
      'Labour & Wages Cost',
      'Materials & Flora Cost',
      'Daily Site Ops & Food/Fuel/Supervisor',
      'Total Expenses Incurred',
      'Realized Net Profit',
      'Realized Net Margin %',
      'Budget Consumed %',
      'Budget Remaining Buffer',
      'Budget Overrun Amount',
      'Budget Health Status',
      'Contract Start Date',
      'Target Completion Date',
      'Export Timestamp',
    ];

    const escapeCsv = (str: any) => `"${String(str ?? '').replace(/"/g, '""')}"`;
    const exportTime = new Date().toISOString();

    const rows = filteredAnalytics.map(({ project, fin, budgetAllocated, expensesIncurred, burnPercent, isOverBudget, isWarning, budgetRemaining, budgetOverrun }) => {
      let statusLabel = 'Healthy (<80%)';
      if (isOverBudget) statusLabel = 'Over Budget (>=100%)';
      else if (isWarning) statusLabel = 'Warning (80-99.9%)';

      return [
        escapeCsv(project.code),
        escapeCsv(project.title),
        escapeCsv(project.step1Enquiry?.clientName || 'N/A'),
        escapeCsv(project.step1Enquiry?.phone || 'N/A'),
        escapeCsv(`${project.step1Enquiry?.city || ''} ${project.step1Enquiry?.siteAddress || ''}`.trim()),
        escapeCsv(budgetAllocated),
        escapeCsv(fin.totalCollected),
        escapeCsv(fin.outstandingReceivable),
        escapeCsv(fin.expenseBreakdown.totalLabourCost),
        escapeCsv(fin.expenseBreakdown.materialsUsedTotal),
        escapeCsv(fin.expenseBreakdown.totalDailySiteExpenses + fin.expenseBreakdown.supervisorSalaryTotal),
        escapeCsv(expensesIncurred),
        escapeCsv(fin.realizedProfit),
        escapeCsv(`${fin.realizedMarginPercent}%`),
        escapeCsv(`${burnPercent}%`),
        escapeCsv(budgetRemaining),
        escapeCsv(budgetOverrun),
        escapeCsv(statusLabel),
        escapeCsv(project.step4Planning?.milestones?.[0]?.startDate || project.step4Planning?.advancePaymentDate || 'N/A'),
        escapeCsv(project.step4Planning?.milestones?.[project.step4Planning.milestones.length - 1]?.targetEndDate || project.step7Settlement?.completionDate || 'N/A'),
        escapeCsv(exportTime),
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TerraFlow_Portfolio_PnL_Ledger_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    setExportSuccessMessage(`Downloaded complete P&L audit CSV with ${filteredAnalytics.length} contracted project accounts!`);
    setTimeout(() => setExportSuccessMessage(null), 4500);
  };

  return (
    <div className="w-full space-y-5">
      {/* Top Header */}
      <div className="bg-white border border-[#E7DEC9] rounded-[24px] p-5 sm:p-6 shadow-[0_2px_12px_rgba(34,31,24,0.03)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setCurrentView('dashboard')}
              className="text-xs text-[#5A4735] hover:text-[#1E1A16] inline-flex items-center gap-1.5 font-bold transition-colors bg-[#FCF9F3] hover:bg-[#F5EFE3] px-3 py-1.5 rounded-full border border-[#E7DEC9] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Projects Dashboard</span>
            </button>

            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1E1A16]">
                Portfolio Profit &amp; Loss (P&amp;L) Matrix
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8B6F52] font-medium mt-1">
                <span>{projects.length} Contracted Sites</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-bold text-[#0E7C47]">
                  {portfolioTotals.overallMargin}% Net Profit Margin
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {warningProjects.length > 0
                    ? `${warningProjects.length} exceeding 80% budget`
                    : 'All budgets within targets'}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
            <button
              type="button"
              onClick={() => {
                setExportProjectId(projects[0]?.id);
                setShowExportModal(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#2A241E] bg-[#FCF9F3] hover:bg-[#F5EFE3] border border-[#E4DBCE] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Open formatted P&L print & export manager"
            >
              <Download className="w-3.5 h-3.5 text-[#5A4735]" />
              <span>Detailed Report</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSummaryPdfProject(projects[0] || null);
                setShowSummaryPdfModal(true);
              }}
              disabled={projects.length === 0}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#2A241E] bg-[#FCF9F3] hover:bg-[#F5EFE3] border border-[#E4DBCE] rounded-full transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              title="Export project status & financial summary PDF"
            >
              <FileText className="w-3.5 h-3.5 text-[#5A4735]" />
              <span>Summary PDF</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#2A241E] bg-white hover:bg-[#FCF9F3] border border-[#E4DBCE] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Print portfolio P&L matrix"
            >
              <Printer className="w-3.5 h-3.5 text-[#5A4735]" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
              title="Download full project-by-project P&L and direct expenses spreadsheet (CSV)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#A7E3BF]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Export Success Notification Banner */}
      {exportSuccessMessage && (
        <div className="bg-[#D6F5E3] border border-[#A8E6C3] text-[#0E7C47] px-4 py-3 rounded-[20px] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Check className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold">{exportSuccessMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportSuccessMessage(null)}
            className="text-[#0E7C47] hover:text-[#08532F] p-1 rounded-full cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Date Range & Period Filter Bar Above P&L Matrix */}
      <div className="bg-[#FCF9F3] border border-[#E7DEC9] rounded-[24px] px-4 py-3 sm:px-5 flex flex-col xl:flex-row xl:items-center justify-between gap-3 shadow-[0_2px_10px_rgba(34,31,24,0.025)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <DateRangePicker
            dateRange={dateRange}
            onChange={setDateRange}
            minDate={datasetMinDate}
            maxDate={datasetMaxDate}
            totalMatchingCount={filteredAnalytics.length}
            variant="warm"
            defaultTab="months"
          />

          <div className="relative flex items-center px-1 min-h-[42px]">
            <select
              id="pnl-month-select"
              aria-label="Filter by month"
              value={selectedMonthValue}
              onChange={e => selectMonthRange(e.target.value === '' ? -1 : Number(e.target.value))}
              className={`appearance-none bg-transparent text-xs font-bold leading-tight focus:outline-none cursor-pointer ${
                selectedMonthValue !== '' ? 'text-[#0E7C47]' : 'text-[#5A4735] hover:text-[#1E1A16]'
              }`}
            >
              <option value="" className="text-[#1E1A16] bg-white">
                All Months ({activePeriodYear})
              </option>
              {[
                'January', 'February', 'March', 'April', 'May', 'June',
                'July', 'August', 'September', 'October', 'November', 'December',
              ].map((mName, idx) => (
                <option key={mName} value={String(idx)} className="text-[#1E1A16] bg-white">
                  {mName} {activePeriodYear}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start xl:self-auto">
          <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-full border border-[#E7DEC9] min-h-[42px] shadow-2xs">
            <button
              type="button"
              onClick={() => setDateRange({ startDate: '', endDate: '' })}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                !isDateRangeActive
                  ? 'bg-black text-white'
                  : 'text-[#5A4735] hover:bg-[#FCF9F3] hover:text-[#1E1A16]'
              }`}
            >
              All Time
            </button>

            <button
              type="button"
              onClick={selectLastSixMonths}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                isLastSixMonthsActive
                  ? 'bg-black text-white'
                  : 'text-[#5A4735] hover:bg-[#FCF9F3] hover:text-[#1E1A16]'
              }`}
            >
              Last 6M
            </button>

            <div className="h-4 w-px bg-[#EFE7DA] mx-0.5 hidden sm:block" aria-hidden="true" />

            {([1, 2, 3, 4] as const).map(q => (
              <button
                key={q}
                type="button"
                onClick={() => selectQuarterRange(q)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeQuarterNumber === q
                    ? 'bg-black text-white'
                    : 'text-[#5A4735] hover:bg-[#FCF9F3] hover:text-[#1E1A16]'
                }`}
              >
                Q{q} &apos;{String(activePeriodYear).slice(-2)}
              </button>
            ))}
          </div>

          {isDateRangeActive && (
            <button
              type="button"
              onClick={() => setDateRange({ startDate: '', endDate: '' })}
              className="px-3.5 py-2 min-h-[42px] text-xs font-bold text-[#A93226] hover:text-[#84231A] bg-white hover:bg-[#FADBD8]/40 border border-[#F2B8B2] rounded-full transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
              title="Reset date filter to all-time"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Unified Financial Summary Card (Matching 6-Card Soft Pastel KPI Design) */}
      <div className="bg-white border border-[#EAE5DC] rounded-[26px] overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        {/* Top White Ribbon */}
        <div className="px-5 py-4 bg-white border-b border-[#F1EDE5] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold text-[#1E2522]">
                Portfolio Financial Summary
              </h2>
              <span className="text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] px-2.5 py-0.5 rounded-full border border-[#D3E9DB]">
                {isDateRangeActive
                  ? `${dateRange.startDate || 'Earliest'} → ${dateRange.endDate || 'Latest'}`
                  : 'All-Time Ledger'}
              </span>
            </div>
            <p className="text-xs text-[#6B726E] mt-0.5">
              Contract budget, collections, site costs, and realized net profit across {dateRangeFinancials.matchingProjectsCount} sites
            </p>
          </div>

          <div className="text-xs font-semibold text-[#6B726E] tabular-nums shrink-0">
            Showing <strong className="text-[#1E2522]">{filteredAnalytics.length}</strong> of {projectAnalytics.length} sites
          </div>
        </div>

        {/* 6 Signature Soft Pastel Hero KPI Cards + Cost Breakdown Strip */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
            {/* Card 1: Butter Cream - Contract Pipeline */}
            <div
              onClick={() => setFilterMode('all')}
              className="group bg-[#FCF3E1] border border-[#F3E5C8] rounded-[20px] p-4 text-[#2A1E11] flex flex-col justify-between transition-all hover:bg-[#FAF0DA] hover:shadow-xs cursor-pointer"
              title="Show all contracted projects"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                  <Landmark className="w-4 h-4 text-[#6B4E1B]" strokeWidth={2} />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#7A6647] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#5E4A2C] block truncate">
                  Contract Pipeline
                </span>
                <div className="text-xl sm:text-[22px] font-extrabold text-[#1E1A14] tabular-nums tracking-tight leading-tight truncate">
                  {formatCurrency(dateRangeFinancials.contractValue, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#7A6647] truncate pt-0.5">
                  {dateRangeFinancials.matchingProjectsCount} contracted sites
                </div>
              </div>
            </div>

            {/* Card 2: Sky Blue - Cash Collected */}
            <div
              onClick={() => setCurrentView('dashboard')}
              className="group bg-[#E9F2FC] border border-[#D6E6F9] rounded-[20px] p-4 text-[#0F2942] flex flex-col justify-between transition-all hover:bg-[#E1EEFB] hover:shadow-xs cursor-pointer"
              title="View projects payment ledger"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4 text-[#1B4D7E]" strokeWidth={2} />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#46688A] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#2E5072] block truncate">
                  Cash Collected
                </span>
                <div className="text-xl sm:text-[22px] font-extrabold text-[#102438] tabular-nums tracking-tight leading-tight truncate">
                  {formatCurrency(dateRangeFinancials.revenue, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#46688A] truncate pt-0.5 tabular-nums">
                  Pending: {formatCurrency(portfolioTotals.totalOutstanding, currency)}
                </div>
              </div>
            </div>

            {/* Card 3: Soft Lavender - Pending Receivables */}
            <div
              onClick={() => setFilterMode(filterMode === 'healthy' ? 'all' : 'healthy')}
              className={`group bg-[#EFEBFB] border rounded-[20px] p-4 text-[#28184C] flex flex-col justify-between transition-all hover:bg-[#EAE4FA] hover:shadow-xs cursor-pointer ${
                filterMode === 'healthy' ? 'border-[#42307D] ring-1 ring-[#42307D]/20' : 'border-[#DFD8F7]'
              }`}
              title="Toggle healthy budget projects"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                  <Coins className="w-4 h-4 text-[#42307D]" strokeWidth={2} />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#6B5A96] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#4E3E78] block truncate">
                  Pending Receivables
                </span>
                <div className="text-xl sm:text-[22px] font-extrabold text-[#1E143B] tabular-nums tracking-tight leading-tight truncate">
                  {formatCurrency(portfolioTotals.totalOutstanding, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#6B5A96] truncate pt-0.5 tabular-nums">
                  {portfolioTotals.totalContractPortfolio > 0
                    ? `${Math.round((portfolioTotals.totalOutstanding / portfolioTotals.totalContractPortfolio) * 100)}% uncollected`
                    : '0% uncollected'}
                </div>
              </div>
            </div>

            {/* Card 4: Melon Peach - Total Expenses */}
            <div
              onClick={() => setCurrentView('expenses')}
              className="group bg-[#FCECE2] border border-[#F5D8C6] rounded-[20px] p-4 text-[#3D1D12] flex flex-col justify-between transition-all hover:bg-[#FAE5D8] hover:shadow-xs cursor-pointer"
              title="Open Expenses Flow ledger"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4 text-[#7A3B1E]" strokeWidth={2} />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#8A563E] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#6E3E28] block truncate">
                  Total Expenses
                </span>
                <div className="text-xl sm:text-[22px] font-extrabold text-[#2B150C] tabular-nums tracking-tight leading-tight truncate">
                  {formatCurrency(dateRangeFinancials.expenses, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#8A563E] truncate pt-0.5 tabular-nums">
                  {dateRangeFinancials.contractValue > 0
                    ? `${Math.round((dateRangeFinancials.expenses / dateRangeFinancials.contractValue) * 1000) / 10}% budget burn`
                    : '0% budget burn'}
                </div>
              </div>
            </div>

            {/* Card 5: Soft Mint - Realized Profit */}
            <div
              onClick={() => setFilterMode(filterMode === 'profitable' ? 'all' : 'profitable')}
              className={`group bg-[#E2F2E8] border rounded-[20px] p-4 text-[#164A31] flex flex-col justify-between transition-all hover:bg-[#D9EDE0] hover:shadow-xs cursor-pointer ${
                filterMode === 'profitable' ? 'border-[#164A31] ring-1 ring-[#164A31]/20' : 'border-[#CBE4D4]'
              }`}
              title="Filter profitable projects"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4 text-[#185437]" strokeWidth={2} />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#3B6E54] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#2A5C43] block truncate">
                  Realized Profit
                </span>
                <div
                  className={`text-xl sm:text-[22px] font-extrabold tabular-nums tracking-tight leading-tight truncate ${
                    dateRangeFinancials.netProfit >= 0 ? 'text-[#123825]' : 'text-[#991B1B]'
                  }`}
                >
                  {formatCurrency(dateRangeFinancials.netProfit, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#3B6E54] truncate pt-0.5 tabular-nums">
                  {dateRangeFinancials.marginPercent}% net margin
                </div>
              </div>
            </div>

            {/* Card 6: Soft Rose - Budget Watchlist */}
            <div
              onClick={() => setFilterMode(filterMode === 'warning' ? 'all' : 'warning')}
              className={`group bg-[#FAE8EC] border rounded-[20px] p-4 text-[#3F1221] flex flex-col justify-between transition-all hover:bg-[#F7DFE5] hover:shadow-xs cursor-pointer ${
                filterMode === 'warning' ? 'border-[#7D263A] ring-1 ring-[#7D263A]/20' : 'border-[#F2D1D9]'
              }`}
              title="Filter projects exceeding 80% budget burn"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4 text-[#7D263A]" strokeWidth={2} />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#874354] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold text-[#6E2D3D] block truncate">
                  Budget Watchlist
                </span>
                <div className="text-xl sm:text-[22px] font-extrabold text-[#2B0D15] tabular-nums tracking-tight leading-tight truncate">
                  {warningProjects.length}
                </div>
                <div className="text-[11px] font-medium text-[#874354] truncate pt-0.5 tabular-nums">
                  {overBudgetProjects.length} over budget · {healthyProjects.length} healthy
                </div>
              </div>
            </div>
          </div>

          {/* Budget Burn Meter + 6-Month Profit Margin Trend Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            <div className="lg:col-span-5 bg-[#FAF8F4] p-3.5 sm:p-4 rounded-[18px] border border-[#EAE5DC] flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#6E563F] flex items-center gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5 text-[#8B6F52]" />
                    <span>Portfolio Budget Consumed</span>
                  </span>
                  <span className="font-extrabold tabular-nums text-[#0E7C47]">
                    {portfolioTotals.portfolioBurn}%
                  </span>
                </div>
                <div className="w-full bg-[#EFE7DB] rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-[#58CBA3] via-[#83CED2] to-[#CFA6EB]"
                    style={{ width: `${Math.min(100, portfolioTotals.portfolioBurn > 0 ? Math.max(4, portfolioTotals.portfolioBurn) : 0)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#7A634C]">
                  <span>
                    Allocated: <strong className="text-[#1E1A16] tabular-nums">{formatCurrency(portfolioTotals.totalContractPortfolio, currency)}</strong>
                  </span>
                  <span>
                    Spent: <strong className="text-[#1E1A16] tabular-nums">{formatCurrency(portfolioTotals.totalExpenses, currency)}</strong>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] flex-wrap pt-2 border-t border-[#F4EDE1]">
                <span className="px-2.5 py-0.5 rounded-full bg-[#F7D7DF] text-[#7D2239] font-bold tabular-nums">
                  Wages: {formatCurrency(dateRangeFinancials.labourCost, currency)}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#E4D4F4] text-[#4C247A] font-bold tabular-nums">
                  Materials: {formatCurrency(dateRangeFinancials.materialsCost, currency)}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F4E3BF] text-[#6B4A14] font-bold tabular-nums">
                  Site Ops: {formatCurrency(dateRangeFinancials.siteOpsCost, currency)}
                </span>
              </div>
            </div>

            {/* Profit Margin Trend (Recharts) */}
            <div className="lg:col-span-7 bg-[#FAF8F4] p-3.5 sm:p-4 rounded-[18px] border border-[#EAE5DC] flex flex-col justify-between gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-[#6E563F]">
                      {marginTrend.chartTitle}
                    </h3>
                    <span className="text-[11px] font-medium text-[#8B6F52]">
                      {marginTrend.rangeLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8B6F52] tabular-nums mt-0.5">
                    Avg active margin:{' '}
                    <strong className={marginTrend.avgMargin >= 0 ? 'text-[#0E7C47]' : 'text-[#C0281B]'}>
                      {marginTrend.avgMargin}%
                    </strong>
                    <span className="mx-1.5 text-[#D9CEBC]">·</span>
                    Latest:{' '}
                    <strong className={marginTrend.latestMargin >= 0 ? 'text-[#0E7C47]' : 'text-[#C0281B]'}>
                      {marginTrend.latestMargin}%
                    </strong>
                  </p>
                </div>

                {/* Line / Bar Switcher */}
                <div className="flex items-center gap-1 bg-[#FCF9F3] p-0.5 rounded-full border border-[#E7DEC9] shrink-0">
                  <button
                    type="button"
                    onClick={() => setMarginChartType('line')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      marginChartType === 'line'
                        ? 'bg-black text-white'
                        : 'text-[#5A4735] hover:text-[#1E1A16]'
                    }`}
                  >
                    Line
                  </button>
                  <button
                    type="button"
                    onClick={() => setMarginChartType('bar')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      marginChartType === 'bar'
                        ? 'bg-black text-white'
                        : 'text-[#5A4735] hover:text-[#1E1A16]'
                    }`}
                  >
                    Bar
                  </button>
                </div>
              </div>

              <div className="h-[118px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  {marginChartType === 'line' ? (
                    <AreaChart data={marginTrend.points} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="pnlMarginFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0E7C47" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#0E7C47" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFE7DA" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: '#8B6F52', fontWeight: 600 }}
                        axisLine={{ stroke: '#EFE7DA' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#8B6F52', fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(val: number) => `${val}%`}
                      />
                      <ReferenceLine y={0} stroke="#D9CEBC" strokeDasharray="2 2" />
                      <Tooltip
                        cursor={{ stroke: '#D9CEBC', strokeWidth: 1 }}
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const pt = payload[0].payload;
                          return (
                            <div className="bg-white border border-[#E7DEC9] rounded-xl px-3 py-2 shadow-md text-xs space-y-1">
                              <div className="font-extrabold text-[#1E1A16] flex items-center justify-between gap-4">
                                <span>{pt.fullLabel}</span>
                                <span
                                  className={`tabular-nums ${
                                    pt.marginPercent >= 0 ? 'text-[#0E7C47]' : 'text-[#C0281B]'
                                  }`}
                                >
                                  {pt.marginPercent}%
                                </span>
                              </div>
                              {pt.hasActivity ? (
                                <div className="text-[11px] text-[#7A634C] space-y-0.5 tabular-nums">
                                  <div className="flex justify-between gap-4">
                                    <span>Collected:</span>
                                    <strong className="text-[#0B55A8]">{formatCurrency(pt.collected, currency)}</strong>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span>Expenses:</span>
                                    <strong className="text-[#1E1A16]">{formatCurrency(pt.expenses, currency)}</strong>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span>Active Sites:</span>
                                    <strong className="text-[#1E1A16]">{pt.activeProjects}</strong>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-[11px] text-[#8B6F52]">No cash/expense entries</p>
                              )}
                            </div>
                          );
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="marginPercent"
                        stroke="#0E7C47"
                        strokeWidth={2.25}
                        fill="url(#pnlMarginFill)"
                        dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#0E7C47', strokeWidth: 2 }}
                        activeDot={{ r: 5, fill: '#0E7C47', stroke: '#FFFFFF', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  ) : (
                    <BarChart data={marginTrend.points} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFE7DA" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: '#8B6F52', fontWeight: 600 }}
                        axisLine={{ stroke: '#EFE7DA' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#8B6F52', fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(val: number) => `${val}%`}
                      />
                      <ReferenceLine y={0} stroke="#D9CEBC" />
                      <Tooltip
                        cursor={{ fill: '#FCF9F3' }}
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const pt = payload[0].payload;
                          return (
                            <div className="bg-white border border-[#E7DEC9] rounded-xl px-3 py-2 shadow-md text-xs space-y-1">
                              <div className="font-extrabold text-[#1E1A16] flex items-center justify-between gap-4">
                                <span>{pt.fullLabel}</span>
                                <span
                                  className={`tabular-nums ${
                                    pt.marginPercent >= 0 ? 'text-[#0E7C47]' : 'text-[#C0281B]'
                                  }`}
                                >
                                  {pt.marginPercent}%
                                </span>
                              </div>
                              {pt.hasActivity ? (
                                <div className="text-[11px] text-[#7A634C] space-y-0.5 tabular-nums">
                                  <div className="flex justify-between gap-4">
                                    <span>Collected:</span>
                                    <strong className="text-[#0B55A8]">{formatCurrency(pt.collected, currency)}</strong>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span>Expenses:</span>
                                    <strong className="text-[#1E1A16]">{formatCurrency(pt.expenses, currency)}</strong>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span>Active Sites:</span>
                                    <strong className="text-[#1E1A16]">{pt.activeProjects}</strong>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-[11px] text-[#8B6F52]">No cash/expense entries</p>
                              )}
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="marginPercent" radius={[6, 6, 0, 0]} maxBarSize={32}>
                        {marginTrend.points.map(entry => (
                          <Cell
                            key={entry.key}
                            fill={
                              !entry.hasActivity
                                ? '#E7DEC9'
                                : entry.marginPercent >= 0
                                ? '#0E7C47'
                                : '#C0281B'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Consumption Warning Alert Banner (When >=80% budget consumed) */}
      {warningProjects.length > 0 && (
        <div className="bg-[#FCF9F3] border border-[#E7DEC9] rounded-[24px] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-[#FEF0C7] text-[#8A5B09] border border-[#F9D889] rounded-xl flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4.5 h-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#1E1A16]">
                  Budget Alert: {warningProjects.length} Project{warningProjects.length > 1 ? 's' : ''} Exceeding 80% Contract Budget
                </h2>
                <p className="text-xs text-[#7A634C] mt-0.5 max-w-3xl">
                  {overBudgetProjects.length > 0
                    ? `${overBudgetProjects.length} over budget and ${warningProjects.length - overBudgetProjects.length} approaching limit.`
                    : 'Review site labour, material usage, and daily expenses to protect margins.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode(filterMode === 'warning' ? 'all' : 'warning')}
              className={`shrink-0 px-3.5 py-1.5 text-xs font-bold rounded-full border transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                filterMode === 'warning'
                  ? 'bg-black text-white border-black'
                  : 'bg-white text-[#5A4735] border-[#E4DBCE] hover:bg-[#F7F2EA]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{filterMode === 'warning' ? 'Show All Projects' : `Filter Warning (${warningProjects.length})`}</span>
            </button>
          </div>
        </div>
      )}

      {/* Search, Filter & View Switcher Toolbar */}
      <div className="bg-white border border-[#E7DEC9] rounded-[24px] p-4 sm:p-5 shadow-[0_2px_12px_rgba(34,31,24,0.03)] space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8B6F52]" />
            <input
              type="text"
              placeholder="Search site code, project title, client, or city..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-8 py-2 bg-[#FCF9F3] focus:bg-white border border-[#E7DEC9] rounded-full text-xs sm:text-sm text-[#1E1A16] placeholder-[#8B6F52] focus:outline-none focus:ring-2 focus:ring-[#221F18]/10"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B6F52] hover:text-[#1E1A16] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center gap-1 bg-[#FCF9F3] p-1 rounded-full border border-[#E7DEC9] shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'cards'
                  ? 'bg-black text-white shadow-2xs'
                  : 'text-[#5A4735] hover:text-[#1E1A16]'
              }`}
            >
              <span>Portfolio Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'table'
                  ? 'bg-black text-white shadow-2xs'
                  : 'text-[#5A4735] hover:text-[#1E1A16]'
              }`}
            >
              <span>Audit Table</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFE7DA]">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `All (${projectAnalytics.length})` },
              { id: 'healthy', label: `Healthy (${healthyProjects.length})` },
              { id: 'warning', label: `>80% Warning (${warningProjects.length})` },
              { id: 'overbudget', label: `Over Budget (${overBudgetProjects.length})` },
              { id: 'profitable', label: 'Profitable Only' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id as FilterFilterMode)}
                className={`px-3.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap border ${
                  filterMode === tab.id
                    ? 'bg-black text-white border-black'
                    : 'bg-[#FCF9F3] text-[#5A4735] border-[#E7DEC9] hover:bg-[#F5EFE3]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#8B6F52] font-medium tabular-nums">
              Showing <strong className="text-[#1E1A16]">{filteredAnalytics.length}</strong> of {projectAnalytics.length} sites
            </span>
            <button
              type="button"
              onClick={handleExportCsv}
              className="text-xs font-bold text-[#0E7C47] bg-[#DCF7E8] hover:bg-[#C6F0D9] border border-[#ADE8C7] flex items-center gap-1.5 px-3 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap"
              title="Download currently filtered projects as CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main View: Cards View or Audit Table */}
      {filteredAnalytics.length === 0 ? (
        <div className="bg-white border border-[#EAE5DC] rounded-[26px] p-12 text-center shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
          <div className="w-14 h-14 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8] flex items-center justify-center text-[#6B4E1B] mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="text-base font-extrabold text-[#1E2522]">No Contracted Projects Found</h3>
          <p className="text-xs text-[#6B726E] mt-1 max-w-md mx-auto">
            No projects match the selected search query, date timeframe, or budget status filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setSearchTerm('');
              setDateRange({ startDate: '', endDate: '' });
            }}
            className="mt-4 px-5 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-colors cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        /* PORTFOLIO CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredAnalytics.map(({ project, fin, budgetAllocated, expensesIncurred, burnPercent, isOverBudget, isWarning, budgetRemaining, budgetOverrun }) => {
            const margin = fin.realizedMarginPercent;
            const isProfit = fin.realizedProfit >= 0;
            const isMarginPositivePill = fin.realizedProfit > 0 || (fin.realizedProfit === 0 && expensesIncurred === 0);

            return (
              <div
                key={project.id}
                className={`bg-[#FCF9F3] border rounded-[24px] overflow-hidden shadow-[0_2px_12px_rgba(34,31,24,0.03)] hover:shadow-[0_6px_20px_rgba(34,31,24,0.06)] flex flex-col justify-between transition-all ${
                  costDrawerProjectId === project.id ? 'border-black ring-1 ring-[#221F18]/20' : 'border-[#E7DEC9]'
                }`}
              >
                <div
                  onClick={() => setCostDrawerProjectId(project.id)}
                  className="cursor-pointer"
                  title="Click to open Material vs. Labor cost breakdown"
                >
                  {/* Card Header Ribbon */}
                  <div className="px-5 pt-4 pb-3.5 bg-white border-b border-[#EFE7DA]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span className="font-mono text-[11px] font-extrabold text-[#7D5817] px-2.5 py-0.5 rounded-full bg-[#FBF0D9] border border-[#EED9B3] whitespace-nowrap">
                          {project.code}
                        </span>
                        {isOverBudget ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#A93226] bg-[#FADBD8] px-2.5 py-0.5 rounded-full border border-[#F2B8B2] whitespace-nowrap">
                            <AlertCircle className="w-3 h-3" />
                            <span>Over Budget</span>
                          </span>
                        ) : isWarning ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8A5B09] bg-[#FEF0C7] px-2.5 py-0.5 rounded-full border border-[#F9D889] whitespace-nowrap">
                            <AlertTriangle className="w-3 h-3" />
                            <span>&gt;80% Limit</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0E7C47] bg-[#D6F5E3] px-2.5 py-0.5 rounded-full border border-[#A8E6C3] whitespace-nowrap">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Healthy</span>
                          </span>
                        )}
                      </div>

                      {/* Net Margin Badge */}
                      <div className="text-right shrink-0">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border tabular-nums whitespace-nowrap inline-block ${
                            isMarginPositivePill
                              ? 'bg-[#CEF5DF] text-[#0E7C47] border-[#9BE3BA]'
                              : 'bg-[#FADAD6] text-[#A93226] border-[#F2B8B2]'
                          }`}
                        >
                          {margin}% Margin
                        </span>
                      </div>
                    </div>

                    <h3 className="text-[15px] font-extrabold text-[#1E1A16] mt-2.5 truncate tracking-tight" title={project.title}>
                      {project.title}
                    </h3>
                    <p className="text-xs font-medium text-[#8B6F52] truncate mt-0.5">
                      {project.step1Enquiry?.clientName} · {project.step1Enquiry?.city || 'On-site'}
                    </p>
                  </div>

                  {/* Financial Grid & Progress */}
                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="px-3.5 py-3 bg-white rounded-2xl border border-[#EBE3D6] shadow-[0_1px_2px_rgba(0,0,0,0.015)]">
                        <span className="text-[11px] text-[#7A634C] font-semibold block">Contract Budget</span>
                        <span className="text-base sm:text-[17px] font-extrabold text-[#1E1A16] tabular-nums mt-0.5 block truncate">
                          {formatCurrency(budgetAllocated, currency)}
                        </span>
                      </div>
                      <div className="px-3.5 py-3 bg-white rounded-2xl border border-[#EBE3D6] shadow-[0_1px_2px_rgba(0,0,0,0.015)]">
                        <span className="text-[11px] text-[#7A634C] font-semibold block">Cash Collected</span>
                        <span className="text-base sm:text-[17px] font-extrabold text-[#0B55A8] tabular-nums mt-0.5 block truncate">
                          {formatCurrency(fin.totalCollected, currency)}
                        </span>
                      </div>
                      <div className="px-3.5 py-3 bg-white rounded-2xl border border-[#EBE3D6] shadow-[0_1px_2px_rgba(0,0,0,0.015)]">
                        <span className="text-[11px] text-[#7A634C] font-semibold block">Total Expenses</span>
                        <span className={`text-base sm:text-[17px] font-extrabold tabular-nums mt-0.5 block truncate ${isOverBudget ? 'text-[#C0281B]' : 'text-[#1E1A16]'}`}>
                          {formatCurrency(expensesIncurred, currency)}
                        </span>
                      </div>
                      <div className="px-3.5 py-3 bg-white rounded-2xl border border-[#EBE3D6] shadow-[0_1px_2px_rgba(0,0,0,0.015)]">
                        <span className="text-[11px] text-[#7A634C] font-semibold block">Realized Profit</span>
                        <span className={`text-base sm:text-[17px] font-extrabold tabular-nums mt-0.5 block truncate ${isProfit ? 'text-[#15803D]' : 'text-[#C0281B]'}`}>
                          {formatCurrency(fin.realizedProfit, currency)}
                        </span>
                      </div>
                    </div>

                    {/* Budget Consumption Bar */}
                    <div className="space-y-2 bg-white p-3.5 rounded-2xl border border-[#EBE3D6] shadow-[0_1px_2px_rgba(0,0,0,0.015)]">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-[#6E563F] flex items-center gap-1.5">
                          <BarChart3 className="w-3.5 h-3.5 text-[#8B6F52]" />
                          <span>Budget Consumed</span>
                        </span>
                        <span className={`font-extrabold tabular-nums ${isOverBudget ? 'text-[#C0281B]' : isWarning ? 'text-[#B45309]' : 'text-[#0E7C47]'}`}>
                          {burnPercent}%
                        </span>
                      </div>
                      <div className="w-full bg-[#EFE7DB] rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isOverBudget
                              ? 'bg-[#DC2626]'
                              : isWarning
                              ? 'bg-[#D97706]'
                              : 'bg-gradient-to-r from-[#58CBA3] via-[#83CED2] to-[#CFA6EB]'
                          }`}
                          style={{ width: `${Math.min(100, burnPercent > 0 ? Math.max(6, burnPercent) : 0)}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-[#7A634C] pt-0.5 gap-2">
                        <span className="truncate">
                          {isOverBudget ? (
                            <span className="text-[#C0281B] font-bold">Overrun: +{formatCurrency(budgetOverrun, currency)}</span>
                          ) : (
                            <span>Remaining: <strong className="text-[#1E1A16] font-extrabold tabular-nums">{formatCurrency(budgetRemaining, currency)}</strong></span>
                          )}
                        </span>
                        <span className="truncate text-right">
                          Pending collection: <strong className="text-[#8B6220] font-extrabold tabular-nums">{formatCurrency(fin.outstandingReceivable, currency)}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Cost Breakdown Pills */}
                    <div className="flex items-center gap-2 text-[11px] flex-wrap pt-0.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F7D7DF] text-[#7D2239] font-bold tabular-nums">
                        Wages: {formatCurrency(fin.expenseBreakdown.totalLabourCost, currency)}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E4D4F4] text-[#4C247A] font-bold tabular-nums">
                        Materials: {formatCurrency(fin.expenseBreakdown.materialsUsedTotal, currency)}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F4E3BF] text-[#6B4A14] font-bold tabular-nums">
                        Site Ops: {formatCurrency(fin.expenseBreakdown.totalDailySiteExpenses + fin.expenseBreakdown.supervisorSalaryTotal, currency)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="px-4 sm:px-5 pb-4 pt-1 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectingProject(project)}
                      className="px-3 py-1.5 text-xs font-bold text-[#5A4735] hover:text-[#1E1A16] bg-white hover:bg-[#F7F2EA] border border-[#E4DBCE] rounded-full transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                      title="Inspect financial breakdown"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => PnlExportService.exportProjectPnLToCsv(project, currency)}
                      className="w-8 h-8 text-[#0E7C47] bg-[#DCF7E8] hover:bg-[#C6F0D9] border border-[#ADE8C7] rounded-full transition-colors cursor-pointer flex items-center justify-center shrink-0"
                      title={`Download ${project.code} CSV`}
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => selectProject(project.id, 'daily_operations')}
                      className="px-3.5 py-1.5 text-xs font-bold text-[#2A241E] bg-white hover:bg-[#F7F2EA] border border-[#E4DBCE] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                    >
                      Audit
                    </button>
                    <button
                      type="button"
                      onClick={() => selectProject(project.id, 'settlement')}
                      className="px-3.5 py-1.5 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 shadow-xs"
                    >
                      <span>Settlement</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* AUDIT TABLE VIEW */
        <div className="bg-white border border-[#EAE5DC] rounded-[26px] overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[1100px] text-left text-xs">
              <thead className="bg-[#FAF8F4] text-[#6B726E] font-bold border-b border-[#EAE5DC]">
                <tr>
                  <th className="py-3.5 px-4">Project / Client</th>
                  <th className="py-3.5 px-3 text-right">Contract Budget</th>
                  <th className="py-3.5 px-3 text-right">Expenses Accrued</th>
                  <th className="py-3.5 px-3.5 min-w-[140px]">Budget Consumed</th>
                  <th className="py-3.5 px-3 text-right">Cash Inflow</th>
                  <th className="py-3.5 px-3 text-right">Labour Wages</th>
                  <th className="py-3.5 px-3 text-right">Materials & Flora</th>
                  <th className="py-3.5 px-3 text-right">Site Ops & Tea</th>
                  <th className="py-3.5 px-3 text-right">Net Profit</th>
                  <th className="py-3.5 px-3 text-right">Margin %</th>
                  <th className="py-3.5 px-3 text-right">Receivables</th>
                  <th className="py-3.5 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE5] bg-white">
                {filteredAnalytics.map(({ project, fin, budgetAllocated, expensesIncurred, burnPercent, isOverBudget, isWarning, budgetRemaining, budgetOverrun }) => (
                  <tr
                    key={project.id}
                    onClick={() => setCostDrawerProjectId(project.id)}
                    title="Click row to open Material vs. Labor cost breakdown"
                    className={`transition-colors cursor-pointer hover:bg-[#FCF9F3] ${
                      costDrawerProjectId === project.id
                        ? 'bg-[#FCF9F3] ring-1 ring-inset ring-[#221F18]/20'
                        : isOverBudget
                        ? 'bg-[#FADAD6]/25'
                        : isWarning
                        ? 'bg-[#FEF0C7]/25'
                        : ''
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#1E2522] flex items-center gap-1.5">
                        <span className="truncate max-w-[180px]" title={project.title}>
                          {project.title}
                        </span>
                        {isOverBudget && (
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAE8EC] text-[#7D263A] border border-[#F2D1D9]"
                            title={`Budget overrun of +${formatCurrency(budgetOverrun, currency)}`}
                          >
                            Over
                          </span>
                        )}
                        {!isOverBudget && isWarning && (
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FDF0CC] text-[#7A5108] border border-[#F3E5C8]"
                            title={`Warning: ${burnPercent}% consumed`}
                          >
                            &gt;80%
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#6B726E] mt-0.5">
                        <span className="font-mono font-bold text-[#17593A]">{project.code}</span> · {project.step1Enquiry?.clientName}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-right font-bold text-[#1E2522] font-mono tabular-nums">
                      {formatCurrency(budgetAllocated, currency)}
                    </td>

                    <td className="py-3.5 px-3 text-right font-extrabold font-mono tabular-nums">
                      <span className={isOverBudget ? 'text-[#7D263A]' : isWarning ? 'text-[#7A5108]' : 'text-[#1E2522]'}>
                        {formatCurrency(expensesIncurred, currency)}
                      </span>
                    </td>

                    <td className="py-3.5 px-3.5">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className={`font-extrabold font-mono tabular-nums ${
                              isOverBudget ? 'text-[#7D263A]' : isWarning ? 'text-[#7A5108]' : 'text-[#164A31]'
                            }`}
                          >
                            {burnPercent}%
                          </span>
                          <span className="text-[10px] text-[#6B726E]">
                            {isOverBudget ? (
                              <span className="text-[#7D263A] font-bold">Overrun</span>
                            ) : (
                              <span>{formatCurrency(budgetRemaining, currency)} left</span>
                            )}
                          </span>
                        </div>
                        <div className="w-full bg-[#EFE9DF] rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isOverBudget ? 'bg-[#B91C1C]' : isWarning ? 'bg-[#D97706]' : 'bg-[#143D2B]'
                            }`}
                            style={{ width: `${Math.min(100, burnPercent)}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-right font-bold text-[#1B4D7E] font-mono tabular-nums">
                      {formatCurrency(fin.totalCollected, currency)}
                    </td>

                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#7D263A]">
                      {formatCurrency(fin.expenseBreakdown.totalLabourCost, currency)}
                    </td>

                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#42307D]">
                      {formatCurrency(fin.expenseBreakdown.materialsUsedTotal, currency)}
                    </td>

                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#6B4E1B]">
                      {formatCurrency(fin.expenseBreakdown.totalDailySiteExpenses + fin.expenseBreakdown.supervisorSalaryTotal, currency)}
                    </td>

                    <td className={`py-3.5 px-3 text-right font-extrabold font-mono tabular-nums ${fin.realizedProfit >= 0 ? 'text-[#164A31]' : 'text-[#7D263A]'}`}>
                      {formatCurrency(fin.realizedProfit, currency)}
                    </td>

                    <td className="py-3.5 px-3 text-right font-extrabold font-mono tabular-nums text-[#1E2522]">
                      {fin.realizedMarginPercent}%
                    </td>

                    <td className="py-3.5 px-3 text-right font-bold text-[#6B4E1B] font-mono tabular-nums">
                      {formatCurrency(fin.outstandingReceivable, currency)}
                    </td>

                    <td className="py-3.5 px-3 text-center" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setInspectingProject(project)}
                          className="p-1.5 text-[#5E4B3C] hover:text-[#1E2522] hover:bg-[#F7F3EC] rounded-full transition-colors cursor-pointer"
                          title="Quick inspect"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => PnlExportService.exportProjectPnLToCsv(project, currency)}
                          className="p-1.5 text-[#164A31] bg-[#DDF0E4] hover:bg-[#CDE7D7] rounded-full transition-colors cursor-pointer"
                          title={`Download ${project.code} CSV`}
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => selectProject(project.id, isWarning ? 'daily_operations' : 'settlement')}
                          className="p-1.5 text-[#5E4B3C] hover:text-black transition-colors cursor-pointer"
                          title={isWarning ? 'Audit Daily Expenses & Operations' : 'Open Settlement Details'}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="p-4 bg-[#FAF8F4] border-t border-[#EAE5DC] flex flex-col sm:flex-row sm:items-center justify-between text-xs text-[#6B726E] gap-3">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#143D2B] inline-block" />
                Healthy (&lt;80%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] inline-block" />
                High Burn (80%–99.9%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B91C1C] inline-block" />
                Over Budget (≥100%)
              </span>
            </div>

            <div className="text-xs font-bold text-[#1E2522] flex flex-wrap items-center gap-3">
              <span className="font-medium text-[#8B6F52]">
                Click any project row to view Material vs. Labor breakdown
              </span>
              <span aria-hidden="true" className="text-[#D9CEBC]">·</span>
              <span className="tabular-nums">
                Showing {filteredAnalytics.length} of {projectAnalytics.length} contracted sites
              </span>
            </div>
          </div>
        </div>
      )}

      {/* FULL-PAGE INSPECTION MODAL (Adaptive Multi-Layout Modal) */}
      {inspectingProject && (
        <AdaptiveModalShell
          isOpen={!!inspectingProject}
          onClose={() => setInspectingProject(null)}
          title={inspectingProject.title}
          subtitle={`${inspectingProject.code} • P&L Financial Audit`}
          icon={<Coins className="w-5 h-5 text-[#6B4E1B]" />}
          defaultMode="popup"
          defaultSize="extend"
          headerExtras={
            <button
              type="button"
              onClick={() => PnlExportService.exportProjectPnLToCsv(inspectingProject, currency)}
              className="px-3 py-1.5 text-[#164A31] bg-[#DDF0E4] hover:bg-[#CDE7D7] rounded-full transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold"
              title="Export CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          }
          footer={
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
              <button
                type="button"
                onClick={() => setInspectingProject(null)}
                className="px-4 py-2 text-xs font-bold text-[#5E4B3C] hover:text-[#1E2522] bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#E6DFD3] rounded-full transition-colors cursor-pointer text-center"
              >
                Close Audit
              </button>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = inspectingProject.id;
                    setInspectingProject(null);
                    selectProject(id, 'daily_operations');
                  }}
                  className="px-4 py-2 text-xs font-bold text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#E6DFD3] rounded-full transition-colors cursor-pointer text-center"
                >
                  Open Daily Ops
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = inspectingProject.id;
                    setInspectingProject(null);
                    selectProject(id, 'settlement');
                  }}
                  className="px-5 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>Open Final Settlement</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          }
        >
          <div className="space-y-6">
            {(() => {
                  const fin = calculateProjectFinancials(inspectingProject);
                  const budgetAllocated = fin.totalContractValue;
                  const expensesIncurred = fin.totalExpenses;
                  const burnPercent = budgetAllocated > 0 ? Math.round((expensesIncurred / budgetAllocated) * 1000) / 10 : 0;
                  const isOverBudget = burnPercent >= 100;
                  const isWarning = burnPercent >= 80;
                  const budgetRemaining = Math.max(0, budgetAllocated - expensesIncurred);
                  const budgetOverrun = isOverBudget ? expensesIncurred - budgetAllocated : 0;

                  return (
                    <>
                      {/* Top Metric Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-4 bg-white rounded-2xl border border-[#EBE3D6]">
                          <span className="text-[11px] font-semibold text-[#7A634C] block">Contract Budget</span>
                          <span className="text-lg sm:text-xl font-extrabold text-[#1E1A16] tabular-nums mt-0.5 block">
                            {formatCurrency(budgetAllocated, currency)}
                          </span>
                        </div>
                        <div className="p-4 bg-white rounded-2xl border border-[#EBE3D6]">
                          <span className="text-[11px] font-semibold text-[#7A634C] block">Cash Collected</span>
                          <span className="text-lg sm:text-xl font-extrabold text-[#0B55A8] tabular-nums mt-0.5 block">
                            {formatCurrency(fin.totalCollected, currency)}
                          </span>
                        </div>
                        <div className="p-4 bg-white rounded-2xl border border-[#EBE3D6]">
                          <span className="text-[11px] font-semibold text-[#7A634C] block">Total Expenses</span>
                          <span className={`text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 block ${isOverBudget ? 'text-[#C0281B]' : 'text-[#1E1A16]'}`}>
                            {formatCurrency(expensesIncurred, currency)}
                          </span>
                        </div>
                        <div className="p-4 bg-white rounded-2xl border border-[#EBE3D6]">
                          <span className="text-[11px] font-semibold text-[#7A634C] block">Realized Margin</span>
                          <span className={`text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 block ${fin.realizedProfit >= 0 ? 'text-[#15803D]' : 'text-[#C0281B]'}`}>
                            {fin.realizedMarginPercent}%
                          </span>
                        </div>
                      </div>

                      {/* Budget Gauge */}
                      <div className="p-5 bg-[#FCF9F3] rounded-[20px] border border-[#E7DEC9] space-y-3">
                        <div className="flex justify-between items-center text-xs font-bold">
                          <span className="text-[#6E563F] flex items-center gap-1.5">
                            <BarChart3 className="w-4 h-4 text-[#8B6F52]" />
                            Budget Consumed
                          </span>
                          <span className={`text-sm font-extrabold tabular-nums ${isOverBudget ? 'text-[#C0281B]' : isWarning ? 'text-[#B45309]' : 'text-[#0E7C47]'}`}>
                            {burnPercent}% Consumed
                          </span>
                        </div>

                        <div className="w-full bg-[#EFE7DB] rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isOverBudget
                                ? 'bg-[#DC2626]'
                                : isWarning
                                ? 'bg-[#D97706]'
                                : 'bg-gradient-to-r from-[#58CBA3] via-[#83CED2] to-[#CFA6EB]'
                            }`}
                            style={{ width: `${Math.min(100, burnPercent > 0 ? Math.max(6, burnPercent) : 0)}%` }}
                          />
                        </div>

                        <div className="flex justify-between items-center text-xs text-[#7A634C]">
                          <span>
                            {isOverBudget ? (
                              <span className="text-[#C0281B] font-bold">Critical Overrun: +{formatCurrency(budgetOverrun, currency)}</span>
                            ) : (
                              <span>Remaining: <strong className="text-[#1E1A16] tabular-nums">{formatCurrency(budgetRemaining, currency)}</strong></span>
                            )}
                          </span>
                          <span>
                            Pending collection: <strong className="text-[#8B6220] tabular-nums">{formatCurrency(fin.outstandingReceivable, currency)}</strong>
                          </span>
                        </div>
                      </div>

                      {/* Detailed Cost Breakdown Grid */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-extrabold text-[#6E563F]">
                          Expense Breakdown
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="p-4 bg-white border border-[#EBE3D6] rounded-2xl">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#F7D7DF] text-[#7D2239]">Wages</span>
                              <span className="text-[#7A634C] tabular-nums">{expensesIncurred > 0 ? `${Math.round((fin.expenseBreakdown.totalLabourCost / expensesIncurred) * 100)}%` : '0%'}</span>
                            </div>
                            <div className="text-xl font-extrabold text-[#1E1A16] tabular-nums mt-2.5">
                              {formatCurrency(fin.expenseBreakdown.totalLabourCost, currency)}
                            </div>
                            <p className="text-[11px] text-[#8B6F52] mt-1">
                              Daily skilled, unskilled &amp; contract labor
                            </p>
                          </div>

                          <div className="p-4 bg-white border border-[#EBE3D6] rounded-2xl">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#E4D4F4] text-[#4C247A]">Materials</span>
                              <span className="text-[#7A634C] tabular-nums">{expensesIncurred > 0 ? `${Math.round((fin.expenseBreakdown.materialsUsedTotal / expensesIncurred) * 100)}%` : '0%'}</span>
                            </div>
                            <div className="text-xl font-extrabold text-[#1E1A16] tabular-nums mt-2.5">
                              {formatCurrency(fin.expenseBreakdown.materialsUsedTotal, currency)}
                            </div>
                            <p className="text-[11px] text-[#8B6F52] mt-1">
                              Sod grass, paving stones, plants &amp; soil
                            </p>
                          </div>

                          <div className="p-4 bg-white border border-[#EBE3D6] rounded-2xl">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#F4E3BF] text-[#6B4A14]">Site Ops</span>
                              <span className="text-[#7A634C] tabular-nums">{expensesIncurred > 0 ? `${Math.round(((fin.expenseBreakdown.totalDailySiteExpenses + fin.expenseBreakdown.supervisorSalaryTotal) / expensesIncurred) * 100)}%` : '0%'}</span>
                            </div>
                            <div className="text-xl font-extrabold text-[#1E1A16] tabular-nums mt-2.5">
                              {formatCurrency(fin.expenseBreakdown.totalDailySiteExpenses + fin.expenseBreakdown.supervisorSalaryTotal, currency)}
                            </div>
                            <p className="text-[11px] text-[#8B6F52] mt-1">
                              Tea, food, tempo freight, fuel &amp; supervisor
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Client & Contract Metadata */}
                      <div className="p-4 bg-white rounded-[18px] border border-[#EAE5DC] text-xs space-y-2">
                        <div className="flex justify-between">
                          <span className="text-[#6B726E]">Client Details:</span>
                          <span className="font-bold text-[#1E2522]">
                            {inspectingProject.step1Enquiry?.clientName} ({inspectingProject.step1Enquiry?.phone || 'No phone'})
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#6B726E]">Site Location:</span>
                          <span className="font-bold text-[#1E2522]">
                            {inspectingProject.step1Enquiry?.siteAddress || inspectingProject.step1Enquiry?.city || 'On-site'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#6B726E]">Contract Timeline:</span>
                          <span className="font-bold text-[#1E2522] tabular-nums">
                            {inspectingProject.step4Planning?.milestones?.[0]?.startDate || inspectingProject.step4Planning?.advancePaymentDate || 'Pending'} → {inspectingProject.step4Planning?.milestones?.[inspectingProject.step4Planning.milestones.length - 1]?.targetEndDate || inspectingProject.step7Settlement?.completionDate || 'Open'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#6B726E]">Payment Mode & Adv:</span>
                          <span className="font-bold text-[#1E2522]">
                            {inspectingProject.step4Planning?.paymentMode || 'Advance Mode'} ({inspectingProject.step4Planning?.advanceRequiredPercent || 0}% target)
                          </span>
                        </div>
                      </div>
                    </>
                  );
                })()}
          </div>
        </AdaptiveModalShell>
      )}

      {/* PnL Export Modal */}
      {showExportModal && (
        <PnLExportModal
          projects={projects}
          defaultProjectId={exportProjectId}
          currency={currency}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {/* Project Status & Financial Summary PDF Modal */}
      {showSummaryPdfModal && (
        <ProjectSummaryPdfModal
          project={summaryPdfProject || projects[0]}
          allProjects={projects}
          currency={currency}
          onClose={() => {
            setShowSummaryPdfModal(false);
            setSummaryPdfProject(null);
          }}
        />
      )}

      {/* Material vs. Labor Cost Breakdown Side Panel */}
      <ProjectCostBreakdownDrawer
        project={costDrawerProject}
        currency={currency}
        onClose={() => setCostDrawerProjectId(null)}
        onOpenDailyOps={projectId => selectProject(projectId, 'daily_operations')}
        onOpenFullInspect={proj => setInspectingProject(proj)}
      />
    </div>
  );
};
