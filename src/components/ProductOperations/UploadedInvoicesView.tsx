import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Eye,
  FileDown,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Layers,
  Package,
  Pencil,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Brochure } from '../../types/brochures';
import { GalleryCategory, GalleryProduct } from '../../types/gallery';
import {
  InvoicePaymentStatus,
  PurchaseInvoice,
  PurchaseInvoiceLineItem,
} from '../../types/inventory';
import { Supplier } from '../../types/suppliers';
import { loadBrochures } from '../../data/initialBrochures';
import {
  loadGalleryCategories,
  loadGalleryProducts,
} from '../../data/initialGallery';
import {
  buildNormalizedExtractedInvoiceData,
  loadPurchaseBatches,
  loadPurchaseInvoices,
  RawExtractedInvoiceInput,
  recalculateInvoiceTotals,
  savePurchaseInvoices,
} from '../../data/initialProductOperations';
import { loadSuppliers } from '../../data/initialSuppliers';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  DELETE_CIRCLE_BTN,
  EDIT_CIRCLE_BTN,
} from '../../utils/cardTheme';
import { formatDateDisplay, formatRupee } from '../../utils/formatters';
import {
  deleteUploadedInvoiceDoc,
  getAllUploadedInvoiceDocMeta,
  getUploadedInvoiceDoc,
  setActivePurchaseInvoiceId,
  StoredInvoiceDocMeta,
  StoredUploadedInvoiceDoc,
} from '../../utils/invoiceArchiveStorage';
import {
  BrochureConversionPriceMode,
  BrochureConversionSourceMode,
  convertStoredInvoiceToBrochure,
} from '../../utils/invoiceToBrochureConverter';
import { exportPurchaseInvoicePdf } from '../../utils/purchaseInvoicePdfGenerator';
import { ProductOperationsHeader } from './ProductOperationsHeader';

