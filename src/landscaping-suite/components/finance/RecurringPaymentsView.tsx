import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useFeedback } from '../../context/FeedbackContext';
import { formatCurrency } from '../../utils/calculations';
import { RecurringPayment } from '../../types/finance';
import {
  CalendarClock,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  X,
  CreditCard,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';

export const RecurringPaymentsView: React.FC = () => {
  const {
    recurringPayments,
    accounts,
    upcomingPaymentsTotal,
    addRecurringPayment,
    updateRecurringPayment,
    deleteRecurringPayment,
    markRecurringAsPaid,
  } = useFinance();
  const { confirmAction, showToast } = useFeedback();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<RecurringPayment | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    category: 'Household',
    expectedAmount: '',
    frequency: 'Monthly' as 'Monthly' | 'Quarterly' | 'Yearly',
    dueDayOfMonth: '1',
    nextDueDate: new Date().toISOString().split('T')[0],
    reminderDaysBefore: '3',
    linkedAccountId: accounts[0]?.id || '',
    notes: '',
  });

  const [formError, setFormError] = useState('');

  const handleOpenAdd = () => {
    setEditingPayment(null);
    setFormData({
      name: '',
      category: 'Household',
      expectedAmount: '',
      frequency: 'Monthly',
      dueDayOfMonth: '1',
      nextDueDate: new Date().toISOString().split('T')[0],
      reminderDaysBefore: '3',
      linkedAccountId: accounts[0]?.id || '',
      notes: '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (rec: RecurringPayment) => {
    setEditingPayment(rec);
    setFormData({
      name: rec.name,
      category: rec.category,
      expectedAmount: rec.expectedAmount.toString(),
      frequency: rec.frequency,
      dueDayOfMonth: rec.dueDayOfMonth.toString(),
      nextDueDate: rec.nextDueDate,
      reminderDaysBefore: rec.reminderDaysBefore.toString(),
      linkedAccountId: rec.linkedAccountId,
      notes: rec.notes || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Please enter a payment name.');
      return;
    }
    const amt = parseFloat(formData.expectedAmount);
    if (isNaN(amt) || amt <= 0) {
      setFormError('Please enter a valid expected amount.');
      return;
    }

    const linkedAcc = accounts.find(a => a.id === formData.linkedAccountId);

    if (editingPayment) {
      updateRecurringPayment(editingPayment.id, {
        name: formData.name.trim(),
        category: formData.category,
        expectedAmount: amt,
        frequency: formData.frequency,
        dueDayOfMonth: parseInt(formData.dueDayOfMonth, 10) || 1,
        nextDueDate: formData.nextDueDate,
        reminderDaysBefore: parseInt(formData.reminderDaysBefore, 10) || 3,
        linkedAccountId: formData.linkedAccountId,
        linkedAccountName: linkedAcc ? linkedAcc.accountName : 'Default Account',
        notes: formData.notes.trim(),
      });
    } else {
      addRecurringPayment({
        name: formData.name.trim(),
        category: formData.category,
        expectedAmount: amt,
        frequency: formData.frequency,
        dueDayOfMonth: parseInt(formData.dueDayOfMonth, 10) || 1,
        nextDueDate: formData.nextDueDate,
        reminderDaysBefore: parseInt(formData.reminderDaysBefore, 10) || 3,
        linkedAccountId: formData.linkedAccountId,
        linkedAccountName: linkedAcc ? linkedAcc.accountName : 'Default Account',
        status: 'Upcoming',
        autoRepeat: true,
        notes: formData.notes.trim(),
      });
    }

    setIsModalOpen(false);
  };

  const handleMarkAsPaid = (id: string) => {
    setPayingId(id);
    setTimeout(() => {
      markRecurringAsPaid(id);
      setPayingId(null);
    }, 350);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-[24px] border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#7D263A]" />
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#6B726E]">
              Recurring Payments & Reminders
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E2522] tracking-tight">
            Recurring Commitments
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6661] mt-1">
            House rent, car EMI, gold loan interest, salaries & electricity bills with 1-click ledger execution.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-black text-white hover:bg-[#1E1E1E] shadow-xs transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#A7E3BF]" />
          <span>Add Recurring Payment</span>
        </button>
      </div>

      {/* Summary Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <span className="text-xs font-bold text-neutral-400 uppercase">Upcoming Total Due</span>
          <div className="text-xl sm:text-2xl font-black text-rose-900 mt-1">
            {formatCurrency(upcomingPaymentsTotal, '₹')}
          </div>
          <div className="text-[11px] text-neutral-400 mt-0.5">
            Active payments due this billing cycle
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <span className="text-xs font-bold text-neutral-400 uppercase">Configured Schedules</span>
          <div className="text-xl sm:text-2xl font-black text-neutral-900 mt-1">
            {recurringPayments.length} Payments
          </div>
          <div className="text-[11px] text-neutral-500 mt-0.5">
            {recurringPayments.filter(r => r.frequency === 'Monthly').length} monthly recurring
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <span className="text-xs font-bold text-neutral-400 uppercase">Accounting Rule Enforced</span>
          <div className="text-sm font-bold text-emerald-800 mt-1 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>Automatic Ledger Sync</span>
          </div>
          <div className="text-[11px] text-neutral-400 mt-0.5">
            'Mark as Paid' logs transaction without duplicates
          </div>
        </div>
      </div>

      {/* Recurring Payments Table / Cards */}
      <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-xs overflow-hidden">
        {recurringPayments.length === 0 ? (
          <div className="py-14 text-center">
            <CalendarClock className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-neutral-900">No Recurring Schedules Configured</h3>
            <p className="text-xs text-neutral-500 mt-1">
              Add your monthly house rent, car EMI, insurance, or utility bills.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
              <thead className="bg-neutral-50/90 text-neutral-500 font-bold uppercase tracking-wider text-[11px] border-b border-neutral-200/80">
                <tr>
                  <th className="py-3.5 px-4">Payment Name</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Frequency & Due Date</th>
                  <th className="py-3.5 px-4">Linked Account</th>
                  <th className="py-3.5 px-4 text-right">Expected Amount</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {recurringPayments.map(rec => {
                  const isPaid = rec.status === 'Paid';
                  const isBusy = payingId === rec.id;
                  return (
                    <tr key={rec.id} className="hover:bg-neutral-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-neutral-900">{rec.name}</div>
                        {rec.notes && (
                          <div className="text-[11px] text-neutral-400">{rec.notes}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 border border-neutral-200">
                          {rec.category}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-neutral-800">
                          Due: {rec.nextDueDate || `${rec.dueDayOfMonth}th`}
                        </div>
                        <div className="text-[11px] text-neutral-400">{rec.frequency} recurring</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 text-neutral-700">
                          <Building2 className="w-3.5 h-3.5 text-neutral-400" />
                          <span>{rec.linkedAccountName}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right font-black text-sm sm:text-base text-neutral-900">
                        {formatCurrency(rec.expectedAmount, '₹')}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            isPaid
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {!isPaid ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleMarkAsPaid(rec.id)}
                              className="px-3 py-1 bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs rounded-xl shadow-2xs"
                              title="Deducts account balance & creates ledger entry"
                            >
                              {isBusy ? 'Paying...' : 'Mark as Paid'}
                            </button>
                          ) : (
                            <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Paid</span>
                            </span>
                          )}

                          <EditActionButton
                            onClick={() => handleOpenEdit(rec)}
                            title="Edit schedule"
                          />

                          <DeleteActionButton
                            onClick={async () => {
                              const ok = await confirmAction({
                                title: 'Delete Recurring Payment?',
                                message: `Delete recurring payment "${rec.name}"?`,
                                confirmLabel: 'Delete Schedule',
                                tone: 'danger',
                              });
                              if (ok) {
                                deleteRecurringPayment(rec.id);
                                showToast(`Deleted "${rec.name}".`, 'info');
                              }
                            }}
                            title="Delete recurring payment"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Add / Edit Recurring Payment */}
      {isModalOpen && (
        <AdaptiveModalShell
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingPayment ? 'Edit Recurring Schedule' : 'New Recurring Commitment'}
          subtitle="Configure automated payment reminder and linked account"
          icon={<CalendarClock className="w-5 h-5" />}
          popupWidth="max-w-lg"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Tracks upcoming commitments & alerts</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#4B524E] hover:bg-[#FAF8F4] rounded-xl cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="recurring-payment-form"
                  className="px-5 py-2 text-xs font-bold bg-[#161918] hover:bg-[#2A2F2D] text-white rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
                >
                  Save Commitment
                </button>
              </div>
            </>
          }
        >
          <div>
            {formError && (
              <div className="mb-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form id="recurring-payment-form" onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Payment Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. House rent, Car EMI, Electricity"
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Expected Amount (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.expectedAmount}
                    onChange={e => setFormData({ ...formData, expectedAmount: e.target.value })}
                    placeholder="15000"
                    className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Frequency</label>
                  <select
                    value={formData.frequency}
                    onChange={e =>
                      setFormData({
                        ...formData,
                        frequency: e.target.value as 'Monthly' | 'Quarterly' | 'Yearly',
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Due Date</label>
                  <input
                    type="date"
                    value={formData.nextDueDate}
                    onChange={e => setFormData({ ...formData, nextDueDate: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Category</label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                  >
                    <option value="Property">Property (Rent / Maint)</option>
                    <option value="Vehicle">Vehicle (EMI / Fuel)</option>
                    <option value="Finance">Finance (Interest / Loan)</option>
                    <option value="Household">Household (Salary / Bills)</option>
                    <option value="Family">Family & Education</option>
                    <option value="Utilities">Utilities & Electricity</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Linked Bank / Cash Account</label>
                <select
                  value={formData.linkedAccountId}
                  onChange={e => setFormData({ ...formData, linkedAccountId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl"
                >
                  {accounts.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.accountName} (Balance: {formatCurrency(a.currentBalance, '₹')})
                    </option>
                  ))}
                </select>
              </div>

            </form>
          </div>
        </AdaptiveModalShell>
      )}
    </div>
  );
};
