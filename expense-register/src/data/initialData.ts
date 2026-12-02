import {
  BankAccount,
  Transaction,
  Loan,
  RecurringPayment,
  CreditCard,
  SecretWallet,
  DynamicCategory,
  GoldLoanSchemeDefinition,
  SavedFilterPreset,
} from '../types/finance';

export interface PrivateCategoryDef {
  category: string;
  subcategories: string[];
}

export const PRIVATE_CATEGORIES: PrivateCategoryDef[] = [
  {
    category: 'Discreet Gifts',
    subcategories: ['Surprise Jewellery', 'Anniversary Gift', 'Secret Celebration', 'Custom Order'],
  },
  {
    category: 'Confidential Investments',
    subcategories: ['Private Bullion', 'Untracked Equity', 'Direct Lending', 'Angel Syndicate'],
  },
  {
    category: 'Personal Health',
    subcategories: ['Alternative Therapy', 'Specialist Consultation', 'Confidential Wellness', 'Personal Care'],
  },
  {
    category: 'Private Travel',
    subcategories: ['Discreet Resort', 'Private Taxi / Fleet', 'Confidential Booking', 'Solo Weekend'],
  },
  {
    category: 'Personal Stash',
    subcategories: ['Emergency Stash', 'Discreet Cash Draw', 'Untracked Safe Deposit'],
  },
  {
    category: 'Luxury Personal Items',
    subcategories: ['Collector Timepiece', 'Designer Wear', 'Fine Art', 'Precious Stone'],
  },
];

export const INITIAL_SECRET_WALLET: SecretWallet = {
  id: 'wallet_secret_1',
  name: 'Private Secret Wallet',
  openingBalance: 0,
  currentBalance: 0,
  totalFunded: 0,
  totalSpent: 0,
  status: 'locked',
};

export const INITIAL_CHECKLIST_ITEMS: import('../types/finance').OperationalChecklistItem[] = [];

export const EXPENSE_TAXONOMY: Record<string, string[]> = {
  Household: ['Groceries', 'Food & Dining', 'Electricity', 'Water', 'LPG / Gas', 'Home Maintenance'],
  Personal: ['Shopping', 'Medical & Pharmacy', 'Travel & Commute', 'Fitness & Wellness', 'Entertainment'],
  Property: ['House Rent', 'Society Maintenance', 'Property Tax', 'Home Renovation'],
  Finance: ['Loan Interest', 'Bank Charges', 'Credit Card Fees', 'Investment Fees'],
  Vehicle: ['Fuel', 'Vehicle Service', 'Insurance', 'Parking & Toll', 'Accessories'],
  Family: ['Education & Tuition', 'Personal Needs', 'Gifts & Celebrations', 'Childcare'],
  Adjustment: ['Opening Balance Reconcile', 'Cash Drawer True-Up', 'Rounding Adjustment', 'Bank Fee Adjustment'],
  Other: ['Miscellaneous', 'Donations', 'Uncategorized'],
};

export const INITIAL_DYNAMIC_CATEGORIES: DynamicCategory[] = [
  {
    id: 'cat_household',
    name: 'Household',
    icon: 'Home',
    color: '#fae4be',
    subcategories: ['Groceries', 'Food & Dining', 'Electricity', 'Water', 'LPG / Gas', 'Home Maintenance'],
    monthlyBudget: 25000,
    type: 'expense',
    visibility: 'normal',
    status: 'active',
    orderIndex: 0,
  },
  {
    id: 'cat_vehicle',
    name: 'Vehicle',
    icon: 'Car',
    color: '#a9cefa',
    subcategories: ['Fuel', 'Vehicle Service', 'Insurance', 'Parking & Toll', 'Accessories'],
    monthlyBudget: 12000,
    type: 'expense',
    visibility: 'normal',
    status: 'active',
    orderIndex: 1,
  },
  {
    id: 'cat_personal',
    name: 'Personal',
    icon: 'ShoppingBag',
    color: '#f7b0c3',
    subcategories: ['Shopping', 'Medical & Pharmacy', 'Travel & Commute', 'Fitness & Wellness', 'Entertainment'],
    monthlyBudget: 15000,
    type: 'expense',
    visibility: 'normal',
    status: 'active',
    orderIndex: 2,
  },
  {
    id: 'cat_property',
    name: 'Property',
    icon: 'Building2',
    color: '#bad7fb',
    subcategories: ['House Rent', 'Society Maintenance', 'Property Tax', 'Home Renovation'],
    monthlyBudget: 20000,
    type: 'expense',
    visibility: 'normal',
    status: 'active',
    orderIndex: 3,
  },
  {
    id: 'cat_finance',
    name: 'Finance',
    icon: 'Coins',
    color: '#cfb9f9',
    subcategories: ['Loan Interest', 'Bank Charges', 'Credit Card Fees', 'Investment Fees'],
    monthlyBudget: 15000,
    type: 'expense',
    visibility: 'normal',
    status: 'active',
    orderIndex: 4,
  },
  {
    id: 'cat_family',
    name: 'Family',
    icon: 'Users',
    color: '#fdecd2',
    subcategories: ['Education & Tuition', 'Personal Needs', 'Gifts & Celebrations', 'Childcare'],
    monthlyBudget: 18000,
    type: 'expense',
    visibility: 'normal',
    status: 'active',
    orderIndex: 5,
  },
  {
    id: 'cat_salary',
    name: 'Salary',
    icon: 'Briefcase',
    color: '#bbf2d6',
    subcategories: ['Monthly Salary', 'Bonus', 'Overtime', 'Incentives'],
    monthlyBudget: 0,
    type: 'income',
    visibility: 'normal',
    status: 'active',
    orderIndex: 6,
  },
  {
    id: 'cat_operations',
    name: 'Operations',
    icon: 'Briefcase',
    color: '#fed7aa',
    subcategories: ['Daily Wages', 'Material Costs', 'Petty Cash', 'Site Tools', 'Logistics'],
    monthlyBudget: 60000,
    type: 'expense',
    visibility: 'normal',
    status: 'active',
    orderIndex: 7,
  },
  {
    id: 'cat_business',
    name: 'Business',
    icon: 'TrendingUp',
    color: '#d1fae5',
    subcategories: ['Client Invoices', 'Sales Revenue', 'Consulting'],
    monthlyBudget: 0,
    type: 'income',
    visibility: 'normal',
    status: 'active',
    orderIndex: 8,
  },
  {
    id: 'cat_investment',
    name: 'Investments',
    icon: 'Gem',
    color: '#fae4be',
    subcategories: ['Gold Bullion', 'Mutual Funds', 'Fixed Deposits', 'Dividends'],
    monthlyBudget: 0,
    type: 'both',
    visibility: 'normal',
    status: 'active',
    orderIndex: 8,
  },
];

