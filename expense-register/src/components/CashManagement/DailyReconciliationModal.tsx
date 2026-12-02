import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, AlertTriangle, Calculator } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee } from '../../utils/formatters';
import { RightDrawerModal } from '../Common/RightDrawerModal';

interface DenomState {
  2000: number;
  500: number;
  200: number;
  100: number;
  50: number;
  20: number;
  10: number;
  coins: number;
}

export const DailyReconciliationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const { cashInHand, accounts, addReconciliation, addTransaction } = useFinance();

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [denoms, setDenoms] = useState<DenomState>({
    2000: 0,
    500: 40,
    200: 15,
    100: 15,
    50: 8,
    20: 3,
    10: 4,
    coins: 0,
  });

  const [notes, setNotes] = useState('Evening cash drawer verification completed.');

  if (!isOpen) return null;

  const physicalCashTotal =
    denoms[2000] * 2000 +
    denoms[500] * 500 +
    denoms[200] * 200 +
    denoms[100] * 100 +
    denoms[50] * 50 +
    denoms[20] * 20 +
    denoms[10] * 10 +
    denoms.coins;

  const cashDiff = physicalCashTotal - cashInHand;
  const bankAccounts = accounts.filter((a) => a.accountType !== 'cash');
  const bankTotal = bankAccounts.reduce((sum, a) => sum + a.currentBalance, 0);

  const handleDenomChange = (denomKey: keyof DenomState, val: string) => {
    const parsed = parseInt(val) || 0;
    setDenoms((prev) => ({
      ...prev,
      [denomKey]: Math.max(0, parsed),
    }));
  };

  const handleSave = () => {
    addReconciliation({
      date,
      systemCashBalance: cashInHand,
      physicalCashBalance: physicalCashTotal,
      systemBankTotal: bankTotal,
      verifiedBankTotal: bankTotal,
      discrepancyCash: cashDiff,
      discrepancyBank: 0,
      notes,
      verifiedAt: new Date().toISOString(),
    });

    if (cashDiff !== 0) {
      const cashAcc = accounts.find((a) => a.accountType === 'cash');
      if (cashAcc) {
        if (cashDiff > 0) {
          addTransaction({
            date,
            type: 'income',
            amount: cashDiff,
            accountId: cashAcc.id,
            category: 'Other',
            subcategory: 'Reconciliation Surplus',
            description: `Cash balance audit surplus adjustment: ${formatRupee(cashDiff)}`,
            isReconciled: true,
          });
        } else {
          addTransaction({
            date,
            type: 'expense',
            amount: Math.abs(cashDiff),
            accountId: cashAcc.id,
            category: 'Other',
            subcategory: 'Reconciliation Shortfall',
            description: `Cash balance audit discrepancy write-off: ${formatRupee(Math.abs(cashDiff))}`,
            isReconciled: true,
          });
        }
      }
    }

    onClose();
  };

  // Fixed Sidebar for Audit & Variance Analysis
  const sidebarContent = (
    <div className="space-y-4">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#78716c] block mb-2">
          Audit Reconciliation Status
        </span>

        <div className="bg-white p-4 rounded-2xl border border-[#ece5db] space-y-3 text-xs">
          <div className="flex justify-between">
            <span className="text-[#78716c]">Ledger Cash Balance</span>
            <span className="font-bold text-[#262422]">{formatRupee(cashInHand)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#78716c]">Physical Vault Count</span>
            <span className="font-black text-emerald-700">{formatRupee(physicalCashTotal)}</span>
          </div>
          <div className="flex justify-between pt-1 border-t border-[#ece5db]/60">
            <span className="text-[#78716c]">Bank Balances Total</span>
            <span className="font-bold text-[#262422]">{formatRupee(bankTotal)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-[#ece5db] text-sm">
            <span className="font-bold text-[#262422]">Variance Status</span>
            <span
              className={`font-black ${
                cashDiff === 0
                  ? 'text-emerald-700'
                  : cashDiff > 0
                  ? 'text-blue-700'
                  : 'text-rose-600'
              }`}
            >
              {cashDiff === 0 ? 'Balanced ✓' : formatRupee(cashDiff, { showSign: true })}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#1e1e24]">
          <ShieldCheck className="w-4 h-4 text-[#1d5235] shrink-0" />
          <span>Automated Adjustment</span>
        </div>
        <p className="text-[11px] text-[#6b655e] leading-relaxed">
          {cashDiff === 0
            ? 'Physical counts match system ledger exactly. No adjustment transactions required.'
            : cashDiff > 0
            ? 'A surplus of ' + formatRupee(cashDiff) + ' will be credited to balance physical holdings.'
            : 'A deficit of ' + formatRupee(Math.abs(cashDiff)) + ' will be recorded as reconciliation shortfall.'}
        </p>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isOpen}
      onClose={onClose}
      title="Daily Balance Verification"
      subtitle="Compare physical cash drawer count with system ledger balances"
      icon={<ShieldCheck className="w-4 h-4" />}
      sidebar={sidebarContent}
      defaultWidth="wide"
    >
      <div className="space-y-4">
        {/* Verification Date */}
        <div>
          <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
            Verification Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-[#ece5db] rounded-2xl text-xs font-bold text-[#262422]"
          />
        </div>

        {/* Currency Denomination Counter Table */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-[#262422] uppercase tracking-wider block">
            Physical Note & Coin Drawer Counter
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { label: '₹ 2000 Notes', key: 2000 as const, val: 2000 },
              { label: '₹ 500 Notes', key: 500 as const, val: 500 },
              { label: '₹ 200 Notes', key: 200 as const, val: 200 },
              { label: '₹ 100 Notes', key: 100 as const, val: 100 },
              { label: '₹ 50 Notes', key: 50 as const, val: 50 },
              { label: '₹ 20 Notes', key: 20 as const, val: 20 },
              { label: '₹ 10 Notes', key: 10 as const, val: 10 },
            ].map((d) => (
              <div
                key={d.key}
                className="bg-white p-3 rounded-[20px] border border-[#ebe4d8] flex flex-col justify-between shadow-2xs"
              >
                <span className="text-[10px] font-bold text-[#6b655e] block">{d.label}</span>
                <div className="flex items-center gap-1.5 mt-1">
                  <input
                    type="number"
                    min="0"
                    value={denoms[d.key] || ''}
                    onChange={(e) => handleDenomChange(d.key, e.target.value)}
                    placeholder="0"
                    className="w-full p-1.5 bg-[#faf7f2] border border-[#ebe4d8] rounded-xl text-center font-bold text-xs"
                  />
                  <span className="text-[10px] font-bold text-[#6b655e] shrink-0">
                    = {formatRupee((denoms[d.key] || 0) * d.val)}
                  </span>
                </div>
              </div>
            ))}

            {/* Coins Total */}
            <div className="bg-white p-3 rounded-[20px] border border-[#ebe4d8] flex flex-col justify-between shadow-2xs">
              <span className="text-[10px] font-bold text-[#6b655e] block">Loose Coins (₹)</span>
              <div className="flex items-center gap-1.5 mt-1">
                <input
                  type="number"
                  min="0"
                  value={denoms.coins || ''}
                  onChange={(e) => handleDenomChange('coins', e.target.value)}
                  placeholder="0"
                  className="w-full p-1.5 bg-[#faf7f2] border border-[#ebe4d8] rounded-xl text-center font-bold text-xs"
                />
                <span className="text-[10px] font-bold text-[#6b655e] shrink-0">
                  = {formatRupee(denoms.coins || 0)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Audit Notes */}
        <div>
          <label className="block text-[11px] font-bold text-[#78716c] uppercase tracking-wider mb-1">
            Reconciliation Remarks / Audit Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full p-3 bg-white border border-[#ece5db] rounded-2xl text-xs font-medium text-[#262422]"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#ebe4d8]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-[#5e5851] bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] rounded-full transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 text-xs font-bold text-white bg-[#111115] hover:bg-black rounded-full shadow-xs transition-all"
          >
            Confirm & Save Reconciliation
          </button>
        </div>
      </div>
    </RightDrawerModal>
  );
};
