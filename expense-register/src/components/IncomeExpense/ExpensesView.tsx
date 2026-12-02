import React, { useState } from 'react';
import {
  ArrowDownLeft,
  Plus,
  Home,
  User,
  Building,
  CreditCard,
  Car,
  Users,
  HelpCircle,
  AlertCircle,
  Pencil,
  Trash2,
  X,
  RotateCcw,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Transaction } from '../../types/finance';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import { EXPENSE_TAXONOMY } from '../../data/initialData';
import { EditExpenseModal } from './EditExpenseModal';
import { DynamicCategoriesView } from '../Settings/DynamicCategoriesView';
import {
  PASTEL_KPI_THEMES,
  PASTEL_TONE_SEQUENCE,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  EDIT_CIRCLE_BTN,
  DELETE_CIRCLE_BTN,
} from '../../utils/cardTheme';

export const ExpensesView: React.FC = () => {
  const {
    transactions,
    currentMonthExpenses,
    setIsAddTxModalOpen,
    setAddTxInitialType,
    accounts,
    deleteTransaction,
  } = useFinance();

  const [viewMode, setViewMode] = useState<'expenses' | 'categories'>('expenses');
  const [selectedMainCat, setSelectedMainCat] = useState<string>('all');
  const [editingExpense, setEditingExpense] = useState<Transaction | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Transaction | null>(null);

  const expenseTxs = transactions.filter(
    (t) => t.type === 'expense' || (t.type === 'loan_payment' && (t.interestAmount || 0) > 0)
  );

  const filteredExpenses =
    selectedMainCat === 'all'
      ? expenseTxs
      : expenseTxs.filter((t) => t.category === selectedMainCat);

  const categoryTotals: Record<string, number> = {};
  expenseTxs.forEach((t) => {
    const amt =
      t.type === 'loan_payment'
        ? (t.interestAmount || 0) + (t.processingFee || 0)
        : t.amount;
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + amt;
  });

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'Household':
        return Home;
      case 'Personal':
        return User;
      case 'Property':
        return Building;
      case 'Finance':
        return CreditCard;
      case 'Vehicle':
        return Car;
      case 'Family':
        return Users;
      default:
        return HelpCircle;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-[#262422]">
            Expense Management
          </h1>
          <p className="text-xs text-[#78716c] mt-0.5">
            Categorized daily expenses across Household, Property, Vehicle, Finance, and Family
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex p-1 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold shadow-2xs">
            <button
              onClick={() => setViewMode('expenses')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                viewMode === 'expenses'
                  ? 'bg-[#1e1e24] text-white shadow-2xs'
                  : 'text-[#78716c] hover:bg-[#f4efe8]'
              }`}
            >
              Expenses Ledger
            </button>
            <button
              onClick={() => setViewMode('categories')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                viewMode === 'categories'
                  ? 'bg-[#1e1e24] text-white shadow-2xs'
                  : 'text-[#78716c] hover:bg-[#f4efe8]'
              }`}
            >
              Category &amp; Budgets
            </button>
          </div>

          <button
            onClick={() => {
              setAddTxInitialType('expense');
              setIsAddTxModalOpen(true);
            }}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {viewMode === 'categories' ? (
        <DynamicCategoriesView />
      ) : (
        <>
          {/* Accounting Notice Banner */}
          <div className="p-4 bg-[#fbf3e1] border border-[#f0e0be] rounded-[20px] flex items-center justify-between text-xs text-[#5e481b]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0 shadow-2xs">
                <AlertCircle className="w-4 h-4" />
              </div>
              <span>
                <strong>Accounting Protection Rule:</strong> Loan principal repayments (e.g. ₹15,200 for Car EMI) reduce liability and are not counted as expenses. Only true financing charges (₹3,300 interest) appear in this ledger.
              </span>
            </div>
          </div>

          {/* Category Cards inside White Strip */}
          <div className={KPI_STRIP_WRAPPER}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
              {Object.keys(EXPENSE_TAXONOMY).map((cat, idx) => {
                const Icon = getCategoryIcon(cat);
                const total = categoryTotals[cat] || 0;
                const isSelected = selectedMainCat === cat;
                const theme = PASTEL_KPI_THEMES[PASTEL_TONE_SEQUENCE[idx % PASTEL_TONE_SEQUENCE.length]];

                return (
                  <div
                    key={cat}
                    onClick={() => setSelectedMainCat(isSelected ? 'all' : cat)}
                    className={`cursor-pointer p-4 rounded-[20px] transition-all flex flex-col justify-between gap-2.5 group ${
                      theme.card
                    } ${isSelected ? 'ring-2 ring-[#111115]' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`w-8 h-8 rounded-full ${theme.iconCircle} flex items-center justify-center shrink-0`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <ArrowDownLeft className={`w-3.5 h-3.5 ${theme.arrow}`} />
                    </div>

                    <div>
                      <div className={`text-xs font-semibold flex items-center justify-between ${theme.title}`}>
                        <span>{cat}</span>
                        {isSelected && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-white text-[#1e1e24]">
                            Filtered
                          </span>
                        )}
                      </div>
                      <div className={`text-2xl font-black tracking-tight tabular-nums ${theme.value}`}>
                        {formatRupee(total)}
                      </div>
                      <p className={`text-[11px] mt-0.5 truncate font-medium ${theme.sub}`}>
                        {EXPENSE_TAXONOMY[cat].slice(0, 2).join(', ')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Expenses Table */}
          <div className={SECTION_CARD}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={HEADER_ICON_BOX}>
                  <ArrowDownLeft className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                      {selectedMainCat === 'all' ? 'All Expenses' : `${selectedMainCat} Expenses`}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#fdecef] text-[#881d38] border border-[#f6cad3]">
                      {filteredExpenses.length} Records
                    </span>
                  </div>
                  <p className="text-xs text-[#6b655e]">Itemized category spend excluding loan principal repayments</p>
                </div>
              </div>
              {selectedMainCat !== 'all' && (
                <button
                  onClick={() => setSelectedMainCat('all')}
                  className="text-xs font-bold text-[#881d38] bg-[#fdecef] hover:bg-[#fbe0e5] border border-[#f6cad3] px-3.5 py-1.5 rounded-full transition-colors self-start sm:self-auto"
                >
                  Clear Filter
                </button>
              )}
            </div>

            <div className="overflow-x-auto rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8]">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="bg-[#f8f5ef] border-b border-[#ece5db] text-[11px] font-bold text-[#78716c] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Expense Details</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Paid Through</th>
                <th className="px-5 py-3 text-right">Amount (₹)</th>
                <th className="px-5 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece5db]/60 font-medium">
              {filteredExpenses.map((tx) => {
                const acc = accounts.find((a) => a.id === tx.accountId)?.name || 'Account';
                const actualExpenseAmount =
                  tx.type === 'loan_payment'
                    ? (tx.interestAmount || 0) + (tx.processingFee || 0)
                    : tx.amount;

                return (
                  <tr key={tx.id} className="hover:bg-[#fcfaf7] transition-colors group">
                    <td className="px-5 py-3 text-[#78716c] whitespace-nowrap">
                      {formatDateDisplay(tx.date, true)}
                    </td>
                    <td className="px-5 py-3 font-bold text-[#262422]">
                      <div>{tx.description}</div>
                      {tx.type === 'loan_payment' && (
                        <span className="text-[10px] text-[#482a82] font-bold bg-[#f2edfc] border border-[#ddd3f5] px-2 py-0.5 rounded-full">
                          Loan Interest Portion
                        </span>
                      )}
                      {tx.referenceNumber && (
                        <span className="text-[10px] text-[#a8a29e] font-mono block mt-0.5">
                          Ref: {tx.referenceNumber}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-[#57534e]">
                      <div className="font-semibold text-[#262422]">
                        {tx.category} · {tx.subcategory || 'General'}
                      </div>
                      {(tx.projectName || tx.materialCategory || tx.expenseNature === 'business') && (
                        <div className="text-[10px] text-[#78716c] mt-0.5">
                          {[
                            tx.expenseNature === 'business' ? 'Business' : null,
                            tx.projectName ? `Project: ${tx.projectName}` : null,
                            tx.materialCategory ? `Material: ${tx.materialCategory}` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 font-semibold text-[#57534e] whitespace-nowrap">{acc}</td>
                    <td className="px-5 py-3 text-right font-black text-rose-600 text-sm whitespace-nowrap">
                      - {formatRupee(actualExpenseAmount)}
                    </td>
                    <td className="px-5 py-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setEditingExpense(tx)}
                          className={EDIT_CIRCLE_BTN}
                          title="Edit & replace inaccurate data"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingExpense(tx)}
                          className={DELETE_CIRCLE_BTN}
                          title="Delete expense and restore account balance"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {deletingExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white border border-[#ebe4d8] rounded-[26px] p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#ebe4d8]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#fdecef] border border-[#f6cad3] text-[#9b2c43] flex items-center justify-center">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1e1e24]">Delete Recorded Expense?</h3>
                  <p className="text-[11px] text-[#6b655e]">Reverse ledger impact and refund balance</p>
                </div>
              </div>
              <button
                onClick={() => setDeletingExpense(null)}
                className="w-8 h-8 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-[#5e5851]" />
              </button>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#ece5db] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-stone-500">Item:</span>
                <span className="font-bold text-[#262422]">{deletingExpense.description}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Amount:</span>
                <span className="font-black text-rose-600">{formatRupee(deletingExpense.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Paid from:</span>
                <span className="font-semibold text-stone-700">
                  {accounts.find((a) => a.id === deletingExpense.accountId)?.name}
                </span>
              </div>
              <div className="pt-2 border-t border-stone-100 flex items-center gap-2 text-emerald-700 font-semibold text-[11px]">
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {formatRupee(deletingExpense.amount)} will be refunded back to this account balance.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingExpense(null)}
                className="px-4 py-2 text-xs font-bold text-[#78716c] hover:text-[#262422]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteTransaction(deletingExpense.id);
                  setDeletingExpense(null);
                }}
                className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition-colors"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

          {/* Edit Expense Modal with Multi-Layout */}
          <EditExpenseModal
            isOpen={!!editingExpense}
            onClose={() => setEditingExpense(null)}
            transaction={editingExpense}
          />
        </>
      )}
    </div>
  );
};
