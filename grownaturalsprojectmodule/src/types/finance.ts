export type AccountType = 'Savings' | 'Current' | 'Cash' | 'Wallet';

export interface BankAccount {
  id: string;
  accountName: string; // e.g. "SBI Savings", "HDFC Savings", "Cash in hand"
  bankName: string;    // e.g. "State Bank of India", "HDFC Bank", "Cash"
  accountType: AccountType;
  accountHolder: string;
  accountNumberMasked: string; // e.g. "••• 4821" or "Cash"
  openingDate: string;
  openingBalance: number;
  currentBalance: number;
  status: 'Active' | 'Inactive';
  notes?: string;
  createdAt: string;
}

export type MainExpenseCategory =
  | 'Household'
  | 'Personal'
  | 'Property'
  | 'Finance'
  | 'Vehicle'
  | 'Family'
  | 'Other';

export type MainIncomeCategory =
  | 'Salary'
  | 'Business / Client Receipts'
  | 'Rental Income'
  | 'Investments / Dividends'
  | 'Interest Income'
  | 'Other Income';

export type TransactionType =
  | 'Expense'
  | 'Income'
  | 'Transfer'
  | 'Gold Loan Interest'
  | 'Gold Loan Principal'
  | 'Car Loan EMI'
  | 'Personal Loan EMI'
  | 'Loan Disbursal';

export interface FinanceTransaction {
  id: string;
  date: string;
  type: TransactionType;
  amount: number;
  mainCategory: string; // MainExpenseCategory or MainIncomeCategory or "Transfer" or "Loan"
  subCategory?: string;  // e.g. "Groceries", "Fuel", "Car EMI Interest", etc.
  fromAccountId?: string; // Account debited (for Expense, Transfer, Loan Repayment)
  fromAccountName?: string;
  toAccountId?: string;   // Account credited (for Income, Transfer, Loan Disbursal)
  toAccountName?: string;
  description: string;
  payeeOrPayer?: string;
  receiptPhoto?: string;
  referenceId?: string; // loanId or recurringId
  principalPortion?: number; // for EMI / loan principal (liability reduction)
  interestPortion?: number;  // for EMI / loan interest (expense)
  createdAt: string;
}

export interface GoldCollateralItem {
  id: string;
  itemNumber: number;
  description: string;   // e.g. "Gold chain", "Gold ring", "Gold bangle"
  pieceCount?: number;   // e.g. 1, 2, 4 pieces
  grossWeightGrams: number;
  netWeightGrams: number;
  stoneWeightGrams: number;
  stoneDeductionType?: 'grams' | 'percentage';
  purityKarat: string;    // e.g. "22K (91.6%)", "24K (99.9%)", "18K (75%)"
  valuationAmount: number;
  pledgeDate: string;
}

export interface GoldLoan {
  id: string;
  bankName: string;            // Loan provider (e.g. "Federal Bank", "SBI Gold Loan", "Muthoot Finance")
  bankBranch?: string;         // e.g. "Main Branch"
  customerId: string;          // Customer identification
  loanAccountNumber: string;   // Loan reference
  schemeName: string;          // Scheme name (e.g. "Bank Gold Pledge", "Super Gold Bullet Scheme")
  loanAmount: number;          // Sanctioned / disbursed
  interestRate: number;        // Annual percentage (e.g. 9.75%)
  openingDate: string;         // Start date (YYYY-MM-DD)
  tenureMonths: number;        // Duration in months (e.g. 12)
  interestFrequency: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'At Maturity';
  interestDueDay?: number;     // e.g. 10th of every month
  nextInterestDueDate: string; // Next interest due date
  status: 'Active' | 'Closed' | 'Overdue';
  collateralItems: GoldCollateralItem[];
  interestPaidTotal: number;
  principalPaidTotal: number;
  outstandingPrincipal: number;
  linkedAccountId?: string;    // Account from which payments are typically made
  operatingAccountId?: string; // Disbursal receiving account
  autoReflectDisbursal?: boolean;
  marketGoldRatePerGram?: number;
  notes?: string;
  createdAt: string;
}


export interface CarLoan {
  id: string;
  bankOrFinancier: string;     // e.g. "HDFC Bank Car Loan"
  loanAccountNumber: string;
  vehicleNumber: string;       // e.g. "KA 01 MJ 8892"
  vehicleModel: string;        // e.g. "Toyota Innova Crysta"
  loanAmount: number;          // Original loan amount
  interestRate: number;        // Annual percentage
  startDate: string;
  tenureMonths: number;
  emiAmount: number;           // Monthly EMI
  emiDueDay: number;           // e.g. 5th of each month
  nextDueDate: string;
  outstandingBalance: number;  // Current principal balance
  status: 'Active' | 'Closed';
  totalEmisPaid: number;
  linkedAccountId?: string;
  notes?: string;
  createdAt: string;
}

export interface PersonalLoan {
  id: string;
  lenderName: string;          // e.g. "ICICI Bank"
  loanAccountNumber: string;
  loanAmount: number;
  interestRate: number;
  startDate: string;
  tenureMonths: number;
  emiAmount: number;
  emiDueDay: number;
  nextDueDate: string;
  outstandingBalance: number;
  processingFeePaid: number;
  status: 'Active' | 'Closed';
  linkedAccountId?: string;
  notes?: string;
  createdAt: string;
}

export interface RecurringPayment {
  id: string;
  name: string;                // e.g. "House rent", "Car loan EMI", "Gold loan interest", "Employee salary"
  category: string;            // "Property", "Vehicle", "Finance", "Family", "Utilities"
  expectedAmount: number;
  frequency: 'Monthly' | 'Quarterly' | 'Yearly';
  dueDayOfMonth: number;       // e.g. 1 for 1st of month
  nextDueDate: string;         // YYYY-MM-DD
  reminderDaysBefore: number;  // e.g. 3 days before
  linkedAccountId: string;
  linkedAccountName: string;
  status: 'Upcoming' | 'Paid' | 'Partial' | 'Overdue';
  lastPaidDate?: string;
  lastPaidAmount?: number;
  autoRepeat: boolean;
  loanReferenceId?: string;    // if tied to a Gold or Car loan
  notes?: string;
}

export type FinanceSubView =
  | 'dashboard'
  | 'transactions'
  | 'bank-accounts'
  | 'loans'
  | 'recurring'
  | 'reports';

export type LoanSubTab = 'all' | 'gold' | 'car' | 'personal' | 'emi';

