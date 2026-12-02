import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Gem,
  Car,
  UserCheck,
  Calendar,
  Percent,
  FileText,
  History,
  ShieldCheck,
  AlertTriangle,
  Coins,
  CheckCircle2,
  ExternalLink,
  Pencil,
  Eye,
  Check,
  Scale,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Loan } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';
import { LoanPriorityBadge } from './LoanPriorityBadge';
import { EditPledgedItemsModal } from './EditPledgedItemsModal';
import { LoanDocumentsModal } from './LoanDocumentsModal';
import { LoanClosureModal } from './LoanClosureModal';
import { InterestRateHistoryModal } from './InterestRateHistoryModal';
import {
  PASTEL_KPI_THEMES,
  SUB_CARD,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
  DARK_CTA_PILL,
} from '../../utils/cardTheme';

interface Props {
  loan: Loan;
  isExpanded: boolean;
  onToggle: () => void;
  onOpenPaymentModal: (loan: Loan) => void;
}

export const LoanAccordionItem: React.FC<Props> = ({
  loan,
  isExpanded,
  onToggle,
  onOpenPaymentModal,
}) => {
  const { transactions } = useFinance();

  // Modals state
  const [isEditPledgedModalOpen, setIsEditPledgedModalOpen] = useState(false);
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState(false);
  const [isClosureModalOpen, setIsClosureModalOpen] = useState(false);
  const [isInterestHistoryModalOpen, setIsInterestHistoryModalOpen] = useState(false);
  const [activeExpandedTab, setActiveExpandedTab] = useState<'history' | 'docs' | 'interest'>('history');

  // Repayment Transactions linked to this loan
  const loanPayments = transactions.filter(
    (tx) => tx.type === 'loan_payment' && tx.loanId === loan.id
  );

  const isGold = loan.type === 'gold';
  const isCar = loan.type === 'car';
  const isPersonal = loan.type === 'personal';
  const isClosed = loan.status === 'closed';

  // Gold Collateral Status Badge
  const getPledgedStatusBadge = () => {
    if (!isGold) return null;
    const status = loan.pledgedStatus || 'completed';
    if (status === 'updated') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
          Updated Collateral
        </span>
      );
    }
    if (status === 'incomplete') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
          Incomplete Items
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
        Complete (Verified)
      </span>
    );
  };

  const nextDueDate = loan.nextInterestDueDate || loan.nextEmiDate || 'N/A';

  return (
    <div className={`bg-white rounded-[26px] border transition-all duration-200 overflow-hidden shadow-2xs ${
      isExpanded ? 'border-[#d8cebe]' : 'border-[#ebe4d8] hover:border-[#d8cebe]'
    }`}>
      {/* -------------------- COLLAPSED COMPACT ROW (Prompt 3 requirement) -------------------- */}
      <div
        onClick={onToggle}
        className="px-5 py-4 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#faf7f2]/50 transition-colors select-none"
      >
        {/* Left: Accordion chevron + Loan Name + Bank */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#f4efe8] flex items-center justify-center text-[#262422] shrink-0 transition-transform">
            {isExpanded ? (
              <ChevronDown className="w-4 h-4 text-[#1e1e24]" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#78716c]" />
            )}
          </div>

          <div className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 bg-[#faf7f2] border border-[#ece5db]">
            {isGold && <Gem className="w-4 h-4 text-amber-700" />}
            {isCar && <Car className="w-4 h-4 text-blue-700" />}
            {isPersonal && <UserCheck className="w-4 h-4 text-purple-700" />}
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-[#262422]">
                {loan.loanName}
              </h3>
              {loan.schemeName && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                  {loan.schemeName}
                </span>
              )}
              {isClosed ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-200 text-stone-800">
                  Closed
                </span>
              ) : (
                <LoanPriorityBadge loan={loan} showSelector={false} />
              )}
            </div>
            <p className="text-xs text-[#78716c] mt-0.5">
              {loan.bankName} · Acct: <span className="font-mono text-[#262422]">{loan.loanAccountNumber}</span>
            </p>
          </div>
        </div>

        {/* Center/Right: Outstanding + Next Due Date + Status */}
        <div className="flex items-center justify-between md:justify-end gap-5 pl-11 md:pl-0">
          <div className="text-left md:text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] block">
              Outstanding
            </span>
            <span className={`text-sm font-black ${isClosed ? 'text-stone-400 line-through' : 'text-rose-600'}`}>
              {formatRupee(loan.outstandingPrincipal)}
            </span>
          </div>

          <div className="text-left md:text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] block">
              Rate / Next Due
            </span>
            <div className="flex items-center gap-1 text-xs">
              <strong className="text-[#262422]">{loan.interestRate}%</strong>
              <span className="text-stone-400">·</span>
              <span className="text-[#78716c]">{nextDueDate}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {getPledgedStatusBadge()}
            {!isClosed && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenPaymentModal(loan);
                }}
                className="px-3.5 py-1.5 bg-[#f2edfc] hover:bg-[#eae2fa] border border-[#ddd3f5] text-[#482a82] text-xs font-bold rounded-full transition-colors"
              >
                + Repay
              </button>
            )}
          </div>
        </div>
      </div>

      {/* -------------------- EXPANDED DETAILS (Accordion Body) -------------------- */}
      {isExpanded && (
        <div className="px-5 pb-6 pt-3 border-t border-[#ebe4d8] bg-[#fdfbf8] space-y-5 animate-in fade-in duration-150">
          {/* Top Specifications Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 pt-1">
            <div className="p-3 bg-white rounded-[20px] border border-[#ebe4d8]">
              <span className="text-[10px] font-bold text-[#6b655e] uppercase block">Original Loan</span>
              <span className="text-xs font-bold text-[#1e1e24] tabular-nums">{formatRupee(loan.loanAmount)}</span>
            </div>

            <div className="p-3 bg-white rounded-[20px] border border-[#ebe4d8]">
              <span className="text-[10px] font-bold text-[#6b655e] uppercase block">Interest Rate</span>
              <span className="text-xs font-bold text-[#1e1e24] tabular-nums">{loan.interestRate}% p.a. (Actual/365)</span>
            </div>

            <div className="p-3 bg-white rounded-[20px] border border-[#ebe4d8]">
              <span className="text-[10px] font-bold text-[#6b655e] uppercase block">Monthly Due / EMI</span>
              <span className="text-xs font-bold text-[#1e1e24] tabular-nums">
                {loan.monthlyInterestEstimate ? formatRupee(loan.monthlyInterestEstimate) : loan.emiAmount ? formatRupee(loan.emiAmount) : 'N/A'}
              </span>
            </div>

            <div className="p-3 bg-white rounded-[20px] border border-[#ebe4d8]">
              <span className="text-[10px] font-bold text-[#6b655e] uppercase block">Tenure / Maturity</span>
              <span className="text-xs font-bold text-[#1e1e24]">{loan.tenureMonths || 12} Months ({loan.maturityDate || '12M'})</span>
            </div>

            <div className="p-3 bg-white rounded-[20px] border border-[#ebe4d8]">
              <span className="text-[10px] font-bold text-[#6b655e] uppercase block">Total Interest Paid</span>
              <span className="text-xs font-bold text-[#6b5122] tabular-nums">{formatRupee(loan.totalInterestPaid || 0)}</span>
            </div>

            <div className="p-3 bg-white rounded-[20px] border border-[#ebe4d8]">
              <span className="text-[10px] font-bold text-[#6b655e] uppercase block">Documents</span>
              <span className="text-xs font-bold text-[#1d4870]">{loan.documents?.length || 0} Archived</span>
            </div>
          </div>

          {/* 🟡 PLEDGED GOLD SECTION (Only for Gold Loans - Prompt 2, 3, 4) */}
          {isGold && (
            <div className="p-4 bg-white rounded-[20px] border border-[#f0e0be] shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center">
                    <Scale className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-[#262422]">
                        Pledged Gold Collateral &amp; Weights
                      </h4>
                      {getPledgedStatusBadge()}
                    </div>
                    <span className="text-[11px] text-[#78716c]">
                      Scheme: <strong>{loan.schemeName || 'KGL (Krishi Gold Loan)'}</strong> · Vault Appraised
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditPledgedModalOpen(true)}
                    className="px-3.5 py-1.5 bg-[#fbf3e1] hover:bg-[#f9edd3] text-[#5e481b] text-xs font-bold rounded-full border border-[#f0e0be] transition-colors flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Items &amp; Weights</span>
                  </button>
                </div>
              </div>

              {/* Weight & Valuation Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-[#fcfaf7] rounded-xl border border-[#ece5db] text-xs">
                <div>
                  <span className="text-[10px] text-[#78716c] block">Total Gross Weight</span>
                  <span className="font-bold text-[#262422]">{loan.totalGrossWeightGrams || 0} g</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#78716c] block">Wastage / Stones</span>
                  <span className="font-bold text-[#262422]">{loan.totalWastageGrams || 0} g</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#78716c] block">Net Gold Weight</span>
                  <span className="font-black text-amber-800 text-sm">{loan.totalNetWeightGrams || 0} g</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#78716c] block">Collateral Items</span>
                  <span className="font-bold text-[#262422]">
                    {loan.pledgedItemsCount || loan.goldItems?.length || 0} Pieces ({loan.goldItems?.length || 0} types)
                  </span>
                </div>
              </div>

              {/* Quick Item Chips Preview */}
              {loan.goldItems && loan.goldItems.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                  {loan.goldItems.map((item) => (
                    <div
                      key={item.id}
                      className="px-2.5 py-1 bg-white border border-[#ece5db] rounded-lg shrink-0 flex items-center gap-1.5"
                    >
                      <span className="font-bold text-[#262422]">{item.itemName}</span>
                      <span className="text-[10px] text-[#78716c]">({item.pieces || 1}pc · {item.netWeightGrams}g)</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 📑 PAYMENTS & DOCUMENTS TABS (Accordion Sub-Sections) */}
          <div className="bg-white rounded-[20px] border border-[#ebe4d8] overflow-hidden shadow-2xs">
            {/* Tab Selector */}
            <div className="px-4 py-2.5 bg-[#fdfbf8] border-b border-[#ebe4d8] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveExpandedTab('history')}
                  className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                    activeExpandedTab === 'history'
                      ? 'bg-[#1e1e24] text-white shadow-2xs'
                      : 'text-[#78716c] hover:bg-white'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Payment History ({loanPayments.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveExpandedTab('docs')}
                  className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                    activeExpandedTab === 'docs'
                      ? 'bg-[#1e1e24] text-white shadow-2xs'
                      : 'text-[#78716c] hover:bg-white'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Documents ({loan.documents?.length || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveExpandedTab('interest')}
                  className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                    activeExpandedTab === 'interest'
                      ? 'bg-[#1e1e24] text-white shadow-2xs'
                      : 'text-[#78716c] hover:bg-white'
                  }`}
                >
                  <Percent className="w-3.5 h-3.5" />
                  <span>Interest Details &amp; History</span>
                </button>
              </div>

              {/* Action trigger for tab */}
              {activeExpandedTab === 'docs' && (
                <button
                  type="button"
                  onClick={() => setIsDocumentsModalOpen(true)}
                  className="text-xs font-bold text-blue-700 hover:underline"
                >
                  Open Full Vault →
                </button>
              )}
              {activeExpandedTab === 'interest' && (
                <button
                  type="button"
                  onClick={() => setIsInterestHistoryModalOpen(true)}
                  className="text-xs font-bold text-amber-800 hover:underline"
                >
                  Rate History &amp; Simulator →
                </button>
              )}
            </div>

            {/* Tab 1: Payment History */}
            {activeExpandedTab === 'history' && (
              <div className="p-4 space-y-2">
                {loanPayments.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#78716c]">
                    No repayments recorded yet. Click <strong>+ Repay</strong> to record a payment.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {loanPayments.map((pmt) => (
                      <div
                        key={pmt.id}
                        className="p-3 bg-[#fcfaf7] rounded-xl border border-[#ece5db] flex items-center justify-between text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#262422]">{pmt.date}</span>
                            <span className="text-[#78716c]">·</span>
                            <span className="text-[#78716c]">{pmt.description}</span>
                          </div>
                          <div className="text-[11px] text-[#78716c]">
                            Principal: {formatRupee(pmt.principalAmount || 0)} · Interest: {formatRupee(pmt.interestAmount || 0)}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-black text-[#262422]">{formatRupee(pmt.amount)}</span>
                          <span className="text-[10px] text-emerald-700 block">Verified Paid</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Documents Vault */}
            {activeExpandedTab === 'docs' && (
              <div className="p-4 space-y-2">
                {(!loan.documents || loan.documents.length === 0) ? (
                  <div className="p-6 text-center text-xs text-[#78716c]">
                    No documents uploaded yet. Click <strong>Open Full Vault</strong> to attach sanction letter or receipts.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {loan.documents.slice(0, 4).map((doc) => (
                      <div
                        key={doc.id}
                        onClick={() => setIsDocumentsModalOpen(true)}
                        className="p-3 bg-[#fcfaf7] rounded-xl border border-[#ece5db] hover:border-stone-400 cursor-pointer flex items-center justify-between text-xs"
                      >
                        <div className="space-y-0.5">
                          <span className="font-bold text-[#262422] line-clamp-1">{doc.name}</span>
                          <span className="text-[10px] text-[#78716c] block">
                            Issued: {doc.issueDate} · Ref: {doc.referenceNumber || 'N/A'}
                          </span>
                        </div>
                        <Eye className="w-3.5 h-3.5 text-[#78716c]" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Interest Details */}
            {activeExpandedTab === 'interest' && (
              <div className="p-4 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="p-2.5 bg-[#fcfaf7] rounded-xl border border-[#ece5db]">
                    <span className="text-[10px] text-[#78716c] block">Base Rate</span>
                    <span className="font-bold text-[#262422]">{loan.interestRate}% p.a.</span>
                  </div>
                  <div className="p-2.5 bg-[#fcfaf7] rounded-xl border border-[#ece5db]">
                    <span className="text-[10px] text-[#78716c] block">Calculation Method</span>
                    <span className="font-bold text-[#262422]">Daily Simple (Actual/365)</span>
                  </div>
                  <div className="p-2.5 bg-[#fcfaf7] rounded-xl border border-[#ece5db]">
                    <span className="text-[10px] text-[#78716c] block">Overdue Terms</span>
                    <span className="font-bold text-amber-800">
                      {loan.schemeType === 'KGL' ? '11.0% after 15 days grace' : '12.0% after due date'}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIsInterestHistoryModalOpen(true)}
                    className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1"
                  >
                    <span>View Interest Rate Timeline &amp; Simulator</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ⚡ ACTION BUTTONS BAR (Prompt 3 requirement) */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#ece5db]">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#78716c]">
                Loan ID: <strong className="text-[#262422]">{loan.id}</strong>
              </span>
              {loan.closureNocNumber && (
                <span className="text-xs font-bold text-teal-800">
                  · NOC Ref: {loan.closureNocNumber}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!isClosed && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenPaymentModal(loan)}
                    className="px-3.5 py-1.5 bg-[#111115] hover:bg-black text-white text-xs font-bold rounded-full transition-colors shadow-2xs flex items-center gap-1.5"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#fbf3e1]" />
                    <span>Record Payment</span>
                  </button>

                  {isGold && (
                    <button
                      type="button"
                      onClick={() => setIsEditPledgedModalOpen(true)}
                      className="px-3.5 py-1.5 bg-white border border-[#ebe4d8] hover:bg-[#faf7f2] text-xs font-bold text-[#1e1e24] rounded-full transition-colors"
                    >
                      Edit Pledged Gold
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsDocumentsModalOpen(true)}
                    className="px-3.5 py-1.5 bg-white border border-[#ebe4d8] hover:bg-[#faf7f2] text-xs font-bold text-[#1e1e24] rounded-full transition-colors"
                  >
                    Manage Documents
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsClosureModalOpen(true)}
                    className="px-3 py-1.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-800 text-xs font-bold rounded-xl transition-colors"
                  >
                    Close Loan &amp; NOC
                  </button>
                </>
              )}

              {isClosed && (
                <button
                  type="button"
                  onClick={() => setIsDocumentsModalOpen(true)}
                  className="px-3 py-1.5 bg-white border border-[#ece5db] text-xs font-bold text-[#262422] rounded-xl transition-colors"
                >
                  View Closure Certificate &amp; NOC
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Linked Modals */}
      {isGold && (
        <EditPledgedItemsModal
          loan={loan}
          isOpen={isEditPledgedModalOpen}
          onClose={() => setIsEditPledgedModalOpen(false)}
        />
      )}

      <LoanDocumentsModal
        loan={loan}
        isOpen={isDocumentsModalOpen}
        onClose={() => setIsDocumentsModalOpen(false)}
      />

      <LoanClosureModal
        loan={loan}
        isOpen={isClosureModalOpen}
        onClose={() => setIsClosureModalOpen(false)}
      />

      <InterestRateHistoryModal
        loan={loan}
        isOpen={isInterestHistoryModalOpen}
        onClose={() => setIsInterestHistoryModalOpen(false)}
      />
    </div>
  );
};
