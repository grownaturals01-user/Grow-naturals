import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useFeedback } from '../../context/FeedbackContext';
import { formatCurrency } from '../../utils/calculations';
import { DeleteActionButton } from '../common/ActionIconButtons';
import {
  GoldLoan,
  GoldCollateralItem,
  CarLoan,
  PersonalLoan,
} from '../../types/finance';
import {
  Coins,
  Car,
  User,
  Plus,
  Edit2,
  Trash2,
  Shield,
  Calendar,
  Building2,
  Percent,
  Weight,
  Sparkles,
  ArrowRight,
  X,
  AlertCircle,
  CheckCircle2,
  Receipt,
  LayoutDashboard,
  CalendarDays,
  Landmark
} from 'lucide-react';
import { LoanSubTab } from '../../types/finance';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';


export const LoanManagementView: React.FC = () => {
  const {
    goldLoans,
    carLoans,
    personalLoans,
    accounts,
    totalLoanOutstanding,
    totalGoldWeightGrams,
    addGoldLoan,
    updateGoldLoan,
    deleteGoldLoan,
    addGoldCollateralItem,
    updateGoldCollateralItem,
    deleteGoldCollateralItem,
    addCarLoan,
    updateCarLoan,
    deleteCarLoan,
    addPersonalLoan,
    updatePersonalLoan,
    deletePersonalLoan,
    addTransaction,
    activeLoanTab,
    setActiveLoanTab,
  } = useFinance();
  const { confirmAction, showToast } = useFeedback();

  const loanSubTab: LoanSubTab = activeLoanTab || 'all';
  const setLoanSubTab = (tab: LoanSubTab) => setActiveLoanTab(tab);

  // Gold Loan Modals
  const [isAddGoldLoanOpen, setIsAddGoldLoanOpen] = useState(false);
  const [selectedGoldLoanForItems, setSelectedGoldLoanForItems] = useState<GoldLoan | null>(null);
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);

  // Quick Payment Modal (Interest vs Principal)
  const [paymentModalData, setPaymentModalData] = useState<{
    isOpen: boolean;
    loanType: 'gold_interest' | 'gold_principal' | 'car_emi';
    loanId: string;
    loanTitle: string;
    suggestedAmount: number;
  }>({
    isOpen: false,
    loanType: 'gold_interest',
    loanId: '',
    loanTitle: '',
    suggestedAmount: 0,
  });

  const [payAmount, setPayAmount] = useState('');
  const [payAccountId, setPayAccountId] = useState(accounts[0]?.id || '');
  const [payNotes, setPayNotes] = useState('');

  // Car Loan Modal
  const [isAddCarLoanOpen, setIsAddCarLoanOpen] = useState(false);

  // Personal Loan Modal
  const [isAddPersonalLoanOpen, setIsAddPersonalLoanOpen] = useState(false);

  // Collateral Item Form
  const [itemForm, setItemForm] = useState({
    description: '',
    grossWeightGrams: '',
    netWeightGrams: '',
    stoneWeightGrams: '0',
    purityKarat: '22K (916)',
    valuationAmount: '',
    pledgeDate: new Date().toISOString().split('T')[0],
  });

  // Gold Loan Form
  const [goldForm, setGoldForm] = useState({
    bankName: 'Muthoot Finance',
    customerId: 'CUST-1002',
    loanAccountNumber: 'GL-2026-001',
    schemeName: 'Super Gold Bullet Scheme',
    loanAmount: '300000',
    interestRate: '12',
    openingDate: new Date().toISOString().split('T')[0],
    tenureMonths: '12',
    interestFrequency: 'Monthly' as const,
    nextInterestDueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0],
    notes: '',
  });

  // Car Loan Form
  const [carForm, setCarForm] = useState({
    bankOrFinancier: 'HDFC Auto Finance',
    loanAccountNumber: 'AUTO-2026-01',
    vehicleNumber: 'KA 01 MJ 8892',
    vehicleModel: 'Toyota Innova Crysta',
    loanAmount: '600000',
    interestRate: '9.5',
    startDate: new Date().toISOString().split('T')[0],
    tenureMonths: '48',
    emiAmount: '18500',
    emiDueDay: '5',
    nextDueDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    outstandingBalance: '420000',
    notes: '',
  });

  // Personal Loan Form
  const [plForm, setPlForm] = useState({
    lenderName: 'ICICI Bank',
    loanAccountNumber: 'PL-2026-99',
    loanAmount: '200000',
    interestRate: '11.5',
    startDate: new Date().toISOString().split('T')[0],
    tenureMonths: '24',
    emiAmount: '9370',
    emiDueDay: '15',
    nextDueDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    outstandingBalance: '130000',
    processingFeePaid: '3500',
    notes: '',
  });

  // Handle Gold Loan Submit
  const handleGoldSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lAmount = parseFloat(goldForm.loanAmount);
    const rate = parseFloat(goldForm.interestRate);
    const tenure = parseInt(goldForm.tenureMonths, 10);
    if (isNaN(lAmount) || isNaN(rate)) return;

    addGoldLoan({
      bankName: goldForm.bankName.trim(),
      customerId: goldForm.customerId.trim(),
      loanAccountNumber: goldForm.loanAccountNumber.trim(),
      schemeName: goldForm.schemeName.trim(),
      loanAmount: lAmount,
      interestRate: rate,
      openingDate: goldForm.openingDate,
      tenureMonths: tenure || 12,
      interestFrequency: goldForm.interestFrequency,
      nextInterestDueDate: goldForm.nextInterestDueDate,
      status: 'Active',
      collateralItems: [],
      interestPaidTotal: 0,
      principalPaidTotal: 0,
      outstandingPrincipal: lAmount,
      notes: goldForm.notes.trim(),
    });
    setIsAddGoldLoanOpen(false);
  };

  // Handle Car Loan Submit
  const handleCarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lAmount = parseFloat(carForm.loanAmount);
    const rate = parseFloat(carForm.interestRate);
    const emi = parseFloat(carForm.emiAmount);
    const outBal = parseFloat(carForm.outstandingBalance);
    if (isNaN(lAmount) || isNaN(emi)) return;

    addCarLoan({
      bankOrFinancier: carForm.bankOrFinancier.trim(),
      loanAccountNumber: carForm.loanAccountNumber.trim(),
      vehicleNumber: carForm.vehicleNumber.trim(),
      vehicleModel: carForm.vehicleModel.trim(),
      loanAmount: lAmount,
      interestRate: rate || 9.5,
      startDate: carForm.startDate,
      tenureMonths: parseInt(carForm.tenureMonths, 10) || 48,
      emiAmount: emi,
      emiDueDay: parseInt(carForm.emiDueDay, 10) || 5,
      nextDueDate: carForm.nextDueDate,
      outstandingBalance: outBal || lAmount,
      status: 'Active',
      totalEmisPaid: 0,
      notes: carForm.notes.trim(),
    });
    setIsAddCarLoanOpen(false);
  };

  // Handle Personal Loan Submit
  const handlePlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lAmount = parseFloat(plForm.loanAmount);
    const emi = parseFloat(plForm.emiAmount);
    const outBal = parseFloat(plForm.outstandingBalance);
    if (isNaN(lAmount) || isNaN(emi)) return;

    addPersonalLoan({
      lenderName: plForm.lenderName.trim(),
      loanAccountNumber: plForm.loanAccountNumber.trim(),
      loanAmount: lAmount,
      interestRate: parseFloat(plForm.interestRate) || 12,
      startDate: plForm.startDate,
      tenureMonths: parseInt(plForm.tenureMonths, 10) || 24,
      emiAmount: emi,
      emiDueDay: parseInt(plForm.emiDueDay, 10) || 15,
      nextDueDate: plForm.nextDueDate,
      outstandingBalance: outBal || lAmount,
      processingFeePaid: parseFloat(plForm.processingFeePaid) || 0,
      status: 'Active',
      notes: plForm.notes.trim(),
    });
    setIsAddPersonalLoanOpen(false);
  };

  // Handle Add Gold Collateral Item
  const handleAddItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoldLoanForItems) return;
    const gross = parseFloat(itemForm.grossWeightGrams);
    const net = parseFloat(itemForm.netWeightGrams);
    const stone = parseFloat(itemForm.stoneWeightGrams) || 0;
    const val = parseFloat(itemForm.valuationAmount) || 0;

    addGoldCollateralItem(selectedGoldLoanForItems.id, {
      description: itemForm.description.trim(),
      grossWeightGrams: gross || 0,
      netWeightGrams: net || gross || 0,
      stoneWeightGrams: stone,
      purityKarat: itemForm.purityKarat,
      valuationAmount: val,
      pledgeDate: itemForm.pledgeDate,
    });

    setItemForm({
      description: '',
      grossWeightGrams: '',
      netWeightGrams: '',
      stoneWeightGrams: '0',
      purityKarat: '22K (916)',
      valuationAmount: '',
      pledgeDate: new Date().toISOString().split('T')[0],
    });
    setIsAddItemModalOpen(false);
  };

  // Execute Quick Payment with Accounting Rules
  const handleExecutePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(payAmount);
    if (isNaN(amt) || amt <= 0) return;

    const acc = accounts.find(a => a.id === payAccountId);

    if (paymentModalData.loanType === 'gold_interest') {
      // Gold loan interest is an EXPENSE
      addTransaction({
        date: new Date().toISOString().split('T')[0],
        type: 'Gold Loan Interest',
        amount: amt,
        mainCategory: 'Finance',
        subCategory: 'Gold Loan Interest',
        fromAccountId: payAccountId,
        fromAccountName: acc?.accountName,
        description: `Gold loan interest payment (${paymentModalData.loanTitle})`,
        referenceId: paymentModalData.loanId,
      });
    } else if (paymentModalData.loanType === 'gold_principal') {
      // Gold loan principal is NOT an expense, reduces liability
      addTransaction({
        date: new Date().toISOString().split('T')[0],
        type: 'Gold Loan Principal',
        amount: amt,
        mainCategory: 'Loan Principal Repayment',
        subCategory: 'Gold Loan Principal',
        fromAccountId: payAccountId,
        fromAccountName: acc?.accountName,
        description: `Gold loan principal reduction (${paymentModalData.loanTitle})`,
        referenceId: paymentModalData.loanId,
      });
    } else if (paymentModalData.loanType === 'car_emi') {
      // Car EMI: Principal portion reduces liability, interest portion is expense
      const estimatedInterest = Math.round(amt * 0.25);
      const estimatedPrincipal = amt - estimatedInterest;
      addTransaction({
        date: new Date().toISOString().split('T')[0],
        type: 'Car Loan EMI',
        amount: amt,
        mainCategory: 'Vehicle',
        subCategory: 'Car Loan EMI',
        fromAccountId: payAccountId,
        fromAccountName: acc?.accountName,
        description: `Car loan EMI payment (${paymentModalData.loanTitle})`,
        principalPortion: estimatedPrincipal,
        interestPortion: estimatedInterest,
        referenceId: paymentModalData.loanId,
      });
    }

    setPaymentModalData({
      isOpen: false,
      loanType: 'gold_interest',
      loanId: '',
      loanTitle: '',
      suggestedAmount: 0,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-[24px] border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#6B4E1B]" />
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#6B726E]">
              Loan & Liability Management
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E2522] tracking-tight">
            Loan Portfolio
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6661] mt-1">
            Monitor gold loans with itemized collateral weights, car EMIs, and personal loans in one place.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(loanSubTab === 'gold' || loanSubTab === 'all') && (
            <button
              type="button"
              onClick={() => setIsAddGoldLoanOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold bg-black text-white hover:bg-[#1E1E1E] shadow-2xs cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#A7E3BF]" />
              <span>Add Gold Loan</span>
            </button>
          )}

          {(loanSubTab === 'car' || loanSubTab === 'all') && (
            <button
              type="button"
              onClick={() => setIsAddCarLoanOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold bg-black text-white hover:bg-[#1E1E1E] shadow-2xs cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#A7E3BF]" />
              <span>Add Car Loan</span>
            </button>
          )}

          {(loanSubTab === 'personal' || loanSubTab === 'all') && (
            <button
              type="button"
              onClick={() => setIsAddPersonalLoanOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold bg-black text-white hover:bg-[#1E1E1E] shadow-2xs cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#A7E3BF]" />
              <span>Add Personal Loan</span>
            </button>
          )}
        </div>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <span className="text-xs font-bold text-neutral-400 uppercase">Total Outstanding Debt</span>
          <div className="text-xl sm:text-2xl font-black text-rose-950 mt-1">
            {formatCurrency(totalLoanOutstanding, '₹')}
          </div>
          <div className="text-[11px] text-neutral-400 mt-0.5">
            Combined principal liability across all active loans
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <span className="text-xs font-bold text-neutral-400 uppercase">Pledged Gold Weight</span>
          <div className="text-xl sm:text-2xl font-black text-amber-900 mt-1">
            {totalGoldWeightGrams.toFixed(1)} Grams
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5">
            {goldLoans.reduce((acc, g) => acc + g.collateralItems.length, 0)} collateral items pledged
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <span className="text-xs font-bold text-neutral-400 uppercase">Active Facilities</span>
          <div className="text-xl sm:text-2xl font-black text-neutral-900 mt-1">
            {goldLoans.length + carLoans.length + personalLoans.length} Loans
          </div>
          <div className="text-[11px] text-neutral-500 mt-0.5">
            {goldLoans.length} Gold • {carLoans.length} Vehicle • {personalLoans.length} Personal
          </div>
        </div>
      </div>

      {/* Sub-tabs: Portfolio Overview | Gold Loans | Car Loans | Personal Loans | Upcoming Dues */}
      <div className="flex items-center gap-1.5 bg-neutral-100 p-1.5 rounded-2xl max-w-2xl overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setLoanSubTab('all')}
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
            loanSubTab === 'all'
              ? 'bg-white text-neutral-950 shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 text-neutral-700" />
          <span>Portfolio Overview</span>
        </button>

        <button
          type="button"
          onClick={() => setLoanSubTab('gold')}
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
            loanSubTab === 'gold'
              ? 'bg-white text-neutral-950 shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Coins className="w-4 h-4 text-amber-600" />
          <span>Gold Loans ({goldLoans.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setLoanSubTab('car')}
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
            loanSubTab === 'car'
              ? 'bg-white text-neutral-950 shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Car className="w-4 h-4 text-blue-600" />
          <span>Car Loans ({carLoans.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setLoanSubTab('personal')}
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
            loanSubTab === 'personal'
              ? 'bg-white text-neutral-950 shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <User className="w-4 h-4 text-purple-600" />
          <span>Personal Loans ({personalLoans.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setLoanSubTab('emi')}
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
            loanSubTab === 'emi'
              ? 'bg-white text-neutral-950 shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <CalendarDays className="w-4 h-4 text-emerald-600" />
          <span>Upcoming Dues</span>
        </button>
      </div>


      {/* TAB 1: GOLD LOANS SECTION */}
      {loanSubTab === 'gold' && (
        <div className="space-y-6">
          {goldLoans.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-3xl border border-neutral-200/90">
              <Coins className="w-12 h-12 text-amber-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-neutral-900">No Gold Loans Added</h3>
              <p className="text-xs text-neutral-500 mt-1 mb-4">
                Record your gold loan account, interest rate, and itemized jewelry collateral weights.
              </p>
              <button
                type="button"
                onClick={() => setIsAddGoldLoanOpen(true)}
                className="px-4 py-2 bg-neutral-900 text-white font-bold text-xs rounded-xl"
              >
                + Add First Gold Loan
              </button>
            </div>
          ) : (
            goldLoans.map(g => {
              const totalGross = g.collateralItems.reduce((acc, it) => acc + it.grossWeightGrams, 0);
              const totalNet = g.collateralItems.reduce((acc, it) => acc + it.netWeightGrams, 0);
              const approxMonthlyInterest = Math.round(
                (g.outstandingPrincipal * g.interestRate * 30) / (100 * 365)
              );

              return (
                <div
                  key={g.id}
                  className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs overflow-hidden"
                >
                  {/* Gold Loan Header Card */}
                  <div className="p-5 sm:p-6 bg-gradient-to-r from-amber-50/50 via-white to-white border-b border-neutral-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-base sm:text-lg text-neutral-900">
                          {g.bankName}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          {g.schemeName}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {g.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500 mt-1 font-mono">
                        <span>A/c: {g.loanAccountNumber}</span>
                        <span>•</span>
                        <span>Cust ID: {g.customerId}</span>
                        <span>•</span>
                        <span>Start: {g.openingDate}</span>
                        <span>•</span>
                        <span>Next Interest Due: {g.nextInterestDueDate}</span>
                      </div>
                    </div>

                    {/* Quick Payment Action Buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentModalData({
                            isOpen: true,
                            loanType: 'gold_interest',
                            loanId: g.id,
                            loanTitle: `${g.bankName} (${g.loanAccountNumber})`,
                            suggestedAmount: approxMonthlyInterest,
                          });
                          setPayAmount(approxMonthlyInterest.toString());
                        }}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300"
                        title="Records interest payment as Expense"
                      >
                        Pay Interest
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPaymentModalData({
                            isOpen: true,
                            loanType: 'gold_principal',
                            loanId: g.id,
                            loanTitle: `${g.bankName} (${g.loanAccountNumber})`,
                            suggestedAmount: 50000,
                          });
                          setPayAmount('50000');
                        }}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-neutral-800 text-white"
                        title="Reduces principal liability (NOT an expense)"
                      >
                        Repay Principal
                      </button>

                      <DeleteActionButton
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Delete Gold Loan?',
                            message: 'Are you sure you want to delete this gold loan record?',
                            confirmLabel: 'Delete Loan',
                            tone: 'danger',
                          });
                          if (ok) {
                            deleteGoldLoan(g.id);
                            showToast('Gold loan record deleted.', 'info');
                          }
                        }}
                        title="Delete loan"
                      />
                    </div>
                  </div>

                  {/* Summary Metric Chips inside Gold Loan */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-neutral-50/70 border-b border-neutral-100 text-xs">
                    <div>
                      <span className="text-neutral-400 font-bold uppercase text-[10px]">
                        Loan Sanctioned
                      </span>
                      <div className="font-black text-sm text-neutral-900">
                        {formatCurrency(g.loanAmount, '₹')}
                      </div>
                    </div>
                    <div>
                      <span className="text-neutral-400 font-bold uppercase text-[10px]">
                        Interest Rate
                      </span>
                      <div className="font-black text-sm text-neutral-900">
                        {g.interestRate}% p.a.
                      </div>
                    </div>
                    <div>
                      <span className="text-neutral-400 font-bold uppercase text-[10px]">
                        Total Gold Weight
                      </span>
                      <div className="font-black text-sm text-amber-900">
                        {totalGross.toFixed(1)} g (Net: {totalNet.toFixed(1)} g)
                      </div>
                    </div>
                    <div>
                      <span className="text-neutral-400 font-bold uppercase text-[10px]">
                        Approx Next Due
                      </span>
                      <div className="font-black text-sm text-rose-800">
                        {formatCurrency(approxMonthlyInterest, '₹')}
                      </div>
                    </div>
                  </div>

                  {/* Gold Collateral Details (Item-Level Table as requested!) */}
                  <div className="p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Coins className="w-4 h-4 text-amber-600" />
                        <h4 className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                          Gold Collateral Details ({g.collateralItems.length} items)
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGoldLoanForItems(g);
                          setIsAddItemModalOpen(true);
                        }}
                        className="flex items-center gap-1 px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-xs font-bold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Gold Item</span>
                      </button>
                    </div>

                    {g.collateralItems.length === 0 ? (
                      <div className="py-6 text-center text-xs text-neutral-400 bg-neutral-50/50 rounded-2xl border border-dashed border-neutral-200">
                        No gold jewelry items added yet. Click "+ Add Gold Item" to record chain, ring, bangle weights.
                      </div>
                    ) : (
                      <div className="overflow-x-auto no-scrollbar">
                        <table className="w-full min-w-[720px] text-left text-xs">
                          <thead className="bg-neutral-50 text-neutral-500 font-bold uppercase text-[10px]">
                            <tr>
                              <th className="py-2.5 px-3">Item #</th>
                              <th className="py-2.5 px-3">Description</th>
                              <th className="py-2.5 px-3">Gross Weight</th>
                              <th className="py-2.5 px-3">Net Weight</th>
                              <th className="py-2.5 px-3">Stone Weight</th>
                              <th className="py-2.5 px-3">Purity</th>
                              <th className="py-2.5 px-3 text-right">Valuation</th>
                              <th className="py-2.5 px-3 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-100">
                            {g.collateralItems.map(it => (
                              <tr key={it.id} className="hover:bg-neutral-50/50">
                                <td className="py-2.5 px-3 font-mono font-bold text-neutral-500">
                                  {it.itemNumber}
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-neutral-900">
                                  {it.description}
                                </td>
                                <td className="py-2.5 px-3 font-bold text-neutral-800">
                                  {it.grossWeightGrams} g
                                </td>
                                <td className="py-2.5 px-3 text-emerald-800 font-semibold">
                                  {it.netWeightGrams} g
                                </td>
                                <td className="py-2.5 px-3 text-neutral-500">
                                  {it.stoneWeightGrams} g
                                </td>
                                <td className="py-2.5 px-3">
                                  <span className="px-1.5 py-0.5 rounded bg-neutral-100 text-[10px] font-bold">
                                    {it.purityKarat}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-right font-black text-neutral-900">
                                  {it.valuationAmount > 0
                                    ? formatCurrency(it.valuationAmount, '₹')
                                    : '—'}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <DeleteActionButton
                                    size="sm"
                                    onClick={() => deleteGoldCollateralItem(g.id, it.id)}
                                    title="Delete item"
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: CAR LOANS SECTION */}
      {loanSubTab === 'car' && (
        <div className="space-y-4">
          {carLoans.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-3xl border border-neutral-200/90">
              <Car className="w-12 h-12 text-blue-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-neutral-900">No Car Loans Recorded</h3>
              <p className="text-xs text-neutral-500 mt-1 mb-4">
                Track vehicle registration numbers, monthly EMI schedules, and principal vs interest splits.
              </p>
              <button
                type="button"
                onClick={() => setIsAddCarLoanOpen(true)}
                className="px-4 py-2 bg-neutral-900 text-white font-bold text-xs rounded-xl"
              >
                + Add Car Loan
              </button>
            </div>
          ) : (
            carLoans.map(c => (
              <div
                key={c.id}
                className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 sm:p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-base sm:text-lg text-neutral-900">
                        {c.vehicleModel}
                      </span>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-800">
                        {c.vehicleNumber}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        {c.bankOrFinancier}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500 font-mono mt-1">
                      Loan A/c: {c.loanAccountNumber} • EMI Due Day: {c.emiDueDay}th of month • Next
                      Due: {c.nextDueDate}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentModalData({
                          isOpen: true,
                          loanType: 'car_emi',
                          loanId: c.id,
                          loanTitle: `${c.vehicleModel} (${c.vehicleNumber})`,
                          suggestedAmount: c.emiAmount,
                        });
                        setPayAmount(c.emiAmount.toString());
                      }}
                      className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold rounded-xl shadow-xs"
                    >
                      Record EMI ({formatCurrency(c.emiAmount, '₹')})
                    </button>

                    <DeleteActionButton
                      onClick={async () => {
                        const ok = await confirmAction({
                          title: 'Delete Car Loan?',
                          message: 'Are you sure you want to delete this car loan record?',
                          confirmLabel: 'Delete Car Loan',
                          tone: 'danger',
                        });
                        if (ok) {
                          deleteCarLoan(c.id);
                          showToast('Car loan record deleted.', 'info');
                        }
                      }}
                      title="Delete car loan"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-neutral-100 text-xs">
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] font-bold">
                      Original Loan
                    </span>
                    <div className="font-black text-sm text-neutral-900">
                      {formatCurrency(c.loanAmount, '₹')}
                    </div>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] font-bold">
                      Interest Rate
                    </span>
                    <div className="font-black text-sm text-neutral-900">
                      {c.interestRate}% p.a.
                    </div>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] font-bold">
                      Monthly EMI
                    </span>
                    <div className="font-black text-sm text-blue-900">
                      {formatCurrency(c.emiAmount, '₹')}
                    </div>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] font-bold">
                      Outstanding Principal
                    </span>
                    <div className="font-black text-sm text-rose-900">
                      {formatCurrency(c.outstandingBalance, '₹')}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: PERSONAL LOANS SECTION */}
      {loanSubTab === 'personal' && (
        <div className="space-y-4">
          {personalLoans.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-3xl border border-neutral-200/90">
              <User className="w-12 h-12 text-purple-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-neutral-900">No Personal Loans Recorded</h3>
              <p className="text-xs text-neutral-500 mt-1 mb-4">
                Record bank personal loans, working capital loans, or private borrowings.
              </p>
              <button
                type="button"
                onClick={() => setIsAddPersonalLoanOpen(true)}
                className="px-4 py-2 bg-neutral-900 text-white font-bold text-xs rounded-xl"
              >
                + Add Personal Loan
              </button>
            </div>
          ) : (
            personalLoans.map(p => (
              <div
                key={p.id}
                className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 sm:p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-base sm:text-lg text-neutral-900">
                        {p.lenderName}
                      </span>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-900">
                        A/c: {p.loanAccountNumber}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500 mt-1">
                      Start: {p.startDate} • Tenure: {p.tenureMonths} mos • EMI Due: {p.emiDueDay}th
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <DeleteActionButton
                      onClick={async () => {
                        const ok = await confirmAction({
                          title: 'Delete Personal Loan?',
                          message: 'Are you sure you want to delete this personal loan record?',
                          confirmLabel: 'Delete Loan',
                          tone: 'danger',
                        });
                        if (ok) {
                          deletePersonalLoan(p.id);
                          showToast('Personal loan record deleted.', 'info');
                        }
                      }}
                      title="Delete personal loan"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-neutral-100 text-xs">
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] font-bold">Sanctioned</span>
                    <div className="font-black text-sm text-neutral-900">
                      {formatCurrency(p.loanAmount, '₹')}
                    </div>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] font-bold">Interest Rate</span>
                    <div className="font-black text-sm text-neutral-900">{p.interestRate}%</div>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] font-bold">Monthly EMI</span>
                    <div className="font-black text-sm text-purple-900">
                      {formatCurrency(p.emiAmount, '₹')}
                    </div>
                  </div>
                  <div>
                    <span className="text-neutral-400 uppercase text-[10px] font-bold">Outstanding</span>
                    <div className="font-black text-sm text-neutral-900">
                      {formatCurrency(p.outstandingBalance, '₹')}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: PORTFOLIO OVERVIEW (ALL LOANS) */}
      {loanSubTab === 'all' && (
        <div className="space-y-6">
          {/* 3 Categories Portfolio Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Gold Loans Summary Card */}
            <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
                    <Coins className="w-5 h-5 text-amber-700" />
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/60">
                    {goldLoans.length} Facilities
                  </span>
                </div>
                <h3 className="font-extrabold text-base text-neutral-900 mt-3">Gold Loans</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Secured loans pledged against physical gold jewelry & ornaments.
                </p>

                <div className="mt-4 pt-3 border-t border-neutral-100 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Pledged Weight:</span>
                    <span className="font-bold text-neutral-900">{totalGoldWeightGrams.toFixed(1)} g</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Total Collateral Items:</span>
                    <span className="font-bold text-neutral-900">
                      {goldLoans.reduce((acc, g) => acc + g.collateralItems.length, 0)} Items
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Outstanding Principal:</span>
                    <span className="font-black text-rose-900">
                      {formatCurrency(goldLoans.reduce((acc, g) => acc + g.outstandingPrincipal, 0), '₹')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLoanSubTab('gold')}
                  className="flex-1 py-2 text-xs font-bold text-neutral-900 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-colors text-center"
                >
                  Manage Gold Items →
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddGoldLoanOpen(true)}
                  className="p-2 text-xs font-bold text-[#6B4E1B] bg-[#FCF3E1] hover:bg-[#F3E5C8] border border-[#F3E5C8] rounded-xl transition-colors cursor-pointer"
                  title="Add Gold Loan"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Car Loans Summary Card */}
            <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center">
                    <Car className="w-5 h-5 text-blue-700" />
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200/60">
                    {carLoans.length} Vehicles
                  </span>
                </div>
                <h3 className="font-extrabold text-base text-neutral-900 mt-3">Car Loans (EMIs)</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Auto loans with fixed monthly EMIs and vehicle registration tracking.
                </p>

                <div className="mt-4 pt-3 border-t border-neutral-100 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Total Monthly EMI:</span>
                    <span className="font-bold text-neutral-900">
                      {formatCurrency(carLoans.reduce((acc, c) => acc + c.emiAmount, 0), '₹')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Vehicles on Road:</span>
                    <span className="font-bold text-neutral-900">
                      {carLoans.map(c => c.vehicleModel).join(', ') || 'None'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Outstanding Balance:</span>
                    <span className="font-black text-rose-900">
                      {formatCurrency(carLoans.reduce((acc, c) => acc + c.outstandingBalance, 0), '₹')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLoanSubTab('car')}
                  className="flex-1 py-2 text-xs font-bold text-neutral-900 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-colors text-center"
                >
                  Manage Car Loans →
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddCarLoanOpen(true)}
                  className="p-2 text-xs font-bold text-[#184B8C] bg-[#E9F2FC] hover:bg-[#D6E6F9] border border-[#D6E6F9] rounded-xl transition-colors cursor-pointer"
                  title="Add Car Loan"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Personal Loans Summary Card */}
            <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-800 flex items-center justify-center">
                    <User className="w-5 h-5 text-purple-700" />
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200/60">
                    {personalLoans.length} Loans
                  </span>
                </div>
                <h3 className="font-extrabold text-base text-neutral-900 mt-3">Personal Loans</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Bank borrowings, overdraft facilities, or private working capital.
                </p>

                <div className="mt-4 pt-3 border-t border-neutral-100 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Total Monthly EMI:</span>
                    <span className="font-bold text-neutral-900">
                      {formatCurrency(personalLoans.reduce((acc, p) => acc + p.emiAmount, 0), '₹')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Lenders:</span>
                    <span className="font-bold text-neutral-900">
                      {personalLoans.map(p => p.lenderName).join(', ') || 'None'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Outstanding Balance:</span>
                    <span className="font-black text-rose-900">
                      {formatCurrency(personalLoans.reduce((acc, p) => acc + p.outstandingBalance, 0), '₹')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLoanSubTab('personal')}
                  className="flex-1 py-2 text-xs font-bold text-neutral-900 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-colors text-center"
                >
                  Manage Personal Loans →
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddPersonalLoanOpen(true)}
                  className="p-2 text-xs font-bold text-[#42307D] bg-[#EFEBFB] hover:bg-[#DFD8F7] border border-[#DFD8F7] rounded-xl transition-colors cursor-pointer"
                  title="Add Personal Loan"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Upcoming EMI & Interest Dues Section */}
          <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-extrabold text-base text-neutral-900">Upcoming EMI & Interest Due Dates</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Click 'Record Payment' to post debit directly into your transaction ledger under strict accounting rules.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoanSubTab('emi')}
                className="text-xs font-bold text-neutral-700 hover:text-neutral-900 hover:underline"
              >
                View Full Calendar →
              </button>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full min-w-[580px] text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-100 text-neutral-400 font-bold uppercase text-[10px]">
                    <th className="py-2.5 px-3">Due Date</th>
                    <th className="py-2.5 px-3">Facility / Lender</th>
                    <th className="py-2.5 px-3">Payment Type</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {/* Car Loans EMIs */}
                  {carLoans.map(c => (
                    <tr key={`car-due-${c.id}`} className="hover:bg-neutral-50/70">
                      <td className="py-3 px-3 font-mono font-bold text-neutral-900">
                        {c.nextDueDate || `Day ${c.emiDueDay} of month`}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-neutral-900">{c.vehicleModel}</div>
                        <div className="text-[11px] text-neutral-500">{c.bankOrFinancier} • {c.vehicleNumber}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                          Car Loan EMI
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-black text-neutral-900">
                        {formatCurrency(c.emiAmount, '₹')}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentModalData({
                              isOpen: true,
                              loanType: 'car_emi',
                              loanId: c.id,
                              loanTitle: `${c.vehicleModel} (${c.vehicleNumber})`,
                              suggestedAmount: c.emiAmount,
                            });
                            setPayAmount(c.emiAmount.toString());
                          }}
                          className="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl text-xs"
                        >
                          Record EMI
                        </button>
                      </td>
                    </tr>
                  ))}

                  {/* Gold Loans Interest */}
                  {goldLoans.map(g => {
                    const estInterest = Math.round((g.outstandingPrincipal * (g.interestRate / 100) * 30) / 365);
                    return (
                      <tr key={`gold-due-${g.id}`} className="hover:bg-neutral-50/70">
                        <td className="py-3 px-3 font-mono font-bold text-neutral-900">
                          {g.nextInterestDueDate}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-neutral-900">{g.bankName}</div>
                          <div className="text-[11px] text-neutral-500">{g.schemeName} • A/c {g.loanAccountNumber}</div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                            Gold Loan Interest
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-black text-neutral-900">
                          {formatCurrency(estInterest, '₹')}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentModalData({
                                isOpen: true,
                                loanType: 'gold_interest',
                                loanId: g.id,
                                loanTitle: `${g.bankName} (${g.schemeName})`,
                                suggestedAmount: estInterest,
                              });
                              setPayAmount(estInterest.toString());
                            }}
                            className="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl text-xs"
                          >
                            Pay Interest
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {/* Personal Loans EMIs */}
                  {personalLoans.map(p => (
                    <tr key={`pl-due-${p.id}`} className="hover:bg-neutral-50/70">
                      <td className="py-3 px-3 font-mono font-bold text-neutral-900">
                        {p.nextDueDate || `Day ${p.emiDueDay} of month`}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-neutral-900">{p.lenderName}</div>
                        <div className="text-[11px] text-neutral-500">Personal Loan • A/c {p.loanAccountNumber}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
                          Personal Loan EMI
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-black text-neutral-900">
                        {formatCurrency(p.emiAmount, '₹')}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentModalData({
                              isOpen: true,
                              loanType: 'car_emi',
                              loanId: p.id,
                              loanTitle: `${p.lenderName} Personal Loan`,
                              suggestedAmount: p.emiAmount,
                            });
                            setPayAmount(p.emiAmount.toString());
                          }}
                          className="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl text-xs"
                        >
                          Record EMI
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: UPCOMING EMI & DUES CALENDAR VIEW */}
      {loanSubTab === 'emi' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-2xs p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-1">
              <CalendarDays className="w-5 h-5 text-emerald-600" />
              <h3 className="font-extrabold text-base sm:text-lg text-neutral-900">
                Loan EMI & Interest Due Calendar
              </h3>
            </div>
            <p className="text-xs text-neutral-500 mb-5">
              Strict accounting rules enforced: recording interest marks an expense in your P&L, while principal reduction only lowers outstanding debt and updates bank balances.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200/70">
                <span className="text-[11px] font-bold text-neutral-500 uppercase">Monthly Commitments</span>
                <div className="text-xl font-extrabold text-neutral-900 mt-1">
                  {formatCurrency(
                    carLoans.reduce((a, b) => a + b.emiAmount, 0) +
                    personalLoans.reduce((a, b) => a + b.emiAmount, 0) +
                    goldLoans.reduce((a, b) => a + Math.round((b.outstandingPrincipal * (b.interestRate / 100) * 30) / 365), 0),
                    '₹'
                  )}
                </div>
                <div className="text-[11px] text-neutral-500 mt-0.5">Total due every month across all facilities</div>
              </div>

              <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200/70">
                <span className="text-[11px] font-bold text-neutral-500 uppercase">Total Outstanding Debt</span>
                <div className="text-xl font-extrabold text-rose-900 mt-1">
                  {formatCurrency(totalLoanOutstanding, '₹')}
                </div>
                <div className="text-[11px] text-rose-600 mt-0.5">Across Gold, Car & Personal borrowings</div>
              </div>

              <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200/70">
                <span className="text-[11px] font-bold text-neutral-500 uppercase">Gold Ornaments Custody</span>
                <div className="text-xl font-extrabold text-amber-900 mt-1">
                  {totalGoldWeightGrams.toFixed(1)} Grams
                </div>
                <div className="text-[11px] text-amber-700 mt-0.5">
                  {goldLoans.reduce((a, b) => a + b.collateralItems.length, 0)} jewelry items in bank lockers
                </div>
              </div>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-400 font-bold uppercase text-[10px]">
                    <th className="py-3 px-3">Next Due Date</th>
                    <th className="py-3 px-3">Loan Facility</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3 text-right">Commitment Amount</th>
                    <th className="py-3 px-3 text-right">Outstanding Principal</th>
                    <th className="py-3 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {carLoans.map(c => (
                    <tr key={`emi-car-${c.id}`} className="hover:bg-neutral-50/70">
                      <td className="py-3.5 px-3 font-mono font-bold text-neutral-900">
                        {c.nextDueDate}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-neutral-900">{c.vehicleModel}</div>
                        <div className="text-[11px] text-neutral-500">{c.vehicleNumber} • {c.bankOrFinancier}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                          Car EMI
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-black text-neutral-900">
                        {formatCurrency(c.emiAmount, '₹')}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-neutral-700">
                        {formatCurrency(c.outstandingBalance, '₹')}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentModalData({
                              isOpen: true,
                              loanType: 'car_emi',
                              loanId: c.id,
                              loanTitle: `${c.vehicleModel} (${c.vehicleNumber})`,
                              suggestedAmount: c.emiAmount,
                            });
                            setPayAmount(c.emiAmount.toString());
                          }}
                          className="px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl text-xs shadow-2xs"
                        >
                          Pay EMI
                        </button>
                      </td>
                    </tr>
                  ))}

                  {goldLoans.map(g => {
                    const estInterest = Math.round((g.outstandingPrincipal * (g.interestRate / 100) * 30) / 365);
                    return (
                      <tr key={`emi-gold-${g.id}`} className="hover:bg-neutral-50/70">
                        <td className="py-3.5 px-3 font-mono font-bold text-neutral-900">
                          {g.nextInterestDueDate}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-neutral-900">{g.bankName}</div>
                          <div className="text-[11px] text-neutral-500">{g.schemeName} • {g.loanAccountNumber}</div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                            Gold Interest
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right font-black text-neutral-900">
                          {formatCurrency(estInterest, '₹')}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-neutral-700">
                          {formatCurrency(g.outstandingPrincipal, '₹')}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentModalData({
                                  isOpen: true,
                                  loanType: 'gold_interest',
                                  loanId: g.id,
                                  loanTitle: `${g.bankName} (${g.schemeName})`,
                                  suggestedAmount: estInterest,
                                });
                                setPayAmount(estInterest.toString());
                              }}
                              className="px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl text-xs shadow-2xs"
                            >
                              Pay Interest
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentModalData({
                                  isOpen: true,
                                  loanType: 'gold_principal',
                                  loanId: g.id,
                                  loanTitle: `${g.bankName} (${g.schemeName})`,
                                  suggestedAmount: 50000,
                                });
                                setPayAmount('50000');
                              }}
                              className="px-2.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-semibold rounded-xl text-xs"
                              title="Repay principal to reduce interest burden"
                            >
                              Repay Principal
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {personalLoans.map(p => (
                    <tr key={`emi-pl-${p.id}`} className="hover:bg-neutral-50/70">
                      <td className="py-3.5 px-3 font-mono font-bold text-neutral-900">
                        {p.nextDueDate}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-neutral-900">{p.lenderName}</div>
                        <div className="text-[11px] text-neutral-500">Personal Loan • {p.loanAccountNumber}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
                          Personal EMI
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-black text-neutral-900">
                        {formatCurrency(p.emiAmount, '₹')}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-neutral-700">
                        {formatCurrency(p.outstandingBalance, '₹')}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentModalData({
                              isOpen: true,
                              loanType: 'car_emi',
                              loanId: p.id,
                              loanTitle: `${p.lenderName} Personal Loan`,
                              suggestedAmount: p.emiAmount,
                            });
                            setPayAmount(p.emiAmount.toString());
                          }}
                          className="px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl text-xs shadow-2xs"
                        >
                          Pay EMI
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* Modal: Quick Loan Payment (Interest vs Principal) */}
      {paymentModalData.isOpen && (() => {
        const closePaymentModal = () =>
          setPaymentModalData({
            isOpen: false,
            loanType: 'gold_interest',
            loanId: '',
            loanTitle: '',
            suggestedAmount: 0,
          });
        return (
          <AdaptiveModalShell
            isOpen={paymentModalData.isOpen}
            onClose={closePaymentModal}
            title={
              paymentModalData.loanType === 'gold_interest'
                ? 'Record Gold Loan Interest Payment'
                : paymentModalData.loanType === 'gold_principal'
                ? 'Repay Gold Loan Principal'
                : 'Record Car Loan EMI Payment'
            }
            subtitle={paymentModalData.loanTitle}
            icon={<Coins className="w-5 h-5" />}
            popupWidth="max-w-lg"
            footer={
              <>
                <span className="text-xs text-[#6B726E]">Auto-posts to selected account ledger</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closePaymentModal}
                    className="px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="loan-quick-payment-form"
                    className="px-5 py-2 text-xs font-bold bg-[#161918] hover:bg-[#2A2F2D] text-white rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
                  >
                    Confirm & Post Ledger
                  </button>
                </div>
              </>
            }
          >
            <div className="space-y-4">
              <div className="p-3 bg-[#FAF8F4] rounded-xl text-xs text-neutral-600 border border-[#EAE5DC]">
                <p className="font-semibold text-neutral-900">{paymentModalData.loanTitle}</p>
                <p className="text-[11px] text-neutral-500 mt-1">
                  {paymentModalData.loanType === 'gold_interest'
                    ? 'Note: Loan interest is accounted as an Expense in your cash flow.'
                    : paymentModalData.loanType === 'gold_principal'
                    ? 'Note: Principal repayment decreases your bank balance and loan liability (NOT treated as an expense).'
                    : 'Note: Car EMI splits into principal reduction (liability) and interest expense.'}
                </p>
              </div>

              <form id="loan-quick-payment-form" onSubmit={handleExecutePayment} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Amount (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={payAmount}
                    onChange={e => setPayAmount(e.target.value)}
                    className="w-full px-3.5 py-2 text-base font-black bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Paid from Bank / Cash Account</label>
                  <select
                    value={payAccountId}
                    onChange={e => setPayAccountId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                  >
                    {accounts.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.accountName} (Balance: {formatCurrency(a.currentBalance, '₹')})
                      </option>
                    ))}
                  </select>
                </div>
              </form>
            </div>
          </AdaptiveModalShell>
        );
      })()}

      {/* Modal: Add Gold Collateral Item */}
      {isAddItemModalOpen && selectedGoldLoanForItems && (
        <AdaptiveModalShell
          isOpen={isAddItemModalOpen}
          onClose={() => setIsAddItemModalOpen(false)}
          title="Add Gold Collateral Item"
          subtitle="Record gold ornament gross/net weight, purity, and valuation"
          icon={<Sparkles className="w-5 h-5" />}
          popupWidth="max-w-lg"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Linked to gold loan pledge sheet</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddItemModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="add-gold-item-form"
                  className="px-5 py-2 text-xs font-bold bg-[#161918] hover:bg-[#2A2F2D] text-white rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
                >
                  Save Gold Item
                </button>
              </div>
            </>
          }
        >
          <form id="add-gold-item-form" onSubmit={handleAddItemSubmit} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Description *</label>
              <input
                type="text"
                required
                value={itemForm.description}
                onChange={e => setItemForm({ ...itemForm, description: e.target.value })}
                placeholder="e.g. Gold chain / Gold ring / Bangle"
                className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Gross Weight (g) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={itemForm.grossWeightGrams}
                  onChange={e => setItemForm({ ...itemForm, grossWeightGrams: e.target.value })}
                  placeholder="25.0"
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Net Weight (g) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={itemForm.netWeightGrams}
                  onChange={e => setItemForm({ ...itemForm, netWeightGrams: e.target.value })}
                  placeholder="23.0"
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Stone Weight (g)</label>
                <input
                  type="number"
                  step="0.01"
                  value={itemForm.stoneWeightGrams}
                  onChange={e => setItemForm({ ...itemForm, stoneWeightGrams: e.target.value })}
                  placeholder="2.0"
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Purity</label>
                <select
                  value={itemForm.purityKarat}
                  onChange={e => setItemForm({ ...itemForm, purityKarat: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                >
                  <option value="22K (916)">22K (916)</option>
                  <option value="24K (999)">24K (999)</option>
                  <option value="18K (750)">18K (750)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Valuation Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                value={itemForm.valuationAmount}
                onChange={e => setItemForm({ ...itemForm, valuationAmount: e.target.value })}
                placeholder="145000"
                className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
              />
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* Modal: Add Gold Loan */}
      {isAddGoldLoanOpen && (
        <AdaptiveModalShell
          isOpen={isAddGoldLoanOpen}
          onClose={() => setIsAddGoldLoanOpen(false)}
          title="Add New Gold Loan Facility"
          subtitle="Track sanctioned loan, interest rate, and interest due schedule"
          icon={<Shield className="w-5 h-5" />}
          popupWidth="max-w-lg"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Added to Gold Loan portfolio</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddGoldLoanOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="add-gold-loan-form"
                  className="px-5 py-2 text-xs font-bold bg-[#161918] hover:bg-[#2A2F2D] text-white rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
                >
                  Create Gold Loan
                </button>
              </div>
            </>
          }
        >
          <form id="add-gold-loan-form" onSubmit={handleGoldSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Bank / Lender *</label>
                <input
                  type="text"
                  required
                  value={goldForm.bankName}
                  onChange={e => setGoldForm({ ...goldForm, bankName: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Customer ID</label>
                <input
                  type="text"
                  value={goldForm.customerId}
                  onChange={e => setGoldForm({ ...goldForm, customerId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Loan Account # *</label>
                <input
                  type="text"
                  required
                  value={goldForm.loanAccountNumber}
                  onChange={e => setGoldForm({ ...goldForm, loanAccountNumber: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Scheme Name</label>
                <input
                  type="text"
                  value={goldForm.schemeName}
                  onChange={e => setGoldForm({ ...goldForm, schemeName: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Sanctioned Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={goldForm.loanAmount}
                  onChange={e => setGoldForm({ ...goldForm, loanAmount: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Interest Rate (% p.a.) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={goldForm.interestRate}
                  onChange={e => setGoldForm({ ...goldForm, interestRate: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Opening Date</label>
                <input
                  type="date"
                  value={goldForm.openingDate}
                  onChange={e => setGoldForm({ ...goldForm, openingDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Next Interest Due Date</label>
                <input
                  type="date"
                  value={goldForm.nextInterestDueDate}
                  onChange={e =>
                    setGoldForm({ ...goldForm, nextInterestDueDate: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* Modal: Add Car Loan */}
      {isAddCarLoanOpen && (
        <AdaptiveModalShell
          isOpen={isAddCarLoanOpen}
          onClose={() => setIsAddCarLoanOpen(false)}
          title="Add Vehicle / Car Loan"
          subtitle="Track vehicle finance EMI, lender details, and remaining balance"
          icon={<Car className="w-5 h-5" />}
          popupWidth="max-w-lg"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Added to Vehicle Loans tracker</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddCarLoanOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="add-car-loan-form"
                  className="px-5 py-2 text-xs font-bold bg-[#161918] hover:bg-[#2A2F2D] text-white rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
                >
                  Save Car Loan
                </button>
              </div>
            </>
          }
        >
          <form id="add-car-loan-form" onSubmit={handleCarSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Vehicle Model *</label>
                <input
                  type="text"
                  required
                  value={carForm.vehicleModel}
                  onChange={e => setCarForm({ ...carForm, vehicleModel: e.target.value })}
                  placeholder="e.g. Toyota Innova"
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Vehicle Number *</label>
                <input
                  type="text"
                  required
                  value={carForm.vehicleNumber}
                  onChange={e => setCarForm({ ...carForm, vehicleNumber: e.target.value })}
                  placeholder="KA 01 MJ 8892"
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Lender / Financier</label>
                <input
                  type="text"
                  value={carForm.bankOrFinancier}
                  onChange={e => setCarForm({ ...carForm, bankOrFinancier: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Loan Account #</label>
                <input
                  type="text"
                  value={carForm.loanAccountNumber}
                  onChange={e => setCarForm({ ...carForm, loanAccountNumber: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Loan Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={carForm.loanAmount}
                  onChange={e => setCarForm({ ...carForm, loanAmount: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Monthly EMI (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={carForm.emiAmount}
                  onChange={e => setCarForm({ ...carForm, emiAmount: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Outstanding (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={carForm.outstandingBalance}
                  onChange={e => setCarForm({ ...carForm, outstandingBalance: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                />
              </div>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* Modal: Add Personal Loan */}
      {isAddPersonalLoanOpen && (
        <AdaptiveModalShell
          isOpen={isAddPersonalLoanOpen}
          onClose={() => setIsAddPersonalLoanOpen(false)}
          title="Add Personal Loan"
          subtitle="Track lender, monthly EMI, outstanding principal, and interest rate"
          icon={<User className="w-5 h-5" />}
          popupWidth="max-w-lg"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Added to Personal Loans tracker</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddPersonalLoanOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="add-personal-loan-form"
                  className="px-5 py-2 text-xs font-bold bg-[#161918] hover:bg-[#2A2F2D] text-white rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
                >
                  Save Loan
                </button>
              </div>
            </>
          }
        >
          <form id="add-personal-loan-form" onSubmit={handlePlSubmit} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Lender Name *</label>
              <input
                type="text"
                required
                value={plForm.lenderName}
                onChange={e => setPlForm({ ...plForm, lenderName: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Loan Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={plForm.loanAmount}
                  onChange={e => setPlForm({ ...plForm, loanAmount: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Monthly EMI (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={plForm.emiAmount}
                  onChange={e => setPlForm({ ...plForm, emiAmount: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Outstanding Balance (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={plForm.outstandingBalance}
                  onChange={e => setPlForm({ ...plForm, outstandingBalance: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Interest Rate (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={plForm.interestRate}
                  onChange={e => setPlForm({ ...plForm, interestRate: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>
            </div>
          </form>
        </AdaptiveModalShell>
      )}
    </div>
  );
};
