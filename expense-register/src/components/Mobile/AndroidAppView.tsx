import React, { useState } from 'react';
import {
  Gem,
  Plus,
  Zap,
  ArrowRightLeft,
  Coins,
  Wallet,
  Landmark,
  CreditCard,
  Lock,
  Unlock,
  Search,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Layers,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  Smartphone,
  CheckSquare,
  Sparkles,
  Wifi,
  BatteryMedium,
  Download,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';

interface AndroidAppViewProps {
  onExitPreview?: () => void;
  isStandaloneDevice?: boolean;
}

export const AndroidAppView: React.FC<AndroidAppViewProps> = ({
  onExitPreview,
  isStandaloneDevice = false,
}) => {
  const {
    activeTab,
    setActiveTab,
    totalBankBalance,
    cashInHand,
    totalLoanOutstanding,
    currentMonthIncome,
    currentMonthExpenses,
    netSavings,
    transactions,
    accounts,
    loans,
    setIsAddTxModalOpen,
    setAddTxInitialType,
    setIsQuickExpenseModalOpen,
    setIsTransferModalOpen,
    setIsLoanPaymentModalOpen,
    isPrivateVaultUnlocked,
    setIsPrivatePinModalOpen,
    lockPrivateVault,
    autoLockCountdown,
    setIsInstallModalOpen,
    setGlobalSearchQuery,
    checklistItems,
    toggleChecklistItem,
  } = useFinance();

  const [isFabOpen, setIsFabOpen] = useState(false);
  const [activeFilterChip, setActiveFilterChip] = useState<'all' | 'gpay' | 'cash' | 'card' | 'cheque'>('all');
  const [mobileScreen, setMobileScreen] = useState<'summary' | 'ledger' | 'banks' | 'loans' | 'vault'>('summary');
  const [txSearch, setTxSearch] = useState('');

  const openFullPage = (tab: Parameters<typeof setActiveTab>[0]) => {
    setActiveTab(tab);
    onExitPreview?.();
  };

  // Filtered transactions for mobile list
  const recentTransactions = transactions
    .filter((tx) => {
      if (activeFilterChip === 'gpay' && tx.paymentMethod !== 'gpay') return false;
      if (activeFilterChip === 'cash' && tx.paymentMethod !== 'cash') return false;
      if (activeFilterChip === 'card' && tx.paymentMethod !== 'debit_card' && tx.paymentMethod !== 'credit_card') return false;
      if (activeFilterChip === 'cheque' && tx.paymentMethod !== 'cheque') return false;
      if (txSearch.trim()) {
        const q = txSearch.toLowerCase();
        return (
          (tx.paidTo || '').toLowerCase().includes(q) ||
          (tx.description || '').toLowerCase().includes(q) ||
          (tx.category || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

  const pendingCheques = transactions.filter(
    (tx) => tx.paymentMethod === 'cheque' && tx.chequeDetails?.status === 'issued'
  );
  const pendingChequesTotal = pendingCheques.reduce((sum, tx) => sum + tx.amount, 0);
  const availableBalance = totalBankBalance - pendingChequesTotal;
  const privateTxs = transactions.filter(
    (t) =>
      t.isPrivate ||
      t.privacyLevel === 'private_vault' ||
      t.privacyLevel === 'hidden_details' ||
      t.accountId === 'wallet_secret_1'
  );

  return (
    <div className="flex flex-col h-full bg-[#f6f2ec] text-[#1e1e24] font-sans select-none overflow-hidden relative">
      {/* 1. Android Status Bar */}
      <div className="bg-[#1e1e24] text-white/90 px-5 pt-3 pb-2 flex items-center justify-between text-[11px] font-medium tracking-tight shrink-0 select-none">
        <span className="font-bold tracking-normal">12:30</span>
        
        {/* Camera Punch Hole Simulator */}
        <div className="w-3.5 h-3.5 rounded-full bg-black border border-white/20 shadow-inner" />

        <div className="flex items-center gap-2">
          <span className="text-[9px] font-bold px-1 bg-white/20 rounded">5G</span>
          <Wifi className="w-3 h-3 text-white" />
          <div className="flex items-center gap-0.5">
            <span className="text-[10px] font-bold">94%</span>
            <BatteryMedium className="w-3.5 h-3.5 text-emerald-400 rotate-90" />
          </div>
        </div>
      </div>

      {/* 2. Material You Top App Bar */}
      <div className="bg-[#1e1e24] text-white px-4 py-3 flex items-center justify-between gap-2 shadow-md shrink-0">
        <div className="flex items-center gap-2">
          <div className="bg-white rounded-xl px-2 py-1 shadow-xs flex items-center">
            <img
              src="/assets/aistudio/logo_8e29c4de.jpg"
              alt="Grow Naturals — Plants | Pots | Landscaping"
              className="h-7 w-auto object-contain"
            />
          </div>
          <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/30 text-emerald-300 rounded-md font-bold uppercase">
            Android
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Install PWA Prompt */}
          <button
            type="button"
            onClick={() => setIsInstallModalOpen(true)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Install Android App"
          >
            <Download className="w-4 h-4 text-emerald-300" />
          </button>

          {/* Private Vault Status */}
          {isPrivateVaultUnlocked ? (
            <button
              type="button"
              onClick={lockPrivateVault}
              className="px-2 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black flex items-center gap-1"
            >
              <Unlock className="w-3 h-3" />
              <span>{autoLockCountdown}s</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsPrivatePinModalOpen(true)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-stone-300"
              title="Unlock Private Vault"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}

          {onExitPreview && (
            <button
              type="button"
              onClick={onExitPreview}
              className="px-2 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-bold text-stone-200"
            >
              Exit
            </button>
          )}
        </div>
      </div>

      {/* 3. Android Scrollable Main Content */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3.5">
        {mobileScreen === 'summary' && (
          <>
        {/* Material You Balance Card */}
        <div className="bg-gradient-to-br from-[#1e1e24] via-[#2a2930] to-[#1e1e24] text-white p-4 rounded-3xl shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider flex items-center gap-1">
              <Landmark className="w-3 h-3 text-amber-300" />
              <span>Bank Cleared &amp; Usable Balance</span>
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
              Live Ledger
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-2xl font-black tracking-tight text-white">
                {formatRupee(totalBankBalance)}
              </div>
              <div className="text-[11px] text-stone-300 flex items-center gap-1 mt-0.5">
                <span>Available after issued cheques:</span>
                <strong className="text-emerald-400 font-bold">{formatRupee(availableBalance)}</strong>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-amber-300 font-bold block">Cash in Hand</span>
              <span className="text-sm font-black text-amber-200">{formatRupee(cashInHand)}</span>
            </div>
          </div>

          {/* Fast Mobile Action Row */}
          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setIsQuickExpenseModalOpen(true)}
              className="py-1.5 px-2 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl font-black flex items-center justify-center gap-1 shadow-xs active:scale-95 transition-transform"
            >
              <Zap className="w-3 h-3 text-stone-900" />
              <span>2s Quick</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAddTxInitialType('expense');
                setIsAddTxModalOpen(true);
              }}
              className="py-1.5 px-2 bg-white/15 hover:bg-white/25 text-white rounded-xl font-bold flex items-center justify-center gap-1 active:scale-95 transition-transform"
            >
              <Plus className="w-3 h-3 text-amber-300" />
              <span>+ Expense</span>
            </button>

            <button
              type="button"
              onClick={() => setIsTransferModalOpen(true)}
              className="py-1.5 px-2 bg-white/15 hover:bg-white/25 text-white rounded-xl font-bold flex items-center justify-center gap-1 active:scale-95 transition-transform"
            >
              <ArrowRightLeft className="w-3 h-3 text-sky-300" />
              <span>Transfer</span>
            </button>
          </div>
        </div>

        {/* Material Horizontal Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold no-scrollbar">
          {[
            { id: 'all', label: 'All Modes' },
            { id: 'gpay', label: '🟢 GPay' },
            { id: 'cash', label: '🟡 Cash' },
            { id: 'card', label: '💳 Cards' },
            { id: 'cheque', label: '🟠 Cheque' },
          ].map((chip) => (
            <button
              key={chip.id}
              onClick={() => setActiveFilterChip(chip.id as any)}
              className={`px-3 py-1 rounded-full whitespace-nowrap transition-all text-xs ${
                activeFilterChip === chip.id
                  ? 'bg-[#1e1e24] text-white shadow-xs font-black'
                  : 'bg-white text-[#57534e] border border-[#ece5db]'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* 2-Column Overview Cards */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="bg-white p-3 rounded-2xl border border-[#ece5db] shadow-2xs">
            <span className="text-[10px] text-[#78716c] font-bold block uppercase flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3 text-emerald-600" />
              <span>Monthly Inflow</span>
            </span>
            <div className="text-base font-black text-emerald-700 mt-1">
              {formatRupee(currentMonthIncome)}
            </div>
          </div>

          <div className="bg-white p-3 rounded-2xl border border-[#ece5db] shadow-2xs">
            <span className="text-[10px] text-[#78716c] font-bold block uppercase flex items-center gap-1">
              <ArrowDownLeft className="w-3 h-3 text-rose-600" />
              <span>Monthly Outflow</span>
            </span>
            <div className="text-base font-black text-rose-700 mt-1">
              {formatRupee(currentMonthExpenses)}
            </div>
          </div>
        </div>

        {/* Daily Operations Summary: Wages, Material Costs, and Petty Cash */}
        {(() => {
          const todayStr = new Date().toISOString().split('T')[0];
          const todayTxs = transactions.filter((t) => t.type === 'expense' && t.date === todayStr);
          
          let wages = 0;
          let materials = 0;
          let petty = 0;

          todayTxs.forEach((tx) => {
            const cat = (tx.category || '').toLowerCase();
            const sub = (tx.subcategory || '').toLowerCase();
            const desc = (tx.description || '').toLowerCase();
            const tags = (tx.tags || []).map((t) => t.toLowerCase());

            const isW = cat.includes('wage') || sub.includes('wage') || sub.includes('labor') || desc.includes('wage') || desc.includes('labor') || tags.some((t) => t.includes('wage') || t.includes('labor'));
            const isM = cat.includes('material') || sub.includes('material') || sub.includes('supply') || desc.includes('material') || desc.includes('fertilizer') || desc.includes('tool') || tags.some((t) => t.includes('material'));
            const isP = cat.includes('petty') || sub.includes('petty') || desc.includes('tea') || desc.includes('petty') || (tx.paymentMethod === 'cash' && tx.amount <= 2000 && !isW && !isM);

            if (isW) wages += tx.amount;
            else if (isM) materials += tx.amount;
            else if (isP) petty += tx.amount;
          });

          const totalOps = wages + materials + petty;

          return (
            <div className="bg-[#fcfaf7] p-3.5 rounded-2xl border border-[#ece5db] space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#262422] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>Daily Operations Summary</span>
                </span>
                <span className="text-xs font-black text-rose-700 font-mono">
                  {formatRupee(totalOps)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                <div className="bg-amber-50 border border-amber-200/80 p-1.5 rounded-xl">
                  <span className="text-amber-900 block font-medium">Wages</span>
                  <span className="font-extrabold text-amber-950 font-mono text-xs">{formatRupee(wages)}</span>
                </div>
                <div className="bg-blue-50 border border-blue-200/80 p-1.5 rounded-xl">
                  <span className="text-blue-900 block font-medium">Materials</span>
                  <span className="font-extrabold text-blue-950 font-mono text-xs">{formatRupee(materials)}</span>
                </div>
                <div className="bg-emerald-50 border border-emerald-200/80 p-1.5 rounded-xl">
                  <span className="text-emerald-900 block font-medium">Petty Cash</span>
                  <span className="font-extrabold text-emerald-950 font-mono text-xs">{formatRupee(petty)}</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Site Supervisor Daily Checklist & TO DO on Mobile */}
        <div className="bg-white p-3.5 rounded-2xl border border-[#ece5db] shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#262422] flex items-center gap-1.5">
              <span>📋 Supervisor Checklist</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold">
                {checklistItems.filter((i) => i.completed).length}/{checklistItems.length}
              </span>
            </span>
            <span className="text-[10px] text-[#78716c] font-medium">Tap to check off</span>
          </div>

          <div className="space-y-1.5">
            {checklistItems.slice(0, 4).map((item) => (
              <div
                key={item.id}
                onClick={() => toggleChecklistItem(item.id)}
                className={`p-2 rounded-xl border flex items-center justify-between gap-2 transition-colors cursor-pointer text-xs ${
                  item.completed
                    ? 'bg-emerald-50/60 border-emerald-200 text-[#78716c]'
                    : 'bg-[#faf7f2] border-[#ece5db] text-[#1e1e24]'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center shrink-0 text-[10px] ${
                      item.completed ? 'bg-emerald-600 text-white' : 'border border-stone-400 bg-white'
                    }`}
                  >
                    {item.completed && '✓'}
                  </div>
                  <span className={`truncate text-xs ${item.completed ? 'line-through text-stone-500' : 'font-bold'}`}>
                    {item.title}
                  </span>
                </div>
                <span className="text-[9px] px-1 py-0.2 rounded bg-stone-100 text-stone-600 font-bold uppercase shrink-0">
                  {item.shift}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => openFullPage('labour-attendance')}
            className="w-full pt-1 text-center text-xs font-bold text-emerald-800 hover:underline flex items-center justify-center gap-1"
          >
            <span>Open Full Operations &amp; Edit Checklist →</span>
          </button>
        </div>

        {/* Gold & Car Loans Card */}
        <div className="bg-[#fcfaf7] p-3.5 rounded-2xl border border-[#ece5db] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#262422] flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              <span>Active Loans Liability</span>
            </span>
            <span className="text-xs font-black text-purple-900 tabular-nums">
              {formatRupee(totalLoanOutstanding)}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#78716c]">
            <span>{loans.length} active pledge accounts</span>
            <button
              type="button"
              onClick={() => setMobileScreen('loans')}
              className="font-bold text-amber-800 hover:underline flex items-center gap-0.5"
            >
              <span>View Loans</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Transactions List */}
        <div className="bg-white p-3.5 rounded-2xl border border-[#ece5db] shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#262422] uppercase tracking-wider">
              Recent Activity
            </span>
            <button
              type="button"
              onClick={() => setMobileScreen('ledger')}
              className="text-[11px] font-bold text-amber-800 hover:underline"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-[#ece5db]/60">
            {recentTransactions.slice(0, 8).map((tx) => (
              <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'income'
                        ? 'bg-emerald-100 text-emerald-800'
                        : tx.type === 'transfer'
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <ArrowUpRight className="w-4 h-4" />
                    ) : tx.type === 'transfer' ? (
                      <ArrowRightLeft className="w-4 h-4" />
                    ) : (
                      <ArrowDownLeft className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#262422] truncate">
                      {tx.paidTo || tx.description || tx.category}
                    </div>
                    <div className="text-[10px] text-[#78716c] flex items-center gap-1.5">
                      <span>{formatDateDisplay(tx.date)}</span>
                      <span>•</span>
                      <span className="capitalize">{tx.paymentMethod || 'Manual'}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`text-xs font-black ${
                      tx.type === 'income'
                        ? 'text-emerald-700'
                        : tx.type === 'transfer'
                        ? 'text-sky-700'
                        : 'text-[#262422]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'} {formatRupee(tx.amount)}
                  </div>
                  <span className="text-[9px] text-[#78716c] font-bold">{tx.category}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
          </>
        )}

        {mobileScreen === 'ledger' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#1e1e24]">Ledger ({recentTransactions.length})</h2>
              <button
                type="button"
                onClick={() => openFullPage('transactions')}
                className="text-xs font-bold text-emerald-800 hover:underline"
              >
                Open Full Ledger →
              </button>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#78716c] absolute left-3 top-2.5" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Search payee, category, note..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#ece5db] text-xs outline-none"
              />
            </div>
            <div className="bg-white rounded-2xl border border-[#ece5db] divide-y divide-[#ece5db]/60 px-3">
              {recentTransactions.slice(0, 20).map((tx) => (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#262422] truncate">
                      {tx.paidTo || tx.description || tx.category}
                    </div>
                    <div className="text-[10px] text-[#78716c]">
                      {formatDateDisplay(tx.date)} • {tx.category}
                    </div>
                  </div>
                  <div
                    className={`text-xs font-black tabular-nums shrink-0 ${
                      tx.type === 'income' ? 'text-emerald-700' : 'text-[#262422]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'} {formatRupee(tx.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {mobileScreen === 'banks' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#1e1e24]">Banks &amp; Cash</h2>
              <button
                type="button"
                onClick={() => openFullPage('bank-accounts')}
                className="text-xs font-bold text-emerald-800 hover:underline"
              >
                Open Full Banks →
              </button>
            </div>
            <div className="bg-white rounded-2xl border border-[#ece5db] divide-y divide-[#ece5db]/60">
              {accounts.map((acc) => (
                <div key={acc.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#262422] truncate">{acc.name}</div>
                    <div className="text-[10px] text-[#78716c] uppercase">
                      {acc.bankName} · {acc.accountType}
                    </div>
                  </div>
                  <div className="text-xs font-black text-[#1e1e24] tabular-nums shrink-0">
                    {formatRupee(acc.currentBalance)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {mobileScreen === 'loans' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#1e1e24]">Active Loans ({loans.length})</h2>
              <button
                type="button"
                onClick={() => openFullPage('loans')}
                className="text-xs font-bold text-emerald-800 hover:underline"
              >
                Open Full Loans →
              </button>
            </div>
            <div className="bg-white rounded-2xl border border-[#ece5db] divide-y divide-[#ece5db]/60">
              {loans.map((l) => (
                <div key={l.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#262422] truncate">{l.bankName}</div>
                    <div className="text-[10px] text-[#78716c] capitalize">
                      {l.type} loan · {l.interestRate}% p.a.
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-black text-[#1e1e24] tabular-nums">
                      {formatRupee(l.outstandingPrincipal)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsLoanPaymentModalOpen(true)}
                      className="text-[10px] font-bold text-emerald-800 hover:underline"
                    >
                      Pay EMI →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {mobileScreen === 'vault' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#1e1e24]">Private Vault</h2>
              <button
                type="button"
                onClick={() => openFullPage('private-vault')}
                className="text-xs font-bold text-emerald-800 hover:underline"
              >
                Open Full Vault →
              </button>
            </div>
            {!isPrivateVaultUnlocked ? (
              <div className="bg-white rounded-2xl border border-[#ece5db] p-5 text-center space-y-3">
                <Lock className="w-8 h-8 text-[#1e1e24] mx-auto" />
                <div className="text-xs font-bold text-[#1e1e24]">Vault Locked</div>
                <p className="text-[11px] text-[#78716c]">
                  Enter your 4-digit PIN to inspect protected personal entries.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPrivatePinModalOpen(true)}
                  className="px-4 py-2 rounded-full bg-[#1e1e24] text-white text-xs font-bold"
                >
                  Unlock with PIN
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#ece5db] divide-y divide-[#ece5db]/60">
                {privateTxs.length === 0 ? (
                  <div className="p-5 text-center text-xs text-[#78716c]">No private entries recorded.</div>
                ) : (
                  privateTxs.slice(0, 10).map((tx) => (
                    <div key={tx.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-[#262422] truncate">{tx.description}</div>
                        <div className="text-[10px] text-[#78716c]">{tx.category}</div>
                      </div>
                      <div className="font-black text-rose-700 tabular-nums shrink-0">
                        {formatRupee(tx.amount)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Safe padding for bottom bar & FAB */}
        <div className="h-20" />
      </div>

      {/* 4. Android Floating Action Button (FAB) */}
      <div className="absolute bottom-20 right-4 z-30 flex flex-col items-end gap-2">
        {/* Speed Dial Menu when Open */}
        {isFabOpen && (
          <div className="flex flex-col items-end gap-2 animate-in fade-in slide-in-from-bottom-3 duration-150">
            <button
              type="button"
              onClick={() => {
                setIsFabOpen(false);
                setIsQuickExpenseModalOpen(true);
              }}
              className="flex items-center gap-2 px-3 py-2 bg-amber-400 text-stone-950 rounded-2xl text-xs font-black shadow-lg active:scale-95"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>⚡ 2-Sec Quick Entry</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsFabOpen(false);
                setAddTxInitialType('expense');
                setIsAddTxModalOpen(true);
              }}
              className="flex items-center gap-2 px-3 py-2 bg-white text-[#262422] border border-[#ece5db] rounded-2xl text-xs font-bold shadow-lg active:scale-95"
            >
              <Plus className="w-3.5 h-3.5 text-rose-600" />
              <span>Record Expense</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsFabOpen(false);
                setIsTransferModalOpen(true);
              }}
              className="flex items-center gap-2 px-3 py-2 bg-white text-[#262422] border border-[#ece5db] rounded-2xl text-xs font-bold shadow-lg active:scale-95"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-sky-600" />
              <span>Bank/Cash Transfer</span>
            </button>
          </div>
        )}

        {/* Main Floating Action Button */}
        <button
          type="button"
          onClick={() => setIsFabOpen(!isFabOpen)}
          className={`w-14 h-14 rounded-2xl bg-[#1e1e24] text-white flex items-center justify-center shadow-xl active:scale-90 transition-all ${
            isFabOpen ? 'rotate-45 bg-rose-600' : ''
          }`}
          title="Quick Expense / Add Transaction"
        >
          <Plus className="w-6 h-6 text-amber-300" />
        </button>
      </div>

      {/* 5. Android Material You Bottom Navigation Bar */}
      <div className="bg-white border-t border-[#ece5db] px-1.5 py-1.5 flex items-center justify-around z-20 shrink-0">
        {[
          { id: 'summary', label: 'Summary', icon: <Gem className="w-5 h-5" /> },
          { id: 'ledger', label: 'Ledger', icon: <Layers className="w-5 h-5" /> },
          { id: 'banks', label: 'Banks', icon: <Landmark className="w-5 h-5" /> },
          { id: 'loans', label: 'Loans', icon: <Coins className="w-5 h-5" /> },
          { id: 'vault', label: 'Vault', icon: <Lock className="w-5 h-5" /> },
        ].map((tab) => {
          const isActive = mobileScreen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileScreen(tab.id as any)}
              className="flex flex-col items-center justify-center py-1 px-1.5 text-[10px] font-bold transition-all relative"
            >
              <div
                className={`px-3.5 py-1 rounded-full transition-all ${
                  isActive ? 'bg-[#1e1e24] text-amber-300' : 'text-[#78716c] hover:text-[#262422]'
                }`}
              >
                {tab.icon}
              </div>
              <span className={`mt-0.5 ${isActive ? 'text-[#1e1e24] font-black' : 'text-[#78716c]'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* 6. Android System Navigation Gesture Bar */}
      <div className="bg-white py-1.5 flex items-center justify-center shrink-0">
        <div className="w-28 h-1 rounded-full bg-[#1e1e24]/40" />
      </div>
    </div>
  );
};
