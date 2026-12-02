import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  FileText,
  AlertTriangle,
  Award,
  Sparkles,
  Printer,
  Calendar,
  Coins,
} from 'lucide-react';
import { BorrowingLoan } from '../../types/borrowing';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';

interface BorrowingClosureModalProps {
  isOpen: boolean;
  onClose: () => void;
  loan: BorrowingLoan;
  onConfirmClosure: (
    loanId: string,
    settlementDetails: NonNullable<BorrowingLoan['closureDetails']>
  ) => void;
}

export const BorrowingClosureModal: React.FC<BorrowingClosureModalProps> = ({
  isOpen,
  onClose,
  loan,
  onConfirmClosure,
}) => {
  const { accounts, addTransaction } = useFinance();

  const totalRepaidSoFar = loan.totalPrincipalRepaid + loan.totalInterestPaid;
  const standardPayoffAmount = loan.principalOutstanding + loan.accruedInterestDue;

  // Form Fields
  const [closureDate, setClosureDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [haircutDiscount, setHaircutDiscount] = useState<string>('0');
  const [settlementAmount, setSettlementAmount] = useState<string>(
    standardPayoffAmount.toString()
  );
  const [paymentAccount, setPaymentAccount] = useState<string>(
    accounts[0]?.id || 'acc_hdfc'
  );
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'GPay / UPI' | 'Bank Transfer (NEFT/RTGS)' | 'Cheque'>(
    'Bank Transfer (NEFT/RTGS)'
  );
  const [nocNumber, setNocNumber] = useState<string>(
    `NOC-${new Date().getFullYear()}-${loan.lenderName.replace(/\s+/g, '').slice(0, 4).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`
  );
  const [closureNotes, setClosureNotes] = useState<string>(
    'Full and final settlement agreement reached with lender. Promissory note cancelled and returned.'
  );

  const [showCertificatePreview, setShowCertificatePreview] = useState<boolean>(false);

  const discountNum = parseFloat(haircutDiscount) || 0;
  const settlementNum = parseFloat(settlementAmount) || Math.max(0, standardPayoffAmount - discountNum);

  if (!isOpen) return null;

  const handleDiscountChange = (val: string) => {
    setHaircutDiscount(val);
    const d = parseFloat(val) || 0;
    setSettlementAmount(Math.max(0, standardPayoffAmount - d).toString());
  };

  const handleSettlementChange = (val: string) => {
    setSettlementAmount(val);
    const s = parseFloat(val) || 0;
    setHaircutDiscount(Math.max(0, standardPayoffAmount - s).toString());
  };

  const handleCompleteClosure = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedAcc = accounts.find((a) => a.id === paymentAccount);

    // Record settlement transaction in FinanceContext ledger
    if (settlementNum > 0 && selectedAcc) {
      try {
        addTransaction({
          date: closureDate,
          type: 'expense',
          amount: settlementNum,
          accountId: selectedAcc.id,
          category: 'Finance',
          subcategory: 'Loan Settlement & Closure',
          description: `Full & Final Settlement: ${loan.lenderName} (${loan.loanNumber}) - NOC #${nocNumber}`,
          paidTo: loan.lenderName,
          paymentMethod:
            paymentMethod === 'GPay / UPI'
              ? 'gpay'
              : paymentMethod === 'Cash'
              ? 'cash'
              : paymentMethod === 'Cheque'
              ? 'cheque'
              : 'debit_card',
          expenseNature: 'business',
        });
      } catch {
        // ignore
      }
    }

    const closureDetails: NonNullable<BorrowingLoan['closureDetails']> = {
      closedDate: closureDate,
      settlementAmount: settlementNum,
      principalSettled: loan.principalOutstanding,
      interestSettled: Math.max(0, loan.accruedInterestDue - discountNum),
      discountOrWaiver: discountNum,
      nocNumber,
      closedByAccount: selectedAcc?.name || 'Cash',
      notes: closureNotes.trim() || undefined,
    };

    onConfirmClosure(loan.id, closureDetails);
    setShowCertificatePreview(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-[#ebe4d8] w-full max-w-2xl rounded-[26px] shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-[#fdfbf8] px-6 py-4 border-b border-[#ebe4d8] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#e9f7ee] border border-[#c5e8d1] text-[#165e3b] flex items-center justify-center shadow-2xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-[#111115]">
                  Loan Closure &amp; Settlement
                </h2>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#e9f7ee] text-[#165e3b] border border-[#c5e8d1]">
                  Full &amp; Final NOC
                </span>
              </div>
              <p className="text-[11px] text-[#6b655e]">
                Settle all dues, record waiver/haircut, and issue formal No Objection Certificate
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-[#6b655e] hover:text-[#111115] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Certificate View (If completed) */}
        {showCertificatePreview ? (
          <div className="p-6 space-y-6">
            <div className="bg-[#fdfbf8] border border-[#c5e8d1] rounded-[24px] p-6 shadow-xs text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#e9f7ee] border border-[#c5e8d1] text-[#165e3b] mx-auto flex items-center justify-center">
                <Award className="w-8 h-8" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#165e3b]">
                  No Objection Certificate (NOC)
                </span>
                <h3 className="text-xl font-black text-[#111115] mt-1">
                  Loan Account Fully Settled &amp; Closed
                </h3>
                <p className="text-xs text-[#6b655e] font-mono mt-1">NOC Ref: {nocNumber}</p>
              </div>

              <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-left">
                <div>
                  <span className="text-[10px] text-[#78716c] block">Lender Name</span>
                  <span className="font-bold text-[#262422]">{loan.lenderName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#78716c] block">Loan Number</span>
                  <span className="font-bold text-[#262422]">{loan.loanNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#78716c] block">Settlement Paid</span>
                  <span className="font-bold text-emerald-800">{formatRupee(settlementNum)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#78716c] block">Closure Date</span>
                  <span className="font-bold text-[#262422]">{formatDateDisplay(closureDate)}</span>
                </div>
              </div>

              <p className="text-[11px] text-[#78716c] max-w-md mx-auto italic">
                "This document confirms that all principal liabilities and interest obligations
                concerning {loan.loanNumber} have been settled in full. All promissory notes and cheques
                are rendered void."
              </p>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-[#111115] font-bold text-xs rounded-full flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Certificate</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 bg-[#111115] hover:bg-black text-white font-bold text-xs rounded-full cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCompleteClosure} className="p-6 space-y-5">
            {/* 1. Account Summary Card */}
            <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#6b655e] block">Total Borrowed</span>
                <span className="text-sm font-black text-[#111115]">{formatRupee(loan.borrowedAmount)}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-[#6b655e] block">Total Repaid So Far</span>
                <span className="text-sm font-black text-[#165e3b]">{formatRupee(totalRepaidSoFar)}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-[#6b655e] block">Principal Due</span>
                <span className="text-sm font-black text-[#111115]">{formatRupee(loan.principalOutstanding)}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-[#6b655e] block">Pending Interest</span>
                <span className="text-sm font-black text-rose-700">{formatRupee(loan.accruedInterestDue)}</span>
              </div>
            </div>

            {/* 2. Settlement Negotiation & Haircut Fields */}
            <div className="p-4 rounded-[20px] bg-[#fbf3e1] border border-[#f0e0be] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-950 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                  <span>Negotiated Settlement / Haircut</span>
                </span>
                <span className="text-[11px] text-[#78716c]">
                  Standard Payoff: <strong>{formatRupee(standardPayoffAmount)}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                    Waiver / Discount Offered by Lender (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={standardPayoffAmount}
                    value={haircutDiscount}
                    onChange={(e) => handleDiscountChange(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs font-bold text-[#262422] outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                    Final Settlement Amount (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={settlementAmount}
                    onChange={(e) => handleSettlementChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-500 bg-white text-sm font-black text-emerald-900 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 3. Payment Account & NOC details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                  Settlement Date *
                </label>
                <input
                  type="date"
                  required
                  value={closureDate}
                  onChange={(e) => setClosureDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-bold outline-none cursor-pointer"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                  Payment Account *
                </label>
                <select
                  value={paymentAccount}
                  onChange={(e) => setPaymentAccount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-bold outline-none cursor-pointer"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({formatRupee(acc.currentBalance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                  Payment Method *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-bold outline-none cursor-pointer"
                >
                  <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer</option>
                  <option value="GPay / UPI">GPay / UPI</option>
                  <option value="Cash">Cash Handover</option>
                  <option value="Cheque">Bank Cheque</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Official NOC Number *
              </label>
              <input
                type="text"
                required
                value={nocNumber}
                onChange={(e) => setNocNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-mono text-xs font-bold outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Settlement Notes &amp; Handover Remarks
              </label>
              <textarea
                rows={2}
                value={closureNotes}
                onChange={(e) => setClosureNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs outline-none resize-none"
              />
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-[#ebe4d8] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-xs font-bold text-[#6b655e] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full text-xs font-bold text-white bg-[#111115] hover:bg-black transition-all shadow-xs active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-[#c5e8d1]" />
                <span>Confirm Settlement &amp; Close Loan ({formatRupee(settlementNum)})</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
