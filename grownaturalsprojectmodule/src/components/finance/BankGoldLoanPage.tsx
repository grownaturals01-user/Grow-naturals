import React, { useState, useMemo } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useFeedback } from '../../context/FeedbackContext';
import { formatCurrency } from '../../utils/calculations';
import { GoldLoan, GoldCollateralItem } from '../../types/finance';
import {
  Coins,
  Scale,
  Building2,
  Calendar,
  Sparkles,
  Plus,
  Minus,
  Trash2,
  X,
  Maximize2,
  Minimize2,
  Layout,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Percent,
  Weight,
  ArrowLeft,
  Printer,
  ShieldCheck,
  Check
} from 'lucide-react';
import { DeleteActionButton } from '../common/ActionIconButtons';

interface BankGoldLoanPageProps {
  initialLoan?: GoldLoan | null;
  onClose: () => void;
  onSaved?: (loanId: string) => void;
}

const PRESET_BANKS = [
  'Federal Bank',
  'State Bank of India (SBI)',
  'HDFC Bank',
  'Muthoot Finance',
  'Manappuram Finance',
  'Indian Bank',
  'Canara Bank',
  'ICICI Bank',
  'Axis Bank',
  'South Indian Bank',
  'Kotak Mahindra Bank',
  'Bank of Baroda',
];

const PURITY_OPTIONS = [
  { label: '22K (91.6%)', value: '22K (91.6%)', factor: 0.916 },
  { label: '24K (99.9%)', value: '24K (99.9%)', factor: 0.999 },
  { label: '20K (83.3%)', value: '20K (83.3%)', factor: 0.833 },
  { label: '18K (75.0%)', value: '18K (75.0%)', factor: 0.750 },
  { label: '14K (58.5%)', value: '14K (58.5%)', factor: 0.585 },
];

