import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Copy,
  Check,
  FileSpreadsheet,
  Plus,
  Trash2,
  X,
  PackageCheck,
} from 'lucide-react';
import { GalleryProduct } from '../../types/gallery';
import { formatDateDisplay, formatRupee } from '../../utils/formatters';
import { DELETE_CIRCLE_BTN } from '../../utils/cardTheme';
import {
  exportPurchaseRequestToExcel,
  formatPurchaseRequestWhatsAppText,
  generatePurchaseRequestNumber,
  PurchaseRequestItem,
  PurchaseRequestRecord,
  PurchaseRequestStatus,
} from '../../utils/stockAlertsAndRequests';

interface PurchaseRequestModalProps {
  isOpen: boolean;
  initialTab?: 'create' | 'history';
  initialItems: PurchaseRequestItem[];
  allProducts: GalleryProduct[];
  existingRequests: PurchaseRequestRecord[];
  onClose: () => void;
  onSaveRequest: (record: PurchaseRequestRecord) => void;
  onUpdateStatus: (requestId: string, status: PurchaseRequestStatus) => void;
  onDeleteRequest: (requestId: string) => void;
}

export const PurchaseRequestModal: React.FC<PurchaseRequestModalProps> = ({
  isOpen,
  initialTab = 'create',
  initialItems,
  allProducts,
  existingRequests,
  onClose,
  onSaveRequest,
  onUpdateStatus,
  onDeleteRequest,
}) => {
  const [activeTab, setActiveTab] = useState<'create' | 'history'>(initialTab);
  const [requestNumber, setRequestNumber] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [requiredByDate, setRequiredByDate] = useState('');
  const [status, setStatus] = useState<PurchaseRequestStatus>('Draft');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<PurchaseRequestItem[]>([]);
  const [addProductId, setAddProductId] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setRequestNumber(generatePurchaseRequestNumber(existingRequests));
    const fiveDays = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    setRequiredByDate(fiveDays);
    setStatus('Draft');
    setNotes('');
    setItems(initialItems);

    const uniqueSuppliers = Array.from(
      new Set(
        initialItems
          .map((i) => i.supplierName.trim())
          .filter((name) => name.length > 0)
      )
    );
    setSupplierName(
      uniqueSuppliers.length === 1
        ? uniqueSuppliers[0]
        : uniqueSuppliers.length > 1
        ? 'Multiple Suppliers'
        : ''
    );
    setAddProductId('');
    setFeedbackMsg(null);
  }, [isOpen, initialTab, initialItems, existingRequests]);

  const totalQty = useMemo(
    () => items.reduce((s, it) => s + Math.max(0, Number(it.requestedQty || 0)), 0),
    [items]
  );

  const estimatedTotal = useMemo(
    () =>
      items.reduce(
        (s, it) =>
          s +
          Math.max(0, Number(it.requestedQty || 0)) *
            Math.max(0, Number(it.estimatedUnitCost || 0)),
        0
      ),
    [items]
  );

  const availableProductsToAdd = useMemo(() => {
    const usedIds = new Set(items.map((i) => i.productId));
    return allProducts.filter((p) => !usedIds.has(p.id));
  }, [allProducts, items]);

  if (!isOpen) return null;

  const handleUpdateItem = (
    productId: string,
    patch: Partial<PurchaseRequestItem>
  ) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.productId !== productId) return it;
        const next = { ...it, ...patch };
        next.lineTotal =
          Math.max(0, Number(next.requestedQty || 0)) *
          Math.max(0, Number(next.estimatedUnitCost || 0));
        return next;
      })
    );
  };

  const handleRemoveItem = (productId: string) => {
    setItems((prev) => prev.filter((it) => it.productId !== productId));
  };

  const handleAddProduct = () => {
    if (!addProductId) return;
    const prod = allProducts.find((p) => p.id === addProductId);
    if (!prod) return;
    const currentStock = (prod.showroomStock ?? 0) + (prod.warehouseStock ?? 0);
    const threshold = prod.minStockThreshold ?? 4;
    const unitCost =
      prod.lastLandedCost ?? prod.purchaseRate ?? prod.supplierRate ?? 0;
    const reqQty = Math.max(1, threshold * 2 - currentStock);

    setItems((prev) => [
      ...prev,
      {
        productId: prod.id,
        sku: prod.sku,
        productName: prod.name,
        unit: prod.unit || 'pcs',
        currentStock,
        minThreshold: threshold,
        requestedQty: reqQty,
        estimatedUnitCost: unitCost,
        supplierName: prod.lastSupplierName || '',
        lineTotal: reqQty * unitCost,
      },
    ]);
    setAddProductId('');
  };

  const buildCurrentRecord = (): PurchaseRequestRecord => ({
    id: `pr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    requestNumber:
      requestNumber.trim() || generatePurchaseRequestNumber(existingRequests),
    createdAt: new Date().toISOString(),
    requiredByDate,
    supplierName: supplierName.trim() || 'Preferred Supplier',
    status,
    notes: notes.trim(),
    items: items.map((it) => ({
      ...it,
      lineTotal:
        Math.max(0, Number(it.requestedQty || 0)) *
        Math.max(0, Number(it.estimatedUnitCost || 0)),
    })),
    estimatedTotal,
  });

  const handleSave = (alsoExportExcel: boolean) => {
    if (items.length === 0) return;
    const record = buildCurrentRecord();
    onSaveRequest(record);
    if (alsoExportExcel) {
      const file = exportPurchaseRequestToExcel(record);
      setFeedbackMsg(`Saved ${record.requestNumber} & downloaded ${file}`);
    } else {
      setFeedbackMsg(`Saved Purchase Request ${record.requestNumber}`);
    }
    setActiveTab('history');
  };

  const handleCopyText = async (record: PurchaseRequestRecord, key: string) => {
    const text = formatPurchaseRequestWhatsAppText(record);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      setFeedbackMsg('Unable to copy automatically — please export Excel instead.');
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] bg-white rounded-[24px] border border-[#ebe4d8] shadow-2xl flex flex-col overflow-hidden text-xs"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#ece5db] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#fef3c7] border border-[#fde68a] text-[#b45309] flex items-center justify-center shrink-0">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#1e1e24]">
                Purchase Requests &amp; Restock Orders
              </h2>
              <p className="text-[11px] text-[#6b655e]">
                Generate supplier restock requests from low-stock items, export Excel POs, or copy WhatsApp order text.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex p-1 bg-[#faf7f2] border border-[#ebe4d8] rounded-full text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('create')}
                className={`px-3 py-1 rounded-full transition-colors ${
                  activeTab === 'create'
                    ? 'bg-[#111115] text-white'
                    : 'text-[#6b655e] hover:text-[#1e1e24]'
                }`}
              >
                New Request ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1 rounded-full transition-colors ${
                  activeTab === 'history'
                    ? 'bg-[#111115] text-white'
                    : 'text-[#6b655e] hover:text-[#1e1e24]'
                }`}
              >
                Saved Requests ({existingRequests.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-stone-100"
              aria-label="Close purchase requests modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {feedbackMsg && (
          <div className="mx-5 mt-3 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-bold flex items-center justify-between gap-2">
            <span>{feedbackMsg}</span>
            <button
              type="button"
              onClick={() => setFeedbackMsg(null)}
              className="text-emerald-700 hover:text-emerald-950"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeTab === 'create' ? (
          <>
            {/* Request Metadata */}
            <div className="px-5 py-3.5 bg-[#fdfbf8] border-b border-[#ece5db] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#6b655e]">
                  Request #
                </label>
                <input
                  type="text"
                  value={requestNumber}
                  onChange={(e) => setRequestNumber(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#ebe4d8] bg-white font-bold tabular-nums outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#6b655e]">
                  Target Supplier / Vendor
                </label>
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="Supplier name"
                  className="w-full px-3 py-1.5 rounded-lg border border-[#ebe4d8] bg-white font-semibold outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#6b655e]">
                  Required By Date
                </label>
                <input
                  type="date"
                  value={requiredByDate}
                  onChange={(e) => setRequiredByDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#ebe4d8] bg-white font-semibold tabular-nums outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#6b655e]">
                  Request Status
                </label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as PurchaseRequestStatus)
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#ebe4d8] bg-white font-bold outline-none"
                >
                  <option value="Draft">Draft</option>
                  <option value="Sent to Supplier">Sent to Supplier</option>
                  <option value="Ordered">Ordered</option>
                </select>
              </div>
            </div>

            {/* Items Table */}
            <div className="flex-1 overflow-auto">
              <table className="w-full min-w-[660px] text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[#fdfbf8] text-[11px] font-bold text-[#6b655e] border-b border-[#ebe4d8] z-10">
                  <tr>
                    <th className="py-2.5 px-4">Product &amp; SKU</th>
                    <th className="py-2.5 px-3">Preferred Supplier</th>
                    <th className="py-2.5 px-3 text-right">Stock / Min</th>
                    <th className="py-2.5 px-3 text-right">Order Qty</th>
                    <th className="py-2.5 px-3 text-right">Est. Cost (₹)</th>
                    <th className="py-2.5 px-3 text-right">Est. Total</th>
                    <th className="py-2.5 px-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2ece3]">
                  {items.map((it) => (
                    <tr key={it.productId} className="hover:bg-[#faf7f2]/70">
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-[#1e1e24]">
                          {it.productName}
                        </div>
                        <div className="text-[10px] text-[#78716c] tabular-nums">
                          {it.sku} · {it.unit}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={it.supplierName}
                          onChange={(e) =>
                            handleUpdateItem(it.productId, {
                              supplierName: e.target.value,
                            })
                          }
                          placeholder="Supplier"
                          className="w-36 px-2 py-1 rounded-lg border border-[#ebe4d8] bg-white text-[11px] outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <span
                          className={`font-extrabold ${
                            it.currentStock <= 0
                              ? 'text-[#b91c1c]'
                              : it.currentStock < it.minThreshold
                              ? 'text-[#b45309]'
                              : 'text-[#15803d]'
                          }`}
                        >
                          {it.currentStock}
                        </span>
                        <span className="text-[#78716c]"> / {it.minThreshold}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          min={1}
                          value={it.requestedQty}
                          onChange={(e) =>
                            handleUpdateItem(it.productId, {
                              requestedQty: Math.max(1, Number(e.target.value || 1)),
                            })
                          }
                          className="w-20 px-2 py-1 rounded-lg border border-[#ebe4d8] bg-white text-right font-extrabold tabular-nums outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          value={it.estimatedUnitCost}
                          onChange={(e) =>
                            handleUpdateItem(it.productId, {
                              estimatedUnitCost: Math.max(
                                0,
                                Number(e.target.value || 0)
                              ),
                            })
                          }
                          className="w-24 px-2 py-1 rounded-lg border border-[#ebe4d8] bg-white text-right tabular-nums outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-[#1e1e24] tabular-nums">
                        {formatRupee(it.lineTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(it.productId)}
                          className={`${DELETE_CIRCLE_BTN} ml-auto`}
                          title="Remove from purchase request"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-[#78716c]"
                      >
                        No items in this purchase request yet. Use the selector below to add products.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Add another product row + Notes */}
              <div className="p-4 border-t border-[#f2ece3] bg-[#fdfbf8]/60 flex flex-col sm:flex-row gap-3">
                <div className="flex items-center gap-2 flex-1">
                  <select
                    value={addProductId}
                    onChange={(e) => setAddProductId(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-full border border-[#ebe4d8] bg-white text-xs font-semibold outline-none"
                  >
                    <option value="">+ Add another product to request...</option>
                    {availableProductsToAdd.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku}) — Stock:{' '}
                        {(p.showroomStock ?? 0) + (p.warehouseStock ?? 0)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!addProductId}
                    onClick={handleAddProduct}
                    className="px-3 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#efe8de] disabled:opacity-40 border border-[#ebe4d8] font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional notes (delivery priority, nursery batch preference)..."
                  className="flex-1 px-3 py-1.5 rounded-full border border-[#ebe4d8] bg-white text-xs outline-none"
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="px-5 py-3.5 border-t border-[#ece5db] bg-[#fdfbf8] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#57534e] tabular-nums">
                <span className="font-bold text-[#1e1e24]">{items.length}</span>{' '}
                item(s) ·{' '}
                <span className="font-bold text-[#1e1e24]">{totalQty}</span>{' '}
                total units · Est. Value{' '}
                <span className="font-extrabold text-[#1d5235]">
                  {formatRupee(estimatedTotal)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={items.length === 0}
                  onClick={() => handleCopyText(buildCurrentRecord(), 'draft')}
                  className="px-3.5 py-2 rounded-full bg-white hover:bg-[#faf7f2] disabled:opacity-40 border border-[#ebe4d8] font-bold text-[#1e1e24] flex items-center gap-1.5"
                >
                  {copiedId === 'draft' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Copied Message</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Supplier Text</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={items.length === 0}
                  onClick={() => handleSave(false)}
                  className="px-4 py-2 rounded-full bg-[#e9f7ee] hover:bg-[#ddf3e5] disabled:opacity-40 border border-[#bee2cc] text-[#1d5235] font-bold flex items-center gap-1.5"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>Save Request</span>
                </button>
                <button
                  type="button"
                  disabled={items.length === 0}
                  onClick={() => handleSave(true)}
                  className="px-4 py-2 rounded-full bg-[#111115] hover:bg-black disabled:opacity-40 text-white font-extrabold flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Save &amp; Export Excel</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          /* Saved Requests History Tab */
          <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#fdfbf8]">
            {existingRequests.length === 0 ? (
              <div className="py-12 text-center text-[#78716c] space-y-2">
                <ClipboardList className="w-8 h-8 mx-auto text-[#c4b8a6]" />
                <p className="font-bold text-[#1e1e24]">
                  No purchase requests generated yet
                </p>
                <p className="text-[11px]">
                  Create one from any low-stock alert or switch to the New Request tab.
                </p>
              </div>
            ) : (
              existingRequests.map((req) => {
                const reqUnits = req.items.reduce(
                  (s, it) => s + (it.requestedQty || 0),
                  0
                );
                return (
                  <div
                    key={req.id}
                    className="bg-white rounded-[18px] border border-[#ebe4d8] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-[#1e1e24] tabular-nums">
                            {req.requestNumber}
                          </span>
                          <span className="text-[11px] font-semibold text-[#57534e]">
                            · {req.supplierName}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#78716c] tabular-nums mt-0.5">
                          Created {formatDateDisplay(req.createdAt.slice(0, 10))}
                          {req.requiredByDate
                            ? ` · Needed by ${formatDateDisplay(req.requiredByDate)}`
                            : ''}{' '}
                          · {req.items.length} SKU(s) · {reqUnits} units · Est.{' '}
                          <span className="font-bold text-[#1e1e24]">
                            {formatRupee(req.estimatedTotal)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={req.status}
                          onChange={(e) =>
                            onUpdateStatus(
                              req.id,
                              e.target.value as PurchaseRequestStatus
                            )
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border outline-none ${
                            req.status === 'Ordered'
                              ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
                              : req.status === 'Sent to Supplier'
                              ? 'bg-[#eef5fc] border-[#d0e2f4] text-[#1d4870]'
                              : 'bg-[#fbf3e1] border-[#f0e0be] text-[#5e481b]'
                          }`}
                        >
                          <option value="Draft">Draft</option>
                          <option value="Sent to Supplier">Sent to Supplier</option>
                          <option value="Ordered">Ordered</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleCopyText(req, req.id)}
                          className="px-2.5 py-1 rounded-full bg-[#faf7f2] hover:bg-[#efe8de] border border-[#ebe4d8] text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          {copiedId === req.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-700" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => exportPurchaseRequestToExcel(req)}
                          className="px-2.5 py-1 rounded-full bg-[#e9f7ee] hover:bg-[#ddf3e5] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <FileSpreadsheet className="w-3 h-3" />
                          <span>Excel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRequest(req.id)}
                          className={DELETE_CIRCLE_BTN}
                          title="Delete purchase request"
                          aria-label="Delete purchase request"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {req.items.map((it) => (
                        <span
                          key={it.productId}
                          className="px-2.5 py-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[11px] text-[#4b4640] tabular-nums"
                        >
                          <strong className="text-[#1e1e24]">
                            {it.productName}
                          </strong>{' '}
                          × {it.requestedQty} {it.unit}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
