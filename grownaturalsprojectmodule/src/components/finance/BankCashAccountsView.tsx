import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useFeedback } from '../../context/FeedbackContext';
import { formatCurrency } from '../../utils/calculations';
import { BankAccount, AccountType } from '../../types/finance';
import {
  Building2,
  Wallet,
  Plus,
  Edit2,
  Trash2,
  History,
  X,
  CreditCard,
  ArrowDownRight,
  ArrowUpRight,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';

export const BankCashAccountsView: React.FC = () => {
  const {
    accounts,
    transactions,
    addAccount,
    updateAccount,
    deleteAccount,
    totalBankBalance,
    totalCashInHand,
    totalLiquidAssets,
  } = useFinance();
  const { confirmAction, showToast } = useFeedback();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccount | null>(null);

  // Statement History Modal State
  const [selectedAccountForLedger, setSelectedAccountForLedger] = useState<BankAccount | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    accountName: '',
    bankName: 'State Bank of India',
    accountType: 'Savings' as AccountType,
    accountHolder: 'Mason Walker',
    accountNumberMasked: '••• 0000',
    openingDate: new Date().toISOString().split('T')[0],
    openingBalance: '',
    status: 'Active' as 'Active' | 'Inactive',
    notes: '',
  });

  const [formError, setFormError] = useState('');

  const handleOpenAdd = () => {
    setEditingAccount(null);
    setFormData({
      accountName: '',
      bankName: 'State Bank of India',
      accountType: 'Savings',
      accountHolder: 'Mason Walker',
      accountNumberMasked: '••• 0000',
      openingDate: new Date().toISOString().split('T')[0],
      openingBalance: '',
      status: 'Active',
      notes: '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (acc: BankAccount) => {
    setEditingAccount(acc);
    setFormData({
      accountName: acc.accountName,
      bankName: acc.bankName,
      accountType: acc.accountType,
      accountHolder: acc.accountHolder,
      accountNumberMasked: acc.accountNumberMasked,
      openingDate: acc.openingDate,
      openingBalance: acc.openingBalance.toString(),
      status: acc.status,
      notes: acc.notes || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.accountName.trim()) {
      setFormError('Please enter an account name.');
      return;
    }
    const openBal = parseFloat(formData.openingBalance);
    if (isNaN(openBal)) {
      setFormError('Please enter a valid opening balance.');
      return;
    }

    if (editingAccount) {
      updateAccount(editingAccount.id, {
        accountName: formData.accountName.trim(),
        bankName: formData.bankName.trim(),
        accountType: formData.accountType,
        accountHolder: formData.accountHolder.trim(),
        accountNumberMasked: formData.accountNumberMasked.trim(),
        openingDate: formData.openingDate,
        openingBalance: openBal,
        status: formData.status,
        notes: formData.notes.trim(),
      });
    } else {
      addAccount({
        accountName: formData.accountName.trim(),
        bankName: formData.bankName.trim(),
        accountType: formData.accountType,
        accountHolder: formData.accountHolder.trim(),
        accountNumberMasked: formData.accountNumberMasked.trim(),
        openingDate: formData.openingDate,
        openingBalance: openBal,
        currentBalance: openBal,
        status: formData.status,
        notes: formData.notes.trim(),
      });
    }

    setIsModalOpen(false);
  };

  // Filter transactions for specific account ledger
  const accountTransactions = selectedAccountForLedger
    ? transactions.filter(
        t =>
          t.fromAccountId === selectedAccountForLedger.id ||
          t.toAccountId === selectedAccountForLedger.id
      )
    : [];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-[24px] border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#184B8C]" />
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#6B726E]">
              Bank & Cash Accounts Management
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E2522] tracking-tight">
            Accounts & Balances
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6661] mt-1">
            Savings accounts, current accounts, and physical cash drawers with real-time balance tracking.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-black text-white hover:bg-[#1E1E1E] shadow-xs transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#A7E3BF]" />
          <span>Add Bank Account</span>
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <span className="text-xs font-bold text-neutral-400 uppercase">Total Liquid Balance</span>
          <div className="text-xl sm:text-2xl font-black text-neutral-900 mt-1">
            {formatCurrency(totalLiquidAssets, '₹')}
          </div>
          <div className="text-[11px] text-neutral-400 mt-0.5">
            Bank balance + physical cash
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <span className="text-xs font-bold text-neutral-400 uppercase">Total Bank Accounts</span>
          <div className="text-xl sm:text-2xl font-black text-blue-900 mt-1">
            {formatCurrency(totalBankBalance, '₹')}
          </div>
          <div className="text-[11px] text-blue-700 mt-0.5">
            {accounts.filter(a => a.accountType !== 'Cash').length} savings & current accounts
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-2xs">
          <span className="text-xs font-bold text-neutral-400 uppercase">Cash in Hand</span>
          <div className="text-xl sm:text-2xl font-black text-emerald-900 mt-1">
            {formatCurrency(totalCashInHand, '₹')}
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5">
            Physical drawer cash available
          </div>
        </div>
      </div>

      {/* Accounts List Table & Cards */}
      <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-neutral-100 flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-base font-bold text-neutral-900">
            All Monitored Accounts ({accounts.length})
          </h2>
          <span className="text-xs text-neutral-500">
            Click 'Statement' to view account debit/credit ledger
          </span>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
            <thead className="bg-neutral-50/90 text-neutral-500 font-bold uppercase tracking-wider text-[11px] border-b border-neutral-200/80">
              <tr>
                <th className="py-3.5 px-4">Account Name & Bank</th>
                <th className="py-3.5 px-4">Type & Number</th>
                <th className="py-3.5 px-4">Account Holder</th>
                <th className="py-3.5 px-4 text-right">Opening Balance</th>
                <th className="py-3.5 px-4 text-right">Current Balance</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {accounts.map(acc => (
                <tr key={acc.id} className="hover:bg-neutral-50/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center shrink-0">
                        {acc.accountType === 'Cash' ? (
                          <Wallet className="w-4 h-4 text-emerald-700" />
                        ) : (
                          <Building2 className="w-4 h-4 text-blue-700" />
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-neutral-900">{acc.accountName}</div>
                        <div className="text-[11px] text-neutral-400">{acc.bankName}</div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-medium text-neutral-800">{acc.accountType}</div>
                    <div className="text-[11px] text-neutral-400 font-mono">
                      {acc.accountNumberMasked}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-neutral-700">
                    {acc.accountHolder}
                  </td>

                  <td className="py-3.5 px-4 text-right font-medium text-neutral-500">
                    {formatCurrency(acc.openingBalance, '₹')}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="font-black text-sm sm:text-base text-neutral-900">
                      {formatCurrency(acc.currentBalance, '₹')}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        acc.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {acc.status}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedAccountForLedger(acc)}
                        className="px-2.5 py-1 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg flex items-center gap-1"
                        title="View account ledger statement"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>Statement</span>
                      </button>

                      <EditActionButton
                        onClick={() => handleOpenEdit(acc)}
                        title="Edit account details"
                      />

                      <DeleteActionButton
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Delete Account?',
                            message: `Are you sure you want to delete account "${acc.accountName}"?`,
                            confirmLabel: 'Delete Account',
                            tone: 'danger',
                          });
                          if (ok) {
                            deleteAccount(acc.id);
                            showToast(`Deleted "${acc.accountName}".`, 'info');
                          }
                        }}
                        title="Delete account"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Account Statement / Transaction History Modal */}
      {selectedAccountForLedger && (
        <AdaptiveModalShell
          isOpen={Boolean(selectedAccountForLedger)}
          onClose={() => setSelectedAccountForLedger(null)}
          title={`${selectedAccountForLedger.accountName} - Statement`}
          subtitle={`Current Balance: ${formatCurrency(selectedAccountForLedger.currentBalance, '₹')} • ${selectedAccountForLedger.accountNumberMasked}`}
          icon={<History className="w-5 h-5" />}
          popupWidth="max-w-2xl"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">{accountTransactions.length} ledger entry(ies)</span>
              <button
                type="button"
                onClick={() => setSelectedAccountForLedger(null)}
                className="px-4 py-2 bg-[#161918] hover:bg-[#2A2F2D] text-white font-bold text-xs rounded-xl cursor-pointer whitespace-nowrap"
              >
                Close Statement
              </button>
            </>
          }
        >
          <div>
              {accountTransactions.length === 0 ? (
                <div className="py-12 text-center text-xs text-neutral-400">
                  No recorded transactions for this account yet.
                </div>
              ) : (
                <div className="divide-y divide-neutral-100">
                  {accountTransactions.map(t => {
                    const isCredit = t.toAccountId === selectedAccountForLedger.id;
                    return (
                      <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                              isCredit
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownRight className="w-4 h-4" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-xs sm:text-sm text-neutral-900">
                              {t.description || t.mainCategory}
                            </div>
                            <div className="text-[11px] text-neutral-400">
                              {t.date} • {t.type} • {t.payeeOrPayer || 'General'}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div
                            className={`font-black text-xs sm:text-sm ${
                              isCredit ? 'text-emerald-700' : 'text-neutral-900'
                            }`}
                          >
                            {isCredit ? '+' : '-'}
                            {formatCurrency(t.amount, '₹')}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
          </div>
        </AdaptiveModalShell>
      )}

      {/* Add / Edit Bank Account Modal */}
      {isModalOpen && (
        <AdaptiveModalShell
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingAccount ? 'Edit Account' : 'Add Bank / Cash Account'}
          subtitle="Monitor separate savings, current, and physical cash balances"
          icon={<Building2 className="w-5 h-5" />}
          popupWidth="max-w-lg"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Tracked in Bank & Cash balances</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-700 hover:bg-neutral-100 cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="bank-cash-account-form"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#161918] text-white hover:bg-[#2A2F2D] shadow-xs cursor-pointer whitespace-nowrap"
                >
                  {editingAccount ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </>
          }
        >
          <div>
            {formError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form id="bank-cash-account-form" onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700">Account Name *</label>
                <input
                  type="text"
                  required
                  value={formData.accountName}
                  onChange={e => setFormData({ ...formData, accountName: e.target.value })}
                  placeholder="e.g. SBI Savings / HDFC Current / Cash in hand"
                  className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Bank Selection</label>
                  <select
                    value={formData.bankName}
                    onChange={e => setFormData({ ...formData, bankName: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  >
                    <option value="State Bank of India">State Bank of India</option>
                    <option value="HDFC Bank Ltd">HDFC Bank</option>
                    <option value="ICICI Bank">ICICI Bank</option>
                    <option value="Indian Bank">Indian Bank</option>
                    <option value="Axis Bank">Axis Bank</option>
                    <option value="Kotak Mahindra">Kotak Mahindra</option>
                    <option value="Physical Cash Drawer">Physical Cash Drawer</option>
                    <option value="Other Bank">Other Bank</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Account Type</label>
                  <select
                    value={formData.accountType}
                    onChange={e =>
                      setFormData({ ...formData, accountType: e.target.value as AccountType })
                    }
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  >
                    <option value="Savings">Savings</option>
                    <option value="Current">Current</option>
                    <option value="Cash">Cash Account</option>
                    <option value="Wallet">Digital Wallet</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Account Number (Masked)</label>
                  <input
                    type="text"
                    value={formData.accountNumberMasked}
                    onChange={e =>
                      setFormData({ ...formData, accountNumberMasked: e.target.value })
                    }
                    placeholder="e.g. ••• 4821 or Cash"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Account Holder</label>
                  <input
                    type="text"
                    value={formData.accountHolder}
                    onChange={e => setFormData({ ...formData, accountHolder: e.target.value })}
                    placeholder="Account owner"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Opening Balance (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.openingBalance}
                    onChange={e => setFormData({ ...formData, openingBalance: e.target.value })}
                    placeholder="50000"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900 font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700">Opening Date</label>
                  <input
                    type="date"
                    value={formData.openingDate}
                    onChange={e => setFormData({ ...formData, openingDate: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900"
                  />
                </div>
              </div>

            </form>
          </div>
        </AdaptiveModalShell>
      )}
    </div>
  );
};