export const BankGoldLoanPage: React.FC<BankGoldLoanPageProps> = ({
  initialLoan,
  onClose,
  onSaved,
}) => {
  const {
    accounts,
    addGoldLoan,
    updateGoldLoan,
    addTransaction,
  } = useFinance();
  const { showToast } = useFeedback();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isCustomBank, setIsCustomBank] = useState(false);

  // Form State: Bank & Facility Info
  const [bankName, setBankName] = useState(initialLoan?.bankName || PRESET_BANKS[0]);
  const [customBankName, setCustomBankName] = useState('');
  const [bankBranch, setBankBranch] = useState(initialLoan?.bankBranch || 'Main Branch');
  const [loanAccountNumber, setLoanAccountNumber] = useState(
    initialLoan?.loanAccountNumber || `GL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [schemeName, setSchemeName] = useState(initialLoan?.schemeName || 'Bank Gold Pledge');

  // Form State: Loan Terms & Dates
  const [principalBorrowed, setPrincipalBorrowed] = useState<string>(
    initialLoan ? initialLoan.loanAmount.toString() : '350000'
  );
  const [loanStartDate, setLoanStartDate] = useState<string>(
    initialLoan?.openingDate || new Date().toISOString().split('T')[0]
  );
  const [interestRatePercent, setInterestRatePercent] = useState<string>(
    initialLoan ? initialLoan.interestRate.toString() : '9.75'
  );
  const [loanTenureMonths, setLoanTenureMonths] = useState<number>(
    initialLoan?.tenureMonths || 12
  );
  const [interestDueDay, setInterestDueDay] = useState<number>(
    initialLoan?.interestDueDay || 10
  );

  // Precision Scale Form Inputs (Active working item or global scale)
  const [scaleGrossWeight, setScaleGrossWeight] = useState<string>('');
  const [scaleStoneWeight, setScaleStoneWeight] = useState<string>('0');
  const [scaleDeductionMode, setScaleDeductionMode] = useState<'grams' | 'percentage'>('grams');
  const [scalePurity, setScalePurity] = useState<string>('22K (91.6%)');
  const [marketGoldRate, setMarketGoldRate] = useState<number>(
    initialLoan?.marketGoldRatePerGram || 10966
  );

  // Manifest items list
  const [collateralItems, setCollateralItems] = useState<
    Array<{
      id: string;
      itemNumber: number;
      description: string;
      pieceCount: number;
      grossWeightGrams: number;
      stoneWeightGrams: number;
      netWeightGrams: number;
      purityKarat: string;
      valuationAmount: number;
      pledgeDate: string;
    }>
  >(() => {
    if (initialLoan && initialLoan.collateralItems && initialLoan.collateralItems.length > 0) {
      return initialLoan.collateralItems.map((it, idx) => ({
        id: it.id,
        itemNumber: it.itemNumber || idx + 1,
        description: it.description,
        pieceCount: it.pieceCount || 1,
        grossWeightGrams: it.grossWeightGrams,
        stoneWeightGrams: it.stoneWeightGrams,
        netWeightGrams: it.netWeightGrams,
        purityKarat: it.purityKarat || '22K (91.6%)',
        valuationAmount: it.valuationAmount,
        pledgeDate: it.pledgeDate || initialLoan.openingDate,
      }));
    }
    return [
      {
        id: `item-${Date.now()}-1`,
        itemNumber: 1,
        description: 'Gold Bangles & Chain',
        pieceCount: 1,
        grossWeightGrams: 32.5,
        stoneWeightGrams: 1.5,
        netWeightGrams: 31.0,
        purityKarat: '22K (91.6%)',
        valuationAmount: Math.round(31.0 * 10966),
        pledgeDate: new Date().toISOString().split('T')[0],
      },
    ];
  });

  // Operating Account & Auto Ledger
  const [operatingAccountId, setOperatingAccountId] = useState<string>(
    initialLoan?.operatingAccountId || accounts[0]?.id || ''
  );
  const [autoReflectDisbursal, setAutoReflectDisbursal] = useState<boolean>(
    initialLoan?.autoReflectDisbursal !== undefined ? initialLoan.autoReflectDisbursal : true
  );

  // Live Calculations for Section 2: Interest
  const principalNum = parseFloat(principalBorrowed) || 0;
  const rateNum = parseFloat(interestRatePercent) || 0;
  const monthlyRatePercent = rateNum > 0 ? rateNum / 12 : 0;
  const monthlyInterest = Math.round((principalNum * rateNum) / 100 / 12);
  const totalInterestOverTenure = Math.round(monthlyInterest * loanTenureMonths);

  // Live Calculations for Section 3: Collaterals Manifest
  const totalPieces = collateralItems.reduce((acc, item) => acc + (item.pieceCount || 1), 0);
  const totalGrossWeight = collateralItems.reduce((acc, item) => acc + (item.grossWeightGrams || 0), 0);
  const totalStoneWeight = collateralItems.reduce((acc, item) => acc + (item.stoneWeightGrams || 0), 0);
  const totalNetWeight = collateralItems.reduce((acc, item) => acc + (item.netWeightGrams || 0), 0);
  const totalValuation = collateralItems.reduce((acc, item) => acc + (item.valuationAmount || 0), 0);

  // Precision scale live calculated pure net gold
  const scaleGrossNum = parseFloat(scaleGrossWeight) || 0;
  const scaleStoneNum = parseFloat(scaleStoneWeight) || 0;
  const scalePureNetNum = Math.max(0, scaleGrossNum - scaleStoneNum);

  // Handle adding an ornament row from manifest
  const handleAddOrnamentRow = () => {
    const nextNum = collateralItems.length + 1;
    const newItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      itemNumber: nextNum,
      description: '',
      pieceCount: 1,
      grossWeightGrams: scaleGrossNum > 0 ? scaleGrossNum : 0,
      stoneWeightGrams: scaleStoneNum > 0 ? scaleStoneNum : 0,
      netWeightGrams: scalePureNetNum > 0 ? scalePureNetNum : 0,
      purityKarat: scalePurity,
      valuationAmount: Math.round(scalePureNetNum * marketGoldRate),
      pledgeDate: loanStartDate,
    };
    setCollateralItems(prev => [...prev, newItem]);

    // Reset precision scale inputs
    setScaleGrossWeight('');
    setScaleStoneWeight('0');
  };

  // Update item fields
  const handleUpdateItem = (id: string, updates: Partial<(typeof collateralItems)[0]>) => {
    setCollateralItems(prev =>
      prev.map(it => {
        if (it.id !== id) return it;
        const updated = { ...it, ...updates };
        if (updates.grossWeightGrams !== undefined || updates.stoneWeightGrams !== undefined) {
          const gross = updates.grossWeightGrams !== undefined ? updates.grossWeightGrams : it.grossWeightGrams;
          const stone = updates.stoneWeightGrams !== undefined ? updates.stoneWeightGrams : it.stoneWeightGrams;
          const net = Math.max(0, gross - stone);
          updated.netWeightGrams = parseFloat(net.toFixed(2));
          updated.valuationAmount = Math.round(net * marketGoldRate);
        }
        return updated;
      })
    );
  };

  // Remove item
  const handleDeleteItem = (id: string) => {
    setCollateralItems(prev => prev.filter(it => it.id !== id));
  };

  // Adjust piece count for item
  const handleAdjustPiece = (id: string, delta: number) => {
    setCollateralItems(prev =>
      prev.map(it => {
        if (it.id !== id) return it;
        const newCount = Math.max(1, (it.pieceCount || 1) + delta);
        return { ...it, pieceCount: newCount };
      })
    );
  };

  // Save Gold Loan
  const handleSaveGoldLoan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!principalNum || principalNum <= 0) {
      showToast('Please enter a valid Principal Amount Borrowed greater than 0.', 'error');
      return;
    }

    const effectiveBankName = isCustomBank ? customBankName.trim() || 'Custom Lender' : bankName;

    // Calculate next interest due date (10th of next month)
    const startDateObj = new Date(loanStartDate);
    const nextDue = new Date(startDateObj.getFullYear(), startDateObj.getMonth() + 1, interestDueDay);
    const nextDueDateStr = nextDue.toISOString().split('T')[0];

    const goldLoanPayload: Omit<GoldLoan, 'id' | 'createdAt'> = {
      bankName: effectiveBankName,
      bankBranch: bankBranch.trim(),
      customerId: initialLoan?.customerId || `CUST-${Math.floor(10000 + Math.random() * 90000)}`,
      loanAccountNumber: loanAccountNumber.trim(),
      schemeName: schemeName.trim(),
      loanAmount: principalNum,
      interestRate: rateNum,
      openingDate: loanStartDate,
      tenureMonths: loanTenureMonths,
      interestFrequency: 'Monthly',
      interestDueDay: interestDueDay,
      nextInterestDueDate: nextDueDateStr,
      status: 'Active',
      collateralItems: collateralItems.map((it, idx) => ({
        id: it.id,
        itemNumber: idx + 1,
        description: it.description.trim() || `Gold Ornament #${idx + 1}`,
        pieceCount: it.pieceCount,
        grossWeightGrams: it.grossWeightGrams,
        stoneWeightGrams: it.stoneWeightGrams,
        netWeightGrams: it.netWeightGrams,
        stoneDeductionType: 'grams',
        purityKarat: it.purityKarat,
        valuationAmount: it.valuationAmount,
        pledgeDate: it.pledgeDate || loanStartDate,
      })),
      interestPaidTotal: initialLoan?.interestPaidTotal || 0,
      principalPaidTotal: initialLoan?.principalPaidTotal || 0,
      outstandingPrincipal: initialLoan?.outstandingPrincipal !== undefined ? initialLoan.outstandingPrincipal : principalNum,
      linkedAccountId: operatingAccountId,
      operatingAccountId: operatingAccountId,
      autoReflectDisbursal: autoReflectDisbursal,
      marketGoldRatePerGram: marketGoldRate,
      notes: `Pledged ${totalPieces} items totaling ${totalNetWeight.toFixed(2)}g net gold.`,
    };

    let finalLoanId = initialLoan?.id || '';

    if (initialLoan) {
      updateGoldLoan(initialLoan.id, goldLoanPayload);
      finalLoanId = initialLoan.id;
    } else {
      finalLoanId = addGoldLoan(goldLoanPayload);

      // If auto reflect disbursal is checked, credit operating bank account as Loan Disbursal (increases bank balance without inflating income)
      if (autoReflectDisbursal && operatingAccountId) {
        const opAcc = accounts.find(a => a.id === operatingAccountId);
        addTransaction({
          date: loanStartDate,
          type: 'Loan Disbursal',
          amount: principalNum,
          mainCategory: 'Finance',
          subCategory: 'Gold Loan Disbursal',
          toAccountId: operatingAccountId,
          toAccountName: opAcc?.accountName || 'Operating Account',
          description: `Disbursal of Gold Loan ${loanAccountNumber} (${effectiveBankName})`,
          referenceId: finalLoanId,
        });
      }
    }

    if (onSaved) {
      onSaved(finalLoanId);
    }
    onClose();
  };

  return (
    <div
      className={`bg-[#fbf9f5] min-h-screen ${
        isFullscreen ? 'fixed inset-0 z-50 overflow-y-auto p-4 sm:p-8' : 'space-y-6 pb-28'
      }`}
    >
      <form onSubmit={handleSaveGoldLoan} className="w-full space-y-6">
        {/* Top Header Section matching the Screenshot */}
        <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 shadow-2xs">
              <Coins className="w-6 h-6 text-amber-700" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
                  Bank Gold Loan (We Collateral Gold to Bank)
                </h1>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70">
                  Bank Gold Pledge
                </span>
              </div>
              <p className="text-xs sm:text-sm text-neutral-500 mt-1">
                Item-by-item collateral weight logging, stone reduction tool & exact monthly bank interest calculation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => setIsFullscreen(prev => !prev)}
              className="p-2 rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 border border-neutral-200/80 transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 border border-neutral-200/80 transition-colors"
            >
              <span className="font-mono text-[10px] text-neutral-400">ESC</span>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* SECTION 1: Bank & Credit Facility Information (We Collateral Gold to Bank) */}
        <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-neutral-100 gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-neutral-900 tracking-tight">
                Bank & Credit Facility Information (We Collateral Gold to Bank)
              </h2>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60 self-start sm:self-auto">
              Bank Gold Overdraft / Term Pledge
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Bank Name */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-neutral-700">Bank / Institution Name *</label>
                <button
                  type="button"
                  onClick={() => setIsCustomBank(prev => !prev)}
                  className="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline"
                >
                  {isCustomBank ? '← Select from list' : '+ Type other bank'}
                </button>
              </div>

              {isCustomBank ? (
                <input
                  type="text"
                  required
                  placeholder="e.g. Canara Bank / Private Lender"
                  value={customBankName}
                  onChange={e => setCustomBankName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-medium bg-neutral-50/60 border border-neutral-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              ) : (
                <select
                  value={bankName}
                  onChange={e => setBankName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-semibold bg-neutral-50/60 border border-neutral-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                >
                  {PRESET_BANKS.map(b => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Bank Branch */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700">Bank Branch</label>
              <input
                type="text"
                placeholder="e.g. Main Branch or Branch Name"
                value={bankBranch}
                onChange={e => setBankBranch(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs font-medium bg-neutral-50/60 border border-neutral-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            {/* Bank Loan Account Number */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700">Bank Loan Account Number</label>
              <input
                type="text"
                placeholder="e.g. Loan / Sanction Ref Number"
                value={loanAccountNumber}
                onChange={e => setLoanAccountNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs font-mono font-medium bg-neutral-50/60 border border-neutral-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: Loan Terms, Start Date & Bank Interest */}
        <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-neutral-100 gap-1">
            <h2 className="text-sm sm:text-base font-extrabold text-neutral-900 tracking-tight">
              Loan Terms, Start Date & Bank Interest
            </h2>
            <span className="text-xs text-neutral-500 font-mono">
              Gold Loan Start Date: <strong className="text-neutral-800">{loanStartDate}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Principal Amount Borrowed */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700">Principal Amount Borrowed *</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-neutral-400">₹</span>
                <input
                  type="number"
                  step="1000"
                  required
                  placeholder="e.g. 350000"
                  value={principalBorrowed}
                  onChange={e => setPrincipalBorrowed(e.target.value)}
                  className="w-full pl-8 pr-3.5 py-2.5 text-sm font-black bg-neutral-50/60 border border-neutral-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            {/* Gold Loan Start Date */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700">Gold Loan Start Date *</label>
              <div className="relative">
                <input
                  type="date"
                  required
                  value={loanStartDate}
                  onChange={e => setLoanStartDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-semibold bg-neutral-50/60 border border-neutral-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            {/* Bank Interest Rate (% p.a.) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700">Bank Interest Rate (% p.a.) *</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.05"
                  required
                  placeholder="9.75"
                  value={interestRatePercent}
                  onChange={e => setInterestRatePercent(e.target.value)}
                  className="w-full pr-14 pl-3.5 py-2.5 text-sm font-black bg-neutral-50/60 border border-neutral-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400">
                  % p.a.
                </span>
              </div>
              <div className="text-[11px] text-neutral-400 font-mono">
                = {monthlyRatePercent.toFixed(4)}% monthly
              </div>
            </div>

            {/* Loan Tenure */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700">Loan Tenure</label>
              <select
                value={loanTenureMonths}
                onChange={e => setLoanTenureMonths(parseInt(e.target.value, 10))}
                className="w-full px-3.5 py-2.5 text-xs font-semibold bg-neutral-50/60 border border-neutral-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                <option value={3}>3 Months</option>
                <option value={6}>6 Months</option>
                <option value={12}>12 Months (1 Year)</option>
                <option value={18}>18 Months</option>
                <option value={24}>24 Months (2 Years)</option>
                <option value={36}>36 Months (3 Years)</option>
              </select>
            </div>
          </div>

          {/* Highlighted Gold Box: CORRECT MONTHLY INTEREST TO PAY IN BANK */}
          <div className="border-2 border-amber-300 bg-gradient-to-r from-amber-50/90 via-amber-50/40 to-amber-100/30 rounded-2xl p-4 sm:p-5 mt-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-1.5 text-amber-800 text-xs font-black uppercase tracking-wider mb-1">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>Correct Monthly Interest to Pay in Bank</span>
                </div>
                <div className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
                  ₹{monthlyInterest.toLocaleString()}
                  <span className="text-sm font-semibold text-neutral-500 ml-1.5">/ month</span>
                </div>
                <div className="text-xs text-neutral-500 mt-1">
                  Exact Calculation: (₹{principalNum.toLocaleString()} × {rateNum}% p.a.) ÷ 12 months
                </div>
              </div>

              <div className="sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-amber-200/60">
                <span className="text-xs font-medium text-neutral-500">Interest Payment Due Date:</span>
                <div className="text-sm sm:text-base font-black text-neutral-900">
                  {interestDueDay}th of every month
                </div>
                <div className="text-xs text-neutral-500 mt-0.5">
                  Total Interest over {loanTenureMonths} months: <strong className="text-neutral-900">₹{totalInterestOverTenure.toLocaleString()}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: Gold Collaterals Details — Add Items One by One (Amber Border Box) */}
        <div className="border-2 border-amber-400 bg-white rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-amber-100">
            <div>
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-amber-600" />
                <h2 className="text-base sm:text-lg font-black text-neutral-900 tracking-tight">
                  Gold Collaterals Details — Add Items One by One
                </h2>
              </div>
              <p className="text-xs text-neutral-500 mt-0.5">
                Appraise each pledged piece with the built-in automatic net gold weight calculator
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 self-start sm:self-auto">
              {totalPieces} Pledged Pieces
            </span>
          </div>

          {/* 5 Summary Metric Cards in a Row */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-3.5 text-center">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                Total Collaterals
              </span>
              <div className="text-lg sm:text-xl font-black text-neutral-900 mt-1">
                {totalPieces} Pieces
              </div>
            </div>

            <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-3.5 text-center">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                Gross Weight
              </span>
              <div className="text-lg sm:text-xl font-black text-neutral-900 mt-1">
                {totalGrossWeight.toFixed(2)}g
              </div>
            </div>

            <div className="bg-rose-50/40 border border-rose-200/80 rounded-2xl p-3.5 text-center">
              <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider block">
                Total Stone Reduced
              </span>
              <div className="text-lg sm:text-xl font-black text-rose-600 mt-1">
                {totalStoneWeight.toFixed(2)}g
              </div>
            </div>

            <div className="bg-emerald-50/40 border-2 border-emerald-400 rounded-2xl p-3.5 text-center">
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                Net Wt (After Stone)
              </span>
              <div className="text-lg sm:text-xl font-black text-emerald-600 mt-1">
                {totalNetWeight.toFixed(2)}g
              </div>
            </div>

            <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-3.5 text-center col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                Loan Start Date
              </span>
              <div className="text-sm sm:text-base font-black text-neutral-900 mt-1 font-mono">
                {loanStartDate}
              </div>
            </div>
          </div>

          <div className="text-xs text-neutral-500 flex items-center justify-between">
            <span>
              Rate: <strong className="text-neutral-800">22K @ ₹{marketGoldRate.toLocaleString()}/g</strong>
            </span>
            <span className="text-[11px] text-neutral-400">
              Total Valuation: <strong className="text-neutral-900">₹{totalValuation.toLocaleString()}</strong>
            </span>
          </div>

          {/* Net Gold Weight Precision Scale Box */}
          <div className="bg-neutral-50/90 border border-neutral-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
                  <Scale className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-neutral-900">
                      Net Gold Weight Precision Scale
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-900">
                      GROSS - STONE = NET
                    </span>
                  </div>
                </div>
              </div>

              {/* Mode Toggle */}
              <div className="flex items-center bg-white p-1 rounded-xl border border-neutral-200 self-start sm:self-auto shadow-2xs">
                <button
                  type="button"
                  onClick={() => setScaleDeductionMode('grams')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                    scaleDeductionMode === 'grams'
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  Exact Grams (g)
                </button>
                <button
                  type="button"
                  onClick={() => setScaleDeductionMode('percentage')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                    scaleDeductionMode === 'percentage'
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  % Percentage (%)
                </button>
              </div>
            </div>

            {/* 3 Step Precision Scale Inputs with Operators */}
            <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5 items-center">
              {/* 1. Gross Weight */}
              <div className="md:col-span-2 space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-neutral-800">1. Gross Weight (Scale) *</label>
                  <span className="text-[10px] text-neutral-400">Scale reading</span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={scaleGrossWeight}
                    onChange={e => setScaleGrossWeight(e.target.value)}
                    className="w-full pr-8 pl-3.5 py-2.5 text-base font-black bg-white border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400">
                    g
                  </span>
                </div>
              </div>

              {/* Minus Operator Circle */}
              <div className="flex justify-center md:col-span-1">
                <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-black text-base shadow-2xs">
                  —
                </div>
              </div>

              {/* 2. Stone / Wax Reduce */}
              <div className="md:col-span-2 space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-rose-700">2. Stone / Wax Reduce *</label>
                  <span className="text-[10px] text-rose-400">Reduce</span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0"
                    value={scaleStoneWeight}
                    onChange={e => setScaleStoneWeight(e.target.value)}
                    className="w-full pr-8 pl-3.5 py-2.5 text-base font-black text-rose-700 bg-rose-50/20 border-2 border-rose-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-rose-400">
                    g
                  </span>
                </div>
              </div>

              {/* Equals Operator Circle */}
              <div className="flex justify-center md:col-span-1">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-black text-base shadow-2xs">
                  =
                </div>
              </div>

              {/* 3. Pure Net Gold */}
              <div className="md:col-span-1 space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-emerald-800">3. Pure Net Gold *</label>
                  <span className="text-[10px] text-emerald-600">Net weight</span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={scalePureNetNum.toFixed(2)}
                    className="w-full pr-7 pl-3 py-2.5 text-base font-black text-emerald-900 bg-emerald-50/40 border-2 border-emerald-400 rounded-xl focus:outline-none"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600">
                    g
                  </span>
                </div>
              </div>
            </div>

            {/* Purity Karat Dropdown */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
              <label className="text-xs font-extrabold text-neutral-800 uppercase tracking-wide">
                Gold Purity Karat:
              </label>
              <select
                value={scalePurity}
                onChange={e => setScalePurity(e.target.value)}
                className="px-3.5 py-2 text-xs font-bold bg-white border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                {PURITY_OPTIONS.map(p => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
              <span className="text-xs text-neutral-400 sm:ml-auto">
                Appraised value: ~₹{(scalePureNetNum * marketGoldRate).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Collateral Items Manifest Section */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-neutral-900">
                  Collateral Items Manifest
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                  {collateralItems.length} Item • {totalPieces} Piece
                </span>
              </div>

              <button
                type="button"
                onClick={handleAddOrnamentRow}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-500 text-neutral-950 transition-colors shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Ornament Item</span>
              </button>
            </div>

            {/* List of Collateral Items */}
            <div className="space-y-2.5">
              {collateralItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-white border border-neutral-200 hover:border-amber-300 rounded-2xl p-3 sm:p-4 shadow-2xs transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    {/* Item Number Badge */}
                    <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-black text-xs shrink-0">
                      #{idx + 1}
                    </div>

                    {/* Ornament Name Input */}
                    <div className="flex-1">
                      <input
                        type="text"
                        placeholder="Enter ornament name (e.g. Gold Bangles, Chain, Ring, Necklace)..."
                        value={item.description}
                        onChange={e => handleUpdateItem(item.id, { description: e.target.value })}
                        className="w-full px-3.5 py-2 text-xs sm:text-sm font-semibold bg-neutral-50/70 border border-neutral-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                      />
                    </div>

                    {/* Piece Counter Controls */}
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      <div className="flex items-center bg-neutral-100 rounded-xl p-1 border border-neutral-200">
                        <button
                          type="button"
                          onClick={() => handleAdjustPiece(item.id, -1)}
                          className="w-7 h-7 rounded-lg bg-white hover:bg-neutral-200 text-neutral-800 flex items-center justify-center font-bold text-xs"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-14 text-center font-black text-xs text-neutral-900">
                          {item.pieceCount || 1} Pc
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdjustPiece(item.id, 1)}
                          className="w-7 h-7 rounded-lg bg-amber-400 hover:bg-amber-500 text-neutral-950 flex items-center justify-center font-bold text-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <DeleteActionButton
                        onClick={() => handleDeleteItem(item.id)}
                        title="Delete ornament item"
                      />
                    </div>
                  </div>

                  {/* Weights Breakdown Row for this Item */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-neutral-100 text-xs">
                    <div>
                      <span className="text-[10px] font-bold text-neutral-400 uppercase">Gross Weight (g)</span>
                      <input
                        type="number"
                        step="0.01"
                        value={item.grossWeightGrams || ''}
                        onChange={e =>
                          handleUpdateItem(item.id, { grossWeightGrams: parseFloat(e.target.value) || 0 })
                        }
                        placeholder="0.00"
                        className="w-full mt-0.5 px-2.5 py-1 text-xs font-bold bg-neutral-50 border border-neutral-200 rounded-lg"
                      />
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-rose-500 uppercase">Stone Reduce (g)</span>
                      <input
                        type="number"
                        step="0.01"
                        value={item.stoneWeightGrams || ''}
                        onChange={e =>
                          handleUpdateItem(item.id, { stoneWeightGrams: parseFloat(e.target.value) || 0 })
                        }
                        placeholder="0.00"
                        className="w-full mt-0.5 px-2.5 py-1 text-xs font-bold text-rose-700 bg-rose-50/30 border border-rose-200 rounded-lg"
                      />
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-emerald-700 uppercase">Net Gold (g)</span>
                      <div className="mt-1 font-black text-sm text-emerald-700">
                        {item.netWeightGrams.toFixed(2)} g
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-neutral-400 uppercase">Purity & Valuation</span>
                      <div className="mt-1 text-xs font-bold text-neutral-900">
                        {item.purityKarat} • ₹{item.valuationAmount.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SECTION 4: Operating Bank Account */}
        <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-neutral-800 uppercase tracking-wide">
              Operating Bank Account
            </label>
            <select
              value={operatingAccountId}
              onChange={e => setOperatingAccountId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-semibold bg-neutral-50/60 border border-neutral-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.accountName} ({formatCurrency(acc.currentBalance, '₹')})
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-neutral-700 font-medium cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={autoReflectDisbursal}
              onChange={e => setAutoReflectDisbursal(e.target.checked)}
              className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-neutral-300"
            />
            <span>Automatically reflect disbursal in banking ledger</span>
          </label>
        </div>

        {/* Sticky Bottom Action Bar matching Screenshot */}
        <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-neutral-200/90 py-3.5 px-4 sm:px-8 z-40 shadow-xl">
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-neutral-600">
              <span className="font-bold text-neutral-900">{totalPieces} pieces</span>
              <span>•</span>
              <span>
                Gross: <strong className="text-neutral-900">{totalGrossWeight.toFixed(2)}g</strong>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5 font-bold">
                Pure Net:
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-black">
                  {totalNetWeight.toFixed(2)}g
                </span>
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-xs font-bold text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-xl transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 bg-amber-400 hover:bg-amber-500 text-neutral-950 font-black text-xs sm:text-sm rounded-2xl shadow-md transition-all active:scale-95 flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>Save & Record Gold Loan</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
