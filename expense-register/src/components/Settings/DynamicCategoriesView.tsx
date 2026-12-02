import React, { useState, useMemo } from 'react';
import {
  Tag,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ShieldCheck,
  X,
  Lock,
  Eye,
  Sliders,
  DollarSign,
  TrendingDown,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { DynamicCategory } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';
import { CustomDropdown } from '../Common/CustomDropdown';
import {
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  EDIT_CIRCLE_BTN,
  DELETE_CIRCLE_BTN,
  NEUTRAL_PILL_BTN,
} from '../../utils/cardTheme';

export const DynamicCategoriesView: React.FC = () => {
  const {
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    transactions,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<'all' | 'expense' | 'income'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<DynamicCategory | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [type, setType] = useState<'expense' | 'income' | 'both'>('expense');
  const [monthlyBudget, setMonthlyBudget] = useState('20000');
  const [subcategories, setSubcategories] = useState<string[]>([]);
  const [newSubInput, setNewSubInput] = useState('');
  const [color, setColor] = useState('#fae4be');
  const [visibility, setVisibility] = useState<'normal' | 'private'>('normal');

  // Safe Deletion Reassign Modal State
  const [deletingCat, setDeletingCat] = useState<DynamicCategory | null>(null);
  const [reassignTargetCat, setReassignTargetCat] = useState<string>('');

  // Calculate current month's actual spending per category for overspend warnings
  const currentMonthSpentMap = useMemo(() => {
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const map: Record<string, number> = {};

    transactions.forEach((tx) => {
      if (!tx.date.startsWith(currentMonthPrefix)) return;
      if (tx.type !== 'expense' && tx.type !== 'loan_payment') return;
      const cat = tx.category;
      map[cat] = (map[cat] || 0) + tx.amount;
    });

    return map;
  }, [transactions]);

  // Transaction count per category for safe delete check
  const txCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.forEach((t) => {
      map[t.category] = (map[t.category] || 0) + 1;
    });
    return map;
  }, [transactions]);

  const filteredCategories = categories.filter((c) => {
    if (activeTab !== 'all') {
      if (activeTab === 'expense' && c.type !== 'expense' && c.type !== 'both') return false;
      if (activeTab === 'income' && c.type !== 'income' && c.type !== 'both') return false;
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchName = c.name.toLowerCase().includes(term);
      const matchSubs = c.subcategories.some((s) => s.toLowerCase().includes(term));
      if (!matchName && !matchSubs) return false;
    }
    return true;
  });

  const openAddModal = () => {
    setEditingCategory(null);
    setName('');
    setType('expense');
    setMonthlyBudget('20000');
    setSubcategories(['General', 'Maintenance']);
    setColor('#fae4be');
    setVisibility('normal');
    setIsModalOpen(true);
  };

  const openEditModal = (cat: DynamicCategory) => {
    setEditingCategory(cat);
    setName(cat.name);
    setType(cat.type);
    setMonthlyBudget(cat.monthlyBudget?.toString() || '0');
    setSubcategories([...cat.subcategories]);
    setColor(cat.color || '#fae4be');
    setVisibility(cat.visibility);
    setIsModalOpen(true);
  };

  const handleAddSubcategory = () => {
    if (!newSubInput.trim()) return;
    if (!subcategories.includes(newSubInput.trim())) {
      setSubcategories([...subcategories, newSubInput.trim()]);
    }
    setNewSubInput('');
  };

  const handleRemoveSubcategory = (index: number) => {
    setSubcategories(subcategories.filter((_, idx) => idx !== index));
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const data: Omit<DynamicCategory, 'id' | 'orderIndex'> = {
      name: name.trim(),
      type,
      monthlyBudget: parseFloat(monthlyBudget) || 0,
      subcategories: subcategories.length > 0 ? subcategories : ['General'],
      color,
      visibility,
      status: 'active',
      icon: 'Tag',
    };

    if (editingCategory) {
      updateCategory({
        ...editingCategory,
        ...data,
      });
    } else {
      addCategory(data);
    }

    setIsModalOpen(false);
  };

  const handleToggleStatus = (cat: DynamicCategory) => {
    updateCategory({
      ...cat,
      status: cat.status === 'active' ? 'disabled' : 'active',
    });
  };

  const handleDeleteClick = (cat: DynamicCategory) => {
    const count = txCountMap[cat.name] || 0;
    if (count > 0) {
      // Must prompt to reassign transactions safely!
      setDeletingCat(cat);
      const otherCat = categories.find((c) => c.id !== cat.id)?.name || 'Other';
      setReassignTargetCat(otherCat);
    } else {
      deleteCategory(cat.id);
    }
  };

  const handleConfirmReassignDelete = () => {
    if (!deletingCat) return;
    deleteCategory(deletingCat.id, reassignTargetCat);
    setDeletingCat(null);
  };

  return (
    <div className="space-y-5">
      {/* Top Header & Filter Card */}
      <div className={SECTION_CARD}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={HEADER_ICON_BOX}>
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-[#1e1e24]">
                Dynamic Category &amp; Budget Management
              </h1>
              <p className="text-xs text-[#6b655e] mt-0.5">
                Organize main categories, subcategory lists, monthly budget limits with real-time overspending alerts, and active statuses
              </p>
            </div>
          </div>

          <button
            onClick={openAddModal}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5 self-start sm:self-auto`}
          >
            <Plus className="w-3.5 h-3.5 text-[#c3e6cf]" />
            <span>Add New Category</span>
          </button>
        </div>

        <div className="pt-3 border-t border-[#ebe4d8] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-[#faf7f2] border border-[#ebe4d8] rounded-full text-xs font-bold w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3.5 py-1.5 rounded-full transition-all ${
                activeTab === 'all'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              All Categories ({categories.length})
            </button>
            <button
              onClick={() => setActiveTab('expense')}
              className={`px-3.5 py-1.5 rounded-full transition-all ${
                activeTab === 'expense'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              Expenses Only
            </button>
            <button
              onClick={() => setActiveTab('income')}
              className={`px-3.5 py-1.5 rounded-full transition-all ${
                activeTab === 'income'
                  ? 'bg-[#111115] text-white shadow-2xs'
                  : 'text-[#6b655e] hover:text-[#1e1e24]'
              }`}
            >
              Income Streams
            </button>
          </div>

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search category or subcategory..."
            className="w-full sm:w-64 px-3.5 py-2 bg-[#faf7f2] border border-[#ebe4d8] rounded-full text-xs font-medium text-[#1e1e24] outline-none"
          />
        </div>
      </div>

      {/* Categories Table */}
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xs overflow-hidden p-3 sm:p-4">
        <div className="overflow-x-auto rounded-[20px] border border-[#ebe4d8] bg-[#fdfbf8]">
          <table className="w-full min-w-[580px] text-left text-xs">
            <thead className="bg-[#faf7f2] text-[#6b655e] font-bold uppercase tracking-wider text-[10px] border-b border-[#ebe4d8]">
              <tr>
                <th className="py-3.5 px-4">Order</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Subcategories</th>
                <th className="py-3.5 px-4">Monthly Budget</th>
                <th className="py-3.5 px-4">Month Spent</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece5db]/60">
              {filteredCategories.map((cat, index) => {
                const spent = currentMonthSpentMap[cat.name] || 0;
                const budget = cat.monthlyBudget || 0;
                const isOverspent = budget > 0 && spent > budget;
                const percent = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
                const txCount = txCountMap[cat.name] || 0;

                return (
                  <tr
                    key={cat.id}
                    className={`hover:bg-[#fcfaf7] transition-colors ${
                      cat.status === 'disabled' ? 'opacity-50' : ''
                    }`}
                  >
                    {/* Order Controls */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => reorderCategories(index, index - 1)}
                          className="p-1 text-[#78716c] hover:text-[#1e1e24] disabled:opacity-20"
                          title="Move Up"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === categories.length - 1}
                          onClick={() => reorderCategories(index, index + 1)}
                          className="p-1 text-[#78716c] hover:text-[#1e1e24] disabled:opacity-20"
                          title="Move Down"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    {/* Category Name & Color Tag */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-stone-300"
                          style={{ backgroundColor: cat.color || '#fae4be' }}
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[#262422]">{cat.name}</span>
                            {cat.visibility === 'private' && (
                              <span className="text-[10px] text-amber-800 font-bold">🔒 Private</span>
                            )}
                          </div>
                          <span className="text-[10px] text-[#78716c] block">
                            Type: {cat.type.toUpperCase()} · {txCount} Transactions
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Subcategories Count & Pills */}
                    <td className="py-3 px-4">
                      <div className="space-y-1">
                        <span className="font-bold text-[#262422]">
                          {cat.subcategories.length} Subcategories
                        </span>
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {cat.subcategories.slice(0, 3).map((sub, sIdx) => (
                            <span
                              key={sIdx}
                              className="px-1.5 py-0.5 rounded text-[10px] bg-[#f4efe8] text-[#78716c]"
                            >
                              {sub}
                            </span>
                          ))}
                          {cat.subcategories.length > 3 && (
                            <span className="text-[10px] text-stone-400">
                              +{cat.subcategories.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Monthly Budget */}
                    <td className="py-3 px-4">
                      {budget > 0 ? (
                        <span className="font-bold text-[#262422]">{formatRupee(budget)}</span>
                      ) : (
                        <span className="text-[#78716c]">—</span>
                      )}
                    </td>

                    {/* Month Spent & Overspend Alert */}
                    <td className="py-3 px-4">
                      <div className="space-y-1 min-w-[120px]">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={`font-bold ${isOverspent ? 'text-rose-600' : 'text-[#262422]'}`}>
                            {formatRupee(spent)}
                          </span>
                          {budget > 0 && (
                            <span className={`text-[10px] font-bold ${isOverspent ? 'text-rose-600' : 'text-[#78716c]'}`}>
                              {percent}%
                            </span>
                          )}
                        </div>

                        {budget > 0 && (
                          <div className="w-full h-1.5 rounded-full bg-[#ece5db] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                isOverspent ? 'bg-rose-500' : percent > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        )}

                        {isOverspent && (
                          <span className="text-[10px] font-bold text-rose-600 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Over budget by {formatRupee(spent - budget)}!
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status Toggle */}
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(cat)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-all ${
                          cat.status === 'active'
                            ? PASTEL_KPI_THEMES.mint.pill
                            : 'bg-[#faf7f2] text-[#6b655e] border border-[#ebe4d8]'
                        }`}
                      >
                        {cat.status === 'active' ? 'Active' : 'Disabled'}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(cat)}
                          className={EDIT_CIRCLE_BTN}
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(cat)}
                          className={`${NEUTRAL_PILL_BTN} py-1 px-2.5 text-[11px]`}
                        >
                          {cat.status === 'active' ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(cat)}
                          className={DELETE_CIRCLE_BTN}
                          title="Delete"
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

      {/* Add / Edit Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-[#faf7f2] rounded-3xl border border-[#ece5db] shadow-2xl max-w-lg w-full overflow-hidden flex flex-col">
            <div className="px-6 py-4 bg-[#f4efe8] border-b border-[#ece5db] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#262422]">
                {editingCategory ? 'Edit Dynamic Category' : 'Create New Category'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-[#78716c] hover:text-[#262422] rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Household, Vehicle, Travel"
                    className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Category Type *
                  </label>
                  <CustomDropdown
                    value={type}
                    onChange={(val) => setType(val as any)}
                    options={[
                      { value: 'expense', label: 'Expense Category', badge: 'Outflow' },
                      { value: 'income', label: 'Income Stream', badge: 'Inflow' },
                      { value: 'both', label: 'Both (Income & Expense)', badge: 'Hybrid' },
                    ]}
                    placeholder="Select type..."
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Monthly Budget (₹)
                  </label>
                  <input
                    type="number"
                    value={monthlyBudget}
                    onChange={(e) => setMonthlyBudget(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422]"
                  />
                </div>
              </div>

              {/* Subcategories Editor */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-[#78716c] uppercase">
                  Subcategories ({subcategories.length})
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newSubInput}
                    onChange={(e) => setNewSubInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubcategory();
                      }
                    }}
                    placeholder="Type subcategory and press Add"
                    className="flex-1 px-3 py-1.5 bg-white border border-[#ece5db] rounded-xl text-xs font-medium text-[#262422]"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubcategory}
                    className="px-3.5 py-1.5 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold transition-colors"
                  >
                    + Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 p-2 bg-white rounded-2xl border border-[#ece5db] max-h-36 overflow-y-auto">
                  {subcategories.map((sub, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#fcfaf7] border border-[#ece5db] flex items-center gap-1.5"
                    >
                      <span>{sub}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSubcategory(idx)}
                        className="text-stone-400 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Color & Visibility */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Theme Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="w-9 h-9 p-0.5 rounded-xl border border-[#ece5db] cursor-pointer"
                    />
                    <span className="text-xs font-mono text-[#78716c]">{color}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                    Privacy Level
                  </label>
                  <CustomDropdown
                    value={visibility}
                    onChange={(val) => setVisibility(val as any)}
                    options={[
                      { value: 'normal', label: '🟢 Normal', description: 'Visible in all reports' },
                      { value: 'private', label: '🔒 Private Vault', description: 'PIN protected in Private Vault' },
                    ]}
                    placeholder="Select privacy..."
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#ebe4d8] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-[#ebe4d8] bg-[#faf7f2] rounded-full text-xs font-bold text-[#5e5851] hover:bg-[#f2ece2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold shadow-2xs"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Safe Deletion Reassign Modal */}
      {deletingCat && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-[#ece5db]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#262422]">
                  Safe Category Deletion Protection
                </h3>
                <p className="text-xs text-[#78716c]">
                  Existing transactions cannot be left orphaned.
                </p>
              </div>
            </div>

            <p className="text-xs text-[#57534e] leading-relaxed">
              Category <strong>&quot;{deletingCat.name}&quot;</strong> is currently linked to{' '}
              <strong>{txCountMap[deletingCat.name] || 0} transactions</strong>. To preserve your ledger balance, please select a replacement category to safely reassign them:
            </p>

            <div>
              <label className="block text-[10px] font-bold text-[#78716c] uppercase mb-1">
                Reassign All Existing Transactions To:
              </label>
              <CustomDropdown
                value={reassignTargetCat}
                onChange={(val) => setReassignTargetCat(val)}
                options={categories
                  .filter((c) => c.id !== deletingCat.id)
                  .map((c) => ({
                    value: c.name,
                    label: c.name,
                    badge: c.type,
                    badgeColor: c.type === 'expense' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                  }))}
                placeholder="Select replacement category..."
                widthClass="w-full"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#ece5db]">
              <button
                type="button"
                onClick={() => setDeletingCat(null)}
                className="px-3.5 py-2 border border-[#ece5db] rounded-xl text-xs font-bold text-[#78716c] hover:bg-[#f4efe8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReassignDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs"
              >
                Reassign &amp; Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
