import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  BankAccount,
  FinanceTransaction,
  GoldLoan,
  GoldCollateralItem,
  CarLoan,
  PersonalLoan,
  RecurringPayment,
  FinanceSubView,
  LoanSubTab,
  TransactionType,
} from '../types/finance';

interface FinanceContextType {
  accounts: BankAccount[];
  transactions: FinanceTransaction[];
  goldLoans: GoldLoan[];
  carLoans: CarLoan[];
  personalLoans: PersonalLoan[];
  recurringPayments: RecurringPayment[];
  activeFinanceSubView: FinanceSubView;
  setActiveFinanceSubView: (view: FinanceSubView) => void;
  activeLoanTab: LoanSubTab;
  setActiveLoanTab: (tab: LoanSubTab) => void;

  // Account Management
  addAccount: (account: Omit<BankAccount, 'id' | 'createdAt'>) => string;
  updateAccount: (id: string, updates: Partial<BankAccount>) => void;
  deleteAccount: (id: string) => void;

  // Transactions Management with Balance Updates
  addTransaction: (tx: Omit<FinanceTransaction, 'id' | 'createdAt'>) => string;
  updateTransaction: (id: string, updates: Partial<FinanceTransaction>) => void;
  deleteTransaction: (id: string) => void;

  // Gold Loans
  addGoldLoan: (loan: Omit<GoldLoan, 'id' | 'createdAt'>) => string;
  updateGoldLoan: (id: string, updates: Partial<GoldLoan>) => void;
  deleteGoldLoan: (id: string) => void;
  addGoldCollateralItem: (loanId: string, item: Omit<GoldCollateralItem, 'id' | 'itemNumber'>) => void;
  updateGoldCollateralItem: (loanId: string, itemId: string, updates: Partial<GoldCollateralItem>) => void;
  deleteGoldCollateralItem: (loanId: string, itemId: string) => void;

  // Car Loans
  addCarLoan: (loan: Omit<CarLoan, 'id' | 'createdAt'>) => string;
  updateCarLoan: (id: string, updates: Partial<CarLoan>) => void;
  deleteCarLoan: (id: string) => void;

  // Personal Loans
  addPersonalLoan: (loan: Omit<PersonalLoan, 'id' | 'createdAt'>) => string;
  updatePersonalLoan: (id: string, updates: Partial<PersonalLoan>) => void;
  deletePersonalLoan: (id: string) => void;

  // Recurring Payments
  addRecurringPayment: (payment: Omit<RecurringPayment, 'id'>) => string;
  updateRecurringPayment: (id: string, updates: Partial<RecurringPayment>) => void;
  deleteRecurringPayment: (id: string) => void;
  markRecurringAsPaid: (paymentId: string, customAmount?: number, customAccountId?: string) => void;

  // Computed Portfolio Totals
  totalBankBalance: number;
  totalCashInHand: number;
  totalLiquidAssets: number;
  totalLoanOutstanding: number;
  totalGoldWeightGrams: number;
  netWorth: number;
  thisMonthIncome: number;
  thisMonthExpenses: number;
  upcomingPaymentsTotal: number;

  // Utility Actions
  loadSamplePortfolio: () => void;
  clearAllFinanceData: () => void;
}

const STORAGE_ACCOUNTS = 'terraflow_finance_accounts_v1';
const STORAGE_TRANSACTIONS = 'terraflow_finance_transactions_v1';
const STORAGE_GOLD_LOANS = 'terraflow_finance_gold_loans_v1';
const STORAGE_CAR_LOANS = 'terraflow_finance_car_loans_v1';
const STORAGE_PERSONAL_LOANS = 'terraflow_finance_personal_loans_v1';
const STORAGE_RECURRING = 'terraflow_finance_recurring_v1';

