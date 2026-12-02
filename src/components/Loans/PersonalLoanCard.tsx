import React from 'react';
import { UserCheck, Coins, ArrowUpRight, Wallet, Percent, Receipt, CheckCircle2 } from 'lucide-react';
import { Loan } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';
import { useFinance } from '../../context/FinanceContext';
import { LoanPriorityBadge } from './LoanPriorityBadge';
import {
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  DARK_CTA_PILL,
} from '../../utils/cardTheme';

export const PersonalLoanCard: React.FC<{ loan: Loan }> = ({ loan }) => {
  const { setIsLoanPaymentModalOpen, setSelectedLoanForPayment } = useFinance();

  const paidPrincipal = loan.loanAmount - loan.outstandingPrincipal;
  const progress = Math.round((paidPrincipal / (loan.loanAmount || 1)) * 100);

  return (
    <div className={SECTION_CARD}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#ebe4d8]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#f2edfc] border border-[#ddd3f5] text-[#482a82] flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-[#1e1e24]">{loan.bankName}</h2>
              <LoanPriorityBadge loan={loan} />
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#f2edfc] text-[#482a82] border border-[#ddd3f5]">
                Personal Loan
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be] capitalize">
                {loan.status}
              </span>
            </div>
            <p className="text-xs text-[#6b655e] mt-0.5">
              Account: <span className="font-mono text-[#1e1e24] font-bold">{loan.loanAccountNumber}</span> • Provider: {loan.lenderType || 'Bank'}
              {loan.priorityReason && (
                <span className="block text-[11px] text-[#482a82] font-semibold mt-0.5">
                  Priority Alignment: {loan.priorityReason}
                </span>
              )}
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setSelectedLoanForPayment(loan);
            setIsLoanPaymentModalOpen(true);
          }}
          className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
        >
          <Coins className="w-3.5 h-3.5" />
          Make Repayment
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            tone: PASTEL_KPI_THEMES.lavender,
            icon: Wallet,
            label: 'Principal Outstanding',
            value: formatRupee(loan.outstandingPrincipal),
            sub: `Sanctioned: ${formatRupee(loan.loanAmount)}`,
            progress: null as number | null,
          },
          {
            tone: PASTEL_KPI_THEMES.cream,
            icon: Percent,
            label: 'Interest Rate',
            value: `${loan.interestRate}% p.a.`,
            sub: `Tenure: ${loan.tenureMonths} Months`,
            progress: null as number | null,
          },
          {
            tone: PASTEL_KPI_THEMES.peach,
            icon: Receipt,
            label: 'Total Interest Paid',
            value: formatRupee(loan.totalInterestPaid || 0),
            sub: 'Recorded as expense',
            progress: null as number | null,
          },
          {
            tone: PASTEL_KPI_THEMES.mint,
            icon: CheckCircle2,
            label: 'Repayment Status',
            value: `${progress}% Cleared`,
            sub: `${loan.tenureMonths} months plan`,
            progress,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`${item.tone.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}
            >
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${item.tone.iconCircle}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${item.tone.arrow}`} />
              </div>
              <div>
                <span className={`text-[11px] font-semibold block ${item.tone.title}`}>
                  {item.label}
                </span>
                <div className={`text-xl font-extrabold mt-0.5 tabular-nums ${item.tone.value}`}>
                  {item.value}
                </div>
                {item.progress !== null ? (
                  <div className="w-full bg-white/80 h-1.5 rounded-full mt-2 overflow-hidden border border-[#c3e6cf]">
                    <div
                      className="bg-[#1d5235] h-full rounded-full transition-all"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                ) : (
                  <span className={`text-[11px] block mt-0.5 ${item.tone.sub}`}>{item.sub}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