export const UploadedInvoicesView: React.FC = () => {
  const { setActiveTab } = useFinance();

  const [invoices, setInvoices] = useState<PurchaseInvoice[]>(() =>
    loadPurchaseInvoices()
  );
  const [products, setProducts] = useState<GalleryProduct[]>(() =>
    loadGalleryProducts()
  );
  const [categories] = useState<GalleryCategory[]>(() => loadGalleryCategories());
  const [suppliers] = useState<Supplier[]>(() => loadSuppliers());
  const [batchesCount, setBatchesCount] = useState<number>(
    () => loadPurchaseBatches().length
  );
  const [brochures, setBrochures] = useState<Brochure[]>(() => loadBrochures());
  const [docMetaMap, setDocMetaMap] = useState<Record<string, StoredInvoiceDocMeta>>({});

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Draft Review' | 'Confirmed'>(
    'ALL'
  );
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | InvoicePaymentStatus>('ALL');
  const [fileTypeFilter, setFileTypeFilter] = useState<
    'ALL' | 'pdf' | 'image' | 'excel' | 'manual'
  >('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Inspector Modal
  const [inspectInvoice, setInspectInvoice] = useState<PurchaseInvoice | null>(null);
  const [inspectDoc, setInspectDoc] = useState<StoredUploadedInvoiceDoc | null>(null);
  const [inspectLoadingDoc, setInspectLoadingDoc] = useState(false);
  const [inspectActiveTab, setInspectActiveTab] = useState<'document' | 'items'>(
    'document'
  );
  const [selectedPageIdx, setSelectedPageIdx] = useState(0);

  // Convert to Brochure Modal
  const [convertTargetInvoice, setConvertTargetInvoice] =
    useState<PurchaseInvoice | null>(null);
  const [convertTargetDoc, setConvertTargetDoc] =
    useState<StoredUploadedInvoiceDoc | null>(null);
  const [brochureTitle, setBrochureTitle] = useState('');
  const [brochureCategory, setBrochureCategory] = useState(
    () => categories[0]?.name || 'Ceramic Pots'
  );
  const [brochureStatus, setBrochureStatus] = useState<'Active' | 'Draft'>('Active');
  const [brochurePriceMode, setBrochurePriceMode] =
    useState<BrochureConversionPriceMode>('both');
  const [brochureSourceMode, setBrochureSourceMode] =
    useState<BrochureConversionSourceMode>('both');
  const [isConvertingBrochure, setIsConvertingBrochure] = useState(false);

  // Re-extraction & PDF states
  const [isReExtractingId, setIsReExtractingId] = useState<string | null>(null);
  const [isGeneratingPdfId, setIsGeneratingPdfId] = useState<string | null>(null);

  // Edit & Delete Stored Invoice Modals
  const [editTargetInvoice, setEditTargetInvoice] =
    useState<PurchaseInvoice | null>(null);
  const [editInvoiceNumber, setEditInvoiceNumber] = useState('');
  const [editInvoiceDate, setEditInvoiceDate] = useState('');
  const [editSupplierName, setEditSupplierName] = useState('');
  const [editSupplierGstin, setEditSupplierGstin] = useState('');
  const [editSupplierCity, setEditSupplierCity] = useState('');
  const [editSupplierPhone, setEditSupplierPhone] = useState('');
  const [editPaymentStatus, setEditPaymentStatus] =
    useState<InvoicePaymentStatus>('Pending');
  const [editNotes, setEditNotes] = useState('');
  const [deleteConfirmInvoice, setDeleteConfirmInvoice] =
    useState<PurchaseInvoice | null>(null);

  const [bannerNotice, setBannerNotice] = useState<{
    tone: 'success' | 'error';
    title: string;
    detail: string;
    actionLabel?: string;
    actionTab?: string;
  } | null>(null);

  const invoicesRef = useRef<PurchaseInvoice[]>(invoices);
  invoicesRef.current = invoices;

  const persistInvoices = (
    next: PurchaseInvoice[] | ((prev: PurchaseInvoice[]) => PurchaseInvoice[])
  ) => {
    const resolved =
      typeof next === 'function' ? next(invoicesRef.current) : next;
    invoicesRef.current = resolved;
    setInvoices(resolved);
    savePurchaseInvoices(resolved);
  };

  const refreshDocMeta = async () => {
    const meta = await getAllUploadedInvoiceDocMeta();
    setDocMetaMap(meta);
  };

  useEffect(() => {
    void refreshDocMeta();
    const syncListener = () => {
      setInvoices(loadPurchaseInvoices());
      setProducts(loadGalleryProducts());
      setBatchesCount(loadPurchaseBatches().length);
      setBrochures(loadBrochures());
      void refreshDocMeta();
    };
    window.addEventListener('gn-products-updated', syncListener);
    return () => window.removeEventListener('gn-products-updated', syncListener);
  }, []);

  const draftInvoiceCount = useMemo(
    () => invoices.filter((i) => i.status === 'Draft Review').length,
    [invoices]
  );

  const needsPhotoCount = useMemo(
    () => products.filter((p) => p.images.length === 0).length,
    [products]
  );

  const getInvoiceSupplierPhone = (inv: PurchaseInvoice): string => {
    if (inv.supplierPhone?.trim()) return inv.supplierPhone.trim();
    const matchedSup = suppliers.find(
      (s) =>
        (inv.supplierId && s.id === inv.supplierId) ||
        s.name.trim().toLowerCase() === inv.supplierName.trim().toLowerCase()
    );
    return matchedSup?.phone?.trim() || '';
  };

  const vaultSummary = useMemo(() => {
    let totalValue = 0;
    let cachedDocsCount = 0;
    let convertedCount = 0;
    invoices.forEach((inv) => {
      totalValue += Number(inv.grandInvoiceTotal) || 0;
      const meta = docMetaMap[inv.id];
      if (meta || inv.sourcePreviewDataUrl || inv.sourceFileName) {
        cachedDocsCount += 1;
      }
      if ((inv.linkedBrochureIds?.length || 0) > 0) {
        convertedCount += 1;
      }
    });
    return {
      totalInvoices: invoices.length,
      totalValue,
      cachedDocsCount,
      convertedCount,
    };
  }, [invoices, docMetaMap]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D+/g, '');

    return invoices.filter((inv) => {
      if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;
      const payStatus: InvoicePaymentStatus = inv.paymentStatus || 'Pending';
      if (paymentFilter !== 'ALL' && payStatus !== paymentFilter) return false;
      if (fileTypeFilter !== 'ALL' && inv.sourceFileType !== fileTypeFilter) return false;
      if (dateFrom && (!inv.invoiceDate || inv.invoiceDate < dateFrom)) return false;
      if (dateTo && (!inv.invoiceDate || inv.invoiceDate > dateTo)) return false;

      if (q) {
        const phone = getInvoiceSupplierPhone(inv).toLowerCase();
        const phoneDigits = phone.replace(/\D+/g, '');
        const itemText = inv.items
          .map((it) => `${it.productName} ${it.productCode} ${it.size}`)
          .join(' ')
          .toLowerCase();
        const textMatch =
          (inv.invoiceNumber || '').toLowerCase().includes(q) ||
          (inv.supplierName || '').toLowerCase().includes(q) ||
          (inv.sourceFileName || '').toLowerCase().includes(q) ||
          formatDateDisplay(inv.invoiceDate).toLowerCase().includes(q) ||
          phone.includes(q) ||
          itemText.includes(q);
        const digitMatch = qDigits.length >= 2 && phoneDigits.includes(qDigits);
        if (!textMatch && !digitMatch) return false;
      }
      return true;
    });
  }, [
    invoices,
    suppliers,
    searchQuery,
    statusFilter,
    paymentFilter,
    fileTypeFilter,
    dateFrom,
    dateTo,
  ]);

  const handleFetchInvoiceToWorkspace = (inv: PurchaseInvoice) => {
    setActivePurchaseInvoiceId(inv.id);
    setActiveTab('purchase-invoices');
  };

  const handleChangePaymentStatus = (
    invoiceId: string,
    nextStatus: InvoicePaymentStatus
  ) => {
    const now = new Date().toISOString();
    persistInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              paymentStatus: nextStatus,
              paymentUpdatedAt: now,
            }
          : inv
      )
    );
  };

  const handleOpenInspector = async (inv: PurchaseInvoice) => {
    setInspectInvoice(inv);
    setInspectActiveTab('document');
    setSelectedPageIdx(0);
    setInspectLoadingDoc(true);
    try {
      const cached = await getUploadedInvoiceDoc(inv.id);
      setInspectDoc(cached);
    } finally {
      setInspectLoadingDoc(false);
    }
  };

  const handleOpenConvertModal = async (inv: PurchaseInvoice) => {
    setConvertTargetInvoice(inv);
    setBrochureTitle(
      `${inv.supplierName || 'Supplier'} · ${inv.invoiceNumber}`
    );
    const firstCat = categories.find((c) => c.id === inv.items[0]?.categoryId);
    setBrochureCategory(firstCat?.name || categories[0]?.name || 'Ceramic Pots');
    setBrochureStatus('Active');
    setBrochurePriceMode('both');

    const cached = await getUploadedInvoiceDoc(inv.id);
    setConvertTargetDoc(cached);
    const hasBillPages =
      (cached && cached.pages.length > 0) || Boolean(inv.sourcePreviewDataUrl);
    setBrochureSourceMode(hasBillPages ? 'both' : 'catalog_sheet');
  };

  const handleConfirmConvertToBrochure = async () => {
    if (!convertTargetInvoice || isConvertingBrochure) return;
    setIsConvertingBrochure(true);
    try {
      const created = await convertStoredInvoiceToBrochure({
        invoice: convertTargetInvoice,
        storedDoc: convertTargetDoc,
        title:
          brochureTitle.trim() ||
          `${convertTargetInvoice.supplierName} · ${convertTargetInvoice.invoiceNumber}`,
        category: brochureCategory,
        status: brochureStatus,
        priceMode: brochurePriceMode,
        sourceMode: brochureSourceMode,
        products,
      });

      const refreshed = loadPurchaseInvoices();
      invoicesRef.current = refreshed;
      setInvoices(refreshed);
      setBrochures(loadBrochures());
      if (inspectInvoice?.id === convertTargetInvoice.id) {
        const updatedInspect = refreshed.find((i) => i.id === inspectInvoice.id);
        if (updatedInspect) setInspectInvoice(updatedInspect);
      }
      setConvertTargetInvoice(null);
      setConvertTargetDoc(null);
      setBannerNotice({
        tone: 'success',
        title: `Brochure "${created.title}" Created (${created.pageCount} page${
          created.pageCount === 1 ? '' : 's'
        })`,
        detail: `Converted from stored invoice ${convertTargetInvoice.invoiceNumber} and saved to Brochure Library.`,
        actionLabel: 'Open Brochure Library',
        actionTab: 'brochures',
      });
    } catch (err) {
      setBannerNotice({
        tone: 'error',
        title: 'Failed to Convert Invoice to Brochure',
        detail:
          err instanceof Error
            ? err.message
            : 'Unable to convert this invoice right now.',
      });
    } finally {
      setIsConvertingBrochure(false);
    }
  };

  const handleReExtractFromVault = async (inv: PurchaseInvoice) => {
    if (isReExtractingId) return;
    setIsReExtractingId(inv.id);
    try {
      const cached = await getUploadedInvoiceDoc(inv.id);
      const pagesPayload =
        cached && cached.pages.length > 0
          ? cached.pages
          : inv.sourcePreviewDataUrl
          ? [{ pageNumber: 1, imageDataUrl: inv.sourcePreviewDataUrl, textHints: '' }]
          : [];
      const excelRowsText = cached?.excelRowsText || '';

      if (pagesPayload.length === 0 && !excelRowsText.trim()) {
        throw new Error(
          'No stored bill image/PDF pages or Excel text found for this invoice. Upload the bill first to store source pages.'
        );
      }

      const response = await fetch('/api/invoices/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pages: pagesPayload,
          excelRowsText,
          fileName: cached?.fileName || inv.sourceFileName || `${inv.invoiceNumber}.pdf`,
          fileType:
            cached?.fileType ||
            (inv.sourceFileType === 'manual' ? 'pdf' : inv.sourceFileType),
          existingCategories: categories.map((c) => ({
            id: c.id,
            name: c.name,
            subcategories: c.subcategories.map((s) => ({ id: s.id, name: s.name })),
          })),
        }),
      });

      const rawText = await response.text();
      let parsed: { extractedInvoice?: RawExtractedInvoiceInput; error?: string } = {};
      try {
        parsed = rawText ? (JSON.parse(rawText) as typeof parsed) : {};
      } catch {
        parsed = {};
      }
      if (!response.ok) {
        throw new Error(parsed.error || `AI re-extraction failed (HTTP ${response.status}).`);
      }

      const ext = (parsed.extractedInvoice || {}) as RawExtractedInvoiceInput;
      const rawItems = Array.isArray(ext.items) ? ext.items : [];
      if (rawItems.length === 0) {
        throw new Error('AI did not detect any new line items from the stored bill pages.');
      }

      const invDate =
        ext.invoiceDate && /^\d{4}-\d{2}-\d{2}$/.test(ext.invoiceDate)
          ? ext.invoiceDate
          : inv.invoiceDate;

      const {
        lines: rebuiltLines,
        otherExpensesByCategory: extractedOtherExpenses,
        dynamicFields: extractedDynamicFields,
      } = buildNormalizedExtractedInvoiceData({
        extracted: ext,
        products,
        categories,
        invDate,
      });

      if (inv.status === 'Confirmed') {
        // Keep Confirmed ledger intact; create a fresh Draft snapshot from the stored bill
        const clonedDraft = recalculateInvoiceTotals({
          ...inv,
          id: `PINV-${Date.now()}`,
          invoiceNumber: `${inv.invoiceNumber}-REFETCH`,
          invoiceDate: invDate,
          transportExpense:
            ext.transportExpense !== undefined
              ? Math.max(0, Number(ext.transportExpense) || 0)
              : inv.transportExpense,
          loadingOtherExpense:
            ext.loadingOtherExpense !== undefined
              ? Math.max(0, Number(ext.loadingOtherExpense) || 0)
              : inv.loadingOtherExpense,
          otherExpensesByCategory:
            extractedOtherExpenses.length > 0
              ? extractedOtherExpenses
              : inv.otherExpensesByCategory,
          dynamicFields:
            extractedDynamicFields.length > 0
              ? extractedDynamicFields
              : inv.dynamicFields,
          status: 'Draft Review',
          paymentStatus: 'Pending',
          confirmedAt: undefined,
          items: rebuiltLines,
          createdAt: new Date().toISOString(),
        });
        persistInvoices((prev) => [clonedDraft, ...prev]);
        setInspectInvoice(clonedDraft);
        setBannerNotice({
          tone: 'success',
          title: `Fresh Draft Created (${clonedDraft.invoiceNumber})`,
          detail: `Re-extracted ${rebuiltLines.length} item(s) with dynamic fields from the stored document while preserving your confirmed record.`,
        });
      } else {
        const updatedDraft = recalculateInvoiceTotals({
          ...inv,
          supplierName: (ext.supplierName || '').trim() || inv.supplierName,
          supplierGstin: (ext.supplierGstin || '').trim() || inv.supplierGstin,
          supplierCity: (ext.supplierCity || '').trim() || inv.supplierCity,
          supplierPhone: (ext.supplierPhone || '').trim() || inv.supplierPhone,
          invoiceDate: invDate,
          transportExpense:
            ext.transportExpense !== undefined
              ? Math.max(0, Number(ext.transportExpense) || 0)
              : inv.transportExpense,
          loadingOtherExpense:
            ext.loadingOtherExpense !== undefined
              ? Math.max(0, Number(ext.loadingOtherExpense) || 0)
              : inv.loadingOtherExpense,
          otherExpensesByCategory:
            extractedOtherExpenses.length > 0
              ? extractedOtherExpenses
              : inv.otherExpensesByCategory,
          dynamicFields:
            extractedDynamicFields.length > 0
              ? extractedDynamicFields
              : inv.dynamicFields,
          notes: ext.notes || inv.notes,
          items: rebuiltLines,
        });
        persistInvoices((prev) =>
          prev.map((row) => (row.id === inv.id ? updatedDraft : row))
        );
        setInspectInvoice(updatedDraft);
        setBannerNotice({
          tone: 'success',
          title: `Data Re-Extracted for ${updatedDraft.invoiceNumber}`,
          detail: `Fetched ${rebuiltLines.length} fresh item(s) with verified totals and dynamic fields directly from the stored document.`,
        });
      }
    } catch (err) {
      setBannerNotice({
        tone: 'error',
        title: 'AI Re-Extraction Failed',
        detail:
          err instanceof Error
            ? err.message
            : 'Unable to re-extract data from stored invoice.',
      });
    } finally {
      setIsReExtractingId(null);
    }
  };

  const handleDownloadPdf = async (inv: PurchaseInvoice) => {
    if (isGeneratingPdfId) return;
    setIsGeneratingPdfId(inv.id);
    try {
      const fileName = await exportPurchaseInvoicePdf({
        invoice: inv,
        categories,
        products,
        brochures,
        priceViewOption: 'both',
        gstViewMode: 'incl',
        includeCostColumns: true,
        includeProductImages: true,
      });
      setBannerNotice({
        tone: 'success',
        title: 'Invoice PDF Downloaded',
        detail: `Saved ${fileName}`,
      });
    } catch (err) {
      setBannerNotice({
        tone: 'error',
        title: 'PDF Export Failed',
        detail: err instanceof Error ? err.message : 'Unable to generate PDF.',
      });
    } finally {
      setIsGeneratingPdfId(null);
    }
  };

  const handleOpenEditModal = (inv: PurchaseInvoice) => {
    setEditTargetInvoice(inv);
    setEditInvoiceNumber(inv.invoiceNumber || '');
    setEditInvoiceDate(inv.invoiceDate || '');
    setEditSupplierName(inv.supplierName || '');
    setEditSupplierGstin(inv.supplierGstin || '');
    setEditSupplierCity(inv.supplierCity || '');
    setEditSupplierPhone(getInvoiceSupplierPhone(inv) || inv.supplierPhone || '');
    setEditPaymentStatus(inv.paymentStatus || 'Pending');
    setEditNotes(inv.notes || '');
  };

  const applyEditChanges = (openLineItemsEditor = false) => {
    if (!editTargetInvoice) return;
    const now = new Date().toISOString();
    const updatedInvoice: PurchaseInvoice = {
      ...editTargetInvoice,
      invoiceNumber:
        editInvoiceNumber.trim() || editTargetInvoice.invoiceNumber,
      invoiceDate: editInvoiceDate || editTargetInvoice.invoiceDate,
      supplierName: editSupplierName.trim() || editTargetInvoice.supplierName,
      supplierGstin: editSupplierGstin.trim(),
      supplierCity: editSupplierCity.trim(),
      supplierPhone: editSupplierPhone.trim(),
      paymentStatus: editPaymentStatus,
      paymentUpdatedAt:
        editPaymentStatus !== (editTargetInvoice.paymentStatus || 'Pending')
          ? now
          : editTargetInvoice.paymentUpdatedAt,
      notes: editNotes.trim(),
    };

    const next = invoicesRef.current.map((row) =>
      row.id === updatedInvoice.id ? updatedInvoice : row
    );
    persistInvoices(next);
    if (inspectInvoice?.id === updatedInvoice.id) {
      setInspectInvoice(updatedInvoice);
    }
    setEditTargetInvoice(null);

    if (openLineItemsEditor) {
      setActivePurchaseInvoiceId(updatedInvoice.id);
      setActiveTab('purchase-invoices');
      return;
    }

    setBannerNotice({
      tone: 'success',
      title: `Updated Invoice ${updatedInvoice.invoiceNumber}`,
      detail: `Saved supplier, date, and payment details for ${updatedInvoice.supplierName}.`,
    });
  };

  const handleConfirmDeleteInvoice = () => {
    if (!deleteConfirmInvoice) return;
    const target = deleteConfirmInvoice;
    const next = invoicesRef.current.filter((row) => row.id !== target.id);
    persistInvoices(next);
    void deleteUploadedInvoiceDoc(target.id).then(() => refreshDocMeta());
    if (inspectInvoice?.id === target.id) {
      setInspectInvoice(null);
      setInspectDoc(null);
    }
    if (editTargetInvoice?.id === target.id) {
      setEditTargetInvoice(null);
    }
    setDeleteConfirmInvoice(null);
    setBannerNotice({
      tone: 'success',
      title: `Deleted Invoice ${target.invoiceNumber}`,
      detail: `Removed stored invoice and cached source files for ${target.supplierName}.`,
    });
  };

  const inspectPages = useMemo(() => {
    if (inspectDoc && inspectDoc.pages.length > 0) return inspectDoc.pages;
    if (inspectInvoice?.sourcePreviewDataUrl) {
      return [
        {
          pageNumber: 1,
          imageDataUrl: inspectInvoice.sourcePreviewDataUrl,
          textHints: '',
        },
      ];
    }
    return [];
  }, [inspectDoc, inspectInvoice]);

  return (
    <div className="max-w-[1440px] mx-auto pb-12">
      <ProductOperationsHeader
        currentScreen="uploaded-invoices"
        draftInvoiceCount={draftInvoiceCount}
        storedInvoicesCount={invoices.length}
        totalProductsCount={products.length}
        totalBatchesCount={batchesCount}
        needsPhotoCount={needsPhotoCount}
      />

      {/* Page Intro + Upload Shortcut */}
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] p-4 sm:p-5 mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0">
            <Archive className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-[#1e1e24] tracking-tight">
              Stored Purchase Invoices &amp; Brochure Converter
            </h1>
            <p className="text-xs text-[#6b655e] mt-0.5 max-w-2xl">
              Every uploaded supplier bill (PDF pages, images, Excel data, and extracted items) is permanently stored here. Fetch data back into the review workspace, re-extract fresh items, or convert any invoice into an interactive customer brochure anytime.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('brochures')}
            className="px-3.5 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-xs font-bold text-[#4b4640] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Brochure Library ({brochures.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('purchase-invoices')}
            className="px-4 py-2 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>+ Upload New Invoice</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Action Feedback Banner */}
      {bannerNotice && (
        <div
          className={`mb-4 p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            bannerNotice.tone === 'success'
              ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#122b1d]'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {bannerNotice.tone === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-[#1d5235] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-0.5">
              <div className="font-extrabold">{bannerNotice.title}</div>
              <div className="opacity-90">{bannerNotice.detail}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {bannerNotice.actionLabel && bannerNotice.actionTab && (
              <button
                type="button"
                onClick={() => setActiveTab(bannerNotice.actionTab!)}
                className="px-3.5 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold whitespace-nowrap"
              >
                {bannerNotice.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              className="p-1 rounded-full hover:bg-black/5"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className={`${KPI_STRIP_WRAPPER} mb-5`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className={`rounded-[20px] p-4 flex flex-col justify-between gap-2 ${PASTEL_KPI_THEMES.cream.card}`}>
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                <Archive className="w-4 h-4" />
              </span>
              <ArrowUpRight className={`w-4 h-4 ${PASTEL_KPI_THEMES.cream.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title}`}>
                Total Stored Invoices
              </div>
              <div className={`text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                {vaultSummary.totalInvoices}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.cream.sub}`}>
                Worth {formatRupee(vaultSummary.totalValue)}
              </div>
            </div>
          </div>

          <div className={`rounded-[20px] p-4 flex flex-col justify-between gap-2 ${PASTEL_KPI_THEMES.sky.card}`}>
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                <Layers className="w-4 h-4" />
              </span>
              <ArrowUpRight className={`w-4 h-4 ${PASTEL_KPI_THEMES.sky.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.sky.title}`}>
                Source Docs Archived
              </div>
              <div className={`text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.sky.value}`}>
                {vaultSummary.cachedDocsCount}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.sky.sub}`}>
                PDF pages, images &amp; Excel ready to fetch
              </div>
            </div>
          </div>

          <div className={`rounded-[20px] p-4 flex flex-col justify-between gap-2 ${PASTEL_KPI_THEMES.peach.card}`}>
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.peach.iconCircle}`}>
                <Package className="w-4 h-4" />
              </span>
              <ArrowUpRight className={`w-4 h-4 ${PASTEL_KPI_THEMES.peach.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.peach.title}`}>
                Drafts Awaiting Review
              </div>
              <div className={`text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.peach.value}`}>
                {draftInvoiceCount}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.peach.sub}`}>
                Click Fetch Data to edit or confirm stock
              </div>
            </div>
          </div>

          <div className={`rounded-[20px] p-4 flex flex-col justify-between gap-2 ${PASTEL_KPI_THEMES.mint.card}`}>
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.mint.iconCircle}`}>
                <BookOpen className="w-4 h-4" />
              </span>
              <ArrowUpRight className={`w-4 h-4 ${PASTEL_KPI_THEMES.mint.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.mint.title}`}>
                Converted Brochures
              </div>
              <div className={`text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.mint.value}`}>
                {vaultSummary.convertedCount}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.mint.sub}`}>
                Invoices converted into customer catalogs
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Stored Invoices Vault Table */}
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-extrabold text-[#1e1e24]">
              All Stored Purchase Invoices
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[11px] font-bold text-[#6b655e] tabular-nums">
              {filteredInvoices.length} of {invoices.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="inline-flex items-center gap-1 p-1 bg-[#f6f1ea] rounded-full border border-[#ebe4d8]">
              {(['ALL', 'Draft Review', 'Confirmed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-[#1e1e24] shadow-2xs'
                      : 'text-[#57534e] hover:text-[#1e1e24]'
                  }`}
                >
                  {st === 'ALL' ? 'All Status' : st}
                </button>
              ))}
            </div>

            {/* File Type Filter */}
            <div className="inline-flex items-center gap-1 p-1 bg-[#faf7f2] rounded-full border border-[#ebe4d8]">
              {(['ALL', 'pdf', 'image', 'excel', 'manual'] as const).map((ft) => (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setFileTypeFilter(ft)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap uppercase ${
                    fileTypeFilter === ft
                      ? 'bg-[#111115] text-white'
                      : 'text-[#6b655e] hover:text-[#1e1e24]'
                  }`}
                >
                  {ft === 'ALL' ? 'All Files' : ft}
                </button>
              ))}
            </div>

            {/* Payment Filter */}
            <div className="inline-flex items-center gap-1 p-1 bg-[#faf7f2] rounded-full border border-[#ebe4d8]">
              {(['ALL', 'Paid', 'Pending', 'Overdue'] as const).map((pay) => (
                <button
                  key={pay}
                  type="button"
                  onClick={() => setPaymentFilter(pay)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                    paymentFilter === pay
                      ? 'bg-[#1d5235] text-white'
                      : 'text-[#6b655e] hover:text-[#1e1e24]'
                  }`}
                >
                  {pay === 'ALL' ? 'All Pay' : pay}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search & Date Bar */}
        <div className="flex flex-col md:flex-row md:items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#8a7d6d] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by invoice #, supplier, phone, uploaded filename, or product name/SKU..."
              className="w-full pl-8 pr-8 py-2 rounded-full border border-[#e5ddd0] bg-[#faf7f2]/80 focus:bg-white focus:border-[#c8b99e] text-xs font-medium text-[#1e1e24] placeholder:text-[#8a7d6d] outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1 rounded-full text-[#78716c] hover:text-[#1e1e24] absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#e5ddd0] bg-[#faf7f2]/80 text-[11px] font-semibold text-[#6b655e]">
              <span>From</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="bg-transparent text-xs font-bold text-[#1e1e24] tabular-nums outline-none"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#e5ddd0] bg-[#faf7f2]/80 text-[11px] font-semibold text-[#6b655e]">
              <span>To</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="bg-transparent text-xs font-bold text-[#1e1e24] tabular-nums outline-none"
              />
            </label>
            {(searchQuery || dateFrom || dateTo || statusFilter !== 'ALL' || fileTypeFilter !== 'ALL' || paymentFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDateFrom('');
                  setDateTo('');
                  setStatusFilter('ALL');
                  setFileTypeFilter('ALL');
                  setPaymentFilter('ALL');
                }}
                className="px-3 py-1.5 rounded-full bg-[#fdecef] hover:bg-[#fadbe2] border border-[#f4c0cb] text-[#881d38] text-[11px] font-bold transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Desktop Table */}
        <div className="border border-[#ebe4d8] rounded-[20px] overflow-x-auto">
          <table className="hidden lg:table w-full text-left border-collapse text-xs">
            <thead className="bg-[#fdfbf8] text-[11px] font-bold text-[#78716c] border-b border-[#ebe4d8]">
              <tr>
                <th className="py-3 px-3.5">Invoice &amp; Source File</th>
                <th className="py-3 px-3.5">Supplier</th>
                <th className="py-3 px-3 text-right">Items &amp; Value</th>
                <th className="py-3 px-3">Payment</th>
                <th className="py-3 px-3">Brochures</th>
                <th className="py-3 px-3.5 text-right">Fetch &amp; Convert Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3ede4]">
              {filteredInvoices.map((inv) => {
                const payStatus: InvoicePaymentStatus = inv.paymentStatus || 'Pending';
                const phone = getInvoiceSupplierPhone(inv);
                const docMeta = docMetaMap[inv.id];
                const linkedBrochures = (inv.linkedBrochureIds || [])
                  .map((bid) => brochures.find((b) => b.id === bid))
                  .filter(Boolean) as Brochure[];

                return (
                  <tr key={inv.id} className="hover:bg-[#fdfbf8] transition-colors">
                    <td className="py-3 px-3.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-[#1e1e24] tabular-nums">
                          {inv.invoiceNumber}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            inv.status === 'Confirmed'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#78716c] tabular-nums mt-0.5">
                        {formatDateDisplay(inv.invoiceDate)}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[10px] font-semibold text-[#57534e]">
                          {inv.sourceFileType === 'excel' ? (
                            <FileSpreadsheet className="w-3 h-3 text-emerald-700" />
                          ) : inv.sourceFileType === 'image' ? (
                            <ImageIcon className="w-3 h-3 text-sky-700" />
                          ) : (
                            <FileText className="w-3 h-3 text-amber-700" />
                          )}
                          <span className="truncate max-w-[160px]">
                            {inv.sourceFileName || inv.sourceFileType.toUpperCase()}
                          </span>
                        </span>
                        {docMeta ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#eef5fc] border border-[#d0e2f4] text-[10px] font-bold text-[#1d4870]">
                            {docMeta.pageCount > 0
                              ? `${docMeta.pageCount} pg stored`
                              : docMeta.hasExcelText
                              ? 'Excel stored'
                              : 'Doc stored'}
                          </span>
                        ) : inv.sourcePreviewDataUrl ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#eef5fc] border border-[#d0e2f4] text-[10px] font-bold text-[#1d4870]">
                            Preview stored
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="py-3 px-3.5">
                      <div className="font-bold text-[#1e1e24] max-w-[200px] truncate">
                        {inv.supplierName}
                      </div>
                      {(inv.supplierCity || phone) && (
                        <div className="text-[11px] text-[#78716c] mt-0.5 tabular-nums">
                          {[inv.supplierCity, phone].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="font-extrabold text-[#1e1e24] tabular-nums">
                        {formatRupee(inv.grandInvoiceTotal)}
                      </div>
                      <div className="text-[11px] text-[#78716c] tabular-nums">
                        {inv.items.filter((i) => i.include).length} items
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="inline-flex items-center p-0.5 rounded-full bg-[#f6f1ea] border border-[#ebe4d8]">
                        {(['Paid', 'Pending', 'Overdue'] as const).map((opt) => {
                          const isActive = payStatus === opt;
                          const cls =
                            opt === 'Paid'
                              ? 'bg-emerald-600 text-white'
                              : opt === 'Overdue'
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-500 text-white';
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleChangePaymentStatus(inv.id, opt)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors ${
                                isActive ? cls : 'text-[#6b655e] hover:text-[#1e1e24]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      {linkedBrochures.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-w-[170px]">
                          {linkedBrochures.map((br) => (
                            <button
                              key={br.id}
                              type="button"
                              onClick={() => setActiveTab('brochures')}
                              className="px-2 py-0.5 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[10px] font-bold text-[#1d5235] inline-flex items-center gap-1"
                              title={`Open ${br.title} in Brochure Library`}
                            >
                              <BookOpen className="w-2.5 h-2.5" />
                              <span>{br.id}</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#8a7d6d]">Not converted</span>
                      )}
                    </td>

                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleFetchInvoiceToWorkspace(inv)}
                          className="px-3 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
                          title="Fetch extracted data & open in Purchase Invoices workspace"
                        >
                          <span>Fetch Data</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleOpenConvertModal(inv)}
                          className="px-3 py-1.5 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
                          title="Convert stored invoice or items into a customer Brochure"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>Convert Brochure</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleOpenInspector(inv)}
                          className="px-2.5 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#efe7da] border border-[#ebe4d8] text-[#1e1e24] text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                          title="Inspect stored bill pages & line item data"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Inspect</span>
                        </button>

                        <button
                          type="button"
                          disabled={isGeneratingPdfId === inv.id}
                          onClick={() => void handleDownloadPdf(inv)}
                          className="p-1.5 rounded-full text-[#1d5235] hover:bg-[#e9f7ee] disabled:opacity-50"
                          title="Download Invoice PDF"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(inv)}
                          className={EDIT_CIRCLE_BTN}
                          title="Edit invoice details or line items"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteConfirmInvoice(inv)}
                          className={DELETE_CIRCLE_BTN}
                          title="Delete stored invoice from vault"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#78716c]">
                    No stored purchase invoices match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Mobile / Tablet Card List */}
          <div className="lg:hidden divide-y divide-[#f3ede4]">
            {filteredInvoices.map((inv) => {
              const payStatus: InvoicePaymentStatus = inv.paymentStatus || 'Pending';
              const docMeta = docMetaMap[inv.id];
              return (
                <div key={inv.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-sm text-[#1e1e24] tabular-nums">
                          {inv.invoiceNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            inv.status === 'Confirmed'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                        >
                          {inv.status}
                        </span>
                        {docMeta && (
                          <span className="px-2 py-0.5 rounded-full bg-[#eef5fc] border border-[#d0e2f4] text-[10px] font-bold text-[#1d4870]">
                            {docMeta.pageCount > 0
                              ? `${docMeta.pageCount} pg stored`
                              : 'Excel stored'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-[#262422] mt-0.5">
                        {inv.supplierName}
                      </div>
                      <div className="text-[11px] text-[#78716c] tabular-nums">
                        {formatDateDisplay(inv.invoiceDate)} ·{' '}
                        {inv.sourceFileName || inv.sourceFileType.toUpperCase()}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-black text-[#1e1e24] tabular-nums">
                        {formatRupee(inv.grandInvoiceTotal)}
                      </div>
                      <div className="text-[11px] text-[#78716c]">
                        {inv.items.filter((i) => i.include).length} items · {payStatus}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleFetchInvoiceToWorkspace(inv)}
                      className="px-3 py-1.5 rounded-full bg-[#111115] text-white text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <span>Fetch Data</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleOpenConvertModal(inv)}
                      className="px-3 py-1.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Convert Brochure</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleOpenInspector(inv)}
                      className="px-3 py-1.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[#1e1e24] text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Inspect</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(inv)}
                      className={EDIT_CIRCLE_BTN}
                      title="Edit stored invoice"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmInvoice(inv)}
                      className={DELETE_CIRCLE_BTN}
                      title="Delete stored invoice"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {filteredInvoices.length === 0 && (
              <div className="py-10 text-center text-xs text-[#78716c]">
                No stored purchase invoices match your filters.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stored Document & Data Inspector Modal */}
      {inspectInvoice && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setInspectInvoice(null)}
        >
          <div
            className="bg-white rounded-[28px] border border-[#ebe4d8] shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#ebe4d8] bg-[#faf7f2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-extrabold text-[#1e1e24]">
                    {inspectInvoice.invoiceNumber} — Stored Invoice Vault
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      inspectInvoice.status === 'Confirmed'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    {inspectInvoice.status}
                  </span>
                </div>
                <p className="text-xs text-[#6b655e] mt-0.5">
                  {inspectInvoice.supplierName} · {formatDateDisplay(inspectInvoice.invoiceDate)} ·{' '}
                  {inspectInvoice.sourceFileName || inspectInvoice.sourceFileType.toUpperCase()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isReExtractingId === inspectInvoice.id}
                  onClick={() => void handleReExtractFromVault(inspectInvoice)}
                  className="px-3 py-1.5 rounded-full bg-[#fbf3e1] hover:bg-[#f5e6c5] border border-[#ecdab1] text-[#6b5122] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  title="Re-run AI extraction directly from the stored bill pages/Excel"
                >
                  {isReExtractingId === inspectInvoice.id ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isReExtractingId === inspectInvoice.id
                      ? 'Re-Extracting...'
                      : 'Re-Extract Data (AI)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleFetchInvoiceToWorkspace(inspectInvoice)}
                  className="px-3.5 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <span>Fetch to Review</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = inspectInvoice;
                    setInspectInvoice(null);
                    void handleOpenConvertModal(target);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Convert to Brochure</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(inspectInvoice)}
                  className={EDIT_CIRCLE_BTN}
                  title="Edit invoice details"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmInvoice(inspectInvoice)}
                  className={DELETE_CIRCLE_BTN}
                  title="Delete stored invoice"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setInspectInvoice(null)}
                  className="p-1.5 rounded-full hover:bg-black/5 text-[#57534e]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-5 pt-3 border-b border-[#ebe4d8] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInspectActiveTab('document')}
                className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors ${
                  inspectActiveTab === 'document'
                    ? 'border-[#111115] text-[#111115]'
                    : 'border-transparent text-[#78716c] hover:text-[#1e1e24]'
                }`}
              >
                Stored Source Document ({inspectPages.length > 0 ? `${inspectPages.length} pages` : inspectDoc?.excelRowsText ? 'Excel' : 'None'})
              </button>
              <button
                type="button"
                onClick={() => setInspectActiveTab('items')}
                className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors ${
                  inspectActiveTab === 'items'
                    ? 'border-[#111115] text-[#111115]'
                    : 'border-transparent text-[#78716c] hover:text-[#1e1e24]'
                }`}
              >
                Extracted Line Items ({inspectInvoice.items.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {inspectActiveTab === 'document' ? (
                inspectLoadingDoc ? (
                  <div className="py-12 text-center text-xs text-[#78716c]">
                    Loading stored invoice document from vault...
                  </div>
                ) : inspectPages.length > 0 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-3 space-y-2">
                      <div className="text-[11px] font-bold text-[#78716c] uppercase tracking-wider">
                        Stored Pages ({inspectPages.length})
                      </div>
                      <div className="grid grid-cols-3 lg:grid-cols-1 gap-2 max-h-[55vh] overflow-y-auto pr-1">
                        {inspectPages.map((pg, idx) => (
                          <button
                            key={pg.pageNumber}
                            type="button"
                            onClick={() => setSelectedPageIdx(idx)}
                            className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                              selectedPageIdx === idx
                                ? 'border-[#111115] bg-[#fbf3e1]'
                                : 'border-[#ebe4d8] bg-[#faf7f2] hover:bg-white'
                            }`}
                          >
                            <img
                              src={pg.imageDataUrl}
                              alt={`Page ${pg.pageNumber}`}
                              className="w-10 h-12 object-cover rounded-lg border border-[#ebe4d8] shrink-0 bg-white"
                            />
                            <div className="text-xs font-bold text-[#1e1e24]">
                              Page {pg.pageNumber}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="lg:col-span-9 rounded-2xl border border-[#ebe4d8] bg-[#faf7f2] p-3 flex items-center justify-center min-h-[380px]">
                      <img
                        src={
                          inspectPages[selectedPageIdx]?.imageDataUrl ||
                          inspectPages[0].imageDataUrl
                        }
                        alt={`Invoice page ${(inspectPages[selectedPageIdx] || inspectPages[0]).pageNumber}`}
                        className="max-h-[60vh] w-auto object-contain rounded-xl shadow-sm bg-white"
                      />
                    </div>
                  </div>
                ) : inspectDoc?.excelRowsText ? (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#1e1e24]">
                      Stored Spreadsheet Rows ({inspectDoc.fileName})
                    </div>
                    <pre className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ebe4d8] text-[11px] font-mono text-[#262422] overflow-x-auto max-h-[55vh] whitespace-pre-wrap">
                      {inspectDoc.excelRowsText}
                    </pre>
                  </div>
                ) : (
                  <div className="py-12 text-center space-y-2">
                    <p className="text-xs font-semibold text-[#57534e]">
                      No visual bill scan was stored for this older/manual invoice.
                    </p>
                    <p className="text-[11px] text-[#78716c]">
                      You can still fetch its extracted line items or convert it into a crisp Product Catalog Sheet brochure anytime!
                    </p>
                  </div>
                )
              ) : (
                <div className="border border-[#ebe4d8] rounded-2xl overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[#fdfbf8] text-[11px] font-bold text-[#78716c] border-b border-[#ebe4d8]">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Product &amp; SKU</th>
                        <th className="py-2.5 px-3">Specs</th>
                        <th className="py-2.5 px-3 text-right">Qty</th>
                        <th className="py-2.5 px-3 text-right">Landed Cost</th>
                        <th className="py-2.5 px-3 text-right">Retail</th>
                        <th className="py-2.5 px-3 text-right">Wholesale</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f3ede4]">
                      {inspectInvoice.items.map((it, idx) => (
                        <tr key={it.lineId} className={it.include ? '' : 'opacity-50'}>
                          <td className="py-2 px-3 text-[#78716c] tabular-nums">{idx + 1}</td>
                          <td className="py-2 px-3">
                            <div className="font-bold text-[#1e1e24]">{it.productName || 'Untitled'}</div>
                            <div className="text-[10px] text-[#78716c]">{it.productCode || 'No SKU'}</div>
                          </td>
                          <td className="py-2 px-3 text-[11px] text-[#57534e]">
                            {[it.size, it.color, it.variety].filter(Boolean).join(' · ') || 'Standard'}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums font-semibold">
                            {it.quantity} {it.unit}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums">
                            {formatRupee(it.landedCostPerUnit)}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums font-bold text-[#1d5235]">
                            {it.retailPrice > 0 ? formatRupee(it.retailPrice) : '—'}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums font-bold text-[#1d4870]">
                            {it.wholesalePrice > 0 ? formatRupee(it.wholesalePrice) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Convert Stored Invoice to Brochure Modal */}
      {convertTargetInvoice && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => !isConvertingBrochure && setConvertTargetInvoice(null)}
        >
          <div
            className="bg-white rounded-[28px] border border-[#ebe4d8] shadow-2xl w-full max-w-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#ebe4d8] bg-[#faf7f2] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1e1e24]">
                    Convert Invoice to Brochure
                  </h3>
                  <p className="text-[11px] text-[#6b655e]">
                    {convertTargetInvoice.invoiceNumber} · {convertTargetInvoice.supplierName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isConvertingBrochure}
                onClick={() => setConvertTargetInvoice(null)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#57534e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#1e1e24] mb-1">
                  Brochure Title
                </label>
                <input
                  type="text"
                  value={brochureTitle}
                  onChange={(e) => setBrochureTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white focus:border-[#111115] outline-none font-semibold text-[#1e1e24]"
                  placeholder="Enter brochure title"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e1e24] mb-1">
                    Category
                  </label>
                  <select
                    value={brochureCategory}
                    onChange={(e) => setBrochureCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-semibold text-[#1e1e24] outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#1e1e24] mb-1">
                    Brochure Status
                  </label>
                  <select
                    value={brochureStatus}
                    onChange={(e) =>
                      setBrochureStatus(e.target.value as 'Active' | 'Draft')
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-semibold text-[#1e1e24] outline-none"
                  >
                    <option value="Active">Active (Ready to Share)</option>
                    <option value="Draft">Draft (Internal)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1e1e24] mb-1.5">
                  Brochure Pages Content
                </label>
                <div className="space-y-2">
                  {[
                    {
                      id: 'both' as const,
                      label: 'Catalog Product Sheets + Stored Bill Pages',
                      desc: 'Includes generated customer-ready item cards with clickable hotspots plus original stored bill pages.',
                      disabled:
                        !(
                          (convertTargetDoc && convertTargetDoc.pages.length > 0) ||
                          Boolean(convertTargetInvoice.sourcePreviewDataUrl)
                        ),
                    },
                    {
                      id: 'catalog_sheet' as const,
                      label: 'Generated Customer Catalog Sheets Only',
                      desc: 'Clean branded Grow Naturals sheets built from extracted items, photos & SKUs (hides supplier bill).',
                      disabled: false,
                    },
                    {
                      id: 'source_pages' as const,
                      label: 'Original Uploaded Bill Pages Only',
                      desc: 'Converts the stored PDF/image bill pages directly into a flipbook brochure.',
                      disabled:
                        !(
                          (convertTargetDoc && convertTargetDoc.pages.length > 0) ||
                          Boolean(convertTargetInvoice.sourcePreviewDataUrl)
                        ),
                    },
                  ].map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer transition-colors ${
                        opt.disabled
                          ? 'opacity-45 cursor-not-allowed bg-[#faf7f2] border-[#ebe4d8]'
                          : brochureSourceMode === opt.id
                          ? 'bg-[#e9f7ee]/70 border-[#bee2cc]'
                          : 'bg-[#faf7f2] border-[#ebe4d8] hover:bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name="brochureSourceMode"
                        disabled={opt.disabled}
                        checked={brochureSourceMode === opt.id}
                        onChange={() => setBrochureSourceMode(opt.id)}
                        className="mt-0.5 accent-[#1d5235]"
                      />
                      <div>
                        <div className="font-bold text-[#1e1e24]">{opt.label}</div>
                        <div className="text-[11px] text-[#6b655e]">{opt.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {brochureSourceMode !== 'source_pages' && (
                <div>
                  <label className="block font-bold text-[#1e1e24] mb-1">
                    Selling Prices Displayed on Catalog Cards
                  </label>
                  <select
                    value={brochurePriceMode}
                    onChange={(e) =>
                      setBrochurePriceMode(
                        e.target.value as BrochureConversionPriceMode
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-semibold text-[#1e1e24] outline-none"
                  >
                    <option value="both">Show Both Retail &amp; Wholesale Prices</option>
                    <option value="retail">Retail Prices Only</option>
                    <option value="wholesale">Wholesale Prices Only</option>
                    <option value="none">Hide Prices (Show Qty Only)</option>
                  </select>
                </div>
              )}
            </div>

            <div className="px-5 py-4 border-t border-[#ebe4d8] bg-[#faf7f2] flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isConvertingBrochure}
                onClick={() => setConvertTargetInvoice(null)}
                className="px-4 py-2 rounded-full bg-white border border-[#ebe4d8] text-xs font-bold text-[#57534e] hover:bg-[#f2ece2]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isConvertingBrochure}
                onClick={() => void handleConfirmConvertToBrochure()}
                className="px-5 py-2 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {isConvertingBrochure ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Converting...</span>
                  </>
                ) : (
                  <>
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Create Brochure Now</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Stored Invoice Modal */}
      {editTargetInvoice && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setEditTargetInvoice(null)}
        >
          <div
            className="bg-white rounded-[28px] border border-[#ebe4d8] shadow-2xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#ebe4d8] bg-[#faf7f2] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center">
                  <Pencil className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1e1e24]">
                    Edit Stored Invoice
                  </h3>
                  <p className="text-[11px] text-[#6b655e]">
                    {editTargetInvoice.invoiceNumber} · {editTargetInvoice.status}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditTargetInvoice(null)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#57534e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e1e24] mb-1">
                    Invoice Number
                  </label>
                  <input
                    type="text"
                    value={editInvoiceNumber}
                    onChange={(e) => setEditInvoiceNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-semibold text-[#1e1e24] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1e1e24] mb-1">
                    Invoice Date
                  </label>
                  <input
                    type="date"
                    value={editInvoiceDate}
                    onChange={(e) => setEditInvoiceDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-semibold text-[#1e1e24] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1e1e24] mb-1">
                    Supplier Name
                  </label>
                  <input
                    type="text"
                    value={editSupplierName}
                    onChange={(e) => setEditSupplierName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-semibold text-[#1e1e24] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1e1e24] mb-1">
                    Payment Status
                  </label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) =>
                      setEditPaymentStatus(
                        e.target.value as InvoicePaymentStatus
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-semibold text-[#1e1e24] outline-none"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#1e1e24] mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={editSupplierPhone}
                    onChange={(e) => setEditSupplierPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-semibold text-[#1e1e24] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1e1e24] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={editSupplierCity}
                    onChange={(e) => setEditSupplierCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-semibold text-[#1e1e24] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1e1e24] mb-1">
                    GSTIN
                  </label>
                  <input
                    type="text"
                    value={editSupplierGstin}
                    onChange={(e) => setEditSupplierGstin(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-semibold text-[#1e1e24] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1e1e24] mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Optional internal remarks or invoice notes"
                  className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-[#faf7f2] focus:bg-white font-medium text-[#1e1e24] outline-none resize-none"
                />
              </div>
            </div>

            <div className="px-5 py-4 border-t border-[#ebe4d8] bg-[#faf7f2] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => applyEditChanges(true)}
                className="px-3.5 py-2 rounded-full bg-[#fbf3e1] hover:bg-[#f5e6c5] border border-[#f0e0be] text-[#6b5122] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>Save &amp; Edit Line Items</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditTargetInvoice(null)}
                  className="px-4 py-2 rounded-full bg-white border border-[#ebe4d8] text-xs font-bold text-[#57534e] hover:bg-[#f2ece2]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => applyEditChanges(false)}
                  className="px-5 py-2 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Stored Invoice Confirmation Modal */}
      {deleteConfirmInvoice && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setDeleteConfirmInvoice(null)}
        >
          <div
            className="bg-white rounded-[28px] border border-[#ebe4d8] shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#ebe4d8] bg-[#fdecef]/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-2xl bg-[#fdecef] border border-[#f6cad3] text-[#9b2c43] flex items-center justify-center">
                  <Trash2 className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1e1e24]">
                    Delete Stored Invoice?
                  </h3>
                  <p className="text-[11px] text-[#881d38] font-semibold">
                    {deleteConfirmInvoice.invoiceNumber} · {deleteConfirmInvoice.supplierName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteConfirmInvoice(null)}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#57534e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-2.5 text-xs text-[#4b4640]">
              <p>
                This will permanently remove <strong className="text-[#1e1e24]">{deleteConfirmInvoice.invoiceNumber}</strong> ({formatRupee(deleteConfirmInvoice.grandInvoiceTotal)}) and its archived bill pages from Stored Invoices.
              </p>
              {deleteConfirmInvoice.status === 'Confirmed' && (
                <p className="p-2.5 rounded-xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] font-semibold">
                  Note: Previously confirmed stock and batch history in Product Master will remain intact.
                </p>
              )}
            </div>

            <div className="px-5 py-4 border-t border-[#ebe4d8] bg-[#faf7f2] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmInvoice(null)}
                className="px-4 py-2 rounded-full bg-white border border-[#ebe4d8] text-xs font-bold text-[#57534e] hover:bg-[#f2ece2]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteInvoice}
                className="px-5 py-2 rounded-full bg-[#9b2c43] hover:bg-[#881d38] text-white text-xs font-bold"
              >
                Delete Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
