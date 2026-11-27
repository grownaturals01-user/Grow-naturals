import React, { useState } from 'react';
import {
  useCalculator,
  ProductPricingResult,
  SavedPricingSnapshot,
} from '../../context/CalculatorContext';
import { useProjects } from '../../context/ProjectContext';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  Coins,
  Copy,
  Delete,
  Percent,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Tag,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';

export function formatMoney2(value: number, currency: string): string {
  const num = Number.isFinite(value) ? value : 0;
  return `${currency}${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Safe arithmetic expression parser (supports +, -, *, /, %, parentheses)
export function evaluateSafeExpression(rawExpr: string): number | null {
  const cleaned = rawExpr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/,/g, '')
    .replace(/\s+/g, '');

  if (!cleaned) return null;
  if (!/^[0-9+\-*/%.()]+$/.test(cleaned)) return null;

  const tokens: string[] = [];
  let i = 0;
  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        if (cleaned[i] === '.') {
          dotCount += 1;
          if (dotCount > 1) return null;
        }
        numStr += cleaned[i];
        i += 1;
      }
      tokens.push(numStr);
    } else if ('+-*/%()'.includes(ch)) {
      tokens.push(ch);
      i += 1;
    } else {
      return null;
    }
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpression = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number | null => {
    let left = parseFactor();
    if (left === null) return null;
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parseFactor();
      if (right === null) return null;
      if (op === '*') left = left * right;
      else if (op === '/') {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * (right / 100);
      }
    }
    return left;
  };

  const parseFactor = (): number | null => {
    const tok = peek();
    if (!tok) return null;
    if (tok === '+') {
      consume();
      return parseFactor();
    }
    if (tok === '-') {
      consume();
      const val = parseFactor();
      return val === null ? null : -val;
    }
    if (tok === '(') {
      consume();
      const val = parseExpression();
      if (val === null || peek() !== ')') return null;
      consume();
      return val;
    }
    const num = Number(consume());
    return Number.isFinite(num) ? num : null;
  };

  const result = parseExpression();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) {
    return null;
  }
  return Math.round((result + Number.EPSILON) * 10000) / 10000;
}

interface ProductPricingCalculatorPanelProps {
  compact?: boolean;
  onApplyOverride?: (price: number, priceType: 'excl' | 'incl', result: ProductPricingResult) => void;
  itemLabelOverride?: string;
}

export const ProductPricingCalculatorPanel: React.FC<ProductPricingCalculatorPanelProps> = ({
  compact = false,
  onApplyOverride,
  itemLabelOverride,
}) => {
  const { currency } = useProjects();
  const {
    pricingInput,
    setPricingInput,
    pricingResult,
    targetBinding,
    clearTargetBinding,
    saveSnapshot,
    resetPricingToExample,
  } = useCalculator();

  const [copiedField, setCopiedField] = useState<'excl' | 'incl' | 'profit' | null>(null);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const [snapshotName, setSnapshotName] = useState('');

  const activeApplyFn = onApplyOverride || targetBinding?.onApplyPrice;
  const activeItemLabel = itemLabelOverride || targetBinding?.itemName;

  const handleCopy = async (val: number, field: 'excl' | 'incl' | 'profit') => {
    try {
      await navigator.clipboard.writeText(val.toFixed(2));
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleApply = (priceType: 'excl' | 'incl') => {
    if (!activeApplyFn) return;
    const chosenPrice =
      priceType === 'excl'
        ? pricingResult.sellingPriceExclGst
        : pricingResult.sellingPriceInclGst;
    activeApplyFn(chosenPrice, priceType, pricingResult);
    setAppliedNotice(
      `Applied ${formatMoney2(chosenPrice, currency)} (${priceType === 'excl' ? 'Excl. GST' : 'Incl. GST'})`
    );
    setTimeout(() => setAppliedNotice(null), 2200);
  };

  const gstPresets = [0, 5, 12, 18, 28];

  return (
    <div className="space-y-5">
      {/* Bound Product Context Banner (Sky Blue Pastel) */}
      {activeItemLabel && (
        <div className="px-4 py-2.5 rounded-[18px] bg-[#E9F2FC] border border-[#D6E6F9] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
              <Tag className="w-3.5 h-3.5 text-[#1B4D7E]" />
            </div>
            <span className="text-xs font-extrabold text-[#102438] truncate">
              {activeItemLabel}
              {targetBinding?.unit ? ` (${targetBinding.unit})` : ''}
            </span>
          </div>
          {!onApplyOverride && targetBinding && (
            <button
              type="button"
              onClick={clearTargetBinding}
              className="p-1.5 rounded-full text-[#46688A] hover:text-[#7D263A] hover:bg-white/90 transition-colors cursor-pointer shrink-0"
              title="Unlink product item"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Pricing & Tax Mode Toggle Track */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-[#5E4A2C]">
          Pricing &amp; GST Mode
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-[18px] bg-[#FAF8F4] border border-[#EAE5DC]">
          <button
            type="button"
            onClick={() => setPricingInput((p) => ({ ...p, gstMode: 'excluding' }))}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              pricingInput.gstMode === 'excluding'
                ? 'bg-black text-white shadow-2xs'
                : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-white'
            }`}
          >
            Excluding GST
          </button>
          <button
            type="button"
            onClick={() => setPricingInput((p) => ({ ...p, gstMode: 'including' }))}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              pricingInput.gstMode === 'including'
                ? 'bg-black text-white shadow-2xs'
                : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-white'
            }`}
          >
            Including GST
          </button>
          <button
            type="button"
            onClick={() => setPricingInput((p) => ({ ...p, percentMode: 'markup' }))}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              pricingInput.percentMode === 'markup'
                ? 'bg-black text-white shadow-2xs'
                : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-white'
            }`}
          >
            Markup %
          </button>
          <button
            type="button"
            onClick={() => setPricingInput((p) => ({ ...p, percentMode: 'margin' }))}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              pricingInput.percentMode === 'margin'
                ? 'bg-black text-white shadow-2xs'
                : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-white'
            }`}
          >
            Margin %
          </button>
        </div>
      </div>

      {/* Primary Pastel Input Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Buying Price Pill Input (Butter Cream Pastel Tint) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#5E4A2C] block">
            Buying Price ({currency}) *
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-[#6B4E1B]">
              {currency}
            </span>
            <input
              type="number"
              min="0"
              step="any"
              value={pricingInput.buyingPrice === 0 ? '' : pricingInput.buyingPrice}
              onChange={(e) => {
                const val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value));
                setPricingInput((p) => ({ ...p, buyingPrice: Number.isFinite(val) ? val : 0 }));
              }}
              placeholder="300.00"
              aria-label="Buying Price"
              className="w-full pl-9 pr-24 py-3 text-base font-extrabold tabular-nums bg-[#FCF3E1]/55 border border-[#F3E5C8] rounded-full text-[#1E1A14] focus:outline-none focus:ring-2 focus:ring-[#6B4E1B]/20 focus:bg-white transition-colors"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#5E4A2C] bg-white/95 px-2.5 py-1 rounded-full border border-[#F3E5C8]">
              {pricingInput.gstMode === 'excluding' ? 'Excl. GST' : 'Incl. GST'}
            </span>
          </div>
        </div>

        {/* Editable GST % Pill Input (Sky Blue Pastel Tint) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#2E5072] block">
            GST % (Editable) *
          </label>
          <div className="relative">
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={pricingInput.gstPercent}
              onChange={(e) => {
                const val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value));
                setPricingInput((p) => ({ ...p, gstPercent: Number.isFinite(val) ? val : 0 }));
              }}
              aria-label="GST Percentage"
              className="w-full pl-5 pr-10 py-3 text-sm font-extrabold tabular-nums bg-[#E9F2FC]/55 border border-[#D6E6F9] rounded-full text-[#102438] focus:outline-none focus:ring-2 focus:ring-[#1B4D7E]/20 focus:bg-white transition-colors"
            />
            <Percent className="w-4 h-4 text-[#1B4D7E] absolute right-4 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </div>

      {/* Row 2: Markup / Margin Manual Entry (Soft Lavender) + Expenses (% or Amount, Melon Peach) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Markup / Margin % Input (Soft Lavender Pastel Tint) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#4E3E78] block">
            {pricingInput.percentMode === 'markup' ? 'Markup % (Manual) *' : 'Margin % (Manual) *'}
          </label>
          <div className="relative">
            <input
              type="number"
              step="0.5"
              value={pricingInput.percentValue}
              onChange={(e) => {
                const val = e.target.value === '' ? 0 : Number(e.target.value);
                setPricingInput((p) => ({ ...p, percentValue: Number.isFinite(val) ? val : 0 }));
              }}
              aria-label="Markup or Margin Percentage"
              className={`w-full pl-4 pr-9 py-2.5 text-sm font-extrabold tabular-nums border rounded-full focus:outline-none focus:ring-2 focus:bg-white transition-colors ${
                pricingResult.isMarginInvalid
                  ? 'border-[#F2D1D9] bg-[#FAE8EC] text-[#2B0D15] focus:ring-[#7D263A]/20'
                  : 'border-[#DFD8F7] bg-[#EFEBFB]/60 text-[#1E143B] focus:ring-[#42307D]/20'
              }`}
            />
            <Percent
              className={`w-3.5 h-3.5 absolute right-3.5 top-1/2 -translate-y-1/2 ${
                pricingResult.isMarginInvalid ? 'text-[#7D263A]' : 'text-[#42307D]'
              }`}
            />
          </div>
          {pricingResult.isMarginInvalid ? (
            <p className="text-[11px] font-bold text-[#7D263A] pl-2">
              Margin % must be below 100%
            </p>
          ) : (
            <p className="text-[11px] font-medium text-[#6B5A96] pl-2 tabular-nums">
              {pricingInput.percentMode === 'markup'
                ? `Gross Margin: ${pricingResult.effectiveMarginPercent.toFixed(2)}%`
                : `Markup: ${pricingResult.effectiveMarkupPercent.toFixed(2)}%`}
            </p>
          )}
        </div>

        {/* Expenses (% or Amount) Input (Melon Peach Pastel Tint) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-[#6E3E28]">
              Expenses ({pricingInput.expenseMode === 'percent' ? '%' : currency})
            </label>
            <div className="inline-flex items-center bg-[#FCECE2]/70 p-0.5 rounded-full border border-[#F5D8C6]">
              <button
                type="button"
                onClick={() => setPricingInput((p) => ({ ...p, expenseMode: 'amount' }))}
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                  pricingInput.expenseMode === 'amount'
                    ? 'bg-black text-white'
                    : 'text-[#6E3E28] hover:text-[#2B150C]'
                }`}
              >
                {currency} Amount
              </button>
              <button
                type="button"
                onClick={() => setPricingInput((p) => ({ ...p, expenseMode: 'percent' }))}
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                  pricingInput.expenseMode === 'percent'
                    ? 'bg-black text-white'
                    : 'text-[#6E3E28] hover:text-[#2B150C]'
                }`}
              >
                % Percent
              </button>
            </div>
          </div>

          <div className="relative">
            {pricingInput.expenseMode === 'amount' && (
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#7A3B1E]">
                {currency}
              </span>
            )}
            <input
              type="number"
              min="0"
              step="any"
              value={pricingInput.expenseValue === 0 ? '' : pricingInput.expenseValue}
              onChange={(e) => {
                const val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value));
                setPricingInput((p) => ({ ...p, expenseValue: Number.isFinite(val) ? val : 0 }));
              }}
              placeholder={pricingInput.expenseMode === 'percent' ? 'e.g. 5%' : '0.00'}
              aria-label="Expenses Percentage or Amount"
              className={`w-full py-2.5 text-sm font-extrabold tabular-nums bg-[#FCECE2]/55 border border-[#F5D8C6] rounded-full text-[#2B150C] focus:outline-none focus:ring-2 focus:ring-[#7A3B1E]/20 focus:bg-white transition-colors ${
                pricingInput.expenseMode === 'amount' ? 'pl-8 pr-4' : 'pl-4 pr-9'
              }`}
            />
            {pricingInput.expenseMode === 'percent' && (
              <Percent className="w-3.5 h-3.5 text-[#7A3B1E] absolute right-3.5 top-1/2 -translate-y-1/2" />
            )}
          </div>
          <p className="text-[11px] font-medium text-[#8A563E] pl-2 tabular-nums">
            {pricingInput.expenseMode === 'percent'
              ? `Deducted: ${formatMoney2(pricingResult.expenseAmount, currency)} (${pricingInput.expenseValue}% of base cost)`
              : pricingResult.baseBuyingPrice > 0
              ? `Expense ratio: ${((pricingResult.expenseAmount / pricingResult.baseBuyingPrice) * 100).toFixed(1)}% of base cost`
              : 'Deducted from profit amount'}
          </p>
        </div>
      </div>

      {/* Row 3: GST Tax Slabs (Sky Blue Bar) + Save / Pin Label (Soft Mint Tint) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* GST Quick Select Slabs */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-[#2E5072] block">
            GST Tax Slabs
          </span>
          <div className="flex items-center gap-1 p-1 rounded-full bg-[#E9F2FC]/65 border border-[#D6E6F9]">
            {gstPresets.map((slab) => (
              <button
                key={slab}
                type="button"
                onClick={() => setPricingInput((p) => ({ ...p, gstPercent: slab }))}
                className={`flex-1 py-2 rounded-full text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                  pricingInput.gstPercent === slab
                    ? 'bg-black text-white'
                    : 'text-[#2E5072] hover:text-[#102438] hover:bg-white/80'
                }`}
              >
                {slab}%
              </button>
            ))}
          </div>
        </div>

        {/* Snapshot / Product Label Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#2A5C43] block">
            Save / Pin Label
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={snapshotName}
              onChange={(e) => setSnapshotName(e.target.value)}
              placeholder="e.g. Foxtail Palm..."
              className="w-full min-w-0 px-4 py-2.5 text-xs font-medium bg-[#E2F2E8]/45 border border-[#CBE4D4] rounded-full text-[#123825] placeholder:text-[#3B6E54]/70 focus:outline-none focus:ring-2 focus:ring-[#185437]/20 focus:bg-white transition-colors"
            />
            <button
              type="button"
              onClick={() => {
                saveSnapshot(snapshotName);
                setSnapshotName('');
              }}
              title="Pin calculation to comparison list"
              className="w-9 h-9 rounded-full bg-black hover:bg-[#1E1E1E] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Output Strip: 3 Signature Pastel KPI Cards (Customer Enquiries Row 1 Style) */}
      <div className={`grid ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'} gap-3.5`}>
        {/* Card 1: Sky Blue - Selling Price (Excl. GST) */}
        <div className="bg-[#E9F2FC] border border-[#D6E6F9] rounded-[20px] p-4 flex flex-col justify-between gap-2 transition-colors hover:bg-[#E1EEFB]">
          <div className="flex items-center justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
              <Tag className="w-4 h-4 text-[#1B4D7E]" strokeWidth={2} />
            </div>
            <button
              type="button"
              onClick={() => handleCopy(pricingResult.sellingPriceExclGst, 'excl')}
              className="w-7 h-7 rounded-full bg-white/80 hover:bg-white text-[#1B4D7E] flex items-center justify-center transition-colors cursor-pointer"
              title="Copy Selling Price Excl. GST"
            >
              {copiedField === 'excl' ? <Check className="w-3.5 h-3.5 text-[#185437]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="space-y-0.5 min-w-0">
            <span className="text-xs font-semibold text-[#2E5072] block truncate">
              Selling Price (Excl. GST)
            </span>
            <div className="text-xl sm:text-[22px] font-extrabold text-[#102438] tabular-nums tracking-tight leading-tight">
              {formatMoney2(pricingResult.sellingPriceExclGst, currency)}
            </div>
            <span className="text-[11px] font-medium text-[#46688A] block truncate pt-0.5 tabular-nums">
              Base {formatMoney2(pricingResult.baseBuyingPrice, currency)} + {pricingInput.percentValue}% {pricingInput.percentMode}
            </span>
          </div>
        </div>

        {/* Card 2: Butter Cream - Selling Price (Incl. GST) */}
        <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[20px] p-4 flex flex-col justify-between gap-2 transition-colors hover:bg-[#FAF0DA]">
          <div className="flex items-center justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4 text-[#6B4E1B]" strokeWidth={2} />
            </div>
            <button
              type="button"
              onClick={() => handleCopy(pricingResult.sellingPriceInclGst, 'incl')}
              className="w-7 h-7 rounded-full bg-white/80 hover:bg-white text-[#6B4E1B] flex items-center justify-center transition-colors cursor-pointer"
              title="Copy Selling Price Incl. GST"
            >
              {copiedField === 'incl' ? <Check className="w-3.5 h-3.5 text-[#185437]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="space-y-0.5 min-w-0">
            <span className="text-xs font-semibold text-[#5E4A2C] block truncate">
              Selling Price (Incl. GST)
            </span>
            <div className="text-xl sm:text-[22px] font-extrabold text-[#1E1A14] tabular-nums tracking-tight leading-tight">
              {formatMoney2(pricingResult.sellingPriceInclGst, currency)}
            </div>
            <span className="text-[11px] font-medium text-[#7A6647] block truncate pt-0.5 tabular-nums">
              +{formatMoney2(pricingResult.outputGstAmount, currency)} ({pricingResult.gstPercent}% GST)
            </span>
          </div>
        </div>

        {/* Card 3: Soft Mint (>=0) or Soft Rose (<0) - Profit Amount */}
        <div
          className={`rounded-[20px] p-4 border flex flex-col justify-between gap-2 transition-colors ${
            pricingResult.profitAmount >= 0
              ? 'bg-[#E2F2E8] border-[#CBE4D4] hover:bg-[#D9EDE0]'
              : 'bg-[#FAE8EC] border-[#F2D1D9] hover:bg-[#F7DFE5]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
              <TrendingUp
                className={`w-4 h-4 ${
                  pricingResult.profitAmount >= 0 ? 'text-[#185437]' : 'text-[#7D263A]'
                }`}
                strokeWidth={2}
              />
            </div>
            <button
              type="button"
              onClick={() => handleCopy(pricingResult.profitAmount, 'profit')}
              className={`w-7 h-7 rounded-full bg-white/80 hover:bg-white flex items-center justify-center transition-colors cursor-pointer ${
                pricingResult.profitAmount >= 0 ? 'text-[#185437]' : 'text-[#7D263A]'
              }`}
              title="Copy Profit Amount"
            >
              {copiedField === 'profit' ? <Check className="w-3.5 h-3.5 text-[#185437]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="space-y-0.5 min-w-0">
            <span
              className={`text-xs font-semibold block truncate ${
                pricingResult.profitAmount >= 0 ? 'text-[#2A5C43]' : 'text-[#6E2D3D]'
              }`}
            >
              Profit Amount
            </span>
            <div
              className={`text-xl sm:text-[22px] font-extrabold tabular-nums tracking-tight leading-tight ${
                pricingResult.profitAmount >= 0 ? 'text-[#123825]' : 'text-[#2B0D15]'
              }`}
            >
              {formatMoney2(pricingResult.profitAmount, currency)}
            </div>
            <span
              className={`text-[11px] font-medium block truncate pt-0.5 tabular-nums ${
                pricingResult.profitAmount >= 0 ? 'text-[#3B6E54]' : 'text-[#874354]'
              }`}
            >
              {pricingResult.expenseAmount > 0
                ? `Gross ${formatMoney2(pricingResult.grossProfitAmount, currency)} − Exp ${formatMoney2(pricingResult.expenseAmount, currency)} (${pricingResult.netMarginPercent.toFixed(1)}% net)`
                : `${pricingResult.effectiveMarginPercent.toFixed(1)}% margin · ${pricingResult.effectiveMarkupPercent.toFixed(1)}% markup`}
            </span>
          </div>
        </div>
      </div>

      {/* Product Rate Binding Strip (Soft Lavender Pastel) */}
      {activeApplyFn && (
        <div className="p-4 rounded-[20px] bg-[#EFEBFB]/75 border border-[#DFD8F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-xs font-extrabold text-[#1E143B] block">
              Apply to Product Unit Rate
            </span>
            {appliedNotice ? (
              <span className="text-xs font-bold text-[#185437] flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {appliedNotice}
              </span>
            ) : (
              <span className="text-xs text-[#4E3E78]">
                Choose whether to fill Excluding GST or Including GST price into the item rate.
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => handleApply('excl')}
              className="px-4 py-2 rounded-full bg-white hover:bg-[#FAF8F4] text-[#1E143B] border border-[#DFD8F7] text-xs font-bold transition-colors cursor-pointer tabular-nums whitespace-nowrap"
            >
              Use Excl. ({formatMoney2(pricingResult.sellingPriceExclGst, currency)})
            </button>
            <button
              type="button"
              onClick={() => handleApply('incl')}
              className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold transition-colors cursor-pointer tabular-nums whitespace-nowrap"
            >
              Use Incl. ({formatMoney2(pricingResult.sellingPriceInclGst, currency)})
            </button>
          </div>
        </div>
      )}

      {/* Utility Action Strip when standalone */}
      {!activeApplyFn && (
        <div className="flex items-center justify-between gap-2 pt-1 text-xs text-[#6B726E] flex-wrap">
          <div className="flex items-center gap-1.5 tabular-nums bg-[#FAF8F4] border border-[#EAE5DC] px-3.5 py-1.5 rounded-full">
            <span className="font-bold text-[#5E4A2C]">
              {formatMoney2(pricingResult.baseBuyingPrice, currency)}
            </span>
            <ArrowRight className="w-3 h-3 text-[#8A918D]" />
            <span className="font-bold text-[#1B4D7E]">
              {formatMoney2(pricingResult.sellingPriceExclGst, currency)} excl. GST
            </span>
            <ArrowRight className="w-3 h-3 text-[#8A918D]" />
            <span className="font-extrabold text-[#185437]">
              {formatMoney2(pricingResult.sellingPriceInclGst, currency)} incl. {pricingResult.gstPercent}% GST
            </span>
          </div>
          <button
            type="button"
            onClick={resetPricingToExample}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FCF3E1] hover:bg-[#FAF0DA] border border-[#F3E5C8] text-xs font-bold text-[#5E4A2C] cursor-pointer whitespace-nowrap transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset ₹300 Example</span>
          </button>
        </div>
      )}
    </div>
  );
};

export const PricingSideSummaryPanel: React.FC = () => {
  const { currency } = useProjects();
  const {
    pricingInput,
    setPricingInput,
    pricingResult,
    savedSnapshots,
    loadSnapshot,
    deleteSnapshot,
  } = useCalculator();

  const [showKeypadInSide, setShowKeypadInSide] = useState(false);

  const quickPercentPresets = [5, 10, 15, 20, 25, 30, 35, 40];
  const quickBuyAdds = [100, 500, 1000, 2000];

  return (
    <div className="space-y-4">
      {/* Card 1: Real-Time Pricing Position (Clean White Card with Pastel Accents) */}
      <div className="bg-white rounded-[22px] border border-[#EAE5DC] p-4 space-y-3 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-[#FCF3E1] border border-[#F3E5C8] flex items-center justify-center shrink-0">
              <Coins className="w-3.5 h-3.5 text-[#6B4E1B]" />
            </div>
            <span className="text-xs font-extrabold text-[#1E2522]">
              Real-Time Pricing Position
            </span>
          </div>
        </div>

        <div className="space-y-2 text-xs tabular-nums">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6B726E]">
              Buying Price ({pricingInput.gstMode === 'excluding' ? 'Excl. GST' : 'Incl. GST'})
            </span>
            <span className="font-bold text-[#1E2522]">
              {formatMoney2(pricingResult.rawBuyingPrice, currency)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6B726E]">Base Cost (Excl. GST)</span>
            <span className="font-bold text-[#1E2522]">
              {formatMoney2(pricingResult.baseBuyingPrice, currency)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6B726E]">
              Gross Profit ({pricingInput.percentValue}% {pricingInput.percentMode})
            </span>
            <span
              className={`font-bold ${
                pricingResult.grossProfitAmount >= 0 ? 'text-[#185437]' : 'text-[#7D263A]'
              }`}
            >
              {pricingResult.grossProfitAmount >= 0 ? '+ ' : ''}
              {formatMoney2(pricingResult.grossProfitAmount, currency)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6B726E]">
              Expenses ({pricingInput.expenseMode === 'percent' ? `${pricingInput.expenseValue}%` : 'Fixed'})
            </span>
            <span className={`font-bold ${pricingResult.expenseAmount > 0 ? 'text-[#7A3B1E]' : 'text-[#6B726E]'}`}>
              {pricingResult.expenseAmount > 0 ? '− ' : ''}
              {formatMoney2(pricingResult.expenseAmount, currency)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#2A5C43] font-semibold">Net Profit Amount</span>
            <span
              className={`font-extrabold ${
                pricingResult.profitAmount >= 0 ? 'text-[#185437]' : 'text-[#7D263A]'
              }`}
            >
              {pricingResult.profitAmount >= 0 ? '+ ' : ''}
              {formatMoney2(pricingResult.profitAmount, currency)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#2E5072]">Selling Price (Excl. GST)</span>
            <span className="font-extrabold text-[#102438]">
              {formatMoney2(pricingResult.sellingPriceExclGst, currency)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6B726E]">Output GST ({pricingResult.gstPercent}%)</span>
            <span className="font-bold text-[#1B4D7E]">
              + {formatMoney2(pricingResult.outputGstAmount, currency)}
            </span>
          </div>
        </div>

        <div className="px-3.5 py-2.5 rounded-xl bg-[#FCF3E1] border border-[#F3E5C8] flex items-center justify-between gap-2 tabular-nums">
          <span className="text-xs font-extrabold text-[#5E4A2C]">
            Selling Price (Incl. GST)
          </span>
          <span className="text-sm font-extrabold text-[#1E1A14]">
            {formatMoney2(pricingResult.sellingPriceInclGst, currency)}
          </span>
        </div>
      </div>

      {/* Card 2: Pricing Formula Standard (Soft Lavender Pastel Card) */}
      <div className="bg-[#EFEBFB]/75 rounded-[22px] border border-[#DFD8F7] p-4 space-y-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E143B]">
          <div className="w-7 h-7 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-[#42307D]" />
          </div>
          <span>GST &amp; Margin Standard</span>
        </div>
        <p className="text-xs text-[#4E3E78] leading-relaxed tabular-nums">
          Buying {formatMoney2(pricingResult.baseBuyingPrice, currency)} base with{' '}
          {pricingInput.percentValue}% {pricingInput.percentMode} yields{' '}
          <strong className="text-[#102438]">
            {formatMoney2(pricingResult.sellingPriceExclGst, currency)}
          </strong>{' '}
          excl. GST and{' '}
          <strong className="text-[#1E1A14]">
            {formatMoney2(pricingResult.sellingPriceInclGst, currency)}
          </strong>{' '}
          incl. {pricingResult.gstPercent}% GST (net profit{' '}
          <strong className={pricingResult.profitAmount >= 0 ? 'text-[#185437]' : 'text-[#7D263A]'}>
            {formatMoney2(pricingResult.profitAmount, currency)}
          </strong>
          ).
        </p>
      </div>

      {/* Quick Markup / Margin Presets Grid (Sky Blue Pastel Chips) */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-[#2E5072]">
          Quick {pricingInput.percentMode === 'markup' ? 'Markup' : 'Margin'} % Presets
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {quickPercentPresets.map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => setPricingInput((p) => ({ ...p, percentValue: pct }))}
              className={`py-1.5 px-2 rounded-full text-xs font-bold tabular-nums border transition-colors cursor-pointer ${
                pricingInput.percentValue === pct
                  ? 'bg-black text-white border-black'
                  : 'bg-[#E9F2FC] hover:bg-[#DCEBFA] text-[#102438] border-[#D6E6F9]'
              }`}
            >
              {pct}%
            </button>
          ))}
        </div>
      </div>

      {/* Quick Add to Buying Price Presets (Butter Cream Pastel Chips) */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-[#5E4A2C]">
          Add to Buying Price
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {quickBuyAdds.map((inc) => (
            <button
              key={inc}
              type="button"
              onClick={() =>
                setPricingInput((p) => ({ ...p, buyingPrice: Math.max(0, (p.buyingPrice || 0) + inc) }))
              }
              className="py-1.5 px-2 rounded-full text-xs font-bold tabular-nums bg-[#FCF3E1] hover:bg-[#FAF0DA] text-[#5E4A2C] border border-[#F3E5C8] transition-colors cursor-pointer"
            >
              +{inc >= 1000 ? `${inc / 1000}k` : inc}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Standard Keypad Toggle & Saved Calculations */}
      <div className="pt-2 border-t border-[#EAE5DC] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#1E2522]">
            {showKeypadInSide ? 'Arithmetic Keypad' : `Pinned Prices (${savedSnapshots.length})`}
          </span>
          <button
            type="button"
            onClick={() => setShowKeypadInSide((prev) => !prev)}
            className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
              showKeypadInSide
                ? 'bg-black text-white border-black'
                : 'bg-[#E2F2E8] hover:bg-[#D5ECDF] text-[#143D2B] border-[#CBE4D4]'
            }`}
          >
            {showKeypadInSide ? 'Show Pinned' : 'Open Keypad'}
          </button>
        </div>

        {showKeypadInSide ? (
          <StandardKeypadCalculatorPanel compact />
        ) : (
          <SavedSnapshotsList
            snapshots={savedSnapshots}
            currency={currency}
            onLoad={loadSnapshot}
            onDelete={deleteSnapshot}
          />
        )}
      </div>
    </div>
  );
};

export const StandardKeypadCalculatorPanel: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { currency } = useProjects();
  const { setPricingInput, setLayoutMode } = useCalculator();

  const [expression, setExpression] = useState('300*1.20');
  const [tape, setTape] = useState<Array<{ expr: string; result: number }>>([]);

  const liveEval = evaluateSafeExpression(expression);

  const appendChar = (char: string) => {
    setExpression((prev) => {
      if (prev === '0' && /^[0-9]$/.test(char)) return char;
      return prev + char;
    });
  };

  const handleEquals = () => {
    if (liveEval === null) return;
    setTape((prev) => [{ expr: expression, result: liveEval }, ...prev].slice(0, 8));
    setExpression(String(liveEval));
  };

  const handleBackspace = () => {
    setExpression((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  };

  const handleClear = () => {
    setExpression('0');
  };

  const handleSendToBuyingPrice = () => {
    const val = liveEval ?? (Number(expression) || 0);
    if (val >= 0) {
      setPricingInput((p) => ({ ...p, buyingPrice: Math.round(val * 100) / 100 }));
      if (!compact) {
        setLayoutMode('split');
      }
    }
  };

  const buttons = [
    ['C', '(', ')', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['0', '.', '%', '='],
  ];

  return (
    <div className="space-y-3">
      {/* Display Screen */}
      <div className="p-3.5 rounded-2xl bg-[#161918] text-white space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-white/60">
            Site &amp; Cost Calculator
          </span>
          <button
            type="button"
            onClick={handleBackspace}
            className="p-1 rounded-full hover:bg-white/10 text-white/80 cursor-pointer"
            title="Backspace"
          >
            <Delete className="w-3.5 h-3.5" />
          </button>
        </div>
        <input
          type="text"
          value={expression}
          onChange={(e) => setExpression(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleEquals();
            }
          }}
          aria-label="Calculator expression"
          className="w-full bg-transparent text-right text-xs font-mono text-white/75 focus:outline-none tabular-nums"
        />
        <div className="text-right text-xl font-extrabold tabular-nums tracking-tight text-white">
          {liveEval !== null ? liveEval.toLocaleString('en-IN', { maximumFractionDigits: 4 }) : '—'}
        </div>
      </div>

      {/* Keypad Grid (Pastel Customer Enquiries Key Colors) */}
      <div className="grid grid-cols-4 gap-1.5">
        {buttons.flat().map((btn) => {
          const isOp = ['÷', '×', '-', '+', '%'].includes(btn);
          const isEq = btn === '=';
          const isClear = btn === 'C';
          return (
            <button
              key={btn}
              type="button"
              onClick={() => {
                if (isClear) handleClear();
                else if (isEq) handleEquals();
                else appendChar(btn);
              }}
              className={`${compact ? 'h-9' : 'h-10'} rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                isEq
                  ? 'bg-black hover:bg-[#1E1E1E] text-white'
                  : isClear
                  ? 'bg-[#FAE8EC] hover:bg-[#F7DFE5] text-[#7D263A] border border-[#F2D1D9]'
                  : isOp
                  ? 'bg-[#FCF3E1] hover:bg-[#FAF0DA] text-[#5E4A2C] border border-[#F3E5C8]'
                  : 'bg-white hover:bg-[#FAF8F4] text-[#1E2522] border border-[#EAE5DC]'
              }`}
            >
              {btn}
            </button>
          );
        })}
      </div>

      {/* Send Result into Buying Price */}
      <button
        type="button"
        onClick={handleSendToBuyingPrice}
        disabled={liveEval === null}
        className="w-full py-2.5 px-3 rounded-full bg-[#DDF0E4] hover:bg-[#CDE7D7] disabled:opacity-40 text-[#164A31] border border-[#CBE4D4] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <span>Set as Buying Price ({currency}{liveEval !== null ? liveEval.toFixed(2) : '0.00'})</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>

      {/* Recent Tape */}
      {tape.length > 0 && (
        <div className="pt-2 border-t border-[#EAE5DC] space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5E4A2C]">History</span>
            <button
              type="button"
              onClick={() => setTape([])}
              className="text-[11px] font-semibold text-[#7D263A] hover:underline cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="space-y-1 max-h-28 overflow-y-auto">
            {tape.map((item, idx) => (
              <button
                key={`${item.expr}-${idx}`}
                type="button"
                onClick={() => setExpression(String(item.result))}
                className="w-full px-3 py-1.5 rounded-xl bg-[#FAF8F4] hover:bg-[#EFEBFB] border border-[#EAE5DC] flex items-center justify-between text-xs tabular-nums cursor-pointer transition-colors"
              >
                <span className="text-[#6B726E] truncate mr-2">{item.expr}</span>
                <span className="font-extrabold text-[#1E2522] shrink-0">= {item.result}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const SavedSnapshotsList: React.FC<{
  snapshots: SavedPricingSnapshot[];
  currency: string;
  onLoad: (snap: SavedPricingSnapshot) => void;
  onDelete: (id: string) => void;
}> = ({ snapshots, currency, onLoad, onDelete }) => {
  if (snapshots.length === 0) {
    return (
      <div className="p-3.5 rounded-[18px] bg-[#EFEBFB]/50 border border-dashed border-[#DFD8F7] text-center space-y-1">
        <p className="text-xs font-bold text-[#1E143B]">No pinned price comparisons</p>
        <p className="text-[11px] text-[#4E3E78]">
          Save any calculation with the bookmark icon to compare rates side by side.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
      {snapshots.map((snap) => (
        <div
          key={snap.id}
          className="p-2.5 rounded-[16px] bg-white hover:bg-[#FCF3E1]/40 border border-[#EAE5DC] flex items-center justify-between gap-2 transition-colors"
        >
          <button
            type="button"
            onClick={() => onLoad(snap)}
            className="text-left min-w-0 flex-1 cursor-pointer group"
            title="Load these inputs into calculator"
          >
            <div className="text-xs font-bold text-[#1E2522] truncate group-hover:underline">
              {snap.label}
            </div>
            <div className="text-[11px] text-[#5C5344] tabular-nums truncate">
              Buy {formatMoney2(snap.result.baseBuyingPrice, currency)} →{' '}
              <strong className="text-[#1B4D7E]">
                Excl. {formatMoney2(snap.result.sellingPriceExclGst, currency)}
              </strong>{' '}
              →{' '}
              <strong className="text-[#185437]">
                Incl. {formatMoney2(snap.result.sellingPriceInclGst, currency)}
              </strong>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onDelete(snap.id)}
            className="p-1.5 rounded-full text-[#6B726E] hover:text-[#7D263A] hover:bg-[#FAE8EC] transition-colors cursor-pointer shrink-0"
            title="Remove pinned calculation"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
