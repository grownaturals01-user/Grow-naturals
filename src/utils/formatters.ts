/**
 * Format currency with Indian Rupee (₹) and standard Indian grouping (Lakhs, Crores)
 */
export function formatRupee(
  amount: number,
  options?: {
    compact?: boolean;
    showSign?: boolean;
    showDecimals?: boolean;
  }
): string {
  const { compact = false, showSign = false, showDecimals = false } = options || {};
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);

  let formatted = '';

  if (compact) {
    if (absAmount >= 10000000) {
      formatted = (absAmount / 10000000).toFixed(2).replace(/\.00$/, '') + ' Cr';
    } else if (absAmount >= 100000) {
      formatted = (absAmount / 100000).toFixed(2).replace(/\.00$/, '') + ' L';
    } else if (absAmount >= 1000) {
      formatted = (absAmount / 1000).toFixed(1).replace(/\.0$/, '') + ' K';
    } else {
      formatted = absAmount.toString();
    }
  } else {
    // Format using Indian Numbering system (en-IN)
    formatted = new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: showDecimals ? 2 : 0,
      minimumFractionDigits: showDecimals ? 2 : 0,
    }).format(absAmount);
  }

  const sign = isNegative ? '- ' : showSign && amount > 0 ? '+ ' : '';
  return `${sign}₹ ${formatted}`;
}

/**
 * Gold loan interest calculation:
 * Formula: Interest = (Principal * Annual Rate * Days) / (100 * 365)
 */
export function calculateGoldLoanInterest(
  principal: number,
  annualRate: number,
  days: number = 30
): number {
  if (principal <= 0 || annualRate <= 0 || days <= 0) return 0;
  return Math.round((principal * annualRate * days) / (100 * 365));
}

/**
 * Standard EMI calculation:
 * P * r * (1 + r)^n / ((1 + r)^n - 1)
 * where r = monthly interest rate (annualRate / 12 / 100)
 */
export function calculateMonthlyEmi(
  principal: number,
  annualRate: number,
  tenureMonths: number
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  if (annualRate <= 0) return Math.round(principal / tenureMonths);

  const r = annualRate / 12 / 100;
  const emi = (principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1);
  return Math.round(emi);
}

/**
 * Generate full EMI amortization schedule
 */
export function generateAmortizationSchedule(
  principal: number,
  annualRate: number,
  tenureMonths: number,
  startDate: string,
  dueDay: number = 5
) {
  const schedule = [];
  const emi = calculateMonthlyEmi(principal, annualRate, tenureMonths);
  const r = annualRate / 12 / 100;
  let balance = principal;
  const start = new Date(startDate);

  for (let i = 1; i <= tenureMonths; i++) {
    const interestPortion = Math.round(balance * r);
    const principalPortion = Math.min(balance, emi - interestPortion);
    balance = Math.max(0, balance - principalPortion);

    const dueDateObj = new Date(start.getFullYear(), start.getMonth() + i - 1, dueDay);
    const dueDateStr = dueDateObj.toISOString().split('T')[0];

    schedule.push({
      installmentNumber: i,
      dueDate: dueDateStr,
      emiAmount: emi,
      principalPortion,
      interestPortion,
      outstandingBalance: balance,
      status: i <= 2 ? ('paid' as const) : ('upcoming' as const),
    });

    if (balance <= 0) break;
  }

  return schedule;
}

/**
 * Format Date to readable display (e.g. "01 Nov", "05 Nov 2026")
 */
export function formatDateDisplay(
  dateString: string,
  includeYear: boolean = false
): string {
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;

    const day = String(d.getDate()).padStart(2, '0');
    const month = d.toLocaleString('en-US', { month: 'short' });
    const year = d.getFullYear();

    return includeYear ? `${day} ${month} ${year}` : `${day} ${month}`;
  } catch {
    return dateString;
  }
}

/**
 * Get days until due date, negative if overdue
 */
export function getDaysUntil(dateString: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateString);
  target.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}
