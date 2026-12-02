import React, { useState, useMemo } from 'react';
import {
  X,
  Coins,
  CheckCircle2,
  Calendar,
  CreditCard,
  Percent,
  Wallet,
  Receipt,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { BorrowingLoan, BorrowingRepaymentLog } from '../../types/borrowing';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';

interface BorrowingRepaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  loan: BorrowingLoan;
  onRecordRepayment: (loanId: string, repayment: BorrowingRepaymentLog) => void;
}

export const BorrowingRepaymentModal: React.FC<BorrowingRepaymentModalProps> = ({
  isOpen,
  onClose,
  loan,
  onRecordRepayment,
}) => {
  const { accounts, addTransaction } = useFinance();

  // Mode: 'split' | 'interest_only' | 'full_clearance'
  const [repayMode, setRepayMode] = useState<'split' | 'interest_only' | 'full_clearance'>('split');

  // Suggested interest due
  const suggestedInterest = loan.accruedInterestDue > 0 ? loan.accruedInterestDue : loan.estimatedMonthlyInterest;

  // Form Fields
  const [principalInput, setPrincipalInput] = useState<string>('0');
  const [interestInput, setInterestInput] = useState<string>(suggestedInterest.toString());
  const [penaltyInput, setPenaltyInput] = useState<string>('0');
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<BorrowingRepaymentLog['paymentMethod']>('GPay / UPI');
  const [paidFromAccountId, setPaidFromAccountId] = useState<string>(accounts[0]?.id || 'acc_hdfc');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [recordCashFlowExpense, setRecordCashFlowExpense] = useState<boolean>(true);

  // Switch modes
  const handleModeChange = (mode: 'split' | 'interest_only' | 'full_clearance') => {
    setRepayMode(mode);
    if (mode === 'interest_only') {
      setPrincipalInput('0');
      setInterestInput(suggestedInterest.toString());
      setPenaltyInput('0');
    } else if (mode === 'full_clearance') {
      setPrincipalInput(loan.principalOutstanding.toString());
      setInterestInput(suggestedInterest.toString());
      setPenaltyInput('0');
    } else {
      setPrincipalInput(Math.min(50000, loan.principalOutstanding).toString());
      setInterestInput(suggestedInterest.toString());
      setPenaltyInput('0');
    }
  };

  const principalNum = parseFloat(principalInput) || 0;
  const interestNum = parseFloat(interestInput) || 0;
  const penaltyNum = parseFloat(penaltyInput) || 0;
  const totalAmount = principalNum + interestNum + penaltyNum;

  // Real-time projections
  const newPrincipalBalance = Math.max(0, loan.principalOutstanding - principalNum);
  const newInterestBalance = Math.max(0, loan.accruedInterestDue - interestNum);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalAmount <= 0) return;

    const repaymentLog: BorrowingRepaymentLog = {
      id: `rep_${Date.now()}`,
      date: paymentDate,
      principalAmount: principalNum,
      interestAmount: interestNum,
      penaltyAmount: penaltyNum > 0 ? penaltyNum : undefined,
      totalAmount,
      paymentMethod,
      accountId: paidFromAccountId,
      referenceNumber: referenceNumber.trim() || undefined,
      receiptNumber: `REC-${Date.now().toString().slice(-6)}`,
      notes: notes.trim() || undefined,
      isInterestOnly: repayMode === 'interest_only' || principalNum === 0,
    };

    // Cash Flow Integration: Record repayment in FinanceContext transactions ledger
    if (recordCashFlowExpense) {
      try {
        const methodKey = paymentMethod === 'GPay / UPI'
          ? 'gpay'
          : paymentMethod === 'Cash'
          ? 'cash'
          : paymentMethod === 'Cheque'
          ? 'cheque'
          : 'debit_card';

        // 1. Log Interest Expense (actual expense)
        if (interestNum + penaltyNum > 0) {
          addTransaction({
            date: paymentDate,
            type: 'expense',
            amount: interestNum + penaltyNum,
            accountId: paidFromAccountId,
            category: 'Finance',
            subcategory: 'Loan Interest',
            description: `Interest Repayment: ${loan.lenderName} (${loan.loanNumber})`,
            paidTo: loan.lenderName,
            paymentMethod: methodKey,
            expenseNature: 'business',
          });
        }

        // 2. Log Principal Repayment (balance reduction)
        if (principalNum > 0) {
          addTransaction({
            date: paymentDate,
            type: 'expense',
            amount: principalNum,
            accountId: paidFromAccountId,
            category: 'Finance',
            subcategory: 'Principal Repayment',
            description: `Principal Reduction: ${loan.lenderName} (${loan.loanNumber})`,
            paidTo: loan.lenderName,
            paymentMethod: methodKey,
            expenseNature: 'business',
          });
        }
      } catch {
        // ignore
      }
    }

    onRecordRepayment(loan.id, repaymentLog);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white border border-[#ebe4d8] w-full max-w-xl max-h-[90dvh] rounded-[26px] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-[#fdfbf8] px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#ebe4d8] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#f2edfc] border border-[#dfd4f7] text-[#3f2a5b] flex items-center justify-center shadow-2xs shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h2 className="text-sm sm:text-lg font-black text-[#111115]">
                  Record Loan Repayment
                </h2>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[#6b655e]">
                  {loan.loanNumber}
                </span>
              </div>
              <p className="text-[11px] text-[#6b655e] truncate">
                Lender: <strong>{loan.lenderName}</strong> · Rate: {loan.interestRate}% / {loan.interestFrequency}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-[#6b655e] hover:text-[#111115] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Current Balance Banner */}
        <div className="px-4 sm:px-6 py-3 bg-[#fbf3e1] border-b border-[#f0e0be] flex items-center justify-between text-xs shrink-0">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#7c612b] block">Principal Outstanding</span>
            <span className="text-base font-black text-[#5e481b]">{formatRupee(loan.principalOutstanding)}</span>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-[#7c612b] block">Interest Due</span>
            <span className="text-base font-black text-rose-700">{formatRupee(suggestedInterest)}</span>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {/* Mode Selector (Prompt Feature 3 & 4) */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 p-1 bg-[#faf7f2] border border-[#ebe4d8] rounded-2xl sm:rounded-full text-[11px] sm:text-xs font-bold">
            <button
              type="button"
              onClick={() => handleModeChange('split')}
              className={`py-2 px-1.5 sm:px-2 rounded-xl sm:rounded-full transition-all cursor-pointer text-center ${
                repayMode === 'split' ? 'bg-[#111115] text-white shadow-2xs' : 'text-[#6b655e] hover:text-[#111115]'
              }`}
            >
              Partial (P + I)
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('interest_only')}
              className={`py-2 px-1.5 sm:px-2 rounded-xl sm:rounded-full transition-all cursor-pointer text-center ${
                repayMode === 'interest_only'
                  ? 'bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be] shadow-2xs font-black'
                  : 'text-[#6b655e] hover:text-[#111115]'
              }`}
            >
              Interest-Only
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('full_clearance')}
              className={`py-2 px-1.5 sm:px-2 rounded-xl sm:rounded-full transition-all cursor-pointer text-center ${
                repayMode === 'full_clearance'
                  ? 'bg-[#e9f7ee] text-[#165e3b] border border-[#c5e8d1] shadow-2xs'
                  : 'text-[#6b655e] hover:text-[#111115]'
              }`}
            >
              Full Payoff
            </button>
          </div>

          {repayMode === 'interest_only' && (
            <div className="p-3 bg-[#fbf3e1] rounded-[20px] border border-[#f0e0be] text-[11px] text-[#5e481b] flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-[#7c612b] shrink-0 mt-0.5" />
              <span>
                <strong>Interest-Only Payment:</strong> Paying only monthly interest keeps your principal
                loan of <strong>{formatRupee(loan.principalOutstanding)}</strong> intact for the next cycle.
              </span>
            </div>
          )}

          {/* Amount Breakdown Fields (Feature 3: Separate principal & interest) */}
          <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6b655e] block">
              Payment Allocation Breakdown
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                  Principal Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  max={loan.principalOutstanding}
                  value={principalInput}
                  onChange={(e) => setPrincipalInput(e.target.value)}
                  disabled={repayMode === 'interest_only'}
                  className={`w-full px-3 py-2 rounded-xl border text-sm font-black outline-none ${
                    repayMode === 'interest_only'
                      ? 'bg-stone-100 text-stone-400 border-stone-200'
                      : 'bg-[#faf7f2] border-[#ece5db] text-[#262422] focus:bg-white'
                  }`}
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                  Interest Payment (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-sm font-black text-rose-700 outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                  Late Fee / Penalty (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={penaltyInput}
                  onChange={(e) => setPenaltyInput(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-sm font-bold text-[#262422] outline-none"
                />
              </div>
            </div>

            {/* Total Row */}
            <div className="pt-2 border-t border-[#f4efe8] flex items-center justify-between text-xs">
              <span className="font-bold text-[#78716c]">Total Repayment Disbursal:</span>
              <span className="text-lg font-black text-[#1e1e24]">{formatRupee(totalAmount)}</span>
            </div>
          </div>

          {/* Payment Method & Paid From Account */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Payment Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-white font-bold text-[#262422] outline-none cursor-pointer"
              >
                <option value="GPay / UPI">GPay / PhonePe / UPI</option>
                <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT / RTGS / IMPS)</option>
                <option value="Cash">Cash Handover</option>
                <option value="Cheque">Bank Cheque</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Debit From Account *
              </label>
              <select
                value={paidFromAccountId}
                onChange={(e) => setPaidFromAccountId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-white font-bold text-[#262422] outline-none cursor-pointer"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({formatRupee(acc.currentBalance)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date & Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Repayment Date *
              </label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-bold outline-none cursor-pointer"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Reference / UTR / Cheque No.
              </label>
              <input
                type="text"
                placeholder="e.g. UPI-62881900213, UTR-SBIN992"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
              />
            </div>
          </div>

          {/* Cash Flow Integration Switch */}
          <div className="flex items-center gap-2 p-3 bg-white rounded-xl border border-[#ece5db]">
            <input
              type="checkbox"
              id="cashFlowExpenseCheck"
              checked={recordCashFlowExpense}
              onChange={(e) => setRecordCashFlowExpense(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
            />
            <label htmlFor="cashFlowExpenseCheck" className="text-xs text-[#262422] font-semibold cursor-pointer">
              Debit <strong>{formatRupee(totalAmount)}</strong> from selected bank/cash account in
              Transactions Ledger
            </label>
          </div>

          {/* Live Post-Payment Preview */}
          <div className="p-3.5 rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8] flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] text-[#6b655e] block">New Principal Balance</span>
              <strong className="text-sm font-black text-[#111115]">{formatRupee(newPrincipalBalance)}</strong>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-[#6b655e] block">Remaining Interest Due</span>
              <strong className="text-sm font-black text-rose-700">{formatRupee(newInterestBalance)}</strong>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-[#ebe4d8] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-xs font-bold text-[#6b655e] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full text-xs font-bold text-white bg-[#111115] hover:bg-black transition-all shadow-xs active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#c5e8d1]" />
              <span>Record Repayment ({formatRupee(totalAmount)})</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
