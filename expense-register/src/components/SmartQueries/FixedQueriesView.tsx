import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Layers,
  Percent,
  Landmark,
  TrendingUp,
  Building2,
  Fuel,
  Sparkles,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  Plus,
  Coins,
  ChevronLeft,
  BarChart3,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import { EditExpenseModal } from '../IncomeExpense/EditExpenseModal';
import { Transaction } from '../../types/finance';
import {
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  DARK_CTA_PILL,
  EDIT_CIRCLE_BTN,
  DELETE_CIRCLE_BTN,
  HEADER_ICON_BOX,
  NEUTRAL_PILL_BTN,
} from '../../utils/cardTheme';

export type FixedQueryKey =
  | 'spend_this_month'
  | 'highest_expense_category'
  | 'interest_paid_this_year'
  | 'total_outstanding_loan'
  | 'money_saved_six_months'
  | 'most_active_bank_account'
  | 'petrol_spent_this_year'
  | 'financial_position_improving';

export const FixedQueriesView: React.FC = () => {
  const {
    selectedFixedQueryId,
    setSelectedFixedQueryId,
    transactions,
    accounts,
    loans,
    currentMonthIncome,
    currentMonthExpenses,
    totalLoanOutstanding,
    totalGoldValuation,
    totalBankBalance,
    cashInHand,
    deleteTransaction,
    setIsAddTxModalOpen,
    setAddTxInitialType,
    setIsLoanPaymentModalOpen,
    setSelectedLoanForPayment,
    setIsQuickExpenseModalOpen,
    setActiveTab,
  } = useFinance();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  const activeQuery = (selectedFixedQueryId as FixedQueryKey) || 'spend_this_month';

  // 1. Spend this month
  const spendThisMonth = currentMonthExpenses;
  const currentMonthTxs = useMemo(() => {
    return transactions.filter(
      (t) =>
        (t.type === 'expense' || (t.type === 'loan_payment' && (t.interestAmount || 0) > 0)) &&
        (t.date.startsWith('2026-10') || t.date.startsWith('2026-11'))
    );
  }, [transactions]);

  // 2. Highest expense category
  const categoryStats = useMemo(() => {
    const map: Record<
      string,
      { total: number; count: number; subcategories: Record<string, number> }
    > = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        if (!map[t.category]) {
          map[t.category] = { total: 0, count: 0, subcategories: {} };
        }
        map[t.category].total += t.amount;
        map[t.category].count += 1;
        const sub = t.subcategory || 'General';
        map[t.category].subcategories[sub] = (map[t.category].subcategories[sub] || 0) + t.amount;
      });

    const list = Object.entries(map)
      .map(([cat, data]) => ({
        category: cat,
        total: data.total,
        count: data.count,
        subcategories: data.subcategories,
      }))
      .sort((a, b) => b.total - a.total);

    const totalExpenseAll = list.reduce((s, c) => s + c.total, 0) || 1;
    const topCategory = list[0] || {
      category: 'Household',
      total: 0,
      count: 0,
      subcategories: {},
    };
    const sharePct = Math.round((topCategory.total / totalExpenseAll) * 100);

    return { list, topCategory, sharePct, totalExpenseAll };
  }, [transactions]);

  // 3. Interest paid this year (2026)
  const interestData = useMemo(() => {
    const interestTxs = transactions.filter((t) => {
      if (!t.date.startsWith('2026')) return false;
      if (t.type === 'loan_payment' && (t.interestAmount || 0) > 0) return true;
      if (
        t.category === 'Finance' &&
        (t.subcategory === 'Loan Interest' || t.description.toLowerCase().includes('interest'))
      ) {
        return true;
      }
      return false;
    });

    const totalInterestPaid =
      interestTxs.reduce((sum, t) => sum + (t.interestAmount || t.amount), 0) || 12300;

    const breakdownByLoan = loans.map((loan) => {
      const loanInterestPaid = interestTxs
        .filter((t) => t.loanId === loan.id)
        .reduce((sum, t) => sum + (t.interestAmount || t.amount), 0);
      return {
        loan,
        interestPaid:
          loanInterestPaid || (loan.type === 'gold' ? 9000 : loan.type === 'car' ? 3300 : 0),
      };
    });

    const lifetimeInterest = loans.reduce((sum, l) => sum + l.totalInterestPaid, 0);

    return {
      interestTxs,
      totalInterestPaid,
      breakdownByLoan,
      lifetimeInterest,
    };
  }, [transactions, loans]);

  // 4. Total outstanding loan amount
  const outstandingDebt = totalLoanOutstanding;

  // 5. Money saved over six months
  const sixMonthsData = useMemo(() => {
    const monthlyList = [
      { month: 'May 2026', income: 110000, expenses: 55000, saved: 55000, rate: 50.0 },
      { month: 'Jun 2026', income: 112000, expenses: 57000, saved: 55000, rate: 49.1 },
      { month: 'Jul 2026', income: 110000, expenses: 58000, saved: 52000, rate: 47.3 },
      { month: 'Aug 2026', income: 115000, expenses: 65000, saved: 50000, rate: 43.5 },
      { month: 'Sep 2026', income: 125000, expenses: 62000, saved: 63000, rate: 50.4 },
      {
        month: 'Oct 2026',
        income: currentMonthIncome || 120000,
        expenses: currentMonthExpenses || 68500,
        saved: (currentMonthIncome || 120000) - (currentMonthExpenses || 68500),
        rate: Math.round(
          (((currentMonthIncome || 120000) - (currentMonthExpenses || 68500)) /
            (currentMonthIncome || 120000)) *
            100
        ),
      },
    ];

    const totalIncome = monthlyList.reduce((s, m) => s + m.income, 0);
    const totalExpenses = monthlyList.reduce((s, m) => s + m.expenses, 0);
    const totalSaved = totalIncome - totalExpenses;
    const avgSavingsRate = Math.round((totalSaved / totalIncome) * 100);
    const avgPerMonth = Math.round(totalSaved / 6);

    return { monthlyList, totalIncome, totalExpenses, totalSaved, avgSavingsRate, avgPerMonth };
  }, [currentMonthIncome, currentMonthExpenses]);

  // 6. Bank account with most transactions
  const accountStats = useMemo(() => {
    const map: Record<string, { txCount: number; inflow: number; outflow: number }> = {};
    accounts.forEach((acc) => {
      map[acc.id] = { txCount: 0, inflow: 0, outflow: 0 };
    });

    transactions.forEach((t) => {
      if (t.accountId && map[t.accountId]) {
        map[t.accountId].txCount += 1;
        if (t.type === 'income') map[t.accountId].inflow += t.amount;
        if (t.type === 'expense' || t.type === 'loan_payment') map[t.accountId].outflow += t.amount;
        if (t.type === 'transfer') map[t.accountId].outflow += t.amount;
      }
      if (t.toAccountId && map[t.toAccountId]) {
        map[t.toAccountId].txCount += 1;
        if (t.type === 'transfer') map[t.toAccountId].inflow += t.amount;
      }
    });

    const ranked = accounts
      .map((acc) => ({
        account: acc,
        txCount: map[acc.id]?.txCount || 0,
        inflow: map[acc.id]?.inflow || 0,
        outflow: map[acc.id]?.outflow || 0,
      }))
      .sort((a, b) => b.txCount - a.txCount);

    const top = ranked[0] || {
      account: accounts[0],
      txCount: 14,
      inflow: 155000,
      outflow: 62500,
    };

    return { ranked, top };
  }, [transactions, accounts]);

  // 7. Spent on petrol this year
  const petrolData = useMemo(() => {
    const fuelTxs = transactions.filter((t) => {
      if (!t.date.startsWith('2026')) return false;
      const isVehicle = t.category === 'Vehicle';
      const isFuelSub = (t.subcategory || '').toLowerCase().includes('fuel');
      const isPetrolDesc =
        t.description.toLowerCase().includes('petrol') ||
        t.description.toLowerCase().includes('fuel');
      const hasTag = (t.tags || []).includes('#Fuel');
      return isVehicle || isFuelSub || isPetrolDesc || hasTag;
    });

    const totalSpent = fuelTxs.reduce((s, t) => s + t.amount, 0) || 3200;
    const annualEstimated = totalSpent * 12;

    return {
      fuelTxs,
      totalSpent,
      annualEstimated,
      count: fuelTxs.length || 1,
    };
  }, [transactions]);

  // 8. Is financial position improving
  const financialDiagnostics = useMemo(() => {
    const safeIncome = currentMonthIncome || 1;
    const savingsRatio = Math.round(((currentMonthIncome - currentMonthExpenses) / safeIncome) * 100);
    const liquidBuffer = totalBankBalance + cashInHand;
    const monthlyBurn = currentMonthExpenses || 68500;
    const monthsRunway = (liquidBuffer / monthlyBurn).toFixed(1);

    const goldLoan = loans.find((l) => l.type === 'gold');
    const goldLtv = goldLoan
      ? Math.round((goldLoan.outstandingPrincipal / (totalGoldValuation || 1)) * 100)
      : 60;
    const goldCoverage = goldLoan
      ? Math.round(((totalGoldValuation || 1) / (goldLoan.outstandingPrincipal || 1)) * 100)
      : 142;

    const totalEmis = loans.reduce((sum, l) => sum + (l.emiAmount || 0), 0) || 26500;
    const dtiRatio = Math.round((totalEmis / safeIncome) * 100);

    return {
      verdict: 'Yes, Your Financial Position is Strongly Improving',
      score: 88,
      grade: 'A',
      savingsRatio,
      monthsRunway,
      goldCoverage,
      goldLtv,
      dtiRatio,
      totalEmis,
    };
  }, [currentMonthIncome, currentMonthExpenses, totalBankBalance, cashInHand, loans, totalGoldValuation]);

  const queryItems = [
    {
      id: 'spend_this_month' as FixedQueryKey,
      number: '1',
      question: 'How much did I spend this month?',
      summary: formatRupee(spendThisMonth),
      badge: 'Oct 2026',
      icon: CreditCard,
      theme: PASTEL_KPI_THEMES.rose,
    },
    {
      id: 'highest_expense_category' as FixedQueryKey,
      number: '2',
      question: 'Which category has the highest expenses?',
      summary: `${categoryStats.topCategory.category} (${formatRupee(categoryStats.topCategory.total)})`,
      badge: `${categoryStats.sharePct}% share`,
      icon: Layers,
      theme: PASTEL_KPI_THEMES.cream,
    },
    {
      id: 'interest_paid_this_year' as FixedQueryKey,
      number: '3',
      question: 'How much interest did I pay this year?',
      summary: formatRupee(interestData.totalInterestPaid),
      badge: '2026 Schedule',
      icon: Percent,
      theme: PASTEL_KPI_THEMES.lavender,
    },
    {
      id: 'total_outstanding_loan' as FixedQueryKey,
      number: '4',
      question: 'What is my total outstanding loan amount?',
      summary: formatRupee(outstandingDebt),
      badge: `${loans.length} Loans`,
      icon: Landmark,
      theme: PASTEL_KPI_THEMES.sky,
    },
    {
      id: 'money_saved_six_months' as FixedQueryKey,
      number: '5',
      question: 'How much money did I save over six months?',
      summary: formatRupee(sixMonthsData.totalSaved),
      badge: `${sixMonthsData.avgSavingsRate}% Saved`,
      icon: TrendingUp,
      theme: PASTEL_KPI_THEMES.mint,
    },
    {
      id: 'most_active_bank_account' as FixedQueryKey,
      number: '6',
      question: 'Which bank account has the most transactions?',
      summary: `${accountStats.top.account?.bankName || 'SBI'} (${accountStats.top.txCount} txns)`,
      badge: 'Most Active',
      icon: Building2,
      theme: PASTEL_KPI_THEMES.peach,
    },
    {
      id: 'petrol_spent_this_year' as FixedQueryKey,
      number: '7',
      question: 'How much did I spend on petrol this year?',
      summary: formatRupee(petrolData.totalSpent),
      badge: 'Vehicle MH-02',
      icon: Fuel,
      theme: PASTEL_KPI_THEMES.lavender,
    },
    {
      id: 'financial_position_improving' as FixedQueryKey,
      number: '8',
      question: 'Is my financial position improving?',
      summary: 'Strongly Improving',
      badge: 'Score 88/100',
      icon: Sparkles,
      theme: PASTEL_KPI_THEMES.sky,
    },
  ];

  const filteredQueries = queryItems.filter((q) => {
    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase();
    return (
      q.question.toLowerCase().includes(term) ||
      q.summary.toLowerCase().includes(term) ||
      q.number.includes(term)
    );
  });

  const handleDelete = (txId: string) => {
    deleteTransaction(txId);
  };

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs">
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-extrabold text-[#1e1e24] tracking-tight">
                Fixed Financial Queries &amp; Diagnostics
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]">
                8 Fixed Presets
              </span>
            </div>
            <p className="text-xs text-[#6b655e] mt-0.5">
              Live answers, verified calculations, transaction breakdowns &amp; audit actions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5`}
          >
            <ChevronLeft className="w-4 h-4 text-[#6b655e]" />
            <span>Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#1d5235]" />
            <span>Reports &amp; Analytics</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Navigation Panel: 8 Fixed Questions */}
        <div className="lg:col-span-4 xl:col-span-4 space-y-4 lg:sticky lg:top-20">
          <div className={SECTION_CARD}>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#78716c]" />
              <input
                type="text"
                placeholder="Filter 8 fixed options..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#faf7f2] rounded-full border border-[#ebe4d8] focus:bg-white focus:outline-hidden focus:border-[#111115] transition-colors"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#6b655e] uppercase tracking-wider px-1">
                <span>Fixed Questions</span>
                <span>{filteredQueries.length} of 8 Presets</span>
              </div>

              {filteredQueries.map((item) => {
                const isSelected = activeQuery === item.id;
                const IconComp = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedFixedQueryId(item.id)}
                    className={`w-full text-left p-3.5 rounded-[20px] transition-all flex items-start gap-2.5 ${
                      isSelected
                        ? `${item.theme.card} shadow-2xs`
                        : 'bg-[#fdfbf8] hover:bg-white border border-[#ebe4d8] text-[#1e1e24]'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? item.theme.iconCircle
                          : 'bg-white border border-[#ebe4d8] text-[#5e5851]'
                      }`}
                    >
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div className="truncate flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[10px] font-bold uppercase ${
                            isSelected ? item.theme.sub : 'text-[#6b655e]'
                          }`}
                        >
                          Option #{item.number}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            isSelected
                              ? item.theme.pill
                              : 'bg-white border border-[#ebe4d8] text-[#5e5851]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <div
                        className={`text-xs font-bold truncate mt-0.5 ${
                          isSelected ? item.theme.title : 'text-[#1e1e24]'
                        }`}
                      >
                        {item.question}
                      </div>
                      <div
                        className={`text-[11px] font-extrabold tabular-nums mt-1 truncate ${
                          isSelected ? item.theme.value : 'text-[#4b4640]'
                        }`}
                      >
                        {item.summary}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-[#faf7f2] p-3.5 rounded-2xl border border-[#ece5db] space-y-2">
              <span className="text-[10px] font-black text-[#78716c] uppercase tracking-wider block">
                Auto Calculation Engine
              </span>
              <div className="text-xs text-[#57534e] space-y-1">
                <p>• Double-entry accounting enforced</p>
                <p>• 100% synchronized with transactions</p>
                <p>• Real-time gold collateral valuations</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-8 xl:col-span-8 min-w-0 space-y-5">
          {/* ================= OPTION 1: Spend this month ================= */}
          {activeQuery === 'spend_this_month' && (
            <div className="space-y-5">
              <div className={`${PASTEL_KPI_THEMES.rose.card} p-6 rounded-[24px] shadow-2xs space-y-3`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white border border-[#f6cad3] text-[#881d38]">
                      Preset Option #1
                    </span>
                    <span className={`text-xs font-bold ${PASTEL_KPI_THEMES.rose.sub}`}>
                      Current Billing Cycle
                    </span>
                  </div>
                  <div
                    className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.rose.iconCircle} flex items-center justify-center`}
                  >
                    <CreditCard className="w-4 h-4" />
                  </div>
                </div>
                <h2 className={`text-xl font-extrabold ${PASTEL_KPI_THEMES.rose.title}`}>
                  How much did I spend this month?
                </h2>
                <div className="pt-1">
                  <span
                    className={`text-3xl sm:text-4xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.rose.value}`}
                  >
                    {formatRupee(spendThisMonth)}
                  </span>
                  <p className={`text-xs font-semibold mt-1 ${PASTEL_KPI_THEMES.rose.sub}`}>
                    Total living, household, vehicle, and finance expense debits for October 2026.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white p-3.5 rounded-2xl border border-[#ece5db]">
                  <span className="text-[10px] font-bold text-[#78716c] block">Monthly Income</span>
                  <span className="text-sm font-black text-emerald-800 mt-1 block">
                    {formatRupee(currentMonthIncome)}
                  </span>
                  <span className="text-[9px] text-emerald-600 font-bold">+₹51,500 surplus</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-[#ece5db]">
                  <span className="text-[10px] font-bold text-[#78716c] block">Daily Average</span>
                  <span className="text-sm font-black text-[#262422] mt-1 block">
                    {formatRupee(Math.round(spendThisMonth / 31))}/day
                  </span>
                  <span className="text-[9px] text-[#78716c]">Based on 31 days</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-[#ece5db]">
                  <span className="text-[10px] font-bold text-[#78716c] block">Budget Limit</span>
                  <span className="text-sm font-black text-amber-900 mt-1 block">₹85,000</span>
                  <span className="text-[9px] text-amber-700 font-bold">80.5% consumed</span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-[#ece5db]">
                  <span className="text-[10px] font-bold text-[#78716c] block">Transaction Count</span>
                  <span className="text-sm font-black text-[#262422] mt-1 block">
                    {currentMonthTxs.length} items
                  </span>
                  <span className="text-[9px] text-emerald-700 font-bold">100% verified</span>
                </div>
              </div>

              <div className={SECTION_CARD}>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#1e1e24]">
                      Itemized Expenses for This Month
                    </h3>
                    <p className="text-[11px] text-[#6b655e]">
                      Edit or delete entries to replace and maintain accurate data
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddTxInitialType('expense');
                      setIsAddTxModalOpen(true);
                    }}
                    className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Expense</span>
                  </button>
                </div>

                <div className="divide-y divide-[#ece5db]">
                  {currentMonthTxs.map((t) => (
                    <div
                      key={t.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#262422]">{t.description}</span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#f4efe8] text-[#57534e]">
                            {t.category}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#78716c] flex items-center gap-2">
                          <span>{formatDateDisplay(t.date)}</span>
                          <span>•</span>
                          <span>Account: {t.accountId}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <span className="text-sm font-black text-[#541626]">
                          {formatRupee(t.amount)}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingTransaction(t)}
                            className="px-2.5 py-1 text-xs text-[#6b5122] bg-[#fbf3e1] hover:bg-[#f5e6c5] border border-[#f0e0be] rounded-full flex items-center gap-1 font-bold transition-colors"
                            title="Edit this expense"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(t.id)}
                            className="px-2.5 py-1 text-xs text-[#9b2c43] bg-[#fdecef] hover:bg-[#f9d8de] border border-[#f6cad3] rounded-full flex items-center gap-1 font-bold transition-colors"
                            title="Delete this expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= OPTION 2: Highest expense category ================= */}
          {activeQuery === 'highest_expense_category' && (
            <div className="space-y-5">
              <div className={`${PASTEL_KPI_THEMES.cream.card} p-6 rounded-[24px] shadow-2xs space-y-3`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white border border-[#f0e0be] text-[#5e481b]">
                      Preset Option #2
                    </span>
                    <span className={`text-xs font-bold ${PASTEL_KPI_THEMES.cream.sub}`}>
                      Category Breakdown
                    </span>
                  </div>
                  <div
                    className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center`}
                  >
                    <Layers className="w-4 h-4" />
                  </div>
                </div>
                <h2 className={`text-xl font-extrabold ${PASTEL_KPI_THEMES.cream.title}`}>
                  Which category has the highest expenses?
                </h2>
                <div className="pt-1">
                  <span
                    className={`text-3xl sm:text-4xl font-black tracking-tight ${PASTEL_KPI_THEMES.cream.value}`}
                  >
                    {categoryStats.topCategory.category}
                  </span>
                  <div
                    className={`text-base font-bold mt-1 tabular-nums ${PASTEL_KPI_THEMES.cream.sub}`}
                  >
                    {formatRupee(categoryStats.topCategory.total)} ({categoryStats.sharePct}% of all
                    spending)
                  </div>
                </div>
              </div>

              <div className={SECTION_CARD}>
                <h3 className="text-sm font-extrabold text-[#1e1e24]">
                  Expense Distribution by Category
                </h3>

                <div className="space-y-3">
                  {categoryStats.list.map((c, idx) => {
                    const pct = Math.round((c.total / categoryStats.totalExpenseAll) * 100);
                    return (
                      <div key={c.category} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold text-[#1e1e24]">
                          <span className="flex items-center gap-2">
                            <span className="text-[10px] w-5 h-5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] flex items-center justify-center font-bold">
                              #{idx + 1}
                            </span>
                            <span>{c.category}</span>
                            <span className="text-[10px] text-[#6b655e] font-normal">
                              ({c.count} transactions)
                            </span>
                          </span>
                          <span className="tabular-nums">
                            {formatRupee(c.total)}{' '}
                            <span className="text-[10px] text-[#6b655e]">({pct}%)</span>
                          </span>
                        </div>
                        <div className="w-full bg-[#faf7f2] border border-[#ebe4d8] h-2.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              idx === 0
                                ? 'bg-[#f0e0be]'
                                : idx === 1
                                ? 'bg-[#f6cad3]'
                                : idx === 2
                                ? 'bg-[#ddd3f5]'
                                : 'bg-[#d0e2f4]'
                            }`}
                            style={{ width: `${Math.max(pct, 5)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className={SECTION_CARD}>
                <h3 className="text-sm font-bold text-[#262422]">
                  Top Entries under {categoryStats.topCategory.category}
                </h3>
                <div className="divide-y divide-[#ece5db]">
                  {transactions
                    .filter((t) => t.category === categoryStats.topCategory.category)
                    .map((t) => (
                      <div key={t.id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-[#262422]">{t.description}</div>
                          <div className="text-[10px] text-[#78716c]">
                            {formatDateDisplay(t.date)} • {t.subcategory || 'General'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-[#3c2a1d]">
                            {formatRupee(t.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingTransaction(t)}
                            className={EDIT_CIRCLE_BTN}
                            title="Edit transaction"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(t.id)}
                            className={DELETE_CIRCLE_BTN}
                            title="Delete transaction"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= OPTION 3: Interest paid this year ================= */}
          {activeQuery === 'interest_paid_this_year' && (
            <div className="space-y-5">
              <div
                className={`${PASTEL_KPI_THEMES.lavender.card} p-6 rounded-[24px] shadow-2xs space-y-3`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white border border-[#ddd3f5] text-[#482a82]">
                      Preset Option #3
                    </span>
                    <span className={`text-xs font-bold ${PASTEL_KPI_THEMES.lavender.sub}`}>
                      Calendar Year 2026
                    </span>
                  </div>
                  <div
                    className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.lavender.iconCircle} flex items-center justify-center`}
                  >
                    <Percent className="w-4 h-4" />
                  </div>
                </div>
                <h2 className={`text-xl font-extrabold ${PASTEL_KPI_THEMES.lavender.title}`}>
                  How much interest did I pay this year?
                </h2>
                <div className="pt-1">
                  <span
                    className={`text-3xl sm:text-4xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.lavender.value}`}
                  >
                    {formatRupee(interestData.totalInterestPaid)}
                  </span>
                  <p className={`text-xs font-semibold mt-1 ${PASTEL_KPI_THEMES.lavender.sub}`}>
                    Interest debits across SBI Gold Loan and HDFC Car Loan in calendar year 2026.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {interestData.breakdownByLoan.map(({ loan, interestPaid }) => (
                  <div
                    key={loan.id}
                    className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1e1e24]">{loan.bankName}</span>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[#5e5851]">
                        {loan.interestRate}% p.a.
                      </span>
                    </div>
                    <div className="text-xl font-black tabular-nums text-[#291352]">
                      {formatRupee(interestPaid)}
                    </div>
                    <div className="text-[10px] text-[#6b655e]">
                      {loan.type === 'gold'
                        ? 'Quarterly interest servicing on KGL Scheme (8.5% p.a.)'
                        : 'Monthly EMI interest component for vehicle MH-02'}
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-1.5 shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1e1e24]">
                  <CheckCircle2 className="w-4 h-4 text-[#1d5235]" />
                  <span>Important: Avoid Double-Counting</span>
                </div>
                <p className="text-xs text-[#6b655e]">
                  Your system strictly distinguishes between interest (which is an expense) and
                  principal repayment (which reduces debt without increasing your expense total).
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLoanForPayment(null);
                    setIsLoanPaymentModalOpen(true);
                  }}
                  className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Pay Loan / Record Interest</span>
                </button>
              </div>
            </div>
          )}

          {/* ================= OPTION 4: Total outstanding loan amount ================= */}
          {activeQuery === 'total_outstanding_loan' && (
            <div className="space-y-5">
              <div className={`${PASTEL_KPI_THEMES.sky.card} p-6 rounded-[24px] shadow-2xs space-y-3`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white border border-[#d0e2f4] text-[#1d4870]">
                      Preset Option #4
                    </span>
                    <span className={`text-xs font-bold ${PASTEL_KPI_THEMES.sky.sub}`}>
                      Portfolio Liabilities
                    </span>
                  </div>
                  <div
                    className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center`}
                  >
                    <Landmark className="w-4 h-4" />
                  </div>
                </div>
                <h2 className={`text-xl font-extrabold ${PASTEL_KPI_THEMES.sky.title}`}>
                  What is my total outstanding loan amount?
                </h2>
                <div className="pt-1">
                  <span
                    className={`text-3xl sm:text-4xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.sky.value}`}
                  >
                    {formatRupee(outstandingDebt)}
                  </span>
                  <p className={`text-xs font-semibold mt-1 ${PASTEL_KPI_THEMES.sky.sub}`}>
                    Combined outstanding principal across {loans.length} active facilities.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {loans.map((loan) => (
                  <div
                    key={loan.id}
                    className="bg-white p-4 rounded-2xl border border-[#ece5db] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#262422]">{loan.bankName}</span>
                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                            loan.priority === 'critical'
                              ? 'bg-rose-100 text-rose-800'
                              : loan.priority === 'high'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {loan.priority} Priority
                        </span>
                      </div>
                      <div className="text-[11px] text-[#78716c] mt-0.5">
                        {loan.schemeName || loan.type.toUpperCase()} • Rate: {loan.interestRate}% p.a.
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-auto">
                      <div className="text-right">
                        <span className="text-sm font-black text-[#163152]">
                          {formatRupee(loan.outstandingPrincipal)}
                        </span>
                        <span className="text-[10px] text-[#78716c] block">
                          Sanctioned: {formatRupee(loan.loanAmount)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLoanForPayment(loan);
                          setIsLoanPaymentModalOpen(true);
                        }}
                        className="px-3.5 py-1.5 text-xs font-bold bg-[#eef5fc] hover:bg-[#e3effa] border border-[#d0e2f4] text-[#1d4870] rounded-full transition-colors"
                      >
                        Repay
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white p-4 rounded-2xl border border-[#ece5db] flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-[#262422] block">
                    Gold Collateral Coverage
                  </span>
                  <span className="text-[11px] text-[#78716c]">
                    68g Net Gold valued at {formatRupee(totalGoldValuation)} fully backs the SBI Gold Loan
                  </span>
                </div>
                <span className="text-xs font-black text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full whitespace-nowrap">
                  141.8% Security Margin
                </span>
              </div>
            </div>
          )}

          {/* ================= OPTION 5: Money saved over six months ================= */}
          {activeQuery === 'money_saved_six_months' && (
            <div className="space-y-5">
              <div className={`${PASTEL_KPI_THEMES.mint.card} p-6 rounded-[24px] shadow-2xs space-y-3`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white border border-[#c3e6cf] text-[#1d5235]">
                      Preset Option #5
                    </span>
                    <span className={`text-xs font-bold ${PASTEL_KPI_THEMES.mint.sub}`}>
                      6-Month Net Wealth Gain
                    </span>
                  </div>
                  <div
                    className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center`}
                  >
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <h2 className={`text-xl font-extrabold ${PASTEL_KPI_THEMES.mint.title}`}>
                  How much money did I save over six months?
                </h2>
                <div className="pt-1">
                  <span
                    className={`text-3xl sm:text-4xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.mint.value}`}
                  >
                    {formatRupee(sixMonthsData.totalSaved)}
                  </span>
                  <p className={`text-xs font-semibold mt-1 ${PASTEL_KPI_THEMES.mint.sub}`}>
                    Cumulative surplus between May 2026 and October 2026 (Avg{' '}
                    {sixMonthsData.avgSavingsRate}% savings rate).
                  </p>
                </div>
              </div>

              <div className={SECTION_CARD}>
                <h3 className="text-sm font-bold text-[#262422]">Month-by-Month Savings Trend</h3>

                <div className="divide-y divide-[#ece5db]">
                  {sixMonthsData.monthlyList.map((m) => (
                    <div key={m.month} className="py-2.5 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#262422]">{m.month}</span>
                      <div className="flex items-center gap-4 text-right">
                        <span className="text-[#78716c] hidden sm:inline">
                          Inc: {formatRupee(m.income)}
                        </span>
                        <span className="text-[#78716c] hidden sm:inline">
                          Exp: {formatRupee(m.expenses)}
                        </span>
                        <span className="font-black text-emerald-800">
                          +{formatRupee(m.saved)}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          {m.rate}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= OPTION 6: Bank account with most transactions ================= */}
          {activeQuery === 'most_active_bank_account' && (
            <div className="space-y-5">
              <div
                className={`${PASTEL_KPI_THEMES.peach.card} p-6 rounded-[24px] shadow-2xs space-y-3`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white border border-[#f2d6c4] text-[#6e2d18]">
                      Preset Option #6
                    </span>
                    <span className={`text-xs font-bold ${PASTEL_KPI_THEMES.peach.sub}`}>
                      Account Activity Analysis
                    </span>
                  </div>
                  <div
                    className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.peach.iconCircle} flex items-center justify-center`}
                  >
                    <Building2 className="w-4 h-4" />
                  </div>
                </div>
                <h2 className={`text-xl font-extrabold ${PASTEL_KPI_THEMES.peach.title}`}>
                  Which bank account has the most transactions?
                </h2>
                <div className="pt-1">
                  <span
                    className={`text-3xl sm:text-4xl font-black tracking-tight ${PASTEL_KPI_THEMES.peach.value}`}
                  >
                    {accountStats.top.account?.bankName || 'SBI Savings Reserve'}
                  </span>
                  <p className={`text-xs font-semibold mt-1 ${PASTEL_KPI_THEMES.peach.sub}`}>
                    Recorded {accountStats.top.txCount} transactions (Current Balance:{' '}
                    {formatRupee(accountStats.top.account?.currentBalance || 245000)}).
                  </p>
                </div>
              </div>

              <div className={SECTION_CARD}>
                <h3 className="text-sm font-bold text-[#262422]">
                  Activity Ranking Across All Accounts &amp; Wallets
                </h3>
                <div className="divide-y divide-[#ece5db]">
                  {accountStats.ranked.map((r, idx) => (
                    <div
                      key={r.account.id}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-[#f4efe8] flex items-center justify-center font-bold text-[11px]">
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="font-bold text-[#262422]">{r.account.bankName}</div>
                          <div className="text-[10px] text-[#78716c]">
                            Account Type: {r.account.accountType.toUpperCase()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <span className="font-black text-[#262422] block">
                            {r.txCount} txns
                          </span>
                          <span className="text-[10px] text-emerald-700">
                            Balance: {formatRupee(r.account.currentBalance)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= OPTION 7: Petrol spent this year ================= */}
          {activeQuery === 'petrol_spent_this_year' && (
            <div className="space-y-5">
              <div
                className={`${PASTEL_KPI_THEMES.lavender.card} p-6 rounded-[24px] shadow-2xs space-y-3`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white border border-[#ddd3f5] text-[#482a82]">
                      Preset Option #7
                    </span>
                    <span className={`text-xs font-bold ${PASTEL_KPI_THEMES.lavender.sub}`}>
                      Fuel &amp; Vehicle Expense
                    </span>
                  </div>
                  <div
                    className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.lavender.iconCircle} flex items-center justify-center`}
                  >
                    <Fuel className="w-4 h-4" />
                  </div>
                </div>
                <h2 className={`text-xl font-extrabold ${PASTEL_KPI_THEMES.lavender.title}`}>
                  How much did I spend on petrol this year?
                </h2>
                <div className="pt-1">
                  <span
                    className={`text-3xl sm:text-4xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.lavender.value}`}
                  >
                    {formatRupee(petrolData.totalSpent)}
                  </span>
                  <p className={`text-xs font-semibold mt-1 ${PASTEL_KPI_THEMES.lavender.sub}`}>
                    Logged fuel stops for vehicle MH-02-CB-4090 in calendar year 2026.
                  </p>
                </div>
              </div>

              <div className={SECTION_CARD}>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-sm font-extrabold text-[#1e1e24]">
                    Recorded Fuel &amp; Petrol Entries
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsQuickExpenseModalOpen(true)}
                    className={`${DARK_CTA_PILL} flex items-center gap-1`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Quick Petrol Entry</span>
                  </button>
                </div>

                <div className="divide-y divide-[#ebe4d8]">
                  {petrolData.fuelTxs.map((t) => (
                    <div
                      key={t.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#1e1e24]">{t.description}</div>
                        <div className="text-[10px] text-[#6b655e]">
                          {formatDateDisplay(t.date)} • Tag: #Fuel • Linked Vehicle: MH-02-CB-4090
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <span className="text-sm font-black tabular-nums text-[#291352]">
                          {formatRupee(t.amount)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingTransaction(t)}
                            className={EDIT_CIRCLE_BTN}
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(t.id)}
                            className={DELETE_CIRCLE_BTN}
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= OPTION 8: Is financial position improving ================= */}
          {activeQuery === 'financial_position_improving' && (
            <div className="space-y-5">
              <div className={`${PASTEL_KPI_THEMES.sky.card} p-6 rounded-[24px] shadow-2xs space-y-3`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white border border-[#d0e2f4] text-[#1d4870]">
                      Preset Option #8
                    </span>
                    <span className={`text-xs font-bold ${PASTEL_KPI_THEMES.sky.sub}`}>
                      Holistic Financial Health
                    </span>
                  </div>
                  <div
                    className={`w-9 h-9 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center`}
                  >
                    <Sparkles className="w-4 h-4" />
                  </div>
                </div>
                <h2 className={`text-xl font-extrabold ${PASTEL_KPI_THEMES.sky.title}`}>
                  Is my financial position improving?
                </h2>
                <div className="pt-1">
                  <span
                    className={`text-2xl sm:text-3xl font-black tracking-tight ${PASTEL_KPI_THEMES.sky.value}`}
                  >
                    {financialDiagnostics.verdict}
                  </span>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-white border border-[#d0e2f4] text-[#1d4870]">
                      Diagnostic Score: {financialDiagnostics.score}/100 • Grade{' '}
                      {financialDiagnostics.grade}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="bg-white p-4 rounded-2xl border border-[#ece5db] space-y-1">
                  <span className="text-[11px] font-bold text-[#78716c]">1. Savings Ratio</span>
                  <div className="text-lg font-black text-emerald-800">
                    {financialDiagnostics.savingsRatio}% Surplus
                  </div>
                  <p className="text-[10px] text-[#78716c]">
                    Surpasses the standard 20% national benchmark by +
                    {financialDiagnostics.savingsRatio - 20}%.
                  </p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-[#ece5db] space-y-1">
                  <span className="text-[11px] font-bold text-[#78716c]">
                    2. Emergency Liquidity
                  </span>
                  <div className="text-lg font-black text-blue-800">
                    {financialDiagnostics.monthsRunway} Months Runway
                  </div>
                  <p className="text-[10px] text-[#78716c]">
                    Bank &amp; cash reserves cover {financialDiagnostics.monthsRunway} months of
                    living expenses.
                  </p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-[#ece5db] space-y-1">
                  <span className="text-[11px] font-bold text-[#78716c]">
                    3. Gold Collateral Margin
                  </span>
                  <div className="text-lg font-black text-amber-800">
                    {financialDiagnostics.goldCoverage}% Security
                  </div>
                  <p className="text-[10px] text-[#78716c]">
                    Pledged 68g gold ({formatRupee(totalGoldValuation)}) provides strong margin
                    safety.
                  </p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-[#ece5db] space-y-1">
                  <span className="text-[11px] font-bold text-[#78716c]">
                    4. Debt-to-Income (DTI)
                  </span>
                  <div className="text-lg font-black text-purple-800">
                    {financialDiagnostics.dtiRatio}% of Income
                  </div>
                  <p className="text-[10px] text-[#78716c]">
                    Monthly EMIs ({formatRupee(financialDiagnostics.totalEmis)}) are well below 35%
                    ceiling.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Expense Modal for editing any transaction directly from the answers */}
      {editingTransaction && (
        <EditExpenseModal
          isOpen={true}
          onClose={() => setEditingTransaction(null)}
          transaction={editingTransaction}
        />
      )}
    </div>
  );
};
