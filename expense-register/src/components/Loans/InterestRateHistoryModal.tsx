import React, { useState } from 'react';
import {
  X,
  TrendingDown,
  TrendingUp,
  Clock,
  Plus,
  Percent,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Loan, InterestRateHistoryEntry } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';

interface Props {
  loan: Loan;
  isOpen: boolean;
  onClose: () => void;
}

export const InterestRateHistoryModal: React.FC<Props> = ({ loan, isOpen, onClose }) => {
  const { addInterestRateHistory } = useFinance();

  const [showAddForm, setShowAddForm] = useState(false);
  const [newRate, setNewRate] = useState<string>(loan.interestRate.toString());
  const [effectiveDate, setEffectiveDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [rateType, setRateType] = useState<'regular' | 'revised' | 'overdue'>('revised');
  const [reason, setReason] = useState<string>('');

  if (!isOpen) return null;

  const history = loan.interestHistory || [];

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rateNum = parseFloat(newRate);
    if (!rateNum || !effectiveDate) return;

    addInterestRateHistory(loan.id, {
      date: effectiveDate,
      rate: rateNum,
      type: rateType,
      reason: reason.trim() || `Revised interest rate updated to ${rateNum}% p.a.`,
    });

    setShowAddForm(false);
    setReason('');
  };

  // Interest breakdown calculation simulation across history periods
  // Formula: (Principal * Rate / 100) * (Days / 365)
  const calculateDailyInterest = (rate: number, principal: number) => {
    return (principal * (rate / 100)) / 365;
  };

  const dailyInt = calculateDailyInterest(loan.interestRate, loan.outstandingPrincipal);
  const monthlyInt = dailyInt * 30;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#fdfbf8] border-b border-[#ebe4d8] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0">
              <Percent className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h2 className="text-sm sm:text-base font-bold text-[#1e1e24]">
                  Interest Rate History &amp; Calculations
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b]">
                  Active: {loan.interestRate}% p.a.
                </span>
              </div>
              <p className="text-xs text-[#6b655e] truncate">
                {loan.bankName} · {loan.loanName} ({loan.loanAccountNumber})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-[#6b655e] hover:text-[#1e1e24] rounded-full hover:bg-[#f2ece2] shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
          {/* Current Rate & Daily Breakdown Card */}
          <div className="p-4 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-[#1e1e24]">
                Active Daily Simple Interest Accrual
              </span>
              <span className="text-[11px] text-[#6b655e]">Actual/365 Basis</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 bg-white rounded-2xl border border-[#ebe4d8]">
                <span className="text-[10px] text-[#6b655e] block">Current Balance</span>
                <span className="font-black tabular-nums text-[#1e1e24] text-sm">
                  {formatRupee(loan.outstandingPrincipal)}
                </span>
              </div>
              <div className="p-3 bg-white rounded-2xl border border-[#ebe4d8]">
                <span className="text-[10px] text-[#6b655e] block">Daily Accrual</span>
                <span className="font-black tabular-nums text-[#6b5122] text-sm">
                  ₹{dailyInt.toFixed(2)}/day
                </span>
              </div>
              <div className="p-3 bg-[#fbf3e1] rounded-2xl border border-[#f0e0be]">
                <span className="text-[10px] text-[#7c6131] block">Monthly (30 Days)</span>
                <span className="font-black tabular-nums text-[#5e481b] text-sm">
                  {formatRupee(Math.round(monthlyInt))}
                </span>
              </div>
            </div>
          </div>

          {/* Record Rate Revision Button / Form */}
          {!showAddForm ? (
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#1e1e24]">
                Historical Rate Timeline ({history.length} records)
              </h3>
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-[#111115] text-white hover:bg-black rounded-full text-xs font-bold transition-colors shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Rate Change</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleAddSubmit}
              className="p-4 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-[#1e1e24]">
                  Record Interest Rate Change
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-xs text-[#6b655e] hover:text-[#1e1e24]"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                    New Rate (% p.a.) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newRate}
                    onChange={(e) => setNewRate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-bold tabular-nums text-[#1e1e24]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                    Effective Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-bold text-[#1e1e24]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                    Rate Type *
                  </label>
                  <select
                    value={rateType}
                    onChange={(e) => setRateType(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-bold text-[#1e1e24]"
                  >
                    <option value="revised">Revised Standard Rate</option>
                    <option value="overdue">Overdue Penalty Rate</option>
                    <option value="regular">Regular Rate</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                  Reason for Revision
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. RBI repo rate hike or tenure completion"
                  className="w-full px-3 py-1.5 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-medium text-[#1e1e24]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#ebe4d8]">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-1.5 bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full text-xs font-bold text-[#6b655e] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold shadow-2xs transition-colors"
                >
                  Save Rate Revision
                </button>
              </div>
            </form>
          )}

          {/* Timeline List */}
          <div className="space-y-2.5">
            {history.length === 0 ? (
              <div className="p-6 text-center bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-1">
                <Clock className="w-6 h-6 text-[#c9bfb0] mx-auto" />
                <p className="text-xs font-bold text-[#1e1e24]">Original Sanction Rate Active</p>
                <p className="text-[11px] text-[#6b655e]">
                  Active interest rate is {loan.interestRate}% p.a. since disbursement date.
                </p>
              </div>
            ) : (
              history.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-3.5 bg-[#fdfbf8] hover:bg-white rounded-[20px] border border-[#ebe4d8] flex items-center justify-between transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-black tabular-nums text-sm text-[#1e1e24]">{item.rate}% p.a.</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          item.type === 'overdue'
                            ? 'bg-[#fdecef] text-[#881d38] border-[#f6cad3]'
                            : 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]'
                        }`}
                      >
                        {item.type === 'overdue' ? 'Overdue Rate' : 'Standard Rate'}
                      </span>
                    </div>
                    <p className="text-xs text-[#6b655e]">{item.reason}</p>
                  </div>

                  <div className="text-right text-xs">
                    <span className="text-[10px] text-[#6b655e] block">Effective Date</span>
                    <strong className="text-[#1e1e24]">{item.date}</strong>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
