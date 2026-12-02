import React, { useState, useMemo } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  Circle,
  Plus,
  Wrench,
  Eye,
  ShieldCheck,
  Users,
  Droplets,
  Box,
  Trash2,
  Pencil,
  RotateCcw,
  Sparkles,
  MapPin,
  Clock,
  AlertTriangle,
  ChevronDown,
  Filter,
  Settings2,
  X,
  Tag,
  Check,
  Search,
  IndianRupee,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Award
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { OperationalChecklistItem } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  DARK_CTA_PILL,
  NEUTRAL_PILL_BTN,
  EDIT_CIRCLE_BTN,
  DELETE_CIRCLE_BTN,
} from '../../utils/cardTheme';

// Colorful palette matching user reference screenshot
const PALETTE_COLORS = [
  { hex: '#2563eb', bg: 'bg-[#2563eb]', text: 'text-[#2563eb]', label: 'Operations' },
  { hex: '#0d9488', bg: 'bg-[#0d9488]', text: 'text-[#0d9488]', label: 'HR' },
  { hex: '#f43f5e', bg: 'bg-[#f43f5e]', text: 'text-[#f43f5e]', label: 'Finance' },
  { hex: '#8b5cf6', bg: 'bg-[#8b5cf6]', text: 'text-[#8b5cf6]', label: 'IT' },
  { hex: '#f97316', bg: 'bg-[#f97316]', text: 'text-[#f97316]', label: 'Other' },
  { hex: '#06b6d4', bg: 'bg-[#06b6d4]', text: 'text-[#06b6d4]', label: 'Cyan' },
];

