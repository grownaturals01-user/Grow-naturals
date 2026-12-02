import React, { useState } from 'react';
import { CalendarClock, ShieldCheck, TrendingDown, Clock, Bell } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { RecurringFrequency } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';
import { RightDrawerModal } from '../Common/RightDrawerModal';
import { CustomDropdown } from '../Common/CustomDropdown';

export const AddRecurringModal: React.FC = () => {
  const { isAddRecurringModalOpen, setIsAddRecurringModalOpen, addRecurringPayment, accounts, loans } =
    useFinance();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Property');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedAmount, setExpectedAmount] = useState('');
  const [linkedAccountId, setLinkedAccountId] = useState(accounts[0]?.id || '');
  const [linkedLoanId, setLinkedLoanId] = useState('');
  const [reminderDaysAhead, setReminderDaysAhead] = useState('3');
  const [autoRepeat, setAutoRepeat] = useState(true);
  const [notes, setNotes] = useState('');

  if (!isAddRecurringModalOpen) return null;

  const amt = parseFloat(expectedAmount) || 0;

  // Annualized commitment calculation
  const getAnnualMultiplier = () => {
    switch (frequency) {
      case 'daily': return 365;
      case 'weekly': return 52;
      case 'monthly': return 12;
      case 'quarterly': return 4;
      case 'yearly': return 1;
      default: return 12;
    }
  };

  const annualOutflow = amt * getAnnualMultiplier();
  const monthlyEquivalent = annualOutflow / 12;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isNaN(amt) || amt <= 0) return;

    addRecurringPayment({
      title: title.trim(),
      category,
      frequency,
      dueDate,
      dueDayOfMonth: new Date(dueDate).getDate(),
      reminderDaysAhead: parseInt(reminderDaysAhead) || 3,
      expectedAmount: amt,
      linkedAccountId,
      linkedLoanId: linkedLoanId || undefined,
      autoRepeat,
      notes: notes.trim(),
    });

    setTitle('');
    setExpectedAmount('');
    setIsAddRecurringModalOpen(false);
  };

  // Fixed Sidebar for Cash Flow Commitment
  const sidebarContent = (
    <div className="space-y-4">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] block mb-2">
          Cash Flow Commitment
        </span>

        <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-3 text-xs">
          <div className="flex justify-between">
            <span className="text-[#6b655e]">Single Outflow</span>
            <span className="font-bold text-[#111115]">{formatRupee(amt)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6b655e]">Billing Cycle</span>
            <span className="font-bold text-[#5e481b] capitalize">{frequency}</span>
          </div>
          <div className="flex justify-between pt-1 border-t border-[#ebe4d8]/60">
            <span className="text-[#6b655e]">Monthly Equivalent</span>
            <span className="font-bold text-[#3f2a5b]">{formatRupee(monthlyEquivalent)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-[#ebe4d8] text-sm">
            <span className="font-bold text-[#111115]">Annualized Total</span>
            <span className="font-black text-rose-600">{formatRupee(annualOutflow)}</span>
          </div>
        </div>
      </div>

      <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#111115]">
          <Bell className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Automated Reminders</span>
        </div>
        <p className="text-[11px] text-[#6b655e] leading-relaxed">
          Alerts will trigger {reminderDaysAhead} days before the due date on the dashboard, navbar notifications, and reminder list.
        </p>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isAddRecurringModalOpen}
      onClose={() => setIsAddRecurringModalOpen(false)}
      title="New Recurring Schedule"
      subtitle="Automate rent, loan EMIs, staff salaries, and recurring utility bills"
      icon={<CalendarClock className="w-4 h-4 text-[#165e3b]" />}
      sidebar={sidebarContent}
      defaultWidth="wide"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
            Payment Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. House Rent, Car Loan EMI, Shop Electricity"
            className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold text-[#262422]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Expected Amount (₹) *
            </label>
            <input
              type="number"
              step="any"
              required
              value={expectedAmount}
              onChange={(e) => setExpectedAmount(e.target.value)}
              placeholder="15000"
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-base font-black text-[#262422]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Billing Frequency
            </label>
            <CustomDropdown
              value={frequency}
              onChange={(val) => setFrequency(val as RecurringFrequency)}
              options={[
                { value: 'monthly', label: 'Monthly' },
                { value: 'quarterly', label: 'Quarterly' },
                { value: 'yearly', label: 'Yearly' },
                { value: 'weekly', label: 'Weekly' },
                { value: 'daily', label: 'Daily' },
              ]}
              placeholder="Select frequency..."
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Next Due Date *
            </label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Linked Account to Debit
            </label>
            <CustomDropdown
              value={linkedAccountId}
              onChange={(val) => setLinkedAccountId(val)}
              options={accounts.map((acc) => ({
                value: acc.id,
                label: acc.name,
                description: `Bal: ${formatRupee(acc.currentBalance)}`,
                badge: acc.accountType
              }))}
              placeholder="Select account..."
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Category
            </label>
            <CustomDropdown
              value={category}
              onChange={(val) => setCategory(val)}
              options={[
                { value: 'Property', label: 'Property & Rent' },
                { value: 'Finance', label: 'Finance & EMIs' },
                { value: 'Household', label: 'Household & Utilities' },
                { value: 'Family', label: 'Family & Education' },
                { value: 'Vehicle', label: 'Vehicle & Transport' },
              ]}
              placeholder="Select category..."
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Reminder Days Ahead
            </label>
            <input
              type="number"
              min="1"
              max="30"
              value={reminderDaysAhead}
              onChange={(e) => setReminderDaysAhead(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold text-[#262422]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="autoRepeatCheck"
            checked={autoRepeat}
            onChange={(e) => setAutoRepeat(e.target.checked)}
            className="w-4 h-4 rounded accent-[#111115]"
          />
          <label htmlFor="autoRepeatCheck" className="text-xs font-semibold text-[#57534e]">
            Auto-generate schedule for next cycle after marking as paid
          </label>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#ebe4d8]">
          <button
            type="button"
            onClick={() => setIsAddRecurringModalOpen(false)}
            className="px-4 py-2 text-xs font-bold text-[#6b655e] bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 text-xs font-bold text-white bg-[#111115] hover:bg-black rounded-full shadow-xs transition-all"
          >
            Save Schedule
          </button>
        </div>
      </form>
    </RightDrawerModal>
  );
};
