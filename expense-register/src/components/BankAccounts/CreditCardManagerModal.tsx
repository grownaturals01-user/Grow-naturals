import React, { useState } from 'react';
import {
  CreditCard as CreditCardIcon,
  Plus,
  Trash2,
  Calendar,
  ShieldCheck,
  Check,
  ArrowRight,
  TrendingDown,
  Building2,
  Coins,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { RightDrawerModal } from '../Common/RightDrawerModal';
import { CreditCard } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';
import { CustomDropdown } from '../Common/CustomDropdown';

export const CreditCardManagerModal: React.FC = () => {
  const {
    isCreditCardModalOpen,
    setIsCreditCardModalOpen,
    creditCards,
    accounts,
    addCreditCard,
    deleteCreditCard,
    payCreditCardBill,
    totalCreditCardDebt,
  } = useFinance();

  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedCardForPay, setSelectedCardForPay] = useState<CreditCard | null>(null);

  // New Card Form
  const [name, setName] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [lastFourDigits, setLastFourDigits] = useState('');
  const [creditLimit, setCreditLimit] = useState('150000');
  const [billingCycleDay, setBillingCycleDay] = useState('15');
  const [paymentDueDateDay, setPaymentDueDateDay] = useState('5');
  const [minAmountDue, setMinAmountDue] = useState('1500');

  // Pay Bill Form
  const [payAmount, setPayAmount] = useState('');
  const [payBankAccountId, setPayBankAccountId] = useState(accounts[0]?.id || '');

  if (!isCreditCardModalOpen) return null;

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addCreditCard({
      name: name.trim(),
      bankName: bankName.trim(),
      lastFourDigits: lastFourDigits.slice(-4) || '8842',
      creditLimit: parseFloat(creditLimit) || 100000,
      statementDateDay: parseInt(billingCycleDay) || 15,
      paymentDueDateDay: parseInt(paymentDueDateDay) || 5,
      lastBilledAmount: 0,
      minAmountDue: parseFloat(minAmountDue) || 1000,
      status: 'active',
      linkedBankAccountId: accounts[0]?.id,
      color: '#163152',
    });

    setName('');
    setLastFourDigits('');
    setShowAddForm(false);
  };

  const handleExecutePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCardForPay) return;
    const amt = parseFloat(payAmount) || selectedCardForPay.currentOutstanding;
    if (amt <= 0) return;

    payCreditCardBill(selectedCardForPay.id, payBankAccountId, amt);
    setSelectedCardForPay(null);
    setPayAmount('');
  };

  const sidebarContent = (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 text-xs">
        <span className="text-[10px] font-bold text-[#6b655e] uppercase block">
          Total Credit Card Outstanding
        </span>
        <div className="text-xl font-black text-rose-600">
          {formatRupee(totalCreditCardDebt)}
        </div>
        <p className="text-[11px] text-[#6b655e]">
          Across {creditCards.length} active credit cards
        </p>
      </div>

      <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#111115]">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Double-Counting Prevention</span>
        </div>
        <p className="text-[11px] text-[#6b655e] leading-relaxed">
          Purchases on credit cards are expensed when charged. Paying the bill transfers funds from your bank to the credit card issuer to reduce debt without logging a second expense.
        </p>
      </div>
    </div>
  );

  return (
    <RightDrawerModal
      isOpen={isCreditCardModalOpen}
      onClose={() => setIsCreditCardModalOpen(false)}
      title="Credit Card Manager"
      subtitle="Track limits, billing cycles, unbilled balances, and pay bills"
      icon={<CreditCardIcon className="w-4 h-4 text-[#1e4976]" />}
      sidebar={sidebarContent}
      defaultWidth="wide"
    >
      <div className="space-y-5">
        {/* Header Action */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#111115]">Your Credit Cards</span>
          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-3.5 py-1.5 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAddForm ? 'Cancel' : '+ Add Card'}</span>
          </button>
        </div>

        {/* Add Card Form */}
        {showAddForm && (
          <form
            onSubmit={handleCreateCard}
            className="p-4 bg-[#fdfbf8] border border-[#ebe4d8] rounded-[22px] space-y-3"
          >
            <div className="font-bold text-xs text-[#111115]">Add New Credit Card</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Card Name (e.g. HDFC Regalia)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3 py-2 bg-white border border-[#ece5db] rounded-xl text-xs font-bold"
              />
              <input
                type="text"
                required
                placeholder="Bank Name (e.g. HDFC Bank)"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="px-3 py-2 bg-white border border-[#ece5db] rounded-xl text-xs font-bold"
              />
              <input
                type="text"
                maxLength={4}
                placeholder="Last 4 Digits (e.g. 4821)"
                value={lastFourDigits}
                onChange={(e) => setLastFourDigits(e.target.value)}
                className="px-3 py-2 bg-white border border-[#ece5db] rounded-xl text-xs font-bold font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-bold text-[#78716c]">Credit Limit (₹)</label>
                <input
                  type="number"
                  required
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-[#ece5db] rounded-xl text-xs font-black"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[#78716c]">Due Day of Month</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={paymentDueDateDay}
                  onChange={(e) => setPaymentDueDateDay(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-[#ece5db] rounded-xl text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-[#78716c]">Min Due (₹)</label>
                <input
                  type="number"
                  value={minAmountDue}
                  onChange={(e) => setMinAmountDue(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-[#ece5db] rounded-xl text-xs font-bold"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="px-5 py-2 bg-[#111115] hover:bg-black text-white text-xs font-bold rounded-full shadow-2xs transition-colors"
              >
                Save Credit Card
              </button>
            </div>
          </form>
        )}

        {/* Pay Bill Drawer Modal Inline */}
        {selectedCardForPay && (
          <form
            onSubmit={handleExecutePayment}
            className="p-4 bg-[#e9f7ee] border border-[#c5e8d1] rounded-[22px] space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="font-black text-xs text-emerald-950">
                Pay Bill for {selectedCardForPay.name} (•••• {selectedCardForPay.lastFourDigits})
              </div>
              <button
                type="button"
                onClick={() => setSelectedCardForPay(null)}
                className="text-xs text-emerald-800 font-bold"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-emerald-900 uppercase mb-1">
                  Pay From Bank Account
                </label>
                <CustomDropdown
                  value={payBankAccountId}
                  onChange={(val) => setPayBankAccountId(val)}
                  options={accounts
                    .filter((a) => a.accountType !== 'cash')
                    .map((acc) => ({
                      value: acc.id,
                      label: acc.name,
                      description: `Bal: ${formatRupee(acc.currentBalance)}`,
                      badge: acc.accountType
                    }))}
                  placeholder="Select bank account..."
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-emerald-900 uppercase mb-1">
                  Payment Amount (₹)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder={selectedCardForPay.currentOutstanding.toString()}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full p-2 bg-white border border-emerald-300 rounded-xl font-black text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPayAmount(selectedCardForPay.currentOutstanding.toString())}
                  className="px-2.5 py-1 bg-white border border-emerald-200 text-emerald-900 rounded-lg text-[11px] font-bold"
                >
                  Full Due: {formatRupee(selectedCardForPay.currentOutstanding)}
                </button>
                <button
                  type="button"
                  onClick={() => setPayAmount(selectedCardForPay.minAmountDue.toString())}
                  className="px-2.5 py-1 bg-white border border-emerald-200 text-emerald-900 rounded-lg text-[11px] font-bold"
                >
                  Min Due: {formatRupee(selectedCardForPay.minAmountDue)}
                </button>
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-[#111115] hover:bg-black text-white font-bold text-xs rounded-full shadow-2xs transition-colors"
              >
                Confirm Payment
              </button>
            </div>
          </form>
        )}

        {/* Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {creditCards.map((card) => {
            const utilization =
              card.creditLimit > 0
                ? ((card.currentOutstanding / card.creditLimit) * 100).toFixed(0)
                : '0';

            return (
              <div
                key={card.id}
                className="p-5 rounded-[22px] border border-[#ebe4d8] bg-[#fdfbf8] hover:bg-white transition-all space-y-4 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-[#eef5fc] border border-[#cde0f5] text-[#1e4976] flex items-center justify-center font-bold">
                      <CreditCardIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-[#111115]">{card.name}</h4>
                      <span className="text-[11px] text-[#6b655e] font-mono">
                        •••• {card.lastFourDigits} • {card.bankName}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteCreditCard(card.id)}
                    className="w-7 h-7 rounded-full border border-[#f5ced6] bg-[#fdecef] hover:bg-[#fbd8df] text-[#7a2434] flex items-center justify-center transition-colors"
                    title="Delete card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Outstanding & Available */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-white rounded-xl border border-[#ebe4d8]">
                    <span className="text-[10px] text-[#6b655e] uppercase font-bold block">
                      Current Due
                    </span>
                    <span className="text-base font-black text-rose-600 mt-0.5 block">
                      {formatRupee(card.currentOutstanding)}
                    </span>
                  </div>

                  <div className="p-2.5 bg-white rounded-xl border border-[#ebe4d8]">
                    <span className="text-[10px] text-[#6b655e] uppercase font-bold block">
                      Available Limit
                    </span>
                    <span className="text-base font-black text-[#165e3b] mt-0.5 block">
                      {formatRupee(card.availableLimit)}
                    </span>
                  </div>
                </div>

                {/* Utilization Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#6b655e]">
                    <span>Credit Limit: {formatRupee(card.creditLimit)}</span>
                    <span className="font-bold">{utilization}% Used</span>
                  </div>
                  <div className="w-full h-2 bg-[#ebe4d8] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        parseFloat(utilization) > 70
                          ? 'bg-rose-500'
                          : parseFloat(utilization) > 30
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, parseFloat(utilization))}%` }}
                    />
                  </div>
                </div>

                {/* Billing Info & Action Button */}
                <div className="flex items-center justify-between pt-1 border-t border-[#ebe4d8]/60 text-xs">
                  <span className="text-[11px] text-[#6b655e]">
                    Due on <strong>{card.paymentDueDateDay}th</strong> of month
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedCardForPay(card)}
                    className="px-4 py-1.5 bg-[#111115] hover:bg-black text-white font-bold rounded-full shadow-2xs transition-all"
                  >
                    Pay Bill
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </RightDrawerModal>
  );
};
