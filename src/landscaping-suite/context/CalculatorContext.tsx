import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type CalculatorLayoutMode = 'pricing' | 'keypad' | 'split';
export type GstInclusionMode = 'excluding' | 'including';
export type ProfitPercentMode = 'markup' | 'margin';
export type ExpenseMode = 'amount' | 'percent';

export interface ProductPricingInput {
  buyingPrice: number;
  gstPercent: number;
  gstMode: GstInclusionMode;
  percentMode: ProfitPercentMode;
  percentValue: number;
  expenseMode: ExpenseMode;
  expenseValue: number;
}

export interface ProductPricingResult {
  rawBuyingPrice: number;
  baseBuyingPrice: number; // Buying price excluding GST
  inputGstAmount: number;
  buyingPriceInclGst: number;
  gstPercent: number;
  gstMode: GstInclusionMode;
  percentMode: ProfitPercentMode;
  percentValue: number;
  expenseMode: ExpenseMode;
  expenseValue: number;
  expenseAmount: number;
  sellingPriceExclGst: number;
  outputGstAmount: number;
  sellingPriceInclGst: number;
  grossProfitAmount: number;
  profitAmount: number; // Net profit after expenses
  netGstPayable: number;
  effectiveMarkupPercent: number;
  effectiveMarginPercent: number;
  netMarginPercent: number;
  isMarginInvalid: boolean;
}

export interface SavedPricingSnapshot {
  id: string;
  label: string;
  createdAt: string;
  input: ProductPricingInput;
  result: ProductPricingResult;
}

export interface CalculatorTargetBinding {
  itemName?: string;
  unit?: string;
  onApplyPrice?: (price: number, priceType: 'excl' | 'incl', result: ProductPricingResult) => void;
}

