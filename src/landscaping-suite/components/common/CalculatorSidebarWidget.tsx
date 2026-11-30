import React, { useEffect, useState } from 'react';
import { useCalculator, CalculatorLayoutMode } from '../../context/CalculatorContext';
import { useProjects } from '../../context/ProjectContext';
import { ModalPortal } from './ModalPortal';
import {
  ProductPricingCalculatorPanel,
  PricingSideSummaryPanel,
  StandardKeypadCalculatorPanel,
  SavedSnapshotsList,
  formatMoney2,
} from './ProductPricingCalculator';
import {
  Calculator,
  Check,
  Columns2,
  Copy,
  Grid3X3,
  Maximize2,
  Minimize2,
  Tag,
  X,
} from 'lucide-react';

export const CalculatorSidebarWidget: React.FC = () => {
  const { currency } = useProjects();
  const {
    isOpen,
    setIsOpen,
    layoutMode,
    setLayoutMode,
    isExpanded,
    toggleExpanded,
    pricingResult,
    targetBinding,
    saveSnapshot,
    savedSnapshots,
    loadSnapshot,
    deleteSnapshot,
    resetPricingToExample,
  } = useCalculator();

  const [footerCopied, setFooterCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, setIsOpen]);

  const handleSelectLayout = (mode: CalculatorLayoutMode) => {
    setLayoutMode(mode);
  };

  const handleFooterPrimaryAction = async () => {
    if (targetBinding?.onApplyPrice) {
      targetBinding.onApplyPrice(pricingResult.sellingPriceInclGst, 'incl', pricingResult);
      setIsOpen(false);
      return;
    }
    try {
      await navigator.clipboard.writeText(pricingResult.sellingPriceInclGst.toFixed(2));
      setFooterCopied(true);
      setTimeout(() => setFooterCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const drawerWidthClass = isExpanded
    ? 'w-full max-w-full rounded-none'
    : layoutMode === 'split'
    ? 'w-full lg:w-[84vw] xl:w-[1140px] max-w-[96vw] sm:rounded-l-[26px]'
    : 'w-full sm:w-[540px] max-w-[96vw] sm:rounded-l-[26px]';

  return (
    <>
      {/* Right-Side Fixed Slide-Over Bar (Pastel Customer Enquiries Aesthetic) */}
      {isOpen && (
        <ModalPortal>
          <div className="no-print fixed inset-0 z-[10050] flex justify-end overflow-hidden animate-fade-in">
            {/* Blurred backdrop showing underlying page on the left */}
            <div
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 bg-[#1E2522]/30 backdrop-blur-sm transition-opacity"
            />

            {/* Slide-Over Panel */}
            <aside
              aria-label="Product Pricing and Calculator Drawer"
              className={`relative h-full bg-[#FAF8F4] z-10 flex flex-col border-l border-[#EAE5DC] shadow-[0_12px_40px_rgba(30,37,34,0.14)] transition-all duration-300 overflow-hidden pb-safe sm:pb-0 animate-slide-in-right ${drawerWidthClass}`}
            >
              {/* Header (Pastel Mint Icon Badge matching Customer Enquiries Operations Summary) */}
              <div className="px-5 sm:px-7 py-4 border-b border-[#EAE5DC] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                {/* Left: Pastel Mint icon + Title & Subtitle */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-[#E5F2EA] border border-[#D3E9DB] text-[#143D2B] flex items-center justify-center shrink-0">
                    <Calculator className="w-4.5 h-4.5 text-[#185437]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#1E2522] truncate">
                      Product Pricing &amp; Calculator
                    </h2>
                    <p className="text-xs text-[#6B726E] font-medium truncate mt-0.5">
                      GST inclusion toggle, Markup / Margin %, expense deduction &amp; live profit summary
                    </p>
                  </div>
                </div>

                {/* Right: Layout Switcher + Expand + Circular Close Button */}
                <div className="flex items-center gap-2 self-end sm:self-center shrink-0 flex-wrap sm:flex-nowrap">
                  <div
                    role="tablist"
                    aria-label="Calculator Layout Modes"
                    className="inline-flex items-center gap-1 bg-[#FAF8F4] border border-[#EAE5DC] p-1 rounded-2xl"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={layoutMode === 'split'}
                      onClick={() => handleSelectLayout('split')}
                      title="2-Pane Multi-Layout with Real-Time Summary"
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        layoutMode === 'split'
                          ? 'bg-black text-white'
                          : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-white'
                      }`}
                    >
                      <Columns2 className="w-3.5 h-3.5" />
                      <span>Multi-Layout</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={layoutMode === 'pricing'}
                      onClick={() => handleSelectLayout('pricing')}
                      title="Compact Single-Column Pricing Calculator"
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        layoutMode === 'pricing'
                          ? 'bg-black text-white'
                          : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-white'
                      }`}
                    >
                      <Tag className="w-3.5 h-3.5" />
                      <span>Compact</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={layoutMode === 'keypad'}
                      onClick={() => handleSelectLayout('keypad')}
                      title="Standard Arithmetic Keypad"
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        layoutMode === 'keypad'
                          ? 'bg-black text-white'
                          : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-white'
                      }`}
                    >
                      <Grid3X3 className="w-3.5 h-3.5" />
                      <span>Keypad</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleExpanded}
                      title={isExpanded ? 'Restore standard drawer width' : 'Expand to full screen'}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isExpanded
                          ? 'bg-[#E2F2E8] text-[#143D2B] border border-[#CBE4D4]'
                          : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-white'
                      }`}
                    >
                      {isExpanded ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close calculator bar"
                    className="w-9 h-9 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[#5C6661] hover:text-[#7D263A] hover:bg-[#FAE8EC] hover:border-[#F2D1D9] flex items-center justify-center transition-colors active:scale-95 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Body: 2-Pane Split in Multi-Layout mode, Single-Pane otherwise */}
              <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
                {/* Left Primary Pane */}
                <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-white">
                  <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-5 sm:py-6 space-y-5">
                    {layoutMode === 'keypad' ? (
                      <div className="max-w-lg mx-auto space-y-5">
                        <StandardKeypadCalculatorPanel />
                        <div className="pt-3 border-t border-[#EAE5DC]">
                          <div className="text-[11px] font-bold tracking-wide text-[#5E4A2C] mb-2">
                            Pinned Product Calculations ({savedSnapshots.length})
                          </div>
                          <SavedSnapshotsList
                            snapshots={savedSnapshots}
                            currency={currency}
                            onLoad={loadSnapshot}
                            onDelete={deleteSnapshot}
                          />
                        </div>
                      </div>
                    ) : (
                      <ProductPricingCalculatorPanel compact={false} />
                    )}

                    {/* When in compact Pricing mode, show summary inline below */}
                    {layoutMode === 'pricing' && (
                      <div className="p-4 sm:p-5 rounded-[22px] bg-[#FAF8F4] border border-[#EAE5DC]">
                        <PricingSideSummaryPanel />
                      </div>
                    )}
                  </div>

                  {/* Clean Sticky Footer Bar (Pastel Secondary Buttons + Solid Black CTA) */}
                  <div className="px-5 sm:px-7 py-4 bg-white border-t border-[#EAE5DC] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
                    <button
                      type="button"
                      onClick={() => {
                        resetPricingToExample();
                      }}
                      className="px-4 py-2 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#E6DFD3] text-xs font-bold text-[#3B423D] transition-colors cursor-pointer"
                    >
                      Reset Calculator
                    </button>

                    <div className="flex items-center gap-2.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => saveSnapshot()}
                        className="px-4 py-2.5 rounded-full bg-[#DDF0E4] hover:bg-[#CDE7D7] border border-[#CBE4D4] text-xs font-bold text-[#164A31] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Pin &amp; Save Preset
                      </button>

                      <button
                        type="button"
                        onClick={handleFooterPrimaryAction}
                        className="px-5 py-2.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs whitespace-nowrap tabular-nums"
                      >
                        {targetBinding?.onApplyPrice ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>
                              Apply Price ({formatMoney2(pricingResult.sellingPriceInclGst, currency)})
                            </span>
                          </>
                        ) : footerCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#A7E3BF]" />
                            <span>Copied Selling Price!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>
                              Copy Selling Price ({formatMoney2(pricingResult.sellingPriceInclGst, currency)})
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Contextual Warm Cream Summary Pane */}
                {layoutMode === 'split' && (
                  <aside className="w-full lg:w-[340px] xl:w-[380px] shrink-0 bg-[#FAF8F4] border-t lg:border-t-0 lg:border-l border-[#EAE5DC] overflow-y-auto overscroll-contain p-5 sm:p-6">
                    <PricingSideSummaryPanel />
                  </aside>
                )}
              </div>
            </aside>
          </div>
        </ModalPortal>
      )}
    </>
  );
};
