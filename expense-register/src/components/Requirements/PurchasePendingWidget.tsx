import React, { useMemo, useState } from 'react';
import { ShoppingBag, ArrowUpRight, Clock, Truck, Layers } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { loadRequirements } from '../../data/initialRequirements';
import {
  DARK_CTA_PILL,
  HEADER_ICON_BOX,
  PASTEL_KPI_THEMES,
  SECTION_CARD,
} from '../../utils/cardTheme';

export const PurchasePendingWidget: React.FC = () => {
  const { setActiveTab } = useFinance();
  const [requirements] = useState(() => loadRequirements());

  const stats = useMemo(() => {
    const flat = requirements.flatMap((r) => r.items);
    const pendingItems = flat.filter((i) => i.status === 'Pending');
    const sourcingItems = flat.filter((i) => i.status === 'Sourcing');

    const groupKeys = new Set(
      [...pendingItems, ...sourcingItems].map((item) =>
        [
          item.productName.trim().toLowerCase(),
          item.size.trim().toLowerCase(),
          item.color.trim().toLowerCase(),
          item.variety.trim().toLowerCase(),
        ].join('|')
      )
    );

    const totalUnits = [...pendingItems, ...sourcingItems].reduce(
      (sum, i) => sum + i.quantity,
      0
    );

    return {
      pendingCount: pendingItems.length,
      sourcingCount: sourcingItems.length,
      compatibleGroups: groupKeys.size,
      totalUnits,
    };
  }, [requirements]);

  const handleOpenPurchasePending = () => {
    try {
      sessionStorage.setItem('gn_req_initial_section', 'purchase-pending');
    } catch {
      // ignore storage errors
    }
    setActiveTab('customer-requirements');
  };

  return (
    <div className={SECTION_CARD}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#1e1e24]">Purchase Pending</h2>
            <p className="text-xs text-[#6b655e]">
              Pending product requests &amp; items awaiting supplier sourcing
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenPurchasePending}
          className={`${DARK_CTA_PILL} flex items-center gap-1.5 self-start sm:self-auto`}
        >
          <span>View Purchase Pending List</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div
          onClick={handleOpenPurchasePending}
          className={`cursor-pointer ${PASTEL_KPI_THEMES.cream.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2.5`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center`}>
              <Clock className="w-4 h-4" />
            </div>
            <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
          </div>
          <div>
            <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title}`}>Pending Requests</div>
            <div className={`text-2xl font-black ${PASTEL_KPI_THEMES.cream.value} tabular-nums mt-0.5`}>
              {stats.pendingCount}
            </div>
          </div>
        </div>

        <div
          onClick={handleOpenPurchasePending}
          className={`cursor-pointer ${PASTEL_KPI_THEMES.sky.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2.5`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center`}>
              <Truck className="w-4 h-4" />
            </div>
            <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
          </div>
          <div>
            <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.sky.title}`}>Awaiting Sourcing</div>
            <div className={`text-2xl font-black ${PASTEL_KPI_THEMES.sky.value} tabular-nums mt-0.5`}>
              {stats.sourcingCount}
            </div>
          </div>
        </div>

        <div
          onClick={handleOpenPurchasePending}
          className={`cursor-pointer ${PASTEL_KPI_THEMES.lavender.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2.5`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.lavender.iconCircle} flex items-center justify-center`}>
              <Layers className="w-4 h-4" />
            </div>
            <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
          </div>
          <div>
            <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.lavender.title}`}>
              Compatible Groups ({stats.totalUnits} units)
            </div>
            <div className={`text-2xl font-black ${PASTEL_KPI_THEMES.lavender.value} tabular-nums mt-0.5`}>
              {stats.compatibleGroups}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
