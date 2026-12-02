import React, { useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import {
  Gem,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRightLeft,
  Coins,
  TrendingUp,
  Clock,
  CheckCircle2,
  Calendar,
  Wallet,
  Landmark,
  Pencil,
  Plus,
  CalendarDays,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Building2,
  CreditCard,
  Percent,
  Layers,
  Sparkles,
  Lock,
  Unlock,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay, getDaysUntil } from '../../utils/formatters';
import { CustomerRequirementsWidget } from '../Requirements/CustomerRequirementsWidget';
import { ProjectProfitabilitySummary } from './ProjectProfitabilitySummary';
import { loadRequirements } from '../../data/initialRequirements';
import {
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  NEUTRAL_PILL_BTN,
  EDIT_CIRCLE_BTN,
} from '../../utils/cardTheme';

export const DashboardView: React.FC = () => {
  const [tilesViewMode, setTilesViewMode] = useState<'grid' | 'list'>('grid');
  const {
    totalBankBalance,
    cashInHand,
    totalLoanOutstanding,
    upcomingPaymentsTotal,
    currentMonthIncome,
    currentMonthExpenses,
    netSavings,
    recurringPayments,
    markRecurringAsPaid,
    accounts,
    loans,
    totalGoldValuation,
    setIsAddTxModalOpen,
    setAddTxInitialType,
    setIsTransferModalOpen,
    setIsLoanPaymentModalOpen,
    setSelectedLoanForPayment,
    setActiveTab,
    setLoanSubTab,
    transactions,
    isPrivateVaultUnlocked,
    setIsPrivatePinModalOpen,
    lockPrivateVault,
    autoLockCountdown,
  } = useFinance();

  // Calculate private expense portion
  const privateExpenseTotal = transactions
    .filter(
      (t) =>
        t.type === 'expense' &&
        (t.isPrivate ||
          t.privacyLevel === 'private_vault' ||
          t.privacyLevel === 'hidden_details' ||
          t.accountId === 'wallet_secret_1')
    )
    .reduce((s, t) => s + t.amount, 0);

  // Grouped expense breakdown for display (Normal Mode vs Private Mode)
  const categoryBreakdownMap: { [cat: string]: number } = {};
  transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      const isSecret =
        t.isPrivate ||
        t.privacyLevel === 'private_vault' ||
        t.privacyLevel === 'hidden_details' ||
        t.accountId === 'wallet_secret_1';

      if (isSecret) {
        if (isPrivateVaultUnlocked) {
          const label = `🔒 ${t.category}`;
          categoryBreakdownMap[label] = (categoryBreakdownMap[label] || 0) + t.amount;
        }
      } else {
        categoryBreakdownMap[t.category] = (categoryBreakdownMap[t.category] || 0) + t.amount;
      }
    });

  if (!isPrivateVaultUnlocked && privateExpenseTotal > 0) {
    categoryBreakdownMap['🔒 Confidential Reserves'] = privateExpenseTotal;
  }

  const summaryTiles = [
    {
      key: 'bank',
      title: 'Total Bank Balance',
      value: formatRupee(totalBankBalance),
      sub: 'Across active bank accounts',
      icon: Landmark,
      theme: PASTEL_KPI_THEMES.cream,
      onClick: () => setActiveTab('bank-accounts'),
    },
    {
      key: 'cash',
      title: 'Cash in Hand',
      value: formatRupee(cashInHand),
      sub: 'Verified in physical drawer',
      icon: Wallet,
      theme: PASTEL_KPI_THEMES.sky,
      onClick: () => setActiveTab('cash-management'),
    },
    {
      key: 'loans',
      title: 'Total Loan Debt',
      value: formatRupee(totalLoanOutstanding),
      sub: 'Gold, car & personal loans',
      icon: Coins,
      theme: PASTEL_KPI_THEMES.lavender,
      onClick: () => setActiveTab('loans'),
    },
    {
      key: 'upcoming',
      title: 'Upcoming Payments',
      value: formatRupee(upcomingPaymentsTotal),
      sub: 'Scheduled EMIs, rent & bills',
      icon: Calendar,
      theme: PASTEL_KPI_THEMES.peach,
      onClick: () => setActiveTab('recurring'),
    },
    {
      key: 'income',
      title: `Total Income (${new Date().toLocaleString('en-US', { month: 'short' })})`,
      value: formatRupee(currentMonthIncome),
      sub: 'Salary & business returns',
      icon: ArrowUpRight,
      theme: PASTEL_KPI_THEMES.mint,
      onClick: () => setActiveTab('income'),
    },
    {
      key: 'expenses',
      title: `Total Expenses (${new Date().toLocaleString('en-US', { month: 'short' })})`,
      value: formatRupee(currentMonthExpenses),
      sub: 'Excludes loan principal',
      icon: ArrowDownLeft,
      theme: PASTEL_KPI_THEMES.rose,
      onClick: () => setActiveTab('expenses'),
    },
  ];

  return (
    <div className="space-y-6">
      <CustomerRequirementsWidget />

      {/* Business Summary Strip & Container */}
      <div className={SECTION_CARD}>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={HEADER_ICON_BOX}>
              <Gem className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                  Business Summary
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]">
                  Live Balances
                </span>
              </div>
              <p className="text-xs text-[#6b655e]">
                Real-time liquidity, loan obligations &amp; operational returns
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Dashboard Privacy Mode Switch */}
            {isPrivateVaultUnlocked ? (
              <div className="flex items-center gap-1.5 bg-[#e9f7ee] px-3 py-1.5 rounded-full border border-[#bee2cc]">
                <span className="text-[11px] font-bold text-[#1d5235] flex items-center gap-1">
                  <Unlock className="w-3 h-3" />
                  <span>Private Mode ({autoLockCountdown}s)</span>
                </span>
                <button
                  onClick={lockPrivateVault}
                  className="text-[10px] font-bold text-[#9b2c43] bg-[#fdecef] hover:bg-[#f9d8de] border border-[#f6cad3] px-2.5 py-0.5 rounded-full transition-colors"
                >
                  Lock
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsPrivatePinModalOpen(true)}
                className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5`}
                title="Unlock Private Mode to view confidential breakdown"
              >
                <Lock className="w-3 h-3 text-[#7c6131]" />
                <span>Normal Mode</span>
              </button>
            )}

            <div className="flex items-center bg-[#faf7f2] p-0.5 rounded-full border border-[#ebe4d8]">
              <button
                type="button"
                onClick={() => setTilesViewMode('grid')}
                className={`p-1.5 rounded-full transition-colors ${
                  tilesViewMode === 'grid'
                    ? 'bg-white text-[#1e1e24] shadow-2xs'
                    : 'text-[#6b655e] hover:text-[#1e1e24]'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTilesViewMode('list')}
                className={`p-1.5 rounded-full transition-colors ${
                  tilesViewMode === 'list'
                    ? 'bg-white text-[#1e1e24] shadow-2xs'
                    : 'text-[#6b655e] hover:text-[#1e1e24]'
                }`}
                title="List View"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1 bg-[#faf7f2] p-1 rounded-full border border-[#ebe4d8]">
              <button
                onClick={() => setActiveTab('reports')}
                className={EDIT_CIRCLE_BTN}
                title="Reports & Analytics"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setAddTxInitialType('expense');
                  setIsAddTxModalOpen(true);
                }}
                className="p-1.5 text-[#1d5235] bg-[#e9f7ee] hover:bg-[#daf0e2] rounded-full transition-colors"
                title="Add Quick Entry"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 6 Pastel KPI Tiles matching Reference Screenshot */}
        <div
          className={
            tilesViewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3'
              : 'flex flex-col gap-2.5'
          }
        >
          {summaryTiles.map((tile) => {
            const IconComp = tile.icon;
            return (
              <div
                key={tile.key}
                onClick={tile.onClick}
                className={`cursor-pointer ${tile.theme.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors group`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full ${tile.theme.iconCircle} flex items-center justify-center shrink-0`}>
                    <IconComp className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${tile.theme.arrow} group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform`} />
                </div>

                <div className="space-y-0.5">
                  <div className={`text-xs font-semibold ${tile.theme.title}`}>{tile.title}</div>
                  <div className={`text-2xl font-black tracking-tight tabular-nums ${tile.theme.value}`}>
                    {tile.value}
                  </div>
                  <div className={`text-[11px] font-medium truncate ${tile.theme.sub}`}>
                    {tile.sub}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Monthly Expense Category Breakdown */}
        <div className={`${SUB_CARD} space-y-3`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-[#1e1e24]">
                {isPrivateVaultUnlocked ? 'Confidential Breakdown' : 'Monthly Category Distribution'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be] tabular-nums">
                Total {formatRupee(currentMonthExpenses)}
              </span>
            </div>

            {!isPrivateVaultUnlocked ? (
              <button
                onClick={() => setIsPrivatePinModalOpen(true)}
                className="text-[11px] font-bold text-[#5e481b] bg-[#fbf3e1] hover:bg-[#f5e6c5] border border-[#f0e0be] px-3 py-1 rounded-full flex items-center gap-1.5 transition-colors self-start sm:self-auto"
              >
                <Lock className="w-3 h-3" />
                <span>Unlock Confidential Items</span>
              </button>
            ) : (
              <button
                onClick={() => setActiveTab('private-vault')}
                className="text-[11px] font-bold text-[#9b2c43] bg-[#fdecef] hover:bg-[#f9d8de] border border-[#f6cad3] px-3 py-1 rounded-full flex items-center gap-1.5 transition-colors self-start sm:self-auto"
              >
                <Sparkles className="w-3 h-3" />
                <span>Open Private Vault</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {Object.entries(categoryBreakdownMap).map(([cat, total]) => {
              const isConfidential = cat.includes('🔒');
              return (
                <div
                  key={cat}
                  className={`px-3 py-1 rounded-full text-xs flex items-center gap-1.5 border transition-colors ${
                    isConfidential
                      ? isPrivateVaultUnlocked
                        ? 'bg-[#fdecef] border-[#f6cad3] text-[#881d38] font-bold'
                        : 'bg-[#fbf3e1] border-[#f0e0be] text-[#5e481b] font-semibold'
                      : 'bg-white border-[#ebe4d8] text-[#1e1e24] hover:border-[#d8cebe]'
                  }`}
                >
                  <span className="text-[11px] font-semibold text-[#6b655e]">{cat}:</span>
                  <span className="font-bold text-[11px] text-[#1e1e24] tabular-nums">{formatRupee(total)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Project Real-Time Net Profitability */}
      <ProjectProfitabilitySummary />
    </div>
  );
};
