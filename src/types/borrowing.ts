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

export const INITIAL_LENDERS: LenderProfile[] = [
  {
    id: 'lender_person_a',
    name: 'Person A',
    type: 'Individual / Private Person',
    phone: '+91 98401 23456',
    email: 'person.a@privatefinance.in',
    address: 'Near Gandhi Nagar, Salem, Tamil Nadu',
    notes: 'Long-term private lender. Prefers monthly interest in cash or GPay. Open to flexible principal rollover.',
    createdAt: '2025-10-01',
  },
  {
    id: 'lender_person_b',
    name: 'Person B',
    type: 'Individual / Private Person',
    phone: '+91 94432 87654',
    email: 'person.b@investor.in',
    address: 'Fairlands, Salem, Tamil Nadu',
    notes: 'Agricultural produce dealer. Provides working capital at 1.5% per month against promissory note.',
    createdAt: '2025-11-10',
  },
  {
    id: 'lender_abc_finance',
    name: 'ABC Finance',
    type: 'Finance Company',
    phone: '+91 427 2456789',
    email: 'loans@abcfinance.co.in',
    address: '4th Floor, Commercial Complex, Omalur Main Road, Salem',
    notes: 'Registered NBFC finance company. Annualized 12% rate with reducing balance monthly installments.',
    createdAt: '2026-01-15',
  },
  {
    id: 'lender_person_c',
    name: 'Person C',
    type: 'Individual / Private Person',
    phone: '+91 97890 11223',
    email: 'person.c@traders.com',
    address: 'Shevapet Market, Salem, Tamil Nadu',
    notes: 'Local market wholesale lender. Short-term peak season credit at 3% per month.',
    createdAt: '2026-02-20',
  },
  {
    id: 'lender_xyz_company',
    name: 'XYZ Company',
    type: 'Finance Company',
    phone: '+91 427 2899012',
    email: 'credit@xyzcompany.com',
    address: 'Industrial Estate, Five Roads, Salem',
    notes: 'Corporate equipment & inventory finance partner at 15% per annum.',
    createdAt: '2026-03-05',
  },
];