export const INITIAL_GOLD_SCHEMES_LIST: GoldLoanSchemeDefinition[] = [
  {
    id: 'scheme_sbi_a',
    bankName: 'SBI',
    schemeName: 'Gold Loan Scheme A',
    code: 'SBI-GL-A',
    regularInterestRate: 9.50,
    interestMethod: 'daily_simple',
    dayCountBasis: 'actual_365',
    tenureMonths: 12,
    enableOverdueInterest: true,
    overdueInterestMethod: 'replace_regular',
    overdueRate: 12.00,
    overdueStart: 'after_due_date',
    gracePeriodDays: 0,
    description: 'SBI Standard Jewellery Pledge Scheme with 9.5% regular & 12% overdue rate',
  },
  {
    id: 'scheme_indian_jewel',
    bankName: 'Indian Bank',
    schemeName: 'Jewel Loan',
    code: 'IB-JL-1',
    regularInterestRate: 8.75,
    interestMethod: 'daily_simple',
    dayCountBasis: 'actual_365',
    tenureMonths: 12,
    enableOverdueInterest: true,
    overdueInterestMethod: 'replace_regular',
    overdueRate: 11.50,
    overdueStart: 'after_due_date',
    gracePeriodDays: 7,
    description: 'Indian Bank concessional jewel credit with 7 days grace period',
  },
  {
    id: 'scheme_canara_gold',
    bankName: 'Canara Bank',
    schemeName: 'Gold Scheme',
    code: 'CN-GOLD',
    regularInterestRate: 9.00,
    interestMethod: 'daily_simple',
    dayCountBasis: 'actual_365',
    tenureMonths: 12,
    enableOverdueInterest: true,
    overdueInterestMethod: 'replace_regular',
    overdueRate: 12.50,
    overdueStart: 'after_due_date',
    gracePeriodDays: 0,
    description: 'Canara Bank regular gold pledge facility',
  },
  {
    id: 'scheme_kgl_agri',
    bankName: 'SBI',
    schemeName: 'KGL (Krishi Gold Loan)',
    code: 'KGL',
    regularInterestRate: 8.50,
    interestMethod: 'daily_simple',
    dayCountBasis: 'actual_365',
    tenureMonths: 12,
    enableOverdueInterest: true,
    overdueInterestMethod: 'replace_regular',
    overdueRate: 11.00,
    overdueStart: 'after_due_date',
    gracePeriodDays: 15,
    description: 'Concessional Agri Gold Credit scheme with subsidized interest rate',
  },
];

export const INITIAL_SAVED_FILTERS: SavedFilterPreset[] = [];

export const COMMON_TAGS = [
  '#Groceries',
  '#Fuel',
  '#Medical',
  '#JewelleryBusiness',
  '#HouseRent',
  '#CarMaintenance',
  '#DiningOut',
  '#TripToJaipur',
  '#FestivalShopping',
  '#OfficeExpense',
];

export const FAMILY_MEMBERS = ['Self', 'Spouse', 'Parents', 'Children', 'Household'] as const;

export const INITIAL_CREDIT_CARDS: CreditCard[] = [];

export const INITIAL_DEBIT_CARDS: import('../types/finance').DebitCardOption[] = [];

export const INCOME_TAXONOMY: Record<string, string[]> = {
  Salary: ['Monthly Salary', 'Bonus', 'Overtime', 'Incentives'],
  Business: ['Client Invoices', 'Sales Revenue', 'Consulting'],
  Investment: ['Dividends', 'Interest Returns', 'Mutual Fund Gains', 'Rental Income'],
  Other: ['Gifts Received', 'Tax Refund', 'Cashback', 'Miscellaneous Income'],
};

export const INITIAL_ACCOUNTS: BankAccount[] = [];

export const INITIAL_LOANS: Loan[] = [];

export const INITIAL_RECURRING: RecurringPayment[] = [];

export const INITIAL_TRANSACTIONS: Transaction[] = [];

// Historical monthly aggregated trends for illustrative dashboard chart (Jul - Oct)
export const MONTHLY_TRENDS = [];
