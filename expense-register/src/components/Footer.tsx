import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Layers,
  FileText,
  CalendarDays,
  Users,
  Wallet,
  Percent,
  Plus,
  MapPin,
  ArrowUpRight,
  Folder,
  X,
  ArrowRight,
  PackageCheck,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { loadRequirements } from '../data/initialRequirements';
import { loadGalleryProducts } from '../data/initialGallery';
import { loadAllLabourRecords, loadAllWorkProjects } from '../utils/projectProfitability';
import { formatRupee } from '../utils/formatters';

interface QuickNavPill {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
  pastelClass: string;
  badgeClass: string;
}

const SITE_CARD_TONES = [
  'bg-[#eef5fc] hover:bg-[#e3effa] border-[#c8ddf2] text-[#1d4870]',
  'bg-[#f2edfc] hover:bg-[#eae1fa] border-[#ddd0f5] text-[#482a82]',
  'bg-[#e9f7ee] hover:bg-[#dbf2e3] border-[#bfe3cc] text-[#1d5235]',
];

export const Footer: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    transactions,
    accounts,
    setIsAddTxModalOpen,
    setAddTxInitialType,
    setGlobalSearchQuery,
    appDeviceMode,
  } = useFinance();

  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [requirementsCount, setRequirementsCount] = useState(
    () => loadRequirements().length
  );
  const [productsCount, setProductsCount] = useState(
    () => loadGalleryProducts().length
  );
  const [labourCount, setLabourCount] = useState(
    () => loadAllLabourRecords().length
  );
  const [workProjects, setWorkProjects] = useState(() =>
    loadAllWorkProjects().filter((p) => p.active !== false)
  );

  // Sync counts & sites on focus/storage/product updates
  useEffect(() => {
    const syncCounts = () => {
      setRequirementsCount(loadRequirements().length);
      setProductsCount(loadGalleryProducts().length);
      setLabourCount(loadAllLabourRecords().length);
      setWorkProjects(loadAllWorkProjects().filter((p) => p.active !== false));
    };
    window.addEventListener('storage', syncCounts);
    window.addEventListener('focus', syncCounts);
    window.addEventListener('gn-products-updated', syncCounts);
    return () => {
      window.removeEventListener('storage', syncCounts);
      window.removeEventListener('focus', syncCounts);
      window.removeEventListener('gn-products-updated', syncCounts);
    };
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for Quick Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsQuickSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (isQuickSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setQuickQuery('');
    }
  }, [isQuickSearchOpen]);

  const navigateAndScrollTop = (tabId: string) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navPills: QuickNavPill[] = useMemo(
    () => [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: Layers,
        count: workProjects.length,
        pastelClass:
          'bg-[#e9f7ee] hover:bg-[#dbf2e3] border-[#bfe3cc] text-[#1d5235]',
        badgeClass: 'bg-white text-[#1d5235] border border-[#bfe3cc]',
      },
      {
        id: 'customer-requirements',
        label: 'Enquiries',
        icon: FileText,
        count: requirementsCount,
        pastelClass:
          'bg-[#fbf3e1] hover:bg-[#f6ebd0] border-[#efdfb8] text-[#5e481b]',
        badgeClass: 'bg-white text-[#5e481b] border border-[#efdfb8]',
      },
      {
        id: 'transactions',
        label: 'Daily Ledger',
        icon: CalendarDays,
        pastelClass:
          'bg-[#eef5fc] hover:bg-[#e3effa] border-[#c8ddf2] text-[#1d4870]',
        badgeClass: 'bg-white text-[#1d4870] border border-[#c8ddf2]',
      },
      {
        id: 'product-master',
        label: 'Products',
        icon: PackageCheck,
        count: productsCount,
        pastelClass:
          'bg-[#f2edfc] hover:bg-[#eae1fa] border-[#ddd0f5] text-[#482a82]',
        badgeClass: 'bg-white text-[#482a82] border border-[#ddd0f5]',
      },
      {
        id: 'labour-attendance',
        label: 'Attendance',
        icon: Users,
        count: labourCount,
        pastelClass:
          'bg-[#fdf0e8] hover:bg-[#fbe5d8] border-[#f2d4c2] text-[#7a3418]',
        badgeClass: 'bg-white text-[#7a3418] border border-[#f2d4c2]',
      },
      {
        id: 'expenses',
        label: 'Expenses',
        icon: Wallet,
        pastelClass:
          'bg-[#fdecef] hover:bg-[#fbdce2] border-[#f6c8d2] text-[#881d38]',
        badgeClass: 'bg-white text-[#881d38] border border-[#f6c8d2]',
      },
      {
        id: 'gst-report',
        label: 'GST & Reports',
        icon: Percent,
        pastelClass:
          'bg-[#eaf8f4] hover:bg-[#dcf3ec] border-[#bde6da] text-[#17594a]',
        badgeClass: 'bg-white text-[#17594a] border border-[#bde6da]',
      },
    ],
    [workProjects.length, requirementsCount, productsCount, labourCount]
  );

  const hasMatchingActivePill = navPills.some((p) => p.id === activeTab);

  // Top 3 landscaping/active sites for Quick Actions & Sites column
  const featuredSites = useMemo(() => {
    const landscaping = workProjects.filter((p) =>
      p.type.toLowerCase().includes('landscap')
    );
    const ordered = landscaping.length >= 3 ? landscaping : workProjects;
    return ordered.slice(0, 3);
  }, [workProjects]);

  const activeWorkspaceLabel =
    featuredSites[0]?.id?.toUpperCase() || 'HQ-MAIN';

  // Quick search items
  const quickSearchPages = useMemo(
    () => [
      { id: 'dashboard', label: 'Dashboard & Profitability', group: 'Overview' },
      { id: 'customer-requirements', label: 'Customer Requests & Enquiries', group: 'Sales' },
      { id: 'transactions', label: 'Daily Transaction Ledger', group: 'Accounts' },
      { id: 'product-master', label: 'Product Master & Cost Alerts', group: 'Inventory' },
      { id: 'product-gallery', label: 'Product Gallery & Catalogues', group: 'Inventory' },
      { id: 'purchase-invoices', label: 'Purchase Invoices (PDF/XLSX)', group: 'Inventory' },
      { id: 'uploaded-invoices', label: 'Stored Invoices & Brochure Convert', group: 'Inventory' },
      { id: 'labour-attendance', label: 'Labour & Crew Attendance', group: 'Operations' },
      { id: 'expenses', label: 'Expenses Ledger', group: 'Accounts' },
      { id: 'income', label: 'Income Streams', group: 'Accounts' },
      { id: 'gst-report', label: 'GST Calculation & Audit Reports', group: 'Compliance' },
      { id: 'reports', label: 'Financial Analytics & P&L Reports', group: 'Compliance' },
      { id: 'fixed-queries', label: 'Fixed Financial Queries & Diagnostics', group: 'Compliance' },
      { id: 'settings', label: 'System Settings & Excel Export', group: 'System' },
    ],
    []
  );

  const trimmedQuery = quickQuery.trim().toLowerCase();

  const filteredPages = useMemo(() => {
    if (!trimmedQuery) return quickSearchPages.slice(0, 6);
    return quickSearchPages.filter(
      (p) =>
        p.label.toLowerCase().includes(trimmedQuery) ||
        p.group.toLowerCase().includes(trimmedQuery)
    );
  }, [quickSearchPages, trimmedQuery]);

  const filteredProjects = useMemo(() => {
    if (!trimmedQuery) return featuredSites;
    return workProjects
      .filter(
        (p) =>
          p.name.toLowerCase().includes(trimmedQuery) ||
          p.type.toLowerCase().includes(trimmedQuery) ||
          (p.location || '').toLowerCase().includes(trimmedQuery)
      )
      .slice(0, 4);
  }, [workProjects, featuredSites, trimmedQuery]);

  const filteredTransactions = useMemo(() => {
    if (!trimmedQuery) return [];
    return transactions
      .filter(
        (t) =>
          (t.description || '').toLowerCase().includes(trimmedQuery) ||
          (t.paidTo || '').toLowerCase().includes(trimmedQuery) ||
          (t.category || '').toLowerCase().includes(trimmedQuery) ||
          (t.projectName || '').toLowerCase().includes(trimmedQuery)
      )
      .slice(0, 5);
  }, [transactions, trimmedQuery]);

  // Keep device simulator frames unobstructed on mobile simulator mode
  if (appDeviceMode === 'android' || appDeviceMode === 'iphone') {
    return null;
  }

  return (
    <>
      <footer className="hidden lg:block w-full mt-8 bg-gradient-to-r from-[#fcfaf3] via-[#fdfbf7] to-[#fdf6f5] border-t border-[#ebe4d8]/80">
        {/* Top Pastel Gradient Accent Line */}
        <div className="h-[3px] w-full bg-gradient-to-r from-[#a7dbb9] via-[#f3d499] via-[#a7ccf0] to-[#f1b4c8]" />

        <div className="w-full px-4 sm:px-6 lg:px-10 pt-8 pb-6">
          {/* 3-Column Footer Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-10 items-start">
            {/* Left Column: White Brand Card */}
            <div className="lg:col-span-4">
              <div className="bg-white rounded-[22px] border border-[#ebe4d8]/90 p-5 sm:p-6 shadow-[0_6px_26px_rgba(30,30,36,0.04)] space-y-4">
                <div
                  onClick={() => navigateAndScrollTop('dashboard')}
                  className="inline-flex items-center cursor-pointer"
                  title="Return to Dashboard"
                >
                  <img
                    src="/assets/aistudio/logo_8e29c4de.jpg"
                    alt="Grow Naturals — Plants | Pots | Landscaping"
                    className="h-8 w-auto object-contain"
                  />
                </div>

                <p className="text-xs sm:text-[13px] leading-relaxed text-[#57534e]">
                  End-to-end nursery &amp; landscaping site execution, product
                  catalogue, crew scheduling, expense ledgers, and customer
                  enquiry tracking.
                </p>

                <button
                  type="button"
                  onClick={() => setIsQuickSearchOpen(true)}
                  className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#eef5fc] hover:bg-[#e3effa] border border-[#c5dcf3] text-[#1d4870] text-xs font-bold transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Quick Search</span>
                  <kbd className="px-1.5 py-0.5 text-[10px] font-bold bg-white border border-[#c5dcf3] rounded text-[#35628c] font-mono leading-none">
                    ⌘K
                  </kbd>
                </button>
              </div>
            </div>

            {/* Middle Column: Navigate Pages */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#92d7ae]" />
                <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#57534e]">
                  Navigate Pages
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {navPills.map((pill) => {
                  const IconComp = pill.icon;
                  const isHighlighted =
                    pill.id === activeTab ||
                    (!hasMatchingActivePill && pill.id === 'dashboard');

                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => navigateAndScrollTop(pill.id)}
                      className={`rounded-full px-3.5 py-2.5 text-xs font-bold border flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                        isHighlighted
                          ? 'bg-[#1c5236] hover:bg-[#16422b] border-[#1c5236] text-white shadow-2xs'
                          : pill.pastelClass
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <IconComp className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{pill.label}</span>
                      </span>
                      {typeof pill.count === 'number' && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums leading-none shrink-0 ${
                            isHighlighted
                              ? 'bg-white/15 text-white'
                              : pill.badgeClass
                          }`}
                        >
                          {pill.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Quick Actions & Sites */}
            <div className="lg:col-span-3 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#f0a3b5]" />
                <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#57534e]">
                  Quick Actions &amp; Sites
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setAddTxInitialType('expense');
                    setIsAddTxModalOpen(true);
                  }}
                  className="rounded-full px-3 py-2 text-xs font-bold bg-[#e9f7ee] hover:bg-[#dbf2e3] border border-[#bfe3cc] text-[#1d5235] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>Add Expense</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateAndScrollTop('customer-requirements')}
                  className="rounded-full px-3 py-2 text-xs font-bold bg-[#fbf3e1] hover:bg-[#f6ebd0] border border-[#efdfb8] text-[#5e481b] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>New Enquiry</span>
                </button>
              </div>

              <div className="space-y-2">
                {featuredSites.map((site, idx) => {
                  const tone = SITE_CARD_TONES[idx % SITE_CARD_TONES.length];
                  const code = site.id.toUpperCase();
                  return (
                    <button
                      key={site.id}
                      type="button"
                      onClick={() => navigateAndScrollTop('labour-attendance')}
                      className={`w-full rounded-full px-3.5 py-2 border text-xs font-bold flex items-center justify-between gap-2 transition-colors ${tone}`}
                      title={`${site.name} — ${site.location || site.type}`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="font-mono text-[10px] font-semibold opacity-75 shrink-0">
                          {code}
                        </span>
                        <span className="truncate">{site.name}</span>
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-65" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Divider & Copyright Bar */}
          <div className="border-t border-[#ebe4d8] mt-7 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-2 h-2 rounded-full bg-[#9adbb4]" />
                <span className="w-2 h-2 rounded-full bg-[#f2d497]" />
                <span className="w-2 h-2 rounded-full bg-[#9ec7ee]" />
                <span className="w-2 h-2 rounded-full bg-[#f0a3b5]" />
              </div>
              <span className="font-extrabold text-[#1e1e24]">Grow Naturals</span>
              <span className="text-[#a8a29e]">·</span>
              <span className="text-[#57534e]">
                Nursery &amp; Landscaping Management Suite
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#eef5fc] border border-[#c8ddf2] text-[#1d4870] font-semibold">
                <Folder className="w-3.5 h-3.5" />
                <span>Active Workspace: {activeWorkspaceLabel}</span>
              </span>
              <span className="text-[#57534e] font-medium">
                © {new Date().getFullYear()} Grow Naturals
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Quick Search Command Modal (⌘K / Ctrl+K) */}
      {isQuickSearchOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/30 backdrop-blur-[2px] flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setIsQuickSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white rounded-[24px] border border-[#ebe4d8] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#ebe4d8] bg-[#fdfbf8]">
              <Search className="w-4 h-4 text-[#6b655e] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Jump to pages, active sites, or search transactions..."
                className="flex-1 bg-transparent text-sm font-medium text-[#1e1e24] placeholder:text-[#a8a29e] outline-none"
              />
              <button
                type="button"
                onClick={() => setIsQuickSearchOpen(false)}
                className="p-1 rounded-full hover:bg-[#ebe4d8]/60 text-[#6b655e]"
                aria-label="Close quick search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-3 space-y-4">
              {filteredPages.length > 0 && (
                <div className="space-y-1.5">
                  <div className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#78716c]">
                    Pages
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {filteredPages.map((pg) => (
                      <button
                        key={pg.id}
                        type="button"
                        onClick={() => {
                          navigateAndScrollTop(pg.id);
                          setIsQuickSearchOpen(false);
                        }}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#faf7f2] hover:bg-[#e9f7ee] border border-[#ebe4d8] hover:border-[#bfe3cc] text-left transition-colors"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#1e1e24]">
                            {pg.label}
                          </div>
                          <div className="text-[10px] text-[#78716c]">
                            {pg.group}
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#78716c]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredProjects.length > 0 && (
                <div className="space-y-1.5">
                  <div className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#78716c]">
                    Active Sites &amp; Projects
                  </div>
                  <div className="space-y-1">
                    {filteredProjects.map((site) => (
                      <button
                        key={site.id}
                        type="button"
                        onClick={() => {
                          navigateAndScrollTop('labour-attendance');
                          setIsQuickSearchOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#eef5fc] text-xs font-semibold text-[#1e1e24] transition-colors"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-[#1d4870] shrink-0" />
                          <span className="truncate">{site.name}</span>
                        </span>
                        <span className="text-[10px] font-bold text-[#6b655e] shrink-0">
                          {site.type}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredTransactions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#78716c]">
                    Matching Transactions ({accounts.length} Accounts)
                  </div>
                  <div className="space-y-1">
                    {filteredTransactions.map((tx) => (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => {
                          setGlobalSearchQuery(quickQuery.trim());
                          navigateAndScrollTop('transactions');
                          setIsQuickSearchOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#faf7f2] text-xs transition-colors gap-2"
                      >
                        <div className="min-w-0 text-left">
                          <div className="font-bold text-[#1e1e24] truncate">
                            {tx.description}
                          </div>
                          <div className="text-[10px] text-[#78716c]">
                            {tx.category}
                            {tx.projectName ? ` · ${tx.projectName}` : ''}
                          </div>
                        </div>
                        <span
                          className={`font-black tabular-nums shrink-0 ${
                            tx.type === 'income'
                              ? 'text-[#1d5235]'
                              : 'text-[#9b2c43]'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatRupee(tx.amount)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
