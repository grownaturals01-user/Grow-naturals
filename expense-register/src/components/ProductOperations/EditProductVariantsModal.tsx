import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  History,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Minimize2,
  Palette,
  Plus,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  buildVariantsFromInvoiceLine,
  computeSellingMargin,
  findDuplicateVariantColorKeys,
  roundCurrency,
} from '../../data/initialProductOperations';
import { GalleryProduct, GalleryProductImage } from '../../types/gallery';
import {
  CombinedInvoiceVariant,
  PurchaseBatchRecord,
  PurchaseInvoice,
  PurchaseInvoiceLineItem,
} from '../../types/inventory';
import { formatDateDisplay, formatRupee } from '../../utils/formatters';

interface EditProductVariantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: PurchaseInvoice;
  item: PurchaseInvoiceLineItem | null;
  products: GalleryProduct[];
  purchaseBatches: PurchaseBatchRecord[];
  onSaveVariants: (params: {
    lineId: string;
    parentProductName: string;
    variants: CombinedInvoiceVariant[];
  }) => void;
  onProcessImageFiles: (
    files: FileList | null,
    contextItem: PurchaseInvoiceLineItem
  ) => Promise<GalleryProductImage[]>;
}

export const EditProductVariantsModal: React.FC<EditProductVariantsModalProps> = ({
  isOpen,
  onClose,
  invoice,
  item,
  products,
  purchaseBatches,
  onSaveVariants,
  onProcessImageFiles,
}) => {
  const [parentProductName, setParentProductName] = useState<string>('');
  const [variants, setVariants] = useState<CombinedInvoiceVariant[]>([]);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [showAuditRefs, setShowAuditRefs] = useState<boolean>(false);
  const [uploadingVariantId, setUploadingVariantId] = useState<string | null>(null);

  // Add color form state
  const [newColor, setNewColor] = useState<string>('');
  const [newSize, setNewSize] = useState<string>('');
  const [newSku, setNewSku] = useState<string>('');
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !item) return;
    setParentProductName(item.productName || '');
    const initialVars = buildVariantsFromInvoiceLine(item, invoice);
    // If parent has images and single variant had none, keep them visible cleanly
    setVariants(initialVars);
    setNewColor('');
    setNewSize(initialVars[0]?.size || item.size || 'Standard');
    setNewSku('');
    setAddError(null);
    setConfirmRemoveId(null);
  }, [isOpen, item, invoice]);

  const linkedProduct = useMemo(
    () =>
      item?.matchedProductId
        ? products.find((p) => p.id === item.matchedProductId)
        : undefined,
    [item?.matchedProductId, products]
  );

  const productBatches = useMemo(() => {
    if (!item?.matchedProductId) return [];
    return purchaseBatches.filter((b) => b.productId === item.matchedProductId);
  }, [item?.matchedProductId, purchaseBatches]);

  const duplicateColorLabels = useMemo(
    () => findDuplicateVariantColorKeys(variants),
    [variants]
  );

  const emptyColorExists = useMemo(
    () => variants.some((v) => !v.color.trim()),
    [variants]
  );

  const totals = useMemo(() => {
    const totalQty = variants.reduce((s, v) => s + (Number(v.quantity) || 0), 0);
    const totalSr = variants.reduce((s, v) => s + (Number(v.showroomQty) || 0), 0);
    const totalWh = variants.reduce((s, v) => s + (Number(v.warehouseQty) || 0), 0);
    const totalTaxable = variants.reduce((s, v) => {
      const q = Math.max(0, Number(v.quantity) || 0);
      const r = Math.max(0, Number(v.unitPrice) || 0);
      const d = Math.max(0, Math.min(100, Number(v.discountPercent) || 0));
      return s + roundCurrency(q * r * (1 - d / 100));
    }, 0);
    const totalRetail = variants.reduce(
      (s, v) => s + (Number(v.quantity) || 0) * (Number(v.retailPrice) || 0),
      0
    );
    const totalWholesale = variants.reduce(
      (s, v) => s + (Number(v.quantity) || 0) * (Number(v.wholesalePrice) || 0),
      0
    );
    const uniqueSizes = Array.from(
      new Set(variants.map((v) => v.size.trim()).filter(Boolean))
    );
    const uniqueColors = Array.from(
      new Set(variants.map((v) => v.color.trim()).filter(Boolean))
    );
    return {
      totalQty,
      totalSr,
      totalWh,
      totalTaxable,
      totalRetail,
      totalWholesale,
      uniqueSizes,
      uniqueColors,
    };
  }, [variants]);

  if (!isOpen || !item) return null;

  const isConfirmed = invoice.status === 'Confirmed';

  const getEstimatedLandedCost = (v: CombinedInvoiceVariant) => {
    const netUnit = roundCurrency(
      (Number(v.unitPrice) || 0) * (1 - Math.max(0, Math.min(100, Number(v.discountPercent) || 0)) / 100)
    );
    const expPct = Number(invoice.expensePercent) || 0;
    const allocExp =
      v.allocatedExpensePerUnit !== undefined
        ? Number(v.allocatedExpensePerUnit) || 0
        : roundCurrency((netUnit * expPct) / 100);
    const nonRecoverableGstPerUnit = item.isGstRecoverable
      ? 0
      : roundCurrency((netUnit * (item.gstPercent || 0)) / 100);
    return roundCurrency(netUnit + allocExp + nonRecoverableGstPerUnit);
  };

  const updateVariant = (
    variantId: string,
    patch: Partial<CombinedInvoiceVariant>
  ) => {
    setVariants((prev) =>
      prev.map((v) => {
        if (v.variantId !== variantId) return v;
        const next = { ...v, ...patch };
        if (
          patch.quantity !== undefined &&
          patch.showroomQty === undefined &&
          patch.warehouseQty === undefined
        ) {
          const qty = Math.max(0, Number(patch.quantity) || 0);
          const sr = Math.min(next.showroomQty, qty);
          next.showroomQty = sr;
          next.warehouseQty = Math.max(0, qty - sr);
        } else if (patch.showroomQty !== undefined && patch.warehouseQty === undefined) {
          const sr = Math.max(0, Math.min(next.quantity, Number(patch.showroomQty) || 0));
          next.showroomQty = sr;
          next.warehouseQty = Math.max(0, next.quantity - sr);
        } else if (patch.warehouseQty !== undefined && patch.showroomQty === undefined) {
          const wh = Math.max(0, Math.min(next.quantity, Number(patch.warehouseQty) || 0));
          next.warehouseQty = wh;
          next.showroomQty = Math.max(0, next.quantity - wh);
        }
        return next;
      })
    );
  };

  const handleAddVariant = () => {
    const colorClean = newColor.trim();
    const sizeClean = newSize.trim() || item.size || 'Standard';
    if (!colorClean) {
      setAddError('Enter a color name before adding a variant.');
      return;
    }

    const exists = variants.some(
      (v) =>
        (v.size || 'Standard').trim().toLowerCase() === sizeClean.toLowerCase() &&
        v.color.trim().toLowerCase() === colorClean.toLowerCase()
    );
    if (exists) {
      setAddError(
        `Color "${colorClean}" for size "${sizeClean}" already exists. Duplicate color variants are not allowed.`
      );
      return;
    }

    const template = variants[variants.length - 1] || variants[0];
    const autoSku =
      newSku.trim() ||
      (item.productCode
        ? `${item.productCode}-${colorClean.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase()}`
        : '');

    const created: CombinedInvoiceVariant = {
      variantId: `var-${item.lineId}-${Date.now()}`,
      color: colorClean,
      size: sizeClean,
      variety: template?.variety || item.variety || undefined,
      sku: autoSku,
      quantity: template?.quantity ?? 0,
      showroomQty: template?.showroomQty ?? 0,
      warehouseQty: template?.warehouseQty ?? 0,
      unitPrice: template?.unitPrice ?? item.unitPrice ?? 0,
      discountPercent: template?.discountPercent ?? item.discountPercent ?? 0,
      allocatedExpensePerUnit: template?.allocatedExpensePerUnit,
      retailPrice: template?.retailPrice ?? item.retailPrice ?? 0,
      wholesalePrice: template?.wholesalePrice ?? item.wholesalePrice ?? 0,
      batchNumber:
        template?.batchNumber
          ? `${template.batchNumber}-V${variants.length + 1}`
          : item.batchNumber || `B-${invoice.invoiceDate.replace(/-/g, '').slice(2)}-${variants.length + 1}`,
      supplierName: invoice.supplierName,
      invoiceNumber: invoice.invoiceNumber,
      sourceLineId: item.lineId,
      images: [],
    };

    setVariants((prev) => [...prev, created]);
    setNewColor('');
    setNewSku('');
    setAddError(null);
  };

  const handleRemoveVariant = (variantId: string) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((v) => v.variantId !== variantId));
    setConfirmRemoveId(null);
  };

  const handleVariantImageUpload = async (
    variantId: string,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    setUploadingVariantId(variantId);
    try {
      const processed = await onProcessImageFiles(files, item);
      if (processed.length === 0) return;
      setVariants((prev) =>
        prev.map((v) => {
          if (v.variantId !== variantId) return v;
          const existing = v.images || [];
          return {
            ...v,
            images: [
              ...existing,
              ...processed.map((im, idx) => ({
                ...im,
                id: `${im.id}-${variantId}`,
                caption: `${parentProductName || item.productName} · ${v.color}`,
                isCover: existing.length === 0 && idx === 0,
              })),
            ],
          };
        })
      );
    } finally {
      setUploadingVariantId(null);
    }
  };

  const handleSetVariantCoverImage = (variantId: string, imageId: string) => {
    setVariants((prev) =>
      prev.map((v) => {
        if (v.variantId !== variantId) return v;
        return {
          ...v,
          images: (v.images || []).map((im) => ({
            ...im,
            isCover: im.id === imageId,
          })),
        };
      })
    );
  };

  const handleRemoveVariantImage = (variantId: string, imageId: string) => {
    setVariants((prev) =>
      prev.map((v) => {
        if (v.variantId !== variantId) return v;
        const filtered = (v.images || []).filter((im) => im.id !== imageId);
        return {
          ...v,
          images: filtered.map((im, idx) => ({
            ...im,
            isCover: filtered.some((x) => x.isCover) ? im.isCover : idx === 0,
          })),
        };
      })
    );
  };

  const canSave =
    variants.length >= 1 &&
    parentProductName.trim().length > 0 &&
    duplicateColorLabels.length === 0 &&
    !emptyColorExists;

  const sourceMergedRefs = item.sourceMergedItems || [];

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center ${
        isExpanded ? 'p-1.5 sm:p-3' : 'p-3 sm:p-5'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white border border-[#ebe4d8] flex flex-col overflow-hidden shadow-2xl transition-all ${
          isExpanded
            ? 'w-full max-w-[97vw] h-[95vh] max-h-[95vh] rounded-[22px]'
            : 'max-w-5xl w-full max-h-[92vh] rounded-[26px]'
        }`}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#f0ece5] bg-[#fdfbf8] flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] flex items-center justify-center shrink-0">
              <Palette className="w-5 h-5" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                  Edit Product Variants
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[10px] font-bold">
                  {variants.length} Variant{variants.length === 1 ? '' : 's'} ·{' '}
                  {totals.uniqueColors.length} Color
                  {totals.uniqueColors.length === 1 ? '' : 's'}
                </span>
                {sourceMergedRefs.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#eef5fc] border border-[#cddff2] text-[#1d4870] text-[10px] font-bold">
                    {sourceMergedRefs.length} Preserved Invoice Ref
                    {sourceMergedRefs.length === 1 ? '' : 's'}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6b655e] truncate">
                {invoice.invoiceNumber} · {invoice.supplierName} — Add, rename, or remove colors &amp; edit SKU, quantities, prices, and photos
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAuditRefs((v) => !v)}
              className={`px-3 py-1.5 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                showAuditRefs
                  ? 'bg-[#111115] border-[#111115] text-white'
                  : 'bg-white hover:bg-[#faf7f2] border-[#ebe4d8] text-[#1e1e24]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>
                Preserved Refs &amp; Batches (
                {sourceMergedRefs.length + productBatches.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-xs font-bold inline-flex items-center gap-1"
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
              className="p-2 rounded-full hover:bg-[#f0e9dd] text-[#57534e]"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">
          {/* Parent Product Identity + KPI Strip */}
          <div className="rounded-[22px] bg-[#faf7f2] border border-[#ebe4d8] p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-5 space-y-1">
              <label className="text-[11px] font-extrabold text-[#1e1e24]">
                Parent Product Name (Single Gallery Item) *
              </label>
              <input
                type="text"
                value={parentProductName}
                onChange={(e) => setParentProductName(e.target.value)}
                placeholder="e.g. Ceramic Pot"
                className="w-full px-3 py-2 rounded-xl border border-[#d8cebe] bg-white font-extrabold text-[#1e1e24] outline-none focus:border-[#1e1e24]"
              />
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
              <div className="rounded-xl bg-white border border-[#ebe4d8] px-3 py-2">
                <div className="text-[10px] font-semibold text-[#78716c]">Combined Qty</div>
                <div className="text-sm font-black text-[#1e1e24]">{totals.totalQty}</div>
                <div className="text-[10px] text-[#6b655e]">
                  SR {totals.totalSr} / WH {totals.totalWh}
                </div>
              </div>
              <div className="rounded-xl bg-[#fbf3e1]/70 border border-[#ecdab1] px-3 py-2">
                <div className="text-[10px] font-semibold text-[#6b5122]">Purchase Base</div>
                <div className="text-sm font-black text-[#1e1e24]">
                  {formatRupee(totals.totalTaxable)}
                </div>
                <div className="text-[10px] text-[#7c6131]">After discount</div>
              </div>
              <div className="rounded-xl bg-[#e9f7ee]/75 border border-[#bee2cc] px-3 py-2">
                <div className="text-[10px] font-semibold text-[#1d5235]">Retail Value</div>
                <div className="text-sm font-black text-[#122b1d]">
                  {formatRupee(totals.totalRetail)}
                </div>
                <div className="text-[10px] text-[#286342]">
                  {totals.uniqueColors.length} color(s)
                </div>
              </div>
              <div className="rounded-xl bg-[#eef5fc]/85 border border-[#cddff2] px-3 py-2">
                <div className="text-[10px] font-semibold text-[#1d4870]">W/sale Value</div>
                <div className="text-sm font-black text-[#142538]">
                  {formatRupee(totals.totalWholesale)}
                </div>
                <div className="text-[10px] text-[#35628c]">
                  {totals.uniqueSizes.length} size(s)
                </div>
              </div>
            </div>
          </div>

          {/* Duplicate Color Validation Banner */}
          {(duplicateColorLabels.length > 0 || emptyColorExists) && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-extrabold">
                  Duplicate or Missing Color Variant Blocked
                </div>
                <div className="text-[11px]">
                  {duplicateColorLabels.length > 0
                    ? `Duplicate color + size detected: ${duplicateColorLabels.join(
                        ', '
                      )}. Rename or remove duplicate colors before saving.`
                    : 'Every variant must have a color name.'}
                </div>
              </div>
            </div>
          )}

          {/* Add New Color Variant Bar */}
          <div className="rounded-[22px] bg-[#e9f7ee]/55 border border-[#bee2cc] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-[#122b1d] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#1d5235]" />
                <span>Add New Color / Size Variant</span>
              </div>
              <span className="text-[10px] font-semibold text-[#286342]">
                Prevents duplicate color + size combinations automatically
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-4 space-y-1">
                <label className="text-[10px] font-bold text-[#1d5235]">Color Name *</label>
                <input
                  type="text"
                  value={newColor}
                  onChange={(e) => {
                    setNewColor(e.target.value);
                    setAddError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddVariant();
                    }
                  }}
                  placeholder="e.g. Terracotta, Matte Black, Cobalt"
                  className="w-full px-3 py-1.5 rounded-xl border border-[#bee2cc] bg-white font-bold text-[#1e1e24] outline-none focus:border-[#1d5235]"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label className="text-[10px] font-bold text-[#1d5235]">Size</label>
                <input
                  type="text"
                  value={newSize}
                  onChange={(e) => {
                    setNewSize(e.target.value);
                    setAddError(null);
                  }}
                  placeholder="e.g. 12 inch"
                  className="w-full px-3 py-1.5 rounded-xl border border-[#bee2cc] bg-white font-semibold text-[#1e1e24] outline-none"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label className="text-[10px] font-bold text-[#1d5235]">Variant SKU (Optional)</label>
                <input
                  type="text"
                  value={newSku}
                  onChange={(e) => setNewSku(e.target.value)}
                  placeholder={item.productCode ? `${item.productCode}-CLR` : 'Auto SKU'}
                  className="w-full px-3 py-1.5 rounded-xl border border-[#bee2cc] bg-white font-semibold tabular-nums text-[#1e1e24] outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={handleAddVariant}
                  className="w-full px-3 py-2 rounded-xl bg-[#1d5235] hover:bg-[#143d26] text-white font-extrabold text-xs inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Color</span>
                </button>
              </div>
            </div>

            {addError && (
              <div className="text-[11px] font-bold text-rose-700 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{addError}</span>
              </div>
            )}
          </div>

          {/* Preserved References & Batch History Drawer */}
          {showAuditRefs && (
            <div className="rounded-[22px] bg-[#eef5fc]/65 border border-[#cddff2] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-extrabold text-[#142538] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#1d4870]" />
                  <span>
                    Preserved Original Invoice Item References, Supplier Details &amp; Batch History
                  </span>
                </div>
                {linkedProduct && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#cddff2] text-[10px] font-bold text-[#1d4870]">
                    Gallery Product: {linkedProduct.id} ({linkedProduct.name})
                  </span>
                )}
              </div>

              {sourceMergedRefs.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[#1d4870]">
                    Original Merged Invoice Line References ({sourceMergedRefs.length})
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-[#cddff2] bg-white">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-[#f5f9fd] text-[#35628c] font-bold border-b border-[#cddff2]">
                        <tr>
                          <th className="py-1.5 px-2.5">Original Item</th>
                          <th className="py-1.5 px-2.5">SKU</th>
                          <th className="py-1.5 px-2.5">Color / Size</th>
                          <th className="py-1.5 px-2.5">Supplier &amp; Invoice</th>
                          <th className="py-1.5 px-2.5">Batch #</th>
                          <th className="py-1.5 px-2.5 text-right">Qty (SR/WH)</th>
                          <th className="py-1.5 px-2.5 text-right">Purchase / Retail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef5fc]">
                        {sourceMergedRefs.map((ref) => (
                          <tr key={ref.sourceLineId}>
                            <td className="py-1.5 px-2.5 font-bold text-[#1e1e24]">
                              {ref.originalProductName}
                            </td>
                            <td className="py-1.5 px-2.5 tabular-nums font-semibold">
                              {ref.originalProductCode || '—'}
                            </td>
                            <td className="py-1.5 px-2.5">
                              {ref.color} · {ref.size}
                            </td>
                            <td className="py-1.5 px-2.5">
                              {ref.supplierName} ({ref.invoiceNumber || invoice.invoiceNumber})
                            </td>
                            <td className="py-1.5 px-2.5 tabular-nums">{ref.batchNumber}</td>
                            <td className="py-1.5 px-2.5 text-right tabular-nums">
                              {ref.quantity} ({ref.showroomQty}/{ref.warehouseQty})
                            </td>
                            <td className="py-1.5 px-2.5 text-right tabular-nums">
                              {formatRupee(ref.unitPrice)} / {formatRupee(ref.retailPrice)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {productBatches.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[#1d4870]">
                    Recorded Purchase Batches ({productBatches.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {productBatches.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl bg-white border border-[#cddff2] p-2.5 text-[11px] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#1e1e24] truncate">
                            {b.color} · {b.size} ({b.batchNumber})
                          </div>
                          <div className="text-[10px] text-[#57534e] truncate">
                            {b.supplierName} · {b.invoiceNumber} ·{' '}
                            {formatDateDisplay(b.purchaseDate)}
                          </div>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <div className="font-extrabold text-[#1e1e24]">
                            Qty {b.quantity} ({b.showroomAllocated}/{b.warehouseAllocated})
                          </div>
                          <div className="text-[10px] text-[#1d5235] font-bold">
                            Landed {formatRupee(b.landedCostPerUnit)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {sourceMergedRefs.length === 0 && productBatches.length === 0 && (
                <div className="text-[11px] text-[#35628c]">
                  Original line reference <strong className="tabular-nums">{item.lineId}</strong>{' '}
                  from supplier <strong>{invoice.supplierName}</strong> ({invoice.invoiceNumber})
                  will be preserved across all variants and synced batches.
                </div>
              )}
            </div>
          )}

          {/* Individual Variant Editor Cards */}
          <div className="space-y-3">
            {variants.map((v, vIdx) => {
              const keyNorm = `${(v.size || 'Standard')
                .trim()
                .toLowerCase()}::${v.color.trim().toLowerCase()}`;
              const isDup =
                !v.color.trim() ||
                variants.filter(
                  (other) =>
                    `${(other.size || 'Standard')
                      .trim()
                      .toLowerCase()}::${other.color.trim().toLowerCase()}` === keyNorm
                ).length > 1;
              const estLanded = getEstimatedLandedCost(v);
              const retailMargin = computeSellingMargin(
                estLanded,
                v.retailPrice,
                item.gstPercent,
                item.sellingTaxInclusive
              );
              const wholesaleMargin = computeSellingMargin(
                estLanded,
                v.wholesalePrice,
                item.gstPercent,
                item.sellingTaxInclusive
              );
              const vImages = v.images || [];

              return (
                <div
                  key={v.variantId}
                  className={`rounded-[22px] border p-4 space-y-3 transition-all ${
                    isDup
                      ? 'bg-rose-50/40 border-rose-300'
                      : 'bg-white border-[#ebe4d8] hover:border-[#d8cebe]'
                  }`}
                >
                  {/* Variant Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#f2ece3]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#111115] text-white text-[10px] font-extrabold tabular-nums">
                        Variant #{vIdx + 1}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] text-[10px] font-bold">
                        {v.supplierName || invoice.supplierName} ·{' '}
                        {v.invoiceNumber || invoice.invoiceNumber}
                      </span>
                      {v.sourceLineId && (
                        <span className="px-2 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[#6b655e] text-[10px] font-semibold tabular-nums">
                          Ref: {v.sourceLineId}
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[10px] font-bold tabular-nums">
                        Landed/u: {formatRupee(estLanded)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {confirmRemoveId === v.variantId ? (
                        <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full">
                          <span className="text-[10px] font-bold text-rose-800">
                            Remove {v.color}?
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveVariant(v.variantId)}
                            className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(null)}
                            className="px-2 py-0.5 rounded-full bg-white border border-rose-200 text-rose-800 text-[10px] font-bold"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={variants.length <= 1}
                          onClick={() => setConfirmRemoveId(v.variantId)}
                          title={
                            variants.length <= 1
                              ? 'At least 1 variant is required'
                              : `Remove ${v.color} variant`
                          }
                          className="px-2.5 py-1 rounded-full bg-[#fdecef] hover:bg-[#fadbe1] disabled:opacity-35 border border-[#f5c6d0] text-[#9b2c43] text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Variant Editable Fields Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2.5">
                    <div className="col-span-2 sm:col-span-2 lg:col-span-2 space-y-1">
                      <label className="text-[10px] font-bold text-[#57534e]">
                        Color Name (Rename) *
                      </label>
                      <input
                        type="text"
                        value={v.color}
                        onChange={(e) =>
                          updateVariant(v.variantId, { color: e.target.value })
                        }
                        className={`w-full px-2.5 py-1.5 rounded-xl border font-extrabold outline-none ${
                          isDup
                            ? 'border-rose-400 bg-rose-50 text-rose-900'
                            : 'border-[#d8cebe] bg-[#fdfbf8] focus:bg-white text-[#1e1e24]'
                        }`}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#57534e]">Size</label>
                      <input
                        type="text"
                        value={v.size}
                        onChange={(e) =>
                          updateVariant(v.variantId, { size: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-semibold outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#57534e]">SKU / Code</label>
                      <input
                        type="text"
                        value={v.sku}
                        onChange={(e) =>
                          updateVariant(v.variantId, { sku: e.target.value })
                        }
                        placeholder="SKU"
                        className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-bold tabular-nums outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#1e1e24]">
                        Total Qty
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={v.quantity}
                        onChange={(e) =>
                          updateVariant(v.variantId, {
                            quantity: Math.max(0, Number(e.target.value || 0)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl border border-[#d8cebe] bg-white font-black tabular-nums outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#1d5235]">
                        Showroom
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={v.quantity}
                        value={v.showroomQty}
                        onChange={(e) =>
                          updateVariant(v.variantId, {
                            showroomQty: Number(e.target.value || 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl border border-[#bee2cc] bg-[#e9f7ee]/45 font-bold tabular-nums outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#1d4870]">
                        Warehouse
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={v.quantity}
                        value={v.warehouseQty}
                        onChange={(e) =>
                          updateVariant(v.variantId, {
                            warehouseQty: Number(e.target.value || 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl border border-[#cddff2] bg-[#eef5fc]/55 font-bold tabular-nums outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#6e2d18]">
                        Purchase ₹
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={v.unitPrice}
                        onChange={(e) =>
                          updateVariant(v.variantId, {
                            unitPrice: Math.max(0, Number(e.target.value || 0)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl border border-[#f0d1be] bg-[#fdf0e8]/55 font-extrabold tabular-nums text-[#6e2d18] outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#57534e]">Disc %</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={v.discountPercent}
                        onChange={(e) =>
                          updateVariant(v.variantId, {
                            discountPercent: Math.max(
                              0,
                              Math.min(100, Number(e.target.value || 0))
                            ),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl border border-[#ecdab1] bg-[#fbf3e1]/55 font-bold tabular-nums outline-none"
                      />
                    </div>
                  </div>

                  {/* Selling Prices + Batch + Variant Photos Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1 items-start">
                    <div className="lg:col-span-5 grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-[#e9f7ee]/65 border border-[#bee2cc] px-2.5 py-1.5 space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-[#1d5235]">Retail ₹</span>
                          <span className="font-extrabold text-[#122b1d] tabular-nums">
                            {retailMargin.marginOnSellingPct}%
                          </span>
                        </div>
                        <input
                          type="number"
                          min={0}
                          value={v.retailPrice}
                          onChange={(e) =>
                            updateVariant(v.variantId, {
                              retailPrice: Math.max(0, Number(e.target.value || 0)),
                            })
                          }
                          className="w-full font-black text-sm text-[#122b1d] bg-transparent tabular-nums outline-none"
                        />
                      </div>

                      <div className="rounded-xl bg-[#eef5fc]/85 border border-[#cddff2] px-2.5 py-1.5 space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-[#1d4870]">W/sale ₹</span>
                          <span className="font-extrabold text-[#142538] tabular-nums">
                            {wholesaleMargin.marginOnSellingPct}%
                          </span>
                        </div>
                        <input
                          type="number"
                          min={0}
                          value={v.wholesalePrice}
                          onChange={(e) =>
                            updateVariant(v.variantId, {
                              wholesalePrice: Math.max(0, Number(e.target.value || 0)),
                            })
                          }
                          className="w-full font-black text-sm text-[#142538] bg-transparent tabular-nums outline-none"
                        />
                      </div>

                      <div className="rounded-xl bg-[#faf7f2] border border-[#ebe4d8] px-2.5 py-1.5 space-y-0.5">
                        <label className="text-[10px] font-bold text-[#57534e] block">
                          Batch #
                        </label>
                        <input
                          type="text"
                          value={v.batchNumber}
                          onChange={(e) =>
                            updateVariant(v.variantId, { batchNumber: e.target.value })
                          }
                          className="w-full font-bold text-xs text-[#1e1e24] bg-transparent tabular-nums outline-none"
                        />
                      </div>
                    </div>

                    {/* Per-Variant Image Upload & Strip */}
                    <div className="lg:col-span-7 rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        {vImages.length > 0 ? (
                          vImages.map((im) => (
                            <div
                              key={im.id}
                              className={`relative w-12 h-11 rounded-xl overflow-hidden border bg-white shrink-0 ${
                                im.isCover
                                  ? 'border-[#1d5235] ring-1 ring-[#86efac]'
                                  : 'border-[#e3d7c3]'
                              }`}
                            >
                              <img
                                src={im.dataUrl}
                                alt={im.caption || v.color}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetVariantCoverImage(v.variantId, im.id)
                                }
                                title="Set as variant cover photo"
                                className={`absolute bottom-0.5 left-0.5 w-4 h-4 rounded flex items-center justify-center ${
                                  im.isCover
                                    ? 'bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be]'
                                    : 'bg-black/60 text-white/80 hover:text-white'
                                }`}
                              >
                                <Star className="w-2.5 h-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveVariantImage(v.variantId, im.id)
                                }
                                title="Remove photo"
                                className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ))
                        ) : (
                          <div className="flex items-center gap-1.5 text-[11px] text-[#78716c] px-1">
                            <ImageIcon className="w-4 h-4" />
                            <span>No {v.color} photo yet</span>
                          </div>
                        )}
                      </div>

                      <label className="px-3 py-1.5 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors">
                        <Upload className="w-3 h-3" />
                        <span>
                          {uploadingVariantId === v.variantId
                            ? 'Uploading...'
                            : `+ ${v.color || 'Variant'} Photos`}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            void handleVariantImageUpload(v.variantId, e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#f0ece5] bg-[#fdfbf8] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-[#6b655e] flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-[#1d5235]" />
            <span>
              {isConfirmed
                ? 'Saves directly to Confirmed Invoice, Product Gallery & Purchase Batches.'
                : 'Saves parent variants & displays as a single multi-variant product in Product Gallery.'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-white hover:bg-[#f0e9dd] border border-[#ebe4d8] text-xs font-bold text-[#1e1e24]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canSave}
              onClick={() =>
                onSaveVariants({
                  lineId: item.lineId,
                  parentProductName: parentProductName.trim(),
                  variants,
                })
              }
              className="px-5 py-2 rounded-full bg-[#111115] hover:bg-black disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Save Variants &amp; Sync to Product Gallery</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
