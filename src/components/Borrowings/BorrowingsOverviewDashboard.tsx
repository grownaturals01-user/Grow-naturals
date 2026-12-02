import React, { useState, useMemo, useEffect } from 'react';
import {
  Coins,
  Plus,
  ArrowUpRight,
  User,
  Building2,
  Landmark,
  Percent,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  Search,
  Filter,
  Layers,
  Sparkles,
  HelpCircle,
  ChevronRight,
  TrendingDown,
  RotateCcw,
  FileSpreadsheet,
  Award,
  Wallet,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import {
  BorrowingLoan,
  LenderProfile,
  LenderType,
  InterestFrequency,
  BorrowingRepaymentLog,
  RevisedRateEntry,
  BorrowingDocument,
  STORAGE_BORROWINGS_KEY,
  STORAGE_LENDERS_KEY,
  INITIAL_BORROWINGS,
  INITIAL_LENDERS,
} from '../../types/borrowing';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';

// Modals
import { AddBorrowingModal } from './AddBorrowingModal';
import { BorrowingRepaymentModal } from './BorrowingRepaymentModal';
import { BorrowingClosureModal } from './BorrowingClosureModal';
import { BorrowingDocumentsModal } from './BorrowingDocumentsModal';
import { RevisedRateModal } from './RevisedRateModal';
import { LenderAccountDrawer } from './LenderAccountDrawer';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
  DELETE_CIRCLE_BTN,
} from '../../utils/cardTheme';

