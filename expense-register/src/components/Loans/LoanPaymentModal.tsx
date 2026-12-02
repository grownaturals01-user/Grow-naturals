import React, { useState, useEffect } from 'react';
import { Coins, Calculator, ShieldCheck, TrendingDown, Calendar, AlertCircle } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, calculateGoldLoanInterest } from '../../utils/formatters';
import { RightDrawerModal } from '../Common/RightDrawerModal';
import { CustomDropdown } from '../Common/CustomDropdown';

export const LoanPaymentModal: React.FC = () => {
  const {
    isLoanPaymentModalOpen,
    setIsLoanPaymentModalOpen,
    selectedLoanForPayment,
    setSelectedLoanForPayment,
    loans,
    accounts,
    addTransaction,
  } = useFinance();

  const [loanId, setLoanId] = useState<string>('');
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id || '');
  const [paymentType, setPaymentType] = useState<'interest_only' | 'emi' | 'principal_repay' | 'full_settle'>('interest_only');
  const [totalAmount, setTotalAmount] = useState<string>('');
  const [principalPortion, setPrincipalPortion] = useState<string>('0');
  const [interestPortion, setInterestPortion] = useState<string>('0');
  const [chargesPortion, setChargesPortion] = useState<string>('0');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [remarks, setRemarks] = useState<string>('');
  const [calcDays, setCalcDays] = useState<number>(30);

  useEffect(() => {
    if (selectedLoanForPayment) {
      setLoanId(selectedLoanForPayment.id);
    } else if (loans.length > 0 && !loanId) {
      setLoanId(loans[0].id);
    }
  }, [selectedLoanForPayment, loans, isLoanPaymentModalOpen]);

  const currentLoan = loans.find((l) => l.id === loanId) || loans[0];

  useEffect(() => {
    if (!currentLoan) return;

    if (currentLoan.type === 'gold') {
      if (paymentType === 'interest_only') {
        const estInterest = calculateGoldLoanInterest(
          currentLoan.outstandingPrincipal,
          currentLoan.interestRate,
          calcDays
        );
        setInterestPortion(estInterest.toString());
        setPrincipalPortion('0');
        setTotalAmount(estInterest.toString());
        setRemarks(`Gold Loan Interest (${calcDays} days @ ${currentLoan.interestRate}% p.a.)`);
      } else if (paymentType === 'full_settle') {
        const estInterest = calculateGoldLoanInterest(
          currentLoan.outstandingPrincipal,
          currentLoan.interestRate,
          calcDays
        );
        setPrincipalPortion(currentLoan.outstandingPrincipal.toString());
        setInterestPortion(estInterest.toString());
        setTotalAmount((currentLoan.outstandingPrincipal + estInterest).toString());
        setRemarks('Full settlement of Gold Loan & closure');
      }
    } else if (currentLoan.type === 'car' || currentLoan.type === 'personal') {
      if (paymentType === 'emi' && currentLoan.emiAmount) {
        const monthlyRate = currentLoan.interestRate / 12 / 100;
        const estInterest = Math.round(currentLoan.outstandingPrincipal * monthlyRate);
        const estPrincipal = Math.max(0, currentLoan.emiAmount - estInterest);
        setPrincipalPortion(estPrincipal.toString());
        setInterestPortion(estInterest.toString());
        setTotalAmount(currentLoan.emiAmount.toString());
        setRemarks(`Monthly EMI for ${currentLoan.bankName}`);
      }
    }
  }, [loanId, paymentType, calcDays]);

  if (!isLoanPaymentModalOpen) return null;

  const numPrincipal = parseFloat(principalPortion) || 0;
  const numInterest = parseFloat(interestPortion) || 0;
  const newOutstanding = currentLoan ? Math.max(0, currentLoan.outstandingPrincipal - numPrincipal) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentLoan) return;

    const numTotal = parseFloat(totalAmount) || 0;
    const numFee = parseFloat(chargesPortion) || 0;

    if (numTotal <= 0) {
      alert('Payment amount must be greater than 0');
      return;
    }

    addTransaction({
      date,
      type: 'loan_payment',
      amount: numTotal,
      accountId,
      category: 'Finance',
      subcategory:
        currentLoan.type === 'gold'
          ? 'Gold Loan Payment'
          : currentLoan.type === 'car'
          ? 'Car Loan EMI'
          : 'Personal Loan Payment',
      description:
        remarks ||
        `Loan payment for ${currentLoan.bankName} (${currentLoan.loanAccountNumber})`,
      loanId: currentLoan.id,
      principalAmount: numPrincipal,
      interestAmount: numInterest,
      processingFee: numFee,
      isReconciled: true,
    });

    setIsLoanPaymentModalOpen(false);
    setSelectedLoanForPayment(null);
  };

  // Fixed Sidebar for Debt Reduction Impact
  const sidebarContent = (
    <div className="space-y-4">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6b655e] block mb-2">
          Debt Amortization Impact
        </span>

        {/* Loan Balance Preview */}
        <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#6b655e]">Current Debt</span>
            <span className="font-bold tabular-nums text-[#1e1e24]">
              {formatRupee(currentLoan?.outstandingPrincipal || 0)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs pt-1 border-t border-[#ebe4d8]/80">
            <span className="text-[#6b655e]">Principal Payoff</span>
            <span className="font-black tabular-nums text-[#1d5235]">
              - {formatRupee(numPrincipal)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-[#6b655e]">Interest Paid (Expense)</span>
            <span className="font-black tabular-nums text-[#9b2c43]">
              {formatRupee(numInterest)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm pt-2 border-t border-[#ebe4d8]">
            <span className="font-bold text-[#1e1e24]">New Outstanding</span>
            <span className="font-black tabular-nums text-[#482a82]">
              {formatRupee(newOutstanding)}
            </span>
          </div>
        </div>
      </div>

      {/* Loan Metadata Snapshot */}
      {currentLoan && (
        <div className="bg-[#fbf3e1] p-4 rounded-[20px] border border-[#f0e0be] space-y-2 text-xs">
          <div className="font-bold text-[#5e481b] flex items-center justify-between">
            <span>{currentLoan.bankName}</span>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white border border-[#f0e0be] text-[#5e481b] font-extrabold uppercase">
              {currentLoan.type}
            </span>
          </div>
          <div className="text-[11px] text-[#7c6131] space-y-1">
            <div className="flex justify-between">
              <span>Annual Interest Rate:</span>
              <span className="font-bold tabular-nums text-[#1e1e24]">{currentLoan.interestRate}% p.a.</span>
            </div>
            {currentLoan.type === 'gold' && currentLoan.nextInterestDueDate && (
              <div className="flex justify-between">
                <span>Next Interest Due:</span>
                <span className="font-bold text-[#6b5122]">{currentLoan.nextInterestDueDate}</span>
              </div>
            )}
            {currentLoan.type === 'car' && currentLoan.nextEmiDate && (
              <div className="flex justify-between">
                <span>Next EMI Due:</span>
                <span className="font-bold text-[#6b5122]">{currentLoan.nextEmiDate}</span>
              </div>
            )}
            {currentLoan.type === 'gold' && currentLoan.goldItems && (
              <div className="flex justify-between">
                <span>Gold Pledged:</span>
                <span className="font-bold tabular-nums text-[#1e1e24]">
                  {currentLoan.goldItems.reduce((acc: number, i: any) => acc + (i.netWeight || 0), 0)}g
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Accounting Notice */}
      <div className="bg-white p-3.5 rounded-[20px] border border-[#ebe4d8] space-y-1.5 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#1d5235]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Accounting Accuracy</span>
        </div>
        <p className="text-[11px] text-[#6b655e] leading-relaxed">
          Principal repayments directly reduce your liabilities, whereas the interest portion is booked under financial expenses.
        </p>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isLoanPaymentModalOpen}
      onClose={() => {
        setIsLoanPaymentModalOpen(false);
        setSelectedLoanForPayment(null);
      }}
      title="Record Loan Repayment"
      subtitle="Accurately split principal liability payoff from interest expense"
      icon={<Coins className="w-4 h-4" />}
      sidebar={sidebarContent}
      defaultWidth="wide"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1.5">
            Select Active Loan
          </label>
          <CustomDropdown
            value={loanId}
            onChange={(val) => setLoanId(val)}
            options={loans.map((l) => ({
              value: l.id,
              label: `${l.bankName} - ${l.loanAccountNumber}`,
              description: `Outstanding Principal: ${formatRupee(l.outstandingPrincipal)}`,
              badge: l.type.toUpperCase()
            }))}
            placeholder="Select loan to repay..."
          />
        </div>

        {/* Payment Type */}
        <div>
          <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1.5">
            Payment Mode
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold">
            <button
              type="button"
              onClick={() => setPaymentType('interest_only')}
              className={`py-2 px-3 rounded-full border transition-colors ${
                paymentType === 'interest_only'
                  ? 'bg-[#fbf3e1] text-[#5e481b] border-[#f0e0be] shadow-2xs'
                  : 'bg-white border-[#ebe4d8] text-[#6b655e] hover:bg-[#fdfbf8]'
              }`}
            >
              Interest Only
            </button>
            <button
              type="button"
              onClick={() => setPaymentType('emi')}
              className={`py-2 px-3 rounded-full border transition-colors ${
                paymentType === 'emi'
                  ? 'bg-[#eef5fc] text-[#1d4870] border-[#d0e2f4] shadow-2xs'
                  : 'bg-white border-[#ebe4d8] text-[#6b655e] hover:bg-[#fdfbf8]'
              }`}
            >
              Monthly EMI
            </button>
            <button
              type="button"
              onClick={() => setPaymentType('principal_repay')}
              className={`py-2 px-3 rounded-full border transition-colors ${
                paymentType === 'principal_repay'
                  ? 'bg-[#f2edfc] text-[#482a82] border-[#ddd3f5] shadow-2xs'
                  : 'bg-white border-[#ebe4d8] text-[#6b655e] hover:bg-[#fdfbf8]'
              }`}
            >
              Part Principal
            </button>
            <button
              type="button"
              onClick={() => setPaymentType('full_settle')}
              className={`py-2 px-3 rounded-full border transition-colors ${
                paymentType === 'full_settle'
                  ? 'bg-[#fdecef] text-[#881d38] border-[#f6cad3] shadow-2xs'
                  : 'bg-white border-[#ebe4d8] text-[#6b655e] hover:bg-[#fdfbf8]'
              }`}
            >
              Full Closure
            </button>
          </div>
        </div>

        {/* Amount to Pay */}
        <div>
          <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1.5">
            Total Payment Amount (₹)
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-[#a8a29e] font-bold text-xl">
              ₹
            </span>
            <input
              type="number"
              step="any"
              required
              min="1"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-2xl font-black tabular-nums rounded-2xl border border-[#ebe4d8] bg-white focus:outline-none focus:border-[#111115] text-[#1e1e24]"
            />
          </div>
        </div>

        {/* Accounting Split Breakdown */}
        <div className="p-4 bg-white border border-[#ebe4d8] rounded-[20px] space-y-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6b655e] block">
            Accounting Split Breakdown
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div>
              <span className="text-[10px] text-[#6b655e] block mb-1">Principal Portion (Reduces Debt)</span>
              <input
                type="number"
                value={principalPortion}
                onChange={(e) => setPrincipalPortion(e.target.value)}
                className="w-full px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl font-bold tabular-nums text-[#1d5235]"
              />
            </div>
            <div>
              <span className="text-[10px] text-[#6b655e] block mb-1">Interest Portion (Recorded Expense)</span>
              <input
                type="number"
                value={interestPortion}
                onChange={(e) => setInterestPortion(e.target.value)}
                className="w-full px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl font-bold tabular-nums text-[#9b2c43]"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
              Paid Through Account
            </label>
            <CustomDropdown
              value={accountId}
              onChange={(val) => setAccountId(val)}
              options={accounts.map((acc) => ({
                value: acc.id,
                label: acc.name,
                description: `Bal: ${formatRupee(acc.currentBalance)}`,
                badge: acc.accountType
              }))}
              placeholder="Select account..."
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
              Payment Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
            Payment Notes / Remarks
          </label>
          <input
            type="text"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. October monthly EMI debit"
            className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-medium text-[#1e1e24]"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#ebe4d8]">
          <button
            type="button"
            onClick={() => {
              setIsLoanPaymentModalOpen(false);
              setSelectedLoanForPayment(null);
            }}
            className="px-4 py-2 text-xs font-bold text-[#6b655e] bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 text-xs font-bold text-white bg-[#111115] hover:bg-black rounded-full shadow-xs transition-colors"
          >
            Record Payment
          </button>
        </div>
      </form>
    </RightDrawerModal>
  );
};
