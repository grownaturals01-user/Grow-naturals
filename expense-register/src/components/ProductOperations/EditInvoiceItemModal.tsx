import React, { useEffect, useMemo, useState } from 'react';
import {
  Columns2,
  Pencil,
  Image as ImageIcon,
  IndianRupee,
  Layers,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  Package,
  Save,
  Sparkles,
  Tag,
  Upload,
  X,
} from 'lucide-react';
import { GalleryCategory, GalleryProduct, GalleryProductImage } from '../../types/gallery';
import { PurchaseInvoice, PurchaseInvoiceLineItem } from '../../types/inventory';
import {
  computeSellingMargin,
  matchInvoiceItemToProducts,
  roundCurrency,
} from '../../data/initialProductOperations';
import { formatRupee } from '../../utils/formatters';

interface EditInvoiceItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: PurchaseInvoice;
  item: PurchaseInvoiceLineItem | null;
  categories: GalleryCategory[];
  products: GalleryProduct[];
  gstViewMode: 'incl' | 'excl';
  onSave: (
    lineId: string,
    patch: Partial<PurchaseInvoiceLineItem>,
    extraNewProductImages?: GalleryProductImage[]
  ) => void;
  onProcessImageFiles: (
    files: FileList | null,
    contextItem: PurchaseInvoiceLineItem
  ) => Promise<GalleryProductImage[]>;
  onOpenVariantsEditor?: (lineId: string) => void;
}

function getGstBreakdown(
  rate: number,
  gstPercent: number,
  taxInclusive: boolean,
  mode: 'incl' | 'excl'
) {
  const r = Number(rate) || 0;
  const g = Math.max(0, Number(gstPercent) || 0);
  const excl = taxInclusive ? roundCurrency(r / (1 + g / 100)) : roundCurrency(r);
  const incl = taxInclusive ? roundCurrency(r) : roundCurrency(r * (1 + g / 100));
  return mode === 'incl'
    ? { primary: incl, secondary: excl, primaryLabel: 'Incl. GST', secondaryLabel: 'Excl. GST' }
    : { primary: excl, secondary: incl, primaryLabel: 'Excl. GST', secondaryLabel: 'Incl. GST' };
}

