import React, { useState } from 'react';
import {
  AlertTriangle,
  Flame,
  Shield,
  CheckCircle2,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Sparkles,
} from 'lucide-react';
import { Loan, LoanPriority } from '../../types/finance';
import { useFinance } from '../../context/FinanceContext';

interface LoanPriorityBadgeProps {
  loan: Loan;
  showSelector?: boolean;
}

export const LoanPriorityBadge: React.FC<LoanPriorityBadgeProps> = ({
  loan,
  showSelector = true,
}) => {
  const { updateLoanPriority } = useFinance();
  const [isOpen, setIsOpen] = useState(false);

  const priority: LoanPriority = loan.priority || 'medium';
  const rank = loan.priorityRank || (priority === 'critical' ? 1 : priority === 'high' ? 2 : priority === 'medium' ? 3 : 4);

  const config = {
    critical: {
      label: `Priority ${rank} • Critical`,
      bg: 'bg-[#fdecef] text-[#881d38] border-[#f6cad3]',
      hover: 'hover:bg-[#fbe0e5]',
      icon: AlertTriangle,
      desc: 'Collateral risk / Immediate payoff urgency',
    },
    high: {
      label: `Priority ${rank} • High`,
      bg: 'bg-[#fbf3e1] text-[#5e481b] border-[#f0e0be]',
      hover: 'hover:bg-[#f9edd3]',
      icon: Flame,
      desc: 'High interest rate / Avalanche payoff target',
    },
    medium: {
      label: `Priority ${rank} • Medium`,
      bg: 'bg-[#eef5fc] text-[#1d4870] border-[#d0e2f4]',
      hover: 'hover:bg-[#e3effa]',
      icon: Shield,
      desc: 'Secured amortization / Regular schedule',
    },
    low: {
      label: `Priority ${rank} • Low`,
      bg: 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]',
      hover: 'hover:bg-[#ddf3e5]',
      icon: CheckCircle2,
      desc: 'Lowest interest liability / Low urgency',
    },
  }[priority];

  const Icon = config.icon;

  const handleSelectPriority = (newPriority: LoanPriority, newRank: number, reason?: string) => {
    updateLoanPriority(loan.id, newPriority, newRank, reason);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => showSelector && setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold transition-all border ${
          config.bg
        } ${showSelector ? 'cursor-pointer hover:opacity-90' : 'cursor-default'}`}
        title="Click to align or change repayment priority"
      >
        <Icon className="w-3 h-3 shrink-0" />
        <span>{config.label}</span>
        {showSelector && <ChevronDown className="w-3 h-3 opacity-60 ml-0.5" />}
      </button>

      {/* Priority Dropdown Alignment Menu */}
      {isOpen && showSelector && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[1px]"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-72 max-w-[calc(100vw-2rem)] bg-white border border-[#ebe4d8] rounded-[20px] shadow-xl z-50 p-1.5 space-y-1 text-xs animate-in fade-in zoom-in-95 duration-150">
            <div className="px-3 py-2 border-b border-[#ebe4d8]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6b655e] block">
                Align Repayment Priority
              </span>
              <p className="text-[11px] text-[#5e5851] mt-0.5">
                Aligns debt settlement order and avalanche payoff queue.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                handleSelectPriority(
                  'critical',
                  1,
                  'Critical Priority: Pledged gold collateral or urgent due date'
                )
              }
              className={`w-full flex items-start gap-2.5 p-2 rounded-xl text-left transition-colors ${
                priority === 'critical' ? 'bg-[#fdecef] text-[#881d38] border border-[#f6cad3]' : 'hover:bg-[#fdfbf8] text-[#1e1e24]'
              }`}
            >
              <div className="w-6 h-6 rounded-full bg-white border border-[#f6cad3] text-[#9b2c43] flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="font-extrabold text-[11px]">Priority 1 — Critical Urgency</div>
                <div className="text-[10px] opacity-80 leading-tight">
                  Pledged Gold Collateral / Imminent auction risk
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                handleSelectPriority(
                  'high',
                  2,
                  'High Priority: Highest interest borrowing (Avalanche payoff)'
                )
              }
              className={`w-full flex items-start gap-2.5 p-2 rounded-xl text-left transition-colors ${
                priority === 'high' ? 'bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be]' : 'hover:bg-[#fdfbf8] text-[#1e1e24]'
              }`}
            >
              <div className="w-6 h-6 rounded-full bg-white border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0 mt-0.5">
                <Flame className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="font-extrabold text-[11px]">Priority 2 — High (Avalanche)</div>
                <div className="text-[10px] opacity-80 leading-tight">
                  Highest interest APR (11.5%+) / Unsecured liability
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                handleSelectPriority(
                  'medium',
                  3,
                  'Medium Priority: Secured asset loan with steady EMI schedule'
                )
              }
              className={`w-full flex items-start gap-2.5 p-2 rounded-xl text-left transition-colors ${
                priority === 'medium' ? 'bg-[#eef5fc] text-[#1d4870] border border-[#d0e2f4]' : 'hover:bg-[#fdfbf8] text-[#1e1e24]'
              }`}
            >
              <div className="w-6 h-6 rounded-full bg-white border border-[#d0e2f4] text-[#1d4d7a] flex items-center justify-center shrink-0 mt-0.5">
                <Shield className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="font-extrabold text-[11px]">Priority 3 — Medium (Standard)</div>
                <div className="text-[10px] opacity-80 leading-tight">
                  Vehicle EMI (8.75%) / Structured amortized loan
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                handleSelectPriority(
                  'low',
                  4,
                  'Low Priority: Low-cost borrowing or non-collateralized'
                )
              }
              className={`w-full flex items-start gap-2.5 p-2 rounded-xl text-left transition-colors ${
                priority === 'low' ? 'bg-[#e9f7ee] text-[#1d5235] border border-[#c3e6cf]' : 'hover:bg-[#fdfbf8] text-[#1e1e24]'
              }`}
            >
              <div className="w-6 h-6 rounded-full bg-white border border-[#c3e6cf] text-[#1d5235] flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="font-extrabold text-[11px]">Priority 4 — Low Urgency</div>
                <div className="text-[10px] opacity-80 leading-tight">
                  Lowest interest borrowing / Ample tenure
                </div>
              </div>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
