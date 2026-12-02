import React, { useState, useMemo } from 'react';
import { X, CheckCircle2, CreditCard } from 'lucide-react';
import { loadRequirements, saveRequirements } from '../../data/initialRequirements';
import { CustomerRequirement, PaymentMode, PaymentType } from '../../types/requirements';
import { formatRupee } from '../../utils/formatters';
import { CustomSelect } from '../Common/CustomSelect';

interface BatchPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BatchPaymentModal: React.FC<BatchPaymentModalProps> = ({ isOpen, onClose }) => {
  const [requirements, setRequirements] = useState<CustomerRequirement[]>(() => loadRequirements());
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('GPay');
  const [paymentType, setPaymentType] = useState<PaymentType>('Full');

  const unpaidRequirements = useMemo(
    () => requirements.filter((r) => !r.paymentType || r.paymentType !== 'Full'),
    [requirements]
  );

  if (!isOpen) return null;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSettle = () => {
    if (selectedIds.length === 0) return;
    const today = new Date().toISOString().slice(0, 10);
    const updated = requirements.map((r) => {
      if (!selectedIds.includes(r.id)) return r;
      const totalMax = r.items.reduce((sum, i) => sum + (i.maxBudget || 0), 0);
      return {
        ...r,
        paymentType,
        paymentMode,
        paidAmount: paymentType === 'Full' ? totalMax : r.paidAmount || Math.round(totalMax * 0.5),
        paymentDate: today,
      };
    });
    saveRequirements(updated);
    setRequirements(updated);
    setSelectedIds([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-xl rounded-[26px] border border-[#ebe4d8] shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#ebe4d8]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#e9f7ee] border border-[#c5e8d1] text-[#165e3b] flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#262422]">Batch Payment Settlement</h3>
              <p className="text-[11px] text-[#78716c]">
                Select unpaid customer requirements to settle at once
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#78716c] uppercase">Payment Mode</label>
            <CustomSelect
              value={paymentMode}
              onChange={(val) => setPaymentMode(val as PaymentMode)}
              header="Payment Mode"
              options={[
                { value: 'GPay', label: 'GPay' },
                { value: 'Cash', label: 'Cash' },
                { value: 'NEFT', label: 'NEFT' },
              ]}
              className="w-full"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#78716c] uppercase">Settlement Type</label>
            <CustomSelect
              value={paymentType}
              onChange={(val) => setPaymentType(val as PaymentType)}
              header="Settlement Type"
              options={[
                { value: 'Full', label: 'Full Payment' },
                { value: 'Advance', label: 'Advance Paid' },
              ]}
              className="w-full"
            />
          </div>
        </div>

        <div className="max-h-64 overflow-y-auto space-y-2 border border-[#ebe4d8] rounded-[20px] p-3 bg-[#fdfbf8]">
          {unpaidRequirements.length === 0 ? (
            <p className="text-xs text-center text-[#6b655e] py-6">
              All customer requirements are fully paid.
            </p>
          ) : (
            unpaidRequirements.map((r) => {
              const isSelected = selectedIds.includes(r.id);
              const totalMax = r.items.reduce((sum, i) => sum + (i.maxBudget || 0), 0);
              return (
                <label
                  key={r.id}
                  className={`flex items-center justify-between p-2.5 rounded-[16px] border cursor-pointer text-xs transition-colors ${
                    isSelected
                      ? 'bg-[#e9f7ee] border-[#c5e8d1]'
                      : 'bg-white border-[#ebe4d8] hover:bg-[#faf7f2]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(r.id)}
                      className="accent-emerald-600"
                    />
                    <div>
                      <div className="font-bold text-[#262422]">
                        {r.customerName}{' '}
                        <span className="text-[10px] font-mono text-[#78716c]">({r.id})</span>
                      </div>
                      <div className="text-[10px] text-[#78716c]">
                        {r.items.map((i) => i.productName).join(', ')}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-[#262422]">{formatRupee(totalMax)}</div>
                    <div className="text-[10px] text-amber-700 font-semibold">
                      {r.paymentType || 'Unpaid'}
                    </div>
                  </div>
                </label>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs font-bold text-[#57534e]">
            {selectedIds.length} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] text-xs font-bold text-[#6b655e] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleSettle}
              className="px-5 py-2 rounded-full bg-[#111115] hover:bg-black disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Settle Selected</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
