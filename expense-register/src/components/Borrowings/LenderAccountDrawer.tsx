import React, { useState } from 'react';
import {
  X,
  User,
  Building2,
  Landmark,
  Phone,
  Mail,
  MapPin,
  Plus,
  ArrowUpRight,
  Sparkles,
  Wallet,
  Clock,
  CheckCircle2,
  Coins,
} from 'lucide-react';
import { LenderProfile, BorrowingLoan } from '../../types/borrowing';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import {
  PASTEL_KPI_THEMES,
  SUB_CARD,
  DARK_CTA_PILL,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
} from '../../utils/cardTheme';

interface LenderAccountDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  lender: LenderProfile;
  loans: BorrowingLoan[]; // all loans under this lender
  onAddLoanForLender: (lenderId: string) => void;
  onOpenRepayment: (loan: BorrowingLoan) => void;
  onOpenDocuments: (loan: BorrowingLoan) => void;
  onOpenClosure: (loan: BorrowingLoan) => void;
}

export const LenderAccountDrawer: React.FC<LenderAccountDrawerProps> = ({
  isOpen,
  onClose,
  lender,
  loans,
  onAddLoanForLender,
  onOpenRepayment,
  onOpenDocuments,
  onOpenClosure,
}) => {
  const [activeTab, setActiveTab] = useState<'loans' | 'ledger' | 'notes'>('loans');

  if (!isOpen) return null;

  // Consolidated Metrics for this single lender
  const totalLent = loans.reduce((sum, l) => sum + l.borrowedAmount, 0);
  const totalOutstanding = loans.reduce((sum, l) => sum + l.principalOutstanding, 0);
  const totalPrincipalRepaid = loans.reduce((sum, l) => sum + l.totalPrincipalRepaid, 0);
  const totalInterestPaid = loans.reduce((sum, l) => sum + l.totalInterestPaid, 0);
  const totalAccruedInterest = loans.reduce((sum, l) => sum + l.accruedInterestDue, 0);
  const activeCount = loans.filter((l) => l.status === 'active').length;

  // Flattened Repayment Transactions for this lender across all loans
  const allRepayments = loans
    .flatMap((l) =>
      (l.repayments || []).map((r) => ({
        ...r,
        loanNumber: l.loanNumber,
        interestRate: l.interestRate,
        interestFrequency: l.interestFrequency,
      }))
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div className="bg-[#faf7f2] w-full max-w-2xl h-full shadow-2xl flex flex-col border-l border-[#ebe4d8] overflow-hidden">
        {/* Header */}
        <div className="bg-white p-5 border-b border-[#ebe4d8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#f2edfc] border border-[#ddd3f5] text-[#482a82] flex items-center justify-center shrink-0">
              {lender.type.includes('Individual') ? (
                <User className="w-5 h-5" />
              ) : lender.type.includes('Bank') ? (
                <Landmark className="w-5 h-5" />
              ) : (
                <Building2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-[#1e1e24]">{lender.name}</h2>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[#5e5851]">
                  {lender.type}
                </span>
              </div>
              <p className="text-xs text-[#6b655e] mt-0.5">
                {loans.length} Borrowing Account{loans.length === 1 ? '' : 's'} · Customer Profile
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAddLoanForLender(lender.id)}
              className={`${DARK_CTA_PILL} flex items-center gap-1.5 cursor-pointer`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Loan</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-[#5e5851] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Contact Strip */}
        <div className="bg-[#fdfbf8] px-6 py-2.5 border-b border-[#ebe4d8] flex items-center gap-4 text-xs text-[#6b655e] flex-wrap">
          {lender.phone && (
            <a
              href={`tel:${lender.phone}`}
              className="flex items-center gap-1.5 font-semibold text-[#1e1e24] hover:text-[#1d5235]"
            >
              <Phone className="w-3.5 h-3.5 text-[#6b5122]" />
              <span>{lender.phone}</span>
            </a>
          )}
          {lender.email && (
            <a
              href={`mailto:${lender.email}`}
              className="flex items-center gap-1.5 hover:underline"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{lender.email}</span>
            </a>
          )}
          {lender.address && (
            <span className="flex items-center gap-1.5 truncate max-w-xs">
              <MapPin className="w-3.5 h-3.5 text-[#8a8279]" />
              <span className="truncate">{lender.address}</span>
            </span>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* 4 Summary Pastel Cards */}
          <div className="bg-white rounded-[24px] border border-[#ebe4d8] p-3 shadow-2xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                {
                  tone: PASTEL_KPI_THEMES.cream,
                  icon: Wallet,
                  label: 'Total Borrowed',
                  value: formatRupee(totalLent),
                  sub: `${loans.length} separate loans`,
                },
                {
                  tone: PASTEL_KPI_THEMES.lavender,
                  icon: Coins,
                  label: 'Principal Due',
                  value: formatRupee(totalOutstanding),
                  sub: `${activeCount} active loan(s)`,
                },
                {
                  tone: PASTEL_KPI_THEMES.rose,
                  icon: Clock,
                  label: 'Interest Due',
                  value: formatRupee(totalAccruedInterest),
                  sub: 'Pending payment',
                },
                {
                  tone: PASTEL_KPI_THEMES.mint,
                  icon: CheckCircle2,
                  label: 'Total Repaid',
                  value: formatRupee(totalPrincipalRepaid + totalInterestPaid),
                  sub: `P: ${formatRupee(totalPrincipalRepaid)}`,
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className={`${card.tone.card} rounded-[18px] p-3.5 flex flex-col justify-between gap-2 transition-colors`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center ${card.tone.iconCircle}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <ArrowUpRight className={`w-3.5 h-3.5 ${card.tone.arrow}`} />
                    </div>
                    <div>
                      <span className={`text-[10px] font-semibold block ${card.tone.title}`}>
                        {card.label}
                      </span>
                      <span className={`text-base font-extrabold mt-0.5 block tabular-nums ${card.tone.value}`}>
                        {card.value}
                      </span>
                      <span className={`text-[10px] block mt-0.5 ${card.tone.sub}`}>{card.sub}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Multiple Loans Notice */}
          {loans.length > 1 && (
            <div className="p-3.5 bg-[#fbf3e1] rounded-[18px] border border-[#f0e0be] text-xs text-[#5e481b] flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#6b5122] shrink-0" />
              <span>
                <strong>Multiple Loans Active:</strong> You have {loans.length} separate loan
                contracts running with {lender.name} at independent interest rates.
              </span>
            </div>
          )}

          {/* Subtabs */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('loans')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'loans'
                  ? 'bg-[#111115] text-white'
                  : 'bg-white border border-[#ebe4d8] text-[#5e5851] hover:bg-[#fdfbf8]'
              }`}
            >
              Loan Accounts ({loans.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'ledger'
                  ? 'bg-[#111115] text-white'
                  : 'bg-white border border-[#ebe4d8] text-[#5e5851] hover:bg-[#fdfbf8]'
              }`}
            >
              Repayment Ledger ({allRepayments.length})
            </button>
            {lender.notes && (
              <button
                type="button"
                onClick={() => setActiveTab('notes')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'notes'
                    ? 'bg-[#111115] text-white'
                    : 'bg-white border border-[#ebe4d8] text-[#5e5851] hover:bg-[#fdfbf8]'
                }`}
              >
                Notes &amp; Agreement Terms
              </button>
            )}
          </div>

          {/* TAB 1: LOANS LIST */}
          {activeTab === 'loans' && (
            <div className="space-y-3">
              {loans.map((loan) => (
                <div
                  key={loan.id}
                  className="bg-white p-4 rounded-[22px] border border-[#ebe4d8] shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-[#1e1e24]">{loan.loanNumber}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize border ${
                            loan.status === 'active'
                              ? 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]'
                              : loan.status === 'overdue'
                              ? 'bg-[#fdecef] text-[#881d38] border-[#f6cad3]'
                              : 'bg-[#faf7f2] text-[#5e5851] border-[#ebe4d8]'
                          }`}
                        >
                          {loan.status}
                        </span>
                        <span className="text-[11px] font-medium text-[#6b655e]">
                          {loan.interestMethod}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6b655e] mt-1">
                        Borrowed: <strong className="text-[#1e1e24]">{formatRupee(loan.borrowedAmount)}</strong> on{' '}
                        {formatDateDisplay(loan.borrowingDate)}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-base font-extrabold text-[#1e1e24] tabular-nums">
                        {formatRupee(loan.principalOutstanding)}
                      </span>
                      <span className="text-[10px] font-bold text-[#5e481b] bg-[#fbf3e1] border border-[#f0e0be] px-2 py-0.5 rounded-full block mt-0.5">
                        {loan.interestRate}% / {loan.interestFrequency}
                      </span>
                    </div>
                  </div>

                  {/* Progress & Repayment Stats */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-[#fdfbf8] border border-[#ebe4d8] rounded-[16px] text-[11px]">
                    <div>
                      <span className="text-[#6b655e] block">Principal Repaid</span>
                      <strong className="text-[#1d5235] tabular-nums">{formatRupee(loan.totalPrincipalRepaid)}</strong>
                    </div>
                    <div>
                      <span className="text-[#6b655e] block">Interest Paid</span>
                      <strong className="text-[#1e1e24] tabular-nums">{formatRupee(loan.totalInterestPaid)}</strong>
                    </div>
                    <div>
                      <span className="text-[#6b655e] block">Pending Interest</span>
                      <strong className="text-[#9b2c43] tabular-nums">{formatRupee(loan.accruedInterestDue)}</strong>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#ebe4d8] text-xs">
                    <span className="text-[11px] text-[#6b655e]">
                      Due Date: <strong className="text-[#1e1e24]">{formatDateDisplay(loan.dueDate)}</strong>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenDocuments(loan)}
                        className={`${NEUTRAL_PILL_BTN} py-1 text-[11px] cursor-pointer`}
                      >
                        Docs ({loan.documents?.length || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRepayment(loan)}
                        className="px-3 py-1 rounded-full bg-[#f2edfc] hover:bg-[#eae2fa] border border-[#ddd3f5] text-[#482a82] font-bold text-[11px] cursor-pointer transition-colors"
                      >
                        Pay
                      </button>
                      {loan.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => onOpenClosure(loan)}
                          className={`${MINT_PILL_BTN} cursor-pointer`}
                        >
                          Settle
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 2: COMBINED REPAYMENT LEDGER */}
          {activeTab === 'ledger' && (
            <div className="space-y-3">
              {allRepayments.length > 0 ? (
                <div className="space-y-2">
                  {allRepayments.map((rep) => (
                    <div
                      key={rep.id}
                      className={`${SUB_CARD} flex items-center justify-between text-xs`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#1e1e24]">{formatDateDisplay(rep.date)}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-[#ebe4d8] text-[#5e5851]">
                            {rep.loanNumber}
                          </span>
                          {rep.isInterestOnly && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b]">
                              Interest Only
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6b655e] mt-1">
                          Method: {rep.paymentMethod} {rep.referenceNumber ? `· Ref: ${rep.referenceNumber}` : ''}
                        </div>
                        {rep.notes && <p className="text-[10px] text-[#8a8279] italic mt-0.5">{rep.notes}</p>}
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-extrabold text-[#1d5235] tabular-nums">{formatRupee(rep.totalAmount)}</span>
                        <div className="text-[10px] text-[#6b655e] tabular-nums">
                          {rep.principalAmount > 0 && `P: ${formatRupee(rep.principalAmount)} `}
                          {rep.interestAmount > 0 && `· I: ${formatRupee(rep.interestAmount)}`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-[#6b655e] text-xs bg-white rounded-[20px] border border-[#ebe4d8]">
                  No repayment transactions recorded for {lender.name} yet.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: NOTES */}
          {activeTab === 'notes' && lender.notes && (
            <div className="p-4 bg-white rounded-[20px] border border-[#ebe4d8] text-xs space-y-2 text-[#1e1e24]">
              <span className="font-bold text-[#6b655e] uppercase text-[10px]">Lender Notes &amp; Terms</span>
              <p className="leading-relaxed whitespace-pre-wrap">{lender.notes}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-white p-4 border-t border-[#ebe4d8] flex items-center justify-between">
          <span className="text-xs text-[#6b655e]">
            Total Outstanding: <strong className="text-[#1e1e24] tabular-nums">{formatRupee(totalOutstanding)}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className={`${NEUTRAL_PILL_BTN} cursor-pointer`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
