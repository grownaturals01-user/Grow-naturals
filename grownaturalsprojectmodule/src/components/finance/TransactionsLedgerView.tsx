import React, { useState, useMemo } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useFeedback } from '../../context/FeedbackContext';
import { formatCurrency } from '../../utils/calculations';
import {
  FinanceTransaction,
  TransactionType,
  MainExpenseCategory,
  MainIncomeCategory,
} from '../../types/finance';
import {
  ArrowDownRight,
  ArrowUpRight,
  ArrowRightLeft,
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  Calendar,
  Building2,
  Wallet,
  X,
  Copy,
  Check,
  AlertCircle,
  FileText
} from 'lucide-react';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';

const EXPENSE_CATEGORIES: { main: MainExpenseCategory; sub: string[] }[] = [
  { main: 'Household', sub: ['Groceries & Food', 'Electricity', 'Water', 'LPG Gas', 'Household Maintenance'] },
  { main: 'Personal', sub: ['Shopping', 'Medical & Healthcare', 'Travel & Transit', 'Dining Out'] },
  { main: 'Property', sub: ['House Rent', 'Maintenance / Society', 'Property Tax', 'Repairs'] },
  { main: 'Finance', sub: ['Loan Interest', 'Bank Charges', 'Credit Card Fees', 'Insurance Premium'] },
  { main: 'Vehicle', sub: ['Fuel & Petrol/Diesel', 'Car Service & Repairs', 'Vehicle Insurance', 'Toll & Parking'] },
  { main: 'Family', sub: ['School / Education', 'Personal Needs', 'Gifts & Celebrations', 'Allowance'] },
  { main: 'Other', sub: ['Miscellaneous', 'Uncategorized'] },
];

const INCOME_CATEGORIES: MainIncomeCategory[] = [
  'Salary',
  'Business / Client Receipts',
  'Rental Income',
  'Investments / Dividends',
  'Interest Income',
  'Other Income',
];

interface TransactionsLedgerViewProps {
  initialType?: TransactionType;
}

