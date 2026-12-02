import React, { useState } from 'react';
import {
  X,
  Percent,
  Calendar,
  History,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { BorrowingLoan, RevisedRateEntry, InterestFrequency } from '../../types/borrowing';
import { formatDateDisplay } from '../../utils/formatters';

interface RevisedRateModalProps {
  isOpen: boolean;
  onClose: () => void;
  loan: BorrowingLoan;
  onUpdateRate: (loanId: string, entry: RevisedRateEntry) => void;
}

export const RevisedRateModal: React.FC<RevisedRateModalProps> = ({
  isOpen,
  onClose,
  loan,
  onUpdateRate,
}) => {
  const [newRate, setNewRate] = useState<string>((loan.interestRate + 0.5).toString());
  const [effectiveDate, setEffectiveDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [frequency, setFrequency] = useState<InterestFrequency>(loan.interestFrequency);
  const [reason, setReason] = useState<string>('Revised after tenure extension agreement');
  const [agreedByLender, setAgreedByLender] = useState<boolean>(true);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rateNum = parseFloat(newRate);
    if (isNaN(rateNum) || rateNum <= 0) return;

    const entry: RevisedRateEntry = {
      id: `rh_${Date.now()}`,
      effectiveDate,
      oldRate: loan.interestRate,
      newRate: rateNum,
      frequency,
      reason: reason.trim() || 'Interest rate revised',
      agreedByLender,
    };

    onUpdateRate(loan.id, entry);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-[#ebe4d8] w-full max-w-lg rounded-[26px] shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-[#fdfbf8] px-6 py-4 border-b border-[#ebe4d8] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#fdf0e8] border border-[#f5d7c4] text-[#6d381e] flex items-center justify-center shadow-2xs">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-[#111115]">
                  Revise Interest Rate
                </h2>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[#6b655e]">
                  {loan.loanNumber}
                </span>
              </div>
              <p className="text-[11px] text-[#6b655e]">
                Current Rate: <strong>{loan.interestRate}% / {loan.interestFrequency}</strong> ({loan.lenderName})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-[#6b655e] hover:text-[#111115] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 bg-[#fbf3e1] rounded-[20px] border border-[#f0e0be] text-xs text-[#5e481b] space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#7c612b]" />
              <span>Overdue &amp; Rate Revision Policy</span>
            </div>
            <p className="text-[11px] text-[#7c612b]">
              Changes apply strictly from the effective date forward. Historical accrued interest before
              the effective date is locked to ensure accurate ledger balancing.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                New Interest Rate (%) *
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={newRate}
                onChange={(e) => setNewRate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-black text-sm text-[#262422] outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
                Interest Frequency *
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-bold text-xs outline-none cursor-pointer"
              >
                <option value="Monthly">Monthly</option>
                <option value="Daily">Daily</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
              Effective Date *
            </label>
            <input
              type="date"
              required
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-bold text-xs outline-none cursor-pointer"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
              Reason / Agreement Note *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Rate revised to 2.5% due to loan extension past 1 year"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white text-xs outline-none"
            />
          </div>

          <div className="flex items-center gap-2 p-3 bg-white rounded-xl border border-[#ece5db]">
            <input
              type="checkbox"
              id="agreedCheck"
              checked={agreedByLender}
              onChange={(e) => setAgreedByLender(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
            />
            <label htmlFor="agreedCheck" className="text-xs text-[#262422] font-semibold cursor-pointer">
              Mutual agreement signed or confirmed via communication
            </label>
          </div>

          {/* Historical Log */}
          {loan.rateHistory && loan.rateHistory.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-[#ebe4d8]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6b655e] block">
                Rate Change History ({loan.rateHistory.length})
              </span>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {loan.rateHistory.map((rh) => (
                  <div
                    key={rh.id}
                    className="p-2.5 bg-[#fdfbf8] rounded-xl border border-[#ebe4d8] flex items-center justify-between text-[11px]"
                  >
                    <div>
                      <span className="font-bold text-[#111115]">
                        {rh.oldRate}% → {rh.newRate}% / {rh.frequency}
                      </span>
                      <span className="text-[#6b655e] block text-[10px]">{rh.reason}</span>
                    </div>
                    <span className="text-[#6b655e] font-medium">{formatDateDisplay(rh.effectiveDate)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-[#ebe4d8] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-xs font-bold text-[#6b655e] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full text-xs font-bold text-white bg-[#111115] hover:bg-black transition-all shadow-xs active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#c5e8d1]" />
              <span>Apply Revised Rate</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
