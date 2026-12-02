import React, { useState } from 'react';
import {
  LayoutDashboard,
  Receipt,
  Landmark,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Coins,
  Repeat,
  BellRing,
  BarChart3,
  Settings,
  ChevronDown,
  ChevronRight,
  Car,
  UserCheck,
  Gem,
  Lock,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    loanSubTab,
    setLoanSubTab,
    upcomingPaymentsTotal,
    recurringPayments,
    loans,
    isPrivateVaultUnlocked,
  } = useFinance();

  const [isLoansExpanded, setIsLoansExpanded] = useState(true);

  const pendingRecurringCount = recurringPayments.filter(
    (r) => r.status === 'upcoming' || r.status === 'overdue'
  ).length;

  const activeLoansCount = loans.filter((l) => l.status === 'active').length;

  const navItems = [
    {
      id: 'dashboard',
      label: '1. Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'transactions',
      label: '2. Transactions',
      icon: Receipt,
      badge: null,
    },
    {
      id: 'bank-accounts',
      label: '3. Bank Accounts',
      icon: Landmark,
      badge: null,
    },
    {
      id: 'cash-management',
      label: '4. Cash Management',
      icon: Wallet,
      badge: null,
    },
    {
      id: 'income',
      label: '5. Income',
      icon: ArrowUpRight,
      badge: null,
    },
    {
      id: 'expenses',
      label: '6. Expenses',
      icon: ArrowDownLeft,
      badge: null,
    },
  ];

  const bottomNavItems = [
    {
      id: 'recurring',
      label: '8. Recurring Payments',
      icon: Repeat,
      badge: pendingRecurringCount > 0 ? pendingRecurringCount : null,
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    {
      id: 'reminders',
      label: '9. Reminders',
      icon: BellRing,
      badge: pendingRecurringCount > 0 ? 'Due' : null,
      badgeColor: 'bg-rose-100 text-rose-800',
    },
    {
      id: 'reports',
      label: '10. Reports',
      icon: BarChart3,
      badge: null,
    },
    {
      id: 'private-vault',
      label: '11. Private Vault',
      icon: Lock,
      badge: isPrivateVaultUnlocked ? 'Unlocked' : 'PIN Lock',
      badgeColor: isPrivateVaultUnlocked ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800',
    },
    {
      id: 'settings',
      label: '12. Settings & Backup',
      icon: Settings,
      badge: null,
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 select-none min-h-[calc(100vh-4rem)]">
      {/* Navigation Links */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Core Modules
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* 7. Loans Accordion Section */}
        <div className="pt-2">
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                setActiveTab('loans');
                setIsLoansExpanded(!isLoansExpanded);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === 'loans'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Coins className={`w-4 h-4 ${activeTab === 'loans' ? 'text-white' : 'text-amber-400'}`} />
                <span>7. Loans</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-amber-300 font-bold">
                  {activeLoansCount}
                </span>
                {isLoansExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </div>
            </button>
          </div>

          {/* Loan Submenu */}
          {isLoansExpanded && (
            <div className="ml-5 pl-2 border-l border-slate-800 space-y-1 mt-1">
              <button
                onClick={() => {
                  setActiveTab('loans');
                  setLoanSubTab('all');
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeTab === 'loans' && loanSubTab === 'all'
                    ? 'text-amber-400 font-bold bg-slate-800/80'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>• All Loans Overview</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('loans');
                  setLoanSubTab('gold');
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeTab === 'loans' && loanSubTab === 'gold'
                    ? 'text-amber-400 font-bold bg-slate-800/80'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Gem className="w-3.5 h-3.5 text-amber-400" />
                <span>Gold Loans (Items)</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('loans');
                  setLoanSubTab('car');
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeTab === 'loans' && loanSubTab === 'car'
                    ? 'text-amber-400 font-bold bg-slate-800/80'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Car className="w-3.5 h-3.5 text-blue-400" />
                <span>Car Loans (EMI)</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('loans');
                  setLoanSubTab('personal');
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeTab === 'loans' && loanSubTab === 'personal'
                    ? 'text-amber-400 font-bold bg-slate-800/80'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 text-indigo-400" />
                <span>Personal Loans</span>
              </button>
            </div>
          )}
        </div>

        {/* Remaining Nav Items */}
        <div className="pt-2">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all mb-1 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      item.badgeColor || 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Accounting Safeguard Banner at bottom of sidebar */}
      <div className="p-3 m-3 bg-slate-800/80 border border-slate-700/60 rounded-xl text-[11px] text-slate-400 space-y-1">
        <div className="font-bold text-slate-200 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Double-Entry Ledger
        </div>
        <p className="text-[10px] text-slate-400 leading-relaxed">
          Principal repayments directly reduce loan debt. Only interest & fees are counted as expense.
        </p>
      </div>
    </aside>
  );
};
