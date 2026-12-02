import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Layers,
  Palette,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CombineProductSuggestionGroup,
  buildVariantsFromInvoiceLine,
  findDuplicateVariantColorKeys,
} from '../../data/initialProductOperations';
import { CombinedInvoiceVariant, PurchaseInvoice } from '../../types/inventory';
import { formatRupee } from '../../utils/formatters';

interface CombineProductsModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: PurchaseInvoice;
  suggestions: CombineProductSuggestionGroup[];
  initialSelectedLineIds: string[];
  onConfirmMerge: (params: {
    selectedLineIds: string[];
    parentProductName: string;
    variantColorOverrides: Record<string, string>;
    syncToGalleryNow: boolean;
  }) => void;
}

export const CombineProductsModal: React.FC<CombineProductsModalProps> = ({
  isOpen,
  onClose,
  invoice,
  suggestions,
  initialSelectedLineIds,
  onConfirmMerge,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [parentProductName, setParentProductName] = useState<string>('');
  const [colorOverrides, setColorOverrides] = useState<Record<string, string>>({});
  const [step, setStep] = useState<'configure' | 'confirm'>('configure');
  const [syncToGalleryNow, setSyncToGalleryNow] = useState<boolean>(true);

  useEffect(() => {
    if (!isOpen) return;
    const validIds = initialSelectedLineIds.filter((id) =>
      invoice.items.some((it) => it.lineId === id)
    );
    const defaultIds =
      validIds.length >= 2
        ? validIds
        : suggestions[0]?.items.map((it) => it.lineId) || validIds;

    setSelectedIds(defaultIds);
    const firstItem =
      invoice.items.find((it) => defaultIds.includes(it.lineId)) ||
      invoice.items[0];
    setParentProductName(firstItem?.productName?.trim() || '');

    const initialColors: Record<string, string> = {};
    invoice.items.forEach((it) => {
      if (it.combinedVariants && it.combinedVariants.length > 0) {
        it.combinedVariants.forEach((v) => {
          initialColors[v.variantId] = v.color || 'Standard';
        });
      } else {
        initialColors[it.lineId] = it.color?.trim() || 'Standard';
      }
    });
    setColorOverrides(initialColors);
    setStep('configure');
    setSyncToGalleryNow(true);
  }, [isOpen, invoice, initialSelectedLineIds, suggestions]);

  const selectedItems = useMemo(() => {
    const idSet = new Set(selectedIds);
    return invoice.items.filter((it) => idSet.has(it.lineId));
  }, [invoice.items, selectedIds]);

  const previewVariants = useMemo<
    Array<{
      overrideKey: string;
      lineId: string;
      originalName: string;
      variant: CombinedInvoiceVariant;
    }>
  >(() => {
    const rows: Array<{
      overrideKey: string;
      lineId: string;
      originalName: string;
      variant: CombinedInvoiceVariant;
    }> = [];

    selectedItems.forEach((item) => {
      const vars = buildVariantsFromInvoiceLine(item, invoice);
      const hasPreCombined = Boolean(
        item.combinedVariants && item.combinedVariants.length > 0
      );
      vars.forEach((v, idx) => {
        const overrideKey =
          idx === 0 && !hasPreCombined ? item.lineId : v.variantId;
        const resolvedColor = (
          colorOverrides[overrideKey] ??
          v.color ??
          'Standard'
        ).trim();
        rows.push({
          overrideKey,
          lineId: item.lineId,
          originalName: item.productName,
          variant: {
            ...v,
            color: resolvedColor,
          },
        });
      });
    });

    return rows;
  }, [selectedItems, invoice, colorOverrides]);

  const duplicateColorLabels = useMemo(
    () =>
      findDuplicateVariantColorKeys(
        previewVariants.map((r) => ({
          color: r.variant.color,
          size: r.variant.size,
        }))
      ),
    [previewVariants]
  );

  const emptyColorCount = useMemo(
    () => previewVariants.filter((r) => !r.variant.color.trim()).length,
    [previewVariants]
  );

  const combinedStats = useMemo(() => {
    const totalQty = previewVariants.reduce((s, r) => s + (r.variant.quantity || 0), 0);
    const totalSr = previewVariants.reduce((s, r) => s + (r.variant.showroomQty || 0), 0);
    const totalWh = previewVariants.reduce((s, r) => s + (r.variant.warehouseQty || 0), 0);
    const rates = previewVariants.map((r) => r.variant.unitPrice).filter((n) => n > 0);
    const minRate = rates.length > 0 ? Math.min(...rates) : 0;
    const maxRate = rates.length > 0 ? Math.max(...rates) : 0;
    const batches = Array.from(
      new Set(previewVariants.map((r) => r.variant.batchNumber).filter(Boolean))
    );
    const skus = Array.from(
      new Set(previewVariants.map((r) => r.variant.sku).filter(Boolean))
    );
    return { totalQty, totalSr, totalWh, minRate, maxRate, batches, skus };
  }, [previewVariants]);

  if (!isOpen) return null;

  const toggleLineSelection = (lineId: string) => {
    setSelectedIds((prev) => {
      const exists = prev.includes(lineId);
      const next = exists ? prev.filter((id) => id !== lineId) : [...prev, lineId];
      if (!exists && prev.length === 0) {
        const picked = invoice.items.find((it) => it.lineId === lineId);
        if (picked?.productName?.trim()) {
          setParentProductName(picked.productName.trim());
        }
      }
      return next;
    });
  };

  const applySuggestionGroup = (group: CombineProductSuggestionGroup) => {
    const ids = group.items.map((it) => it.lineId);
    setSelectedIds(ids);
    setParentProductName(group.suggestedParentName);
    setStep('configure');
  };

  const canProceedToConfirm =
    selectedItems.length >= 2 &&
    parentProductName.trim().length > 0 &&
    duplicateColorLabels.length === 0 &&
    emptyColorCount === 0;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#ebe4d8] rounded-[26px] shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#f0ece5] flex items-center justify-between gap-3 shrink-0 bg-[#fdfbf8]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                  Combine Products into Parent Item
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] text-[10px] font-bold">
                  {step === 'configure' ? 'Step 1 of 2 · Configure' : 'Step 2 of 2 · Confirm Merge'}
                </span>
              </div>
              <p className="text-xs text-[#6b655e] truncate">
                {invoice.invoiceNumber} · {invoice.supplierName} — Merge matching items with different colors &amp; prices while preserving all data
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#f0e9dd] text-[#57534e]"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
          {step === 'configure' ? (
            <>
              {/* Auto-Suggested Merge Groups */}
              {suggestions.length > 0 && (
                <div className="rounded-[20px] bg-[#fbf3e1]/75 border border-[#ecdab1] p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 font-extrabold text-[#5e481b]">
                    <Sparkles className="w-4 h-4 text-[#9a7432]" />
                    <span>
                      Auto-Suggested Matches ({suggestions.length} group
                      {suggestions.length === 1 ? '' : 's'} with matching name &amp; size)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((grp) => {
                      const isGroupSelected = grp.items.every((it) =>
                        selectedIds.includes(it.lineId)
                      );
                      return (
                        <button
                          key={grp.groupId}
                          type="button"
                          onClick={() => applySuggestionGroup(grp)}
                          className={`px-3 py-2 rounded-2xl border text-left transition-all flex items-center gap-2 ${
                            isGroupSelected
                              ? 'bg-[#111115] border-[#111115] text-white shadow-xs'
                              : 'bg-white hover:bg-[#fffaf0] border-[#e3d3ae] text-[#1e1e24]'
                          }`}
                        >
                          <div className="space-y-0.5">
                            <div className="font-extrabold">
                              {grp.suggestedParentName} · {grp.size}
                            </div>
                            <div
                              className={`text-[10px] ${
                                isGroupSelected ? 'text-stone-300' : 'text-[#6b655e]'
                              }`}
                            >
                              {grp.items.length} items · Colors: {grp.distinctColors.join(', ')}
                              {grp.hasDifferentPrices
                                ? ` · Rates: ${formatRupee(grp.minUnitPrice)}–${formatRupee(
                                    grp.maxUnitPrice
                                  )}`
                                : ''}
                            </div>
                          </div>
                          {isGroupSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selectable Invoice Items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-extrabold text-[#1e1e24]">
                    1. Select Invoice Items to Merge ({selectedItems.length} selected)
                  </label>
                  <span className="text-[11px] text-[#6b655e]">
                    Select 2 or more items to combine into one parent product
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  {invoice.items.map((it) => {
                    const isChecked = selectedIds.includes(it.lineId);
                    const hasVariants = (it.combinedVariants?.length || 0) > 1;
                    return (
                      <button
                        key={it.lineId}
                        type="button"
                        onClick={() => toggleLineSelection(it.lineId)}
                        className={`rounded-2xl border p-3 text-left flex items-start gap-2.5 transition-all ${
                          isChecked
                            ? 'bg-[#e9f7ee]/70 border-[#68c28d] ring-1 ring-[#bee2cc]'
                            : 'bg-[#fdfbf8] hover:bg-white border-[#ebe4d8]'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 border ${
                            isChecked
                              ? 'bg-[#1d5235] border-[#1d5235] text-white'
                              : 'bg-white border-[#cfc6b8]'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3" />}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-[#1e1e24] truncate">
                              {it.productName || 'Untitled Product'}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-white border border-[#ebe4d8] text-[10px] font-bold tabular-nums shrink-0">
                              {it.productCode || 'NO-SKU'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#57534e]">
                            <span>{it.size || 'Standard'}</span>
                            <span>·</span>
                            <span className="font-semibold text-[#1e1e24]">
                              {hasVariants
                                ? `${it.combinedVariants!.length} colors`
                                : it.color || 'Standard'}
                            </span>
                            <span>·</span>
                            <span className="tabular-nums">Qty {it.quantity}</span>
                            <span>·</span>
                            <span className="font-bold text-[#1e1e24] tabular-nums">
                              Rate {formatRupee(it.unitPrice)}
                            </span>
                            {it.retailPrice > 0 && (
                              <span className="text-[#1d5235] tabular-nums">
                                · Retail {formatRupee(it.retailPrice)}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Parent Name & Per-Variant Color Validation */}
              {selectedItems.length >= 1 && (
                <div className="rounded-[22px] bg-[#faf7f2] border border-[#ebe4d8] p-4 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    <div className="space-y-1">
                      <label className="text-[11px] font-extrabold text-[#1e1e24]">
                        2. Parent Product Name *
                      </label>
                      <input
                        type="text"
                        value={parentProductName}
                        onChange={(e) => setParentProductName(e.target.value)}
                        placeholder="e.g. Ceramic Pot"
                        className="w-full px-3 py-2 rounded-xl border border-[#d8cebe] bg-white font-bold text-[#1e1e24] outline-none focus:border-[#1e1e24]"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] pb-1">
                      <span className="px-2.5 py-1 rounded-full bg-white border border-[#ebe4d8] font-bold text-[#1e1e24] tabular-nums">
                        {previewVariants.length} Color Variant
                        {previewVariants.length === 1 ? '' : 's'}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#e9f7ee] border border-[#bee2cc] font-bold text-[#1d5235] tabular-nums">
                        Combined Qty: {combinedStats.totalQty} (SR {combinedStats.totalSr} / WH{' '}
                        {combinedStats.totalWh})
                      </span>
                    </div>
                  </div>

                  {/* Duplicate Color Alert */}
                  {(duplicateColorLabels.length > 0 || emptyColorCount > 0) && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <div className="font-extrabold">
                          Duplicate or Empty Color Variant Detected
                        </div>
                        <div className="text-[11px]">
                          {duplicateColorLabels.length > 0
                            ? `Duplicate color + size found: ${duplicateColorLabels.join(
                                ', '
                              )}. Rename duplicate colors below before combining.`
                            : 'Every variant must have a non-empty color name.'}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Per-Variant Color Rename Table */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-extrabold text-[#57534e] flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-[#6b5122]" />
                      <span>
                        Verify or Rename Variant Colors (Duplicate colors are blocked)
                      </span>
                    </div>
                    <div className="space-y-2">
                      {previewVariants.map((row) => {
                        const keyNorm = `${(row.variant.size || 'Standard')
                          .trim()
                          .toLowerCase()}::${row.variant.color.trim().toLowerCase()}`;
                        const isDup =
                          !row.variant.color.trim() ||
                          previewVariants.filter(
                            (other) =>
                              `${(other.variant.size || 'Standard')
                                .trim()
                                .toLowerCase()}::${other.variant.color.trim().toLowerCase()}` ===
                              keyNorm
                          ).length > 1;
                        return (
                          <div
                            key={row.overrideKey}
                            className={`rounded-2xl border p-2.5 bg-white grid grid-cols-1 sm:grid-cols-12 gap-2 items-center ${
                              isDup ? 'border-rose-300 bg-rose-50/40' : 'border-[#ebe4d8]'
                            }`}
                          >
                            <div className="sm:col-span-4 space-y-0.5 min-w-0">
                              <div className="text-[10px] font-bold text-[#78716c] truncate">
                                {row.originalName} · {row.variant.sku || 'NO-SKU'}
                              </div>
                              <div className="text-[11px] font-bold text-[#1e1e24]">
                                Size: {row.variant.size || 'Standard'} · Batch:{' '}
                                {row.variant.batchNumber || '—'}
                              </div>
                            </div>
                            <div className="sm:col-span-3">
                              <label className="text-[9px] font-bold uppercase text-[#78716c] block mb-0.5">
                                Color Name *
                              </label>
                              <input
                                type="text"
                                value={colorOverrides[row.overrideKey] ?? row.variant.color}
                                onChange={(e) =>
                                  setColorOverrides((prev) => ({
                                    ...prev,
                                    [row.overrideKey]: e.target.value,
                                  }))
                                }
                                placeholder="e.g. White, Emerald Green"
                                className={`w-full px-2.5 py-1.5 rounded-xl border font-bold outline-none ${
                                  isDup
                                    ? 'border-rose-400 bg-white text-rose-900'
                                    : 'border-[#d8cebe] bg-[#fdfbf8] focus:bg-white text-[#1e1e24]'
                                }`}
                              />
                            </div>
                            <div className="sm:col-span-5 grid grid-cols-3 gap-1.5 text-[11px] tabular-nums text-right">
                              <div className="rounded-lg bg-[#faf7f2] px-2 py-1">
                                <div className="text-[9px] text-[#78716c]">Qty</div>
                                <div className="font-extrabold text-[#1e1e24]">
                                  {row.variant.quantity} ({row.variant.showroomQty}/
                                  {row.variant.warehouseQty})
                                </div>
                              </div>
                              <div className="rounded-lg bg-[#fdf0e8]/60 px-2 py-1">
                                <div className="text-[9px] text-[#6e2d18]">Purchase</div>
                                <div className="font-extrabold text-[#6e2d18]">
                                  {formatRupee(row.variant.unitPrice)}
                                </div>
                              </div>
                              <div className="rounded-lg bg-[#e9f7ee]/70 px-2 py-1">
                                <div className="text-[9px] text-[#1d5235]">Retail / WH</div>
                                <div className="font-extrabold text-[#1d5235]">
                                  {formatRupee(row.variant.retailPrice)} /{' '}
                                  {formatRupee(row.variant.wholesalePrice)}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Step 2: Explicit User Confirmation Screen */
            <div className="space-y-4">
              <div className="rounded-[22px] bg-[#e9f7ee]/70 border border-[#bee2cc] p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#1d5235] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-extrabold text-[#122b1d]">
                    Confirm Merge into Single Parent Product: &ldquo;{parentProductName}&rdquo;
                  </div>
                  <p className="text-xs text-[#1d5235]">
                    You are merging <strong>{selectedItems.length} invoice items</strong> into{' '}
                    <strong>1 parent product</strong> with{' '}
                    <strong>{previewVariants.length} distinct color variants</strong>.
                  </p>
                </div>
              </div>

              {/* Variants Summary Table */}
              <div className="border border-[#ebe4d8] rounded-2xl overflow-x-auto">
                <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                  <thead className="bg-[#faf7f2] text-[11px] font-bold text-[#57534e] border-b border-[#ebe4d8]">
                    <tr>
                      <th className="py-2.5 px-3">Color Variant</th>
                      <th className="py-2.5 px-3">Size</th>
                      <th className="py-2.5 px-3">SKU</th>
                      <th className="py-2.5 px-3 text-right">Qty (SR/WH)</th>
                      <th className="py-2.5 px-3 text-right">Purchase</th>
                      <th className="py-2.5 px-3 text-right">Retail / W/sale</th>
                      <th className="py-2.5 px-3">Batch Ref</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2ece3]">
                    {previewVariants.map((row) => (
                      <tr key={row.overrideKey} className="bg-white">
                        <td className="py-2 px-3 font-extrabold text-[#1e1e24]">
                          {row.variant.color}
                        </td>
                        <td className="py-2 px-3 text-[#57534e]">{row.variant.size}</td>
                        <td className="py-2 px-3 font-semibold tabular-nums text-[#6b5122]">
                          {row.variant.sku || '—'}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums font-bold">
                          {row.variant.quantity} ({row.variant.showroomQty}/
                          {row.variant.warehouseQty})
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums font-bold">
                          {formatRupee(row.variant.unitPrice)}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums">
                          <span className="font-bold text-[#1d5235]">
                            {formatRupee(row.variant.retailPrice)}
                          </span>{' '}
                          /{' '}
                          <span className="font-bold text-[#1d4870]">
                            {formatRupee(row.variant.wholesalePrice)}
                          </span>
                        </td>
                        <td className="py-2 px-3 tabular-nums text-[11px] text-[#6b655e]">
                          {row.variant.batchNumber || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Preserved Data Audit Guarantee */}
              <div className="rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8] p-3.5 space-y-2">
                <div className="flex items-center gap-2 font-extrabold text-[#1e1e24]">
                  <ShieldCheck className="w-4 h-4 text-[#1d5235]" />
                  <span>Zero Data Loss Audit Summary</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#57534e]">
                  <div>
                    <strong>Supplier &amp; Invoice:</strong> {invoice.supplierName} (
                    {invoice.invoiceNumber})
                  </div>
                  <div>
                    <strong>Preserved Line References:</strong> {selectedItems.length} original
                    lines
                  </div>
                  <div>
                    <strong>Preserved SKUs:</strong>{' '}
                    {combinedStats.skus.length > 0 ? combinedStats.skus.join(', ') : '—'}
                  </div>
                  <div>
                    <strong>Preserved Batches:</strong>{' '}
                    {combinedStats.batches.length > 0 ? combinedStats.batches.join(', ') : '—'}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#eef5fc]/65 border border-[#cddff2] cursor-pointer text-xs font-bold text-[#142538]">
                <input
                  type="checkbox"
                  checked={syncToGalleryNow}
                  onChange={(e) => setSyncToGalleryNow(e.target.checked)}
                  className="accent-[#1d4870] w-4 h-4"
                />
                <span>
                  Show combined product immediately as a single item in Product Gallery with selectable color &amp; size variants
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#f0ece5] bg-[#fdfbf8] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-[#6b655e] tabular-nums">
            {selectedItems.length < 2
              ? 'Select at least 2 items to combine'
              : `${selectedItems.length} items → 1 parent · ${previewVariants.length} variants · Total Qty ${combinedStats.totalQty}`}
          </div>

          <div className="flex items-center gap-2">
            {step === 'confirm' ? (
              <>
                <button
                  type="button"
                  onClick={() => setStep('configure')}
                  className="px-4 py-2 rounded-full bg-white hover:bg-[#f0e9dd] border border-[#ebe4d8] text-xs font-bold text-[#1e1e24] inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConfirmMerge({
                      selectedLineIds: selectedIds,
                      parentProductName: parentProductName.trim(),
                      variantColorOverrides: colorOverrides,
                      syncToGalleryNow,
                    })
                  }
                  className="px-5 py-2 rounded-full bg-[#1d5235] hover:bg-[#143d26] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm &amp; Merge Products</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-full bg-white hover:bg-[#f0e9dd] border border-[#ebe4d8] text-xs font-bold text-[#1e1e24]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canProceedToConfirm}
                  onClick={() => setStep('confirm')}
                  className="px-5 py-2 rounded-full bg-[#111115] hover:bg-black disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
                >
                  <span>Review &amp; Confirm Merge</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
