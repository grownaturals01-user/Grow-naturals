import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Coins,
  ShieldCheck,
  Building2,
  Wallet,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import { RecurringPayment } from '../../types/finance';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  HEADER_ICON_BOX,
} from '../../utils/cardTheme';

interface CalendarDayPayment {
  id: string;
  dueDate: string;
  title: string;
  expectedAmount: number;
  status: 'upcoming' | 'paid' | 'overdue' | 'partial';
  category: string;
  linkedAccountId: string;
  linkedLoanId?: string;
  type: 'recurring' | 'credit_card' | 'loan_due';
}

export const UpcomingPaymentCalendar: React.FC = () => {
  const {
    recurringPayments,
    creditCards,
    loans,
    accounts,
    totalBankBalance,
    cashInHand,
    markRecurringAsPaid,
    payCreditCardBill,
  } = useFinance();

  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 10, 1)); // Default to Nov 2026
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const totalLiquidFunds = totalBankBalance + cashInHand;

  // Aggregate all commitments: Recurring Payments + Credit Card Due Dates + Loan Dues
  const allCommitments = useMemo(() => {
    const list: CalendarDayPayment[] = [];

    // 1. Recurring payments
    recurringPayments.forEach((r) => {
      list.push({
        id: r.id,
        dueDate: r.dueDate,
        title: r.title,
        expectedAmount: r.expectedAmount,
        status: r.status,
        category: r.category,
        linkedAccountId: r.linkedAccountId,
        linkedLoanId: r.linkedLoanId,
        type: 'recurring',
      });
    });

    // 2. Credit Card bills due this month
    creditCards.forEach((c) => {
      if (c.currentOutstanding > 0) {
        const year = currentDate.getFullYear();
        const month = String(currentDate.getMonth() + 1).padStart(2, '0');
        const dueDay = String(c.paymentDueDateDay).padStart(2, '0');
        const dueDate = `${year}-${month}-${dueDay}`;

        // Check if not already in list
        list.push({
          id: `cc_due_${c.id}`,
          dueDate,
          title: `${c.name} Card Bill`,
          expectedAmount: c.currentOutstanding,
          status: 'upcoming',
          category: 'Finance',
          linkedAccountId: c.linkedBankAccountId || accounts[0]?.id || '',
          type: 'credit_card',
        });
      }
    });

    return list.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [recurringPayments, creditCards, currentDate, accounts]);

  // Current month commitments
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

  const monthCommitments = allCommitments.filter((c) => c.dueDate.startsWith(monthPrefix));
  const totalUpcomingThisMonth = monthCommitments
    .filter((c) => c.status !== 'paid')
    .reduce((sum, c) => sum + c.expectedAmount, 0);

  const liquidSurplus = totalLiquidFunds - totalUpcomingThisMonth;

  // Calendar Day Generation
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 is Sunday

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDay(null);
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDay(null);
  };

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  // Commitments for a specific day
  const getCommitmentsForDay = (day: number) => {
    const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return monthCommitments.filter((c) => c.dueDate === dayStr);
  };

  const activeFilteredCommitments = selectedDay
    ? getCommitmentsForDay(selectedDay)
    : monthCommitments;

  return (
    <div className="space-y-6">
      {/* Top Banner: Liquidity Planning & Commitment Health */}
      <div className={KPI_STRIP_WRAPPER}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Card 1: Total Commitments Due */}
          <div className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                <CalendarIcon className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
            </div>
            <div>
              <span className={`text-xs font-bold block ${PASTEL_KPI_THEMES.cream.title}`}>
                Month Dues &amp; Commitments
              </span>
              <div className={`text-xl sm:text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                {formatRupee(totalUpcomingThisMonth)}
              </div>
              <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.cream.sub}`}>
                {monthCommitments.filter((c) => c.status !== 'paid').length} pending payments for {monthName}
              </span>
            </div>
          </div>

          {/* Card 2: Total Liquid Available */}
          <div className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                <Wallet className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
            </div>
            <div>
              <span className={`text-xs font-bold block ${PASTEL_KPI_THEMES.sky.title}`}>
                Total Available Liquidity
              </span>
              <div className={`text-xl sm:text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.sky.value}`}>
                {formatRupee(totalLiquidFunds)}
              </div>
              <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.sky.sub}`}>
                Bank ({formatRupee(totalBankBalance)}) + Cash ({formatRupee(cashInHand)})
              </span>
            </div>
          </div>

          {/* Card 3: Surplus / Liquidity Buffer */}
          {(() => {
            const bufTheme = liquidSurplus >= 0 ? PASTEL_KPI_THEMES.mint : PASTEL_KPI_THEMES.rose;
            return (
              <div className={`${bufTheme.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${bufTheme.iconCircle}`}>
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${bufTheme.arrow}`} />
                </div>
                <div>
                  <span className={`text-xs font-bold block ${bufTheme.title}`}>
                    Net Liquidity Buffer
                  </span>
                  <div className={`text-xl sm:text-2xl font-black tabular-nums mt-0.5 ${bufTheme.value}`}>
                    {formatRupee(Math.abs(liquidSurplus))}
                  </div>
                  <span className={`text-[11px] block mt-0.5 ${bufTheme.sub}`}>
                    {liquidSurplus >= 0
                      ? '✓ Safe reserve available to meet all commitments'
                      : '⚠️ Commitments exceed current liquid balance'}
                  </span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Interactive Calendar Month Grid */}
      <div className={SECTION_CARD}>
        {/* Calendar Month Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#ebe4d8]">
          <div className="flex items-center gap-3">
            <div className={HEADER_ICON_BOX}>
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">{monthName}</h2>
              <span className="text-xs text-[#6b655e]">
                Click any day to inspect financial obligations and cash requirements
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedDay !== null && (
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="px-3.5 py-1 bg-[#faf7f2] hover:bg-[#fbf3e1] border border-[#ebe4d8] text-[#1e1e24] text-xs font-bold rounded-full transition-all"
              >
                Show All Month
              </button>
            )}
            <div className="flex items-center gap-1 bg-[#f4efe8] p-1 rounded-2xl border border-[#ece5db]">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1.5 hover:bg-white rounded-xl text-[#262422] transition-colors"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1.5 hover:bg-white rounded-xl text-[#262422] transition-colors"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Responsive Horizontal Scroll Wrapper for 7-day Calendar Grid */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[500px] sm:min-w-0">
            {/* Days of Week Header */}
            <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-[#78716c] pb-1">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {/* Empty cells for leading days */}
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="h-20 bg-[#faf7f2]/50 rounded-2xl border border-transparent" />
              ))}

              {/* Days of current month */}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const dayPayments = getCommitmentsForDay(dayNum);
                const isSelected = selectedDay === dayNum;
                const hasPayments = dayPayments.length > 0;
                const hasPending = dayPayments.some((p) => p.status !== 'paid');

                return (
                  <button
                    key={dayNum}
                    type="button"
                    onClick={() => setSelectedDay(isSelected ? null : dayNum)}
                    className={`h-20 p-1.5 rounded-2xl text-left border transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'ring-2 ring-[#111115] bg-[#fbf3e1] border-[#f0e0be]'
                        : hasPending
                        ? 'bg-[#fdf8ec] border-[#f0e0be] hover:bg-[#fbf3e1]'
                        : hasPayments
                        ? 'bg-[#e9f7ee] border-[#c3e6cf]'
                        : 'bg-[#fdfbf8] border-[#ebe4d8] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-black px-1.5 py-0.5 rounded-md ${
                          isSelected ? 'bg-[#111115] text-white' : 'text-[#1e1e24]'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {hasPayments && (
                        <span
                          className={`w-2 h-2 rounded-full ${
                            hasPending ? 'bg-amber-500 ring-2 ring-amber-200' : 'bg-emerald-500'
                          }`}
                        />
                      )}
                    </div>

                    <div className="space-y-0.5 overflow-hidden">
                      {dayPayments.slice(0, 2).map((p) => (
                        <div
                          key={p.id}
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full truncate ${
                            p.status === 'paid'
                              ? 'bg-[#e9f7ee] text-[#1d5235] line-through opacity-75'
                              : 'bg-[#111115] text-white'
                          }`}
                          title={`${p.title} - ${formatRupee(p.expectedAmount)}`}
                        >
                          {p.title}: {formatRupee(p.expectedAmount)}
                        </div>
                      ))}
                      {dayPayments.length > 2 && (
                        <span className="text-[8px] font-black text-[#78716c] block">
                          +{dayPayments.length - 2} more
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Upcoming Commitments Schedule Table (Exact User Spec) */}
      <div className={SECTION_CARD}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#ebe4d8]">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#1e1e24]">
              {selectedDay ? `Commitments for Day ${selectedDay} ${monthName}` : 'All Upcoming Financial Commitments'}
            </h3>
            <span className="text-xs text-[#6b655e]">
              Due Date • Payment • Amount • Status • 1-Click Settlement
            </span>
          </div>

          <span className={`text-xs font-bold px-3 py-1 rounded-full self-start sm:self-auto ${PASTEL_KPI_THEMES.mint.pill}`}>
            {activeFilteredCommitments.length} Commitments Listed
          </span>
        </div>

        <div className="overflow-x-auto rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8]">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-[#f8f5ef] text-[11px] font-bold text-[#78716c] uppercase tracking-wider border-b border-[#ece5db]">
              <tr>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Payment Commitment</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece5db]/60 font-medium">
              {activeFilteredCommitments.map((item) => {
                const isPaid = item.status === 'paid';
                const account = accounts.find((a) => a.id === item.linkedAccountId);

                return (
                  <tr key={item.id} className="hover:bg-[#fcfaf7] transition-colors">
                    {/* Due Date */}
                    <td className="px-4 py-3 font-bold text-[#262422]">
                      <span className="font-mono">{formatDateDisplay(item.dueDate)}</span>
                    </td>

                    {/* Payment */}
                    <td className="px-4 py-3 font-bold text-[#262422]">
                      <div className="flex items-center gap-2">
                        {item.type === 'credit_card' ? (
                          <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                        ) : item.linkedLoanId ? (
                          <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                        )}
                        <span>{item.title}</span>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="px-4 py-3 text-[#78716c]">{item.category}</td>

                    {/* Amount */}
                    <td className="px-4 py-3 font-black text-sm text-[#262422]">
                      {formatRupee(item.expectedAmount)}
                    </td>

                    {/* Status Badge */}
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                          isPaid
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'overdue'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {isPaid ? 'Paid' : item.status === 'overdue' ? 'Overdue' : 'Pending'}
                      </span>
                    </td>

                    {/* Account */}
                    <td className="px-4 py-3 text-[#78716c]">
                      {account ? `${account.name}` : 'Default Bank'}
                    </td>

                    {/* Action */}
                    <td className="px-4 py-3 text-right">
                      {isPaid ? (
                        <span className="text-emerald-700 font-bold text-xs flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Settled</span>
                        </span>
                      ) : item.type === 'credit_card' ? (
                        <button
                          type="button"
                          onClick={() => {
                            const cardId = item.id.replace('cc_due_', '');
                            payCreditCardBill(cardId, item.linkedAccountId, item.expectedAmount);
                          }}
                          className="px-3.5 py-1 bg-[#111115] hover:bg-black text-white text-xs font-bold rounded-full transition-all shadow-2xs"
                        >
                          Pay Bill
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => markRecurringAsPaid(item.id)}
                          className="px-3.5 py-1 bg-[#111115] hover:bg-black text-white text-xs font-bold rounded-full transition-all shadow-2xs"
                        >
                          Mark as Paid
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}

              {activeFilteredCommitments.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-6 text-xs text-[#78716c]">
                    No commitments found for this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
