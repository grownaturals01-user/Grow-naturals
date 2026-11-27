import React from 'react';
import { useFinance } from '../../context/FinanceContext';
import { LoanManagementView } from './LoanManagementView';
import { formatCurrency } from '../../utils/calculations';
import {
  Coins,
  Car,
  User,
  LayoutDashboard,
  CalendarDays,
  ShieldCheck,
  Building2,
  Sparkles,
  ArrowUpRight
} from 'lucide-react';
import { LoanSubTab } from '../../types/finance';

export const LoanManagementMasterView: React.FC = () => {
  const {
    goldLoans,
    carLoans,
    personalLoans,
    totalLoanOutstanding,
    totalGoldWeightGrams,
    activeLoanTab,
    setActiveLoanTab,
  } = useFinance();

  // Navigation tab items matching the floating pill design
  const loanTabs: { id: LoanSubTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[] = [
    {
      id: 'all',
      label: 'Portfolio Overview',
      icon: LayoutDashboard,
      badge: `${goldLoans.length + carLoans.length + personalLoans.length} Active`,
    },
    {
      id: 'gold',
      label: 'Gold Loans',
      icon: Coins,
      badge: `${totalGoldWeightGrams.toFixed(0)}g Pledged`,
    },
    {
      id: 'car',
      label: 'Car Loans (EMIs)',
      icon: Car,
      badge: `${carLoans.length} Vehicles`,
    },
    {
      id: 'personal',
      label: 'Personal Loans',
      icon: User,
      badge: `${personalLoans.length} Loans`,
    },
    {
      id: 'emi',
      label: 'Upcoming EMI & Dues',
      icon: CalendarDays,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Floating Pill Sub-Navigation Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-2.5 sm:px-4 sm:py-3 rounded-[24px] border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <nav className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 no-scrollbar bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF]">
          {loanTabs.map(tab => {
            const isActive = activeLoanTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveLoanTab(tab.id)}
                className={`relative px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-black text-white shadow-2xs font-bold'
                    : 'text-[#5C6661] hover:text-[#1E2522] hover:bg-white/70'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isActive ? 'text-[#A7E3BF]' : 'text-[#6B726E]'}`} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      isActive
                        ? 'bg-white/15 text-[#A7E3BF]'
                        : 'bg-[#E8E2D7] text-[#5C6661]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Summary Pill on Right */}
        <div className="flex items-center gap-3 px-2 shrink-0 self-end md:self-auto">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-neutral-400 font-semibold uppercase tracking-wider text-[10px]">
              Total Debt:
            </span>
            <span className="font-extrabold text-neutral-900 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-lg">
              {formatCurrency(totalLoanOutstanding)}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1 text-[11px] text-neutral-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Strict Interest/Principal Ledger</span>
          </div>
        </div>
      </div>

      {/* Main Loan Management Content */}
      <LoanManagementView />
    </div>
  );
};
