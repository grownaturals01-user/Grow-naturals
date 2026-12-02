import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  Gem,
  Bell,
  Plus,
  ArrowRightLeft,
  Coins,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronDown,
  Menu,
  X,
  Lock,
  Unlock,
  Sparkles,
  HelpCircle,
  Search,
  Tag,
  Landmark,
  Receipt,
  CreditCard,
  Smartphone,
  Apple,
  Monitor,
  Download,
  LayoutDashboard,
  Wallet,
  Building2,
  CalendarDays,
  FileBarChart2,
  Settings as SettingsIcon,
  Layers,
  ChevronRight,
  Shield,
  CircleDollarSign,
  Percent,
  Users,
  ClipboardList,
  Images,
  FileSpreadsheet,
  PackageCheck,
  Archive,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatRupee } from '../utils/formatters';
import { DailyReconciliationModal } from './CashManagement/DailyReconciliationModal';

interface NavbarSearchProps {
  isMobile?: boolean;
  onCloseMobile?: () => void;
}

const NavbarSearch: React.FC<NavbarSearchProps> = ({ isMobile, onCloseMobile }) => {
  const {
    accounts,
    transactions,
    categories,
    setActiveTab,
    setGlobalSearchQuery,
    setSelectedAccountIdForView,
  } = useFinance();

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim().toLowerCase();

  // Accounts matching name, bankName or type
  const matchedAccounts = useMemo(() => {
    if (!trimmed) return [];
    return accounts
      .filter(
        (a) =>
          a.name.toLowerCase().includes(trimmed) ||
          a.bankName.toLowerCase().includes(trimmed) ||
          a.accountType.toLowerCase().includes(trimmed)
      )
      .slice(0, 4);
  }, [accounts, trimmed]);

  // Categories matching category name or subcategories
  const matchedCategories = useMemo(() => {
    if (!trimmed) return [];
    return categories
      .filter(
        (c) =>
          c.name.toLowerCase().includes(trimmed) ||
          c.subcategories.some((sub) => sub.toLowerCase().includes(trimmed))
      )
      .slice(0, 4);
  }, [categories, trimmed]);

  // Transactions matching description, paidTo, category, subcategory, paymentMethod
  const matchedTransactions = useMemo(() => {
    if (!trimmed) return [];
    return transactions
      .filter(
        (t) =>
          (t.description && t.description.toLowerCase().includes(trimmed)) ||
          (t.paidTo && t.paidTo.toLowerCase().includes(trimmed)) ||
          (t.category && t.category.toLowerCase().includes(trimmed)) ||
          (t.subcategory && t.subcategory.toLowerCase().includes(trimmed)) ||
          (t.paymentMethod && t.paymentMethod.toLowerCase().includes(trimmed)) ||
          (t.referenceNumber && t.referenceNumber.toLowerCase().includes(trimmed))
      )
      .slice(0, 5);
  }, [transactions, trimmed]);

  const hasResults =
    matchedAccounts.length > 0 ||
    matchedCategories.length > 0 ||
    matchedTransactions.length > 0;

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSelectAccount = (accId: string) => {
    setSelectedAccountIdForView(accId);
    setActiveTab('bank-accounts');
    setIsOpen(false);
    setQuery('');
    if (onCloseMobile) onCloseMobile();
  };

  const handleSelectCategory = (catName: string) => {
    setGlobalSearchQuery(catName);
    setActiveTab('transactions');
    setIsOpen(false);
    setQuery('');
    if (onCloseMobile) onCloseMobile();
  };

  const handleSelectTransaction = (txSearch: string) => {
    setGlobalSearchQuery(txSearch);
    setActiveTab('transactions');
    setIsOpen(false);
    setQuery('');
    if (onCloseMobile) onCloseMobile();
  };

  const handleSearchAll = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!trimmed) return;
    setGlobalSearchQuery(query.trim());
    setActiveTab('transactions');
    setIsOpen(false);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <div
      ref={searchContainerRef}
      className={`relative ${isMobile ? 'w-full' : 'w-full max-w-xs xl:max-w-md'}`}
    >
      <form onSubmit={handleSearchAll} className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-[#78716c] absolute left-3 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            if (trimmed) setIsOpen(true);
          }}
          placeholder="Search transactions, accounts..."
          className="w-full pl-8.5 pr-8 py-1.5 bg-[#faf7f2] hover:bg-white focus:bg-white text-xs font-medium text-[#1e1e24] placeholder:text-[#a8a29e] rounded-full border border-[#ebe4d8] focus:border-[#111115] focus:outline-none transition-all shadow-2xs"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
            }}
            className="absolute right-2.5 p-0.5 text-[#78716c] hover:text-[#262422] rounded-md"
            title="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {/* Live Dropdown Results */}
      {isOpen && trimmed && (
        <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-[#ece5db] p-3 z-50 max-h-[75vh] overflow-y-auto space-y-3.5">
          {/* Header Action: View all in Transactions */}
          <div className="flex items-center justify-between pb-2 border-b border-[#ece5db] text-xs">
            <span className="text-[#78716c] font-medium">
              Search results for <strong className="text-[#262422]">"{query}"</strong>
            </span>
            <button
              type="button"
              onClick={() => handleSearchAll()}
              className="text-[11px] font-bold text-amber-900 hover:text-amber-950 hover:underline flex items-center gap-1"
            >
              Filter in Ledger →
            </button>
          </div>

          {!hasResults && (
            <div className="py-4 text-center text-xs text-[#78716c]">
              No accounts or transactions found matching "{query}".
              <button
                type="button"
                onClick={() => handleSearchAll()}
                className="block mx-auto mt-2 text-xs font-bold text-[#1e1e24] underline"
              >
                Search all in Transactions Ledger
              </button>
            </div>
          )}

          {/* Accounts Section */}
          {matchedAccounts.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] block">
                Accounts ({matchedAccounts.length})
              </span>
              <div className="space-y-1">
                {matchedAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    onClick={() => handleSelectAccount(acc.id)}
                    className="p-2 hover:bg-[#faf7f2] rounded-xl cursor-pointer flex items-center justify-between transition-colors border border-transparent hover:border-[#ece5db]"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-[#eef5fc] border border-[#d0e2f4] text-[#1d4d7a] flex items-center justify-center shrink-0">
                        <Landmark className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[#262422]">{acc.name}</div>
                        <div className="text-[10px] text-[#78716c]">
                          {acc.bankName} · {acc.accountType}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-emerald-800">
                        {formatRupee(acc.currentBalance)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Categories Section */}
          {matchedCategories.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] block">
                Categories ({matchedCategories.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {matchedCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.name)}
                    className="px-2.5 py-1 bg-[#fbf3e1] hover:bg-[#f9edd3] text-[#5e481b] text-xs font-bold rounded-full transition-colors flex items-center gap-1.5 border border-[#f0e0be]"
                  >
                    <Tag className="w-3 h-3 text-amber-700" />
                    <span>{cat.name}</span>
                    <span className="text-[10px] text-[#70523b] font-normal">
                      ({cat.subcategories.length} subs)
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Transactions Section */}
          {matchedTransactions.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] block">
                Matching Transactions ({matchedTransactions.length})
              </span>
              <div className="space-y-1">
                {matchedTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    onClick={() =>
                      handleSelectTransaction(tx.description || tx.paidTo || tx.category)
                    }
                    className="p-2 hover:bg-[#faf7f2] rounded-xl cursor-pointer flex items-center justify-between transition-colors border border-transparent hover:border-[#ece5db]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${
                          tx.type === 'income'
                            ? 'bg-[#e9f7ee] border-[#c3e6cf] text-[#1d5235]'
                            : tx.type === 'transfer'
                            ? 'bg-[#eef5fc] border-[#d0e2f4] text-[#1d4d7a]'
                            : 'bg-[#fdecef] border-[#f6cad3] text-[#9b2c43]'
                        }`}
                      >
                        {tx.type === 'income' ? (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        ) : tx.type === 'transfer' ? (
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#262422] truncate">
                          {tx.description || tx.paidTo || tx.category}
                        </div>
                        <div className="text-[10px] text-[#78716c] truncate">
                          {tx.date} · {tx.category}{' '}
                          {tx.subcategory ? `· ${tx.subcategory}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 pl-2">
                      <span
                        className={`text-xs font-bold ${
                          tx.type === 'income'
                            ? 'text-emerald-700'
                            : tx.type === 'transfer'
                            ? 'text-blue-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'} {formatRupee(tx.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Footer Shortcut */}
          <div className="pt-2 border-t border-[#ece5db]">
            <button
              type="button"
              onClick={() => handleSearchAll()}
              className="w-full py-2 px-3 bg-[#111115] text-white hover:bg-black text-xs font-bold rounded-full transition-colors text-center"
            >
              Open Full Transactions Ledger for "{query}"
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const Navbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    recurringPayments,
    setIsAddTxModalOpen,
    setAddTxInitialType,
    setIsTransferModalOpen,
    setIsLoanPaymentModalOpen,
    setSelectedLoanForPayment,
    setIsQuickExpenseModalOpen,
    setIsCreditCardModalOpen,
    isPrivateVaultUnlocked,
    autoLockCountdown,
    setIsPrivatePinModalOpen,
    openFixedQuery,
    appDeviceMode,
    setAppDeviceMode,
    setIsInstallModalOpen,
    exportAllDataExcel,
  } = useFinance();

  const [isReconcileModalOpen, setIsReconcileModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showQuickActionsMenu, setShowQuickActionsMenu] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [openNavDropdown, setOpenNavDropdown] = useState<string | null>(null);
  const [showDeviceDropdown, setShowDeviceDropdown] = useState(false);
  const [showToolsDropdown, setShowToolsDropdown] = useState(false);
  const [exportToast, setExportToast] = useState<string | null>(null);

  const handleExportAllData = () => {
    const res = exportAllDataExcel();
    const msg = `Exported ${res.attendanceCount} attendance, ${res.expenseCount} expenses & ${res.inventoryCount} inventory items`;
    setExportToast(msg);
    setShowToolsDropdown(false);
    setIsSidebarOpen(false);
    setTimeout(() => setExportToast(null), 5000);
  };

  const pendingRecurringCount = recurringPayments.filter(
    (r) => r.status === 'upcoming' || r.status === 'overdue'
  ).length;

  // Categorized Navigation Groups with Dropdowns for clear view
  const categorizedNav = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      type: 'link' as const,
    },
    {
      id: 'labour-attendance',
      label: 'Labour Attendance',
      icon: Users,
      type: 'link' as const,
    },
    {
      id: 'customer-requirements',
      label: 'Customer Requests',
      icon: ClipboardList,
      type: 'link' as const,
    },
    {
      id: 'purchase_products',
      label: 'Purchase & Products',
      icon: PackageCheck,
      type: 'dropdown' as const,
      items: [
        {
          id: 'purchase-invoices',
          label: 'Purchase Invoices',
          description: 'Upload PDF, image or Excel & AI extract',
          icon: FileSpreadsheet,
          color: 'bg-amber-50 text-amber-800',
        },
        {
          id: 'uploaded-invoices',
          label: 'Stored Invoices',
          description: 'Fetch stored bills & convert to brochure',
          icon: Archive,
          color: 'bg-sky-50 text-sky-800',
        },
        {
          id: 'product-master',
          label: 'Product Master',
          description: 'Retail/wholesale prices, variants & stock',
          icon: PackageCheck,
          color: 'bg-emerald-50 text-emerald-800',
        },
        {
          id: 'price-history',
          label: 'Price & Batch History',
          description: 'Historical supplier rates & landed costs',
          icon: TrendingUp,
          color: 'bg-sky-50 text-sky-800',
        },
        {
          id: 'product-gallery',
          label: 'Product Gallery',
          description: 'Add images later & customer catalogues',
          icon: Images,
          color: 'bg-purple-50 text-purple-800',
        },
      ],
    },
    {
      id: 'borrowings',
      label: 'Borrowings',
      icon: Coins,
      type: 'link' as const,
    },
    {
      id: 'daily_ops',
      label: 'Transactions & Cash',
      icon: Receipt,
      type: 'dropdown' as const,
      items: [
        {
          id: 'transactions',
          label: 'Daily Ledger',
          description: 'All financial inflows & outflows',
          icon: Receipt,
          color: 'bg-emerald-50 text-emerald-700',
        },
        {
          id: 'cash-management',
          label: 'Cash In Hand & Audit',
          description: 'Drawer reconciliation & audit',
          icon: Wallet,
          color: 'bg-blue-50 text-blue-700',
        },
      ],
    },
    {
      id: 'cash_flow',
      label: 'Income & Expenses',
      icon: CircleDollarSign,
      type: 'dropdown' as const,
      items: [
        {
          id: 'income',
          label: 'Income Streams',
          description: 'Salary, business revenue, rentals',
          icon: ArrowUpRight,
          color: 'bg-emerald-50 text-emerald-700',
        },
        {
          id: 'expenses',
          label: 'Expense Categories',
          description: 'Budgets, limits & categorized spend',
          icon: ArrowDownLeft,
          color: 'bg-rose-50 text-rose-700',
        },
        {
          id: 'recurring',
          label: 'Recurring & Subscriptions',
          description: 'Auto-repeat bills & utilities',
          icon: CalendarDays,
          color: 'bg-purple-50 text-purple-700',
        },
      ],
    },
    {
      id: 'banking_debt',
      label: 'Accounts & Loans',
      icon: Building2,
      type: 'dropdown' as const,
      items: [
        {
          id: 'bank-accounts',
          label: 'Bank Accounts & Cards',
          description: 'Savings, current accounts, credit cards',
          icon: Landmark,
          color: 'bg-sky-50 text-sky-700',
        },
        {
          id: 'loans',
          label: 'Borrowings & Loans',
          description: 'Private loans, lenders, interest & pledged gold',
          icon: Coins,
          color: 'bg-amber-50 text-amber-700',
        },
        {
          id: 'reminders',
          label: 'Reminders & EMIs',
          description: 'Upcoming scheduled dues & alerts',
          icon: Bell,
          badge: pendingRecurringCount > 0 ? pendingRecurringCount : null,
          color: 'bg-rose-50 text-rose-700',
        },
      ],
    },
    {
      id: 'security_reports',
      label: 'Vault & Analytics',
      icon: Shield,
      type: 'dropdown' as const,
      items: [
        {
          id: 'private-vault',
          label: isPrivateVaultUnlocked ? '🔓 Private Vault (Unlocked)' : '🔒 Private Vault',
          description: 'PIN protected confidential records',
          icon: isPrivateVaultUnlocked ? Unlock : Lock,
          color: isPrivateVaultUnlocked ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-700',
        },
        {
          id: 'reports',
          label: 'Reports & Analytics',
          description: 'Cash flow trends & variance summaries',
          icon: FileBarChart2,
          color: 'bg-indigo-50 text-indigo-700',
        },
        {
          id: 'gst-report',
          label: 'GST Calculation & Reports',
          description: 'GSTR-1, GSTR-3B, ITC, PDF & Excel exports',
          icon: Percent,
          badge: 'PDF / Excel',
          color: 'bg-emerald-50 text-emerald-800',
        },
        {
          id: 'fixed-queries',
          label: 'Fixed Financial Queries',
          description: '8 fixed diagnostic questions & breakdowns',
          icon: Sparkles,
          badge: '8 Presets',
          color: 'bg-amber-50 text-amber-800',
        },
        {
          id: 'settings',
          label: 'Settings & Taxonomy',
          description: 'Category hierarchy, PIN, and preferences',
          icon: SettingsIcon,
          color: 'bg-stone-50 text-stone-700',
        },
      ],
    },
  ];

  // Flat list for search / fallback
  const allNavItems = categorizedNav.flatMap((grp) =>
    grp.type === 'link' ? [{ id: grp.id, label: grp.label }] : grp.items.map((i) => ({ id: i.id, label: i.label }))
  );

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.nav-dropdown-container')) {
        setOpenNavDropdown(null);
      }
      if (!target.closest('.device-dropdown-container')) {
        setShowDeviceDropdown(false);
      }
      if (!target.closest('.tools-dropdown-container')) {
        setShowToolsDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleGlobalClick);
    return () => document.removeEventListener('mousedown', handleGlobalClick);
  }, []);

  const openAddTx = (type: 'income' | 'expense') => {
    setAddTxInitialType(type);
    setIsAddTxModalOpen(true);
    setShowQuickActionsMenu(false);
    setIsMobileMenuOpen(false);
  };

  const openTransfer = () => {
    setIsTransferModalOpen(true);
    setShowQuickActionsMenu(false);
    setIsMobileMenuOpen(false);
  };

  const openLoanPay = () => {
    setSelectedLoanForPayment(null);
    setIsLoanPaymentModalOpen(true);
    setShowQuickActionsMenu(false);
    setIsMobileMenuOpen(false);
  };

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({
    purchase_products: true,
  });

  return (
    <>
      <header className="w-full bg-white sticky top-0 z-30 border-b border-[#ece5db]/80 shadow-xs transition-all">
        <div className="w-full max-w-none bg-white px-2.5 sm:px-5 lg:px-8">
          {/* Main Top Bar */}
          <div className="min-h-16 w-full flex items-center justify-between gap-2 sm:gap-4">
            {/* Left: Hamburger + Brand Logo */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                className="p-2 rounded-full bg-white hover:bg-[#fbf3e1] border border-[#ebe4d8] text-[#1e1e24] transition-colors shadow-2xs shrink-0"
                title="Open Navigation Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div
                onClick={() => {
                  setActiveTab('dashboard');
                  setIsMobileMenuOpen(false);
                }}
                className="flex items-center cursor-pointer group min-w-0 shrink-0"
                title="Grow Naturals — Plants | Pots | Landscaping"
              >
                <img
                  src="/assets/aistudio/logo_8e29c4de.jpg"
                  alt="Grow Naturals — Plants | Pots | Landscaping"
                  className="h-6 sm:h-8 lg:h-9 w-auto max-w-[112px] sm:max-w-[165px] lg:max-w-none object-contain group-hover:opacity-90 transition-opacity"
                />
              </div>
            </div>

            {/* Desktop Center: Integrated Quick Search + Direct Purchase/Product Shortcut */}
            <div className="hidden lg:flex items-center flex-1 min-w-0 max-w-xl xl:max-w-2xl mx-2 xl:mx-4 gap-2">
              <NavbarSearch />
              <button
                type="button"
                onClick={() => setActiveTab('purchase-invoices')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  ['purchase-invoices', 'uploaded-invoices', 'product-master', 'price-history', 'product-gallery'].includes(activeTab)
                    ? 'bg-[#111115] text-white border-[#111115]'
                    : 'bg-white hover:bg-[#fbf3e1] text-[#1e1e24] border-[#ebe4d8]'
                }`}
                title="Open Purchase Invoices, Product Master, Price History & Gallery"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Invoices &amp; Products</span>
              </button>
            </div>

            {/* Desktop Right: Device Preview, Quick Add, Smart Tools & User Profile */}
            <div className="hidden lg:flex items-center gap-2 xl:gap-3 shrink-0">
              {/* 1. Device Preview Dropdown */}
              <div className="relative device-dropdown-container">
                <button
                  type="button"
                  onClick={() => setShowDeviceDropdown(!showDeviceDropdown)}
                  className={`px-2.5 py-2 text-xs font-bold rounded-full border transition-all flex items-center gap-1 shadow-2xs ${
                    appDeviceMode !== 'desktop'
                      ? 'bg-[#1d5235] text-white border-[#1d5235]'
                      : 'bg-white hover:bg-[#faf7f2] text-[#4b4640] border-[#ebe4d8]'
                  }`}
                  title="Switch between Web Dashboard, Android App & iPhone App"
                  aria-label="Switch display mode"
                >
                  {appDeviceMode === 'android' ? (
                    <Smartphone className="w-3.5 h-3.5 text-emerald-200" />
                  ) : appDeviceMode === 'iphone' ? (
                    <Apple className="w-3.5 h-3.5 text-indigo-200" />
                  ) : (
                    <Monitor className="w-3.5 h-3.5 text-[#78716c]" />
                  )}
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>

                {showDeviceDropdown && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-[22px] shadow-xl border border-[#ebe4d8] p-2 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6b655e] border-b border-[#ebe4d8]">
                      Display Mode
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppDeviceMode('desktop');
                        setShowDeviceDropdown(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-[14px] text-xs flex items-center justify-between transition-colors ${
                        appDeviceMode === 'desktop'
                          ? 'bg-[#fbf3e1] text-[#5e481b] font-bold'
                          : 'text-[#4b4640] hover:bg-[#fdfbf8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Monitor className="w-3.5 h-3.5 text-stone-600" />
                        <span>Web Desktop</span>
                      </div>
                      {appDeviceMode === 'desktop' && (
                        <span className="text-[10px] text-amber-900 font-extrabold">Active</span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAppDeviceMode('android');
                        setShowDeviceDropdown(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-center justify-between transition-colors ${
                        appDeviceMode === 'android'
                          ? 'bg-emerald-50 text-emerald-900 font-bold'
                          : 'text-[#57534e] hover:bg-stone-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Android App (Pixel)</span>
                      </div>
                      {appDeviceMode === 'android' && (
                        <span className="text-[10px] text-emerald-700 font-extrabold">Active</span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAppDeviceMode('iphone');
                        setShowDeviceDropdown(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-center justify-between transition-colors ${
                        appDeviceMode === 'iphone'
                          ? 'bg-indigo-50 text-indigo-900 font-bold'
                          : 'text-[#57534e] hover:bg-stone-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Apple className="w-3.5 h-3.5 text-indigo-600" />
                        <span>iPhone App (iOS 18)</span>
                      </div>
                      {appDeviceMode === 'iphone' && (
                        <span className="text-[10px] text-indigo-700 font-extrabold">Active</span>
                      )}
                    </button>
                    <div className="pt-1 border-t border-[#f4efe8]">
                      <button
                        type="button"
                        onClick={() => {
                          setIsInstallModalOpen(true);
                          setShowDeviceDropdown(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-amber-900 hover:bg-amber-50 flex items-center gap-2"
                      >
                        <Download className="w-3.5 h-3.5 text-amber-700" />
                        <span>Install PWA on Device</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Quick Action Dropdown (+ Entry) */}
              <div className="relative nav-dropdown-container">
                <button
                  type="button"
                  onClick={() => setShowQuickActionsMenu(!showQuickActionsMenu)}
                  className="px-3.5 py-1.5 bg-[#111115] hover:bg-black text-white font-bold text-xs rounded-full flex items-center gap-1.5 shadow-2xs transition-all active:scale-95"
                  title="Quick Transaction Actions"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Quick Add</span>
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>

                {showQuickActionsMenu && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-[22px] shadow-xl border border-[#ebe4d8] p-2 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6b655e] border-b border-[#ebe4d8]">
                      Transaction Entry
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsQuickExpenseModalOpen(true);
                        setShowQuickActionsMenu(false);
                      }}
                      className="w-full text-left p-2 rounded-[14px] text-xs font-bold text-[#5e481b] bg-[#fbf3e1] hover:bg-[#f9edd3] flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[#9a7432]">⚡</span>
                        <span>2-Second Expense Entry</span>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.5 bg-white border border-[#f0e0be] rounded-full">Instant</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddTx('income')}
                      className="w-full text-left p-2 rounded-[14px] text-xs font-bold text-[#1d5235] hover:bg-[#e9f7ee] flex items-center gap-2 transition-colors"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#1d5235]" />
                      <span>+ Record Income</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddTx('expense')}
                      className="w-full text-left p-2 rounded-[14px] text-xs font-bold text-[#881d38] hover:bg-[#fdecef] flex items-center gap-2 transition-colors"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5 text-[#9b2c43]" />
                      <span>+ Record Expense</span>
                    </button>
                    <button
                      type="button"
                      onClick={openTransfer}
                      className="w-full text-left p-2 rounded-[14px] text-xs font-bold text-[#1d4870] hover:bg-[#eef5fc] flex items-center gap-2 transition-colors"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-[#1d4d7a]" />
                      <span>Account-to-Account Transfer</span>
                    </button>
                    <button
                      type="button"
                      onClick={openLoanPay}
                      className="w-full text-left p-2 rounded-[14px] text-xs font-bold text-[#482a82] hover:bg-[#f2edfc] flex items-center gap-2 transition-colors"
                    >
                      <Coins className="w-3.5 h-3.5 text-[#482a82]" />
                      <span>Pay Loan / EMI</span>
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Smart Tools Dropdown (Reconcile, 8 Questions & Audit) */}
              <div className="relative tools-dropdown-container">
                <button
                  type="button"
                  onClick={() => setShowToolsDropdown(!showToolsDropdown)}
                  className="px-3 py-1.5 text-xs font-bold text-[#5e481b] bg-[#fbf3e1] hover:bg-[#f9edd3] border border-[#f0e0be] rounded-full transition-all shadow-2xs flex items-center gap-1.5"
                  title="Financial Utilities & Smart Diagnostics"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#6b5122]" />
                  <span className="hidden xl:inline">Smart Tools</span>
                  <ChevronDown className="w-3 h-3 text-[#6b5122]" />
                </button>

                {showToolsDropdown && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-[22px] shadow-xl border border-[#ebe4d8] p-2 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6b655e] border-b border-[#ebe4d8]">
                      Audits & Diagnostics
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        openFixedQuery('spend_this_month');
                        setShowToolsDropdown(false);
                      }}
                      className="w-full text-left p-2 rounded-xl text-xs font-bold text-amber-950 hover:bg-amber-50 flex items-center gap-2 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                      <div>
                        <div>8 Fixed Financial Questions</div>
                        <div className="text-[10px] text-[#78716c] font-normal">Immediate answers & diagnostics</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsReconcileModalOpen(true);
                        setShowToolsDropdown(false);
                      }}
                      className="w-full text-left p-2 rounded-xl text-xs font-bold text-[#262422] hover:bg-stone-50 flex items-center gap-2 transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <div>
                        <div>Evening Cash Audit</div>
                        <div className="text-[10px] text-[#78716c] font-normal">Physical drawer balance true-up</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('gst-report');
                        setShowToolsDropdown(false);
                      }}
                      className="w-full text-left p-2 rounded-xl text-xs font-bold text-emerald-900 bg-emerald-50/70 hover:bg-emerald-100/70 flex items-center gap-2 transition-colors border border-emerald-200/60"
                    >
                      <Percent className="w-3.5 h-3.5 text-emerald-700" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span>GST Calculation &amp; Reports</span>
                          <span className="px-1 py-0.2 bg-emerald-200 text-emerald-900 text-[9px] font-black rounded">PDF/XLSX</span>
                        </div>
                        <div className="text-[10px] text-emerald-700/80 font-normal">GSTR-1, GSTR-3B &amp; ITC Reports</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportAllData}
                      className="w-full text-left p-2 rounded-xl text-xs font-bold text-[#1e1e24] bg-[#faf7f2] hover:bg-[#efe8de] flex items-center gap-2 transition-colors border border-[#ebe4d8]"
                    >
                      <Download className="w-3.5 h-3.5 text-[#1d5235]" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span>Export All Data</span>
                          <span className="px-1 py-0.2 bg-[#e9f7ee] text-[#1d5235] text-[9px] font-black rounded">XLSX</span>
                        </div>
                        <div className="text-[10px] text-[#78716c] font-normal">Attendance, Expenses &amp; Inventory</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {/* Utility Icon Badges */}
              <div className="flex items-center gap-1.5 pl-1.5 border-l border-[#ece5db]">
                <button
                  type="button"
                  onClick={handleExportAllData}
                  className="h-8.5 px-2.5 rounded-full bg-[#e9f7ee] hover:bg-[#ddf3e5] border border-[#bee2cc] text-[#1d5235] flex items-center gap-1.5 transition-colors text-xs font-bold"
                  title="Export All Data (Excel: Attendance, Expenses & Inventory Levels)"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden 2xl:inline">Export All</span>
                </button>
                <button
                  onClick={() => setActiveTab('reminders')}
                  className="w-8.5 h-8.5 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] flex items-center justify-center text-[#5e5851] transition-colors relative"
                  title="Payment Reminders"
                >
                  <Bell className="w-4 h-4" />
                  {pendingRecurringCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-[#f43f5e] absolute top-1.5 right-1.5 ring-2 ring-white" />
                  )}
                </button>
                <button
                  onClick={() => {
                    if (isPrivateVaultUnlocked) {
                      setActiveTab('private-vault');
                    } else {
                      setIsPrivatePinModalOpen(true);
                    }
                  }}
                  className={`h-8.5 px-2.5 rounded-full border flex items-center gap-1.5 transition-colors text-xs font-bold ${
                    isPrivateVaultUnlocked
                      ? 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]'
                      : 'bg-white hover:bg-[#faf7f2] text-[#5e5851] border-[#ebe4d8]'
                  }`}
                  title={isPrivateVaultUnlocked ? `Vault Unlocked (${autoLockCountdown}s left)` : 'Unlock Private Vault (PIN required)'}
                >
                  {isPrivateVaultUnlocked ? (
                    <>
                      <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="font-mono text-[11px] font-black">{autoLockCountdown}s</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 text-amber-700" />
                      <span className="text-[11px] hidden xl:inline">Vault</span>
                    </>
                  )}
                </button>
              </div>

              {/* User Profile Avatar */}
              <div
                onClick={() => setActiveTab('settings')}
                className="flex items-center pl-1 cursor-pointer group"
                title="Account Settings"
              >
                <div className="relative">
                  <div className="w-8.5 h-8.5 rounded-full bg-emerald-800 text-emerald-100 flex items-center justify-center font-bold text-xs ring-2 ring-[#ece5db] group-hover:ring-[#1e1e24] transition-all">
                    GN
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 absolute bottom-0 right-0 ring-2 ring-white" />
                </div>
              </div>
            </div>

            {/* Mobile / Tablet Right Controls (Responsive & Compact) */}
            <div className="flex lg:hidden items-center gap-1 sm:gap-2 shrink-0">
              {/* Mobile App Mode Quick Switcher Buttons */}
              <div className="flex items-center bg-[#efe8de] p-0.5 rounded-xl border border-[#ece5db]">
                <button
                  type="button"
                  onClick={() => setAppDeviceMode(appDeviceMode === 'android' ? 'desktop' : 'android')}
                  className={`p-1.5 rounded-lg transition-colors ${
                    appDeviceMode === 'android' ? 'bg-emerald-600 text-white' : 'text-emerald-800 hover:bg-emerald-50'
                  }`}
                  title="Toggle Android View"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAppDeviceMode(appDeviceMode === 'iphone' ? 'desktop' : 'iphone')}
                  className={`p-1.5 rounded-lg transition-colors ${
                    appDeviceMode === 'iphone' ? 'bg-indigo-600 text-white' : 'text-indigo-800 hover:bg-indigo-50'
                  }`}
                  title="Toggle iPhone View"
                >
                  <Apple className="w-4 h-4" />
                </button>
              </div>

              {/* Search Toggle Icon Button */}
              <button
                type="button"
                onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
                className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
                  isMobileSearchOpen
                    ? 'bg-[#111115] text-white border-[#111115]'
                    : 'bg-white border-[#ebe4d8] text-[#5e5851] hover:bg-[#faf7f2]'
                }`}
                title="Search Transactions & Accounts"
              >
                <Search className="w-3.5 h-3.5" />
              </button>

              {/* Quick Add Button & Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowQuickActionsMenu(!showQuickActionsMenu)}
                  className="px-3 py-1.5 bg-[#111115] hover:bg-black text-white font-bold text-xs rounded-full flex items-center gap-1 shadow-xs transition-all active:scale-95"
                  title="Quick Transaction Actions"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Quick Add</span>
                  <ChevronDown className="w-3 h-3" />
                </button>

                {showQuickActionsMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[1px]"
                      onClick={() => setShowQuickActionsMenu(false)}
                    />
                    <div className="fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:right-0 sm:w-56 bg-white rounded-[22px] shadow-xl border border-[#ebe4d8] p-2 z-50 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsQuickExpenseModalOpen(true);
                          setShowQuickActionsMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-[14px] text-xs font-bold text-[#5e481b] bg-[#fbf3e1] hover:bg-[#f9edd3] flex items-center gap-2 transition-colors"
                      >
                        <span className="text-[#9a7432]">⚡</span>
                        <span>Quick Entry (2 Sec)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openAddTx('income')}
                        className="w-full text-left px-3 py-2 rounded-[14px] text-xs font-bold text-[#1d5235] bg-[#e9f7ee] hover:bg-[#ddf3e5] flex items-center gap-2 transition-colors"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#1d5235]" />
                        <span>+ Add Income</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openAddTx('expense')}
                        className="w-full text-left px-3 py-2 rounded-[14px] text-xs font-bold text-[#881d38] bg-[#fdecef] hover:bg-[#fbe0e5] flex items-center gap-2 transition-colors"
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5 text-[#9b2c43]" />
                        <span>+ Add Expense</span>
                      </button>
                      <button
                        type="button"
                        onClick={openTransfer}
                        className="w-full text-left px-3 py-2 rounded-[14px] text-xs font-bold text-[#1d4870] bg-[#eef5fc] hover:bg-[#e3effa] flex items-center gap-2 transition-colors"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5 text-[#1d4d7a]" />
                        <span>Transfer Funds</span>
                      </button>
                      <button
                        type="button"
                        onClick={openLoanPay}
                        className="w-full text-left px-3 py-2 rounded-[14px] text-xs font-bold text-[#482a82] bg-[#f2edfc] hover:bg-[#eae2fa] flex items-center gap-2 transition-colors"
                      >
                        <Coins className="w-3.5 h-3.5 text-[#482a82]" />
                        <span>Pay Loan EMI</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsReconcileModalOpen(true);
                          setShowQuickActionsMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-[14px] text-xs font-bold text-[#4b4640] hover:bg-[#faf7f2] flex items-center gap-2 transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#1d5235]" />
                        <span>Evening Audit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          openFixedQuery('spend_this_month');
                          setShowQuickActionsMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-[14px] text-xs font-bold text-[#5e481b] bg-[#fbf3e1] hover:bg-[#f9edd3] flex items-center gap-2 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#6b5122]" />
                        <span>8 Fixed Questions</span>
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Reminders Bell Button */}
              <button
                type="button"
                onClick={() => setActiveTab('reminders')}
                className="w-8 h-8 rounded-full bg-[#ffffff] border border-[#e8e1d6] flex items-center justify-center text-[#57534e] relative"
                title="Reminders"
              >
                <Bell className="w-3.5 h-3.5" />
                {pendingRecurringCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-[#f43f5e] absolute top-1 right-1 ring-1 ring-white" />
                )}
              </button>
            </div>
          </div>

          {/* Expandable Mobile Search Bar */}
          {isMobileSearchOpen && (
            <div className="lg:hidden pb-3 pt-1 border-t border-[#ece5db]/80 animate-in fade-in duration-200">
              <NavbarSearch isMobile onCloseMobile={() => setIsMobileSearchOpen(false)} />
            </div>
          )}
        </div>
      </header>

      {/* Slide-over Sidebar Menu (Outside header so fixed inset-0 covers full viewport) */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setIsSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full border-r border-[#ebe4d8] shadow-2xl flex flex-col justify-between p-4 overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#ebe4d8]">
                <div className="flex items-center">
                  <img
                    src="/assets/aistudio/logo_8e29c4de.jpg"
                    alt="Grow Naturals — Plants | Pots | Landscaping"
                    className="h-8 w-auto object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1.5 rounded-full hover:bg-[#faf7f2] text-[#5e5851]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="space-y-1">
                {categorizedNav.map((grp) => {
                  if (grp.type === 'link') {
                    const isActive = activeTab === grp.id;
                    const IconComponent = grp.icon;
                    return (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(grp.id);
                          setIsSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-full text-xs font-bold transition-colors ${
                          isActive
                            ? 'bg-[#111115] text-white shadow-xs'
                            : 'text-[#5e5851] hover:bg-[#fbf3e1] hover:text-[#1e1e24]'
                        }`}
                      >
                        <IconComponent className={`w-4 h-4 ${isActive ? 'text-[#f0e0be]' : ''}`} />
                        <span>{grp.label}</span>
                      </button>
                    );
                  }

                  const isSubOpen = !!openSubmenus[grp.id];
                  const isGroupActive = grp.items?.some((item) => item.id === activeTab);
                  const IconComponent = grp.icon;
                  return (
                    <div key={grp.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSubmenus((prev) => ({
                            ...prev,
                            [grp.id]: !prev[grp.id],
                          }))
                        }
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-full text-xs font-bold transition-all duration-150 ${
                          isGroupActive
                            ? 'bg-[#fbf3e1] text-[#5e481b]'
                            : 'text-[#5e5851] hover:bg-[#faf7f2] hover:text-[#1e1e24]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <IconComponent className="w-4 h-4" />
                          <span>{grp.label}</span>
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            isSubOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isSubOpen && (
                        <div className="pl-4 ml-2 border-l border-[#ebe4d8] space-y-1">
                          {grp.items?.map((subItem) => {
                            const SubIcon = subItem.icon;
                            const isSubActive = activeTab === subItem.id;
                            return (
                              <button
                                key={subItem.id}
                                type="button"
                                onClick={() => {
                                  setActiveTab(subItem.id);
                                  setIsSidebarOpen(false);
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-full text-xs font-semibold transition-all duration-150 ${
                                  isSubActive
                                    ? 'bg-[#111115] text-white shadow-2xs'
                                    : 'text-[#5e5851] hover:bg-[#fbf3e1]/70 hover:text-[#1e1e24]'
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  <SubIcon className={`w-3.5 h-3.5 ${isSubActive ? 'text-[#f0e0be]' : ''}`} />
                                  <span>{subItem.label}</span>
                                </span>
                                {isSubActive && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            </div>

            {/* Sidebar Footer: Global Export All Data */}
            <div className="p-4 border-t border-[#ece5db] bg-[#faf7f2] space-y-2 shrink-0">
              <button
                type="button"
                onClick={handleExportAllData}
                className="w-full py-2.5 px-4 rounded-full bg-[#1d5235] hover:bg-[#163f28] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export All Data (.xlsx)</span>
              </button>
              <p className="text-[10px] text-center text-[#6b655e]">
                Downloads Attendance, Expenses &amp; Inventory tabs
              </p>
            </div>
          </aside>
        </div>
      )}

      {exportToast && (
        <div className="fixed bottom-5 right-5 z-[70] max-w-sm bg-[#111115] text-white px-4 py-3 rounded-2xl shadow-xl border border-white/10 flex items-center gap-3 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <div className="w-7 h-7 rounded-full bg-[#e9f7ee] text-[#1d5235] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-white">Excel Export Ready</div>
            <div className="text-[11px] text-stone-300 truncate">{exportToast}</div>
          </div>
          <button
            type="button"
            onClick={() => setExportToast(null)}
            className="text-stone-400 hover:text-white p-1"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <DailyReconciliationModal
        isOpen={isReconcileModalOpen}
        onClose={() => setIsReconcileModalOpen(false)}
      />
    </>
  );
};