export function roundCurrency2(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function calculateProductPricing(input: ProductPricingInput): ProductPricingResult {
  const rawBuyingPrice = Math.max(0, Number(input.buyingPrice) || 0);
  const gstPercent = Math.max(0, Number(input.gstPercent) || 0);
  const percentValue = Number(input.percentValue) || 0;
  const expenseValue = Math.max(0, Number(input.expenseValue) || 0);
  const expenseMode: ExpenseMode = input.expenseMode === 'percent' ? 'percent' : 'amount';
  const gstFactor = 1 + gstPercent / 100;

  let baseBuyingPrice = rawBuyingPrice;
  let buyingPriceInclGst = rawBuyingPrice;
  let inputGstAmount = 0;

  if (input.gstMode === 'excluding') {
    baseBuyingPrice = rawBuyingPrice;
    inputGstAmount = baseBuyingPrice * (gstPercent / 100);
    buyingPriceInclGst = baseBuyingPrice + inputGstAmount;
  } else {
    buyingPriceInclGst = rawBuyingPrice;
    baseBuyingPrice = gstFactor > 0 ? rawBuyingPrice / gstFactor : rawBuyingPrice;
    inputGstAmount = buyingPriceInclGst - baseBuyingPrice;
  }

  let sellingPriceExclGst = 0;
  let grossProfitAmount = 0;
  let effectiveMarkupPercent = 0;
  let effectiveMarginPercent = 0;
  let isMarginInvalid = false;

  if (input.percentMode === 'markup') {
    sellingPriceExclGst = baseBuyingPrice * (1 + percentValue / 100);
    grossProfitAmount = sellingPriceExclGst - baseBuyingPrice;
    effectiveMarkupPercent = percentValue;
    effectiveMarginPercent =
      sellingPriceExclGst > 0 ? (grossProfitAmount / sellingPriceExclGst) * 100 : 0;
  } else {
    if (percentValue >= 100) {
      isMarginInvalid = true;
      sellingPriceExclGst = 0;
      grossProfitAmount = 0;
      effectiveMarkupPercent = 0;
      effectiveMarginPercent = percentValue;
    } else {
      const divisor = 1 - percentValue / 100;
      sellingPriceExclGst = divisor > 0 ? baseBuyingPrice / divisor : 0;
      grossProfitAmount = sellingPriceExclGst - baseBuyingPrice;
      effectiveMarginPercent = percentValue;
      effectiveMarkupPercent =
        baseBuyingPrice > 0 ? (grossProfitAmount / baseBuyingPrice) * 100 : 0;
    }
  }

  const expenseAmount =
    expenseMode === 'percent'
      ? baseBuyingPrice * (expenseValue / 100)
      : expenseValue;
  const profitAmount = isMarginInvalid ? 0 : grossProfitAmount - expenseAmount;
  const netMarginPercent =
    sellingPriceExclGst > 0 ? (profitAmount / sellingPriceExclGst) * 100 : 0;

  const outputGstAmount = sellingPriceExclGst * (gstPercent / 100);
  const sellingPriceInclGst = sellingPriceExclGst + outputGstAmount;
  const netGstPayable = outputGstAmount - inputGstAmount;

  return {
    rawBuyingPrice: roundCurrency2(rawBuyingPrice),
    baseBuyingPrice: roundCurrency2(baseBuyingPrice),
    inputGstAmount: roundCurrency2(inputGstAmount),
    buyingPriceInclGst: roundCurrency2(buyingPriceInclGst),
    gstPercent: roundCurrency2(gstPercent),
    gstMode: input.gstMode,
    percentMode: input.percentMode,
    percentValue: roundCurrency2(percentValue),
    expenseMode,
    expenseValue: roundCurrency2(expenseValue),
    expenseAmount: roundCurrency2(expenseAmount),
    sellingPriceExclGst: roundCurrency2(sellingPriceExclGst),
    outputGstAmount: roundCurrency2(outputGstAmount),
    sellingPriceInclGst: roundCurrency2(sellingPriceInclGst),
    grossProfitAmount: roundCurrency2(grossProfitAmount),
    profitAmount: roundCurrency2(profitAmount),
    netGstPayable: roundCurrency2(netGstPayable),
    effectiveMarkupPercent: roundCurrency2(effectiveMarkupPercent),
    effectiveMarginPercent: roundCurrency2(effectiveMarginPercent),
    netMarginPercent: roundCurrency2(netMarginPercent),
    isMarginInvalid,
  };
}

interface CalculatorContextType {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggleOpen: () => void;
  layoutMode: CalculatorLayoutMode;
  setLayoutMode: (mode: CalculatorLayoutMode) => void;
  isExpanded: boolean;
  setIsExpanded: (expanded: boolean) => void;
  toggleExpanded: () => void;
  pricingInput: ProductPricingInput;
  setPricingInput: React.Dispatch<React.SetStateAction<ProductPricingInput>>;
  pricingResult: ProductPricingResult;
  targetBinding: CalculatorTargetBinding | null;
  clearTargetBinding: () => void;
  openCalculator: (options?: {
    layout?: CalculatorLayoutMode;
    buyingPrice?: number;
    gstPercent?: number;
    gstMode?: GstInclusionMode;
    percentMode?: ProfitPercentMode;
    percentValue?: number;
    itemName?: string;
    unit?: string;
    onApplyPrice?: (price: number, priceType: 'excl' | 'incl', result: ProductPricingResult) => void;
  }) => void;
  savedSnapshots: SavedPricingSnapshot[];
  saveSnapshot: (label?: string) => void;
  loadSnapshot: (snapshot: SavedPricingSnapshot) => void;
  deleteSnapshot: (id: string) => void;
  resetPricingToExample: () => void;
}

const DEFAULT_PRICING_INPUT: ProductPricingInput = {
  buyingPrice: 0,
  gstPercent: 18,
  gstMode: 'excluding',
  percentMode: 'markup',
  percentValue: 0,
  expenseMode: 'amount',
  expenseValue: 0,
};

const STORAGE_KEY_PREFS = 'tf_calculator_prefs_v2';
const STORAGE_KEY_SNAPSHOTS = 'tf_calculator_snapshots_v1';

const CalculatorContext = createContext<CalculatorContextType | undefined>(undefined);

export const CalculatorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);

  const [layoutMode, setLayoutMode] = useState<CalculatorLayoutMode>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PREFS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.layoutMode === 'pricing' || parsed.layoutMode === 'keypad' || parsed.layoutMode === 'split') {
          return parsed.layoutMode;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return 'split';
  });

  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PREFS);
      if (raw) {
        return Boolean(JSON.parse(raw).isExpanded);
      }
    } catch {
      // Ignore storage errors
    }
    return false;
  });

  const [pricingInput, setPricingInput] = useState<ProductPricingInput>(() => {
    try {
      const PURGE_CALC_KEY = 'tf_purge_calculator_seed_v2';
      if (!localStorage.getItem(PURGE_CALC_KEY)) {
        localStorage.removeItem(STORAGE_KEY_PREFS);
        localStorage.removeItem(STORAGE_KEY_SNAPSHOTS);
        localStorage.setItem(PURGE_CALC_KEY, 'true');
        return DEFAULT_PRICING_INPUT;
      }
      const raw = localStorage.getItem(STORAGE_KEY_PREFS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.pricingInput && typeof parsed.pricingInput.buyingPrice === 'number') {
          return {
            buyingPrice: parsed.pricingInput.buyingPrice,
            gstPercent: parsed.pricingInput.gstPercent ?? 18,
            gstMode: parsed.pricingInput.gstMode === 'including' ? 'including' : 'excluding',
            percentMode: parsed.pricingInput.percentMode === 'margin' ? 'margin' : 'markup',
            percentValue: parsed.pricingInput.percentValue ?? 0,
            expenseMode: parsed.pricingInput.expenseMode === 'percent' ? 'percent' : 'amount',
            expenseValue: parsed.pricingInput.expenseValue ?? 0,
          };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_PRICING_INPUT;
  });

  const [savedSnapshots, setSavedSnapshots] = useState<SavedPricingSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SNAPSHOTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [targetBinding, setTargetBinding] = useState<CalculatorTargetBinding | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_PREFS,
        JSON.stringify({ layoutMode, isExpanded, pricingInput })
      );
    } catch {
      // Ignore storage errors
    }
  }, [layoutMode, isExpanded, pricingInput]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SNAPSHOTS, JSON.stringify(savedSnapshots.slice(0, 15)));
    } catch {
      // Ignore storage errors
    }
  }, [savedSnapshots]);

  const pricingResult = calculateProductPricing(pricingInput);

  const toggleOpen = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const toggleExpanded = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const clearTargetBinding = useCallback(() => {
    setTargetBinding(null);
  }, []);

  const openCalculator = useCallback(
    (options?: {
      layout?: CalculatorLayoutMode;
      buyingPrice?: number;
      gstPercent?: number;
      gstMode?: GstInclusionMode;
      percentMode?: ProfitPercentMode;
      percentValue?: number;
      itemName?: string;
      unit?: string;
      onApplyPrice?: (price: number, priceType: 'excl' | 'incl', result: ProductPricingResult) => void;
    }) => {
      if (options?.layout) {
        setLayoutMode((prev) => (prev === 'keypad' ? 'split' : prev));
      }

      if (
        options?.buyingPrice !== undefined ||
        options?.gstPercent !== undefined ||
        options?.gstMode !== undefined ||
        options?.percentMode !== undefined ||
        options?.percentValue !== undefined
      ) {
        setPricingInput((prev) => ({
          ...prev,
          buyingPrice: options.buyingPrice !== undefined ? options.buyingPrice : prev.buyingPrice,
          gstPercent: options.gstPercent !== undefined ? options.gstPercent : prev.gstPercent,
          gstMode: options.gstMode !== undefined ? options.gstMode : prev.gstMode,
          percentMode: options.percentMode !== undefined ? options.percentMode : prev.percentMode,
          percentValue: options.percentValue !== undefined ? options.percentValue : prev.percentValue,
        }));
      }

      if (options?.itemName || options?.onApplyPrice) {
        setTargetBinding({
          itemName: options.itemName,
          unit: options.unit,
          onApplyPrice: options.onApplyPrice,
        });
      } else {
        setTargetBinding(null);
      }

      setIsOpen(true);
    },
    []
  );

  const saveSnapshot = useCallback(
    (label?: string) => {
      const currentResult = calculateProductPricing(pricingInput);
      const next: SavedPricingSnapshot = {
        id: `calc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label:
          (label || '').trim() ||
          targetBinding?.itemName ||
          `Calc (${pricingInput.percentValue}% ${pricingInput.percentMode})`,
        createdAt: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        input: { ...pricingInput },
        result: currentResult,
      };
      setSavedSnapshots((prev) => [next, ...prev].slice(0, 15));
    },
    [pricingInput, targetBinding?.itemName]
  );

  const loadSnapshot = useCallback((snapshot: SavedPricingSnapshot) => {
    setPricingInput({
      ...DEFAULT_PRICING_INPUT,
      ...snapshot.input,
      expenseMode: snapshot.input.expenseMode === 'percent' ? 'percent' : 'amount',
      expenseValue: snapshot.input.expenseValue ?? 0,
    });
  }, []);

  const deleteSnapshot = useCallback((id: string) => {
    setSavedSnapshots((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const resetPricingToExample = useCallback(() => {
    setPricingInput(DEFAULT_PRICING_INPUT);
  }, []);

  return (
    <CalculatorContext.Provider
      value={{
        isOpen,
        setIsOpen,
        toggleOpen,
        layoutMode,
        setLayoutMode,
        isExpanded,
        setIsExpanded,
        toggleExpanded,
        pricingInput,
        setPricingInput,
        pricingResult,
        targetBinding,
        clearTargetBinding,
        openCalculator,
        savedSnapshots,
        saveSnapshot,
        loadSnapshot,
        deleteSnapshot,
        resetPricingToExample,
      }}
    >
      {children}
    </CalculatorContext.Provider>
  );
};

export function useCalculator() {
  const context = useContext(CalculatorContext);
  if (!context) {
    throw new Error('useCalculator must be used within a CalculatorProvider');
  }
  return context;
}
