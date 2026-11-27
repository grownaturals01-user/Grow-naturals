import React, { useState, useMemo } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { useFeedback } from '../../context/FeedbackContext';
import { formatCurrency } from '../../utils/calculations';
import {
  ExpenseRecord,
  ExpenseCategory,
  ExpensePaymentMode,
  ExpenseStatus,
  ExpensesSubView,
} from '../../types/landscaping';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import {
  Receipt,
  Plus,
  Search,
  Filter,
  Trash2,
  Edit2,
  Calendar,
  Building2,
  CreditCard,
  CheckCircle2,
  Clock,
  Printer,
  X,
  Check,
  TrendingDown,
  DollarSign,
  Fuel,
  Users,
  Sprout,
  Truck,
  Briefcase,
  AlertCircle,
  FileText,
  Coffee,
  Wrench,
  Layers,
  ChevronDown,
  ArrowUpDown
} from 'lucide-react';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';

const CATEGORIES: ExpenseCategory[] = [
  'Material & Plants',
  'Labor & Wages',
  'Fuel & Machinery',
  'Transportation',
  'Subcontractor',
  'Tools & Equipment',
  'Site Food & Refreshments',
  'Office & Overhead',
];

const PAYMENT_MODES: ExpensePaymentMode[] = [
  'Cash',
  'UPI / GPay',
  'Bank Transfer',
  'Cheque',
  'Credit Card',
];

const STATUSES: ExpenseStatus[] = [
  'Paid',
  'Pending Approval',
  'Reimbursed',
];

