export type LenderType = 'Individual / Private Person' | 'Finance Company' | 'Bank / Institution';

export type InterestFrequency = 'Monthly' | 'Daily' | 'Yearly';

export type InterestMethod =
  | 'Reducing Balance'
  | 'Flat Interest'
  | 'Interest-Only (Bullet Principal)'
  | 'Compound Interest';

export type RepaymentModel = 'Interest-Only' | 'Installments' | 'Flexible Hybrid';

export type BorrowingStatus = 'active' | 'closed' | 'overdue';

export interface BorrowingDocument {
  id: string;
  name: string;
  type: 'promissory_note' | 'loan_agreement' | 'receipt' | 'bank_transfer_proof' | 'cheque_copy' | 'noc' | 'other';
  fileName: string;
  fileSize?: string;
  documentDate: string;
  uploadedAt: string;
  notes?: string;
  fileUrl?: string;
}

export interface BorrowingRepaymentLog {
  id: string;
  date: string;
  principalAmount: number;
  interestAmount: number;
  penaltyAmount?: number;
  totalAmount: number;
  paymentMethod: 'Cash' | 'GPay / UPI' | 'Bank Transfer (NEFT/RTGS)' | 'Cheque';
  accountId: string; // account from which payment was made
  referenceNumber?: string;
  notes?: string;
  receiptNumber?: string;
  isInterestOnly?: boolean;
}

export interface RevisedRateEntry {
  id: string;
  effectiveDate: string;
  oldRate: number;
  newRate: number;
  frequency: InterestFrequency;
  reason: string;
  agreedByLender: boolean;
}

export interface BorrowingLoan {
  id: string;
  loanNumber: string; // e.g. "BOR-001"
  lenderId: string; // links to parent lender
  lenderName: string;
  lenderType: LenderType;
  borrowedAmount: number; // initial sanctioned amount
  principalOutstanding: number; // current balance
  interestRate: number; // e.g. 2, 1.5, 12
  interestFrequency: InterestFrequency; // 'Monthly' | 'Daily' | 'Yearly'
  interestMethod: InterestMethod;
  repaymentModel: RepaymentModel;
  borrowingDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  receivedInAccountId: string; // linked finance account
  receivedInAccountName: string;
  
  // Financial metrics
  totalPrincipalRepaid: number;
  totalInterestPaid: number;
  accruedInterestDue: number; // pending interest payable
  estimatedMonthlyInterest: number;
  lateFeePerDayOrMonth?: number;
  lateFeeType?: 'flat_amount' | 'percentage';
  
  status: BorrowingStatus;
  
  // Security & collateral
  securityType?: 'Promissory Note (DPN)' | 'Cheque Given' | 'Pledged Gold' | 'Property Documents' | 'None';
  securityReferenceNumber?: string;
  
  // Documents & logs
  documents: BorrowingDocument[];
  repayments: BorrowingRepaymentLog[];
  rateHistory: RevisedRateEntry[];
  
  // Closure details (if settled/closed)
  closureDetails?: {
    closedDate: string;
    settlementAmount: number;
    principalSettled: number;
    interestSettled: number;
    discountOrWaiver: number;
    nocNumber: string;
    closedByAccount: string;
    notes?: string;
  };
  
  notes?: string;
  createdAt: string;
}

export interface LenderProfile {
  id: string;
  name: string;
  type: LenderType;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  createdAt: string;
}

export const STORAGE_BORROWINGS_KEY = 'grow_naturals_borrowings_v2';
export const STORAGE_LENDERS_KEY = 'grow_naturals_lenders_v2';

/**
 * Exact sample data requested by user:
 * 5 Active Loans
 * Total Borrowed: ₹15,00,000
 * Principal Outstanding: ₹10,50,000
 * Interest Payable: ₹42,500
 * Total Repaid: ₹4,80,000
 * 
 * Lenders:
 * Person A:    ₹3,00,000, 2% / month
 * Person B:    ₹2,50,000, 1.5% / month
 * ABC Finance: ₹2,00,000, 12% / year
 * Person C:    ₹2,00,000, 3% / month
 * XYZ Company: ₹1,00,000, 15% / year
 */

export const INITIAL_LENDERS: LenderProfile[] = [];

export const INITIAL_BORROWINGS: BorrowingLoan[] = [];

/**
 * Mathematical Interest Calculator Helper
 */
export function calculateEstimated30DayInterest(
  principal: number,
  ratePercent: number,
  frequency: InterestFrequency,
  method: InterestMethod = 'Reducing Balance'
): number {
  if (principal <= 0 || ratePercent <= 0) return 0;

  if (frequency === 'Monthly') {
    // e.g. 2% per month
    return Math.round(principal * (ratePercent / 100));
  } else if (frequency === 'Daily') {
    // e.g. 0.1% per day for 30 days
    return Math.round(principal * (ratePercent / 100) * 30);
  } else {
    // Yearly (e.g. 12% per year)
    // 30-day month = (Rate / 100) / 12 * Principal or (Rate/100) * (30 / 365)
    return Math.round((principal * (ratePercent / 100)) / 12);
  }
}

/**
 * Calculates current accrued interest since last payment or borrowing date
 */
export function calculateCurrentAccruedInterest(
  loan: BorrowingLoan,
  asOfDateStr: string = new Date().toISOString().split('T')[0]
): number {
  if (loan.status === 'closed') return 0;
  
  // Find last payment date or start date
  const lastPayment = loan.repayments && loan.repayments.length > 0
    ? loan.repayments[loan.repayments.length - 1]
    : null;
    
  const startDateStr = lastPayment ? lastPayment.date : loan.borrowingDate;
  const start = new Date(startDateStr).getTime();
  const end = new Date(asOfDateStr).getTime();
  
  const diffDays = Math.max(0, Math.floor((end - start) / (1000 * 60 * 60 * 24)));
  
  if (loan.interestFrequency === 'Monthly') {
    const dailyRate = (loan.interestRate / 100) / 30;
    return Math.round(loan.principalOutstanding * dailyRate * diffDays);
  } else if (loan.interestFrequency === 'Daily') {
    const dailyRate = loan.interestRate / 100;
    return Math.round(loan.principalOutstanding * dailyRate * diffDays);
  } else {
    // Yearly
    const dailyRate = (loan.interestRate / 100) / 365;
    return Math.round(loan.principalOutstanding * dailyRate * diffDays);
  }
}
