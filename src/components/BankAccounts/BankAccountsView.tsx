import React, { useState } from 'react';
import {
  Landmark,
  Plus,
  ArrowRightLeft,
  Wallet,
  CreditCard,
  Building2,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  Check,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import {
  PASTEL_KPI_THEMES,
  PASTEL_TONE_SEQUENCE,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
} from '../../utils/cardTheme';

export const BankAccountsView: React.FC = () => {
  const {
    accounts,
    creditCards,
    transactions,
    totalBankBalance,
    cashInHand,
    totalCreditCardDebt,
    setIsAddAccountModalOpen,
    setIsTransferModalOpen,
    setIsCreditCardModalOpen,
    selectedAccountIdForView,
    setSelectedAccountIdForView,
  } = useFinance();

  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    selectedAccountIdForView || accounts[0]?.id || ''
  );

  React.useEffect(() => {
    if (selectedAccountIdForView) {
      setSelectedAccountId(selectedAccountIdForView);
      setSelectedAccountIdForView(null);
    }
  }, [selectedAccountIdForView, setSelectedAccountIdForView]);

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0];

  const accountTransactions = transactions.filter(
    (tx) => tx.accountId === selectedAccount?.id || tx.toAccountId === selectedAccount?.id
  );

  const totalCredits = accountTransactions
    .filter((tx) => tx.type === 'income' || (tx.type === 'transfer' && tx.toAccountId === selectedAccount?.id))
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalDebits = accountTransactions
    .filter(
      (tx) =>
        tx.type === 'expense' ||
        tx.type === 'loan_payment' ||
        (tx.type === 'transfer' && tx.accountId === selectedAccount?.id)
    )
    .reduce((sum, tx) => sum + tx.amount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-[#262422]">
            Bank &amp; Cash Accounts
          </h1>
          <p className="text-xs text-[#78716c] mt-0.5">
            Consolidated balances across savings, liquid current accounts and cash drawers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsCreditCardModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#482a82] bg-[#f2edfc] hover:bg-[#eae2fa] border border-[#ddd3f5] rounded-full transition-colors"
            title="Manage Credit Cards"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Credit Cards ({creditCards.length})</span>
          </button>
          <button
            onClick={() => setIsTransferModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#1d4870] bg-[#eef5fc] hover:bg-[#e3effa] border border-[#d0e2f4] rounded-full transition-colors"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Transfer Funds
          </button>
          <button
            onClick={() => setIsAddAccountModalOpen(true)}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
          >
            <Plus className="w-4 h-4" />
            <span>Add Bank Account</span>
          </button>
        </div>
      </div>

      {/* Account Cards Strip */}
      <div className={KPI_STRIP_WRAPPER}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {accounts.map((acc, index) => {
            const theme = PASTEL_KPI_THEMES[PASTEL_TONE_SEQUENCE[index % PASTEL_TONE_SEQUENCE.length]];
            const isSelected = acc.id === selectedAccountId;

            return (
              <div
                key={acc.id}
                onClick={() => setSelectedAccountId(acc.id)}
                className={`cursor-pointer p-4 rounded-[20px] transition-all flex flex-col justify-between gap-2.5 group ${
                  theme.card
                } ${isSelected ? 'ring-2 ring-[#111115]' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-full ${theme.iconCircle} flex items-center justify-center shrink-0`}>
                      {acc.accountType === 'cash' ? (
                        <Wallet className="w-4 h-4" />
                      ) : (
                        <Landmark className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className={`text-xs font-bold truncate ${theme.title}`}>{acc.name}</h3>
                      <span className={`text-[10px] font-semibold uppercase block ${theme.sub}`}>
                        {acc.accountType}
                      </span>
                    </div>
                  </div>

                  <ArrowUpRight className={`w-3.5 h-3.5 shrink-0 ${theme.arrow} group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform`} />
                </div>

                <div>
                  <div className={`text-2xl font-black tracking-tight tabular-nums ${theme.value}`}>
                    {formatRupee(acc.currentBalance)}
                  </div>
                  <div className={`text-[11px] font-medium truncate mt-0.5 ${theme.sub}`}>
                    {acc.bankName} · {acc.accountNumberMasked}
                  </div>
                </div>

                <div className={`pt-2 border-t ${theme.divider} flex justify-between items-center text-[10px] font-semibold ${theme.sub}`}>
                  <span>Opening: {formatRupee(acc.openingBalance)}</span>
                  <span className="font-bold">Ledger →</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Account Statement / Ledger History Section */}
      {selectedAccount && (
        <div className={SECTION_CARD}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#ebe4d8]">
            <div className="flex items-center gap-3">
              <div className={HEADER_ICON_BOX}>
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                    {selectedAccount.name} Statement
                  </h2>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be] uppercase">
                    {selectedAccount.accountType}
                  </span>
                </div>
                <p className="text-xs text-[#6b655e]">
                  Holder: {selectedAccount.accountHolder} · Opening: {formatDateDisplay(selectedAccount.openingDate, true)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <div className="px-3 py-1.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] tabular-nums">
                Credits: +{formatRupee(totalCredits)}
              </div>
              <div className="px-3 py-1.5 rounded-full bg-[#fdecef] border border-[#f6cad3] text-[#9b2c43] tabular-nums">
                Debits: -{formatRupee(totalDebits)}
              </div>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="overflow-x-auto rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8]">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-[#faf7f2] text-[11px] font-bold text-[#6b655e] uppercase tracking-wider border-b border-[#ebe4d8]">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Transaction Details</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3 text-right">Debit (Out)</th>
                  <th className="px-5 py-3 text-right">Credit (In)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebe4d8]/70 font-medium bg-white">
                {accountTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-[#8a837b]">
                      No transactions recorded for this account.
                    </td>
                  </tr>
                ) : (
                  accountTransactions.map((tx) => {
                    const isDebit =
                      tx.type === 'expense' ||
                      tx.type === 'loan_payment' ||
                      (tx.type === 'transfer' && tx.accountId === selectedAccount.id);

                    const isCredit =
                      tx.type === 'income' ||
                      (tx.type === 'transfer' && tx.toAccountId === selectedAccount.id);

                    return (
                      <tr key={tx.id} className="hover:bg-[#fdfbf8] transition-colors">
                        <td className="px-5 py-3 text-[#6b655e]">
                          {formatDateDisplay(tx.date, true)}
                        </td>
                        <td className="px-5 py-3 font-bold text-[#1e1e24]">
                          <div>{tx.description}</div>
                          {tx.referenceNumber && (
                            <span className="text-[10px] text-[#8a837b] font-mono">
                              Ref: {tx.referenceNumber}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-[#4b4640]">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[10px] font-semibold">
                            {tx.category} {tx.subcategory ? `· ${tx.subcategory}` : ''}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                              tx.type === 'income'
                                ? 'bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]'
                                : tx.type === 'expense'
                                ? 'bg-[#fdecef] text-[#881d38] border-[#f6cad3]'
                                : tx.type === 'transfer'
                                ? 'bg-[#eef5fc] text-[#1d4870] border-[#d0e2f4]'
                                : 'bg-[#f2edfc] text-[#482a82] border-[#ddd3f5]'
                            }`}
                          >
                            {tx.type.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-black text-[#9b2c43] tabular-nums">
                          {isDebit ? formatRupee(tx.amount) : '—'}
                        </td>
                        <td className="px-5 py-3 text-right font-black text-[#1d5235] tabular-nums">
                          {isCredit ? formatRupee(tx.amount) : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
