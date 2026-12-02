import React from 'react';
import { X, Download, ShieldCheck, FileText, Calendar, Building2, Tag } from 'lucide-react';
import { Transaction } from '../../types/finance';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';

interface ReceiptViewerModalProps {
  transaction: Transaction | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ReceiptViewerModal: React.FC<ReceiptViewerModalProps> = ({
  transaction,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !transaction) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl rounded-[26px] border border-[#ebe4d8] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#ebe4d8] bg-[#fdfbf8]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] flex items-center justify-center font-bold">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm text-[#111115]">Attached Bill & Receipt Proof</h3>
              <span className="text-[10px] text-[#6b655e]">
                {transaction.receiptFileName || 'Digital Transaction Document'}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#faf7f2] text-[#6b655e] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Transaction Metadata Card */}
          <div className="p-4 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-[10px] text-[#78716c] font-bold uppercase block">Amount</span>
              <span className="text-base font-black text-[#262422]">
                {formatRupee(transaction.amount)}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#78716c] font-bold uppercase block">Category</span>
              <span className="font-bold text-[#262422]">{transaction.category}</span>
            </div>
            <div>
              <span className="text-[10px] text-[#78716c] font-bold uppercase block">Date</span>
              <span className="font-bold text-[#262422]">{formatDateDisplay(transaction.date)}</span>
            </div>
            <div className="col-span-2">
              <span className="text-[10px] text-[#78716c] font-bold uppercase block">Description</span>
              <span className="text-xs text-[#262422] font-semibold">{transaction.description}</span>
            </div>
            {transaction.referenceNumber && (
              <div>
                <span className="text-[10px] text-[#78716c] font-bold uppercase block">Reference</span>
                <span className="font-mono text-xs font-bold text-[#262422]">
                  {transaction.referenceNumber}
                </span>
              </div>
            )}
          </div>

          {/* Receipt Image Display */}
          <div className="bg-[#fdfbf8] p-3 rounded-[20px] border border-[#ebe4d8] flex items-center justify-center overflow-hidden min-h-[250px]">
            {transaction.receiptUrl ? (
              <img
                src={transaction.receiptUrl}
                alt="Receipt proof"
                className="max-h-[380px] w-auto object-contain rounded-xl shadow-xs"
              />
            ) : (
              <div className="text-center py-10 text-xs text-[#6b655e]">
                No preview image available for this receipt.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#fdfbf8] border-t border-[#ebe4d8] flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-[#165e3b] font-bold text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Authenticated Ledger Proof</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#111115] hover:bg-black text-white font-bold rounded-full transition-all shadow-2xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
