import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  Coins,
  Check,
  Calendar,
  FileText,
  Tag,
  CreditCard as CreditCardIcon,
  ShieldCheck,
  Sliders,
  Plus,
  Trash2,
  Upload,
  AlertTriangle,
  User,
  Zap,
  Building2,
  Wallet,
  Smartphone,
  CheckSquare,
  Split,
  Info,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  TransactionType,
  SplitExpenseItem,
  FamilyMember,
  PrivacyLevel,
  ExpensePaymentMethod,
  UpiAppType,
  ChequeStatus,
  PaymentSplitMethod,
} from '../../types/finance';
import {
  EXPENSE_TAXONOMY,
  INCOME_TAXONOMY,
  COMMON_TAGS,
  FAMILY_MEMBERS,
} from '../../data/initialData';
import { formatRupee } from '../../utils/formatters';
import { DELETE_CIRCLE_BTN } from '../../utils/cardTheme';
import { RightDrawerModal } from '../Common/RightDrawerModal';
import { CustomDropdown } from '../Common/CustomDropdown';
import {
  AiExpenseCategorizationResult,
  loadActiveWorkProjects,
  MATERIAL_EXPENSE_CATEGORIES,
  requestAiExpenseCategorization,
} from '../../utils/expenseCategorizer';

const QUICK_SHORTCUTS = [
  {
    label: '⛽ Petrol',
    amount: '2500',
    category: 'Vehicle',
    subcategory: 'Fuel',
    paidTo: 'Petrol Bunk (Indian Oil)',
    method: 'gpay' as ExpensePaymentMethod,
    desc: 'Car Petrol',
  },
  {
    label: '☕ Tea & Snacks',
    amount: '500',
    category: 'Household',
    subcategory: 'Food & Dining',
    paidTo: 'Corner Cafe',
    method: 'cash' as ExpensePaymentMethod,
    desc: 'Tea & Snacks for office staff',
  },
  {
    label: '🛒 Groceries',
    amount: '3000',
    category: 'Household',
    subcategory: 'Groceries',
    paidTo: 'Supermarket',
    method: 'debit_card' as ExpensePaymentMethod,
    desc: 'Weekly home provisions & pantry',
  },
  {
    label: '🏠 House Rent',
    amount: '15000',
    category: 'Property',
    subcategory: 'House Rent',
    paidTo: 'Landlord (R. K. Sharma)',
    method: 'gpay' as ExpensePaymentMethod,
    desc: 'Monthly flat rental payment',
  },
  {
    label: '💡 Electricity',
    amount: '2500',
    category: 'Household',
    subcategory: 'Electricity',
    paidTo: 'State Electricity Board',
    method: 'gpay' as ExpensePaymentMethod,
    desc: 'Electricity utility bill',
  },
];

const UPI_APPS: UpiAppType[] = ['GPay', 'PhonePe', 'Paytm', 'Amazon Pay', 'BHIM', 'CRED', 'Other'];

