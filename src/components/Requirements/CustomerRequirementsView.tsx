import React, { useMemo, useState, useEffect } from 'react';
import {
  ClipboardList,
  Plus,
  Search,
  Trash2,
  Pencil,
  Phone,
  MessageCircle,
  PackageCheck,
  Truck,
  Clock,
  Bell,
  CheckCircle2,
  XCircle,
  Image as ImageIcon,
  Calendar,
  Layers,
  History,
  LayoutDashboard,
  ShoppingBag,
  Sparkles,
  X,
  Download,
  Archive,
  Flame,
  AlertTriangle,
  Minus,
  LayoutGrid,
  List,
  StickyNote,
  MoreVertical,
  BookOpen,
  Info,
  ArrowUpRight,
} from 'lucide-react';
import {
  CustomerRequirement,
  RequirementPriority,
  RequirementProductItem,
  RequirementStatus,
  PaymentType,
  PaymentMode,
} from '../../types/requirements';
import { Supplier } from '../../types/suppliers';
import { loadRequirements, saveRequirements } from '../../data/initialRequirements';
import { loadSuppliers, saveSuppliers } from '../../data/initialSuppliers';
import { InventoryItem, loadInventory, saveInventory } from '../../data/initialInventory';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import { RequirementsCharts } from './RequirementsCharts';
import { RequirementsKanbanBoard } from './RequirementsKanbanBoard';
import { exportRequirementPdf } from '../../utils/requirementPdfGenerator';
import { CustomSelect } from '../Common/CustomSelect';
import { useFinance } from '../../context/FinanceContext';
import {
  DARK_CTA_PILL,
  DELETE_CIRCLE_BTN,
  EDIT_CIRCLE_BTN,
  HEADER_ICON_BOX,
  KPI_STRIP_WRAPPER,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  SUB_CARD,
} from '../../utils/cardTheme';

type SubSection =
  | 'dashboard'
  | 'new'
  | 'all'
  | 'kanban'
  | 'purchase-pending'
  | 'sourcing'
  | 'suppliers'
  | 'inventory'
  | 'arrivals'
  | 'reminders'
  | 'purchase-history'
  | 'history';

const STATUS_BADGE: Record<RequirementStatus, string> = {
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  Sourcing: 'bg-sky-100 text-sky-800 border-sky-200',
  Arrived: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Notified: 'bg-violet-100 text-violet-800 border-violet-200',
  Completed: 'bg-stone-100 text-stone-700 border-stone-200',
  Cancelled: 'bg-rose-100 text-rose-700 border-rose-200',
};

const PRIORITY_BADGE: Record<RequirementPriority, string> = {
  Normal: 'bg-stone-100 text-stone-700',
  High: 'bg-amber-100 text-amber-800',
  Urgent: 'bg-rose-100 text-rose-800',
};

const createEmptyItem = (): RequirementProductItem => ({
  id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  productName: '',
  size: '',
  color: '',
  variety: '',
  quantity: 1,
  minBudget: 0,
  maxBudget: 0,
  referencePhotos: [],
  status: 'Pending',
  stockAvailableQty: 0,
});