export const ExpensesFlowView: React.FC = () => {
  const {
    expenses,
    addExpense,
    updateExpense,
    deleteExpense,
    expensesSubView,
    setExpensesSubView,
    projects,
    currency,
  } = useProjects();
  const { confirmAction, showToast } = useFeedback();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    category: 'Material & Plants' as ExpenseCategory,
    projectId: '',
    projectName: '',
    amount: '',
    paymentMode: 'Cash' as ExpensePaymentMode,
    payeeName: '',
    voucherNo: '',
    billInvoiceNo: '',
    status: 'Paid' as ExpenseStatus,
    notes: '',
    recordedBy: 'Site Manager',
    date: new Date().toISOString().split('T')[0],
  });

  const [formError, setFormError] = useState('');

  // Handle open add modal
  const handleOpenAdd = (presetCategory?: ExpenseCategory, presetTitle?: string) => {
    setEditingExpense(null);
    setFormData({
      title: presetTitle || '',
      category: presetCategory || 'Material & Plants',
      projectId: projects[0]?.id || '',
      projectName: projects[0]?.title || '',
      amount: '',
      paymentMode: 'Cash',
      payeeName: '',
      voucherNo: `VCH-${Math.floor(1000 + Math.random() * 9000)}`,
      billInvoiceNo: '',
      status: 'Paid',
      notes: '',
      recordedBy: 'Site Supervisor',
      date: new Date().toISOString().split('T')[0],
    });
    setFormError('');
    setIsModalOpen(true);
  };

  // Handle open edit modal
  const handleOpenEdit = (exp: ExpenseRecord) => {
    setEditingExpense(exp);
    setFormData({
      title: exp.title,
      category: exp.category,
      projectId: exp.projectId || '',
      projectName: exp.projectName || '',
      amount: exp.amount.toString(),
      paymentMode: exp.paymentMode,
      payeeName: exp.payeeName,
      voucherNo: exp.voucherNo || '',
      billInvoiceNo: exp.billInvoiceNo || '',
      status: exp.status,
      notes: exp.notes || '',
      recordedBy: exp.recordedBy || 'Site Supervisor',
      date: exp.date,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  // Handle submit form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setFormError('Please enter an expense title/description.');
      return;
    }
    const amountNum = parseFloat(formData.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setFormError('Please enter a valid amount greater than 0.');
      return;
    }

    const linkedProject = projects.find(p => p.id === formData.projectId);

    if (editingExpense) {
      updateExpense(editingExpense.id, {
        title: formData.title.trim(),
        category: formData.category,
        projectId: formData.projectId || undefined,
        projectName: formData.projectId ? (linkedProject?.title || 'Project') : 'General Overhead',
        amount: amountNum,
        paymentMode: formData.paymentMode,
        payeeName: formData.payeeName.trim() || 'General Payee',
        voucherNo: formData.voucherNo.trim(),
        billInvoiceNo: formData.billInvoiceNo.trim(),
        status: formData.status,
        notes: formData.notes.trim(),
        recordedBy: formData.recordedBy.trim(),
        date: formData.date,
      });
      showToast('Expense updated and synced to project P&L.');
    } else {
      addExpense({
        title: formData.title.trim(),
        category: formData.category,
        projectId: formData.projectId || undefined,
        projectName: formData.projectId ? (linkedProject?.title || 'Project') : 'General Overhead',
        amount: amountNum,
        paymentMode: formData.paymentMode,
        payeeName: formData.payeeName.trim() || 'General Payee',
        voucherNo: formData.voucherNo.trim(),
        billInvoiceNo: formData.billInvoiceNo.trim(),
        status: formData.status,
        notes: formData.notes.trim(),
        recordedBy: formData.recordedBy.trim(),
        date: formData.date,
      });
      showToast('Expense recorded and synced.');
    }

    setIsModalOpen(false);
  };

  // Filter expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter(exp => {
      // Sub-view filtering
      if (expensesSubView === 'site' && !exp.projectId) return false;
      if (expensesSubView === 'labor' && exp.category !== 'Labor & Wages') return false;
      if (expensesSubView === 'machinery' && exp.category !== 'Fuel & Machinery' && exp.category !== 'Transportation') return false;
      if (expensesSubView === 'materials' && exp.category !== 'Material & Plants') return false;
      if (expensesSubView === 'overhead' && exp.category !== 'Office & Overhead') return false;

      // Category filter
      if (selectedCategory !== 'all' && exp.category !== selectedCategory) return false;

      // Project filter
      if (selectedProject === 'overhead' && exp.projectId) return false;
      if (selectedProject !== 'all' && selectedProject !== 'overhead' && exp.projectId !== selectedProject) return false;

      // Payment mode filter
      if (selectedPaymentMode !== 'all' && exp.paymentMode !== selectedPaymentMode) return false;

      // Status filter
      if (selectedStatus !== 'all' && exp.status !== selectedStatus) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = exp.title.toLowerCase().includes(q);
        const matchPayee = exp.payeeName.toLowerCase().includes(q);
        const matchVoucher = (exp.voucherNo || '').toLowerCase().includes(q);
        const matchProject = (exp.projectName || '').toLowerCase().includes(q);
        const matchCategory = exp.category.toLowerCase().includes(q);
        return matchTitle || matchPayee || matchVoucher || matchProject || matchCategory;
      }

      return true;
    });
  }, [expenses, expensesSubView, selectedCategory, selectedProject, selectedPaymentMode, selectedStatus, searchQuery]);

  // Financial Metrics
  const totalExpenseAmount = useMemo(() => {
    return expenses.reduce((acc, curr) => acc + curr.amount, 0);
  }, [expenses]);

  const siteOperationalAmount = useMemo(() => {
    return expenses.filter(e => e.projectId).reduce((acc, curr) => acc + curr.amount, 0);
  }, [expenses]);

  const laborWageAmount = useMemo(() => {
    return expenses.filter(e => e.category === 'Labor & Wages').reduce((acc, curr) => acc + curr.amount, 0);
  }, [expenses]);

  const machineryFuelAmount = useMemo(() => {
    return expenses.filter(e => e.category === 'Fuel & Machinery' || e.category === 'Transportation').reduce((acc, curr) => acc + curr.amount, 0);
  }, [expenses]);

  const cashTotal = useMemo(() => {
    return expenses.filter(e => e.paymentMode === 'Cash').reduce((acc, curr) => acc + curr.amount, 0);
  }, [expenses]);

  const getCategoryColor = (category: ExpenseCategory) => {
    switch (category) {
      case 'Material & Plants':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Labor & Wages':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Fuel & Machinery':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'Transportation':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'Subcontractor':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'Tools & Equipment':
        return 'bg-orange-50 text-orange-800 border-orange-200';
      case 'Site Food & Refreshments':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'Office & Overhead':
        return 'bg-neutral-100 text-neutral-800 border-neutral-300';
      default:
        return 'bg-neutral-50 text-neutral-700 border-neutral-200';
    }
  };

  const getCategoryIcon = (category: ExpenseCategory) => {
    switch (category) {
      case 'Material & Plants':
        return <Sprout className="w-3.5 h-3.5 text-emerald-700" />;
      case 'Labor & Wages':
        return <Users className="w-3.5 h-3.5 text-amber-700" />;
      case 'Fuel & Machinery':
        return <Fuel className="w-3.5 h-3.5 text-rose-700" />;
      case 'Transportation':
        return <Truck className="w-3.5 h-3.5 text-sky-700" />;
      case 'Subcontractor':
        return <Briefcase className="w-3.5 h-3.5 text-purple-700" />;
      case 'Tools & Equipment':
        return <Wrench className="w-3.5 h-3.5 text-orange-700" />;
      case 'Site Food & Refreshments':
        return <Coffee className="w-3.5 h-3.5 text-teal-700" />;
      case 'Office & Overhead':
        return <Building2 className="w-3.5 h-3.5 text-neutral-700" />;
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-5">
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-[26px] border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#17593A]">
              Expenses Flow & Outflow Ledger
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E2522] tracking-tight flex items-center gap-2.5 flex-wrap">
            <span>Expenses Management</span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8] tabular-nums">
              {expenses.length} Records
            </span>
          </h1>
          <p className="text-xs text-[#6B726E] mt-1">
            Site operational expenses, daily wages, machinery fuel, material procurement & company overheads.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-[#F7F3EC] border border-[#E6DFD3] hover:bg-[#EFE9DF] text-[#3B423D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-[#5E4B3C]" />
            <span className="hidden sm:inline">Print Ledger</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAdd()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-black text-white hover:bg-[#1E1E1E] shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Expense</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row (Signature Soft Pastel Cards) */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-4 sm:p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Soft Rose - Total Outflow */}
          <div className="bg-[#FAE8EC] border border-[#F2D1D9] rounded-[20px] p-4 text-[#3F1221] flex flex-col justify-between transition-colors">
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-3">
              <TrendingDown className="w-4 h-4 text-[#7D263A]" strokeWidth={2} />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#6E2D3D] block truncate">
                Total Outflow
              </span>
              <div className="text-xl sm:text-[22px] font-extrabold text-[#2B0D15] tabular-nums tracking-tight leading-tight truncate">
                {formatCurrency(totalExpenseAmount, currency)}
              </div>
              <div className="text-[11px] font-medium text-[#874354] truncate pt-0.5">
                Across {expenses.length} recorded entries
              </div>
            </div>
          </div>

          {/* Card 2: Butter Cream - Site Operations */}
          <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[20px] p-4 text-[#2A1E11] flex flex-col justify-between transition-colors">
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-3">
              <Building2 className="w-4 h-4 text-[#6B4E1B]" strokeWidth={2} />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#5E4A2C] block truncate">
                Site Operations
              </span>
              <div className="text-xl sm:text-[22px] font-extrabold text-[#1E1A14] tabular-nums tracking-tight leading-tight truncate">
                {formatCurrency(siteOperationalAmount, currency)}
              </div>
              <div className="text-[11px] font-medium text-[#7A6647] truncate pt-0.5">
                Linked to active landscape projects
              </div>
            </div>
          </div>

          {/* Card 3: Melon Peach - Labor & Wages */}
          <div className="bg-[#FCECE2] border border-[#F5D8C6] rounded-[20px] p-4 text-[#3D1D12] flex flex-col justify-between transition-colors">
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-3">
              <Users className="w-4 h-4 text-[#7A3B1E]" strokeWidth={2} />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#6E3E28] block truncate">
                Labor & Wages
              </span>
              <div className="text-xl sm:text-[22px] font-extrabold text-[#2B150C] tabular-nums tracking-tight leading-tight truncate">
                {formatCurrency(laborWageAmount, currency)}
              </div>
              <div className="text-[11px] font-medium text-[#8A563E] truncate pt-0.5">
                Daily wages & worker advances
              </div>
            </div>
          </div>

          {/* Card 4: Sky Blue - Fuel & Machinery */}
          <div className="bg-[#E9F2FC] border border-[#D6E6F9] rounded-[20px] p-4 text-[#0F2942] flex flex-col justify-between transition-colors">
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-3">
              <Fuel className="w-4 h-4 text-[#1B4D7E]" strokeWidth={2} />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#2E5072] block truncate">
                Fuel & Machinery
              </span>
              <div className="text-xl sm:text-[22px] font-extrabold text-[#102438] tabular-nums tracking-tight leading-tight truncate">
                {formatCurrency(machineryFuelAmount, currency)}
              </div>
              <div className="text-[11px] font-medium text-[#46688A] truncate pt-0.5">
                Diesel, tractor, tempo & rentals
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-view Nav Filter Pills */}
      <div className="bg-white rounded-[22px] border border-[#EAE5DC] p-2.5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] overflow-x-auto no-scrollbar">
        <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] min-w-max">
          {[
            { id: 'all', label: 'All Expenses', icon: Receipt },
            { id: 'site', label: 'Site Operational', icon: Building2 },
            { id: 'labor', label: 'Labor & Wages', icon: Users },
            { id: 'machinery', label: 'Machinery & Fuel', icon: Fuel },
            { id: 'materials', label: 'Materials & Nursery', icon: Sprout },
            { id: 'overhead', label: 'Office & Overhead', icon: Briefcase },
          ].map(tab => {
            const isActive = expensesSubView === tab.id;
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setExpensesSubView(tab.id as ExpensesSubView)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#3B423D] hover:text-black hover:bg-white/60'
                }`}
              >
                <TabIcon className={`w-3.5 h-3.5 ${isActive ? 'text-[#A7E3BF]' : 'text-[#5E6661]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-[22px] border border-[#EAE5DC] shadow-[0_2px_10px_rgba(0,0,0,0.02)] space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B726E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by expense title, payee, voucher # or project..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-[#FAF8F4] border border-[#EAE5DC] rounded-full focus:outline-none focus:ring-2 focus:ring-[#143D2B]/15 focus:border-[#143D2B] focus:bg-white transition-all text-[#1E2522]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B726E] hover:text-[#1E2522]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Dropdown Filter styled like Header */}
          <HeaderStyleDropdown
            label="Category"
            icon={<Filter className="w-3.5 h-3.5" />}
            title="Filter by Category"
            value={selectedCategory}
            onChange={val => setSelectedCategory(val)}
            options={[
              { value: 'all', label: 'All Categories' },
              ...CATEGORIES.map(c => ({ value: c, label: c })),
            ]}
            size="sm"
          />

          {/* Project Dropdown Filter styled like Header */}
          <HeaderStyleDropdown
            label="Project"
            icon={<Layers className="w-3.5 h-3.5" />}
            title="Filter by Project"
            value={selectedProject}
            onChange={val => setSelectedProject(val)}
            options={[
              { value: 'all', label: 'All Projects & Overheads' },
              { value: 'overhead', label: 'General Overhead (No Project)' },
              ...projects.map(p => ({ value: p.id, label: p.title })),
            ]}
            size="sm"
          />

          {/* Payment Mode Filter styled like Header */}
          <HeaderStyleDropdown
            label="Payment"
            icon={<CreditCard className="w-3.5 h-3.5" />}
            title="Filter by Payment Mode"
            value={selectedPaymentMode}
            onChange={val => setSelectedPaymentMode(val)}
            options={[
              { value: 'all', label: 'All Payment Modes' },
              ...PAYMENT_MODES.map(m => ({ value: m, label: m })),
            ]}
            size="sm"
          />
        </div>
      </div>

      {/* Expenses Table / Card List */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
        {filteredExpenses.length === 0 ? (
          /* Tactile Empty State */
          <div className="py-14 px-4 text-center max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8] text-[#6B4E1B] flex items-center justify-center mx-auto mb-4">
              <Receipt className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-extrabold text-[#1E2522] mb-1">
              {expenses.length === 0 ? 'No Expenses Recorded Yet' : 'No Matching Expenses Found'}
            </h3>
            <p className="text-xs sm:text-sm text-[#6B726E] mb-6">
              {expenses.length === 0
                ? 'All expense entries start empty. Click below or pick a quick preset to log an expense.'
                : 'Try clearing your search query or filters to view all recorded expenses.'}
            </p>

            {expenses.length === 0 ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => handleOpenAdd()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-black text-white font-bold text-xs shadow-2xs hover:bg-[#1E1E1E] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Record First Expense</span>
                </button>

                <div className="pt-4 border-t border-[#F1EDE5]">
                  <div className="text-[11px] font-bold text-[#6B726E] uppercase tracking-wider mb-2">
                    Quick Suggestions to Add
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAdd('Fuel & Machinery', 'Diesel for Excavator & Tempo')}
                      className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#FAE8EC] hover:bg-[#F5D8DF] text-[#7D263A] transition-colors cursor-pointer"
                    >
                      + Diesel / Fuel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd('Labor & Wages', 'Site Daily Wages Payout')}
                      className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#FDF0CC] hover:bg-[#FAE5B0] text-[#7A5108] transition-colors cursor-pointer"
                    >
                      + Labor Daily Wages
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd('Site Food & Refreshments', 'Chai & Snacks for Site Crew')}
                      className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#DCEBFC] hover:bg-[#C8E0FA] text-[#184B8C] transition-colors cursor-pointer"
                    >
                      + Crew Food & Chai
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd('Material & Plants', 'Red Soil & Fertilizer Purchase')}
                      className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#DDF0E4] hover:bg-[#CDE7D7] text-[#164A31] transition-colors cursor-pointer"
                    >
                      + Soil & Materials
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd('Office & Overhead', 'Yard Rent & Utility')}
                      className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#F4F3F0] hover:bg-[#EAE7E1] text-[#333835] transition-colors cursor-pointer"
                    >
                      + Office / Yard Overhead
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedProject('all');
                  setSelectedPaymentMode('all');
                  setSelectedStatus('all');
                  setExpensesSubView('all');
                }}
                className="px-4 py-2 rounded-full text-xs font-bold bg-[#F7F3EC] text-[#3B423D] hover:bg-[#EFE9DF] border border-[#E6DFD3]"
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
              <thead className="bg-[#FAF8F4] text-[#6B726E] font-bold uppercase tracking-wider text-[11px] border-b border-[#EAE5DC]">
                <tr>
                  <th className="py-3.5 px-4">Date & Voucher</th>
                  <th className="py-3.5 px-4">Expense Title & Category</th>
                  <th className="py-3.5 px-4">Project / Site</th>
                  <th className="py-3.5 px-4">Payee / Mode</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE5]">
                {filteredExpenses.map(exp => (
                  <tr key={exp.id} className="hover:bg-[#FAF8F4]/80 transition-colors group">
                    {/* Date & Voucher */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-[#1E2522] tabular-nums">{exp.date}</div>
                      <div className="text-[11px] text-[#6B726E] font-mono mt-0.5">
                        {exp.voucherNo || exp.billInvoiceNo || 'No Voucher'}
                      </div>
                    </td>

                    {/* Title & Category */}
                    <td className="py-3.5 px-4 min-w-[200px]">
                      <div className="font-bold text-neutral-900">{exp.title}</div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getCategoryColor(
                            exp.category
                          )}`}
                        >
                          {getCategoryIcon(exp.category)}
                          <span>{exp.category}</span>
                        </span>
                      </div>
                      {exp.notes && (
                        <p className="text-[11px] text-neutral-500 mt-1 line-clamp-1 italic">
                          "{exp.notes}"
                        </p>
                      )}
                    </td>

                    {/* Project / Site */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {exp.projectId ? (
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span className="font-semibold text-neutral-800 truncate max-w-[150px]">
                            {exp.projectName || 'Active Project'}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-neutral-500">
                          <Briefcase className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          <span className="text-xs">General Overhead</span>
                        </div>
                      )}
                    </td>

                    {/* Payee / Mode */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-neutral-800">{exp.payeeName}</div>
                      <div className="flex items-center gap-1 text-[11px] text-neutral-400 mt-0.5">
                        <CreditCard className="w-3 h-3" />
                        <span>{exp.paymentMode}</span>
                      </div>
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="font-black text-neutral-900 text-sm sm:text-base">
                        {formatCurrency(exp.amount, currency)}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          exp.status === 'Paid'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : exp.status === 'Pending Approval'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-sky-100 text-sky-800 border border-sky-200'
                        }`}
                      >
                        {exp.status}
                      </span>
                    </td>

                    {/* Actions: Edit & Delete */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <EditActionButton
                          onClick={() => handleOpenEdit(exp)}
                          title="Edit Expense"
                        />
                        <DeleteActionButton
                          onClick={async () => {
                            const ok = await confirmAction({
                              title: 'Delete Expense Record?',
                              message: `Are you sure you want to delete "${exp.title}"? This will also update linked project financials.`,
                              confirmLabel: 'Delete Expense',
                              tone: 'danger',
                            });
                            if (ok) {
                              deleteExpense(exp.id);
                              showToast(`Deleted "${exp.title}".`, 'info');
                            }
                          }}
                          title="Delete Expense"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Expense Modal */}
      {isModalOpen && (
        <AdaptiveModalShell
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingExpense ? 'Edit Expense Record' : 'Record New Expense'}
          subtitle={
            editingExpense
              ? 'Modify expense details and save changes'
              : 'Log site outflow, vendor invoice, or daily wage payment'
          }
          icon={<Receipt className="w-5 h-5" />}
          popupWidth="max-w-2xl"
          sidePanel={
            <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2.5 text-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
                Expense Voucher Preview
              </span>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6661]">Category</span>
                <span className="font-bold text-[#1E2522]">{formData.category}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6661]">Project</span>
                <span className="font-bold text-[#1E2522] truncate max-w-[160px]">
                  {formData.projectName || 'General Overhead'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6661]">Payment Mode</span>
                <span className="font-bold text-[#1E2522]">{formData.paymentMode}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6661]">Status</span>
                <span className="font-bold text-[#143D2B]">{formData.status}</span>
              </div>
              <div className="pt-2.5 border-t border-[#EAE5DC] flex items-center justify-between">
                <span className="font-extrabold text-[#1E2522]">Total Outflow</span>
                <span className="text-lg font-extrabold text-[#8C2D19] tabular-nums">
                  {formatCurrency(Number(formData.amount || 0), currency)}
                </span>
              </div>
            </div>
          }
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Synced to Expenses & Cash Flow ledger</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#4B524E] bg-[#F7F3EC] hover:bg-[#EFE9DF] cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="expenses-flow-modal-form"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#161918] text-white hover:bg-[#2A2F2D] shadow-2xs cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editingExpense ? 'Save Changes' : 'Record Expense'}</span>
                </button>
              </div>
            </>
          }
        >
          <div>
            {formError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form id="expenses-flow-modal-form" onSubmit={handleSubmit} className="space-y-4">
              {/* Title & Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Expense Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. Diesel for JCB Excavator"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Amount ({currency}) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.amount}
                    onChange={e => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900 font-bold"
                  />
                </div>
              </div>

              {/* Category & Project Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Category *</label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value as ExpenseCategory })}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  >
                    {CATEGORIES.map(c => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Project / Site Association</label>
                  <select
                    value={formData.projectId}
                    onChange={e => {
                      const pId = e.target.value;
                      const proj = projects.find(p => p.id === pId);
                      setFormData({
                        ...formData,
                        projectId: pId,
                        projectName: proj ? proj.title : 'General Overhead',
                      });
                    }}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  >
                    <option value="">General Overhead (No Specific Project)</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.title} {p.step1Enquiry?.clientName ? `(${p.step1Enquiry.clientName})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Payee / Vendor & Payment Mode */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Payee / Vendor Name</label>
                  <input
                    type="text"
                    value={formData.payeeName}
                    onChange={e => setFormData({ ...formData, payeeName: e.target.value })}
                    placeholder="e.g. HP Petrol Pump / Labor Gang"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Payment Mode</label>
                  <select
                    value={formData.paymentMode}
                    onChange={e => setFormData({ ...formData, paymentMode: e.target.value as ExpensePaymentMode })}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  >
                    {PAYMENT_MODES.map(m => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date, Voucher / Bill # & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Expense Date</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Voucher / Bill No.</label>
                  <input
                    type="text"
                    value={formData.voucherNo}
                    onChange={e => setFormData({ ...formData, voucherNo: e.target.value })}
                    placeholder="VCH-001 / INV-12"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Status</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as ExpenseStatus })}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  >
                    {STATUSES.map(s => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notes / Remarks */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Notes / Remarks</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Additional details, site observation, or receipt reference..."
                  className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900 resize-none"
                />
              </div>

            </form>
          </div>
        </AdaptiveModalShell>
      )}
    </div>
  );
};