export const AddTransactionModal: React.FC = () => {
  const {
    isAddTxModalOpen,
    setIsAddTxModalOpen,
    addTxInitialType,
    accounts,
    creditCards,
    debitCards,
    loans,
    secretWallet,
    categories,
    addTransaction,
    checkDuplicateTransaction,
    getAccountAvailableBalance,
    getAccountPendingCheques,
  } = useFinance();

  // Mode: income | expense | transfer | loan_payment | adjustment
  const [type, setType] = useState<TransactionType>(addTxInitialType || 'expense');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Payment Method Architecture (Prompt 9)
  const [paymentMethod, setPaymentMethod] = useState<ExpensePaymentMethod>('gpay');
  const [paidTo, setPaidTo] = useState<string>('');
  const [expenseNature, setExpenseNature] = useState<'personal' | 'business'>('personal');
  const [privacyLevel, setPrivacyLevel] = useState<PrivacyLevel>('normal');

  // Accounts & Cards linkage
  const [accountId, setAccountId] = useState<string>(''); // For GPay/Cheque/Debit/Transfer/Income
  const [toAccountId, setToAccountId] = useState<string>(''); // For Transfer
  const [creditCardId, setCreditCardId] = useState<string>(''); // For Credit Card
  const [selectedDebitCardId, setSelectedDebitCardId] = useState<string>(''); // For Debit Card

  // Method specific fields
  // A. GPay / UPI
  const [upiApp, setUpiApp] = useState<UpiAppType>('GPay');
  const [upiTxnId, setUpiTxnId] = useState<string>('');

  // B. Cheque
  const [chequeNumber, setChequeNumber] = useState<string>('452101');
  const [chequeDate, setChequeDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [chequePayee, setChequePayee] = useState<string>('');
  const [chequeStatus, setChequeStatus] = useState<ChequeStatus>('issued');

  // C. Debit Card
  const [debitAuthCode, setDebitAuthCode] = useState<string>('');

  // D. Split Payment across multiple methods
  const [isMethodSplit, setIsMethodSplit] = useState<boolean>(false);
  const [paymentSplits, setPaymentSplits] = useState<PaymentSplitMethod[]>([
    { id: 'ps_1', method: 'gpay', amount: 4000, accountId: '', note: 'GPay from SBI' },
    { id: 'ps_2', method: 'cash', amount: 3000, accountId: '', note: 'Cash in Hand' },
    { id: 'ps_3', method: 'credit_card', amount: 3000, creditCardId: '', note: 'Credit Card' },
  ]);

  // Taxonomy & Meta
  const [category, setCategory] = useState<string>('Household');
  const [subcategory, setSubcategory] = useState<string>('Groceries');
  const [projectName, setProjectName] = useState<string>('');
  const [materialCategory, setMaterialCategory] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [referenceNumber, setReferenceNumber] = useState<string>('');

  // AI Auto-Categorization State
  const [autoCategorizeEnabled, setAutoCategorizeEnabled] = useState<boolean>(true);
  const [isAiCategorizing, setIsAiCategorizing] = useState<boolean>(false);
  const [aiSuggestion, setAiSuggestion] = useState<AiExpenseCategorizationResult | null>(null);
  const [aiAppliedBadge, setAiAppliedBadge] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const userTouchedTaxonomyRef = useRef<boolean>(false);
  const activeProjects = useMemo(() => loadActiveWorkProjects(), [isAddTxModalOpen]);

  // Receipt Upload
  const [receiptUrl, setReceiptUrl] = useState<string>('');
  const [receiptFileName, setReceiptFileName] = useState<string>('');

  // Family Member & Tags
  const [familyMember, setFamilyMember] = useState<FamilyMember>('Self');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState<string>('');

  // Category-wise Split Expense (optional sub-items)
  const [isCategorySplit, setIsCategorySplit] = useState<boolean>(false);
  const [splitItems, setSplitItems] = useState<SplitExpenseItem[]>([
    { id: 'sp_1', category: 'Household', subcategory: 'Groceries', amount: 0, description: '' },
    { id: 'sp_2', category: 'Personal', subcategory: 'Shopping', amount: 0, description: '' },
  ]);

  // Adjustment state
  const [adjustmentType, setAdjustmentType] = useState<'credit' | 'debit'>('credit');
  const [adjustmentReason, setAdjustmentReason] = useState<string>('Cash Drawer True-Up');

  // Loan payment breakdown
  const [loanId, setLoanId] = useState<string>('');
  const [principalAmount, setPrincipalAmount] = useState<string>('');
  const [interestAmount, setInterestAmount] = useState<string>('');
  const [processingFee, setProcessingFee] = useState<string>('0');

  const [copiedSample, setCopiedSample] = useState(false);

  // Initialize defaults
  useEffect(() => {
    if (isAddTxModalOpen) {
      setType(addTxInitialType || 'expense');
      userTouchedTaxonomyRef.current = false;
      setAiSuggestion(null);
      setAiAppliedBadge(false);
      setAiError(null);
      setProjectName('');
      setMaterialCategory('');
      const bankAcc = accounts.find((a) => a.accountType !== 'cash') || accounts[0];
      const cashAcc = accounts.find((a) => a.accountType === 'cash') || accounts[0];

      if (bankAcc && !accountId) {
        setAccountId(bankAcc.id);
      }
      if (accounts.length > 1 && !toAccountId) {
        const dest = accounts.find((a) => a.id !== bankAcc?.id) || accounts[1];
        setToAccountId(dest.id);
      }
      if (creditCards.length > 0 && !creditCardId) {
        setCreditCardId(creditCards[0].id);
      }
      if (debitCards.length > 0 && !selectedDebitCardId) {
        setSelectedDebitCardId(debitCards[0].id);
      }
      if (loans.length > 0 && !loanId) {
        setLoanId(loans[0].id);
      }

      // Initialize default splits accounts
      setPaymentSplits((prev) =>
        prev.map((s, idx) => {
          if (idx === 0) return { ...s, accountId: bankAcc?.id || '' };
          if (idx === 1) return { ...s, accountId: cashAcc?.id || '' };
          if (idx === 2) return { ...s, creditCardId: creditCards[0]?.id || '' };
          return s;
        })
      );
    }
  }, [isAddTxModalOpen, addTxInitialType, accounts, creditCards, debitCards, loans]);

  // When changing debit card, update linked account
  useEffect(() => {
    if (paymentMethod === 'debit_card' && selectedDebitCardId) {
      const card = debitCards.find((c) => c.id === selectedDebitCardId);
      if (card && card.linkedAccountId) {
        setAccountId(card.linkedAccountId);
      }
    }
  }, [selectedDebitCardId, paymentMethod, debitCards]);

  // When selecting cash, set accountId to Cash in Hand
  useEffect(() => {
    if (type === 'expense' && paymentMethod === 'cash') {
      const cashAcc = accounts.find((a) => a.accountType === 'cash');
      if (cashAcc) setAccountId(cashAcc.id);
    } else if (type === 'expense' && (paymentMethod === 'gpay' || paymentMethod === 'cheque')) {
      const bankAcc = accounts.find((a) => a.accountType !== 'cash');
      if (bankAcc && accountId === accounts.find((a) => a.accountType === 'cash')?.id) {
        setAccountId(bankAcc.id);
      }
    }
  }, [paymentMethod, type, accounts]);

  useEffect(() => {
    if (type === 'expense') {
      setCategory('Household');
      setSubcategory(EXPENSE_TAXONOMY['Household']?.[0] || 'Groceries');
    } else if (type === 'income') {
      setCategory('Salary');
      setSubcategory(INCOME_TAXONOMY['Salary']?.[0] || 'Monthly Salary');
    } else if (type === 'adjustment') {
      setCategory('Adjustment');
      setSubcategory('Cash Drawer True-Up');
    }
  }, [type]);

  // Dynamic Categories calculation (Feature 1 & 2)
  const dynamicCategoriesForType = useMemo(() => {
    if (type === 'income') {
      const active = categories.filter((c) => c.status === 'active' && (c.type === 'income' || c.type === 'both'));
      return active.length > 0 ? active : Object.keys(INCOME_TAXONOMY).map(k => ({ id: k, name: k, subcategories: INCOME_TAXONOMY[k] }));
    }
    const active = categories.filter((c) => c.status === 'active' && (c.type === 'expense' || c.type === 'both'));
    return active.length > 0 ? active : Object.keys(EXPENSE_TAXONOMY).map(k => ({ id: k, name: k, subcategories: EXPENSE_TAXONOMY[k] }));
  }, [categories, type]);

  const activeSubcategoryList = useMemo(() => {
    const matched = categories.find((c) => c.name.toLowerCase() === category.toLowerCase());
    if (matched && matched.subcategories.length > 0) {
      return matched.subcategories;
    }
    const fallbackList = type === 'expense' ? EXPENSE_TAXONOMY[category] : INCOME_TAXONOMY[category];
    return fallbackList && fallbackList.length > 0 ? fallbackList : ['General'];
  }, [categories, category, type]);

  const numAmount = parseFloat(amount) || 0;

  const applyAiSuggestion = (res: AiExpenseCategorizationResult) => {
    setCategory(res.category);
    setSubcategory(res.subcategory);
    setExpenseNature(res.expenseNature);
    setProjectName(res.suggestedProject || '');
    setMaterialCategory(res.suggestedMaterialCategory || '');
    if (res.suggestedTags.length > 0) {
      setSelectedTags((prev) => {
        const merged = [...prev];
        res.suggestedTags.forEach((tg) => {
          const normalized = tg.startsWith('#') ? tg : `#${tg}`;
          if (!merged.includes(normalized)) merged.push(normalized);
        });
        return merged;
      });
    }
    setAiAppliedBadge(true);
  };

  const runAiCategorization = async (forceApply: boolean, signal?: AbortSignal) => {
    const desc = description.trim();
    const payee = paidTo.trim();
    if (!desc && !payee) return;

    setIsAiCategorizing(true);
    setAiError(null);
    try {
      const catOptions = dynamicCategoriesForType.map((c: any) => ({
        name: c.name,
        subcategories: Array.isArray(c.subcategories) ? c.subcategories : ['General'],
      }));
      const res = await requestAiExpenseCategorization({
        description: desc,
        paidTo: payee,
        amount: numAmount,
        availableCategories: catOptions,
        availableProjects: activeProjects.map((p) => ({
          name: p.name,
          type: p.type,
          location: p.location,
        })),
        availableMaterialCategories: MATERIAL_EXPENSE_CATEGORIES,
        signal,
      });
      setAiSuggestion(res);
      if (forceApply || !userTouchedTaxonomyRef.current) {
        applyAiSuggestion(res);
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setAiError(err instanceof Error ? err.message : 'AI categorization unavailable');
    } finally {
      setIsAiCategorizing(false);
    }
  };

  // Automatic debounced AI categorization as the user types a description or payee
  useEffect(() => {
    if (!isAddTxModalOpen || type !== 'expense' || !autoCategorizeEnabled) return;
    const textLen = Math.max(description.trim().length, paidTo.trim().length);
    if (textLen < 5) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      runAiCategorization(false, controller.signal);
    }, 700);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [description, paidTo, type, isAddTxModalOpen, autoCategorizeEnabled]);
  const selectedAccount = accounts.find((a) => a.id === accountId) || accounts[0];
  const selectedToAccount = accounts.find((a) => a.id === toAccountId) || accounts[1];
  const selectedCreditCard = creditCards.find((c) => c.id === creditCardId) || creditCards[0];
  const selectedDebitCard = debitCards.find((d) => d.id === selectedDebitCardId) || debitCards[0];
  const selectedLoan = loans.find((l) => l.id === loanId) || loans[0];

  // Bank Balances: Cleared vs. Available (Cheque balance architecture)
  const clearedBankBalance = selectedAccount?.currentBalance || 0;
  const availableBankBalance = selectedAccount ? getAccountAvailableBalance(selectedAccount.id) : 0;
  const pendingChequesForAccount = selectedAccount ? getAccountPendingCheques(selectedAccount.id) : [];

  // Duplicate Check
  const duplicateMatch =
    numAmount > 0 && accountId && date
      ? checkDuplicateTransaction(numAmount, accountId, date, description || paidTo)
      : undefined;

  // Split calculation
  const methodSplitTotal = paymentSplits.reduce((sum, s) => sum + (parseFloat(s.amount as any) || 0), 0);
  const methodSplitDiff = Math.round((numAmount - methodSplitTotal) * 100) / 100;

  // Preset chip clicked
  const handleApplyShortcut = (shortcut: typeof QUICK_SHORTCUTS[0]) => {
    setType('expense');
    setAmount(shortcut.amount);
    setCategory(shortcut.category);
    setSubcategory(shortcut.subcategory);
    setPaidTo(shortcut.paidTo);
    setPaymentMethod(shortcut.method);
    setDescription(shortcut.desc);
    if (shortcut.method === 'cash') {
      const cashAcc = accounts.find((a) => a.accountType === 'cash');
      if (cashAcc) setAccountId(cashAcc.id);
    } else {
      const bankAcc = accounts.find((a) => a.accountType !== 'cash');
      if (bankAcc) setAccountId(bankAcc.id);
    }
  };

  // Receipt simulated upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      setReceiptUrl(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSimulateReceipt = () => {
    setReceiptFileName(`bill_proof_${paymentMethod.toUpperCase()}.svg`);
    const svgReceipt = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="480" viewBox="0 0 400 480" fill="#ffffff"><rect width="400" height="480" fill="#fcfaf7"/><rect x="20" y="20" width="360" height="440" rx="16" fill="#ffffff" stroke="#ece5db" stroke-width="2"/><text x="40" y="60" font-family="sans-serif" font-size="18" font-weight="bold" fill="#262422">PAYMENT PROOF / RECEIPT</text><text x="40" y="85" font-family="sans-serif" font-size="12" fill="#78716c">Payment Method: ${paymentMethod.toUpperCase()}</text><line x1="40" y1="105" x2="360" y2="105" stroke="#ece5db" stroke-width="1.5"/><text x="40" y="140" font-family="sans-serif" font-size="12" fill="#78716c">Amount Paid:</text><text x="360" y="140" text-anchor="end" font-family="sans-serif" font-size="18" font-weight="bold" fill="#262422">₹ ${numAmount || 2500}</text><text x="40" y="175" font-family="sans-serif" font-size="12" fill="#78716c">Paid To / Merchant:</text><text x="360" y="175" text-anchor="end" font-family="sans-serif" font-size="12" font-weight="bold" fill="#262422">${paidTo || 'Merchant'}</text><text x="40" y="210" font-family="sans-serif" font-size="12" fill="#78716c">Account / Card:</text><text x="360" y="210" text-anchor="end" font-family="sans-serif" font-size="12" font-weight="bold" fill="#262422">${paymentMethod === 'credit_card' ? selectedCreditCard?.name : selectedAccount?.name}</text><text x="40" y="245" font-family="sans-serif" font-size="12" fill="#78716c">Date:</text><text x="360" y="245" text-anchor="end" font-family="sans-serif" font-size="12" font-weight="bold" fill="#262422">${date}</text><rect x="40" y="280" width="320" height="70" rx="12" fill="#fae4be" fill-opacity="0.3" stroke="#fae4be"/><text x="60" y="315" font-family="sans-serif" font-size="12" font-weight="bold" fill="#3c2a1d">VERIFIED PAYMENT AUDIT</text><text x="60" y="335" font-family="sans-serif" font-size="10" fill="#78716c">Ref / Txn ID: DS-TXN-${Date.now().toString().slice(-6)}</text></svg>`;
    setReceiptUrl(`data:image/svg+xml;utf8,${encodeURIComponent(svgReceipt)}`);
  };

  const handleToggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleAddCustomTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && customTagInput.trim()) {
      e.preventDefault();
      let formatted = customTagInput.trim();
      if (!formatted.startsWith('#')) formatted = `#${formatted}`;
      if (!selectedTags.includes(formatted)) {
        setSelectedTags([...selectedTags, formatted]);
      }
      setCustomTagInput('');
    }
  };

  // Submit Handler
  const executeSave = (andAddAnother: boolean = false) => {
    if (isNaN(numAmount) || numAmount <= 0) return;

    if (type === 'loan_payment') {
      const pAmt = parseFloat(principalAmount) || 0;
      const iAmt = parseFloat(interestAmount) || 0;
      const fee = parseFloat(processingFee) || 0;

      addTransaction({
        date,
        type: 'loan_payment',
        amount: numAmount,
        accountId,
        category: 'Finance',
        subcategory: 'Loan Repayment',
        paidTo: selectedLoan?.bankName,
        description: description || `Loan Repayment for ${selectedLoan?.loanAccountNumber}`,
        referenceNumber,
        loanId,
        principalAmount: pAmt,
        interestAmount: iAmt,
        processingFee: fee,
        receiptUrl: receiptUrl || undefined,
        receiptFileName: receiptFileName || undefined,
        tags: selectedTags,
        familyMember,
      });
    } else if (type === 'adjustment') {
      addTransaction({
        date,
        type: 'adjustment',
        amount: numAmount,
        accountId,
        category: 'Adjustment',
        subcategory: adjustmentReason,
        description: description || `Balance Adjustment: ${adjustmentReason}`,
        referenceNumber,
        adjustmentType,
        tags: selectedTags,
      });
    } else if (type === 'transfer') {
      addTransaction({
        date,
        type: 'transfer',
        amount: numAmount,
        accountId,
        toAccountId,
        category: 'Transfer',
        subcategory: 'Account Transfer',
        description:
          description ||
          `Transfer from ${selectedAccount?.name} to ${selectedToAccount?.name}`,
        referenceNumber,
        receiptUrl: receiptUrl || undefined,
        receiptFileName: receiptFileName || undefined,
        tags: selectedTags,
        familyMember,
      });
    } else if (type === 'income') {
      addTransaction({
        date,
        type: 'income',
        amount: numAmount,
        accountId,
        category,
        subcategory,
        paidTo: paidTo || undefined,
        projectName: projectName || undefined,
        description: description || `${category} - ${subcategory}`,
        referenceNumber,
        receiptUrl: receiptUrl || undefined,
        receiptFileName: receiptFileName || undefined,
        tags: selectedTags,
        familyMember,
      });
    } else {
      // type === 'expense' (Prompt 9 Architecture)
      const effectiveAccId =
        paymentMethod === 'credit_card'
          ? accounts[0]?.id || accountId
          : paymentMethod === 'cash'
          ? accounts.find((a) => a.accountType === 'cash')?.id || accountId
          : accountId;

      addTransaction({
        date,
        type: 'expense',
        amount: numAmount,
        accountId: effectiveAccId,
        paymentMethod,
        paidTo: paidTo || undefined,
        expenseNature,
        projectName: projectName || undefined,
        materialCategory: materialCategory || undefined,
        category,
        subcategory,
        description: description || (paidTo ? `${paidTo} (${category})` : `${category} - ${subcategory}`),
        referenceNumber: referenceNumber || (paymentMethod === 'gpay' ? upiTxnId : undefined),
        receiptUrl: receiptUrl || undefined,
        receiptFileName: receiptFileName || undefined,

        // Payment method specific details
        creditCardId: paymentMethod === 'credit_card' ? creditCardId : undefined,
        upiDetails:
          paymentMethod === 'gpay'
            ? {
                upiApp,
                upiTxnId: upiTxnId || undefined,
              }
            : undefined,
        chequeDetails:
          paymentMethod === 'cheque'
            ? {
                chequeNumber,
                chequeDate,
                payee: chequePayee || paidTo || 'Payee',
                status: chequeStatus,
                clearedDate: chequeStatus === 'cleared' ? date : undefined,
                bankAccountId: accountId,
              }
            : undefined,
        debitCardDetails:
          paymentMethod === 'debit_card'
            ? {
                cardName: selectedDebitCard?.cardName || 'Debit Card',
                lastFourDigits: selectedDebitCard?.lastFourDigits,
                linkedAccountId: accountId,
                authCode: debitAuthCode || undefined,
              }
            : undefined,

        // Split Payment across multiple methods
        isPaymentSplit: isMethodSplit,
        paymentSplits: isMethodSplit ? paymentSplits : undefined,

        // Category-wise split
        isSplit: isCategorySplit,
        splitDetails: isCategorySplit ? splitItems : undefined,

        // Privacy
        privacyLevel,
        isPrivate: privacyLevel !== 'normal',
        tags: selectedTags,
        familyMember,
      });
    }

    if (andAddAnother) {
      setAmount('');
      setDescription('');
      setPaidTo('');
      setProjectName('');
      setMaterialCategory('');
      setAiSuggestion(null);
      setAiAppliedBadge(false);
      userTouchedTaxonomyRef.current = false;
      setUpiTxnId('');
      setDebitAuthCode('');
      setReferenceNumber('');
      setReceiptUrl('');
      setReceiptFileName('');
    } else {
      setIsAddTxModalOpen(false);
      setAmount('');
      setDescription('');
      setPaidTo('');
      setProjectName('');
      setMaterialCategory('');
      setAiSuggestion(null);
      setAiAppliedBadge(false);
      userTouchedTaxonomyRef.current = false;
      setUpiTxnId('');
      setReferenceNumber('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSave(false);
  };

  // Fixed Sidebar for Multi-Layout
  const sidebarContent = (
    <div className="space-y-4">
      {/* Duplicate Warning */}
      {duplicateMatch && (
        <div className="p-3 bg-amber-50 border border-amber-300 rounded-2xl text-xs space-y-1 text-amber-900">
          <div className="flex items-center gap-1.5 font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Duplicate Warning</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            A matching transaction of <strong>{formatRupee(duplicateMatch.amount)}</strong> was already recorded on{' '}
            <strong>{duplicateMatch.date}</strong> ({duplicateMatch.description}).
          </p>
        </div>
      )}

      {/* Financial Position Preview Card */}
      <div className="bg-white p-4 rounded-2xl border border-[#ece5db] space-y-3">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] block">
          Real-Time Account Position
        </span>

        {type === 'expense' && paymentMethod === 'cheque' ? (
          // Cheque Dual Balance Display (Prompt 9 Architecture)
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#78716c]">Bank Account</span>
              <span className="font-bold text-[#262422]">{selectedAccount?.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#78716c]">Cleared Bank Balance</span>
              <span className="font-bold text-[#262422]">{formatRupee(clearedBankBalance)}</span>
            </div>
            <div className="flex items-center justify-between text-amber-700">
              <span>Cheque Deduction (Pending)</span>
              <span className="font-bold">- {formatRupee(numAmount)}</span>
            </div>
            <div className="pt-2 border-t border-[#ece5db] flex items-center justify-between">
              <span className="font-black text-[#262422]">Projected Available Balance</span>
              <span className="font-black text-emerald-700">
                {formatRupee(Math.max(0, availableBankBalance - (chequeStatus === 'issued' ? numAmount : 0)))}
              </span>
            </div>
            <div className="p-2 bg-amber-50 border border-amber-200 rounded-xl text-[10px] text-amber-900 leading-tight">
              {chequeStatus === 'issued'
                ? 'Cheque issued: Cleared Bank Balance stays at ₹' +
                  clearedBankBalance.toLocaleString('en-IN') +
                  ' until cleared by bank. Available balance is reduced now.'
                : 'Cheque cleared: Cleared Bank Balance is debited immediately.'}
            </div>
          </div>
        ) : type === 'expense' && paymentMethod === 'credit_card' ? (
          // Credit Card Position Display
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#78716c]">Credit Card</span>
              <span className="font-bold text-[#262422]">{selectedCreditCard?.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#78716c]">Current Outstanding</span>
              <span className="font-bold text-rose-700">
                {formatRupee(selectedCreditCard?.currentOutstanding || 0)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#78716c]">Charge Amount</span>
              <span className="font-bold text-rose-600">+ {formatRupee(numAmount)}</span>
            </div>
            <div className="pt-2 border-t border-[#ece5db] flex items-center justify-between">
              <span className="font-black text-[#262422]">New Outstanding</span>
              <span className="font-black text-rose-700">
                {formatRupee((selectedCreditCard?.currentOutstanding || 0) + numAmount)}
              </span>
            </div>
            <div className="p-2 bg-blue-50 border border-blue-200 rounded-xl text-[10px] text-blue-900 leading-tight">
              💳 Credit card purchases increase liability and do NOT debit your bank account now. Bill payment later is a Transfer, not a duplicate expense.
            </div>
          </div>
        ) : type === 'expense' && paymentMethod === 'cash' ? (
          // Cash in Hand Position Display
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#78716c]">Wallet</span>
              <span className="font-bold text-[#262422]">{selectedAccount?.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#78716c]">Opening Cash Balance</span>
              <span className="font-bold text-[#262422]">{formatRupee(selectedAccount?.currentBalance || 0)}</span>
            </div>
            <div className="flex items-center justify-between text-rose-600">
              <span>Cash Expense</span>
              <span className="font-bold">- {formatRupee(numAmount)}</span>
            </div>
            <div className="pt-2 border-t border-[#ece5db] flex items-center justify-between">
              <span className="font-black text-[#262422]">Remaining Cash</span>
              <span className="font-black text-[#262422]">
                {formatRupee((selectedAccount?.currentBalance || 0) - numAmount)}
              </span>
            </div>
          </div>
        ) : (
          // Bank / GPay Account Position
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#78716c]">Account</span>
              <span className="font-bold text-[#262422]">{selectedAccount?.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#78716c]">Opening Balance</span>
              <span className="font-bold text-[#262422]">{formatRupee(selectedAccount?.currentBalance || 0)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#78716c]">Transaction</span>
              <span className={`font-bold ${type === 'income' ? 'text-emerald-700' : 'text-rose-600'}`}>
                {type === 'income' ? '+' : '-'} {formatRupee(numAmount)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#ece5db] flex items-center justify-between">
              <span className="font-black text-[#262422]">Closing Balance</span>
              <span className="font-black text-[#262422]">
                {formatRupee(
                  type === 'income'
                    ? (selectedAccount?.currentBalance || 0) + numAmount
                    : (selectedAccount?.currentBalance || 0) - numAmount
                )}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Accounting Standard Explanatory Box */}
      <div className="bg-[#fbf3e1] p-3.5 rounded-[20px] border border-[#f0e0be] space-y-1.5 text-xs text-[#7c6131]">
        <div className="flex items-center gap-1.5 font-bold text-[#5e481b]">
          <ShieldCheck className="w-4 h-4 text-[#1d5235] shrink-0" />
          <span>Accounting Standard</span>
        </div>
        <p className="text-[11px] leading-relaxed">
          {paymentMethod === 'gpay' &&
            'GPay is a payment channel, not a bank. The amount is debited directly from your selected bank account.'}
          {paymentMethod === 'cash' &&
            'Cash payments reduce physical cash in hand. Withdrawing from an ATM is a Transfer, not an expense.'}
          {paymentMethod === 'credit_card' &&
            'Credit purchases accumulate on your card statement. When settling later, record a Credit Card bill transfer.'}
          {paymentMethod === 'cheque' &&
            'Issued cheques lower Available Balance immediately while Cleared Balance reconciles when passed by the bank.'}
        </p>
      </div>

      {/* Quick Presets */}
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6b655e] block mb-1.5">
          Quick Amount Presets
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {[100, 500, 1000, 2000, 2500, 5000, 10000, 15000].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAmount(preset.toString())}
              className="py-1.5 px-2 text-[11px] font-bold tabular-nums bg-white hover:bg-[#fbf3e1] text-[#5e481b] border border-[#ebe4d8] hover:border-[#f0e0be] rounded-full transition-colors text-center"
            >
              +{preset >= 1000 ? `${preset / 1000}k` : preset}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isAddTxModalOpen}
      onClose={() => setIsAddTxModalOpen(false)}
      title="Add Transaction"
      subtitle="One unified screen with separate Payment Method and Paid From Account tracking"
      icon={<FileText className="w-4 h-4" />}
      sidebar={sidebarContent}
      defaultWidth="wide"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Quick Shortcut Chips (Top Bar) */}
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6b655e] block mb-1.5">
            Quick Entry Shortcuts (1-Click Fill)
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {QUICK_SHORTCUTS.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyShortcut(s)}
                className="px-3 py-1.5 rounded-full bg-[#fbf3e1] hover:bg-[#f5e6c5] text-[#5e481b] border border-[#f0e0be] text-xs font-bold whitespace-nowrap transition-colors shadow-2xs"
              >
                {s.label} <span className="font-black tabular-nums text-[#1e1e24]">₹{parseInt(s.amount).toLocaleString('en-IN')}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 5 Transaction Modes: Income | Expense | Transfer | Loan Payment | Adjustment */}
        <div>
          <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1.5">
            Transaction Mode (5 Options)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1.5 bg-white rounded-full text-xs font-bold border border-[#ebe4d8]">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`flex items-center justify-center gap-1 py-2 rounded-full transition-colors ${
                type === 'expense'
                  ? 'bg-[#fdecef] border border-[#f6cad3] text-[#881d38] shadow-2xs font-black'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>Expense</span>
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`flex items-center justify-center gap-1 py-2 rounded-full transition-colors ${
                type === 'income'
                  ? 'bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] shadow-2xs font-black'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Income</span>
            </button>
            <button
              type="button"
              onClick={() => setType('transfer')}
              className={`flex items-center justify-center gap-1 py-2 rounded-full transition-colors ${
                type === 'transfer'
                  ? 'bg-[#eef5fc] border border-[#d0e2f4] text-[#1d4870] shadow-2xs font-black'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Transfer</span>
            </button>
            <button
              type="button"
              onClick={() => setType('loan_payment')}
              className={`flex items-center justify-center gap-1 py-2 rounded-full transition-colors ${
                type === 'loan_payment'
                  ? 'bg-[#f2edfc] border border-[#ddd3f5] text-[#482a82] shadow-2xs font-black'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Loan Payment</span>
            </button>
            <button
              type="button"
              onClick={() => setType('adjustment')}
              className={`flex items-center justify-center gap-1 py-2 rounded-full transition-colors ${
                type === 'adjustment'
                  ? 'bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] shadow-2xs font-black'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Adjustment</span>
            </button>
          </div>
        </div>

        {/* Amount & Date (Common) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
              Amount (₹) *
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#6b655e]">
                ₹
              </span>
              <input
                type="number"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="2,500.00"
                className="w-full pl-8 pr-4 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] rounded-2xl text-base font-black tabular-nums text-[#1e1e24] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
              Date *
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold text-[#1e1e24]"
            />
          </div>
        </div>

        {/* -------------------- EXPENSE SPECIFIC: PAYMENT METHOD ARCHITECTURE (Prompt 9) -------------------- */}
        {type === 'expense' && (
          <div className="bg-white p-4 rounded-[22px] border border-[#ebe4d8] space-y-4">
            {/* Payment Method Selector: [ GPay ] [ Cash ] [ Debit Card ] [ Credit Card ] [ Cheque ] */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[11px] font-black text-[#1e1e24] uppercase tracking-wider">
                  Payment Method Selection
                </label>
                <button
                  type="button"
                  onClick={() => setIsMethodSplit(!isMethodSplit)}
                  className={`flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                    isMethodSplit
                      ? 'bg-[#111115] text-white border-[#111115]'
                      : 'bg-[#fdfbf8] text-[#6b655e] border-[#ebe4d8] hover:bg-[#f2ece2]'
                  }`}
                >
                  <Split className="w-3 h-3" />
                  <span>{isMethodSplit ? 'Split Payment: Active' : 'Split Across Methods'}</span>
                </button>
              </div>

              {!isMethodSplit ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 bg-[#fdfbf8] rounded-full border border-[#ebe4d8] text-xs font-bold">
                  {/* GPay */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('gpay')}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-full transition-colors ${
                      paymentMethod === 'gpay'
                        ? 'bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc] shadow-2xs font-black'
                        : 'text-[#6b655e] hover:bg-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>GPay / UPI</span>
                  </button>

                  {/* Cash */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-full transition-colors ${
                      paymentMethod === 'cash'
                        ? 'bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be] shadow-2xs font-black'
                        : 'text-[#6b655e] hover:bg-white'
                    }`}
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>Cash</span>
                  </button>

                  {/* Debit Card */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('debit_card')}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-full transition-colors ${
                      paymentMethod === 'debit_card'
                        ? 'bg-[#eef5fc] text-[#1d4870] border border-[#d0e2f4] shadow-2xs font-black'
                        : 'text-[#6b655e] hover:bg-white'
                    }`}
                  >
                    <CreditCardIcon className="w-3.5 h-3.5" />
                    <span>Debit Card</span>
                  </button>

                  {/* Credit Card */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('credit_card')}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-full transition-colors ${
                      paymentMethod === 'credit_card'
                        ? 'bg-[#f2edfc] text-[#482a82] border border-[#ddd3f5] shadow-2xs font-black'
                        : 'text-[#6b655e] hover:bg-white'
                    }`}
                  >
                    <CreditCardIcon className="w-3.5 h-3.5" />
                    <span>Credit Card</span>
                  </button>

                  {/* Cheque */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cheque')}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-full transition-colors ${
                      paymentMethod === 'cheque'
                        ? 'bg-[#fdf0e8] text-[#6e2d18] border border-[#f2d6c4] shadow-2xs font-black'
                        : 'text-[#6b655e] hover:bg-white'
                    }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>Cheque</span>
                  </button>
                </div>
              ) : (
                /* Split Payment across multiple methods */
                <div className="bg-[#fdfbf8] p-3.5 rounded-[20px] border border-[#f0e0be] space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#262422]">Multiple Payment Splits</span>
                    <span
                      className={`font-black ${
                        methodSplitDiff === 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {methodSplitDiff === 0
                        ? '✓ Balanced'
                        : `Difference: ₹${methodSplitDiff.toLocaleString('en-IN')}`}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {paymentSplits.map((split, idx) => (
                      <div
                        key={split.id}
                        className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2 bg-[#fcfaf7] rounded-xl border border-[#ece5db] text-xs"
                      >
                        <select
                          value={split.method}
                          onChange={(e) => {
                            const val = e.target.value as ExpensePaymentMethod;
                            setPaymentSplits((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, method: val } : s))
                            );
                          }}
                          className="px-2 py-1 bg-white border border-[#ece5db] rounded-lg font-bold text-[#262422]"
                        >
                          <option value="gpay">GPay / UPI</option>
                          <option value="cash">Cash</option>
                          <option value="debit_card">Debit Card</option>
                          <option value="credit_card">Credit Card</option>
                          <option value="cheque">Cheque</option>
                        </select>

                        {split.method === 'credit_card' ? (
                          <select
                            value={split.creditCardId || creditCards[0]?.id}
                            onChange={(e) => {
                              const cc = e.target.value;
                              setPaymentSplits((prev) =>
                                prev.map((s, i) => (i === idx ? { ...s, creditCardId: cc } : s))
                              );
                            }}
                            className="flex-1 px-2 py-1 bg-white border border-[#ece5db] rounded-lg font-bold text-[#262422]"
                          >
                            {creditCards.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <select
                            value={split.accountId || accounts[0]?.id}
                            onChange={(e) => {
                              const acc = e.target.value;
                              setPaymentSplits((prev) =>
                                prev.map((s, i) => (i === idx ? { ...s, accountId: acc } : s))
                              );
                            }}
                            className="flex-1 px-2 py-1 bg-white border border-[#ece5db] rounded-lg font-bold text-[#262422]"
                          >
                            {accounts.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        )}

                        <div className="relative w-28">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-bold text-[#78716c]">
                            ₹
                          </span>
                          <input
                            type="number"
                            value={split.amount}
                            onChange={(e) => {
                              const amt = parseFloat(e.target.value) || 0;
                              setPaymentSplits((prev) =>
                                prev.map((s, i) => (i === idx ? { ...s, amount: amt } : s))
                              );
                            }}
                            className="w-full pl-5 pr-2 py-1 bg-white border border-[#ece5db] rounded-lg font-bold text-[#262422]"
                          />
                        </div>

                        {paymentSplits.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPaymentSplits(paymentSplits.filter((_, i) => i !== idx))
                            }
                            className={`${DELETE_CIRCLE_BTN} shrink-0`}
                            title="Remove split"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setPaymentSplits([
                        ...paymentSplits,
                        {
                          id: `ps_${Date.now()}`,
                          method: 'cash',
                          amount: 0,
                          accountId: accounts.find((a) => a.accountType === 'cash')?.id,
                        },
                      ])
                    }
                    className="flex items-center gap-1 text-xs font-bold text-amber-900 hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Split Method</span>
                  </button>
                </div>
              )}
            </div>

            {/* DYNAMIC FORM FIELDS PER METHOD (Prompt 9 Requirements A, B, C, D, E) */}
            {!isMethodSplit && (
              <div className="space-y-3 pt-2 border-t border-[#ece5db]">
                {/* 🟢 A. GPay / UPI */}
                {paymentMethod === 'gpay' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                        UPI App
                      </label>
                      <CustomDropdown
                        value={upiApp}
                        onChange={(val) => setUpiApp(val as UpiAppType)}
                        options={UPI_APPS.map((app) => ({ value: app, label: app }))}
                        placeholder="Select UPI app..."
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                        Paid From Bank Account *
                      </label>
                      <CustomDropdown
                        value={accountId}
                        onChange={(val) => setAccountId(val)}
                        options={accounts
                          .filter((a) => a.accountType !== 'cash')
                          .map((acc) => ({
                            value: acc.id,
                            label: acc.name,
                            description: `Bal: ${formatRupee(acc.currentBalance)}`,
                            badge: acc.accountType
                          }))}
                        placeholder="Select bank account..."
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                        UPI Txn ID (Optional)
                      </label>
                      <input
                        type="text"
                        value={upiTxnId}
                        onChange={(e) => setUpiTxnId(e.target.value)}
                        placeholder="UPI/23491/SBI/..."
                        className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-xl text-xs font-medium text-[#262422]"
                      />
                    </div>
                  </div>
                )}

                {/* 🟡 B. Cash Payment */}
                {paymentMethod === 'cash' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                        Cash Wallet
                      </label>
                      <CustomDropdown
                        value={accountId}
                        onChange={(val) => setAccountId(val)}
                        options={accounts
                          .filter((a) => a.accountType === 'cash')
                          .map((acc) => ({
                            value: acc.id,
                            label: acc.name,
                            description: `Balance: ${formatRupee(acc.currentBalance)}`
                          }))}
                        placeholder="Select cash wallet..."
                      />
                    </div>

                    <div className="flex items-center justify-between p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-950">
                      <div>
                        <span className="font-bold block">Need Cash from Bank?</span>
                        <span className="text-[10px] text-amber-800">
                          Withdrawal is a Transfer, not an expense.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setType('transfer')}
                        className="px-2.5 py-1 bg-amber-200 text-amber-900 rounded-lg font-bold text-[11px] hover:bg-amber-300"
                      >
                        Record ATM Transfer
                      </button>
                    </div>
                  </div>
                )}

                {/* 🔵 C. Debit Card Payment */}
                {paymentMethod === 'debit_card' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                        Select Debit Card
                      </label>
                      <CustomDropdown
                        value={selectedDebitCardId}
                        onChange={(val) => setSelectedDebitCardId(val)}
                        options={debitCards.map((card) => ({
                          value: card.id,
                          label: `${card.cardName} ••${card.lastFourDigits}`,
                          description: card.bankName
                        }))}
                        placeholder="Select debit card..."
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                        Linked Bank Account
                      </label>
                      <div className="px-3 py-2 bg-[#f4efe8] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]">
                        {selectedAccount?.name} ({formatRupee(selectedAccount?.currentBalance || 0)})
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                        Transaction Ref / Auth Code
                      </label>
                      <input
                        type="text"
                        value={debitAuthCode}
                        onChange={(e) => setDebitAuthCode(e.target.value)}
                        placeholder="AUTH-94218"
                        className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-xl text-xs font-medium text-[#262422]"
                      />
                    </div>
                  </div>
                )}

                {/* 🟣 D. Credit Card Payment */}
                {paymentMethod === 'credit_card' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                        Credit Card *
                      </label>
                      <CustomDropdown
                        value={creditCardId}
                        onChange={(val) => setCreditCardId(val)}
                        options={creditCards.map((c) => ({
                          value: c.id,
                          label: `${c.name} ••${c.lastFourDigits}`,
                          description: `Avail: ${formatRupee(c.availableLimit)} / ${formatRupee(c.creditLimit)}`,
                          badge: `Due: ${c.paymentDueDateDay}th`
                        }))}
                        placeholder="Select credit card..."
                      />
                    </div>

                    <div className="p-2.5 bg-purple-50 rounded-xl border border-purple-200 text-xs text-purple-950 flex flex-col justify-center">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">Billing Cycle:</span>
                        <span>
                          {selectedCreditCard?.statementDateDay || 15}th – Next Due: Day{' '}
                          {selectedCreditCard?.paymentDueDateDay || 5}
                        </span>
                      </div>
                      <span className="text-[10px] text-purple-800 mt-0.5">
                        Increases card liability; settling later is recorded as a Bill Payment transfer.
                      </span>
                    </div>
                  </div>
                )}

                {/* 🟠 E. Cheque Payment */}
                {paymentMethod === 'cheque' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                          Bank Account (Drawer) *
                        </label>
                        <CustomDropdown
                          value={accountId}
                          onChange={(val) => setAccountId(val)}
                          options={accounts
                            .filter((a) => a.accountType !== 'cash')
                            .map((acc) => ({
                              value: acc.id,
                              label: acc.name,
                              description: `Cleared: ${formatRupee(acc.currentBalance)}`,
                              badge: acc.accountType
                            }))}
                          placeholder="Select bank account..."
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                          Cheque Number *
                        </label>
                        <input
                          type="text"
                          required
                          value={chequeNumber}
                          onChange={(e) => setChequeNumber(e.target.value)}
                          placeholder="452101"
                          className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                          Cheque Date *
                        </label>
                        <input
                          type="date"
                          required
                          value={chequeDate}
                          onChange={(e) => setChequeDate(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                          Payee / Beneficiary Name *
                        </label>
                        <input
                          type="text"
                          value={chequePayee || paidTo}
                          onChange={(e) => {
                            setChequePayee(e.target.value);
                            setPaidTo(e.target.value);
                          }}
                          placeholder="e.g. Sharma Electricals"
                          className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-xl text-xs font-medium text-[#262422]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                          Cheque Clearance Status
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 p-1 bg-white border border-[#ece5db] rounded-xl text-[11px] sm:text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => setChequeStatus('issued')}
                            className={`py-1 rounded-lg transition-all ${
                              chequeStatus === 'issued'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs'
                                : 'text-[#78716c] hover:bg-[#f4efe8]'
                            }`}
                          >
                            Issued (Pending)
                          </button>
                          <button
                            type="button"
                            onClick={() => setChequeStatus('cleared')}
                            className={`py-1 rounded-lg transition-all ${
                              chequeStatus === 'cleared'
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 shadow-2xs'
                                : 'text-[#78716c] hover:bg-[#f4efe8]'
                            }`}
                          >
                            Cleared
                          </button>
                          <button
                            type="button"
                            onClick={() => setChequeStatus('bounced')}
                            className={`py-1 rounded-lg transition-all ${
                              chequeStatus === 'bounced'
                                ? 'bg-rose-100 text-rose-900 border border-rose-300 shadow-2xs'
                                : 'text-[#78716c] hover:bg-[#f4efe8]'
                            }`}
                          >
                            Bounced
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* -------------------- TRANSFER VIEW -------------------- */}
        {type === 'transfer' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-white rounded-[22px] border border-[#ebe4d8]">
            <div>
              <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
                From Account (Debit) *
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
                placeholder="Select debit account..."
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
                To Account (Credit) *
              </label>
              <CustomDropdown
                value={toAccountId}
                onChange={(val) => setToAccountId(val)}
                options={accounts.map((acc) => ({
                  value: acc.id,
                  label: acc.name,
                  description: `Bal: ${formatRupee(acc.currentBalance)}`,
                  badge: acc.accountType
                }))}
                placeholder="Select credit account..."
              />
            </div>
          </div>
        )}

        {/* -------------------- LOAN PAYMENT BREAKDOWN -------------------- */}
        {type === 'loan_payment' && (
          <div className="p-4 bg-white rounded-[22px] border border-[#ebe4d8] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
                  Select Loan *
                </label>
                <CustomDropdown
                  value={loanId}
                  onChange={(val) => setLoanId(val)}
                  options={loans.map((l) => ({
                    value: l.id,
                    label: `${l.bankName} (${l.loanAccountNumber})`,
                    description: `Bal: ${formatRupee(l.outstandingPrincipal)}`,
                    badge: l.type
                  }))}
                  placeholder="Select loan..."
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
                  Debit Account *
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">Principal (₹)</label>
                <input
                  type="number"
                  value={principalAmount}
                  onChange={(e) => setPrincipalAmount(e.target.value)}
                  placeholder="Reduces liability"
                  className="w-full px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">Interest (₹)</label>
                <input
                  type="number"
                  value={interestAmount}
                  onChange={(e) => setInterestAmount(e.target.value)}
                  placeholder="Treated as Expense"
                  className="w-full px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">Fee / Other (₹)</label>
                <input
                  type="number"
                  value={processingFee}
                  onChange={(e) => setProcessingFee(e.target.value)}
                  placeholder="Charges"
                  className="w-full px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-bold tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

                {/* -------------------- DESCRIPTION & AI AUTO-CATEGORIZER -------------------- */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider">
                        Description / Memo
                      </label>
                      {type === 'expense' && (
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1 text-[10px] font-semibold text-[#6b655e] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={autoCategorizeEnabled}
                              onChange={(e) => setAutoCategorizeEnabled(e.target.checked)}
                              className="accent-[#111115]"
                            />
                            <span>Auto AI</span>
                          </label>
                          <button
                            type="button"
                            disabled={isAiCategorizing || (!description.trim() && !paidTo.trim())}
                            onClick={() => runAiCategorization(true)}
                            className="px-3 py-1 rounded-full bg-[#111115] hover:bg-black disabled:opacity-45 text-white text-[10px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                          >
                            <Sparkles className="w-3 h-3 text-[#fbf3e1]" />
                            <span>{isAiCategorizing ? 'Analyzing...' : 'AI Categorize'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g. 20 bags vermicompost for Green Valley villa, drip pipes, petrol..."
                      className="w-full px-3.5 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-medium text-[#1e1e24]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1">
                      Expense Nature
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-1 bg-white border border-[#ebe4d8] rounded-full text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => {
                          userTouchedTaxonomyRef.current = true;
                          setExpenseNature('personal');
                        }}
                        className={`py-1.5 rounded-full transition-colors ${
                          expenseNature === 'personal'
                            ? 'bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be] shadow-2xs'
                            : 'text-[#6b655e]'
                        }`}
                      >
                        Personal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          userTouchedTaxonomyRef.current = true;
                          setExpenseNature('business');
                        }}
                        className={`py-1.5 rounded-full transition-colors ${
                          expenseNature === 'business'
                            ? 'bg-[#111115] text-white shadow-2xs'
                            : 'text-[#6b655e]'
                        }`}
                      >
                        Business
                      </button>
                    </div>
                  </div>
                </div>

                {/* AI Suggestion Feedback Banner for Expenses */}
                {type === 'expense' && (isAiCategorizing || aiSuggestion || aiError) && (
                  <div className="p-3.5 rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8] text-xs space-y-1.5">
                    {isAiCategorizing ? (
                      <div className="flex items-center gap-2 text-[#6b655e] font-semibold">
                        <Sparkles className="w-3.5 h-3.5 text-[#6b5122] animate-pulse shrink-0" />
                        <span>Analyzing expense description for category, project site &amp; material type...</span>
                      </div>
                    ) : aiError ? (
                      <div className="text-[#9b2c43] font-semibold">{aiError}</div>
                    ) : aiSuggestion ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#1e1e24]">
                            <Sparkles className="w-3.5 h-3.5 text-[#6b5122] shrink-0" />
                            <span>
                              AI Suggestion ({aiSuggestion.confidence}%): {aiSuggestion.category} ·{' '}
                              {aiSuggestion.subcategory}
                            </span>
                            {aiSuggestion.suggestedProject && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#1d5235]">
                                  Project: {aiSuggestion.suggestedProject}
                                </span>
                              </>
                            )}
                            {aiSuggestion.suggestedMaterialCategory && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#1d4870]">
                                  Material: {aiSuggestion.suggestedMaterialCategory}
                                </span>
                              </>
                            )}
                          </div>
                          {aiSuggestion.reason && (
                            <div className="text-[11px] text-[#6b655e]">{aiSuggestion.reason}</div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            userTouchedTaxonomyRef.current = false;
                            applyAiSuggestion(aiSuggestion);
                          }}
                          className="px-3 py-1 rounded-full bg-[#111115] hover:bg-black text-white text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors"
                        >
                          {aiAppliedBadge ? 'Applied' : 'Apply Suggestion'}
                        </button>
                      </div>
                    ) : null}
                  </div>
                )}

        {/* -------------------- TAXONOMY & METADATA -------------------- */}
        {(type === 'expense' || type === 'income') && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                  Category *
                </label>
                <CustomDropdown
                  value={category}
                  onChange={(newCat) => {
                    userTouchedTaxonomyRef.current = true;
                    setAiAppliedBadge(false);
                    setCategory(newCat);
                    const matched = categories.find((c) => c.name.toLowerCase() === newCat.toLowerCase());
                    if (matched && matched.subcategories.length > 0) {
                      setSubcategory(matched.subcategories[0]);
                    } else {
                      const subList =
                        type === 'expense' ? EXPENSE_TAXONOMY[newCat] : INCOME_TAXONOMY[newCat];
                      setSubcategory(subList?.[0] || 'General');
                    }
                  }}
                  options={dynamicCategoriesForType.map((cat: any) => ({
                    value: cat.name,
                    label: cat.name,
                    badge: cat.icon || undefined
                  }))}
                  placeholder="Select category..."
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                  Subcategory
                </label>
                <CustomDropdown
                  value={subcategory}
                  onChange={(sub) => {
                    userTouchedTaxonomyRef.current = true;
                    setAiAppliedBadge(false);
                    setSubcategory(sub);
                  }}
                  options={activeSubcategoryList.map((sub: string) => ({
                    value: sub,
                    label: sub
                  }))}
                  placeholder="Select subcategory..."
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                  Paid To / Payee / Merchant
                </label>
                <input
                  type="text"
                  value={paidTo}
                  onChange={(e) => setPaidTo(e.target.value)}
                  placeholder="e.g. Petrol Bunk, Sharma Electricals"
                  className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-medium text-[#262422]"
                />
              </div>
            </div>

            {(type === 'expense' || type === 'income') && (
              <div className={`grid grid-cols-1 ${type === 'expense' ? 'sm:grid-cols-2' : ''} gap-3`}>
                <div>
                  <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                    Project / Work Site {type === 'expense' ? '(AI or Manual)' : '(For Project P&L)'}
                  </label>
                  <select
                    value={projectName}
                    onChange={(e) => {
                      userTouchedTaxonomyRef.current = true;
                      setProjectName(e.target.value);
                    }}
                    className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-semibold text-[#262422] outline-none"
                  >
                    <option value="">— No Specific Project —</option>
                    {activeProjects.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name} ({p.type})
                      </option>
                    ))}
                  </select>
                </div>

                {type === 'expense' && (
                  <div>
                    <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
                      Material Category (AI or Manual)
                    </label>
                    <select
                      value={materialCategory}
                      onChange={(e) => {
                        userTouchedTaxonomyRef.current = true;
                        setMaterialCategory(e.target.value);
                      }}
                      className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-semibold text-[#262422] outline-none"
                    >
                      <option value="">— Not Material-Specific —</option>
                      {MATERIAL_EXPENSE_CATEGORIES.map((mat) => (
                        <option key={mat} value={mat}>
                          {mat}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Privacy Selector for Expenses (Normal / 🔒 Private) */}
        {type === 'expense' && (
          <div className="bg-white p-3.5 rounded-[20px] border border-[#ebe4d8] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-bold text-[#1e1e24] block">Privacy &amp; Security</span>
              <span className="text-[10px] text-[#6b655e]">
                {privacyLevel === 'normal'
                  ? 'Normal — visible in all standard reports'
                  : privacyLevel === 'hidden_details'
                  ? 'Hidden Details — totals counted, memo masked'
                  : 'Private Vault — viewable only inside PIN-locked Vault'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPrivacyLevel('normal')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  privacyLevel === 'normal'
                    ? 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]'
                    : 'bg-[#fdfbf8] text-[#6b655e] border-[#ebe4d8]'
                }`}
              >
                Normal
              </button>
              <button
                type="button"
                onClick={() => setPrivacyLevel('hidden_details')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  privacyLevel === 'hidden_details'
                    ? 'bg-[#fbf3e1] text-[#5e481b] border-[#f0e0be]'
                    : 'bg-[#fdfbf8] text-[#6b655e] border-[#ebe4d8]'
                }`}
              >
                Mask Details
              </button>
              <button
                type="button"
                onClick={() => setPrivacyLevel('private_vault')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  privacyLevel === 'private_vault'
                    ? 'bg-[#fdecef] text-[#881d38] border-[#f6cad3]'
                    : 'bg-[#fdfbf8] text-[#6b655e] border-[#ebe4d8]'
                }`}
              >
                Secret Vault
              </button>
            </div>
          </div>
        )}

        {/* Receipt Upload & Tags Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-white rounded-[20px] border border-[#ebe4d8] text-xs">
          <div>
            <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
              Receipt / Bill Attachment
            </label>
            <div className="flex items-center gap-2">
              <label className="cursor-pointer flex items-center gap-1.5 px-3.5 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] rounded-full font-bold text-[#1e1e24] hover:bg-[#fbf3e1] transition-colors">
                <Upload className="w-3.5 h-3.5 text-[#1d5235]" />
                <span>{receiptFileName ? 'Change Receipt' : 'Upload File'}</span>
                <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
              </label>
              <button
                type="button"
                onClick={handleSimulateReceipt}
                className="px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] rounded-full font-bold text-[#6b655e] hover:text-[#1e1e24] transition-colors"
              >
                Sample Bill
              </button>
              {receiptFileName && (
                <span className="text-[10px] text-[#1d5235] truncate max-w-[120px] font-bold">
                  ✓ {receiptFileName}
                </span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
              Tags &amp; Family Member
            </label>
            <div className="flex items-center gap-2">
              <CustomDropdown
                value={familyMember}
                onChange={(val) => setFamilyMember(val as FamilyMember)}
                options={FAMILY_MEMBERS.map((m) => ({ value: m, label: m }))}
                width="w-36"
                placeholder="Family member..."
              />
              <input
                type="text"
                value={customTagInput}
                onChange={(e) => setCustomTagInput(e.target.value)}
                onKeyDown={handleAddCustomTag}
                placeholder="Add tag (Press Enter)..."
                className="flex-1 px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-full text-xs"
              />
            </div>
            {selectedTags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {selectedTags.map((tg) => (
                  <span
                    key={tg}
                    onClick={() => handleToggleTag(tg)}
                    className="cursor-pointer px-2.5 py-0.5 bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] rounded-full text-[10px] font-bold"
                  >
                    {tg} ×
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="pt-3 border-t border-[#ebe4d8] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setIsAddTxModalOpen(false)}
            className="px-4 py-2 text-xs font-bold text-[#6b655e] bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => executeSave(true)}
              className="px-4 py-2 text-xs font-bold bg-[#fbf3e1] hover:bg-[#f5e6c5] text-[#5e481b] rounded-full border border-[#f0e0be] transition-colors"
            >
              Save &amp; Add Another
            </button>
            <button
              type="submit"
              className="px-6 py-2 text-xs font-black bg-[#111115] hover:bg-black text-white rounded-full shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Save Transaction</span>
            </button>
          </div>
        </div>
      </form>
    </RightDrawerModal>
  );
};
