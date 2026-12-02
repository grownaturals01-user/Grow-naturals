import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Layers,
  Plus,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { GalleryProduct } from '../../types/gallery';
import {
  PurchaseBatchRecord,
  SellingPriceHistoryEntry,
} from '../../types/inventory';
import {
  loadGalleryProducts,
  saveGalleryProducts,
} from '../../data/initialGallery';
import {
  loadPurchaseBatches,
  loadPurchaseInvoices,
  loadSellingPriceHistory,
  saveSellingPriceHistory,
} from '../../data/initialProductOperations';
import { formatDateDisplay, formatRupee } from '../../utils/formatters';
import { ProductOperationsHeader } from './ProductOperationsHeader';
import {
  SECTION_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  PASTEL_KPI_THEMES,
} from '../../utils/cardTheme';

export const PriceBatchHistoryView: React.FC = () => {
  const { globalSearchQuery, setGlobalSearchQuery, setActiveTab } = useFinance();

  const [products, setProducts] = useState<GalleryProduct[]>(() =>
    loadGalleryProducts()
  );
  const [batches, setBatches] = useState<PurchaseBatchRecord[]>(() =>
    loadPurchaseBatches()
  );
  const [sellingHistory, setSellingHistory] = useState<SellingPriceHistoryEntry[]>(
    () => loadSellingPriceHistory()
  );
  const [draftInvoiceCount, setDraftInvoiceCount] = useState<number>(
    () =>
      loadPurchaseInvoices().filter((i) => i.status === 'Draft Review').length
  );

  const [selectedProductId, setSelectedProductId] = useState<string>(() => {
    const prods = loadGalleryProducts();
    if (globalSearchQuery && prods.some((p) => p.id === globalSearchQuery)) {
      return globalSearchQuery;
    }
    return prods.find((p) => p.sku === 'CP001')?.id || prods[0]?.id || '';
  });

  const [ledgerMode, setLedgerMode] = useState<'selected' | 'all'>('selected');
  const [showSellingOverlay, setShowSellingOverlay] = useState(false);

  // Manual Price Revision Form
  const [isRevisionOpen, setIsRevisionOpen] = useState(false);
  const [revEffectiveDate, setRevEffectiveDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [revRetail, setRevRetail] = useState<number>(0);
  const [revWholesale, setRevWholesale] = useState<number>(0);
  const [revTaxInclusive, setRevTaxInclusive] = useState<boolean>(true);
  const [revNote, setRevNote] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (globalSearchQuery && products.some((p) => p.id === globalSearchQuery)) {
      setSelectedProductId(globalSearchQuery);
      setGlobalSearchQuery('');
    }
  }, [globalSearchQuery, products, setGlobalSearchQuery]);

  useEffect(() => {
    const sync = () => {
      setProducts(loadGalleryProducts());
      setBatches(loadPurchaseBatches());
      setSellingHistory(loadSellingPriceHistory());
      setDraftInvoiceCount(
        loadPurchaseInvoices().filter((i) => i.status === 'Draft Review').length
      );
    };
    window.addEventListener('gn-products-updated', sync);
    return () => window.removeEventListener('gn-products-updated', sync);
  }, []);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0] || null,
    [products, selectedProductId]
  );

  useEffect(() => {
    if (selectedProduct) {
      setRevRetail(selectedProduct.retailRate ?? selectedProduct.price ?? 0);
      setRevWholesale(selectedProduct.wholesaleRate ?? 0);
      setRevTaxInclusive(selectedProduct.taxInclusive ?? true);
    }
  }, [selectedProduct]);

  const productBatches = useMemo(() => {
    const list =
      ledgerMode === 'all'
        ? batches
        : batches.filter((b) => b.productId === selectedProduct?.id);
    return [...list].sort((a, b) => a.purchaseDate.localeCompare(b.purchaseDate));
  }, [batches, ledgerMode, selectedProduct?.id]);

  const productSellingHistory = useMemo(() => {
    const list =
      ledgerMode === 'all'
        ? sellingHistory
        : sellingHistory.filter((s) => s.productId === selectedProduct?.id);
    return [...list].sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate));
  }, [sellingHistory, ledgerMode, selectedProduct?.id]);

  const chartData = useMemo(() => {
    if (!selectedProduct) return [];
    const prodOnly = batches
      .filter((b) => b.productId === selectedProduct.id)
      .sort((a, b) => a.purchaseDate.localeCompare(b.purchaseDate));
    return prodOnly.map((b) => ({
      dateLabel: formatDateDisplay(b.purchaseDate),
      rawDate: b.purchaseDate,
      supplier: b.supplierName,
      purchaseRate: b.netUnitPurchaseRate,
      landedCost: b.landedCostPerUnit,
      retailPrice: b.retailPriceAtPurchase || selectedProduct.retailRate || 0,
      wholesalePrice: b.wholesalePriceAtPurchase || selectedProduct.wholesaleRate || 0,
    }));
  }, [batches, selectedProduct]);

  const batchSummary = useMemo(() => {
    if (chartData.length === 0) {
      return {
        minRate: 0,
        maxRate: 0,
        latestRate: 0,
        latestLanded: 0,
        deltaFromPrev: 0,
      };
    }
    const rates = chartData.map((d) => d.purchaseRate);
    const latest = chartData[chartData.length - 1];
    const prev = chartData.length > 1 ? chartData[chartData.length - 2] : null;
    return {
      minRate: Math.min(...rates),
      maxRate: Math.max(...rates),
      latestRate: latest.purchaseRate,
      latestLanded: latest.landedCost,
      deltaFromPrev: prev ? latest.purchaseRate - prev.purchaseRate : 0,
    };
  }, [chartData]);

  const handleSaveManualRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const now = new Date().toISOString();
    const entry: SellingPriceHistoryEntry = {
      id: `SPH-${Date.now()}`,
      productId: selectedProduct.id,
      variantLabel: selectedProduct.size || 'Standard',
      effectiveDate: revEffectiveDate,
      retailPrice: revRetail,
      wholesalePrice: revWholesale,
      taxInclusive: revTaxInclusive,
      gstPercent: selectedProduct.gstPercent ?? 5,
      source: 'manual_edit',
      notes: revNote.trim() || 'Manual retail/wholesale rate update',
      updatedAt: now,
    };
    const nextHist = [entry, ...sellingHistory];
    setSellingHistory(nextHist);
    saveSellingPriceHistory(nextHist);

    const nextProducts = products.map((p) =>
      p.id === selectedProduct.id
        ? {
            ...p,
            price: revRetail,
            retailRate: revRetail,
            wholesaleRate: revWholesale,
            taxInclusive: revTaxInclusive,
            updatedAt: now,
          }
        : p
    );
    setProducts(nextProducts);
    saveGalleryProducts(nextProducts);

    setIsRevisionOpen(false);
    setRevNote('');
    setToastMsg(`Saved selling price revision for ${selectedProduct.name}.`);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const needsPhotoCount = useMemo(
    () => products.filter((p) => p.images.length === 0).length,
    [products]
  );

  return (
    <div className="max-w-[1440px] mx-auto pb-12 space-y-5">
      <ProductOperationsHeader
        currentScreen="price-history"
        title="Price & Batch Purchase History"
        subtitle="Track every supplier invoice batch separately without overwriting older purchase rates. Inspect landed cost, recoverable GST, and retail/wholesale price revisions."
        draftInvoiceCount={draftInvoiceCount}
        totalProductsCount={products.length}
        totalBatchesCount={batches.length}
        needsPhotoCount={needsPhotoCount}
        rightActions={
          <button
            type="button"
            onClick={() => setActiveTab('purchase-invoices')}
            className={DARK_CTA_PILL}
          >
            + Upload New Invoice
          </button>
        }
      />

      {toastMsg && (
        <div className={`p-3.5 rounded-[20px] ${PASTEL_KPI_THEMES.mint.card} text-xs font-bold ${PASTEL_KPI_THEMES.mint.title} flex items-center gap-2`}>
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Product Picker & Scope Controls */}
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="space-y-1 w-full sm:min-w-[260px] flex-1 max-w-md">
            <label className="text-[11px] font-bold text-[#6b655e]">
              Inspect Product History
            </label>
            <select
              value={selectedProduct?.id || ''}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                setLedgerMode('selected');
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#ebe4d8] bg-[#faf7f2] text-xs font-bold text-[#1e1e24] outline-none"
            >
              {products.map((p) => {
                const count = batches.filter((b) => b.productId === p.id).length;
                return (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.size || 'Std'} ({p.sku}) · {count} batch{count === 1 ? '' : 'es'}
                  </option>
                );
              })}
            </select>
          </div>

          {selectedProduct && (
            <div className="text-xs text-[#57534e] space-y-0.5 pt-3 lg:pt-0">
              <div className="font-extrabold text-[#1e1e24]">
                {selectedProduct.name} · {selectedProduct.size || 'Standard'} ({selectedProduct.sku})
              </div>
              <div className="tabular-nums">
                Current Retail: <strong>{formatRupee(selectedProduct.retailRate ?? selectedProduct.price ?? 0)}</strong>
                <span aria-hidden="true"> · </span>
                Wholesale: <strong>{formatRupee(selectedProduct.wholesaleRate ?? 0)}</strong>
                <span aria-hidden="true"> · </span>
                Stock: <strong>{(selectedProduct.showroomStock || 0) + (selectedProduct.warehouseStock || 0)} {selectedProduct.unit || 'pcs'}</strong>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#faf7f2] border border-[#ebe4d8] rounded-full shrink-0 overflow-x-auto max-w-full self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setLedgerMode('selected')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
              ledgerMode === 'selected'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#6b655e] hover:text-[#1e1e24]'
            }`}
          >
            Selected Product
          </button>
          <button
            type="button"
            onClick={() => setLedgerMode('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
              ledgerMode === 'all'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#6b655e] hover:text-[#1e1e24]'
            }`}
          >
            All Products Log ({batches.length})
          </button>
        </div>
      </div>

      {/* Historical Purchase Rate & Landed Cost Chart */}
      {selectedProduct && (
        <div className={SECTION_CARD}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={HEADER_ICON_BOX}>
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#1e1e24]">
                  {selectedProduct.name} — {selectedProduct.size || 'Standard'} Historical Purchase &amp; Landed Rates
                </h2>
                <p className="text-xs text-[#6b655e]">
                  Chronological purchase rates per unit across suppliers &amp; invoices
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 font-semibold text-[#57534e] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showSellingOverlay}
                  onChange={(e) => setShowSellingOverlay(e.target.checked)}
                  className="accent-[#1e1e24]"
                />
                <span>Overlay Retail &amp; Wholesale</span>
              </label>

              {chartData.length > 0 && (
                <div className="flex items-center gap-3 tabular-nums">
                  <span>
                    Latest Purchase: <strong>{formatRupee(batchSummary.latestRate)}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Landed: <strong className="text-emerald-800">{formatRupee(batchSummary.latestLanded)}</strong>
                  </span>
                  {batchSummary.deltaFromPrev !== 0 && (
                    <span
                      className={`inline-flex items-center font-bold ${
                        batchSummary.deltaFromPrev > 0 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {batchSummary.deltaFromPrev > 0 ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      {formatRupee(Math.abs(batchSummary.deltaFromPrev))} vs prev
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {chartData.length > 0 ? (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gnPurchGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1e1e24" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#1e1e24" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="gnLandedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#15803d" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#15803d" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#efe9df" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#57534e' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#57534e' }}
                    tickFormatter={(v) => `₹${v}`}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #ece5db',
                      fontSize: '12px',
                    }}
                    formatter={(value, name) => [
                      formatRupee(Number(value) || 0),
                      String(name || ''),
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area
                    type="monotone"
                    dataKey="purchaseRate"
                    name="Purchase Rate"
                    stroke="#1e1e24"
                    strokeWidth={2.5}
                    fill="url(#gnPurchGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="landedCost"
                    name="Landed Cost"
                    stroke="#15803d"
                    strokeWidth={2}
                    fill="url(#gnLandedGrad)"
                  />
                  {showSellingOverlay && (
                    <>
                      <Area
                        type="monotone"
                        dataKey="retailPrice"
                        name="Retail Price"
                        stroke="#b45309"
                        strokeWidth={2}
                        fill="none"
                      />
                      <Area
                        type="monotone"
                        dataKey="wholesalePrice"
                        name="Wholesale Price"
                        stroke="#0369a1"
                        strokeWidth={2}
                        fill="none"
                      />
                    </>
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[#78716c] bg-[#faf7f2] rounded-xl border border-dashed border-[#ddd4c6]">
              No purchase batch history recorded yet for {selectedProduct.name}. Upload &amp; confirm an invoice to begin tracking historical rates.
            </div>
          )}
        </div>
      )}

      {/* Ledger 1: Purchase Batch & Landed Cost History (Immutable) */}
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xs overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-[#ebe4d8] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#eef5fc] border border-[#d0e2f4] text-[#1d4d7a] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#1e1e24]">
                Purchase Batch &amp; Landed Cost Ledger
              </h2>
              <p className="text-[11px] text-[#6b655e]">
                Separate record for every invoice purchase · Older invoice rates are never overwritten
              </p>
            </div>
          </div>
          <span className={`${PASTEL_KPI_THEMES.sky.pill} px-3 py-1 rounded-full text-xs font-bold tabular-nums`}>
            {productBatches.length} batch record(s)
          </span>
        </div>

        <div className="overflow-x-auto bg-[#fdfbf8]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#faf7f2] text-[11px] font-bold text-[#6b655e] border-b border-[#ebe4d8]">
              <tr>
                <th className="py-2.5 px-3">Purchase Date</th>
                <th className="py-2.5 px-3">Invoice / Batch</th>
                <th className="py-2.5 px-3">Supplier</th>
                {ledgerMode === 'all' && <th className="py-2.5 px-3">Product</th>}
                <th className="py-2.5 px-3 text-right">Qty (SR/WH)</th>
                <th className="py-2.5 px-3 text-right">Purchase Rate</th>
                <th className="py-2.5 px-3 text-right">GST &amp; ITC</th>
                <th className="py-2.5 px-3 text-right">Addl. Exp/Unit</th>
                <th className="py-2.5 px-3 text-right">Landed Cost/Unit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2ece3] tabular-nums">
              {productBatches.map((b) => (
                <tr key={b.id} className="hover:bg-[#faf7f2]/70">
                  <td className="py-2.5 px-3 font-semibold text-[#1e1e24] whitespace-nowrap">
                    {formatDateDisplay(b.purchaseDate)}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-[#1e1e24]">{b.invoiceNumber}</div>
                    <div className="text-[10px] text-[#78716c]">{b.batchNumber}</div>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[#262422]">
                    {b.supplierName}
                  </td>
                  {ledgerMode === 'all' && (
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#1e1e24]">{b.productName}</div>
                      <div className="text-[10px] text-[#78716c]">
                        {b.productCode} · {b.size}
                      </div>
                    </td>
                  )}
                  <td className="py-2.5 px-3 text-right">
                    <div className="font-bold text-[#1e1e24]">{b.quantity}</div>
                    <div className="text-[10px] text-[#78716c]">
                      SR {b.showroomAllocated} · WH {b.warehouseAllocated}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="font-bold text-[#1e1e24]">
                      {formatRupee(b.netUnitPurchaseRate)}
                    </div>
                    {b.discountPercent > 0 && (
                      <div className="text-[10px] text-[#78716c]">
                        Gross {formatRupee(b.grossUnitRate)} (-{b.discountPercent}%)
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div>
                      {b.gstPercent}% ({formatRupee(b.gstAmountPerUnit)})
                    </div>
                    <div
                      className={`text-[10px] font-bold ${
                        b.isGstRecoverable ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {b.isGstRecoverable ? 'Recoverable ITC' : 'Added to Cost'}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#57534e]">
                    <div>{formatRupee(b.allocatedAdditionalExpensePerUnit)}</div>
                    {b.allocatedAdditionalExpensePerUnit > 0 && b.netUnitPurchaseRate > 0 && (
                      <div className="text-[10px] text-[#78716c]">
                        {(
                          b.allocatedAdditionalExpensePercent ??
                          (b.allocatedAdditionalExpensePerUnit / b.netUnitPurchaseRate) * 100
                        )
                          .toFixed(1)
                          .replace(/\.0$/, '')}
                        %
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <span className="text-sm font-extrabold text-emerald-900">
                      {formatRupee(b.landedCostPerUnit)}
                    </span>
                  </td>
                </tr>
              ))}
              {productBatches.length === 0 && (
                <tr>
                  <td
                    colSpan={ledgerMode === 'all' ? 9 : 8}
                    className="py-8 text-center text-[#78716c]"
                  >
                    No purchase batch records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ledger 2: Separate Retail & Wholesale Selling Price History */}
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xs overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-[#ebe4d8] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#1e1e24]">
              Retail &amp; Wholesale Selling Price History
            </h2>
            <p className="text-[11px] text-[#6b655e]">
              Maintained independently from purchase batches with effective dates
            </p>
          </div>

          {selectedProduct && (
            <button
              type="button"
              onClick={() => setIsRevisionOpen((v) => !v)}
              className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
            >
              <Plus className="w-3.5 h-3.5 text-[#c3e6cf]" />
              <span>Record Price Revision</span>
            </button>
          )}
        </div>

        {isRevisionOpen && selectedProduct && (
          <form
            onSubmit={handleSaveManualRevision}
            className="p-4 bg-[#faf7f2] border-b border-[#ece5db] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs items-end"
          >
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#57534e]">Effective Date</label>
              <input
                type="date"
                required
                value={revEffectiveDate}
                onChange={(e) => setRevEffectiveDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white tabular-nums outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#57534e]">Retail Price (₹)</label>
              <input
                type="number"
                required
                min={0}
                value={revRetail}
                onChange={(e) => setRevRetail(Number(e.target.value || 0))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-bold tabular-nums outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#57534e]">Wholesale Price (₹)</label>
              <input
                type="number"
                required
                min={0}
                value={revWholesale}
                onChange={(e) => setRevWholesale(Number(e.target.value || 0))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-bold tabular-nums outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#57534e]">Tax Basis</label>
              <select
                value={revTaxInclusive ? 'inc' : 'exc'}
                onChange={(e) => setRevTaxInclusive(e.target.value === 'inc')}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-semibold outline-none"
              >
                <option value="inc">Tax Inclusive</option>
                <option value="exc">Tax Exclusive</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#57534e]">Revision Note</label>
              <input
                type="text"
                value={revNote}
                onChange={(e) => setRevNote(e.target.value)}
                placeholder="Reason..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold whitespace-nowrap"
            >
              Save Revision
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#faf7f2] text-[11px] font-bold text-[#57534e] border-b border-[#ece5db]">
              <tr>
                <th className="py-2.5 px-3">Effective Date</th>
                {ledgerMode === 'all' && <th className="py-2.5 px-3">Product</th>}
                <th className="py-2.5 px-3">Variant</th>
                <th className="py-2.5 px-3 text-right">Retail Price</th>
                <th className="py-2.5 px-3 text-right">Wholesale Price</th>
                <th className="py-2.5 px-3">Tax Basis</th>
                <th className="py-2.5 px-3">Source</th>
                <th className="py-2.5 px-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2ece3] tabular-nums">
              {productSellingHistory.map((entry) => {
                const prod = products.find((p) => p.id === entry.productId);
                return (
                  <tr key={entry.id} className="hover:bg-[#faf7f2]/70">
                    <td className="py-2.5 px-3 font-semibold text-[#1e1e24] whitespace-nowrap">
                      {formatDateDisplay(entry.effectiveDate)}
                    </td>
                    {ledgerMode === 'all' && (
                      <td className="py-2.5 px-3 font-bold text-[#1e1e24]">
                        {prod?.name || entry.productId}
                      </td>
                    )}
                    <td className="py-2.5 px-3 text-[#57534e]">
                      {entry.variantLabel || 'Standard'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-extrabold text-[#1e1e24]">
                      {formatRupee(entry.retailPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#262422]">
                      {formatRupee(entry.wholesalePrice)}
                    </td>
                    <td className="py-2.5 px-3 text-[#57534e]">
                      {entry.taxInclusive ? 'Inclusive' : 'Exclusive'} · GST {entry.gstPercent}%
                    </td>
                    <td className="py-2.5 px-3 text-[#57534e]">
                      {entry.source === 'invoice_confirmation'
                        ? `Invoice ${entry.invoiceNumber || ''}`
                        : entry.source === 'bulk_pricing'
                        ? 'Bulk Pricing'
                        : 'Manual Revision'}
                    </td>
                    <td className="py-2.5 px-3 text-[#78716c]">{entry.notes || '—'}</td>
                  </tr>
                );
              })}
              {productSellingHistory.length === 0 && (
                <tr>
                  <td
                    colSpan={ledgerMode === 'all' ? 8 : 7}
                    className="py-8 text-center text-[#78716c]"
                  >
                    No selling price revisions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
