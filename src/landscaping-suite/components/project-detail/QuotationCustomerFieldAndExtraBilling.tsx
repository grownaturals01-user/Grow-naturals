import React, { useEffect, useMemo, useState } from 'react';
import {
  CustomerFieldProductItem,
  ExtraProductBillingItem,
  LandscapingProject,
  QuotationLineItem,
  QuotationRevision,
} from '../../types/landscaping';
import {
  calculateExtraProductsBillingSummary,
  formatCurrency,
} from '../../utils/calculations';
import {
  buildWorkspaceProductCatalog,
  CatalogProductItem,
  findCatalogProduct,
} from '../../utils/productCatalog';
import {
  mergeQuotationItemsIntoMaterialStock,
} from '../../utils/materialStockSync';
import { useCalculator } from '../../context/CalculatorContext';
import { DeleteActionButton } from '../common/ActionIconButtons';
import {
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Layers,
  PackageCheck,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';

interface QuotationCustomerFieldAndExtraBillingProps {
  project: LandscapingProject;
  activeRevision?: QuotationRevision | null;
  allRevisions?: QuotationRevision[];
  allProjects: LandscapingProject[];
  currency: string;
  onSaveProjectUpdates: (patch: Partial<LandscapingProject>) => void;
  onMoveToMaterialsStock?: () => void;
  onNotify?: (msg: string) => void;
  mode?: 'both' | 'customer_field_only' | 'extra_billing_only';
  standaloneStep7?: boolean;
}

const CATEGORY_LABELS: Record<QuotationLineItem['category'], string> = {
  plants: 'Plants',
  pots: 'Pots',
  materials: 'Materials',
  labour: 'Labour',
  transport: 'Transport',
};

const FIELD_STATUS_STYLES: Record<CustomerFieldProductItem['fieldStatus'], string> = {
  Allocated: 'bg-[#FCF3E1] text-[#7A5108] border-[#F3E5C8]',
  'Delivered to Site': 'bg-[#E9F2FC] text-[#184B8C] border-[#D6E6F9]',
  Installed: 'bg-[#E9F4ED] text-[#17593A] border-[#CBE4D4]',
};

const BILL_STATUS_STYLES: Record<ExtraProductBillingItem['billingStatus'], string> = {
  Unbilled: 'bg-[#FCF3E1] text-[#7A5108] border-[#F3E5C8]',
  'Billed Separately': 'bg-[#EFEBFB] text-[#42307D] border-[#DFD8F7]',
  Paid: 'bg-[#E9F4ED] text-[#17593A] border-[#CBE4D4]',
};

export const QuotationCustomerFieldAndExtraBilling: React.FC<
  QuotationCustomerFieldAndExtraBillingProps
> = ({
  project,
  activeRevision,
  allRevisions = [],
  allProjects,
  currency,
  onSaveProjectUpdates,
  onMoveToMaterialsStock,
  onNotify,
  mode = 'both',
  standaloneStep7 = false,
}) => {
  const { openCalculator } = useCalculator();

  // Which view tab or show-both toggle (used when mode === 'both')
  const [activeTab, setActiveTab] = useState<'both' | 'customer_field' | 'extra_billing'>('both');

  // Revision source selector for Quotation Products list
  const availableSources = useMemo(() => {
    const list: Array<{ id: string; label: string; items: QuotationLineItem[]; code: string }> = [];
    allRevisions.forEach((rev) => {
      if ((rev.items || []).length > 0 || rev.id === activeRevision?.id) {
        list.push({
          id: rev.id,
          label: `${rev.revisionCode} (V${rev.versionNumber || 1} · ${rev.status})`,
          items: rev.items || [],
          code: rev.revisionCode,
        });
      }
    });
    if (
      list.length === 0 &&
      (project.step3Quotation?.items || []).length > 0
    ) {
      list.push({
        id: 'step3-quote',
        label: `${project.step3Quotation.quotationNumber || 'Quotation'} (Base BOQ)`,
        items: project.step3Quotation.items,
        code: project.step3Quotation.quotationNumber || 'QTN',
      });
    }
    return list;
  }, [allRevisions, activeRevision?.id, project.step3Quotation]);

  const [sourceId, setSourceId] = useState<string>(
    activeRevision?.id || availableSources[0]?.id || ''
  );

  useEffect(() => {
    if (activeRevision?.id && availableSources.some((s) => s.id === activeRevision.id)) {
      setSourceId(activeRevision.id);
    } else if (!availableSources.some((s) => s.id === sourceId)) {
      setSourceId(availableSources[0]?.id || '');
    }
  }, [activeRevision?.id, availableSources, sourceId]);

  const currentSource =
    availableSources.find((s) => s.id === sourceId) ||
    availableSources[0] || {
      id: activeRevision?.id || 'empty',
      label: activeRevision?.revisionCode || 'Active Quotation',
      items: activeRevision?.items || project.step3Quotation?.items || [],
      code: activeRevision?.revisionCode || project.step3Quotation?.quotationNumber || 'QTN',
    };

  const quotationProducts = currentSource.items || [];
  const customerFieldProducts = project.customerFieldProducts || [];
  const extraProductBills = project.extraProductBills || [];
  const materialStockPlan = project.step4Planning?.procurementPlan || [];

  // Selection checkboxes & move quantity overrides for quotation products
  const [selectedQuoteIds, setSelectedQuoteIds] = useState<Record<string, boolean>>({});
  const [moveQtyOverrides, setMoveQtyOverrides] = useState<Record<string, number>>({});

  useEffect(() => {
    setSelectedQuoteIds({});
    setMoveQtyOverrides({});
  }, [currentSource.id, project.id]);

  const movedSourceIds = useMemo(() => {
    const ids = new Set<string>();
    const names = new Set<string>();
    customerFieldProducts.forEach((cf) => {
      if (cf.sourceQuotationItemId) ids.add(cf.sourceQuotationItemId);
      names.add(cf.name.trim().toLowerCase());
    });
    return { ids, names };
  }, [customerFieldProducts]);

  const stockSourceIds = useMemo(() => {
    const ids = new Set<string>();
    const names = new Set<string>();
    materialStockPlan.forEach((p) => {
      if (p.sourceQuotationItemId) ids.add(p.sourceQuotationItemId);
      names.add(p.name.trim().toLowerCase());
    });
    return { ids, names };
  }, [materialStockPlan]);

  const isQuoteItemAlreadyMoved = (item: QuotationLineItem) =>
    movedSourceIds.ids.has(item.id) ||
    movedSourceIds.names.has(item.name.trim().toLowerCase());

  const isQuoteItemInMaterialStock = (item: QuotationLineItem) =>
    stockSourceIds.ids.has(item.id) ||
    stockSourceIds.names.has(item.name.trim().toLowerCase());

  const selectedCount = useMemo(
    () => quotationProducts.filter((it) => Boolean(selectedQuoteIds[it.id])).length,
    [quotationProducts, selectedQuoteIds]
  );

  const allSelected =
    quotationProducts.length > 0 && selectedCount === quotationProducts.length;

  const toggleSelectAllQuote = () => {
    if (allSelected) {
      setSelectedQuoteIds({});
      return;
    }
    const next: Record<string, boolean> = {};
    quotationProducts.forEach((it) => {
      next[it.id] = true;
    });
    setSelectedQuoteIds(next);
  };

  const selectUnmovedQuoteItems = () => {
    const next: Record<string, boolean> = {};
    quotationProducts.forEach((it) => {
      if (!isQuoteItemAlreadyMoved(it) || !isQuoteItemInMaterialStock(it)) {
        next[it.id] = true;
      }
    });
    setSelectedQuoteIds(next);
  };

  const handleMoveSelectedToCustomerField = (goToStep7 = false) => {
    const chosen = quotationProducts.filter((it) => Boolean(selectedQuoteIds[it.id]));
    if (chosen.length === 0) {
      onNotify?.('Select at least one quotation product to add to Customer Field & Material & Stock.');
      return;
    }

    const { nextProcurementPlan, nextCustomerFieldProducts } =
      mergeQuotationItemsIntoMaterialStock(
        project,
        chosen.map((item) => ({
          item,
          quantityOverride: moveQtyOverrides[item.id] ?? item.quantity,
          revisionCode: currentSource.code,
        }))
      );

    onSaveProjectUpdates({
      customerFieldProducts: nextCustomerFieldProducts,
      step4Planning: {
        ...project.step4Planning,
        procurementPlan: nextProcurementPlan,
      },
    });
    setSelectedQuoteIds({});
    onNotify?.(
      `Added ${chosen.length} quotation product${chosen.length === 1 ? '' : 's'} to Customer Field & Step 07 Materials & Stock.`
    );
    if (goToStep7 && onMoveToMaterialsStock) {
      onMoveToMaterialsStock();
    }
  };

  const handleOpenStep7MaterialsStock = () => {
    if (customerFieldProducts.length > 0) {
      const missingInStock = customerFieldProducts.filter(
        (cf) =>
          !materialStockPlan.some(
            (p) =>
              (cf.sourceQuotationItemId && p.sourceQuotationItemId === cf.sourceQuotationItemId) ||
              p.name.trim().toLowerCase() === cf.name.trim().toLowerCase()
          )
      );
      if (missingInStock.length > 0) {
        const { nextProcurementPlan } = mergeQuotationItemsIntoMaterialStock(
          project,
          missingInStock.map((cf) => ({
            item: {
              id: cf.sourceQuotationItemId || cf.id,
              category: cf.category,
              name: cf.name,
              spec: cf.spec || '',
              size: cf.size,
              color: cf.color,
              variety: cf.variety,
              quantity: cf.quantity,
              unit: cf.unit,
              unitPrice: cf.unitPrice,
              total: cf.total,
            },
            quantityOverride: cf.quantity,
            revisionCode: cf.revisionCode,
          }))
        );
        onSaveProjectUpdates({
          step4Planning: {
            ...project.step4Planning,
            procurementPlan: nextProcurementPlan,
          },
        });
      }
    }
    onMoveToMaterialsStock?.();
  };

  const handleUpdateCustomerFieldItem = (
    id: string,
    patch: Partial<CustomerFieldProductItem>
  ) => {
    const nextList = customerFieldProducts.map((item) => {
      if (item.id !== id) return item;
      const merged = { ...item, ...patch };
      const qty = Math.max(0, Number(merged.quantity) || 0);
      const rate = Math.max(0, Number(merged.unitPrice) || 0);
      return {
        ...merged,
        quantity: qty,
        unitPrice: rate,
        total: qty * rate,
      };
    });
    onSaveProjectUpdates({ customerFieldProducts: nextList });
  };

  const handleDeleteCustomerFieldItem = (item: CustomerFieldProductItem) => {
    const nextList = customerFieldProducts.filter((it) => it.id !== item.id);
    onSaveProjectUpdates({ customerFieldProducts: nextList });
    onNotify?.(`Removed "${item.name}" from Customer Field.`);
  };

  const customerFieldTotalValue = useMemo(
    () =>
      customerFieldProducts.reduce(
        (sum, it) => sum + (Number(it.total) || Number(it.quantity) * Number(it.unitPrice) || 0),
        0
      ),
    [customerFieldProducts]
  );

  // ============================================================================
  // PANEL 2: ALL PRODUCTS CATALOG -> EXTRA PRODUCTS -> SEPARATE CUSTOMER BILLING
  // ============================================================================
  const catalog = useMemo(
    () => buildWorkspaceProductCatalog(allProjects, project),
    [allProjects, project]
  );

  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<
    'all' | QuotationLineItem['category']
  >('all');

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return catalog.filter((prod) => {
      if (catalogCategory !== 'all' && prod.category !== catalogCategory) return false;
      if (!q) return true;
      return (
        prod.name.toLowerCase().includes(q) ||
        prod.spec.toLowerCase().includes(q) ||
        prod.variety.toLowerCase().includes(q) ||
        prod.color.toLowerCase().includes(q) ||
        prod.size.toLowerCase().includes(q) ||
        prod.source.toLowerCase().includes(q)
      );
    });
  }, [catalog, catalogSearch, catalogCategory]);

  // Extra product draft state (auto-populated dynamically on product selection)
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('');
  const [autoFetchedLabel, setAutoFetchedLabel] = useState<string | null>(null);
  const [extraName, setExtraName] = useState('');
  const [extraCategory, setExtraCategory] =
    useState<QuotationLineItem['category']>('plants');
  const [extraSpec, setExtraSpec] = useState('');
  const [extraSize, setExtraSize] = useState('');
  const [extraColor, setExtraColor] = useState('');
  const [extraVariety, setExtraVariety] = useState('');
  const [extraQty, setExtraQty] = useState<number>(1);
  const [extraUnit, setExtraUnit] = useState('Nos');
  const [extraUnitPrice, setExtraUnitPrice] = useState<number>(0);
  const [extraTaxPercent, setExtraTaxPercent] = useState<number>(0);
  const [extraDiscount, setExtraDiscount] = useState<number>(0);
  const [extraBillStatus, setExtraBillStatus] =
    useState<ExtraProductBillingItem['billingStatus']>('Billed Separately');
  const [extraNotes, setExtraNotes] = useState('');

  const applyCatalogProductToExtraForm = (prod: CatalogProductItem) => {
    setSelectedCatalogId(prod.id);
    setExtraName(prod.name);
    setExtraCategory(prod.category);
    setExtraSpec(prod.spec || '');
    setExtraSize(prod.size || '');
    setExtraColor(prod.color || '');
    setExtraVariety(prod.variety || '');
    setExtraUnit(prod.unit || 'Nos');
    setExtraUnitPrice(Number(prod.unitPrice) || 0);
    setExtraTaxPercent(Number(prod.taxPercent) || 0);
    setAutoFetchedLabel(prod.source);
  };

  const handleExtraNameChange = (val: string) => {
    setExtraName(val);
    const matched = findCatalogProduct(catalog, val);
    if (matched) {
      applyCatalogProductToExtraForm(matched);
    } else {
      setSelectedCatalogId('');
      setAutoFetchedLabel(null);
    }
  };

  const draftSubtotal = Math.max(0, Number(extraQty) || 0) * Math.max(0, Number(extraUnitPrice) || 0);
  const draftTaxable = Math.max(0, draftSubtotal - Math.max(0, Number(extraDiscount) || 0));
  const draftTaxAmt = (draftTaxable * Math.max(0, Number(extraTaxPercent) || 0)) / 100;
  const draftTotal = draftTaxable + draftTaxAmt;

  const handleAddExtraProductBill = () => {
    if (!extraName.trim()) {
      onNotify?.('Select a product from All Products or enter a product name.');
      return;
    }

    const qty = Math.max(0, Number(extraQty) || 1);
    const unitPrice = Math.max(0, Number(extraUnitPrice) || 0);
    const taxPercent = Math.max(0, Number(extraTaxPercent) || 0);
    const discountAmount = Math.max(0, Number(extraDiscount) || 0);
    const lineSubtotal = qty * unitPrice;
    const taxable = Math.max(0, lineSubtotal - discountAmount);
    const taxAmount = (taxable * taxPercent) / 100;
    const total = taxable + taxAmount;

    const newExtra: ExtraProductBillingItem = {
      id: `epb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      catalogProductId: selectedCatalogId || undefined,
      category: extraCategory,
      name: extraName.trim(),
      spec: extraSpec.trim(),
      size: extraSize.trim() || undefined,
      color: extraColor.trim() || undefined,
      variety: extraVariety.trim() || undefined,
      quantity: qty,
      unit: extraUnit.trim() || 'Nos',
      unitPrice,
      taxPercent,
      discountAmount,
      lineSubtotal,
      taxAmount,
      total,
      addedDate: new Date().toISOString().split('T')[0],
      billingStatus: extraBillStatus,
      paidAmount: extraBillStatus === 'Paid' ? total : 0,
      notes: extraNotes.trim() || undefined,
    };

    const nextBills = [...extraProductBills, newExtra];
    onSaveProjectUpdates({ extraProductBills: nextBills });
    onNotify?.(
      `Added "${newExtra.name}" (${formatCurrency(newExtra.total, currency)}) to Separate Customer Billing.`
    );

    setSelectedCatalogId('');
    setAutoFetchedLabel(null);
    setExtraName('');
    setExtraSpec('');
    setExtraSize('');
    setExtraColor('');
    setExtraVariety('');
    setExtraQty(1);
    setExtraDiscount(0);
    setExtraNotes('');
  };

  const handleUpdateExtraBillItem = (
    id: string,
    patch: Partial<ExtraProductBillingItem>
  ) => {
    const nextBills = extraProductBills.map((item) => {
      if (item.id !== id) return item;
      const merged = { ...item, ...patch };
      const qty = Math.max(0, Number(merged.quantity) || 0);
      const rate = Math.max(0, Number(merged.unitPrice) || 0);
      const disc = Math.max(0, Number(merged.discountAmount) || 0);
      const taxPct = Math.max(0, Number(merged.taxPercent) || 0);
      const sub = qty * rate;
      const taxable = Math.max(0, sub - disc);
      const taxAmt = (taxable * taxPct) / 100;
      const tot = taxable + taxAmt;
      const nextPaid =
        merged.billingStatus === 'Paid'
          ? tot
          : merged.billingStatus === 'Unbilled' && patch.billingStatus === 'Unbilled'
          ? 0
          : Math.min(tot, Math.max(0, Number(merged.paidAmount) || 0));

      return {
        ...merged,
        quantity: qty,
        unitPrice: rate,
        discountAmount: disc,
        taxPercent: taxPct,
        lineSubtotal: sub,
        taxAmount: taxAmt,
        total: tot,
        paidAmount: nextPaid,
      };
    });
    onSaveProjectUpdates({ extraProductBills: nextBills });
  };

  const handleDeleteExtraBillItem = (item: ExtraProductBillingItem) => {
    const nextBills = extraProductBills.filter((b) => b.id !== item.id);
    onSaveProjectUpdates({ extraProductBills: nextBills });
    onNotify?.(`Removed "${item.name}" from Separate Customer Billing.`);
  };

  const handleMarkAllExtraStatus = (
    status: ExtraProductBillingItem['billingStatus']
  ) => {
    if (extraProductBills.length === 0) return;
    const nextBills = extraProductBills.map((item) => ({
      ...item,
      billingStatus: status,
      paidAmount: status === 'Paid' ? item.total : status === 'Unbilled' ? 0 : item.paidAmount || 0,
    }));
    onSaveProjectUpdates({ extraProductBills: nextBills });
    onNotify?.(`Marked all extra products as "${status}".`);
  };

  const extraBillingSummary = useMemo(
    () => calculateExtraProductsBillingSummary(extraProductBills),
    [extraProductBills]
  );

  const lockedBaseContract =
    project.originalContractValue ??
    activeRevision?.grandTotal ??
    0;

  const handleCopySeparateBill = async () => {
    if (extraProductBills.length === 0) {
      onNotify?.('No extra products billed separately yet.');
      return;
    }
    const clientName = project.step1Enquiry?.clientName || 'Customer';
    const lines = [
      `SEPARATE EXTRA PRODUCTS BILL — ${clientName}`,
      `Project/Enquiry: ${project.convertedProjectId || project.enquiryId || project.code}`,
      `Date: ${new Date().toISOString().split('T')[0]}`,
      `----------------------------------------`,
      ...extraProductBills.map((item, idx) => {
        const attrs = [item.size, item.color, item.variety].filter(Boolean).join(' / ');
        return `${idx + 1}. ${item.name}${attrs ? ` (${attrs})` : ''} — ${item.quantity} ${item.unit} x ${formatCurrency(item.unitPrice, currency)} = ${formatCurrency(item.total, currency)} [${item.billingStatus}]`;
      }),
      `----------------------------------------`,
      `Extra Products Subtotal: ${formatCurrency(extraBillingSummary.subtotal, currency)}`,
      ...(extraBillingSummary.discountTotal > 0
        ? [`Discount: -${formatCurrency(extraBillingSummary.discountTotal, currency)}`]
        : []),
      `Tax / GST: ${formatCurrency(extraBillingSummary.taxTotal, currency)}`,
      `Separate Bill Total: ${formatCurrency(extraBillingSummary.grandTotal, currency)}`,
      `Paid: ${formatCurrency(extraBillingSummary.paidTotal, currency)}`,
      `Balance Due: ${formatCurrency(extraBillingSummary.balanceDue, currency)}`,
      `(Note: Base Quotation Contract of ${formatCurrency(lockedBaseContract, currency)} is billed separately.)`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      onNotify?.('Copied Separate Customer Bill summary to clipboard.');
    } catch {
      onNotify?.('Separate Customer Bill prepared for sharing.');
    }
  };

  const showCustomerFieldPanel =
    mode === 'customer_field_only' ||
    (mode === 'both' && (activeTab === 'both' || activeTab === 'customer_field'));
  const showExtraBillingPanel =
    mode === 'extra_billing_only' ||
    (mode === 'both' && (activeTab === 'both' || activeTab === 'extra_billing'));

  return (
    <div
      className={
        mode === 'customer_field_only' || standaloneStep7
          ? 'space-y-5'
          : 'pt-5 border-t border-[#EAE5DC] space-y-5'
      }
    >
      {/* Header & Summary Strip (hidden in customer_field_only inside Step 07 to avoid duplicate KPI header) */}
      {mode !== 'customer_field_only' && (
        <div className="rounded-[22px] bg-[#FAF8F4] border border-[#EAE5DC] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E9F4ED] text-[#17593A] border border-[#CBE4D4] flex items-center justify-center shrink-0">
                <PackageCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-extrabold text-[#1E2522]">
                  {mode === 'extra_billing_only'
                    ? 'Extra Products & Separate Customer Billing'
                    : 'Customer Field Allocation & Extra Products Separate Billing'}
                </h4>
                <p className="text-xs text-[#6B726E] mt-0.5">
                  {mode === 'extra_billing_only'
                    ? 'Pick any product from All Products to auto-fetch specs & bill the customer separately from the base quotation contract.'
                    : 'Select quotation items to move to the Customer Field, or pick any product from All Products to auto-fetch specs & bill the customer separately.'}
                </p>
              </div>
            </div>

            {mode === 'both' ? (
              <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#EAE5DC] rounded-full self-start lg:self-auto shrink-0">
                {(
                  [
                    { id: 'both', label: 'All Panels' },
                    { id: 'customer_field', label: `Customer Field (${customerFieldProducts.length})` },
                    { id: 'extra_billing', label: `Separate Bill (${extraProductBills.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'bg-black text-white'
                        : 'text-[#4B524E] hover:text-[#1E2522]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : (
              onMoveToMaterialsStock && (
                <button
                  type="button"
                  onClick={handleOpenStep7MaterialsStock}
                  className="px-3.5 py-1.5 rounded-full bg-[#E9F4ED] hover:bg-[#D6ECDF] text-[#143D2B] border border-[#CBE4D4] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start lg:self-auto shrink-0 transition-colors"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Move Quotation Products in Step 07: Materials &amp; Stock</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )
            )}
          </div>

          {/* KPI Chips */}
          {mode === 'both' ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3 rounded-2xl bg-white border border-[#EAE5DC]">
                <span className="text-[11px] font-semibold text-[#6B726E] block">
                  Quotation Products Listed
                </span>
                <span className="text-base font-extrabold text-[#1E2522] tabular-nums mt-0.5 block">
                  {quotationProducts.length} items
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[#E9F4ED] border border-[#CBE4D4]">
                <span className="text-[11px] font-semibold text-[#17593A] block">
                  Moved to Customer Field
                </span>
                <span className="text-base font-extrabold text-[#143D2B] tabular-nums mt-0.5 block">
                  {customerFieldProducts.length} · {formatCurrency(customerFieldTotalValue, currency)}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[#EFEBFB] border border-[#DFD8F7]">
                <span className="text-[11px] font-semibold text-[#42307D] block">
                  Extra Products Separate Bill
                </span>
                <span className="text-base font-extrabold text-[#2B1D54] tabular-nums mt-0.5 block">
                  {extraBillingSummary.itemCount} · {formatCurrency(extraBillingSummary.grandTotal, currency)}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8]">
                <span className="text-[11px] font-semibold text-[#7A5108] block">
                  Separate Bill Balance Due
                </span>
                <span className="text-base font-extrabold text-[#1E1A14] tabular-nums mt-0.5 block">
                  {formatCurrency(extraBillingSummary.balanceDue, currency)}
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-2xl bg-white border border-[#EAE5DC]">
                <span className="text-[11px] font-semibold text-[#6B726E] block">
                  All Products Catalog
                </span>
                <span className="text-base font-extrabold text-[#1E2522] tabular-nums mt-0.5 block">
                  {catalog.length} products
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[#EFEBFB] border border-[#DFD8F7]">
                <span className="text-[11px] font-semibold text-[#42307D] block">
                  Extra Products Separate Bill
                </span>
                <span className="text-base font-extrabold text-[#2B1D54] tabular-nums mt-0.5 block">
                  {extraBillingSummary.itemCount} · {formatCurrency(extraBillingSummary.grandTotal, currency)}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8]">
                <span className="text-[11px] font-semibold text-[#7A5108] block">
                  Separate Bill Balance Due
                </span>
                <span className="text-base font-extrabold text-[#1E1A14] tabular-nums mt-0.5 block">
                  {formatCurrency(extraBillingSummary.balanceDue, currency)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================
          PANEL 1: QUOTATION PRODUCTS -> SELECT & MOVE TO CUSTOMER FIELD
         ======================================================================== */}
      {showCustomerFieldPanel && (
        <div className="rounded-[22px] border border-[#EAE5DC] bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F1EDE5]">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#CBE4D4] text-[10px] font-bold uppercase tracking-wider">
                  {mode === 'customer_field_only' || standaloneStep7
                    ? 'Step 07 · Quotation Products'
                    : 'Step 1 · Quotation Products'}
                </span>
                <h5 className="text-sm font-extrabold text-[#1E2522]">
                  Select Quotation Products to Move to Customer Field
                </h5>
              </div>
              <p className="text-xs text-[#6B726E] mt-0.5">
                Tick products from the quotation list below to move them directly into the Customer Field allocation list &amp; Materials &amp; Stock inventory.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {availableSources.length > 1 && (
                <select
                  value={currentSource.id}
                  onChange={(e) => setSourceId(e.target.value)}
                  className="text-xs font-bold py-1.5 px-3 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[#1E2522]"
                >
                  {availableSources.map((src) => (
                    <option key={src.id} value={src.id}>
                      {src.label}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={selectUnmovedQuoteItems}
                disabled={quotationProducts.length === 0}
                className="px-3 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#F1EDE5] text-[#4B524E] border border-[#EAE5DC] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Select Unmoved
              </button>

              <button
                type="button"
                onClick={() => handleMoveSelectedToCustomerField(false)}
                disabled={selectedCount === 0}
                className="px-4 py-1.5 rounded-full bg-[#143D2B] hover:bg-black disabled:bg-[#D5CFC4] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shadow-xs"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>
                  {mode === 'customer_field_only' || standaloneStep7
                    ? `Move Selected to Customer Field & Stock (${selectedCount})`
                    : `Move Selected to Customer Field (${selectedCount})`}
                </span>
              </button>

              {mode !== 'customer_field_only' && onMoveToMaterialsStock && (
                <button
                  type="button"
                  onClick={() => handleMoveSelectedToCustomerField(true)}
                  disabled={selectedCount === 0}
                  className="px-4 py-1.5 rounded-full bg-[#143D2B] hover:bg-[#17593A] disabled:bg-[#D5CFC4] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shadow-xs"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Add to Material &amp; Stock · Step 07 ({selectedCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* Selectable Quotation Products Table */}
          {quotationProducts.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#FAF8F4] border border-dashed border-[#DFD8CC] text-center text-xs text-[#6B726E]">
              No quotation products found in {currentSource.code}. Add products to the BOQ table above first.
            </div>
          ) : (
            <div className="rounded-2xl border border-[#EAE5DC] overflow-hidden">
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse min-w-[820px] text-xs">
                  <thead>
                    <tr className="bg-[#FAF8F4] border-b border-[#EAE5DC] text-[11px] font-bold text-[#6B726E]">
                      <th className="py-2.5 px-3 w-10">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={toggleSelectAllQuote}
                          aria-label="Select all quotation products"
                          className="w-4 h-4 accent-black rounded cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3">Quotation Product</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Size / Color / Variety</th>
                      <th className="py-2.5 px-3 text-right">Move Qty</th>
                      <th className="py-2.5 px-3 text-right">Unit Rate</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                      <th className="py-2.5 px-3 text-right">Field Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EDE5]">
                    {quotationProducts.map((item) => {
                      const checked = Boolean(selectedQuoteIds[item.id]);
                      const alreadyMoved = isQuoteItemAlreadyMoved(item);
                      const inMaterialStock = isQuoteItemInMaterialStock(item);
                      const qtyVal = moveQtyOverrides[item.id] ?? item.quantity;

                      return (
                        <tr
                          key={item.id}
                          onClick={() =>
                            setSelectedQuoteIds((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className={`cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#E9F4ED]/70'
                              : alreadyMoved
                              ? 'bg-[#FAF8F4]/50 hover:bg-[#FAF8F4]'
                              : 'hover:bg-[#FAF8F4]'
                          }`}
                        >
                          <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setSelectedQuoteIds((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.checked,
                                }))
                              }
                              aria-label={`Select ${item.name}`}
                              className="w-4 h-4 accent-black rounded cursor-pointer"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-[#1E2522]">{item.name}</div>
                            {item.spec && (
                              <div className="text-[11px] text-[#6B726E]">{item.spec}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-[#4B524E] font-medium whitespace-nowrap">
                            {CATEGORY_LABELS[item.category] || item.category}
                          </td>
                          <td className="py-2.5 px-3">
                            {item.size || item.color || item.variety ? (
                              <div className="flex flex-wrap gap-1">
                                {item.size && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[10px] font-semibold">
                                    Size: {item.size}
                                  </span>
                                )}
                                {item.color && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FCF3E1]/70 border border-[#F0D8A8] text-[10px] font-semibold">
                                    Color: {item.color}
                                  </span>
                                )}
                                {item.variety && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#E9F4ED] border border-[#CBE4D4] text-[10px] font-semibold">
                                    {item.variety}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] text-[#8A918D]">Standard</span>
                            )}
                          </td>
                          <td
                            className="py-2.5 px-3 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-end gap-1">
                              <input
                                type="number"
                                min={0}
                                value={qtyVal}
                                onChange={(e) =>
                                  setMoveQtyOverrides((prev) => ({
                                    ...prev,
                                    [item.id]: Math.max(0, Number(e.target.value) || 0),
                                  }))
                                }
                                className="w-16 text-xs text-right tabular-nums py-1 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                              />
                              <span className="text-[11px] text-[#6B726E]">{item.unit}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums text-[#4B524E] whitespace-nowrap">
                            {formatCurrency(item.unitPrice, currency)}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#1E2522] whitespace-nowrap">
                            {formatCurrency(qtyVal * (Number(item.unitPrice) || 0), currency)}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1">
                              {alreadyMoved && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#CBE4D4] text-[10px] font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  In Customer Field
                                </span>
                              )}
                              {inMaterialStock && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E9F2FC] text-[#184B8C] border border-[#D6E6F9] text-[10px] font-bold">
                                  <Layers className="w-3 h-3" />
                                  In Material &amp; Stock
                                </span>
                              )}
                              {!alreadyMoved && !inMaterialStock && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#F7F3EC] text-[#6B726E] text-[10px] font-semibold">
                                  Not Moved
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Customer Field Products Persisted Ledger */}
          <div className="pt-2 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h6 className="text-xs font-extrabold text-[#1E2522] uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#17593A]" />
                <span>Customer Field Allocated Products ({customerFieldProducts.length})</span>
              </h6>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xs font-extrabold text-[#143D2B] tabular-nums">
                  Customer Field Value: {formatCurrency(customerFieldTotalValue, currency)}
                </span>
                {mode !== 'customer_field_only' && onMoveToMaterialsStock && (
                  <button
                    type="button"
                    onClick={handleOpenStep7MaterialsStock}
                    className="px-3 py-1 rounded-full bg-[#E9F4ED] hover:bg-[#D6ECDF] text-[#143D2B] border border-[#CBE4D4] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span>Go to Step 07: Materials &amp; Stock</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {customerFieldProducts.length === 0 ? (
              <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-dashed border-[#DFD8CC] text-xs text-[#6B726E] text-center">
                No products moved to Customer Field yet. Select quotation items above and click{' '}
                <strong>Move Selected to Customer Field</strong>.
              </div>
            ) : (
              <div className="rounded-2xl border border-[#CBE4D4] overflow-hidden">
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left border-collapse min-w-[820px] text-xs">
                    <thead>
                      <tr className="bg-[#E9F4ED]/70 border-b border-[#CBE4D4] text-[11px] font-bold text-[#143D2B]">
                        <th className="py-2.5 px-3">Customer Field Product</th>
                        <th className="py-2.5 px-3">Specs &amp; Source</th>
                        <th className="py-2.5 px-3 text-right">Field Qty</th>
                        <th className="py-2.5 px-3 text-right">Value</th>
                        <th className="py-2.5 px-3">Field Status</th>
                        <th className="py-2.5 px-3">Site / Field Notes</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF4F0]">
                      {customerFieldProducts.map((cf) => (
                        <tr key={cf.id} className="hover:bg-[#FAF8F4]">
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-[#1E2522]">{cf.name}</div>
                            <div className="text-[11px] text-[#6B726E]">
                              {CATEGORY_LABELS[cf.category] || cf.category} · Moved {cf.movedAt}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap gap-1">
                              {cf.revisionCode && (
                                <span className="px-2 py-0.5 rounded-full bg-[#E9F2FC] text-[#184B8C] font-mono text-[10px] font-bold">
                                  {cf.revisionCode}
                                </span>
                              )}
                              {cf.size && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[10px]">
                                  {cf.size}
                                </span>
                              )}
                              {cf.color && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FCF3E1] text-[10px]">
                                  {cf.color}
                                </span>
                              )}
                              {cf.variety && (
                                <span className="px-2 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] text-[10px]">
                                  {cf.variety}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1">
                              <input
                                type="number"
                                min={0}
                                value={cf.quantity}
                                onChange={(e) =>
                                  handleUpdateCustomerFieldItem(cf.id, {
                                    quantity: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-16 text-xs text-right tabular-nums py-1 px-2 rounded-lg bg-white border border-[#EAE5DC]"
                              />
                              <span className="text-[11px] text-[#6B726E]">{cf.unit}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums font-bold text-[#1E2522] whitespace-nowrap">
                            {formatCurrency(cf.total, currency)}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <select
                              value={cf.fieldStatus}
                              onChange={(e) =>
                                handleUpdateCustomerFieldItem(cf.id, {
                                  fieldStatus: e.target.value as CustomerFieldProductItem['fieldStatus'],
                                })
                              }
                              className={`text-[11px] font-bold py-1 px-2.5 rounded-full border cursor-pointer ${
                                FIELD_STATUS_STYLES[cf.fieldStatus]
                              }`}
                            >
                              <option value="Allocated">Allocated</option>
                              <option value="Delivered to Site">Delivered to Site</option>
                              <option value="Installed">Installed</option>
                            </select>
                          </td>
                          <td className="py-2.5 px-3 min-w-[160px]">
                            <input
                              type="text"
                              value={cf.notes || ''}
                              onChange={(e) =>
                                handleUpdateCustomerFieldItem(cf.id, { notes: e.target.value })
                              }
                              placeholder="Site zone / placement note..."
                              className="w-full text-[11px] py-1 px-2.5 rounded-lg bg-white border border-[#EAE5DC] text-[#4B524E]"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <DeleteActionButton
                              size="sm"
                              onClick={() => handleDeleteCustomerFieldItem(cf)}
                              title="Remove from Customer Field"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================
          PANEL 2: ALL PRODUCTS CATALOG -> EXTRA PRODUCTS -> SEPARATE CUSTOMER BILLING
         ======================================================================== */}
      {showExtraBillingPanel && (
        <div className="rounded-[22px] border border-[#EAE5DC] bg-white p-4 sm:p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F1EDE5]">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[#EFEBFB] text-[#42307D] border border-[#DFD8F7] text-[10px] font-bold uppercase tracking-wider">
                  {standaloneStep7
                    ? 'Step 07 · All Products & Separate Billing'
                    : 'Step 2 · All Products & Separate Billing'}
                </span>
                <h5 className="text-sm font-extrabold text-[#1E2522]">
                  Add Extra Products from All Products Catalog (Separate Customer Bill)
                </h5>
              </div>
              <p className="text-xs text-[#6B726E] mt-0.5">
                Pick any product from the dynamic All Products list to auto-fetch category, specs, size, color, variety, unit &amp; rate — billed separately from the base quotation contract.
              </p>
            </div>
          </div>

          {/* All Products Browser + Dynamic Auto-Filled Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Searchable All Products List */}
            <div className="lg:col-span-5 rounded-2xl border border-[#EAE5DC] bg-[#FAF8F4] p-3.5 space-y-3 flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1E2522] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#17593A]" />
                  <span>All Products Catalog ({filteredCatalog.length})</span>
                </span>
                <span className="text-[10px] font-semibold text-[#6B726E]">
                  Click to auto-fill
                </span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6B726E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Search plants, turf, pots, stone, labour..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522] focus:outline-none focus:border-[#143D2B]"
                />
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'plants', label: 'Plants' },
                    { id: 'pots', label: 'Pots' },
                    { id: 'materials', label: 'Materials' },
                    { id: 'labour', label: 'Labour' },
                    { id: 'transport', label: 'Transport' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCatalogCategory(cat.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                      catalogCategory === cat.id
                        ? 'bg-black text-white'
                        : 'bg-white text-[#4B524E] border border-[#EAE5DC] hover:bg-[#F1EDE5]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                {filteredCatalog.length === 0 ? (
                  <div className="p-4 text-center text-[11px] text-[#6B726E]">
                    No catalog products match "{catalogSearch}". You can enter a custom extra product on the right.
                  </div>
                ) : (
                  filteredCatalog.map((prod) => {
                    const isPicked = selectedCatalogId === prod.id;
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => applyCatalogProductToExtraForm(prod)}
                        className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                          isPicked
                            ? 'bg-[#E9F4ED] border-[#17593A]'
                            : 'bg-white border-[#EAE5DC] hover:border-[#143D2B]/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#1E2522] truncate">
                              {prod.name}
                            </div>
                            <div className="text-[10px] text-[#6B726E] truncate">
                              {CATEGORY_LABELS[prod.category]}
                              {prod.variety ? ` · ${prod.variety}` : ''}
                              {prod.size ? ` · ${prod.size}` : ''}
                              {prod.color && prod.color !== '—' ? ` · ${prod.color}` : ''}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-extrabold text-[#143D2B] tabular-nums">
                              {formatCurrency(prod.unitPrice, currency)}
                            </div>
                            <div className="text-[10px] text-[#6B726E]">per {prod.unit}</div>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right: Dynamically Auto-Populated Extra Product Form */}
            <div className="lg:col-span-7 rounded-2xl border border-[#EAE5DC] bg-[#FAF8F4] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h6 className="text-xs font-extrabold text-[#1E2522] uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#7A5108]" />
                  <span>Extra Product Details (Separate Bill Item)</span>
                </h6>
                {autoFetchedLabel && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#CBE4D4] text-[10px] font-bold">
                    <Check className="w-3 h-3" />
                    Auto-fetched from {autoFetchedLabel}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                    Select or Type Product Name *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={selectedCatalogId}
                      onChange={(e) => {
                        const found = catalog.find((c) => c.id === e.target.value);
                        if (found) applyCatalogProductToExtraForm(found);
                      }}
                      className="w-full text-xs font-semibold py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                    >
                      <option value="">— Quick-select from All Products —</option>
                      {catalog.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({formatCurrency(c.unitPrice, currency)} / {c.unit})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={extraName}
                      onChange={(e) => handleExtraNameChange(e.target.value)}
                      placeholder="Or enter custom product name..."
                      className="w-full text-xs font-bold py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Category</label>
                  <select
                    value={extraCategory}
                    onChange={(e) =>
                      setExtraCategory(e.target.value as QuotationLineItem['category'])
                    }
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl bg-white border border-[#EAE5DC]"
                  >
                    <option value="plants">Plants &amp; Turf</option>
                    <option value="pots">Pots &amp; Planters</option>
                    <option value="materials">Materials &amp; Soil</option>
                    <option value="labour">Labour &amp; Crew</option>
                    <option value="transport">Transport &amp; Ops</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                    Specification / Description
                  </label>
                  <input
                    type="text"
                    value={extraSpec}
                    onChange={(e) => setExtraSpec(e.target.value)}
                    placeholder="Auto-filled spec or custom notes"
                    className="w-full text-xs py-2 px-3 rounded-xl bg-white border border-[#EAE5DC]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Size</label>
                  <input
                    type="text"
                    value={extraSize}
                    onChange={(e) => setExtraSize(e.target.value)}
                    placeholder="e.g. 18 inch"
                    className="w-full text-xs py-1.5 px-2.5 rounded-xl bg-white border border-[#EAE5DC]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Color</label>
                  <input
                    type="text"
                    value={extraColor}
                    onChange={(e) => setExtraColor(e.target.value)}
                    placeholder="e.g. Terracotta"
                    className="w-full text-xs py-1.5 px-2.5 rounded-xl bg-white border border-[#EAE5DC]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Variety</label>
                  <input
                    type="text"
                    value={extraVariety}
                    onChange={(e) => setExtraVariety(e.target.value)}
                    placeholder="e.g. Dwarf Hybrid"
                    className="w-full text-xs py-1.5 px-2.5 rounded-xl bg-white border border-[#EAE5DC]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Qty</label>
                  <input
                    type="number"
                    min={0}
                    value={extraQty}
                    onChange={(e) => setExtraQty(Number(e.target.value) || 0)}
                    className="w-full text-xs text-right tabular-nums py-1.5 px-2.5 rounded-xl bg-white border border-[#EAE5DC]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Unit</label>
                  <input
                    type="text"
                    value={extraUnit}
                    onChange={(e) => setExtraUnit(e.target.value)}
                    className="w-full text-xs py-1.5 px-2.5 rounded-xl bg-white border border-[#EAE5DC]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-[#4B524E]">Unit Rate</label>
                    <button
                      type="button"
                      onClick={() =>
                        openCalculator({
                          layout: 'pricing',
                          buyingPrice: Number(extraUnitPrice) || 0,
                          itemName: extraName.trim() || 'Extra Product',
                          unit: extraUnit || 'Nos',
                          onApplyPrice: (p) => setExtraUnitPrice(p),
                        })
                      }
                      title="Open rate calculator"
                      className="text-[#17593A] hover:text-black cursor-pointer"
                    >
                      <Calculator className="w-3 h-3" />
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={extraUnitPrice}
                    onChange={(e) => setExtraUnitPrice(Number(e.target.value) || 0)}
                    className="w-full text-xs text-right tabular-nums py-1.5 px-2.5 rounded-xl bg-white border border-[#EAE5DC]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">GST %</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={extraTaxPercent}
                    onChange={(e) => setExtraTaxPercent(Number(e.target.value) || 0)}
                    className="w-full text-xs text-right tabular-nums py-1.5 px-2.5 rounded-xl bg-white border border-[#EAE5DC]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Discount</label>
                  <input
                    type="number"
                    min={0}
                    value={extraDiscount}
                    onChange={(e) => setExtraDiscount(Number(e.target.value) || 0)}
                    className="w-full text-xs text-right tabular-nums py-1.5 px-2.5 rounded-xl bg-white border border-[#EAE5DC]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                    Separate Billing Status
                  </label>
                  <select
                    value={extraBillStatus}
                    onChange={(e) =>
                      setExtraBillStatus(
                        e.target.value as ExtraProductBillingItem['billingStatus']
                      )
                    }
                    className="w-full text-xs font-bold py-1.5 px-2.5 rounded-xl bg-white border border-[#EAE5DC]"
                  >
                    <option value="Billed Separately">Billed Separately</option>
                    <option value="Unbilled">Unbilled</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                    Billing / Customer Note
                  </label>
                  <input
                    type="text"
                    value={extraNotes}
                    onChange={(e) => setExtraNotes(e.target.value)}
                    placeholder="e.g. Requested on-site for backyard patio"
                    className="w-full text-xs py-1.5 px-2.5 rounded-xl bg-white border border-[#EAE5DC]"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#EAE5DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#4B524E] tabular-nums space-x-3">
                  <span>
                    Sub: <strong>{formatCurrency(draftSubtotal, currency)}</strong>
                  </span>
                  <span>
                    GST: <strong>{formatCurrency(draftTaxAmt, currency)}</strong>
                  </span>
                  <span className="text-[#143D2B] font-extrabold">
                    Separate Total: {formatCurrency(draftTotal, currency)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleAddExtraProductBill}
                  className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Extra Product (Separate Bill)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Separate Customer Billing Table + Isolated Bill Summary */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h6 className="text-xs font-extrabold text-[#1E2522] uppercase tracking-wider flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-[#42307D]" />
                <span>Separate Billing to Customer ({extraProductBills.length} Extra Items)</span>
              </h6>

              {extraProductBills.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleMarkAllExtraStatus('Billed Separately')}
                    className="px-3 py-1 rounded-full bg-[#EFEBFB] hover:bg-[#DFD8F7] text-[#42307D] text-[11px] font-bold cursor-pointer"
                  >
                    Mark All Billed
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMarkAllExtraStatus('Paid')}
                    className="px-3 py-1 rounded-full bg-[#E9F4ED] hover:bg-[#DDF0E4] text-[#17593A] text-[11px] font-bold cursor-pointer"
                  >
                    Mark All Paid
                  </button>
                  <button
                    type="button"
                    onClick={handleCopySeparateBill}
                    className="px-3 py-1 rounded-full bg-[#FAF8F4] hover:bg-[#F1EDE5] text-[#1E2522] border border-[#EAE5DC] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ClipboardCopy className="w-3 h-3" />
                    <span>Copy Separate Bill</span>
                  </button>
                </div>
              )}
            </div>

            {extraProductBills.length === 0 ? (
              <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-dashed border-[#DFD8CC] text-xs text-[#6B726E] text-center">
                No extra products added for separate billing yet. Pick a product from the All Products catalog above to create a separate customer bill line.
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-[#DFD8F7] overflow-hidden">
                  <div className="overflow-x-auto no-scrollbar">
                    <table className="w-full text-left border-collapse min-w-[920px] text-xs">
                      <thead>
                        <tr className="bg-[#EFEBFB]/70 border-b border-[#DFD8F7] text-[11px] font-bold text-[#42307D]">
                          <th className="py-2.5 px-3">Extra Product &amp; Specs</th>
                          <th className="py-2.5 px-3">Size / Color / Variety</th>
                          <th className="py-2.5 px-3 text-right">Qty &amp; Unit</th>
                          <th className="py-2.5 px-3 text-right">Rate</th>
                          <th className="py-2.5 px-3 text-right">GST %</th>
                          <th className="py-2.5 px-3 text-right">Separate Total</th>
                          <th className="py-2.5 px-3">Billing Status</th>
                          <th className="py-2.5 px-3 text-right">Paid</th>
                          <th className="py-2.5 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1EDE5]">
                        {extraProductBills.map((item) => (
                          <tr key={item.id} className="hover:bg-[#FAF8F4]">
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-[#1E2522]">{item.name}</div>
                              {item.spec && (
                                <div className="text-[11px] text-[#6B726E]">{item.spec}</div>
                              )}
                              {item.notes && (
                                <div className="text-[10px] text-[#42307D] mt-0.5">
                                  Note: {item.notes}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex flex-wrap gap-1">
                                {item.size && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[10px]">
                                    {item.size}
                                  </span>
                                )}
                                {item.color && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FCF3E1] text-[10px]">
                                    {item.color}
                                  </span>
                                )}
                                {item.variety && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] text-[10px]">
                                    {item.variety}
                                  </span>
                                )}
                                {!item.size && !item.color && !item.variety && (
                                  <span className="text-[11px] text-[#8A918D]">Standard</span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1">
                                <input
                                  type="number"
                                  min={0}
                                  value={item.quantity}
                                  onChange={(e) =>
                                    handleUpdateExtraBillItem(item.id, {
                                      quantity: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className="w-14 text-xs text-right tabular-nums py-1 px-1.5 rounded-lg bg-white border border-[#EAE5DC]"
                                />
                                <span className="text-[11px] text-[#6B726E]">{item.unit}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <input
                                type="number"
                                min={0}
                                value={item.unitPrice}
                                onChange={(e) =>
                                  handleUpdateExtraBillItem(item.id, {
                                    unitPrice: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-20 text-xs text-right tabular-nums py-1 px-1.5 rounded-lg bg-white border border-[#EAE5DC]"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={item.taxPercent}
                                onChange={(e) =>
                                  handleUpdateExtraBillItem(item.id, {
                                    taxPercent: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-12 text-xs text-right tabular-nums py-1 px-1.5 rounded-lg bg-white border border-[#EAE5DC]"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right tabular-nums font-extrabold text-[#1E2522] whitespace-nowrap">
                              {formatCurrency(item.total, currency)}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <select
                                value={item.billingStatus}
                                onChange={(e) =>
                                  handleUpdateExtraBillItem(item.id, {
                                    billingStatus: e.target
                                      .value as ExtraProductBillingItem['billingStatus'],
                                  })
                                }
                                className={`text-[11px] font-bold py-1 px-2.5 rounded-full border cursor-pointer ${
                                  BILL_STATUS_STYLES[item.billingStatus]
                                }`}
                              >
                                <option value="Unbilled">Unbilled</option>
                                <option value="Billed Separately">Billed Separately</option>
                                <option value="Paid">Paid</option>
                              </select>
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <input
                                type="number"
                                min={0}
                                value={
                                  item.billingStatus === 'Paid'
                                    ? item.total
                                    : item.paidAmount || 0
                                }
                                onChange={(e) =>
                                  handleUpdateExtraBillItem(item.id, {
                                    paidAmount: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-20 text-xs text-right tabular-nums py-1 px-1.5 rounded-lg bg-white border border-[#EAE5DC]"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <DeleteActionButton
                                size="sm"
                                onClick={() => handleDeleteExtraBillItem(item)}
                                title="Remove extra product bill"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Isolated Separate Customer Bill Summary Box */}
                <div className="rounded-2xl bg-[#EFEBFB]/55 border border-[#DFD8F7] p-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#42307D]">
                      Separate Customer Invoice Summary (Extra Products Only)
                    </span>
                    <div className="text-xs text-[#4B524E]">
                      Base Quotation Contract ({formatCurrency(lockedBaseContract, currency)}) stays untouched. Extra items added here generate an isolated customer bill.
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
                    <div className="bg-white rounded-xl p-2.5 border border-[#DFD8F7]">
                      <span className="text-[10px] text-[#6B726E] block">Subtotal + GST</span>
                      <strong className="text-[#1E2522]">
                        {formatCurrency(
                          extraBillingSummary.subtotal + extraBillingSummary.taxTotal,
                          currency
                        )}
                      </strong>
                    </div>
                    <div className="bg-white rounded-xl p-2.5 border border-[#DFD8F7]">
                      <span className="text-[10px] text-[#6B726E] block">Separate Bill</span>
                      <strong className="text-[#42307D]">
                        {formatCurrency(extraBillingSummary.grandTotal, currency)}
                      </strong>
                    </div>
                    <div className="bg-white rounded-xl p-2.5 border border-[#CBE4D4]">
                      <span className="text-[10px] text-[#17593A] block">Paid</span>
                      <strong className="text-[#143D2B]">
                        {formatCurrency(extraBillingSummary.paidTotal, currency)}
                      </strong>
                    </div>
                    <div className="bg-white rounded-xl p-2.5 border border-[#F3E5C8]">
                      <span className="text-[10px] text-[#7A5108] block">Balance Due</span>
                      <strong className="text-[#1E1A14]">
                        {formatCurrency(extraBillingSummary.balanceDue, currency)}
                      </strong>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