export const EditInvoiceItemModal: React.FC<EditInvoiceItemModalProps> = ({
  isOpen,
  onClose,
  invoice,
  item,
  categories,
  products,
  gstViewMode,
  onSave,
  onProcessImageFiles,
  onOpenVariantsEditor,
}) => {
  const [modalLayout, setModalLayout] = useState<'split' | 'cards' | 'list'>('split');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const [draft, setDraft] = useState<PurchaseInvoiceLineItem | null>(null);
  const [pendingLinkedImages, setPendingLinkedImages] = useState<GalleryProductImage[]>([]);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);

  useEffect(() => {
    if (isOpen && item) {
      setDraft({ ...item, images: [...(item.images || [])] });
      setPendingLinkedImages([]);
    } else if (!isOpen) {
      setDraft(null);
      setPendingLinkedImages([]);
    }
  }, [isOpen, item]);

  const linkedProduct = useMemo(
    () =>
      draft?.matchedProductId
        ? products.find((p) => p.id === draft.matchedProductId)
        : undefined,
    [draft?.matchedProductId, products]
  );

  // Live preview calculations using the edited quantity/rate/disc/gst/expense share
  const liveCalc = useMemo(() => {
    if (!draft) {
      return {
        taxableLineTotal: 0,
        gstLineAmount: 0,
        lineTotal: 0,
        netUnitPurchase: 0,
        estimatedLandedCost: 0,
      };
    }
    const qty = Math.max(0, Number(draft.quantity) || 0);
    const unitPrice = Math.max(0, Number(draft.unitPrice) || 0);
    const discPct = Math.max(0, Math.min(100, Number(draft.discountPercent) || 0));
    const gstPct = Math.max(0, Math.min(28, Number(draft.gstPercent) || 0));
    const grossLine = qty * unitPrice;
    const discAmt = roundCurrency((grossLine * discPct) / 100);
    const taxableLineTotal = roundCurrency(grossLine - discAmt);
    const gstLineAmount = roundCurrency((taxableLineTotal * gstPct) / 100);
    const lineTotal = roundCurrency(taxableLineTotal + gstLineAmount);
    const netUnitPurchase = qty > 0 ? roundCurrency(taxableLineTotal / qty) : unitPrice;
    const gstPerUnit = qty > 0 ? roundCurrency(gstLineAmount / qty) : 0;
    const expPerUnit = Number(draft.allocatedExpensePerUnit) || 0;
    const estimatedLandedCost = roundCurrency(
      netUnitPurchase + expPerUnit + (draft.isGstRecoverable ? 0 : gstPerUnit)
    );
    return {
      taxableLineTotal,
      gstLineAmount,
      lineTotal,
      netUnitPurchase,
      estimatedLandedCost,
    };
  }, [draft]);

  if (!isOpen || !draft) return null;

  const isConfirmed = invoice.status === 'Confirmed';
  const catObj = categories.find((c) => c.id === draft.categoryId) || categories[0];

  const retailMargin = computeSellingMargin(
    liveCalc.estimatedLandedCost,
    draft.retailPrice,
    draft.gstPercent,
    draft.sellingTaxInclusive
  );
  const wholesaleMargin = computeSellingMargin(
    liveCalc.estimatedLandedCost,
    draft.wholesalePrice,
    draft.gstPercent,
    draft.sellingTaxInclusive
  );
  const retailGst = getGstBreakdown(
    draft.retailPrice,
    draft.gstPercent,
    draft.sellingTaxInclusive,
    gstViewMode
  );
  const wholesaleGst = getGstBreakdown(
    draft.wholesalePrice,
    draft.gstPercent,
    draft.sellingTaxInclusive,
    gstViewMode
  );

  const combinedImages: GalleryProductImage[] = [
    ...(draft.images || []),
    ...(linkedProduct?.images || []).filter(
      (lim) => !(draft.images || []).some((dim) => dim.id === lim.id || dim.dataUrl === lim.dataUrl)
    ),
    ...pendingLinkedImages,
  ];

  const updateDraft = (patch: Partial<PurchaseInvoiceLineItem>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      if (
        patch.quantity !== undefined &&
        patch.showroomQty === undefined &&
        patch.warehouseQty === undefined
      ) {
        const newQty = Math.max(0, Number(patch.quantity) || 0);
        const sr = Math.min(next.showroomQty, newQty);
        next.showroomQty = sr;
        next.warehouseQty = Math.max(0, newQty - sr);
      }
      return next;
    });
  };

  const applyRetailMarkup = (pct: number) => {
    if (liveCalc.estimatedLandedCost <= 0) return;
    updateDraft({
      retailPrice: Math.round(liveCalc.estimatedLandedCost * (1 + pct / 100)),
    });
  };

  const applyWholesaleMarkup = (pct: number) => {
    if (liveCalc.estimatedLandedCost <= 0) return;
    updateDraft({
      wholesalePrice: Math.round(liveCalc.estimatedLandedCost * (1 + pct / 100)),
    });
  };

  const handleAutoMatch = () => {
    const res = matchInvoiceItemToProducts(
      {
        productName: draft.productName,
        productCode: draft.productCode,
        size: draft.size,
        variety: draft.variety,
      },
      products
    );
    updateDraft({
      matchStatus: res.matchStatus,
      matchedProductId: res.matchedProductId,
      matchReason: res.matchReason,
      matchConfidence: res.matchConfidence,
      candidateMatches: res.candidateMatches,
    });
  };

  const handleUploadPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploadingPhotos(true);
    try {
      const processed = await onProcessImageFiles(files, draft);
      if (processed.length === 0) return;
      if (isConfirmed && draft.matchedProductId) {
        setPendingLinkedImages((prev) => [...prev, ...processed]);
      } else {
        const existing = draft.images || [];
        updateDraft({
          images: [
            ...existing,
            ...processed.map((im, idx) => ({
              ...im,
              isCover: existing.length === 0 && idx === 0,
            })),
          ],
        });
      }
    } finally {
      setIsUploadingPhotos(false);
    }
  };

  const handleSaveAndClose = () => {
    onSave(
      draft.lineId,
      {
        ...draft,
        taxableLineTotal: liveCalc.taxableLineTotal,
        gstLineAmount: liveCalc.gstLineAmount,
        lineTotal: liveCalc.lineTotal,
        landedCostPerUnit: liveCalc.estimatedLandedCost,
      },
      pendingLinkedImages.length > 0 ? pendingLinkedImages : undefined
    );
    onClose();
  };

  /* --- Reusable Section Blocks --- */
  const identitySection = (
    <div className="rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold text-[#1e1e24]">
          <Package className="w-4 h-4 text-[#6b5122]" />
          <span>Product Identity &amp; Specifications</span>
        </div>
        <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#ebe4d8] text-[11px] font-bold text-[#1e1e24] cursor-pointer">
          <input
            type="checkbox"
            checked={draft.include}
            onChange={(e) => updateDraft({ include: e.target.checked })}
            className="accent-[#1e1e24]"
          />
          <span>{draft.include ? 'Included in Invoice' : 'Excluded'}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="sm:col-span-2 space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">Product Name *</label>
          <input
            type="text"
            value={draft.productName}
            placeholder="Enter product name"
            onChange={(e) => updateDraft({ productName: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-bold text-[#1e1e24] outline-none focus:border-[#1e1e24]"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">SKU / Product Code</label>
          <input
            type="text"
            value={draft.productCode}
            placeholder="e.g. CP001"
            onChange={(e) => updateDraft({ productCode: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-semibold tabular-nums outline-none focus:border-[#1e1e24]"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">HSN Code</label>
          <input
            type="text"
            value={draft.hsnCode || ''}
            placeholder="e.g. 6914"
            onChange={(e) => updateDraft({ hsnCode: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-semibold tabular-nums outline-none focus:border-[#1e1e24]"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">Size</label>
          <input
            type="text"
            value={draft.size}
            placeholder="e.g. 12 inch / Medium"
            onChange={(e) => updateDraft({ size: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white outline-none focus:border-[#1e1e24]"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">Color</label>
          <input
            type="text"
            value={draft.color}
            placeholder="e.g. White / Terracotta"
            onChange={(e) => updateDraft({ color: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white outline-none focus:border-[#1e1e24]"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">Variety / Material</label>
          <input
            type="text"
            value={draft.variety}
            placeholder="e.g. Fluted Stoneware"
            onChange={(e) => updateDraft({ variety: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white outline-none focus:border-[#1e1e24]"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">Unit</label>
          <input
            type="text"
            value={draft.unit || 'pcs'}
            placeholder="pcs / pots / box"
            onChange={(e) => updateDraft({ unit: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white outline-none focus:border-[#1e1e24]"
          />
        </div>
      </div>
    </div>
  );

  const sellingPricesSection = (
    <div className="rounded-2xl bg-[#f4fbf6] border border-[#bee2cc] p-4 space-y-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold text-[#122b1d]">
          <IndianRupee className="w-4 h-4 text-[#1d5235]" />
          <span>Retail &amp; Wholesale Selling Prices</span>
        </div>

        <button
          type="button"
          onClick={() =>
            updateDraft({ sellingTaxInclusive: !draft.sellingTaxInclusive })
          }
          className={`px-3 py-1 rounded-full border text-[11px] font-extrabold transition-colors whitespace-nowrap ${
            draft.sellingTaxInclusive
              ? 'bg-[#f1edfc] border-[#bca2f0] text-[#341857]'
              : 'bg-[#fbf3e1] border-[#e7cfa2] text-[#5e481b]'
          }`}
        >
          {draft.sellingTaxInclusive
            ? 'Rates are Tax Inclusive (Incl. GST)'
            : 'Rates are + GST Extra (Excl. GST)'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Retail Card */}
        <div className="rounded-2xl bg-white border border-[#bee2cc] p-3.5 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-[#1d5235]">Retail Selling Price (₹)</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                retailMargin.marginOnSellingPct >= 0
                  ? 'bg-[#dcfce7] text-[#15803d]'
                  : 'bg-[#fde7e3] text-[#b43c2a]'
              }`}
            >
              {retailMargin.marginOnSellingPct}% Margin
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#9fd1b2] bg-[#f8fdf9] px-3 py-2 focus-within:border-[#1d5235]">
            <span className="text-base font-black text-[#1d5235]">₹</span>
            <input
              type="number"
              min={0}
              value={draft.retailPrice}
              onChange={(e) =>
                updateDraft({ retailPrice: Math.max(0, Number(e.target.value || 0)) })
              }
              className="w-full text-lg font-black text-[#122b1d] tabular-nums bg-transparent outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#286342] tabular-nums">
            <span>
              {retailGst.primaryLabel}: <strong>{formatRupee(retailGst.primary)}</strong>
            </span>
            <span>
              Profit: <strong>{formatRupee(retailMargin.profitPerUnit)}/u</strong>
            </span>
          </div>

          {liveCalc.estimatedLandedCost > 0 && (
            <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-[#ebf5ee]">
              <span className="text-[10px] font-semibold text-[#57534e] mr-1">Quick +%:</span>
              {[25, 40, 50, 75].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => applyRetailMarkup(pct)}
                  className="px-2 py-0.5 rounded-full bg-[#e9f7ee] hover:bg-[#d2f0dd] border border-[#bee2cc] text-[#1d5235] text-[10px] font-bold"
                >
                  +{pct}%
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Wholesale Card */}
        <div className="rounded-2xl bg-white border border-[#cddff2] p-3.5 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-[#1d4870]">Wholesale Selling Price (₹)</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                wholesaleMargin.marginOnSellingPct >= 0
                  ? 'bg-[#e0f2fe] text-[#0369a1]'
                  : 'bg-[#fde7e3] text-[#b43c2a]'
              }`}
            >
              {wholesaleMargin.marginOnSellingPct}% Margin
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#9dc3e6] bg-[#f7fbff] px-3 py-2 focus-within:border-[#1d4870]">
            <span className="text-base font-black text-[#1d4870]">₹</span>
            <input
              type="number"
              min={0}
              value={draft.wholesalePrice}
              onChange={(e) =>
                updateDraft({ wholesalePrice: Math.max(0, Number(e.target.value || 0)) })
              }
              className="w-full text-lg font-black text-[#142538] tabular-nums bg-transparent outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#285580] tabular-nums">
            <span>
              {wholesaleGst.primaryLabel}: <strong>{formatRupee(wholesaleGst.primary)}</strong>
            </span>
            <span>
              Profit: <strong>{formatRupee(wholesaleMargin.profitPerUnit)}/u</strong>
            </span>
          </div>

          {liveCalc.estimatedLandedCost > 0 && (
            <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-[#e8f1fa]">
              <span className="text-[10px] font-semibold text-[#57534e] mr-1">Quick +%:</span>
              {[15, 22, 30, 45].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => applyWholesaleMarkup(pct)}
                  className="px-2 py-0.5 rounded-full bg-[#eef5fc] hover:bg-[#dcebfa] border border-[#cddff2] text-[#1d4870] text-[10px] font-bold"
                >
                  +{pct}%
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const purchaseCostAndStockSection = (
    <div className="rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold text-[#1e1e24]">
          <Tag className="w-4 h-4 text-[#6b5122]" />
          <span>Purchase Cost, GST &amp; Stock Split</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-bold tabular-nums">
          <span className="px-2.5 py-0.5 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122]">
            Landed: {formatRupee(liveCalc.estimatedLandedCost)}/u
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#eef5fc] border border-[#cddff2] text-[#1d4870]">
            Line: {formatRupee(gstViewMode === 'incl' ? liveCalc.lineTotal : liveCalc.taxableLineTotal)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">Quantity</label>
          <input
            type="number"
            min={0}
            value={draft.quantity}
            onChange={(e) =>
              updateDraft({ quantity: Math.max(0, Number(e.target.value || 0)) })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#cddff2] bg-white font-extrabold text-[#163152] tabular-nums outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">Purchase Rate (₹)</label>
          <input
            type="number"
            min={0}
            value={draft.unitPrice}
            onChange={(e) =>
              updateDraft({ unitPrice: Math.max(0, Number(e.target.value || 0)) })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#ecdab1] bg-white font-extrabold text-[#1e1e24] tabular-nums outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#6b5122]">Discount %</label>
          <input
            type="number"
            min={0}
            max={100}
            value={draft.discountPercent}
            onChange={(e) =>
              updateDraft({
                discountPercent: Math.max(0, Math.min(100, Number(e.target.value || 0))),
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#ecdab1] bg-white font-bold tabular-nums outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#6e2d18]">GST %</label>
          <input
            type="number"
            min={0}
            max={28}
            value={draft.gstPercent}
            onChange={(e) =>
              updateDraft({
                gstPercent: Math.max(0, Math.min(28, Number(e.target.value || 0))),
              })
            }
            className="w-full px-3 py-2 rounded-xl border border-[#f0d1be] bg-white font-bold tabular-nums outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#1d5235]">Showroom Stock</label>
          <input
            type="number"
            min={0}
            max={draft.quantity}
            value={draft.showroomQty}
            onChange={(e) => {
              const sr = Math.max(0, Math.min(draft.quantity, Number(e.target.value || 0)));
              updateDraft({
                showroomQty: sr,
                warehouseQty: Math.max(0, draft.quantity - sr),
              });
            }}
            className="w-full px-3 py-2 rounded-xl border border-[#bee2cc] bg-white font-bold tabular-nums outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#1d4870]">Warehouse Stock</label>
          <input
            type="number"
            min={0}
            max={draft.quantity}
            value={draft.warehouseQty}
            onChange={(e) => {
              const wh = Math.max(0, Math.min(draft.quantity, Number(e.target.value || 0)));
              updateDraft({
                warehouseQty: wh,
                showroomQty: Math.max(0, draft.quantity - wh),
              });
            }}
            className="w-full px-3 py-2 rounded-xl border border-[#cddff2] bg-white font-bold tabular-nums outline-none"
          />
        </div>

        <div className="col-span-2 sm:col-span-1 space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">Batch #</label>
          <input
            type="text"
            value={draft.batchNumber}
            placeholder="Batch number"
            onChange={(e) => updateDraft({ batchNumber: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-semibold tabular-nums outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <label className="inline-flex items-center gap-2 text-[11px] font-bold text-[#1d5235] cursor-pointer">
          <input
            type="checkbox"
            checked={draft.isGstRecoverable}
            onChange={(e) => updateDraft({ isGstRecoverable: e.target.checked })}
            className="accent-emerald-700"
          />
          <span>
            {draft.isGstRecoverable
              ? 'GST Credit Claimable (ITC — not added to landed cost)'
              : 'GST Non-Recoverable (Added to landed cost)'}
          </span>
        </label>
        <span className="text-[11px] font-semibold text-[#6b655e] tabular-nums">
          Alloc Expense: {formatRupee(draft.allocatedExpensePerUnit || 0)}/u
        </span>
      </div>
    </div>
  );

  const categoryMatchAndPhotosSection = (
    <div className="rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold text-[#482a82]">
          <Layers className="w-4 h-4 text-[#482a82]" />
          <span>Category, Master Product Match &amp; Photos</span>
        </div>
        <button
          type="button"
          onClick={handleAutoMatch}
          className="px-2.5 py-1 rounded-full bg-[#f1edfc] hover:bg-[#e5defa] border border-[#d6ccf2] text-[#482a82] text-[10px] font-extrabold inline-flex items-center gap-1"
        >
          <Sparkles className="w-3 h-3" />
          <span>Auto-Match</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">Category</label>
          <select
            value={draft.categoryId}
            onChange={(e) => {
              const nextCat = categories.find((c) => c.id === e.target.value);
              updateDraft({
                categoryId: e.target.value,
                subcategoryId: nextCat?.subcategories[0]?.id || '',
              });
            }}
            className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-semibold outline-none"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-[#57534e]">Subcategory</label>
          <select
            value={draft.subcategoryId}
            onChange={(e) => updateDraft({ subcategoryId: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-semibold outline-none"
          >
            {(catObj?.subcategories || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-bold text-[#482a82]">Master Product Link</label>
        <select
          value={
            draft.matchStatus === 'new'
              ? '__NEW__'
              : draft.matchedProductId || '__NEW__'
          }
          onChange={(e) => {
            const val = e.target.value;
            if (val === '__NEW__') {
              updateDraft({
                matchStatus: 'new',
                matchedProductId: undefined,
                matchReason: 'Create separate new product',
              });
            } else {
              const found = products.find((p) => p.id === val);
              updateDraft({
                matchStatus: 'matched',
                matchedProductId: val,
                categoryId: found?.categoryId || draft.categoryId,
                subcategoryId: found?.subcategoryId || draft.subcategoryId,
                matchReason: found ? `Linked to ${found.name} (${found.sku})` : undefined,
              });
            }
          }}
          className="w-full px-3 py-2 rounded-xl border border-[#d6ccf2] bg-[#f1edfc]/55 font-semibold text-[#2c1952] outline-none"
        >
          <option value="__NEW__">+ Create New Master Product</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              Link: {p.name} ({p.sku} · {p.size || 'Std'})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-bold text-[#57534e]">Notes / Remarks</label>
        <input
          type="text"
          value={draft.confidenceNote || ''}
          placeholder="Optional notes about variant, batch, or pricing"
          onChange={(e) => updateDraft({ confidenceNote: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white outline-none"
        />
      </div>

      {/* Product Photos */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#1e1e24]">
            Product Photos ({combinedImages.length})
          </span>
          <label className="px-3 py-1 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer">
            <Upload className="w-3 h-3" />
            <span>{isUploadingPhotos ? 'Processing...' : '+ Upload Photos'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleUploadPhotos(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {combinedImages.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {combinedImages.map((im) => {
              const isDraftImg = (draft.images || []).some((x) => x.id === im.id);
              const isPendingImg = pendingLinkedImages.some((x) => x.id === im.id);
              return (
                <div
                  key={im.id}
                  className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#e3d7c3] bg-white"
                >
                  <img
                    src={im.dataUrl}
                    alt={im.caption || draft.productName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {(isDraftImg || isPendingImg) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isDraftImg) {
                          updateDraft({
                            images: (draft.images || []).filter((x) => x.id !== im.id),
                          });
                        } else {
                          setPendingLinkedImages((prev) =>
                            prev.filter((x) => x.id !== im.id)
                          );
                        }
                      }}
                      className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center"
                      title="Remove photo"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <label className="rounded-xl border-2 border-dashed border-[#bee2cc] bg-[#e9f7ee]/45 hover:bg-[#e9f7ee]/75 py-4 px-3 flex flex-col items-center justify-center gap-1 text-[#1d5235] cursor-pointer transition-colors">
            <ImageIcon className="w-5 h-5" />
            <span className="text-[11px] font-bold">Click to upload product images</span>
          </label>
        )}
      </div>
    </div>
  );

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center ${
        isExpanded ? 'p-1.5 sm:p-3' : 'p-3 sm:p-5'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white border border-[#ebe4d8] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl transition-all ${
          isExpanded
            ? 'w-full max-w-[97vw] h-[95vh] max-h-[95vh] rounded-[22px]'
            : modalLayout === 'split'
            ? 'max-w-5xl w-full max-h-[90vh] rounded-[26px]'
            : 'max-w-3xl w-full max-h-[90vh] rounded-[26px]'
        }`}
      >
        {/* Modal Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#f0ece5]">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-2xl bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] flex items-center justify-center shrink-0">
              <Pencil className="w-5 h-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                  Edit Extracted Item Details
                </h3>
                {isConfirmed && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900 text-[10px] font-extrabold">
                    Confirmed Invoice · Syncs Product Master &amp; Price History
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6b655e]">
                {invoice.invoiceNumber} · {invoice.supplierName} — Update Retail Price, Wholesale Price, GST, Specs &amp; Stock
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenVariantsEditor && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVariantsEditor(draft.lineId);
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  Edit Product Variants (
                  {draft.combinedVariants?.length || 1})
                </span>
              </button>
            )}
            {/* Multi-Layout Switcher */}
            <div className="inline-flex items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
              <button
                type="button"
                onClick={() => setModalLayout('split')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-colors ${
                  modalLayout === 'split'
                    ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                    : 'text-[#57534e] hover:text-[#1e1e24]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>Split</span>
              </button>
              <button
                type="button"
                onClick={() => setModalLayout('cards')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-colors ${
                  modalLayout === 'cards'
                    ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                    : 'text-[#57534e] hover:text-[#1e1e24]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setModalLayout('list')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-colors ${
                  modalLayout === 'list'
                    ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                    : 'text-[#57534e] hover:text-[#1e1e24]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="px-3 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-xs font-bold flex items-center gap-1 whitespace-nowrap"
            >
              {isExpanded ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span>{isExpanded ? 'Restore' : 'Expand'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-[#f5efe6] text-[#57534e]"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {modalLayout === 'split' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-4">
              {identitySection}
              {categoryMatchAndPhotosSection}
            </div>
            <div className="space-y-4">
              {sellingPricesSection}
              {purchaseCostAndStockSection}
            </div>
          </div>
        ) : modalLayout === 'cards' ? (
          <div
            className={`grid gap-4 ${
              isExpanded ? 'grid-cols-1 lg:grid-cols-2 2xl:grid-cols-2' : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {sellingPricesSection}
            {identitySection}
            {purchaseCostAndStockSection}
            {categoryMatchAndPhotosSection}
          </div>
        ) : (
          <div className="space-y-4">
            {sellingPricesSection}
            {identitySection}
            {purchaseCostAndStockSection}
            {categoryMatchAndPhotosSection}
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#f0ece5]">
          <div className="text-[11px] text-[#6b655e] tabular-nums">
            Retail: <strong className="text-[#1d5235]">{formatRupee(draft.retailPrice)}</strong> · Wholesale:{' '}
            <strong className="text-[#1d4870]">{formatRupee(draft.wholesalePrice)}</strong> · Line:{' '}
            <strong className="text-[#1e1e24]">
              {formatRupee(gstViewMode === 'incl' ? liveCalc.lineTotal : liveCalc.taxableLineTotal)}
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-xs font-bold text-[#1e1e24]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAndClose}
              className="px-5 py-2 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Item Details</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