export const TransactionsLedgerView: React.FC<TransactionsLedgerViewProps> = ({ initialType }) => {
  const {
    transactions,
    accounts,
    addTransaction,
    updateTransaction,
    deleteTransaction,
  } = useFinance();
  const { confirmAction, showToast } = useFeedback();

  const [activeTab, setActiveTab] = useState<'all' | 'Expense' | 'Income' | 'Transfer'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<FinanceTransaction | null>(null);

  // Form State
  const [modalTxType, setModalTxType] = useState<TransactionType>(initialType || 'Expense');
  const [amountInput, setAmountInput] = useState('');
  const [selectedMainCat, setSelectedMainCat] = useState<string>('Household');
  const [selectedSubCat, setSelectedSubCat] = useState<string>('Groceries & Food');
  const [fromAccountId, setFromAccountId] = useState(accounts[0]?.id || '');
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id || accounts[0]?.id || '');
  const [descriptionInput, setDescriptionInput] = useState('');
  const [payeeOrPayerInput, setPayeeOrPayerInput] = useState('');
  const [dateInput, setDateInput] = useState(new Date().toISOString().split('T')[0]);
  const [formError, setFormError] = useState('');
  const [copiedSample, setCopiedSample] = useState(false);

  const handleOpenAdd = (type: TransactionType = 'Expense') => {
    setEditingTransaction(null);
    setModalTxType(type);
    setAmountInput('');
    setSelectedMainCat(type === 'Income' ? 'Salary' : 'Household');
    setSelectedSubCat(type === 'Income' ? 'Monthly Professional Earnings' : 'Groceries & Food');
    setFromAccountId(accounts[0]?.id || '');
    setToAccountId(accounts[1]?.id || accounts[0]?.id || '');
    setDescriptionInput('');
    setPayeeOrPayerInput('');
    setDateInput(new Date().toISOString().split('T')[0]);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tx: FinanceTransaction) => {
    setEditingTransaction(tx);
    setModalTxType(tx.type);
    setAmountInput(tx.amount.toString());
    setSelectedMainCat(tx.mainCategory);
    setSelectedSubCat(tx.subCategory || '');
    setFromAccountId(tx.fromAccountId || accounts[0]?.id || '');
    setToAccountId(tx.toAccountId || accounts[0]?.id || '');
    setDescriptionInput(tx.description);
    setPayeeOrPayerInput(tx.payeeOrPayer || '');
    setDateInput(tx.date);
    setFormError('');
    setIsModalOpen(true);
  };

  // "Copy sample entry" feature requested in prompt
  const handleCopySampleEntry = () => {
    setModalTxType('Expense');
    setAmountInput('2500');
    setSelectedMainCat('Household');
    setSelectedSubCat('Groceries & Food');
    setDescriptionInput('Sample grocery purchase from supermarket');
    setPayeeOrPayerInput('Local Supermarket');
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(amountInput);
    if (isNaN(amountNum) || amountNum <= 0) {
      setFormError('Please enter a valid amount greater than 0.');
      return;
    }

    if (modalTxType === 'Transfer' && fromAccountId === toAccountId) {
      setFormError('Transfer source and destination accounts must be different.');
      return;
    }

    const fromAcc = accounts.find(a => a.id === fromAccountId);
    const toAcc = accounts.find(a => a.id === toAccountId);

    if (editingTransaction) {
      updateTransaction(editingTransaction.id, {
        date: dateInput,
        type: modalTxType,
        amount: amountNum,
        mainCategory: modalTxType === 'Transfer' ? 'Transfer' : selectedMainCat,
        subCategory: selectedSubCat,
        fromAccountId: modalTxType === 'Income' ? undefined : fromAccountId,
        fromAccountName: modalTxType === 'Income' ? undefined : fromAcc?.accountName,
        toAccountId: modalTxType === 'Expense' ? undefined : toAccountId,
        toAccountName: modalTxType === 'Expense' ? undefined : toAcc?.accountName,
        description: descriptionInput.trim() || selectedSubCat || selectedMainCat,
        payeeOrPayer: payeeOrPayerInput.trim(),
      });
    } else {
      addTransaction({
        date: dateInput,
        type: modalTxType,
        amount: amountNum,
        mainCategory: modalTxType === 'Transfer' ? 'Transfer' : selectedMainCat,
        subCategory: selectedSubCat,
        fromAccountId: modalTxType === 'Income' ? undefined : fromAccountId,
        fromAccountName: modalTxType === 'Income' ? undefined : fromAcc?.accountName,
        toAccountId: modalTxType === 'Expense' ? undefined : toAccountId,
        toAccountName: modalTxType === 'Expense' ? undefined : toAcc?.accountName,
        description: descriptionInput.trim() || selectedSubCat || selectedMainCat,
        payeeOrPayer: payeeOrPayerInput.trim(),
      });
    }

    setIsModalOpen(false);
  };

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      if (activeTab === 'Expense' && t.type !== 'Expense' && t.type !== 'Gold Loan Interest') return false;
      if (activeTab === 'Income' && t.type !== 'Income') return false;
      if (activeTab === 'Transfer' && t.type !== 'Transfer') return false;

      if (selectedAccountId !== 'all' && t.fromAccountId !== selectedAccountId && t.toAccountId !== selectedAccountId) {
        return false;
      }

      if (selectedCategory !== 'all' && t.mainCategory !== selectedCategory) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchDesc = t.description.toLowerCase().includes(q);
        const matchPayee = (t.payeeOrPayer || '').toLowerCase().includes(q);
        const matchCat = t.mainCategory.toLowerCase().includes(q);
        const matchSub = (t.subCategory || '').toLowerCase().includes(q);
        return matchDesc || matchPayee || matchCat || matchSub;
      }

      return true;
    });
  }, [transactions, activeTab, selectedAccountId, selectedCategory, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-[24px] border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#17593A]" />
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#6B726E]">
              Daily Transactions Management
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E2522] tracking-tight">
            Transaction Register
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6661] mt-1">
            Record every expense, salary credit, bank transfer, and loan payment in one unified ledger.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleOpenAdd('Income')}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-[#E2F2E8] hover:bg-[#CBE4D4] text-[#185437] border border-[#CBE4D4] shadow-2xs transition-colors cursor-pointer"
          >
            <ArrowDownRight className="w-4 h-4 text-[#17593A]" />
            <span>+ Income</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAdd('Expense')}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-black text-white hover:bg-[#1E1E1E] shadow-2xs transition-colors cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4 text-[#A7E3BF]" />
            <span>+ Add Expense</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 rounded-3xl border border-neutral-200/90 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Sub-view type pills */}
          <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-2xl">
            {(['all', 'Expense', 'Income', 'Transfer'] as const).map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === tab
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {tab === 'all' ? 'All Transactions' : tab}
              </button>
            ))}
          </div>

          {/* Account Filter styled like Header */}
          <HeaderStyleDropdown
            label="Account"
            icon={<Wallet className="w-3.5 h-3.5" />}
            title="Filter by Account"
            value={selectedAccountId}
            onChange={val => setSelectedAccountId(val)}
            options={[
              { value: 'all', label: 'All Bank & Cash Accounts' },
              ...accounts.map(acc => ({
                value: acc.id,
                label: acc.accountName,
                description: `Balance: ${formatCurrency(acc.currentBalance, '₹')}`,
              })),
            ]}
            size="sm"
          />
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search transactions by payee, description, or category..."
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-neutral-50/80 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Transactions Register Table */}
      <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-xs overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="py-14 text-center">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 text-neutral-400 flex items-center justify-center mx-auto mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-neutral-900">No Transactions Found</h3>
            <p className="text-xs text-neutral-500 mt-1">
              Start by recording an income credit, daily expense, or account transfer.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[720px] text-left text-xs sm:text-sm">
              <thead className="bg-neutral-50/90 text-neutral-500 font-bold uppercase tracking-wider text-[11px] border-b border-neutral-200/80">
                <tr>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Description & Category</th>
                  <th className="py-3.5 px-4">Account Used</th>
                  <th className="py-3.5 px-4">Payee / Payer</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredTransactions.map(tx => {
                  const isIncome = tx.type === 'Income';
                  const isTransfer = tx.type === 'Transfer';
                  return (
                    <tr key={tx.id} className="hover:bg-neutral-50/70 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap font-bold text-neutral-800">
                        {tx.date}
                      </td>

                      <td className="py-3.5 px-4 min-w-[200px]">
                        <div className="font-bold text-neutral-900">{tx.description}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.2 rounded-full ${
                              isIncome
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : isTransfer
                                ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                            }`}
                          >
                            {tx.mainCategory} {tx.subCategory ? `• ${tx.subCategory}` : ''}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-neutral-700">
                        {isTransfer ? (
                          <div className="text-xs">
                            <span className="font-semibold text-rose-700">{tx.fromAccountName}</span>
                            {' → '}
                            <span className="font-semibold text-emerald-700">{tx.toAccountName}</span>
                          </div>
                        ) : isIncome ? (
                          <span className="font-semibold text-emerald-800">{tx.toAccountName}</span>
                        ) : (
                          <span className="font-semibold text-neutral-800">{tx.fromAccountName}</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-neutral-600">
                        {tx.payeeOrPayer || '—'}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div
                          className={`font-black text-sm sm:text-base ${
                            isIncome
                              ? 'text-emerald-700'
                              : isTransfer
                              ? 'text-sky-700'
                              : 'text-neutral-900'
                          }`}
                        >
                          {isIncome ? '+' : isTransfer ? '⇄ ' : '-'}
                          {formatCurrency(tx.amount, '₹')}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <EditActionButton
                            onClick={() => handleOpenEdit(tx)}
                            title="Edit transaction"
                          />
                          <DeleteActionButton
                            onClick={async () => {
                              const ok = await confirmAction({
                                title: 'Delete Transaction?',
                                message: 'Delete this transaction? The linked account balance will be automatically reversed.',
                                confirmLabel: 'Delete Transaction',
                                tone: 'danger',
                              });
                              if (ok) {
                                deleteTransaction(tx.id);
                                showToast('Transaction deleted and balance reversed.', 'info');
                              }
                            }}
                            title="Delete transaction and reverse balance"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Transaction Modal */}
      {isModalOpen && (() => {
        const activeAccount = accounts.find(
          a => a.id === (modalTxType === 'Income' ? toAccountId : fromAccountId)
        );
        const numericAmt = Number(amountInput) || 0;
        const openingBal = activeAccount?.currentBalance || 0;
        const delta = modalTxType === 'Income' ? numericAmt : -numericAmt;
        const closingBal = openingBal + delta;

        return (
          <AdaptiveModalShell
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title={editingTransaction ? 'Edit Transaction' : 'Add Transaction'}
            subtitle="Unified screen with real-time bank & cash account balance tracking"
            icon={<FileText className="w-5 h-5" />}
            popupWidth="max-w-2xl"
            sidePanel={
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2.5 text-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
                    Real-Time Account Position
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C6661]">Account</span>
                    <span className="font-bold text-[#1E2522]">
                      {activeAccount?.accountName || 'Not Selected'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C6661]">Opening Balance</span>
                    <span className="font-bold text-[#1E2522] tabular-nums">
                      {formatCurrency(openingBal, '₹')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C6661]">Transaction</span>
                    <span
                      className={`font-bold tabular-nums ${
                        modalTxType === 'Income' ? 'text-[#165738]' : 'text-[#8C2D19]'
                      }`}
                    >
                      {modalTxType === 'Income' ? '+' : '-'} {formatCurrency(numericAmt, '₹')}
                    </span>
                  </div>
                  <div className="pt-2.5 border-t border-[#EAE5DC] flex items-center justify-between">
                    <span className="font-extrabold text-[#1E2522]">Closing Balance</span>
                    <span className="text-base font-extrabold text-[#1E2522] tabular-nums">
                      {formatCurrency(closingBal, '₹')}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-1.5 text-xs">
                  <span className="font-extrabold text-[#143D2B] block">Accounting Standard</span>
                  <p className="text-[#5C6661] leading-relaxed">
                    Every transaction updates your selected bank or cash ledger balance in real time.
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
                    Quick Amount Presets
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[100, 500, 1000, 2000, 2500, 5000, 10000, 15000].map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmountInput(String((Number(amountInput) || 0) + preset))}
                        className="py-1.5 px-2 rounded-xl bg-white border border-[#EAE5DC] hover:border-[#143D2B]/40 text-[11px] font-bold text-[#1E2522] tabular-nums cursor-pointer transition-colors"
                      >
                        +{preset >= 1000 ? `${preset / 1000}k` : preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            }
            footer={
              <>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#4B524E] hover:bg-[#FAF8F4] cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="finance-transaction-modal-form"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#161918] text-white hover:bg-[#2A2F2D] shadow-xs cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editingTransaction ? 'Save Changes' : 'Save Transaction'}</span>
                </button>
              </>
            }
          >
            <div>
              {/* Type Toggle: Expense | Income | Transfer */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#FAF8F4] border border-[#EAE5DC] rounded-2xl">
                {(['Expense', 'Income', 'Transfer'] as const).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setModalTxType(t);
                      if (t === 'Income') {
                        setSelectedMainCat('Salary');
                      } else if (t === 'Expense') {
                        setSelectedMainCat('Household');
                      }
                    }}
                    className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                      modalTxType === t
                        ? t === 'Income'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : t === 'Expense'
                          ? 'bg-[#161918] text-white shadow-xs'
                          : 'bg-sky-600 text-white shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* "Copy sample entry" Helper Button as specified */}
              <div className="mt-2.5 flex items-center justify-between px-1">
                <button
                  type="button"
                  onClick={handleCopySampleEntry}
                  className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-900 flex items-center gap-1 underline cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedSample ? 'Sample values applied!' : 'Copy sample entry'}</span>
                </button>
                <span className="text-[10px] text-neutral-400">
                  Auto-updates account balances
                </span>
              </div>

              {formError && (
                <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form id="finance-transaction-modal-form" onSubmit={handleSubmit} className="mt-3 space-y-4">
              {/* Amount (₹) */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={amountInput}
                  onChange={e => setAmountInput(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 text-base sm:text-lg font-black bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                />
              </div>

              {/* Category (If Expense or Income) */}
              {modalTxType !== 'Transfer' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-700">Main Category</label>
                    <select
                      value={selectedMainCat}
                      onChange={e => {
                        const newCat = e.target.value;
                        setSelectedMainCat(newCat);
                        if (modalTxType === 'Expense') {
                          const found = EXPENSE_CATEGORIES.find(c => c.main === newCat);
                          if (found && found.sub[0]) setSelectedSubCat(found.sub[0]);
                        }
                      }}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                    >
                      {modalTxType === 'Expense'
                        ? EXPENSE_CATEGORIES.map(c => (
                            <option key={c.main} value={c.main}>
                              {c.main}
                            </option>
                          ))
                        : INCOME_CATEGORIES.map(c => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-700">Subcategory / Details</label>
                    {modalTxType === 'Expense' ? (
                      <select
                        value={selectedSubCat}
                        onChange={e => setSelectedSubCat(e.target.value)}
                        className="w-full px-3 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                      >
                        {(
                          EXPENSE_CATEGORIES.find(c => c.main === selectedMainCat)?.sub || []
                        ).map(s => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={selectedSubCat}
                        onChange={e => setSelectedSubCat(e.target.value)}
                        placeholder="e.g. Consulting, Monthly Salary"
                        className="w-full px-3 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Paid Through / Received In Accounts */}
              {modalTxType === 'Expense' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Paid Through Account</label>
                  <select
                    value={fromAccountId}
                    onChange={e => setFromAccountId(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                  >
                    {accounts.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.accountName} (Balance: {formatCurrency(a.currentBalance, '₹')})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {modalTxType === 'Income' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Received In Account</label>
                  <select
                    value={toAccountId}
                    onChange={e => setToAccountId(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                  >
                    {accounts.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.accountName} (Balance: {formatCurrency(a.currentBalance, '₹')})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {modalTxType === 'Transfer' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-700">From Account (Debited)</label>
                    <select
                      value={fromAccountId}
                      onChange={e => setFromAccountId(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                    >
                      {accounts.map(a => (
                        <option key={a.id} value={a.id}>
                          {a.accountName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-700">To Account (Credited)</label>
                    <select
                      value={toAccountId}
                      onChange={e => setToAccountId(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                    >
                      {accounts.map(a => (
                        <option key={a.id} value={a.id}>
                          {a.accountName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Description & Payee */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Description</label>
                  <input
                    type="text"
                    value={descriptionInput}
                    onChange={e => setDescriptionInput(e.target.value)}
                    placeholder="e.g. Groceries, Car fuel"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">
                    {modalTxType === 'Income' ? 'Payer / Source' : 'Payee / Merchant'}
                  </label>
                  <input
                    type="text"
                    value={payeeOrPayerInput}
                    onChange={e => setPayeeOrPayerInput(e.target.value)}
                    placeholder="e.g. Supermarket / Employer"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              {/* Date */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Date</label>
                <input
                  type="date"
                  value={dateInput}
                  onChange={e => setDateInput(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none"
                />
              </div>

              </form>
            </div>
          </AdaptiveModalShell>
        );
      })()}
    </div>
  );
};
