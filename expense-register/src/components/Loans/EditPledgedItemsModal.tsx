import React, { useState } from 'react';
import {
  X,
  Gem,
  Plus,
  Trash2,
  Upload,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  ShieldCheck,
  History,
  Scale,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Loan, GoldCollateralItem } from '../../types/finance';
import { formatRupee } from '../../utils/formatters';

interface Props {
  loan: Loan;
  isOpen: boolean;
  onClose: () => void;
}

export const EditPledgedItemsModal: React.FC<Props> = ({ loan, isOpen, onClose }) => {
  const { updatePledgedItems } = useFinance();

  // Weight State
  const [grossWeight, setGrossWeight] = useState<string>(
    (loan.totalGrossWeightGrams ?? 0).toString()
  );
  const [wastage, setWastage] = useState<string>(
    (loan.totalWastageGrams ?? 0).toString()
  );
  const [editNote, setEditNote] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string>(loan.pledgedReceiptUrl || '');
  const [activeTab, setActiveTab] = useState<'items' | 'history'>('items');

  // Items State
  const [items, setItems] = useState<GoldCollateralItem[]>(() => {
    if (loan.goldItems && loan.goldItems.length > 0) {
      return [...loan.goldItems];
    }
    return [
      {
        id: `gold_item_1`,
        itemNumber: 1,
        itemName: 'Gold Ring',
        pieces: 2,
        grossWeightGrams: 16.5,
        wastageGrams: 1.0,
        netWeightGrams: 15.5,
        purity: '22K',
        description: 'Men design plain ring',
        valuation: 106000,
      },
      {
        id: `gold_item_2`,
        itemNumber: 2,
        itemName: 'Ear Rings',
        pieces: 2,
        grossWeightGrams: 14.0,
        wastageGrams: 1.2,
        netWeightGrams: 12.8,
        purity: '22K',
        description: 'Jhumka pair',
        valuation: 87500,
      },
    ];
  });

  if (!isOpen) return null;

  const numGross = parseFloat(grossWeight) || 0;
  const numWastage = parseFloat(wastage) || 0;
  const netWeight = Math.max(0, Number((numGross - numWastage).toFixed(3)));
  const totalPieces = items.reduce((sum, item) => sum + (item.pieces || 1), 0);

  // Add Item
  const handleAddItem = () => {
    const nextNum = items.length + 1;
    const newItem: GoldCollateralItem = {
      id: `gold_item_${Date.now()}`,
      itemNumber: nextNum,
      itemName: 'Gold Chain',
      pieces: 1,
      grossWeightGrams: 12.0,
      wastageGrams: 0.8,
      netWeightGrams: 11.2,
      purity: '22K',
      description: 'Standard hallmark jewellery',
      valuation: 76000,
    };
    setItems((prev) => [...prev, newItem]);
  };

  const handleUpdateItem = (index: number, updated: Partial<GoldCollateralItem>) => {
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const gross = (updated.grossWeightGrams !== undefined ? updated.grossWeightGrams : item.grossWeightGrams) || 0;
        const waste = (updated.wastageGrams !== undefined ? updated.wastageGrams : item.wastageGrams) || 0;
        const net = Math.max(0, Number((gross - waste).toFixed(3)));
        return {
          ...item,
          ...updated,
          netWeightGrams: net,
        };
      })
    );
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setReceiptUrl(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSimulateReceipt = () => {
    const svgReceipt = `<svg xmlns="http://www.w3.org/2000/svg" width="450" height="350" viewBox="0 0 450 350" fill="#ffffff"><rect width="450" height="350" fill="#fcfaf7"/><rect x="15" y="15" width="420" height="320" rx="12" fill="#ffffff" stroke="#ece5db" stroke-width="2"/><text x="35" y="50" font-family="sans-serif" font-size="16" font-weight="bold" fill="#262422">PLEDGE RECEIPT &amp; VAULT APPRAISAL</text><text x="35" y="75" font-family="sans-serif" font-size="11" fill="#78716c">Bank: ${loan.bankName} · Scheme: ${loan.schemeName || 'KGL'} · Acct: ${loan.loanAccountNumber}</text><line x1="35" y1="95" x2="415" y2="95" stroke="#ece5db" stroke-width="1.5"/><text x="35" y="130" font-family="sans-serif" font-size="12" fill="#78716c">Gross Weight:</text><text x="415" y="130" text-anchor="end" font-family="sans-serif" font-size="13" font-weight="bold" fill="#262422">${numGross} g</text><text x="35" y="165" font-family="sans-serif" font-size="12" fill="#78716c">Wastage / Stones:</text><text x="415" y="165" text-anchor="end" font-family="sans-serif" font-size="13" font-weight="bold" fill="#262422">${numWastage} g</text><text x="35" y="200" font-family="sans-serif" font-size="12" fill="#78716c">Net Gold Weight:</text><text x="415" y="200" text-anchor="end" font-family="sans-serif" font-size="15" font-weight="bold" fill="#1e1e24">${netWeight} g</text><text x="35" y="235" font-family="sans-serif" font-size="12" fill="#78716c">Total Pledged Items:</text><text x="415" y="235" text-anchor="end" font-family="sans-serif" font-size="13" font-weight="bold" fill="#262422">${totalPieces} pieces</text><rect x="35" y="260" width="380" height="45" rx="8" fill="#fae4be" fill-opacity="0.3" stroke="#fae4be"/><text x="50" y="288" font-family="sans-serif" font-size="11" font-weight="bold" fill="#3c2a1d">VERIFIED VAULT SEALED · APPRAISED BY AUTHORIZED JEWELLER</text></svg>`;
    setReceiptUrl(`data:image/svg+xml;utf8,${encodeURIComponent(svgReceipt)}`);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePledgedItems(
      loan.id,
      items,
      numGross,
      numWastage,
      editNote || 'Pledged items and weights verified & updated',
      receiptUrl
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#fdfbf8] border-b border-[#ebe4d8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0">
              <Gem className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#1e1e24]">
                  Pledged Gold Inventory &amp; Weights
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#eef5fc] text-[#1d4870] border border-[#d0e2f4]">
                  {loan.schemeName || 'KGL Scheme'}
                </span>
              </div>
              <p className="text-xs text-[#6b655e]">
                {loan.bankName} · Acct: {loan.loanAccountNumber} · Bal: {formatRupee(loan.outstandingPrincipal)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Tabs */}
            <div className="flex p-1 bg-[#faf7f2] border border-[#ebe4d8] rounded-full text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('items')}
                className={`px-3.5 py-1 rounded-full transition-colors ${
                  activeTab === 'items'
                    ? 'bg-[#111115] text-white shadow-2xs'
                    : 'text-[#6b655e] hover:text-[#1e1e24]'
                }`}
              >
                Pledged Items
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3.5 py-1 rounded-full transition-colors flex items-center gap-1 ${
                  activeTab === 'history'
                    ? 'bg-[#111115] text-white shadow-2xs'
                    : 'text-[#6b655e] hover:text-[#1e1e24]'
                }`}
              >
                <History className="w-3 h-3" />
                <span>History ({loan.pledgedHistory?.length || 0})</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center text-[#6b655e] hover:text-[#1e1e24] rounded-full hover:bg-[#f2ece2] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        {activeTab === 'items' ? (
          <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* STEP 1: Total Gross, Wastage and Net Weight Banner */}
            <div className="p-4 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#6b5122]" />
                  <span className="text-xs font-black uppercase tracking-wider text-[#1e1e24]">
                    Step 1: Total Weights &amp; Scheme Basis
                  </span>
                </div>
                <span className="text-[11px] text-[#6b655e]">
                  Net Weight is calculated automatically (Gross - Wastage)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Gross Weight */}
                <div>
                  <label className="block text-[11px] font-bold text-[#6b655e] uppercase mb-1">
                    Total Gross Weight (g) *
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    value={grossWeight}
                    onChange={(e) => setGrossWeight(e.target.value)}
                    placeholder="48.5"
                    className="w-full px-3 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-sm font-bold tabular-nums text-[#1e1e24]"
                  />
                </div>

                {/* Wastage */}
                <div>
                  <label className="block text-[11px] font-bold text-[#6b655e] uppercase mb-1">
                    Wastage / Stones (g) *
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    value={wastage}
                    onChange={(e) => setWastage(e.target.value)}
                    placeholder="3.3"
                    className="w-full px-3 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-sm font-bold tabular-nums text-[#1e1e24]"
                  />
                </div>

                {/* Net Weight Auto */}
                <div>
                  <label className="block text-[11px] font-bold text-[#6b655e] uppercase mb-1">
                    Total Net Weight (g)
                  </label>
                  <div className="px-3.5 py-2 bg-[#fbf3e1] border border-[#f0e0be] rounded-2xl text-sm font-black tabular-nums text-[#5e481b] flex items-center justify-between">
                    <span>{netWeight} g</span>
                    <span className="text-[10px] uppercase font-bold text-[#7c6131]">Auto-Derived</span>
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 2: Items List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gem className="w-4 h-4 text-[#1e1e24]" />
                  <span className="text-xs font-black uppercase tracking-wider text-[#1e1e24]">
                    Step 2: Pledged Ornaments ({items.length} categories, {totalPieces} pieces)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="flex items-center gap-1 px-3.5 py-1.5 bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full text-xs font-bold text-[#1e1e24] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#6b5122]" />
                  <span>Add Item</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {items.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-3.5 bg-[#fdfbf8] hover:bg-white rounded-[20px] border border-[#ebe4d8] space-y-2.5 transition-colors"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-center">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-[#6b655e] uppercase">Item Name</label>
                        <input
                          type="text"
                          value={item.itemName}
                          onChange={(e) => handleUpdateItem(idx, { itemName: e.target.value })}
                          placeholder="e.g. Ring, Ear ring, Chain"
                          className="w-full px-2.5 py-1.5 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-bold text-[#1e1e24]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-[#6b655e] uppercase">Pieces (pc)</label>
                        <input
                          type="number"
                          min="1"
                          value={item.pieces}
                          onChange={(e) => handleUpdateItem(idx, { pieces: parseInt(e.target.value) || 1 })}
                          className="w-full px-2.5 py-1.5 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-bold tabular-nums text-[#1e1e24]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-[#6b655e] uppercase">Purity</label>
                        <select
                          value={item.purity || '22K'}
                          onChange={(e) => handleUpdateItem(idx, { purity: e.target.value })}
                          className="w-full px-2 py-1.5 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-bold text-[#1e1e24]"
                        >
                          <option value="24K">24K (99.9%)</option>
                          <option value="22K">22K (91.6%)</option>
                          <option value="18K">18K (75.0%)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-[#6b655e] uppercase">Gross Wt (g)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={item.grossWeightGrams}
                          onChange={(e) => handleUpdateItem(idx, { grossWeightGrams: parseFloat(e.target.value) || 0 })}
                          className="w-full px-2.5 py-1.5 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-xl text-xs font-bold tabular-nums text-[#1e1e24]"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 justify-end">
                        <div className="text-right pr-2">
                          <span className="block text-[10px] text-[#6b655e]">Net Wt</span>
                          <span className="text-xs font-black tabular-nums text-[#1e1e24]">{item.netWeightGrams}g</span>
                        </div>
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="w-7 h-7 flex items-center justify-center rounded-full bg-[#fdecef] hover:bg-[#f9d8de] border border-[#f6cad3] text-[#9b2c43] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* STEP 3: Receipt Attachment & Revision Log */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Receipt Upload */}
              <div className="p-4 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-2">
                <span className="block text-[11px] font-bold text-[#6b655e] uppercase">
                  Pledge Receipt / Appraisal Slip
                </span>
                <div className="flex items-center gap-2">
                  <label className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-white border border-dashed border-[#d8cebe] rounded-full text-xs font-bold text-[#6b655e] hover:bg-[#fbf3e1] cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-[#6b5122]" />
                    <span>Upload Slip</span>
                    <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={handleSimulateReceipt}
                    className="py-2 px-3.5 bg-[#fbf3e1] border border-[#f0e0be] rounded-full text-xs font-bold text-[#5e481b] hover:bg-[#f5e6c5] transition-colors"
                  >
                    Simulate Receipt
                  </button>
                </div>
                {receiptUrl && (
                  <p className="text-[11px] text-[#1d5235] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Receipt verified and attached to loan vault
                  </p>
                )}
              </div>

              {/* Revision Audit Note */}
              <div className="p-4 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-2">
                <span className="block text-[11px] font-bold text-[#6b655e] uppercase">
                  Revision Reason / Audit Note
                </span>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="e.g. Added 2pc ear rings, updated appraisal weights"
                  className="w-full px-3 py-2 bg-white border border-[#ebe4d8] focus:border-[#111115] focus:outline-none rounded-2xl text-xs font-medium text-[#1e1e24]"
                />
                <span className="text-[10px] text-[#6b655e]">
                  This note is preserved in the permanent change history log.
                </span>
              </div>
            </div>

            {/* Footer Action */}
            <div className="pt-3 border-t border-[#ebe4d8] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#6b655e]">Status after update:</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#eef5fc] border border-[#d0e2f4] text-[#1d4870]">
                  Updated ({items.length} items, {totalPieces} pcs)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] rounded-full text-xs font-bold text-[#6b655e] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold shadow-xs transition-colors"
                >
                  Save Pledged Items
                </button>
              </div>
            </div>
          </form>
        ) : (
          /* HISTORY TAB */
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#1e1e24]">
                Pledged Item Revision Audit Trail
              </h3>
              <span className="text-[11px] text-[#6b655e]">
                Tracks all additions, weight modifications, and receipt uploads
              </span>
            </div>

            {(!loan.pledgedHistory || loan.pledgedHistory.length === 0) ? (
              <div className="p-8 text-center bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-2">
                <History className="w-8 h-8 text-[#c9bfb0] mx-auto" />
                <p className="text-xs font-bold text-[#1e1e24]">No revisions recorded yet</p>
                <p className="text-[11px] text-[#6b655e]">
                  Initial pledge data was registered upon loan creation.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {loan.pledgedHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-4 bg-[#fdfbf8] rounded-[20px] border border-[#ebe4d8] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b]">
                          {entry.editedBy}
                        </span>
                        <span className="text-xs font-bold text-[#1e1e24]">{entry.notes}</span>
                      </div>
                      <span className="text-[11px] text-[#6b655e]">
                        {new Date(entry.date || entry.timestamp || Date.now()).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#ebe4d8]/80 text-xs">
                      <div>
                        <span className="text-[10px] text-[#6b655e] block">Previous Gross</span>
                        <span className="font-bold tabular-nums text-[#1e1e24]">{entry.previousGrossWeight} g</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#6b655e] block">New Gross</span>
                        <span className="font-bold tabular-nums text-[#6b5122]">{entry.newGrossWeight} g</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#6b655e] block">Previous Net</span>
                        <span className="font-bold tabular-nums text-[#1e1e24]">{entry.previousNetWeight} g</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#6b655e] block">New Net</span>
                        <span className="font-bold tabular-nums text-[#1d5235]">{entry.newNetWeight} g</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
