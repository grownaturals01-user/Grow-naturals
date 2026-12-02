import React, { useState, useMemo } from 'react';
import { BatchPaymentModal } from './BatchPaymentModal';
import {
  Receipt,
  Plus,
  Search,
  Filter,
  Download,
  Check,
  Calendar,
  Trash2,
  Paperclip,
  Tag,
  ArrowRightLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Pencil,
  Zap,
  Upload,
  User,
  CreditCard as CreditCardIcon,
  Smartphone,
  Wallet,
  CheckSquare,
  Split,
  AlertCircle,
  Building2,
  CheckCircle2,
  XCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Transaction, TransactionType, ExpensePaymentMethod } from '../../types/finance';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import { EditExpenseModal } from '../IncomeExpense/EditExpenseModal';
import { ReceiptViewerModal } from '../Common/ReceiptViewerModal';
import { CustomDropdown } from '../Common/CustomDropdown';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  NEUTRAL_PILL_BTN,
  EDIT_CIRCLE_BTN,
  DELETE_CIRCLE_BTN,
} from '../../utils/cardTheme';

export const TransactionsView: React.FC = () => {
  const {
    transactions,
    accounts,
    creditCards,
    deleteTransaction,
    setIsAddTxModalOpen,
    setAddTxInitialType,
    setIsQuickExpenseModalOpen,
    setIsCsvImportModalOpen,
    exportTransactionsCSV,
    isPrivateVaultUnlocked,
    totalBankBalance,
    paymentMethodTotals,
    clearChequeTransaction,
    bounceChequeTransaction,
    categories,
    savedFilterPresets,
    saveFilterPreset,
    deleteFilterPreset,
    globalSearchQuery,
    setGlobalSearchQuery,
  } = useFinance();

  const [isBatchPaymentOpen, setIsBatchPaymentOpen] = useState(false);
  const [activeFilterType, setActiveFilterType] = useState<string>('all');
  const [selectedPaymentMethodFilter, setSelectedPaymentMethodFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState(globalSearchQuery || '');

  React.useEffect(() => {
    if (globalSearchQuery) {
      setSearchTerm(globalSearchQuery);
    }
  }, [globalSearchQuery]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [selectedAccountFilter, setSelectedAccountFilter] = useState<string>('all');
  const [selectedFamilyMember, setSelectedFamilyMember] = useState<string>('all');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('all');
  const [dateFilterMode, setDateFilterMode] = useState<'all' | 'today' | 'week' | 'month' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [minAmount, setMinAmount] = useState<string>('');
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [selectedPrivacyFilter, setSelectedPrivacyFilter] = useState<'all' | 'normal' | 'private'>('all');
  const [isSavePresetModalOpen, setIsSavePresetModalOpen] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [viewingReceiptTx, setViewingReceiptTx] = useState<Transaction | null>(null);

  // Extract all unique tags & family members from transactions
  const allTags = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => (t.tags || []).forEach((tag) => set.add(tag)));
    return Array.from(set);
  }, [transactions]);

  const allFamilyMembers = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => {
      if (t.familyMember) set.add(t.familyMember);
    });
    return Array.from(set);
  }, [transactions]);

  const allCategories = useMemo(() => {
    const dynamicNames = categories.map((c) => c.name);
    const txNames = transactions.map((t) => t.category);
    return Array.from(new Set([...dynamicNames, ...txNames]));
  }, [transactions, categories]);

  // Derived subcategories for selected category
  const availableSubcategories = useMemo(() => {
    if (selectedCategory === 'all') {
      const set = new Set<string>();
      transactions.forEach((t) => {
        if (t.subcategory) set.add(t.subcategory);
      });
      return Array.from(set);
    }
    const matched = categories.find((c) => c.name.toLowerCase() === selectedCategory.toLowerCase());
    if (matched && matched.subcategories.length > 0) {
      return matched.subcategories;
    }
    const set = new Set<string>();
    transactions
      .filter((t) => t.category.toLowerCase() === selectedCategory.toLowerCase())
      .forEach((t) => {
        if (t.subcategory) set.add(t.subcategory);
      });
    return Array.from(set);
  }, [selectedCategory, categories, transactions]);

  // Pending Cheques Calculation for Dual Balance
  const pendingChequesList = useMemo(() => {
    return transactions.filter(
      (tx) => tx.paymentMethod === 'cheque' && tx.chequeDetails?.status === 'issued'
    );
  }, [transactions]);

  const pendingChequesTotal = useMemo(() => {
    return pendingChequesList.reduce((sum, tx) => sum + tx.amount, 0);
  }, [pendingChequesList]);

  const availableBankBalance = totalBankBalance - pendingChequesTotal;

  // Apply a Saved Filter Preset (Feature 1 requirement)
  const applyFilterPreset = (preset: typeof savedFilterPresets[0]) => {
    setActivePresetId(preset.id);
    if (preset.type) setActiveFilterType(preset.type);
    if (preset.accountId) setSelectedAccountFilter(preset.accountId);
    if (preset.category) setSelectedCategory(preset.category);
    if (preset.paymentMethod) setSelectedPaymentMethodFilter(preset.paymentMethod);
    if (preset.privacyLevel) {
      setSelectedPrivacyFilter(preset.privacyLevel === 'normal' ? 'normal' : 'private');
    }
    if (preset.minAmount !== undefined) setMinAmount(preset.minAmount.toString());
    if (preset.maxAmount !== undefined) setMaxAmount(preset.maxAmount.toString());
  };

  const clearAllFilters = () => {
    setActiveFilterType('all');
    setSelectedPaymentMethodFilter('all');
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setSelectedAccountFilter('all');
    setSelectedFamilyMember('all');
    setSelectedTagFilter('all');
    setDateFilterMode('all');
    setCustomStartDate('');
    setCustomEndDate('');
    setMinAmount('');
    setMaxAmount('');
    setSelectedPrivacyFilter('all');
    setActivePresetId(null);
  };

  // Filter Transactions with all Compact Filter Bar controls
  const filteredTransactions = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
    const currentMonthPrefix = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

    return transactions.filter((tx) => {
      // 1. Transaction Type
      if (activeFilterType !== 'all' && tx.type !== activeFilterType) return false;

      // 2. Date Filter (Today, Week, Month, Custom)
      if (dateFilterMode === 'today' && tx.date !== today) return false;
      if (dateFilterMode === 'week' && tx.date < sevenDaysAgo) return false;
      if (dateFilterMode === 'month' && !tx.date.startsWith(currentMonthPrefix)) return false;
      if (dateFilterMode === 'custom') {
        if (customStartDate && tx.date < customStartDate) return false;
        if (customEndDate && tx.date > customEndDate) return false;
      }

      // 3. Payment Method Filter (Prompt 9)
      if (selectedPaymentMethodFilter !== 'all') {
        if (selectedPaymentMethodFilter === 'split') {
          if (!tx.isPaymentSplit) return false;
        } else if (tx.paymentMethod !== selectedPaymentMethodFilter) {
          if (tx.isPaymentSplit && tx.paymentSplits?.some((s) => s.method === selectedPaymentMethodFilter)) {
            // matches split
          } else {
            return false;
          }
        }
      }

      // 4. Category & Subcategory
      if (selectedCategory !== 'all' && tx.category.toLowerCase() !== selectedCategory.toLowerCase()) return false;
      if (selectedSubcategory !== 'all' && (tx.subcategory || '').toLowerCase() !== selectedSubcategory.toLowerCase()) return false;

      // 5. Bank / Account
      if (selectedAccountFilter !== 'all' && tx.accountId !== selectedAccountFilter) return false;

      // 6. Family Member & Tag
      if (selectedFamilyMember !== 'all' && tx.familyMember !== selectedFamilyMember) return false;
      if (selectedTagFilter !== 'all' && !(tx.tags || []).includes(selectedTagFilter)) return false;

      // 7. Amount Min – Max
      const minNum = parseFloat(minAmount);
      const maxNum = parseFloat(maxAmount);
      if (!isNaN(minNum) && tx.amount < minNum) return false;
      if (!isNaN(maxNum) && tx.amount > maxNum) return false;

      // 8. Privacy (Normal / Private)
      if (selectedPrivacyFilter === 'normal' && (tx.isPrivate || tx.privacyLevel === 'private_vault')) return false;
      if (selectedPrivacyFilter === 'private' && !(tx.isPrivate || tx.privacyLevel === 'private_vault')) return false;

      // 9. Vault Isolation (Locked)
      if (!isPrivateVaultUnlocked) {
        if (tx.privacyLevel === 'private_vault' || tx.accountId === 'wallet_secret_1') {
          return false;
        }
      }

      // 10. Search Text
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchDesc = (tx.description || '').toLowerCase().includes(term);
        const matchPaidTo = (tx.paidTo || '').toLowerCase().includes(term);
        const matchCat = (tx.category || '').toLowerCase().includes(term);
        const matchSub = (tx.subcategory || '').toLowerCase().includes(term);
        const matchRef = (tx.referenceNumber || '').toLowerCase().includes(term);
        const matchAmt = tx.amount.toString().includes(term);
        const matchCheque = tx.chequeDetails?.chequeNumber.includes(term) || tx.chequeDetails?.payee.toLowerCase().includes(term);
        const matchTag = (tx.tags || []).some((tg) => tg.toLowerCase().includes(term));
        if (!matchDesc && !matchPaidTo && !matchCat && !matchSub && !matchRef && !matchAmt && !matchCheque && !matchTag)
          return false;
      }

      return true;
    });
  }, [
    transactions,
    activeFilterType,
    dateFilterMode,
    customStartDate,
    customEndDate,
    selectedPaymentMethodFilter,
    selectedCategory,
    selectedSubcategory,
    selectedAccountFilter,
    selectedFamilyMember,
    selectedTagFilter,
    minAmount,
    maxAmount,
    selectedPrivacyFilter,
    searchTerm,
    isPrivateVaultUnlocked,
  ]);

  const totalInflows = useMemo(
    () => transactions.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + tx.amount, 0),
    [transactions]
  );

  const totalOutflows = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === 'expense' || tx.type === 'loan_payment')
        .reduce((sum, tx) => sum + tx.amount, 0),
    [transactions]
  );

  const totalTransfers = useMemo(
    () => transactions.filter((tx) => tx.type === 'transfer').reduce((sum, tx) => sum + tx.amount, 0),
    [transactions]
  );

  // Render Payment Method Badge
  const renderMethodBadge = (tx: Transaction) => {
    if (tx.isPaymentSplit) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-900 border border-purple-200">
          <Split className="w-3 h-3 text-purple-600" />
          <span>Split ({tx.paymentSplits?.length || 2} ways)</span>
        </span>
      );
    }

    if (tx.paymentMethod === 'gpay') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-200">
          <Smartphone className="w-3 h-3 text-emerald-600" />
          <span>{tx.upiDetails?.upiApp || 'GPay / UPI'}</span>
        </span>
      );
    }

    if (tx.paymentMethod === 'cash') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
          <Wallet className="w-3 h-3 text-amber-600" />
          <span>Cash</span>
        </span>
      );
    }

    if (tx.paymentMethod === 'debit_card') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
          <CreditCardIcon className="w-3 h-3 text-blue-600" />
          <span>Debit Card</span>
        </span>
      );
    }

    if (tx.paymentMethod === 'credit_card' || tx.creditCardId) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-200">
          <CreditCardIcon className="w-3 h-3 text-purple-600" />
          <span>Credit Card</span>
        </span>
      );
    }

    if (tx.paymentMethod === 'cheque') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-900 border border-orange-200">
          <CheckSquare className="w-3 h-3 text-orange-600" />
          <span>Cheque #{tx.chequeDetails?.chequeNumber || 'Chq'}</span>
        </span>
      );
    }

    if (tx.type === 'transfer') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-900">
          <ArrowRightLeft className="w-3 h-3" />
          <span>Transfer</span>
        </span>
      );
    }

    return (
      <span className="text-[#a8a29e] text-[10px] font-medium">—</span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#262422] tracking-tight">
            Universal Transactions Ledger
          </h1>
          <p className="text-xs sm:text-sm text-[#78716c] mt-0.5">
            Single entry ledger tracking GPay, Cash, Debit Card, Credit Card & Cheque clearance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Expense */}
          <button
            onClick={() => setIsQuickExpenseModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#fbf3e1] hover:bg-[#f9edd3] border border-[#f0e0be] text-[#5e481b] rounded-full text-xs font-bold shadow-2xs transition-all"
            title="Log expense in 2 seconds"
          >
            <Zap className="w-3.5 h-3.5 text-[#6b5122]" />
            <span>Quick Expense</span>
          </button>

          {/* Import CSV */}
          <button
            onClick={() => setIsCsvImportModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#faf7f2] text-[#1e1e24] border border-[#ebe4d8] rounded-full text-xs font-bold shadow-2xs transition-all"
          >
            <Upload className="w-3.5 h-3.5 text-[#1d5235]" />
            <span>Import CSV</span>
          </button>

          {/* Export CSV */}
          <button
            onClick={exportTransactionsCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#faf7f2] text-[#5e5851] hover:text-[#1e1e24] border border-[#ebe4d8] rounded-full text-xs font-bold shadow-2xs transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          {/* Batch Payment */}
          <button
            type="button"
            onClick={() => setIsBatchPaymentOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] rounded-full text-xs font-bold transition-all shadow-2xs"
          >
            <span>Batch Payment</span>
          </button>

          {/* + Add Transaction */}
          <button
            onClick={() => {
              setAddTxInitialType('expense');
              setIsAddTxModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold transition-all shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Expense / Txn</span>
          </button>
        </div>
      </div>

      <BatchPaymentModal
        isOpen={isBatchPaymentOpen}
        onClose={() => setIsBatchPaymentOpen(false)}
      />

      {/* Cheque Dual-Balance Audit Banner (Prompt 9 Cheque Balance Architecture) */}
      <div className={SECTION_CARD}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={HEADER_ICON_BOX}>
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-base font-extrabold text-[#1e1e24]">
                  Bank Cheque Reconciliation Audit
                </span>
                {pendingChequesList.length > 0 && (
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${PASTEL_KPI_THEMES.cream.pill}`}>
                    {pendingChequesList.length} Pending Cheque{pendingChequesList.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6b655e] mt-0.5">
                Distinguishes between cleared bank ledger and usable available cash after issued cheques
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="bg-[#fdfbf8] px-3.5 py-2 rounded-[20px] border border-[#ebe4d8]">
              <span className="text-[10px] text-[#6b655e] font-bold block uppercase">Cleared Bank Balance</span>
              <span className="text-sm font-black text-[#1e1e24] tabular-nums">{formatRupee(totalBankBalance)}</span>
            </div>

            <div className="text-stone-400 font-bold text-base">-</div>

            <div className={`px-3.5 py-2 rounded-[20px] ${PASTEL_KPI_THEMES.cream.card}`}>
              <span className={`text-[10px] font-bold block uppercase ${PASTEL_KPI_THEMES.cream.title}`}>Uncleared Cheques</span>
              <span className={`text-sm font-black tabular-nums ${PASTEL_KPI_THEMES.cream.value}`}>{formatRupee(pendingChequesTotal)}</span>
            </div>

            <div className="text-stone-400 font-bold text-base">=</div>

            <div className={`px-3.5 py-2 rounded-[20px] ${PASTEL_KPI_THEMES.mint.card}`}>
              <span className={`text-[10px] font-bold block uppercase ${PASTEL_KPI_THEMES.mint.title}`}>Net Available Balance</span>
              <span className={`text-sm font-black tabular-nums ${PASTEL_KPI_THEMES.mint.value}`}>{formatRupee(availableBankBalance)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Method Spending Analytics Bar (Prompt 9 Report) */}
      <div className={`${KPI_STRIP_WRAPPER} space-y-3.5`}>
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-extrabold text-[#1e1e24] uppercase tracking-wider">
            Spending by Payment Method
          </span>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${PASTEL_KPI_THEMES.mint.pill}`}>
            Total: {formatRupee(paymentMethodTotals.total)}
          </span>
        </div>

        {/* Visual Multi-Color Bar */}
        {paymentMethodTotals.total > 0 && (
          <div className="w-full h-2.5 bg-[#f4efe8] rounded-full overflow-hidden flex">
            {paymentMethodTotals.gpay > 0 && (
              <div
                style={{ width: `${(paymentMethodTotals.gpay / paymentMethodTotals.total) * 100}%` }}
                className="bg-emerald-500 h-full"
                title={`GPay / UPI: ${formatRupee(paymentMethodTotals.gpay)}`}
              />
            )}
            {paymentMethodTotals.cash > 0 && (
              <div
                style={{ width: `${(paymentMethodTotals.cash / paymentMethodTotals.total) * 100}%` }}
                className="bg-amber-400 h-full"
                title={`Cash: ${formatRupee(paymentMethodTotals.cash)}`}
              />
            )}
            {paymentMethodTotals.debit_card > 0 && (
              <div
                style={{ width: `${(paymentMethodTotals.debit_card / paymentMethodTotals.total) * 100}%` }}
                className="bg-blue-500 h-full"
                title={`Debit Card: ${formatRupee(paymentMethodTotals.debit_card)}`}
              />
            )}
            {paymentMethodTotals.credit_card > 0 && (
              <div
                style={{ width: `${(paymentMethodTotals.credit_card / paymentMethodTotals.total) * 100}%` }}
                className="bg-purple-500 h-full"
                title={`Credit Card: ${formatRupee(paymentMethodTotals.credit_card)}`}
              />
            )}
            {paymentMethodTotals.cheque > 0 && (
              <div
                style={{ width: `${(paymentMethodTotals.cheque / paymentMethodTotals.total) * 100}%` }}
                className="bg-orange-500 h-full"
                title={`Cheque: ${formatRupee(paymentMethodTotals.cheque)}`}
              />
            )}
          </div>
        )}

        {/* Metric Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className={`${PASTEL_KPI_THEMES.mint.card} rounded-[20px] p-3.5 flex flex-col justify-between gap-2 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.mint.iconCircle}`}>
                <Smartphone className="w-3.5 h-3.5" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
            </div>
            <div>
              <div className={`text-[11px] font-bold ${PASTEL_KPI_THEMES.mint.title}`}>GPay / UPI</div>
              <div className={`text-sm font-black tabular-nums ${PASTEL_KPI_THEMES.mint.value}`}>{formatRupee(paymentMethodTotals.gpay)}</div>
            </div>
          </div>

          <div className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-3.5 flex flex-col justify-between gap-2 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                <Wallet className="w-3.5 h-3.5" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
            </div>
            <div>
              <div className={`text-[11px] font-bold ${PASTEL_KPI_THEMES.cream.title}`}>Cash in Hand</div>
              <div className={`text-sm font-black tabular-nums ${PASTEL_KPI_THEMES.cream.value}`}>{formatRupee(paymentMethodTotals.cash)}</div>
            </div>
          </div>

          <div className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] p-3.5 flex flex-col justify-between gap-2 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                <CreditCardIcon className="w-3.5 h-3.5" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
            </div>
            <div>
              <div className={`text-[11px] font-bold ${PASTEL_KPI_THEMES.sky.title}`}>Debit Card</div>
              <div className={`text-sm font-black tabular-nums ${PASTEL_KPI_THEMES.sky.value}`}>{formatRupee(paymentMethodTotals.debit_card)}</div>
            </div>
          </div>

          <div className={`${PASTEL_KPI_THEMES.lavender.card} rounded-[20px] p-3.5 flex flex-col justify-between gap-2 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.lavender.iconCircle}`}>
                <CreditCardIcon className="w-3.5 h-3.5" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
            </div>
            <div>
              <div className={`text-[11px] font-bold ${PASTEL_KPI_THEMES.lavender.title}`}>Credit Card</div>
              <div className={`text-sm font-black tabular-nums ${PASTEL_KPI_THEMES.lavender.value}`}>{formatRupee(paymentMethodTotals.credit_card)}</div>
            </div>
          </div>

          <div className={`${PASTEL_KPI_THEMES.peach.card} rounded-[20px] p-3.5 flex flex-col justify-between gap-2 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.peach.iconCircle}`}>
                <CheckSquare className="w-3.5 h-3.5" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.peach.arrow}`} />
            </div>
            <div>
              <div className={`text-[11px] font-bold ${PASTEL_KPI_THEMES.peach.title}`}>Cheque</div>
              <div className={`text-sm font-black tabular-nums ${PASTEL_KPI_THEMES.peach.value}`}>{formatRupee(paymentMethodTotals.cheque)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* -------------------- FEATURE 1: COMPACT FILTER BAR & SAVED PRESETS -------------------- */}
      <div className={SECTION_CARD}>
        {/* Row 1: Saved Filter Presets Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-[#ece5db]/80">
          <div className="flex items-center gap-2 overflow-x-auto text-xs font-bold pb-1 sm:pb-0">
            <span className="text-[10px] uppercase tracking-wider text-[#78716c] shrink-0 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-600" />
              <span>Presets:</span>
            </span>

            {savedFilterPresets.map((preset) => (
              <div
                key={preset.id}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl whitespace-nowrap transition-all shadow-2xs ${
                  activePresetId === preset.id
                    ? 'bg-[#1e1e24] text-white font-black'
                    : 'bg-white text-[#262422] border border-[#ece5db] hover:bg-[#faf7f2]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => applyFilterPreset(preset)}
                  className="cursor-pointer"
                >
                  ⭐ {preset.name}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteFilterPreset(preset.id);
                    if (activePresetId === preset.id) setActivePresetId(null);
                  }}
                  className="text-stone-400 hover:text-rose-600 ml-1 text-xs"
                  title="Remove Preset"
                >
                  ×
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() => {
                setNewPresetName('');
                setIsSavePresetModalOpen(true);
              }}
              className="flex items-center gap-1 px-3 py-1 bg-white text-emerald-800 border border-emerald-300 rounded-xl hover:bg-emerald-50 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3 h-3 text-emerald-600" />
              <span>+ Save Current Filter</span>
            </button>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-[11px] font-bold text-rose-600 hover:text-rose-800 underline"
            >
              Clear All Filters
            </button>
          </div>
        </div>

        {/* Row 2: Date Selector & Search Input */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Date Selector: Today, Week, Month, Custom */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-2xl border border-[#ece5db] text-xs font-bold overflow-x-auto">
            <span className="text-[10px] uppercase font-bold text-[#78716c] px-2 shrink-0">
              Date:
            </span>
            {[
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: 'week', label: 'This Week' },
              { id: 'month', label: 'This Month' },
              { id: 'custom', label: 'Custom' },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDateFilterMode(d.id as any)}
                className={`px-2.5 py-1 rounded-xl whitespace-nowrap transition-all ${
                  dateFilterMode === d.id
                    ? 'bg-[#1e1e24] text-white shadow-2xs font-black'
                    : 'text-[#78716c] hover:bg-[#f4efe8]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#a8a29e] absolute left-3.5 top-2.5" />
            <input
              type="text"
              placeholder="Search payee, memo, cheque #, amount..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-[#ebe4d8] rounded-full text-xs font-medium focus:outline-none focus:border-[#111115] text-[#111115]"
            />
          </div>
        </div>

        {/* Custom Date Range Row */}
        {dateFilterMode === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 p-2.5 bg-white rounded-[20px] border border-[#ebe4d8] text-xs animate-in fade-in duration-150">
            <span className="text-[10px] font-bold text-[#6b655e] uppercase">Date Range:</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="px-2.5 py-1 bg-[#fdfbf8] border border-[#ebe4d8] rounded-xl text-xs font-bold text-[#111115]"
            />
            <span className="text-[#8a8279]">to</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="px-2.5 py-1 bg-[#fdfbf8] border border-[#ebe4d8] rounded-xl text-xs font-bold text-[#111115]"
            />
          </div>
        )}

        {/* Row 3: Transaction Type Dropdown Selection */}
        <div className="bg-white p-3 rounded-[22px] border border-[#ebe4d8] shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase font-bold text-[#78716c] tracking-wider flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-[#1e1e24]" />
                <span>Transaction Type:</span>
              </span>
              {activeFilterType !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setActiveFilterType('all')}
                  className="text-[10px] font-bold text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 px-2 py-0.5 rounded-lg border border-rose-200 transition-colors flex items-center gap-1"
                  title="Click to reset filter to All"
                >
                  <span>Reset to All</span>
                  <X className="w-3 h-3" />
                </button>
              ) : (
                <span className="text-[10px] font-bold text-stone-500 bg-[#f4efe8] px-2 py-0.5 rounded-lg">
                  Showing All Types
                </span>
              )}
            </div>

            <div className="w-full sm:w-80">
              <CustomDropdown
                value={activeFilterType}
                onChange={(val) => setActiveFilterType(val)}
                options={[
                  { value: 'all', label: 'All Transaction Types', badge: 'All' },
                  { value: 'expense', label: 'Expenses (Daily & Recurring)', badge: 'Outflow', badgeColor: 'bg-rose-100 text-rose-800' },
                  { value: 'income', label: 'Income Streams (Salary, Business)', badge: 'Inflow', badgeColor: 'bg-emerald-100 text-emerald-800' },
                  { value: 'transfer', label: 'Transfers (Bank to Bank, Cash)', badge: 'Non-P&L', badgeColor: 'bg-sky-100 text-sky-800' },
                  { value: 'loan_payment', label: 'Loan Payments (EMIs & Interest)', badge: 'EMI', badgeColor: 'bg-purple-100 text-purple-800' },
                  { value: 'adjustment', label: 'Adjustments & Reconciliations', badge: 'Audit', badgeColor: 'bg-amber-100 text-amber-800' },
                ]}
                placeholder="Filter by Transaction Type..."
              />
            </div>
          </div>
        </div>

        {/* Row 4: Payment Methods Dropdown Selection */}
        <div className="bg-white p-3 rounded-2xl border border-[#ece5db] shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase font-bold text-[#78716c] tracking-wider flex items-center gap-1.5">
                <CreditCardIcon className="w-3.5 h-3.5 text-[#1e1e24]" />
                <span>Payment Mode:</span>
              </span>
              {selectedPaymentMethodFilter !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setSelectedPaymentMethodFilter('all')}
                  className="text-[10px] font-bold text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 px-2 py-0.5 rounded-lg border border-rose-200 transition-colors flex items-center gap-1"
                  title="Click to reset filter to All"
                >
                  <span>Reset to All</span>
                  <X className="w-3 h-3" />
                </button>
              ) : (
                <span className="text-[10px] font-bold text-stone-500 bg-[#f4efe8] px-2 py-0.5 rounded-lg">
                  Showing All Modes
                </span>
              )}
            </div>

            <div className="w-full sm:w-80">
              <CustomDropdown
                value={selectedPaymentMethodFilter}
                onChange={(val) => setSelectedPaymentMethodFilter(val)}
                options={[
                  { value: 'all', label: 'All Payment Modes', badge: 'All' },
                  { value: 'gpay', label: '🟢 GPay / UPI', badge: 'UPI', badgeColor: 'bg-emerald-100 text-emerald-800' },
                  { value: 'cash', label: '🟡 Cash in Hand', badge: 'Cash', badgeColor: 'bg-amber-100 text-amber-800' },
                  { value: 'debit_card', label: '🔵 Debit Card', badge: 'Debit', badgeColor: 'bg-blue-100 text-blue-800' },
                  { value: 'credit_card', label: '🟣 Credit Card', badge: 'Credit', badgeColor: 'bg-purple-100 text-purple-800' },
                  { value: 'cheque', label: '🟠 Cheque', badge: 'Cheque', badgeColor: 'bg-orange-100 text-orange-800' },
                  { value: 'split', label: '🔀 Split Payment', badge: 'Split', badgeColor: 'bg-purple-100 text-purple-800' },
                ]}
                placeholder="Filter by Payment Mode..."
              />
            </div>
          </div>
        </div>

        {/* Row 5: Compact Controls Grid (Category, Subcategory, Bank, Amount Min-Max, Privacy) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 pt-2 border-t border-[#ece5db]/60 text-xs">
          {/* Dynamic Category Dropdown */}
          <CustomDropdown
            label="Category"
            value={selectedCategory}
            options={[
              { value: 'all', label: 'All Categories' },
              ...allCategories.map((cat) => ({ value: cat, label: cat })),
            ]}
            onChange={(val) => {
              setSelectedCategory(val);
              setSelectedSubcategory('all');
            }}
          />

          {/* Subcategory Dropdown (Dynamic based on Category) */}
          <CustomDropdown
            label="Subcategory"
            value={selectedSubcategory}
            options={[
              { value: 'all', label: 'All Subcategories' },
              ...availableSubcategories.map((sub) => ({ value: sub, label: sub })),
            ]}
            onChange={(val) => setSelectedSubcategory(val)}
          />

          {/* Bank / Account Dropdown */}
          <CustomDropdown
            label="Bank Account"
            value={selectedAccountFilter}
            options={[
              { value: 'all', label: 'All Banks / Wallets' },
              ...accounts.map((acc) => ({
                value: acc.id,
                label: acc.name,
                badge: formatRupee(acc.currentBalance),
                badgeColor: 'bg-emerald-50 text-emerald-800',
              })),
            ]}
            onChange={(val) => setSelectedAccountFilter(val)}
          />

          {/* Amount Min - Max */}
          <div className="bg-white border border-[#ece5db] rounded-xl px-2.5 py-1.5 flex flex-col justify-between">
            <span className="text-[10px] font-bold text-[#78716c] uppercase">Amount (Min - Max)</span>
            <div className="flex items-center gap-1 mt-0.5">
              <input
                type="number"
                placeholder="Min ₹"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                className="w-1/2 px-1.5 py-1 bg-[#fcfaf7] border border-[#ece5db] rounded-lg text-xs font-bold text-[#262422]"
              />
              <span className="text-stone-400">-</span>
              <input
                type="number"
                placeholder="Max ₹"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                className="w-1/2 px-1.5 py-1 bg-[#fcfaf7] border border-[#ece5db] rounded-lg text-xs font-bold text-[#262422]"
              />
            </div>
          </div>

          {/* Privacy Level Dropdown */}
          <CustomDropdown
            label="Privacy Setting"
            value={selectedPrivacyFilter}
            options={[
              { value: 'all', label: 'All Visibility' },
              { value: 'normal', label: '🟢 Normal Records' },
              { value: 'private', label: '🔒 Private Vault Only' },
            ]}
            onChange={(val) => setSelectedPrivacyFilter(val as any)}
          />
        </div>
      </div>

      {/* Save Filter Preset Modal */}
      {isSavePresetModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-[#ece5db]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#262422]">Save Current Filter Preset</h3>
              <button
                type="button"
                onClick={() => setIsSavePresetModalOpen(false)}
                className="p-1 text-[#78716c] hover:text-[#262422]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#78716c]">
              Quickly recall this filter configuration anytime with a single click.
            </p>

            <div>
              <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                Preset Name *
              </label>
              <input
                type="text"
                required
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                placeholder="e.g. HDFC Salary Transactions"
                className="w-full px-3 py-2 bg-[#fcfaf7] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#ece5db]">
              <button
                type="button"
                onClick={() => setIsSavePresetModalOpen(false)}
                className="px-3.5 py-1.5 border border-[#ece5db] rounded-xl text-xs font-bold text-[#78716c]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!newPresetName.trim()}
                onClick={() => {
                  saveFilterPreset({
                    name: newPresetName.trim(),
                    type: activeFilterType !== 'all' ? (activeFilterType as any) : undefined,
                    accountId: selectedAccountFilter !== 'all' ? selectedAccountFilter : undefined,
                    category: selectedCategory !== 'all' ? selectedCategory : undefined,
                    paymentMethod: selectedPaymentMethodFilter !== 'all' ? (selectedPaymentMethodFilter as any) : undefined,
                    minAmount: minAmount ? parseFloat(minAmount) : undefined,
                    maxAmount: maxAmount ? parseFloat(maxAmount) : undefined,
                    privacyLevel: selectedPrivacyFilter !== 'all' ? selectedPrivacyFilter : undefined,
                  });
                  setIsSavePresetModalOpen(false);
                }}
                className="px-4 py-1.5 bg-[#1e1e24] text-white rounded-xl text-xs font-bold disabled:opacity-50"
              >
                Save Preset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transactions Container: Responsive Mobile Cards & Desktop Table */}
      <div className={SECTION_CARD}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={HEADER_ICON_BOX}>
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                  Transactions Ledger
                </h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${PASTEL_KPI_THEMES.mint.pill}`}>
                  {filteredTransactions.length} Records
                </span>
              </div>
              <p className="text-xs text-[#6b655e]">
                Unified view across UPI, cash, cards &amp; bank cheque clearance
              </p>
            </div>
          </div>
        </div>

        {/* Mobile View: Clean Responsive Cards (Visible on screens < md) */}
        <div className="md:hidden space-y-2.5">
          {filteredTransactions.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#a8a29e] bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8]">
              No transactions match the selected filters.
            </div>
          ) : (
            filteredTransactions.map((tx) => {
              const sourceAcc = accounts.find((a) => a.id === tx.accountId);
              const destAcc = tx.toAccountId ? accounts.find((a) => a.id === tx.toAccountId) : null;
              const card = creditCards.find((c) => c.id === tx.creditCardId);
              const isIncome = tx.type === 'income' || (tx.type === 'adjustment' && tx.adjustmentType === 'credit');
              const isTransfer = tx.type === 'transfer';

              return (
                <div
                  key={tx.id}
                  className={`${SUB_CARD} space-y-2.5`}
                >
                  {/* Top Row: Date, Privacy Badge & Amount */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs text-[#78716c]">
                      <span className="font-mono font-bold text-[#262422]">{formatDateDisplay(tx.date)}</span>
                      {tx.privacyLevel === 'private_vault' && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-800 font-black">
                          🔒 Vault
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-black text-sm tabular-nums ${
                        isIncome
                          ? 'text-emerald-700'
                          : isTransfer
                          ? 'text-[#163152]'
                          : 'text-rose-600'
                      }`}
                    >
                      {isIncome ? '+' : isTransfer ? '' : '-'}
                      {formatRupee(tx.amount)}
                    </span>
                  </div>

                  {/* Middle Row: Payee / Description & Category Badges */}
                  <div>
                    <div className="font-bold text-xs text-[#262422]">
                      {tx.privacyLevel === 'hidden_details' && !isPrivateVaultUnlocked
                        ? '•••••••••••• (Protected Memo)'
                        : tx.paidTo || tx.description}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <span className="text-[10px] font-semibold text-[#78716c] bg-[#faf7f2] px-2 py-0.5 rounded-lg border border-[#ece5db]">
                        {tx.category} {tx.subcategory ? `· ${tx.subcategory}` : ''}
                      </span>
                      {renderMethodBadge(tx)}
                      {tx.expenseNature && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-stone-100 text-stone-700 font-bold uppercase">
                          {tx.expenseNature}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Account / Channel Info */}
                  <div className="text-[11px] text-[#57534e] flex items-center justify-between pt-1 border-t border-[#f4efe8]">
                    <div className="truncate">
                      {isTransfer ? (
                        <span className="flex items-center gap-1 font-bold">
                          <span>{sourceAcc?.name}</span>
                          <ArrowRightLeft className="w-3 h-3 text-[#78716c]" />
                          <span>{destAcc?.name}</span>
                        </span>
                      ) : tx.paymentMethod === 'credit_card' || tx.creditCardId ? (
                        <span className="font-bold text-purple-900">{card?.name || 'Credit Card'}</span>
                      ) : (
                        <span className="font-medium text-[#78716c]">{sourceAcc?.name || 'Account'}</span>
                      )}
                    </div>

                    {/* Actions on Mobile */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {tx.receiptUrl && (
                        <button
                          type="button"
                          onClick={() => setViewingReceiptTx(tx)}
                          className="px-2.5 py-0.5 bg-[#fbf3e1] hover:bg-[#f9edd3] border border-[#f0e0be] text-[#5e481b] rounded-full font-bold text-[10px] flex items-center gap-1"
                        >
                          <Paperclip className="w-2.5 h-2.5 text-amber-700" />
                          <span>Proof</span>
                        </button>
                      )}
                      {tx.type === 'expense' && (
                        <button
                          type="button"
                          onClick={() => setEditingTx(tx)}
                          className={EDIT_CIRCLE_BTN}
                          title="Edit expense"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        className={DELETE_CIRCLE_BTN}
                        title="Delete transaction"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop View: Full-Featured 8-Column Data Table (Visible on screens >= md) */}
        <div className="hidden md:block overflow-x-auto rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8]">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-[#f8f5ef] border-b border-[#ece5db] text-[11px] font-bold text-[#78716c] uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Category & Payee</th>
                <th className="px-4 py-3.5">Payment Method</th>
                <th className="px-4 py-3.5">Paid From / Account</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Amount (₹)</th>
                <th className="px-4 py-3.5 text-center">Receipt</th>
                <th className="px-4 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece5db]/60 font-medium">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-[#a8a29e]">
                    No transactions match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const sourceAcc = accounts.find((a) => a.id === tx.accountId);
                  const destAcc = tx.toAccountId ? accounts.find((a) => a.id === tx.toAccountId) : null;
                  const card = creditCards.find((c) => c.id === tx.creditCardId);

                  return (
                    <tr key={tx.id} className="hover:bg-[#fcfaf7] transition-colors group">
                      {/* Date */}
                      <td className="px-4 py-3.5 font-bold text-[#262422] whitespace-nowrap">
                        <span className="font-mono">{formatDateDisplay(tx.date)}</span>
                        {tx.privacyLevel === 'private_vault' && (
                          <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-black">
                            🔒 Vault
                          </span>
                        )}
                      </td>

                      {/* Category & Payee */}
                      <td className="px-4 py-3.5">
                        <div className="font-black text-[#262422] flex items-center gap-1.5">
                          <span>
                            {tx.privacyLevel === 'hidden_details' && !isPrivateVaultUnlocked
                              ? '•••••••••••• (Protected Memo)'
                              : tx.paidTo || tx.description}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="text-[10px] font-semibold text-[#78716c]">
                            {tx.category} {tx.subcategory ? `• ${tx.subcategory}` : ''}
                          </span>
                          {tx.expenseNature && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-stone-100 text-stone-700 font-bold uppercase">
                              {tx.expenseNature}
                            </span>
                          )}
                          {(tx.tags || []).map((t) => (
                            <span
                              key={t}
                              className="px-1.5 py-0.2 bg-[#f4efe8] text-[#78716c] rounded text-[9px] font-bold"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Payment Method Badge */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {renderMethodBadge(tx)}
                      </td>

                      {/* Paid From Account */}
                      <td className="px-4 py-3.5 text-[#262422] whitespace-nowrap">
                        {tx.type === 'transfer' ? (
                          <div className="flex items-center gap-1 font-bold text-xs">
                            <span>{sourceAcc?.name}</span>
                            <ArrowRightLeft className="w-3 h-3 text-[#78716c]" />
                            <span>{destAcc?.name}</span>
                          </div>
                        ) : tx.paymentMethod === 'credit_card' || tx.creditCardId ? (
                          <span className="font-bold text-purple-900">
                            {card?.name || 'Credit Card'}
                          </span>
                        ) : (
                          <span className="font-bold">
                            {sourceAcc?.name || 'Account'}
                          </span>
                        )}
                      </td>

                      {/* Status (Cheque Actionable Clearance vs Settled) */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {tx.paymentMethod === 'cheque' && tx.chequeDetails ? (
                          tx.chequeDetails.status === 'issued' ? (
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                                Pending Cheque
                              </span>
                              <button
                                type="button"
                                onClick={() => clearChequeTransaction(tx.id)}
                                className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold shadow-2xs transition-all flex items-center gap-1"
                                title="Mark this issued cheque as cleared by bank (will debit bank balance)"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Mark Cleared</span>
                              </button>
                            </div>
                          ) : tx.chequeDetails.status === 'cleared' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                              ✓ Cleared {tx.chequeDetails.clearedDate ? `(${formatDateDisplay(tx.chequeDetails.clearedDate)})` : ''}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300">
                              Bounced
                            </span>
                          )
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-700">
                            ✓ Settled
                          </span>
                        )}
                      </td>

                      {/* Amount */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <span
                          className={`font-black text-sm tabular-nums ${
                            tx.type === 'income' || (tx.type === 'adjustment' && tx.adjustmentType === 'credit')
                              ? 'text-emerald-700'
                              : tx.type === 'transfer'
                              ? 'text-[#163152]'
                              : 'text-rose-600'
                          }`}
                        >
                          {tx.type === 'income' || (tx.type === 'adjustment' && tx.adjustmentType === 'credit')
                            ? '+'
                            : tx.type === 'transfer'
                            ? ''
                            : '-'}
                          {formatRupee(tx.amount)}
                        </span>
                      </td>

                      {/* Receipt Proof */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        {tx.receiptUrl ? (
                          <button
                            type="button"
                            onClick={() => setViewingReceiptTx(tx)}
                            className="px-2.5 py-1 bg-[#fbf3e1] hover:bg-[#f9edd3] border border-[#f0e0be] text-[#5e481b] rounded-full transition-all shadow-2xs inline-flex items-center gap-1 font-bold text-[10px]"
                            title="View attached bill/receipt"
                          >
                            <Paperclip className="w-3 h-3 text-amber-700" />
                            <span>Proof</span>
                          </button>
                        ) : (
                          <span className="text-stone-300 text-xs">—</span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {tx.type === 'expense' && (
                            <button
                              type="button"
                              onClick={() => setEditingTx(tx)}
                              className={EDIT_CIRCLE_BTN}
                              title="Edit expense"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteTransaction(tx.id)}
                            className={DELETE_CIRCLE_BTN}
                            title="Delete transaction"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Expense Modal */}
      {editingTx && (
        <EditExpenseModal isOpen={!!editingTx} transaction={editingTx} onClose={() => setEditingTx(null)} />
      )}

      {/* Receipt Proof Viewer Modal */}
      {viewingReceiptTx && (
        <ReceiptViewerModal
          transaction={viewingReceiptTx}
          isOpen={!!viewingReceiptTx}
          onClose={() => setViewingReceiptTx(null)}
        />
      )}
    </div>
  );
};
