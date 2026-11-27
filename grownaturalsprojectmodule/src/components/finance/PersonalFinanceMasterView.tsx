import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useFeedback } from '../../context/FeedbackContext';
import { BankCashAccountsView } from './BankCashAccountsView';
import { TransactionsLedgerView } from './TransactionsLedgerView';
import { LoanManagementView } from './LoanManagementView';
import { RecurringPaymentsView } from './RecurringPaymentsView';
import { FinanceReportsView } from './FinanceReportsView';
import { FinanceSubView, TransactionType } from '../../types/finance';
import {
  Receipt,
  Building2,
  Coins,
  CalendarClock,
  BarChart3,
  Sparkles,
  Trash2
} from 'lucide-react';
import { DELETE_PILL_BUTTON_BASE } from '../common/ActionIconButtons';

export const PersonalFinanceMasterView: React.FC = () => {
  const {
    activeFinanceSubView,
    setActiveFinanceSubView,
    loadSamplePortfolio,
    clearAllFinanceData,
  } = useFinance();
  const { confirmAction, showToast } = useFeedback();

  const [modalPresetType] = useState<TransactionType | undefined>(undefined);

  const navItems: { id: FinanceSubView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'transactions', label: 'Transactions', icon: Receipt },
    { id: 'bank-accounts', label: 'Bank & Cash Accounts', icon: Building2 },
    { id: 'loans', label: 'Loan Management', icon: Coins },
    { id: 'recurring', label: 'Recurring Payments', icon: CalendarClock },
    { id: 'reports', label: 'Financial Reports', icon: BarChart3 },
  ];

  return (
    <div className="space-y-6">
      {/* Top Category Sub-Navigation Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-2.5 sm:px-4 sm:py-3 rounded-[24px] border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <nav className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 no-scrollbar bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF]">
          {navItems.map(item => {
            const isActive = activeFinanceSubView === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveFinanceSubView(item.id)}
                className={`relative px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-black text-white shadow-2xs font-bold'
                    : 'text-[#5C6661] hover:text-[#1E2522] hover:bg-white/70'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isActive ? 'text-[#A7E3BF]' : 'text-[#6B726E]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Portfolio Reset / Sample Data Actions */}
        <div className="flex items-center gap-2 px-1 shrink-0 self-end md:self-auto">
          <button
            type="button"
            onClick={loadSamplePortfolio}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-700 bg-neutral-100/90 hover:bg-neutral-200 rounded-xl transition-colors"
            title="Load sample portfolio matching spec: SBI, HDFC, Gold Loans, Innova Car EMI"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span className="hidden sm:inline">Sample Portfolio</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              const ok = await confirmAction({
                title: 'Reset All Finance Data?',
                message: 'Reset all finance data to empty? You can re-add accounts or load sample data anytime.',
                confirmLabel: 'Clear Finance Data',
                tone: 'danger',
              });
              if (ok) {
                clearAllFinanceData();
                showToast('Finance data cleared.', 'info');
              }
            }}
            className={`px-3 py-1.5 text-xs ${DELETE_PILL_BUTTON_BASE}`}
            title="Clear all finance entries to start empty"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </div>

      {/* Render Current Sub-View */}
      {(activeFinanceSubView === 'transactions' || activeFinanceSubView === 'dashboard') && (
        <TransactionsLedgerView initialType={modalPresetType} />
      )}

      {activeFinanceSubView === 'bank-accounts' && <BankCashAccountsView />}

      {activeFinanceSubView === 'loans' && <LoanManagementView />}

      {activeFinanceSubView === 'recurring' && <RecurringPaymentsView />}

      {activeFinanceSubView === 'reports' && <FinanceReportsView />}
    </div>
  );
};
