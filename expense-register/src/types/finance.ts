export type AccountType = 'savings' | 'current' | 'cash' | 'credit_card' | 'wallet' | 'other';

export interface BankAccount {
  id: string;
  name: string; // e.g. "SBI Savings", "HDFC Savings", "Cash in hand"
  bankName: string; // "State Bank of India", "HDFC Bank", "Cash", etc.
  accountType: AccountType;
  accountHolder: string;
  accountNumberMasked: string; // e.g. "•••• 4821" or "N/A"
  openingDate: string; // YYYY-MM-DD
  openingBalance: number;
  currentBalance: number;
  status: 'active' | 'inactive';
  color?: string;
  icon?: string;
}

export interface CreditCard {
  id: string;
  name: string; // e.g. "HDFC Millennia", "ICICI Amazon Pay"
  bankName: string;
  lastFourDigits: string;
  creditLimit: number;
  currentOutstanding: number;
  availableLimit: number;
  statementDateDay: number; // e.g. 15
  paymentDueDateDay: number; // e.g. 5
  lastBilledAmount: number;
  minAmountDue: number;
  status: 'active' | 'inactive';
  linkedBankAccountId?: string;
  color?: string;
}

export type TransactionType = 'expense' | 'income' | 'transfer' | 'loan_payment' | 'loan_disbursal' | 'adjustment';

export interface SplitExpenseItem {
  id: string;
  category: string;
  subcategory?: string;
  amount: number;
  description?: string;
}

export type FamilyMember = 'Self' | 'Spouse' | 'Parents' | 'Children' | 'Household' | 'Other';

export type PrivacyLevel = 'normal' | 'hidden_details' | 'private_vault';

export interface SecretWallet {
  id: string;
  name: string;
  openingBalance: number;
  currentBalance: number;
  totalFunded: number;
  totalSpent: number;
  status: 'active' | 'locked';
}

export type ExpensePaymentMethod = 'gpay' | 'cash' | 'debit_card' | 'credit_card' | 'cheque';

export type ChequeStatus = 'issued' | 'cleared' | 'bounced';

export interface ChequeDetails {
  chequeNumber: string;
  chequeDate: string;
  payee: string;
  status: ChequeStatus;
  clearedDate?: string;
  bankAccountId: string;
}

export type UpiAppType = 'GPay' | 'PhonePe' | 'Paytm' | 'Amazon Pay' | 'BHIM' | 'CRED' | 'Other';

export interface UpiDetails {
  upiApp: UpiAppType;
  upiTxnId?: string;
  senderVpa?: string;
  receiverVpa?: string;
}

export interface DebitCardDetails {
  cardName: string;
  lastFourDigits?: string;
  linkedAccountId: string;
  authCode?: string;
}

export interface PaymentSplitMethod {
  id: string;
  method: ExpensePaymentMethod;
  amount: number;
  accountId?: string;
  creditCardId?: string;
  note?: string;
}

export interface DebitCardOption {
  id: string;
  cardName: string;
  bankName: string;
  lastFourDigits: string;
  linkedAccountId: string;
}

export interface Transaction {
  id: string;
  date: string; // ISO string or YYYY-MM-DD
  type: TransactionType;
  amount: number;
  accountId: string; // Source account (or destination for income)
  toAccountId?: string; // For transfers
  category: string;
  subcategory?: string;
  description: string;
  referenceNumber?: string;
  receiptUrl?: string; // simulated or base64 image
  receiptFileName?: string;

  // Payment Method architecture (Prompt 9)
  paymentMethod?: ExpensePaymentMethod;
  paidTo?: string; // e.g. "Petrol Bunk", "Sharma Electricals", "Amazon"
  expenseNature?: 'personal' | 'business'; // Personal vs Business
  projectName?: string; // e.g. "Green Valley Villa Landscaping"
  materialCategory?: string; // e.g. "Fertilizer & Soil", "Irrigation Parts"

  // Detailed payment method metadata
  chequeDetails?: ChequeDetails;
  upiDetails?: UpiDetails;
  debitCardDetails?: DebitCardDetails;

