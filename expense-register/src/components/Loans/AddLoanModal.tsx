import React, { useState } from 'react';
import {
  Coins,
  Car,
  UserCheck,
  Plus,
  Trash2,
  Calculator,
  ShieldCheck,
  Gem,
  Scale,
  Sparkles,
  Info,
  Check,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  LoanType,
  GoldCollateralItem,
  GoldSchemeType,
  GOLD_SCHEMES,
} from '../../types/finance';
import { calculateMonthlyEmi, formatRupee } from '../../utils/formatters';
import { RightDrawerModal } from '../Common/RightDrawerModal';
import { CustomDropdown } from '../Common/CustomDropdown';

export const AddLoanModal: React.FC = () => {
  const { isAddLoanModalOpen, setIsAddLoanModalOpen, addLoan, accounts } = useFinance();

  const [type, setType] = useState<LoanType>('gold');
  const [bankName, setBankName] = useState('');
  const [loanAccountNumber, setLoanAccountNumber] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [interestRate, setInterestRate] = useState('8.5'); // Default to KGL rate
  const [openingDate, setOpeningDate] = useState(new Date().toISOString().split('T')[0]);
  const [tenureMonths, setTenureMonths] = useState('12');
  const [linkedAccountId, setLinkedAccountId] = useState(accounts[0]?.id || '');

  // Gold Loan Scheme state
  const [schemeType, setSchemeType] = useState<GoldSchemeType>('KGL');
  const [schemeName, setSchemeName] = useState('KGL (Krishi Gold Loan)');
  const [interestFrequency, setInterestFrequency] = useState<'monthly' | 'quarterly' | 'at_maturity'>('quarterly');
  const [nextInterestDueDate, setNextInterestDueDate] = useState('');

  // Step 1: Gold Collateral Packet Weights
  const [totalGrossWeight, setTotalGrossWeight] = useState<string>('72.5');
  const [totalWastage, setTotalWastage] = useState<string>('4.5');
  const [goldPurity, setGoldPurity] = useState<string>('22K (916)');
  const [marketRatePerGram, setMarketRatePerGram] = useState<string>('6850');

  // Step 2: Gold Items List (Item name & piece count, e.g. Ring 2 pc, Ear ring 2 pc)
  const [goldItems, setGoldItems] = useState<{ itemName: string; pieces: number }[]>([
    { itemName: 'Ring', pieces: 2 },
    { itemName: 'Ear ring', pieces: 2 },
    { itemName: 'Chain', pieces: 1 },
    { itemName: 'Bangle', pieces: 2 },
  ]);

  const [newItemName, setNewItemName] = useState('');
  const [newItemPieces, setNewItemPieces] = useState<number>(2);

  // Car specific
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [emiAmount, setEmiAmount] = useState('');
  const [emiDueDateDay, setEmiDueDateDay] = useState('5');

  // Personal specific
  const [lenderType, setLenderType] = useState<'bank' | 'nbfc' | 'peer'>('bank');
  const [processingFees, setProcessingFees] = useState('0');

  if (!isAddLoanModalOpen) return null;

  const principal = parseFloat(loanAmount) || 0;
  const rate = parseFloat(interestRate) || 0;
  const tenure = parseInt(tenureMonths) || 12;

  // Gold Weights Calculation
  const grossNum = Math.max(0, parseFloat(totalGrossWeight) || 0);
  const wastageNum = Math.max(0, parseFloat(totalWastage) || 0);
  const calculatedNetWeight = Math.max(0, Number((grossNum - wastageNum).toFixed(3)));
  const ratePerGramNum = parseFloat(marketRatePerGram) || 6850;
  const calculatedCollateralValuation = Math.round(calculatedNetWeight * ratePerGramNum);
  const totalPiecesCount = goldItems.reduce((acc, item) => acc + (item.pieces || 0), 0);

  const ltvRatio =
    calculatedCollateralValuation > 0
      ? ((principal / calculatedCollateralValuation) * 100).toFixed(1)
      : '0';

  // EMI calculation for Car / Personal
  const calculatedEmi = calculateMonthlyEmi(principal, rate, tenure);
  const totalRepayable = calculatedEmi * tenure;
  const totalInterest = Math.max(0, totalRepayable - principal);

  // Handle Scheme Change with Rate of Interest auto-switch
  const handleSchemeSelect = (code: GoldSchemeType) => {
    setSchemeType(code);
    const config = GOLD_SCHEMES[code];
    if (config) {
      setSchemeName(config.name);
      setInterestRate(config.defaultInterestRate.toString());
    }
  };

  // Add Item to Step 2
  const handleAddItem = (nameToAdd?: string, pcsToAdd?: number) => {
    const targetName = (nameToAdd || newItemName).trim();
    const targetPcs = pcsToAdd || newItemPieces || 1;
    if (!targetName) return;

    // Check if item already exists; if so, increase pieces
    const existingIndex = goldItems.findIndex(
      (item) => item.itemName.toLowerCase() === targetName.toLowerCase()
    );

    if (existingIndex >= 0) {
      setGoldItems((prev) => {
        const copy = [...prev];
        copy[existingIndex].pieces += targetPcs;
        return copy;
      });
    } else {
      setGoldItems((prev) => [...prev, { itemName: targetName, pieces: targetPcs }]);
    }

    setNewItemName('');
    setNewItemPieces(2);
  };

  const handleUpdateItemPieces = (index: number, delta: number) => {
    setGoldItems((prev) => {
      const copy = [...prev];
      const newCount = copy[index].pieces + delta;
      if (newCount <= 0) {
        return copy.filter((_, idx) => idx !== index);
      }
      copy[index].pieces = newCount;
      return copy;
    });
  };

  const handleRemoveItem = (index: number) => {
    setGoldItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isNaN(principal) || principal <= 0) return;

    if (type === 'gold') {
      const formattedGoldItems: GoldCollateralItem[] = goldItems.map((item, idx) => ({
        id: `gold_item_${Date.now()}_${idx}`,
        itemNumber: idx + 1,
        itemName: item.itemName,
        pieces: item.pieces,
        description: `${item.itemName} ${item.pieces} pc`,
        purity: goldPurity,
        pledgeDate: openingDate,
        // Pro-rata valuation estimate per item for reporting
        valuation:
          totalPiecesCount > 0
            ? Math.round((calculatedCollateralValuation * item.pieces) / totalPiecesCount)
            : 0,
      }));

      addLoan({
        type: 'gold',
        bankName: bankName.trim() || 'Gold Loan Bank',
        loanAccountNumber: loanAccountNumber.trim() || `GL-${Date.now().toString().slice(-6)}`,
        customerId: customerId.trim(),
        loanAmount: principal,
        interestRate: rate,
        openingDate,
        tenureMonths: tenure,
        status: 'active',
        schemeType,
        schemeName,
        totalGrossWeightGrams: grossNum,
        totalWastageGrams: wastageNum,
        totalNetWeightGrams: calculatedNetWeight,
        goldPurity,
        goldMarketRatePerGram: ratePerGramNum,
        interestFrequency,
        nextInterestDueDate: nextInterestDueDate || openingDate,
        linkedAccountId,
        goldItems: formattedGoldItems,
      });
    } else if (type === 'car') {
      const emi = parseFloat(emiAmount) || calculatedEmi;
      addLoan({
        type: 'car',
        bankName: bankName.trim() || 'Auto Finance',
        loanAccountNumber: loanAccountNumber.trim() || `CAR-${Date.now().toString().slice(-6)}`,
        customerId: customerId.trim(),
        vehicleNumber: vehicleNumber.trim() || 'MH-02-CB-4090',
        loanAmount: principal,
        interestRate: rate,
        openingDate,
        tenureMonths: tenure,
        status: 'active',
        emiAmount: emi,
        emiDueDateDay: parseInt(emiDueDateDay) || 5,
        linkedAccountId,
      });
    } else {
      addLoan({
        type: 'personal',
        bankName: bankName.trim() || 'Personal Loan Provider',
        loanAccountNumber: loanAccountNumber.trim() || `PL-${Date.now().toString().slice(-6)}`,
        customerId: customerId.trim(),
        lenderType,
        loanAmount: principal,
        interestRate: rate,
        openingDate,
        tenureMonths: tenure,
        status: 'active',
        processingFees: parseFloat(processingFees) || 0,
        linkedAccountId,
      });
    }

    setIsAddLoanModalOpen(false);
  };

  // Fixed Sidebar for Loan Analytics & Collateral Valuation
  const sidebarContent = (
    <div className="space-y-4">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6b655e] block mb-2">
          {type === 'gold' ? 'Collateral & Weight Summary' : 'Loan Amortization Estimate'}
        </span>

        {type === 'gold' ? (
          <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-3 text-xs">
            {/* Scheme Indicator */}
            <div className="flex items-center justify-between pb-2 border-b border-[#ebe4d8]">
              <span className="text-[#6b655e]">Scheme Name</span>
              <span className="font-bold text-[#1e1e24]">{schemeType}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-[#6b655e]">Applicable Rate</span>
              <span className="font-black tabular-nums text-[#482a82]">{rate}% p.a.</span>
            </div>

            <div className="flex justify-between">
              <span className="text-[#6b655e]">Total Gross Wt</span>
              <span className="font-bold tabular-nums text-[#1e1e24]">{grossNum} g</span>
            </div>

            <div className="flex justify-between">
              <span className="text-[#6b655e]">Wastage / Stone</span>
              <span className="font-bold tabular-nums text-[#9b2c43]">-{wastageNum} g</span>
            </div>

            <div className="flex justify-between pt-1 border-t border-[#ebe4d8]/80">
              <span className="font-bold text-[#1e1e24]">Total Net Weight</span>
              <span className="font-black tabular-nums text-[#1d5235] text-sm">{calculatedNetWeight} g</span>
            </div>

            <div className="flex justify-between">
              <span className="text-[#6b655e]">Total Pledged Pieces</span>
              <span className="font-bold tabular-nums text-[#1e1e24]">
                {totalPiecesCount} pcs ({goldItems.length} items)
              </span>
            </div>

            <div className="flex justify-between pt-1 border-t border-[#ebe4d8]/80">
              <span className="text-[#6b655e]">Collateral Valuation</span>
              <span className="font-bold tabular-nums text-[#1e1e24]">
                {formatRupee(calculatedCollateralValuation)}
              </span>
            </div>

            <div className="flex justify-between pt-2 border-t border-[#ebe4d8] text-sm">
              <span className="font-bold text-[#1e1e24]">LTV Ratio</span>
              <span
                className={`font-black tabular-nums ${
                  parseFloat(ltvRatio) > 75 ? 'text-[#9b2c43]' : 'text-[#1d5235]'
                }`}
              >
                {ltvRatio}% {parseFloat(ltvRatio) <= 75 ? '(Safe)' : '(High Risk)'}
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#6b655e]">Sanctioned Principal</span>
              <span className="font-bold tabular-nums text-[#1e1e24]">{formatRupee(principal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6b655e]">Monthly EMI</span>
              <span className="font-bold tabular-nums text-[#482a82]">{formatRupee(calculatedEmi)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6b655e]">Total Interest Over Tenure</span>
              <span className="font-bold tabular-nums text-[#9b2c43]">{formatRupee(totalInterest)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#ebe4d8] text-sm">
              <span className="font-bold text-[#1e1e24]">Total Repayable</span>
              <span className="font-black tabular-nums text-[#1e1e24]">{formatRupee(totalRepayable)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="bg-[#fbf3e1] p-4 rounded-[20px] border border-[#f0e0be] space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#5e481b]">
          <ShieldCheck className="w-4 h-4 text-[#1d5235] shrink-0" />
          <span>Priority Alignment</span>
        </div>
        <p className="text-[11px] text-[#7c6131] leading-relaxed">
          {type === 'gold'
            ? 'Gold loans are prioritized by collateral security to safeguard physical gold pledged in vault.'
            : 'Track vehicle and personal loans with amortization schedules and alert reminders.'}
        </p>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isAddLoanModalOpen}
      onClose={() => setIsAddLoanModalOpen(false)}
      title="Create Loan Account"
      subtitle="Track gold collateral loans, vehicle EMI finance or personal credit"
      icon={<Coins className="w-4 h-4" />}
      sidebar={sidebarContent}
      defaultWidth="wide"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Loan Type Tabs */}
        <div>
          <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1.5">
            Loan Category
          </label>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 p-1.5 bg-white rounded-2xl sm:rounded-full text-[11px] sm:text-xs font-bold border border-[#ebe4d8]">
            <button
              type="button"
              onClick={() => setType('gold')}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 rounded-xl sm:rounded-full transition-colors ${
                type === 'gold'
                  ? 'bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] font-black'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              <Coins className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Gold Loan</span>
            </button>
            <button
              type="button"
              onClick={() => setType('car')}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 rounded-xl sm:rounded-full transition-colors ${
                type === 'car'
                  ? 'bg-[#eef5fc] border border-[#d0e2f4] text-[#1d4870] font-black'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              <Car className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Car / Vehicle</span>
            </button>
            <button
              type="button"
              onClick={() => setType('personal')}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 rounded-xl sm:rounded-full transition-colors ${
                type === 'personal'
                  ? 'bg-[#f2edfc] border border-[#ddd3f5] text-[#482a82] font-black'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Personal Loan</span>
            </button>
          </div>
        </div>

        {/* GOLD SCHEME SELECTOR (KGL, Agri, Retail, General) - Changes Rate of Interest */}
        {type === 'gold' && (
          <div className="bg-white p-4 rounded-[22px] border border-[#ebe4d8] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold text-[#1e1e24]">
                  Select Gold Scheme Name
                </label>
                <span className="text-[10px] text-[#6b655e]">
                  Rate of interest automatically differs based on the selected scheme
                </span>
              </div>
              <span className="text-[11px] font-black px-3 py-1 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] whitespace-nowrap">
                {schemeType} Scheme · {interestRate}% p.a.
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(GOLD_SCHEMES) as GoldSchemeType[])
                .filter((key) => key !== 'Other')
                .map((code) => {
                  const cfg = GOLD_SCHEMES[code];
                  const isSelected = schemeType === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleSchemeSelect(code)}
                      className={`p-3 rounded-[18px] border text-left transition-colors ${
                        isSelected
                          ? 'border-[#111115] bg-[#fbf3e1]/60 ring-1 ring-[#111115]/15'
                          : 'border-[#ebe4d8] bg-[#fdfbf8] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-black text-xs text-[#1e1e24]">{code}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#1d5235]" />}
                      </div>
                      <div className="text-[11px] font-bold tabular-nums text-[#482a82]">
                        {cfg.defaultInterestRate}% p.a.
                      </div>
                      <div className="text-[9px] text-[#6b655e] truncate mt-0.5" title={cfg.name}>
                        {cfg.name}
                      </div>
                    </button>
                  );
                })}
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[#6b655e] bg-[#fdfbf8] p-2.5 rounded-2xl border border-[#ebe4d8]">
              <Info className="w-3.5 h-3.5 text-[#6b5122] shrink-0" />
              <span>
                {GOLD_SCHEMES[schemeType]?.description || 'Custom scheme'}. You can fine-tune the rate below if needed.
              </span>
            </div>
          </div>
        )}

        {/* Basic Loan Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
              Bank / Lender Name *
            </label>
            <input
              type="text"
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g. SBI, Muthoot, HDFC Bank, Indian Bank"
              className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold text-[#1e1e24]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
              Loan Account Number *
            </label>
            <input
              type="text"
              required
              value={loanAccountNumber}
              onChange={(e) => setLoanAccountNumber(e.target.value)}
              placeholder="e.g. GL-889421"
              className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold text-[#1e1e24]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
              Sanctioned Amount (₹) *
            </label>
            <input
              type="number"
              step="any"
              required
              value={loanAmount}
              onChange={(e) => setLoanAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-base font-black tabular-nums text-[#1e1e24]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider">
                Interest Rate (%) *
              </label>
              {type === 'gold' && (
                <span className="text-[10px] font-bold text-[#1d5235]">
                  via {schemeType}
                </span>
              )}
            </div>
            <input
              type="number"
              step="0.05"
              required
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
              placeholder="e.g. 8.5"
              className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold tabular-nums text-[#1e1e24]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
              Tenure (Months)
            </label>
            <input
              type="number"
              value={tenureMonths}
              onChange={(e) => setTenureMonths(e.target.value)}
              placeholder="12"
              className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold tabular-nums text-[#1e1e24]"
            />
          </div>
        </div>

        {/* GOLD COLLATERAL: 2-STEP WORKFLOW */}
        {type === 'gold' && (
          <div className="space-y-4 pt-1">
            {/* STEP 1: Total Gross Weight, Wastage & Net Weight */}
            <div className="bg-white p-4 rounded-[22px] border border-[#ebe4d8] shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#ebe4d8]">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] flex items-center justify-center text-xs font-black">
                    1
                  </div>
                  <div>
                    <span className="text-xs font-bold text-[#1e1e24] block">
                      Packet Weight Specification
                    </span>
                    <span className="text-[10px] text-[#6b655e]">
                      Fill total gross weight, wastage (stones/wax), and auto-calculate net pure gold weight
                    </span>
                  </div>
                </div>
                <Scale className="w-4 h-4 text-[#6b655e]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#fdfbf8] p-3 rounded-[18px] border border-[#ebe4d8]">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6b655e] mb-1">
                    Total Gross Weight (grams) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={totalGrossWeight}
                    onChange={(e) => setTotalGrossWeight(e.target.value)}
                    placeholder="e.g. 72.50"
                    className="w-full px-3 py-1.5 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-sm font-black tabular-nums text-[#1e1e24]"
                  />
                  <span className="text-[9px] text-[#6b655e] mt-1 block">Full packet weight</span>
                </div>

                <div className="bg-[#fdfbf8] p-3 rounded-[18px] border border-[#ebe4d8]">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6b655e] mb-1">
                    Wastage / Stone Deduction (g)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={totalWastage}
                    onChange={(e) => setTotalWastage(e.target.value)}
                    placeholder="e.g. 4.50"
                    className="w-full px-3 py-1.5 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-sm font-black tabular-nums text-[#9b2c43]"
                  />
                  <span className="text-[9px] text-[#6b655e] mt-1 block">Enamel, stone, wax weight</span>
                </div>

                <div className="bg-[#e9f7ee] p-3 rounded-[18px] border border-[#bee2cc]">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#1d5235] mb-1">
                    Net Pure Gold Weight (grams)
                  </label>
                  <div className="text-xl font-black tabular-nums text-[#122b1d] py-1">
                    {calculatedNetWeight} <span className="text-xs font-semibold">grams</span>
                  </div>
                  <span className="text-[9px] text-[#286342] block">
                    Gross ({grossNum}g) - Wastage ({wastageNum}g)
                  </span>
                </div>
              </div>

              {/* Collateral valuation details */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-xs">
                <div>
                  <label className="block text-[10px] text-[#6b655e] font-bold">Purity</label>
                  <CustomDropdown
                    value={goldPurity}
                    onChange={(val) => setGoldPurity(val)}
                    options={[
                      { value: '22K (916)', label: '22K (916)', badge: '91.6% Pure' },
                      { value: '24K (999)', label: '24K (999)', badge: '99.9% Pure' },
                      { value: '18K (750)', label: '18K (750)', badge: '75.0% Pure' },
                    ]}
                    placeholder="Select purity..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#6b655e] font-bold">
                    Market Rate / Gram (₹)
                  </label>
                  <input
                    type="number"
                    value={marketRatePerGram}
                    onChange={(e) => setMarketRatePerGram(e.target.value)}
                    className="w-full p-2 bg-[#fdfbf8] rounded-xl text-xs font-bold tabular-nums border border-[#ebe4d8] focus:border-[#111115] focus:outline-none"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[10px] text-[#6b655e] font-bold">
                    Est. Market Valuation
                  </label>
                  <div className="p-2 bg-[#fbf3e1] border border-[#f0e0be] rounded-xl text-xs font-black tabular-nums text-[#5e481b]">
                    {formatRupee(calculatedCollateralValuation)}
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 2: Add Only the Items of Gold (Ex: Ring 2 pc, Ear ring 2 pc) */}
            <div className="bg-white p-4 rounded-[22px] border border-[#ebe4d8] shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#ebe4d8]">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] flex items-center justify-center text-xs font-black">
                    2
                  </div>
                  <div>
                    <span className="text-xs font-bold text-[#1e1e24] block">
                      Gold Jewellery Items Pledged
                    </span>
                    <span className="text-[10px] text-[#6b655e]">
                      Add the specific items of gold with piece count (e.g. Ring 2 pc, Ear ring 2 pc)
                    </span>
                  </div>
                </div>
                <span className="text-xs font-black px-3 py-1 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b]">
                  {totalPiecesCount} Pieces Total
                </span>
              </div>

              {/* Quick Preset Buttons */}
              <div>
                <span className="text-[10px] font-bold text-[#6b655e] uppercase tracking-wider block mb-1.5">
                  Quick Add Item Presets
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { name: 'Ring', pcs: 2 },
                    { name: 'Ear ring', pcs: 2 },
                    { name: 'Chain', pcs: 1 },
                    { name: 'Bangle', pcs: 2 },
                    { name: 'Necklace', pcs: 1 },
                    { name: 'Coin', pcs: 1 },
                    { name: 'Bracelet', pcs: 1 },
                    { name: 'Pendant', pcs: 1 },
                  ].map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handleAddItem(preset.name, preset.pcs)}
                      className="px-3 py-1 bg-[#fdfbf8] hover:bg-[#fbf3e1] text-[#1e1e24] rounded-full text-xs font-bold transition-colors border border-[#ebe4d8] flex items-center gap-1 shadow-2xs"
                    >
                      <Plus className="w-3 h-3 text-[#6b5122]" />
                      <span>
                        {preset.name} ({preset.pcs} pc)
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Add Row */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Item name (e.g. Ring, Ear ring, Anklet)"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-full text-xs font-bold text-[#1e1e24]"
                />
                <div className="flex items-center gap-1 bg-[#fdfbf8] border border-[#ebe4d8] rounded-full px-3 py-1">
                  <span className="text-[10px] text-[#6b655e] font-bold">Qty:</span>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={newItemPieces}
                    onChange={(e) => setNewItemPieces(parseInt(e.target.value) || 1)}
                    className="w-10 bg-transparent text-xs font-black tabular-nums text-center focus:outline-none"
                  />
                  <span className="text-[10px] text-[#6b655e]">pc</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddItem()}
                  className="px-4 py-1.5 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold transition-colors shadow-2xs"
                >
                  + Add
                </button>
              </div>

              {/* Added Items List */}
              <div className="space-y-1.5 pt-1">
                {goldItems.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2.5 bg-[#fdfbf8] border border-[#ebe4d8] rounded-[18px]"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] flex items-center justify-center font-black text-xs">
                        #{index + 1}
                      </div>
                      <div>
                        <span className="font-black text-xs text-[#1e1e24] block">
                          {item.itemName}
                        </span>
                        <span className="text-[11px] text-[#6b655e] font-medium">
                          {item.itemName} {item.pieces} pc
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center bg-white border border-[#ebe4d8] rounded-full px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateItemPieces(index, -1)}
                          className="w-5 h-5 flex items-center justify-center text-[#6b655e] hover:text-[#1e1e24] font-black text-sm"
                        >
                          -
                        </button>
                        <span className="px-2 font-black tabular-nums text-xs text-[#1e1e24]">
                          {item.pieces} pc
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateItemPieces(index, 1)}
                          className="w-5 h-5 flex items-center justify-center text-[#6b655e] hover:text-[#1e1e24] font-black text-sm"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="w-7 h-7 flex items-center justify-center rounded-full bg-[#fdecef] hover:bg-[#f9d8de] border border-[#f6cad3] text-[#9b2c43] transition-colors"
                        title="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {goldItems.length === 0 && (
                  <div className="text-center py-4 text-xs text-[#6b655e] bg-[#fdfbf8] rounded-[18px] border border-dashed border-[#ebe4d8]">
                    No items added yet. Click preset buttons above (e.g. Ring 2 pc, Ear ring 2 pc).
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Car loan specific */}
        {type === 'car' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
                Vehicle Registration Number
              </label>
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="e.g. MH-02-CB-4090"
                className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold text-[#1e1e24]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
                EMI Monthly Due Date (Day of Month)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={emiDueDateDay}
                onChange={(e) => setEmiDueDateDay(e.target.value)}
                placeholder="5"
                className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold tabular-nums"
              />
            </div>
          </div>
        )}

        {/* Linked Repayment Account & Start Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
              Repayment Bank Account
            </label>
            <CustomDropdown
              value={linkedAccountId}
              onChange={(val) => setLinkedAccountId(val)}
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
              Disbursement Date
            </label>
            <input
              type="date"
              required
              value={openingDate}
              onChange={(e) => setOpeningDate(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#ebe4d8]">
          <button
            type="button"
            onClick={() => setIsAddLoanModalOpen(false)}
            className="px-4 py-2 text-xs font-bold text-[#6b655e] bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 text-xs font-bold text-white bg-[#111115] hover:bg-black rounded-full shadow-xs transition-colors"
          >
            Save Loan Account
          </button>
        </div>
      </form>
    </RightDrawerModal>
  );
};
