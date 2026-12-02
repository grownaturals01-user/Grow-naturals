import React, { useEffect, useMemo, useState } from 'react';
import {
  FolderKanban,
  TrendingUp,
  TrendingDown,
  Users,
  Package,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Plus,
  MapPin,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import {
  computeActiveProjectsProfitability,
  loadAllLabourRecords,
  loadAllWorkProjects,
} from '../../utils/projectProfitability';
import {
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  NEUTRAL_PILL_BTN,
  MINT_PILL_BTN,
} from '../../utils/cardTheme';

type ProjectFilterMode = 'all' | 'landscaping' | 'with_activity';
type ProjectSortMode = 'profit_desc' | 'profit_asc' | 'cost_desc' | 'name_asc';

export const ProjectProfitabilitySummary: React.FC = () => {
  const {
    transactions,
    isPrivateVaultUnlocked,
    setActiveTab,
    setIsAddTxModalOpen,
    setAddTxInitialType,
  } = useFinance();

  const [workProjects, setWorkProjects] = useState(() => loadAllWorkProjects());
  const [labourRecords, setLabourRecords] = useState(() => loadAllLabourRecords());
  const [filterMode, setFilterMode] = useState<ProjectFilterMode>('all');
  const [sortMode, setSortMode] = useState<ProjectSortMode>('profit_desc');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  useEffect(() => {
    const syncLocalData = () => {
      setWorkProjects(loadAllWorkProjects());
      setLabourRecords(loadAllLabourRecords());
    };
    window.addEventListener('storage', syncLocalData);
    window.addEventListener('focus', syncLocalData);
    return () => {
      window.removeEventListener('storage', syncLocalData);
      window.removeEventListener('focus', syncLocalData);
    };
  }, []);

  const aggregate = useMemo(
    () =>
      computeActiveProjectsProfitability({
        transactions,
        includePrivateVault: isPrivateVaultUnlocked,
        workProjects,
        labourRecords,
      }),
    [transactions, isPrivateVaultUnlocked, workProjects, labourRecords]
  );

  const visibleProjects = useMemo(() => {
    const filtered = aggregate.projects.filter((p) => {
      if (filterMode === 'landscaping') {
        return p.projectType.toLowerCase().includes('landscap');
      }
      if (filterMode === 'with_activity') {
        return p.projectIncome > 0 || p.laborCost > 0 || p.materialExpenses > 0;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'profit_desc') return b.netProfit - a.netProfit;
      if (sortMode === 'profit_asc') return a.netProfit - b.netProfit;
      if (sortMode === 'cost_desc') return b.totalCost - a.totalCost;
      return a.projectName.localeCompare(b.projectName);
    });
  }, [aggregate.projects, filterMode, sortMode]);

  const filteredSummary = useMemo(() => {
    const income = visibleProjects.reduce((s, p) => s + p.projectIncome, 0);
    const labor = visibleProjects.reduce((s, p) => s + p.laborCost, 0);
    const laborPending = visibleProjects.reduce((s, p) => s + p.laborPending, 0);
    const material = visibleProjects.reduce((s, p) => s + p.materialExpenses, 0);
    const netProfit = income - (labor + material);
    const margin =
      income > 0 ? Math.round(((netProfit / income) * 100) * 10) / 10 : null;
    const totalIncomeEntries = visibleProjects.reduce((s, p) => s + p.incomeCount, 0);
    const totalShifts = visibleProjects.reduce((s, p) => s + p.laborShiftCount, 0);
    const totalMaterialBills = visibleProjects.reduce(
      (s, p) => s + p.materialExpenseCount,
      0
    );

    return {
      income,
      labor,
      laborPending,
      material,
      netProfit,
      margin,
      totalIncomeEntries,
      totalShifts,
      totalMaterialBills,
    };
  }, [visibleProjects]);

  const netTheme =
    filteredSummary.netProfit >= 0 ? PASTEL_KPI_THEMES.sky : PASTEL_KPI_THEMES.rose;

  return (
    <div className={SECTION_CARD}>
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <FolderKanban className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                Active Project Net Profitability
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]">
                Real-Time P&amp;L · {visibleProjects.length} Active
              </span>
            </div>
            <p className="text-xs text-[#6b655e]">
              Live net margin aggregating labor wages, material expenses &amp; project income
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#faf7f2] p-0.5 rounded-full border border-[#ebe4d8] text-[11px] font-bold">
            {(
              [
                { id: 'all', label: 'All Active' },
                { id: 'landscaping', label: 'Landscaping' },
                { id: 'with_activity', label: 'With Activity' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterMode(opt.id)}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  filterMode === opt.id
                    ? 'bg-white text-[#1e1e24] shadow-2xs'
                    : 'text-[#6b655e] hover:text-[#1e1e24]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as ProjectSortMode)}
            aria-label="Sort active projects"
            className="px-3 py-1.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-xs font-semibold text-[#4b4640] outline-none"
          >
            <option value="profit_desc">Sort: Highest Profit</option>
            <option value="profit_asc">Sort: Lowest / Loss First</option>
            <option value="cost_desc">Sort: Highest Cost</option>
            <option value="name_asc">Sort: Project Name</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setAddTxInitialType('income');
              setIsAddTxModalOpen(true);
            }}
            className={`${MINT_PILL_BTN} flex items-center gap-1 py-1.5`}
            title="Record income payment linked to a project"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Project Income</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAddTxInitialType('expense');
              setIsAddTxModalOpen(true);
            }}
            className={`${NEUTRAL_PILL_BTN} flex items-center gap-1`}
            title="Record material or site expense linked to a project"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Site Expense</span>
          </button>
        </div>
      </div>

      {/* 4 Aggregate KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className={`${PASTEL_KPI_THEMES.mint.card} rounded-[20px] p-4 flex flex-col justify-between gap-2`}>
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center`}>
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-[#1d5235] bg-white/80 border border-[#bee2cc] px-2 py-0.5 rounded-full">
              {filteredSummary.totalIncomeEntries} Credits
            </span>
          </div>
          <div>
            <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.mint.title}`}>
              Project Income
            </div>
            <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.mint.value}`}>
              {formatRupee(filteredSummary.income)}
            </div>
            <div className={`text-[11px] font-medium ${PASTEL_KPI_THEMES.mint.sub}`}>
              Client invoices &amp; milestones
            </div>
          </div>
        </div>

        <div className={`${PASTEL_KPI_THEMES.peach.card} rounded-[20px] p-4 flex flex-col justify-between gap-2`}>
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.peach.iconCircle} flex items-center justify-center`}>
              <Users className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-[#6e2d18] bg-white/80 border border-[#f2d6c4] px-2 py-0.5 rounded-full">
              {filteredSummary.totalShifts} Shifts
            </span>
          </div>
          <div>
            <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.peach.title}`}>
              Labor Costs
            </div>
            <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.peach.value}`}>
              {formatRupee(filteredSummary.labor)}
            </div>
            <div className={`text-[11px] font-medium ${PASTEL_KPI_THEMES.peach.sub}`}>
              {filteredSummary.laborPending > 0
                ? `${formatRupee(filteredSummary.laborPending)} unpaid wages due`
                : 'All attendance wages settled'}
            </div>
          </div>
        </div>

        <div className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 flex flex-col justify-between gap-2`}>
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center`}>
              <Package className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-[#5e481b] bg-white/80 border border-[#f0e0be] px-2 py-0.5 rounded-full">
              {filteredSummary.totalMaterialBills} Bills
            </span>
          </div>
          <div>
            <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title}`}>
              Material &amp; Site Expenses
            </div>
            <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.cream.value}`}>
              {formatRupee(filteredSummary.material)}
            </div>
            <div className={`text-[11px] font-medium ${PASTEL_KPI_THEMES.cream.sub}`}>
              Fertilizers, irrigation, pots &amp; tools
            </div>
          </div>
        </div>

        <div className={`${netTheme.card} rounded-[20px] p-4 flex flex-col justify-between gap-2`}>
          <div className="flex items-center justify-between">
            <div className={`w-8 h-8 rounded-full ${netTheme.iconCircle} flex items-center justify-center`}>
              {filteredSummary.netProfit >= 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
            </div>
            <span className="text-[11px] font-bold bg-white/80 border border-current/20 px-2 py-0.5 rounded-full tabular-nums">
              {filteredSummary.margin !== null
                ? `${filteredSummary.margin >= 0 ? '+' : ''}${filteredSummary.margin}% Margin`
                : 'Awaiting Billing'}
            </span>
          </div>
          <div>
            <div className={`text-xs font-semibold ${netTheme.title}`}>
              Net Project Profitability
            </div>
            <div className={`text-2xl font-black tracking-tight tabular-nums ${netTheme.value}`}>
              {filteredSummary.netProfit < 0 ? '-' : ''}
              {formatRupee(Math.abs(filteredSummary.netProfit))}
            </div>
            <div className={`text-[11px] font-medium ${netTheme.sub}`}>
              Income minus (Labor + Materials)
            </div>
          </div>
        </div>
      </div>

      {/* Active Projects Profitability Table (Desktop) */}
      {visibleProjects.length === 0 ? (
        <div className={`${SUB_CARD} text-center py-8 text-xs text-[#6b655e]`}>
          No active projects match this filter. Tag income or expenses to a Project / Work Site, or log labour attendance to see real-time margins.
        </div>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto rounded-[20px] border border-[#ebe4d8] bg-[#fdfbf8]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#faf7f2] border-b border-[#ebe4d8] text-[11px] font-bold text-[#6b655e] uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Active Project</th>
                  <th className="px-4 py-3 text-right">Project Income</th>
                  <th className="px-4 py-3 text-right">Labor Cost</th>
                  <th className="px-4 py-3 text-right">Material Expenses</th>
                  <th className="px-4 py-3 text-right">Net Profit / Loss</th>
                  <th className="px-4 py-3 text-center">Margin</th>
                  <th className="px-3 py-3 text-center w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebe4d8]/70 bg-white">
                {visibleProjects.map((proj) => {
                  const isExpanded = expandedKey === proj.key;
                  const isProfitable = proj.netProfit >= 0;
                  const hasActivity =
                    proj.projectIncome > 0 || proj.totalCost > 0;
                  const totalScale = Math.max(
                    proj.projectIncome,
                    proj.totalCost,
                    1
                  );
                  const laborBarPct = Math.min(
                    100,
                    Math.round((proj.laborCost / totalScale) * 100)
                  );
                  const materialBarPct = Math.min(
                    100 - laborBarPct,
                    Math.round((proj.materialExpenses / totalScale) * 100)
                  );

                  return (
                    <React.Fragment key={proj.key}>
                      <tr
                        onClick={() =>
                          setExpandedKey(isExpanded ? null : proj.key)
                        }
                        className="hover:bg-[#faf7f2]/70 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-extrabold text-[#1e1e24]">
                                {proj.projectName}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#faf7f2] text-[#5e5851] border border-[#ebe4d8]">
                                {proj.projectType}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#78716c]">
                              {proj.supervisor && (
                                <span className="inline-flex items-center gap-1">
                                  <UserCheck className="w-3 h-3" />
                                  {proj.supervisor}
                                </span>
                              )}
                              {proj.location && (
                                <span className="inline-flex items-center gap-1 truncate max-w-[240px]">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  {proj.location}
                                </span>
                              )}
                              {proj.budgetEstimate && (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#5e481b]">
                                  Est. Budget: {formatRupee(proj.budgetEstimate)}
                                </span>
                              )}
                            </div>
                            {hasActivity && (
                              <div className="w-44 h-1.5 rounded-full bg-[#f2ece2] overflow-hidden flex mt-0.5">
                                {laborBarPct > 0 && (
                                  <div
                                    style={{ width: `${laborBarPct}%` }}
                                    className="bg-[#e8926b] h-full"
                                    title={`Labor: ${formatRupee(proj.laborCost)}`}
                                  />
                                )}
                                {materialBarPct > 0 && (
                                  <div
                                    style={{ width: `${materialBarPct}%` }}
                                    className="bg-[#d6a64c] h-full"
                                    title={`Materials: ${formatRupee(proj.materialExpenses)}`}
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="font-extrabold text-[#1d5235] tabular-nums">
                            {proj.projectIncome > 0
                              ? `+ ${formatRupee(proj.projectIncome)}`
                              : formatRupee(0)}
                          </div>
                          <div className="text-[10px] text-[#78716c]">
                            {proj.incomeCount} {proj.incomeCount === 1 ? 'credit' : 'credits'}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="font-bold text-[#8a3a18] tabular-nums">
                            {formatRupee(proj.laborCost)}
                          </div>
                          <div className="text-[10px] text-[#78716c]">
                            {proj.laborShiftCount} shifts
                            {proj.laborPending > 0
                              ? ` · ${formatRupee(proj.laborPending)} due`
                              : ''}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="font-bold text-[#5e481b] tabular-nums">
                            {formatRupee(proj.materialExpenses)}
                          </div>
                          <div className="text-[10px] text-[#78716c]">
                            {proj.materialExpenseCount}{' '}
                            {proj.materialExpenseCount === 1 ? 'bill' : 'bills'}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div
                            className={`text-sm font-black tabular-nums ${
                              !hasActivity
                                ? 'text-[#78716c]'
                                : isProfitable
                                ? 'text-[#1d5235]'
                                : 'text-[#9b2c43]'
                            }`}
                          >
                            {proj.netProfit < 0 ? '-' : proj.netProfit > 0 ? '+' : ''}
                            {formatRupee(Math.abs(proj.netProfit))}
                          </div>
                          <div className="text-[10px] text-[#78716c]">
                            Total Cost: {formatRupee(proj.totalCost)}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          {proj.marginPercent !== null ? (
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${
                                proj.marginPercent >= 0
                                  ? 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]'
                                  : 'bg-[#fdecef] text-[#881d38] border-[#f6cad3]'
                              }`}
                            >
                              {proj.marginPercent >= 0 ? '+' : ''}
                              {proj.marginPercent}%
                            </span>
                          ) : proj.totalCost > 0 ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fdf0e8] text-[#6e2d18] border border-[#f2d6c4]">
                              Cost Only
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#faf7f2] text-[#78716c] border border-[#ebe4d8]">
                              No Entries
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3.5 text-center text-[#6b655e]">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 mx-auto" />
                          ) : (
                            <ChevronDown className="w-4 h-4 mx-auto" />
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#fdfbf8]">
                          <td colSpan={7} className="px-5 py-4">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                              {/* Labor Breakdown */}
                              <div className="bg-white rounded-2xl border border-[#ebe4d8] p-3.5 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-extrabold text-[#1e1e24] flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-[#8a3a18]" />
                                    Labor Cost Breakdown
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveTab('labour-attendance');
                                    }}
                                    className="text-[11px] font-bold text-[#1d5235] hover:underline"
                                  >
                                    Labour Log →
                                  </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                                  <div className="bg-[#faf7f2] rounded-xl p-2">
                                    <div className="text-[#78716c]">Total Wages</div>
                                    <div className="font-black text-[#1e1e24] tabular-nums">
                                      {formatRupee(proj.laborCost)}
                                    </div>
                                  </div>
                                  <div className="bg-[#e9f7ee]/60 rounded-xl p-2">
                                    <div className="text-[#286342]">Paid</div>
                                    <div className="font-black text-[#1d5235] tabular-nums">
                                      {formatRupee(proj.laborPaid)}
                                    </div>
                                  </div>
                                  <div className="bg-[#fdf0e8] rounded-xl p-2">
                                    <div className="text-[#8a3a18]">Balance Due</div>
                                    <div className="font-black text-[#6e2d18] tabular-nums">
                                      {formatRupee(proj.laborPending)}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Material Expenses Breakdown */}
                              <div className="bg-white rounded-2xl border border-[#ebe4d8] p-3.5 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-extrabold text-[#1e1e24] flex items-center gap-1.5">
                                    <Package className="w-3.5 h-3.5 text-[#6b5122]" />
                                    Material &amp; Site Expenses
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveTab('expenses');
                                    }}
                                    className="text-[11px] font-bold text-[#1d5235] hover:underline"
                                  >
                                    Expenses →
                                  </button>
                                </div>
                                {Object.keys(proj.materialBreakdown).length === 0 ? (
                                  <p className="text-[11px] text-[#78716c] py-2">
                                    No project-tagged material bills yet.
                                  </p>
                                ) : (
                                  <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                                    {Object.entries(proj.materialBreakdown).map(
                                      ([mat, amt]) => (
                                        <div
                                          key={mat}
                                          className="flex items-center justify-between text-[11px] bg-[#faf7f2] px-2.5 py-1.5 rounded-xl"
                                        >
                                          <span className="font-semibold text-[#4b4640] truncate">
                                            {mat}
                                          </span>
                                          <span className="font-black text-[#5e481b] tabular-nums">
                                            {formatRupee(amt)}
                                          </span>
                                        </div>
                                      )
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Project Income Entries */}
                              <div className="bg-white rounded-2xl border border-[#ebe4d8] p-3.5 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-extrabold text-[#1e1e24] flex items-center gap-1.5">
                                    <Wallet className="w-3.5 h-3.5 text-[#1d5235]" />
                                    Project Income Credits
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveTab('income');
                                    }}
                                    className="text-[11px] font-bold text-[#1d5235] hover:underline"
                                  >
                                    Income →
                                  </button>
                                </div>
                                {proj.incomeDetails.length === 0 ? (
                                  <p className="text-[11px] text-[#78716c] py-2">
                                    No project income recorded yet. Use &ldquo;+ Project Income&rdquo; to tag client payments.
                                  </p>
                                ) : (
                                  <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                                    {proj.incomeDetails.map((inc) => (
                                      <div
                                        key={inc.id}
                                        className="flex items-center justify-between text-[11px] bg-[#e9f7ee]/50 px-2.5 py-1.5 rounded-xl gap-2"
                                      >
                                        <div className="min-w-0">
                                          <div className="font-semibold text-[#1e1e24] truncate">
                                            {inc.description}
                                          </div>
                                          <div className="text-[10px] text-[#6b655e]">
                                            {formatDateDisplay(inc.date, true)}
                                          </div>
                                        </div>
                                        <span className="font-black text-[#1d5235] tabular-nums shrink-0">
                                          + {formatRupee(inc.amount)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {visibleProjects.map((proj) => {
              const isProfitable = proj.netProfit >= 0;
              return (
                <div key={proj.key} className={`${SUB_CARD} space-y-3`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm text-[#1e1e24]">
                        {proj.projectName}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#faf7f2] text-[#5e5851] border border-[#ebe4d8]">
                          {proj.projectType}
                        </span>
                        {proj.supervisor && (
                          <span className="text-[11px] text-[#78716c]">
                            · {proj.supervisor}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-black tabular-nums ${
                          proj.projectIncome === 0 && proj.totalCost === 0
                            ? 'text-[#78716c]'
                            : isProfitable
                            ? 'text-[#1d5235]'
                            : 'text-[#9b2c43]'
                        }`}
                      >
                        {proj.netProfit < 0 ? '-' : proj.netProfit > 0 ? '+' : ''}
                        {formatRupee(Math.abs(proj.netProfit))}
                      </div>
                      <div className="text-[10px] text-[#78716c]">
                        {proj.marginPercent !== null
                          ? `${proj.marginPercent}% margin`
                          : 'Net P&L'}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <div className="bg-[#e9f7ee]/60 rounded-xl p-2">
                      <div className="text-[#286342] font-semibold">Income</div>
                      <div className="font-black text-[#1d5235] tabular-nums">
                        {formatRupee(proj.projectIncome)}
                      </div>
                    </div>
                    <div className="bg-[#fdf0e8] rounded-xl p-2">
                      <div className="text-[#8a3a18] font-semibold">Labor</div>
                      <div className="font-black text-[#6e2d18] tabular-nums">
                        {formatRupee(proj.laborCost)}
                      </div>
                    </div>
                    <div className="bg-[#fbf3e1] rounded-xl p-2">
                      <div className="text-[#7c6131] font-semibold">Materials</div>
                      <div className="font-black text-[#5e481b] tabular-nums">
                        {formatRupee(proj.materialExpenses)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