export const SAMPLE_ACCOUNTS: BankAccount[] = [
  {
    id: 'acc-sbi-01',
    accountName: 'SBI Savings',
    bankName: 'State Bank of India',
    accountType: 'Savings',
    accountHolder: 'Mason Walker',
    accountNumberMasked: '••• 4821',
    openingDate: '2025-01-01',
    openingBalance: 50000,
    currentBalance: 125000,
    status: 'Active',
    createdAt: '2025-01-01T00:00:00Z',
  },
  {
    id: 'acc-hdfc-02',
    accountName: 'HDFC Savings',
    bankName: 'HDFC Bank Ltd',
    accountType: 'Savings',
    accountHolder: 'Mason Walker',
    accountNumberMasked: '••• 9104',
    openingDate: '2025-01-01',
    openingBalance: 100000,
    currentBalance: 210000,
    status: 'Active',
    createdAt: '2025-01-01T00:00:00Z',
  },
  {
    id: 'acc-indian-03',
    accountName: 'Indian Bank Current',
    bankName: 'Indian Bank',
    accountType: 'Current',
    accountHolder: 'TerraFlow Landscapes',
    accountNumberMasked: '••• 3371',
    openingDate: '2025-01-01',
    openingBalance: 75000,
    currentBalance: 150000,
    status: 'Active',
    createdAt: '2025-01-01T00:00:00Z',
  },
  {
    id: 'acc-cash-04',
    accountName: 'Cash in Hand',
    bankName: 'Physical Cash Drawer',
    accountType: 'Cash',
    accountHolder: 'Mason Walker',
    accountNumberMasked: 'Cash Drawer',
    openingDate: '2025-01-01',
    openingBalance: 10000,
    currentBalance: 25000,
    status: 'Active',
    createdAt: '2025-01-01T00:00:00Z',
  },
];

export const SAMPLE_GOLD_LOANS: GoldLoan[] = [
  {
    id: 'gld-001',
    bankName: 'Federal Bank / Muthoot',
    customerId: 'CUST-88392',
    loanAccountNumber: 'GL-2025-8819',
    schemeName: 'Super Gold Bullet Scheme',
    loanAmount: 300000,
    interestRate: 12.0,
    openingDate: '2025-04-10',
    tenureMonths: 12,
    interestFrequency: 'Monthly',
    nextInterestDueDate: '2026-11-10',
    status: 'Active',
    interestPaidTotal: 18000,
    principalPaidTotal: 0,
    outstandingPrincipal: 300000,
    linkedAccountId: 'acc-hdfc-02',
    notes: 'Pledged for site equipment acquisition advance.',
    createdAt: '2025-04-10T00:00:00Z',
    collateralItems: [
      {
        id: 'gold-it-1',
        itemNumber: 1,
        description: 'Gold chain',
        grossWeightGrams: 25.0,
        netWeightGrams: 23.0,
        stoneWeightGrams: 2.0,
        purityKarat: '22K (916)',
        valuationAmount: 145000,
        pledgeDate: '2025-04-10',
      },
      {
        id: 'gold-it-2',
        itemNumber: 2,
        description: 'Gold ring',
        grossWeightGrams: 8.0,
        netWeightGrams: 7.0,
        stoneWeightGrams: 1.0,
        purityKarat: '22K (916)',
        valuationAmount: 44000,
        pledgeDate: '2025-04-10',
      },
      {
        id: 'gold-it-3',
        itemNumber: 3,
        description: 'Gold bangle',
        grossWeightGrams: 35.0,
        netWeightGrams: 34.0,
        stoneWeightGrams: 1.0,
        purityKarat: '22K (916)',
        valuationAmount: 215000,
        pledgeDate: '2025-04-10',
      },
    ],
  },
];

export const SAMPLE_CAR_LOANS: CarLoan[] = [
  {
    id: 'car-001',
    bankOrFinancier: 'HDFC Auto Finance',
    loanAccountNumber: 'AUTO-77291',
    vehicleNumber: 'KA 01 MJ 8892',
    vehicleModel: 'Toyota Innova Crysta',
    loanAmount: 600000,
    interestRate: 9.5,
    startDate: '2024-06-05',
    tenureMonths: 48,
    emiAmount: 18500,
    emiDueDay: 5,
    nextDueDate: '2026-11-05',
    outstandingBalance: 420000,
    status: 'Active',
    totalEmisPaid: 16,
    linkedAccountId: 'acc-hdfc-02',
    notes: 'Site operations supervisory vehicle.',
    createdAt: '2024-06-05T00:00:00Z',
  },
];

