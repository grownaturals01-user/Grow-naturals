import React, { useState } from 'react';
import { ArrowRightLeft, ArrowRight, ShieldCheck, CheckCircle2, TrendingUp } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee } from '../../utils/formatters';
import { RightDrawerModal } from '../Common/RightDrawerModal';
import { CustomDropdown } from '../Common/CustomDropdown';

export const TransferModal: React.FC = () => {
  const { isTransferModalOpen, setIsTransferModalOpen, accounts, addTransaction } = useFinance();

  const [fromAccountId, setFromAccountId] = useState<string>(accounts[0]?.id || '');
  const [toAccountId, setToAccountId] = useState<string>(accounts[1]?.id || '');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState<string>('Account Transfer');

  if (!isTransferModalOpen) return null;

  const fromAccount = accounts.find((a) => a.id === fromAccountId) || accounts[0];
  const toAccount = accounts.find((a) => a.id === toAccountId) || accounts[1];
  const numAmount = parseFloat(amount) || 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromAccountId === toAccountId) {
      alert('Source and destination accounts must be different.');
      return;
    }
    if (numAmount <= 0) {
      alert('Please enter a valid transfer amount.');
      return;
    }

    addTransaction({
      date,
      type: 'transfer',
      amount: numAmount,
      accountId: fromAccountId,
      toAccountId,
      category: 'Transfer',
      subcategory: 'Inter-Account Transfer',
      description: note || `Transfer from ${fromAccount?.name} to ${toAccount?.name}`,
      isReconciled: true,
    });

    setAmount('');
    setIsTransferModalOpen(false);
  };

  // Fixed Sidebar for Transfer Rebalance Simulation
  const sidebarContent = (
    <div className="space-y-4">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] block mb-2">
          Rebalance Simulation
        </span>

        {/* Sender & Receiver Card */}
        <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6b655e]">From: {fromAccount?.name}</span>
              <span className="font-bold text-[#111115]">
                {formatRupee(fromAccount?.currentBalance || 0)}
              </span>
            </div>
            {numAmount > 0 && (
              <div className="text-right text-[11px] font-black text-rose-600 mt-0.5">
                New: {formatRupee((fromAccount?.currentBalance || 0) - numAmount)}
              </div>
            )}
          </div>

          <div className="flex justify-center my-1">
            <div className="w-7 h-7 rounded-full bg-[#faf7f2] border border-[#ebe4d8] flex items-center justify-center text-[#6b655e]">
              <ArrowRight className="w-3.5 h-3.5 rotate-90 lg:rotate-0" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6b655e]">To: {toAccount?.name}</span>
              <span className="font-bold text-[#111115]">
                {formatRupee(toAccount?.currentBalance || 0)}
              </span>
            </div>
            {numAmount > 0 && (
              <div className="text-right text-[11px] font-black text-[#165e3b] mt-0.5">
                New: {formatRupee((toAccount?.currentBalance || 0) + numAmount)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Zero P&L Impact Verification */}
      <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#111115]">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Capital Conservation</span>
        </div>
        <p className="text-[11px] text-[#6b655e] leading-relaxed">
          Transferring funds between your accounts does not count as income or expense. Total net liquid assets remain identical.
        </p>
      </div>

      {/* Quick Amount Injector */}
      <div className="bg-white p-3.5 rounded-[20px] border border-[#ebe4d8] space-y-2">
        <span className="text-[10px] font-bold uppercase text-[#6b655e] block">
          Quick Transfer Amounts
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {[2000, 5000, 10000, 25000, 50000, 100000].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAmount(preset.toString())}
              className="py-1.5 px-2 text-[11px] font-bold bg-[#faf7f2] hover:bg-[#eef5fc] border border-[#ebe4d8] hover:border-[#cde0f5] text-[#1e4976] rounded-full transition-colors text-center"
            >
              +{preset >= 1000 ? `${preset / 1000}k` : preset}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isTransferModalOpen}
      onClose={() => setIsTransferModalOpen(false)}
      title="Transfer Funds"
      subtitle="Rebalance balances between bank accounts or physical cash"
      icon={<ArrowRightLeft className="w-4 h-4 text-[#1e4976]" />}
      sidebar={sidebarContent}
      defaultWidth="wide"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold text-[#6b655e] uppercase tracking-wider mb-1.5">
            Transfer Amount (₹)
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-[#9e968b] font-bold text-xl">
              ₹
            </span>
            <input
              type="number"
              step="any"
              required
              min="1"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-2xl font-black rounded-2xl border border-[#ebe4d8] bg-white focus:outline-none focus:ring-2 focus:ring-[#111115]/15 text-[#111115]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              From (Sender Account)
            </label>
            <CustomDropdown
              value={fromAccountId}
              onChange={(val) => setFromAccountId(val)}
              options={accounts.map((acc) => ({
                value: acc.id,
                label: acc.name,
                description: `Bal: ${formatRupee(acc.currentBalance)}`,
                badge: acc.accountType
              }))}
              placeholder="Select sender account..."
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              To (Recipient Account)
            </label>
            <CustomDropdown
              value={toAccountId}
              onChange={(val) => setToAccountId(val)}
              options={accounts
                .filter((acc) => acc.id !== fromAccountId)
                .map((acc) => ({
                  value: acc.id,
                  label: acc.name,
                  description: `Bal: ${formatRupee(acc.currentBalance)}`,
                  badge: acc.accountType
                }))}
              placeholder="Select recipient account..."
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Purpose / Note
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Cash drawer replenishment"
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-medium text-[#262422]"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#ebe4d8]">
          <button
            type="button"
            onClick={() => setIsTransferModalOpen(false)}
            className="px-4 py-2 text-xs font-bold text-[#6b655e] bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 text-xs font-bold text-white bg-[#111115] hover:bg-black rounded-full shadow-xs transition-all"
          >
            Confirm Transfer
          </button>
        </div>
      </form>
    </RightDrawerModal>
  );
};
