import React, { useState, useEffect, useMemo } from 'react';
import {
  Pencil,
  Calendar,
  Tag,
  CreditCard,
  FileText,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Loader2,
  FolderKanban,
  Package,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Transaction, ExpensePaymentMethod } from '../../types/finance';
import { EXPENSE_TAXONOMY } from '../../data/initialData';
import { formatRupee } from '../../utils/formatters';
import { RightDrawerModal } from '../Common/RightDrawerModal';
import { CustomDropdown } from '../Common/CustomDropdown';
import {
  AiExpenseCategorizationResult,
  MATERIAL_EXPENSE_CATEGORIES,
  loadActiveWorkProjects,
  requestAiExpenseCategorization,
} from '../../utils/expenseCategorizer';

interface EditExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
}

export const EditExpenseModal: React.FC<EditExpenseModalProps> = ({
  isOpen,
  onClose,
  transaction,
}) => {
  const { accounts, categories, updateTransaction } = useFinance();

  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [accountId, setAccountId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<ExpensePaymentMethod>('gpay');
  const [paidTo, setPaidTo] = useState<string>('');
  const [category, setCategory] = useState<string>('Household');
  const [subcategory, setSubcategory] = useState<string>('');
  const [expenseNature, setExpenseNature] = useState<'personal' | 'business'>('personal');
  const [projectName, setProjectName] = useState<string>('');
  const [materialCategory, setMaterialCategory] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [isAiCategorizing, setIsAiCategorizing] = useState<boolean>(false);
  const [aiSuggestion, setAiSuggestion] = useState<AiExpenseCategorizationResult | null>(null);
  const [aiError, setAiError] = useState<string>('');

  const activeProjects = useMemo(
    () => (isOpen ? loadActiveWorkProjects() : []),
    [isOpen]
  );

  const mergedCategories = useMemo(() => {
    const map = new Map<string, string[]>();
    categories.forEach((c) => {
      map.set(c.name, [...c.subcategories]);
    });
    Object.entries(EXPENSE_TAXONOMY).forEach(([catName, subs]) => {
      if (!map.has(catName)) {
        map.set(catName, [...subs]);
      }
    });
    return Array.from(map.entries()).map(([name, subcategories]) => ({
      name,
      subcategories,
    }));
  }, [categories]);

  useEffect(() => {
    if (transaction && isOpen) {
      setAmount(transaction.amount.toString());
      setDate(transaction.date ? transaction.date.split('T')[0] : '');
      setAccountId(transaction.accountId);
      setPaymentMethod(transaction.paymentMethod || 'gpay');
      setPaidTo(transaction.paidTo || '');
      setCategory(transaction.category || 'Household');
      setSubcategory(transaction.subcategory || '');
      setExpenseNature(transaction.expenseNature || 'personal');
      setProjectName(transaction.projectName || '');
      setMaterialCategory(transaction.materialCategory || '');
      setDescription(transaction.description || '');
      setReferenceNumber(transaction.referenceNumber || '');
      setNotes(transaction.receiptUrl || '');
      setSaveSuccess(false);
      setAiSuggestion(null);
      setAiError('');
      setIsAiCategorizing(false);
    }
  }, [transaction, isOpen]);

  // When category changes, ensure subcategory is valid
  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    const available =
      mergedCategories.find((c) => c.name === newCat)?.subcategories || [];
    setSubcategory(available[0] || 'General');
  };

  const handleAiCategorize = async () => {
    const desc = description.trim() || paidTo.trim();
    if (desc.length < 3) {
      setAiError('Enter an expense description first so AI can classify it.');
      return;
    }
    setIsAiCategorizing(true);
    setAiError('');
    try {
      const suggestion = await requestAiExpenseCategorization({
        description: desc,
        paidTo: paidTo.trim(),
        amount: parseFloat(amount) || 0,
        availableCategories: mergedCategories,
        availableProjects: activeProjects.map((p) => ({
          name: p.name,
          type: p.type,
          location: p.location,
        })),
        availableMaterialCategories: MATERIAL_EXPENSE_CATEGORIES,
      });

      setAiSuggestion(suggestion);
      setCategory(suggestion.category);
      setSubcategory(suggestion.subcategory);
      setExpenseNature(suggestion.expenseNature);
      setProjectName(suggestion.suggestedProject || '');
      setMaterialCategory(suggestion.suggestedMaterialCategory || '');
    } catch (err: any) {
      setAiError(err?.message || 'AI categorization failed');
    } finally {
      setIsAiCategorizing(false);
    }
  };

  if (!isOpen || !transaction) return null;

  const originalAccount = accounts.find((a) => a.id === transaction.accountId);
  const newAccount = accounts.find((a) => a.id === accountId);
  const originalAmount = transaction.amount;
  const newAmount = parseFloat(amount) || 0;
  const isAccountChanged = accountId !== transaction.accountId;
  const amountDelta = newAmount - originalAmount;

  // Calculate live projected balance(s)
  const calculateAccountProjections = () => {
    if (!originalAccount) return { originalProj: 0, newProj: 0 };

    if (!isAccountChanged) {
      const projected = originalAccount.currentBalance + originalAmount - newAmount;
      return { originalProj: projected, newProj: projected };
    } else {
      const oldAccountProj = originalAccount.currentBalance + originalAmount;
      const newAccountProj = newAccount ? newAccount.currentBalance - newAmount : 0;
      return { originalProj: oldAccountProj, newProj: newAccountProj };
    }
  };

  const { originalProj, newProj } = calculateAccountProjections();

  const handleQuickAdd = (delta: number) => {
    const cur = parseFloat(amount) || 0;
    setAmount(Math.max(0, cur + delta).toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isNaN(newAmount) || newAmount <= 0) return;

    updateTransaction(transaction.id, {
      amount: newAmount,
      date,
      accountId,
      paymentMethod,
      paidTo: paidTo.trim() || undefined,
      category,
      subcategory,
      expenseNature,
      projectName: projectName || undefined,
      materialCategory: materialCategory || undefined,
      description: description.trim(),
      referenceNumber: referenceNumber.trim() || undefined,
      receiptUrl: notes.trim() || undefined,
    });

    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 600);
  };

  const isLoanInterestPayment = transaction.type === 'loan_payment';
  const currentSubcategories =
    mergedCategories.find((c) => c.name === category)?.subcategories || [];

  const modalSidebar = (
    <div className="space-y-5">
      {/* Live Accounting Double-Entry Impact Card */}
      <div className="bg-[#fbf3e1] border border-[#f0e0be] p-5 rounded-[22px] text-[#5e481b] space-y-3">
        <div className="flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-[#7c612b]" />
          <h4 className="text-xs font-bold uppercase tracking-wider">Accounting Reconciliation</h4>
        </div>
        <p className="text-xs text-[#7c612b] leading-relaxed">
          Edits maintain double-entry integrity. Your bank/cash ledger automatically reverses the previous debit and applies the accurate amount.
        </p>

        <div className="space-y-2 pt-2 border-t border-[#f0e0be] text-xs">
          <div className="flex justify-between items-center">
            <span className="opacity-75">Recorded Amount:</span>
            <span className="font-mono font-bold line-through text-[#6b655e]">
              {formatRupee(originalAmount)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="opacity-75">Accurate Amount:</span>
            <span className="font-mono font-black text-rose-700 text-sm">
              {formatRupee(newAmount)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="opacity-75">Ledger Delta:</span>
            <span
              className={`font-mono font-bold px-2.5 py-0.5 rounded-full text-[10px] ${
                amountDelta > 0
                  ? 'bg-[#fdecef] text-[#7a2434] border border-[#f5ced6]'
                  : amountDelta < 0
                  ? 'bg-[#e9f7ee] text-[#165e3b] border border-[#c5e8d1]'
                  : 'bg-white text-[#6b655e] border border-[#ebe4d8]'
              }`}
            >
              {amountDelta > 0 ? `+${formatRupee(amountDelta)} (Debit)` : amountDelta < 0 ? `-${formatRupee(Math.abs(amountDelta))} (Credit)` : 'No Change'}
            </span>
          </div>
        </div>
      </div>

      {/* Account Balances Before & After */}
      <div className="bg-white p-5 rounded-[22px] border border-[#ebe4d8] space-y-3">
        <h4 className="text-xs font-bold uppercase text-[#78716c] tracking-wider">
          Account Balance Impact
        </h4>

        {!isAccountChanged ? (
          <div className="space-y-2 text-xs">
            <div className="font-bold text-[#262422]">{originalAccount?.name}</div>
            <div className="flex items-center justify-between text-stone-500">
              <span>Current balance:</span>
              <span className="font-mono">{formatRupee(originalAccount?.currentBalance || 0)}</span>
            </div>
            <div className="flex items-center justify-between font-bold text-[#262422] pt-1 border-t border-stone-100">
              <span className="flex items-center gap-1 text-emerald-700">
                <ArrowRight className="w-3.5 h-3.5" /> Projected:
              </span>
              <span className="font-mono text-sm">{formatRupee(originalProj)}</span>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100 space-y-1">
              <span className="text-[10px] font-bold text-emerald-700 uppercase block">
                Old Account (Refunded)
              </span>
              <div className="font-bold text-stone-800">{originalAccount?.name}</div>
              <div className="flex justify-between text-stone-500 text-[11px]">
                <span>{formatRupee(originalAccount?.currentBalance || 0)}</span>
                <span className="text-emerald-700 font-bold">→ {formatRupee(originalProj)}</span>
              </div>
            </div>

            <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-100 space-y-1">
              <span className="text-[10px] font-bold text-rose-700 uppercase block">
                New Account (Debited)
              </span>
              <div className="font-bold text-stone-800">{newAccount?.name}</div>
              <div className="flex justify-between text-stone-500 text-[11px]">
                <span>{formatRupee(newAccount?.currentBalance || 0)}</span>
                <span className="text-rose-700 font-bold">→ {formatRupee(newProj)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Adjustment Keypad */}
      <div className="bg-[#fdfbf8] p-4 rounded-[22px] border border-[#ebe4d8] space-y-2">
        <span className="text-[10px] font-bold uppercase text-[#6b655e] block">Quick Amount Adjust</span>
        <div className="grid grid-cols-3 gap-1.5">
          {[-500, -100, 100, 500, 1000, 5000].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => handleQuickAdd(val)}
              className="py-1.5 px-2 text-[10px] font-bold rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#111115] transition-colors"
            >
              {val > 0 ? `+₹${val}` : `-₹${Math.abs(val)}`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Expense Entry"
      subtitle={`Replace inaccurate data for transaction ID: ${transaction.id.slice(0, 14)}...`}
      icon={<Pencil className="w-4 h-4 text-[#7a2434]" />}
      sidebar={modalSidebar}
      defaultWidth="wide"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {isLoanInterestPayment && (
          <div className="p-4 bg-[#f2edfc] border border-[#dfd4f7] rounded-[20px] flex items-center gap-3 text-xs text-[#3f2a5b]">
            <AlertCircle className="w-4 h-4 text-[#5f4785] shrink-0" />
            <div>
              <strong>Loan Payment Record:</strong> Editing this record will adjust the financing interest portion in your expense ledger while preserving amortized principal.
            </div>
          </div>
        )}

        {/* Amount Input */}
        <div>
          <label className="block text-xs font-bold text-[#111115] uppercase tracking-wider mb-2">
            Expense Amount (₹) <span className="text-rose-600">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-[#6b655e]">
              ₹
            </span>
            <input
              type="number"
              step="any"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full pl-10 pr-4 py-3 bg-white border border-[#ebe4d8] rounded-2xl text-2xl font-black text-[#111115] focus:outline-hidden focus:ring-2 focus:ring-[#111115]/15 transition-all"
            />
          </div>
        </div>

        {/* Description with AI Categorize Action */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-[#111115] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#6b655e]" />
              Expense Description <span className="text-rose-600">*</span>
            </label>
            <button
              type="button"
              disabled={isAiCategorizing}
              onClick={handleAiCategorize}
              className="px-3.5 py-1 rounded-full bg-[#111115] hover:bg-black text-white text-[11px] font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {isAiCategorizing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>AI Categorize</span>
            </button>
          </div>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Monthly grocery stock, Petrol refill, Vermicompost for villa site"
            className="w-full px-3.5 py-2.5 bg-white border border-[#ebe4d8] rounded-2xl text-xs font-semibold text-[#111115] focus:outline-hidden focus:ring-2 focus:ring-[#111115]/15"
          />
          {(aiSuggestion || aiError) && (
            <div className="mt-2 p-2.5 rounded-xl bg-[#faf7f2] border border-[#ece5db] text-[11px]">
              {aiError ? (
                <span className="text-rose-700 font-semibold">{aiError}</span>
              ) : aiSuggestion ? (
                <div className="space-y-0.5">
                  <div className="font-bold text-[#262422] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                    Applied: {aiSuggestion.category} · {aiSuggestion.subcategory}
                    {aiSuggestion.suggestedProject ? ` · ${aiSuggestion.suggestedProject}` : ''}
                    {aiSuggestion.suggestedMaterialCategory ? ` · ${aiSuggestion.suggestedMaterialCategory}` : ''}
                  </div>
                  {aiSuggestion.reason && (
                    <div className="text-[10px] text-[#78716c]">
                      {aiSuggestion.reason} ({aiSuggestion.confidence}% confidence)
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Row 2: Date & Paid Through */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#78716c]" />
              Expense Date <span className="text-rose-600">*</span>
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-[#ebe4d8] rounded-2xl text-xs font-semibold text-[#111115] focus:outline-hidden focus:ring-2 focus:ring-[#111115]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#78716c]" />
              Paid Through (Source Account) <span className="text-rose-600">*</span>
            </label>
            <CustomDropdown
              value={accountId}
              onChange={(val) => setAccountId(val)}
              options={accounts.map((acc) => ({
                value: acc.id,
                label: acc.name,
                description: `Current: ${formatRupee(acc.currentBalance)}`,
                badge: acc.accountType
              }))}
              placeholder="Select account..."
            />
          </div>
        </div>

        {/* Row 2.5: Payment Method & Paid To */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#78716c]" />
              Payment Method
            </label>
            <CustomDropdown
              value={paymentMethod}
              onChange={(val) => setPaymentMethod(val as ExpensePaymentMethod)}
              options={[
                { value: 'gpay', label: 'GPay / UPI', badge: 'UPI' },
                { value: 'cash', label: 'Cash in Hand', badge: 'Cash' },
                { value: 'debit_card', label: 'Debit Card', badge: 'Card' },
                { value: 'credit_card', label: 'Credit Card', badge: 'Credit' },
                { value: 'cheque', label: 'Cheque', badge: 'Cheque' },
              ]}
              placeholder="Select payment method..."
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">
              Paid To / Payee / Merchant
            </label>
            <input
              type="text"
              value={paidTo}
              onChange={(e) => setPaidTo(e.target.value)}
              placeholder="e.g. Petrol Bunk, Sharma Electricals"
              className="w-full px-3.5 py-2.5 bg-white border border-[#ebe4d8] rounded-2xl text-xs font-semibold text-[#111115] focus:outline-hidden focus:ring-2 focus:ring-[#111115]/15"
            />
          </div>
        </div>

        {/* Row 3: Category & Subcategory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#78716c]" />
              Main Category <span className="text-rose-600">*</span>
            </label>
            <CustomDropdown
              value={category}
              onChange={(val) => handleCategoryChange(val)}
              options={mergedCategories.map((cat) => ({
                value: cat.name,
                label: cat.name
              }))}
              placeholder="Select category..."
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">
              Subcategory <span className="text-rose-600">*</span>
            </label>
            <CustomDropdown
              value={subcategory}
              onChange={(val) => setSubcategory(val)}
              options={[
                ...currentSubcategories.map((sub) => ({
                  value: sub,
                  label: sub
                })),
                ...(!currentSubcategories.includes(subcategory) && subcategory && subcategory !== 'General'
                  ? [{ value: subcategory, label: subcategory }]
                  : []),
                { value: 'General', label: 'General / Other' }
              ]}
              placeholder="Select subcategory..."
            />
          </div>
        </div>

        {/* Row 3.5: Expense Nature, Project & Material Category */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">
              Expense Nature
            </label>
            <select
              value={expenseNature}
              onChange={(e) => setExpenseNature(e.target.value as 'personal' | 'business')}
              className="w-full px-3.5 py-2.5 bg-white border border-[#ece5db] rounded-2xl text-xs font-semibold text-[#262422]"
            >
              <option value="personal">Personal</option>
              <option value="business">Business (Grow Naturals)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5 flex items-center gap-1.5">
              <FolderKanban className="w-3.5 h-3.5 text-[#78716c]" />
              Project / Work Site
            </label>
            <select
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-[#ece5db] rounded-2xl text-xs font-semibold text-[#262422]"
            >
              <option value="">None / General</option>
              {activeProjects.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
              {projectName && !activeProjects.some((p) => p.name === projectName) && (
                <option value={projectName}>{projectName}</option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-[#78716c]" />
              Material Category
            </label>
            <select
              value={materialCategory}
              onChange={(e) => setMaterialCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-[#ece5db] rounded-2xl text-xs font-semibold text-[#262422]"
            >
              <option value="">None / Non-Material</option>
              {MATERIAL_EXPENSE_CATEGORIES.map((mat) => (
                <option key={mat} value={mat}>
                  {mat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 4: Reference Number & Bill Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">
              Reference / Invoice Number
            </label>
            <input
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="e.g. INV-2026-9041, UPI-998234"
              className="w-full px-3.5 py-2.5 bg-white border border-[#ebe4d8] rounded-2xl text-xs font-semibold text-[#111115] focus:outline-hidden focus:ring-2 focus:ring-[#111115]/15"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#111115] mb-1.5">
              Receipt / Bill Note
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Receipt verified, bill attached"
              className="w-full px-3.5 py-2.5 bg-white border border-[#ebe4d8] rounded-2xl text-xs font-semibold text-[#111115] focus:outline-hidden focus:ring-2 focus:ring-[#111115]/15"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-[#ebe4d8] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-xs font-bold text-[#6b655e] transition-colors"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saveSuccess}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold transition-all shadow-xs ${
              saveSuccess
                ? 'bg-emerald-600 text-white'
                : 'bg-[#111115] hover:bg-black text-white'
            }`}
          >
            {saveSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                Data Accurately Replaced!
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#c5e8d1]" />
                Save & Replace Data
              </>
            )}
          </button>
        </div>
      </form>
    </RightDrawerModal>
  );
};
