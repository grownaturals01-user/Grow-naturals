import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Zap,
  Coffee,
  ShoppingCart,
  Fuel,
  Car,
  Utensils,
  Pill,
  Sparkles,
  ShieldCheck,
  Building2,
  Wallet,
  Loader2,
  FolderKanban,
  Package,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { RightDrawerModal } from './RightDrawerModal';
import { formatRupee } from '../../utils/formatters';
import {
  AiExpenseCategorizationResult,
  MATERIAL_EXPENSE_CATEGORIES,
  loadActiveWorkProjects,
  requestAiExpenseCategorization,
} from '../../utils/expenseCategorizer';

interface QuickPreset {
  id: string;
  name: string;
  amount: number;
  category: string;
  subcategory: string;
  icon: any;
  tag: string;
}

const PRESETS: QuickPreset[] = [
  {
    id: 'chai',
    name: 'Chai & Snacks',
    amount: 50,
    category: 'Household',
    subcategory: 'Food & Dining',
    icon: Coffee,
    tag: '#Snacks',
  },
  {
    id: 'fuel',
    name: 'Petrol / Fuel',
    amount: 500,
    category: 'Vehicle',
    subcategory: 'Fuel',
    icon: Fuel,
    tag: '#Fuel',
  },
  {
    id: 'groceries',
    name: 'Supermarket Groceries',
    amount: 1200,
    category: 'Household',
    subcategory: 'Groceries',
    icon: ShoppingCart,
    tag: '#Groceries',
  },
  {
    id: 'cab',
    name: 'Cab / Auto Fare',
    amount: 200,
    category: 'Personal',
    subcategory: 'Travel & Commute',
    icon: Car,
    tag: '#Travel',
  },
  {
    id: 'lunch',
    name: 'Lunch / Dining',
    amount: 350,
    category: 'Personal',
    subcategory: 'Food & Dining',
    icon: Utensils,
    tag: '#DiningOut',
  },
  {
    id: 'meds',
    name: 'Pharmacy / Medicine',
    amount: 250,
    category: 'Personal',
    subcategory: 'Medical & Pharmacy',
    icon: Pill,
    tag: '#Medical',
  },
];

