import React, { useState } from 'react';
import { Car, Coins, FileSpreadsheet, X, ArrowUpRight, Wallet, Calendar, Percent, CheckCircle2 } from 'lucide-react';
import { Loan } from '../../types/finance';
import {
  formatRupee,
  formatDateDisplay,
  generateAmortizationSchedule,
} from '../../utils/formatters';
import { useFinance } from '../../context/FinanceContext';
import { LoanPriorityBadge } from './LoanPriorityBadge';
import {
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  DARK_CTA_PILL,
  NEUTRAL_PILL_BTN,
} from '../../utils/cardTheme';

export const CarLoanCard: React.FC<{ loan: Loan }> = ({ loan }) => {
  const { setIsLoanPaymentModalOpen, setSelectedLoanForPayment } = useFinance();
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  const schedule = generateAmortizationSchedule(
    loan.loanAmount,
    loan.interestRate,
    loan.tenureMonths,
    loan.openingDate,
    loan.emiDueDateDay || 5
  );

  const paidPercentage = Math.round(
    ((loan.loanAmount - loan.outstandingPrincipal) / (loan.loanAmount || 1)) * 100
  );

  return (
    <>
      <div className={SECTION_CARD}>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#ebe4d8]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#eef5fc] border border-[#d0e2f4] text-[#1d4d7a] flex items-center justify-center shrink-0">
              <Car className="w-4 h-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[#1e1e24]">{loan.bankName}</h2>
                <LoanPriorityBadge loan={loan} />
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#eef5fc] text-[#1d4870] border border-[#d0e2f4]">
                  Vehicle Loan
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#f2edfc] text-[#482a82] border border-[#ddd3f5] capitalize">
                  {loan.status}
                </span>
              </div>
              <p className="text-xs text-[#6b655e] mt-0.5">
                Reg No: <span className="font-mono text-[#1e1e24] font-bold">{loan.vehicleNumber}</span> • Ref: {loan.loanAccountNumber}
                {loan.priorityReason && (
                  <span className="block text-[11px] text-[#1d4870] font-semibold mt-0.5">
                    Priority Alignment: {loan.priorityReason}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowScheduleModal(true)}
              className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#1d4d7a]" />
              EMI Schedule
            </button>
            <button
              onClick={() => {
                setSelectedLoanForPayment(loan);
                setIsLoanPaymentModalOpen(true);
              }}
              className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
            >
              <Coins className="w-3.5 h-3.5" />
              Pay EMI ({formatRupee(loan.emiAmount || 18500)})
            </button>
          </div>
        </div>

        {/* 4 Pastel KPI Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              tone: PASTEL_KPI_THEMES.sky,
              icon: Wallet,
              label: 'Principal Balance',
              value: formatRupee(loan.outstandingPrincipal),
              sub: `Original: ${formatRupee(loan.loanAmount)}`,
              progress: null as number | null,
            },
            {
              tone: PASTEL_KPI_THEMES.cream,
              icon: Calendar,
              label: 'Monthly EMI',
              value: formatRupee(loan.emiAmount || 18500),
              sub: 'Due 5th of every month',
              progress: null as number | null,
            },
            {
              tone: PASTEL_KPI_THEMES.lavender,
              icon: Percent,
              label: 'Interest Rate',
              value: `${loan.interestRate}% p.a.`,
              sub: `Tenure: ${loan.tenureMonths} Months`,
              progress: null as number | null,
            },
            {
              tone: PASTEL_KPI_THEMES.mint,
              icon: CheckCircle2,
              label: 'Repayment Progress',
              value: `${paidPercentage}% Cleared`,
              sub: `${loan.tenureMonths} months plan`,
              progress: paidPercentage,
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

        <div className="p-3.5 bg-[#fdfbf8] rounded-[18px] border border-[#ebe4d8] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5e5851]">
          <span>
            <strong className="text-[#1e1e24]">Accounting Rule:</strong> Only the interest portion (~₹3,300) is counted as monthly expense; the principal portion (~₹15,200) decreases your debt liability.
          </span>
          <button
            onClick={() => setShowScheduleModal(true)}
            className="bg-[#eef5fc] hover:bg-[#e3effa] border border-[#d0e2f4] text-[#1d4870] rounded-full px-3 py-1 text-[11px] font-bold whitespace-nowrap transition-colors shrink-0"
          >
            Amortization Table
          </button>
        </div>
      </div>

      {/* Schedule Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/45 backdrop-blur-xs">
          <div className="bg-white rounded-[26px] shadow-2xl w-full max-w-3xl max-h-[90dvh] flex flex-col overflow-hidden border border-[#ebe4d8]">
            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#ebe4d8] bg-[#fdfbf8]">
              <div className="min-w-0 pr-2">
                <h3 className="text-sm sm:text-base font-extrabold text-[#1e1e24] truncate">
                  EMI Amortization Schedule - {loan.bankName}
                </h3>
                <p className="text-xs text-[#6b655e] truncate">
                  Vehicle: {loan.vehicleNumber} • Principal: {formatRupee(loan.loanAmount)} @ {loan.interestRate}% p.a.
                </p>
              </div>
              <button
                onClick={() => setShowScheduleModal(false)}
                className="w-8 h-8 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-[#5e5851] flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-5 bg-[#faf7f2]">
              <div className="bg-white rounded-[20px] border border-[#ebe4d8] overflow-x-auto shadow-2xs">
                <table className="w-full min-w-[620px] text-left text-xs">
                  <thead className="bg-[#fdfbf8] text-[11px] font-bold text-[#6b655e] uppercase border-b border-[#ebe4d8]">
                    <tr>
                      <th className="px-4 py-3">Installment #</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3 text-right">EMI Amount</th>
                      <th className="px-4 py-3 text-right text-[#1d5235]">Principal Portion</th>
                      <th className="px-4 py-3 text-right text-[#9b2c43]">Interest Portion</th>
                      <th className="px-4 py-3 text-right">Remaining Balance</th>
                      <th className="px-4 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebe4d8]/70 font-medium">
                    {schedule.map((item) => (
                      <tr key={item.installmentNumber} className="hover:bg-[#fdfbf8]">
                        <td className="px-4 py-2.5 font-bold text-[#6b655e]">{item.installmentNumber}</td>
                        <td className="px-4 py-2.5 text-[#1e1e24]">{formatDateDisplay(item.dueDate, true)}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-[#1e1e24] tabular-nums">
                          {formatRupee(item.emiAmount)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[#1d5235] font-bold tabular-nums">
                          {formatRupee(item.principalPortion)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-[#9b2c43] font-bold tabular-nums">
                          {formatRupee(item.interestPortion)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-[#1e1e24] tabular-nums">
                          {formatRupee(item.outstandingBalance)}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize border ${
                              item.status === 'paid'
                                ? 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]'
                                : 'bg-[#fbf3e1] text-[#5e481b] border-[#f0e0be]'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-white border-t border-[#ebe4d8] flex justify-end">
              <button
                onClick={() => setShowScheduleModal(false)}
                className={DARK_CTA_PILL}
              >
                Close Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
