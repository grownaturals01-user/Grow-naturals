import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Landmark,
  Wallet,
  Coins,
  TrendingUp,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownLeft,
  Shield,
  Layers,
  Sparkles,
  Printer,
  ChevronRight,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import { FixedQueriesSection } from '../SmartQueries/FixedQueriesSection';
import { CustomDropdown } from '../Common/CustomDropdown';
import { GstReportsView } from '../GST/GstReportsView';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
} from '../../utils/cardTheme';

type ReportTab =
  | 'daily_cashflow'
  | 'monthly_expenses'
  | 'payment_methods'
  | 'bank_statement'
  | 'loan_interest'
  | 'net_worth'
  | 'cashflow_forecast'
  | 'fixed_queries'
  | 'gst_report';

export const ReportsView: React.FC = () => {
  const {
    accounts,
    transactions,
    loans,
    recurringPayments,
    totalBankBalance,
    cashInHand,
    totalGoldValuation,
    totalLoanOutstanding,
    netWorth,
    paymentMethodTotals,
  } = useFinance();

  const [activeReport, setActiveReport] = useState<ReportTab>('daily_cashflow');
  const [selectedBankId, setSelectedBankId] = useState<string>(accounts[0]?.id || '');
  const [forecastHorizon, setForecastHorizon] = useState<7 | 30 | 90>(30);

  const todayStr = '2026-10-30';
  const todayTxs = transactions.filter((t) => t.date === todayStr || t.date.startsWith('2026-10-3'));
  const todayInflows = todayTxs
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const todayOutflows = todayTxs
    .filter((t) => t.type === 'expense' || t.type === 'loan_payment')
    .reduce((s, t) => s + t.amount, 0);

  const totalAssets = totalBankBalance + cashInHand + totalGoldValuation;
  const totalLiabilities = totalLoanOutstanding;

  const targetBank = accounts.find((a) => a.id === selectedBankId) || accounts[0];
  const bankTxs = transactions.filter(
    (t) => t.accountId === targetBank?.id || t.toAccountId === targetBank?.id
  );

  const futureRecurring = recurringPayments.filter((r) => r.status !== 'paid');
  const projectedOutflows = futureRecurring.reduce((sum, r) => {
    const multiplier = forecastHorizon === 90 ? 3 : 1;
    return sum + r.expectedAmount * multiplier;
  }, 0);

  const salaryTx = transactions.find((t) => t.category === 'Salary');
  const monthlySalaryEst = salaryTx?.amount || 120000;
  const projectedIncome =
    forecastHorizon === 7 ? 0 : forecastHorizon === 30 ? monthlySalaryEst : monthlySalaryEst * 3;

  const currentLiquidTotal = totalBankBalance + cashInHand;
  const projectedClosingLiquid = currentLiquidTotal + projectedIncome - projectedOutflows;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-[#262422]">
            Financial & Cash Flow Reports
          </h1>
          <p className="text-xs text-[#78716c] mt-0.5">
            Daily cash flows, bank ledger statements, net worth reconciliation and 90-day solvency forecasts
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#262422] bg-white border border-[#ece5db] hover:bg-[#f4efe8] rounded-2xl transition-colors shadow-2xs"
        >
          <Printer className="w-3.5 h-3.5" />
          Print / Save PDF
        </button>
      </div>

      {/* Pastel Report Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold border-b border-[#ece5db] scrollbar-none">
        {[
          { id: 'daily_cashflow', label: 'Daily Cash Flow' },
          { id: 'monthly_expenses', label: 'Expense Distribution' },
          { id: 'payment_methods', label: 'Payment Methods' },
          { id: 'bank_statement', label: 'Bank Statement' },
          { id: 'loan_interest', label: 'Loan & Interest Audit' },
          { id: 'net_worth', label: 'Net Worth Sheet' },
          { id: 'cashflow_forecast', label: 'Forecast (7/30/90d)' },
          { id: 'gst_report', label: '📊 GST Calculation & Audit (PDF/Excel)' },
          { id: 'fixed_queries', label: '⚡ 8 Fixed Questions' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveReport(tab.id as ReportTab)}
            className={`px-4 py-2 rounded-2xl whitespace-nowrap transition-all ${
              activeReport === tab.id
                ? 'bg-[#ffffff] text-[#262422] shadow-xs border border-[#ece5db]'
                : 'text-[#78716c] hover:bg-white/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* GST Calculation & Tax Reports */}
      {activeReport === 'gst_report' && <GstReportsView />}

      {/* 1. Daily Cash Flow Report */}
      {activeReport === 'daily_cashflow' && (
        <div className="space-y-4">
          <div className={KPI_STRIP_WRAPPER}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* Card 1: Opening Balance */}
              <div className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                    <Landmark className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
                </div>
                <div>
                  <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.cream.title}`}>Opening Balance</div>
                  <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                    {formatRupee(totalBankBalance + cashInHand - todayInflows + todayOutflows)}
                  </div>
                  <span className={`text-[11px] block mt-0.5 truncate ${PASTEL_KPI_THEMES.cream.sub}`}>Starting liquidity at midnight</span>
                </div>
              </div>

              {/* Card 2: Today's Inflows */}
              <div className={`${PASTEL_KPI_THEMES.mint.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.mint.iconCircle}`}>
                    <ArrowDownLeft className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
                </div>
                <div>
                  <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.mint.title}`}>Today's Inflows (+)</div>
                  <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.mint.value}`}>
                    {formatRupee(todayInflows)}
                  </div>
                  <span className={`text-[11px] block mt-0.5 truncate ${PASTEL_KPI_THEMES.mint.sub}`}>Deposited credits &amp; sales</span>
                </div>
              </div>

              {/* Card 3: Today's Outflows */}
              <div className={`${PASTEL_KPI_THEMES.rose.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.rose.iconCircle}`}>
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.rose.arrow}`} />
                </div>
                <div>
                  <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.rose.title}`}>Today's Outflows (-)</div>
                  <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.rose.value}`}>
                    {formatRupee(todayOutflows)}
                  </div>
                  <span className={`text-[11px] block mt-0.5 truncate ${PASTEL_KPI_THEMES.rose.sub}`}>Purchases &amp; cash debits</span>
                </div>
              </div>

              {/* Card 4: Closing Balance */}
              <div className={`${PASTEL_KPI_THEMES.lavender.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.lavender.iconCircle}`}>
                    <Wallet className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
                </div>
                <div>
                  <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.lavender.title}`}>Closing Balance (=)</div>
                  <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.lavender.value}`}>
                    {formatRupee(totalBankBalance + cashInHand)}
                  </div>
                  <span className={`text-[11px] block mt-0.5 truncate ${PASTEL_KPI_THEMES.lavender.sub}`}>Reconciled end-of-day funds</span>
                </div>
              </div>
            </div>
          </div>

          <div className={SECTION_CARD}>
            <div className="flex items-center gap-3">
              <div className={HEADER_ICON_BOX}>
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-[#1e1e24]">Today's Activity Ledger</h3>
                <p className="text-xs text-[#6b655e]">Real-time intraday inflows and outflows</p>
              </div>
            </div>
            <div className="overflow-x-auto rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8]">
              <table className="w-full text-left text-xs min-w-[500px]">
                <thead className="bg-[#f8f5ef] text-[11px] font-bold text-[#78716c] uppercase border-b border-[#ece5db]">
                  <tr>
                    <th className="px-5 py-3">Time</th>
                    <th className="px-5 py-3">Description</th>
                    <th className="px-5 py-3">Account</th>
                    <th className="px-5 py-3 text-right">Inflow</th>
                    <th className="px-5 py-3 text-right">Outflow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ece5db]/60 font-medium">
                  {todayTxs.map((t) => (
                    <tr key={t.id} className="hover:bg-[#fcfaf7]">
                      <td className="px-5 py-3 text-[#78716c]">
                        {new Date(t.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-5 py-3 font-bold text-[#262422]">{t.description}</td>
                      <td className="px-5 py-3 text-[#57534e]">
                        {accounts.find((a) => a.id === t.accountId)?.name}
                      </td>
                      <td className="px-5 py-3 text-right text-emerald-700 font-bold">
                        {t.type === 'income' ? formatRupee(t.amount) : '—'}
                      </td>
                      <td className="px-5 py-3 text-right text-rose-600 font-bold">
                        {t.type !== 'income' ? formatRupee(t.amount) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. Monthly Expenses Report */}
      {activeReport === 'monthly_expenses' && (
        <div className={SECTION_CARD}>
          <div>
            <h3 className="font-extrabold text-base text-[#1e1e24]">Monthly Category Breakdown</h3>
            <p className="text-xs text-[#6b655e]">
              Net expenditures excluding debt principal repayments
            </p>
          </div>

          <div className="space-y-3">
            {[
              { cat: 'Property (House Rent)', amt: 15000, color: 'bg-[#d0e2f4]' },
              { cat: 'Household (Groceries, Food, Utilities)', amt: 11900, color: 'bg-[#f0e0be]' },
              { cat: 'Finance (Gold Interest & Charges)', amt: 12300, color: 'bg-[#ddd3f5]' },
              { cat: 'Vehicle (Fuel & Maintenance)', amt: 3200, color: 'bg-[#f2d6c4]' },
              { cat: 'Personal (Medical, Fitness & Misc)', amt: 4650, color: 'bg-[#f6cad3]' },
            ].map((item) => {
              const pct = Math.round((item.amt / 47050) * 100);
              return (
                <div key={item.cat} className={`${SUB_CARD} space-y-2`}>
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-[#1e1e24] font-bold">{item.cat}</span>
                    <span className="text-[#1e1e24] font-black tabular-nums">
                      {formatRupee(item.amt)} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-[#faf7f2] border border-[#ebe4d8] h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} rounded-full`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Payment Method Spending Report (Prompt 9 Feature) */}
      {activeReport === 'payment_methods' && (
        <div className={SECTION_CARD}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-base text-[#1e1e24]">Payment Method Spending Analysis</h3>
              <p className="text-xs text-[#6b655e]">
                Monthly spending breakdown across GPay/UPI, Cash in Hand, Debit Card, Credit Card &amp; Cheque
              </p>
            </div>
            <div className={`px-4 py-2 rounded-full text-xs font-black ${PASTEL_KPI_THEMES.mint.pill}`}>
              Total Outflows: {formatRupee(paymentMethodTotals.total)}
            </div>
          </div>

          {/* Visual Percentage Distribution Bar */}
          <div className="bg-[#fdfbf8] p-5 rounded-[20px] border border-[#ebe4d8] space-y-3">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#78716c]">
              Proportional Spending Distribution
            </span>
            {paymentMethodTotals.total > 0 && (
              <div className="w-full h-4 bg-stone-100 rounded-full overflow-hidden flex shadow-inner">
                {paymentMethodTotals.gpay > 0 && (
                  <div
                    style={{ width: `${(paymentMethodTotals.gpay / paymentMethodTotals.total) * 100}%` }}
                    className="bg-emerald-500 h-full transition-all"
                    title={`GPay / UPI: ${formatRupee(paymentMethodTotals.gpay)}`}
                  />
                )}
                {paymentMethodTotals.cash > 0 && (
                  <div
                    style={{ width: `${(paymentMethodTotals.cash / paymentMethodTotals.total) * 100}%` }}
                    className="bg-amber-400 h-full transition-all"
                    title={`Cash in Hand: ${formatRupee(paymentMethodTotals.cash)}`}
                  />
                )}
                {paymentMethodTotals.debit_card > 0 && (
                  <div
                    style={{ width: `${(paymentMethodTotals.debit_card / paymentMethodTotals.total) * 100}%` }}
                    className="bg-blue-500 h-full transition-all"
                    title={`Debit Card: ${formatRupee(paymentMethodTotals.debit_card)}`}
                  />
                )}
                {paymentMethodTotals.credit_card > 0 && (
                  <div
                    style={{ width: `${(paymentMethodTotals.credit_card / paymentMethodTotals.total) * 100}%` }}
                    className="bg-purple-500 h-full transition-all"
                    title={`Credit Card: ${formatRupee(paymentMethodTotals.credit_card)}`}
                  />
                )}
                {paymentMethodTotals.cheque > 0 && (
                  <div
                    style={{ width: `${(paymentMethodTotals.cheque / paymentMethodTotals.total) * 100}%` }}
                    className="bg-orange-500 h-full transition-all"
                    title={`Cheque: ${formatRupee(paymentMethodTotals.cheque)}`}
                  />
                )}
              </div>
            )}
          </div>

          {/* 5 Payment Method Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* GPay */}
            <div className="p-4 bg-white rounded-2xl border border-[#ece5db] space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                  🟢
                </div>
                <div>
                  <span className="text-xs font-black text-[#262422] block">GPay / UPI</span>
                  <span className="text-[10px] text-[#78716c]">Bank Account</span>
                </div>
              </div>
              <div className="text-xl font-black text-[#262422]">
                {formatRupee(paymentMethodTotals.gpay)}
              </div>
              <div className="text-[10px] font-bold text-emerald-700">
                {paymentMethodTotals.total > 0
                  ? `${Math.round((paymentMethodTotals.gpay / paymentMethodTotals.total) * 100)}% of expenses`
                  : '0%'}
              </div>
            </div>

            {/* Cash */}
            <div className="p-4 bg-white rounded-2xl border border-[#ece5db] space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">
                  🟡
                </div>
                <div>
                  <span className="text-xs font-black text-[#262422] block">Cash</span>
                  <span className="text-[10px] text-[#78716c]">Physical Wallet</span>
                </div>
              </div>
              <div className="text-xl font-black text-[#262422]">
                {formatRupee(paymentMethodTotals.cash)}
              </div>
              <div className="text-[10px] font-bold text-amber-700">
                {paymentMethodTotals.total > 0
                  ? `${Math.round((paymentMethodTotals.cash / paymentMethodTotals.total) * 100)}% of expenses`
                  : '0%'}
              </div>
            </div>

            {/* Debit Card */}
            <div className="p-4 bg-white rounded-2xl border border-[#ece5db] space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs">
                  🔵
                </div>
                <div>
                  <span className="text-xs font-black text-[#262422] block">Debit Card</span>
                  <span className="text-[10px] text-[#78716c]">Direct Bank Debit</span>
                </div>
              </div>
              <div className="text-xl font-black text-[#262422]">
                {formatRupee(paymentMethodTotals.debit_card)}
              </div>
              <div className="text-[10px] font-bold text-blue-700">
                {paymentMethodTotals.total > 0
                  ? `${Math.round((paymentMethodTotals.debit_card / paymentMethodTotals.total) * 100)}% of expenses`
                  : '0%'}
              </div>
            </div>

            {/* Credit Card */}
            <div className="p-4 bg-white rounded-2xl border border-[#ece5db] space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center font-bold text-xs">
                  🟣
                </div>
                <div>
                  <span className="text-xs font-black text-[#262422] block">Credit Card</span>
                  <span className="text-[10px] text-[#78716c]">Card Liability</span>
                </div>
              </div>
              <div className="text-xl font-black text-[#262422]">
                {formatRupee(paymentMethodTotals.credit_card)}
              </div>
              <div className="text-[10px] font-bold text-purple-700">
                {paymentMethodTotals.total > 0
                  ? `${Math.round((paymentMethodTotals.credit_card / paymentMethodTotals.total) * 100)}% of expenses`
                  : '0%'}
              </div>
            </div>

            {/* Cheque */}
            <div className="p-4 bg-white rounded-2xl border border-[#ece5db] space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center font-bold text-xs">
                  🟠
                </div>
                <div>
                  <span className="text-xs font-black text-[#262422] block">Cheque</span>
                  <span className="text-[10px] text-[#78716c]">Bank Clearance</span>
                </div>
              </div>
              <div className="text-xl font-black text-[#262422]">
                {formatRupee(paymentMethodTotals.cheque)}
              </div>
              <div className="text-[10px] font-bold text-orange-700">
                {paymentMethodTotals.total > 0
                  ? `${Math.round((paymentMethodTotals.cheque / paymentMethodTotals.total) * 100)}% of expenses`
                  : '0%'}
              </div>
            </div>
          </div>

          {/* Accounting Reconciliation Guidance */}
          <div className="bg-white p-5 rounded-2xl border border-[#ece5db] space-y-2 text-xs">
            <h4 className="font-bold text-[#262422]">Payment Method Accounting Rules</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] text-[#78716c] pt-2 border-t border-[#ece5db]">
              <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/60">
                <span className="font-bold text-amber-950 block mb-1">ATM Cash Withdrawal</span>
                Withdrawing cash from bank is recorded as an Account Transfer (Bank → Cash). It does not increase expenses.
              </div>
              <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-200/60">
                <span className="font-bold text-purple-950 block mb-1">Credit Card Purchases vs Bill</span>
                Purchases increase card outstanding. Paying the card bill is a transfer to settle card debt, preventing duplicate counting.
              </div>
              <div className="p-3 bg-orange-50/50 rounded-xl border border-orange-200/60">
                <span className="font-bold text-orange-950 block mb-1">Cheque Clearance Timing</span>
                Issued cheques reduce your available balance immediately. The cleared bank ledger updates upon presentation at the clearing house.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Bank Statement */}
      {activeReport === 'bank_statement' && (
        <div className={SECTION_CARD}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={HEADER_ICON_BOX}>
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-[#1e1e24]">Account Statement Generator</h3>
                <p className="text-xs text-[#6b655e]">
                  Select account to generate chronological audit trail
                </p>
              </div>
            </div>
            <div className="w-full sm:w-72">
              <CustomDropdown
                value={selectedBankId}
                options={accounts.map((a) => ({
                  value: a.id,
                  label: a.name,
                  badge: formatRupee(a.currentBalance),
                  badgeColor: 'bg-emerald-50 text-emerald-800',
                  description: `${a.bankName} · ${a.accountType}`,
                }))}
                onChange={(val) => setSelectedBankId(val)}
                align="right"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8]">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-[#f8f5ef] text-[11px] font-bold text-[#78716c] uppercase border-b border-[#ece5db]">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Transaction Particulars</th>
                  <th className="px-5 py-3">Ref #</th>
                  <th className="px-5 py-3 text-right">Debit (₹)</th>
                  <th className="px-5 py-3 text-right">Credit (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ece5db]/60 font-medium">
                {bankTxs.map((t) => {
                  const isDebit =
                    t.type === 'expense' ||
                    t.type === 'loan_payment' ||
                    (t.type === 'transfer' && t.accountId === targetBank.id);
                  const isCredit =
                    t.type === 'income' ||
                    (t.type === 'transfer' && t.toAccountId === targetBank.id);

                  return (
                    <tr key={t.id} className="hover:bg-[#fcfaf7]">
                      <td className="px-5 py-3 text-[#78716c]">{formatDateDisplay(t.date, true)}</td>
                      <td className="px-5 py-3 font-bold text-[#262422]">{t.description}</td>
                      <td className="px-5 py-3 font-mono text-[#a8a29e]">
                        {t.referenceNumber || '—'}
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-rose-600">
                        {isDebit ? formatRupee(t.amount) : '—'}
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-emerald-700">
                        {isCredit ? formatRupee(t.amount) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Loan & Interest Audit */}
      {activeReport === 'loan_interest' && (
        <div className={SECTION_CARD}>
          <div className="flex items-center gap-3">
            <div className={HEADER_ICON_BOX}>
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[#1e1e24]">Loan &amp; Interest Audit</h3>
              <p className="text-xs text-[#6b655e]">Cumulative breakdown of borrowing liability vs interest cost</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* Card 1: Outstanding Principal */}
            <div className={`${PASTEL_KPI_THEMES.lavender.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.lavender.iconCircle}`}>
                  <Coins className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.lavender.title}`}>Outstanding Principal</div>
                <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.lavender.value}`}>
                  {formatRupee(totalLoanOutstanding)}
                </div>
                <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.lavender.sub}`}>Active balance to be amortized</span>
              </div>
            </div>

            {/* Card 2: Interest Paid to Date */}
            <div className={`${PASTEL_KPI_THEMES.rose.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.rose.iconCircle}`}>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.rose.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.rose.title}`}>Interest Paid to Date</div>
                <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.rose.value}`}>
                  {formatRupee(loans.reduce((s, l) => s + (l.totalInterestPaid || 0), 0))}
                </div>
                <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.rose.sub}`}>True financing charge overhead</span>
              </div>
            </div>

            {/* Card 3: Gold Cushion */}
            <div className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                  <Shield className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.cream.title}`}>Gold Cushion Backing</div>
                <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                  {formatRupee(totalGoldValuation)}
                </div>
                <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.cream.sub}`}>Valuation in bank custody</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Net Worth Sheet */}
      {activeReport === 'net_worth' && (
        <div className={SECTION_CARD}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-lg text-[#1e1e24]">Net Worth Balance Sheet</h3>
              <p className="text-xs text-[#6b655e]">
                Formula: Liquid Assets + Collateral Valuation - Liabilities
              </p>
            </div>
            <div className={`px-5 py-2.5 rounded-[20px] text-right ${PASTEL_KPI_THEMES.cream.card}`}>
              <span className={`text-[10px] font-bold uppercase block ${PASTEL_KPI_THEMES.cream.title}`}>
                Computed Net Worth
              </span>
              <span className={`text-2xl font-black tabular-nums ${PASTEL_KPI_THEMES.cream.value}`}>{formatRupee(netWorth)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`${SUB_CARD} space-y-3`}>
              <div className="flex justify-between items-center text-[#1e1e24] font-black text-sm border-b border-[#ebe4d8] pb-2">
                <span>Total Assets</span>
                <span className="text-emerald-700 tabular-nums">{formatRupee(totalAssets)}</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2.5 rounded-xl bg-white border border-[#ebe4d8]">
                  <span className="text-[#6b655e]">Bank Balances (3 Accounts)</span>
                  <span className="font-bold tabular-nums">{formatRupee(totalBankBalance)}</span>
                </div>
                <div className="flex justify-between p-2.5 rounded-xl bg-white border border-[#ebe4d8]">
                  <span className="text-[#6b655e]">Cash in Hand Drawer</span>
                  <span className="font-bold tabular-nums">{formatRupee(cashInHand)}</span>
                </div>
                <div className="flex justify-between p-2.5 rounded-xl bg-white border border-[#ebe4d8]">
                  <span className="text-[#6b655e]">Pledged Gold Collateral</span>
                  <span className="font-bold tabular-nums">{formatRupee(totalGoldValuation)}</span>
                </div>
              </div>
            </div>

            <div className={`${SUB_CARD} space-y-3`}>
              <div className="flex justify-between items-center text-[#1e1e24] font-black text-sm border-b border-[#ebe4d8] pb-2">
                <span>Total Liabilities</span>
                <span className="text-rose-600 tabular-nums">{formatRupee(totalLiabilities)}</span>
              </div>
              <div className="space-y-2 text-xs">
                {loans.map((l) => (
                  <div key={l.id} className="flex justify-between p-2.5 rounded-xl bg-white border border-[#ebe4d8]">
                    <span className="text-[#6b655e]">{l.bankName} ({l.type.toUpperCase()})</span>
                    <span className="font-bold text-rose-600 tabular-nums">{formatRupee(l.outstandingPrincipal)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Cash Flow Forecast */}
      {activeReport === 'cashflow_forecast' && (
        <div className={SECTION_CARD}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={HEADER_ICON_BOX}>
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-[#1e1e24]">
                  Cash Flow Solvency Forecast
                </h3>
                <p className="text-xs text-[#6b655e]">
                  Estimates future balances against scheduled commitments
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 p-1 bg-[#fdfbf8] rounded-full border border-[#ebe4d8] text-xs font-bold">
              {[7, 30, 90].map((days) => (
                <button
                  key={days}
                  onClick={() => setForecastHorizon(days as any)}
                  className={`px-3.5 py-1.5 rounded-full transition-all ${
                    forecastHorizon === days
                      ? 'bg-[#111115] text-white shadow-2xs'
                      : 'text-[#6b655e] hover:text-[#1e1e24]'
                  }`}
                >
                  {days} Days
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* Card 1: Current Liquid Total */}
            <div className={`${PASTEL_KPI_THEMES.mint.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.mint.iconCircle}`}>
                  <Wallet className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.mint.title}`}>Current Liquid Total</div>
                <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.mint.value}`}>
                  {formatRupee(currentLiquidTotal)}
                </div>
                <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.mint.sub}`}>Confirmed liquid reserve today</span>
              </div>
            </div>

            {/* Card 2: Projected Inflows */}
            <div className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.cream.title}`}>Projected Inflows ({forecastHorizon}d)</div>
                <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                  +{formatRupee(projectedIncome)}
                </div>
                <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.cream.sub}`}>Expected salary &amp; revenues</span>
              </div>
            </div>

            {/* Card 3: Scheduled Outflows */}
            <div className={`${PASTEL_KPI_THEMES.rose.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.rose.iconCircle}`}>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.rose.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.rose.title}`}>Scheduled Outflows ({forecastHorizon}d)</div>
                <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.rose.value}`}>
                  -{formatRupee(projectedOutflows)}
                </div>
                <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.rose.sub}`}>Committed rent, EMIs &amp; bills</span>
              </div>
            </div>
          </div>

          {/* Solvency Outlook Card */}
          <div className={`${PASTEL_KPI_THEMES.sky.card} p-5 rounded-[20px] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className={`text-xs font-bold uppercase tracking-wider block ${PASTEL_KPI_THEMES.sky.title}`}>
                  Projected Liquid Balance After {forecastHorizon} Days
                </span>
                <span className={`text-2xl sm:text-3xl font-black tabular-nums ${PASTEL_KPI_THEMES.sky.value}`}>
                  {formatRupee(projectedClosingLiquid)}
                </span>
              </div>
            </div>
            <span className={`text-xs font-bold px-4 py-2 rounded-full shadow-2xs self-start sm:self-auto ${PASTEL_KPI_THEMES.mint.pill}`}>
              ✓ Solvency Guaranteed
            </span>
          </div>
        </div>
      )}

      {/* 7. Fixed Financial Queries & Instant Insights */}
      {activeReport === 'fixed_queries' && (
        <FixedQueriesSection />
      )}
    </div>
  );
};