export const QuickExpenseModal: React.FC = () => {
  const {
    isQuickExpenseModalOpen,
    setIsQuickExpenseModalOpen,
    accounts,
    categories,
    quickAddExpense,
  } = useFinance();

  const [selectedAccountId, setSelectedAccountId] = useState<string>(accounts[0]?.id || '');
  const [customAmount, setCustomAmount] = useState<string>('');
  const [customNote, setCustomNote] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Household');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('Groceries');
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [selectedMaterialCategory, setSelectedMaterialCategory] = useState<string>('');
  const [expenseNature, setExpenseNature] = useState<'personal' | 'business'>('personal');
  const [autoCategorizeEnabled, setAutoCategorizeEnabled] = useState<boolean>(true);
  const [isAiCategorizing, setIsAiCategorizing] = useState<boolean>(false);
  const [aiSuggestion, setAiSuggestion] = useState<AiExpenseCategorizationResult | null>(null);
  const [aiError, setAiError] = useState<string>('');
  const [lastLoggedMessage, setLastLoggedMessage] = useState<string>('');
  const userTouchedRef = useRef<boolean>(false);

  const activeProjects = useMemo(
    () => (isQuickExpenseModalOpen ? loadActiveWorkProjects() : []),
    [isQuickExpenseModalOpen]
  );

  const availableCategories = useMemo(
    () =>
      categories.map((c) => ({
        name: c.name,
        subcategories: c.subcategories,
      })),
    [categories]
  );

  const activeCatObj = useMemo(
    () => categories.find((c) => c.name === selectedCategory),
    [categories, selectedCategory]
  );

  const runAiCategorization = async (
    descText: string,
    signal?: AbortSignal,
    forceApply = false
  ) => {
    const trimmed = descText.trim();
    if (trimmed.length < 3) return;
    setIsAiCategorizing(true);
    setAiError('');
    try {
      const suggestion = await requestAiExpenseCategorization({
        description: trimmed,
        amount: parseFloat(customAmount) || 0,
        availableCategories,
        availableProjects: activeProjects.map((p) => ({
          name: p.name,
          type: p.type,
          location: p.location,
        })),
        availableMaterialCategories: MATERIAL_EXPENSE_CATEGORIES,
        signal,
      });

      if (signal?.aborted) return;
      setAiSuggestion(suggestion);

      if (forceApply || !userTouchedRef.current) {
        setSelectedCategory(suggestion.category);
        setSelectedSubcategory(suggestion.subcategory);
        setExpenseNature(suggestion.expenseNature);
        setSelectedProject(suggestion.suggestedProject || '');
        setSelectedMaterialCategory(suggestion.suggestedMaterialCategory || '');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setAiError(err?.message || 'Unable to auto-categorize');
    } finally {
      if (!signal?.aborted) {
        setIsAiCategorizing(false);
      }
    }
  };

  useEffect(() => {
    if (!isQuickExpenseModalOpen) {
      userTouchedRef.current = false;
      setAiSuggestion(null);
      setAiError('');
      setIsAiCategorizing(false);
      return;
    }
  }, [isQuickExpenseModalOpen]);

  useEffect(() => {
    if (!isQuickExpenseModalOpen || !autoCategorizeEnabled) return;
    const trimmed = customNote.trim();
    if (trimmed.length < 4) {
      setAiSuggestion(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      runAiCategorization(trimmed, controller.signal, false);
    }, 700);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [customNote, autoCategorizeEnabled, isQuickExpenseModalOpen]);

  if (!isQuickExpenseModalOpen) return null;

  const activeAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0];

  const handleLogPreset = (preset: QuickPreset) => {
    quickAddExpense(
      preset.amount,
      preset.category,
      preset.subcategory,
      selectedAccountId || accounts[0]?.id || '',
      preset.name,
      [preset.tag],
      'Self'
    );

    setLastLoggedMessage(`✓ Recorded ${preset.name} (${formatRupee(preset.amount)}) from ${activeAccount?.name}`);
    setTimeout(() => {
      setIsQuickExpenseModalOpen(false);
      setLastLoggedMessage('');
    }, 1200);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(customAmount);
    if (isNaN(amt) || amt <= 0) return;

    quickAddExpense(
      amt,
      selectedCategory,
      selectedSubcategory || customNote || 'Quick Expense',
      selectedAccountId || accounts[0]?.id || '',
      customNote || 'Quick Daily Expense',
      aiSuggestion?.suggestedTags?.length ? aiSuggestion.suggestedTags : ['#QuickEntry'],
      'Self',
      {
        projectName: selectedProject || undefined,
        materialCategory: selectedMaterialCategory || undefined,
        expenseNature,
      }
    );

    setCustomAmount('');
    setCustomNote('');
    setSelectedProject('');
    setSelectedMaterialCategory('');
    setAiSuggestion(null);
    userTouchedRef.current = false;
    setIsQuickExpenseModalOpen(false);
  };

  const sidebarContent = (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 text-xs">
        <span className="text-[10px] font-bold text-[#6b655e] uppercase block">
          Selected Account
        </span>
        <div className="text-base font-black text-[#111115]">{activeAccount?.name}</div>
        <div className="text-[#165e3b] font-bold">
          Available: {formatRupee(activeAccount?.currentBalance || 0)}
        </div>
      </div>

      <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#111115]">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>2-Second Record Rule</span>
        </div>
        <p className="text-[11px] text-[#6b655e] leading-relaxed">
          One tap deducts money from your chosen account, auto-categorizes by project or material, and preserves audit trail immediately.
        </p>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isQuickExpenseModalOpen}
      onClose={() => setIsQuickExpenseModalOpen(false)}
      title="Quick Expense Entry"
      subtitle="Log daily micro-expenses in seconds with 1-click presets or AI smart matching"
      icon={<Zap className="w-4 h-4 text-amber-500" />}
      sidebar={sidebarContent}
      defaultWidth="wide"
    >
      <div className="space-y-5">
        {/* Account Selector Chips */}
        <div>
          <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-2">
            Pay From Account
          </label>
          <div className="flex flex-wrap gap-2">
            {accounts.map((acc) => {
              const isSelected = (selectedAccountId || accounts[0]?.id) === acc.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setSelectedAccountId(acc.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all border flex items-center gap-2 ${
                    isSelected
                      ? 'bg-[#111115] text-white border-[#111115] shadow-2xs'
                      : 'bg-white text-[#111115] border-[#ebe4d8] hover:bg-[#faf7f2]'
                  }`}
                >
                  {acc.accountType === 'cash' ? (
                    <Wallet className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Building2 className="w-3.5 h-3.5 text-blue-400" />
                  )}
                  <span>{acc.name}</span>
                  <span className={`text-[10px] ${isSelected ? 'opacity-80' : 'text-[#6b655e]'}`}>
                    ({formatRupee(acc.currentBalance)})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 1-Tap Presets Grid */}
        <div>
          <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-2">
            1-Tap Preset Expenses (Log Instantly)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {PRESETS.map((p) => {
              const IconComp = p.icon;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleLogPreset(p)}
                  className="p-3.5 bg-[#fdfbf8] hover:bg-[#fbf3e1] border border-[#ebe4d8] hover:border-[#f0e0be] rounded-[20px] text-left transition-all shadow-2xs group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-8 h-8 rounded-full bg-white border border-[#ebe4d8] text-[#111115] flex items-center justify-center">
                      <IconComp className="w-4 h-4 text-[#5e481b]" />
                    </div>
                    <span className="text-xs font-black text-[#7a2434] bg-[#fdecef] border border-[#f5ced6] px-2.5 py-0.5 rounded-full">
                      {formatRupee(p.amount)}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-xs text-[#111115] block truncate">
                      {p.name}
                    </span>
                    <span className="text-[10px] text-[#6b655e]">{p.subcategory}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {lastLoggedMessage && (
          <div className="p-3 bg-[#e9f7ee] text-[#165e3b] rounded-[20px] text-xs font-bold text-center border border-[#c5e8d1]">
            {lastLoggedMessage}
          </div>
        )}

        {/* Custom Fast Amount Input with AI Auto-Categorization */}
        <form onSubmit={handleCustomSubmit} className="pt-3 border-t border-[#ebe4d8] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider">
              Or Custom Fast Amount (AI Auto-Categorize)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoCategorizeEnabled((prev) => !prev)}
                className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                  autoCategorizeEnabled
                    ? 'bg-[#fbf3e1] border-[#f0e0be] text-[#5e481b]'
                    : 'bg-white border-[#ebe4d8] text-[#6b655e]'
                }`}
              >
                Auto: {autoCategorizeEnabled ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                disabled={isAiCategorizing || customNote.trim().length < 3}
                onClick={() => {
                  userTouchedRef.current = false;
                  runAiCategorization(customNote, undefined, true);
                }}
                className="px-3 py-1 rounded-full text-[10px] font-bold bg-[#111115] text-white hover:bg-black disabled:opacity-40 flex items-center gap-1 whitespace-nowrap"
              >
                {isAiCategorizing ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                <span>AI Match</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative sm:w-36 shrink-0">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#6b655e]">
                ₹
              </span>
              <input
                type="number"
                step="any"
                required
                placeholder="Amount"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-white border border-[#ebe4d8] rounded-xl text-sm font-black text-[#111115]"
              />
            </div>

            <input
              type="text"
              placeholder="e.g. Vermicompost for Green Valley Villa, Drip pipes"
              value={customNote}
              onChange={(e) => {
                setCustomNote(e.target.value);
                if (!e.target.value.trim()) {
                  userTouchedRef.current = false;
                }
              }}
              className="flex-1 px-3 py-2 bg-white border border-[#ebe4d8] rounded-xl text-xs font-bold text-[#111115]"
            />

            <button
              type="submit"
              className="px-4 py-2 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold transition-all shadow-2xs shrink-0 whitespace-nowrap"
            >
              + Log
            </button>
          </div>

          {(isAiCategorizing || aiSuggestion || aiError) && (
            <div className="p-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] text-[11px] flex flex-wrap items-center justify-between gap-2">
              {isAiCategorizing ? (
                <span className="flex items-center gap-1.5 text-[#57534e] font-semibold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-700" />
                  Analyzing description for category, project & material...
                </span>
              ) : aiError ? (
                <span className="text-rose-700 font-semibold">{aiError}</span>
              ) : aiSuggestion ? (
                <div className="flex flex-col gap-0.5">
                  <span className="font-bold text-[#262422] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    AI Suggested: {aiSuggestion.category} · {aiSuggestion.subcategory}
                    {aiSuggestion.suggestedProject ? ` · ${aiSuggestion.suggestedProject}` : ''}
                    {aiSuggestion.suggestedMaterialCategory
                      ? ` · ${aiSuggestion.suggestedMaterialCategory}`
                      : ''}
                  </span>
                  {aiSuggestion.reason && (
                    <span className="text-[10px] text-[#78716c]">
                      {aiSuggestion.reason} ({aiSuggestion.confidence}% confidence)
                    </span>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Compact Taxonomy + Project + Material Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
            <select
              value={selectedCategory}
              onChange={(e) => {
                userTouchedRef.current = true;
                const nextCat = e.target.value;
                setSelectedCategory(nextCat);
                const catObj = categories.find((c) => c.name === nextCat);
                setSelectedSubcategory(catObj?.subcategories[0] || 'General');
              }}
              className="px-2.5 py-2 bg-white border border-[#ece5db] rounded-xl font-bold text-[#262422]"
              title="Category"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={selectedSubcategory}
              onChange={(e) => {
                userTouchedRef.current = true;
                setSelectedSubcategory(e.target.value);
              }}
              className="px-2.5 py-2 bg-white border border-[#ece5db] rounded-xl font-semibold text-[#262422]"
              title="Subcategory"
            >
              {(activeCatObj?.subcategories || []).map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
              {!activeCatObj?.subcategories.includes(selectedSubcategory) && selectedSubcategory && (
                <option value={selectedSubcategory}>{selectedSubcategory}</option>
              )}
              <option value="General">General</option>
            </select>

            <div className="relative flex items-center">
              <FolderKanban className="w-3.5 h-3.5 text-[#78716c] absolute left-2.5 pointer-events-none" />
              <select
                value={selectedProject}
                onChange={(e) => {
                  userTouchedRef.current = true;
                  setSelectedProject(e.target.value);
                }}
                className="w-full pl-8 pr-2 py-2 bg-white border border-[#ece5db] rounded-xl font-semibold text-[#262422]"
                title="Project / Work Site"
              >
                <option value="">No Specific Project</option>
                {activeProjects.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex items-center">
              <Package className="w-3.5 h-3.5 text-[#78716c] absolute left-2.5 pointer-events-none" />
              <select
                value={selectedMaterialCategory}
                onChange={(e) => {
                  userTouchedRef.current = true;
                  setSelectedMaterialCategory(e.target.value);
                }}
                className="w-full pl-8 pr-2 py-2 bg-white border border-[#ece5db] rounded-xl font-semibold text-[#262422]"
                title="Material Category"
              >
                <option value="">No Material Tag</option>
                {MATERIAL_EXPENSE_CATEGORIES.map((mat) => (
                  <option key={mat} value={mat}>
                    {mat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </div>
    </RightDrawerModal>
  );
};
