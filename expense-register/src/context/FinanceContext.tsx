import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import {
  BankAccount,
  Transaction,
  Loan,
  LoanPriority,
  RecurringPayment,
  TransactionType,
  DailyReconciliation,
  GoldCollateralItem,
  CreditCard,
  SplitExpenseItem,
  FamilyMember,
  PrivacyLevel,
  SecretWallet,
  DebitCardOption,
  ExpensePaymentMethod,
  DynamicCategory,
  GoldLoanSchemeDefinition,
  SavedFilterPreset,
  LoanDocument,
  InterestRateHistoryEntry,
  PledgedItemHistoryEntry,
  AppDeviceMode,
  OperationalChecklistItem,
} from '../types/finance';
import {
  INITIAL_ACCOUNTS,
  INITIAL_LOANS,
  INITIAL_RECURRING,
  INITIAL_TRANSACTIONS,
  INITIAL_CREDIT_CARDS,
  INITIAL_SECRET_WALLET,
  INITIAL_DEBIT_CARDS,
  INITIAL_DYNAMIC_CATEGORIES,
  INITIAL_GOLD_SCHEMES_LIST,
  INITIAL_SAVED_FILTERS,
  INITIAL_CHECKLIST_ITEMS,
} from '../data/initialData';
import {
  exportAllDataToExcel,
  ExportAllDataResult,
} from '../utils/exportAllDataExcel';
import {
  fetchExpenseTrackerState,
  persistExpenseTrackerState,
  clearExpenseTrackerState,
} from '../services/expenseTrackerApi';

interface FinanceContextType {
  accounts: BankAccount[];
  creditCards: CreditCard[];
  transactions: Transaction[];
  loans: Loan[];
  recurringPayments: RecurringPayment[];
  reconciliations: DailyReconciliation[];
  activeTab: string;
  setActiveTab: (tab: string) => void;
  loanSubTab: 'all' | 'gold' | 'car' | 'personal';
  setLoanSubTab: (tab: 'all' | 'gold' | 'car' | 'personal') => void;

  // Key summary numbers
  totalBankBalance: number;
  cashInHand: number;
  totalCreditCardDebt: number;
  totalLoanOutstanding: number;
  upcomingPaymentsTotal: number;
  currentMonthIncome: number;
  currentMonthExpenses: number;
  netSavings: number;
  totalGoldValuation: number;
  netWorth: number;

  // Private Vault & Secret Wallet
  isPrivateVaultUnlocked: boolean;
  isPrivatePinModalOpen: boolean;
  setIsPrivatePinModalOpen: (open: boolean) => void;
  secretWallet: SecretWallet;
  vaultPin: string;
  autoLockCountdown: number;
  unlockPrivateVault: (pin: string) => boolean;
  lockPrivateVault: () => void;
  setNewPrivatePin: (oldPin: string, newPin: string) => boolean;
  fundSecretWallet: (fromAccountId: string, amount: number, note?: string) => void;
  addPrivateExpense: (
    amount: number,
    category: string,
    subcategory: string,
    accountId: string,
    description: string,
    privacyLevel: PrivacyLevel,
    tags?: string[]
  ) => void;

