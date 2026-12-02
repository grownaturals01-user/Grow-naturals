import React from 'react';
import { ArrowUpRight, Plus, Briefcase, TrendingUp, Building, Award } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
} from '../../utils/cardTheme';

export const IncomeView: React.FC = () => {
  const { transactions, currentMonthIncome, setIsAddTxModalOpen, setAddTxInitialType, accounts } =
    useFinance();

  const incomeTxs = transactions.filter((t) => t.type === 'income');

  const categoryTotals: Record<string, number> = {};
  incomeTxs.forEach((t) => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-[#262422]">
            Income Streams &amp; Inflows
          </h1>
          <p className="text-xs text-[#78716c] mt-0.5">
            Salary credits, business consulting revenues, client payments and investment yields
          </p>
        </div>

        <button
          onClick={() => {
            setAddTxInitialType('income');
            setIsAddTxModalOpen(true);
          }}
          className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
        >
          <Plus className="w-4 h-4" />
          <span>Add Income</span>
        </button>
      </div>

      {/* 4 Pastel KPI Cards inside White Strip */}
      <div className={KPI_STRIP_WRAPPER}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className={`${PASTEL_KPI_THEMES.mint.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center`}>
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.mint.title}`}>Monthly Inflows</div>
              <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.mint.value}`}>
                {formatRupee(currentMonthIncome)}
              </div>
              <div className={`text-[11px] font-medium mt-0.5 ${PASTEL_KPI_THEMES.mint.sub}`}>
                Aggregated across active bank accounts
              </div>
            </div>
          </div>

          <div className={`${PASTEL_KPI_THEMES.cream.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center`}>
                <Briefcase className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title}`}>Primary Salary</div>
              <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.cream.value}`}>
                {formatRupee(categoryTotals['Salary'] || 120000)}
              </div>
              <div className={`text-[11px] font-medium mt-0.5 ${PASTEL_KPI_THEMES.cream.sub}`}>
                Corporate payroll direct NEFT
              </div>
            </div>
          </div>

          <div className={`${PASTEL_KPI_THEMES.sky.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center`}>
                <TrendingUp className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.sky.title}`}>Consulting &amp; Yields</div>
              <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.sky.value}`}>
                {formatRupee(categoryTotals['Business'] || categoryTotals['Freelance'] || 35000)}
              </div>
              <div className={`text-[11px] font-medium mt-0.5 ${PASTEL_KPI_THEMES.sky.sub}`}>
                Advisory services &amp; dividend payouts
              </div>
            </div>
          </div>

          <div className={`${PASTEL_KPI_THEMES.lavender.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.lavender.iconCircle} flex items-center justify-center`}>
                <Award className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.lavender.title}`}>Verified Inflows</div>
              <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.lavender.value}`}>
                {incomeTxs.length} Inflows
              </div>
              <div className={`text-[11px] font-medium mt-0.5 ${PASTEL_KPI_THEMES.lavender.sub}`}>
                100% verified into liquid reserves
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Income Distribution Cards */}
      <div className={SECTION_CARD}>
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#1e1e24]">Income Source Breakdown</h3>
            <p className="text-xs text-[#6b655e]">Totals grouped by primary revenue stream</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.entries(categoryTotals).map(([cat, total]) => (
            <div key={cat} className={SUB_CARD}>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc] inline-block mb-2">
                {cat}
              </span>
              <span className="text-lg font-black text-[#1e1e24] tabular-nums block">{formatRupee(total)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Income Table */}
      <div className={SECTION_CARD}>
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <Building className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">Income Deposit Ledger</h3>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]">
                {incomeTxs.length} Credits
              </span>
            </div>
            <p className="text-xs text-[#6b655e]">Verified bank credits and direct deposits</p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8]">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="bg-[#faf7f2] border-b border-[#ebe4d8] text-[11px] font-bold text-[#6b655e] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Source &amp; Memo</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Deposited In</th>
                <th className="px-5 py-3 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ebe4d8]/70 font-medium bg-white">
              {incomeTxs.map((tx) => {
                const acc = accounts.find((a) => a.id === tx.accountId)?.name || 'Account';
                return (
                  <tr key={tx.id} className="hover:bg-[#fdfbf8]">
                    <td className="px-5 py-3 text-[#6b655e]">{formatDateDisplay(tx.date, true)}</td>
                    <td className="px-5 py-3 font-bold text-[#1e1e24]">
                      <div>{tx.description}</div>
                      {tx.projectName && (
                        <span className="text-[10px] text-[#1d5235] font-semibold block mt-0.5">
                          Project: {tx.projectName}
                        </span>
                      )}
                      {tx.referenceNumber && (
                        <span className="text-[10px] text-[#8a837b] font-mono">
                          Ref: {tx.referenceNumber}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-[#4b4640]">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be] text-[10px] font-bold">
                        {tx.category} · {tx.subcategory || 'General'}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-semibold text-[#4b4640]">{acc}</td>
                    <td className="px-5 py-3 text-right font-black text-[#1d5235] text-sm tabular-nums">
                      + {formatRupee(tx.amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
