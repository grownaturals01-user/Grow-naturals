import React, { useMemo, useState, useRef, useEffect } from 'react';
import { SlidersVertical, ArrowUpRight, Check } from 'lucide-react';
import { LandscapingProject } from '../../types/landscaping';
import { formatCurrency } from '../../utils/calculations';

export interface IncomeExpenseTransaction {
  id: string;
  date: string;
  type: 'received' | 'expense' | 'transfer';
  amount: number;
  projectId?: string;
  projectCode?: string;
  projectTitle?: string;
}

interface IncomeVsExpenseCardProps {
  transactions: IncomeExpenseTransaction[];
  projects: LandscapingProject[];
  currency: string;
  onExpandClick?: () => void;
}

interface ChartDatum {
  key: string;
  label: string;
  tooltipLabel: string;
  income: number;
  expense: number;
  showAxisLabel: boolean;
}

type GroupingMode = 'timeline' | 'monthly' | 'project';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatShortDate(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return dateStr || 'Date';
  const monthIdx = parseInt(dateStr.slice(5, 7), 10) - 1;
  const day = parseInt(dateStr.slice(8, 10), 10);
  const m = MONTH_NAMES[monthIdx] || dateStr.slice(5, 7);
  return `${m} ${isNaN(day) ? '' : day}`.trim();
}

function formatMonthLabel(ym: string): string {
  if (!ym || ym.length < 7) return ym;
  const monthIdx = parseInt(ym.slice(5, 7), 10) - 1;
  return MONTH_NAMES[monthIdx] || ym;
}

function buildSmoothPath(
  pts: Array<{ x: number; y: number }>,
  minY: number,
  maxY: number
): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;

  const clampY = (y: number) => Math.max(minY, Math.min(maxY, y));
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const tension = 0.28;
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = clampY(p1.y + (p2.y - p0.y) * tension);
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = clampY(p2.y - (p3.y - p1.y) * tension);

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  return d;
}

