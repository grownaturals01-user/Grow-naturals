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
  CheckSquare,
  Sparkles,
  Wifi,
  BatteryCharging,
  Download,
  SlidersHorizontal,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';

interface IPhoneAppViewProps {
  onExitPreview?: () => void;
  isStandaloneDevice?: boolean;
}

export const IPhoneAppView: React.FC<IPhoneAppViewProps> = ({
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
    checklistItems,
    toggleChecklistItem,
  } = useFinance();

  const [isDynamicIslandExpanded, setIsDynamicIslandExpanded] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [mobileScreen, setMobileScreen] = useState<'summary' | 'ledger' | 'banks' | 'loans' | 'vault'>('summary');
  const [txSearch, setTxSearch] = useState('');

  const openFullPage = (tab: Parameters<typeof setActiveTab>[0]) => {
    setActiveTab(tab);
    onExitPreview?.();
  };

  const pendingCheques = transactions.filter(
    (tx) => tx.paymentMethod === 'cheque' && tx.chequeDetails?.status === 'issued'
  );
  const pendingChequesTotal = pendingCheques.reduce((sum, tx) => sum + tx.amount, 0);
  const availableBalance = totalBankBalance - pendingChequesTotal;

  // Filtered transactions for Cupertino list
  const filteredTxList = transactions.filter((tx) => {
    if (selectedSegment !== 'all' && tx.type !== selectedSegment) return false;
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

  const privateTxs = transactions.filter(
    (t) =>
      t.isPrivate ||
      t.privacyLevel === 'private_vault' ||
      t.privacyLevel === 'hidden_details' ||
      t.accountId === 'wallet_secret_1'
  );

  return (
    <div className="flex flex-col h-full bg-[#f2f2f7] text-[#1c1c1e] font-sans select-none overflow-hidden relative">
      {/* 1. iOS Status Bar & Dynamic Island */}
      <div className="bg-white/80 backdrop-blur-md pt-3 pb-1.5 px-5 flex items-center justify-between text-xs font-semibold z-30 shrink-0 relative">
        <span className="font-bold text-[13px] tracking-tight shrink-0">9:41</span>

        {/* Collapsed Dynamic Island Pill */}
        {!isDynamicIslandExpanded ? (
          <div
            onClick={() => setIsDynamicIslandExpanded(true)}
            className="bg-black text-white rounded-full flex items-center justify-between transition-all duration-300 cursor-pointer shadow-md select-none px-3 py-1 w-28 h-6 gap-2 shrink-0"
            title="Tap Dynamic Island"
          >
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="text-[10px] font-bold tracking-tight text-white/90 truncate">Grow Naturals</span>
            <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          </div>
        ) : (
          <div className="w-28 h-6" />
        )}

        {/* Right Status Icons: 5G, Wi-Fi, Battery */}
        <div className="flex items-center gap-1.5 text-[#1c1c1e] shrink-0">
          <span className="text-[10px] font-bold tracking-tighter">5G</span>
          <Wifi className="w-3.5 h-3.5" />
          <div className="w-5 h-2.5 rounded-[4px] border border-[#1c1c1e] p-0.5 flex items-center relative">
            <div className="h-full bg-[#1c1c1e] rounded-[1px] w-3/4" />
            <div className="w-0.5 h-1 bg-[#1c1c1e] absolute -right-1 top-0.5 rounded-r-[1px]" />
          </div>
        </div>

        {/* Expanded Dynamic Island Overlay (Centered cleanly without squeezing status bar) */}
        {isDynamicIslandExpanded && (
          <div
            onClick={() => setIsDynamicIslandExpanded(false)}
            className="absolute left-1/2 -translate-x-1/2 top-2 z-40 w-[calc(100%-24px)] max-w-[330px] h-12 px-4 bg-black text-white rounded-full flex items-center justify-between gap-2 shadow-xl cursor-pointer animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center gap-1.5 text-amber-300 min-w-0">
              <Gem className="w-3.5 h-3.5 shrink-0" />
              <span className="font-bold text-[11px] truncate">Grow Naturals</span>
            </div>
            <div className="text-[10px] text-emerald-400 font-bold shrink-0 tabular-nums">
              Net: {netSavings >= 0 ? '+' : '-'}{formatRupee(Math.abs(netSavings))}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsDynamicIslandExpanded(false);
                setIsQuickExpenseModalOpen(true);
              }}
              className="px-2.5 py-1 bg-amber-400 text-black text-[10px] font-black rounded-full shrink-0"
            >
              ⚡ 2s
            </button>
          </div>
        )}
      </div>

      {/* 2. Cupertino Large Title Header */}
      <div className="bg-white/80 backdrop-blur-xl border-b border-black/5 px-4 pt-2 pb-3 shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <img
              src="/assets/aistudio/logo_8e29c4de.jpg"
              alt="Grow Naturals — Plants | Pots | Landscaping"
              className="h-8 w-auto max-w-[140px] object-contain"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsInstallModalOpen(true)}
              className="p-2 rounded-full bg-[#e5e5ea] hover:bg-[#d1d1d6] text-[#1c1c1e] transition-colors"
              title="Add to iPhone Home Screen"
            >
              <Download className="w-4 h-4 text-sky-600" />
            </button>

            {isPrivateVaultUnlocked ? (
              <button
                type="button"
                onClick={lockPrivateVault}
                className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1"
              >
                <Unlock className="w-3 h-3 text-emerald-600" />
                <span>{autoLockCountdown}s</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsPrivatePinModalOpen(true)}
                className="p-2 rounded-full bg-[#e5e5ea] hover:bg-[#d1d1d6] text-[#1c1c1e]"
                title="Unlock Face ID Vault"
              >
                <Lock className="w-4 h-4" />
              </button>
            )}

            {onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="px-2.5 py-1 rounded-full bg-[#e5e5ea] text-xs font-bold text-[#1c1c1e]"
              >
                Close
              </button>
            )}
          </div>
        </div>

        {/* Cupertino Segmented Control (for Summary & Ledger) */}
        {(mobileScreen === 'summary' || mobileScreen === 'ledger') && (
          <div className="p-0.5 bg-[#e5e5ea] rounded-xl flex items-center text-[11px] font-bold">
            {[
              { id: 'all', label: 'All' },
              { id: 'expense', label: 'Expenses' },
              { id: 'income', label: 'Income' },
              { id: 'transfer', label: 'Transfers' },
            ].map((seg) => (
              <button
                key={seg.id}
                onClick={() => setSelectedSegment(seg.id as any)}
                className={`flex-1 py-1 rounded-lg text-center transition-all ${
                  selectedSegment === seg.id
                    ? 'bg-white text-[#1c1c1e] shadow-xs font-black'
                    : 'text-[#8e8e93] hover:text-[#1c1c1e]'
                }`}
              >
                {seg.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. iOS Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-4">
        {mobileScreen === 'summary' && (
          <>
            {/* Apple Wallet Style Balance Card */}
            <div className="bg-[#1e1e24] text-white p-4 rounded-[26px] shadow-lg space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">Available Bank Balance</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30 shrink-0">
                  Live
                </span>
              </div>

              <div>
                <div className="text-2xl sm:text-3xl font-black tracking-tight text-white tabular-nums">
                  {formatRupee(availableBalance)}
                </div>
                <div className="text-xs text-stone-300 mt-0.5 tabular-nums">
                  Cleared Bank: <strong className="text-white">{formatRupee(totalBankBalance)}</strong>
                  {pendingChequesTotal > 0 && (
                    <span className="text-amber-300 ml-1.5">
                      (-{formatRupee(pendingChequesTotal)} cheques)
                    </span>
                  )}
                </div>
              </div>

              {/* iOS Button Strip */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsQuickExpenseModalOpen(true)}
                  className="py-2 px-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-2xl text-xs font-black flex items-center justify-center gap-1 shadow-xs active:scale-95 transition-all"
                >
                  <Zap className="w-3.5 h-3.5 text-stone-900 shrink-0" />
                  <span className="truncate">2s Quick Entry</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAddTxInitialType('expense');
                    setIsAddTxModalOpen(true);
                  }}
                  className="py-2 px-2.5 bg-white/20 hover:bg-white/30 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1 active:scale-95 transition-all"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">Add Entry</span>
                </button>
              </div>
            </div>

            {/* Inflow vs Outflow Mini Widgets */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3.5 rounded-[22px] border border-black/5 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-[#8e8e93]">
                  <span className="font-bold text-[10px] uppercase">Income</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="text-base sm:text-lg font-black text-emerald-700 tabular-nums">
                  {formatRupee(currentMonthIncome)}
                </div>
                <div className="text-[10px] text-[#8e8e93]">This month</div>
              </div>

              <div className="bg-white p-3.5 rounded-[22px] border border-black/5 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-[#8e8e93]">
                  <span className="font-bold text-[10px] uppercase">Expenses</span>
                  <ArrowDownLeft className="w-3.5 h-3.5 text-rose-600" />
                </div>
                <div className="text-base sm:text-lg font-black text-rose-700 tabular-nums">
                  {formatRupee(currentMonthExpenses)}
                </div>
                <div className="text-[10px] text-[#8e8e93]">Total outflows</div>
              </div>
            </div>

            {/* Site Supervisor Daily Checklist Card */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-bold text-[#8e8e93] uppercase tracking-wider">
                  Site Supervisor Checklist
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                  {checklistItems.filter((i) => i.completed).length} / {checklistItems.length} Done
                </span>
              </div>

              <div className="bg-white rounded-[22px] border border-black/5 shadow-xs divide-y divide-black/5 overflow-hidden text-xs">
                {checklistItems.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => toggleChecklistItem(item.id)}
                    className={`p-3 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                      item.completed ? 'bg-emerald-50/40 text-[#8e8e93]' : 'hover:bg-stone-50 text-[#1c1c1e]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-xs ${
                          item.completed ? 'bg-emerald-600 text-white shadow-2xs' : 'border border-stone-300 bg-stone-50'
                        }`}
                      >
                        {item.completed && '✓'}
                      </div>
                      <div className="truncate">
                        <span className={`block truncate ${item.completed ? 'line-through text-[#8e8e93]' : 'font-semibold'}`}>
                          {item.title}
                        </span>
                        <span className="text-[10px] text-[#8e8e93] block">
                          {item.shift} • {item.assignedTo || 'Site Team'}
                        </span>
                      </div>
                    </div>

                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-stone-100 text-[#8e8e93] font-bold uppercase shrink-0">
                      {item.priority}
                    </span>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => openFullPage('labour-attendance')}
                  className="w-full p-2.5 text-center text-xs font-bold text-emerald-800 hover:bg-emerald-50/50 transition-colors flex items-center justify-center gap-1"
                >
                  <span>Open Full Labour &amp; Operations</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Gold & Car Loans + Banks Inset Grouped Section */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#8e8e93] px-2 uppercase tracking-wider">
                Liabilities &amp; Accounts
              </span>
              <div className="bg-white rounded-[22px] border border-black/5 shadow-xs divide-y divide-black/5 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => setMobileScreen('loans')}
                  className="w-full p-3.5 flex items-center justify-between text-left hover:bg-stone-50 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold shrink-0">
                      <Coins className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-[#1c1c1e] truncate">Total Loans Balance</div>
                      <div className="text-[10px] text-[#8e8e93]">{loans.length} active loans</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-black text-[#1c1c1e] tabular-nums">
                      {formatRupee(totalLoanOutstanding)}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#8e8e93]" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileScreen('banks')}
                  className="w-full p-3.5 flex items-center justify-between text-left hover:bg-stone-50 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold shrink-0">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-[#1c1c1e] truncate">Cash &amp; Bank Accounts</div>
                      <div className="text-[10px] text-[#8e8e93]">{accounts.length} active accounts</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-black text-[#1c1c1e] tabular-nums">{formatRupee(cashInHand)}</span>
                    <ChevronRight className="w-4 h-4 text-[#8e8e93]" />
                  </div>
                </button>
              </div>
            </div>

            {/* Transactions Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-bold text-[#8e8e93] uppercase tracking-wider">
                  Recent Transactions
                </span>
                <button
                  type="button"
                  onClick={() => setMobileScreen('ledger')}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  See All
                </button>
              </div>

              <div className="bg-white rounded-[22px] border border-black/5 shadow-xs divide-y divide-black/5 overflow-hidden text-xs">
                {filteredTxList.slice(0, 6).map((tx) => (
                  <div key={tx.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          tx.type === 'income'
                            ? 'bg-emerald-50 text-emerald-700'
                            : tx.type === 'transfer'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-rose-50 text-rose-700'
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
                        <div className="font-bold text-[#1c1c1e] truncate">
                          {tx.paidTo || tx.description || tx.category}
                        </div>
                        <div className="text-[10px] text-[#8e8e93] flex items-center gap-1.5">
                          <span>{formatDateDisplay(tx.date)}</span>
                          <span>•</span>
                          <span className="capitalize truncate">{tx.paymentMethod || 'manual'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`font-black tabular-nums ${
                          tx.type === 'income'
                            ? 'text-emerald-600'
                            : tx.type === 'transfer'
                            ? 'text-sky-600'
                            : 'text-[#1c1c1e]'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'} {formatRupee(tx.amount)}
                      </div>
                      <span className="text-[10px] text-[#8e8e93]">{tx.category}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {mobileScreen === 'ledger' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-black text-[#1c1c1e]">Ledger ({filteredTxList.length})</h2>
              <button
                type="button"
                onClick={() => openFullPage('transactions')}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                Open Full Ledger →
              </button>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8e8e93] absolute left-3 top-2.5" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Search payee, category, note..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-black/10 text-xs outline-none"
              />
            </div>
            <div className="bg-white rounded-[22px] border border-black/5 shadow-xs divide-y divide-black/5 overflow-hidden text-xs">
              {filteredTxList.slice(0, 20).map((tx) => (
                <div key={tx.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-[#1c1c1e] truncate">
                      {tx.paidTo || tx.description || tx.category}
                    </div>
                    <div className="text-[10px] text-[#8e8e93]">
                      {formatDateDisplay(tx.date)} • {tx.category}
                    </div>
                  </div>
                  <div
                    className={`font-black tabular-nums shrink-0 ${
                      tx.type === 'income'
                        ? 'text-emerald-600'
                        : tx.type === 'transfer'
                        ? 'text-sky-600'
                        : 'text-[#1c1c1e]'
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
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-black text-[#1c1c1e]">Banks &amp; Cash</h2>
              <button
                type="button"
                onClick={() => openFullPage('bank-accounts')}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                Full View →
              </button>
            </div>
            <div className="bg-white rounded-[22px] border border-black/5 shadow-xs divide-y divide-black/5 overflow-hidden text-xs">
              {accounts.map((acc) => (
                <div key={acc.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-[#1c1c1e] truncate">{acc.name}</div>
                    <div className="text-[10px] text-[#8e8e93] uppercase">
                      {acc.bankName} · {acc.accountType}
                    </div>
                  </div>
                  <div className="font-black text-[#1c1c1e] tabular-nums shrink-0">
                    {formatRupee(acc.currentBalance)}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setIsTransferModalOpen(true)}
              className="w-full py-2.5 rounded-2xl bg-[#1e1e24] text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Transfer Between Accounts</span>
            </button>
          </div>
        )}

        {mobileScreen === 'loans' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-black text-[#1c1c1e]">Active Loans ({loans.length})</h2>
              <button
                type="button"
                onClick={() => openFullPage('loans')}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                Full Loans →
              </button>
            </div>
            <div className="bg-white rounded-[22px] border border-black/5 shadow-xs divide-y divide-black/5 overflow-hidden text-xs">
              {loans.map((l) => (
                <div key={l.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-[#1c1c1e] truncate">{l.bankName}</div>
                    <div className="text-[10px] text-[#8e8e93] capitalize">
                      {l.type} loan · {l.interestRate}% p.a.
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-black text-[#1c1c1e] tabular-nums">
                      {formatRupee(l.outstandingPrincipal)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsLoanPaymentModalOpen(true)}
                      className="text-[10px] font-bold text-blue-600 hover:underline"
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
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-black text-[#1c1c1e]">Private Vault</h2>
              <button
                type="button"
                onClick={() => openFullPage('private-vault')}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                Full Vault →
              </button>
            </div>
            {!isPrivateVaultUnlocked ? (
              <div className="bg-white rounded-[22px] border border-black/5 p-5 text-center space-y-3">
                <Lock className="w-8 h-8 text-[#1c1c1e] mx-auto" />
                <div className="text-xs font-bold text-[#1c1c1e]">Vault Locked</div>
                <p className="text-[11px] text-[#8e8e93]">
                  Unlock with your 4-digit PIN to inspect private reserves and confidential logs.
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
              <div className="bg-white rounded-[22px] border border-black/5 shadow-xs divide-y divide-black/5 overflow-hidden text-xs">
                {privateTxs.length === 0 ? (
                  <div className="p-5 text-center text-[#8e8e93]">No private entries recorded.</div>
                ) : (
                  privateTxs.slice(0, 10).map((tx) => (
                    <div key={tx.id} className="p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-[#1c1c1e] truncate">{tx.description}</div>
                        <div className="text-[10px] text-[#8e8e93]">{tx.category}</div>
                      </div>
                      <div className="font-black text-rose-600 tabular-nums shrink-0">
                        {formatRupee(tx.amount)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Safe padding for bottom bar */}
        <div className="h-20" />
      </div>

      {/* 4. Cupertino Translucent Bottom Tab Bar with Center Elevated Button */}
      <div className="bg-white/85 backdrop-blur-2xl border-t border-black/10 px-2 py-2 flex items-center justify-around z-20 shrink-0 relative">
        <button
          type="button"
          onClick={() => setMobileScreen('summary')}
          className={`flex flex-col items-center justify-center py-1 px-2 text-[10px] font-bold ${
            mobileScreen === 'summary' ? 'text-blue-600' : 'text-[#8e8e93]'
          }`}
        >
          <Gem className="w-5 h-5" />
          <span className="mt-0.5">Summary</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileScreen('ledger')}
          className={`flex flex-col items-center justify-center py-1 px-2 text-[10px] font-bold ${
            mobileScreen === 'ledger' ? 'text-blue-600' : 'text-[#8e8e93]'
          }`}
        >
          <Layers className="w-5 h-5" />
          <span className="mt-0.5">Ledger</span>
        </button>

        {/* Center Elevated Quick Add Button */}
        <button
          type="button"
          onClick={() => setIsQuickExpenseModalOpen(true)}
          className="w-12 h-12 -mt-5 rounded-full bg-[#1e1e24] text-amber-300 flex items-center justify-center shadow-lg active:scale-95 transition-transform border-4 border-[#f2f2f7] shrink-0"
          title="Log 2-Sec Expense"
        >
          <Plus className="w-6 h-6 stroke-[3]" />
        </button>

        <button
          type="button"
          onClick={() => setMobileScreen('loans')}
          className={`flex flex-col items-center justify-center py-1 px-2 text-[10px] font-bold ${
            mobileScreen === 'loans' ? 'text-blue-600' : 'text-[#8e8e93]'
          }`}
        >
          <Coins className="w-5 h-5" />
          <span className="mt-0.5">Loans</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileScreen('vault')}
          className={`flex flex-col items-center justify-center py-1 px-2 text-[10px] font-bold ${
            mobileScreen === 'vault' ? 'text-blue-600' : 'text-[#8e8e93]'
          }`}
        >
          <Lock className="w-5 h-5" />
          <span className="mt-0.5">Vault</span>
        </button>
      </div>

      {/* 5. iOS Home Indicator Bar */}
      <div className="bg-white/85 py-1.5 flex items-center justify-center shrink-0">
        <div className="w-32 h-1 rounded-full bg-black/80" />
      </div>
    </div>
  );
};
