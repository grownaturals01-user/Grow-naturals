import React from 'react';
import { useProjects } from '../../context/ProjectContext';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import {
  TrendingUp,
  Banknote,
  PiggyBank,
  HardHat,
  Clock,
  ArrowUpRight,
  Pencil,
  Coins
} from 'lucide-react';

export type KpiDisplayMode = 'cards' | 'compact' | 'collapsed';

interface KpiOverviewProps {
  isCompact?: boolean;
  mode?: KpiDisplayMode;
  onExpand?: () => void;
  onOpenNewProject?: () => void;
}

export const KpiOverview: React.FC<KpiOverviewProps> = ({
  isCompact,
  mode = isCompact ? 'compact' : 'cards',
  onExpand,
  onOpenNewProject
}) => {
  const { projects, currency, setCurrentView } = useProjects();

  let totalContractValue = 0;
  let totalCollected = 0;
  let totalExpenses = 0;
  let totalOutstanding = 0;
  let completedCount = 0;
  let activeCount = 0;

  projects.forEach(p => {
    const fin = calculateProjectFinancials(p);
    totalContractValue += fin.totalContractValue;
    totalCollected += fin.totalCollected;
    totalExpenses += fin.totalExpenses;
    totalOutstanding += fin.outstandingReceivable;
    if (p.currentStage === 'settlement' && p.step7Settlement?.isCompleted) {
      completedCount++;
    } else {
      activeCount++;
    }
  });

  const netRealizedProfit = totalCollected - totalExpenses;
  const overallMargin = totalContractValue > 0 ? ((totalContractValue - totalExpenses) / totalContractValue) * 100 : 0;
  const collectedPct = totalContractValue > 0 ? Math.round((totalCollected / totalContractValue) * 100) : 0;

  const cardsData = [
    {
      title: 'Total Project Value',
      value: formatCurrency(totalContractValue, currency),
      subtext: '+18% vs last quarter',
      bgClass: 'bg-[#FCF3E1] border border-[#F3E5C8] text-[#1E1A14]',
      iconClass: 'text-[#6B4E1B]',
      icon: TrendingUp,
      onClick: () => setCurrentView('pnl-matrix')
    },
    {
      title: 'Payments Collected',
      value: formatCurrency(totalCollected, currency),
      subtext: `${collectedPct}% collected (labor & materials)`,
      bgClass: 'bg-[#E9F2FC] border border-[#D6E6F9] text-[#102438]',
      iconClass: 'text-[#1B4D7E]',
      icon: Banknote,
      onClick: () => setCurrentView('daily-ledger')
    },
    {
      title: 'Realized Net Profit',
      value: formatCurrency(netRealizedProfit, currency),
      subtext: `${Math.round(overallMargin)}% operational margin`,
      bgClass: 'bg-[#E2F2E8] border border-[#CBE4D4] text-[#123825]',
      iconClass: 'text-[#185437]',
      icon: PiggyBank,
      onClick: () => setCurrentView('pnl-matrix')
    },
    {
      title: 'Active Job Sites',
      value: `${activeCount} Projects`,
      subtext: `${completedCount} projects settled`,
      bgClass: 'bg-[#FCECE2] border border-[#F5D8C6] text-[#2B150C]',
      iconClass: 'text-[#7A3B1E]',
      icon: HardHat,
      onClick: () => setCurrentView('dashboard')
    },
    {
      title: 'Outstanding Receivables',
      value: formatCurrency(totalOutstanding, currency),
      subtext: 'Pending milestone claims',
      bgClass: 'bg-[#EFEBFB] border border-[#DFD8F7] text-[#1E143B]',
      iconClass: 'text-[#42307D]',
      icon: Clock,
      onClick: () => setCurrentView('pnl-matrix')
    },
    {
      title: 'Accrued Site Costs',
      value: formatCurrency(totalExpenses, currency),
      subtext: 'Field labor & material receipts',
      bgClass: 'bg-[#FAE8EC] border border-[#F2D1D9] text-[#2B0D15]',
      iconClass: 'text-[#7D263A]',
      icon: Coins,
      onClick: () => setCurrentView('daily-ledger')
    }
  ];

  return (
    <div className="bg-white border border-[#EAE5DC] rounded-[26px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] mb-6 transition-all">
      <div className="flex items-center justify-between mb-4 sm:mb-5 pb-3.5 border-b border-[#F1EDE5]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-[#A7E3BF]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522] tracking-tight">
                Business Summary
              </h3>
              <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#D3E9DB]">
                Live Overview
              </span>
            </div>
            <p className="text-xs text-[#6B726E] font-medium hidden sm:block">
              Key operational and financial indicators across all landscaping sites
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentView('pnl-matrix')}
            title="Inspect P&L Analytics"
            className="h-9 px-3.5 rounded-full bg-[#F7F3EC] border border-[#E6DFD3] hover:bg-[#EFE9DF] text-[#5E4B3C] font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5 text-[#5E4B3C]" />
            <span className="hidden sm:inline">P&L Matrix</span>
          </button>
        </div>
      </div>

      {/* 6 Soft Pastel Metric Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {cardsData.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              onClick={card.onClick}
              className={`${card.bgClass} rounded-[22px] p-4 sm:p-5 cursor-pointer relative overflow-hidden transition-all hover:shadow-xs group flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                  <Icon className={`w-4 h-4 ${card.iconClass}`} strokeWidth={2.2} />
                </div>
                <div className="w-7 h-7 rounded-full bg-white/80 group-hover:bg-white flex items-center justify-center transition-colors">
                  <ArrowUpRight className={`w-3.5 h-3.5 ${card.iconClass}`} />
                </div>
              </div>

              <div className="space-y-0.5 min-w-0">
                <span className="text-xs font-semibold tracking-tight block truncate opacity-85">
                  {card.title}
                </span>
                <div className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight truncate tabular-nums">
                  {card.value}
                </div>
                <div className="text-[11px] font-medium opacity-75 truncate mt-1">
                  {card.subtext}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
