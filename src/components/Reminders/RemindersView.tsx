import React, { useState } from 'react';
import {
  BellRing,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Landmark,
  Calendar,
  Check,
  CalendarDays,
  ListOrdered,
  ArrowUpRight,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay, getDaysUntil } from '../../utils/formatters';
import { UpcomingPaymentCalendar } from './UpcomingPaymentCalendar';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  SUB_CARD,
  MINT_PILL_BTN,
} from '../../utils/cardTheme';

export const RemindersView: React.FC = () => {
  const { recurringPayments, markRecurringAsPaid, accounts } = useFinance();

  const [activeTab, setActiveTab] = useState<'calendar' | 'urgency'>('calendar');

  const overdue = recurringPayments.filter((r) => getDaysUntil(r.dueDate) < 0 && r.status !== 'paid');
  const dueThisWeek = recurringPayments.filter((r) => {
    const d = getDaysUntil(r.dueDate);
    return d >= 0 && d <= 7 && r.status !== 'paid';
  });
  const dueLater = recurringPayments.filter((r) => {
    const d = getDaysUntil(r.dueDate);
    return d > 7 && r.status !== 'paid';
  });

  const renderPaymentCard = (p: (typeof recurringPayments)[0]) => {
    const daysUntil = getDaysUntil(p.dueDate);
    const linkedAcc = accounts.find((a) => a.id === p.linkedAccountId);
    const hasSufficientFunds = linkedAcc ? linkedAcc.currentBalance >= p.expectedAmount : true;

    return (
      <div
        key={p.id}
        className={`${SUB_CARD} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              daysUntil < 0
                ? PASTEL_KPI_THEMES.rose.iconCircle
                : daysUntil <= 3
                ? PASTEL_KPI_THEMES.cream.iconCircle
                : PASTEL_KPI_THEMES.sky.iconCircle
            }`}
          >
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-extrabold text-[#1e1e24] text-sm">{p.title}</h3>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${PASTEL_KPI_THEMES.cream.pill}`}>
                {p.category}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-[#6b655e]">
              <span className="font-semibold text-[#1e1e24]">
                Due: {formatDateDisplay(p.dueDate, true)} (
                {daysUntil < 0
                  ? `${Math.abs(daysUntil)} days overdue`
                  : daysUntil === 0
                  ? 'Due Today'
                  : `in ${daysUntil} days`}
                )
              </span>
              <span>•</span>
              <span>{linkedAcc?.name}</span>
            </div>
            {!hasSufficientFunds && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 mt-1">
                <AlertTriangle className="w-3 h-3" /> Warning: Balance ({formatRupee(linkedAcc?.currentBalance || 0)}) is insufficient.
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-3 sm:pt-0 border-[#ebe4d8]">
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-[#6b655e] block">Amount</span>
            <span className="text-lg font-black text-[#1e1e24] tabular-nums">{formatRupee(p.expectedAmount)}</span>
          </div>

          <button
            onClick={() => markRecurringAsPaid(p.id)}
            className={`${MINT_PILL_BTN} flex items-center gap-1.5`}
          >
            <Check className="w-3.5 h-3.5" />
            Mark Paid
          </button>
        </div>
      </div>
    );
  };

  const totalOverdueAmt = overdue.reduce((sum, r) => sum + r.expectedAmount, 0);
  const totalThisWeekAmt = dueThisWeek.reduce((sum, r) => sum + r.expectedAmount, 0);
  const totalLaterAmt = dueLater.reduce((sum, r) => sum + r.expectedAmount, 0);

  return (
    <div className="space-y-6">
      {/* Header with View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#262422]">
            Payment Reminders & Upcoming Calendar
          </h1>
          <p className="text-xs sm:text-sm text-[#78716c] mt-0.5">
            Plan and monitor commitments: House rent, EMI, gold loan interest, credit card dues & utility bills
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white p-1 rounded-full border border-[#ebe4d8] overflow-x-auto max-w-full shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'calendar'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#6b655e] hover:text-[#1e1e24]'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Upcoming Payment Calendar</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('urgency')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'urgency'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#6b655e] hover:text-[#1e1e24]'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Urgency Feed ({overdue.length + dueThisWeek.length})</span>
          </button>
        </div>
      </div>

      {/* Render Active Tab */}
      {activeTab === 'calendar' ? (
        <UpcomingPaymentCalendar />
      ) : (
        <div className="space-y-6">
          {/* 3 Pastel Summary Metric Cards */}
          <div className={KPI_STRIP_WRAPPER}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div className={`${PASTEL_KPI_THEMES.rose.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.rose.iconCircle}`}>
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.rose.arrow}`} />
                </div>
                <div>
                  <span className={`text-xs font-bold block ${PASTEL_KPI_THEMES.rose.title}`}>
                    Overdue Obligations
                  </span>
                  <div className={`text-xl sm:text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.rose.value}`}>
                    {formatRupee(totalOverdueAmt)}
                  </div>
                  <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.rose.sub}`}>
                    {overdue.length} critical payments requiring immediate transfer
                  </span>
                </div>
              </div>

              <div className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                    <Clock className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
                </div>
                <div>
                  <span className={`text-xs font-bold block ${PASTEL_KPI_THEMES.cream.title}`}>
                    Due This Week (Next 7 Days)
                  </span>
                  <div className={`text-xl sm:text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                    {formatRupee(totalThisWeekAmt)}
                  </div>
                  <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.cream.sub}`}>
                    {dueThisWeek.length} upcoming scheduled commitments
                  </span>
                </div>
              </div>

              <div className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
                <div className="flex items-center justify-between">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                    <Calendar className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
                </div>
                <div>
                  <span className={`text-xs font-bold block ${PASTEL_KPI_THEMES.sky.title}`}>
                    Scheduled Later (This Month)
                  </span>
                  <div className={`text-xl sm:text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.sky.value}`}>
                    {formatRupee(totalLaterAmt)}
                  </div>
                  <span className={`text-[11px] block mt-0.5 ${PASTEL_KPI_THEMES.sky.sub}`}>
                    {dueLater.length} future obligations in queue
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section: Overdue */}
          {overdue.length > 0 && (
            <div className={SECTION_CARD}>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#881d38]">
                  Overdue Payments ({overdue.length})
                </h2>
              </div>
              <div className="space-y-2.5">{overdue.map(renderPaymentCard)}</div>
            </div>
          )}

          {/* Section: Due This Week */}
          <div className={SECTION_CARD}>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6b655e]">
              Due This Week ({dueThisWeek.length})
            </h2>
            {dueThisWeek.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#6b655e] bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8]">
                🎉 No upcoming dues this week! All financial commitments are clear.
              </div>
            ) : (
              <div className="space-y-2.5">{dueThisWeek.map(renderPaymentCard)}</div>
            )}
          </div>

          {/* Section: Due Later */}
          {dueLater.length > 0 && (
            <div className={SECTION_CARD}>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6b655e]">
                Scheduled Later ({dueLater.length})
              </h2>
              <div className="space-y-2.5">{dueLater.map(renderPaymentCard)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