  // Split Payment across multiple methods
  isPaymentSplit?: boolean;
  paymentSplits?: PaymentSplitMethod[];

  // Privacy & Secret Vault
  privacyLevel?: PrivacyLevel;
  isPrivate?: boolean;

  // Split expenses feature (category-wise)
  isSplit?: boolean;
  splitDetails?: SplitExpenseItem[];

  // Family member tracking
  familyMember?: FamilyMember | string;

  // Expense tags grouping (e.g. #Trip, #Vehicle, #Medical)
  tags?: string[];

  // Credit card linkage
  creditCardId?: string;

  // Adjustment specific (balance true-up)
  adjustmentType?: 'credit' | 'debit';

  // Loan specific split (Crucial accounting rule)
  loanId?: string;
  principalAmount?: number; // Not counted as expense; reduces loan balance
  interestAmount?: number; // Counted as expense
  processingFee?: number; // Counted as expense
  otherCharges?: number;

  // GST Accounting & Invoicing
  gstDetails?: GstDetails;

  // Audit & reconciliation
  isReconciled?: boolean;
  createdAt: string;
}

export interface GstDetails {
  gstRate: number; // 0, 5, 12, 18, 28
  gstType: 'cgst_sgst' | 'igst' | 'exempt' | 'nil_rated'; // Intra-state (CGST+SGST) vs Inter-state (IGST)
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  invoiceNumber?: string;
  invoiceDate?: string;
  gstin?: string; // Vendor or Customer GSTIN
  partyName?: string;
  placeOfSupply?: string; // e.g. "33-Tamil Nadu", "29-Karnataka"
  hsnSacCode?: string; // e.g. "0602", "8424", "3101", "3808"
  itcEligibility?: 'eligible' | 'ineligible' | 'blocked';
  reverseCharge?: boolean; // RCM
}


export type LoanType = 'gold' | 'car' | 'personal';
export type LoanPriority = 'critical' | 'high' | 'medium' | 'low';

export type GoldSchemeType = 'KGL' | 'Agri' | 'Retail' | 'General' | 'Commercial' | 'Other';

export interface GoldSchemeConfig {
  code: GoldSchemeType;
  name: string;
  defaultInterestRate: number; // in % p.a.
  description: string;
  badgeColor: string;
}