export const CustomerRequirementsView: React.FC = () => {
  const { setActiveTab } = useFinance();
  const [requirements, setRequirements] = useState<CustomerRequirement[]>(() =>
    loadRequirements()
  );
  const [activeSection, setActiveSection] = useState<SubSection>(() => {
    try {
      const saved = sessionStorage.getItem('gn_req_initial_section') as SubSection | null;
      if (saved) {
        sessionStorage.removeItem('gn_req_initial_section');
        return saved;
      }
    } catch {
      // ignore
    }
    return 'all';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | RequirementStatus>('All');
  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');
  const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<RequirementPriority[]>([
    'Urgent',
    'High',
    'Normal',
  ]);
  const [isPriorityDropdownOpen, setIsPriorityDropdownOpen] = useState(false);
  const [efficiencyReport, setEfficiencyReport] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [smartSuggestions, setSmartSuggestions] = useState<string | null>(null);
  const [isGeneratingSuggestions, setIsGeneratingSuggestions] = useState(false);
  const [inventory, setInventory] = useState<InventoryItem[]>(() => loadInventory());
  const [invName, setInvName] = useState('');
  const [invCategory, setInvCategory] = useState('');
  const [invQty, setInvQty] = useState(0);
  const [invUnit, setInvUnit] = useState('pcs');

  useEffect(() => {
    saveInventory(inventory);
  }, [inventory]);

  // Form state for New / Edit Requirement
  const [editingReqId, setEditingReqId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [requiredBy, setRequiredBy] = useState('2026-11-20');
  const [priority, setPriority] = useState<RequirementPriority>('Normal');
  const [followUpReminderDate, setFollowUpReminderDate] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentType, setPaymentType] = useState<PaymentType>('Unpaid');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('GPay');
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [items, setItems] = useState<RequirementProductItem[]>([createEmptyItem()]);

  // Customer History Modal
  const [historyCustomerMobile, setHistoryCustomerMobile] = useState<string | null>(null);

  // Supplier Database state
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => loadSuppliers());
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCity, setSupCity] = useState('');
  const [supSpecs, setSupSpecs] = useState('');
  const [supNotes, setSupNotes] = useState('');
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(null);
  const [showQuickAddSupplier, setShowQuickAddSupplier] = useState(false);

  // Automated New Stock Matching state
  const [newStockProduct, setNewStockProduct] = useState('');
  const [newStockSize, setNewStockSize] = useState('');
  const [newStockColor, setNewStockColor] = useState('');
  const [newStockQty, setNewStockQty] = useState(1);
  const [stockAlertMatches, setStockAlertMatches] = useState<
    { req: CustomerRequirement; item: RequirementProductItem }[]
  >([]);

  useEffect(() => {
    saveRequirements(requirements);
  }, [requirements]);

  useEffect(() => {
    saveSuppliers(suppliers);
  }, [suppliers]);

  const flatItems = useMemo(() => {
    return requirements.flatMap((req) =>
      req.items.map((item) => ({
        req,
        item,
      }))
    );
  }, [requirements]);

  const counts = useMemo(() => {
    return {
      total: flatItems.length,
      Pending: flatItems.filter((x) => x.item.status === 'Pending').length,
      Sourcing: flatItems.filter((x) => x.item.status === 'Sourcing').length,
      Arrived: flatItems.filter((x) => x.item.status === 'Arrived').length,
      Notified: flatItems.filter((x) => x.item.status === 'Notified').length,
      Completed: flatItems.filter((x) => x.item.status === 'Completed').length,
      Cancelled: flatItems.filter((x) => x.item.status === 'Cancelled').length,
    };
  }, [flatItems]);

  const overdueItems = useMemo(() => {
    const now = Date.now();
    return flatItems.filter(({ req, item }) => {
      if (item.status !== 'Pending' && item.status !== 'Sourcing') return false;
      const targetDate = item.expectedArrivalDate || req.requiredBy;
      return targetDate ? new Date(targetDate).getTime() < now : false;
    });
  }, [flatItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return flatItems.filter(({ req, item }) => {
      if (!priorityFilter.includes(req.priority)) return false;
      if (statusFilter === 'All') {
        if (item.status === 'Completed' || item.status === 'Cancelled') return false;
      } else if (item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        req.id.toLowerCase().includes(q) ||
        req.customerName.toLowerCase().includes(q) ||
        req.mobileNumber.toLowerCase().includes(q) ||
        item.productName.toLowerCase().includes(q) ||
        item.size.toLowerCase().includes(q) ||
        item.color.toLowerCase().includes(q) ||
        item.variety.toLowerCase().includes(q)
      );
    });
  }, [flatItems, searchQuery, statusFilter]);

  // Purchase Pending List: group ONLY compatible (productName + size + color + variety)
  const purchasePendingGroups = useMemo(() => {
    const groups: Record<
      string,
      {
        key: string;
        productName: string;
        size: string;
        color: string;
        variety: string;
        totalQty: number;
        entries: { req: CustomerRequirement; item: RequirementProductItem }[];
        photos: string[];
      }
    > = {};

    flatItems
      .filter((x) => x.item.status === 'Pending' || x.item.status === 'Sourcing')
      .forEach(({ req, item }) => {
        const key = [
          item.productName.trim().toLowerCase(),
          item.size.trim().toLowerCase(),
          item.color.trim().toLowerCase(),
          item.variety.trim().toLowerCase(),
        ].join('|');

        if (!groups[key]) {
          groups[key] = {
            key,
            productName: item.productName,
            size: item.size,
            color: item.color,
            variety: item.variety,
            totalQty: 0,
            entries: [],
            photos: [],
          };
        }
        groups[key].totalQty += item.quantity;
        groups[key].entries.push({ req, item });
        item.referencePhotos.forEach((p) => {
          if (!groups[key].photos.includes(p)) groups[key].photos.push(p);
        });
      });

    return Object.values(groups);
  }, [flatItems]);

  const resetForm = () => {
    setEditingReqId(null);
    setCustomerName('');
    setMobileNumber('');
    setRequiredBy('2026-11-20');
    setPriority('Normal');
    setFollowUpReminderDate('');
    setNotes('');
    setPaymentType('Unpaid');
    setPaymentMode('GPay');
    setPaidAmount(0);
    setItems([createEmptyItem()]);
  };

  const handleEditRequirement = (req: CustomerRequirement) => {
    setEditingReqId(req.id);
    setCustomerName(req.customerName);
    setMobileNumber(req.mobileNumber);
    setRequiredBy(req.requiredBy);
    setPriority(req.priority);
    setFollowUpReminderDate(req.followUpReminderDate || '');
    setNotes(req.notes || '');
    setPaymentType(req.paymentType || 'Unpaid');
    setPaymentMode(req.paymentMode || 'GPay');
    setPaidAmount(req.paidAmount || 0);
    setItems(req.items.map((i) => ({ ...i })));
    setActiveSection('new');
  };

  const handleDeleteRequirement = (reqId: string) => {
    setRequirements((prev) => prev.filter((r) => r.id !== reqId));
  };

  const handleDeleteItem = (reqId: string, itemId: string) => {
    setRequirements((prev) =>
      prev
        .map((r) =>
          r.id === reqId
            ? { ...r, items: r.items.filter((i) => i.id !== itemId) }
            : r
        )
        .filter((r) => r.items.length > 0)
    );
  };

  const handleUpdateItem = (
    reqId: string,
    itemId: string,
    patch: Partial<RequirementProductItem>
  ) => {
    // Auto-deduct from Material Inventory when transitioning to Completed
    if (patch.status === 'Completed') {
      const targetReq = requirements.find((r) => r.id === reqId);
      const targetItem = targetReq?.items.find((i) => i.id === itemId);
      if (targetItem && targetItem.status !== 'Completed') {
        const prodLower = targetItem.productName.trim().toLowerCase();
        setInventory((prevInv) =>
          prevInv.map((inv) =>
            inv.name.trim().toLowerCase() === prodLower
              ? { ...inv, stockQty: Math.max(0, inv.stockQty - targetItem.quantity) }
              : inv
          )
        );
      }
    }

    setRequirements((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              items: r.items.map((i) => {
                if (i.id !== itemId) return i;
                let updatedLog = i.activityLog;
                if (patch.status && patch.status !== i.status) {
                  const baseLog =
                    i.activityLog && i.activityLog.length > 0
                      ? i.activityLog
                      : [{ status: i.status, timestamp: r.createdAt }];
                  updatedLog = [
                    ...baseLog,
                    { status: patch.status, timestamp: new Date().toISOString() },
                  ];
                }
                return { ...i, ...patch, activityLog: updatedLog };
              }),
            }
          : r
      )
    );
  };

  const handlePhotoUpload = (itemIndex: number, files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        setItems((prev) =>
          prev.map((it, idx) =>
            idx === itemIndex
              ? { ...it, referencePhotos: [...it.referencePhotos, dataUrl] }
              : it
          )
        );
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSaveRequirement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || items.every((i) => !i.productName.trim())) return;

    const validItems = items
      .filter((i) => i.productName.trim())
      .map((i) => ({
        ...i,
        quantity: Math.max(1, Number(i.quantity) || 1),
        minBudget: Number(i.minBudget) || 0,
        maxBudget: Number(i.maxBudget) || 0,
      }));

    if (editingReqId) {
      setRequirements((prev) =>
        prev.map((r) =>
          r.id === editingReqId
            ? {
                ...r,
                customerName: customerName.trim(),
                mobileNumber: mobileNumber.trim(),
                requiredBy,
                priority,
                followUpReminderDate: followUpReminderDate || undefined,
                notes: notes.trim() || undefined,
                paymentType,
                paymentMode: paymentType !== 'Unpaid' ? paymentMode : undefined,
                paidAmount: paymentType !== 'Unpaid' ? Number(paidAmount) || 0 : 0,
                items: validItems,
              }
            : r
        )
      );
    } else {
      const nextNum =
        requirements.reduce((max, r) => {
          const n = parseInt(r.id.replace(/\D/g, ''), 10);
          return Number.isNaN(n) ? max : Math.max(max, n);
        }, 0) + 1;
      const newReq: CustomerRequirement = {
        id: `REQ-${String(nextNum).padStart(3, '0')}`,
        customerName: customerName.trim(),
        mobileNumber: mobileNumber.trim(),
        requiredBy,
        priority,
        followUpReminderDate: followUpReminderDate || undefined,
        notes: notes.trim() || undefined,
        paymentType,
        paymentMode: paymentType !== 'Unpaid' ? paymentMode : undefined,
        paidAmount: paymentType !== 'Unpaid' ? Number(paidAmount) || 0 : 0,
        createdAt: new Date().toISOString(),
        items: validItems,
      };
      setRequirements((prev) => [newReq, ...prev]);
    }

    resetForm();
    setActiveSection('all');
  };

  const sidebarItems: {
    id: SubSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Requirements Dashboard', icon: LayoutDashboard },
    { id: 'new', label: editingReqId ? 'Edit Requirement' : 'New Customer Requirement', icon: Plus },
    { id: 'all', label: 'All Customer Requests', icon: ClipboardList, badge: counts.total },
    { id: 'kanban', label: 'Kanban Board', icon: Layers },
    {
      id: 'purchase-pending',
      label: 'Purchase Pending List',
      icon: ShoppingBag,
      badge: purchasePendingGroups.length,
    },
    { id: 'sourcing', label: 'Supplier Sourcing', icon: Truck, badge: counts.Sourcing },
    { id: 'suppliers', label: 'Supplier Database', icon: Layers, badge: suppliers.length },
    { id: 'inventory', label: 'Material Inventory', icon: ShoppingBag, badge: inventory.length },
    { id: 'arrivals', label: 'New Arrivals & Matching', icon: PackageCheck, badge: counts.Arrived },
    { id: 'reminders', label: 'Follow-up Reminders', icon: Bell },
    {
      id: 'purchase-history',
      label: 'Purchase History',
      icon: CheckCircle2,
      badge: counts.Completed,
    },
    {
      id: 'history',
      label: 'Completed History',
      icon: History,
      badge: counts.Completed + counts.Cancelled,
    },
  ];

  const customerHistoryList = useMemo(() => {
    if (!historyCustomerMobile) return [];
    return requirements.filter((r) => r.mobileNumber === historyCustomerMobile);
  }, [requirements, historyCustomerMobile]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs">
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#1e1e24] tracking-tight">
              Customer Requirements &amp; Purchase Follow-up
            </h1>
            <p className="text-xs text-[#6b655e]">
              Multi-product customer requests, compatible purchase grouping, supplier sourcing &amp; arrival matching
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('brochures')}
            className={`${NEUTRAL_PILL_BTN} bg-white px-3.5 py-2 font-bold text-[#1e1e24] flex items-center gap-2`}
          >
            <BookOpen className="w-4 h-4 text-[#6b5122]" />
            <span>Select from Brochures</span>
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setActiveSection('new');
            }}
            className={`${DARK_CTA_PILL} flex items-center gap-2`}
          >
            <Plus className="w-4 h-4" />
            <span>New Customer Requirement</span>
          </button>
        </div>
      </div>

      {/* Automated Overdue Alert Banner */}
      {overdueItems.length > 0 && (
        <div className="bg-[#fdecef] border border-[#f6cad3] rounded-[20px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#881d38] font-bold">
            <AlertTriangle className="w-4 h-4 text-[#9b2c43] shrink-0" />
            <span>
              Overdue Alert: {overdueItems.length} requirement(s) in Pending or Sourcing are past their estimated delivery date!
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveSection('all');
              setStatusFilter('Pending');
            }}
            className="px-3 py-1 rounded-full bg-[#9b2c43] hover:bg-[#881d38] text-white font-bold text-[11px] self-start sm:self-auto"
          >
            View Overdue
          </button>
        </div>
      )}

      {/* Layout: Responsive Top Navigation Bar + Full-Width Content */}
      <div className="flex flex-col gap-4 sm:gap-6">
        {/* Navigation: Responsive Horizontal Top Bar across Mobile, Tablet & Desktop */}
        <aside className="w-full bg-white p-2 sm:p-3 rounded-[22px] sm:rounded-[26px] border border-[#ebe4d8] shadow-2xs">
          <div
            className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap lg:overflow-visible pb-0.5 lg:pb-0"
            style={{ scrollbarWidth: 'none' }}
          >
            {sidebarItems.map((nav) => {
              const Icon = nav.icon;
              const isActive = activeSection === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveSection(nav.id)}
                  className={`flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#111115] text-white shadow-2xs'
                      : 'text-[#57534e] hover:bg-[#faf7f2] hover:text-[#1e1e24] bg-white'
                  }`}
                >
                  <span className="flex items-center gap-1.5 sm:gap-2">
                    <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${isActive ? 'text-[#bee2cc]' : ''}`} />
                    <span>{nav.label}</span>
                  </span>
                  {nav.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                        isActive ? 'bg-white/20 text-white' : 'bg-[#faf7f2] border border-[#ebe4d8] text-[#57534e]'
                      }`}
                    >
                      {nav.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="w-full space-y-6 min-w-0">
          {/* 1. REQUIREMENTS DASHBOARD */}
          {activeSection === 'dashboard' && (
            <div className="space-y-6">
              <div className={KPI_STRIP_WRAPPER}>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {[
                    { label: 'Pending', count: counts.Pending, sub: 'Awaiting sourcing', theme: PASTEL_KPI_THEMES.cream, Icon: Clock },
                    { label: 'Sourcing', count: counts.Sourcing, sub: 'With suppliers', theme: PASTEL_KPI_THEMES.sky, Icon: Truck },
                    { label: 'Arrived', count: counts.Arrived, sub: 'Ready in stock', theme: PASTEL_KPI_THEMES.mint, Icon: PackageCheck },
                    { label: 'Notified', count: counts.Notified, sub: 'Customer alerted', theme: PASTEL_KPI_THEMES.lavender, Icon: Bell },
                    { label: 'Completed', count: counts.Completed, sub: 'Delivered requests', theme: PASTEL_KPI_THEMES.peach, Icon: CheckCircle2 },
                  ].map((stat) => {
                    const StatIcon = stat.Icon;
                    return (
                      <div
                        key={stat.label}
                        className={`${stat.theme.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className={`w-8 h-8 rounded-full ${stat.theme.iconCircle} flex items-center justify-center`}>
                            <StatIcon className="w-4 h-4" />
                          </div>
                          <ArrowUpRight className={`w-3.5 h-3.5 ${stat.theme.arrow}`} />
                        </div>
                        <div>
                          <div className={`text-xs font-semibold ${stat.theme.title}`}>{stat.label}</div>
                          <div className={`text-2xl font-black ${stat.theme.value} tabular-nums mt-0.5`}>
                            {stat.count}
                          </div>
                          <div className={`text-[11px] font-medium ${stat.theme.sub} mt-1`}>
                            {stat.sub}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <RequirementsCharts requirements={requirements} />

              {/* Operations Efficiency (Gemini 30-Day Insight Report) */}
              <div className={SECTION_CARD}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#262422] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span>Operations Efficiency Insight Report (Past 30 Days)</span>
                    </h3>
                    <p className="text-[11px] text-[#78716c]">
                      AI-generated summary of completion rates, sourcing bottlenecks, and urgent risks
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isGeneratingReport}
                    onClick={async () => {
                      setIsGeneratingReport(true);
                      setReportError(null);
                      try {
                        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
                        const recent = requirements.filter(
                          (r) => !r.createdAt || new Date(r.createdAt).getTime() >= cutoff
                        );
                        const res = await fetch('/api/requirements/efficiency-report', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ requirements: recent }),
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.error || 'Failed to generate report');
                        setEfficiencyReport(data.report);
                      } catch (err: unknown) {
                        setReportError(
                          err instanceof Error ? err.message : 'Failed to generate report'
                        );
                      } finally {
                        setIsGeneratingReport(false);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#1e1e24] hover:bg-black disabled:opacity-50 text-white text-xs font-bold shrink-0 shadow-xs"
                  >
                    {isGeneratingReport ? 'Analyzing 30-Day Data...' : 'Generate 30-Day Report'}
                  </button>
                </div>

                {reportError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {reportError}
                  </div>
                )}

                {efficiencyReport && (
                  <div className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] text-xs text-[#262422] whitespace-pre-line leading-relaxed">
                    {efficiencyReport}
                  </div>
                )}
              </div>

              {/* Smart Supplier Suggestions (AI) */}
              <div className={SECTION_CARD}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#1e1e24] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#1d5235]" />
                      <span>Smart Supplier Suggestions</span>
                    </h3>
                    <p className="text-xs text-[#6b655e]">
                      Analyzes pending products and recommends matching suppliers from your database
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isGeneratingSuggestions}
                    onClick={async () => {
                      setIsGeneratingSuggestions(true);
                      try {
                        const pendingItems = flatItems
                          .filter((x) => x.item.status === 'Pending')
                          .map((x) => ({
                            productName: x.item.productName,
                            size: x.item.size,
                            color: x.item.color,
                            variety: x.item.variety,
                            quantity: x.item.quantity,
                          }));
                        const res = await fetch('/api/requirements/smart-suggestions', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ pendingItems, suppliers }),
                        });
                        const data = await res.json();
                        if (res.ok) setSmartSuggestions(data.suggestions);
                      } finally {
                        setIsGeneratingSuggestions(false);
                      }
                    }}
                    className={`${MINT_PILL_BTN} py-2 px-4 text-xs disabled:opacity-50 shrink-0`}
                  >
                    {isGeneratingSuggestions ? 'Matching Suppliers...' : 'Suggest Suppliers'}
                  </button>
                </div>

                {smartSuggestions && (
                  <div className="p-4 rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8] text-xs text-[#1e1e24] whitespace-pre-line leading-relaxed">
                    {smartSuggestions}
                  </div>
                )}
              </div>

              <div className={SECTION_CARD}>
                <h3 className="text-sm font-extrabold text-[#1e1e24] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#6b5122]" />
                  <span>6-Step Requirement Tracking Workflow</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  {[
                    ['1. Customer Enquiry', 'Record customer details, multiple products, photos, budget & required date.'],
                    ['2. Pending Purchase', 'Unavailable items automatically appear in Purchase Pending List.'],
                    ['3. Supplier Sourcing', 'Track supplier name, quoted price & expected arrival date.'],
                    ['4. Product Arrived', 'Match arrived stock with open customer requests & reserve qty.'],
                    ['5. Customer Notification', 'Contact via WhatsApp or phone; log notification date & response.'],
                    ['6. Completed / Cancelled', 'Mark completed after delivery or cancelled with a reason.'],
                  ].map(([title, desc]) => (
                    <div key={title} className={SUB_CARD}>
                      <div className="font-bold text-[#1e1e24]">{title}</div>
                      <div className="text-[11px] text-[#6b655e] mt-1">{desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. NEW / EDIT CUSTOMER REQUIREMENT */}
          {activeSection === 'new' && (
            <form
              onSubmit={handleSaveRequirement}
              className="bg-white p-5 sm:p-6 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#262422]">
                    {editingReqId ? `Edit Requirement (${editingReqId})` : 'New Customer Requirement'}
                  </h2>
                  <p className="text-[11px] text-[#78716c]">
                    Add unlimited products under one customer with independent specs, budgets &amp; reference photos
                  </p>
                </div>
                {editingReqId && (
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setActiveSection('all');
                    }}
                    className="text-xs font-bold text-stone-500 hover:text-stone-800"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {/* Customer Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Arun"
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Required By
                  </label>
                  <input
                    type="date"
                    value={requiredBy}
                    onChange={(e) => setRequiredBy(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as RequirementPriority)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              {/* Product Items */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-[#262422] uppercase tracking-wider">
                    Requested Products ({items.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setItems((prev) => [...prev, createEmptyItem()])}
                    className="px-3.5 py-1.5 rounded-full bg-[#fbf3e1] hover:bg-[#f5e6c5] border border-[#f0e0be] text-[#5e481b] text-xs font-bold flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Product</span>
                  </button>
                </div>

                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#262422]">
                        Product #{idx + 1}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-rose-600 hover:text-rose-800 text-xs font-bold flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Product Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={item.productName}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, productName: e.target.value } : it
                              )
                            )
                          }
                          placeholder="e.g. Ceramic Planter"
                          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Size
                        </label>
                        <input
                          type="text"
                          value={item.size}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, size: e.target.value } : it
                              )
                            )
                          }
                          placeholder="e.g. 12 inch / Medium"
                          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Color
                        </label>
                        <input
                          type="text"
                          value={item.color}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, color: e.target.value } : it
                              )
                            )
                          }
                          placeholder="e.g. White / Pink"
                          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Variety / Model
                        </label>
                        <input
                          type="text"
                          value={item.variety}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, variety: e.target.value } : it
                              )
                            )
                          }
                          placeholder="e.g. Round / Flowering"
                          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Quantity
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, quantity: Number(e.target.value) } : it
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Min Budget (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.minBudget}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, minBudget: Number(e.target.value) } : it
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Max Budget (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.maxBudget}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, maxBudget: Number(e.target.value) } : it
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase">
                          Showroom Stock Qty
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.stockAvailableQty ?? 0}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx
                                  ? { ...it, stockAvailableQty: Number(e.target.value) }
                                  : it
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                      </div>
                    </div>

                    {/* Reference Photos */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-[#78716c] uppercase flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Reference Photos (Product images, customer photos, brochure selections)</span>
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-white border border-[#ece5db] hover:bg-stone-50 text-xs font-bold text-[#262422]">
                          + Upload Photos
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => handlePhotoUpload(idx, e.target.files)}
                          />
                        </label>
                        {item.referencePhotos.map((src, pIdx) => (
                          <div key={pIdx} className="relative w-12 h-12 rounded-xl overflow-hidden border border-[#ece5db]">
                            <img src={src} alt="Ref" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() =>
                                setItems((prev) =>
                                  prev.map((it, i) =>
                                    i === idx
                                      ? {
                                          ...it,
                                          referencePhotos: it.referencePhotos.filter(
                                            (_, pi) => pi !== pIdx
                                          ),
                                        }
                                      : it
                                  )
                                )
                              }
                              className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Additional Notes & Follow-up Reminder */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Additional Requirements / Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Customer prefers a premium ceramic finish..."
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Follow-up Reminder Date
                  </label>
                  <input
                    type="date"
                    value={followUpReminderDate}
                    onChange={(e) => setFollowUpReminderDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                  />
                </div>
              </div>

              {/* Payment Received (Advance / Full via GPay, Cash, NEFT) */}
              <div className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Payment Status
                  </label>
                  <CustomSelect
                    value={paymentType}
                    onChange={(val) => setPaymentType(val as PaymentType)}
                    header="Payment Status"
                    options={[
                      { value: 'Unpaid', label: 'Unpaid' },
                      { value: 'Advance', label: 'Advance Paid' },
                      { value: 'Full', label: 'Full Payment' },
                    ]}
                    className="w-full"
                  />
                </div>
                {paymentType !== 'Unpaid' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#78716c] uppercase">
                        Payment Mode
                      </label>
                      <CustomSelect
                        value={paymentMode}
                        onChange={(val) => setPaymentMode(val as PaymentMode)}
                        header="Payment Mode"
                        options={[
                          { value: 'GPay', label: 'GPay' },
                          { value: 'Cash', label: 'Cash' },
                          { value: 'NEFT', label: 'NEFT' },
                        ]}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#78716c] uppercase">
                        Paid Amount (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={paidAmount || ''}
                        onChange={(e) => setPaidAmount(Number(e.target.value))}
                        placeholder="e.g. 500"
                        className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none font-medium"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setActiveSection('all');
                  }}
                  className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1e1e24] hover:bg-black text-white text-xs font-bold shadow-xs"
                >
                  {editingReqId ? 'Update Requirement' : 'Save Customer Requirement'}
                </button>
              </div>
            </form>
          )}

          {/* 3. ALL CUSTOMER REQUESTS */}
          {activeSection === 'all' && (
            <div className={SECTION_CARD}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1 max-w-md">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#78716c] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by customer name or phone number..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] text-xs outline-none focus:bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const headers = [
                        'Request ID',
                        'Customer Name',
                        'Phone No',
                        'Priority',
                        'Product Name',
                        'Size',
                        'Color',
                        'Variety',
                        'Qty',
                        'Min Budget',
                        'Max Budget',
                        'Status',
                        'Required By',
                      ];
                      const rows = filteredItems.map(({ req, item }) => [
                        req.id,
                        req.customerName,
                        req.mobileNumber,
                        req.priority,
                        item.productName,
                        item.size,
                        item.color,
                        item.variety,
                        String(item.quantity),
                        String(item.minBudget),
                        String(item.maxBudget),
                        item.status,
                        req.requiredBy,
                      ]);
                      const csvContent = [headers, ...rows]
                        .map((r) =>
                          r.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')
                        )
                        .join('\n');
                      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `customer-requirements-${new Date().toISOString().slice(0, 10)}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#1e1e24] hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5 text-[#fce5be]" />
                    <span>Download CSV</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', 'Pending', 'Sourcing', 'Arrived', 'Notified', 'Completed'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                          statusFilter === st
                            ? 'bg-[#1e1e24] text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                  <div className="flex items-center bg-stone-100 p-0.5 rounded-xl ml-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className={`p-1.5 rounded-lg transition-colors ${
                        viewMode === 'list'
                          ? 'bg-white text-[#262422] shadow-2xs'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                      title="List View"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('card')}
                      className={`p-1.5 rounded-lg transition-colors ${
                        viewMode === 'card'
                          ? 'bg-white text-[#262422] shadow-2xs'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                      title="Card View"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {viewMode === 'card' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredItems.map(({ req, item }) => {
                    const dueMs = req.requiredBy
                      ? new Date(req.requiredBy).getTime() - Date.now()
                      : Infinity;
                    const isDueWithin24h =
                      dueMs <= 24 * 60 * 60 * 1000 &&
                      item.status !== 'Completed' &&
                      item.status !== 'Cancelled';
                    const cardTint = isDueWithin24h
                      ? 'bg-[#fdecef]/85 border-[#f6cad3]'
                      : req.priority === 'Urgent'
                      ? 'bg-[#fdecef]/65 border-[#f6cad3]'
                      : req.priority === 'High'
                      ? 'bg-[#fbf3e1]/75 border-[#f0e0be]'
                      : 'bg-[#fdfbf8] border-[#ebe4d8] hover:bg-white hover:border-[#d8cebe]';
                    return (
                      <div
                        key={item.id}
                        className={`p-4 rounded-[20px] border space-y-2.5 text-xs transition-colors shadow-2xs ${cardTint}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-[#1e1e24]">
                                {req.customerName}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                  PRIORITY_BADGE[req.priority]
                                }`}
                              >
                                {req.priority === 'Urgent' && <Flame className="w-2.5 h-2.5" />}
                                {req.priority === 'High' && <AlertTriangle className="w-2.5 h-2.5" />}
                                {req.priority === 'Normal' && <Minus className="w-2.5 h-2.5" />}
                                <span>{req.priority}</span>
                              </span>
                            </div>
                            {req.mobileNumber && (
                              <a
                                href={`tel:${req.mobileNumber}`}
                                className="inline-flex items-center gap-1 text-[11px] font-mono text-[#1d5235] hover:underline mt-0.5"
                              >
                                <Phone className="w-3 h-3" />
                                <span>{req.mobileNumber}</span>
                              </a>
                            )}
                          </div>
                          <CustomSelect
                            value={item.status}
                            onChange={(val) =>
                              handleUpdateItem(req.id, item.id, {
                                status: val as RequirementStatus,
                              })
                            }
                            header="Update Status"
                            options={[
                              { value: 'Pending', label: 'Pending' },
                              { value: 'Sourcing', label: 'Sourcing' },
                              { value: 'Arrived', label: 'Arrived' },
                              { value: 'Notified', label: 'Notified' },
                              { value: 'Completed', label: 'Completed' },
                              { value: 'Cancelled', label: 'Cancelled' },
                            ]}
                            className="w-32"
                          />
                        </div>

                        <div className="bg-white/90 p-2.5 rounded-2xl border border-[#ebe4d8]/80 space-y-1.5">
                          <div className="flex items-start gap-2.5">
                            {item.brochureSource?.croppedImage && (
                              <img
                                src={item.brochureSource.croppedImage}
                                alt={item.productName}
                                className="w-11 h-11 rounded-xl object-cover border border-[#ebe4d8] shrink-0"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-[#1e1e24]">
                                {item.productName} ({item.quantity} qty)
                              </div>
                              <div className="text-[11px] text-[#6b655e]">
                                {[item.size, item.color, item.variety].filter(Boolean).join(' · ') || '—'}
                              </div>
                              {item.brochureSource && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    try {
                                      sessionStorage.setItem(
                                        'gn_brochure_jump',
                                        JSON.stringify({
                                          brochureId: item.brochureSource?.brochureId,
                                          pageNumber: item.brochureSource?.pageNumber,
                                        })
                                      );
                                    } catch {
                                      // ignore
                                    }
                                    setActiveTab('brochures');
                                  }}
                                  className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#6b5122] hover:underline"
                                >
                                  <BookOpen className="w-3 h-3" />
                                  <span>
                                    {item.brochureSource.brochureTitle} · p.{item.brochureSource.pageNumber}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1 text-[11px]">
                            <span className="font-bold text-[#1e1e24] tabular-nums">
                              {formatRupee(item.minBudget)}–{formatRupee(item.maxBudget)}
                            </span>
                            <span
                              className={`font-bold tabular-nums ${
                                isDueWithin24h ? 'text-[#9b2c43]' : 'text-[#6b655e]'
                              }`}
                            >
                              Due: {req.requiredBy ? formatDateDisplay(req.requiredBy) : '—'}
                            </span>
                          </div>

                          {req.followUpReminderDate && (
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#ebe4d8]/70 text-[11px]">
                              <button
                                type="button"
                                onClick={() => setActiveSection('reminders')}
                                className={`inline-flex items-center gap-1.5 font-bold hover:underline ${
                                  new Date(req.followUpReminderDate).setHours(23, 59, 59, 999) < Date.now()
                                    ? 'text-[#9b2c43]'
                                    : 'text-[#6b5122]'
                                }`}
                              >
                                <Bell className="w-3 h-3 shrink-0" />
                                <span>Follow-up: {formatDateDisplay(req.followUpReminderDate)}</span>
                              </button>
                              <div className="relative inline-flex group/rem">
                                <span
                                  className="text-[#78716c] hover:text-[#262422] cursor-help inline-flex items-center"
                                  title={`Follow-up scheduled for ${formatDateDisplay(req.followUpReminderDate)}`}
                                >
                                  <Info className="w-3.5 h-3.5" />
                                </span>
                                <div className="pointer-events-none opacity-0 group-hover/rem:opacity-100 transition-opacity absolute bottom-full right-0 mb-1.5 w-56 p-2.5 rounded-xl bg-[#1e1e24] text-white text-[10px] text-left shadow-lg z-20">
                                  <div className="font-bold text-[#fce5be]">Follow-up Reminder</div>
                                  <div className="mt-0.5">
                                    Scheduled: {formatDateDisplay(req.followUpReminderDate)}
                                  </div>
                                  {req.notes && (
                                    <div className="mt-1 text-stone-300">{req.notes}</div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {req.linkedProjectName && (
                            <div className="text-[11px] font-bold text-[#1d5235]">
                              Project: {req.linkedProjectName} ({req.linkedProjectId})
                            </div>
                          )}
                          {req.notes && (
                            <div className="text-[11px] text-[#57534e] mt-1 truncate">
                              Note: {req.notes}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] font-mono text-[#8e8e93]">{req.id}</span>
                          <div className="flex items-center gap-1.5">
                            <a
                              href={`https://wa.me/91${req.mobileNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
                                `Hello ${req.customerName}, update on your Grow Naturals request (${req.id}):\nProduct: ${item.productName}\nQty: ${item.quantity}\nCurrent Status: ${item.status}`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className={`${MINT_PILL_BTN} text-[10px] flex items-center gap-1`}
                            >
                              <MessageCircle className="w-3 h-3" />
                              <span>Notify</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => handleEditRequirement(req)}
                              className={EDIT_CIRCLE_BTN}
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateItem(req.id, item.id, { status: 'Completed' })
                              }
                              className="w-7 h-7 rounded-full bg-[#eef5fc] hover:bg-[#e3effa] border border-[#d0e2f4] text-[#1d4870] flex items-center justify-center transition-colors"
                              title="Archive"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(req.id, item.id)}
                              className={DELETE_CIRCLE_BTN}
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {filteredItems.length === 0 && (
                    <div className="md:col-span-2 py-8 text-center text-xs text-[#8e8e93]">
                      No matching customer requirements found.
                    </div>
                  )}
                </div>
              ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#f0ece5] text-[10px] font-bold text-[#78716c] uppercase">
                      <th className="py-2.5 px-3 relative">
                        <div className="inline-flex items-center gap-1.5">
                          <span>Customer Details</span>
                          <button
                            type="button"
                            onClick={() => setIsPriorityDropdownOpen((prev) => !prev)}
                            className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold border transition-colors ${
                              priorityFilter.length < 3
                                ? 'bg-[#1e1e24] text-white border-[#1e1e24]'
                                : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'
                            }`}
                            title="Filter by Priority"
                          >
                            Priority ({priorityFilter.length}) ▾
                          </button>
                        </div>
                        {isPriorityDropdownOpen && (
                          <div className="absolute left-3 top-9 z-50 w-48 bg-white rounded-2xl border border-[#ece5db] shadow-xl p-2 space-y-1 normal-case font-medium text-xs text-[#262422]">
                            <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase text-[#78716c] border-b border-[#f0ece5] mb-1">
                              Filter Priority
                            </div>
                            {(['Urgent', 'High', 'Normal'] as RequirementPriority[]).map((p) => {
                              const checked = priorityFilter.includes(p);
                              return (
                                <label
                                  key={p}
                                  className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-[#faf7f2] cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setPriorityFilter((prev) =>
                                        prev.includes(p)
                                          ? prev.filter((x) => x !== p)
                                          : [...prev, p]
                                      )
                                    }
                                    className="accent-[#1e1e24]"
                                  />
                                  <span>{p}</span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </th>
                      <th className="py-2.5 px-3">Products</th>
                      <th className="py-2.5 px-3">Qty</th>
                      <th className="py-2.5 px-3">Budget</th>
                      <th className="py-2.5 px-3">Due Date</th>
                      <th className="py-2.5 px-3">Notes</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f4efe8]">
                    {filteredItems.map(({ req, item }) => {
                      const dueMs = req.requiredBy
                        ? new Date(req.requiredBy).getTime() - Date.now()
                        : Infinity;
                      const isDueWithin24h =
                        dueMs <= 24 * 60 * 60 * 1000 &&
                        item.status !== 'Completed' &&
                        item.status !== 'Cancelled';
                      const rowTint = isDueWithin24h
                        ? 'bg-red-100/80 hover:bg-red-100'
                        : req.priority === 'Urgent'
                        ? 'bg-rose-50/70 hover:bg-rose-50'
                        : req.priority === 'High'
                        ? 'bg-amber-50/60 hover:bg-amber-50'
                        : 'hover:bg-[#faf7f2]/70';
                      return (
                      <tr key={item.id} className={rowTint}>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#262422]">{req.customerName}</span>
                            <span
                              className={`inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                PRIORITY_BADGE[req.priority]
                              }`}
                            >
                              {req.priority === 'Urgent' && <Flame className="w-2.5 h-2.5" />}
                              {req.priority === 'High' && <AlertTriangle className="w-2.5 h-2.5" />}
                              {req.priority === 'Normal' && <Minus className="w-2.5 h-2.5" />}
                              <span>{req.priority}</span>
                            </span>
                          </div>
                          {req.mobileNumber && (
                            <a
                              href={`tel:${req.mobileNumber}`}
                              className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 hover:underline mt-0.5"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{req.mobileNumber}</span>
                            </a>
                          )}
                          <div className="text-[10px] font-mono text-[#8e8e93]">{req.id}</div>
                          {req.linkedProjectName && (
                            <div className="text-[10px] font-bold text-emerald-800 mt-0.5">
                              {req.linkedProjectName}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[#57534e]">
                          <div className="flex items-start gap-2.5">
                            {item.brochureSource?.croppedImage && (
                              <img
                                src={item.brochureSource.croppedImage}
                                alt={item.productName}
                                className="w-10 h-10 rounded-xl object-cover border border-[#ece5db] shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-[#262422]">{item.productName}</div>
                              <div className="text-[11px] text-[#78716c]">
                                {[item.size, item.color, item.variety].filter(Boolean).join(' · ') || '—'}
                              </div>
                              {item.brochureSource && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    try {
                                      sessionStorage.setItem(
                                        'gn_brochure_jump',
                                        JSON.stringify({
                                          brochureId: item.brochureSource?.brochureId,
                                          pageNumber: item.brochureSource?.pageNumber,
                                        })
                                      );
                                    } catch {
                                      // ignore
                                    }
                                    setActiveTab('brochures');
                                  }}
                                  className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 hover:underline"
                                >
                                  <BookOpen className="w-3 h-3" />
                                  <span>
                                    {item.brochureSource.brochureTitle} · p.{item.brochureSource.pageNumber}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-bold text-[#262422]">{item.quantity}</td>
                        <td className="py-3 px-3 font-bold text-[#262422]">
                          <div>
                            {formatRupee(item.minBudget)}–{formatRupee(item.maxBudget)}
                          </div>
                          {req.paymentType && req.paymentType !== 'Unpaid' && (
                            <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {req.paymentType} · {req.paymentMode} · {formatRupee(req.paidAmount || 0)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`text-[11px] font-bold ${
                              isDueWithin24h ? 'text-red-700' : 'text-[#57534e]'
                            }`}
                          >
                            {req.requiredBy ? formatDateDisplay(req.requiredBy) : '—'}
                          </span>
                          {dueMs < 0 && (item.status === 'Pending' || item.status === 'Sourcing') && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-extrabold uppercase">
                              Overdue
                            </span>
                          )}
                          {req.followUpReminderDate && (
                            <div className="mt-1 flex items-center gap-1 text-[10px]">
                              <button
                                type="button"
                                onClick={() => setActiveSection('reminders')}
                                className={`inline-flex items-center gap-1 font-bold hover:underline ${
                                  new Date(req.followUpReminderDate).setHours(23, 59, 59, 999) < Date.now()
                                    ? 'text-rose-700'
                                    : 'text-amber-800'
                                }`}
                              >
                                <Bell className="w-3 h-3 shrink-0" />
                                <span>{formatDateDisplay(req.followUpReminderDate)}</span>
                              </button>
                              <div className="relative inline-flex group/rem">
                                <span
                                  className="text-[#78716c] hover:text-[#262422] cursor-help inline-flex items-center"
                                  title={`Follow-up reminder: ${formatDateDisplay(req.followUpReminderDate)}`}
                                >
                                  <Info className="w-3 h-3" />
                                </span>
                                <div className="pointer-events-none opacity-0 group-hover/rem:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-52 p-2 rounded-xl bg-[#1e1e24] text-white text-[10px] text-left shadow-lg z-30">
                                  <div className="font-bold text-[#fce5be]">Follow-up Reminder</div>
                                  <div>Date: {formatDateDisplay(req.followUpReminderDate)}</div>
                                  {req.notes && <div className="mt-1 text-stone-300">{req.notes}</div>}
                                </div>
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {req.notes ? (
                            <div className="relative inline-flex group/note">
                              <span
                                className="p-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 cursor-help inline-flex items-center justify-center"
                                title={req.notes}
                              >
                                <StickyNote className="w-3.5 h-3.5" />
                              </span>
                              <div className="pointer-events-none opacity-0 group-hover/note:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-52 p-2 rounded-xl bg-[#1e1e24] text-white text-[11px] text-left shadow-lg z-20">
                                {req.notes}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#a8a29e]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="relative inline-flex group/status">
                            <CustomSelect
                              value={item.status}
                              onChange={(val) =>
                                handleUpdateItem(req.id, item.id, {
                                  status: val as RequirementStatus,
                                })
                              }
                              header="Update Status"
                              options={[
                                { value: 'Pending', label: 'Pending' },
                                { value: 'Sourcing', label: 'Sourcing' },
                                { value: 'Arrived', label: 'Arrived' },
                                { value: 'Notified', label: 'Notified' },
                                { value: 'Completed', label: 'Completed' },
                                { value: 'Cancelled', label: 'Cancelled' },
                              ]}
                              className="w-32"
                            />
                            <div className="pointer-events-none opacity-0 group-hover/status:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-56 p-2.5 rounded-xl bg-[#1e1e24] text-white text-[10px] shadow-lg z-30 space-y-1">
                              <div className="font-bold text-[#fce5be] border-b border-white/15 pb-1">
                                Stage Activity Log
                              </div>
                              {(item.activityLog && item.activityLog.length > 0
                                ? item.activityLog
                                : [{ status: item.status, timestamp: req.createdAt }]
                              ).map((entry, idx) => (
                                <div key={idx} className="flex items-center justify-between gap-2">
                                  <span className="font-semibold">{entry.status}</span>
                                  <span className="text-stone-300 font-mono">
                                    {new Date(entry.timestamp).toLocaleString([], {
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right relative">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenActionMenuId((prev) =>
                                prev === item.id ? null : item.id
                              )
                            }
                            className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 inline-flex items-center justify-center"
                            title="Actions"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {openActionMenuId === item.id && (
                            <div className="absolute right-3 top-10 z-50 w-52 bg-white rounded-2xl border border-[#ece5db] shadow-xl p-2 space-y-0.5 text-left text-xs">
                              <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase text-[#78716c] border-b border-[#f0ece5] mb-1">
                                Request Actions
                              </div>
                              <a
                                href={`https://wa.me/91${req.mobileNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
                                  `Hello ${req.customerName}, update on your Grow Naturals request (${req.id}):\nProduct: ${item.productName} (${[item.size, item.color, item.variety].filter(Boolean).join(', ') || 'Standard'})\nQty: ${item.quantity}\nCurrent Status: ${item.status}\nThank you!`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => {
                                  handleUpdateItem(req.id, item.id, {
                                    notificationDate: new Date().toISOString().slice(0, 10),
                                    ...(item.status === 'Arrived' ? { status: 'Notified' } : {}),
                                  });
                                  setOpenActionMenuId(null);
                                }}
                                className="flex items-center gap-2 px-3 py-2 hover:bg-emerald-50 text-emerald-700 font-semibold"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Notify</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => {
                                  setHistoryCustomerMobile(req.mobileNumber);
                                  setOpenActionMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-stone-50 text-stone-700 font-semibold"
                              >
                                <History className="w-3.5 h-3.5" />
                                <span>Customer History</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  exportRequirementPdf(req);
                                  setOpenActionMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-stone-50 text-stone-700 font-semibold"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Download PDF</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleEditRequirement(req);
                                  setOpenActionMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-stone-50 text-stone-700 font-semibold"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleUpdateItem(req.id, item.id, { status: 'Completed' });
                                  setOpenActionMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-amber-50 text-amber-700 font-semibold"
                              >
                                <Archive className="w-3.5 h-3.5" />
                                <span>Archive</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleDeleteItem(req.id, item.id);
                                  setOpenActionMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-rose-50 text-rose-600 font-semibold"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                      );
                    })}
                    {filteredItems.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#8e8e93]">
                          No matching customer requirements found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              )}
            </div>
          )}

          {/* 3B. KANBAN BOARD */}
          {activeSection === 'kanban' && (
            <RequirementsKanbanBoard
              requirements={requirements}
              onUpdateStatus={(reqId, itemId, newStatus) =>
                handleUpdateItem(reqId, itemId, { status: newStatus })
              }
            />
          )}

          {/* 4. PURCHASE PENDING LIST */}
          {activeSection === 'purchase-pending' && (
            <div className={SECTION_CARD}>
              <div>
                <h2 className="text-base font-extrabold text-[#1e1e24]">
                  Purchase Pending List (Compatible Grouping)
                </h2>
                <p className="text-xs text-[#6b655e]">
                  Combines only compatible sizes, colors, and varieties while keeping individual customer budgets &amp; requests linked.
                </p>
              </div>

              <div className="space-y-3">
                {purchasePendingGroups.map((grp) => (
                  <div
                    key={grp.key}
                    className={`${SUB_CARD} space-y-3`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-[#262422]">
                          {grp.productName}
                        </div>
                        <div className="text-xs text-[#57534e]">
                          {[grp.size, grp.color, grp.variety].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold">
                          {grp.entries.length} customer{grp.entries.length > 1 ? 's' : ''}
                        </span>
                        <span className="px-2.5 py-1 rounded-xl bg-[#1e1e24] text-white text-xs font-bold">
                          Total Qty: {grp.totalQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            grp.entries.forEach(({ req, item }) =>
                              handleUpdateItem(req.id, item.id, { status: 'Sourcing' })
                            );
                          }}
                          className="px-3 py-1 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                        >
                          Mark Sourcing
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {grp.entries.map(({ req, item }) => (
                        <div
                          key={item.id}
                          className="bg-white px-3 py-2 rounded-xl border border-[#ece5db] flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-bold text-[#262422]">{req.customerName}</span>{' '}
                            <span className="text-[10px] text-[#8e8e93]">({req.id})</span>
                            <div className="text-[11px] text-[#78716c]">
                              Qty: {item.quantity} · Budget: {formatRupee(item.minBudget)}–
                              {formatRupee(item.maxBudget)}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              STATUS_BADGE[item.status]
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {purchasePendingGroups.length === 0 && (
                  <div className="py-8 text-center text-xs text-[#8e8e93]">
                    No pending purchase items.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. SUPPLIER SOURCING */}
          {activeSection === 'sourcing' && (
            <div className={SECTION_CARD}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#1e1e24]">Supplier Sourcing</h2>
                <button
                  type="button"
                  onClick={() => setShowQuickAddSupplier((prev) => !prev)}
                  className={`${DARK_CTA_PILL} flex items-center gap-1 self-start sm:self-auto`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showQuickAddSupplier ? 'Close' : 'Add New Supplier'}</span>
                </button>
              </div>

              {showQuickAddSupplier && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!supName.trim()) return;
                    const newSup: Supplier = {
                      id: `SUP-${String(suppliers.length + 1).padStart(3, '0')}`,
                      name: supName.trim(),
                      contactPerson: supContact.trim() || '—',
                      phone: supPhone.trim(),
                      city: supCity.trim() || '—',
                      specializations: supSpecs
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    };
                    setSuppliers((prev) => [newSup, ...prev]);
                    setSupName('');
                    setSupContact('');
                    setSupPhone('');
                    setSupCity('');
                    setSupSpecs('');
                    setShowQuickAddSupplier(false);
                  }}
                  className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs"
                >
                  <input
                    type="text"
                    required
                    placeholder="Supplier Name *"
                    value={supName}
                    onChange={(e) => setSupName(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Contact Person"
                    value={supContact}
                    onChange={(e) => setSupContact(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                  />
                  <input
                    type="tel"
                    placeholder="Phone / WhatsApp"
                    value={supPhone}
                    onChange={(e) => setSupPhone(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                  />
                  <input
                    type="text"
                    placeholder="City"
                    value={supCity}
                    onChange={(e) => setSupCity(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Specializations (comma separated)"
                    value={supSpecs}
                    onChange={(e) => setSupSpecs(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                  >
                    Save Supplier
                  </button>
                </form>
              )}
              <div className="space-y-3">
                {flatItems
                  .filter((x) => x.item.status === 'Sourcing')
                  .map(({ req, item }) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#262422]">
                          {item.productName} ({item.quantity} qty) — {req.customerName}
                        </div>
                        <div className="text-[#78716c]">
                          {[item.size, item.color, item.variety].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={item.supplierName || ''}
                          onChange={(e) =>
                            handleUpdateItem(req.id, item.id, { supplierName: e.target.value })
                          }
                          className="px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-white outline-none"
                        >
                          <option value="">Select Supplier...</option>
                          {suppliers.map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name} ({s.city})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Or type supplier"
                          value={item.supplierName || ''}
                          onChange={(e) =>
                            handleUpdateItem(req.id, item.id, { supplierName: e.target.value })
                          }
                          className="px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                        <input
                          type="number"
                          placeholder="Quoted ₹"
                          value={item.quotedPrice || ''}
                          onChange={(e) =>
                            handleUpdateItem(req.id, item.id, {
                              quotedPrice: Number(e.target.value),
                            })
                          }
                          className="w-24 px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                        <input
                          type="date"
                          value={item.expectedArrivalDate || ''}
                          onChange={(e) =>
                            handleUpdateItem(req.id, item.id, {
                              expectedArrivalDate: e.target.value,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateItem(req.id, item.id, { status: 'Arrived' })
                          }
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                        >
                          Mark Arrived
                        </button>
                      </div>
                    </div>
                  ))}
                {flatItems.filter((x) => x.item.status === 'Sourcing').length === 0 && (
                  <div className="py-8 text-center text-xs text-[#8e8e93]">
                    No items currently in Supplier Sourcing.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5B. SUPPLIER DATABASE */}
          {activeSection === 'suppliers' && (
            <div className={`${SECTION_CARD} space-y-5`}>
              <div>
                <h2 className="text-base font-bold text-[#262422]">Supplier Database</h2>
                <p className="text-[11px] text-[#78716c]">
                  Store supplier contact details, specializations &amp; order history for quick sourcing
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!supName.trim()) return;
                  const specsArray = supSpecs
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (editingSupplierId) {
                    setSuppliers((prev) =>
                      prev.map((s) =>
                        s.id === editingSupplierId
                          ? {
                              ...s,
                              name: supName.trim(),
                              contactPerson: supContact.trim() || '—',
                              phone: supPhone.trim(),
                              city: supCity.trim() || '—',
                              specializations: specsArray,
                              notes: supNotes.trim() || undefined,
                            }
                          : s
                      )
                    );
                    setEditingSupplierId(null);
                  } else {
                    const newSup: Supplier = {
                      id: `SUP-${String(suppliers.length + 1).padStart(3, '0')}`,
                      name: supName.trim(),
                      contactPerson: supContact.trim() || '—',
                      phone: supPhone.trim(),
                      city: supCity.trim() || '—',
                      specializations: specsArray,
                      notes: supNotes.trim() || undefined,
                    };
                    setSuppliers((prev) => [newSup, ...prev]);
                  }
                  setSupName('');
                  setSupContact('');
                  setSupPhone('');
                  setSupCity('');
                  setSupSpecs('');
                  setSupNotes('');
                }}
                className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Supplier Name *"
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Contact Person"
                  value={supContact}
                  onChange={(e) => setSupContact(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <input
                  type="tel"
                  placeholder="Phone / WhatsApp"
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <input
                  type="text"
                  placeholder="City"
                  value={supCity}
                  onChange={(e) => setSupCity(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Specializations (comma separated)"
                  value={supSpecs}
                  onChange={(e) => setSupSpecs(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1e1e24] hover:bg-black text-white font-bold"
                >
                  + Add Supplier
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {suppliers.map((sup) => (
                  <div
                    key={sup.id}
                    className={`${SUB_CARD} flex flex-col justify-between gap-2 text-xs`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-bold text-sm text-[#262422]">{sup.name}</div>
                        <div className="text-[#78716c]">
                          {sup.contactPerson} · {sup.city} · {sup.phone}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSupplierId(sup.id);
                            setSupName(sup.name);
                            setSupContact(sup.contactPerson === '—' ? '' : sup.contactPerson);
                            setSupPhone(sup.phone);
                            setSupCity(sup.city === '—' ? '' : sup.city);
                            setSupSpecs(sup.specializations.join(', '));
                            setSupNotes(sup.notes || '');
                          }}
                          className={EDIT_CIRCLE_BTN}
                          title="Edit Supplier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSuppliers((prev) => prev.filter((s) => s.id !== sup.id))
                          }
                          className={DELETE_CIRCLE_BTN}
                          title="Delete Supplier"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sup.specializations.map((sp) => (
                        <span
                          key={sp}
                          className="px-2 py-0.5 rounded-full bg-white border border-[#ece5db] text-[10px] font-semibold text-[#57534e]"
                        >
                          {sp}
                        </span>
                      ))}
                    </div>
                    {sup.notes && <div className="text-[11px] text-[#78716c]">{sup.notes}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5C. MATERIAL INVENTORY */}
          {activeSection === 'inventory' && (
            <div className={`${SECTION_CARD} space-y-5`}>
              <div>
                <h2 className="text-base font-bold text-[#262422]">Material Inventory Tracker</h2>
                <p className="text-[11px] text-[#78716c]">
                  Link project materials to stock levels; quantities auto-deduct when requirements reach Completed status.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!invName.trim()) return;
                  const maxInvNum = inventory.reduce((max, item) => {
                    const m = item.id.match(/^INV-(\d+)$/);
                    return m ? Math.max(max, parseInt(m[1], 10)) : max;
                  }, 0);
                  let candidateNum = maxInvNum + 1;
                  while (
                    inventory.some(
                      (item) => item.id === `INV-${String(candidateNum).padStart(3, '0')}`
                    )
                  ) {
                    candidateNum += 1;
                  }
                  const newInv: InventoryItem = {
                    id: `INV-${String(candidateNum).padStart(3, '0')}`,
                    name: invName.trim(),
                    category: invCategory.trim() || 'General',
                    stockQty: Math.max(0, Number(invQty) || 0),
                    unit: invUnit.trim() || 'pcs',
                    minThreshold: 3,
                  };
                  setInventory((prev) => [newInv, ...prev]);
                  setInvName('');
                  setInvCategory('');
                  setInvQty(0);
                }}
                className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Material / Product Name *"
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder="Category"
                  value={invCategory}
                  onChange={(e) => setInvCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Stock Qty"
                  value={invQty || ''}
                  onChange={(e) => setInvQty(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1e1e24] hover:bg-black text-white font-bold"
                >
                  + Add Material
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {inventory.map((inv) => {
                  const isLow = inv.stockQty <= inv.minThreshold;
                  return (
                    <div
                      key={inv.id}
                      className={`p-4 rounded-[20px] border flex items-center justify-between text-xs shadow-2xs transition-colors ${
                        isLow
                          ? 'bg-[#fdecef] border-[#f6cad3]'
                          : 'bg-[#fdfbf8] hover:bg-white border-[#ebe4d8]'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-sm text-[#262422] flex items-center gap-2">
                          <span>{inv.name}</span>
                          {isLow && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold uppercase">
                              Low Stock
                            </span>
                          )}
                        </div>
                        <div className="text-[#78716c]">
                          {inv.category} · {inv.id}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setInventory((prev) =>
                              prev.map((x) =>
                                x.id === inv.id
                                  ? { ...x, stockQty: Math.max(0, x.stockQty - 1) }
                                  : x
                              )
                            )
                          }
                          className="w-7 h-7 rounded-lg bg-white border border-[#ece5db] font-bold hover:bg-stone-100"
                        >
                          -
                        </button>
                        <span className="font-extrabold text-sm text-[#262422] min-w-[48px] text-center">
                          {inv.stockQty} {inv.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setInventory((prev) =>
                              prev.map((x) =>
                                x.id === inv.id ? { ...x, stockQty: x.stockQty + 1 } : x
                              )
                            )
                          }
                          className="w-7 h-7 rounded-lg bg-white border border-[#ece5db] font-bold hover:bg-stone-100"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. NEW ARRIVALS & MATCHING */}
          {activeSection === 'arrivals' && (
            <div className={SECTION_CARD}>
              <div>
                <h2 className="text-base font-bold text-[#262422]">
                  New Arrivals &amp; Automated Customer Matching
                </h2>
                <p className="text-[11px] text-[#78716c]">
                  Log newly arrived stock to automatically detect &amp; alert matching pending customer requirements
                </p>
              </div>

              {/* Log New Stock Arrival */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newStockProduct.trim()) return;
                  const pLower = newStockProduct.trim().toLowerCase();
                  const sLower = newStockSize.trim().toLowerCase();
                  const cLower = newStockColor.trim().toLowerCase();

                  const matches = flatItems.filter(({ item }) => {
                    if (item.status !== 'Pending' && item.status !== 'Sourcing') return false;
                    const nameMatch = item.productName.toLowerCase().includes(pLower);
                    const sizeMatch = !sLower || item.size.toLowerCase().includes(sLower);
                    const colorMatch = !cLower || item.color.toLowerCase().includes(cLower);
                    return nameMatch && sizeMatch && colorMatch;
                  });
                  setStockAlertMatches(matches);
                }}
                className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Arrived Product *"
                  value={newStockProduct}
                  onChange={(e) => setNewStockProduct(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Size (optional)"
                  value={newStockSize}
                  onChange={(e) => setNewStockSize(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <input
                  type="text"
                  placeholder="Color (optional)"
                  value={newStockColor}
                  onChange={(e) => setNewStockColor(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Qty"
                  value={newStockQty}
                  onChange={(e) => setNewStockQty(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white outline-none"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Check Matches
                </button>
              </form>

              {stockAlertMatches.length > 0 && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs">
                  <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <Bell className="w-4 h-4 text-emerald-700" />
                    <span>
                      Automated Match Alert: {stockAlertMatches.length} pending customer request(s) match!
                    </span>
                  </div>
                  {stockAlertMatches.map(({ req, item }) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-emerald-100"
                    >
                      <span>
                        <strong>{req.customerName}</strong> ({req.id}) — {item.productName} ({item.quantity} qty)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          handleUpdateItem(req.id, item.id, {
                            status: 'Arrived',
                            stockAvailableQty: newStockQty,
                          });
                          setStockAlertMatches((prev) =>
                            prev.filter((m) => m.item.id !== item.id)
                          );
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px]"
                      >
                        Mark Arrived
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="space-y-3">
                {flatItems
                  .filter((x) => x.item.status === 'Arrived' || x.item.status === 'Notified')
                  .map(({ req, item }) => (
                    <div
                      key={item.id}
                      className={`${SUB_CARD} flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs`}
                    >
                      <div>
                        <div className="font-bold text-[#262422]">
                          {req.customerName} ({req.mobileNumber}) — {item.productName}
                        </div>
                        <div className="text-[#78716c]">
                          {[item.size, item.color, item.variety].filter(Boolean).join(' · ')} · Qty:{' '}
                          {item.quantity}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://wa.me/91${req.mobileNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
                            `Hello ${req.customerName}, your requested ${item.productName} (${item.size}) has arrived at Grow Naturals!`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() =>
                            handleUpdateItem(req.id, item.id, {
                              status: 'Notified',
                              notificationDate: new Date().toISOString().slice(0, 10),
                            })
                          }
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateItem(req.id, item.id, { status: 'Completed' })
                          }
                          className="px-3 py-1.5 rounded-xl bg-[#1e1e24] hover:bg-black text-white font-bold"
                        >
                          Mark Completed
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 7. FOLLOW-UP REMINDERS */}
          {activeSection === 'reminders' && (
            <div className={SECTION_CARD}>
              <div>
                <h2 className="text-base font-extrabold text-[#1e1e24]">Follow-up Reminders</h2>
                <p className="text-xs text-[#6b655e]">
                  Edit follow-up reminder or required-by dates directly; changes save automatically.
                </p>
              </div>
              <div className="space-y-2.5">
                {requirements.map((req) => (
                  <div
                    key={req.id}
                    className={`${SUB_CARD} flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs`}
                  >
                    <div>
                      <div className="font-bold text-[#262422]">
                        {req.customerName} ({req.id})
                      </div>
                      <div className="text-[#78716c]">
                        {req.items.map((i) => i.productName).join(', ')}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="space-y-0.5">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase block">
                          Follow-up Date
                        </label>
                        <input
                          type="date"
                          value={req.followUpReminderDate || ''}
                          onChange={(e) =>
                            setRequirements((prev) =>
                              prev.map((r) =>
                                r.id === req.id
                                  ? { ...r, followUpReminderDate: e.target.value || undefined }
                                  : r
                              )
                            )
                          }
                          className="px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-white outline-none text-xs font-medium"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <label className="text-[10px] font-bold text-[#78716c] uppercase block">
                          Required By
                        </label>
                        <input
                          type="date"
                          value={req.requiredBy || ''}
                          onChange={(e) =>
                            setRequirements((prev) =>
                              prev.map((r) =>
                                r.id === req.id ? { ...r, requiredBy: e.target.value } : r
                              )
                            )
                          }
                          className="px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-white outline-none text-xs font-medium"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. PURCHASE HISTORY */}
          {activeSection === 'purchase-history' && (
            <div className={SECTION_CARD}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#262422]">Purchase History</h2>
                  <p className="text-[11px] text-[#78716c]">
                    Successfully completed purchases &amp; archival records for future reference
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-3 py-1 rounded-xl bg-emerald-100 text-emerald-900 font-bold">
                    {counts.Completed} Completed
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-stone-100 text-stone-800 font-bold">
                    {flatItems
                      .filter((x) => x.item.status === 'Completed')
                      .reduce((sum, x) => sum + x.item.quantity, 0)}{' '}
                    Units
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#f0ece5] text-[10px] font-bold text-[#78716c] uppercase">
                      <th className="py-2.5 px-3">Customer / Req ID</th>
                      <th className="py-2.5 px-3">Product &amp; Specs</th>
                      <th className="py-2.5 px-3">Qty</th>
                      <th className="py-2.5 px-3">Supplier</th>
                      <th className="py-2.5 px-3">Quoted Price</th>
                      <th className="py-2.5 px-3 text-right">Archive Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f4efe8]">
                    {flatItems
                      .filter((x) => x.item.status === 'Completed')
                      .map(({ req, item }) => (
                        <tr key={item.id} className="hover:bg-[#faf7f2]/70">
                          <td className="py-3 px-3">
                            <div className="font-bold text-[#262422]">{req.customerName}</div>
                            <div className="text-[10px] font-mono text-[#8e8e93]">{req.id}</div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-[#262422]">{item.productName}</div>
                            <div className="text-[11px] text-[#78716c]">
                              {[item.size, item.color, item.variety].filter(Boolean).join(' · ') || '—'}
                            </div>
                          </td>
                          <td className="py-3 px-3 font-bold text-[#262422]">{item.quantity}</td>
                          <td className="py-3 px-3 text-[#57534e]">
                            {item.supplierName || '—'}
                          </td>
                          <td className="py-3 px-3 font-bold text-[#262422]">
                            {item.quotedPrice ? formatRupee(item.quotedPrice) : '—'}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => setHistoryCustomerMobile(req.mobileNumber)}
                              className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-bold"
                            >
                              Customer History
                            </button>
                          </td>
                        </tr>
                      ))}
                    {flatItems.filter((x) => x.item.status === 'Completed').length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#8e8e93]">
                          No completed purchases in archive yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 9. COMPLETED HISTORY */}
          {activeSection === 'history' && (
            <div className={SECTION_CARD}>
              <h2 className="text-base font-extrabold text-[#1e1e24]">Completed &amp; Cancelled History</h2>
              <div className="space-y-2">
                {flatItems
                  .filter((x) => x.item.status === 'Completed' || x.item.status === 'Cancelled')
                  .map(({ req, item }) => (
                    <div
                      key={item.id}
                      className={`${SUB_CARD} flex items-center justify-between text-xs`}
                    >
                      <div>
                        <div className="font-bold text-[#262422]">
                          {req.customerName} — {item.productName} ({item.quantity} qty)
                        </div>
                        <div className="text-[#78716c]">{req.id}</div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          STATUS_BADGE[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                {flatItems.filter(
                  (x) => x.item.status === 'Completed' || x.item.status === 'Cancelled'
                ).length === 0 && (
                  <div className="py-8 text-center text-xs text-[#8e8e93]">
                    No completed or cancelled items yet.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Customer History Modal */}
      {historyCustomerMobile && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-[26px] border border-[#ebe4d8] max-w-lg w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-3">
              <h3 className="text-sm font-bold text-[#262422]">
                Customer History ({historyCustomerMobile})
              </h3>
              <button
                type="button"
                onClick={() => setHistoryCustomerMobile(null)}
                className="p-1 rounded-lg hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
              {customerHistoryList.map((r) => (
                <div key={r.id} className="p-3 rounded-2xl bg-[#faf7f2] border border-[#ece5db]">
                  <div className="font-bold text-[#262422]">
                    {r.id} · {r.customerName}
                  </div>
                  <div className="text-[#78716c] mt-1">
                    {r.items.map((i) => `${i.productName} (${i.quantity} qty - ${i.status})`).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
