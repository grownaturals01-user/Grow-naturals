import React, { useState } from 'react';
import { Landmark, ShieldCheck, Wallet, CreditCard, Sparkles } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { AccountType } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';
import { RightDrawerModal } from '../Common/RightDrawerModal';
import { CustomDropdown } from '../Common/CustomDropdown';

export const AddAccountModal: React.FC = () => {
  const { isAddAccountModalOpen, setIsAddAccountModalOpen, addAccount, totalBankBalance, cashInHand } = useFinance();

  const [name, setName] = useState('');
  const [bankName, setBankName] = useState('State Bank of India');
  const [accountType, setAccountType] = useState<AccountType>('savings');
  const [accountHolder, setAccountHolder] = useState('Primary User');
  const [accountNumberMasked, setAccountNumberMasked] = useState('');
  const [openingDate, setOpeningDate] = useState(new Date().toISOString().split('T')[0]);
  const [openingBalance, setOpeningBalance] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  if (!isAddAccountModalOpen) return null;

  const opBal = parseFloat(openingBalance) || 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addAccount({
      name: name.trim(),
      bankName: accountType === 'cash' ? 'Physical Cash' : bankName.trim(),
      accountType,
      accountHolder: accountHolder.trim(),
      accountNumberMasked: accountNumberMasked.trim() ? `•••• ${accountNumberMasked.slice(-4)}` : 'N/A',
      openingDate,
      openingBalance: opBal,
      status,
      color: '#1e1e24',
      icon: accountType === 'cash' ? 'Wallet' : 'Landmark',
    });

    setName('');
    setOpeningBalance('');
    setAccountNumberMasked('');
    setIsAddAccountModalOpen(false);
  };

  // Fixed Sidebar for Portfolio Capitalization
  const sidebarContent = (
    <div className="space-y-4">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] block mb-2">
          Portfolio Impact
        </span>

        <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#6b655e]">Current Bank Reserves</span>
            <span className="font-bold text-[#111115]">{formatRupee(totalBankBalance)}</span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-[#6b655e]">Current Physical Cash</span>
            <span className="font-bold text-[#111115]">{formatRupee(cashInHand)}</span>
          </div>

          <div className="flex items-center justify-between text-xs pt-1 border-t border-[#ebe4d8]/60">
            <span className="text-[#6b655e]">New Account Initial Balance</span>
            <span className="font-black text-[#165e3b]">+ {formatRupee(opBal)}</span>
          </div>

          <div className="flex items-center justify-between text-sm pt-2 border-t border-[#ebe4d8]">
            <span className="font-bold text-[#111115]">New Total Liquidity</span>
            <span className="font-black text-[#111115]">
              {formatRupee(totalBankBalance + cashInHand + opBal)}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#111115]">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Double-Entry Registry</span>
        </div>
        <p className="text-[11px] text-[#6b655e] leading-relaxed">
          Every bank and cash account maintains its own continuous credit/debit register. Opening balances establish the baseline for daily automated reconciliations.
        </p>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isAddAccountModalOpen}
      onClose={() => setIsAddAccountModalOpen(false)}
      title="Add Account"
      subtitle="Configure bank savings, current, wallet or cash accounts"
      icon={<Landmark className="w-4 h-4 text-[#165e3b]" />}
      sidebar={sidebarContent}
      defaultWidth="wide"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Account Display Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. SBI Prime Savings, Main Cash"
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold text-[#262422]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Account Classification
            </label>
            <CustomDropdown
              value={accountType}
              onChange={(val) => setAccountType(val as AccountType)}
              options={[
                { value: 'savings', label: 'Savings Account', badge: 'Bank' },
                { value: 'current', label: 'Current Account', badge: 'Biz' },
                { value: 'cash', label: 'Cash in Hand Drawer', badge: 'Physical' },
                { value: 'wallet', label: 'Digital Wallet', badge: 'UPI' },
              ]}
              placeholder="Select type..."
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Bank / Institution Name
            </label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g. State Bank of India, HDFC"
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold text-[#262422]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Account Holder Name
            </label>
            <input
              type="text"
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
              placeholder="Primary Account"
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold text-[#262422]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Opening Balance (₹) *
            </label>
            <input
              type="number"
              step="any"
              required
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-base font-black text-[#262422]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Account Number (Last 4 Digits)
            </label>
            <input
              type="text"
              maxLength={4}
              value={accountNumberMasked}
              onChange={(e) => setAccountNumberMasked(e.target.value)}
              placeholder="e.g. 4821"
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold text-[#262422]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Opening Date
            </label>
            <input
              type="date"
              required
              value={openingDate}
              onChange={(e) => setOpeningDate(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
              Status
            </label>
            <CustomDropdown
              value={status}
              onChange={(val) => setStatus(val as 'active' | 'inactive')}
              options={[
                { value: 'active', label: 'Active & Operational', badge: 'Active', badgeColor: 'bg-emerald-100 text-emerald-800' },
                { value: 'inactive', label: 'Inactive / Dormant', badge: 'Paused', badgeColor: 'bg-stone-100 text-stone-800' },
              ]}
              placeholder="Select status..."
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#ebe4d8]">
          <button
            type="button"
            onClick={() => setIsAddAccountModalOpen(false)}
            className="px-4 py-2 text-xs font-bold text-[#6b655e] bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 text-xs font-bold text-white bg-[#111115] hover:bg-black rounded-full shadow-xs transition-all"
          >
            Save Account
          </button>
        </div>
      </form>
    </RightDrawerModal>
  );
};