export const BorrowingsOverviewDashboard: React.FC = () => {
  const { setActiveTab } = useFinance();

  // 1. Persistent Borrowings Loans State
  const [borrowings, setBorrowings] = useState<BorrowingLoan[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_BORROWINGS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_BORROWINGS;
  });

  // 2. Persistent Lenders Profiles State
  const [lenders, setLenders] = useState<LenderProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LENDERS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_LENDERS;
  });

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BORROWINGS_KEY, JSON.stringify(borrowings));
      localStorage.setItem(STORAGE_LENDERS_KEY, JSON.stringify(lenders));
    } catch {
      // ignore
    }
  }, [borrowings, lenders]);

  // Active Main Subtab: 'all_loans' | 'by_lender' | 'repayments_ledger'
  const [activeViewTab, setActiveViewTab] = useState<'all_loans' | 'by_lender' | 'repayments_ledger'>('all_loans');

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [lenderTypeFilter, setLenderTypeFilter] = useState<'ALL' | LenderType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'active' | 'closed' | 'overdue'>('ALL');
  const [frequencyFilter, setFrequencyFilter] = useState<'ALL' | InterestFrequency>('ALL');

  // Modals Management
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [prefilledLenderIdForAdd, setPrefilledLenderIdForAdd] = useState<string | undefined>(undefined);

  const [selectedLoanForRepay, setSelectedLoanForRepay] = useState<BorrowingLoan | null>(null);
  const [selectedLoanForClosure, setSelectedLoanForClosure] = useState<BorrowingLoan | null>(null);
  const [selectedLoanForDocs, setSelectedLoanForDocs] = useState<BorrowingLoan | null>(null);
  const [selectedLoanForRateRev, setSelectedLoanForRateRev] = useState<BorrowingLoan | null>(null);
  const [selectedLenderForDrawer, setSelectedLenderForDrawer] = useState<LenderProfile | null>(null);

  // Strategy explanation dismissed or collapsed
  const [isStrategyExplanationOpen, setIsStrategyExplanationOpen] = useState(true);

  // -------------------------------------------------------------
  // OVERVIEW METRICS (Exact Sample Data Match: 5 Active, 15L Borrowed, 10.5L Principal, 42.5K Interest, 4.8L Repaid)
  // -------------------------------------------------------------
  const activeLoans = useMemo(() => borrowings.filter((b) => b.status === 'active'), [borrowings]);
  const closedLoans = useMemo(() => borrowings.filter((b) => b.status === 'closed'), [borrowings]);

  const metrics = useMemo(() => {
    const totalBorrowed = borrowings.reduce((sum, b) => sum + b.borrowedAmount, 0);
    const principalOutstanding = activeLoans.reduce((sum, b) => sum + b.principalOutstanding, 0);
    const interestPayable = activeLoans.reduce((sum, b) => sum + b.accruedInterestDue, 0);
    const totalPrincipalRepaid = borrowings.reduce((sum, b) => sum + b.totalPrincipalRepaid, 0);
    const totalInterestPaid = borrowings.reduce((sum, b) => sum + b.totalInterestPaid, 0);
    const totalRepaid = totalPrincipalRepaid + totalInterestPaid;

    return {
      activeCount: activeLoans.length,
      totalBorrowed,
      principalOutstanding,
      interestPayable,
      totalRepaid,
      totalPrincipalRepaid,
      totalInterestPaid,
    };
  }, [borrowings, activeLoans]);

  // Filtered Loans List
  const filteredLoans = useMemo(() => {
    return borrowings.filter((loan) => {
      if (lenderTypeFilter !== 'ALL' && loan.lenderType !== lenderTypeFilter) return false;
      if (statusFilter !== 'ALL' && loan.status !== statusFilter) return false;
      if (frequencyFilter !== 'ALL' && loan.interestFrequency !== frequencyFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesLender = loan.lenderName.toLowerCase().includes(q);
        const matchesNumber = loan.loanNumber.toLowerCase().includes(q);
        const matchesNotes = loan.notes?.toLowerCase().includes(q) ?? false;
        if (!matchesLender && !matchesNumber && !matchesNotes) return false;
      }
      return true;
    });
  }, [borrowings, lenderTypeFilter, statusFilter, frequencyFilter, searchQuery]);

  // Grouped by Lender (Feature 1: Multiple loans from one person)
  const groupedLenders = useMemo(() => {
    return lenders.map((lender) => {
      const lenderLoans = borrowings.filter((b) => b.lenderId === lender.id || b.lenderName.toLowerCase() === lender.name.toLowerCase());
      const activeLenderLoans = lenderLoans.filter((b) => b.status === 'active');
      const totalLent = lenderLoans.reduce((sum, b) => sum + b.borrowedAmount, 0);
      const totalOutstanding = activeLenderLoans.reduce((sum, b) => sum + b.principalOutstanding, 0);
      const totalInterestDue = activeLenderLoans.reduce((sum, b) => sum + b.accruedInterestDue, 0);
      const totalRepaid = lenderLoans.reduce((sum, b) => sum + b.totalPrincipalRepaid + b.totalInterestPaid, 0);

      return {
        lender,
        loans: lenderLoans,
        activeLoansCount: activeLenderLoans.length,
        totalLent,
        totalOutstanding,
        totalInterestDue,
        totalRepaid,
      };
    });
  }, [lenders, borrowings]);

  // Flattened All Repayments
  const allRepaymentsHistory = useMemo(() => {
    return borrowings.flatMap((l) =>
      (l.repayments || []).map((r) => ({
        ...r,
        loanNumber: l.loanNumber,
        lenderName: l.lenderName,
        interestRate: l.interestRate,
        interestFrequency: l.interestFrequency,
      }))
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [borrowings]);

  // Handlers for Modals
  const handleAddBorrowing = (newLoan: BorrowingLoan, newLender?: LenderProfile) => {
    setBorrowings((prev) => [newLoan, ...prev]);
    if (newLender) {
      setLenders((prev) => {
        if (prev.some((l) => l.id === newLender.id || l.name.toLowerCase() === newLender.name.toLowerCase())) {
          return prev;
        }
        return [...prev, newLender];
      });
    }
  };

  const handleRecordRepayment = (loanId: string, repayment: BorrowingRepaymentLog) => {
    setBorrowings((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        const newPrincipalOutstanding = Math.max(0, l.principalOutstanding - repayment.principalAmount);
        const newAccruedInterest = Math.max(0, l.accruedInterestDue - repayment.interestAmount);
        const newStatus = newPrincipalOutstanding === 0 && newAccruedInterest === 0 ? 'closed' : l.status;

        return {
          ...l,
          principalOutstanding: newPrincipalOutstanding,
          accruedInterestDue: newAccruedInterest,
          totalPrincipalRepaid: l.totalPrincipalRepaid + repayment.principalAmount,
          totalInterestPaid: l.totalInterestPaid + repayment.interestAmount,
          status: newStatus,
          repayments: [repayment, ...(l.repayments || [])],
        };
      })
    );
  };

  const handleConfirmClosure = (
    loanId: string,
    settlementDetails: NonNullable<BorrowingLoan['closureDetails']>
  ) => {
    setBorrowings((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        return {
          ...l,
          status: 'closed',
          principalOutstanding: 0,
          accruedInterestDue: 0,
          totalPrincipalRepaid: l.borrowedAmount,
          totalInterestPaid: l.totalInterestPaid + settlementDetails.interestSettled,
          closureDetails: settlementDetails,
        };
      })
    );
  };

  const handleAddDocument = (loanId: string, doc: BorrowingDocument) => {
    setBorrowings((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        return {
          ...l,
          documents: [doc, ...(l.documents || [])],
        };
      })
    );
  };

  const handleDeleteDocument = (loanId: string, docId: string) => {
    setBorrowings((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        return {
          ...l,
          documents: (l.documents || []).filter((d) => d.id !== docId),
        };
      })
    );
  };

  const handleUpdateRate = (loanId: string, entry: RevisedRateEntry) => {
    setBorrowings((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        return {
          ...l,
          interestRate: entry.newRate,
          interestFrequency: entry.frequency,
          rateHistory: [entry, ...(l.rateHistory || [])],
        };
      })
    );
  };

  const handleDeleteLoan = (loanId: string, loanNumber: string) => {
    if (confirm(`Are you sure you want to delete borrowing record ${loanNumber}? This cannot be undone.`)) {
      setBorrowings((prev) => prev.filter((l) => l.id !== loanId));
    }
  };

  const handleResetToSample = () => {
    if (confirm('Reset Borrowings dashboard to the exact sample data (5 active loans, ₹15L borrowed, ₹10.5L outstanding)?')) {
      setBorrowings(INITIAL_BORROWINGS);
      setLenders(INITIAL_LENDERS);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Header with Breadcrumb & Primary Actions */}
      <div className={`${SECTION_CARD} flex flex-col sm:flex-row sm:items-center justify-between gap-4 space-y-0`}>
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-extrabold text-[#1e1e24] tracking-tight">
                Borrowings Dashboard
              </h1>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${PASTEL_KPI_THEMES.cream.pill}`}>
                Private &amp; Market Finance
              </span>
            </div>
            <p className="text-xs text-[#6b655e] mt-0.5">
              Comprehensive loan liabilities, monthly interest accrual, lender accounts &amp; promissory notes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleResetToSample}
            title="Reset to exact 5 sample loans"
            className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5 cursor-pointer`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Sample Data</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPrefilledLenderIdForAdd(undefined);
              setIsAddModalOpen(true);
            }}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5 cursor-pointer`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Borrowing</span>
          </button>
        </div>
      </div>

      {/* 2. Repayment Strategy Explanatory Banner */}
      {isStrategyExplanationOpen && (
        <div className={`${SECTION_CARD} bg-[#fbf3e1]/60 border-[#f0e0be]`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-extrabold text-[#5e481b]">
                  Repayment Architecture: Monthly Interest-Only vs. Installment Amortization
                </h3>
                <p className="text-xs text-[#7c6131]">
                  How should borrowing calculations work for your business? Both models are 100% supported:
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsStrategyExplanationOpen(false)}
              className="text-[#7c6131] hover:text-[#1e1e24] p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
            <div className="p-3.5 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-1">
              <span className="font-bold text-[#1e1e24] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-600" />
                <span>1. Monthly Interest-Only (Bullet Principal)</span>
              </span>
              <p className="text-[11px] text-[#6b655e] leading-relaxed">
                Standard in Indian private moneylending &amp; personal loans. You pay only the monthly interest
                (e.g., 2% on ₹3,00,000 = ₹6,000/mo). The principal remains intact until you settle in lump sum.
              </p>
            </div>

            <div className="p-3.5 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-1">
              <span className="font-bold text-[#1e1e24] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-600" />
                <span>2. Installments &amp; Reducing Balance (EMI / Partial Principal)</span>
              </span>
              <p className="text-[11px] text-[#6b655e] leading-relaxed">
                Standard in NBFCs (like ABC Finance) &amp; flexible arrangements. Every payment reduces the principal,
                and next month's interest is recalculated automatically on the remaining balance.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 3. BORROWINGS OVERVIEW SUMMARY CARDS (3-Layer Pastel KPI Strip)    */}
      {/* ------------------------------------------------------------------ */}
      <div className={KPI_STRIP_WRAPPER}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {/* Card 1: Active Loans */}
          <div
            onClick={() => {
              setStatusFilter('active');
              setActiveViewTab('all_loans');
            }}
            className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 cursor-pointer transition-colors`}
          >
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                <Layers className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.cream.title}`}>Active Loans</div>
              <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                {metrics.activeCount} <span className="text-sm font-bold">Active</span>
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.cream.sub}`}>
                {lenders.length} lenders · {closedLoans.length} settled
              </div>
            </div>
          </div>

          {/* Card 2: Total Borrowed */}
          <div className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                <Coins className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.sky.title}`}>Total Borrowed</div>
              <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.sky.value}`}>
                {formatRupee(metrics.totalBorrowed)}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.sky.sub}`}>
                Initial sanctioned capital
              </div>
            </div>
          </div>

          {/* Card 3: Principal Outstanding */}
          <div className={`${PASTEL_KPI_THEMES.lavender.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.lavender.iconCircle}`}>
                <TrendingDown className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.lavender.title}`}>Principal Outstanding</div>
              <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.lavender.value}`}>
                {formatRupee(metrics.principalOutstanding)}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.lavender.sub}`}>
                Net current liability
              </div>
            </div>
          </div>

          {/* Card 4: Interest Payable */}
          <div className={`${PASTEL_KPI_THEMES.rose.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.rose.iconCircle}`}>
                <Percent className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.rose.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.rose.title}`}>Interest Payable</div>
              <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.rose.value}`}>
                {formatRupee(metrics.interestPayable)}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.rose.sub}`}>
                Pending accrued interest
              </div>
            </div>
          </div>

          {/* Card 5: Total Repaid */}
          <div className={`col-span-2 sm:col-span-1 lg:col-span-1 ${PASTEL_KPI_THEMES.mint.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.mint.iconCircle}`}>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.mint.title}`}>Total Repaid</div>
              <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.mint.value}`}>
                {formatRupee(metrics.totalRepaid)}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.mint.sub}`}>
                P: {formatRupee(metrics.totalPrincipalRepaid)} + I: {formatRupee(metrics.totalInterestPaid)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Navigation View Tabs & Search Filters */}
      <div className={SECTION_CARD}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ebe4d8] pb-3">
          {/* View Mode Tabs */}
          <div className="flex items-center gap-1.5 bg-[#fdfbf8] p-1 rounded-full border border-[#ebe4d8] text-xs font-bold overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setActiveViewTab('all_loans')}
              className={`px-4 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap ${
                activeViewTab === 'all_loans'
                  ? 'bg-[#111115] text-white'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              Loan Accounts ({borrowings.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveViewTab('by_lender')}
              className={`px-4 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap ${
                activeViewTab === 'by_lender'
                  ? 'bg-[#111115] text-white'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              By Lender ({lenders.length} Parties)
            </button>
            <button
              type="button"
              onClick={() => setActiveViewTab('repayments_ledger')}
              className={`px-4 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap ${
                activeViewTab === 'repayments_ledger'
                  ? 'bg-[#111115] text-white'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              Repayments Ledger ({allRepaymentsHistory.length})
            </button>
          </div>

          {/* Quick Search */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-stone-400" />
              <input
                type="text"
                placeholder="Search lender, loan #, notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-medium outline-none focus:bg-white w-full sm:w-56"
              />
            </div>

            <select
              value={lenderTypeFilter}
              onChange={(e) => setLenderTypeFilter(e.target.value as any)}
              className="px-2.5 py-1.5 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422] outline-none cursor-pointer"
            >
              <option value="ALL">All Lender Types</option>
              <option value="Individual / Private Person">Private Persons</option>
              <option value="Finance Company">Finance Companies</option>
              <option value="Bank / Institution">Banks</option>
            </select>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* TAB 1: LOAN ACCOUNTS TABLE (Exact table layout requested)     */}
        {/* ------------------------------------------------------------- */}
        {activeViewTab === 'all_loans' && (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left min-w-[720px]">
              <thead>
                <tr className="border-b border-[#f0ece5] text-[10px] font-bold text-[#8e8e93] uppercase tracking-wider">
                  <th className="pb-3 pl-2">Lender</th>
                  <th className="pb-3">Balance (Outstanding)</th>
                  <th className="pb-3">Interest Rate</th>
                  <th className="pb-3">Interest Due</th>
                  <th className="pb-3">Repayment Model</th>
                  <th className="pb-3">Due Date</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right pr-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f7f4ef]">
                {filteredLoans.map((loan) => {
                  const lenderProfile = lenders.find((l) => l.id === loan.lenderId || l.name === loan.lenderName);
                  const isMultiple = borrowings.filter((b) => b.lenderName === loan.lenderName).length > 1;

                  return (
                    <tr
                      key={loan.id}
                      className="hover:bg-[#faf7f2]/90 transition-colors group cursor-pointer"
                      onClick={() => {
                        if (lenderProfile) setSelectedLenderForDrawer(lenderProfile);
                      }}
                    >
                      {/* Lender Column */}
                      <td className="py-3.5 pl-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#faf7f2] border border-[#ebe4d8] group-hover:bg-[#fbf3e1] group-hover:border-[#f0e0be] text-[#6b5122] flex items-center justify-center font-bold text-xs shrink-0 transition-colors">
                            {loan.lenderType.includes('Individual') ? (
                              <User className="w-4 h-4" />
                            ) : (
                              <Building2 className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-[#262422]">
                              <span>{loan.lenderName}</span>
                              {isMultiple && (
                                <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-amber-100 text-amber-900" title="Multiple loans under this lender">
                                  Multi
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-[#78716c] font-mono">
                              {loan.loanNumber} · {loan.lenderType.split('/')[0]}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Balance Column */}
                      <td className="py-3.5">
                        <div className="font-black text-sm text-[#262422]">
                          {formatRupee(loan.principalOutstanding)}
                        </div>
                        <div className="text-[10px] text-[#78716c]">
                          Original: {formatRupee(loan.borrowedAmount)}
                        </div>
                      </td>

                      {/* Interest Rate Column */}
                      <td className="py-3.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] font-bold text-xs">
                          <Percent className="w-3 h-3 opacity-70" />
                          <span>
                            {loan.interestRate}% / {loan.interestFrequency.toLowerCase()}
                          </span>
                        </span>
                        <div className="text-[10px] text-stone-500 mt-0.5">
                          ~{formatRupee(loan.estimatedMonthlyInterest)} / mo
                        </div>
                      </td>

                      {/* Interest Due Column */}
                      <td className="py-3.5">
                        <div className="font-bold text-xs text-rose-700">
                          {formatRupee(loan.accruedInterestDue)}
                        </div>
                        <span className="text-[10px] text-stone-500">
                          Paid: {formatRupee(loan.totalInterestPaid)}
                        </span>
                      </td>

                      {/* Repayment Model */}
                      <td className="py-3.5">
                        <span className="text-[11px] font-medium text-[#262422] block">
                          {loan.repaymentModel}
                        </span>
                        <span className="text-[10px] text-stone-500">
                          {loan.interestMethod.split('(')[0]}
                        </span>
                      </td>

                      {/* Due Date */}
                      <td className="py-3.5 whitespace-nowrap">
                        <div className="text-xs font-semibold text-[#262422]">
                          {formatDateDisplay(loan.dueDate)}
                        </div>
                        <div className="text-[10px] text-stone-500">
                          Start: {formatDateDisplay(loan.borrowingDate)}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5">
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-md uppercase ${
                            loan.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : loan.status === 'overdue'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          {loan.status}
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 text-right pr-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Pay Button */}
                          <button
                            type="button"
                            onClick={() => setSelectedLoanForRepay(loan)}
                            className="px-3 py-1 rounded-full bg-[#f2edfc] hover:bg-[#eae2fa] border border-[#ddd3f5] text-[#482a82] font-bold text-xs transition-colors cursor-pointer"
                            title="Record Principal or Interest Repayment"
                          >
                            Pay
                          </button>

                          {/* Documents Button */}
                          <button
                            type="button"
                            onClick={() => setSelectedLoanForDocs(loan)}
                            className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#262422] transition-colors cursor-pointer"
                            title="View / Upload Promissory Note & Documents"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>

                          {/* Rate Revision Button */}
                          <button
                            type="button"
                            onClick={() => setSelectedLoanForRateRev(loan)}
                            className="p-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#262422] transition-colors cursor-pointer"
                            title="Revise Interest Rate"
                          >
                            <Percent className="w-3.5 h-3.5" />
                          </button>

                          {/* Settle & Close Button */}
                          {loan.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => setSelectedLoanForClosure(loan)}
                              className="px-2 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[11px] border border-emerald-200 transition-colors cursor-pointer"
                              title="Full & Final Settlement NOC"
                            >
                              Settle
                            </button>
                          )}

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleDeleteLoan(loan.id, loan.loanNumber)}
                            className={`${DELETE_CIRCLE_BTN} cursor-pointer`}
                            title="Delete Loan Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

        {/* ------------------------------------------------------------- */}
        {/* TAB 2: INDIVIDUAL LENDER ACCOUNTS DIRECTORY (Section 4)       */}
        {/* ------------------------------------------------------------- */}
        {activeViewTab === 'by_lender' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {groupedLenders.map(({ lender, loans: lenderLoans, totalLent, totalOutstanding, totalInterestDue, totalRepaid }) => (
              <div
                key={lender.id}
                onClick={() => setSelectedLenderForDrawer(lender)}
                className={`${SUB_CARD} cursor-pointer space-y-3.5 group`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-white border border-[#ebe4d8] group-hover:bg-[#fbf3e1] text-[#6b5122] flex items-center justify-center font-black text-sm shadow-2xs transition-colors">
                      {lender.type.includes('Individual') ? (
                        <User className="w-5 h-5" />
                      ) : (
                        <Building2 className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-[#262422] group-hover:text-amber-950">
                        {lender.name}
                      </h4>
                      <span className="text-[10px] font-semibold text-[#78716c]">
                        {lender.type}
                      </span>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-white text-stone-700 border border-stone-200">
                    {lenderLoans.length} Loan{lenderLoans.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#ece5db]/80 text-xs">
                  <div>
                    <span className="text-[10px] text-[#78716c] block">Principal Due</span>
                    <strong className="text-sm font-black text-[#262422]">{formatRupee(totalOutstanding)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#78716c] block">Interest Due</span>
                    <strong className="text-sm font-black text-rose-700">{formatRupee(totalInterestDue)}</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-[#78716c]">
                  <span>Total Repaid: <strong className="text-emerald-800">{formatRupee(totalRepaid)}</strong></span>
                  <span className="text-amber-900 font-bold group-hover:underline flex items-center gap-0.5">
                    View Account →
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 3: REPAYMENTS LEDGER (Feature 7 & Cash Flow)              */}
        {/* ------------------------------------------------------------- */}
        {activeViewTab === 'repayments_ledger' && (
          <div className="space-y-3">
            {allRepaymentsHistory.length > 0 ? (
              <div className="divide-y divide-[#f4efe8]">
                {allRepaymentsHistory.map((rep) => (
                  <div
                    key={rep.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#262422]">{rep.lenderName}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-stone-100 text-stone-600">
                          {rep.loanNumber}
                        </span>
                        {rep.isInterestOnly && (
                          <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-amber-100 text-amber-900">
                            Interest Only
                          </span>
                        )}
                        <span className="text-[10px] text-[#78716c]">
                          {formatDateDisplay(rep.date)}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#78716c] mt-0.5">
                        Via {rep.paymentMethod} {rep.referenceNumber ? `· Ref: ${rep.referenceNumber}` : ''}
                      </div>
                      {rep.notes && <p className="text-[10px] text-stone-500 italic mt-0.5">{rep.notes}</p>}
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-black text-emerald-800">{formatRupee(rep.totalAmount)}</span>
                      <div className="text-[10px] text-stone-500">
                        {rep.principalAmount > 0 && `Principal: ${formatRupee(rep.principalAmount)} `}
                        {rep.interestAmount > 0 && `· Interest: ${formatRupee(rep.interestAmount)}`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-[#78716c] text-xs">
                No repayment transactions recorded yet.
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================= MODALS ================= */}

      {/* 1. Add Borrowing Modal */}
      {isAddModalOpen && (
        <AddBorrowingModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onAddBorrowing={handleAddBorrowing}
          existingLenders={lenders}
          prefilledLenderId={prefilledLenderIdForAdd}
        />
      )}

      {/* 2. Repayment Modal */}
      {selectedLoanForRepay && (
        <BorrowingRepaymentModal
          isOpen={Boolean(selectedLoanForRepay)}
          onClose={() => setSelectedLoanForRepay(null)}
          loan={selectedLoanForRepay}
          onRecordRepayment={handleRecordRepayment}
        />
      )}

      {/* 3. Loan Closure & Settlement Modal */}
      {selectedLoanForClosure && (
        <BorrowingClosureModal
          isOpen={Boolean(selectedLoanForClosure)}
          onClose={() => setSelectedLoanForClosure(null)}
          loan={selectedLoanForClosure}
          onConfirmClosure={handleConfirmClosure}
        />
      )}

      {/* 4. Documents Vault Modal */}
      {selectedLoanForDocs && (
        <BorrowingDocumentsModal
          isOpen={Boolean(selectedLoanForDocs)}
          onClose={() => setSelectedLoanForDocs(null)}
          loan={selectedLoanForDocs}
          onAddDocument={handleAddDocument}
          onDeleteDocument={handleDeleteDocument}
        />
      )}

      {/* 5. Revised Rate Modal */}
      {selectedLoanForRateRev && (
        <RevisedRateModal
          isOpen={Boolean(selectedLoanForRateRev)}
          onClose={() => setSelectedLoanForRateRev(null)}
          loan={selectedLoanForRateRev}
          onUpdateRate={handleUpdateRate}
        />
      )}

      {/* 6. Individual Lender Account Drawer */}
      {selectedLenderForDrawer && (
        <LenderAccountDrawer
          isOpen={Boolean(selectedLenderForDrawer)}
          onClose={() => setSelectedLenderForDrawer(null)}
          lender={selectedLenderForDrawer}
          loans={borrowings.filter((b) => b.lenderId === selectedLenderForDrawer.id || b.lenderName === selectedLenderForDrawer.name)}
          onAddLoanForLender={(lenderId) => {
            setSelectedLenderForDrawer(null);
            setPrefilledLenderIdForAdd(lenderId);
            setIsAddModalOpen(true);
          }}
          onOpenRepayment={(loan) => {
            setSelectedLenderForDrawer(null);
            setSelectedLoanForRepay(loan);
          }}
          onOpenDocuments={(loan) => {
            setSelectedLenderForDrawer(null);
            setSelectedLoanForDocs(loan);
          }}
          onOpenClosure={(loan) => {
            setSelectedLenderForDrawer(null);
            setSelectedLoanForClosure(loan);
          }}
        />
      )}
    </div>
  );
};