export const IncomeVsExpenseCard: React.FC<IncomeVsExpenseCardProps> = ({
  transactions,
  projects,
  currency,
  onExpandClick,
}) => {
  const [groupingMode, setGroupingMode] = useState<GroupingMode>('timeline');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const filterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setShowFilterMenu(false);
      }
    };
    if (showFilterMenu) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showFilterMenu]);

  const scopedTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (tx.type === 'transfer') return false;
      if (selectedProjectId !== 'all' && tx.projectId !== selectedProjectId) return false;
      return tx.amount > 0;
    });
  }, [transactions, selectedProjectId]);

  const chartSeries = useMemo<ChartDatum[]>(() => {
    if (groupingMode === 'project') {
      const targetProjects =
        selectedProjectId !== 'all'
          ? projects.filter((p) => p.id === selectedProjectId)
          : projects.slice(0, 7);

      const list: ChartDatum[] = targetProjects.map((p) => {
        const code = p.convertedProjectId || p.code;
        let inc = 0;
        let exp = 0;
        transactions.forEach((tx) => {
          if (tx.projectId !== p.id) return;
          if (tx.type === 'received') inc += tx.amount;
          else if (tx.type === 'expense') exp += tx.amount;
        });
        return {
          key: p.id,
          label: code,
          tooltipLabel: `${code} · ${p.title}`,
          income: inc,
          expense: exp,
          showAxisLabel: true,
        };
      });

      if (list.length === 1) {
        return [
          { ...list[0], key: `${list[0].key}-start`, showAxisLabel: false },
          list[0],
        ];
      }
      return list;
    }

    if (groupingMode === 'monthly') {
      const monthMap = new Map<string, { income: number; expense: number }>();
      let latestYm = '2026-11';

      scopedTransactions.forEach((tx) => {
        const ym = (tx.date || '').slice(0, 7);
        if (!/^\d{4}-\d{2}$/.test(ym)) return;
        if (ym > latestYm) latestYm = ym;
        const curr = monthMap.get(ym) || { income: 0, expense: 0 };
        if (tx.type === 'received') curr.income += tx.amount;
        else if (tx.type === 'expense') curr.expense += tx.amount;
        monthMap.set(ym, curr);
      });

      const [endYear, endMonth] = latestYm.split('-').map(Number);
      const months: ChartDatum[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(endYear, endMonth - 1 - i, 1);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const bucket = monthMap.get(ym) || { income: 0, expense: 0 };
        months.push({
          key: ym,
          label: formatMonthLabel(ym),
          tooltipLabel: `${formatMonthLabel(ym)} ${d.getFullYear()}`,
          income: bucket.income,
          expense: bucket.expense,
          showAxisLabel: true,
        });
      }
      return months;
    }

    // Default: 'timeline' mode — group chronologically across distinct active dates
    // into up to 13 smooth buckets with 7 evenly-spaced X-axis labels
    const dateMap = new Map<string, { income: number; expense: number }>();
    scopedTransactions.forEach((tx) => {
      const d = (tx.date || '').slice(0, 10);
      if (!d) return;
      const curr = dateMap.get(d) || { income: 0, expense: 0 };
      if (tx.type === 'received') curr.income += tx.amount;
      else if (tx.type === 'expense') curr.expense += tx.amount;
      dateMap.set(d, curr);
    });

    const sortedDates = Array.from(dateMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));

    if (sortedDates.length === 0) {
      return MONTH_NAMES.slice(0, 7).map((m) => ({
        key: m,
        label: m,
        tooltipLabel: m,
        income: 0,
        expense: 0,
        showAxisLabel: true,
      }));
    }

    if (sortedDates.length <= 7) {
      return sortedDates.map(([dateStr, vals]) => ({
        key: dateStr,
        label: formatShortDate(dateStr),
        tooltipLabel: formatShortDate(dateStr),
        income: vals.income,
        expense: vals.expense,
        showAxisLabel: true,
      }));
    }

    // Bucket into 13 chronological points (indices 0,2,4,6,8,10,12 carry axis labels = 7 crisp ticks)
    const bucketCount = Math.min(13, sortedDates.length);
    const buckets: ChartDatum[] = [];
    for (let i = 0; i < bucketCount; i++) {
      const startIdx = Math.floor((i * sortedDates.length) / bucketCount);
      const endIdx = Math.floor(((i + 1) * sortedDates.length) / bucketCount);
      const slice = sortedDates.slice(startIdx, Math.max(startIdx + 1, endIdx));

      let inc = 0;
      let exp = 0;
      slice.forEach(([, v]) => {
        inc += v.income;
        exp += v.expense;
      });
      const firstDate = slice[0][0];
      const lastDate = slice[slice.length - 1][0];
      const label = formatShortDate(lastDate);
      const tooltipLabel =
        firstDate === lastDate ? label : `${formatShortDate(firstDate)} – ${label}`;

      buckets.push({
        key: `${lastDate}-${i}`,
        label,
        tooltipLabel,
        income: inc,
        expense: exp,
        showAxisLabel: bucketCount === 13 ? i % 2 === 0 : true,
      });
    }

    return buckets;
  }, [groupingMode, scopedTransactions, transactions, projects, selectedProjectId]);

  const defaultActiveIndex = useMemo(() => {
    if (chartSeries.length === 0) return 0;
    // Pick a visually centered point with both income and expense if available
    const mid = Math.floor(chartSeries.length / 2);
    let bestIdx = mid;
    let bestScore = -1;
    chartSeries.forEach((pt, idx) => {
      const hasBoth = pt.income > 0 && pt.expense > 0 ? 1 : 0;
      const distPenalty = Math.abs(idx - mid) * 0.05;
      const score = hasBoth * 10 + (pt.income + pt.expense > 0 ? 2 : 0) - distPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [chartSeries]);

  const activeIndex =
    hoveredIndex !== null && hoveredIndex < chartSeries.length
      ? hoveredIndex
      : defaultActiveIndex;

  // SVG Layout Geometry
  const svgW = 360;
  const svgH = 154;
  const plotLeft = 8;
  const plotRight = 352;
  const plotTop = 16;
  const plotBottom = 138;
  const plotHeight = plotBottom - plotTop;

  const maxValue = useMemo(() => {
    let m = 0;
    chartSeries.forEach((d) => {
      if (d.income > m) m = d.income;
      if (d.expense > m) m = d.expense;
    });
    return m > 0 ? m * 1.16 : 100;
  }, [chartSeries]);

  const coordinates = useMemo(() => {
    const n = Math.max(1, chartSeries.length);
    const stepX = n > 1 ? (plotRight - plotLeft) / (n - 1) : 0;

    const incomePts = chartSeries.map((d, idx) => {
      const x = n === 1 ? (plotLeft + plotRight) / 2 : plotLeft + idx * stepX;
      const y = plotBottom - (d.income / maxValue) * plotHeight;
      return { x, y };
    });

    const expensePts = chartSeries.map((d, idx) => {
      const x = n === 1 ? (plotLeft + plotRight) / 2 : plotLeft + idx * stepX;
      const y = plotBottom - (d.expense / maxValue) * plotHeight;
      return { x, y };
    });

    return { incomePts, expensePts };
  }, [chartSeries, maxValue, plotHeight]);

  const incomeLinePath = useMemo(
    () => buildSmoothPath(coordinates.incomePts, plotTop, plotBottom),
    [coordinates.incomePts]
  );
  const expenseLinePath = useMemo(
    () => buildSmoothPath(coordinates.expensePts, plotTop, plotBottom),
    [coordinates.expensePts]
  );

  const incomeAreaPath = useMemo(() => {
    const pts = coordinates.incomePts;
    if (pts.length === 0 || !incomeLinePath) return '';
    return `${incomeLinePath} L ${pts[pts.length - 1].x.toFixed(2)} ${plotBottom} L ${pts[0].x.toFixed(2)} ${plotBottom} Z`;
  }, [coordinates.incomePts, incomeLinePath]);

  const expenseAreaPath = useMemo(() => {
    const pts = coordinates.expensePts;
    if (pts.length === 0 || !expenseLinePath) return '';
    return `${expenseLinePath} L ${pts[pts.length - 1].x.toFixed(2)} ${plotBottom} L ${pts[0].x.toFixed(2)} ${plotBottom} Z`;
  }, [coordinates.expensePts, expenseLinePath]);

  const activeDatum = chartSeries[activeIndex] || chartSeries[0];
  const activeIncPt = coordinates.incomePts[activeIndex] || { x: 180, y: 70 };
  const activeExpPt = coordinates.expensePts[activeIndex] || { x: 180, y: 120 };
  const activeXPct = (activeIncPt.x / svgW) * 100;

  const selectedProjectName = useMemo(() => {
    if (selectedProjectId === 'all') return null;
    const p = projects.find((pr) => pr.id === selectedProjectId);
    return p ? p.convertedProjectId || p.code : null;
  }, [selectedProjectId, projects]);

  return (
    <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex flex-col justify-between gap-2 relative">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 relative z-20">
        <div className="min-w-0">
          <h3 className="text-base font-extrabold text-[#1E2522] leading-tight truncate">
            Income VS Expense
          </h3>
          {(selectedProjectName || groupingMode !== 'timeline') && (
            <p className="text-[11px] font-semibold text-[#6B726E] mt-0.5 truncate">
              {selectedProjectName ? `${selectedProjectName} · ` : ''}
              {groupingMode === 'monthly'
                ? 'Monthly View'
                : groupingMode === 'project'
                ? 'By Project'
                : 'Timeline'}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0" ref={filterRef}>
          {/* Filter / Grouping Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilterMenu((prev) => !prev)}
              title="Filter & group Income vs Expense"
              className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                showFilterMenu || selectedProjectId !== 'all' || groupingMode !== 'timeline'
                  ? 'bg-[#F7F3EC] border-[#143D2B]/35 text-[#143D2B]'
                  : 'bg-white hover:bg-[#FAF8F4] border-[#E6E8EC] text-[#333835]'
              }`}
            >
              <SlidersVertical className="w-3.5 h-3.5" strokeWidth={2} />
            </button>

            {showFilterMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-[#EAE5DC] shadow-lg p-3 space-y-3 z-30 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B726E] block mb-1.5">
                    Grouping
                  </span>
                  <div className="grid grid-cols-3 gap-1 bg-[#F7F3EC] p-1 rounded-xl">
                    {(
                      [
                        { id: 'timeline', label: 'Timeline' },
                        { id: 'monthly', label: 'Monthly' },
                        { id: 'project', label: 'Projects' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setGroupingMode(opt.id);
                          setHoveredIndex(null);
                        }}
                        className={`py-1 px-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          groupingMode === opt.id
                            ? 'bg-black text-white'
                            : 'text-[#4B524E] hover:text-black'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B726E] block mb-1.5">
                    Project Scope
                  </span>
                  <div className="max-h-36 overflow-y-auto space-y-0.5 pr-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProjectId('all');
                        setHoveredIndex(null);
                        setShowFilterMenu(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        selectedProjectId === 'all'
                          ? 'bg-[#E9F4ED] text-[#143D2B] font-bold'
                          : 'hover:bg-[#FAF8F4] text-[#3B423D]'
                      }`}
                    >
                      <span>All Projects</span>
                      {selectedProjectId === 'all' && <Check className="w-3 h-3 shrink-0" />}
                    </button>
                    {projects.map((p) => {
                      const code = p.convertedProjectId || p.code;
                      const isSel = selectedProjectId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedProjectId(p.id);
                            setHoveredIndex(null);
                            setShowFilterMenu(false);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            isSel
                              ? 'bg-[#E9F4ED] text-[#143D2B] font-bold'
                              : 'hover:bg-[#FAF8F4] text-[#3B423D]'
                          }`}
                        >
                          <span className="truncate">
                            {code} · {p.title}
                          </span>
                          {isSel && <Check className="w-3 h-3 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Open / Expand Arrow Button */}
          <button
            type="button"
            onClick={onExpandClick}
            title="Open All Transactions Ledger"
            className="w-8 h-8 rounded-full border border-[#E6E8EC] bg-white hover:bg-[#FAF8F4] text-[#333835] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Interactive Dual Spline Area Chart */}
      <div className="relative pt-10 pb-1 select-none">
        {/* Floating Tooltip Card (anchored to active data point) */}
        {activeDatum && (
          <div
            style={{
              left: `${Math.min(Math.max(activeXPct, 18), 64)}%`,
              transform: activeXPct > 60 ? 'translateX(-72%)' : 'translateX(-12%)',
            }}
            className="absolute top-0 z-10 pointer-events-none transition-all duration-150"
          >
            <div className="bg-[#F3F5F8]/95 backdrop-blur-xs border border-[#E6EAF0] rounded-xl px-3 py-1.5 shadow-[0_4px_14px_rgba(15,23,42,0.06)] space-y-0.5 whitespace-nowrap">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#3B4248]">
                <span className="w-2 h-2 rounded-full bg-[#2F80ED] shrink-0" />
                <span>Income:</span>
                <span className="font-bold text-[#1E2522] tabular-nums">
                  {formatCurrency(activeDatum.income, currency)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#3B4248]">
                <span className="w-2 h-2 rounded-full bg-[#F28B30] shrink-0" />
                <span>Expense:</span>
                <span className="font-bold text-[#1E2522] tabular-nums">
                  {formatCurrency(activeDatum.expense, currency)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* SVG Canvas */}
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-[142px] overflow-visible"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <defs>
            <linearGradient id="incomeAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="expenseAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F97316" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0.02" />
            </linearGradient>
            <pattern
              id="incomeStripePattern"
              width="8"
              height="4"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="8"
                y2="0"
                stroke="#3B82F6"
                strokeWidth="0.8"
                strokeOpacity="0.12"
              />
            </pattern>
            <pattern
              id="expenseStripePattern"
              width="8"
              height="4"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="8"
                y2="0"
                stroke="#F97316"
                strokeWidth="0.8"
                strokeOpacity="0.13"
              />
            </pattern>
          </defs>

          {/* Income Area + Striped Texture */}
          {incomeAreaPath && (
            <>
              <path d={incomeAreaPath} fill="url(#incomeAreaGrad)" />
              <path d={incomeAreaPath} fill="url(#incomeStripePattern)" />
            </>
          )}

          {/* Expense Area + Striped Texture */}
          {expenseAreaPath && (
            <>
              <path d={expenseAreaPath} fill="url(#expenseAreaGrad)" />
              <path d={expenseAreaPath} fill="url(#expenseStripePattern)" />
            </>
          )}

          {/* Subtle Baseline */}
          <line
            x1={plotLeft}
            y1={plotBottom}
            x2={plotRight}
            y2={plotBottom}
            stroke="#EFEAE0"
            strokeWidth="1"
          />

          {/* Active Vertical Dashed Guide Line */}
          {activeDatum && (
            <line
              x1={activeIncPt.x}
              y1={0}
              x2={activeIncPt.x}
              y2={plotBottom}
              stroke="#CBD5E1"
              strokeWidth="1.1"
              strokeDasharray="3 3"
            />
          )}

          {/* Income Spline Curve */}
          {incomeLinePath && (
            <path
              d={incomeLinePath}
              fill="none"
              stroke="#2F80ED"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Expense Spline Curve */}
          {expenseLinePath && (
            <path
              d={expenseLinePath}
              fill="none"
              stroke="#F28B30"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Active Hollow Marker Circles */}
          {activeDatum && (
            <>
              <circle
                cx={activeIncPt.x}
                cy={activeIncPt.y}
                r="4.2"
                fill="#FFFFFF"
                stroke="#2F80ED"
                strokeWidth="2.3"
              />
              <circle
                cx={activeExpPt.x}
                cy={activeExpPt.y}
                r="4.2"
                fill="#FFFFFF"
                stroke="#F28B30"
                strokeWidth="2.3"
              />
            </>
          )}

          {/* Invisible Interactive Hover Columns */}
          {chartSeries.map((pt, idx) => {
            const x = coordinates.incomePts[idx]?.x ?? plotLeft;
            const colW =
              chartSeries.length > 1
                ? (plotRight - plotLeft) / (chartSeries.length - 1)
                : plotRight - plotLeft;
            return (
              <rect
                key={pt.key}
                x={Math.max(0, x - colW / 2)}
                y={0}
                width={colW}
                height={svgH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(idx)}
                onClick={() => setHoveredIndex(idx)}
              />
            );
          })}
        </svg>

        {/* X-Axis Labels */}
        <div className="flex items-center justify-between px-1 pt-1 text-[11px] text-[#8A918D] font-medium">
          {chartSeries
            .map((pt, idx) => ({ pt, idx }))
            .filter(({ pt }) => pt.showAxisLabel)
            .map(({ pt, idx }) => (
              <button
                key={pt.key}
                type="button"
                onClick={() => setHoveredIndex(idx)}
                className={`cursor-pointer transition-colors whitespace-nowrap ${
                  idx === activeIndex
                    ? 'text-[#1E2522] font-bold'
                    : 'text-[#8A918D] hover:text-[#4B524E]'
                }`}
              >
                {pt.label}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
};
