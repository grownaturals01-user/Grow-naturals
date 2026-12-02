import React, { useState } from 'react';
import {
  Lock,
  Unlock,
  ShieldCheck,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Eye,
  EyeOff,
  Clock,
  KeyRound,
  Plus,
  Search,
  Filter,
  Calendar,
  Tag,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  FileText,
  DollarSign,
  ChevronRight,
  Info,
  Pencil,
  Trash2,
  CheckCircle2,
  Layers,
  ArrowRightLeft,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import { PRIVATE_CATEGORIES } from '../../data/initialData';
import { PrivacyLevel, Transaction } from '../../types/finance';
import { RightDrawerModal } from '../Common/RightDrawerModal';
import { EditExpenseModal } from '../IncomeExpense/EditExpenseModal';
import { CustomDropdown } from '../Common/CustomDropdown';
import {
  PASTEL_KPI_THEMES,
  PASTEL_TONE_SEQUENCE,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  NEUTRAL_PILL_BTN,
  EDIT_CIRCLE_BTN,
  DELETE_CIRCLE_BTN,
} from '../../utils/cardTheme';

export const PrivateVaultView: React.FC = () => {
  const {
    isPrivateVaultUnlocked,
    unlockPrivateVault,
    lockPrivateVault,
    vaultPin,
    setNewPrivatePin,
    autoLockCountdown,
    secretWallet,
    fundSecretWallet,
    addPrivateExpense,
    transactions,
    accounts,
    deleteTransaction,
  } = useFinance();

  // Unlock gate states
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Fund Wallet Modal state
  const [isFundModalOpen, setIsFundModalOpen] = useState(false);
  const [fundFromAccId, setFundFromAccId] = useState(accounts[0]?.id || '');
  const [fundAmount, setFundAmount] = useState('');
  const [fundNote, setFundNote] = useState('Secret Wallet Reserve Top-up');

  // Add Private Expense Modal state
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState(PRIVATE_CATEGORIES[0].category);
  const [expSubcategory, setExpSubcategory] = useState(PRIVATE_CATEGORIES[0].subcategories[0]);
  const [expAccountId, setExpAccountId] = useState('wallet_secret_1'); // default to secret wallet
  const [expDescription, setExpDescription] = useState('');
  const [expPrivacyLevel, setExpPrivacyLevel] = useState<PrivacyLevel>('private_vault');
  const [expTags, setExpTags] = useState('#private');

  // Change PIN Modal state
  const [isChangePinModalOpen, setIsChangePinModalOpen] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [changePinError, setChangePinError] = useState('');
  const [changePinSuccess, setChangePinSuccess] = useState('');

  // Edit Transaction state
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [privacyFilter, setPrivacyFilter] = useState<'all' | PrivacyLevel>('all');

  // If vault is locked, display the PIN keypad gate
  if (!isPrivateVaultUnlocked) {
    const handleDigit = (digit: string) => {
      if (pinInput.length < 4) {
        const next = pinInput + digit;
        setPinInput(next);
        setPinError('');
        if (next.length === 4) {
          const ok = unlockPrivateVault(next);
          if (!ok) {
            setPinError('Invalid PIN code. Please try again.');
            setTimeout(() => setPinInput(''), 400);
          }
        }
      }
    };

    return (
      <div className="max-w-xl mx-auto py-6 sm:py-12 px-1 sm:px-4 space-y-6">
        <div className="bg-white p-5 sm:p-10 rounded-[26px] border border-[#ebe4d8] shadow-sm text-center space-y-6">
          <div className="w-20 h-20 rounded-3xl bg-[#111115] text-[#fbf3e1] mx-auto flex items-center justify-center shadow-sm">
            <Lock className="w-10 h-10" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-[#262422] font-serif">Private Vault & Secret Wallet</h2>
            <p className="text-xs text-[#78716c] mt-2 max-w-md mx-auto leading-relaxed">
              Track sensitive personal expenses, gifts, and investments privately. Transactions are masked on the main dashboard and isolated behind this encrypted vault.
            </p>
          </div>

          {/* PIN Digits */}
          <div className="flex items-center justify-center gap-4 py-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`w-5 h-5 rounded-full transition-all duration-200 ${
                  pinInput.length > idx
                    ? 'bg-[#111115] ring-4 ring-[#fbf3e1] scale-110'
                    : 'bg-[#e7e0d5] scale-95'
                }`}
              />
            ))}
          </div>

          {pinError ? (
            <div className="text-xs font-bold text-[#9b2c43] bg-[#fdecef] border border-[#f6cad3] py-1.5 px-3 rounded-full inline-block">
              {pinError}
            </div>
          ) : (
            <div className="text-xs text-[#6b655e] flex items-center justify-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#6b5122]" />
              <span>Default PIN: <strong className="text-[#1e1e24]">{vaultPin}</strong></span>
            </div>
          )}

          {/* Keypad */}
          <div className="grid grid-cols-3 gap-3 max-w-[280px] mx-auto">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
              <button
                key={n}
                onClick={() => handleDigit(n)}
                className="h-14 rounded-2xl bg-[#fdfbf8] hover:bg-[#fbf3e1] active:scale-95 border border-[#ebe4d8] font-extrabold text-xl text-[#1e1e24] transition-all flex items-center justify-center shadow-2xs"
              >
                {n}
              </button>
            ))}
            <button
              onClick={() => {
                setPinInput('');
                setPinError('');
              }}
              className="h-14 rounded-2xl bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] active:scale-95 text-xs font-bold text-[#6b655e] transition-all flex items-center justify-center"
            >
              Clear
            </button>
            <button
              onClick={() => handleDigit('0')}
              className="h-14 rounded-2xl bg-[#fdfbf8] hover:bg-[#fbf3e1] active:scale-95 border border-[#ebe4d8] font-extrabold text-xl text-[#1e1e24] transition-all flex items-center justify-center shadow-2xs"
            >
              0
            </button>
            <button
              onClick={() => setPinInput((p) => p.slice(0, -1))}
              className="h-14 rounded-2xl bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] active:scale-95 text-xs font-bold text-[#6b655e] transition-all flex items-center justify-center"
            >
              ⌫
            </button>
          </div>

          <div className="pt-4 border-t border-[#ece5db] grid grid-cols-1 sm:grid-cols-3 gap-2 text-left">
            <div className="bg-[#faf7f2] p-2.5 rounded-xl border border-[#ece5db]">
              <div className="text-[10px] text-[#78716c] font-semibold">🔒 PIN Protected</div>
              <div className="text-xs font-bold text-[#262422] mt-0.5">Isolated Layer</div>
            </div>
            <div className="bg-[#faf7f2] p-2.5 rounded-xl border border-[#ece5db]">
              <div className="text-[10px] text-[#78716c] font-semibold">🛡️ Zero Double-Count</div>
              <div className="text-xs font-bold text-[#262422] mt-0.5">Audit Integrity</div>
            </div>
            <div className="bg-[#faf7f2] p-2.5 rounded-xl border border-[#ece5db]">
              <div className="text-[10px] text-[#78716c] font-semibold">⏱️ Auto Lock</div>
              <div className="text-xs font-bold text-[#262422] mt-0.5">60s Inactivity</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Filtered transactions for Private Vault
  // Show transactions marked as private_vault or hidden_details, or paid from Secret Wallet
  const privateTransactions = transactions.filter((t) => {
    const isSecret = t.isPrivate || t.privacyLevel === 'private_vault' || t.privacyLevel === 'hidden_details' || t.accountId === 'wallet_secret_1';
    if (!isSecret) return false;

    if (privacyFilter !== 'all' && t.privacyLevel !== privacyFilter) return false;
    if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchDesc = t.description?.toLowerCase().includes(q);
      const matchCat = t.category?.toLowerCase().includes(q);
      const matchSub = t.subcategory?.toLowerCase().includes(q);
      if (!matchDesc && !matchCat && !matchSub) return false;
    }

    return true;
  });

  const totalPrivateSpent = privateTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  // Handle Fund Secret Wallet Submit
  const handleFundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(fundAmount);
    if (!amt || amt <= 0) return;
    fundSecretWallet(fundFromAccId, amt, fundNote);
    setFundAmount('');
    setIsFundModalOpen(false);
  };

  // Handle Add Private Expense Submit
  const handleAddPrivateExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(expAmount);
    if (!amt || amt <= 0) return;

    addPrivateExpense(
      amt,
      expCategory,
      expSubcategory,
      expAccountId,
      expDescription,
      expPrivacyLevel,
      expTags ? expTags.split(' ').filter(Boolean) : ['#private']
    );

    setExpAmount('');
    setExpDescription('');
    setIsAddExpenseModalOpen(false);
  };

  // Handle Change PIN Submit
  const handleChangePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setChangePinError('');
    setChangePinSuccess('');

    if (newPinInput.length !== 4 || !/^\d{4}$/.test(newPinInput)) {
      setChangePinError('New PIN must be exactly 4 digits.');
      return;
    }
    if (newPinInput !== confirmPinInput) {
      setChangePinError('New PIN and confirmation do not match.');
      return;
    }

    const success = setNewPrivatePin(currentPinInput, newPinInput);
    if (!success) {
      setChangePinError('Current PIN is incorrect.');
    } else {
      setChangePinSuccess('PIN updated successfully!');
      setTimeout(() => {
        setIsChangePinModalOpen(false);
        setCurrentPinInput('');
        setNewPinInput('');
        setConfirmPinInput('');
        setChangePinSuccess('');
      }, 1200);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Unlocked Vault Bar */}
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] p-5 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <Unlock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-extrabold text-[#1e1e24]">Private Vault &amp; Secret Wallet</h2>
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${PASTEL_KPI_THEMES.mint.pill}`}>
                Active Session
              </span>
            </div>
            <p className="text-xs text-[#6b655e] mt-0.5">
              Secure isolated tracking. Transactions hidden from public reports and dashboards.
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto">
          {/* Countdown Pill */}
          <div className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 ${PASTEL_KPI_THEMES.cream.pill}`}>
            <Clock className="w-3.5 h-3.5" />
            <span>Locking in <strong className="font-mono">{autoLockCountdown}s</strong></span>
          </div>

          <button
            onClick={() => setIsChangePinModalOpen(true)}
            className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5`}
          >
            <KeyRound className="w-3.5 h-3.5 text-[#6b5122]" />
            <span>Change PIN</span>
          </button>

          <button
            onClick={lockPrivateVault}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors flex items-center gap-1.5 ${PASTEL_KPI_THEMES.rose.pill} hover:bg-[#fbe0e5]`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock Now</span>
          </button>
        </div>
      </div>

      {/* Secret Wallet Ledger & Actions Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Dedicated Secret Wallet */}
        <div className={`lg:col-span-2 ${SECTION_CARD}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={HEADER_ICON_BOX}>
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">Dedicated Secret Wallet</h3>
                <p className="text-xs text-[#6b655e]">
                  Funded from SBI/HDFC/Cash with zero double-counting
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsFundModalOpen(true)}
                className={`px-3.5 py-1.5 rounded-full font-bold text-xs transition-colors flex items-center gap-1.5 ${PASTEL_KPI_THEMES.sky.pill} hover:opacity-90`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>+ Fund Wallet</span>
              </button>
              <button
                onClick={() => setIsAddExpenseModalOpen(true)}
                className={`px-3.5 py-1.5 rounded-full font-bold text-xs transition-colors flex items-center gap-1.5 ${PASTEL_KPI_THEMES.rose.pill} hover:opacity-90`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Secret Expense</span>
              </button>
            </div>
          </div>

          {/* The 4-Column Secret Wallet Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Opening Balance */}
            <div className={`${PASTEL_KPI_THEMES.cream.card} p-4 rounded-[20px] flex flex-col justify-between gap-2`}>
              <span className={`text-[11px] font-bold ${PASTEL_KPI_THEMES.cream.title}`}>Opening Balance</span>
              <div className={`text-lg font-black tabular-nums ${PASTEL_KPI_THEMES.cream.value}`}>
                {formatRupee(secretWallet.openingBalance)}
              </div>
              <span className={`text-[11px] ${PASTEL_KPI_THEMES.cream.sub}`}>Initial Reserve</span>
            </div>

            {/* Money Added */}
            <div className={`${PASTEL_KPI_THEMES.mint.card} p-4 rounded-[20px] flex flex-col justify-between gap-2`}>
              <span className={`text-[11px] font-bold ${PASTEL_KPI_THEMES.mint.title}`}>Money Added</span>
              <div className={`text-lg font-black tabular-nums ${PASTEL_KPI_THEMES.mint.value}`}>
                +{formatRupee(secretWallet.totalFunded)}
              </div>
              <span className={`text-[11px] ${PASTEL_KPI_THEMES.mint.sub}`}>From Bank / Cash</span>
            </div>

            {/* Private Expenses */}
            <div className={`${PASTEL_KPI_THEMES.rose.card} p-4 rounded-[20px] flex flex-col justify-between gap-2`}>
              <span className={`text-[11px] font-bold ${PASTEL_KPI_THEMES.rose.title}`}>Private Expenses</span>
              <div className={`text-lg font-black tabular-nums ${PASTEL_KPI_THEMES.rose.value}`}>
                -{formatRupee(secretWallet.totalSpent)}
              </div>
              <span className={`text-[11px] ${PASTEL_KPI_THEMES.rose.sub}`}>Discreet Spending</span>
            </div>

            {/* Closing Balance */}
            <div className={`${PASTEL_KPI_THEMES.lavender.card} p-4 rounded-[20px] flex flex-col justify-between gap-2`}>
              <span className={`text-[11px] font-bold ${PASTEL_KPI_THEMES.lavender.title}`}>Closing Balance</span>
              <div className={`text-lg font-black tabular-nums ${PASTEL_KPI_THEMES.lavender.value}`}>
                {formatRupee(secretWallet.currentBalance)}
              </div>
              <span className={`text-[11px] ${PASTEL_KPI_THEMES.lavender.sub}`}>Available Liquid</span>
            </div>
          </div>

          {/* Important Double Counting Notice */}
          <div className="bg-[#fdfbf8] p-3.5 rounded-[20px] border border-[#ebe4d8] flex items-center gap-3 text-xs text-[#6b655e]">
            <Info className="w-4 h-4 text-[#6b5122] shrink-0" />
            <span>
              <strong className="text-[#1e1e24]">Accounting Rule:</strong> Transferring money from SBI, HDFC or Cash into this wallet is classified as an <em>Inter-Account Transfer</em>, not an expense. Your net worth is preserved until actual expenses are recorded.
            </span>
          </div>
        </div>

        {/* Card 2: 3 Privacy Levels Overview */}
        <div className={`${SECTION_CARD} flex flex-col justify-between`}>
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-5 h-5 text-[#482a82]" />
              <h3 className="text-sm font-extrabold text-[#1e1e24]">3 Privacy Protection Levels</h3>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className={`p-3 rounded-[20px] ${PASTEL_KPI_THEMES.mint.card}`}>
                <div className={`font-bold flex items-center gap-1.5 ${PASTEL_KPI_THEMES.mint.title}`}>
                  <span>🟢 Normal</span>
                </div>
                <p className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.mint.sub}`}>
                  Visible in standard reports and general transaction logs.
                </p>
              </div>

              <div className={`p-3 rounded-[20px] ${PASTEL_KPI_THEMES.cream.card}`}>
                <div className={`font-bold flex items-center gap-1.5 ${PASTEL_KPI_THEMES.cream.title}`}>
                  <span>🟡 Hidden Details</span>
                </div>
                <p className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.cream.sub}`}>
                  Included in financial totals, but description and category masked (••••••••).
                </p>
              </div>

              <div className={`p-3 rounded-[20px] ${PASTEL_KPI_THEMES.rose.card}`}>
                <div className={`font-bold flex items-center gap-1.5 ${PASTEL_KPI_THEMES.rose.title}`}>
                  <span>🔴 Private Vault</span>
                </div>
                <p className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.rose.sub}`}>
                  Accessible only inside this vault after 4-digit PIN verification.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#ebe4d8] text-[11px] text-[#6b655e] flex items-center justify-between">
            <span>Active Private Entries:</span>
            <strong className="text-[#1e1e24]">{privateTransactions.length} records</strong>
          </div>
        </div>
      </div>

      {/* Private Category Breakdown */}
      <div className={KPI_STRIP_WRAPPER}>
        <div className="space-y-3">
          <h3 className="text-xs font-extrabold text-[#1e1e24] uppercase tracking-wider flex items-center gap-2 px-1">
            <Sparkles className="w-4 h-4 text-[#6b5122]" />
            <span>Private Categories Spending Breakdown</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {PRIVATE_CATEGORIES.map((cat, idx) => {
              const catTotal = privateTransactions
                .filter((t) => t.category === cat.category && t.type === 'expense')
                .reduce((s, t) => s + t.amount, 0);

              const tone = PASTEL_TONE_SEQUENCE[idx % PASTEL_TONE_SEQUENCE.length];
              const theme = PASTEL_KPI_THEMES[tone];

              return (
                <div
                  key={cat.category}
                  onClick={() => setCategoryFilter(categoryFilter === cat.category ? 'all' : cat.category)}
                  className={`p-3.5 rounded-[20px] transition-all cursor-pointer ${
                    categoryFilter === cat.category
                      ? 'ring-2 ring-[#111115]'
                      : ''
                  } ${theme.card}`}
                >
                  <div className={`text-[11px] font-bold truncate ${theme.title}`}>{cat.category}</div>
                  <div className={`text-sm font-black tabular-nums mt-1 truncate ${theme.value}`}>
                    {formatRupee(catTotal)}
                  </div>
                  <div className={`text-[10px] mt-0.5 truncate ${theme.sub}`}>
                    {cat.subcategories.slice(0, 2).join(', ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Private Transactions Ledger */}
      <div className={SECTION_CARD}>
        {/* Header & Filter Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">Private Expense &amp; Transfer History</h3>
            <p className="text-xs text-[#6b655e]">
              Total Private Transactions: {privateTransactions.length} | Total Spent: {formatRupee(totalPrivateSpent)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#78716c]" />
              <input
                type="text"
                placeholder="Search private items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#f4efe8] border border-[#ece5db] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1e1e24]"
              />
            </div>

            {/* Category Filter */}
            <div className="flex-1 min-w-[140px] sm:flex-none sm:w-40">
              <CustomDropdown
                value={categoryFilter}
                options={[
                  { value: 'all', label: 'All Categories' },
                  ...PRIVATE_CATEGORIES.map((c) => ({ value: c.category, label: c.category })),
                ]}
                onChange={(val) => setCategoryFilter(val)}
                align="right"
                buttonClassName="py-1.5"
              />
            </div>

            {/* Privacy Level Filter */}
            <div className="flex-1 min-w-[140px] sm:flex-none sm:w-44">
              <CustomDropdown
                value={privacyFilter}
                options={[
                  { value: 'all', label: 'All Privacy Levels' },
                  { value: 'private_vault', label: '🔴 Private Vault' },
                  { value: 'hidden_details', label: '🟡 Hidden Details' },
                  { value: 'normal', label: '🟢 Normal' },
                ]}
                onChange={(val) => setPrivacyFilter(val as any)}
                align="right"
                buttonClassName="py-1.5"
              />
            </div>
          </div>
        </div>

        {/* Transaction Table / List */}
        {privateTransactions.length === 0 ? (
          <div className="text-center py-12 bg-[#faf7f2] rounded-2xl border border-dashed border-[#ece5db] space-y-2">
            <Lock className="w-8 h-8 text-[#a8a29e] mx-auto" />
            <div className="text-xs font-bold text-[#262422]">No private transactions found</div>
            <p className="text-[11px] text-[#78716c]">
              Click "+ Secret Expense" above to record sensitive personal transactions.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#ece5db] text-[#78716c] font-bold text-[10px] uppercase tracking-wider">
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Details / Vendor</th>
                  <th className="py-3 px-3">Paid From</th>
                  <th className="py-3 px-3">Privacy Level</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ece5db]/60">
                {privateTransactions.map((tx) => {
                  const paidFromAcc = accounts.find((a) => a.id === tx.accountId);
                  const isSecretWallet = tx.accountId === 'wallet_secret_1';

                  const badgeConfig = {
                    private_vault: { label: 'Private Vault', color: 'bg-rose-100 text-rose-800' },
                    hidden_details: { label: 'Hidden Details', color: 'bg-amber-100 text-amber-800' },
                    normal: { label: 'Normal', color: 'bg-emerald-100 text-emerald-800' },
                  }[tx.privacyLevel || 'private_vault'];

                  return (
                    <tr key={tx.id} className="hover:bg-[#faf7f2] transition-colors group">
                      <td className="py-3 px-3 whitespace-nowrap font-medium text-[#78716c]">
                        {formatDateDisplay(tx.date)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-bold text-[#262422]">{tx.category}</span>
                        {tx.subcategory && (
                          <span className="block text-[10px] text-[#78716c]">{tx.subcategory}</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[#262422]">{tx.description}</div>
                        {tx.tags && tx.tags.length > 0 && (
                          <div className="flex gap-1 mt-0.5">
                            {tx.tags.map((t) => (
                              <span key={t} className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${PASTEL_KPI_THEMES.cream.pill}`}>
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-bold text-[#262422]">
                          {isSecretWallet ? '🔐 Secret Wallet' : paidFromAcc?.name || 'Bank Account'}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${badgeConfig.color}`}>
                          {badgeConfig.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold whitespace-nowrap">
                        <span className={tx.type === 'expense' ? 'text-rose-700' : 'text-blue-700'}>
                          {tx.type === 'expense' ? '-' : '+'}
                          {formatRupee(tx.amount)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setEditingTx(tx)}
                            className={EDIT_CIRCLE_BTN}
                            title="Edit Private Transaction"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('Delete this private transaction?')) {
                                deleteTransaction(tx.id);
                              }
                            }}
                            className={DELETE_CIRCLE_BTN}
                            title="Delete Transaction"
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
        )}
      </div>

      {/* Drawer: Fund Secret Wallet */}
      <RightDrawerModal
        isOpen={isFundModalOpen}
        onClose={() => setIsFundModalOpen(false)}
        title="Fund Dedicated Secret Wallet"
        subtitle="Inter-account transfer from Bank or Cash (No Double Counting)"
        defaultWidth="wide"
      >
        <form onSubmit={handleFundSubmit} className="space-y-5">
          <div className={`${PASTEL_KPI_THEMES.cream.card} p-4 rounded-[20px] text-xs space-y-1`}>
            <div className={`font-bold ${PASTEL_KPI_THEMES.cream.title}`}>Zero Double-Counting Guarantee</div>
            <p className={`text-[11px] ${PASTEL_KPI_THEMES.cream.sub}`}>
              Funding your secret wallet moves money out of your selected bank/cash account into the secret wallet. This is recorded as an Account Transfer, so it will <strong>not</strong> inflate your monthly expense figures.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1e1e24] mb-1.5">Transfer From Account</label>
            <CustomDropdown
              value={fundFromAccId}
              onChange={(val) => setFundFromAccId(val)}
              options={accounts.map((acc) => ({
                value: acc.id,
                label: acc.name,
                description: `Balance: ${formatRupee(acc.currentBalance)}`,
                badge: acc.accountType
              }))}
              placeholder="Select account..."
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1e1e24] mb-1.5">Amount to Add (₹)</label>
            <input
              type="number"
              step="any"
              required
              placeholder="e.g. 20000"
              value={fundAmount}
              onChange={(e) => setFundAmount(e.target.value)}
              className="w-full p-3 text-base font-mono font-bold bg-white border border-[#ebe4d8] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#111115]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1e1e24] mb-1.5">Transfer Note / Memo</label>
            <input
              type="text"
              value={fundNote}
              onChange={(e) => setFundNote(e.target.value)}
              className="w-full p-3 text-xs bg-white border border-[#ebe4d8] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#111115]"
            />
          </div>

          <div className="p-3.5 rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8] space-y-1 text-xs">
            <div className="flex justify-between text-[#6b655e]">
              <span>Current Secret Wallet Balance:</span>
              <span className="font-mono font-bold">{formatRupee(secretWallet.currentBalance)}</span>
            </div>
            <div className="flex justify-between text-[#1d5235] font-bold">
              <span>New Projected Balance:</span>
              <span className="font-mono">
                {formatRupee(secretWallet.currentBalance + (parseFloat(fundAmount) || 0))}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-[#ebe4d8]">
            <button
              type="button"
              onClick={() => setIsFundModalOpen(false)}
              className={NEUTRAL_PILL_BTN}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={DARK_CTA_PILL}
            >
              Confirm Transfer
            </button>
          </div>
        </form>
      </RightDrawerModal>

      {/* Drawer: Add Secret Expense */}
      <RightDrawerModal
        isOpen={isAddExpenseModalOpen}
        onClose={() => setIsAddExpenseModalOpen(false)}
        title="Record Private / Secret Expense"
        subtitle="Discreet entry hidden from public dashboard view"
        defaultWidth="wide"
      >
        <form onSubmit={handleAddPrivateExpenseSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">Amount (₹)</label>
            <input
              type="number"
              step="any"
              required
              placeholder="e.g. 5000"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              className="w-full p-3 text-base font-mono font-bold bg-[#f4efe8] border border-[#ece5db] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#1e1e24]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#262422] mb-1.5">Category</label>
              <CustomDropdown
                value={expCategory}
                onChange={(val) => {
                  setExpCategory(val);
                  const selectedCat = PRIVATE_CATEGORIES.find((c) => c.category === val);
                  if (selectedCat && selectedCat.subcategories.length > 0) {
                    setExpSubcategory(selectedCat.subcategories[0]);
                  }
                }}
                options={PRIVATE_CATEGORIES.map((c) => ({
                  value: c.category,
                  label: c.category
                }))}
                placeholder="Select category..."
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#262422] mb-1.5">Subcategory</label>
              <CustomDropdown
                value={expSubcategory}
                onChange={(val) => setExpSubcategory(val)}
                options={(PRIVATE_CATEGORIES.find((c) => c.category === expCategory)?.subcategories || []).map((sub) => ({
                  value: sub,
                  label: sub
                }))}
                placeholder="Select subcategory..."
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">Payment From</label>
            <CustomDropdown
              value={expAccountId}
              onChange={(val) => setExpAccountId(val)}
              options={[
                {
                  value: 'wallet_secret_1',
                  label: '🔐 Secret Vault Wallet',
                  description: `Balance: ${formatRupee(secretWallet.currentBalance)}`,
                  badge: 'Vault'
                },
                ...accounts.map((acc) => ({
                  value: acc.id,
                  label: acc.name,
                  description: `Balance: ${formatRupee(acc.currentBalance)}`,
                  badge: acc.accountType
                }))
              ]}
              placeholder="Select account..."
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">Confidential Description</label>
            <input
              type="text"
              placeholder="e.g. Private Gift / Confidential medical bill"
              value={expDescription}
              onChange={(e) => setExpDescription(e.target.value)}
              className="w-full p-2.5 text-xs bg-[#f4efe8] border border-[#ece5db] rounded-xl focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">Privacy Setting</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setExpPrivacyLevel('private_vault')}
                className={`p-2.5 rounded-xl border text-left text-xs font-bold transition-all ${
                  expPrivacyLevel === 'private_vault'
                    ? 'bg-rose-50 border-rose-300 text-rose-900 ring-2 ring-rose-400'
                    : 'bg-[#faf7f2] border-[#ece5db] text-[#78716c]'
                }`}
              >
                <div>🔴 Private Vault</div>
                <div className="text-[10px] font-normal text-[#78716c] mt-0.5">PIN required to see anywhere</div>
              </button>

              <button
                type="button"
                onClick={() => setExpPrivacyLevel('hidden_details')}
                className={`p-2.5 rounded-xl border text-left text-xs font-bold transition-all ${
                  expPrivacyLevel === 'hidden_details'
                    ? 'bg-amber-50 border-amber-300 text-amber-900 ring-2 ring-amber-400'
                    : 'bg-[#faf7f2] border-[#ece5db] text-[#78716c]'
                }`}
              >
                <div>🟡 Hidden Details</div>
                <div className="text-[10px] font-normal text-[#78716c] mt-0.5">Counted in total, details masked</div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">Tag</label>
            <input
              type="text"
              value={expTags}
              onChange={(e) => setExpTags(e.target.value)}
              className="w-full p-2.5 text-xs bg-[#f4efe8] border border-[#ece5db] rounded-xl focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-[#ebe4d8]">
            <button
              type="button"
              onClick={() => setIsAddExpenseModalOpen(false)}
              className={NEUTRAL_PILL_BTN}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={DARK_CTA_PILL}
            >
              Save Private Expense
            </button>
          </div>
        </form>
      </RightDrawerModal>

      {/* Drawer: Change PIN */}
      <RightDrawerModal
        isOpen={isChangePinModalOpen}
        onClose={() => setIsChangePinModalOpen(false)}
        title="Update Vault Security PIN"
        subtitle="Manage your 4-digit numeric code"
        defaultWidth="wide"
      >
        <form onSubmit={handleChangePinSubmit} className="space-y-4">
          {changePinError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-bold">
              {changePinError}
            </div>
          )}

          {changePinSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{changePinSuccess}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">Current PIN</label>
            <input
              type="password"
              maxLength={4}
              required
              placeholder="e.g. 1234"
              value={currentPinInput}
              onChange={(e) => setCurrentPinInput(e.target.value)}
              className="w-full p-3 text-center tracking-widest text-lg font-mono font-bold bg-[#f4efe8] border border-[#ece5db] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#1e1e24]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">New 4-Digit PIN</label>
            <input
              type="password"
              maxLength={4}
              required
              placeholder="••••"
              value={newPinInput}
              onChange={(e) => setNewPinInput(e.target.value)}
              className="w-full p-3 text-center tracking-widest text-lg font-mono font-bold bg-[#f4efe8] border border-[#ece5db] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#1e1e24]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#262422] mb-1.5">Confirm New PIN</label>
            <input
              type="password"
              maxLength={4}
              required
              placeholder="••••"
              value={confirmPinInput}
              onChange={(e) => setConfirmPinInput(e.target.value)}
              className="w-full p-3 text-center tracking-widest text-lg font-mono font-bold bg-[#f4efe8] border border-[#ece5db] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#1e1e24]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-[#ebe4d8]">
            <button
              type="button"
              onClick={() => setIsChangePinModalOpen(false)}
              className={NEUTRAL_PILL_BTN}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={DARK_CTA_PILL}
            >
              Update PIN Code
            </button>
          </div>
        </form>
      </RightDrawerModal>

      {/* Edit Private Transaction Modal */}
      {editingTx && (
        <EditExpenseModal
          isOpen={!!editingTx}
          onClose={() => setEditingTx(null)}
          transaction={editingTx}
        />
      )}
    </div>
  );
};
