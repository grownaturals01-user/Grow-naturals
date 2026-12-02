import React, { useState, useMemo } from 'react';
import {
  X,
  Coins,
  Building2,
  User,
  Calendar,
  Percent,
  Calculator,
  ShieldCheck,
  FileText,
  AlertCircle,
  Sparkles,
  HelpCircle,
  Plus,
  Landmark,
  Wallet,
  Check,
} from 'lucide-react';
import {
  LenderType,
  InterestFrequency,
  InterestMethod,
  RepaymentModel,
  BorrowingLoan,
  LenderProfile,
  calculateEstimated30DayInterest,
} from '../../types/borrowing';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee } from '../../utils/formatters';

interface AddBorrowingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddBorrowing: (loan: BorrowingLoan, lender?: LenderProfile) => void;
  existingLenders: LenderProfile[];
  prefilledLenderId?: string;
}

export const AddBorrowingModal: React.FC<AddBorrowingModalProps> = ({
  isOpen,
  onClose,
  onAddBorrowing,
  existingLenders,
  prefilledLenderId,
}) => {
  const { accounts, addTransaction } = useFinance();

  // Find prefilled lender if provided
  const prefilledLender = useMemo(() => {
    return existingLenders.find((l) => l.id === prefilledLenderId);
  }, [existingLenders, prefilledLenderId]);

  // Form State
  const [lenderType, setLenderType] = useState<LenderType>(
    prefilledLender?.type || 'Individual / Private Person'
  );
  const [selectedLenderMode, setSelectedLenderMode] = useState<'existing' | 'new'>(
    prefilledLender ? 'existing' : 'new'
  );
  const [selectedExistingLenderId, setSelectedExistingLenderId] = useState<string>(
    prefilledLenderId || (existingLenders[0]?.id ?? '')
  );

  const [newLenderName, setNewLenderName] = useState('');
  const [lenderPhone, setLenderPhone] = useState('');
  const [lenderEmail, setLenderEmail] = useState('');
  const [lenderAddress, setLenderAddress] = useState('');

  const [borrowedAmount, setBorrowedAmount] = useState('200000');
  const [interestRate, setInterestRate] = useState('2');
  const [interestFrequency, setInterestFrequency] = useState<InterestFrequency>('Monthly');
  const [interestMethod, setInterestMethod] = useState<InterestMethod>('Reducing Balance');
  const [repaymentModel, setRepaymentModel] = useState<RepaymentModel>('Interest-Only');

  const todayStr = new Date().toISOString().split('T')[0];
  const nextYearStr = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [borrowingDate, setBorrowingDate] = useState(todayStr);
  const [dueDate, setDueDate] = useState(nextYearStr);
  const [receivedInAccountId, setReceivedInAccountId] = useState(accounts[0]?.id || 'acc_cash');
  const [recordCashFlowDisbursal, setRecordCashFlowDisbursal] = useState(true);

  const [securityType, setSecurityType] = useState<BorrowingLoan['securityType']>(
    'Promissory Note (DPN)'
  );
  const [securityReference, setSecurityReference] = useState('');
  const [notes, setNotes] = useState('');

  // Initial Document attachment
  const [hasInitialDoc, setHasInitialDoc] = useState(true);
  const [initialDocName, setInitialDocName] = useState('Demand Promissory Note (DPN)');
  const [initialDocType, setInitialDocType] = useState<'promissory_note' | 'loan_agreement' | 'receipt'>('promissory_note');

  // Determine active lender name & profile
  const activeLender = useMemo(() => {
    if (selectedLenderMode === 'existing') {
      return existingLenders.find((l) => l.id === selectedExistingLenderId);
    }
    return null;
  }, [selectedLenderMode, existingLenders, selectedExistingLenderId]);

  const activeLenderName = selectedLenderMode === 'existing' ? activeLender?.name || '' : newLenderName.trim();

  // Dynamic 30-Day Interest Calculation Preview
  const principalNum = parseFloat(borrowedAmount) || 0;
  const rateNum = parseFloat(interestRate) || 0;

  const estimatedFirst30DayInterest = useMemo(() => {
    return calculateEstimated30DayInterest(principalNum, rateNum, interestFrequency, interestMethod);
  }, [principalNum, rateNum, interestFrequency, interestMethod]);

  // APR Equivalent
  const annualizedRate = useMemo(() => {
    if (interestFrequency === 'Monthly') return (rateNum * 12).toFixed(1);
    if (interestFrequency === 'Daily') return (rateNum * 365).toFixed(1);
    return rateNum.toFixed(1);
  }, [rateNum, interestFrequency]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLenderName) return;
    if (principalNum <= 0) return;

    let lenderId = activeLender?.id;
    let newLenderProfile: LenderProfile | undefined = undefined;

    if (selectedLenderMode === 'new' || !lenderId) {
      lenderId = `lender_${Date.now()}`;
      newLenderProfile = {
        id: lenderId,
        name: activeLenderName,
        type: lenderType,
        phone: lenderPhone.trim() || undefined,
        email: lenderEmail.trim() || undefined,
        address: lenderAddress.trim() || undefined,
        createdAt: borrowingDate,
      };
    }

    const loanId = `bor_loan_${Date.now()}`;
    const loanNumber = `BOR-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const receivedAccount = accounts.find((a) => a.id === receivedInAccountId);

    const initialDocs = hasInitialDoc
      ? [
          {
            id: `doc_${Date.now()}`,
            name: initialDocName,
            type: initialDocType,
            fileName: `${initialDocName.replace(/\s+/g, '_')}.pdf`,
            fileSize: '1.2 MB',
            documentDate: borrowingDate,
            uploadedAt: new Date().toISOString(),
            notes: `Uploaded upon borrowing disbursal from ${activeLenderName}`,
          },
        ]
      : [];

    const newLoan: BorrowingLoan = {
      id: loanId,
      loanNumber,
      lenderId,
      lenderName: activeLenderName,
      lenderType,
      borrowedAmount: principalNum,
      principalOutstanding: principalNum,
      interestRate: rateNum,
      interestFrequency,
      interestMethod,
      repaymentModel,
      borrowingDate,
      dueDate,
      receivedInAccountId,
      receivedInAccountName: receivedAccount?.name || 'Cash Drawer',
      totalPrincipalRepaid: 0,
      totalInterestPaid: 0,
      accruedInterestDue: 0,
      estimatedMonthlyInterest: estimatedFirst30DayInterest,
      status: 'active',
      securityType,
      securityReferenceNumber: securityReference.trim() || undefined,
      notes: notes.trim() || undefined,
      documents: initialDocs,
      repayments: [],
      rateHistory: [
        {
          id: `rh_${Date.now()}`,
          effectiveDate: borrowingDate,
          oldRate: rateNum,
          newRate: rateNum,
          frequency: interestFrequency,
          reason: `Initial sanctioned borrowing rate (${rateNum}% ${interestFrequency})`,
          agreedByLender: true,
        },
      ],
      createdAt: new Date().toISOString(),
    };

    // Cash Flow Integration: Record Disbursal Income into Ledger
    if (recordCashFlowDisbursal && receivedAccount) {
      try {
        addTransaction({
          date: borrowingDate,
          type: 'income',
          amount: principalNum,
          accountId: receivedAccount.id,
          category: 'Finance',
          subcategory: 'Loan Disbursal',
          description: `Loan Borrowed from ${activeLenderName} (${loanNumber})`,
          paidTo: activeLenderName,
          paymentMethod: 'cash',
          expenseNature: 'business',
        });
      } catch {
        // ignore
      }
    }

    onAddBorrowing(newLoan, newLenderProfile);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-[#ebe4d8] w-full max-w-2xl rounded-[26px] shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-[#fdfbf8] px-6 py-4 border-b border-[#ebe4d8] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] flex items-center justify-center shadow-2xs">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#111115]">New Borrowing Account</h2>
              <p className="text-[11px] text-[#6b655e]">
                Record private loan, market credit, or institutional borrowing with exact interest terms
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* 1. Lender Type (Directly requested input design) */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#6b655e] block">
              Lender Type *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  'Individual / Private Person',
                  'Finance Company',
                  'Bank / Institution',
                ] as LenderType[]
              ).map((type) => {
                const isSelected = lenderType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setLenderType(type)}
                    className={`py-2.5 px-3 rounded-full border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#111115] text-white border-[#111115] shadow-2xs'
                        : 'bg-[#fdfbf8] hover:bg-[#faf7f2] text-[#111115] border-[#ebe4d8]'
                    }`}
                  >
                    {type.includes('Individual') && <User className="w-3.5 h-3.5" />}
                    {type.includes('Finance') && <Building2 className="w-3.5 h-3.5" />}
                    {type.includes('Bank') && <Landmark className="w-3.5 h-3.5" />}
                    <span>{type}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Lender Selection / Multi-loan support from one person */}
          <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#6b655e]">
                Lender Information *
              </label>
              {existingLenders.length > 0 && (
                <div className="flex items-center gap-1 bg-white p-1 rounded-full border border-[#ebe4d8] text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSelectedLenderMode('existing')}
                    className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                      selectedLenderMode === 'existing'
                        ? 'bg-[#111115] text-white'
                        : 'text-[#6b655e] hover:text-[#111115]'
                    }`}
                  >
                    Existing Lender ({existingLenders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLenderMode('new')}
                    className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                      selectedLenderMode === 'new'
                        ? 'bg-[#111115] text-white'
                        : 'text-[#6b655e] hover:text-[#111115]'
                    }`}
                  >
                    + New Person / Co
                  </button>
                </div>
              )}
            </div>

            {selectedLenderMode === 'existing' && existingLenders.length > 0 ? (
              <div className="space-y-2">
                <select
                  value={selectedExistingLenderId}
                  onChange={(e) => {
                    setSelectedExistingLenderId(e.target.value);
                    const matched = existingLenders.find((l) => l.id === e.target.value);
                    if (matched) setLenderType(matched.type);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none cursor-pointer"
                >
                  {existingLenders.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} — {l.type} {l.phone ? `(${l.phone})` : ''}
                    </option>
                  ))}
                </select>
                <div className="p-2.5 bg-amber-50/80 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>Multiple Loans Feature:</strong> This will create a separate loan account
                    under <strong>{activeLender?.name}</strong> with its own rate, tenure, and payment
                    timeline while aggregating under their profile.
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                    Lender Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Person A, Murugan Finance"
                    value={newLenderName}
                    onChange={(e) => setNewLenderName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-medium outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                    Phone / Mobile (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. +91 98401 23456"
                    value={lenderPhone}
                    onChange={(e) => setLenderPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-medium outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3. Borrowed Amount & Interest Rate & Frequencies */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Borrowed Amount (₹) *
              </label>
              <input
                type="number"
                required
                min="1000"
                step="1000"
                placeholder="200000"
                value={borrowedAmount}
                onChange={(e) => setBorrowedAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-sm font-black text-[#262422] outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Interest Rate (%) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  required
                  min="0.1"
                  step="0.1"
                  placeholder="2"
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  className="w-full pl-3 pr-8 py-2 rounded-xl border border-[#ece5db] bg-white text-sm font-black text-[#262422] outline-none focus:border-amber-500"
                />
                <span className="absolute right-3 top-2.5 text-xs font-bold text-[#78716c]">%</span>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Interest Frequency *
              </label>
              <select
                value={interestFrequency}
                onChange={(e) => setInterestFrequency(e.target.value as InterestFrequency)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs font-bold text-[#262422] outline-none cursor-pointer"
              >
                <option value="Monthly">Monthly (e.g. 2%/month)</option>
                <option value="Daily">Daily (Meter interest)</option>
                <option value="Yearly">Yearly (e.g. 12%/year)</option>
              </select>
            </div>
          </div>

          {/* 4. Interest Method & Repayment Model */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Interest Method *
              </label>
              <select
                value={interestMethod}
                onChange={(e) => setInterestMethod(e.target.value as InterestMethod)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs font-bold text-[#262422] outline-none cursor-pointer"
              >
                <option value="Reducing Balance">Reducing Balance (Interest on outstanding only)</option>
                <option value="Interest-Only (Bullet Principal)">Interest-Only (Bullet Principal later)</option>
                <option value="Flat Interest">Flat Interest (Fixed on original principal)</option>
                <option value="Compound Interest">Compound Interest (Periodic compounding)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Repayment Strategy
              </label>
              <select
                value={repaymentModel}
                onChange={(e) => setRepaymentModel(e.target.value as RepaymentModel)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs font-bold text-[#262422] outline-none cursor-pointer"
              >
                <option value="Interest-Only">Pay Monthly Interest Only (Principal later)</option>
                <option value="Installments">Installments (Principal + Interest EMI)</option>
                <option value="Flexible Hybrid">Flexible Hybrid (Interest + Ad-hoc Principal)</option>
              </select>
            </div>
          </div>

          {/* 5. DYNAMIC CALCULATION PREVIEW BOX (Directly requested user requirement) */}
          <div className="p-4 rounded-[20px] bg-[#fbf3e1] border border-[#f0e0be] shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-[#7c612b]" />
                <span className="text-xs font-bold text-[#5e481b]">
                  Estimated first 30-day interest
                </span>
              </div>
              <span className="text-base sm:text-lg font-black text-[#111115] font-mono">
                {formatRupee(estimatedFirst30DayInterest)}
              </span>
            </div>

            <p className="text-[11px] text-[#7c612b] leading-relaxed">
              Illustrative calculation using a 30-day month, before repayments. Actual accrual depends
              on loan terms.
            </p>

            <div className="flex items-center gap-3 pt-1 border-t border-[#f0e0be] text-[10px] font-bold text-[#5e481b]">
              <span>Annual Equivalent (APR): {annualizedRate}% p.a.</span>
              <span>•</span>
              <span>
                Daily Rate: ~{((rateNum / (interestFrequency === 'Yearly' ? 365 : 30))).toFixed(3)}%
              </span>
            </div>
          </div>

          {/* 6. Dates & Cash Flow Receipt */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Borrowing Date *
              </label>
              <input
                type="date"
                required
                value={borrowingDate}
                onChange={(e) => setBorrowingDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs font-bold text-[#262422] outline-none cursor-pointer"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Due Date / Maturity *
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs font-bold text-[#262422] outline-none cursor-pointer"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Received In (Account) *
              </label>
              <select
                value={receivedInAccountId}
                onChange={(e) => setReceivedInAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs font-bold text-[#262422] outline-none cursor-pointer"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({formatRupee(acc.currentBalance)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Cash Flow Integration Checkbox */}
          <div className="flex items-center gap-2 p-3 bg-white rounded-xl border border-[#ece5db]">
            <input
              type="checkbox"
              id="cashFlowCheck"
              checked={recordCashFlowDisbursal}
              onChange={(e) => setRecordCashFlowDisbursal(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
            />
            <label htmlFor="cashFlowCheck" className="text-xs text-[#262422] font-semibold cursor-pointer">
              Credit <strong>{formatRupee(principalNum)}</strong> to selected account ledger as an
              incoming loan disbursal
            </label>
          </div>

          {/* 7. Collateral / Documents */}
          <div className="bg-white p-4 rounded-2xl border border-[#ece5db] space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-stone-700" />
              <span className="text-xs font-bold text-[#262422]">
                Security Collateral &amp; Legal Documents
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                  Security Given
                </label>
                <select
                  value={securityType}
                  onChange={(e) => setSecurityType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] font-medium outline-none"
                >
                  <option value="Promissory Note (DPN)">Demand Promissory Note (DPN)</option>
                  <option value="Cheque Given">Post-Dated Cheque (PDC)</option>
                  <option value="Pledged Gold">Pledged Gold Collateral</option>
                  <option value="Property Documents">Property Title Deeds</option>
                  <option value="None">None (Unsecured / Personal Trust)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#78716c] block mb-1">
                  Promissory Note / Cheque Ref No.
                </label>
                <input
                  type="text"
                  placeholder="e.g. DPN-2026-0881, Cheque #449120"
                  value={securityReference}
                  onChange={(e) => setSecurityReference(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] font-medium outline-none"
                />
              </div>
            </div>

            {/* Initial Document Attachment */}
            <div className="pt-2 border-t border-[#f4efe8] flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-[#262422]">
                <input
                  type="checkbox"
                  checked={hasInitialDoc}
                  onChange={(e) => setHasInitialDoc(e.target.checked)}
                  className="w-4 h-4 text-amber-700 rounded"
                />
                <span>Attach Signed Demand Promissory Note / Agreement Document</span>
              </label>
              {hasInitialDoc && (
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Ready in Vault
                </span>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-[#ebe4d8] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-xs font-bold text-[#6b655e] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full text-xs font-bold text-white bg-[#111115] hover:bg-black transition-all shadow-xs active:scale-95 flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Borrowing Account</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
