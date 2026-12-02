import React, { useState } from 'react';
import {
  Gem,
  Coins,
  Calculator,
  Plus,
  Trash2,
  ArrowUpRight,
  Pencil,
  Check,
  ChevronDown,
  Wallet,
  Percent,
  Scale,
  Shield,
} from 'lucide-react';
import {
  Loan,
  GoldCollateralItem,
  GoldSchemeType,
  GOLD_SCHEMES,
} from '../../types/finance';
import { formatRupee, calculateGoldLoanInterest } from '../../utils/formatters';
import { useFinance } from '../../context/FinanceContext';
import { LoanPriorityBadge } from './LoanPriorityBadge';
import {
  PASTEL_KPI_THEMES,
  SECTION_CARD,
  SUB_CARD,
  DARK_CTA_PILL,
  NEUTRAL_PILL_BTN,
  DELETE_CIRCLE_BTN,
} from '../../utils/cardTheme';

export const GoldLoanCard: React.FC<{ loan: Loan }> = ({ loan }) => {
  const {
    setIsLoanPaymentModalOpen,
    setSelectedLoanForPayment,
    updateLoan,
    removeGoldItemFromLoan,
  } = useFinance();

  const [calcDays, setCalcDays] = useState<number>(30);
  const [showAddItem, setShowAddItem] = useState(false);
  const [showEditWeights, setShowEditWeights] = useState(false);
  const [showSchemeSelector, setShowSchemeSelector] = useState(false);

  // Editable Packet Weights
  const initialGross = loan.totalGrossWeightGrams ?? 72.5;
  const initialWastage = loan.totalWastageGrams ?? 4.5;

  const [editGross, setEditGross] = useState<string>(initialGross.toString());
  const [editWastage, setEditWastage] = useState<string>(initialWastage.toString());

  // New item form state (Item name & piece count)
  const [newItemName, setNewItemName] = useState('');
  const [newItemPieces, setNewItemPieces] = useState<number>(2);

  const items = loan.goldItems || [];
  const currentGrossWeight = loan.totalGrossWeightGrams ?? initialGross;
  const currentWastage = loan.totalWastageGrams ?? initialWastage;
  const currentNetWeight =
    loan.totalNetWeightGrams ?? Math.max(0, currentGrossWeight - currentWastage);

  const totalPiecesCount = items.reduce((sum, item) => sum + (item.pieces || 1), 0);
  const ratePerGram = loan.goldMarketRatePerGram || 6850;
  const totalValuation =
    loan.goldItems && loan.goldItems.some((i) => (i.valuation || 0) > 0)
      ? loan.goldItems.reduce((sum, item) => sum + (item.valuation || 0), 0)
      : Math.round(currentNetWeight * ratePerGram);

  const currentSchemeCode = (loan.schemeType as GoldSchemeType) || 'KGL';
  const schemeConfig = GOLD_SCHEMES[currentSchemeCode] || GOLD_SCHEMES.KGL;

  const calculatedInterest = calculateGoldLoanInterest(
    loan.outstandingPrincipal,
    loan.interestRate,
    calcDays
  );

  // Handle scheme change (automatically changes rate of interest)
  const handleSwitchScheme = (newCode: GoldSchemeType) => {
    const targetConfig = GOLD_SCHEMES[newCode];
    if (!targetConfig) return;

    updateLoan({
      ...loan,
      schemeType: newCode,
      schemeName: targetConfig.name,
      interestRate: targetConfig.defaultInterestRate,
    });
    setShowSchemeSelector(false);
  };

  // Save Packet Weights
  const handleSaveWeights = (e: React.FormEvent) => {
    e.preventDefault();
    const g = Math.max(0, parseFloat(editGross) || 0);
    const w = Math.max(0, parseFloat(editWastage) || 0);
    const n = Math.max(0, Number((g - w).toFixed(3)));

    updateLoan({
      ...loan,
      totalGrossWeightGrams: g,
      totalWastageGrams: w,
      totalNetWeightGrams: n,
    });
    setShowEditWeights(false);
  };

  // Add Item to Gold Collateral (only item name & piece count)
  const handleAddItem = (nameToAdd?: string, pcsToAdd?: number) => {
    const targetName = (nameToAdd || newItemName).trim();
    const targetPcs = pcsToAdd || newItemPieces || 1;
    if (!targetName) return;

    const existingIndex = items.findIndex(
      (item) => (item.itemName || item.description).toLowerCase() === targetName.toLowerCase()
    );

    let updatedItems: GoldCollateralItem[] = [];

    if (existingIndex >= 0) {
      updatedItems = items.map((item, idx) => {
        if (idx !== existingIndex) return item;
        const newPieces = (item.pieces || 1) + targetPcs;
        return {
          ...item,
          pieces: newPieces,
          description: `${item.itemName || targetName} ${newPieces} pc`,
        };
      });
    } else {
      const newItem: GoldCollateralItem = {
        id: `gold_item_${Date.now()}`,
        itemNumber: items.length + 1,
        itemName: targetName,
        pieces: targetPcs,
        description: `${targetName} ${targetPcs} pc`,
        purity: loan.goldPurity || '22K (916)',
        pledgeDate: loan.openingDate,
        valuation: Math.round((totalValuation * targetPcs) / Math.max(1, totalPiecesCount + targetPcs)),
      };
      updatedItems = [...items, newItem];
    }

    updateLoan({
      ...loan,
      goldItems: updatedItems,
    });

    setNewItemName('');
    setNewItemPieces(2);
    setShowAddItem(false);
  };

  const handleUpdateItemPieces = (itemId: string, delta: number) => {
    const target = items.find((i) => i.id === itemId);
    if (!target) return;

    const newPcs = (target.pieces || 1) + delta;
    if (newPcs <= 0) {
      removeGoldItemFromLoan(loan.id, itemId);
      return;
    }

    const updatedItems = items.map((i) => {
      if (i.id !== itemId) return i;
      return {
        ...i,
        pieces: newPcs,
        description: `${i.itemName || 'Item'} ${newPcs} pc`,
      };
    });

    updateLoan({
      ...loan,
      goldItems: updatedItems,
    });
  };

  return (
    <div className={SECTION_CARD}>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#ebe4d8]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0">
            <Gem className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-[#1e1e24]">{loan.bankName}</h2>
              <LoanPriorityBadge loan={loan} />

              {/* Scheme Badge with quick dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowSchemeSelector(!showSchemeSelector)}
                  className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#fbf3e1] text-[#5e481b] hover:bg-[#f9edd3] transition-colors border border-[#f0e0be]"
                >
                  <span>{currentSchemeCode} Scheme</span>
                  <span className="opacity-75 font-semibold">• {loan.interestRate}% p.a.</span>
                  <ChevronDown className="w-3 h-3 ml-0.5" />
                </button>

                {showSchemeSelector && (
                  <div className="absolute left-0 mt-1.5 w-64 bg-white rounded-[20px] shadow-xl border border-[#ebe4d8] p-2 z-30 space-y-1">
                    <span className="text-[10px] font-bold text-[#6b655e] uppercase tracking-wider block px-2 py-1">
                      Switch Gold Loan Scheme
                    </span>
                    {(Object.keys(GOLD_SCHEMES) as GoldSchemeType[])
                      .filter((k) => k !== 'Other')
                      .map((code) => {
                        const cfg = GOLD_SCHEMES[code];
                        const isCurrent = currentSchemeCode === code;
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => handleSwitchScheme(code)}
                            className={`w-full text-left p-2 rounded-xl text-xs transition-colors flex items-center justify-between ${
                              isCurrent
                                ? 'bg-[#fbf3e1] font-bold text-[#1e1e24]'
                                : 'hover:bg-[#fdfbf8] text-[#6b655e]'
                            }`}
                          >
                            <div>
                              <div className="font-bold text-[#1e1e24]">{cfg.name}</div>
                              <div className="text-[10px] text-[#482a82] font-bold">
                                Rate: {cfg.defaultInterestRate}% p.a.
                              </div>
                            </div>
                            {isCurrent && <Check className="w-3.5 h-3.5 text-[#1d5235]" />}
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>

              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#f2edfc] text-[#482a82] border border-[#ddd3f5] capitalize">
                {loan.status}
              </span>
            </div>

            <p className="text-xs text-[#6b655e] mt-0.5">
              Account: <span className="font-mono text-[#1e1e24] font-bold">{loan.loanAccountNumber}</span>{' '}
              • {loan.schemeName || `${currentSchemeCode} Gold Scheme`}
              {loan.priorityReason && (
                <span className="block text-[11px] text-[#9b2c43] font-semibold mt-0.5">
                  Priority Alignment: {loan.priorityReason}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setSelectedLoanForPayment(loan);
              setIsLoanPaymentModalOpen(true);
            }}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
          >
            <Coins className="w-3.5 h-3.5" />
            Pay Interest / Principal
          </button>
        </div>
      </div>

      {/* 4 Summary Pastel Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            tone: PASTEL_KPI_THEMES.cream,
            icon: Wallet,
            label: 'Loan Outstanding',
            value: formatRupee(loan.outstandingPrincipal),
            sub: `Sanctioned: ${formatRupee(loan.loanAmount)}`,
          },
          {
            tone: PASTEL_KPI_THEMES.lavender,
            icon: Percent,
            label: 'Scheme Interest Rate',
            value: `${loan.interestRate}% p.a.`,
            sub: `${currentSchemeCode} • ${schemeConfig.name}`,
          },
          {
            tone: PASTEL_KPI_THEMES.sky,
            icon: Scale,
            label: 'Net Pure Gold',
            value: `${currentNetWeight} g Net`,
            sub: `Gross ${currentGrossWeight}g • Wastage -${currentWastage}g`,
          },
          {
            tone: PASTEL_KPI_THEMES.rose,
            icon: Shield,
            label: 'Collateral Value',
            value: formatRupee(totalValuation),
            sub: `${totalPiecesCount} Pieces Pledged (${loan.goldPurity || '22K'})`,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`${card.tone.card} rounded-[20px] p-4 flex flex-col justify-between gap-2.5 transition-colors`}
            >
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${card.tone.iconCircle}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${card.tone.arrow}`} />
              </div>
              <div>
                <span className={`text-[11px] font-semibold block ${card.tone.title}`}>
                  {card.label}
                </span>
                <div className={`text-xl font-extrabold mt-0.5 tabular-nums ${card.tone.value}`}>
                  {card.value}
                </div>
                <span className={`text-[11px] block mt-0.5 ${card.tone.sub}`}>{card.sub}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* STEP 1: Total Gross Weight, Wastage and Net Weight Display & Editor */}
      <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] flex items-center justify-center text-xs font-extrabold">
              1
            </div>
            <div>
              <span className="text-xs font-bold text-[#1e1e24] block">
                Packet Collateral Weights
              </span>
              <span className="text-[11px] text-[#6b655e]">
                Total gross weight, stone wastage deduction, and verified net pure gold
              </span>
            </div>
          </div>

          <button
            onClick={() => setShowEditWeights(!showEditWeights)}
            className={`${NEUTRAL_PILL_BTN} py-1 text-[11px] flex items-center gap-1`}
          >
            <Pencil className="w-3 h-3 text-[#6b5122]" />
            <span>{showEditWeights ? 'Cancel Edit' : 'Edit Weights'}</span>
          </button>
        </div>

        {/* Inline Weight Editor */}
        {showEditWeights ? (
          <form onSubmit={handleSaveWeights} className="p-3.5 bg-white rounded-[18px] border border-[#f0e0be] space-y-3">
            <span className="text-xs font-bold text-[#1e1e24] block">
              Update Collateral Packet Weights
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                  Total Gross Weight (g)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editGross}
                  onChange={(e) => setEditGross(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] rounded-xl text-xs font-bold text-[#1e1e24]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[#6b655e] uppercase mb-1">
                  Wastage / Stone Deduction (g)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editWastage}
                  onChange={(e) => setEditWastage(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] rounded-xl text-xs font-bold text-[#9b2c43]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[#1d5235] uppercase mb-1">
                  Calculated Net Weight (g)
                </label>
                <div className="px-3 py-1.5 bg-[#e9f7ee] rounded-xl text-xs font-extrabold text-[#1d5235] border border-[#c3e6cf]">
                  {Math.max(0, Number((parseFloat(editGross || '0') - parseFloat(editWastage || '0')).toFixed(3)))} g
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEditWeights(false)}
                className={`${NEUTRAL_PILL_BTN} py-1`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={DARK_CTA_PILL}
              >
                Save Packet Weights
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="p-3 bg-white rounded-[16px] border border-[#ebe4d8]">
              <span className="text-[10px] font-bold text-[#6b655e] uppercase block">
                Total Gross Weight
              </span>
              <div className="text-lg font-extrabold text-[#1e1e24] mt-0.5 tabular-nums">
                {currentGrossWeight} <span className="text-xs font-medium text-[#6b655e]">grams</span>
              </div>
              <span className="text-[10px] text-[#6b655e]">Gross packet with stones</span>
            </div>

            <div className="p-3 bg-white rounded-[16px] border border-[#ebe4d8]">
              <span className="text-[10px] font-bold text-[#6b655e] uppercase block">
                Wastage / Stone Weight
              </span>
              <div className="text-lg font-extrabold text-[#9b2c43] mt-0.5 tabular-nums">
                -{currentWastage} <span className="text-xs font-medium text-[#b44b63]">grams</span>
              </div>
              <span className="text-[10px] text-[#6b655e]">Non-gold deduction</span>
            </div>

            <div className="p-3 bg-[#e9f7ee] rounded-[16px] border border-[#c3e6cf]">
              <span className="text-[10px] font-bold text-[#1d5235] uppercase block">
                Calculated Net Weight
              </span>
              <div className="text-lg font-extrabold text-[#122b1d] mt-0.5 tabular-nums">
                {currentNetWeight} <span className="text-xs font-semibold">grams pure gold</span>
              </div>
              <span className="text-[10px] text-[#286342]">Gross minus wastage</span>
            </div>
          </div>
        )}
      </div>

      {/* STEP 2: Items of Gold Pledged (Ex: Ring 2 pc, Ear ring 2 pc) */}
      <div className="bg-[#fdfbf8] p-4 rounded-[20px] border border-[#ebe4d8] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#ebe4d8]">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] flex items-center justify-center text-xs font-extrabold">
              2
            </div>
            <div>
              <span className="text-xs font-bold text-[#1e1e24] block">
                Pledged Items (Item Name & Piece Count)
              </span>
              <span className="text-[11px] text-[#6b655e]">
                List of specific gold jewellery items (e.g. Ring 2 pc, Ear ring 2 pc)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b]">
              {totalPiecesCount} Total Pieces ({items.length} items)
            </span>
            <button
              onClick={() => setShowAddItem(!showAddItem)}
              className={`${DARK_CTA_PILL} py-1.5 text-[11px] flex items-center gap-1`}
            >
              <Plus className="w-3 h-3" />
              <span>{showAddItem ? 'Close' : 'Add Item'}</span>
            </button>
          </div>
        </div>

        {/* Quick Presets & Add Form */}
        {showAddItem && (
          <div className="p-3.5 bg-white rounded-[18px] border border-[#ebe4d8] space-y-2.5">
            <span className="text-[10px] font-bold text-[#6b655e] uppercase tracking-wider block">
              Quick Add Presets
            </span>
            <div className="flex flex-wrap gap-1.5 pb-1">
              {[
                { name: 'Ring', pcs: 2 },
                { name: 'Ear ring', pcs: 2 },
                { name: 'Chain', pcs: 1 },
                { name: 'Bangle', pcs: 2 },
                { name: 'Necklace', pcs: 1 },
                { name: 'Coin', pcs: 1 },
              ].map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => handleAddItem(p.name, p.pcs)}
                  className={`${NEUTRAL_PILL_BTN} py-1 text-[11px] flex items-center gap-1`}
                >
                  <Plus className="w-3 h-3 text-[#6b5122]" />
                  <span>
                    {p.name} ({p.pcs} pc)
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Item name (e.g. Ring, Ear ring, Chain)"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                className="flex-1 min-w-[160px] px-3 py-1.5 bg-[#fdfbf8] border border-[#ebe4d8] rounded-xl text-xs font-semibold text-[#1e1e24]"
              />
              <div className="flex items-center gap-1 bg-[#fdfbf8] border border-[#ebe4d8] rounded-xl px-2.5 py-1">
                <span className="text-[10px] text-[#6b655e] font-bold">Qty:</span>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={newItemPieces}
                  onChange={(e) => setNewItemPieces(parseInt(e.target.value) || 1)}
                  className="w-12 bg-transparent text-xs font-extrabold text-center text-[#1e1e24]"
                />
                <span className="text-[10px] text-[#6b655e]">pc</span>
              </div>
              <button
                type="button"
                onClick={() => handleAddItem()}
                className={DARK_CTA_PILL}
              >
                + Add Item
              </button>
            </div>
          </div>
        )}

        {/* Clean Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
          {items.map((item, idx) => {
            const displayName = item.itemName || item.description?.replace(/\s*\d+\s*pc/i, '') || `Item #${idx + 1}`;
            const pieces = item.pieces || 1;

            return (
              <div
                key={item.id}
                className={`${SUB_CARD} p-3 flex items-center justify-between`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] flex items-center justify-center font-bold text-xs shrink-0">
                    #{idx + 1}
                  </div>
                  <div>
                    <span className="font-bold text-xs text-[#1e1e24] block">
                      {displayName}
                    </span>
                    <span className="text-[11px] font-bold text-[#1d5235]">
                      {displayName} {pieces} pc
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex items-center bg-white border border-[#ebe4d8] rounded-full px-1.5 py-0.5">
                    <button
                      type="button"
                      onClick={() => handleUpdateItemPieces(item.id, -1)}
                      className="w-5 h-5 flex items-center justify-center text-[#6b655e] hover:text-[#1e1e24] font-bold text-xs"
                      title="Decrease piece count"
                    >
                      -
                    </button>
                    <span className="px-1.5 font-bold text-xs text-[#1e1e24] tabular-nums">
                      {pieces} pc
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateItemPieces(item.id, 1)}
                      className="w-5 h-5 flex items-center justify-center text-[#6b655e] hover:text-[#1e1e24] font-bold text-xs"
                      title="Increase piece count"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={() => removeGoldItemFromLoan(loan.id, item.id)}
                    className={DELETE_CIRCLE_BTN}
                    title="Remove item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {items.length === 0 && (
            <div className="col-span-full text-center py-4 text-xs text-[#6b655e] bg-white rounded-[16px] border border-dashed border-[#ebe4d8]">
              No items added yet. Click "+ Add Item" or use quick presets (e.g. Ring 2 pc, Ear ring 2 pc).
            </div>
          )}
        </div>
      </div>

      {/* Gold Loan Formula Calculator */}
      <div className="p-3.5 bg-[#fdfbf8] rounded-[18px] border border-[#ebe4d8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <div className="flex items-center gap-1.5 font-bold text-[#1e1e24]">
            <Calculator className="w-4 h-4 text-[#6b5122]" />
            <span>Interest Calculation ({currentSchemeCode} @ {loan.interestRate}% p.a.)</span>
          </div>
          <p className="text-[11px] text-[#6b655e] mt-0.5">
            Interest for {calcDays} days:{' '}
            <strong className="text-[#9b2c43] text-sm font-extrabold tabular-nums">{formatRupee(calculatedInterest)}</strong>
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[#8a8279] font-semibold text-[11px]">Period:</span>
          {[30, 60, 90, 180, 365].map((d) => (
            <button
              key={d}
              onClick={() => setCalcDays(d)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                calcDays === d
                  ? 'bg-[#111115] text-white'
                  : 'bg-white border border-[#ebe4d8] text-[#5e5851] hover:bg-[#fbf3e1] hover:text-[#5e481b]'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
