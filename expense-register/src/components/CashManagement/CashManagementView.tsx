import React, { useState } from 'react';
import {
  Wallet,
  Coins,
  ArrowRightLeft,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  Plus,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import { DailyReconciliationModal } from './DailyReconciliationModal';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
} from '../../utils/cardTheme';

export const CashManagementView: React.FC = () => {
  const {
    cashInHand,
    accounts,
    transactions,
    reconciliations,
    setIsAddTxModalOpen,
    setAddTxInitialType,
    setIsTransferModalOpen,
  } = useFinance();

  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);

  const cashAccount = accounts.find((a) => a.accountType === 'cash') || accounts[0];

  const cashTransactions = transactions.filter(
    (tx) => tx.accountId === cashAccount?.id || tx.toAccountId === cashAccount?.id
  );

  const cashInflow = cashTransactions
    .filter((tx) => tx.type === 'income' || (tx.type === 'transfer' && tx.toAccountId === cashAccount?.id))
    .reduce((sum, tx) => sum + tx.amount, 0);

  const cashOutflow = cashTransactions
    .filter((tx) => tx.type === 'expense' || (tx.type === 'transfer' && tx.accountId === cashAccount?.id))
    .reduce((sum, tx) => sum + tx.amount, 0);

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-[#262422]">
              Cash Drawer Management
            </h1>
            <p className="text-xs text-[#78716c] mt-0.5">
              Physical cash in hand, ATM withdrawals, petty cash outlays and daily denomination audits
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsTransferModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#1d4870] bg-[#eef5fc] hover:bg-[#e3effa] border border-[#d0e2f4] rounded-full transition-colors"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              ATM Cash Withdrawal
            </button>
            <button
              onClick={() => setIsAuditModalOpen(true)}
              className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
            >
              <ShieldCheck className="w-4 h-4 text-[#fbf3e1]" />
              Evening Audit Check
            </button>
          </div>
        </div>

        {/* 4 Pastel KPI Cards inside White Strip */}
        <div className={KPI_STRIP_WRAPPER}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`${PASTEL_KPI_THEMES.cream.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 group`}>
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center`}>
                  <Wallet className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title}`}>Physical Cash in Hand</div>
                <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.cream.value}`}>
                  {formatRupee(cashInHand)}
                </div>
                <span className={`text-[11px] font-medium block truncate ${PASTEL_KPI_THEMES.cream.sub}`}>
                  Verified opening: {formatRupee(cashAccount?.openingBalance || 10000)}
                </span>
              </div>
            </div>

            <div className={`${PASTEL_KPI_THEMES.sky.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 group`}>
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center`}>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.sky.title}`}>ATM Cash Additions</div>
                <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.sky.value}`}>
                  {formatRupee(cashInflow)}
                </div>
                <span className={`text-[11px] font-medium block truncate ${PASTEL_KPI_THEMES.sky.sub}`}>
                  Added to drawer this cycle
                </span>
              </div>
            </div>

            <div className={`${PASTEL_KPI_THEMES.rose.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 group`}>
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.rose.iconCircle} flex items-center justify-center`}>
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.rose.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.rose.title}`}>Petty Cash Spent</div>
                <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.rose.value}`}>
                  {formatRupee(cashOutflow)}
                </div>
                <span className={`text-[11px] font-medium block truncate ${PASTEL_KPI_THEMES.rose.sub}`}>
                  Groceries, staff &amp; supplies
                </span>
              </div>
            </div>

            <div
              onClick={() => setIsAuditModalOpen(true)}
              className={`cursor-pointer ${PASTEL_KPI_THEMES.mint.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 group`}
            >
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center`}>
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow} group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.mint.title}`}>Vault Reconciliation</div>
                <div className={`text-2xl font-black tracking-tight tabular-nums ${PASTEL_KPI_THEMES.mint.value}`}>
                  {reconciliations.length} Audited
                </div>
                <span className={`text-[11px] font-medium block truncate ${PASTEL_KPI_THEMES.mint.sub}`}>
                  Click to perform evening count
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Audit Log Card */}
        {reconciliations.length > 0 && (
          <div className={SECTION_CARD}>
            <div className="flex items-center gap-3">
              <div className={HEADER_ICON_BOX}>
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#1e1e24]">Recent Physical Audits</h3>
                <p className="text-xs text-[#6b655e]">Denomination verification and cash drawer variance checks</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {reconciliations.slice(0, 3).map((r, i) => (
                <div key={i} className={`${SUB_CARD} flex items-center justify-between gap-2`}>
                  <div className="min-w-0">
                    <span className="font-bold text-[#1e1e24] block">{formatDateDisplay(r.date, true)}</span>
                    <p className="text-[11px] text-[#6b655e] truncate">{r.notes}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-black text-[#1e1e24] tabular-nums block">
                      {formatRupee(r.physicalCashBalance)}
                    </span>
                    <span
                      className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        r.discrepancyCash === 0
                          ? 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]'
                          : 'bg-[#fdecef] text-[#9b2c43] border-[#f6cad3]'
                      }`}
                    >
                      {r.discrepancyCash === 0 ? 'Exact Match' : `Diff: ${formatRupee(r.discrepancyCash)}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cash Transaction History */}
        <div className={SECTION_CARD}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={HEADER_ICON_BOX}>
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">Cash Ledger Activity</h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]">
                    {cashTransactions.length} Entries
                  </span>
                </div>
                <p className="text-xs text-[#6b655e]">Every physical cash inflow, ATM deposit and petty expense</p>
              </div>
            </div>
            <button
              onClick={() => {
                setAddTxInitialType('expense');
                setIsAddTxModalOpen(true);
              }}
              className="text-xs font-bold text-[#881d38] bg-[#fdecef] hover:bg-[#fbe0e5] border border-[#f6cad3] px-3.5 py-2 rounded-full transition-colors self-start sm:self-auto"
            >
              + Record Cash Spend
            </button>
          </div>

          <div className="overflow-x-auto rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8]">
            <table className="w-full min-w-[580px] text-left text-xs">
              <thead className="bg-[#faf7f2] border-b border-[#ebe4d8] text-[11px] font-bold text-[#6b655e] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3 text-right">Debit (Spent)</th>
                  <th className="px-5 py-3 text-right">Credit (Added)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebe4d8]/70 font-medium bg-white">
                {cashTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-[#8a837b]">
                      No physical cash entries recorded.
                    </td>
                  </tr>
                ) : (
                  cashTransactions.map((tx) => {
                    const isDebit =
                      tx.type === 'expense' ||
                      (tx.type === 'transfer' && tx.accountId === cashAccount.id);
                    const isCredit =
                      tx.type === 'income' ||
                      (tx.type === 'transfer' && tx.toAccountId === cashAccount.id);

                    return (
                      <tr key={tx.id} className="hover:bg-[#fdfbf8]">
                        <td className="px-5 py-3 text-[#6b655e]">
                          {formatDateDisplay(tx.date, true)}
                        </td>
                        <td className="px-5 py-3 font-bold text-[#1e1e24]">{tx.description}</td>
                        <td className="px-5 py-3 text-[#4b4640]">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[10px] font-semibold">
                            {tx.category} {tx.subcategory ? `· ${tx.subcategory}` : ''}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-black text-[#9b2c43] tabular-nums">
                          {isDebit ? formatRupee(tx.amount) : '—'}
                        </td>
                        <td className="px-5 py-3 text-right font-black text-[#1d5235] tabular-nums">
                          {isCredit ? formatRupee(tx.amount) : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <DailyReconciliationModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
      />
    </>
  );
};
