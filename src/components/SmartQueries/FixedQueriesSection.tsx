import React from 'react';
import {
  Sparkles,
  HelpCircle,
  ChevronRight,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  SECTION_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
} from '../../utils/cardTheme';

export const FixedQueriesSection: React.FC = () => {
  const { openFixedQuery } = useFinance();

  return (
    <div className={SECTION_CARD}>
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                Fixed Financial Queries &amp; Instant Insights
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]">
                8 Fixed Presets
              </span>
            </div>
            <p className="text-xs text-[#6b655e]">
              Click any question to view full mathematical calculations, breakdowns, itemized logs &amp; actions
            </p>
          </div>
        </div>

        <button
          onClick={() => openFixedQuery('spend_this_month')}
          className={`${DARK_CTA_PILL} flex items-center gap-1.5 self-start sm:self-auto`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#fbf3e1]" />
          <span>Open Diagnostics Page</span>
          <ChevronRight className="w-3.5 h-3.5 opacity-75" />
        </button>
      </div>
    </div>
  );
};
