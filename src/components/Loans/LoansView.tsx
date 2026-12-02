import React, { useState, useMemo } from 'react';
import {
  Coins,
  Plus,
  Gem,
  Car,
  UserCheck,
  Layers,
  ArrowUpRight,
  Flame,
  SlidersHorizontal,
  AlertTriangle,
  ShieldCheck,
  TrendingDown,
  Sparkles,
  CheckCircle2,
  Calendar,
  Clock,
  Percent,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Loan, LoanPriority } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';
import { LoanAccordionItem } from './LoanAccordionItem';
import { GoldLoanSchemesView } from '../Settings/GoldLoanSchemesView';
import { CustomDropdown } from '../Common/CustomDropdown';
import { BorrowingsOverviewDashboard } from '../Borrowings/BorrowingsOverviewDashboard';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  DARK_CTA_PILL,
} from '../../utils/cardTheme';

export const LoansView: React.FC = () => {
  const {
    loans,
    loanSubTab,
    setLoanSubTab,
    totalLoanOutstanding,
    totalGoldValuation,
    setIsAddLoanModalOpen,
    setIsLoanPaymentModalOpen,
    setSelectedLoanForPayment,
    recurringPayments,
  } = useFinance();

  const [alignmentMode, setAlignmentMode] = useState<'priority' | 'interest' | 'balance' | 'due'>(
    'priority'
  );
  const [expandedLoanIds, setExpandedLoanIds] = useState<Record<string, boolean>>({
    loan_gold_1: true, // open first loan by default
  });
  const [mainViewMode, setMainViewMode] = useState<'borrowings' | 'portfolio' | 'schemes'>('borrowings');

  const activeLoans = loans.filter((l) => l.status === 'active');
  const goldLoans = loans.filter((l) => l.type === 'gold');
  const carLoans = loans.filter((l) => l.type === 'car');
  const personalLoans = loans.filter((l) => l.type === 'personal');

  // Summary Metrics (Prompt 3 requirement: Active Loans, Outstanding, Interest Due, Upcoming Payments, Overdue Loans)
  const totalInterestDue = loans.reduce((sum, l) => {
    if (l.status === 'closed') return sum;
    if (l.monthlyInterestEstimate) return sum + l.monthlyInterestEstimate;
    // fallback daily simple: (P * R / 100) / 12
    return sum + Math.round((l.outstandingPrincipal * (l.interestRate / 100)) / 12);
  }, 0);

  const upcomingLoanPayments = recurringPayments.filter(
    (r) => r.loanId && (r.status === 'upcoming' || r.status === 'overdue')
  );
  const upcomingPaymentsTotalAmount = upcomingLoanPayments.reduce(
    (sum, r) => sum + r.expectedAmount,
    0
  );

  const overdueLoansList = loans.filter((l) => {
    if (l.status === 'closed') return false;
    const dueDate = l.nextInterestDueDate || l.nextEmiDate;
    if (!dueDate) return false;
    const today = new Date().toISOString().split('T')[0];
    return dueDate < today;
  });

  // Filter loans based on active subtab
  const activeSubtabLoans = useMemo(() => {
    if (loanSubTab === 'gold') return goldLoans;
    if (loanSubTab === 'car') return carLoans;
    if (loanSubTab === 'personal') return personalLoans;
    return loans;
  }, [loanSubTab, loans, goldLoans, carLoans, personalLoans]);

  // Priority and criteria alignment sorter
  const alignedLoans = useMemo(() => {
    return [...activeSubtabLoans].sort((a, b) => {
      if (alignmentMode === 'priority') {
        const rankA =
          a.priorityRank ??
          (a.priority === 'critical' ? 1 : a.priority === 'high' ? 2 : a.priority === 'medium' ? 3 : 4);
        const rankB =
          b.priorityRank ??
          (b.priority === 'critical' ? 1 : b.priority === 'high' ? 2 : b.priority === 'medium' ? 3 : 4);
        if (rankA !== rankB) return rankA - rankB;
        return b.interestRate - a.interestRate;
      }
      if (alignmentMode === 'interest') {
        return b.interestRate - a.interestRate;
      }
      if (alignmentMode === 'balance') {
        return b.outstandingPrincipal - a.outstandingPrincipal;
      }
      if (alignmentMode === 'due') {
        const dateA = a.nextInterestDueDate || a.nextEmiDate || '9999-12-31';
        const dateB = b.nextInterestDueDate || b.nextEmiDate || '9999-12-31';
        return dateA.localeCompare(dateB);
      }
      return 0;
    });
  }, [activeSubtabLoans, alignmentMode]);

  const toggleExpand = (id: string) => {
    setExpandedLoanIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    loans.forEach((l) => (next[l.id] = true));
    setExpandedLoanIds(next);
  };

  const collapseAll = () => {
    setExpandedLoanIds({});
  };

  const handleOpenPayment = (loan: Loan) => {
    setSelectedLoanForPayment(loan);
    setIsLoanPaymentModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-[#262422]">
              Loan &amp; Collateral Management
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b]">
              Accordion View
            </span>
          </div>
          <p className="text-xs text-[#78716c] mt-0.5">
            Priority debt avalanche, vault-pledged gold inventory, document repository, and bank jewel schemes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Main View Mode Selector (Borrowings vs Portfolio Accordion vs Schemes) */}
          <div className="flex p-1 bg-white border border-[#ebe4d8] rounded-full text-xs font-bold shadow-2xs overflow-x-auto max-w-full">
            <button
              onClick={() => setMainViewMode('borrowings')}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mainViewMode === 'borrowings'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'text-[#6b655e] hover:bg-[#faf7f2]'
              }`}
            >
              Borrowings Dashboard
            </button>
            <button
              onClick={() => setMainViewMode('portfolio')}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mainViewMode === 'portfolio'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'text-[#6b655e] hover:bg-[#faf7f2]'
              }`}
            >
              Collateral Accordion
            </button>
            <button
              onClick={() => setMainViewMode('schemes')}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mainViewMode === 'schemes'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'text-[#6b655e] hover:bg-[#faf7f2]'
              }`}
            >
              Gold Schemes
            </button>
          </div>

          <button
            onClick={() => {
              setSelectedLoanForPayment(null);
              setIsLoanPaymentModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#482a82] bg-[#f2edfc] hover:bg-[#eae2fa] border border-[#ddd3f5] rounded-full transition-colors shadow-2xs whitespace-nowrap cursor-pointer"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>Record Repayment</span>
          </button>

          <button
            onClick={() => setIsAddLoanModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#111115] hover:bg-black rounded-full shadow-2xs transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Loan</span>
          </button>
        </div>
      </div>

      {mainViewMode === 'borrowings' ? (
        <BorrowingsOverviewDashboard />
      ) : mainViewMode === 'schemes' ? (
        <GoldLoanSchemesView />
      ) : (
        <>
          {/* -------------------- 5 TOP SUMMARY CARDS (Prompt 3 requirement) -------------------- */}
          <div className={KPI_STRIP_WRAPPER}>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {/* Card 1: Active Loans */}
              <div
                onClick={() => setLoanSubTab('all')}
                className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 cursor-pointer transition-colors`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                    <Layers className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
                </div>
                <div>
                  <span className={`text-xs font-bold block ${PASTEL_KPI_THEMES.cream.title}`}>
                    Active Loans
                  </span>
                  <div className={`text-xl sm:text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                    {activeLoans.length}
                  </div>
                  <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.cream.sub}`}>
                    {goldLoans.length} Gold · {carLoans.length} Car · {personalLoans.length} Personal
                  </div>
                </div>
              </div>

              {/* Card 2: Total Outstanding */}
              <div className={`${PASTEL_KPI_THEMES.lavender.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.lavender.iconCircle}`}>
                    <Coins className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
                </div>
                <div>
                  <span className={`text-xs font-bold block ${PASTEL_KPI_THEMES.lavender.title}`}>
                    Total Outstanding
                  </span>
                  <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.lavender.value}`}>
                    {formatRupee(totalLoanOutstanding)}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.lavender.sub}`}>Total principal liability</div>
                </div>
              </div>

              {/* Card 3: Interest Due */}
              <div className={`${PASTEL_KPI_THEMES.peach.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.peach.iconCircle}`}>
                    <Percent className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.peach.arrow}`} />
                </div>
                <div>
                  <span className={`text-xs font-bold block ${PASTEL_KPI_THEMES.peach.title}`}>
                    Monthly Interest Due
                  </span>
                  <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.peach.value}`}>
                    {formatRupee(totalInterestDue)}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.peach.sub}`}>Daily simple interest accrual</div>
                </div>
              </div>

              {/* Card 4: Upcoming Payments */}
              <div className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                    <Calendar className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
                </div>
                <div>
                  <span className={`text-xs font-bold block ${PASTEL_KPI_THEMES.sky.title}`}>
                    Upcoming Due
                  </span>
                  <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.sky.value}`}>
                    {upcomingLoanPayments.length > 0
                      ? formatRupee(upcomingPaymentsTotalAmount)
                      : formatRupee(totalInterestDue)}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.sky.sub}`}>
                    Next 30 days commitments
                  </div>
                </div>
              </div>

              {/* Card 5: Overdue Loans */}
              {(() => {
                const overdueTheme = overdueLoansList.length > 0 ? PASTEL_KPI_THEMES.rose : PASTEL_KPI_THEMES.mint;
                return (
                  <div className={`col-span-2 sm:col-span-1 lg:col-span-1 ${overdueTheme.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                    <div className="flex items-center justify-between">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${overdueTheme.iconCircle}`}>
                        <Clock className="w-4 h-4" />
                      </div>
                      <ArrowUpRight className={`w-3.5 h-3.5 ${overdueTheme.arrow}`} />
                    </div>
                    <div>
                      <span className={`text-xs font-bold block ${overdueTheme.title}`}>
                        Overdue Status
                      </span>
                      <div className={`text-xl sm:text-2xl font-black mt-0.5 ${overdueTheme.value}`}>
                        {overdueLoansList.length === 0 ? '0 Overdue' : `${overdueLoansList.length} Delayed`}
                      </div>
                      <div className={`text-[11px] mt-0.5 ${overdueTheme.sub}`}>
                        {overdueLoansList.length === 0 ? 'All loans within grace period' : 'Action needed to avoid penalty'}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Subtabs & Alignment Sorter Bar */}
          <div className="bg-white rounded-[26px] border border-[#ebe4d8] p-3.5 sm:p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Category Subtabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs font-bold">
              <button
                onClick={() => setLoanSubTab('all')}
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  loanSubTab === 'all'
                    ? 'bg-[#111115] text-white shadow-2xs'
                    : 'text-[#6b655e] hover:bg-[#faf7f2]'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>All ({loans.length})</span>
              </button>

              <button
                onClick={() => setLoanSubTab('gold')}
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  loanSubTab === 'gold'
                    ? `${PASTEL_KPI_THEMES.cream.pill}`
                    : 'text-[#6b655e] hover:bg-[#faf7f2]'
                }`}
              >
                <Gem className="w-3 h-3 text-[#6b5122]" />
                <span>Gold Loans ({goldLoans.length})</span>
              </button>

              <button
                onClick={() => setLoanSubTab('car')}
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  loanSubTab === 'car'
                    ? `${PASTEL_KPI_THEMES.sky.pill}`
                    : 'text-[#6b655e] hover:bg-[#faf7f2]'
                }`}
              >
                <Car className="w-3 h-3 text-[#1d4d7a]" />
                <span>Car Loans ({carLoans.length})</span>
              </button>

              <button
                onClick={() => setLoanSubTab('personal')}
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  loanSubTab === 'personal'
                    ? `${PASTEL_KPI_THEMES.lavender.pill}`
                    : 'text-[#6b655e] hover:bg-[#faf7f2]'
                }`}
              >
                <UserCheck className="w-3 h-3 text-[#482a82]" />
                <span>Personal ({personalLoans.length})</span>
              </button>
            </div>

            {/* Sorter & Expand/Collapse All */}
            <div className="flex items-center gap-2 self-end sm:self-auto text-xs font-bold">
              <div className="flex items-center gap-1.5 w-60">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#78716c] shrink-0" />
                <span className="text-[#78716c] hidden md:inline shrink-0">Sort:</span>
                <CustomDropdown
                  value={alignmentMode}
                  options={[
                    { value: 'priority', label: 'Priority Rank (Critical First)' },
                    { value: 'interest', label: 'Interest Rate (High to Low)' },
                    { value: 'balance', label: 'Outstanding Balance (High to Low)' },
                    { value: 'due', label: 'Next Due Date (Earliest First)' },
                  ]}
                  onChange={(val) => setAlignmentMode(val as any)}
                  align="right"
                  buttonClassName="py-1"
                />
              </div>

              <div className="flex items-center gap-1 border-l border-[#ece5db] pl-2">
                <button
                  type="button"
                  onClick={expandAll}
                  className="px-2 py-1 text-[11px] text-[#78716c] hover:text-[#262422]"
                >
                  Expand All
                </button>
                <span className="text-stone-300">·</span>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="px-2 py-1 text-[11px] text-[#78716c] hover:text-[#262422]"
                >
                  Collapse All
                </button>
              </div>
            </div>
          </div>

          {/* -------------------- ACCORDION LIST (Prompt 3 requirement) -------------------- */}
          <div className="space-y-3">
            {alignedLoans.map((loan) => (
              <LoanAccordionItem
                key={loan.id}
                loan={loan}
                isExpanded={!!expandedLoanIds[loan.id]}
                onToggle={() => toggleExpand(loan.id)}
                onOpenPaymentModal={handleOpenPayment}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