export const GOLD_SCHEMES: Record<GoldSchemeType, GoldSchemeConfig> = {
  KGL: {
    code: 'KGL',
    name: 'KGL (Krishi Gold Loan)',
    defaultInterestRate: 8.5,
    description: 'Concessional Agri Gold Credit scheme with subsidized interest rate',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  Agri: {
    code: 'Agri',
    name: 'Agri (Agricultural Subsidized)',
    defaultInterestRate: 7.0,
    description: 'Priority sector agriculture gold loan with lowest interest rate',
    badgeColor: 'bg-green-100 text-green-800 border-green-300',
  },
  Retail: {
    code: 'Retail',
    name: 'Retail Gold Loan',
    defaultInterestRate: 10.5,
    description: 'Standard retail consumer gold loan against jewellery collateral',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  General: {
    code: 'General',
    name: 'General Commercial Gold Scheme',
    defaultInterestRate: 12.0,
    description: 'Commercial instant liquidity gold loan scheme',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
  },
  Commercial: {
    code: 'Commercial',
    name: 'Commercial SME Gold Credit',
    defaultInterestRate: 13.5,
    description: 'Business and trader working capital gold line',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  Other: {
    code: 'Other',
    name: 'Custom / Other Scheme',
    defaultInterestRate: 11.0,
    description: 'Custom lender specific gold pledge scheme',
    badgeColor: 'bg-stone-100 text-stone-800 border-stone-300',
  },
};

export interface GoldCollateralItem {
  id: string;
  itemNumber?: number;
  itemName?: string; // e.g. "Ring", "Ear ring", "Chain", "Bangle"
  pieces?: number; // e.g. 2, 4
  description: string; // e.g. "Ring 2 pc", "Ear ring 2 pc" or "Gold chain"
  grossWeight?: number; // in grams (optional per item)
  netWeight?: number; // in grams (optional per item)
  grossWeightGrams?: number;
  netWeightGrams?: number;
  wastageGrams?: number;
  stoneWeight?: number; // in grams (optional per item)
  purity?: string; // e.g. "22K (916)", "24K", "18K"
  valuation?: number; // in ₹
  pledgeDate?: string; // YYYY-MM-DD
}

export interface PledgedItemHistoryEntry {
  id: string;
  timestamp?: string;
  date?: string;
  action?: 'initial_entry' | 'updated' | 'item_added' | 'item_removed';
  editedBy?: string;
  totalItems?: number;
  totalGrossWeight?: number;
  totalNetWeight?: number;
  notes?: string;
  note?: string;
  previousGrossWeight?: number;
  previousNetWeight?: number;
  previousItemsCount?: number;
  newGrossWeight?: number;
  newNetWeight?: number;
  newItemsCount?: number;
}

export type LoanDocumentType =
  | 'loan_agreement'
  | 'agreement'
  | 'cash_receipt'
  | 'gold_receipt'
  | 'interest_receipt'
  | 'bank_statement'
  | 'noc'
  | 'closure_certificate'
  | 'closure_cert'
  | 'other';

export interface LoanDocument {
  id: string;
  loanId?: string;
  name: string;
  type?: LoanDocumentType;
  category?: LoanDocumentType;
  documentType?: string;
  documentDate?: string;
  issueDate?: string;
  referenceNumber?: string;
  fileUrl?: string;
  fileName?: string;
  notes?: string;
  createdAt?: string;
  uploadedAt?: string;
}

export interface InterestRateHistoryEntry {
  id: string;
  effectiveDate?: string;
  date?: string;
  rate: number;
  type?: 'Regular' | 'Revised' | 'Overdue' | 'regular' | 'revised' | 'overdue';
  reason?: string;
}

export interface GoldLoanSchemeDefinition {
  id: string;
  bankName: string;
  schemeName: string;
  code: string;
  regularInterestRate: number; // in % p.a.
  interestMethod: 'daily_simple' | 'monthly' | 'monthly_simple' | 'compound';
  dayCountBasis: 'actual_365' | 'actual_360' | '30_360';
  tenureMonths: number;
  enableOverdueInterest: boolean;
  overdueInterestMethod: 'replace_regular' | 'additional_penal' | 'penalty_surcharge';
  overdueRate?: number; // in % p.a.
  overdueStart: 'after_due_date' | 'immediate' | 'from_disbursement';
  gracePeriodDays: number;
  description?: string;
  isCustom?: boolean;
}

export interface DynamicCategory {
  id: string;
  name: string;
  icon?: string;
  color?: string;
  parentCategory?: string;
  subcategories: string[];
  monthlyBudget?: number;
  type: 'income' | 'expense' | 'both';
  visibility: 'normal' | 'private';
  status: 'active' | 'disabled';
  orderIndex: number;
}

export interface SavedFilterPreset {
  id: string;
  name: string;
  type?: string;
  category?: string;
  accountId?: string;
  paymentMode?: string;
  paymentMethod?: string;
  dateRange?: string;
  searchTerm?: string;
  minAmount?: number;
  maxAmount?: number;
  privacyLevel?: string;
}

export interface Loan {
  id: string;
  type: LoanType;
  bankName: string;
  loanName?: string;
  loanAccountNumber: string;
  customerId?: string;
  loanAmount: number; // Sanctioned principal
  interestRate: number; // Annual %
  openingDate: string;
  tenureMonths: number;
  status: 'active' | 'closed' | 'overdue';
  outstandingPrincipal: number;
  totalInterestPaid: number;
  linkedAccountId?: string; // Bank account used for payments
  monthlyInterestEstimate?: number;
  maturityDate?: string;

  // Priority Alignment
  priority?: LoanPriority;
  priorityRank?: number; // 1 = highest / critical priority, 2 = high, etc.
  priorityReason?: string;

  // Gold loan specific
  schemeType?: GoldSchemeType;
  schemeName?: string;
  totalGrossWeightGrams?: number; // Total packet gross weight in grams
  totalWastageGrams?: number; // Total stone/wax/wastage deduction in grams
  totalNetWeightGrams?: number; // Calculated net pure gold weight (gross - wastage)
  pledgedItemsCount?: number;
  pledgedReceiptUrl?: string;
  goldPurity?: string; // e.g. "22K (916)"
  goldMarketRatePerGram?: number; // e.g. ₹6,800/g
  interestFrequency?: 'monthly' | 'quarterly' | 'at_maturity' | 'custom';
  nextInterestDueDate?: string;
  goldItems?: GoldCollateralItem[];

  // Pledged item management & history (Prompt 4)
  pledgedStatus?: 'complete' | 'incomplete' | 'updated';
  pledgedHistory?: PledgedItemHistoryEntry[];

  // Loan Document Vault (Prompt 5)
  documents?: LoanDocument[];

  // Interest Rate History (Prompt 7)
  interestHistory?: InterestRateHistoryEntry[];

  // Loan Closure Workflow (Prompt 5)
  closureNocNumber?: string;
  closureCertificateUrl?: string;
  closedDate?: string;
  settlementAmount?: number;

  // Car loan specific
  vehicleNumber?: string;
  emiAmount?: number;
  emiDueDateDay?: number; // 1-31
  nextEmiDate?: string;
  schedule?: EmiScheduleItem[];

  // Personal loan specific
  lenderType?: 'bank' | 'nbfc' | 'peer';
  processingFees?: number;
  prepaymentPenalty?: string;
}

export interface EmiScheduleItem {
  installmentNumber: number;
  dueDate: string;
  emiAmount: number;
  principalPortion: number;
  interestPortion: number;
  outstandingBalance: number;
  status: 'paid' | 'upcoming' | 'overdue';
  paidDate?: string;
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
export type RecurringStatus = 'upcoming' | 'paid' | 'partial' | 'overdue';

export interface RecurringPayment {
  id: string;
  title: string; // "House rent", "Car loan EMI", "Gold loan interest", "Employee salary", "Electricity bill"
  category: string;
  frequency: RecurringFrequency;
  dueDate: string; // Next due date YYYY-MM-DD
  dueDayOfMonth?: number; // e.g. 1st, 5th, 10th
  reminderDaysAhead: number; // e.g. 3 days before
  expectedAmount: number;
  linkedAccountId: string;
  autoRepeat: boolean;
  status: RecurringStatus;
  linkedLoanId?: string;
  loanId?: string;
  lastPaidDate?: string;
  notes?: string;
}

export interface CashDenomination {
  note: number; // 2000, 500, 200, 100, 50, 20, 10, 5, 2, 1
  count: number;
}

export interface DailyReconciliation {
  date: string;
  systemCashBalance: number;
  physicalCashBalance: number;
  systemBankTotal: number;
  verifiedBankTotal: number;
  discrepancyCash: number;
  discrepancyBank: number;
  notes: string;
  verifiedAt: string;
}

export type AppDeviceMode = 'desktop' | 'android' | 'iphone';

export type TaskCategory = string;
export type TaskPriority = string;
export type TaskShift = string;

export interface ChecklistMetaOptions {
  categories: string[];
  shifts: string[];
  staff: string[];
  priorities: string[];
}

export interface OperationalChecklistItem {
  id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  shift: TaskShift;
  completed: boolean;
  completedAt?: string;
  completedBy?: string;
  assignedTo?: string; // Staff member assigned (e.g. Ramesh, Anand, Pooja)
  areaLocation?: string; // Station/Area (e.g. Polyhouse 2, Pump Shed 1)
  notes?: string;
  linkedExpenseAmount?: number; // Optional petty cash / cost associated with task
}

