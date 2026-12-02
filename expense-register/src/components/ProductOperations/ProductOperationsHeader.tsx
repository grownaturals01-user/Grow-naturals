import React from 'react';
import {
  FileSpreadsheet,
  PackageCheck,
  TrendingUp,
  Images,
  Archive,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { loadPurchaseInvoices } from '../../data/initialProductOperations';
import { SECTION_CARD } from '../../utils/cardTheme';

export type OperationsScreenId =
  | 'purchase-invoices'
  | 'uploaded-invoices'
  | 'product-master'
  | 'price-history'
  | 'product-gallery';

interface ProductOperationsHeaderProps {
  currentScreen: OperationsScreenId;
  title?: string;
  subtitle?: string;
  draftInvoiceCount?: number;
  storedInvoicesCount?: number;
  needsPhotoCount?: number;
  totalProductsCount?: number;
  totalBatchesCount?: number;
  rightActions?: React.ReactNode;
}

export const ProductOperationsHeader: React.FC<ProductOperationsHeaderProps> = ({
  currentScreen,
  draftInvoiceCount = 0,
  storedInvoicesCount,
  needsPhotoCount = 0,
  totalProductsCount = 0,
  totalBatchesCount = 0,
}) => {
  const { setActiveTab } = useFinance();
  const resolvedStoredCount =
    storedInvoicesCount !== undefined
      ? storedInvoicesCount
      : loadPurchaseInvoices().length;

  const screens: Array<{
    id: OperationsScreenId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
    countNote?: string;
  }> = [
    {
      id: 'purchase-invoices',
      label: 'Purchase Invoices',
      icon: FileSpreadsheet,
      count: draftInvoiceCount > 0 ? draftInvoiceCount : undefined,
      countNote: draftInvoiceCount > 0 ? 'review' : undefined,
    },
    {
      id: 'uploaded-invoices',
      label: 'Stored Invoices',
      icon: Archive,
      count: resolvedStoredCount > 0 ? resolvedStoredCount : undefined,
    },
    {
      id: 'product-master',
      label: 'Product Master',
      icon: PackageCheck,
      count: totalProductsCount > 0 ? totalProductsCount : undefined,
    },
    {
      id: 'price-history',
      label: 'Price & Batch History',
      icon: TrendingUp,
      count: totalBatchesCount > 0 ? totalBatchesCount : undefined,
    },
    {
      id: 'product-gallery',
      label: 'Product Gallery',
      icon: Images,
      count: needsPhotoCount > 0 ? needsPhotoCount : undefined,
      countNote: needsPhotoCount > 0 ? 'no photo' : undefined,
    },
  ];

  return (
    <div className="space-y-3 mb-5">
      {/* Connected 4-Screen Segmented Switcher */}
      <div className={`${SECTION_CARD} !p-3.5 sm:!p-4 !space-y-3`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-[#faf7f2] border border-[#ebe4d8] rounded-full overflow-x-auto">
            {screens.map((scr) => {
              const Icon = scr.icon;
              const isActive = currentScreen === scr.id;
              return (
                <button
                  key={scr.id}
                  type="button"
                  onClick={() => setActiveTab(scr.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#111115] text-white shadow-2xs'
                      : 'text-[#6b655e] hover:text-[#1e1e24] hover:bg-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{scr.label}</span>
                  {scr.count !== undefined && (
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        isActive ? 'text-[#fbf3e1]/90' : 'text-[#78716c]'
                      }`}
                    >
                      ({scr.count}
                      {scr.countNote ? ` ${scr.countNote}` : ''})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