export const SAMPLE_PERSONAL_LOANS: PersonalLoan[] = [
  {
    id: 'pl-001',
    lenderName: 'ICICI Bank',
    loanAccountNumber: 'PL-38291',
    loanAmount: 200000,
    interestRate: 11.5,
    startDate: '2024-09-15',
    tenureMonths: 24,
    emiAmount: 9370,
    emiDueDay: 15,
    nextDueDate: '2026-11-15',
    outstandingBalance: 130000,
    processingFeePaid: 3500,
    status: 'Active',
    linkedAccountId: 'acc-sbi-01',
    notes: 'Working capital reserve loan.',
    createdAt: '2024-09-15T00:00:00Z',
  },
];

export const SAMPLE_RECURRING: RecurringPayment[] = [
  {
    id: 'rec-001',
    name: 'House rent',
    category: 'Property',
    expectedAmount: 15000,
    frequency: 'Monthly',
    dueDayOfMonth: 1,
    nextDueDate: '2026-11-01',
    reminderDaysBefore: 3,
    linkedAccountId: 'acc-sbi-01',
    linkedAccountName: 'SBI Savings',
    status: 'Upcoming',
    autoRepeat: true,
    notes: 'Monthly residence lease payment.',
  },
  {
    id: 'rec-002',
    name: 'Car EMI (Innova)',
    category: 'Vehicle',
    expectedAmount: 18500,
    frequency: 'Monthly',
    dueDayOfMonth: 5,
    nextDueDate: '2026-11-05',
    reminderDaysBefore: 3,
    linkedAccountId: 'acc-hdfc-02',
    linkedAccountName: 'HDFC Savings',
    status: 'Upcoming',
    autoRepeat: true,
    loanReferenceId: 'car-001',
    notes: 'Auto-debit from HDFC account.',
  },
  {
    id: 'rec-003',
    name: 'Gold loan interest',
    category: 'Finance',
    expectedAmount: 9000,
    frequency: 'Monthly',
    dueDayOfMonth: 10,
    nextDueDate: '2026-11-10',
    reminderDaysBefore: 3,
    linkedAccountId: 'acc-hdfc-02',
    linkedAccountName: 'HDFC Savings',
    status: 'Upcoming',
    autoRepeat: true,
    loanReferenceId: 'gld-001',
    notes: 'Monthly interest as per scheme.',
  },
  {
    id: 'rec-004',
    name: 'Employee Salary',
    category: 'Household',
    expectedAmount: 25000,
    frequency: 'Monthly',
    dueDayOfMonth: 30,
    nextDueDate: '2026-11-30',
    reminderDaysBefore: 3,
    linkedAccountId: 'acc-indian-03',
    linkedAccountName: 'Indian Bank Current',
    status: 'Upcoming',
    autoRepeat: true,
    notes: 'Senior site supervisor salary payout.',
  },
];

