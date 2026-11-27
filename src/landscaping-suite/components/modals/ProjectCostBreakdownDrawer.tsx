import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  FileSpreadsheet,
  ExternalLink,
  Layers,
  Package,
  Users,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  BarChart3
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { LandscapingProject, Currency } from '../../types/landscaping';
import {
  calculateProjectFinancials,
  calculateQuotationSummary,
  formatCurrency
} from '../../utils/calculations';
import { PnlExportService } from '../../utils/pnlExportService';

interface ProjectCostBreakdownDrawerProps {
  project: LandscapingProject | null;
  currency: Currency;
  onClose: () => void;
  onOpenDailyOps: (projectId: string) => void;
  onOpenFullInspect: (project: LandscapingProject) => void;
}

type DrawerTab = 'overview' | 'materials' | 'labor';

export const ProjectCostBreakdownDrawer: React.FC<ProjectCostBreakdownDrawerProps> = ({
  project,
  currency,
  onClose,
  onOpenDailyOps,
  onOpenFullInspect,
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('overview');

  // Reset to overview when switching projects
  useEffect(() => {
    setActiveTab('overview');
  }, [project?.id]);

  // Close on Escape
  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  const analysis = useMemo(() => {
    if (!project) return null;

    const fin = calculateProjectFinancials(project);
    const quote = calculateQuotationSummary(
      project.step3Quotation?.items || [],
      project.step3Quotation?.taxPercent || 0,
      project.step3Quotation?.discountAmount || 0
    );

    const actualMaterials = fin.expenseBreakdown.materialsUsedTotal;
    const actualLabor = fin.expenseBreakdown.totalLabourCost;
    const supervisorCost = fin.expenseBreakdown.supervisorSalaryTotal;
    const siteOpsAndOther =
      fin.expenseBreakdown.totalDailySiteExpenses +
      supervisorCost +
      fin.expenseBreakdown.distanceExpenses +
      fin.expenseBreakdown.extraWorkCost;
    const totalExpenses = fin.totalExpenses;

    const quotedMaterials = quote.materialsTotal + quote.plantsTotal + quote.potsTotal;
    const quotedLabor = quote.labourTotal;

    const directMatLabTotal = actualMaterials + actualLabor;
    const materialRatioOfDirect =
      directMatLabTotal > 0 ? Math.round((actualMaterials / directMatLabTotal) * 100) : 0;
    const laborRatioOfDirect =
      directMatLabTotal > 0 ? 100 - materialRatioOfDirect : 0;

    const materialsShareOfTotal =
      totalExpenses > 0 ? Math.round((actualMaterials / totalExpenses) * 1000) / 10 : 0;
    const laborShareOfTotal =
      totalExpenses > 0 ? Math.round((actualLabor / totalExpenses) * 1000) / 10 : 0;
    const siteOpsShareOfTotal =
      totalExpenses > 0
        ? Math.max(0, Math.round((100 - materialsShareOfTotal - laborShareOfTotal) * 10) / 10)
        : 0;

    const burnPercent =
      fin.totalContractValue > 0
        ? Math.round((totalExpenses / fin.totalContractValue) * 1000) / 10
        : 0;

    // Aggregate logged materials by material name & unit
    const materialMap = new Map<
      string,
      { name: string; unit: string; quantity: number; totalValue: number; logCount: number; lastDate: string }
    >();
    (project.step5DailyOperations || []).forEach(log => {
      (log.materialsUsed || []).forEach(mat => {
        const key = `${mat.materialName.trim().toLowerCase()}__${(mat.unit || '').trim().toLowerCase()}`;
        const existing = materialMap.get(key);
        const qty = Number(mat.quantityUsed) || 0;
        const val = Number(mat.approxValue) || 0;
        if (existing) {
          existing.quantity += qty;
          existing.totalValue += val;
          existing.logCount += 1;
          if (log.date && log.date > existing.lastDate) existing.lastDate = log.date;
        } else {
          materialMap.set(key, {
            name: mat.materialName,
            unit: mat.unit || 'units',
            quantity: qty,
            totalValue: val,
            logCount: 1,
            lastDate: log.date || '',
          });
        }
      });
    });
    const aggregatedMaterials = Array.from(materialMap.values()).sort(
      (a, b) => b.totalValue - a.totalValue
    );

    // Aggregate daily crew & wages logs
    let skilledManDays = 0;
    let skilledWagesTotal = 0;
    let unskilledManDays = 0;
    let unskilledWagesTotal = 0;
    let contractLaborTotal = 0;

    const dailyLaborLogs = (project.step5DailyOperations || [])
      .map(log => {
        const skilledCount = Number(log.workers?.skilledWorkersCount) || 0;
        const skilledRate = Number(log.workers?.skilledDailyWageRate) || 0;
        const unskilledCount = Number(log.workers?.unskilledWorkersCount) || 0;
        const unskilledRate = Number(log.workers?.unskilledDailyWageRate) || 0;
        const contractAmt = Number(log.workers?.contractLabourAmount) || 0;
        const skilledPay = skilledCount * skilledRate;
        const unskilledPay = unskilledCount * unskilledRate;
        const totalPay = skilledPay + unskilledPay + contractAmt;

        skilledManDays += skilledCount;
        skilledWagesTotal += skilledPay;
        unskilledManDays += unskilledCount;
        unskilledWagesTotal += unskilledPay;
        contractLaborTotal += contractAmt;

        return {
          id: log.id,
          date: log.date,
          skilledCount,
          skilledPay,
          unskilledCount,
          unskilledPay,
          contractTeam: log.workers?.contractLabourTeamName,
          contractAmt,
          supervisorCost: Number(log.supervisorSalaryAllocation) || 0,
          totalPay,
          workSummary: log.workSummary,
        };
      })
      .filter(l => l.totalPay > 0 || l.supervisorCost > 0)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    // Quoted line items split
    const quotedMaterialItems = (project.step3Quotation?.items || []).filter(
      it => it.category === 'materials' || it.category === 'plants' || it.category === 'pots'
    );
    const quotedLaborItems = (project.step3Quotation?.items || []).filter(
      it => it.category === 'labour'
    );

    const chartData = [
      {
        category: 'Materials & Flora',
        Quoted: quotedMaterials,
        Actual: actualMaterials,
      },
      {
        category: 'Labor & Wages',
        Quoted: quotedLabor,
        Actual: actualLabor,
      },
    ];

    return {
      fin,
      actualMaterials,
      actualLabor,
      supervisorCost,
      siteOpsAndOther,
      totalExpenses,
      quotedMaterials,
      quotedLabor,
      directMatLabTotal,
      materialRatioOfDirect,
      laborRatioOfDirect,
      materialsShareOfTotal,
      laborShareOfTotal,
      siteOpsShareOfTotal,
      burnPercent,
      isOverBudget: burnPercent >= 100,
      isWarning: burnPercent >= 80 && burnPercent < 100,
      aggregatedMaterials,
      dailyLaborLogs,
      skilledManDays,
      skilledWagesTotal,
      unskilledManDays,
      unskilledWagesTotal,
      contractLaborTotal,
      quotedMaterialItems,
      quotedLaborItems,
      chartData,
    };
  }, [project]);

  if (!project || !analysis) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`${project.title} Material vs Labor Cost Breakdown`}>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#1E1A16]/40 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      {/* Slide-Over Side Panel */}
      <aside className="relative z-10 w-full max-w-[560px] h-full bg-[#FCF9F3] border-l border-[#E7DEC9] shadow-[-12px_0_40px_rgba(34,31,24,0.14)] flex flex-col">
        {/* Sticky White Header */}
        <div className="px-5 py-4 bg-white border-b border-[#EFE7DA] shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11px] font-extrabold text-[#7D5817] px-2.5 py-0.5 rounded-full bg-[#FBF0D9] border border-[#EED9B3] whitespace-nowrap">
                  {project.code}
                </span>
                {analysis.isOverBudget ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#A93226] bg-[#FADBD8] px-2.5 py-0.5 rounded-full border border-[#F2B8B2] whitespace-nowrap">
                    <AlertCircle className="w-3 h-3" />
                    <span>Over Budget</span>
                  </span>
                ) : analysis.isWarning ? (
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
                <span className="text-[11px] font-semibold text-[#8B6F52]">
                  Material vs. Labor Audit
                </span>
              </div>

              <h2 className="text-base sm:text-lg font-extrabold text-[#1E1A16] mt-2 truncate" title={project.title}>
                {project.title}
              </h2>
              <p className="text-xs text-[#8B6F52] truncate">
                {project.step1Enquiry?.clientName || 'Client'} · {project.step1Enquiry?.city || 'On-site'}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#FCF9F3] hover:bg-[#F5EFE3] border border-[#E7DEC9] text-[#5A4735] hover:text-[#1E1A16] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Close cost breakdown panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Section Switcher Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-[#FCF9F3] p-1 rounded-full border border-[#E7DEC9] mt-3.5">
            {[
              { id: 'overview', label: 'Comparison', icon: Layers },
              { id: 'materials', label: `Materials (${analysis.aggregatedMaterials.length})`, icon: Package },
              { id: 'labor', label: `Labor (${analysis.dailyLaborLogs.length})`, icon: Users },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as DrawerTab)}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-black text-white'
                      : 'text-[#5A4735] hover:text-[#1E1A16]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Top 3 Crisp White Summary Tiles */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-white p-3.5 rounded-2xl border border-[#EBE3D6]">
              <span className="text-[11px] font-semibold text-[#7A634C] block">Materials</span>
              <span className="text-base sm:text-lg font-extrabold text-[#4C247A] tabular-nums mt-0.5 block truncate">
                {formatCurrency(analysis.actualMaterials, currency)}
              </span>
              <span className="text-[11px] text-[#8B6F52] tabular-nums block mt-0.5">
                {analysis.materialsShareOfTotal}% of spend
              </span>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-[#EBE3D6]">
              <span className="text-[11px] font-semibold text-[#7A634C] block">Labor &amp; Wages</span>
              <span className="text-base sm:text-lg font-extrabold text-[#7D2239] tabular-nums mt-0.5 block truncate">
                {formatCurrency(analysis.actualLabor, currency)}
              </span>
              <span className="text-[11px] text-[#8B6F52] tabular-nums block mt-0.5">
                {analysis.laborShareOfTotal}% of spend
              </span>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-[#EBE3D6]">
              <span className="text-[11px] font-semibold text-[#7A634C] block">Total Expenses</span>
              <span className="text-base sm:text-lg font-extrabold text-[#1E1A16] tabular-nums mt-0.5 block truncate">
                {formatCurrency(analysis.totalExpenses, currency)}
              </span>
              <span className="text-[11px] text-[#8B6F52] tabular-nums block mt-0.5">
                {analysis.burnPercent}% of budget
              </span>
            </div>
          </div>

          {activeTab === 'overview' && (
            <>
              {/* Proportional Cost Split Meter */}
              <div className="bg-white p-4 rounded-2xl border border-[#EBE3D6] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#6E563F] flex items-center gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5 text-[#8B6F52]" />
                    <span>Direct Cost Composition</span>
                  </span>
                  {analysis.directMatLabTotal > 0 ? (
                    <span className="text-[11px] font-bold text-[#1E1A16] tabular-nums">
                      Mat {analysis.materialRatioOfDirect}% · Lab {analysis.laborRatioOfDirect}%
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#8B6F52]">No direct logs yet</span>
                  )}
                </div>

                {/* Stacked Bar */}
                <div className="w-full h-3 bg-[#EFE7DB] rounded-full overflow-hidden flex">
                  {analysis.materialsShareOfTotal > 0 && (
                    <div
                      className="h-full bg-[#9F6CE0] transition-all duration-300"
                      style={{ width: `${analysis.materialsShareOfTotal}%` }}
                      title={`Materials: ${analysis.materialsShareOfTotal}%`}
                    />
                  )}
                  {analysis.laborShareOfTotal > 0 && (
                    <div
                      className="h-full bg-[#D14D72] transition-all duration-300"
                      style={{ width: `${analysis.laborShareOfTotal}%` }}
                      title={`Labor & Wages: ${analysis.laborShareOfTotal}%`}
                    />
                  )}
                  {analysis.siteOpsShareOfTotal > 0 && (
                    <div
                      className="h-full bg-[#E5A93B] transition-all duration-300"
                      style={{ width: `${analysis.siteOpsShareOfTotal}%` }}
                      title={`Site Ops & Overhead: ${analysis.siteOpsShareOfTotal}%`}
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#9F6CE0] inline-block" />
                    <span className="text-[#5A4735] font-semibold">
                      Materials ({analysis.materialsShareOfTotal}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D14D72] inline-block" />
                    <span className="text-[#5A4735] font-semibold">
                      Labor ({analysis.laborShareOfTotal}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E5A93B] inline-block" />
                    <span className="text-[#5A4735] font-semibold">
                      Site Ops &amp; Sup ({analysis.siteOpsShareOfTotal}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Quoted vs Actual Recharts Bar Chart */}
              <div className="bg-white p-4 rounded-2xl border border-[#EBE3D6] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#6E563F]">
                      Quoted Allowance vs. Actual Site Spend
                    </h3>
                    <p className="text-[11px] text-[#8B6F52]">
                      Comparing approved quotation budgets against logged site costs
                    </p>
                  </div>
                </div>

                <div className="h-[175px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analysis.chartData}
                      margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFE7DA" />
                      <XAxis
                        dataKey="category"
                        tick={{ fontSize: 11, fill: '#5A4735', fontWeight: 700 }}
                        axisLine={{ stroke: '#EFE7DA' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#8B6F52', fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(val: number) =>
                          val >= 1000 ? `${currency}${Math.round(val / 1000)}k` : `${currency}${val}`
                        }
                      />
                      <Tooltip
                        cursor={{ fill: '#FCF9F3' }}
                        content={({ active, payload, label }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const quoted = Number(payload.find(p => p.dataKey === 'Quoted')?.value || 0);
                          const actual = Number(payload.find(p => p.dataKey === 'Actual')?.value || 0);
                          const variance = quoted - actual;
                          return (
                            <div className="bg-white border border-[#E7DEC9] rounded-xl px-3 py-2 shadow-md text-xs space-y-1">
                              <div className="font-extrabold text-[#1E1A16]">{label}</div>
                              <div className="text-[11px] space-y-0.5 tabular-nums">
                                <div className="flex justify-between gap-4">
                                  <span className="text-[#7A634C]">Quoted Budget:</span>
                                  <strong className="text-[#1E1A16]">{formatCurrency(quoted, currency)}</strong>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span className="text-[#7A634C]">Actual Spend:</span>
                                  <strong className="text-[#0E7C47]">{formatCurrency(actual, currency)}</strong>
                                </div>
                                <div className="flex justify-between gap-4 pt-1 border-t border-[#EFE7DA]">
                                  <span className="text-[#7A634C]">Variance:</span>
                                  <strong className={variance >= 0 ? 'text-[#0E7C47]' : 'text-[#C0281B]'}>
                                    {variance >= 0 ? `${formatCurrency(variance, currency)} left` : `+${formatCurrency(Math.abs(variance), currency)} over`}
                                  </strong>
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                      <Bar dataKey="Quoted" fill="#D9CEBC" radius={[6, 6, 0, 0]} maxBarSize={36} />
                      <Bar dataKey="Actual" fill="#0E7C47" radius={[6, 6, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Side-by-Side Material vs Labor Variance Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-[#EBE3D6] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E4D4F4] text-[#4C247A] text-[11px] font-bold">
                      Materials &amp; Flora
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('materials')}
                      className="text-[11px] font-bold text-[#4C247A] hover:underline cursor-pointer"
                    >
                      View items →
                    </button>
                  </div>
                  <div className="space-y-1 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#7A634C]">Quoted Materials:</span>
                      <strong className="text-[#1E1A16]">{formatCurrency(analysis.quotedMaterials, currency)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7A634C]">Logged Site Usage:</span>
                      <strong className="text-[#4C247A]">{formatCurrency(analysis.actualMaterials, currency)}</strong>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-[#F4EDE1]">
                      <span className="text-[#7A634C]">Remaining Buffer:</span>
                      <strong className={analysis.quotedMaterials - analysis.actualMaterials >= 0 ? 'text-[#0E7C47]' : 'text-[#C0281B]'}>
                        {formatCurrency(analysis.quotedMaterials - analysis.actualMaterials, currency)}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-[#EBE3D6] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F7D7DF] text-[#7D2239] text-[11px] font-bold">
                      Labor &amp; Crew
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('labor')}
                      className="text-[11px] font-bold text-[#7D2239] hover:underline cursor-pointer"
                    >
                      View logs →
                    </button>
                  </div>
                  <div className="space-y-1 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#7A634C]">Quoted Labor:</span>
                      <strong className="text-[#1E1A16]">{formatCurrency(analysis.quotedLabor, currency)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#7A634C]">Actual Wages Paid:</span>
                      <strong className="text-[#7D2239]">{formatCurrency(analysis.actualLabor, currency)}</strong>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-[#F4EDE1]">
                      <span className="text-[#7A634C]">Remaining Buffer:</span>
                      <strong className={analysis.quotedLabor - analysis.actualLabor >= 0 ? 'text-[#0E7C47]' : 'text-[#C0281B]'}>
                        {formatCurrency(analysis.quotedLabor - analysis.actualLabor, currency)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Site Ops & Overhead Reconciliation */}
              <div className="bg-white p-4 rounded-2xl border border-[#EBE3D6] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#6E563F]">
                    Site Ops, Supervision &amp; Other Direct Costs
                  </h4>
                  <span className="text-xs font-extrabold text-[#1E1A16] tabular-nums">
                    {formatCurrency(analysis.siteOpsAndOther, currency)}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] tabular-nums">
                  <div className="px-3 py-2 rounded-xl bg-[#FCF9F3] border border-[#EFE7DA]">
                    <span className="text-[#7A634C] block">Supervisor Allocation</span>
                    <strong className="text-[#1E1A16]">{formatCurrency(analysis.supervisorCost, currency)}</strong>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-[#FCF9F3] border border-[#EFE7DA]">
                    <span className="text-[#7A634C] block">Fuel &amp; Transport</span>
                    <strong className="text-[#1E1A16]">
                      {formatCurrency(analysis.fin.expenseBreakdown.fuelTotal + analysis.fin.expenseBreakdown.transportExpensesTotal, currency)}
                    </strong>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-[#FCF9F3] border border-[#EFE7DA]">
                    <span className="text-[#7A634C] block">Food, Tea &amp; Tools</span>
                    <strong className="text-[#1E1A16]">
                      {formatCurrency(
                        analysis.fin.expenseBreakdown.teaSnacksTotal +
                          analysis.fin.expenseBreakdown.foodMealsTotal +
                          analysis.fin.expenseBreakdown.consumablesTotal +
                          analysis.fin.expenseBreakdown.miscExpensesTotal,
                        currency
                      )}
                    </strong>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'materials' && (
            <div className="space-y-4">
              {/* Actual Site Material Usage */}
              <div className="bg-white rounded-2xl border border-[#EBE3D6] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#EFE7DA] flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold text-[#1E1A16]">
                      Logged Site Materials &amp; Flora
                    </h4>
                    <p className="text-[11px] text-[#8B6F52]">
                      Aggregated from daily site operation logs
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#4C247A] tabular-nums">
                    {formatCurrency(analysis.actualMaterials, currency)}
                  </span>
                </div>

                {analysis.aggregatedMaterials.length > 0 ? (
                  <div className="divide-y divide-[#F4EDE1]">
                    {analysis.aggregatedMaterials.map(item => (
                      <div key={`${item.name}-${item.unit}`} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-[#1E1A16] truncate">{item.name}</div>
                          <div className="text-[11px] text-[#8B6F52] tabular-nums mt-0.5">
                            {item.quantity} {item.unit} · {item.logCount} log{item.logCount > 1 ? 's' : ''}
                            {item.lastDate ? ` · Last: ${item.lastDate}` : ''}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-extrabold text-[#1E1A16] tabular-nums">
                            {formatCurrency(item.totalValue, currency)}
                          </div>
                          <div className="text-[10px] text-[#8B6F52] tabular-nums">
                            {analysis.actualMaterials > 0
                              ? `${Math.round((item.totalValue / analysis.actualMaterials) * 100)}% of materials`
                              : '0%'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-[#8B6F52]">
                    No daily material consumption entries logged yet for this site.
                  </div>
                )}
              </div>

              {/* Quoted Material Allowance Reference */}
              <div className="bg-white rounded-2xl border border-[#EBE3D6] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#EFE7DA] flex items-center justify-between bg-[#FCF9F3]">
                  <h4 className="text-xs font-bold text-[#6E563F]">
                    Quotation Material &amp; Plant Schedule
                  </h4>
                  <span className="text-xs font-extrabold text-[#1E1A16] tabular-nums">
                    {formatCurrency(analysis.quotedMaterials, currency)}
                  </span>
                </div>

                {analysis.quotedMaterialItems.length > 0 ? (
                  <div className="divide-y divide-[#F4EDE1]">
                    {analysis.quotedMaterialItems.map(item => (
                      <div key={item.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#1E1A16] truncate">{item.name}</div>
                          <div className="text-[11px] text-[#8B6F52] tabular-nums">
                            {item.quantity} {item.unit} @ {formatCurrency(item.unitPrice, currency)}
                          </div>
                        </div>
                        <span className="font-bold text-[#1E1A16] tabular-nums shrink-0">
                          {formatCurrency(item.total || item.quantity * item.unitPrice, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-5 text-center text-xs text-[#8B6F52]">
                    No quoted material line items available.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'labor' && (
            <div className="space-y-4">
              {/* Crew & Wage Summary */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-white p-3 rounded-2xl border border-[#EBE3D6]">
                  <span className="text-[10px] font-bold text-[#7A634C] block">Skilled Wages</span>
                  <span className="text-sm font-extrabold text-[#1E1A16] tabular-nums mt-0.5 block">
                    {formatCurrency(analysis.skilledWagesTotal, currency)}
                  </span>
                  <span className="text-[10px] text-[#8B6F52] tabular-nums">
                    {analysis.skilledManDays} man-days
                  </span>
                </div>
                <div className="bg-white p-3 rounded-2xl border border-[#EBE3D6]">
                  <span className="text-[10px] font-bold text-[#7A634C] block">Unskilled Wages</span>
                  <span className="text-sm font-extrabold text-[#1E1A16] tabular-nums mt-0.5 block">
                    {formatCurrency(analysis.unskilledWagesTotal, currency)}
                  </span>
                  <span className="text-[10px] text-[#8B6F52] tabular-nums">
                    {analysis.unskilledManDays} man-days
                  </span>
                </div>
                <div className="bg-white p-3 rounded-2xl border border-[#EBE3D6]">
                  <span className="text-[10px] font-bold text-[#7A634C] block">Contract Labor</span>
                  <span className="text-sm font-extrabold text-[#1E1A16] tabular-nums mt-0.5 block">
                    {formatCurrency(analysis.contractLaborTotal, currency)}
                  </span>
                  <span className="text-[10px] text-[#8B6F52] tabular-nums">
                    Subcontracted crew
                  </span>
                </div>
              </div>

              {/* Daily Labor Log */}
              <div className="bg-white rounded-2xl border border-[#EBE3D6] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#EFE7DA] flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold text-[#1E1A16]">
                      Daily Crew &amp; Wage Entries
                    </h4>
                    <p className="text-[11px] text-[#8B6F52]">
                      Skilled, unskilled, and contract crew payout per day
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#7D2239] tabular-nums">
                    {formatCurrency(analysis.actualLabor, currency)}
                  </span>
                </div>

                {analysis.dailyLaborLogs.length > 0 ? (
                  <div className="divide-y divide-[#F4EDE1]">
                    {analysis.dailyLaborLogs.map(entry => (
                      <div key={entry.id} className="px-4 py-3 space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#1E1A16] tabular-nums">{entry.date}</span>
                          <span className="font-extrabold text-[#7D2239] tabular-nums">
                            {formatCurrency(entry.totalPay, currency)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#7A634C] tabular-nums">
                          {entry.skilledCount > 0 && (
                            <span>
                              Skilled ({entry.skilledCount}): <strong className="text-[#1E1A16]">{formatCurrency(entry.skilledPay, currency)}</strong>
                            </span>
                          )}
                          {entry.unskilledCount > 0 && (
                            <span>
                              Unskilled ({entry.unskilledCount}): <strong className="text-[#1E1A16]">{formatCurrency(entry.unskilledPay, currency)}</strong>
                            </span>
                          )}
                          {entry.contractAmt > 0 && (
                            <span>
                              Contract{entry.contractTeam ? ` (${entry.contractTeam})` : ''}:{' '}
                              <strong className="text-[#1E1A16]">{formatCurrency(entry.contractAmt, currency)}</strong>
                            </span>
                          )}
                        </div>
                        {entry.workSummary && (
                          <p className="text-[11px] text-[#8B6F52] line-clamp-1">{entry.workSummary}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-[#8B6F52]">
                    No daily crew or wage entries logged yet for this site.
                  </div>
                )}
              </div>

              {/* Quoted Labor Reference */}
              <div className="bg-white rounded-2xl border border-[#EBE3D6] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#EFE7DA] flex items-center justify-between bg-[#FCF9F3]">
                  <h4 className="text-xs font-bold text-[#6E563F]">
                    Quotation Labor Allowance
                  </h4>
                  <span className="text-xs font-extrabold text-[#1E1A16] tabular-nums">
                    {formatCurrency(analysis.quotedLabor, currency)}
                  </span>
                </div>

                {analysis.quotedLaborItems.length > 0 ? (
                  <div className="divide-y divide-[#F4EDE1]">
                    {analysis.quotedLaborItems.map(item => (
                      <div key={item.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#1E1A16] truncate">{item.name}</div>
                          <div className="text-[11px] text-[#8B6F52] tabular-nums">
                            {item.quantity} {item.unit} @ {formatCurrency(item.unitPrice, currency)}
                          </div>
                        </div>
                        <span className="font-bold text-[#1E1A16] tabular-nums shrink-0">
                          {formatCurrency(item.total || item.quantity * item.unitPrice, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-5 text-center text-xs text-[#8B6F52]">
                    No quoted labor line items available.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky White Footer */}
        <div className="px-5 py-3.5 bg-white border-t border-[#EFE7DA] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => PnlExportService.exportProjectPnLToCsv(project, currency)}
            className="px-3.5 py-2 text-xs font-bold text-[#0E7C47] bg-[#DCF7E8] hover:bg-[#C6F0D9] border border-[#ADE8C7] rounded-full transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullInspect(project);
              }}
              className="px-3.5 py-2 text-xs font-bold text-[#2A241E] bg-[#FCF9F3] hover:bg-[#F5EFE3] border border-[#E4DBCE] rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              Full Audit
            </button>
            <button
              type="button"
              onClick={() => {
                const id = project.id;
                onClose();
                onOpenDailyOps(id);
              }}
              className="px-4 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Open Daily Ops</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
