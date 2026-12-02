import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  FileText,
  AlertTriangle,
  Upload,
  Coins,
  Building2,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Loan } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';
import { CustomDropdown } from '../Common/CustomDropdown';

interface Props {
  loan: Loan;
  isOpen: boolean;
  onClose: () => void;
}

export const LoanClosureModal: React.FC<Props> = ({ loan, isOpen, onClose }) => {
  const { accounts, closeLoanWorkflow } = useFinance();

  const [settlementAmount, setSettlementAmount] = useState<string>(
    loan.outstandingPrincipal.toString()
  );
  const [nocNumber, setNocNumber] = useState<string>(
    `NOC-${loan.bankName.replace(/\s+/g, '').toUpperCase()}-${Date.now().toString().slice(-6)}`
  );
  const [settlementAccountId, setSettlementAccountId] = useState<string>(
    accounts.find((a) => a.accountType !== 'cash')?.id || accounts[0]?.id || ''
  );
  const [closureNotes, setClosureNotes] = useState<string>('');
  const [closureDocName, setClosureDocName] = useState<string>(
    `Final NOC & Loan Closure Certificate - ${loan.bankName}`
  );
  const [isConfirmed, setIsConfirmed] = useState(false);

  if (!isOpen) return null;

  const numAmount = parseFloat(settlementAmount) || 0;
  const selectedAccount = accounts.find((a) => a.id === settlementAccountId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nocNumber.trim() || !isConfirmed) return;

    closeLoanWorkflow(
      loan.id,
      numAmount,
      nocNumber.trim(),
      settlementAccountId,
      closureNotes || 'Loan closed in full. Bank NOC and collateral released.',
      closureDocName
    );

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xl max-w-xl w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-[#fdfbf8] border-b border-[#ebe4d8] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1e1e24]">
                Loan Closure &amp; Bank NOC Workflow
              </h2>
              <p className="text-xs text-[#6b655e]">
                {loan.bankName} · {loan.loanName} ({loan.loanAccountNumber})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-[#6b655e] hover:text-[#1e1e24] rounded-full hover:bg-[#f2ece2] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Outstanding Notice */}
          <div className="p-4 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6b655e] font-medium">Current Outstanding Principal</span>
              <span className="text-sm font-black tabular-nums text-[#9b2c43]">
                {formatRupee(loan.outstandingPrincipal)}
              </span>
            </div>
            {loan.type === 'gold' && (
              <div className="flex items-center justify-between text-xs pt-2 border-t border-[#ebe4d8]">
                <span className="text-[#6b655e]">Collateral to be released:</span>
                <span className="font-bold text-[#5e481b]">
                  {loan.pledgedItemsCount || loan.goldItems?.length || 0} Gold Items (
                  {loan.totalNetWeightGrams || 0}g Net Weight)
                </span>
              </div>
            )}
          </div>

          {/* Settlement Inputs */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-[#6b655e] uppercase mb-1">
                Final Settlement Amount (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={settlementAmount}
                onChange={(e) => setSettlementAmount(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-sm font-black tabular-nums text-[#1e1e24]"
              />
              <span className="text-[10px] text-[#6b655e]">
                If paid previously, set to 0 to only record closure and attach NOC.
              </span>
            </div>

            {numAmount > 0 && (
              <div>
                <label className="block text-[11px] font-bold text-[#6b655e] uppercase mb-1">
                  Settlement Paid From Account *
                </label>
                <CustomDropdown
                  value={settlementAccountId}
                  onChange={(val) => setSettlementAccountId(val)}
                  options={accounts.map((acc) => ({
                    value: acc.id,
                    label: acc.name,
                    description: `Bal: ${formatRupee(acc.currentBalance)}`,
                    badge: acc.accountType
                  }))}
                  placeholder="Select settlement account..."
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-[#6b655e] uppercase mb-1">
                Bank NOC Number / Reference *
              </label>
              <input
                type="text"
                required
                value={nocNumber}
                onChange={(e) => setNocNumber(e.target.value)}
                placeholder="e.g. NOC-SBI-2026-9812"
                className="w-full px-3.5 py-2 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-bold text-[#1e1e24]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6b655e] uppercase mb-1">
                NOC Document Title
              </label>
              <input
                type="text"
                value={closureDocName}
                onChange={(e) => setClosureDocName(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-medium text-[#1e1e24]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6b655e] uppercase mb-1">
                Closure &amp; Collateral Release Notes
              </label>
              <input
                type="text"
                value={closureNotes}
                onChange={(e) => setClosureNotes(e.target.value)}
                placeholder="e.g. Ornaments received in full from branch vault manager"
                className="w-full px-3.5 py-2 bg-[#fdfbf8] border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-medium text-[#1e1e24]"
              />
            </div>
          </div>

          {/* Confirmation Checkbox */}
          <div className="p-3.5 bg-[#fbf3e1] border border-[#f0e0be] rounded-[20px] flex items-start gap-2.5">
            <input
              type="checkbox"
              id="confirm-closure"
              checked={isConfirmed}
              onChange={(e) => setIsConfirmed(e.target.checked)}
              className="mt-0.5 rounded text-[#111115] focus:ring-[#111115]"
            />
            <label htmlFor="confirm-closure" className="text-xs text-[#5e481b] cursor-pointer">
              I confirm that full settlement has been finalized, outstanding balance will be set to ₹0, and official NOC has been issued by <strong>{loan.bankName}</strong>.
            </label>
          </div>

          {/* Footer Action */}
          <div className="pt-3 border-t border-[#ebe4d8] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full text-xs font-bold text-[#6b655e] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isConfirmed || !nocNumber.trim()}
              className="px-5 py-2 bg-[#111115] hover:bg-black disabled:opacity-50 text-white rounded-full text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Complete Loan Closure &amp; Archive</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