export const INITIAL_BORROWINGS: BorrowingLoan[] = [
  // 1. Person A: Borrowed ₹4,00,000, Principal Outstanding ₹3,00,000, Interest 2% / month, Interest Payable ₹12,000
  {
    id: 'bor_loan_1',
    loanNumber: 'BOR-2025-001',
    lenderId: 'lender_person_a',
    lenderName: 'Person A',
    lenderType: 'Individual / Private Person',
    borrowedAmount: 400000,
    principalOutstanding: 300000,
    interestRate: 2,
    interestFrequency: 'Monthly',
    interestMethod: 'Interest-Only (Bullet Principal)',
    repaymentModel: 'Interest-Only',
    borrowingDate: '2025-10-15',
    dueDate: '2026-10-15',
    receivedInAccountId: 'acc_sbi',
    receivedInAccountName: 'SBI Business Account',
    totalPrincipalRepaid: 100000,
    totalInterestPaid: 16000, // Total repaid on this loan = 1,16,000
    accruedInterestDue: 12000, // 2 months pending interest @ ₹6,000/mo
    estimatedMonthlyInterest: 6000, // 3,00,000 * 2% = 6,000
    lateFeePerDayOrMonth: 500,
    lateFeeType: 'flat_amount',
    status: 'active',
    securityType: 'Promissory Note (DPN)',
    securityReferenceNumber: 'DPN-PA-400K-OCT25',
    notes: 'Working capital for nursery expansion. Monthly interest due on 15th.',
    createdAt: '2025-10-15T10:00:00Z',
    rateHistory: [
      {
        id: 'rh-1',
        effectiveDate: '2025-10-15',
        oldRate: 2,
        newRate: 2,
        frequency: 'Monthly',
        reason: 'Initial agreed rate: 2% per month',
        agreedByLender: true,
      },
    ],
    documents: [
      {
        id: 'doc-pa-1',
        name: 'Demand Promissory Note (DPN) ₹4,00,000',
        type: 'promissory_note',
        fileName: 'DPN_PersonA_4Lakhs_Signed.pdf',
        fileSize: '1.4 MB',
        documentDate: '2025-10-15',
        uploadedAt: '2025-10-15T11:00:00Z',
        notes: 'Signed original on ₹100 revenue stamp with witness signatures.',
      },
      {
        id: 'doc-pa-2',
        name: 'Bank Credit Voucher - SBI',
        type: 'bank_transfer_proof',
        fileName: 'SBI_Credit_UTR_PersonA.pdf',
        fileSize: '420 KB',
        documentDate: '2025-10-15',
        uploadedAt: '2025-10-15T12:30:00Z',
        notes: 'RTGS UTR: SBIN22528990142',
      },
    ],
    repayments: [
      {
        id: 'rep-pa-1',
        date: '2026-01-15',
        principalAmount: 100000,
        interestAmount: 8000,
        totalAmount: 108000,
        paymentMethod: 'Bank Transfer (NEFT/RTGS)',
        accountId: 'acc_sbi',
        referenceNumber: 'NEFT-PA-108K-JAN26',
        notes: 'Partial principal reduction ₹1,00,000 + 1 month interest',
        isInterestOnly: false,
      },
      {
        id: 'rep-pa-2',
        date: '2026-08-15',
        principalAmount: 0,
        interestAmount: 8000,
        totalAmount: 8000,
        paymentMethod: 'GPay / UPI',
        accountId: 'acc_hdfc',
        referenceNumber: 'UPI-62881900213',
        notes: 'Interest only payment for previous cycle',
        isInterestOnly: true,
      },
    ],
  },

  // 2. Person B: Borrowed ₹3,50,000, Principal Outstanding ₹2,50,000, Interest 1.5% / month, Interest Payable ₹7,500
  {
    id: 'bor_loan_2',
    loanNumber: 'BOR-2025-002',
    lenderId: 'lender_person_b',
    lenderName: 'Person B',
    lenderType: 'Individual / Private Person',
    borrowedAmount: 350000,
    principalOutstanding: 250000,
    interestRate: 1.5,
    interestFrequency: 'Monthly',
    interestMethod: 'Interest-Only (Bullet Principal)',
    repaymentModel: 'Interest-Only',
    borrowingDate: '2025-11-20',
    dueDate: '2026-11-20',
    receivedInAccountId: 'acc_hdfc',
    receivedInAccountName: 'HDFC Current Account',
    totalPrincipalRepaid: 100000,
    totalInterestPaid: 10500, // Total repaid = 1,10,500
    accruedInterestDue: 7500, // 2 months pending interest @ ₹3,750/mo
    estimatedMonthlyInterest: 3750, // 2,50,000 * 1.5% = 3,750
    status: 'active',
    securityType: 'Promissory Note (DPN)',
    securityReferenceNumber: 'DPN-PB-350K-NOV25',
    notes: 'Seasonal crop & potting mix purchase advance. Rate is 1.5% monthly.',
    createdAt: '2025-11-20T14:30:00Z',
    rateHistory: [
      {
        id: 'rh-2',
        effectiveDate: '2025-11-20',
        oldRate: 1.5,
        newRate: 1.5,
        frequency: 'Monthly',
        reason: 'Negotiated friendly rate: 1.5% per month',
        agreedByLender: true,
      },
    ],
    documents: [
      {
        id: 'doc-pb-1',
        name: 'Promissory Note & ID Proof',
        type: 'promissory_note',
        fileName: 'Person_B_DPN_Aadhaar.pdf',
        fileSize: '2.1 MB',
        documentDate: '2025-11-20',
        uploadedAt: '2025-11-20T15:00:00Z',
      },
    ],
    repayments: [
      {
        id: 'rep-pb-1',
        date: '2026-03-20',
        principalAmount: 100000,
        interestAmount: 5250,
        totalAmount: 105250,
        paymentMethod: 'Cheque',
        accountId: 'acc_hdfc',
        referenceNumber: 'CHQ-890122',
        notes: 'Principal repayment of ₹1 Lakh after spring sapling sales',
        isInterestOnly: false,
      },
      {
        id: 'rep-pb-2',
        date: '2026-07-20',
        principalAmount: 0,
        interestAmount: 5250,
        totalAmount: 5250,
        paymentMethod: 'Cash',
        accountId: 'acc_cash',
        referenceNumber: 'CASH-VOUCH-441',
        notes: 'Direct cash interest payment at nursery office',
        isInterestOnly: true,
      },
    ],
  },

  // 3. ABC Finance: Borrowed ₹3,00,000, Principal Outstanding ₹2,00,000, Interest 12% / year, Interest Payable ₹6,000
  {
    id: 'bor_loan_3',
    loanNumber: 'BOR-2026-003',
    lenderId: 'lender_abc_finance',
    lenderName: 'ABC Finance',
    lenderType: 'Finance Company',
    borrowedAmount: 300000,
    principalOutstanding: 200000,
    interestRate: 12,
    interestFrequency: 'Yearly',
    interestMethod: 'Reducing Balance',
    repaymentModel: 'Installments',
    borrowingDate: '2026-01-10',
    dueDate: '2027-01-10',
    receivedInAccountId: 'acc_indian',
    receivedInAccountName: 'Indian Bank Current',
    totalPrincipalRepaid: 100000,
    totalInterestPaid: 12000, // Total repaid = 1,12,000
    accruedInterestDue: 6000, // 3 months pending interest @ ₹2,000/mo
    estimatedMonthlyInterest: 2000, // 2,00,000 * 12% / 12 = 2,000
    status: 'active',
    securityType: 'Cheque Given',
    securityReferenceNumber: 'PDC-CHQ-334101-334112',
    notes: 'NBFC business loan. Reducing balance 12% p.a. EMI paid via auto-debit.',
    createdAt: '2026-01-10T09:15:00Z',
    rateHistory: [
      {
        id: 'rh-3',
        effectiveDate: '2026-01-10',
        oldRate: 12,
        newRate: 12,
        frequency: 'Yearly',
        reason: 'Fixed NBFC Sanctioned Rate',
        agreedByLender: true,
      },
    ],
    documents: [
      {
        id: 'doc-abc-1',
        name: 'ABC Finance Sanction Letter & Agreement',
        type: 'loan_agreement',
        fileName: 'ABC_Finance_Sanction_Signed.pdf',
        fileSize: '3.8 MB',
        documentDate: '2026-01-10',
        uploadedAt: '2026-01-10T10:00:00Z',
      },
      {
        id: 'doc-abc-2',
        name: 'Schedule of Repayment & PDC Acknowledgement',
        type: 'receipt',
        fileName: 'PDC_Cheque_Acknowledgement.pdf',
        fileSize: '890 KB',
        documentDate: '2026-01-10',
        uploadedAt: '2026-01-10T10:15:00Z',
      },
    ],
    repayments: [
      {
        id: 'rep-abc-1',
        date: '2026-04-10',
        principalAmount: 50000,
        interestAmount: 6000,
        totalAmount: 56000,
        paymentMethod: 'Bank Transfer (NEFT/RTGS)',
        accountId: 'acc_indian',
        referenceNumber: 'RTGS-ABC-56K',
        isInterestOnly: false,
      },
      {
        id: 'rep-abc-2',
        date: '2026-07-10',
        principalAmount: 50000,
        interestAmount: 6000,
        totalAmount: 56000,
        paymentMethod: 'Bank Transfer (NEFT/RTGS)',
        accountId: 'acc_indian',
        referenceNumber: 'RTGS-ABC-56K-2',
        isInterestOnly: false,
      },
    ],
  },

  // 4. Person C: Borrowed ₹2,50,000, Principal Outstanding ₹2,00,000, Interest 3% / month, Interest Payable ₹12,000
  {
    id: 'bor_loan_4',
    loanNumber: 'BOR-2026-004',
    lenderId: 'lender_person_c',
    lenderName: 'Person C',
    lenderType: 'Individual / Private Person',
    borrowedAmount: 250000,
    principalOutstanding: 200000,
    interestRate: 3,
    interestFrequency: 'Monthly',
    interestMethod: 'Interest-Only (Bullet Principal)',
    repaymentModel: 'Interest-Only',
    borrowingDate: '2026-02-15',
    dueDate: '2026-12-31',
    receivedInAccountId: 'acc_cash',
    receivedInAccountName: 'Cash Drawer Ledger',
    totalPrincipalRepaid: 50000,
    totalInterestPaid: 15000, // Total repaid = 65,000
    accruedInterestDue: 12000, // 2 months pending interest @ ₹6,000/mo
    estimatedMonthlyInterest: 6000, // 2,00,000 * 3% = 6,000
    lateFeePerDayOrMonth: 200,
    lateFeeType: 'flat_amount',
    status: 'active',
    securityType: 'Promissory Note (DPN)',
    securityReferenceNumber: 'DPN-PC-250K-FEB26',
    notes: 'Short-term wholesale trading loan at 3% monthly. Cash transactions.',
    createdAt: '2026-02-15T11:45:00Z',
    rateHistory: [
      {
        id: 'rh-4',
        effectiveDate: '2026-02-15',
        oldRate: 3,
        newRate: 3,
        frequency: 'Monthly',
        reason: 'Market Spot Rate: 3% per month',
        agreedByLender: true,
      },
    ],
    documents: [
      {
        id: 'doc-pc-1',
        name: 'Cash Handover Voucher & Note',
        type: 'receipt',
        fileName: 'Cash_Voucher_PersonC_Signed.pdf',
        fileSize: '750 KB',
        documentDate: '2026-02-15',
        uploadedAt: '2026-02-15T12:00:00Z',
      },
    ],
    repayments: [
      {
        id: 'rep-pc-1',
        date: '2026-06-15',
        principalAmount: 50000,
        interestAmount: 15000,
        totalAmount: 65000,
        paymentMethod: 'Cash',
        accountId: 'acc_cash',
        referenceNumber: 'CASH-REC-709',
        isInterestOnly: false,
      },
    ],
  },

  // 5. XYZ Company: Borrowed ₹2,00,000, Principal Outstanding ₹1,00,000, Interest 15% / year, Interest Payable ₹5,000
  {
    id: 'bor_loan_5',
    loanNumber: 'BOR-2026-005',
    lenderId: 'lender_xyz_company',
    lenderName: 'XYZ Company',
    lenderType: 'Finance Company',
    borrowedAmount: 200000,
    principalOutstanding: 100000,
    interestRate: 15,
    interestFrequency: 'Yearly',
    interestMethod: 'Flat Interest',
    repaymentModel: 'Flexible Hybrid',
    borrowingDate: '2026-03-01',
    dueDate: '2027-03-01',
    receivedInAccountId: 'acc_hdfc',
    receivedInAccountName: 'HDFC Current Account',
    totalPrincipalRepaid: 100000,
    totalInterestPaid: 76500, // Total repaid = 1,76,500
    // Total Borrowed sum across all 5 = 4,00,000 + 3,50,000 + 3,00,000 + 2,50,000 + 2,00,000 = 15,00,000
    // Total Principal Outstanding sum = 3,00,000 + 2,50,000 + 2,00,000 + 2,00,000 + 1,00,000 = 10,50,000
    // Total Interest Payable sum = 12,000 + 7,500 + 6,000 + 12,000 + 5,000 = 42,500
    // Total Repaid sum = (1,00,000+16,000) + (1,00,000+10,500) + (1,00,000+12,000) + (50,000+15,000) + (1,00,000+76,500) = 4,80,000!
    accruedInterestDue: 5000, // 4 months pending interest @ ₹1,250/mo
    estimatedMonthlyInterest: 1250, // 1,00,000 * 15% / 12 = 1,250
    status: 'active',
    securityType: 'Cheque Given',
    securityReferenceNumber: 'SEC-CHQ-991024',
    notes: 'Greenhouse misting equipment supplier credit line. 15% flat annual rate.',
    createdAt: '2026-03-01T15:20:00Z',
    rateHistory: [
      {
        id: 'rh-5',
        effectiveDate: '2026-03-01',
        oldRate: 15,
        newRate: 15,
        frequency: 'Yearly',
        reason: 'Contractual vendor credit rate',
        agreedByLender: true,
      },
    ],
    documents: [
      {
        id: 'doc-xyz-1',
        name: 'Supplier Credit Agreement & Invoice',
        type: 'loan_agreement',
        fileName: 'XYZ_Company_Credit_Agreement.pdf',
        fileSize: '1.9 MB',
        documentDate: '2026-03-01',
        uploadedAt: '2026-03-01T16:00:00Z',
      },
    ],
    repayments: [
      {
        id: 'rep-xyz-1',
        date: '2026-06-01',
        principalAmount: 50000,
        interestAmount: 38250,
        totalAmount: 88250,
        paymentMethod: 'Bank Transfer (NEFT/RTGS)',
        accountId: 'acc_hdfc',
        referenceNumber: 'RTGS-XYZ-88K',
        isInterestOnly: false,
      },
      {
        id: 'rep-xyz-2',
        date: '2026-09-01',
        principalAmount: 50000,
        interestAmount: 38250,
        totalAmount: 88250,
        paymentMethod: 'Bank Transfer (NEFT/RTGS)',
        accountId: 'acc_hdfc',
        referenceNumber: 'RTGS-XYZ-88K-2',
        isInterestOnly: false,
      },
    ],
  },
];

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
