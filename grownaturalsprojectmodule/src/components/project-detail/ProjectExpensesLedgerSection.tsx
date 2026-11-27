import React, { useState, useMemo } from 'react';
import { LandscapingProject, DailyExpenseItem } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import {
  Receipt,
  Plus,
  Coins,
  Filter,
  DollarSign,
  Coffee,
  Truck,
  Fuel,
  Wrench,
  HelpCircle,
  CheckCircle2,
  Edit2,
  Trash2,
  X,
} from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';

interface ProjectExpensesLedgerSectionProps {
  project: LandscapingProject;
  onOpenExpenseModal: () => void;
}

export const ProjectExpensesLedgerSection: React.FC<ProjectExpensesLedgerSectionProps> = ({
  project,
  onOpenExpenseModal,
}) => {
  const { updateProject, deleteExpense, setCurrentView, currency } = useProjects();
  const fin = calculateProjectFinancials(project);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Edit Expense State
  const [editingExpense, setEditingExpense] = useState<(DailyExpenseItem & { date: string; logId: string }) | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editCategory, setEditCategory] = useState<DailyExpenseItem['category']>('Tea & Snacks');
  const [editDescription, setEditDescription] = useState('');
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editReceiptUrl, setEditReceiptUrl] = useState('');

  // Delete Expense State
  const [deleteExpenseItem, setDeleteExpenseItem] = useState<(DailyExpenseItem & { date: string; logId: string }) | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  type CombinedExpenseRow = DailyExpenseItem & {
    date: string;
    logId: string;
    source: 'daily' | 'company';
    payeeName?: string;
    paymentMode?: string;
    companyStatus?: string;
  };

  // Flatten all daily expenses from step5DailyOperations + linked company expenses register
  const allCombinedExpenses = useMemo<CombinedExpenseRow[]>(() => {
    const list: CombinedExpenseRow[] = [];
    (project.step5DailyOperations || []).forEach((log) => {
      (log.expenses || []).forEach((exp) => {
        list.push({
          ...exp,
          date: log.date,
          logId: log.id,
          source: 'daily',
        });
      });
    });
    (project.linkedCompanyExpenses || []).forEach((ce) => {
      list.push({
        id: ce.id,
        category: (ce.category as DailyExpenseItem['category']) || 'Miscellaneous',
        description: ce.payeeName ? `${ce.title} · Payee: ${ce.payeeName}` : ce.title,
        amount: Number(ce.amount) || 0,
        date: ce.date,
        logId: 'company-register',
        source: 'company',
        payeeName: ce.payeeName,
        paymentMode: ce.paymentMode,
        companyStatus: ce.status,
      });
    });
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [project.step5DailyOperations, project.linkedCompanyExpenses]);

  const dailySiteExpensesTotal = useMemo(
    () => allCombinedExpenses.filter((e) => e.source === 'daily').reduce((s, e) => s + e.amount, 0),
    [allCombinedExpenses]
  );
  const companyLinkedTotal = fin.expenseBreakdown?.companyExpensesTotal || 0;
  const totalCombinedOperationalExpenses = dailySiteExpensesTotal + companyLinkedTotal;

  // Filtered expenses
  const filteredExpenses = useMemo(() => {
    if (selectedCategory === 'all') return allCombinedExpenses;
    if (selectedCategory === 'company_register') {
      return allCombinedExpenses.filter((e) => e.source === 'company');
    }
    return allCombinedExpenses.filter((e) => e.category === selectedCategory);
  }, [allCombinedExpenses, selectedCategory]);

  const categories = [
    { id: 'all', label: 'All Categories' },
    { id: 'company_register', label: 'Company Register' },
    { id: 'Tea & Snacks', label: 'Tea & Snacks', icon: Coffee },
    { id: 'Food & Meals', label: 'Food & Meals', icon: Receipt },
    { id: 'Fuel & Diesel', label: 'Fuel & Diesel', icon: Fuel },
    { id: 'Local Tempo / Transport', label: 'Transport & Freight', icon: Truck },
    { id: 'Consumables & Tools', label: 'Tools & Hardware', icon: Wrench },
    { id: 'Miscellaneous', label: 'Miscellaneous', icon: HelpCircle },
  ];

  const totalFilteredAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  const handleOpenEdit = (exp: DailyExpenseItem & { date: string; logId: string }) => {
    setEditingExpense(exp);
    setEditDate(exp.date);
    setEditCategory(exp.category);
    setEditDescription(exp.description);
    setEditAmount(exp.amount);
    setEditReceiptUrl(exp.receiptPhotoUrl || '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense || editAmount <= 0) return;

    const updatedLogs = (project.step5DailyOperations || []).map((log) => {
      if (log.id !== editingExpense.logId) return log;
      const updatedExpenses = (log.expenses || []).map((exp) => {
        if (exp.id !== editingExpense.id) return exp;
        return {
          ...exp,
          category: editCategory,
          description: editDescription.trim() || exp.description,
          amount: Number(editAmount),
          receiptPhotoUrl: editReceiptUrl.trim() || undefined,
        };
      });
      return { ...log, expenses: updatedExpenses };
    });

    const updatedProject: LandscapingProject = {
      ...project,
      step5DailyOperations: updatedLogs,
      updatedAt: new Date().toISOString().split('T')[0],
    };

    updateProject(updatedProject);
    setEditingExpense(null);
    showToast('Expense voucher updated successfully');
  };

  const handleDeleteExpense = () => {
    if (!deleteExpenseItem) return;

    const updatedLogs = (project.step5DailyOperations || []).map((log) => {
      if (log.id !== deleteExpenseItem.logId) return log;
      return {
        ...log,
        expenses: (log.expenses || []).filter((exp) => exp.id !== deleteExpenseItem.id),
      };
    });

    const updatedProject: LandscapingProject = {
      ...project,
      step5DailyOperations: updatedLogs,
      updatedAt: new Date().toISOString().split('T')[0],
    };

    updateProject(updatedProject);
    setDeleteExpenseItem(null);
    showToast('Expense voucher deleted');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toast */}
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-neutral-200/90 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
            Section 09
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
            Site Expenses & Disbursements
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Transport, food meals, tea refreshments, equipment fuel & site miscellaneous costs · Dynamic with edit & delete
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenExpenseModal}
          className="px-4 py-2 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Site Expense</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Total Site + Company Expenses
          </span>
          <div className="text-2xl font-black font-mono text-neutral-900">
            {formatCurrency(totalCombinedOperationalExpenses, currency)}
          </div>
          <span className="text-[10px] text-neutral-500">
            {allCombinedExpenses.length} entries ({(project.linkedCompanyExpenses || []).length} from Company Register)
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Transport &amp; Freight
          </span>
          <div className="text-2xl font-black font-mono text-neutral-900">
            {formatCurrency(fin.expenseBreakdown?.transportExpensesTotal || 0, currency)}
          </div>
          <span className="text-[10px] text-neutral-500">Lorry, tractor, rubble carting</span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Food &amp; Refreshments
          </span>
          <div className="text-2xl font-black font-mono text-neutral-900">
            {formatCurrency(
              (fin.expenseBreakdown?.foodMealsTotal || 0) + (fin.expenseBreakdown?.teaSnacksTotal || 0),
              currency
            )}
          </div>
          <span className="text-[10px] text-neutral-500">Crew meals &amp; tea biscuits</span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Company Register Linked
          </span>
          <div className="text-2xl font-black font-mono text-neutral-900">
            {formatCurrency(companyLinkedTotal, currency)}
          </div>
          <span className="text-[10px] text-neutral-500">
            Fuel: {formatCurrency(fin.expenseBreakdown?.fuelTotal || 0, currency)} · Reconciled to P&amp;L
          </span>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto touch-scroll pb-1">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-neutral-900 text-white shadow-2xs'
                : 'bg-white hover:bg-neutral-100 text-neutral-700 border border-neutral-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Expense Ledger Table */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-neutral-200/90 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-base font-extrabold text-neutral-900">
            Itemized Expense Entries {selectedCategory !== 'all' && `(${selectedCategory})`}
          </h3>
          <span className="text-xs font-mono font-bold text-neutral-900">
            Total: {formatCurrency(totalFilteredAmount, currency)}
          </span>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Expense Description</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Voucher Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-neutral-400">
                    No expense records found in this category.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp) => (
                  <tr key={`${exp.source}-${exp.id}`} className="hover:bg-neutral-50/80 transition-colors group">
                    <td className="py-3.5 px-4 font-mono font-bold text-neutral-900">
                      {exp.date}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-[10px] font-bold text-neutral-800 border border-neutral-200">
                          {exp.category}
                        </span>
                        {exp.source === 'company' && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-[10px] font-bold text-amber-800 border border-amber-200">
                            Company Register
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-neutral-800 font-medium max-w-[340px]">
                      {exp.description}
                    </td>

                    <td className="py-3.5 px-4 font-mono font-black text-neutral-900 text-sm text-right">
                      {formatCurrency(exp.amount, currency)}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {exp.source === 'company' ? exp.companyStatus || 'Recorded' : 'Verified Voucher'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {exp.source === 'daily' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <EditActionButton
                            onClick={() => handleOpenEdit(exp)}
                            title="Edit expense voucher"
                          />
                          <DeleteActionButton
                            onClick={() => setDeleteExpenseItem(exp)}
                            title="Delete expense voucher"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCurrentView('expenses')}
                            className="px-2.5 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[10px] font-bold cursor-pointer"
                          >
                            Manage
                          </button>
                          <DeleteActionButton
                            onClick={() => {
                              deleteExpense(exp.id);
                              showToast('Company expense removed and P&L updated.');
                            }}
                            title="Delete company expense"
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT EXPENSE MODAL */}
      <AdaptiveModalShell
        isOpen={Boolean(editingExpense)}
        onClose={() => setEditingExpense(null)}
        title="Edit Site Expense Voucher"
        subtitle="Modify date, category, description, or expenditure amount"
      >
        <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Expense Date *</label>
              <input
                type="date"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Category</label>
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value as any)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              >
                <option value="Tea & Snacks">Tea & Snacks</option>
                <option value="Food & Meals">Food & Meals</option>
                <option value="Fuel & Diesel">Fuel & Diesel</option>
                <option value="Local Tempo / Transport">Transport & Freight</option>
                <option value="Consumables & Tools">Tools & Hardware</option>
                <option value="Miscellaneous">Miscellaneous</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Expense Description *</label>
            <input
              type="text"
              required
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Amount ({currency}) *</label>
              <input
                type="number"
                min="1"
                required
                value={editAmount}
                onChange={(e) => setEditAmount(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Receipt Ref / URL</label>
              <input
                type="text"
                placeholder="Bill # or receipt reference"
                value={editReceiptUrl}
                onChange={(e) => setEditReceiptUrl(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingExpense(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-black text-white cursor-pointer"
            >
              Save Voucher
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* CONFIRM DELETE MODAL */}
      <AdaptiveModalShell
        isOpen={Boolean(deleteExpenseItem)}
        onClose={() => setDeleteExpenseItem(null)}
        title="Delete Expense Voucher"
        subtitle="Are you sure you want to remove this expense record?"
      >
        <div className="p-6 space-y-4">
          <p className="text-xs text-neutral-600">
            This will permanently delete this {formatCurrency(deleteExpenseItem?.amount || 0, currency)} expense voucher ({deleteExpenseItem?.description}) from the project expense ledger.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setDeleteExpenseItem(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteExpense}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </AdaptiveModalShell>
    </div>
  );
};
