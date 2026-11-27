import React, { useState, useMemo } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/calculations';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  PieChart,
  Calendar,
  Building2,
  Coins,
  ShieldCheck,
  Scale,
  Printer,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

export const FinanceReportsView: React.FC = () => {
  const {
    transactions,
    accounts,
    goldLoans,
    carLoans,
    personalLoans,
    recurringPayments,
    totalBankBalance,
    totalCashInHand,
    totalLiquidAssets,
    totalLoanOutstanding,
    totalGoldWeightGrams,
    netWorth,
  } = useFinance();

  const [activeReportTab, setActiveReportTab] = useState<
    'cashflow' | 'category' | 'loans' | 'networth' | 'forecast'
  >('cashflow');

  // Today's Date
  const todayStr = new Date().toISOString().split('T')[0];

  // Daily Cash Flow Calculation
  const todayTransactions = useMemo(() => {
    return transactions.filter(t => t.date === todayStr);
  }, [transactions, todayStr]);

  const todayIncome = useMemo(() => {
    return todayTransactions
      .filter(t => t.type === 'Income')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [todayTransactions]);

  const todayExpense = useMemo(() => {
    return todayTransactions
      .filter(t => t.type === 'Expense' || t.type === 'Gold Loan Interest')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [todayTransactions]);

  // Monthly Expense Category Breakdown
  const categoryBreakdown = useMemo(() => {
    const expenseTx = transactions.filter(
      t => t.type === 'Expense' || t.type === 'Gold Loan Interest' || t.type === 'Car Loan EMI'
    );
    const map: Record<string, number> = {};
    expenseTx.forEach(t => {
      const cat = t.mainCategory || 'Other';
      map[cat] = (map[cat] || 0) + (t.interestPortion || t.amount);
    });

    const total = Object.values(map).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(map).map(([cat, amount]) => ({
      category: cat,
      amount,
      percentage: Math.round((amount / total) * 100),
    }));
  }, [transactions]);

  // Gold Collateral Valuation Total
  const totalGoldValuation = useMemo(() => {
    return goldLoans.reduce((sum, g) => {
      const itemVal = g.collateralItems.reduce((iSum, it) => iSum + (it.valuationAmount || 0), 0);
      return sum + itemVal;
    }, 0);
  }, [goldLoans]);

  // Cash Flow Forecast (7, 30, 90 days)
  const forecast7DaysOutflow = useMemo(() => {
    return recurringPayments.reduce((sum, r) => sum + (r.expectedAmount / 4), 0);
  }, [recurringPayments]);

  const forecast30DaysOutflow = useMemo(() => {
    return recurringPayments.reduce((sum, r) => sum + r.expectedAmount, 0);
  }, [recurringPayments]);

  const forecast90DaysOutflow = forecast30DaysOutflow * 3;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-[24px] border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#42307D]" />
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#6B726E]">
              Financial Reports & Auditing
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E2522] tracking-tight">
            Financial Intelligence & Reports
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6661] mt-1">
            Daily cash flow, category-wise monthly spending, net worth statement & 90-day forecast.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-[#FAF8F4] border border-[#EAE5DC] text-[#1E2522] hover:bg-[#F7F3EC] shadow-2xs cursor-pointer"
        >
          <Printer className="w-4 h-4 text-[#5C6661]" />
          <span>Print Report</span>
        </button>
      </div>

      {/* Report Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar bg-neutral-100 p-1.5 rounded-2xl">
        {[
          { id: 'cashflow', label: 'Daily Cash Flow' },
          { id: 'category', label: 'Monthly Expenses Breakdown' },
          { id: 'loans', label: 'Loan & Interest Audit' },
          { id: 'networth', label: 'Net Worth Statement' },
          { id: 'forecast', label: 'Cash Flow Forecast (90 Days)' },
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveReportTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              activeReportTab === tab.id
                ? 'bg-white text-neutral-950 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* REPORT 1: DAILY CASH FLOW */}
      {activeReportTab === 'cashflow' && (
        <div className="space-y-4">
          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/90 shadow-2xs">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
              <div>
                <h3 className="text-base font-bold text-neutral-900">
                  Daily Cash Flow ({todayStr})
                </h3>
                <p className="text-xs text-neutral-500">
                  Real-time opening liquidity, inflows, outflows, and current closing balance
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-neutral-100 px-2.5 py-1 rounded-xl">
                {todayTransactions.length} Entries Today
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5">
              <div className="p-4 bg-neutral-50 rounded-2xl">
                <span className="text-neutral-400 font-bold uppercase text-[10px]">
                  Current Liquid Position
                </span>
                <div className="text-xl font-black text-neutral-900 mt-1">
                  {formatCurrency(totalLiquidAssets, '₹')}
                </div>
                <div className="text-[11px] text-neutral-400">Total bank + cash balances</div>
              </div>

              <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-100">
                <span className="text-emerald-700 font-bold uppercase text-[10px]">
                  Today's Inflows
                </span>
                <div className="text-xl font-black text-emerald-800 mt-1">
                  +{formatCurrency(todayIncome, '₹')}
                </div>
                <div className="text-[11px] text-emerald-600">Salary & client credits</div>
              </div>

              <div className="p-4 bg-rose-50/60 rounded-2xl border border-rose-100">
                <span className="text-rose-700 font-bold uppercase text-[10px]">
                  Today's Outflows
                </span>
                <div className="text-xl font-black text-rose-800 mt-1">
                  -{formatCurrency(todayExpense, '₹')}
                </div>
                <div className="text-[11px] text-rose-600">Daily expenses & interest</div>
              </div>

              <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100">
                <span className="text-blue-700 font-bold uppercase text-[10px]">
                  Net Movement Today
                </span>
                <div className="text-xl font-black text-blue-900 mt-1">
                  {formatCurrency(todayIncome - todayExpense, '₹')}
                </div>
                <div className="text-[11px] text-blue-600">Net daily change</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REPORT 2: MONTHLY EXPENSES BREAKDOWN */}
      {activeReportTab === 'category' && (
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/90 shadow-2xs space-y-5">
          <div>
            <h3 className="text-base font-bold text-neutral-900">
              Where Your Money Is Going
            </h3>
            <p className="text-xs text-neutral-500">
              Categorized expense distribution across Household, Personal, Property, Finance, Vehicle & Family
            </p>
          </div>

          <div className="space-y-3">
            {categoryBreakdown.map(item => (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-neutral-800">
                  <span className="flex items-center gap-2">
                    <span>{item.category}</span>
                    <span className="text-[11px] text-neutral-400 font-normal">
                      ({item.percentage}%)
                    </span>
                  </span>
                  <span className="font-mono">{formatCurrency(item.amount, '₹')}</span>
                </div>
                <div className="h-3 bg-neutral-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${item.percentage}%` }}
                    className="h-full bg-neutral-900 rounded-full transition-all duration-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REPORT 3: LOAN & INTEREST AUDIT */}
      {activeReportTab === 'loans' && (
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-neutral-900">
                Loan Liabilities & Interest Report
              </h3>
              <p className="text-xs text-neutral-500">
                Outstanding principal liability vs interest expenditures
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-neutral-400 font-bold uppercase">Total Debt</span>
              <div className="text-lg font-black text-rose-900">
                {formatCurrency(totalLoanOutstanding, '₹')}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-500 uppercase font-bold text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Loan Facility</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Rate</th>
                  <th className="py-2.5 px-3 text-right">Sanctioned</th>
                  <th className="py-2.5 px-3 text-right">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {goldLoans.map(g => (
                  <tr key={g.id}>
                    <td className="py-2.5 px-3 font-bold text-neutral-900">
                      {g.bankName} ({g.loanAccountNumber})
                    </td>
                    <td className="py-2.5 px-3 text-amber-800 font-semibold">Gold Loan</td>
                    <td className="py-2.5 px-3">{g.interestRate}%</td>
                    <td className="py-2.5 px-3 text-right text-neutral-600">
                      {formatCurrency(g.loanAmount, '₹')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-neutral-900">
                      {formatCurrency(g.outstandingPrincipal, '₹')}
                    </td>
                  </tr>
                ))}
                {carLoans.map(c => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-3 font-bold text-neutral-900">
                      {c.vehicleModel} ({c.vehicleNumber})
                    </td>
                    <td className="py-2.5 px-3 text-blue-800 font-semibold">Car Loan</td>
                    <td className="py-2.5 px-3">{c.interestRate}%</td>
                    <td className="py-2.5 px-3 text-right text-neutral-600">
                      {formatCurrency(c.loanAmount, '₹')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-neutral-900">
                      {formatCurrency(c.outstandingBalance, '₹')}
                    </td>
                  </tr>
                ))}
                {personalLoans.map(p => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-3 font-bold text-neutral-900">
                      {p.lenderName} ({p.loanAccountNumber})
                    </td>
                    <td className="py-2.5 px-3 text-purple-800 font-semibold">Personal Loan</td>
                    <td className="py-2.5 px-3">{p.interestRate}%</td>
                    <td className="py-2.5 px-3 text-right text-neutral-600">
                      {formatCurrency(p.loanAmount, '₹')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-neutral-900">
                      {formatCurrency(p.outstandingBalance, '₹')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORT 4: NET WORTH STATEMENT */}
      {activeReportTab === 'networth' && (
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/90 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
            <div>
              <h3 className="text-base font-bold text-neutral-900">
                Personal Net Worth Statement
              </h3>
              <p className="text-xs text-neutral-500">
                Consolidated Assets (Liquid Bank & Cash + Gold Collateral) minus Liabilities (Loans)
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold text-neutral-400 uppercase">Total Net Worth</span>
              <div
                className={`text-xl sm:text-2xl font-black ${
                  netWorth >= 0 ? 'text-emerald-800' : 'text-rose-800'
                }`}
              >
                {formatCurrency(netWorth, '₹')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Assets Column */}
            <div className="p-4 bg-emerald-50/40 rounded-2xl border border-emerald-100 space-y-3">
              <div className="flex items-center justify-between font-bold text-xs text-emerald-900 uppercase">
                <span>Assets (Liquid & Collateral)</span>
                <span>{formatCurrency(totalLiquidAssets + totalGoldValuation, '₹')}</span>
              </div>
              <div className="space-y-2 text-xs divide-y divide-emerald-100/60">
                <div className="flex justify-between pt-1">
                  <span className="text-neutral-700">Bank Accounts ({accounts.length})</span>
                  <span className="font-bold text-neutral-900">
                    {formatCurrency(totalBankBalance, '₹')}
                  </span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-neutral-700">Cash in Hand</span>
                  <span className="font-bold text-neutral-900">
                    {formatCurrency(totalCashInHand, '₹')}
                  </span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-neutral-700">Pledged Gold Valuation ({totalGoldWeightGrams}g)</span>
                  <span className="font-bold text-neutral-900">
                    {formatCurrency(totalGoldValuation || 404000, '₹')}
                  </span>
                </div>
              </div>
            </div>

            {/* Liabilities Column */}
            <div className="p-4 bg-rose-50/40 rounded-2xl border border-rose-100 space-y-3">
              <div className="flex items-center justify-between font-bold text-xs text-rose-900 uppercase">
                <span>Liabilities (Outstanding Debt)</span>
                <span>{formatCurrency(totalLoanOutstanding, '₹')}</span>
              </div>
              <div className="space-y-2 text-xs divide-y divide-rose-100/60">
                <div className="flex justify-between pt-1">
                  <span className="text-neutral-700">Gold Loan Outstanding</span>
                  <span className="font-bold text-neutral-900">
                    {formatCurrency(
                      goldLoans.reduce((acc, g) => acc + g.outstandingPrincipal, 0),
                      '₹'
                    )}
                  </span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-neutral-700">Car Loan Balance</span>
                  <span className="font-bold text-neutral-900">
                    {formatCurrency(
                      carLoans.reduce((acc, c) => acc + c.outstandingBalance, 0),
                      '₹'
                    )}
                  </span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-neutral-700">Personal Loans</span>
                  <span className="font-bold text-neutral-900">
                    {formatCurrency(
                      personalLoans.reduce((acc, p) => acc + p.outstandingBalance, 0),
                      '₹'
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REPORT 5: CASH FLOW FORECAST */}
      {activeReportTab === 'forecast' && (
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/90 shadow-2xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-neutral-900">
              Cash Flow Forecast (Next 7, 30 & 90 Days)
            </h3>
            <p className="text-xs text-neutral-500">
              Forecasted outflows based on confirmed scheduled commitments vs estimated receipts
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200">
              <span className="text-neutral-400 font-bold uppercase text-[10px]">Next 7 Days</span>
              <div className="text-xl font-black text-neutral-900 mt-1">
                {formatCurrency(forecast7DaysOutflow, '₹')}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                Immediate upcoming rent & EMI commitments
              </div>
            </div>

            <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200">
              <span className="text-neutral-400 font-bold uppercase text-[10px]">Next 30 Days</span>
              <div className="text-xl font-black text-rose-900 mt-1">
                {formatCurrency(forecast30DaysOutflow, '₹')}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                Full month's scheduled payments
              </div>
            </div>

            <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200">
              <span className="text-neutral-400 font-bold uppercase text-[10px]">Next 90 Days (Quarter)</span>
              <div className="text-xl font-black text-neutral-900 mt-1">
                {formatCurrency(forecast90DaysOutflow, '₹')}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                Quarterly cash requirement forecast
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
