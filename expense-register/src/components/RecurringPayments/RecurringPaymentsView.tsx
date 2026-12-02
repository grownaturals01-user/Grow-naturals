import React from 'react';
import {
  Repeat,
  Plus,
  CheckCircle,
  Clock,
  AlertCircle,
  Landmark,
  Calendar,
  Check,
  Coins,
  Shield,
  Trash2,
  ArrowUpRight,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay, getDaysUntil } from '../../utils/formatters';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  HEADER_ICON_BOX,
  MINT_PILL_BTN,
  DELETE_CIRCLE_BTN,
} from '../../utils/cardTheme';

export const RecurringPaymentsView: React.FC = () => {
  const {
    recurringPayments,
    markRecurringAsPaid,
    deleteRecurringPayment,
    setIsAddRecurringModalOpen,
    accounts,
    loans,
  } = useFinance();

  const totalUpcoming = recurringPayments
    .filter((r) => r.status === 'upcoming' || r.status === 'overdue')
    .reduce((sum, r) => sum + r.expectedAmount, 0);

  const overduePayments = recurringPayments.filter(
    (r) => getDaysUntil(r.dueDate) < 0 && r.status !== 'paid'
  );
  const totalOverdue = overduePayments.reduce((sum, r) => sum + r.expectedAmount, 0);

  const totalMonthlyCommitment = recurringPayments
    .filter((r) => r.frequency === 'monthly')
    .reduce((sum, r) => sum + r.expectedAmount, 0);

  const totalPaidThisCycle = recurringPayments
    .filter((r) => r.status === 'paid')
    .reduce((sum, r) => sum + r.expectedAmount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-[#262422]">
            Recurring Schedules
          </h1>
          <p className="text-xs text-[#78716c] mt-0.5">
            Automated calendar for house rent, vehicle EMI, gold loan interest, utility bills and staff payroll
          </p>
        </div>

        <button
          onClick={() => setIsAddRecurringModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#111115] hover:bg-black rounded-full shadow-2xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          + Add Schedule
        </button>
      </div>

      {/* 3-Layer Pastel KPI Strip */}
      <div className={KPI_STRIP_WRAPPER}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Total Upcoming Due */}
          <div className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                <Clock className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.cream.title}`}>Total Upcoming Due</div>
              <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                {formatRupee(totalUpcoming)}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.cream.sub}`}>
                Pending payments in current cycle
              </div>
            </div>
          </div>

          {/* Card 2: Overdue Payments */}
          <div className={`${PASTEL_KPI_THEMES.rose.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.rose.iconCircle}`}>
                <AlertCircle className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.rose.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.rose.title}`}>Overdue Action</div>
              <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.rose.value}`}>
                {totalOverdue > 0 ? formatRupee(totalOverdue) : '₹0 Nil'}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.rose.sub}`}>
                {overduePayments.length} schedule(s) requiring immediate payment
              </div>
            </div>
          </div>

          {/* Card 3: Monthly Fixed Commitments */}
          <div className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                <Calendar className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.sky.title}`}>Monthly Fixed Burn</div>
              <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.sky.value}`}>
                {formatRupee(totalMonthlyCommitment)}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.sky.sub}`}>
                Rent, vehicle EMI &amp; interest charges
              </div>
            </div>
          </div>

          {/* Card 4: Paid this Cycle */}
          <div className={`${PASTEL_KPI_THEMES.mint.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.mint.iconCircle}`}>
                <CheckCircle className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.mint.title}`}>Settled Obligations</div>
              <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.mint.value}`}>
                {formatRupee(totalPaidThisCycle)}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.mint.sub}`}>
                Reconciled and debited from bank
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recurring Table */}
      <div className={SECTION_CARD}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={HEADER_ICON_BOX}>
              <Repeat className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                  Recurring Payment Schedules
                </h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${PASTEL_KPI_THEMES.mint.pill}`}>
                  {recurringPayments.length} Active
                </span>
              </div>
              <p className="text-xs text-[#6b655e]">
                Monthly, quarterly &amp; annual standing commitments
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8]">
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead className="bg-[#faf7f2] border-b border-[#ebe4d8] text-[11px] font-bold text-[#6b655e] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Payment & Category</th>
                <th className="px-5 py-3.5">Frequency</th>
                <th className="px-5 py-3.5">Next Due Date</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Linked Account</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece5db]/60 font-medium">
              {recurringPayments.map((p) => {
                const daysUntil = getDaysUntil(p.dueDate);
                const isOverdue = daysUntil < 0 && p.status !== 'paid';
                const acc = accounts.find((a) => a.id === p.linkedAccountId)?.name || 'Default Account';
                const linkedLoan = p.linkedLoanId ? loans.find((l) => l.id === p.linkedLoanId) : null;

                return (
                  <tr key={p.id} className="hover:bg-[#fcfaf7] transition-colors">
                    <td className="px-5 py-4">
                      <div className="font-bold text-[#262422] text-sm">{p.title}</div>
                      <div className="flex items-center gap-2 text-[10px] text-[#78716c] mt-0.5">
                        <span className="px-2 py-0.2 bg-[#f4efe8] rounded-full text-[#57534e] font-semibold">
                          {p.category}
                        </span>
                        {p.notes && <span>{p.notes}</span>}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="capitalize font-semibold text-[#57534e] bg-[#f4efe8] px-2.5 py-1 rounded-full text-[10px]">
                        {p.frequency}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="font-bold text-[#262422]">
                        {formatDateDisplay(p.dueDate, true)}
                      </div>
                      <span
                        className={`text-[10px] font-bold ${
                          isOverdue
                            ? 'text-rose-600'
                            : daysUntil === 0
                            ? 'text-amber-700'
                            : 'text-[#78716c]'
                        }`}
                      >
                        {isOverdue
                          ? `Overdue by ${Math.abs(daysUntil)} days`
                          : daysUntil === 0
                          ? 'Due Today'
                          : `in ${daysUntil} days`}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-base font-black text-[#262422]">
                        {formatRupee(p.expectedAmount)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="text-xs font-semibold text-[#57534e]">{acc}</div>
                      {linkedLoan && (
                        <span className="text-[10px] text-[#8c5d23] font-bold block">
                          Linked: {linkedLoan.bankName}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          isOverdue
                            ? PASTEL_KPI_THEMES.rose.pill
                            : p.status === 'paid'
                            ? PASTEL_KPI_THEMES.mint.pill
                            : PASTEL_KPI_THEMES.lavender.pill
                        }`}
                      >
                        {isOverdue ? 'Overdue' : p.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => markRecurringAsPaid(p.id)}
                          className={`${MINT_PILL_BTN} inline-flex items-center gap-1`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          Mark Paid
                        </button>

                        <button
                          onClick={() => {
                            if (confirm(`Remove recurring schedule for "${p.title}"?`)) {
                              deleteRecurringPayment(p.id);
                            }
                          }}
                          className={DELETE_CIRCLE_BTN}
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