export const OperationalChecklistWidget: React.FC = () => {
  const {
    checklistItems,
    checklistCategories,
    checklistShifts,
    checklistStaff,
    checklistPriorities,
    toggleChecklistItem,
    addChecklistItem,
    updateChecklistItem,
    deleteChecklistItem,
    resetDailyChecklist,
    addChecklistCategory,
    deleteChecklistCategory,
    addChecklistShift,
    deleteChecklistShift,
    addChecklistStaff,
    deleteChecklistStaff,
    addChecklistPriority,
    deleteChecklistPriority,
  } = useFinance();

  // Filters & Search
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all');
  const [activeShiftFilter, setActiveShiftFilter] = useState<string>('all');
  const [activeStaffFilter, setActiveStaffFilter] = useState<string>('all');
  const [activeStatusFilter, setActiveStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Panels
  const [showAddTaskForm, setShowAddTaskForm] = useState<boolean>(false);
  const [showManageOptionsModal, setShowManageOptionsModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<OperationalChecklistItem | null>(null);

  // New Task Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState(checklistCategories[0] || 'Equipment & Machinery');
  const [newPriority, setNewPriority] = useState(checklistPriorities[0] || 'High Priority');
  const [newShift, setNewShift] = useState(checklistShifts[0] || 'Morning (06:00 - 12:00)');
  const [newAssignee, setNewAssignee] = useState(checklistStaff[0] || 'Ramesh (Site Supervisor)');
  const [newLocation, setNewLocation] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newCost, setNewCost] = useState<string>('');

  // Inline "Add New Option" dialogs inside Add / Edit forms
  const [inlineNewCategoryInput, setInlineNewCategoryInput] = useState('');
  const [isAddingInlineCategory, setIsAddingInlineCategory] = useState(false);

  const [inlineNewShiftInput, setInlineNewShiftInput] = useState('');
  const [isAddingInlineShift, setIsAddingInlineShift] = useState(false);

  const [inlineNewStaffInput, setInlineNewStaffInput] = useState('');
  const [isAddingInlineStaff, setIsAddingInlineStaff] = useState(false);

  const [inlineNewPriorityInput, setInlineNewPriorityInput] = useState('');
  const [isAddingInlinePriority, setIsAddingInlinePriority] = useState(false);

  // Edit Form State
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editShift, setEditShift] = useState('');
  const [editAssignee, setEditAssignee] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editCost, setEditCost] = useState<string>('');
  const [editCompleted, setEditCompleted] = useState<boolean>(false);
  const [editCompletedBy, setEditCompletedBy] = useState<string>('');

  // Options manager tab
  const [optionsActiveTab, setOptionsActiveTab] = useState<'category' | 'shift' | 'staff' | 'priority'>('category');
  const [optionsNewInput, setOptionsNewInput] = useState('');

  // Combine metadata options with any unique values existing in checklist items
  const allCategories = useMemo(() => {
    const set = new Set<string>(checklistCategories);
    checklistItems.forEach((i) => {
      if (i.category) set.add(i.category);
    });
    return Array.from(set);
  }, [checklistCategories, checklistItems]);

  const allShifts = useMemo(() => {
    const set = new Set<string>(checklistShifts);
    checklistItems.forEach((i) => {
      if (i.shift) set.add(i.shift);
    });
    return Array.from(set);
  }, [checklistShifts, checklistItems]);

  const allStaff = useMemo(() => {
    const set = new Set<string>(checklistStaff);
    checklistItems.forEach((i) => {
      if (i.assignedTo) set.add(i.assignedTo);
    });
    return Array.from(set);
  }, [checklistStaff, checklistItems]);

  const allPriorities = useMemo(() => {
    const set = new Set<string>(checklistPriorities);
    checklistItems.forEach((i) => {
      if (i.priority) set.add(i.priority);
    });
    return Array.from(set);
  }, [checklistPriorities, checklistItems]);

  // Overall Stats
  const totalTasks = checklistItems.length;
  const completedTasks = checklistItems.filter((i) => i.completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const urgentCount = checklistItems.filter(
    (i) => !i.completed && (i.priority?.toLowerCase().includes('high') || i.priority?.toLowerCase().includes('urgent'))
  ).length;

  // Filtered Checklist Items
  const filteredItems = useMemo(() => {
    return checklistItems.filter((item) => {
      if (activeCategoryFilter !== 'all' && item.category !== activeCategoryFilter) return false;
      if (activeShiftFilter !== 'all' && item.shift !== activeShiftFilter) return false;
      if (activeStaffFilter !== 'all' && item.assignedTo !== activeStaffFilter) return false;
      if (activeStatusFilter === 'pending' && item.completed) return false;
      if (activeStatusFilter === 'completed' && !item.completed) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(query);
        const matchesNotes = item.notes?.toLowerCase().includes(query) ?? false;
        const matchesLocation = item.areaLocation?.toLowerCase().includes(query) ?? false;
        const matchesStaff = item.assignedTo?.toLowerCase().includes(query) ?? false;
        const matchesCat = item.category?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesNotes && !matchesLocation && !matchesStaff && !matchesCat) {
          return false;
        }
      }
      return true;
    });
  }, [checklistItems, activeCategoryFilter, activeShiftFilter, activeStaffFilter, activeStatusFilter, searchQuery]);

  // Category Distribution for Colorful List & Donut
  const categoryStats = useMemo(() => {
    const total = checklistItems.length || 1;
    return allCategories.map((cat, idx) => {
      const count = checklistItems.filter((i) => i.category === cat).length;
      const pct = Math.round((count / total) * 100);
      const color = PALETTE_COLORS[idx % PALETTE_COLORS.length];
      return {
        category: cat,
        count,
        percentage: pct,
        color: color.hex,
        bgColor: color.bg,
        textColor: color.text,
      };
    });
  }, [checklistItems, allCategories]);

  // Shift Activity Data for Vertical Bar Chart
  const shiftStats = useMemo(() => {
    const baseShifts = ['Morning', 'Afternoon', 'Evening', 'Night', 'General'];
    return baseShifts.map((name, index) => {
      const matched = checklistItems.filter((i) =>
        i.shift?.toLowerCase().includes(name.toLowerCase())
      );
      const count = matched.length;
      const done = matched.filter((i) => i.completed).length;
      const heightPercent = count > 0 ? Math.min(100, Math.max(25, Math.round((count / (totalTasks || 1)) * 120))) : 15;
      const colors = ['#f472b6', '#60a5fa', '#38bdf8', '#fb923c', '#fdba74'];
      return {
        label: name.slice(0, 3),
        fullName: name,
        total: count,
        done,
        heightPercent,
        color: colors[index % colors.length],
      };
    });
  }, [checklistItems, totalTasks]);

  // Handle Create Task
  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    addChecklistItem({
      title: newTitle.trim(),
      category: newCategory,
      priority: newPriority,
      shift: newShift,
      assignedTo: newAssignee.trim() || undefined,
      areaLocation: newLocation.trim() || undefined,
      notes: newNotes.trim() || undefined,
      linkedExpenseAmount: newCost ? parseFloat(newCost) : undefined,
    });

    setNewTitle('');
    setNewLocation('');
    setNewNotes('');
    setNewCost('');
    setShowAddTaskForm(false);
  };

  // Open Edit Modal
  const openEditModal = (item: OperationalChecklistItem) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditCategory(item.category || allCategories[0] || 'Equipment & Machinery');
    setEditPriority(item.priority || allPriorities[0] || 'High Priority');
    setEditShift(item.shift || allShifts[0] || 'Morning');
    setEditAssignee(item.assignedTo || allStaff[0] || 'Ramesh (Site Supervisor)');
    setEditLocation(item.areaLocation || '');
    setEditNotes(item.notes || '');
    setEditCost(item.linkedExpenseAmount ? String(item.linkedExpenseAmount) : '');
    setEditCompleted(item.completed);
    setEditCompletedBy(item.completedBy || 'Site Supervisor');
  };

  // Save Edit Changes
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editTitle.trim()) return;

    updateChecklistItem(editingItem.id, {
      title: editTitle.trim(),
      category: editCategory,
      priority: editPriority,
      shift: editShift,
      assignedTo: editAssignee.trim() || undefined,
      areaLocation: editLocation.trim() || undefined,
      notes: editNotes.trim() || undefined,
      linkedExpenseAmount: editCost ? parseFloat(editCost) : undefined,
      completed: editCompleted,
      completedAt: editCompleted ? editingItem.completedAt || new Date().toISOString() : undefined,
      completedBy: editCompleted ? editCompletedBy || 'Site Supervisor' : undefined,
    });

    setEditingItem(null);
  };

  // Inline Quick Add Handlers
  const handleAddInlineCategory = () => {
    if (!inlineNewCategoryInput.trim()) return;
    addChecklistCategory(inlineNewCategoryInput.trim());
    if (editingItem) setEditCategory(inlineNewCategoryInput.trim());
    else setNewCategory(inlineNewCategoryInput.trim());
    setInlineNewCategoryInput('');
    setIsAddingInlineCategory(false);
  };

  const handleAddInlineShift = () => {
    if (!inlineNewShiftInput.trim()) return;
    addChecklistShift(inlineNewShiftInput.trim());
    if (editingItem) setEditShift(inlineNewShiftInput.trim());
    else setNewShift(inlineNewShiftInput.trim());
    setInlineNewShiftInput('');
    setIsAddingInlineShift(false);
  };

  const handleAddInlineStaff = () => {
    if (!inlineNewStaffInput.trim()) return;
    addChecklistStaff(inlineNewStaffInput.trim());
    if (editingItem) setEditAssignee(inlineNewStaffInput.trim());
    else setNewAssignee(inlineNewStaffInput.trim());
    setInlineNewStaffInput('');
    setIsAddingInlineStaff(false);
  };

  const handleAddInlinePriority = () => {
    if (!inlineNewPriorityInput.trim()) return;
    addChecklistPriority(inlineNewPriorityInput.trim());
    if (editingItem) setEditPriority(inlineNewPriorityInput.trim());
    else setNewPriority(inlineNewPriorityInput.trim());
    setInlineNewPriorityInput('');
    setIsAddingInlinePriority(false);
  };

  // Manage Options Form Submit
  const handleAddOptionFromManager = (e: React.FormEvent) => {
    e.preventDefault();
    if (!optionsNewInput.trim()) return;
    const val = optionsNewInput.trim();
    if (optionsActiveTab === 'category') addChecklistCategory(val);
    else if (optionsActiveTab === 'shift') addChecklistShift(val);
    else if (optionsActiveTab === 'staff') addChecklistStaff(val);
    else if (optionsActiveTab === 'priority') addChecklistPriority(val);
    setOptionsNewInput('');
  };

  return (
    <div className="space-y-5 font-sans">
      {/* 1. TOP STATS CARDS: 6 Soft Pastel Rounded Cards Inside White KPI Strip Wrapper */}
      <div className={KPI_STRIP_WRAPPER}>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          {/* Card 1: Cream - Total Operations */}
          <div
            onClick={() => setActiveStatusFilter('all')}
            className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                <ClipboardCheck className="w-4 h-4" />
              </span>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold truncate ${PASTEL_KPI_THEMES.cream.title}`}>Total Ops</div>
              <div className={`text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                {totalTasks}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.cream.sub}`}>
                {totalTasks > 0 ? 'Active operational tasks' : '0 tasks scheduled'}
              </div>
            </div>
          </div>

          {/* Card 2: Sky - Completed Checks */}
          <div
            onClick={() => setActiveStatusFilter('completed')}
            className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold truncate ${PASTEL_KPI_THEMES.sky.title}`}>Completed</div>
              <div className={`text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.sky.value}`}>
                {completedTasks}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.sky.sub}`}>
                {progressPercent}% verified by supervisors
              </div>
            </div>
          </div>

          {/* Card 3: Lavender - Pending Checks */}
          <div
            onClick={() => setActiveStatusFilter('pending')}
            className={`${PASTEL_KPI_THEMES.lavender.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.lavender.iconCircle}`}>
                <Clock className="w-4 h-4" />
              </span>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold truncate ${PASTEL_KPI_THEMES.lavender.title}`}>Pending</div>
              <div className={`text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.lavender.value}`}>
                {pendingTasks}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.lavender.sub}`}>
                {urgentCount > 0 ? `${urgentCount} urgent attention` : 'Scheduled in queue'}
              </div>
            </div>
          </div>

          {/* Card 4: Peach - Maintenance & Equipment */}
          <div className={`${PASTEL_KPI_THEMES.peach.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.peach.iconCircle}`}>
                <Wrench className="w-4 h-4" />
              </span>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.peach.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold truncate ${PASTEL_KPI_THEMES.peach.title}`}>Maintenance</div>
              <div className={`text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.peach.value}`}>
                {checklistItems.filter(i => i.category.toLowerCase().includes('maint') || i.category.toLowerCase().includes('equip')).length}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.peach.sub}`}>
                Plant &amp; equipment servicing
              </div>
            </div>
          </div>

          {/* Card 5: Mint - Active Staff & Shifts */}
          <div className={`${PASTEL_KPI_THEMES.mint.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.mint.iconCircle}`}>
                <Users className="w-4 h-4" />
              </span>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold truncate ${PASTEL_KPI_THEMES.mint.title}`}>Active Staff</div>
              <div className={`text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.mint.value}`}>
                {allStaff.length}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.mint.sub}`}>
                Across all active shifts
              </div>
            </div>
          </div>

          {/* Card 6: Rose - Operational Readiness */}
          <div className={`${PASTEL_KPI_THEMES.rose.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.rose.iconCircle}`}>
                <ShieldCheck className="w-4 h-4" />
              </span>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.rose.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold truncate ${PASTEL_KPI_THEMES.rose.title}`}>Readiness</div>
              <div className={`text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.rose.value}`}>
                {progressPercent}%
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.rose.sub}`}>
                {progressPercent >= 80 ? 'Optimal operational rate' : 'In progress daily check'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MIDDLE ROW: Minimal & Colorful List on Left Side + Shift Overview + Upcoming Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT COLUMN: Headcount / Category Distribution with Colorful List on the Left Side */}
        <div className={`lg:col-span-5 ${SECTION_CARD} flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-extrabold text-[#1e1e24]">Tasks by Category</h4>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${PASTEL_KPI_THEMES.sky.pill}`}>Dynamic Distribution</span>
          </div>

          <div className="flex items-center gap-5 my-auto">
            {/* Donut Ring Visual */}
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#f4efe8" strokeWidth="5" />
                {categoryStats.map((cat, i) => {
                  const circumference = 2 * Math.PI * 14;
                  const strokeDash = (cat.percentage / 100) * circumference;
                  let prevPercent = 0;
                  for (let j = 0; j < i; j++) {
                    prevPercent += categoryStats[j].percentage;
                  }
                  const strokeOffset = (prevPercent / 100) * circumference;
                  return (
                    <circle
                      key={cat.category}
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke={cat.color}
                      strokeWidth="5"
                      strokeDasharray={`${strokeDash} ${circumference}`}
                      strokeDashoffset={-strokeOffset}
                      strokeLinecap="round"
                      className="transition-all duration-500"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-base font-extrabold text-[#262422]">{totalTasks}</span>
                <span className="text-[8px] font-bold text-[#8e8e93] uppercase">Tasks</span>
              </div>
            </div>

            {/* MINIMAL AND COLORFUL LIST (Directly matching reference screenshot) */}
            <div className="flex-1 space-y-1.5 text-xs">
              {categoryStats.slice(0, 5).map((cat) => (
                <div
                  key={cat.category}
                  onClick={() =>
                    setActiveCategoryFilter(activeCategoryFilter === cat.category ? 'all' : cat.category)
                  }
                  className={`flex items-center justify-between py-1 px-2 rounded-xl transition-all cursor-pointer group ${
                    activeCategoryFilter === cat.category
                      ? 'bg-stone-100 font-bold'
                      : 'hover:bg-stone-50'
                  }`}
                  title="Click to filter by this category"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-xs text-[#262422] truncate font-medium group-hover:text-black">
                      {cat.category}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#78716c] ml-2 font-mono">
                    {cat.percentage}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {activeCategoryFilter !== 'all' && (
            <div className="mt-2 pt-2 border-t border-[#f4efe8] flex items-center justify-between text-[11px]">
              <span className="text-[#78716c]">
                Filtered by: <strong className="text-[#262422]">{activeCategoryFilter}</strong>
              </span>
              <button
                type="button"
                onClick={() => setActiveCategoryFilter('all')}
                className="text-emerald-700 font-bold hover:underline"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* CENTER COLUMN: Shift Overview Bar Chart */}
        <div className={`lg:col-span-4 ${SECTION_CARD} flex flex-col justify-between`}>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-extrabold text-[#1e1e24]">Daily Shift Operations</h4>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${PASTEL_KPI_THEMES.mint.pill}`}>Daily Activity</span>
          </div>

          {/* Vertical Pill Bars Chart */}
          <div className="flex items-end justify-between gap-2 h-36 pt-4 pb-1 px-2 relative">
            {/* Horizontal Grid lines */}
            <div className="absolute inset-x-2 inset-y-4 flex flex-col justify-between pointer-events-none opacity-25">
              <div className="border-b border-stone-300 w-full" />
              <div className="border-b border-stone-300 w-full" />
              <div className="border-b border-stone-300 w-full" />
              <div className="border-b border-stone-300 w-full" />
            </div>

            {shiftStats.map((s) => (
              <div
                key={s.label}
                onClick={() => setActiveShiftFilter(activeShiftFilter === s.fullName ? 'all' : s.fullName)}
                className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group"
                title={`${s.fullName}: ${s.done} completed / ${s.total} tasks`}
              >
                <div className="w-full flex justify-center h-full items-end pb-1">
                  <div
                    className="w-5 sm:w-6 rounded-full transition-all duration-500 group-hover:scale-105 shadow-2xs"
                    style={{
                      height: `${Math.max(18, s.heightPercent)}%`,
                      backgroundColor: s.color,
                      opacity: activeShiftFilter === 'all' || activeShiftFilter === s.fullName ? 1 : 0.4,
                    }}
                  />
                </div>
                <span
                  className={`text-[10px] font-bold ${
                    activeShiftFilter === s.fullName ? 'text-black underline' : 'text-[#8e8e93]'
                  }`}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          <div className="text-[10px] text-[#6b655e] text-center pt-1 border-t border-[#ebe4d8]">
            Click a bar to filter shift tasks
          </div>
        </div>

        {/* RIGHT COLUMN: Upcoming Checks & Quick Actions */}
        <div className={`lg:col-span-3 ${SECTION_CARD} flex flex-col justify-between`}>
          <div>
            <h4 className="text-sm font-extrabold text-[#1e1e24]">Upcoming Checks</h4>
            <span className="text-[11px] font-medium text-[#6b655e]">Task Priority Load</span>
          </div>

          <div className="space-y-2 my-auto py-2 text-xs">
            <div className="flex items-center justify-between text-[#1e1e24]">
              <span className="text-[#6b655e]">High Priority</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${PASTEL_KPI_THEMES.rose.pill}`}>{urgentCount}</span>
            </div>
            <div className="flex items-center justify-between text-[#1e1e24]">
              <span className="text-[#6b655e]">Routine Inspections</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${PASTEL_KPI_THEMES.mint.pill}`}>
                {checklistItems.filter((i) => i.priority?.toLowerCase().includes('low') || i.priority?.toLowerCase().includes('routine')).length}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#1e1e24]">
              <span className="text-[#6b655e]">Medium Tasks</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${PASTEL_KPI_THEMES.cream.pill}`}>
                {checklistItems.filter((i) => i.priority?.toLowerCase().includes('medium')).length}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#1e1e24]">
              <span className="text-[#6b655e]">Pending Approvals</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${PASTEL_KPI_THEMES.lavender.pill}`}>{pendingTasks}</span>
            </div>
          </div>

          {/* CTA Pill + Secondary Neutral Pills */}
          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddTaskForm(true)}
              className={`w-full ${DARK_CTA_PILL} flex items-center justify-center gap-1.5`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Site Task</span>
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowManageOptionsModal(true)}
                className={`flex-1 ${NEUTRAL_PILL_BTN} text-center`}
              >
                Options
              </button>
              <button
                type="button"
                onClick={resetDailyChecklist}
                className={`flex-1 ${NEUTRAL_PILL_BTN} text-center`}
              >
                Reset Shift
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK ADD TASK FORM (EXPANDABLE) */}
      {showAddTaskForm && (
        <form
          onSubmit={handleCreateTask}
          className={`${SECTION_CARD} border-[#bee2cc] animate-in fade-in zoom-in-95 duration-150`}
        >
          <div className="flex items-center justify-between border-b border-[#f4efe8] pb-2.5">
            <span className="text-xs font-bold text-[#262422] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-700" />
              <span>Add New Site Inspection / Operational Task</span>
            </span>
            <button
              type="button"
              onClick={() => setShowAddTaskForm(false)}
              className="text-[#78716c] hover:text-[#1e1e24] p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[10px] font-bold text-[#78716c] uppercase">Task Description *</label>
              <input
                type="text"
                placeholder="e.g. Inspect Polyhouse fogger nozzles & misting pumps"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-medium outline-none"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-[#78716c] uppercase">Category</label>
                <button
                  type="button"
                  onClick={() => setIsAddingInlineCategory(!isAddingInlineCategory)}
                  className="text-[10px] font-bold text-emerald-700 hover:underline"
                >
                  {isAddingInlineCategory ? 'Cancel' : '+ New'}
                </button>
              </div>
              {isAddingInlineCategory ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="New category..."
                    value={inlineNewCategoryInput}
                    onChange={(e) => setInlineNewCategoryInput(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-xl border border-emerald-500 bg-white text-xs outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleAddInlineCategory}
                    className="p-1.5 bg-emerald-700 text-white rounded-lg text-[10px] font-bold shrink-0"
                  >
                    Add
                  </button>
                </div>
              ) : (
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none cursor-pointer"
                >
                  {allCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-[#78716c] uppercase">Shift</label>
                <button
                  type="button"
                  onClick={() => setIsAddingInlineShift(!isAddingInlineShift)}
                  className="text-[10px] font-bold text-emerald-700 hover:underline"
                >
                  {isAddingInlineShift ? 'Cancel' : '+ New'}
                </button>
              </div>
              {isAddingInlineShift ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    placeholder="e.g. Dawn Shift"
                    value={inlineNewShiftInput}
                    onChange={(e) => setInlineNewShiftInput(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-xl border border-emerald-500 bg-white text-xs outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleAddInlineShift}
                    className="p-1.5 bg-emerald-700 text-white rounded-lg text-[10px] font-bold shrink-0"
                  >
                    Add
                  </button>
                </div>
              ) : (
                <select
                  value={newShift}
                  onChange={(e) => setNewShift(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none cursor-pointer"
                >
                  {allShifts.map((shift) => (
                    <option key={shift} value={shift}>
                      {shift}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#78716c] uppercase">Assigned Staff</label>
              <select
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none cursor-pointer"
              >
                {allStaff.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#78716c] uppercase">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none cursor-pointer"
              >
                {allPriorities.map((pri) => (
                  <option key={pri} value={pri}>
                    {pri}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#78716c] uppercase">Location / Station</label>
              <input
                type="text"
                placeholder="e.g. Polyhouse 3, Pump Shed"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-medium outline-none"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Save to Checklist</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 3. BOTTOM ROW: Status Overview Table (Left 9 cols) + Compliance Rate Ring with Waves (Right 3 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT / CENTER: Minimal Employee / Operational Status Overview Table */}
        <div className={`lg:col-span-8 ${SECTION_CARD}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ebe4d8] pb-3">
            <div>
              <h4 className="text-sm sm:text-base font-bold text-[#262422]">
                Site Supervisor Daily Checklist &amp; TO DO
              </h4>
              <p className="text-[11px] text-[#8e8e93]">
                Completed tasks log live timestamp and supervisor verification sign-off
              </p>
            </div>

            {/* Quick Search & Status Filter */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-stone-400" />
                <input
                  type="text"
                  placeholder="Search task, staff, station..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-7 pr-3 py-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-medium outline-none focus:bg-white"
                />
              </div>

              <select
                value={activeStatusFilter}
                onChange={(e) => setActiveStatusFilter(e.target.value as any)}
                className="px-2.5 py-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-bold text-[#262422] outline-none cursor-pointer"
              >
                <option value="all">All ({totalTasks})</option>
                <option value="pending">Pending ({pendingTasks})</option>
                <option value="completed">Done ({completedTasks})</option>
              </select>
            </div>
          </div>

          {/* Minimal Table (Matching "Employee Status Overview" in reference image) */}
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#f0ece5] text-[10px] font-bold text-[#8e8e93] uppercase">
                  <th className="pb-2 w-8">Status</th>
                  <th className="pb-2">Task Description</th>
                  <th className="pb-2">Category</th>
                  <th className="pb-2">Shift</th>
                  <th className="pb-2">Assigned Staff</th>
                  <th className="pb-2">Priority</th>
                  <th className="pb-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f7f4ef]">
                {filteredItems.length > 0 ? (
                  filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className={`hover:bg-[#faf7f2]/80 transition-colors group ${
                        item.completed ? 'opacity-70 bg-[#faf7f2]/30' : ''
                      }`}
                    >
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => toggleChecklistItem(item.id)}
                          className={`w-4 h-4 rounded-md flex items-center justify-center transition-all ${
                            item.completed
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'border border-stone-300 hover:border-emerald-500 bg-white'
                          }`}
                        >
                          {item.completed && <Check className="w-3 h-3 text-white stroke-[3]" />}
                        </button>
                      </td>

                      <td className="py-2.5 font-medium text-[#262422] max-w-xs">
                        <div
                          onClick={() => toggleChecklistItem(item.id)}
                          className={`cursor-pointer ${
                            item.completed ? 'line-through text-[#8e8e93]' : 'font-bold'
                          }`}
                        >
                          {item.title}
                        </div>
                        {item.areaLocation && (
                          <div className="text-[10px] text-[#8e8e93] flex items-center gap-1 mt-0.5">
                            <MapPin className="w-2.5 h-2.5" />
                            <span>{item.areaLocation}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 whitespace-nowrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-100 text-[#57534e]">
                          {item.category}
                        </span>
                      </td>

                      <td className="py-2.5 whitespace-nowrap text-[#78716c] font-medium text-[11px]">
                        {item.shift}
                      </td>

                      <td className="py-2.5 whitespace-nowrap text-[#262422] font-semibold text-[11px]">
                        {item.assignedTo || 'General Team'}
                      </td>

                      <td className="py-2.5 whitespace-nowrap">
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-md uppercase ${
                            item.priority?.toLowerCase().includes('high') ||
                            item.priority?.toLowerCase().includes('urgent')
                              ? 'bg-rose-100 text-rose-800'
                              : item.priority?.toLowerCase().includes('medium')
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.priority}
                        </span>
                      </td>

                      <td className="py-2.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className={EDIT_CIRCLE_BTN}
                            title="Edit task"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteChecklistItem(item.id)}
                            className={DELETE_CIRCLE_BTN}
                            title="Delete task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[#8e8e93]">
                      No operational tasks matching your current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT: Compliance Rate Circular Progress with Pink Landscape Wave */}
        <div className="lg:col-span-4 bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xs flex flex-col justify-between overflow-hidden relative">
          <div className="p-5 pb-2">
            <h4 className="text-sm font-extrabold text-[#1e1e24]">Compliance Rate</h4>
            <span className="text-[11px] font-medium text-[#6b655e]">Shift Checklist Pass</span>
          </div>

          {/* Center Circular Gauge with 92% Style Ring */}
          <div className="relative w-36 h-36 mx-auto my-auto flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              {/* Background track */}
              <circle cx="18" cy="18" r="14" fill="none" stroke="#f4efe8" strokeWidth="3" />
              {/* Gradient stroke ring */}
              <defs>
                <linearGradient id="complianceGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0d9488" />
                  <stop offset="60%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="url(#complianceGradient)"
                strokeWidth="3.2"
                strokeDasharray={`${(progressPercent / 100) * 87.96} 87.96`}
                strokeLinecap="round"
                className="transition-all duration-700"
              />
            </svg>

            {/* Inner Percentage & Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-3xl font-extrabold text-[#262422] tracking-tight">
                {progressPercent}%
              </span>
              <span className="text-[9px] font-bold text-[#8e8e93] uppercase tracking-wider">
                Overall
              </span>
            </div>
          </div>

          <div className="px-5 text-center text-[11px] text-[#78716c] pb-2 z-10">
            {completedTasks} of {totalTasks} site inspections verified
          </div>

          {/* Soft Pastel Wavy Landscape Hills at Bottom (Direct replica from reference image) */}
          <div className="w-full h-14 relative mt-auto overflow-hidden pointer-events-none">
            <svg
              className="absolute bottom-0 w-full h-full text-[#fecdd3]/40"
              viewBox="0 0 300 60"
              preserveAspectRatio="none"
            >
              <path
                d="M0,35 C60,10 120,45 180,25 C240,5 280,30 300,20 L300,60 L0,60 Z"
                fill="currentColor"
              />
            </svg>
            <svg
              className="absolute bottom-0 w-full h-full text-[#fda4af]/35"
              viewBox="0 0 300 60"
              preserveAspectRatio="none"
            >
              <path
                d="M0,45 C70,25 140,50 200,35 C250,20 280,40 300,30 L300,60 L0,60 Z"
                fill="currentColor"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* EDIT OPERATIONAL TASK MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-[26px] border border-[#ebe4d8] shadow-2xl p-5 sm:p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-[#262422]">
                    Edit Operational Checklist Task
                  </h4>
                  <p className="text-[11px] text-[#78716c]">
                    Update dynamic category, shift, staff, priority or completion status
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#78716c] uppercase">Task Description *</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-medium outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Category (Dynamic)</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none"
                  >
                    {allCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Shift (Dynamic)</label>
                  <select
                    value={editShift}
                    onChange={(e) => setEditShift(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none"
                  >
                    {allShifts.map((sh) => (
                      <option key={sh} value={sh}>
                        {sh}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Assigned Staff</label>
                  <select
                    value={editAssignee}
                    onChange={(e) => setEditAssignee(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none"
                  >
                    {allStaff.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Priority</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-bold outline-none"
                  >
                    {allPriorities.map((pri) => (
                      <option key={pri} value={pri}>
                        {pri}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Location / Station</label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-medium outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">Associated Cost (₹)</label>
                  <input
                    type="number"
                    value={editCost}
                    onChange={(e) => setEditCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs font-medium outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-[#fcfaf7] border border-[#ece5db] rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id="editCompletedCheckbox"
                    checked={editCompleted}
                    onChange={(e) => setEditCompleted(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <label htmlFor="editCompletedCheckbox" className="text-xs font-bold text-[#262422] cursor-pointer">
                    Mark Task Completed
                  </label>
                </div>

                {editCompleted && (
                  <input
                    type="text"
                    value={editCompletedBy}
                    onChange={(e) => setEditCompletedBy(e.target.value)}
                    placeholder="Supervisor Name"
                    className="px-2 py-1 rounded-lg border border-[#ece5db] bg-white text-xs font-bold outline-none"
                  />
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#f4efe8]">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-[#ece5db] text-xs font-bold text-[#78716c] hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANAGE MASTER OPTIONS MODAL */}
      {showManageOptionsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-[26px] border border-[#ebe4d8] shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-3">
              <h4 className="text-sm font-bold text-[#262422]">Manage Dynamic Checklist Options</h4>
              <button
                type="button"
                onClick={() => setShowManageOptionsModal(false)}
                className="p-1 rounded-xl text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-1 bg-[#f4efe8] p-1 rounded-xl text-xs">
              {(['category', 'shift', 'staff', 'priority'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setOptionsActiveTab(tab)}
                  className={`flex-1 py-1.5 rounded-lg font-bold capitalize text-center transition-all ${
                    optionsActiveTab === tab ? 'bg-white text-[#1e1e24] shadow-xs' : 'text-[#78716c]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <form onSubmit={handleAddOptionFromManager} className="flex items-center gap-2">
              <input
                type="text"
                placeholder={`New ${optionsActiveTab} name...`}
                value={optionsNewInput}
                onChange={(e) => setOptionsNewInput(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-xl border border-[#ece5db] text-xs outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-emerald-700 text-white text-xs font-bold rounded-xl"
              >
                Add
              </button>
            </form>

            <div className="max-h-48 overflow-y-auto space-y-1 text-xs">
              {optionsActiveTab === 'category' &&
                checklistCategories.map((c) => (
                  <div key={c} className="flex items-center justify-between p-2 bg-[#faf7f2] rounded-lg">
                    <span>{c}</span>
                    <button
                      type="button"
                      onClick={() => deleteChecklistCategory(c)}
                      className={DELETE_CIRCLE_BTN}
                      title="Delete category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              {optionsActiveTab === 'shift' &&
                checklistShifts.map((s) => (
                  <div key={s} className="flex items-center justify-between p-2 bg-[#faf7f2] rounded-lg">
                    <span>{s}</span>
                    <button
                      type="button"
                      onClick={() => deleteChecklistShift(s)}
                      className={DELETE_CIRCLE_BTN}
                      title="Delete shift"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              {optionsActiveTab === 'staff' &&
                checklistStaff.map((st) => (
                  <div key={st} className="flex items-center justify-between p-2 bg-[#faf7f2] rounded-lg">
                    <span>{st}</span>
                    <button
                      type="button"
                      onClick={() => deleteChecklistStaff(st)}
                      className={DELETE_CIRCLE_BTN}
                      title="Delete staff"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              {optionsActiveTab === 'priority' &&
                checklistPriorities.map((p) => (
                  <div key={p} className="flex items-center justify-between p-2 bg-[#faf7f2] rounded-lg">
                    <span>{p}</span>
                    <button
                      type="button"
                      onClick={() => deleteChecklistPriority(p)}
                      className={DELETE_CIRCLE_BTN}
                      title="Delete priority"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowManageOptionsModal(false)}
                className="px-4 py-1.5 bg-[#111115] hover:bg-black text-white text-xs font-bold rounded-full transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