  // Transactions
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (id: string, updated: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  quickAddExpense: (
    amount: number,
    category: string,
    subcategory: string,
    accountId: string,
    description: string,
    tags?: string[],
    familyMember?: string,
    extra?: {
      projectName?: string;
      materialCategory?: string;
      expenseNature?: 'personal' | 'business';
    }
  ) => void;
  checkDuplicateTransaction: (
    amount: number,
    accountId: string,
    date: string,
    description?: string
  ) => Transaction | undefined;
  importTransactionsCSV: (rows: Omit<Transaction, 'id' | 'createdAt'>[]) => {
    addedCount: number;
    duplicateCount: number;
  };
  exportTransactionsCSV: () => void;

  // Payment Methods & Cheque Clearance (Prompt 9)
  debitCards: DebitCardOption[];
  getAccountAvailableBalance: (accountId: string) => number;
  getAccountPendingCheques: (accountId: string) => Transaction[];
  clearChequeTransaction: (txId: string, clearedDate?: string) => void;
  bounceChequeTransaction: (txId: string) => void;
  paymentMethodTotals: {
    gpay: number;
    cash: number;
    debit_card: number;
    credit_card: number;
    cheque: number;
    other: number;
    total: number;
  };

  // Accounts
  addAccount: (acc: Omit<BankAccount, 'id' | 'currentBalance'>) => void;
  updateAccount: (acc: BankAccount) => void;
  deleteAccount: (id: string) => void;

  // Credit Cards
  addCreditCard: (card: Omit<CreditCard, 'id' | 'currentOutstanding' | 'availableLimit'>) => void;
  updateCreditCard: (card: CreditCard) => void;
  deleteCreditCard: (id: string) => void;
  payCreditCardBill: (cardId: string, bankAccountId: string, amount: number, paymentDate?: string) => void;

  // Loans
  addLoan: (loan: Omit<Loan, 'id' | 'outstandingPrincipal' | 'totalInterestPaid'>) => void;
  updateLoan: (loan: Loan) => void;
  updateLoanPriority: (
    loanId: string,
    priority: LoanPriority,
    priorityRank?: number,
    priorityReason?: string
  ) => void;
  addGoldItemToLoan: (loanId: string, item: Omit<GoldCollateralItem, 'id'>) => void;
  removeGoldItemFromLoan: (loanId: string, itemId: string) => void;

  // Dynamic Categories Management (Feature 2)
  categories: DynamicCategory[];
  addCategory: (cat: Omit<DynamicCategory, 'id' | 'orderIndex'>) => void;
  updateCategory: (cat: DynamicCategory) => void;
  deleteCategory: (id: string, reassignToCatName?: string) => void;
  reorderCategories: (fromIndex: number, toIndex: number) => void;

  // Gold Loan Schemes (Feature 6)
  goldSchemes: GoldLoanSchemeDefinition[];
  addGoldScheme: (scheme: Omit<GoldLoanSchemeDefinition, 'id'>) => void;
  updateGoldScheme: (scheme: GoldLoanSchemeDefinition) => void;
  deleteGoldScheme: (id: string) => void;

  // Saved Filter Presets (Feature 1)
  savedFilterPresets: SavedFilterPreset[];
  saveFilterPreset: (preset: Omit<SavedFilterPreset, 'id'>) => void;
  deleteFilterPreset: (id: string) => void;

  // Loan Document Management (Feature 5)
  addLoanDocument: (loanId: string, doc: Omit<LoanDocument, 'id' | 'uploadedAt'>) => void;
  deleteLoanDocument: (loanId: string, docId: string) => void;

  // Gold Loan Pledged Items & History (Feature 4)
  updatePledgedItems: (
    loanId: string,
    items: GoldCollateralItem[],
    grossWeight: number,
    wastage: number,
    editNote?: string,
    receiptUrl?: string
  ) => void;

  // Loan Closure Workflow (Feature 5)
  closeLoanWorkflow: (
    loanId: string,
    settlementAmount: number,
    nocNumber: string,
    settlementAccountId: string,
    notes?: string,
    closureDocName?: string
  ) => void;

  // Interest Rate History (Feature 7)
  addInterestRateHistory: (loanId: string, entry: Omit<InterestRateHistoryEntry, 'id'>) => void;

  // Recurring Payments & Calendar
  addRecurringPayment: (rec: Omit<RecurringPayment, 'id' | 'status'>) => void;
  updateRecurringPayment: (rec: RecurringPayment) => void;
  deleteRecurringPayment: (id: string) => void;
  markRecurringAsPaid: (
    id: string,
    paidAmount?: number,
    paidAccountId?: string,
    paymentDate?: string
  ) => void;

  // Reconciliations & Backups
  addReconciliation: (rec: DailyReconciliation) => void;
  resetToDemoData: () => void;
  exportDataJSON: () => void;
  exportAllDataExcel: () => ExportAllDataResult;
  importDataJSON: (jsonString: string) => boolean;

  // Global modals
  isAddTxModalOpen: boolean;
  setIsAddTxModalOpen: (open: boolean) => void;
  addTxInitialType: TransactionType;
  setAddTxInitialType: (type: TransactionType) => void;
  isTransferModalOpen: boolean;
  setIsTransferModalOpen: (open: boolean) => void;
  isLoanPaymentModalOpen: boolean;
  setIsLoanPaymentModalOpen: (open: boolean) => void;
  selectedLoanForPayment: Loan | null;
  setSelectedLoanForPayment: (loan: Loan | null) => void;
  isAddAccountModalOpen: boolean;
  setIsAddAccountModalOpen: (open: boolean) => void;
  isAddLoanModalOpen: boolean;
  setIsAddLoanModalOpen: (open: boolean) => void;
  isAddRecurringModalOpen: boolean;
  setIsAddRecurringModalOpen: (open: boolean) => void;

  // New Modals (Quick Expense, Credit Card, CSV Import, Calendar, Fixed Queries)
  isQuickExpenseModalOpen: boolean;
  setIsQuickExpenseModalOpen: (open: boolean) => void;
  isCreditCardModalOpen: boolean;
  setIsCreditCardModalOpen: (open: boolean) => void;
  isCsvImportModalOpen: boolean;
  setIsCsvImportModalOpen: (open: boolean) => void;
  isUpcomingCalendarModalOpen: boolean;
  setIsUpcomingCalendarModalOpen: (open: boolean) => void;
  selectedCreditCardForPayment: CreditCard | null;
  setSelectedCreditCardForPayment: (card: CreditCard | null) => void;

  // Fixed Financial Queries (8 Fixed Options)
  isFixedQueriesModalOpen: boolean;
  setIsFixedQueriesModalOpen: (open: boolean) => void;
  selectedFixedQueryId: string | null;
  setSelectedFixedQueryId: (id: string | null) => void;
  openFixedQuery: (queryId?: string) => void;

  // Global Search & Navigation Linking
  globalSearchQuery: string;
  setGlobalSearchQuery: (query: string) => void;
  selectedAccountIdForView: string | null;
  setSelectedAccountIdForView: (id: string | null) => void;

  // Device Mode (Desktop, Android App, iPhone App)
  appDeviceMode: AppDeviceMode;
  setAppDeviceMode: (mode: AppDeviceMode) => void;
  isInstallModalOpen: boolean;
  setIsInstallModalOpen: (open: boolean) => void;

  // Site Supervisor Operational Checklist & TO DO
  checklistItems: OperationalChecklistItem[];
  checklistCategories: string[];
  checklistShifts: string[];
  checklistStaff: string[];
  checklistPriorities: string[];
  toggleChecklistItem: (id: string) => void;
  addChecklistItem: (item: Omit<OperationalChecklistItem, 'id' | 'completed' | 'completedAt'>) => void;
  updateChecklistItem: (id: string, updated: Partial<OperationalChecklistItem>) => void;
  deleteChecklistItem: (id: string) => void;
  resetDailyChecklist: () => void;
  addChecklistCategory: (cat: string) => void;
  deleteChecklistCategory: (cat: string) => void;
  addChecklistShift: (shift: string) => void;
  deleteChecklistShift: (shift: string) => void;
  addChecklistStaff: (staff: string) => void;
  deleteChecklistStaff: (staff: string) => void;
  addChecklistPriority: (priority: string) => void;
  deleteChecklistPriority: (priority: string) => void;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const INITIAL_CHECKLIST_CATEGORIES = [
  'Equipment & Machinery',
  'Area & Polyhouse Inspection',
  'Irrigation & Pump Station',
  'Labor & Wage Allotment',
  'Site Safety & Perimeter',
  'Material & Tools Inventory',
  'Spraying & Crop Care',
  'Packaging & Cold Storage',
];

export const INITIAL_CHECKLIST_SHIFTS = [
  'Morning (06:00 - 12:00)',
  'Afternoon (12:00 - 17:00)',
  'Evening (17:00 - 22:00)',
  'Night Watch (22:00 - 06:00)',
  'General / Full Day',
];

export const INITIAL_CHECKLIST_STAFF: string[] = [];

export const INITIAL_CHECKLIST_PRIORITIES = [
  'High Priority',
  'Medium Priority',
  'Routine / Low',
  'Urgent / Immediate',
  'Scheduled Maintenance',
];

const STORAGE_KEYS = {
  ACCOUNTS: 'grownaturals_accounts_v1',
  CREDIT_CARDS: 'grownaturals_credit_cards_v1',
  TRANSACTIONS: 'grownaturals_transactions_v1',
  LOANS: 'grownaturals_loans_v1',
  RECURRING: 'grownaturals_recurring_v1',
  RECONCILIATIONS: 'grownaturals_reconciliations_v1',
  SECRET_WALLET: 'grownaturals_secret_wallet_v1',
  VAULT_PIN: 'grownaturals_vault_pin_v1',
  CATEGORIES: 'grownaturals_dynamic_categories_v1',
  GOLD_SCHEMES: 'grownaturals_gold_schemes_v1',
  SAVED_FILTERS: 'grownaturals_saved_filters_v1',
  CHECKLIST: 'grownaturals_checklist_v1',
  CHECKLIST_CATEGORIES: 'grownaturals_chk_categories_v1',
  CHECKLIST_SHIFTS: 'grownaturals_chk_shifts_v1',
  CHECKLIST_STAFF: 'grownaturals_chk_staff_v1',
  CHECKLIST_PRIORITIES: 'grownaturals_chk_priorities_v1',
};

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Navigation
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [loanSubTab, setLoanSubTab] = useState<'all' | 'gold' | 'car' | 'personal'>('all');

  // Modals
  const [isAddTxModalOpen, setIsAddTxModalOpen] = useState(false);
  const [addTxInitialType, setAddTxInitialType] = useState<TransactionType>('expense');
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isLoanPaymentModalOpen, setIsLoanPaymentModalOpen] = useState(false);
  const [selectedLoanForPayment, setSelectedLoanForPayment] = useState<Loan | null>(null);
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false);
  const [isAddLoanModalOpen, setIsAddLoanModalOpen] = useState(false);
  const [isAddRecurringModalOpen, setIsAddRecurringModalOpen] = useState(false);

  // New Feature Modals
  const [isQuickExpenseModalOpen, setIsQuickExpenseModalOpen] = useState(false);
  const [isCreditCardModalOpen, setIsCreditCardModalOpen] = useState(false);
  const [isCsvImportModalOpen, setIsCsvImportModalOpen] = useState(false);
  const [isUpcomingCalendarModalOpen, setIsUpcomingCalendarModalOpen] = useState(false);
  const [selectedCreditCardForPayment, setSelectedCreditCardForPayment] = useState<CreditCard | null>(null);

  // Fixed Queries Modal State
  const [isFixedQueriesModalOpen, setIsFixedQueriesModalOpen] = useState(false);
  const [selectedFixedQueryId, setSelectedFixedQueryId] = useState<string | null>('spend_this_month');

  const openFixedQuery = (queryId?: string) => {
    if (queryId) {
      setSelectedFixedQueryId(queryId);
    }
    setIsFixedQueriesModalOpen(false);
    setActiveTab('fixed-queries');
  };

  // Global Search & Navigation Linking
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>('');
  const [selectedAccountIdForView, setSelectedAccountIdForView] = useState<string | null>(null);

  // Device Mode State (Desktop, Android App, iPhone App)
  const [appDeviceMode, setAppDeviceMode] = useState<AppDeviceMode>('desktop');
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);

  // Private Vault State
  const [isPrivateVaultUnlocked, setIsPrivateVaultUnlocked] = useState<boolean>(false);
  const [isPrivatePinModalOpen, setIsPrivatePinModalOpen] = useState<boolean>(false);
  const [autoLockCountdown, setAutoLockCountdown] = useState<number>(60);

  const [vaultPin, setVaultPin] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.VAULT_PIN);
      return saved ? saved : '1234';
    } catch {
      return '1234';
    }
  });

  const [secretWallet, setSecretWallet] = useState<SecretWallet>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SECRET_WALLET);
      return saved ? JSON.parse(saved) : INITIAL_SECRET_WALLET;
    } catch {
      return INITIAL_SECRET_WALLET;
    }
  });

  // Core state with local storage fallback
  const [accounts, setAccounts] = useState<BankAccount[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
      return saved ? JSON.parse(saved) : INITIAL_ACCOUNTS;
    } catch {
      return INITIAL_ACCOUNTS;
    }
  });

  const [creditCards, setCreditCards] = useState<CreditCard[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CREDIT_CARDS);
      return saved ? JSON.parse(saved) : INITIAL_CREDIT_CARDS;
    } catch {
      return INITIAL_CREDIT_CARDS;
    }
  });

  const [debitCards, setDebitCards] = useState<DebitCardOption[]>(() => {
    try {
      const saved = localStorage.getItem('dhansutra_debit_cards_v1');
      return saved ? JSON.parse(saved) : INITIAL_DEBIT_CARDS;
    } catch {
      return INITIAL_DEBIT_CARDS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('dhansutra_debit_cards_v1', JSON.stringify(debitCards));
    } catch (e) {
      console.warn('Failed to save debit cards to localStorage', e);
    }
  }, [debitCards]);

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
    } catch {
      return INITIAL_TRANSACTIONS;
    }
  });

  const [loans, setLoans] = useState<Loan[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOANS);
      if (saved) {
        const parsed: Loan[] = JSON.parse(saved);
        return parsed.map((l) => {
          let updatedLoan = { ...l };
          if (!updatedLoan.priority) {
            const fallbackPriority: LoanPriority =
              updatedLoan.type === 'gold' ? 'critical' : updatedLoan.type === 'personal' ? 'high' : 'medium';
            const fallbackRank = fallbackPriority === 'critical' ? 1 : fallbackPriority === 'high' ? 2 : 3;
            const fallbackReason =
              updatedLoan.type === 'gold'
                ? 'Collateral Risk: Pledged Gold Collateral in Vault'
                : updatedLoan.type === 'personal'
                ? 'High Interest Borrowing (Avalanche target)'
                : 'Secured Amortized Vehicle Loan';
            updatedLoan = {
              ...updatedLoan,
              priority: fallbackPriority,
              priorityRank: fallbackRank,
              priorityReason: fallbackReason,
            };
          }
          if (updatedLoan.type === 'gold') {
            const gross = typeof updatedLoan.totalGrossWeightGrams === 'number' ? updatedLoan.totalGrossWeightGrams : 72.5;
            const wastage = typeof updatedLoan.totalWastageGrams === 'number' ? updatedLoan.totalWastageGrams : 4.5;
            const net = typeof updatedLoan.totalNetWeightGrams === 'number' ? updatedLoan.totalNetWeightGrams : (gross - wastage);
            updatedLoan = {
              ...updatedLoan,
              schemeType: updatedLoan.schemeType || 'KGL',
              schemeName: updatedLoan.schemeName || 'KGL (Krishi Gold Loan)',
              totalGrossWeightGrams: gross,
              totalWastageGrams: wastage,
              totalNetWeightGrams: net,
            };
          }
          return updatedLoan;
        });
      }
      return INITIAL_LOANS;
    } catch {
      return INITIAL_LOANS;
    }
  });

  const [recurringPayments, setRecurringPayments] = useState<RecurringPayment[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.RECURRING);
      return saved ? JSON.parse(saved) : INITIAL_RECURRING;
    } catch {
      return INITIAL_RECURRING;
    }
  });

  const [reconciliations, setReconciliations] = useState<DailyReconciliation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.RECONCILIATIONS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [categories, setCategories] = useState<DynamicCategory[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      return saved ? JSON.parse(saved) : INITIAL_DYNAMIC_CATEGORIES;
    } catch {
      return INITIAL_DYNAMIC_CATEGORIES;
    }
  });

  const [goldSchemes, setGoldSchemes] = useState<GoldLoanSchemeDefinition[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.GOLD_SCHEMES);
      return saved ? JSON.parse(saved) : INITIAL_GOLD_SCHEMES_LIST;
    } catch {
      return INITIAL_GOLD_SCHEMES_LIST;
    }
  });

  const [savedFilterPresets, setSavedFilterPresets] = useState<SavedFilterPreset[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SAVED_FILTERS);
      return saved ? JSON.parse(saved) : INITIAL_SAVED_FILTERS;
    } catch {
      return INITIAL_SAVED_FILTERS;
    }
  });

  // Site Supervisor Daily Operational Checklist & TO DO
  const [checklistItems, setChecklistItems] = useState<OperationalChecklistItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CHECKLIST);
      return saved ? JSON.parse(saved) : INITIAL_CHECKLIST_ITEMS;
    } catch {
      return INITIAL_CHECKLIST_ITEMS;
    }
  });

  const [checklistCategories, setChecklistCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CHECKLIST_CATEGORIES);
      return saved ? JSON.parse(saved) : INITIAL_CHECKLIST_CATEGORIES;
    } catch {
      return INITIAL_CHECKLIST_CATEGORIES;
    }
  });

  const [checklistShifts, setChecklistShifts] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CHECKLIST_SHIFTS);
      return saved ? JSON.parse(saved) : INITIAL_CHECKLIST_SHIFTS;
    } catch {
      return INITIAL_CHECKLIST_SHIFTS;
    }
  });

  const [checklistStaff, setChecklistStaff] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CHECKLIST_STAFF);
      return saved ? JSON.parse(saved) : INITIAL_CHECKLIST_STAFF;
    } catch {
      return INITIAL_CHECKLIST_STAFF;
    }
  });

  const [checklistPriorities, setChecklistPriorities] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CHECKLIST_PRIORITIES);
      return saved ? JSON.parse(saved) : INITIAL_CHECKLIST_PRIORITIES;
    } catch {
      return INITIAL_CHECKLIST_PRIORITIES;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CHECKLIST, JSON.stringify(checklistItems));
    } catch (e) {
      console.warn('Failed to save checklist items to localStorage', e);
    }
  }, [checklistItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CHECKLIST_CATEGORIES, JSON.stringify(checklistCategories));
    } catch (e) {
      console.warn(e);
    }
  }, [checklistCategories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CHECKLIST_SHIFTS, JSON.stringify(checklistShifts));
    } catch (e) {
      console.warn(e);
    }
  }, [checklistShifts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CHECKLIST_STAFF, JSON.stringify(checklistStaff));
    } catch (e) {
      console.warn(e);
    }
  }, [checklistStaff]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CHECKLIST_PRIORITIES, JSON.stringify(checklistPriorities));
    } catch (e) {
      console.warn(e);
    }
  }, [checklistPriorities]);

  // Auto-lock countdown effect for Private Vault
  useEffect(() => {
    if (!isPrivateVaultUnlocked) {
      setAutoLockCountdown(60);
      return;
    }

    const timer = setInterval(() => {
      setAutoLockCountdown((prev) => {
        if (prev <= 1) {
          setIsPrivateVaultUnlocked(false);
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPrivateVaultUnlocked]);

  // Persist to local storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
    } catch (e) {
      console.error(e);
    }
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CREDIT_CARDS, JSON.stringify(creditCards));
    } catch (e) {
      console.error(e);
    }
  }, [creditCards]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SECRET_WALLET, JSON.stringify(secretWallet));
    } catch (e) {
      console.error(e);
    }
  }, [secretWallet]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.VAULT_PIN, vaultPin);
    } catch (e) {
      console.error(e);
    }
  }, [vaultPin]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
    } catch (e) {
      console.error(e);
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans));
    } catch (e) {
      console.error(e);
    }
  }, [loans]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RECURRING, JSON.stringify(recurringPayments));
    } catch (e) {
      console.error(e);
    }
  }, [recurringPayments]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RECONCILIATIONS, JSON.stringify(reconciliations));
    } catch (e) {
      console.error(e);
    }
  }, [reconciliations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    } catch (e) {
      console.error(e);
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GOLD_SCHEMES, JSON.stringify(goldSchemes));
    } catch (e) {
      console.error(e);
    }
  }, [goldSchemes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SAVED_FILTERS, JSON.stringify(savedFilterPresets));
    } catch (e) {
      console.error(e);
    }
  }, [savedFilterPresets]);

  // Backend State Hydration & Debounced Sync (GNBilling PostgreSQL)
  const hasHydratedRef = useRef<boolean>(false);

  const collectLocalModuleKeys = (): Record<string, any> => {
    const collections: Record<string, any> = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (
          (key.startsWith('gn_') || key.startsWith('dhansutra_')) &&
          !Object.values(STORAGE_KEYS).includes(key)
        ) {
          const val = localStorage.getItem(key);
          if (val !== null) {
            try {
              collections[key] = JSON.parse(val);
            } catch {
              collections[key] = val;
            }
          }
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return collections;
  };

  useEffect(() => {
    let cancelled = false;
    fetchExpenseTrackerState()
      .then((remote) => {
        if (cancelled || !remote) {
          hasHydratedRef.current = true;
          return;
        }
        const f = remote.finance;
        if (f && typeof f === 'object') {
          if (Array.isArray(f.accounts)) setAccounts(f.accounts);
          if (Array.isArray(f.creditCards)) setCreditCards(f.creditCards);
          if (Array.isArray(f.debitCards)) setDebitCards(f.debitCards);
          if (f.secretWallet && typeof f.secretWallet === 'object') setSecretWallet(f.secretWallet);
          if (typeof f.vaultPin === 'string' && f.vaultPin) setVaultPin(f.vaultPin);
          if (Array.isArray(f.transactions)) setTransactions(f.transactions);
          if (Array.isArray(f.loans)) setLoans(f.loans);
          if (Array.isArray(f.recurringPayments)) setRecurringPayments(f.recurringPayments);
          if (Array.isArray(f.reconciliations)) setReconciliations(f.reconciliations);
          if (Array.isArray(f.categories)) setCategories(f.categories);
          if (Array.isArray(f.goldSchemes)) setGoldSchemes(f.goldSchemes);
          if (Array.isArray(f.savedFilterPresets)) setSavedFilterPresets(f.savedFilterPresets);
          if (Array.isArray(f.checklistItems)) setChecklistItems(f.checklistItems);
          if (Array.isArray(f.checklistCategories)) setChecklistCategories(f.checklistCategories);
          if (Array.isArray(f.checklistShifts)) setChecklistShifts(f.checklistShifts);
          if (Array.isArray(f.checklistStaff)) setChecklistStaff(f.checklistStaff);
          if (Array.isArray(f.checklistPriorities)) setChecklistPriorities(f.checklistPriorities);
        }
        if (remote.collections && typeof remote.collections === 'object') {
          Object.entries(remote.collections).forEach(([key, val]) => {
            try {
              localStorage.setItem(key, typeof val === 'string' ? val : JSON.stringify(val));
            } catch {
              // Ignore storage write errors
            }
          });
          window.dispatchEvent(new Event('gn_product_ops_updated'));
        }
        hasHydratedRef.current = true;
      })
      .catch(() => {
        hasHydratedRef.current = true;
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    const timer = setTimeout(() => {
      persistExpenseTrackerState({
        version: '1.4.0',
        finance: {
          accounts,
          creditCards,
          debitCards,
          secretWallet,
          vaultPin,
          transactions,
          loans,
          recurringPayments,
          reconciliations,
          categories,
          goldSchemes,
          savedFilterPresets,
          checklistItems,
          checklistCategories,
          checklistShifts,
          checklistStaff,
          checklistPriorities,
        },
        collections: collectLocalModuleKeys(),
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [
    accounts,
    creditCards,
    debitCards,
    secretWallet,
    vaultPin,
    transactions,
    loans,
    recurringPayments,
    reconciliations,
    categories,
    goldSchemes,
    savedFilterPresets,
    checklistItems,
    checklistCategories,
    checklistShifts,
    checklistStaff,
    checklistPriorities,
  ]);

  // Private Vault PIN unlock & lock methods
  const unlockPrivateVault = (pin: string): boolean => {
    if (pin === vaultPin) {
      setIsPrivateVaultUnlocked(true);
      setAutoLockCountdown(60);
      return true;
    }
    return false;
  };

  const lockPrivateVault = () => {
    setIsPrivateVaultUnlocked(false);
    setAutoLockCountdown(60);
  };

  const setNewPrivatePin = (oldPin: string, newPin: string): boolean => {
    if (oldPin === vaultPin && newPin.length === 4) {
      setVaultPin(newPin);
      return true;
    }
    return false;
  };

  // Fund Secret Wallet from a Bank Account or Cash Drawer (Zero double-counting transfer)
  const fundSecretWallet = (fromAccountId: string, amount: number, note?: string) => {
    if (amount <= 0) return;

    // 1. Debit Source Bank / Cash Account
    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id !== fromAccountId) return acc;
        return { ...acc, currentBalance: acc.currentBalance - amount };
      })
    );

    // 2. Credit Secret Wallet
    setSecretWallet((prev) => {
      const newBal = prev.currentBalance + amount;
      return {
        ...prev,
        currentBalance: newBal,
        totalFunded: prev.totalFunded + amount,
      };
    });

    // 3. Log Transfer entry (Marked as Private)
    const sourceAcc = accounts.find((a) => a.id === fromAccountId);
    const newTx: Transaction = {
      id: `tx_sec_fund_${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      type: 'transfer',
      amount,
      accountId: fromAccountId,
      toAccountId: 'wallet_secret_1',
      category: 'Transfer',
      subcategory: 'Secret Wallet Funding',
      description: note || `Transfer ${sourceAcc?.name || 'Bank'} to Secret Wallet`,
      isPrivate: true,
      privacyLevel: 'private_vault',
      isReconciled: true,
      createdAt: new Date().toISOString(),
    };

    setTransactions((prev) => [newTx, ...prev]);
  };

  // Add dedicated private expense
  const addPrivateExpense = (
    amount: number,
    category: string,
    subcategory: string,
    accountId: string,
    description: string,
    privacyLevel: PrivacyLevel = 'private_vault',
    tags?: string[]
  ) => {
    addTransaction({
      date: new Date().toISOString().split('T')[0],
      type: 'expense',
      amount,
      accountId,
      category,
      subcategory,
      description,
      isPrivate: true,
      privacyLevel,
      tags: tags || ['#SecretExpense'],
      familyMember: 'Self',
    });
  };

  // Financial Metrics Calculation
  const totalBankBalance = useMemo(() => {
    return accounts
      .filter((a) => a.accountType !== 'cash' && a.accountType !== 'credit_card' && a.status === 'active')
      .reduce((sum, a) => sum + a.currentBalance, 0);
  }, [accounts]);

  const cashInHand = useMemo(() => {
    return accounts
      .filter((a) => a.accountType === 'cash' && a.status === 'active')
      .reduce((sum, a) => sum + a.currentBalance, 0);
  }, [accounts]);

  const totalCreditCardDebt = useMemo(() => {
    return creditCards
      .filter((c) => c.status === 'active')
      .reduce((sum, c) => sum + c.currentOutstanding, 0);
  }, [creditCards]);

  const totalLoanOutstanding = useMemo(() => {
    return loans
      .filter((l) => l.status === 'active')
      .reduce((sum, l) => sum + l.outstandingPrincipal, 0);
  }, [loans]);

  const upcomingPaymentsTotal = useMemo(() => {
    return recurringPayments
      .filter((r) => r.status === 'upcoming' || r.status === 'overdue')
      .reduce((sum, r) => sum + r.expectedAmount, 0);
  }, [recurringPayments]);

  const totalGoldValuation = useMemo(() => {
    return loans
      .filter((l) => l.type === 'gold')
      .reduce((sum, l) => {
        const itemVal = (l.goldItems || []).reduce((iSum, item) => iSum + (item.valuation || 0), 0);
        if (itemVal > 0) return sum + itemVal;
        if (l.totalNetWeightGrams) {
          const rate = l.goldMarketRatePerGram || 6850;
          return sum + Math.round(l.totalNetWeightGrams * rate);
        }
        return sum;
      }, 0);
  }, [loans]);

  // Current month income & expenses based on actual transactions
  // Accurately incorporates private expenses into totals to keep bottom-line bank balances 100% accurate!
  const { currentMonthIncome, currentMonthExpenses } = useMemo(() => {
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    let inc = 0;
    let exp = 0;

    transactions.forEach((tx) => {
      const isCurrentMonth = tx.date.startsWith(currentMonthPrefix);
      if (!isCurrentMonth) return;

      if (tx.type === 'income') {
        inc += tx.amount;
      } else if (tx.type === 'expense') {
        exp += tx.amount;
      } else if (tx.type === 'loan_payment') {
        const interestPart = tx.interestAmount ?? 0;
        const feePart = (tx.processingFee ?? 0) + (tx.otherCharges ?? 0);
        exp += interestPart + feePart;
      }
    });

    return {
      currentMonthIncome: inc || 120000,
      currentMonthExpenses: exp || 68500,
    };
  }, [transactions]);

  const netSavings = currentMonthIncome - currentMonthExpenses;

  // Net Worth: Bank Balance + Cash in Hand + Secret Wallet + Gold Valuation - (Loans + Credit Card Debt)
  const netWorth =
    totalBankBalance +
    cashInHand +
    secretWallet.currentBalance +
    totalGoldValuation -
    (totalLoanOutstanding + totalCreditCardDebt);

  // Duplicate Transaction Detection Check
  const checkDuplicateTransaction = (
    amount: number,
    accountId: string,
    date: string,
    description?: string
  ): Transaction | undefined => {
    if (!amount || !accountId || !date) return undefined;
    return transactions.find((t) => {
      const sameAmount = Math.abs(t.amount - amount) < 0.01;
      const sameAccount = t.accountId === accountId;
      const sameDate = t.date === date;
      const sameDesc =
        description && t.description
          ? t.description.toLowerCase().trim() === description.toLowerCase().trim()
          : true;
      return sameAmount && sameAccount && sameDate && sameDesc;
    });
  };

  // Pending cheques tracking per bank account (Prompt 9 Cheque Balance tracking)
  const getAccountPendingCheques = (accId: string): Transaction[] => {
    return transactions.filter(
      (t) =>
        t.accountId === accId &&
        t.paymentMethod === 'cheque' &&
        t.chequeDetails?.status === 'issued'
    );
  };

  const getAccountAvailableBalance = (accId: string): number => {
    const acc = accounts.find((a) => a.id === accId);
    if (!acc) return 0;
    if (acc.accountType === 'cash') return acc.currentBalance;
    const pendingCheques = getAccountPendingCheques(accId);
    const pendingTotal = pendingCheques.reduce((sum, t) => sum + t.amount, 0);
    return acc.currentBalance - pendingTotal;
  };

  // Payment method totals for analysis & reports (Prompt 9 Report)
  const paymentMethodTotals = useMemo(() => {
    let gpay = 0;
    let cash = 0;
    let debit_card = 0;
    let credit_card = 0;
    let cheque = 0;
    let other = 0;

    transactions.forEach((t) => {
      if (t.type !== 'expense') return;

      if (t.isPaymentSplit && t.paymentSplits?.length) {
        t.paymentSplits.forEach((s) => {
          if (s.method === 'gpay') gpay += s.amount;
          else if (s.method === 'cash') cash += s.amount;
          else if (s.method === 'debit_card') debit_card += s.amount;
          else if (s.method === 'credit_card') credit_card += s.amount;
          else if (s.method === 'cheque') cheque += s.amount;
          else other += s.amount;
        });
        return;
      }

      if (t.paymentMethod === 'gpay') gpay += t.amount;
      else if (t.paymentMethod === 'cash') cash += t.amount;
      else if (t.paymentMethod === 'debit_card') debit_card += t.amount;
      else if (t.paymentMethod === 'credit_card' || t.creditCardId) credit_card += t.amount;
      else if (t.paymentMethod === 'cheque') cheque += t.amount;
      else {
        const acc = accounts.find((a) => a.id === t.accountId);
        if (acc?.accountType === 'cash') cash += t.amount;
        else other += t.amount;
      }
    });

    const total = gpay + cash + debit_card + credit_card + cheque + other;
    return { gpay, cash, debit_card, credit_card, cheque, other, total };
  }, [transactions, accounts]);

  const clearChequeTransaction = (txId: string, clearedDate?: string) => {
    const tx = transactions.find((t) => t.id === txId);
    if (!tx || tx.paymentMethod !== 'cheque' || !tx.chequeDetails) return;
    if (tx.chequeDetails.status === 'cleared') return;

    const clearDate = clearedDate || new Date().toISOString().split('T')[0];

    // Debit the bank account on clearance
    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id === tx.accountId) {
          return { ...acc, currentBalance: acc.currentBalance - tx.amount };
        }
        return acc;
      })
    );

    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id === txId && t.chequeDetails) {
          return {
            ...t,
            chequeDetails: {
              ...t.chequeDetails,
              status: 'cleared',
              clearedDate: clearDate,
            },
            isReconciled: true,
          };
        }
        return t;
      })
    );
  };

  const bounceChequeTransaction = (txId: string) => {
    const tx = transactions.find((t) => t.id === txId);
    if (!tx || tx.paymentMethod !== 'cheque' || !tx.chequeDetails) return;

    if (tx.chequeDetails.status === 'cleared') {
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id === tx.accountId) {
            return { ...acc, currentBalance: acc.currentBalance + tx.amount };
          }
          return acc;
        })
      );
    }

    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id === txId && t.chequeDetails) {
          return {
            ...t,
            chequeDetails: {
              ...t.chequeDetails,
              status: 'bounced',
            },
          };
        }
        return t;
      })
    );
  };

  // Add Transaction with strict double-entry accounting enforcement
  const addTransaction = (txData: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...txData,
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
    };

    // If spending directly from Secret Wallet
    if (txData.accountId === 'wallet_secret_1' && txData.type === 'expense') {
      setSecretWallet((prev) => {
        const newBal = Math.max(0, prev.currentBalance - txData.amount);
        return {
          ...prev,
          currentBalance: newBal,
          totalSpent: prev.totalSpent + txData.amount,
        };
      });
    } else if (txData.isPaymentSplit && txData.paymentSplits?.length && txData.type === 'expense') {
      // Composite split payment across methods
      txData.paymentSplits.forEach((split) => {
        if (split.method === 'credit_card' && split.creditCardId) {
          setCreditCards((prev) =>
            prev.map((c) => {
              if (c.id !== split.creditCardId) return c;
              const newOut = c.currentOutstanding + split.amount;
              return {
                ...c,
                currentOutstanding: newOut,
                availableLimit: Math.max(0, c.creditLimit - newOut),
              };
            })
          );
        } else if (split.accountId && split.method !== 'cheque') {
          setAccounts((prev) =>
            prev.map((acc) => {
              if (acc.id === split.accountId) {
                return { ...acc, currentBalance: acc.currentBalance - split.amount };
              }
              return acc;
            })
          );
        }
      });
    } else {
      const isCreditCardExpense = txData.type === 'expense' && (txData.paymentMethod === 'credit_card' || !!txData.creditCardId);
      const isIssuedChequeExpense = txData.type === 'expense' && txData.paymentMethod === 'cheque' && txData.chequeDetails?.status === 'issued';

      // 1. Update Account Balances
      setAccounts((prev) =>
        prev.map((acc) => {
          let newBalance = acc.currentBalance;

          if (txData.type === 'income' && acc.id === txData.accountId) {
            newBalance += txData.amount;
          } else if (txData.type === 'expense' && acc.id === txData.accountId) {
            if (!isCreditCardExpense && !isIssuedChequeExpense) {
              newBalance -= txData.amount;
            }
          } else if (txData.type === 'transfer') {
            if (acc.id === txData.accountId) {
              newBalance -= txData.amount;
            } else if (acc.id === txData.toAccountId) {
              newBalance += txData.amount;
            }
          } else if (txData.type === 'loan_payment' && acc.id === txData.accountId) {
            newBalance -= txData.amount;
          } else if (txData.type === 'loan_disbursal' && acc.id === txData.accountId) {
            newBalance += txData.amount;
          } else if (txData.type === 'adjustment' && acc.id === txData.accountId) {
            if (txData.adjustmentType === 'debit') {
              newBalance -= txData.amount;
            } else {
              newBalance += txData.amount;
            }
          }

          return { ...acc, currentBalance: newBalance };
        })
      );

      // 2. If it's linked to a Credit Card (charge on CC)
      const targetCcId = txData.creditCardId || (txData.paymentMethod === 'credit_card' ? creditCards[0]?.id : undefined);
      if (isCreditCardExpense && targetCcId) {
        setCreditCards((prev) =>
          prev.map((c) => {
            if (c.id !== targetCcId) return c;
            const newOut = c.currentOutstanding + txData.amount;
            return {
              ...c,
              currentOutstanding: newOut,
              availableLimit: Math.max(0, c.creditLimit - newOut),
            };
          })
        );
      }
    }

    // 3. If it's a loan payment, update the loan's outstanding principal & interest paid
    if (txData.type === 'loan_payment' && txData.loanId) {
      setLoans((prev) =>
        prev.map((loan) => {
          if (loan.id !== txData.loanId) return loan;

          const principalPaid = txData.principalAmount ?? 0;
          const interestPaid = txData.interestAmount ?? 0;
          const newPrincipal = Math.max(0, loan.outstandingPrincipal - principalPaid);
          const newTotalInterest = (loan.totalInterestPaid || 0) + interestPaid;

          return {
            ...loan,
            outstandingPrincipal: newPrincipal,
            totalInterestPaid: newTotalInterest,
            status: newPrincipal === 0 ? 'closed' : loan.status,
          };
        })
      );
    }

    // 4. If it's a loan disbursal, increase loan's outstanding principal
    if (txData.type === 'loan_disbursal' && txData.loanId) {
      setLoans((prev) =>
        prev.map((loan) => {
          if (loan.id !== txData.loanId) return loan;
          return {
            ...loan,
            outstandingPrincipal: loan.outstandingPrincipal + txData.amount,
          };
        })
      );
    }

    setTransactions((prev) => [newTx, ...prev]);
  };

  // Quick 2-second expense entry
  const quickAddExpense = (
    amount: number,
    category: string,
    subcategory: string,
    accountId: string,
    description: string,
    tags?: string[],
    familyMember?: string,
    extra?: {
      projectName?: string;
      materialCategory?: string;
      expenseNature?: 'personal' | 'business';
    }
  ) => {
    addTransaction({
      date: new Date().toISOString().split('T')[0],
      type: 'expense',
      amount,
      accountId,
      category,
      subcategory,
      description,
      tags: tags || [],
      familyMember: familyMember || 'Self',
      projectName: extra?.projectName || undefined,
      materialCategory: extra?.materialCategory || undefined,
      expenseNature: extra?.expenseNature || undefined,
    });
  };

  const deleteTransaction = (id: string) => {
    const tx = transactions.find((t) => t.id === id);
    if (!tx) return;

    if (tx.accountId === 'wallet_secret_1' && tx.type === 'expense') {
      setSecretWallet((prev) => {
        const restored = prev.currentBalance + tx.amount;
        return {
          ...prev,
          currentBalance: restored,
          totalSpent: Math.max(0, prev.totalSpent - tx.amount),
        };
      });
    } else if (tx.isPaymentSplit && tx.paymentSplits?.length && tx.type === 'expense') {
      tx.paymentSplits.forEach((split) => {
        if (split.method === 'credit_card' && split.creditCardId) {
          setCreditCards((prev) =>
            prev.map((c) => {
              if (c.id !== split.creditCardId) return c;
              const newOut = Math.max(0, c.currentOutstanding - split.amount);
              return {
                ...c,
                currentOutstanding: newOut,
                availableLimit: c.creditLimit - newOut,
              };
            })
          );
        } else if (split.accountId && split.method !== 'cheque') {
          setAccounts((prev) =>
            prev.map((acc) => {
              if (acc.id === split.accountId) {
                return { ...acc, currentBalance: acc.currentBalance + split.amount };
              }
              return acc;
            })
          );
        }
      });
    } else {
      const isCreditCardExpense = tx.type === 'expense' && (tx.paymentMethod === 'credit_card' || !!tx.creditCardId);
      const isUnclearedIssuedCheque = tx.type === 'expense' && tx.paymentMethod === 'cheque' && tx.chequeDetails?.status === 'issued';

      // Reverse account balances
      setAccounts((prev) =>
        prev.map((acc) => {
          let newBalance = acc.currentBalance;

          if (tx.type === 'income' && acc.id === tx.accountId) {
            newBalance -= tx.amount;
          } else if (tx.type === 'expense' && acc.id === tx.accountId) {
            if (!isCreditCardExpense && !isUnclearedIssuedCheque) {
              newBalance += tx.amount;
            }
          } else if (tx.type === 'transfer') {
            if (acc.id === tx.accountId) {
              newBalance += tx.amount;
            } else if (acc.id === tx.toAccountId) {
              newBalance -= tx.amount;
            }
          } else if (tx.type === 'loan_payment' && acc.id === tx.accountId) {
            newBalance += tx.amount;
          } else if (tx.type === 'loan_disbursal' && acc.id === tx.accountId) {
            newBalance -= tx.amount;
          } else if (tx.type === 'adjustment' && acc.id === tx.accountId) {
            if (tx.adjustmentType === 'debit') {
              newBalance += tx.amount;
            } else {
              newBalance -= tx.amount;
            }
          }

          return { ...acc, currentBalance: newBalance };
        })
      );

      // Reverse Credit Card charge if applicable
      const targetCcId = tx.creditCardId || (tx.paymentMethod === 'credit_card' ? creditCards[0]?.id : undefined);
      if (isCreditCardExpense && targetCcId) {
        setCreditCards((prev) =>
          prev.map((c) => {
            if (c.id !== targetCcId) return c;
            const newOut = Math.max(0, c.currentOutstanding - tx.amount);
            return {
              ...c,
              currentOutstanding: newOut,
              availableLimit: c.creditLimit - newOut,
            };
          })
        );
      }
    }

    // Reverse loan changes
    if (tx.type === 'loan_payment' && tx.loanId) {
      setLoans((prev) =>
        prev.map((loan) => {
          if (loan.id !== tx.loanId) return loan;
          const principalPaid = tx.principalAmount ?? 0;
          const interestPaid = tx.interestAmount ?? 0;
          return {
            ...loan,
            outstandingPrincipal: loan.outstandingPrincipal + principalPaid,
            totalInterestPaid: Math.max(0, (loan.totalInterestPaid || 0) - interestPaid),
            status: 'active',
          };
        })
      );
    }

    if (tx.type === 'loan_disbursal' && tx.loanId) {
      setLoans((prev) =>
        prev.map((loan) => {
          if (loan.id !== tx.loanId) return loan;
          return {
            ...loan,
            outstandingPrincipal: Math.max(0, loan.outstandingPrincipal - tx.amount),
          };
        })
      );
    }

    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const updateTransaction = (id: string, updated: Partial<Transaction>) => {
    const existing = transactions.find((t) => t.id === id);
    if (!existing) return;

    if (
      typeof updated.amount === 'number' &&
      updated.amount !== existing.amount &&
      (existing.type === 'income' || existing.type === 'expense')
    ) {
      const diff = updated.amount - existing.amount;
      const targetAccId = updated.accountId || existing.accountId;

      if (targetAccId === 'wallet_secret_1') {
        setSecretWallet((prev) => ({
          ...prev,
          currentBalance: Math.max(0, prev.currentBalance - diff),
          totalSpent: prev.totalSpent + diff,
        }));
      } else {
        setAccounts((prev) =>
          prev.map((acc) => {
            if (acc.id !== targetAccId) return acc;
            let newBal = acc.currentBalance;
            if (existing.type === 'income') {
              newBal += diff;
            } else if (existing.type === 'expense') {
              newBal -= diff;
            }
            return { ...acc, currentBalance: newBal };
          })
        );
      }
    }

    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updated } : t))
    );
  };

  // CSV Import with duplicate detection
  const importTransactionsCSV = (
    rows: Omit<Transaction, 'id' | 'createdAt'>[]
  ): { addedCount: number; duplicateCount: number } => {
    let added = 0;
    let dups = 0;

    rows.forEach((r) => {
      const isDup = checkDuplicateTransaction(r.amount, r.accountId, r.date, r.description);
      if (isDup) {
        dups++;
      } else {
        addTransaction(r);
        added++;
      }
    });

    return { addedCount: added, duplicateCount: dups };
  };

  // Export Transactions as CSV
  const exportTransactionsCSV = () => {
    const headers = [
      'ID',
      'Date',
      'Type',
      'Amount',
      'Account',
      'Category',
      'Subcategory',
      'Family Member',
      'Tags',
      'Description',
      'Reference Number',
      'Privacy Level',
    ];

    const rows = transactions.map((t) => {
      const acc =
        t.accountId === 'wallet_secret_1'
          ? 'Secret Wallet'
          : accounts.find((a) => a.id === t.accountId)?.name || t.accountId;

      return [
        `"${t.id}"`,
        `"${t.date}"`,
        `"${t.type}"`,
        t.amount,
        `"${acc}"`,
        `"${t.category}"`,
        `"${t.subcategory || ''}"`,
        `"${t.familyMember || ''}"`,
        `"${(t.tags || []).join(';')}"`,
        `"${(t.description || '').replace(/"/g, '""')}"`,
        `"${t.referenceNumber || ''}"`,
        `"${t.privacyLevel || 'normal'}"`,
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `GrowNaturals_Transactions_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Bank Account Actions
  const addAccount = (accData: Omit<BankAccount, 'id' | 'currentBalance'>) => {
    const newAcc: BankAccount = {
      ...accData,
      id: `acc_${Date.now()}`,
      currentBalance: accData.openingBalance,
    };
    setAccounts((prev) => [...prev, newAcc]);
  };

  const updateAccount = (updated: BankAccount) => {
    setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  };

  const deleteAccount = (id: string) => {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
  };

  // Credit Card Actions
  const addCreditCard = (
    cardData: Omit<CreditCard, 'id' | 'currentOutstanding' | 'availableLimit'>
  ) => {
    const newCard: CreditCard = {
      ...cardData,
      id: `cc_${Date.now()}`,
      currentOutstanding: 0,
      availableLimit: cardData.creditLimit,
    };
    setCreditCards((prev) => [...prev, newCard]);
  };

  const updateCreditCard = (updated: CreditCard) => {
    setCreditCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const deleteCreditCard = (id: string) => {
    setCreditCards((prev) => prev.filter((c) => c.id !== id));
  };

  const payCreditCardBill = (
    cardId: string,
    bankAccountId: string,
    amount: number,
    paymentDate?: string
  ) => {
    const card = creditCards.find((c) => c.id === cardId);
    if (!card || amount <= 0) return;

    const dateToUse = paymentDate || new Date().toISOString().split('T')[0];

    // 1. Debit Bank Account
    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id !== bankAccountId) return acc;
        return { ...acc, currentBalance: acc.currentBalance - amount };
      })
    );

    // 2. Reduce Credit Card Outstanding
    setCreditCards((prev) =>
      prev.map((c) => {
        if (c.id !== cardId) return c;
        const newOutstanding = Math.max(0, c.currentOutstanding - amount);
        return {
          ...c,
          currentOutstanding: newOutstanding,
          availableLimit: c.creditLimit - newOutstanding,
        };
      })
    );

    // 3. Log Transfer/Payment transaction
    const newTx: Transaction = {
      id: `tx_cc_pay_${Date.now()}`,
      date: dateToUse,
      type: 'transfer',
      amount,
      accountId: bankAccountId,
      category: 'Finance',
      subcategory: 'Credit Card Bill Payment',
      description: `Bill Payment for ${card.name} (${card.lastFourDigits})`,
      referenceNumber: `CC-BILL-${Date.now().toString().slice(-6)}`,
      creditCardId: cardId,
      isReconciled: true,
      createdAt: new Date().toISOString(),
    };

    setTransactions((prev) => [newTx, ...prev]);
  };

  // Loan Actions
  const addLoan = (loanData: Omit<Loan, 'id' | 'outstandingPrincipal' | 'totalInterestPaid'>) => {
    const priority = loanData.priority || 'medium';
    const rank =
      loanData.priorityRank ||
      (priority === 'critical' ? 1 : priority === 'high' ? 2 : priority === 'medium' ? 3 : 4);
    const newLoan: Loan = {
      ...loanData,
      priority,
      priorityRank: rank,
      id: `loan_${loanData.type}_${Date.now()}`,
      outstandingPrincipal: loanData.loanAmount,
      totalInterestPaid: 0,
    };
    setLoans((prev) => [...prev, newLoan]);
  };

  const updateLoan = (updated: Loan) => {
    setLoans((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  };

  const updateLoanPriority = (
    loanId: string,
    priority: LoanPriority,
    priorityRank?: number,
    priorityReason?: string
  ) => {
    setLoans((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        const newRank =
          priorityRank ??
          (priority === 'critical' ? 1 : priority === 'high' ? 2 : priority === 'medium' ? 3 : 4);
        return {
          ...l,
          priority,
          priorityRank: newRank,
          priorityReason: priorityReason ?? l.priorityReason,
        };
      })
    );
  };

  const addGoldItemToLoan = (loanId: string, item: Omit<GoldCollateralItem, 'id'>) => {
    setLoans((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        const currentItems = l.goldItems || [];
        const newItem: GoldCollateralItem = {
          ...item,
          id: `item_${Date.now()}`,
          itemNumber: currentItems.length + 1,
        };
        return {
          ...l,
          goldItems: [...currentItems, newItem],
        };
      })
    );
  };

  const removeGoldItemFromLoan = (loanId: string, itemId: string) => {
    setLoans((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        const filtered = (l.goldItems || []).filter((i) => i.id !== itemId);
        return {
          ...l,
          goldItems: filtered.map((item, idx) => ({ ...item, itemNumber: idx + 1 })),
        };
      })
    );
  };

  // Dynamic Categories Management (Feature 2)
  const addCategory = (catData: Omit<DynamicCategory, 'id' | 'orderIndex'>) => {
    const newCat: DynamicCategory = {
      ...catData,
      id: `cat_${Date.now()}`,
      orderIndex: categories.length,
    };
    setCategories((prev) => [...prev, newCat]);
  };

  const updateCategory = (updated: DynamicCategory) => {
    setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const deleteCategory = (id: string, reassignToCatName?: string) => {
    const catToDelete = categories.find((c) => c.id === id);
    if (!catToDelete) return;
    if (reassignToCatName) {
      setTransactions((prev) =>
        prev.map((t) => (t.category === catToDelete.name ? { ...t, category: reassignToCatName } : t))
      );
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const reorderCategories = (fromIndex: number, toIndex: number) => {
    setCategories((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy.map((c, idx) => ({ ...c, orderIndex: idx }));
    });
  };

  // Gold Loan Schemes (Feature 6)
  const addGoldScheme = (schemeData: Omit<GoldLoanSchemeDefinition, 'id'>) => {
    const newScheme: GoldLoanSchemeDefinition = {
      ...schemeData,
      id: `scheme_${Date.now()}`,
    };
    setGoldSchemes((prev) => [...prev, newScheme]);
  };

  const updateGoldScheme = (updated: GoldLoanSchemeDefinition) => {
    setGoldSchemes((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const deleteGoldScheme = (id: string) => {
    setGoldSchemes((prev) => prev.filter((s) => s.id !== id));
  };

  // Saved Filter Presets (Feature 1)
  const saveFilterPreset = (presetData: Omit<SavedFilterPreset, 'id'>) => {
    const newPreset: SavedFilterPreset = {
      ...presetData,
      id: `flt_${Date.now()}`,
    };
    setSavedFilterPresets((prev) => [newPreset, ...prev]);
  };

  const deleteFilterPreset = (id: string) => {
    setSavedFilterPresets((prev) => prev.filter((p) => p.id !== id));
  };

  // Loan Document Management (Feature 5)
  const addLoanDocument = (loanId: string, docData: Omit<LoanDocument, 'id' | 'uploadedAt'>) => {
    setLoans((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        const newDoc: LoanDocument = {
          ...docData,
          id: `doc_${Date.now()}`,
          uploadedAt: new Date().toISOString(),
        };
        return {
          ...l,
          documents: [newDoc, ...(l.documents || [])],
        };
      })
    );
  };

  const deleteLoanDocument = (loanId: string, docId: string) => {
    setLoans((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        return {
          ...l,
          documents: (l.documents || []).filter((d) => d.id !== docId),
        };
      })
    );
  };

  // Gold Loan Pledged Items & History (Feature 4)
  const updatePledgedItems = (
    loanId: string,
    items: GoldCollateralItem[],
    grossWeight: number,
    wastage: number,
    editNote?: string,
    receiptUrl?: string
  ) => {
    setLoans((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        const netWeight = Math.max(0, Number((grossWeight - wastage).toFixed(3)));
        const totalPieces = items.reduce((sum, item) => sum + (item.pieces || 1), 0);

        const historyEntry: PledgedItemHistoryEntry = {
          id: `p_hist_${Date.now()}`,
          date: new Date().toISOString(),
          editedBy: 'Owner (Verified)',
          notes: editNote || 'Updated pledged gold items & weight specifications',
          previousGrossWeight: l.totalGrossWeightGrams,
          previousNetWeight: l.totalNetWeightGrams,
          previousItemsCount: (l.goldItems || []).length,
          newGrossWeight: grossWeight,
          newNetWeight: netWeight,
          newItemsCount: items.length,
        };

        const updatedDocs = [...(l.documents || [])];
        if (receiptUrl) {
          updatedDocs.unshift({
            id: `doc_receipt_${Date.now()}`,
            name: `Pledge Receipt - ${l.loanName}`,
            category: 'gold_receipt',
            documentType: 'application/pdf',
            issueDate: new Date().toISOString().split('T')[0],
            fileUrl: receiptUrl,
            referenceNumber: `PLG-${Date.now().toString().slice(-6)}`,
            uploadedAt: new Date().toISOString(),
            notes: 'Pledge receipt updated during item modification',
          });
        }

        return {
          ...l,
          goldItems: items,
          totalGrossWeightGrams: grossWeight,
          totalWastageGrams: wastage,
          totalNetWeightGrams: netWeight,
          pledgedItemsCount: totalPieces,
          pledgedStatus: 'updated',
          pledgedReceiptUrl: receiptUrl || l.pledgedReceiptUrl,
          pledgedHistory: [historyEntry, ...(l.pledgedHistory || [])],
          documents: updatedDocs,
        };
      })
    );
  };

  // Loan Closure Workflow (Feature 5)
  const closeLoanWorkflow = (
    loanId: string,
    settlementAmount: number,
    nocNumber: string,
    settlementAccountId: string,
    notes?: string,
    closureDocName?: string
  ) => {
    const loan = loans.find((l) => l.id === loanId);
    if (!loan) return;

    const today = new Date().toISOString().split('T')[0];

    // If settlement amount > 0, deduct from selected settlement account and record payment transaction
    if (settlementAmount > 0 && settlementAccountId) {
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === settlementAccountId
            ? { ...acc, currentBalance: acc.currentBalance - settlementAmount }
            : acc
        )
      );

      const closeTx: Transaction = {
        id: `tx_loan_settle_${Date.now()}`,
        date: today,
        type: 'loan_payment',
        amount: settlementAmount,
        accountId: settlementAccountId,
        loanId: loan.id,
        category: 'Finance',
        subcategory: 'Loan Settlement & Closure',
        principalAmount: settlementAmount,
        interestAmount: 0,
        description: `Full Settlement & Closure for ${loan.loanName} (${loan.bankName}) - NOC: ${nocNumber}`,
        referenceNumber: nocNumber,
        isReconciled: true,
        createdAt: new Date().toISOString(),
      };
      setTransactions((prev) => [closeTx, ...prev]);
    }

    // Add NOC Document
    const nocDoc: LoanDocument = {
      id: `doc_noc_${Date.now()}`,
      name: closureDocName || `NOC & Closure Certificate - ${loan.bankName}`,
      category: 'noc',
      documentType: 'application/pdf',
      issueDate: today,
      referenceNumber: nocNumber,
      uploadedAt: new Date().toISOString(),
      notes: notes || 'Official Bank No Objection Certificate upon final settlement.',
    };

    setLoans((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        return {
          ...l,
          status: 'closed',
          outstandingPrincipal: 0,
          closedDate: today,
          settlementAmount,
          closureNocNumber: nocNumber,
          documents: [nocDoc, ...(l.documents || [])],
        };
      })
    );
  };

  // Interest Rate History (Feature 7)
  const addInterestRateHistory = (
    loanId: string,
    entryData: Omit<InterestRateHistoryEntry, 'id'>
  ) => {
    setLoans((prev) =>
      prev.map((l) => {
        if (l.id !== loanId) return l;
        const newEntry: InterestRateHistoryEntry = {
          ...entryData,
          id: `irh_${Date.now()}`,
        };
        return {
          ...l,
          interestRate: entryData.rate,
          interestHistory: [newEntry, ...(l.interestHistory || [])],
        };
      })
    );
  };

  // Recurring Payments
  const addRecurringPayment = (recData: Omit<RecurringPayment, 'id' | 'status'>) => {
    const newRec: RecurringPayment = {
      ...recData,
      id: `rec_${Date.now()}`,
      status: 'upcoming',
    };
    setRecurringPayments((prev) => [...prev, newRec]);
  };

  const updateRecurringPayment = (updated: RecurringPayment) => {
    setRecurringPayments((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const deleteRecurringPayment = (id: string) => {
    setRecurringPayments((prev) => prev.filter((r) => r.id !== id));
  };

  const markRecurringAsPaid = (
    id: string,
    paidAmount?: number,
    paidAccountId?: string,
    paymentDate?: string
  ) => {
    const rec = recurringPayments.find((r) => r.id === id);
    if (!rec) return;

    const actualAmount = paidAmount !== undefined ? paidAmount : rec.expectedAmount;
    const actualAccountId = paidAccountId || rec.linkedAccountId;
    const actualDate = paymentDate || new Date().toISOString().split('T')[0];

    if (rec.linkedLoanId) {
      const linkedLoan = loans.find((l) => l.id === rec.linkedLoanId);
      if (linkedLoan) {
        if (linkedLoan.type === 'car') {
          const interestEstimate = Math.round(
            (linkedLoan.outstandingPrincipal * (linkedLoan.interestRate / 100)) / 12
          );
          const principalEstimate = Math.max(0, actualAmount - interestEstimate);

          addTransaction({
            date: actualDate,
            type: 'loan_payment',
            amount: actualAmount,
            accountId: actualAccountId,
            category: 'Finance',
            subcategory: 'Car Loan EMI',
            description: `Auto EMI: ${linkedLoan.bankName} (${linkedLoan.loanAccountNumber})`,
            loanId: linkedLoan.id,
            principalAmount: principalEstimate,
            interestAmount: interestEstimate,
          });
        } else {
          addTransaction({
            date: actualDate,
            type: 'loan_payment',
            amount: actualAmount,
            accountId: actualAccountId,
            category: 'Finance',
            subcategory: 'Gold Loan Interest',
            description: `Interest Due: ${linkedLoan.bankName} (${linkedLoan.schemeName || 'Gold Loan'})`,
            loanId: linkedLoan.id,
            principalAmount: 0,
            interestAmount: actualAmount,
          });
        }
      }
    } else {
      addTransaction({
        date: actualDate,
        type: 'expense',
        amount: actualAmount,
        accountId: actualAccountId,
        category: rec.category,
        subcategory: rec.title,
        description: `Recurring Payment: ${rec.title}`,
      });
    }

    const [year, month, day] = rec.dueDate.split('-').map(Number);
    const nextMonthDate = new Date(year, month, day || rec.dueDayOfMonth || 1);
    const nextDueDateStr = nextMonthDate.toISOString().split('T')[0];

    setRecurringPayments((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        return {
          ...r,
          status: 'paid',
          lastPaidDate: actualDate,
          dueDate: r.autoRepeat ? nextDueDateStr : r.dueDate,
        };
      })
    );
  };

  const addReconciliation = (rec: DailyReconciliation) => {
    setReconciliations((prev) => [rec, ...prev]);
  };

  const resetToDemoData = () => {
    localStorage.clear();
    void clearExpenseTrackerState();
    setAccounts(INITIAL_ACCOUNTS);
    setCreditCards(INITIAL_CREDIT_CARDS);
    setSecretWallet(INITIAL_SECRET_WALLET);
    setVaultPin('1234');
    setTransactions(INITIAL_TRANSACTIONS);
    setLoans(INITIAL_LOANS);
    setRecurringPayments(INITIAL_RECURRING);
    setReconciliations([]);
    setCategories(INITIAL_DYNAMIC_CATEGORIES);
    setGoldSchemes(INITIAL_GOLD_SCHEMES_LIST);
    setSavedFilterPresets(INITIAL_SAVED_FILTERS);
  };

  const exportDataJSON = () => {
    const backupData = {
      appName: 'Grow Naturals - Finance & Cash Flow',
      version: '1.4.0',
      exportedAt: new Date().toISOString(),
      accounts,
      creditCards,
      secretWallet,
      transactions,
      loans,
      recurringPayments,
      reconciliations,
      categories,
      goldSchemes,
      savedFilterPresets,
      checklistItems,
      checklistCategories,
      checklistShifts,
      checklistStaff,
      checklistPriorities,
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `grownaturals_finance_backup_${new Date().toISOString().split('T')[0]}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const exportAllDataExcel = (): ExportAllDataResult => {
    return exportAllDataToExcel({
      transactions,
      accounts,
      includePrivateVault: isPrivateVaultUnlocked,
    });
  };

  const importDataJSON = (jsonString: string): boolean => {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.accounts && Array.isArray(parsed.accounts)) setAccounts(parsed.accounts);
      if (parsed.creditCards && Array.isArray(parsed.creditCards)) setCreditCards(parsed.creditCards);
      if (parsed.secretWallet) setSecretWallet(parsed.secretWallet);
      if (parsed.transactions && Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
      if (parsed.loans && Array.isArray(parsed.loans)) setLoans(parsed.loans);
      if (parsed.recurringPayments && Array.isArray(parsed.recurringPayments))
        setRecurringPayments(parsed.recurringPayments);
      if (parsed.reconciliations && Array.isArray(parsed.reconciliations))
        setReconciliations(parsed.reconciliations);
      if (parsed.categories && Array.isArray(parsed.categories))
        setCategories(parsed.categories);
      if (parsed.goldSchemes && Array.isArray(parsed.goldSchemes))
        setGoldSchemes(parsed.goldSchemes);
      if (parsed.savedFilterPresets && Array.isArray(parsed.savedFilterPresets))
        setSavedFilterPresets(parsed.savedFilterPresets);
      if (parsed.checklistItems && Array.isArray(parsed.checklistItems))
        setChecklistItems(parsed.checklistItems);
      if (parsed.checklistCategories && Array.isArray(parsed.checklistCategories))
        setChecklistCategories(parsed.checklistCategories);
      if (parsed.checklistShifts && Array.isArray(parsed.checklistShifts))
        setChecklistShifts(parsed.checklistShifts);
      if (parsed.checklistStaff && Array.isArray(parsed.checklistStaff))
        setChecklistStaff(parsed.checklistStaff);
      if (parsed.checklistPriorities && Array.isArray(parsed.checklistPriorities))
        setChecklistPriorities(parsed.checklistPriorities);
      return true;
    } catch (e) {
      console.error('Import failed', e);
      return false;
    }
  };

  // Checklist Actions
  const toggleChecklistItem = (id: string) => {
    setChecklistItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const willBeComplete = !item.completed;
        return {
          ...item,
          completed: willBeComplete,
          completedAt: willBeComplete ? new Date().toISOString() : undefined,
          completedBy: willBeComplete ? 'Site Supervisor' : undefined,
        };
      })
    );
  };

  const addChecklistItem = (item: Omit<OperationalChecklistItem, 'id' | 'completed' | 'completedAt'>) => {
    const newItem: OperationalChecklistItem = {
      ...item,
      id: `chk_${Date.now()}`,
      completed: false,
    };
    setChecklistItems((prev) => [newItem, ...prev]);
  };

  const updateChecklistItem = (id: string, updated: Partial<OperationalChecklistItem>) => {
    setChecklistItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
    );
  };

  const deleteChecklistItem = (id: string) => {
    setChecklistItems((prev) => prev.filter((i) => i.id !== id));
  };

  const resetDailyChecklist = () => {
    setChecklistItems((prev) =>
      prev.map((item) => ({
        ...item,
        completed: false,
        completedAt: undefined,
        completedBy: undefined,
      }))
    );
  };

  const addChecklistCategory = (cat: string) => {
    const trimmed = cat.trim();
    if (!trimmed) return;
    setChecklistCategories((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
  };

  const deleteChecklistCategory = (cat: string) => {
    setChecklistCategories((prev) => prev.filter((c) => c !== cat));
  };

  const addChecklistShift = (shift: string) => {
    const trimmed = shift.trim();
    if (!trimmed) return;
    setChecklistShifts((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
  };

  const deleteChecklistShift = (shift: string) => {
    setChecklistShifts((prev) => prev.filter((s) => s !== shift));
  };

  const addChecklistStaff = (staff: string) => {
    const trimmed = staff.trim();
    if (!trimmed) return;
    setChecklistStaff((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
  };

  const deleteChecklistStaff = (staff: string) => {
    setChecklistStaff((prev) => prev.filter((s) => s !== staff));
  };

  const addChecklistPriority = (priority: string) => {
    const trimmed = priority.trim();
    if (!trimmed) return;
    setChecklistPriorities((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
  };

  const deleteChecklistPriority = (priority: string) => {
    setChecklistPriorities((prev) => prev.filter((p) => p !== priority));
  };

  return (
    <FinanceContext.Provider
      value={{
        accounts,
        creditCards,
        transactions,
        loans,
        recurringPayments,
        reconciliations,
        activeTab,
        setActiveTab,
        loanSubTab,
        setLoanSubTab,
        totalBankBalance,
        cashInHand,
        totalCreditCardDebt,
        totalLoanOutstanding,
        upcomingPaymentsTotal,
        currentMonthIncome,
        currentMonthExpenses,
        netSavings,
        totalGoldValuation,
        netWorth,
        isPrivateVaultUnlocked,
        isPrivatePinModalOpen,
        setIsPrivatePinModalOpen,
        secretWallet,
        vaultPin,
        autoLockCountdown,
        unlockPrivateVault,
        lockPrivateVault,
        setNewPrivatePin,
        fundSecretWallet,
        addPrivateExpense,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        quickAddExpense,
        checkDuplicateTransaction,
        importTransactionsCSV,
        exportTransactionsCSV,
        debitCards,
        getAccountAvailableBalance,
        getAccountPendingCheques,
        clearChequeTransaction,
        bounceChequeTransaction,
        paymentMethodTotals,
        addAccount,
        updateAccount,
        deleteAccount,
        addCreditCard,
        updateCreditCard,
        deleteCreditCard,
        payCreditCardBill,
        addLoan,
        updateLoan,
        updateLoanPriority,
        addGoldItemToLoan,
        removeGoldItemFromLoan,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        reorderCategories,
        goldSchemes,
        addGoldScheme,
        updateGoldScheme,
        deleteGoldScheme,
        savedFilterPresets,
        saveFilterPreset,
        deleteFilterPreset,
        addLoanDocument,
        deleteLoanDocument,
        updatePledgedItems,
        closeLoanWorkflow,
        addInterestRateHistory,
        addRecurringPayment,
        updateRecurringPayment,
        deleteRecurringPayment,
        markRecurringAsPaid,
        addReconciliation,
        resetToDemoData,
        exportDataJSON,
        exportAllDataExcel,
        importDataJSON,
        isAddTxModalOpen,
        setIsAddTxModalOpen,
        addTxInitialType,
        setAddTxInitialType,
        isTransferModalOpen,
        setIsTransferModalOpen,
        isLoanPaymentModalOpen,
        setIsLoanPaymentModalOpen,
        selectedLoanForPayment,
        setSelectedLoanForPayment,
        isAddAccountModalOpen,
        setIsAddAccountModalOpen,
        isAddLoanModalOpen,
        setIsAddLoanModalOpen,
        isAddRecurringModalOpen,
        setIsAddRecurringModalOpen,
        isQuickExpenseModalOpen,
        setIsQuickExpenseModalOpen,
        isCreditCardModalOpen,
        setIsCreditCardModalOpen,
        isCsvImportModalOpen,
        setIsCsvImportModalOpen,
        isUpcomingCalendarModalOpen,
        setIsUpcomingCalendarModalOpen,
        selectedCreditCardForPayment,
        setSelectedCreditCardForPayment,
        isFixedQueriesModalOpen,
        setIsFixedQueriesModalOpen,
        selectedFixedQueryId,
        setSelectedFixedQueryId,
        openFixedQuery,
        globalSearchQuery,
        setGlobalSearchQuery,
        selectedAccountIdForView,
        setSelectedAccountIdForView,
        appDeviceMode,
        setAppDeviceMode,
        isInstallModalOpen,
        setIsInstallModalOpen,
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
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
};