export const SAMPLE_TRANSACTIONS: FinanceTransaction[] = [
  {
    id: 'tx-001',
    date: '2026-10-28',
    type: 'Income',
    amount: 120000,
    mainCategory: 'Salary',
    subCategory: 'Monthly Professional Earnings',
    toAccountId: 'acc-hdfc-02',
    toAccountName: 'HDFC Savings',
    description: 'Monthly consulting & operations draw',
    payeeOrPayer: 'TerraFlow Landscapes Client Retainer',
    createdAt: '2026-10-28T10:00:00Z',
  },
  {
    id: 'tx-002',
    date: '2026-10-29',
    type: 'Expense',
    amount: 18500,
    mainCategory: 'Vehicle',
    subCategory: 'Fuel & Maintenance',
    fromAccountId: 'acc-sbi-01',
    fromAccountName: 'SBI Savings',
    description: 'Site inspection fuel & quarterly car service',
    payeeOrPayer: 'Toyota Service Centre',
    createdAt: '2026-10-29T11:00:00Z',
  },
  {
    id: 'tx-003',
    date: '2026-10-30',
    type: 'Expense',
    amount: 15000,
    mainCategory: 'Household',
    subCategory: 'Groceries & Provisions',
    fromAccountId: 'acc-cash-04',
    fromAccountName: 'Cash in Hand',
    description: 'Monthly groceries & household supplies',
    payeeOrPayer: 'Supermarket Cash Payout',
    createdAt: '2026-10-30T14:30:00Z',
  },
  {
    id: 'tx-004',
    date: '2026-10-31',
    type: 'Transfer',
    amount: 20000,
    mainCategory: 'Transfer',
    subCategory: 'ATM Withdrawal / Bank to Cash',
    fromAccountId: 'acc-sbi-01',
    fromAccountName: 'SBI Savings',
    toAccountId: 'acc-cash-04',
    toAccountName: 'Cash in Hand',
    description: 'ATM Cash Withdrawal for daily petty expenses',
    createdAt: '2026-10-31T16:00:00Z',
  },
];

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeFinanceSubView, setActiveFinanceSubView] = useState<FinanceSubView>('transactions');
  const [activeLoanTab, setActiveLoanTab] = useState<LoanSubTab>('all');

  // Initialize with sample portfolio so user immediately sees rich, accurate layout matching specification
  const [accounts, setAccounts] = useState<BankAccount[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACCOUNTS);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return SAMPLE_ACCOUNTS;
  });

  const [transactions, setTransactions] = useState<FinanceTransaction[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TRANSACTIONS);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return SAMPLE_TRANSACTIONS;
  });

  const [goldLoans, setGoldLoans] = useState<GoldLoan[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_GOLD_LOANS);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return SAMPLE_GOLD_LOANS;
  });

  const [carLoans, setCarLoans] = useState<CarLoan[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CAR_LOANS);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return SAMPLE_CAR_LOANS;
  });

  const [personalLoans, setPersonalLoans] = useState<PersonalLoan[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PERSONAL_LOANS);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return SAMPLE_PERSONAL_LOANS;
  });

  const [recurringPayments, setRecurringPayments] = useState<RecurringPayment[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_RECURRING);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return SAMPLE_RECURRING;
  });

  // LocalStorage sync
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(accounts));
      localStorage.setItem(STORAGE_TRANSACTIONS, JSON.stringify(transactions));
      localStorage.setItem(STORAGE_GOLD_LOANS, JSON.stringify(goldLoans));
      localStorage.setItem(STORAGE_CAR_LOANS, JSON.stringify(carLoans));
      localStorage.setItem(STORAGE_PERSONAL_LOANS, JSON.stringify(personalLoans));
      localStorage.setItem(STORAGE_RECURRING, JSON.stringify(recurringPayments));
    } catch {}
  }, [accounts, transactions, goldLoans, carLoans, personalLoans, recurringPayments]);

  // Accounts CRUD
  const addAccount = (accountData: Omit<BankAccount, 'id' | 'createdAt'>): string => {
    const newId = `acc-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    const newAcc: BankAccount = {
      ...accountData,
      id: newId,
      createdAt: new Date().toISOString(),
    };
    setAccounts(prev => [newAcc, ...prev]);
    return newId;
  };

  const updateAccount = (id: string, updates: Partial<BankAccount>) => {
    setAccounts(prev => prev.map(a => (a.id === id ? { ...a, ...updates } : a)));
  };

  const deleteAccount = (id: string) => {
    setAccounts(prev => prev.filter(a => a.id !== id));
  };

  // Transactions CRUD with accounting rules
  const addTransaction = (txData: Omit<FinanceTransaction, 'id' | 'createdAt'>): string => {
    const newId = `tx-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    const newTx: FinanceTransaction = {
      ...txData,
      id: newId,
      createdAt: new Date().toISOString(),
    };

    // Update account balances based on accounting rules
    setAccounts(prev => {
      return prev.map(acc => {
        let balanceChange = 0;

        // If this account is debited (From Account)
        if (txData.fromAccountId === acc.id) {
          balanceChange -= txData.amount;
        }

        // If this account is credited (To Account)
        if (txData.toAccountId === acc.id) {
          balanceChange += txData.amount;
        }

        if (balanceChange !== 0) {
          return {
            ...acc,
            currentBalance: acc.currentBalance + balanceChange,
          };
        }
        return acc;
      });
    });

    // If transaction affects a Gold loan principal
    if (txData.type === 'Gold Loan Principal' && txData.referenceId) {
      setGoldLoans(prev =>
        prev.map(l =>
          l.id === txData.referenceId
            ? {
                ...l,
                principalPaidTotal: l.principalPaidTotal + txData.amount,
                outstandingPrincipal: Math.max(0, l.outstandingPrincipal - txData.amount),
              }
            : l
        )
      );
    }

    // If transaction is Gold Loan Interest
    if (txData.type === 'Gold Loan Interest' && txData.referenceId) {
      setGoldLoans(prev =>
        prev.map(l =>
          l.id === txData.referenceId
            ? {
                ...l,
                interestPaidTotal: l.interestPaidTotal + txData.amount,
              }
            : l
        )
      );
    }

    // If transaction is Car Loan EMI
    if (txData.type === 'Car Loan EMI' && txData.referenceId) {
      const principalPaid = txData.principalPortion || txData.amount * 0.7; // default estimate if not split
      setCarLoans(prev =>
        prev.map(c =>
          c.id === txData.referenceId
            ? {
                ...c,
                totalEmisPaid: c.totalEmisPaid + 1,
                outstandingBalance: Math.max(0, c.outstandingBalance - principalPaid),
              }
            : c
        )
      );
    }

    setTransactions(prev => [newTx, ...prev]);
    return newId;
  };

  const updateTransaction = (id: string, updates: Partial<FinanceTransaction>) => {
    setTransactions(prev => prev.map(t => (t.id === id ? { ...t, ...updates } : t)));
  };

  const deleteTransaction = (id: string) => {
    const tx = transactions.find(t => t.id === id);
    if (tx) {
      // Reverse account balances
      setAccounts(prev => {
        return prev.map(acc => {
          let reverseChange = 0;
          if (tx.fromAccountId === acc.id) {
            reverseChange += tx.amount; // Add back debited amount
          }
          if (tx.toAccountId === acc.id) {
            reverseChange -= tx.amount; // Subtract credited amount
          }
          if (reverseChange !== 0) {
            return {
              ...acc,
              currentBalance: acc.currentBalance + reverseChange,
            };
          }
          return acc;
        });
      });
    }
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  // Gold Loans CRUD
  const addGoldLoan = (loanData: Omit<GoldLoan, 'id' | 'createdAt'>): string => {
    const newId = `gld-${Date.now()}`;
    const newLoan: GoldLoan = {
      ...loanData,
      id: newId,
      createdAt: new Date().toISOString(),
    };
    setGoldLoans(prev => [newLoan, ...prev]);
    return newId;
  };

  const updateGoldLoan = (id: string, updates: Partial<GoldLoan>) => {
    setGoldLoans(prev => prev.map(l => (l.id === id ? { ...l, ...updates } : l)));
  };

  const deleteGoldLoan = (id: string) => {
    setGoldLoans(prev => prev.filter(l => l.id !== id));
  };

  const addGoldCollateralItem = (loanId: string, itemData: Omit<GoldCollateralItem, 'id' | 'itemNumber'>) => {
    setGoldLoans(prev =>
      prev.map(l => {
        if (l.id !== loanId) return l;
        const newItem: GoldCollateralItem = {
          ...itemData,
          id: `gold-it-${Date.now()}-${Math.random().toString(36).substr(2, 3)}`,
          itemNumber: l.collateralItems.length + 1,
        };
        return {
          ...l,
          collateralItems: [...l.collateralItems, newItem],
        };
      })
    );
  };

  const updateGoldCollateralItem = (loanId: string, itemId: string, updates: Partial<GoldCollateralItem>) => {
    setGoldLoans(prev =>
      prev.map(l => {
        if (l.id !== loanId) return l;
        return {
          ...l,
          collateralItems: l.collateralItems.map(it => (it.id === itemId ? { ...it, ...updates } : it)),
        };
      })
    );
  };

  const deleteGoldCollateralItem = (loanId: string, itemId: string) => {
    setGoldLoans(prev =>
      prev.map(l => {
        if (l.id !== loanId) return l;
        const filtered = l.collateralItems.filter(it => it.id !== itemId);
        return {
          ...l,
          collateralItems: filtered.map((it, idx) => ({ ...it, itemNumber: idx + 1 })),
        };
      })
    );
  };

  // Car Loans CRUD
  const addCarLoan = (loanData: Omit<CarLoan, 'id' | 'createdAt'>): string => {
    const newId = `car-${Date.now()}`;
    const newLoan: CarLoan = {
      ...loanData,
      id: newId,
      createdAt: new Date().toISOString(),
    };
    setCarLoans(prev => [newLoan, ...prev]);
    return newId;
  };

  const updateCarLoan = (id: string, updates: Partial<CarLoan>) => {
    setCarLoans(prev => prev.map(c => (c.id === id ? { ...c, ...updates } : c)));
  };

  const deleteCarLoan = (id: string) => {
    setCarLoans(prev => prev.filter(c => c.id !== id));
  };

  // Personal Loans CRUD
  const addPersonalLoan = (loanData: Omit<PersonalLoan, 'id' | 'createdAt'>): string => {
    const newId = `pl-${Date.now()}`;
    const newLoan: PersonalLoan = {
      ...loanData,
      id: newId,
      createdAt: new Date().toISOString(),
    };
    setPersonalLoans(prev => [newLoan, ...prev]);
    return newId;
  };

  const updatePersonalLoan = (id: string, updates: Partial<PersonalLoan>) => {
    setPersonalLoans(prev => prev.map(p => (p.id === id ? { ...p, ...updates } : p)));
  };

  const deletePersonalLoan = (id: string) => {
    setPersonalLoans(prev => prev.filter(p => p.id !== id));
  };

  // Recurring Payments CRUD
  const addRecurringPayment = (paymentData: Omit<RecurringPayment, 'id'>): string => {
    const newId = `rec-${Date.now()}`;
    const newPayment: RecurringPayment = {
      ...paymentData,
      id: newId,
    };
    setRecurringPayments(prev => [newPayment, ...prev]);
    return newId;
  };

  const updateRecurringPayment = (id: string, updates: Partial<RecurringPayment>) => {
    setRecurringPayments(prev => prev.map(r => (r.id === id ? { ...r, ...updates } : r)));
  };

  const deleteRecurringPayment = (id: string) => {
    setRecurringPayments(prev => prev.filter(r => r.id !== id));
  };

  // "Mark as Paid" action:
  // Automatically posts the transaction to ledger, updates bank balance, and sets status to Paid
  const markRecurringAsPaid = (paymentId: string, customAmount?: number, customAccountId?: string) => {
    const rec = recurringPayments.find(r => r.id === paymentId);
    if (!rec) return;

    const amountToPay = customAmount || rec.expectedAmount;
    const accountIdToUse = customAccountId || rec.linkedAccountId;
    const account = accounts.find(a => a.id === accountIdToUse);

    // Determine transaction type and category based on recurring payment
    let txType: TransactionType = 'Expense';
    let mainCategory = rec.category;
    let subCategory = rec.name;

    if (rec.loanReferenceId?.startsWith('car-') || rec.name.toLowerCase().includes('car emi')) {
      txType = 'Car Loan EMI';
      mainCategory = 'Vehicle';
    } else if (rec.loanReferenceId?.startsWith('gld-') || rec.name.toLowerCase().includes('gold loan')) {
      txType = 'Gold Loan Interest';
      mainCategory = 'Finance';
    }

    // Add transaction to ledger
    addTransaction({
      date: new Date().toISOString().split('T')[0],
      type: txType,
      amount: amountToPay,
      mainCategory,
      subCategory,
      fromAccountId: accountIdToUse,
      fromAccountName: account ? account.accountName : rec.linkedAccountName,
      description: `Recurring payment: ${rec.name}`,
      payeeOrPayer: rec.name,
      referenceId: rec.loanReferenceId || rec.id,
    });

    // Advance next due date by 1 month for monthly recurring
    const currentDate = new Date(rec.nextDueDate || new Date());
    currentDate.setMonth(currentDate.getMonth() + 1);
    const nextDateFormatted = currentDate.toISOString().split('T')[0];

    updateRecurringPayment(paymentId, {
      status: 'Paid',
      lastPaidDate: new Date().toISOString().split('T')[0],
      lastPaidAmount: amountToPay,
      nextDueDate: nextDateFormatted,
    });
  };

  // Portfolio Totals & Financial Position
  const totalBankBalance = useMemo(() => {
    return accounts
      .filter(a => a.accountType === 'Savings' || a.accountType === 'Current')
      .reduce((sum, a) => sum + a.currentBalance, 0);
  }, [accounts]);

  const totalCashInHand = useMemo(() => {
    return accounts
      .filter(a => a.accountType === 'Cash' || a.accountType === 'Wallet')
      .reduce((sum, a) => sum + a.currentBalance, 0);
  }, [accounts]);

  const totalLiquidAssets = totalBankBalance + totalCashInHand;

  const totalLoanOutstanding = useMemo(() => {
    const goldOut = goldLoans.reduce((sum, g) => sum + g.outstandingPrincipal, 0);
    const carOut = carLoans.reduce((sum, c) => sum + c.outstandingBalance, 0);
    const plOut = personalLoans.reduce((sum, p) => sum + p.outstandingBalance, 0);
    return goldOut + carOut + plOut;
  }, [goldLoans, carLoans, personalLoans]);

  const totalGoldWeightGrams = useMemo(() => {
    return goldLoans.reduce((sum, g) => {
      const itemsWeight = g.collateralItems.reduce((iSum, it) => iSum + it.grossWeightGrams, 0);
      return sum + itemsWeight;
    }, 0);
  }, [goldLoans]);

  const netWorth = totalLiquidAssets - totalLoanOutstanding;

  const thisMonthIncome = useMemo(() => {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return transactions
      .filter(t => t.type === 'Income' && t.date.startsWith(currentMonth))
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const thisMonthExpenses = useMemo(() => {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return transactions
      .filter(
        t =>
          (t.type === 'Expense' || t.type === 'Gold Loan Interest') &&
          t.date.startsWith(currentMonth)
      )
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const upcomingPaymentsTotal = useMemo(() => {
    return recurringPayments
      .filter(r => r.status === 'Upcoming' || r.status === 'Overdue')
      .reduce((sum, r) => sum + r.expectedAmount, 0);
  }, [recurringPayments]);

  const loadSamplePortfolio = () => {
    setAccounts(SAMPLE_ACCOUNTS);
    setTransactions(SAMPLE_TRANSACTIONS);
    setGoldLoans(SAMPLE_GOLD_LOANS);
    setCarLoans(SAMPLE_CAR_LOANS);
    setPersonalLoans(SAMPLE_PERSONAL_LOANS);
    setRecurringPayments(SAMPLE_RECURRING);
  };

  const clearAllFinanceData = () => {
    setAccounts([]);
    setTransactions([]);
    setGoldLoans([]);
    setCarLoans([]);
    setPersonalLoans([]);
    setRecurringPayments([]);
  };

  return (
    <FinanceContext.Provider
      value={{
        accounts,
        transactions,
        goldLoans,
        carLoans,
        personalLoans,
        recurringPayments,
        activeFinanceSubView,
        setActiveFinanceSubView,
        activeLoanTab,
        setActiveLoanTab,

        addAccount,
        updateAccount,
        deleteAccount,

        addTransaction,
        updateTransaction,
        deleteTransaction,

        addGoldLoan,
        updateGoldLoan,
        deleteGoldLoan,
        addGoldCollateralItem,
        updateGoldCollateralItem,
        deleteGoldCollateralItem,

        addCarLoan,
        updateCarLoan,
        deleteCarLoan,

        addPersonalLoan,
        updatePersonalLoan,
        deletePersonalLoan,

        addRecurringPayment,
        updateRecurringPayment,
        deleteRecurringPayment,
        markRecurringAsPaid,

        totalBankBalance,
        totalCashInHand,
        totalLiquidAssets,
        totalLoanOutstanding,
        totalGoldWeightGrams,
        netWorth,
        thisMonthIncome,
        thisMonthExpenses,
        upcomingPaymentsTotal,

        loadSamplePortfolio,
        clearAllFinanceData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) throw new Error('useFinance must be used within a FinanceProvider');
  return context;
};
