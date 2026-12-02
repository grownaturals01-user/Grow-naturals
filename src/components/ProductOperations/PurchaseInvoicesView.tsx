import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Upload,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  ArrowRight,
  Lock,
  Calculator,
  Eye,
  X,
  Receipt,
  ShieldCheck,
  Truck,
  Tag,
  ArrowUpRight,
  Pencil,
  ChevronUp,
  ChevronDown,
  LayoutGrid,
  Table2,
  Package,
  Layers,
  IndianRupee,
  List,
  Building2,
  SlidersHorizontal,
  Printer,
  Maximize2,
  Minimize2,
  Columns2,
  BookOpen,
  Images,
  ExternalLink,
  Link2,
  MessageCircle,
  FileDown,
  BarChart2,
  Palette,
  Check,
  MoreVertical,
  Archive,
  RefreshCw,
  Search,
  ArrowUpDown,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Brochure, BrochurePage } from '../../types/brochures';
import { GalleryCategory, GalleryProduct, GalleryProductImage } from '../../types/gallery';
import {
  CombinedInvoiceVariant,
  ExpenseAllocationMethod,
  InvoiceCategoryExpense,
  InvoiceDynamicField,
  InvoiceMatchStatus,
  InvoicePaymentStatus,
  PurchaseInvoice,
  PurchaseInvoiceLineItem,
  SellingPriceHistoryEntry,
} from '../../types/inventory';
import { Supplier } from '../../types/suppliers';
import { loadBrochures, saveBrochures } from '../../data/initialBrochures';
import {
  loadGalleryCategories,
  loadGalleryProducts,
  saveGalleryProducts,
} from '../../data/initialGallery';
import {
  buildNormalizedExtractedInvoiceData,
  computeSellingMargin,
  confirmPurchaseInvoice,
  createSampleDraftInvoice,
  findCombineProductSuggestions,
  loadPurchaseBatches,
  loadPurchaseInvoices,
  loadSellingPriceHistory,
  matchInvoiceItemToProducts,
  mergeInvoiceLineItemsIntoParent,
  RawExtractedInvoiceInput,
  recalculateInvoiceTotals,
  roundCurrency,
  savePurchaseInvoices,
  saveSellingPriceHistory,
  syncCombinedItemToGalleryAndBatches,
  syncLineItemWithMasterProduct,
} from '../../data/initialProductOperations';
import { loadSuppliers } from '../../data/initialSuppliers';
import { extractPagesFromPdfFile } from '../../utils/pdfBrochureLoader';
import { formatDateDisplay, formatRupee } from '../../utils/formatters';
import { exportPurchaseInvoicePdf } from '../../utils/purchaseInvoicePdfGenerator';
import {
  saveUploadedInvoiceDoc,
  deleteUploadedInvoiceDoc,
  getActivePurchaseInvoiceId,
  setActivePurchaseInvoiceId,
} from '../../utils/invoiceArchiveStorage';
import { ProductOperationsHeader } from './ProductOperationsHeader';
import { EditInvoiceItemModal } from './EditInvoiceItemModal';
import { CombineProductsModal } from './CombineProductsModal';
import { EditProductVariantsModal } from './EditProductVariantsModal';
import {
  QuickWhatsAppShareModal,
  ShareableProductItem,
} from '../Common/QuickWhatsAppShareModal';
import {
  BrochureUploadProgressBar,
  BrochureUploadToast,
  BrochureUploadedNotice,
} from '../Common/BrochureUploadPopup';
import { DELETE_CIRCLE_BTN, EDIT_CIRCLE_BTN } from '../../utils/cardTheme';

type BulkMarkupMode = 'markup_pct' | 'margin_pct' | 'fixed_add';
type BulkMarkupBasis = 'landed' | 'taxable_rate' | 'incl_gst_rate';
type BulkMarkupRounding = 'exact' | '5' | '10' | 'charm_9';

interface DynamicCategoryMarkupRule {
  id: string;
  categoryId: string;
  retailVal: string;
  wholesaleVal: string;
}

interface DynamicMarkupPreset {
  id: string;
  label: string;
  mode: BulkMarkupMode;
  basis: BulkMarkupBasis;
  rounding: BulkMarkupRounding;
  retailVal: string;
  wholesaleVal: string;
  isDefault?: boolean;
}

const DEFAULT_MARKUP_PRESETS: DynamicMarkupPreset[] = [
  {
    id: 'preset-std',
    label: 'Standard +45/22%',
    mode: 'markup_pct',
    basis: 'landed',
    rounding: 'exact',
    retailVal: '45',
    wholesaleVal: '22',
    isDefault: true,
  },
  {
    id: 'preset-prem',
    label: 'Premium +65/35%',
    mode: 'markup_pct',
    basis: 'landed',
    rounding: '5',
    retailVal: '65',
    wholesaleVal: '35',
    isDefault: true,
  },
  {
    id: 'preset-margin',
    label: 'Margin 35/20%',
    mode: 'margin_pct',
    basis: 'landed',
    rounding: '10',
    retailVal: '35',
    wholesaleVal: '20',
    isDefault: true,
  },
];

const CUSTOM_MARKUP_PRESETS_KEY = 'gn_purchase_markup_presets_v1';

function loadSavedMarkupPresets(): DynamicMarkupPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MARKUP_PRESETS_KEY);
    if (!raw) return DEFAULT_MARKUP_PRESETS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_MARKUP_PRESETS;
    return parsed;
  } catch {
    return DEFAULT_MARKUP_PRESETS;
  }
}

function getLineMarkupBaseCost(
  it: PurchaseInvoiceLineItem,
  basis: BulkMarkupBasis
): number {
  if (basis === 'taxable_rate') {
    return it.quantity > 0 ? it.taxableLineTotal / it.quantity : it.unitPrice;
  }
  if (basis === 'incl_gst_rate') {
    return it.quantity > 0
      ? it.lineTotal / it.quantity
      : it.unitPrice * (1 + (it.gstPercent || 0) / 100);
  }
  return it.landedCostPerUnit;
}

function computeDynamicSellingDetails(
  baseCost: number,
  ruleValue: number,
  mode: BulkMarkupMode,
  rounding: BulkMarkupRounding,
  outputGstPct = 0
): { exTax: number; gstAmount: number; rawTotal: number; finalRate: number } {
  if (baseCost <= 0 || !Number.isFinite(ruleValue)) {
    return { exTax: 0, gstAmount: 0, rawTotal: 0, finalRate: 0 };
  }
  let exTax = baseCost;
  if (mode === 'fixed_add') {
    exTax = Math.max(0, baseCost + ruleValue);
  } else if (mode === 'margin_pct') {
    const capped = Math.max(0, Math.min(95, ruleValue));
    exTax = baseCost / Math.max(0.05, 1 - capped / 100);
  } else {
    exTax = Math.max(0, baseCost * (1 + ruleValue / 100));
  }
  const gstAmount = outputGstPct > 0 ? exTax * (outputGstPct / 100) : 0;
  const rawTotal = exTax + gstAmount;
  if (rawTotal <= 0) {
    return { exTax: 0, gstAmount: 0, rawTotal: 0, finalRate: 0 };
  }
  let finalRate = Math.round(rawTotal);
  if (rounding === '5') finalRate = Math.round(rawTotal / 5) * 5;
  else if (rounding === '10') finalRate = Math.round(rawTotal / 10) * 10;
  else if (rounding === 'charm_9')
    finalRate = Math.max(9, Math.round(rawTotal / 10) * 10 - 1);

  return {
    exTax: roundCurrency(exTax),
    gstAmount: roundCurrency(gstAmount),
    rawTotal: roundCurrency(rawTotal),
    finalRate,
  };
}

function computeDynamicSellingRate(
  baseCost: number,
  ruleValue: number,
  mode: BulkMarkupMode,
  rounding: BulkMarkupRounding,
  outputGstPct = 0
): number {
  return computeDynamicSellingDetails(
    baseCost,
    ruleValue,
    mode,
    rounding,
    outputGstPct
  ).finalRate;
}

function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.onload = () => {
      const src = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1600;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

function getSellingGstDisplay(
  rate: number,
  gstPercent: number,
  sellingTaxInclusive: boolean,
  mode: 'incl' | 'excl'
): {
  primary: number;
  secondary: number;
  primaryLabel: string;
  secondaryLabel: string;
} {
  const r = Number(rate) || 0;
  const g = Math.max(0, Number(gstPercent) || 0);
  const excl = sellingTaxInclusive
    ? roundCurrency(r / (1 + g / 100))
    : roundCurrency(r);
  const incl = sellingTaxInclusive
    ? roundCurrency(r)
    : roundCurrency(r * (1 + g / 100));
  if (mode === 'incl') {
    return {
      primary: incl,
      secondary: excl,
      primaryLabel: 'Incl. GST',
      secondaryLabel: 'Excl. GST',
    };
  }
  return {
    primary: excl,
    secondary: incl,
    primaryLabel: 'Excl. GST',
    secondaryLabel: 'Incl. GST',
  };
}

function getVariantColorSwatch(colorName: string): string {
  const c = (colorName || '').toLowerCase();
  if (c.includes('white') || c.includes('ivory') || c.includes('cream')) return '#f8fafc';
  if (c.includes('black') || c.includes('raven') || c.includes('charcoal')) return '#334155';
  if (c.includes('emerald') || c.includes('forest') || c.includes('green') || c.includes('sage'))
    return '#34d399';
  if (c.includes('pink') || c.includes('rose') || c.includes('blush')) return '#f472b6';
  if (c.includes('red') || c.includes('crimson')) return '#fb7185';
  if (c.includes('clay') || c.includes('terracotta') || c.includes('brown')) return '#d97706';
  if (c.includes('gold') || c.includes('yellow') || c.includes('sand')) return '#fbbf24';
  if (c.includes('blue') || c.includes('teal')) return '#60a5fa';
  if (c.includes('purple') || c.includes('lavender')) return '#a78bfa';
  return '#cbd5e1';
}

const DEFAULT_OTHER_EXPENSE_CATEGORIES = [
  'Unloading & Labour',
  'Packaging & Crating',
  'Local Cartage / Auto',
  'Freight Insurance',
  'Customs / Duty',
  'Handling / Brokerage',
  'Toll & Weighbridge',
  'Other Expense',
];

const CUSTOM_EXPENSE_CATS_KEY = 'gn_invoice_expense_categories_v1';
const NEW_CATEGORY_SENTINEL = '__create_custom_category__';

function loadCustomInvoiceExpenseCategories(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_EXPENSE_CATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => String(item || '').trim())
      .filter((item) => item.length > 0);
  } catch {
    return [];
  }
}

function saveCustomInvoiceExpenseCategories(list: string[]): void {
  try {
    localStorage.setItem(CUSTOM_EXPENSE_CATS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export const PurchaseInvoicesView: React.FC = () => {
  const { setActiveTab, categories: financeCategories } = useFinance();

  const [invoices, setInvoices] = useState<PurchaseInvoice[]>(() =>
    loadPurchaseInvoices()
  );
  const [products, setProducts] = useState<GalleryProduct[]>(() =>
    loadGalleryProducts()
  );
  const [categories] = useState<GalleryCategory[]>(() => loadGalleryCategories());
  const [customExpenseCats, setCustomExpenseCats] = useState<string[]>(() =>
    loadCustomInvoiceExpenseCategories()
  );
  const [creatingCatTarget, setCreatingCatTarget] = useState<string | null>(null);
  const [customCatDraft, setCustomCatDraft] = useState<string>('');
  const [suppliers] = useState<Supplier[]>(() => loadSuppliers());
  const [batchesCount, setBatchesCount] = useState<number>(
    () => loadPurchaseBatches().length
  );

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(() => {
    const all = loadPurchaseInvoices();
    const savedId = getActivePurchaseInvoiceId();
    if (savedId && all.some((i) => i.id === savedId)) {
      return savedId;
    }
    return all[0]?.id || '';
  });

  // Upload & AI Extraction state
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractStatusText, setExtractStatusText] = useState('');
  const [extractError, setExtractError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{
    fileName: string;
    fileSizeLabel: string;
    percent: number;
    stage: 'reading' | 'rendering' | 'extracting' | 'matching' | 'done' | 'error';
    fileKind: 'pdf' | 'image' | 'excel';
  } | null>(null);

  // Dynamic Bulk Pricing Engine inside Tax & Landed Cost Breakdown
  const [bulkRetailMarkupPct, setBulkRetailMarkupPct] = useState<string>('45');
  const [bulkWholesaleMarkupPct, setBulkWholesaleMarkupPct] = useState<string>('22');
  const [bulkMarkupMode, setBulkMarkupMode] = useState<BulkMarkupMode>('markup_pct');
  const [bulkMarkupBasis, setBulkMarkupBasis] = useState<BulkMarkupBasis>('landed');
  const [bulkMarkupScope, setBulkMarkupScope] = useState<string>('all');
  const [bulkMarkupRounding, setBulkMarkupRounding] =
    useState<BulkMarkupRounding>('exact');
  const [applyRetailTarget, setApplyRetailTarget] = useState<boolean>(true);
  const [applyWholesaleTarget, setApplyWholesaleTarget] = useState<boolean>(true);
  const [categoryMarkupRules, setCategoryMarkupRules] = useState<
    DynamicCategoryMarkupRule[]
  >([]);
  const [productMarkupRules, setProductMarkupRules] = useState<
    Record<string, { retailVal?: string; wholesaleVal?: string }>
  >({});
  const [preserveMarginAfterGst, setPreserveMarginAfterGst] = useState<boolean>(true);
  const [showHowMarginCalcWorks, setShowHowMarginCalcWorks] = useState<boolean>(false);
  const [showDynamicRulesPanel, setShowDynamicRulesPanel] = useState<boolean>(false);
  const [markupPresets, setMarkupPresets] = useState<DynamicMarkupPreset[]>(() =>
    loadSavedMarkupPresets()
  );
  const [selectedMarkupPresetId, setSelectedMarkupPresetId] = useState<string>('');
  const [isSavingMarkupPreset, setIsSavingMarkupPreset] = useState<boolean>(false);
  const [presetNameDraft, setPresetNameDraft] = useState<string>('');
  const [bulkAppliedNotice, setBulkAppliedNotice] = useState<string | null>(null);
  const [priceUndoSnapshot, setPriceUndoSnapshot] = useState<{
    invoiceId: string;
    label: string;
    prevItems: PurchaseInvoiceLineItem[];
    prevProducts: GalleryProduct[];
  } | null>(null);
  const bulkNoticeTimerRef = useRef<number | null>(null);
  const [showBulkCalcBreakdown, setShowBulkCalcBreakdown] = useState<boolean>(false);
  const [profitCalcLineId, setProfitCalcLineId] = useState<string>('__all__');
  const [profitCalcCustomLanded, setProfitCalcCustomLanded] = useState<string>('');
  const [profitCalcInputMode, setProfitCalcInputMode] = useState<'by_rate' | 'by_pct'>('by_rate');
  const [profitCalcRetailInput, setProfitCalcRetailInput] = useState<string>('');
  const [profitCalcWholesaleInput, setProfitCalcWholesaleInput] = useState<string>('');
  const [expandedCardCalcIds, setExpandedCardCalcIds] = useState<Record<string, boolean>>({});
  const [itemSearchQuery, setItemSearchQuery] = useState<string>('');
  const [itemMatchFilter, setItemMatchFilter] = useState<
    'all' | 'matched' | 'uncertain' | 'new' | 'missing' | 'excluded'
  >('all');
  const [itemCategoryFilter, setItemCategoryFilter] = useState<string>('all');
  const [itemSortBy, setItemSortBy] = useState<
    | 'default'
    | 'name_asc'
    | 'landed_desc'
    | 'landed_asc'
    | 'margin_asc'
    | 'margin_desc'
    | 'qty_desc'
    | 'total_desc'
  >('default');
  const [showBulkItemOps, setShowBulkItemOps] = useState<boolean>(false);
  const [showInvoiceMetaDetails, setShowInvoiceMetaDetails] = useState<boolean>(false);
  const [hideNewNoImageProducts, setHideNewNoImageProducts] = useState<boolean>(true);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [reviewItemsLayout, setReviewItemsLayout] = useState<'cards' | 'list' | 'table'>('cards');
  const [priceViewOption, setPriceViewOption] = useState<'both' | 'retail' | 'wholesale'>('both');
  const [gstViewMode, setGstViewMode] = useState<'incl' | 'excl'>('incl');
  const [expandedItemCardIds, setExpandedItemCardIds] = useState<Record<string, boolean>>({});
  const [openListActionsLineId, setOpenListActionsLineId] = useState<string | null>(null);
  const [showSupplierControls, setShowSupplierControls] = useState<boolean>(true);
  const [showInvoicePreviewModal, setShowInvoicePreviewModal] = useState<boolean>(false);
  const [showMissingInfoModal, setShowMissingInfoModal] = useState<boolean>(false);
  const [showCompanyImageModal, setShowCompanyImageModal] = useState<boolean>(false);
  const [showInvoiceBrochureModal, setShowInvoiceBrochureModal] = useState<boolean>(false);
  const [showInvoiceGalleryModal, setShowInvoiceGalleryModal] = useState<boolean>(false);
  const [isPopupExpanded, setIsPopupExpanded] = useState<boolean>(false);
  const [billModalLayout, setBillModalLayout] = useState<'fit' | 'split' | 'zoom'>('fit');
  const [invoiceModalLayout, setInvoiceModalLayout] = useState<'table' | 'cards' | 'list'>('table');
  const [missingModalLayout, setMissingModalLayout] = useState<'list' | 'cards' | 'table'>('list');
  const [companyModalLayout, setCompanyModalLayout] = useState<'split' | 'cards' | 'list'>('cards');
  const [brochureModalLayout, setBrochureModalLayout] = useState<'split' | 'cards' | 'list'>('split');
  const [invoiceGalleryLayout, setInvoiceGalleryLayout] = useState<'cards' | 'brochure' | 'list'>('cards');
  const [brochures, setBrochures] = useState<Brochure[]>(() => loadBrochures());
  const [selectedBrochurePreviewId, setSelectedBrochurePreviewId] = useState<string>('');
  const [brochureTitleDraft, setBrochureTitleDraft] = useState<string>('');
  const [brochureCategoryDraft, setBrochureCategoryDraft] = useState<string>('');
  const [isUploadingBrochure, setIsUploadingBrochure] = useState<boolean>(false);
  const [brochureUploadPct, setBrochureUploadPct] = useState<number | null>(null);
  const [brochureUploadStage, setBrochureUploadStage] = useState<string | null>(null);
  const [brochureUploadedToast, setBrochureUploadedToast] =
    useState<BrochureUploadedNotice | null>(null);

  useEffect(() => {
    if (!brochureUploadedToast) return;
    const timer = window.setTimeout(() => setBrochureUploadedToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [brochureUploadedToast]);

  useEffect(() => {
    if (!openListActionsLineId) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-list-actions-menu]')) {
        setOpenListActionsLineId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenListActionsLineId(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openListActionsLineId]);
  const [quickWaShareItems, setQuickWaShareItems] = useState<
    ShareableProductItem[] | null
  >(null);
  const [quickWaShareTitle, setQuickWaShareTitle] = useState<string>(
    'Share Product Details & Images on WhatsApp'
  );
  const [isGeneratingPdfId, setIsGeneratingPdfId] = useState<string | null>(null);
  const [pdfIncludeCostColumns, setPdfIncludeCostColumns] = useState<boolean>(true);
  const [pdfIncludePhotos, setPdfIncludePhotos] = useState<boolean>(true);
  const [pdfDownloadedToast, setPdfDownloadedToast] = useState<string | null>(null);
  const [editingLineId, setEditingLineId] = useState<string | null>(null);
  const [combineSelectedLineIds, setCombineSelectedLineIds] = useState<string[]>([]);
  const [isCombineModalOpen, setIsCombineModalOpen] = useState<boolean>(false);
  const [combineModalInitialIds, setCombineModalInitialIds] = useState<string[]>([]);
  const [variantEditingLineId, setVariantEditingLineId] = useState<string | null>(null);
  const [combineSuccessNotice, setCombineSuccessNotice] = useState<{
    productName: string;
    variantCount: number;
  } | null>(null);
  const [imageCompanyName, setImageCompanyName] = useState<string>('');
  const [imageCategoryId, setImageCategoryId] = useState<string>('');
  const [imageSubcategoryId, setImageSubcategoryId] = useState<string>('');
  const [imageTargetMode, setImageTargetMode] = useState<
    'company_catalog' | 'category_items' | 'specific_item'
  >('company_catalog');
  const [imageTargetLineId, setImageTargetLineId] = useState<string>('');

  const [confirmBanner, setConfirmBanner] = useState<{
    invoiceNumber: string;
    createdCount: number;
    updatedCount: number;
    batchesCount: number;
  } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [deleteConfirmInvoice, setDeleteConfirmInvoice] =
    useState<PurchaseInvoice | null>(null);
  const reviewWorkspaceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActivePurchaseInvoiceId(selectedInvoiceId);
    setProfitCalcLineId('__all__');
    setProfitCalcCustomLanded('');
    setProfitCalcRetailInput('');
    setProfitCalcWholesaleInput('');
    setProductMarkupRules({});
    setBulkAppliedNotice(null);
    setPriceUndoSnapshot(null);
  }, [selectedInvoiceId]);

  useEffect(() => {
    const syncListener = () => {
      setInvoices(loadPurchaseInvoices());
      setProducts(loadGalleryProducts());
      setBatchesCount(loadPurchaseBatches().length);
      setBrochures(loadBrochures());
    };
    window.addEventListener('gn-products-updated', syncListener);
    return () => window.removeEventListener('gn-products-updated', syncListener);
  }, []);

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

  const activeInvoice = useMemo(
    () => invoices.find((i) => i.id === selectedInvoiceId) || invoices[0] || null,
    [invoices, selectedInvoiceId]
  );

  const handleOpenInvoiceReview = (invoiceId: string, scrollToWorkspace = true) => {
    setSelectedInvoiceId(invoiceId);
    setConfirmError(null);
    if (scrollToWorkspace) {
      window.setTimeout(() => {
        reviewWorkspaceRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 40);
    }
  };

  const draftInvoiceCount = useMemo(
    () => invoices.filter((i) => i.status === 'Draft Review').length,
    [invoices]
  );

  const needsPhotoCount = useMemo(
    () => products.filter((p) => p.images.length === 0).length,
    [products]
  );

  const vaultSummary = useMemo(() => {
    let totalValue = 0;
    let confirmedCount = 0;
    invoices.forEach((inv) => {
      totalValue += Number(inv.grandInvoiceTotal) || 0;
      if (inv.status === 'Confirmed') confirmedCount += 1;
    });
    return {
      totalValue,
      confirmedCount,
      draftsCount: invoices.length - confirmedCount,
    };
  }, [invoices]);

  const handleChangePaymentStatus = (
    invoiceId: string,
    nextPaymentStatus: InvoicePaymentStatus
  ) => {
    const now = new Date().toISOString();
    persistInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              paymentStatus: nextPaymentStatus,
              paymentUpdatedAt: now,
            }
          : inv
      )
    );
  };

  const dynamicOtherExpenseCategories = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    const pushUnique = (raw: string | undefined | null) => {
      const cleaned = (raw || '').trim();
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      result.push(cleaned);
    };

    customExpenseCats.forEach(pushUnique);
    DEFAULT_OTHER_EXPENSE_CATEGORIES.forEach(pushUnique);
    (financeCategories || [])
      .filter((cat) => cat.type === 'expense' && cat.status === 'active')
      .forEach((cat) => pushUnique(cat.name));
    invoices.forEach((inv) => {
      (inv.otherExpensesByCategory || []).forEach((entry) =>
        pushUnique(entry.category)
      );
    });

    return result;
  }, [customExpenseCats, financeCategories, invoices]);

  const updateActiveInvoice = (updater: (inv: PurchaseInvoice) => PurchaseInvoice) => {
    if (!activeInvoice || activeInvoice.status === 'Confirmed') return;
    setConfirmError(null);
    const updated = recalculateInvoiceTotals(updater(activeInvoice));
    persistInvoices((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
  };

  const handleSaveCustomExpenseCategory = (targetId: string) => {
    const trimmed = customCatDraft.trim();
    if (!trimmed) {
      setCreatingCatTarget(null);
      setCustomCatDraft('');
      return;
    }

    const exists = dynamicOtherExpenseCategories.find(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    const finalCatName = exists || trimmed;

    if (!exists) {
      const nextCustom = [trimmed, ...customExpenseCats];
      setCustomExpenseCats(nextCustom);
      saveCustomInvoiceExpenseCategories(nextCustom);
    }

    updateActiveInvoice((inv) => {
      const cur = inv.otherExpensesByCategory || [];
      if (targetId === 'first') {
        if (cur.length === 0) {
          return {
            ...inv,
            expenseInputMode: 'amount',
            otherExpensesByCategory: [
              {
                id: `oexp-${Date.now()}`,
                category: finalCatName,
                amount: 0,
              },
            ],
          };
        }
        return {
          ...inv,
          expenseInputMode: 'amount',
          otherExpensesByCategory: cur.map((row, idx) =>
            idx === 0 ? { ...row, category: finalCatName } : row
          ),
        };
      }
      if (targetId === 'new_row') {
        return {
          ...inv,
          expenseInputMode: 'amount',
          otherExpensesByCategory: [
            ...cur,
            {
              id: `oexp-${Date.now()}-${cur.length + 1}`,
              category: finalCatName,
              amount: 0,
            },
          ],
        };
      }
      return {
        ...inv,
        expenseInputMode: 'amount',
        otherExpensesByCategory: cur.map((row) =>
          row.id === targetId ? { ...row, category: finalCatName } : row
        ),
      };
    });

    setCreatingCatTarget(null);
    setCustomCatDraft('');
  };

  const handleAddDynamicExpenseRow = () => {
    updateActiveInvoice((inv) => {
      const existing = inv.otherExpensesByCategory || [];
      const usedSet = new Set(existing.map((e) => e.category.toLowerCase()));
      const nextUnused =
        dynamicOtherExpenseCategories.find(
          (cat) => !usedSet.has(cat.toLowerCase())
        ) ||
        dynamicOtherExpenseCategories[
          existing.length % Math.max(1, dynamicOtherExpenseCategories.length)
        ] ||
        'Other Expense';
      return {
        ...inv,
        expenseInputMode: 'amount',
        otherExpensesByCategory: [
          ...existing,
          {
            id: `oexp-${Date.now()}-${existing.length + 1}`,
            category: nextUnused,
            amount: 0,
          },
        ],
      };
    });
  };

  const handleSyncLineFromMaster = (item: PurchaseInvoiceLineItem) => {
    if (!item.matchedProductId) return;
    const matchedProd = products.find((p) => p.id === item.matchedProductId);
    if (!matchedProd) return;
    const syncedPatch = syncLineItemWithMasterProduct(item, matchedProd);
    if (isReadOnly) {
      updateLineEditableFields(item.lineId, {
        description: syncedPatch.description,
        dynamicFields: syncedPatch.dynamicFields,
        retailPrice: syncedPatch.retailPrice,
        wholesalePrice: syncedPatch.wholesalePrice,
        sellingTaxInclusive: syncedPatch.sellingTaxInclusive,
        matchReason: syncedPatch.matchReason,
      });
    } else {
      updateLineItem(item.lineId, syncedPatch);
    }
  };

  const handleAddItemDynamicField = (
    lineId: string,
    label = '',
    value = ''
  ) => {
    const targetItem = activeInvoice?.items.find((it) => it.lineId === lineId);
    if (!targetItem) return;
    const nextField: InvoiceDynamicField = {
      id: `df-${Date.now()}-${(targetItem.dynamicFields?.length || 0) + 1}`,
      label,
      value,
    };
    updateLineMetadata(lineId, {
      dynamicFields: [...(targetItem.dynamicFields || []), nextField],
    });
  };

  const handleUpdateItemDynamicField = (
    lineId: string,
    fieldId: string,
    patch: Partial<InvoiceDynamicField>
  ) => {
    const targetItem = activeInvoice?.items.find((it) => it.lineId === lineId);
    if (!targetItem) return;
    updateLineMetadata(lineId, {
      dynamicFields: (targetItem.dynamicFields || []).map((df) =>
        df.id === fieldId ? { ...df, ...patch } : df
      ),
    });
  };

  const handleRemoveItemDynamicField = (lineId: string, fieldId: string) => {
    const targetItem = activeInvoice?.items.find((it) => it.lineId === lineId);
    if (!targetItem) return;
    updateLineMetadata(lineId, {
      dynamicFields: (targetItem.dynamicFields || []).filter(
        (df) => df.id !== fieldId
      ),
    });
  };

  const updateLineItem = (
    lineId: string,
    patch: Partial<PurchaseInvoiceLineItem>
  ) => {
    updateActiveInvoice((inv) => ({
      ...inv,
      items: inv.items.map((it) => {
        if (it.lineId !== lineId) return it;
        const nextItem = { ...it, ...patch };
        // Keep showroom + warehouse synced when qty changes directly
        if (patch.quantity !== undefined && patch.showroomQty === undefined && patch.warehouseQty === undefined) {
          const newQty = Math.max(0, Number(patch.quantity) || 0);
          const sr = Math.min(nextItem.showroomQty, newQty);
          nextItem.showroomQty = sr;
          nextItem.warehouseQty = Math.max(0, newQty - sr);
        }
        return nextItem;
      }),
    }));
  };

  const handleLineItemImagesUpload = async (
    item: PurchaseInvoiceLineItem,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const catObj = categories.find((c) => c.id === item.categoryId);
    const uploaded: GalleryProductImage[] = await Promise.all(
      imageFiles.map(async (f, idx) => ({
        id: `img-inv-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        dataUrl: await readImageFileAsDataUrl(f),
        caption: f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || item.productName || 'Product Photo',
        isCover: (item.images || []).length === 0 && idx === 0,
        companyName: activeInvoice?.supplierName || undefined,
        categoryId: item.categoryId || undefined,
        categoryName: catObj?.name || undefined,
        subcategoryId: item.subcategoryId || undefined,
      }))
    );

    if (isReadOnly && item.matchedProductId) {
      const now = new Date().toISOString();
      const updatedProducts = products.map((prod) => {
        if (prod.id !== item.matchedProductId) return prod;
        const hadNoImages = prod.images.length === 0;
        const appended = uploaded.map((im, idx) => ({
          ...im,
          isCover: hadNoImages && idx === 0,
        }));
        return {
          ...prod,
          images: [...prod.images, ...appended],
          updatedAt: now,
        };
      });
      setProducts(updatedProducts);
      saveGalleryProducts(updatedProducts);
      return;
    }

    const existing = item.images || [];
    const normalized = [
      ...existing,
      ...uploaded.map((im, idx) => ({
        ...im,
        isCover: existing.length === 0 && idx === 0,
      })),
    ];
    if (isReadOnly) {
      updateLineMetadata(item.lineId, { images: normalized });
    } else {
      updateLineItem(item.lineId, { images: normalized });
    }
  };

  const openCompanyImageDrawer = () => {
    if (!activeInvoice) return;
    const firstItem = activeInvoice.items[0];
    const defaultCatId = firstItem?.categoryId || categories[0]?.id || '';
    const defaultCatObj = categories.find((c) => c.id === defaultCatId) || categories[0];
    setImageCompanyName(activeInvoice.supplierName || '');
    setImageCategoryId(defaultCatId);
    setImageSubcategoryId(
      firstItem?.subcategoryId || defaultCatObj?.subcategories[0]?.id || ''
    );
    setImageTargetLineId(firstItem?.lineId || '');
    setShowCompanyImageModal(true);
  };

  const handleCompanyCategoryImagesUpload = async (files: FileList | null) => {
    if (!activeInvoice || !files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const chosenCompany = (imageCompanyName || activeInvoice.supplierName || 'Supplier').trim();
    const chosenCat = categories.find((c) => c.id === imageCategoryId) || categories[0];

    const uploaded: GalleryProductImage[] = await Promise.all(
      imageFiles.map(async (f, idx) => ({
        id: `img-co-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        dataUrl: await readImageFileAsDataUrl(f),
        caption:
          f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() ||
          `${chosenCompany} · ${chosenCat?.name || 'Product'}`,
        isCover: idx === 0,
        companyName: chosenCompany,
        categoryId: chosenCat?.id || undefined,
        categoryName: chosenCat?.name || undefined,
        subcategoryId: imageSubcategoryId || undefined,
      }))
    );

    if (imageTargetMode === 'company_catalog') {
      const updatedInvoices = invoices.map((inv) =>
        inv.id === activeInvoice.id
          ? {
              ...inv,
              companyCatalogImages: [...(inv.companyCatalogImages || []), ...uploaded],
            }
          : inv
      );
      persistInvoices(updatedInvoices);
      return;
    }

    const matchingLineIds =
      imageTargetMode === 'specific_item'
        ? [imageTargetLineId].filter(Boolean)
        : activeInvoice.items
            .filter((it) => it.categoryId === imageCategoryId)
            .map((it) => it.lineId);

    if (matchingLineIds.length === 0) {
      // Fall back to company catalog on the invoice if no item matches the category
      const updatedInvoices = invoices.map((inv) =>
        inv.id === activeInvoice.id
          ? {
              ...inv,
              companyCatalogImages: [...(inv.companyCatalogImages || []), ...uploaded],
            }
          : inv
      );
      persistInvoices(updatedInvoices);
      return;
    }

    if (isReadOnly) {
      const targetProdIds = new Set(
        activeInvoice.items
          .filter((it) => matchingLineIds.includes(it.lineId) && it.matchedProductId)
          .map((it) => it.matchedProductId as string)
      );
      if (targetProdIds.size > 0) {
        const now = new Date().toISOString();
        const updatedProducts = products.map((prod) => {
          if (!targetProdIds.has(prod.id)) return prod;
          const hadNoImages = prod.images.length === 0;
          const appended = uploaded.map((im, idx) => ({
            ...im,
            id: `${im.id}-${prod.id}`,
            isCover: hadNoImages && idx === 0,
          }));
          return {
            ...prod,
            images: [...prod.images, ...appended],
            updatedAt: now,
          };
        });
        setProducts(updatedProducts);
        saveGalleryProducts(updatedProducts);
      }
      return;
    }

    updateActiveInvoice((inv) => ({
      ...inv,
      items: inv.items.map((it) => {
        if (!matchingLineIds.includes(it.lineId)) return it;
        const existing = it.images || [];
        return {
          ...it,
          images: [
            ...existing,
            ...uploaded.map((im, idx) => ({
              ...im,
              id: `${im.id}-${it.lineId}`,
              isCover: existing.length === 0 && idx === 0,
            })),
          ],
        };
      }),
    }));
  };

  const handleRemoveCompanyCatalogImage = (imageId: string) => {
    if (!activeInvoice) return;
    persistInvoices(
      invoices.map((inv) =>
        inv.id === activeInvoice.id
          ? {
              ...inv,
              companyCatalogImages: (inv.companyCatalogImages || []).filter(
                (im) => im.id !== imageId
              ),
            }
          : inv
      )
    );
  };

  const handleInvoiceFileUpload = async (files: FileList | null) => {
    if (isExtracting || !files || files.length === 0) return;
    const file = files[0];
    const lower = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
    const isExcel =
      lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv');
    const isImage = file.type.startsWith('image/');
    const fileKind: 'pdf' | 'image' | 'excel' = isExcel
      ? 'excel'
      : isImage
      ? 'image'
      : 'pdf';
    const fileSizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    setExtractError(null);
    setConfirmBanner(null);
    setConfirmError(null);
    setIsExtracting(true);
    setExtractStatusText(`Reading ${file.name}...`);
    setUploadProgress({
      fileName: file.name,
      fileSizeLabel,
      percent: 12,
      stage: 'reading',
      fileKind,
    });

    let aiProgressTimer: number | null = null;

    try {
      if (!isPdf && !isExcel && !isImage) {
        throw new Error('Unsupported file format. Upload PDF, Image (JPG/PNG/WEBP), or Excel/CSV.');
      }

      let fileType: 'pdf' | 'image' | 'excel' = 'pdf';
      let pagesPayload: Array<{
        pageNumber: number;
        imageDataUrl: string;
        textHints?: string;
      }> = [];
      let excelRowsText = '';
      let firstPreviewUrl = '';

      if (isPdf) {
        fileType = 'pdf';
        const res = await extractPagesFromPdfFile(file, 8, (cur, tot) => {
          setExtractStatusText(`Rendering PDF page ${cur} of ${tot}...`);
          const pct = Math.min(58, Math.round(18 + (cur / Math.max(1, tot)) * 40));
          setUploadProgress({
            fileName: file.name,
            fileSizeLabel,
            percent: pct,
            stage: 'rendering',
            fileKind,
          });
        });
        pagesPayload = res.pages.map((p) => ({
          pageNumber: p.pageNumber,
          imageDataUrl: p.imageUrl || '',
          textHints: p.searchKeywords?.join(', '),
        }));
        if (pagesPayload.length === 0) {
          throw new Error('Could not read any pages from this PDF file.');
        }
        firstPreviewUrl = res.pages[0]?.imageUrl || '';
      } else if (isImage) {
        fileType = 'image';
        setExtractStatusText('Optimizing invoice image for AI extraction...');
        setUploadProgress({
          fileName: file.name,
          fileSizeLabel,
          percent: 40,
          stage: 'rendering',
          fileKind,
        });
        const dataUrl = await readImageFileAsDataUrl(file);
        pagesPayload = [{ pageNumber: 1, imageDataUrl: dataUrl }];
        firstPreviewUrl = dataUrl;
      } else {
        fileType = 'excel';
        setExtractStatusText('Parsing Excel/CSV rows...');
        setUploadProgress({
          fileName: file.name,
          fileSizeLabel,
          percent: 42,
          stage: 'rendering',
          fileKind,
        });
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array' });
        const sheetChunks: string[] = [];
        workbook.SheetNames.forEach((sheetName) => {
          const sheet = workbook.Sheets[sheetName];
          const csv = XLSX.utils.sheet_to_csv(sheet);
          if (csv.replace(/[,\s\r\n]/g, '').length > 0) {
            sheetChunks.push(`Sheet: ${sheetName}\n${csv}`);
          }
        });
        excelRowsText = sheetChunks.join('\n\n').slice(0, 28000);
        if (!excelRowsText.trim()) {
          throw new Error('The uploaded Excel/CSV file contains no readable invoice rows.');
        }
      }

      setExtractStatusText('AI extracting supplier, line items, rates & GST...');
      setUploadProgress({
        fileName: file.name,
        fileSizeLabel,
        percent: 64,
        stage: 'extracting',
        fileKind,
      });

      aiProgressTimer = window.setInterval(() => {
        setUploadProgress((prev) => {
          if (!prev || prev.stage !== 'extracting' || prev.percent >= 89) return prev;
          return { ...prev, percent: prev.percent + 3 };
        });
      }, 450);

      const response = await fetch('/api/invoices/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pages: pagesPayload,
          excelRowsText,
          fileName: file.name,
          fileType,
          existingCategories: categories.map((c) => ({
            id: c.id,
            name: c.name,
            subcategories: c.subcategories.map((s) => ({ id: s.id, name: s.name })),
          })),
        }),
      });

      if (aiProgressTimer !== null) {
        window.clearInterval(aiProgressTimer);
        aiProgressTimer = null;
      }

      const rawResponseText = await response.text();
      let data: { extractedInvoice?: RawExtractedInvoiceInput; error?: string } = {};
      if (rawResponseText) {
        try {
          data = JSON.parse(rawResponseText) as {
            extractedInvoice?: RawExtractedInvoiceInput;
            error?: string;
          };
        } catch {
          data = {};
        }
      }

      if (!response.ok) {
        if (response.status === 413) {
          throw new Error(
            'The uploaded invoice file is too large for a single request. Please upload fewer pages or a compressed PDF/image.'
          );
        }
        throw new Error(
          data.error || `Invoice extraction failed (HTTP ${response.status}). Please try again.`
        );
      }

      setExtractStatusText('Matching extracted products & calculating landed costs...');
      setUploadProgress({
        fileName: file.name,
        fileSizeLabel,
        percent: 94,
        stage: 'matching',
        fileKind,
      });

      const ext = (data.extractedInvoice || {}) as RawExtractedInvoiceInput;
      const rawItems = Array.isArray(ext.items) ? ext.items : [];
      const hasHeaderMetadata = Boolean(
        (ext.supplierName || '').trim() || (ext.invoiceNumber || '').trim()
      );
      if (rawItems.length === 0 && !hasHeaderMetadata) {
        throw new Error(
          'No invoice line items or supplier details could be extracted from this file. Please upload a clearer bill or create a New Manual Invoice.'
        );
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const invDate =
        ext.invoiceDate && /^\d{4}-\d{2}-\d{2}$/.test(ext.invoiceDate)
          ? ext.invoiceDate
          : todayIso;

      const {
        lines: builtLines,
        otherExpensesByCategory: extractedOtherExpenses,
        dynamicFields: extractedDynamicFields,
      } = buildNormalizedExtractedInvoiceData({
        extracted: ext,
        products,
        categories,
        invDate,
      });

      const finalLines: PurchaseInvoiceLineItem[] =
        builtLines.length > 0
          ? builtLines
          : [
              {
                lineId: `line-${Date.now()}-1`,
                include: true,
                productName: '',
                productCode: '',
                size: '',
                color: '',
                variety: '',
                categoryId: categories[0]?.id || '',
                subcategoryId: categories[0]?.subcategories[0]?.id || '',
                unit: 'pcs',
                quantity: 1,
                unitPrice: 0,
                discountPercent: 0,
                gstPercent: 12,
                isGstRecoverable: true,
                taxableLineTotal: 0,
                gstLineAmount: 0,
                lineTotal: 0,
                allocatedExpensePerUnit: 0,
                landedCostPerUnit: 0,
                retailPrice: 0,
                wholesalePrice: 0,
                sellingTaxInclusive: true,
                showroomQty: 1,
                warehouseQty: 0,
                batchNumber: `B-${invDate.replace(/-/g, '').slice(2)}-1`,
                matchStatus: 'new',
                uncertainFields: ['productName', 'unitPrice'],
                confidenceNote: 'Supplier metadata extracted, but no line items were detected automatically. Enter line details manually.',
              },
            ];

      const newDraft = recalculateInvoiceTotals({
        id: `PINV-${Date.now()}`,
        invoiceNumber:
          (ext.invoiceNumber || '').trim() ||
          `INV-${new Date().getFullYear()}-${String(invoices.length + 49).padStart(3, '0')}`,
        invoiceDate: invDate,
        supplierName: (ext.supplierName || '').trim() || 'Supplier',
        supplierGstin: (ext.supplierGstin || '').trim(),
        supplierCity: (ext.supplierCity || '').trim(),
        supplierPhone: (ext.supplierPhone || '').trim(),
        sourceFileName: file.name,
        sourceFileType: fileType,
        sourcePreviewDataUrl: firstPreviewUrl || undefined,
        status: 'Draft Review',
        paymentStatus: 'Pending',
        transportExpense: Math.max(0, Number(ext.transportExpense) || 0),
        loadingOtherExpense: Math.max(0, Number(ext.loadingOtherExpense) || 0),
        otherExpensesByCategory:
          extractedOtherExpenses.length > 0 ? extractedOtherExpenses : undefined,
        dynamicFields:
          extractedDynamicFields.length > 0 ? extractedDynamicFields : undefined,
        expensePercent: Math.max(0, Number(ext.expensePercent) || 0),
        expenseInputMode:
          (Number(ext.expensePercent) || 0) > 0 &&
          (Number(ext.transportExpense) || 0) === 0 &&
          (Number(ext.loadingOtherExpense) || 0) === 0 &&
          extractedOtherExpenses.length === 0
            ? 'percent'
            : 'amount',
        expenseAllocationMethod: 'by_value',
        isGstRecoverableDefault: true,
        subtotalTaxable: 0,
        totalDiscount: 0,
        totalGst: 0,
        totalAdditionalExpenses: 0,
        grandInvoiceTotal: 0,
        totalLandedInventoryCost: 0,
        items: finalLines,
        notes: ext.notes || `Extracted from ${file.name}`,
        createdAt: new Date().toISOString(),
      });

      await saveUploadedInvoiceDoc({
        invoiceId: newDraft.id,
        fileName: file.name,
        fileType,
        fileSizeLabel,
        uploadedAt: newDraft.createdAt,
        pages: pagesPayload,
        excelRowsText: excelRowsText || undefined,
      });

      persistInvoices((prev) => [newDraft, ...prev]);
      setSelectedInvoiceId(newDraft.id);
      setActivePurchaseInvoiceId(newDraft.id);
      if (builtLines.length === 0) {
        setExtractError(
          'Supplier details were extracted, but no line items were detected in the file. A starter row has been added below for manual entry.'
        );
      }
      setUploadProgress({
        fileName: file.name,
        fileSizeLabel,
        percent: 100,
        stage: 'done',
        fileKind,
      });
    } catch (err) {
      setExtractError(
        err instanceof Error ? err.message : 'Failed to extract invoice.'
      );
      setUploadProgress((prev) =>
        prev
          ? { ...prev, percent: 100, stage: 'error' }
          : {
              fileName: file.name,
              fileSizeLabel,
              percent: 100,
              stage: 'error',
              fileKind,
            }
      );
    } finally {
      if (aiProgressTimer !== null) {
        window.clearInterval(aiProgressTimer);
      }
      setIsExtracting(false);
      setExtractStatusText('');
    }
  };

  const handleCreateBlankManualInvoice = () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const defaultCat = categories[0];
    const blank = recalculateInvoiceTotals({
      id: `PINV-${Date.now()}`,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(invoices.length + 50).padStart(3, '0')}`,
      invoiceDate: todayIso,
      supplierName: suppliers[0]?.name || 'Supplier',
      sourceFileType: 'manual',
      status: 'Draft Review',
      paymentStatus: 'Pending',
      transportExpense: 0,
      loadingOtherExpense: 0,
      expenseAllocationMethod: 'by_value',
      isGstRecoverableDefault: true,
      subtotalTaxable: 0,
      totalDiscount: 0,
      totalGst: 0,
      totalAdditionalExpenses: 0,
      grandInvoiceTotal: 0,
      totalLandedInventoryCost: 0,
      createdAt: new Date().toISOString(),
      items: [
        {
          lineId: `line-${Date.now()}-1`,
          include: true,
          productName: '',
          productCode: '',
          size: '',
          color: '',
          variety: '',
          categoryId: defaultCat?.id || '',
          subcategoryId: defaultCat?.subcategories[0]?.id || '',
          unit: 'pcs',
          quantity: 10,
          unitPrice: 0,
          discountPercent: 0,
          gstPercent: 12,
          isGstRecoverable: true,
          taxableLineTotal: 0,
          gstLineAmount: 0,
          lineTotal: 0,
          allocatedExpensePerUnit: 0,
          landedCostPerUnit: 0,
          retailPrice: 0,
          wholesalePrice: 0,
          sellingTaxInclusive: true,
          showroomQty: 4,
          warehouseQty: 6,
          batchNumber: `B-${todayIso.replace(/-/g, '').slice(2)}-1`,
          matchStatus: 'new',
          uncertainFields: [],
        },
      ],
    });
    persistInvoices([blank, ...invoices]);
    setSelectedInvoiceId(blank.id);
    setConfirmBanner(null);
  };

  const handleLoadSampleInvoice = () => {
    const sample = createSampleDraftInvoice();
    persistInvoices([sample, ...invoices]);
    setSelectedInvoiceId(sample.id);
    setConfirmBanner(null);
  };

  const handleAddLineRow = () => {
    if (!activeInvoice || activeInvoice.status === 'Confirmed') return;
    const defaultCat = categories[0];
    const nextIdx = activeInvoice.items.length + 1;
    updateActiveInvoice((inv) => ({
      ...inv,
      items: [
        ...inv.items,
        {
          lineId: `line-${Date.now()}-${nextIdx}`,
          include: true,
          productName: '',
          productCode: '',
          size: '',
          color: '',
          variety: '',
          categoryId: defaultCat?.id || '',
          subcategoryId: defaultCat?.subcategories[0]?.id || '',
          unit: 'pcs',
          quantity: 1,
          unitPrice: 0,
          discountPercent: 0,
          gstPercent: 12,
          isGstRecoverable: inv.isGstRecoverableDefault,
          taxableLineTotal: 0,
          gstLineAmount: 0,
          lineTotal: 0,
          allocatedExpensePerUnit: 0,
          landedCostPerUnit: 0,
          retailPrice: 0,
          wholesalePrice: 0,
          sellingTaxInclusive: true,
          showroomQty: 1,
          warehouseQty: 0,
          batchNumber: `B-${inv.invoiceDate.replace(/-/g, '').slice(2)}-${nextIdx}`,
          matchStatus: 'new',
          uncertainFields: [],
        },
      ],
    }));
  };

  const doesLineMatchBulkScope = (it: PurchaseInvoiceLineItem): boolean => {
    if (!it.include) return false;
    if (bulkMarkupScope === 'new') return it.matchStatus === 'new';
    if (bulkMarkupScope === 'matched') return it.matchStatus === 'matched';
    if (bulkMarkupScope === 'selected') {
      return combineSelectedLineIds.includes(it.lineId);
    }
    if (bulkMarkupScope.startsWith('cat:')) {
      return it.categoryId === bulkMarkupScope.slice(4);
    }
    return true;
  };

  const resolveDynamicRatesForLine = (
    it: PurchaseInvoiceLineItem
  ): {
    retail: number;
    wholesale: number;
    retailRuleStr: string;
    wholesaleRuleStr: string;
    retailDetails: ReturnType<typeof computeDynamicSellingDetails>;
    wholesaleDetails: ReturnType<typeof computeDynamicSellingDetails>;
    hasProductOverride: boolean;
    hasCategoryOverride: boolean;
    outputGstPct: number;
  } => {
    const baseCost = getLineMarkupBaseCost(it, bulkMarkupBasis);
    const prodOverride = productMarkupRules[it.lineId];
    const catOverride = categoryMarkupRules.find(
      (r) => r.categoryId === it.categoryId
    );
    const retailRuleStr =
      prodOverride?.retailVal ?? catOverride?.retailVal ?? bulkRetailMarkupPct;
    const wholesaleRuleStr =
      prodOverride?.wholesaleVal ??
      catOverride?.wholesaleVal ??
      bulkWholesaleMarkupPct;
    const hasProductOverride = Boolean(
      prodOverride &&
        (prodOverride.retailVal !== undefined ||
          prodOverride.wholesaleVal !== undefined)
    );
    const hasCategoryOverride = Boolean(catOverride);
    const outputGstPct =
      preserveMarginAfterGst &&
      it.sellingTaxInclusive &&
      bulkMarkupBasis !== 'incl_gst_rate'
        ? Math.max(0, Number(it.gstPercent) || 0)
        : 0;

    if (baseCost <= 0) {
      const zeroDetails = { exTax: 0, gstAmount: 0, rawTotal: 0, finalRate: 0 };
      return {
        retail: it.retailPrice,
        wholesale: it.wholesalePrice,
        retailRuleStr,
        wholesaleRuleStr,
        retailDetails: zeroDetails,
        wholesaleDetails: zeroDetails,
        hasProductOverride,
        hasCategoryOverride,
        outputGstPct,
      };
    }

    const rVal = parseFloat(retailRuleStr);
    const wVal = parseFloat(wholesaleRuleStr);

    const retailDetails =
      applyRetailTarget && Number.isFinite(rVal)
        ? computeDynamicSellingDetails(
            baseCost,
            rVal,
            bulkMarkupMode,
            bulkMarkupRounding,
            outputGstPct
          )
        : {
            exTax: it.retailPrice,
            gstAmount: 0,
            rawTotal: it.retailPrice,
            finalRate: it.retailPrice,
          };

    const wholesaleDetails =
      applyWholesaleTarget && Number.isFinite(wVal)
        ? computeDynamicSellingDetails(
            baseCost,
            wVal,
            bulkMarkupMode,
            bulkMarkupRounding,
            outputGstPct
          )
        : {
            exTax: it.wholesalePrice,
            gstAmount: 0,
            rawTotal: it.wholesalePrice,
            finalRate: it.wholesalePrice,
          };

    return {
      retail: retailDetails.finalRate,
      wholesale: wholesaleDetails.finalRate,
      retailRuleStr,
      wholesaleRuleStr,
      retailDetails,
      wholesaleDetails,
      hasProductOverride,
      hasCategoryOverride,
      outputGstPct,
    };
  };

  const bulkMarkupPreview = useMemo(() => {
    if (!activeInvoice) {
      return {
        matchedCount: 0,
        blankCount: 0,
        totalQty: 0,
        avgMarginPct: 0,
        wholesaleAvgMarginPct: 0,
        estRetailTotal: 0,
        estRetailExTaxTotal: 0,
        estRetailGstTotal: 0,
        estRetailProfitTotal: 0,
        estRetailMarkupPct: 0,
        estWholesaleTotal: 0,
        estWholesaleExTaxTotal: 0,
        estWholesaleProfitTotal: 0,
        totalLandedCost: 0,
        totalBasisCost: 0,
        perItemCalcs: [] as Array<{
          lineId: string;
          productName: string;
          productCode: string;
          qty: number;
          gstPercent: number;
          sellingTaxInclusive: boolean;
          outputGstPctApplied: number;
          basisCost: number;
          landedCost: number;
          retailRuleStr: string;
          wholesaleRuleStr: string;
          retailExTax: number;
          retailGstAdded: number;
          estRetail: number;
          wholesaleExTax: number;
          wholesaleGstAdded: number;
          estWholesale: number;
          retailProfitUnit: number;
          retailMarginPct: number;
          retailMarkupPct: number;
          wholesaleProfitUnit: number;
          wholesaleMarginPct: number;
          wholesaleMarkupPct: number;
          currentRetail: number;
          currentWholesale: number;
          currentRetailMarginPct: number;
          currentWholesaleMarginPct: number;
          hasProductOverride: boolean;
          hasCategoryOverride: boolean;
        }>,
      };
    }
    const matching = activeInvoice.items.filter(
      (it) =>
        doesLineMatchBulkScope(it) &&
        getLineMarkupBaseCost(it, bulkMarkupBasis) > 0
    );
    const blankCount = matching.filter(
      (it) =>
        (applyRetailTarget && it.retailPrice <= 0) ||
        (applyWholesaleTarget && it.wholesalePrice <= 0)
    ).length;

    let totalQty = 0;
    let totalCost = 0;
    let totalBasisCost = 0;
    let totalRetailRevenue = 0;
    let totalRetailExTax = 0;
    let totalRetailProfit = 0;
    let totalWholesaleRevenue = 0;
    let totalWholesaleExTax = 0;
    let totalWholesaleProfit = 0;

    const perItemCalcs = matching.map((it) => {
      const qty = Math.max(0, Number(it.quantity) || 0);
      const basisCost = getLineMarkupBaseCost(it, bulkMarkupBasis);
      const rates = resolveDynamicRatesForLine(it);
      const rM = computeSellingMargin(
        it.landedCostPerUnit,
        rates.retail,
        it.gstPercent,
        it.sellingTaxInclusive
      );
      const wM = computeSellingMargin(
        it.landedCostPerUnit,
        rates.wholesale,
        it.gstPercent,
        it.sellingTaxInclusive
      );
      const curRM = computeSellingMargin(
        it.landedCostPerUnit,
        it.retailPrice,
        it.gstPercent,
        it.sellingTaxInclusive
      );
      const curWM = computeSellingMargin(
        it.landedCostPerUnit,
        it.wholesalePrice,
        it.gstPercent,
        it.sellingTaxInclusive
      );

      totalQty += qty;
      totalCost += (it.landedCostPerUnit || 0) * qty;
      totalBasisCost += basisCost * qty;
      totalRetailRevenue += (rates.retail || 0) * qty;
      totalRetailExTax += rM.exTaxSellingPrice * qty;
      totalRetailProfit += rM.profitPerUnit * qty;
      totalWholesaleRevenue += (rates.wholesale || 0) * qty;
      totalWholesaleExTax += wM.exTaxSellingPrice * qty;
      totalWholesaleProfit += wM.profitPerUnit * qty;

      return {
        lineId: it.lineId,
        productName: it.productName || 'Untitled Item',
        productCode: it.productCode || '',
        qty,
        gstPercent: it.gstPercent || 0,
        sellingTaxInclusive: it.sellingTaxInclusive,
        outputGstPctApplied: rates.outputGstPct,
        basisCost: roundCurrency(basisCost),
        landedCost: roundCurrency(it.landedCostPerUnit),
        retailRuleStr: rates.retailRuleStr,
        wholesaleRuleStr: rates.wholesaleRuleStr,
        retailExTax: rates.retailDetails.exTax,
        retailGstAdded: rates.retailDetails.gstAmount,
        estRetail: rates.retail,
        wholesaleExTax: rates.wholesaleDetails.exTax,
        wholesaleGstAdded: rates.wholesaleDetails.gstAmount,
        estWholesale: rates.wholesale,
        retailProfitUnit: rM.profitPerUnit,
        retailMarginPct: rM.marginOnSellingPct,
        retailMarkupPct: rM.markupOnCostPct,
        wholesaleProfitUnit: wM.profitPerUnit,
        wholesaleMarginPct: wM.marginOnSellingPct,
        wholesaleMarkupPct: wM.markupOnCostPct,
        currentRetail: it.retailPrice,
        currentWholesale: it.wholesalePrice,
        currentRetailMarginPct: curRM.marginOnSellingPct,
        currentWholesaleMarginPct: curWM.marginOnSellingPct,
        hasProductOverride: rates.hasProductOverride,
        hasCategoryOverride: rates.hasCategoryOverride,
      };
    });

    const avgMarginPct =
      totalRetailExTax > 0
        ? roundCurrency((totalRetailProfit / totalRetailExTax) * 100)
        : 0;
    const wholesaleAvgMarginPct =
      totalWholesaleExTax > 0
        ? roundCurrency((totalWholesaleProfit / totalWholesaleExTax) * 100)
        : 0;
    const estRetailMarkupPct =
      totalCost > 0 ? roundCurrency((totalRetailProfit / totalCost) * 100) : 0;

    return {
      matchedCount: matching.length,
      blankCount,
      totalQty,
      avgMarginPct,
      wholesaleAvgMarginPct,
      estRetailTotal: roundCurrency(totalRetailRevenue),
      estRetailExTaxTotal: roundCurrency(totalRetailExTax),
      estRetailGstTotal: roundCurrency(totalRetailRevenue - totalRetailExTax),
      estRetailProfitTotal: roundCurrency(totalRetailProfit),
      estRetailMarkupPct,
      estWholesaleTotal: roundCurrency(totalWholesaleRevenue),
      estWholesaleExTaxTotal: roundCurrency(totalWholesaleExTax),
      estWholesaleProfitTotal: roundCurrency(totalWholesaleProfit),
      totalLandedCost: roundCurrency(totalCost),
      totalBasisCost: roundCurrency(totalBasisCost),
      perItemCalcs,
    };
  }, [
    activeInvoice,
    bulkMarkupScope,
    bulkMarkupBasis,
    bulkMarkupMode,
    bulkMarkupRounding,
    bulkRetailMarkupPct,
    bulkWholesaleMarkupPct,
    applyRetailTarget,
    applyWholesaleTarget,
    categoryMarkupRules,
    productMarkupRules,
    preserveMarginAfterGst,
    combineSelectedLineIds,
  ]);

  const showPricingNotice = (msg: string, durationMs = 3200) => {
    if (bulkNoticeTimerRef.current !== null) {
      window.clearTimeout(bulkNoticeTimerRef.current);
      bulkNoticeTimerRef.current = null;
    }
    setBulkAppliedNotice(msg);
    bulkNoticeTimerRef.current = window.setTimeout(() => {
      setBulkAppliedNotice(null);
      setPriceUndoSnapshot(null);
      bulkNoticeTimerRef.current = null;
    }, durationMs);
  };

  const landedProfitCalcData = useMemo(() => {
    const items = activeInvoice?.items.filter((it) => it.include) || [];
    const isAllProducts =
      profitCalcLineId === '__all__' ||
      (profitCalcLineId === '' && items.length > 0);
    const selectedItem = isAllProducts
      ? null
      : items.find((it) => it.lineId === profitCalcLineId) || items[0] || null;

    const totalQty = items.reduce((s, it) => s + Math.max(0, Number(it.quantity) || 0), 0);
    const totalPurchaseSum = items.reduce(
      (s, it) =>
        s +
        (it.quantity > 0
          ? it.taxableLineTotal
          : it.unitPrice * (1 - (it.discountPercent || 0) / 100)),
      0
    );
    const totalLandedSum = items.reduce(
      (s, it) => s + (Number(it.landedCostPerUnit) || 0) * Math.max(0, Number(it.quantity) || 0),
      0
    );

    const itemPurchaseCost = isAllProducts
      ? totalQty > 0
        ? roundCurrency(totalPurchaseSum / totalQty)
        : 0
      : selectedItem
      ? roundCurrency(
          selectedItem.quantity > 0
            ? selectedItem.taxableLineTotal / selectedItem.quantity
            : selectedItem.unitPrice * (1 - (selectedItem.discountPercent || 0) / 100)
        )
      : 0;
    const itemLandedCost = isAllProducts
      ? totalQty > 0
        ? roundCurrency(totalLandedSum / totalQty)
        : 0
      : selectedItem
      ? roundCurrency(selectedItem.landedCostPerUnit)
      : 0;

    const customLandedNum = parseFloat(profitCalcCustomLanded);
    const hasCustomLanded =
      profitCalcCustomLanded.trim() !== '' &&
      Number.isFinite(customLandedNum) &&
      customLandedNum >= 0;
    const landedCost = hasCustomLanded ? roundCurrency(customLandedNum) : itemLandedCost;

    const qty = isAllProducts
      ? totalQty
      : selectedItem
      ? Math.max(0, Number(selectedItem.quantity) || 0)
      : 1;

    const gstPercent = isAllProducts
      ? items.length > 0
        ? roundCurrency(
            items.reduce(
              (s, it) => s + (Number(it.gstPercent) || 0) * Math.max(1, Number(it.quantity) || 0),
              0
            ) /
              Math.max(
                1,
                items.reduce((s, it) => s + Math.max(1, Number(it.quantity) || 0), 0)
              )
          )
        : 12
      : selectedItem
      ? Math.max(0, Number(selectedItem.gstPercent) || 0)
      : 12;

    const inclCount = items.filter((it) => it.sellingTaxInclusive).length;
    const exclCount = items.length - inclCount;
    const hasMixedTaxMode = inclCount > 0 && exclCount > 0;
    const taxInclusive = isAllProducts
      ? items.length === 0 || inclCount >= exclCount
      : selectedItem
      ? selectedItem.sellingTaxInclusive
      : true;
    const outputGstPct = preserveMarginAfterGst && taxInclusive ? gstPercent : 0;
    const activePctMode: BulkMarkupMode =
      bulkMarkupMode === 'margin_pct' ? 'margin_pct' : 'markup_pct';

    const resolvedDefaults = selectedItem ? resolveDynamicRatesForLine(selectedItem) : null;
    const firstWithRetail = items.find((it) => it.retailPrice > 0)?.retailPrice || 0;
    const firstWithWholesale = items.find((it) => it.wholesalePrice > 0)?.wholesalePrice || 0;

    const defaultRetailRate = isAllProducts
      ? firstWithRetail > 0
        ? firstWithRetail
        : itemLandedCost > 0
        ? computeDynamicSellingDetails(
            itemLandedCost,
            parseFloat(bulkRetailMarkupPct) || 0,
            activePctMode,
            bulkMarkupRounding,
            outputGstPct
          ).finalRate
        : 0
      : selectedItem
      ? selectedItem.retailPrice > 0
        ? selectedItem.retailPrice
        : resolvedDefaults?.retail || 0
      : 0;

    const defaultWholesaleRate = isAllProducts
      ? firstWithWholesale > 0
        ? firstWithWholesale
        : itemLandedCost > 0
        ? computeDynamicSellingDetails(
            itemLandedCost,
            parseFloat(bulkWholesaleMarkupPct) || 0,
            activePctMode,
            bulkMarkupRounding,
            outputGstPct
          ).finalRate
        : 0
      : selectedItem
      ? selectedItem.wholesalePrice > 0
        ? selectedItem.wholesalePrice
        : resolvedDefaults?.wholesale || 0
      : 0;

    const savedRetailPct =
      !isAllProducts && selectedItem && selectedItem.retailPrice > 0
        ? (() => {
            const m = computeSellingMargin(
              landedCost,
              selectedItem.retailPrice,
              gstPercent,
              taxInclusive
            );
            return activePctMode === 'margin_pct' ? m.marginOnSellingPct : m.markupOnCostPct;
          })()
        : null;
    const savedWholesalePct =
      !isAllProducts && selectedItem && selectedItem.wholesalePrice > 0
        ? (() => {
            const m = computeSellingMargin(
              landedCost,
              selectedItem.wholesalePrice,
              gstPercent,
              taxInclusive
            );
            return activePctMode === 'margin_pct' ? m.marginOnSellingPct : m.markupOnCostPct;
          })()
        : null;

    let retailRate = defaultRetailRate;
    let wholesaleRate = defaultWholesaleRate;

    const rPctStr =
      profitCalcRetailInput.trim() !== ''
        ? profitCalcRetailInput
        : savedRetailPct !== null
        ? String(savedRetailPct)
        : resolvedDefaults?.retailRuleStr ?? bulkRetailMarkupPct;
    const wPctStr =
      profitCalcWholesaleInput.trim() !== ''
        ? profitCalcWholesaleInput
        : savedWholesalePct !== null
        ? String(savedWholesalePct)
        : resolvedDefaults?.wholesaleRuleStr ?? bulkWholesaleMarkupPct;

    if (profitCalcInputMode === 'by_pct') {
      const rPct = parseFloat(rPctStr);
      const wPct = parseFloat(wPctStr);
      if (
        !isAllProducts &&
        selectedItem &&
        profitCalcRetailInput.trim() === '' &&
        !hasCustomLanded &&
        selectedItem.retailPrice > 0
      ) {
        retailRate = selectedItem.retailPrice;
      } else {
        retailRate =
          landedCost > 0 && Number.isFinite(rPct)
            ? computeDynamicSellingDetails(
                landedCost,
                rPct,
                activePctMode,
                bulkMarkupRounding,
                outputGstPct
              ).finalRate
            : 0;
      }
      if (
        !isAllProducts &&
        selectedItem &&
        profitCalcWholesaleInput.trim() === '' &&
        !hasCustomLanded &&
        selectedItem.wholesalePrice > 0
      ) {
        wholesaleRate = selectedItem.wholesalePrice;
      } else {
        wholesaleRate =
          landedCost > 0 && Number.isFinite(wPct)
            ? computeDynamicSellingDetails(
                landedCost,
                wPct,
                activePctMode,
                bulkMarkupRounding,
                outputGstPct
              ).finalRate
            : 0;
      }
    } else {
      const rRate = parseFloat(profitCalcRetailInput);
      const wRate = parseFloat(profitCalcWholesaleInput);
      if (profitCalcRetailInput.trim() !== '' && Number.isFinite(rRate)) {
        retailRate = Math.max(0, roundCurrency(rRate));
      } else if (hasCustomLanded && landedCost > 0) {
        const rPct = parseFloat(resolvedDefaults?.retailRuleStr ?? bulkRetailMarkupPct);
        if (Number.isFinite(rPct)) {
          retailRate = computeDynamicSellingDetails(
            landedCost,
            rPct,
            activePctMode,
            bulkMarkupRounding,
            outputGstPct
          ).finalRate;
        }
      }
      if (profitCalcWholesaleInput.trim() !== '' && Number.isFinite(wRate)) {
        wholesaleRate = Math.max(0, roundCurrency(wRate));
      } else if (hasCustomLanded && landedCost > 0) {
        const wPct = parseFloat(resolvedDefaults?.wholesaleRuleStr ?? bulkWholesaleMarkupPct);
        if (Number.isFinite(wPct)) {
          wholesaleRate = computeDynamicSellingDetails(
            landedCost,
            wPct,
            activePctMode,
            bulkMarkupRounding,
            outputGstPct
          ).finalRate;
        }
      }
    }

    let retailMetrics = computeSellingMargin(
      landedCost,
      retailRate,
      gstPercent,
      taxInclusive
    );
    let wholesaleMetrics = computeSellingMargin(
      landedCost,
      wholesaleRate,
      gstPercent,
      taxInclusive
    );
    let retailBatchProfit = roundCurrency(retailMetrics.profitPerUnit * qty);
    let wholesaleBatchProfit = roundCurrency(wholesaleMetrics.profitPerUnit * qty);
    let retailOnPurchaseProfit =
      itemPurchaseCost > 0
        ? roundCurrency(retailMetrics.exTaxSellingPrice - itemPurchaseCost)
        : 0;
    let retailOnPurchasePct =
      itemPurchaseCost > 0
        ? roundCurrency((retailOnPurchaseProfit / itemPurchaseCost) * 100)
        : 0;
    let wholesaleOnPurchaseProfit =
      itemPurchaseCost > 0
        ? roundCurrency(wholesaleMetrics.exTaxSellingPrice - itemPurchaseCost)
        : 0;
    let wholesaleOnPurchasePct =
      itemPurchaseCost > 0
        ? roundCurrency((wholesaleOnPurchaseProfit / itemPurchaseCost) * 100)
        : 0;

    const perItemPctRates: Record<string, { retail: number; wholesale: number }> = {};
    let retailLossItemCount = !isAllProducts && retailRate > 0 && retailMetrics.profitPerUnit < 0 ? 1 : 0;
    let wholesaleLossItemCount =
      !isAllProducts && wholesaleRate > 0 && wholesaleMetrics.profitPerUnit < 0 ? 1 : 0;
    let invertedRateItemCount =
      !isAllProducts && retailRate > 0 && wholesaleRate > 0 && wholesaleRate >= retailRate ? 1 : 0;
    let minRetailRate = retailRate;
    let maxRetailRate = retailRate;
    let minWholesaleRate = wholesaleRate;
    let maxWholesaleRate = wholesaleRate;
    let minRetailProfitUnit = retailMetrics.profitPerUnit;
    let minWholesaleProfitUnit = wholesaleMetrics.profitPerUnit;

    if (isAllProducts && items.length > 0) {
      let sumRetailRevenue = 0;
      let sumRetailExTax = 0;
      let sumRetailTax = 0;
      let sumRetailProfit = 0;
      let sumWholesaleRevenue = 0;
      let sumWholesaleExTax = 0;
      let sumWholesaleTax = 0;
      let sumWholesaleProfit = 0;
      const effectiveLandedSum = hasCustomLanded ? landedCost * totalQty : totalLandedSum;

      const rPctAll = parseFloat(rPctStr);
      const wPctAll = parseFloat(wPctStr);
      const rPctValid = Number.isFinite(rPctAll);
      const wPctValid = Number.isFinite(wPctAll);

      retailLossItemCount = 0;
      wholesaleLossItemCount = 0;
      invertedRateItemCount = 0;
      let firstRangeSet = false;
      let firstProfitSet = false;

      items.forEach((it) => {
        const iQty = Math.max(0, Number(it.quantity) || 0);
        const iCost = hasCustomLanded ? landedCost : Number(it.landedCostPerUnit) || 0;
        const iOutGst =
          preserveMarginAfterGst && it.sellingTaxInclusive
            ? Math.max(0, Number(it.gstPercent) || 0)
            : 0;

        const iRetail =
          profitCalcInputMode === 'by_pct'
            ? iCost > 0 && rPctValid
              ? computeDynamicSellingDetails(
                  iCost,
                  rPctAll,
                  activePctMode,
                  bulkMarkupRounding,
                  iOutGst
                ).finalRate
              : 0
            : retailRate;

        const iWholesale =
          profitCalcInputMode === 'by_pct'
            ? iCost > 0 && wPctValid
              ? computeDynamicSellingDetails(
                  iCost,
                  wPctAll,
                  activePctMode,
                  bulkMarkupRounding,
                  iOutGst
                ).finalRate
              : 0
            : wholesaleRate;

        perItemPctRates[it.lineId] = { retail: iRetail, wholesale: iWholesale };

        if (!firstRangeSet) {
          minRetailRate = iRetail;
          maxRetailRate = iRetail;
          minWholesaleRate = iWholesale;
          maxWholesaleRate = iWholesale;
          firstRangeSet = true;
        } else {
          minRetailRate = Math.min(minRetailRate, iRetail);
          maxRetailRate = Math.max(maxRetailRate, iRetail);
          minWholesaleRate = Math.min(minWholesaleRate, iWholesale);
          maxWholesaleRate = Math.max(maxWholesaleRate, iWholesale);
        }

        const rM = computeSellingMargin(iCost, iRetail, it.gstPercent, it.sellingTaxInclusive);
        const wM = computeSellingMargin(iCost, iWholesale, it.gstPercent, it.sellingTaxInclusive);

        if (iRetail > 0 && rM.profitPerUnit < 0) retailLossItemCount += 1;
        if (iWholesale > 0 && wM.profitPerUnit < 0) wholesaleLossItemCount += 1;
        if (iRetail > 0 && iWholesale > 0 && iWholesale >= iRetail) invertedRateItemCount += 1;

        if (!firstProfitSet) {
          minRetailProfitUnit = rM.profitPerUnit;
          minWholesaleProfitUnit = wM.profitPerUnit;
          firstProfitSet = true;
        } else {
          minRetailProfitUnit = Math.min(minRetailProfitUnit, rM.profitPerUnit);
          minWholesaleProfitUnit = Math.min(minWholesaleProfitUnit, wM.profitPerUnit);
        }

        sumRetailRevenue += iRetail * iQty;
        sumRetailExTax += rM.exTaxSellingPrice * iQty;
        sumRetailTax += rM.taxComponent * iQty;
        sumRetailProfit += rM.profitPerUnit * iQty;
        sumWholesaleRevenue += iWholesale * iQty;
        sumWholesaleExTax += wM.exTaxSellingPrice * iQty;
        sumWholesaleTax += wM.taxComponent * iQty;
        sumWholesaleProfit += wM.profitPerUnit * iQty;
      });

      if (totalQty > 0) {
        if (profitCalcInputMode === 'by_pct') {
          retailRate = roundCurrency(sumRetailRevenue / totalQty);
          wholesaleRate = roundCurrency(sumWholesaleRevenue / totalQty);
        }

        retailBatchProfit = roundCurrency(sumRetailProfit);
        wholesaleBatchProfit = roundCurrency(sumWholesaleProfit);

        retailMetrics = {
          exTaxSellingPrice: roundCurrency(sumRetailExTax / totalQty),
          taxComponent: roundCurrency(sumRetailTax / totalQty),
          profitPerUnit: roundCurrency(sumRetailProfit / totalQty),
          marginOnSellingPct:
            sumRetailExTax > 0 ? roundCurrency((sumRetailProfit / sumRetailExTax) * 100) : 0,
          markupOnCostPct:
            effectiveLandedSum > 0
              ? roundCurrency((sumRetailProfit / effectiveLandedSum) * 100)
              : 0,
        };
        wholesaleMetrics = {
          exTaxSellingPrice: roundCurrency(sumWholesaleExTax / totalQty),
          taxComponent: roundCurrency(sumWholesaleTax / totalQty),
          profitPerUnit: roundCurrency(sumWholesaleProfit / totalQty),
          marginOnSellingPct:
            sumWholesaleExTax > 0
              ? roundCurrency((sumWholesaleProfit / sumWholesaleExTax) * 100)
              : 0,
          markupOnCostPct:
            effectiveLandedSum > 0
              ? roundCurrency((sumWholesaleProfit / effectiveLandedSum) * 100)
              : 0,
        };

        const totalRetailVsPurch = sumRetailExTax - totalPurchaseSum;
        const totalWholesaleVsPurch = sumWholesaleExTax - totalPurchaseSum;
        retailOnPurchaseProfit =
          totalPurchaseSum > 0 ? roundCurrency(totalRetailVsPurch / totalQty) : 0;
        retailOnPurchasePct =
          totalPurchaseSum > 0
            ? roundCurrency((totalRetailVsPurch / totalPurchaseSum) * 100)
            : 0;
        wholesaleOnPurchaseProfit =
          totalPurchaseSum > 0 ? roundCurrency(totalWholesaleVsPurch / totalQty) : 0;
        wholesaleOnPurchasePct =
          totalPurchaseSum > 0
            ? roundCurrency((totalWholesaleVsPurch / totalPurchaseSum) * 100)
            : 0;
      }
    }

    const effectiveRetailInputValue =
      profitCalcRetailInput !== ''
        ? profitCalcRetailInput
        : profitCalcInputMode === 'by_pct'
        ? rPctStr
        : defaultRetailRate > 0
        ? String(defaultRetailRate)
        : '';

    const effectiveWholesaleInputValue =
      profitCalcWholesaleInput !== ''
        ? profitCalcWholesaleInput
        : profitCalcInputMode === 'by_pct'
        ? wPctStr
        : defaultWholesaleRate > 0
        ? String(defaultWholesaleRate)
        : '';

    return {
      items,
      isAllProducts,
      selectedItem,
      itemPurchaseCost,
      itemLandedCost,
      hasCustomLanded,
      landedCost,
      qty,
      gstPercent,
      inclCount,
      exclCount,
      hasMixedTaxMode,
      taxInclusive,
      activePctMode,
      rPctStr,
      wPctStr,
      retailRate,
      wholesaleRate,
      minRetailRate,
      maxRetailRate,
      minWholesaleRate,
      maxWholesaleRate,
      perItemPctRates,
      retailLossItemCount,
      wholesaleLossItemCount,
      invertedRateItemCount,
      minRetailProfitUnit,
      minWholesaleProfitUnit,
      retailMetrics,
      wholesaleMetrics,
      retailOnPurchaseProfit,
      retailOnPurchasePct,
      wholesaleOnPurchaseProfit,
      wholesaleOnPurchasePct,
      retailBatchProfit,
      wholesaleBatchProfit,
      effectiveRetailInputValue,
      effectiveWholesaleInputValue,
    };
  }, [
    activeInvoice,
    profitCalcLineId,
    profitCalcCustomLanded,
    profitCalcInputMode,
    profitCalcRetailInput,
    profitCalcWholesaleInput,
    preserveMarginAfterGst,
    bulkMarkupMode,
    bulkMarkupRounding,
    bulkRetailMarkupPct,
    bulkWholesaleMarkupPct,
    categoryMarkupRules,
    productMarkupRules,
  ]);

  const syncInvoicePriceChangesToMasterAndHistory = (
    prevInvoice: PurchaseInvoice,
    updatedInv: PurchaseInvoice,
    notePrefix: string
  ) => {
    const changedByProductId = new Map<string, PurchaseInvoiceLineItem[]>();
    const historyEntries: SellingPriceHistoryEntry[] = [];
    const now = new Date().toISOString();

    updatedInv.items.forEach((nextLine) => {
      const prevLine = prevInvoice.items.find((x) => x.lineId === nextLine.lineId);
      if (
        prevLine &&
        nextLine.matchedProductId &&
        (prevLine.retailPrice !== nextLine.retailPrice ||
          prevLine.wholesalePrice !== nextLine.wholesalePrice ||
          prevLine.sellingTaxInclusive !== nextLine.sellingTaxInclusive ||
          prevLine.gstPercent !== nextLine.gstPercent)
      ) {
        const list = changedByProductId.get(nextLine.matchedProductId) || [];
        list.push(nextLine);
        changedByProductId.set(nextLine.matchedProductId, list);

        if (nextLine.retailPrice > 0 || nextLine.wholesalePrice > 0) {
          historyEntries.push({
            id: `SPH-SYNC-${Date.now()}-${nextLine.lineId}`,
            productId: nextLine.matchedProductId,
            variantLabel:
              [nextLine.size, nextLine.color].filter(Boolean).join(' · ') || 'Standard',
            effectiveDate: now.slice(0, 10),
            retailPrice: nextLine.retailPrice,
            wholesalePrice: nextLine.wholesalePrice,
            taxInclusive: nextLine.sellingTaxInclusive,
            gstPercent: nextLine.gstPercent,
            source: 'manual_edit',
            invoiceNumber: updatedInv.invoiceNumber,
            notes: `${notePrefix} on ${updatedInv.invoiceNumber}`,
            updatedAt: now,
          });
        }
      }
    });

    if (changedByProductId.size > 0) {
      const nextProducts = products.map((prod) => {
        const matchedLines = changedByProductId.get(prod.id);
        if (!matchedLines || matchedLines.length === 0) return prod;
        const latestLine = matchedLines[matchedLines.length - 1];

        const nextVariants = (prod.variants || []).map((v) => {
          const matchingLine = matchedLines.find((line) => {
            if (v.sourceLineIds?.includes(line.lineId)) return true;
            if (line.combinedVariants && line.combinedVariants.length > 0) {
              return line.combinedVariants.some(
                (cv) =>
                  (cv.size || line.size || 'Standard').trim().toLowerCase() ===
                    v.size.trim().toLowerCase() &&
                  (cv.color || 'Standard').trim().toLowerCase() ===
                    v.color.trim().toLowerCase()
              );
            }
            const nextColors = (line.color || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            const lineSize = (line.size || prod.size || 'Standard').trim();
            const lineColor = (
              nextColors[0] ||
              prod.availableColors[0] ||
              'Standard'
            ).trim();
            return (
              (v.size.trim().toLowerCase() === lineSize.toLowerCase() &&
                v.color.trim().toLowerCase() === lineColor.toLowerCase()) ||
              (prod.variants?.length === 1)
            );
          });

          if (!matchingLine) return v;
          const matchedCv = matchingLine.combinedVariants?.find(
            (cv) =>
              (cv.size || matchingLine.size || 'Standard').trim().toLowerCase() ===
                v.size.trim().toLowerCase() &&
              (cv.color || 'Standard').trim().toLowerCase() ===
                v.color.trim().toLowerCase()
          );
          const nextVarRetail = matchedCv?.retailPrice ?? matchingLine.retailPrice;
          const nextVarWholesale =
            matchedCv?.wholesalePrice ?? matchingLine.wholesalePrice;

          return {
            ...v,
            retailRate: nextVarRetail > 0 ? nextVarRetail : v.retailRate,
            wholesaleRate: nextVarWholesale > 0 ? nextVarWholesale : v.wholesaleRate,
            gstPercent: matchingLine.gstPercent,
            taxInclusive: matchingLine.sellingTaxInclusive,
          };
        });

        return {
          ...prod,
          retailRate:
            latestLine.retailPrice > 0 ? latestLine.retailPrice : prod.retailRate,
          price:
            latestLine.retailPrice > 0
              ? latestLine.retailPrice
              : prod.retailRate ?? prod.price,
          wholesaleRate:
            latestLine.wholesalePrice > 0
              ? latestLine.wholesalePrice
              : prod.wholesaleRate,
          gstPercent: latestLine.gstPercent,
          taxInclusive: latestLine.sellingTaxInclusive,
          variants: nextVariants,
          updatedAt: now,
        };
      });
      setProducts(nextProducts);
      saveGalleryProducts(nextProducts);
    }

    if (historyEntries.length > 0) {
      saveSellingPriceHistory([...historyEntries, ...loadSellingPriceHistory()]);
    }
  };

  const handleToggleAllSellingTaxInclusive = (nextInclusive: boolean) => {
    if (!activeInvoice) return;
    const prevItemsSnapshot = activeInvoice.items.map((it) => ({ ...it }));
    const prevProductsSnapshot = products.map((p) => ({ ...p }));

    const applyTaxToggle = (list: PurchaseInvoiceLineItem[]) =>
      list.map((it) =>
        it.include ? { ...it, sellingTaxInclusive: nextInclusive } : it
      );

    if (!isReadOnly) {
      updateActiveInvoice((inv) => ({
        ...inv,
        items: applyTaxToggle(inv.items),
      }));
    } else {
      const updatedInv = recalculateInvoiceTotals({
        ...activeInvoice,
        items: applyTaxToggle(activeInvoice.items),
      });
      persistInvoices((prev) =>
        prev.map((i) => (i.id === updatedInv.id ? updatedInv : i))
      );
      syncInvoicePriceChangesToMasterAndHistory(
        activeInvoice,
        updatedInv,
        `Bulk GST mode (${nextInclusive ? 'Incl. GST' : '+GST'}) updated`
      );
    }

    setPriceUndoSnapshot({
      invoiceId: activeInvoice.id,
      label: `GST mode set to ${nextInclusive ? 'Incl. GST' : '+GST'}`,
      prevItems: prevItemsSnapshot,
      prevProducts: prevProductsSnapshot,
    });
    showPricingNotice(
      `All included items set to ${nextInclusive ? 'Incl. GST' : '+GST'}`,
      7000
    );
  };

  const handleSwitchCalcInputMode = (nextMode: 'by_rate' | 'by_pct') => {
    if (nextMode === profitCalcInputMode) return;
    if (nextMode === 'by_pct') {
      if (profitCalcRetailInput.trim() !== '') {
        const pct =
          landedProfitCalcData.activePctMode === 'margin_pct'
            ? landedProfitCalcData.retailMetrics.marginOnSellingPct
            : landedProfitCalcData.retailMetrics.markupOnCostPct;
        setProfitCalcRetailInput(
          landedProfitCalcData.retailRate > 0 ? String(roundCurrency(pct)) : ''
        );
      }
      if (profitCalcWholesaleInput.trim() !== '') {
        const pct =
          landedProfitCalcData.activePctMode === 'margin_pct'
            ? landedProfitCalcData.wholesaleMetrics.marginOnSellingPct
            : landedProfitCalcData.wholesaleMetrics.markupOnCostPct;
        setProfitCalcWholesaleInput(
          landedProfitCalcData.wholesaleRate > 0 ? String(roundCurrency(pct)) : ''
        );
      }
    } else {
      if (profitCalcRetailInput.trim() !== '') {
        setProfitCalcRetailInput(
          landedProfitCalcData.retailRate > 0
            ? String(landedProfitCalcData.retailRate)
            : ''
        );
      }
      if (profitCalcWholesaleInput.trim() !== '') {
        setProfitCalcWholesaleInput(
          landedProfitCalcData.wholesaleRate > 0
            ? String(landedProfitCalcData.wholesaleRate)
            : ''
        );
      }
    }
    setProfitCalcInputMode(nextMode);
  };

  const handleUndoLastPriceChange = () => {
    if (!priceUndoSnapshot || !activeInvoice) return;
    if (priceUndoSnapshot.invoiceId !== activeInvoice.id) return;
    const restoredInv = recalculateInvoiceTotals({
      ...activeInvoice,
      items: priceUndoSnapshot.prevItems,
    });
    persistInvoices((prev) =>
      prev.map((i) => (i.id === restoredInv.id ? restoredInv : i))
    );
    if (isReadOnly && priceUndoSnapshot.prevProducts.length > 0) {
      setProducts(priceUndoSnapshot.prevProducts);
      saveGalleryProducts(priceUndoSnapshot.prevProducts);
    }
    setPriceUndoSnapshot(null);
    showPricingNotice('Restored previous prices', 2600);
  };

  const handleSaveCalculatorPrices = () => {
    if (!activeInvoice) return;
    const prevItemsSnapshot = activeInvoice.items.map((it) => ({ ...it }));
    const prevProductsSnapshot = products.map((p) => ({ ...p }));

    if (!landedProfitCalcData.isAllProducts && landedProfitCalcData.selectedItem) {
      const target = landedProfitCalcData.selectedItem;
      const nextR = landedProfitCalcData.retailRate;
      const nextW = landedProfitCalcData.wholesaleRate;
      if (nextR <= 0 && nextW <= 0) {
        showPricingNotice('Enter a Retail or Wholesale price above ₹0 to save', 3000);
        return;
      }
      updateLineEditableFields(
        target.lineId,
        {
          retailPrice: nextR > 0 ? nextR : target.retailPrice,
          wholesalePrice: nextW > 0 ? nextW : target.wholesalePrice,
        },
        { recordPriceHistory: isReadOnly }
      );
      setPriceUndoSnapshot({
        invoiceId: activeInvoice.id,
        label: `Updated ${target.productName || 'item'}`,
        prevItems: prevItemsSnapshot,
        prevProducts: prevProductsSnapshot,
      });
      showPricingNotice(`Updated ${target.productName || 'item'}`, 7000);
      return;
    }

    const isPctAll = profitCalcInputMode === 'by_pct';
    const nextRetail = landedProfitCalcData.retailRate;
    const nextWholesale = landedProfitCalcData.wholesaleRate;
    if (!isPctAll && nextRetail <= 0 && nextWholesale <= 0) {
      showPricingNotice('Enter a Retail or Wholesale price above ₹0 to save', 3000);
      return;
    }

    const rPct = parseFloat(landedProfitCalcData.rPctStr);
    const wPct = parseFloat(landedProfitCalcData.wPctStr);
    const hasRPct = Number.isFinite(rPct);
    const hasWPct = Number.isFinite(wPct);
    if (isPctAll && !hasRPct && !hasWPct) {
      showPricingNotice('Enter a valid % target for Retail or Wholesale', 3000);
      return;
    }

    let updatedCount = 0;
    const applyCommonToItems = (list: PurchaseInvoiceLineItem[]) =>
      list.map((it) => {
        if (!it.include) return it;
        const pctTargets = landedProfitCalcData.perItemPctRates[it.lineId];
        const targetRetail = isPctAll
          ? pctTargets && pctTargets.retail > 0
            ? pctTargets.retail
            : it.retailPrice
          : nextRetail > 0
          ? nextRetail
          : it.retailPrice;
        const targetWholesale = isPctAll
          ? pctTargets && pctTargets.wholesale > 0
            ? pctTargets.wholesale
            : it.wholesalePrice
          : nextWholesale > 0
          ? nextWholesale
          : it.wholesalePrice;

        if (targetRetail !== it.retailPrice || targetWholesale !== it.wholesalePrice) {
          updatedCount += 1;
        }

        const updatedVariants = it.combinedVariants?.map((v) => {
          if (isPctAll) {
            const vCost = landedProfitCalcData.hasCustomLanded
              ? landedProfitCalcData.landedCost
              : v.landedCostPerUnit ?? it.landedCostPerUnit;
            const vOutGst =
              preserveMarginAfterGst && it.sellingTaxInclusive
                ? Math.max(0, Number(it.gstPercent) || 0)
                : 0;
            const vR =
              vCost > 0 && hasRPct
                ? computeDynamicSellingDetails(
                    vCost,
                    rPct,
                    landedProfitCalcData.activePctMode,
                    bulkMarkupRounding,
                    vOutGst
                  ).finalRate
                : v.retailPrice;
            const vW =
              vCost > 0 && hasWPct
                ? computeDynamicSellingDetails(
                    vCost,
                    wPct,
                    landedProfitCalcData.activePctMode,
                    bulkMarkupRounding,
                    vOutGst
                  ).finalRate
                : v.wholesalePrice;
            return {
              ...v,
              retailPrice: vR > 0 ? vR : v.retailPrice,
              wholesalePrice: vW > 0 ? vW : v.wholesalePrice,
            };
          }
          return {
            ...v,
            retailPrice: targetRetail,
            wholesalePrice: targetWholesale,
          };
        });

        return {
          ...it,
          retailPrice: targetRetail,
          wholesalePrice: targetWholesale,
          combinedVariants: updatedVariants,
        };
      });

    if (!isReadOnly) {
      updateActiveInvoice((inv) => ({
        ...inv,
        items: applyCommonToItems(inv.items),
      }));
    } else {
      const nextItems = applyCommonToItems(activeInvoice.items);
      const updatedInv = recalculateInvoiceTotals({
        ...activeInvoice,
        items: nextItems,
      });
      persistInvoices((prev) =>
        prev.map((i) => (i.id === updatedInv.id ? updatedInv : i))
      );
      syncInvoicePriceChangesToMasterAndHistory(
        activeInvoice,
        updatedInv,
        isPctAll
          ? 'Per-item % calculator prices applied'
          : 'Common calculator prices applied'
      );
    }

    if (updatedCount > 0) {
      setPriceUndoSnapshot({
        invoiceId: activeInvoice.id,
        label: isPctAll ? 'Applied % per item' : 'Applied common ₹',
        prevItems: prevItemsSnapshot,
        prevProducts: prevProductsSnapshot,
      });
    }

    showPricingNotice(
      updatedCount > 0
        ? isPctAll
          ? `Applied % individually across ${updatedCount} item${updatedCount === 1 ? '' : 's'}`
          : `Set common ₹ across ${updatedCount} item${updatedCount === 1 ? '' : 's'}`
        : `All ${landedProfitCalcData.items.length} items already match`,
      updatedCount > 0 ? 7500 : 3000
    );
  };

  const handleApplyBulkMarkupToInvoice = (onlyBlank: boolean) => {
    if (!activeInvoice || (!applyRetailTarget && !applyWholesaleTarget)) return;

    const prevItemsSnapshot = activeInvoice.items.map((it) => ({ ...it }));
    const prevProductsSnapshot = products.map((p) => ({ ...p }));

    let updatedCount = 0;
    const mapUpdatedItems = (items: PurchaseInvoiceLineItem[]) =>
      items.map((it) => {
        if (!doesLineMatchBulkScope(it)) return it;
        const baseCost = getLineMarkupBaseCost(it, bulkMarkupBasis);
        if (baseCost <= 0) return it;

        const computed = resolveDynamicRatesForLine(it);
        const nextRetail =
          !applyRetailTarget || (onlyBlank && it.retailPrice > 0)
            ? it.retailPrice
            : computed.retail;
        const nextWholesale =
          !applyWholesaleTarget || (onlyBlank && it.wholesalePrice > 0)
            ? it.wholesalePrice
            : computed.wholesale;

        if (nextRetail !== it.retailPrice || nextWholesale !== it.wholesalePrice) {
          updatedCount += 1;
        }
        return {
          ...it,
          retailPrice: nextRetail,
          wholesalePrice: nextWholesale,
          combinedVariants: it.combinedVariants?.map((v) => ({
            ...v,
            retailPrice:
              !applyRetailTarget || (onlyBlank && v.retailPrice > 0)
                ? v.retailPrice
                : nextRetail,
            wholesalePrice:
              !applyWholesaleTarget || (onlyBlank && v.wholesalePrice > 0)
                ? v.wholesalePrice
                : nextWholesale,
          })),
        };
      });

    if (!isReadOnly) {
      updateActiveInvoice((inv) => ({
        ...inv,
        items: mapUpdatedItems(inv.items),
      }));
    } else {
      const nextItems = mapUpdatedItems(activeInvoice.items);
      const updatedInv = recalculateInvoiceTotals({
        ...activeInvoice,
        items: nextItems,
      });
      persistInvoices((prev) =>
        prev.map((i) => (i.id === updatedInv.id ? updatedInv : i))
      );
      syncInvoicePriceChangesToMasterAndHistory(
        activeInvoice,
        updatedInv,
        'Bulk rule applied'
      );
    }

    if (updatedCount > 0) {
      setPriceUndoSnapshot({
        invoiceId: activeInvoice.id,
        label: `Bulk rule (${updatedCount})`,
        prevItems: prevItemsSnapshot,
        prevProducts: prevProductsSnapshot,
      });
    }

    showPricingNotice(
      updatedCount > 0
        ? `Updated ${updatedCount} item${updatedCount === 1 ? '' : 's'}`
        : 'No matching prices needed change',
      updatedCount > 0 ? 7500 : 3000
    );
  };

  const handleSaveCustomMarkupPreset = () => {
    const label = presetNameDraft.trim();
    if (!label) return;
    const existingIdx = markupPresets.findIndex(
      (p) => p.label.trim().toLowerCase() === label.toLowerCase() && !p.isDefault
    );
    const savedId =
      existingIdx >= 0 ? markupPresets[existingIdx].id : `preset-${Date.now()}`;
    const newPreset: DynamicMarkupPreset = {
      id: savedId,
      label,
      mode: bulkMarkupMode,
      basis: bulkMarkupBasis,
      rounding: bulkMarkupRounding,
      retailVal: bulkRetailMarkupPct,
      wholesaleVal: bulkWholesaleMarkupPct,
    };
    const next =
      existingIdx >= 0
        ? markupPresets.map((p, idx) => (idx === existingIdx ? newPreset : p))
        : [...markupPresets, newPreset];
    setMarkupPresets(next);
    setSelectedMarkupPresetId(savedId);
    try {
      localStorage.setItem(CUSTOM_MARKUP_PRESETS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
    setPresetNameDraft('');
    setIsSavingMarkupPreset(false);
    showPricingNotice(`Saved preset "${label}"`, 2500);
  };

  const handleRemoveMarkupPreset = (presetId: string) => {
    const target = markupPresets.find((p) => p.id === presetId);
    if (!target || target.isDefault) return;
    const next = markupPresets.filter((p) => p.id !== presetId);
    setMarkupPresets(next);
    if (selectedMarkupPresetId === presetId) {
      setSelectedMarkupPresetId('');
    }
    try {
      localStorage.setItem(CUSTOM_MARKUP_PRESETS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
    showPricingNotice(`Deleted preset "${target.label}"`, 2500);
  };

  const handleAddCategoryMarkupRule = () => {
    const usedCatIds = new Set(categoryMarkupRules.map((r) => r.categoryId));
    const invoiceCats = Array.from(
      new Set((activeInvoice?.items || []).map((it) => it.categoryId).filter(Boolean))
    );
    const preferredCat =
      invoiceCats.find((cid) => !usedCatIds.has(cid)) ||
      categories.find((c) => !usedCatIds.has(c.id))?.id ||
      categories[0]?.id ||
      '';
    setCategoryMarkupRules((prev) => [
      ...prev,
      {
        id: `catrule-${Date.now()}-${prev.length + 1}`,
        categoryId: preferredCat,
        retailVal: bulkRetailMarkupPct,
        wholesaleVal: bulkWholesaleMarkupPct,
      },
    ]);
    setShowDynamicRulesPanel(true);
  };

  const handleRematchLine = (lineId: string, name: string, code: string, size: string, variety: string) => {
    const res = matchInvoiceItemToProducts(
      { productName: name, productCode: code, size, variety },
      products
    );
    updateLineItem(lineId, {
      matchStatus: res.matchStatus,
      matchedProductId: res.matchedProductId,
      matchReason: res.matchReason,
      matchConfidence: res.matchConfidence,
      candidateMatches: res.candidateMatches,
    });
  };

  const handleConfirmInvoice = () => {
    if (!activeInvoice || activeInvoice.status === 'Confirmed') return;

    if (!activeInvoice.supplierName?.trim()) {
      setConfirmError('Please enter a Supplier Name before confirming this invoice.');
      return;
    }
    if (!activeInvoice.invoiceNumber?.trim()) {
      setConfirmError('Please enter an Invoice Number before confirming this invoice.');
      return;
    }

    const includedLines = activeInvoice.items.filter((it) => it.include);
    if (includedLines.length === 0) {
      setConfirmError('Include at least one line item before confirming the invoice.');
      return;
    }

    const unnamedLine = includedLines.find((it) => !it.productName?.trim());
    if (unnamedLine) {
      setConfirmError('One or more included line items are missing a Product Name. Fill all item names first.');
      return;
    }

    const zeroQtyLine = includedLines.find((it) => (Number(it.quantity) || 0) <= 0);
    if (zeroQtyLine) {
      setConfirmError(
        `Item "${zeroQtyLine.productName || 'Untitled'}" has 0 quantity. Update quantity above 0 or exclude the line.`
      );
      return;
    }

    setConfirmError(null);
    // Ensure the latest draft state exists in storage before confirmPurchaseInvoice reads/updates it
    savePurchaseInvoices(invoicesRef.current);
    const result = confirmPurchaseInvoice(activeInvoice, {
      hideNewImageLessFromGallery: hideNewNoImageProducts,
    });
    const refreshedInvoices = loadPurchaseInvoices();
    invoicesRef.current = refreshedInvoices;
    setInvoices(refreshedInvoices);
    setProducts(loadGalleryProducts());
    setBatchesCount(loadPurchaseBatches().length);
    setSelectedInvoiceId(result.confirmedInvoice.id);
    setConfirmBanner({
      invoiceNumber: result.confirmedInvoice.invoiceNumber,
      createdCount: result.createdProductsCount,
      updatedCount: result.updatedProductsCount,
      batchesCount: result.batchesAddedCount,
    });
  };

  const handleConfirmDeleteActiveInvoice = () => {
    if (!deleteConfirmInvoice) return;
    const targetId = deleteConfirmInvoice.id;
    const next = invoicesRef.current.filter((i) => i.id !== targetId);
    persistInvoices(next);
    void deleteUploadedInvoiceDoc(targetId);
    if (selectedInvoiceId === targetId) {
      setSelectedInvoiceId(next[0]?.id || '');
      setConfirmError(null);
    }
    setDeleteConfirmInvoice(null);
  };

  const uncertainCount = useMemo(
    () =>
      activeInvoice
        ? activeInvoice.items.filter((i) => i.include && i.matchStatus === 'uncertain')
            .length
        : 0,
    [activeInvoice]
  );

  const includedStats = useMemo(() => {
    if (!activeInvoice) {
      return {
        itemsCount: 0,
        totalQty: 0,
        recoverableGst: 0,
        nonRecoverableGst: 0,
        totalRetailValue: 0,
        totalWholesaleValue: 0,
        totalRetailInclGst: 0,
        totalRetailExclGst: 0,
        totalWholesaleInclGst: 0,
        totalWholesaleExclGst: 0,
      };
    }
    const inc = activeInvoice.items.filter((i) => i.include);
    const totalRetailInclGst = inc.reduce((s, i) => {
      const d = getSellingGstDisplay(
        i.retailPrice || 0,
        i.gstPercent || 0,
        i.sellingTaxInclusive,
        'incl'
      );
      return s + d.primary * (i.quantity || 0);
    }, 0);
    const totalRetailExclGst = inc.reduce((s, i) => {
      const d = getSellingGstDisplay(
        i.retailPrice || 0,
        i.gstPercent || 0,
        i.sellingTaxInclusive,
        'excl'
      );
      return s + d.primary * (i.quantity || 0);
    }, 0);
    const totalWholesaleInclGst = inc.reduce((s, i) => {
      const d = getSellingGstDisplay(
        i.wholesalePrice || 0,
        i.gstPercent || 0,
        i.sellingTaxInclusive,
        'incl'
      );
      return s + d.primary * (i.quantity || 0);
    }, 0);
    const totalWholesaleExclGst = inc.reduce((s, i) => {
      const d = getSellingGstDisplay(
        i.wholesalePrice || 0,
        i.gstPercent || 0,
        i.sellingTaxInclusive,
        'excl'
      );
      return s + d.primary * (i.quantity || 0);
    }, 0);

    return {
      itemsCount: inc.length,
      totalQty: inc.reduce((s, i) => s + (i.quantity || 0), 0),
      recoverableGst: inc
        .filter((i) => i.isGstRecoverable)
        .reduce((s, i) => s + i.gstLineAmount, 0),
      nonRecoverableGst: inc
        .filter((i) => !i.isGstRecoverable)
        .reduce((s, i) => s + i.gstLineAmount, 0),
      totalRetailValue:
        gstViewMode === 'incl' ? totalRetailInclGst : totalRetailExclGst,
      totalWholesaleValue:
        gstViewMode === 'incl' ? totalWholesaleInclGst : totalWholesaleExclGst,
      totalRetailInclGst,
      totalRetailExclGst,
      totalWholesaleInclGst,
      totalWholesaleExclGst,
    };
  }, [activeInvoice, gstViewMode]);

  const missingInfoSummary = useMemo(() => {
    if (!activeInvoice) {
      return {
        invoiceMissing: [] as string[],
        itemMissingMap: {} as Record<string, string[]>,
        itemsWithMissingCount: 0,
        totalMissingFields: 0,
      };
    }
    const invoiceMissing: string[] = [];
    if (!activeInvoice.supplierName?.trim()) invoiceMissing.push('Supplier Name');
    if (!activeInvoice.supplierGstin?.trim()) invoiceMissing.push('Supplier GSTIN');
    if (!activeInvoice.supplierCity?.trim()) invoiceMissing.push('Supplier City');
    if (!activeInvoice.supplierPhone?.trim()) invoiceMissing.push('Supplier Phone');
    if (!activeInvoice.invoiceNumber?.trim()) invoiceMissing.push('Invoice #');

    const itemMissingMap: Record<string, string[]> = {};
    let itemsWithMissingCount = 0;
    let itemMissingFieldCount = 0;

    activeInvoice.items.forEach((it) => {
      const missing: string[] = [];
      if (!it.productName?.trim()) missing.push('Product Name');
      if (!it.productCode?.trim()) missing.push('SKU');
      if (!it.hsnCode?.trim()) missing.push('HSN');
      if (!it.size?.trim()) missing.push('Size');
      if (!it.color?.trim()) missing.push('Color');
      if (!it.variety?.trim()) missing.push('Variety');
      if (!it.gstPercent || it.gstPercent <= 0) missing.push('GST %');
      if (!it.retailPrice || it.retailPrice <= 0) missing.push('Retail ₹');
      if (!it.wholesalePrice || it.wholesalePrice <= 0) missing.push('Wholesale ₹');
      if (!it.batchNumber?.trim()) missing.push('Batch #');
      const linked = it.matchedProductId
        ? products.find((p) => p.id === it.matchedProductId)
        : undefined;
      if ((it.images?.length || 0) === 0 && (linked?.images?.length || 0) === 0) {
        missing.push('Photo');
      }
      itemMissingMap[it.lineId] = missing;
      if (missing.length > 0) {
        itemsWithMissingCount += 1;
        itemMissingFieldCount += missing.length;
      }
    });

    return {
      invoiceMissing,
      itemMissingMap,
      itemsWithMissingCount,
      totalMissingFields: invoiceMissing.length + itemMissingFieldCount,
    };
  }, [activeInvoice, products]);

  const companyCatalogCount = activeInvoice?.companyCatalogImages?.length || 0;
  const totalAttachedImagesCount = useMemo(() => {
    if (!activeInvoice) return 0;
    const lineImgs = activeInvoice.items.reduce(
      (sum, it) => sum + (it.images?.length || 0),
      0
    );
    return lineImgs + (activeInvoice.companyCatalogImages?.length || 0);
  }, [activeInvoice]);

  const knownCompanyNames = useMemo(() => {
    const names = new Set<string>();
    if (activeInvoice?.supplierName?.trim()) names.add(activeInvoice.supplierName.trim());
    suppliers.forEach((s) => s.name?.trim() && names.add(s.name.trim()));
    invoices.forEach((inv) => inv.supplierName?.trim() && names.add(inv.supplierName.trim()));
    return Array.from(names);
  }, [activeInvoice, suppliers, invoices]);

  const isReadOnly = activeInvoice?.status === 'Confirmed';

  const updateInvoiceMetadata = (patch: Partial<PurchaseInvoice>) => {
    if (!activeInvoice) return;
    if (!isReadOnly) {
      updateActiveInvoice((inv) => ({ ...inv, ...patch }));
      return;
    }
    const next = invoices.map((inv) =>
      inv.id === activeInvoice.id ? { ...inv, ...patch } : inv
    );
    persistInvoices(next);
  };

  const updateLineMetadata = (
    lineId: string,
    patch: Partial<PurchaseInvoiceLineItem>
  ) => {
    if (!activeInvoice) return;
    if (!isReadOnly) {
      updateLineItem(lineId, patch);
      return;
    }
    const next = invoices.map((inv) =>
      inv.id === activeInvoice.id
        ? recalculateInvoiceTotals({
            ...inv,
            items: inv.items.map((it) =>
              it.lineId === lineId ? { ...it, ...patch } : it
            ),
          })
        : inv
    );
    persistInvoices(next);
  };

  const handleAddInvoiceDynamicField = (label = '', value = '') => {
    if (!activeInvoice) return;
    const nextField: InvoiceDynamicField = {
      id: `invdf-${Date.now()}-${(activeInvoice.dynamicFields?.length || 0) + 1}`,
      label,
      value,
    };
    updateInvoiceMetadata({
      dynamicFields: [...(activeInvoice.dynamicFields || []), nextField],
    });
  };

  const handleUpdateInvoiceDynamicField = (
    fieldId: string,
    patch: Partial<InvoiceDynamicField>
  ) => {
    if (!activeInvoice) return;
    updateInvoiceMetadata({
      dynamicFields: (activeInvoice.dynamicFields || []).map((df) =>
        df.id === fieldId ? { ...df, ...patch } : df
      ),
    });
  };

  const handleRemoveInvoiceDynamicField = (fieldId: string) => {
    if (!activeInvoice) return;
    updateInvoiceMetadata({
      dynamicFields: (activeInvoice.dynamicFields || []).filter(
        (df) => df.id !== fieldId
      ),
    });
  };

  const invoiceItemCategories = useMemo(() => {
    if (!activeInvoice) return [] as GalleryCategory[];
    const ids = new Set(activeInvoice.items.map((it) => it.categoryId).filter(Boolean));
    return categories.filter((c) => ids.has(c.id));
  }, [activeInvoice, categories]);

  const itemFilterCounts = useMemo(() => {
    if (!activeInvoice) {
      return { all: 0, matched: 0, uncertain: 0, new: 0, missing: 0, excluded: 0 };
    }
    const items = activeInvoice.items;
    return {
      all: items.length,
      matched: items.filter((it) => it.matchStatus === 'matched').length,
      uncertain: items.filter((it) => it.matchStatus === 'uncertain').length,
      new: items.filter((it) => it.matchStatus === 'new').length,
      missing: items.filter(
        (it) => (missingInfoSummary.itemMissingMap[it.lineId]?.length || 0) > 0
      ).length,
      excluded: items.filter((it) => !it.include).length,
    };
  }, [activeInvoice, missingInfoSummary]);

  const filteredAndSortedItems = useMemo(() => {
    if (!activeInvoice) return [] as PurchaseInvoiceLineItem[];
    const q = itemSearchQuery.trim().toLowerCase();

    const filtered = activeInvoice.items.filter((it) => {
      if (itemMatchFilter === 'matched' && it.matchStatus !== 'matched') return false;
      if (itemMatchFilter === 'uncertain' && it.matchStatus !== 'uncertain') return false;
      if (itemMatchFilter === 'new' && it.matchStatus !== 'new') return false;
      if (
        itemMatchFilter === 'missing' &&
        (missingInfoSummary.itemMissingMap[it.lineId]?.length || 0) === 0
      ) {
        return false;
      }
      if (itemMatchFilter === 'excluded' && it.include) return false;
      if (itemCategoryFilter !== 'all' && it.categoryId !== itemCategoryFilter) {
        return false;
      }
      if (!q) return true;

      const catName =
        categories.find((c) => c.id === it.categoryId)?.name?.toLowerCase() || '';
      const dynText = (it.dynamicFields || [])
        .map((df) => `${df.label} ${df.value}`)
        .join(' ')
        .toLowerCase();

      return (
        (it.productName || '').toLowerCase().includes(q) ||
        (it.productCode || '').toLowerCase().includes(q) ||
        (it.hsnCode || '').toLowerCase().includes(q) ||
        (it.size || '').toLowerCase().includes(q) ||
        (it.color || '').toLowerCase().includes(q) ||
        (it.variety || '').toLowerCase().includes(q) ||
        (it.batchNumber || '').toLowerCase().includes(q) ||
        (it.description || '').toLowerCase().includes(q) ||
        catName.includes(q) ||
        dynText.includes(q)
      );
    });

    if (itemSortBy === 'default') return filtered;

    const getSortMarginPct = (it: PurchaseInvoiceLineItem) => {
      const rate =
        priceViewOption === 'wholesale' ? it.wholesalePrice : it.retailPrice;
      return computeSellingMargin(
        it.landedCostPerUnit,
        rate,
        it.gstPercent,
        it.sellingTaxInclusive
      ).marginOnSellingPct;
    };

    return [...filtered].sort((a, b) => {
      switch (itemSortBy) {
        case 'name_asc':
          return (a.productName || '').localeCompare(b.productName || '');
        case 'landed_desc':
          return (b.landedCostPerUnit || 0) - (a.landedCostPerUnit || 0);
        case 'landed_asc':
          return (a.landedCostPerUnit || 0) - (b.landedCostPerUnit || 0);
        case 'margin_asc':
          return getSortMarginPct(a) - getSortMarginPct(b);
        case 'margin_desc':
          return getSortMarginPct(b) - getSortMarginPct(a);
        case 'qty_desc':
          return (b.quantity || 0) - (a.quantity || 0);
        case 'total_desc':
          return (b.lineTotal || 0) - (a.lineTotal || 0);
        default:
          return 0;
      }
    });
  }, [
    activeInvoice,
    itemSearchQuery,
    itemMatchFilter,
    itemCategoryFilter,
    itemSortBy,
    missingInfoSummary,
    categories,
    priceViewOption,
  ]);

  const handleBulkUpdateFilteredItems = (
    patchBuilder: (it: PurchaseInvoiceLineItem) => Partial<PurchaseInvoiceLineItem>,
    noticeLabel: string
  ) => {
    if (!activeInvoice) return;
    const targetIds = new Set(
      combineSelectedLineIds.length > 0
        ? combineSelectedLineIds
        : filteredAndSortedItems.map((it) => it.lineId)
    );
    if (targetIds.size === 0) return;

    const mapNextItems = (items: PurchaseInvoiceLineItem[]) =>
      items.map((it) => {
        if (!targetIds.has(it.lineId)) return it;
        return { ...it, ...patchBuilder(it) };
      });

    if (!isReadOnly) {
      updateActiveInvoice((inv) => ({
        ...inv,
        items: mapNextItems(inv.items),
      }));
    } else {
      const updatedInv = recalculateInvoiceTotals({
        ...activeInvoice,
        items: mapNextItems(activeInvoice.items),
      });
      persistInvoices((prev) =>
        prev.map((inv) => (inv.id === updatedInv.id ? updatedInv : inv))
      );

      const changedByProductId = new Map<string, PurchaseInvoiceLineItem>();
      updatedInv.items.forEach((nextLine) => {
        const prevLine = activeInvoice.items.find((x) => x.lineId === nextLine.lineId);
        if (
          prevLine &&
          nextLine.matchedProductId &&
          (prevLine.gstPercent !== nextLine.gstPercent ||
            prevLine.sellingTaxInclusive !== nextLine.sellingTaxInclusive)
        ) {
          changedByProductId.set(nextLine.matchedProductId, nextLine);
        }
      });

      if (changedByProductId.size > 0) {
        const now = new Date().toISOString();
        const nextProducts = products.map((prod) => {
          const line = changedByProductId.get(prod.id);
          if (!line) return prod;
          return {
            ...prod,
            gstPercent: line.gstPercent,
            taxInclusive: line.sellingTaxInclusive,
            updatedAt: now,
          };
        });
        setProducts(nextProducts);
        saveGalleryProducts(nextProducts);
      }
    }

    setBulkAppliedNotice(`${noticeLabel} (${targetIds.size})`);
    window.setTimeout(() => setBulkAppliedNotice(null), 2800);
  };

  const handleBulkSyncMatchedItems = () => {
    if (!activeInvoice) return;
    const targetIds = new Set(
      combineSelectedLineIds.length > 0
        ? combineSelectedLineIds
        : filteredAndSortedItems.map((it) => it.lineId)
    );
    let syncedCount = 0;
    const mapSynced = (items: PurchaseInvoiceLineItem[]): PurchaseInvoiceLineItem[] =>
      items.map((it): PurchaseInvoiceLineItem => {
        if (!targetIds.has(it.lineId) || !it.matchedProductId) return it;
        const matchedProd = products.find((p) => p.id === it.matchedProductId);
        if (!matchedProd) return it;
        syncedCount += 1;
        const patch = syncLineItemWithMasterProduct(it, matchedProd);
        return isReadOnly
          ? {
              ...it,
              description: patch.description ?? it.description,
              dynamicFields: patch.dynamicFields ?? it.dynamicFields,
              retailPrice: patch.retailPrice ?? it.retailPrice,
              wholesalePrice: patch.wholesalePrice ?? it.wholesalePrice,
              sellingTaxInclusive:
                patch.sellingTaxInclusive ?? it.sellingTaxInclusive,
              matchReason: patch.matchReason ?? it.matchReason,
            }
          : { ...it, ...patch };
      });

    if (!isReadOnly) {
      updateActiveInvoice((inv) => ({
        ...inv,
        items: mapSynced(inv.items),
      }));
    } else {
      const updatedInv = recalculateInvoiceTotals({
        ...activeInvoice,
        items: mapSynced(activeInvoice.items),
      });
      persistInvoices((prev) =>
        prev.map((inv) => (inv.id === updatedInv.id ? updatedInv : inv))
      );
    }

    setBulkAppliedNotice(
      syncedCount > 0
        ? `Synced ${syncedCount} matched item${syncedCount === 1 ? '' : 's'}`
        : 'No matched items in scope'
    );
    window.setTimeout(() => setBulkAppliedNotice(null), 2800);
  };

  const processLineItemImageFiles = async (
    files: FileList | null,
    contextItem: PurchaseInvoiceLineItem
  ): Promise<GalleryProductImage[]> => {
    if (!files || files.length === 0) return [];
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return [];
    const catObj = categories.find((c) => c.id === contextItem.categoryId);
    return Promise.all(
      imageFiles.map(async (f, idx) => ({
        id: `img-inv-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        dataUrl: await readImageFileAsDataUrl(f),
        caption:
          f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() ||
          contextItem.productName ||
          'Product Photo',
        isCover: (contextItem.images || []).length === 0 && idx === 0,
        companyName: activeInvoice?.supplierName || undefined,
        categoryId: contextItem.categoryId || undefined,
        categoryName: catObj?.name || undefined,
        subcategoryId: contextItem.subcategoryId || undefined,
      }))
    );
  };

  const syncLinePatchToMasterProduct = (
    updatedLine: PurchaseInvoiceLineItem,
    prevLine: PurchaseInvoiceLineItem,
    options?: {
      recordPriceHistory?: boolean;
      extraImages?: GalleryProductImage[];
    }
  ) => {
    if (!activeInvoice || !updatedLine.matchedProductId) return;
    const targetId = updatedLine.matchedProductId;
    const now = new Date().toISOString();
    const qty = Math.max(0, Number(updatedLine.quantity) || 0);
    const netUnitRate =
      qty > 0
        ? roundCurrency(updatedLine.taxableLineTotal / qty)
        : roundCurrency(updatedLine.unitPrice * (1 - (updatedLine.discountPercent || 0) / 100));
    const nextColors = updatedLine.color
      ? updatedLine.color
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    let didUpdateProduct = false;
    const nextProducts = products.map((prod) => {
      if (prod.id !== targetId) return prod;
      didUpdateProduct = true;
      const lineSize = (updatedLine.size || prod.size || 'Standard').trim();
      const lineColor = (
        nextColors[0] ||
        prod.availableColors[0] ||
        'Standard'
      ).trim();

      const updatedVariants = (prod.variants || []).map((v) => {
        if (
          v.size.toLowerCase() === lineSize.toLowerCase() &&
          v.color.toLowerCase() === lineColor.toLowerCase()
        ) {
          return {
            ...v,
            supplierRate: netUnitRate,
            purchaseRate: updatedLine.landedCostPerUnit,
            retailRate: updatedLine.retailPrice,
            wholesaleRate: updatedLine.wholesalePrice,
            gstPercent: updatedLine.gstPercent,
            taxInclusive: updatedLine.sellingTaxInclusive,
          };
        }
        return v;
      });

      const mergedImgs = [...prod.images];
      const candidateNewImgs = [
        ...(updatedLine.images || []),
        ...(options?.extraImages || []),
      ];
      candidateNewImgs.forEach((im) => {
        if (!mergedImgs.some((ex) => ex.id === im.id || ex.dataUrl === im.dataUrl)) {
          mergedImgs.push({
            ...im,
            isCover: mergedImgs.length === 0 ? true : im.isCover,
          });
        }
      });

      return {
        ...prod,
        name: updatedLine.productName.trim() || prod.name,
        description: updatedLine.description?.trim() || prod.description,
        sku: updatedLine.productCode.trim() || prod.sku,
        hsnCode: updatedLine.hsnCode || prod.hsnCode,
        size: updatedLine.size.trim() || prod.size,
        variety: updatedLine.variety.trim() || prod.variety,
        unit: updatedLine.unit || prod.unit,
        categoryId: updatedLine.categoryId || prod.categoryId,
        subcategoryId: updatedLine.subcategoryId || prod.subcategoryId,
        availableColors:
          nextColors.length > 0
            ? Array.from(new Set([...nextColors, ...prod.availableColors]))
            : prod.availableColors,
        retailRate:
          updatedLine.retailPrice > 0 ? updatedLine.retailPrice : prod.retailRate,
        price:
          updatedLine.retailPrice > 0
            ? updatedLine.retailPrice
            : prod.retailRate ?? prod.price,
        wholesaleRate:
          updatedLine.wholesalePrice > 0
            ? updatedLine.wholesalePrice
            : prod.wholesaleRate,
        gstPercent: updatedLine.gstPercent,
        taxInclusive: updatedLine.sellingTaxInclusive,
        supplierRate: netUnitRate,
        purchaseRate: updatedLine.landedCostPerUnit,
        lastLandedCost: updatedLine.landedCostPerUnit,
        variants: updatedVariants,
        images: mergedImgs,
        updatedAt: now,
      };
    });

    if (didUpdateProduct) {
      setProducts(nextProducts);
      saveGalleryProducts(nextProducts);
    }

    const priceChanged =
      prevLine.retailPrice !== updatedLine.retailPrice ||
      prevLine.wholesalePrice !== updatedLine.wholesalePrice ||
      prevLine.sellingTaxInclusive !== updatedLine.sellingTaxInclusive;

    if (
      options?.recordPriceHistory &&
      priceChanged &&
      (updatedLine.retailPrice > 0 || updatedLine.wholesalePrice > 0)
    ) {
      const existingHist = loadSellingPriceHistory();
      const entry: SellingPriceHistoryEntry = {
        id: `SPH-EDIT-${Date.now()}`,
        productId: targetId,
        variantLabel:
          [updatedLine.size, updatedLine.color].filter(Boolean).join(' · ') || 'Standard',
        effectiveDate: new Date().toISOString().slice(0, 10),
        retailPrice: updatedLine.retailPrice,
        wholesalePrice: updatedLine.wholesalePrice,
        taxInclusive: updatedLine.sellingTaxInclusive,
        gstPercent: updatedLine.gstPercent,
        source: 'manual_edit',
        invoiceNumber: activeInvoice.invoiceNumber,
        notes: `Edited on invoice ${activeInvoice.invoiceNumber}`,
        updatedAt: now,
      };
      saveSellingPriceHistory([entry, ...existingHist]);
    }
  };

  // Editable updater for selling prices & item fields across both Draft and Confirmed invoices
  const updateLineEditableFields = (
    lineId: string,
    patch: Partial<PurchaseInvoiceLineItem>,
    options?: {
      recordPriceHistory?: boolean;
      extraNewProductImages?: GalleryProductImage[];
    }
  ) => {
    if (!activeInvoice) return;
    if (!isReadOnly) {
      updateLineItem(lineId, patch);
      return;
    }

    const prevItem = activeInvoice.items.find((it) => it.lineId === lineId);
    if (!prevItem) return;

    const updatedInv = recalculateInvoiceTotals({
      ...activeInvoice,
      items: activeInvoice.items.map((it) => {
        if (it.lineId !== lineId) return it;
        const nextItem = { ...it, ...patch };
        if (
          patch.quantity !== undefined &&
          patch.showroomQty === undefined &&
          patch.warehouseQty === undefined
        ) {
          const newQty = Math.max(0, Number(patch.quantity) || 0);
          const sr = Math.min(nextItem.showroomQty, newQty);
          nextItem.showroomQty = sr;
          nextItem.warehouseQty = Math.max(0, newQty - sr);
        }
        return nextItem;
      }),
    });

    persistInvoices(
      invoices.map((inv) => (inv.id === updatedInv.id ? updatedInv : inv))
    );

    const updatedItem = updatedInv.items.find((it) => it.lineId === lineId);
    if (updatedItem) {
      syncLinePatchToMasterProduct(updatedItem, prevItem, {
        recordPriceHistory: options?.recordPriceHistory,
        extraImages: options?.extraNewProductImages,
      });
    }
  };

  const handleSaveFullLineItemEdit = (
    lineId: string,
    patch: Partial<PurchaseInvoiceLineItem>,
    extraNewProductImages?: GalleryProductImage[]
  ) => {
    if (!activeInvoice) return;
    updateLineEditableFields(lineId, patch, {
      recordPriceHistory: isReadOnly,
      extraNewProductImages,
    });
    const label = patch.productName || 'Invoice item';
    setPdfDownloadedToast(`Updated details & pricing for ${label}`);
    window.setTimeout(() => setPdfDownloadedToast(null), 3200);
  };

  const editingLineItem = useMemo(
    () =>
      editingLineId && activeInvoice
        ? activeInvoice.items.find((it) => it.lineId === editingLineId) || null
        : null,
    [editingLineId, activeInvoice]
  );

  const variantEditingLineItem = useMemo(
    () =>
      variantEditingLineId && activeInvoice
        ? activeInvoice.items.find((it) => it.lineId === variantEditingLineId) || null
        : null,
    [variantEditingLineId, activeInvoice]
  );

  const combineSuggestions = useMemo(
    () => (activeInvoice ? findCombineProductSuggestions(activeInvoice.items) : []),
    [activeInvoice]
  );

  useEffect(() => {
    if (!activeInvoice) {
      setCombineSelectedLineIds((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    const validSet = new Set(activeInvoice.items.map((it) => it.lineId));
    setCombineSelectedLineIds((prev) => {
      const next = prev.filter((id) => validSet.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [activeInvoice]);

  const toggleCombineLineSelection = (lineId: string) => {
    setCombineSelectedLineIds((prev) =>
      prev.includes(lineId) ? prev.filter((id) => id !== lineId) : [...prev, lineId]
    );
  };

  const openCombineModalWithIds = (ids?: string[]) => {
    const initial =
      ids && ids.length > 0
        ? ids
        : combineSelectedLineIds.length >= 2
        ? combineSelectedLineIds
        : combineSuggestions[0]?.items.map((it) => it.lineId) ||
          combineSelectedLineIds;
    setCombineModalInitialIds(initial);
    setIsCombineModalOpen(true);
  };

  const handleConfirmCombineMerge = (params: {
    selectedLineIds: string[];
    parentProductName: string;
    variantColorOverrides: Record<string, string>;
    syncToGalleryNow: boolean;
  }) => {
    if (!activeInvoice) return;

    const selectedSet = new Set(params.selectedLineIds);
    const consolidateIds = Array.from(
      new Set(
        activeInvoice.items
          .filter((it) => selectedSet.has(it.lineId))
          .flatMap((it) => [
            it.matchedProductId || '',
            ...(it.sourceMergedItems || []).map((r) => r.matchedProductId || ''),
          ])
          .filter(Boolean)
      )
    );

    const mergeResult = mergeInvoiceLineItemsIntoParent({
      invoice: activeInvoice,
      selectedLineIds: params.selectedLineIds,
      parentProductName: params.parentProductName,
      variantColorOverrides: params.variantColorOverrides,
    });

    if (mergeResult.error || !mergeResult.mergedParentItem) {
      setPdfDownloadedToast(mergeResult.error || 'Could not combine selected items.');
      window.setTimeout(() => setPdfDownloadedToast(null), 4000);
      return;
    }

    let finalInvoice = mergeResult.updatedInvoice;
    if (params.syncToGalleryNow || activeInvoice.status === 'Confirmed') {
      const synced = syncCombinedItemToGalleryAndBatches({
        invoice: mergeResult.updatedInvoice,
        savedItem: mergeResult.mergedParentItem,
        mergedProductIdsToConsolidate: consolidateIds,
      });
      finalInvoice = synced.syncedInvoice;
      setProducts(loadGalleryProducts());
      setBatchesCount(loadPurchaseBatches().length);
    }

    persistInvoices(
      invoices.map((inv) => (inv.id === finalInvoice.id ? finalInvoice : inv))
    );
    setCombineSelectedLineIds([]);
    setIsCombineModalOpen(false);
    setCombineSuccessNotice({
      productName: mergeResult.mergedParentItem.productName,
      variantCount: mergeResult.mergedParentItem.combinedVariants?.length || 1,
    });
    setPdfDownloadedToast(
      `Combined into "${mergeResult.mergedParentItem.productName}" (${
        mergeResult.mergedParentItem.combinedVariants?.length || 1
      } color variants)`
    );
    window.setTimeout(() => setPdfDownloadedToast(null), 4000);
  };

  const handleSaveProductVariants = (params: {
    lineId: string;
    parentProductName: string;
    variants: CombinedInvoiceVariant[];
  }) => {
    if (!activeInvoice) return;
    const targetItem = activeInvoice.items.find((it) => it.lineId === params.lineId);
    if (!targetItem) return;

    const uniqueColors = Array.from(
      new Set(params.variants.map((v) => v.color.trim()).filter(Boolean))
    );
    const uniqueSizes = Array.from(
      new Set(params.variants.map((v) => v.size.trim()).filter(Boolean))
    );
    const uniqueBatches = Array.from(
      new Set(params.variants.map((v) => v.batchNumber.trim()).filter(Boolean))
    );
    const allVariantImages: GalleryProductImage[] = [];
    const seenUrls = new Set<string>();
    [...(targetItem.images || []), ...params.variants.flatMap((v) => v.images || [])].forEach(
      (im) => {
        if (!im?.dataUrl || seenUrls.has(im.dataUrl)) return;
        seenUrls.add(im.dataUrl);
        allVariantImages.push(im);
      }
    );

    const updatedLine: PurchaseInvoiceLineItem = {
      ...targetItem,
      productName: params.parentProductName || targetItem.productName,
      productCode:
        params.variants.find((v) => v.sku.trim())?.sku.trim() ||
        targetItem.productCode,
      color: uniqueColors.join(', '),
      size:
        uniqueSizes.length === 1
          ? uniqueSizes[0]
          : uniqueSizes.join(', ') || targetItem.size,
      batchNumber: uniqueBatches.join(', ') || targetItem.batchNumber,
      images: allVariantImages.map((im, idx) => ({
        ...im,
        isCover: allVariantImages.some((x) => x.isCover) ? im.isCover : idx === 0,
      })),
      combinedVariants: params.variants,
      matchReason: `${params.variants.length} color variant${
        params.variants.length === 1 ? '' : 's'
      }: ${uniqueColors.join(', ')}`,
    };

    const recalculatedInv = recalculateInvoiceTotals({
      ...activeInvoice,
      items: activeInvoice.items.map((it) =>
        it.lineId === params.lineId ? updatedLine : it
      ),
    });
    const recalculatedLine =
      recalculatedInv.items.find((it) => it.lineId === params.lineId) || updatedLine;

    const consolidateIds = Array.from(
      new Set(
        (targetItem.sourceMergedItems || [])
          .map((r) => r.matchedProductId || '')
          .filter(Boolean)
      )
    );

    const { syncedInvoice } = syncCombinedItemToGalleryAndBatches({
      invoice: recalculatedInv,
      savedItem: recalculatedLine,
      mergedProductIdsToConsolidate: consolidateIds,
    });

    persistInvoices(
      invoices.map((inv) => (inv.id === syncedInvoice.id ? syncedInvoice : inv))
    );
    setProducts(loadGalleryProducts());
    setBatchesCount(loadPurchaseBatches().length);
    setVariantEditingLineId(null);
    setCombineSuccessNotice({
      productName: recalculatedLine.productName,
      variantCount: params.variants.length,
    });
    setPdfDownloadedToast(
      `Saved ${params.variants.length} variant(s) for "${recalculatedLine.productName}" & synced to Product Gallery`
    );
    window.setTimeout(() => setPdfDownloadedToast(null), 4000);
  };

  const linkedBrochureIdsForActiveInvoice = useMemo(
    () => activeInvoice?.linkedBrochureIds || [],
    [activeInvoice]
  );

  const linkedBrochuresForActiveInvoice = useMemo(
    () => brochures.filter((b) => linkedBrochureIdsForActiveInvoice.includes(b.id)),
    [brochures, linkedBrochureIdsForActiveInvoice]
  );

  const openInvoiceBrochureModal = () => {
    if (!activeInvoice) return;
    const firstItem = activeInvoice.items[0];
    const firstCatName =
      categories.find((c) => c.id === firstItem?.categoryId)?.name ||
      categories[0]?.name ||
      'Planters & Pots';
    setBrochureTitleDraft(
      `${activeInvoice.supplierName || 'Supplier'} · ${activeInvoice.invoiceNumber}`
    );
    setBrochureCategoryDraft(firstCatName);
    const linkedFirst = brochures.find((b) =>
      (activeInvoice.linkedBrochureIds || []).includes(b.id)
    );
    setSelectedBrochurePreviewId(linkedFirst?.id || brochures[0]?.id || '');
    setShowInvoiceBrochureModal(true);
  };

  const syncBrochuresToMatchedInvoiceProducts = (
    invoice: PurchaseInvoice,
    nextBrochureIds: string[]
  ) => {
    const matchedIds = new Set(
      invoice.items.map((it) => it.matchedProductId).filter(Boolean) as string[]
    );
    if (matchedIds.size === 0) return;
    const now = new Date().toISOString();
    const updatedProducts = products.map((prod) => {
      if (!matchedIds.has(prod.id)) return prod;
      const current = new Set(prod.manualBrochureIds || []);
      nextBrochureIds.forEach((id) => current.add(id));
      return {
        ...prod,
        manualBrochureIds: Array.from(current),
        updatedAt: now,
      };
    });
    setProducts(updatedProducts);
    saveGalleryProducts(updatedProducts);
  };

  const handleToggleInvoiceBrochureLink = (brochureId: string) => {
    if (!activeInvoice) return;
    const prevIds = activeInvoice.linkedBrochureIds || [];
    const exists = prevIds.includes(brochureId);
    const nextIds = exists
      ? prevIds.filter((id) => id !== brochureId)
      : [...prevIds, brochureId];

    persistInvoices(
      invoices.map((inv) =>
        inv.id === activeInvoice.id ? { ...inv, linkedBrochureIds: nextIds } : inv
      )
    );

    if (!exists) {
      setSelectedBrochurePreviewId(brochureId);
    }

    const matchedIds = new Set(
      activeInvoice.items.map((it) => it.matchedProductId).filter(Boolean) as string[]
    );
    if (matchedIds.size > 0) {
      const now = new Date().toISOString();
      const updatedProducts = products.map((prod) => {
        if (!matchedIds.has(prod.id)) return prod;
        const curr = prod.manualBrochureIds || [];
        const updatedIds = exists
          ? curr.filter((id) => id !== brochureId)
          : Array.from(new Set([...curr, brochureId]));
        return { ...prod, manualBrochureIds: updatedIds, updatedAt: now };
      });
      setProducts(updatedProducts);
      saveGalleryProducts(updatedProducts);
    }
  };

  const handleUploadBrochureForInvoice = async (files: FileList | null) => {
    if (!activeInvoice || !files || files.length === 0) return;
    setIsUploadingBrochure(true);
    setBrochureUploadPct(5);
    setBrochureUploadStage('Reading brochure file...');
    try {
      const fileArr = Array.from(files);
      const pdfFile = fileArr.find(
        (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
      );
      const imageFiles = fileArr.filter((f) => f.type.startsWith('image/'));
      let pages: BrochurePage[] = [];
      let fileType: 'pdf' | 'images' = 'images';
      let fileName = fileArr[0]?.name || 'Brochure';

      if (pdfFile) {
        fileType = 'pdf';
        fileName = pdfFile.name;
        const pdfRes = await extractPagesFromPdfFile(pdfFile, 12, (cur, tot, pct, stage) => {
          setBrochureUploadPct(
            typeof pct === 'number'
              ? pct
              : Math.min(99, Math.max(10, Math.round((cur / Math.max(1, tot)) * 100)))
          );
          setBrochureUploadStage(stage || `Rendering page ${cur} of ${tot}...`);
        });
        pages = pdfRes.pages.map((pg) => ({
          ...pg,
          title: pg.title || `Page ${pg.pageNumber}`,
          subtitle: `${activeInvoice.supplierName || 'Supplier'} · ${activeInvoice.invoiceNumber}`,
          imageUrl: pg.imageUrl,
          layoutType: 'pdf-rendered',
          searchKeywords: Array.from(
            new Set([
              ...(pg.searchKeywords || []),
              activeInvoice.supplierName,
              activeInvoice.invoiceNumber,
              ...activeInvoice.items.map((i) => i.productName),
            ].filter(Boolean))
          ),
        }));
      } else if (imageFiles.length > 0) {
        fileType = 'images';
        fileName =
          imageFiles.length === 1
            ? imageFiles[0].name
            : `${imageFiles.length} brochure pages`;
        setBrochureUploadPct(10);
        setBrochureUploadStage(`Uploading ${imageFiles.length} photo(s)...`);
        pages = [];
        for (let idx = 0; idx < imageFiles.length; idx++) {
          const imgFile = imageFiles[idx];
          const dataUrl = await readImageFileAsDataUrl(imgFile);
          pages.push({
            pageNumber: idx + 1,
            title:
              imgFile.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() ||
              `Page ${idx + 1}`,
            subtitle: `${activeInvoice.supplierName || 'Supplier'} · ${activeInvoice.invoiceNumber}`,
            imageUrl: dataUrl,
            layoutType: 'uploaded-image' as const,
            hotspots: [],
            searchKeywords: [
              activeInvoice.supplierName,
              activeInvoice.invoiceNumber,
            ].filter(Boolean),
          });
          setBrochureUploadPct(Math.round(((idx + 1) / imageFiles.length) * 100));
          setBrochureUploadStage(`Uploaded photo ${idx + 1} of ${imageFiles.length}...`);
        }
      }

      if (pages.length === 0) {
        setBrochureUploadPct(null);
        setBrochureUploadStage(null);
        return;
      }

      const newBrochure: Brochure = {
        id: `BR-INV-${Date.now().toString().slice(-6)}`,
        title:
          brochureTitleDraft.trim() ||
          `${activeInvoice.supplierName || 'Supplier'} · ${activeInvoice.invoiceNumber}`,
        supplierName: activeInvoice.supplierName || 'Supplier',
        category: brochureCategoryDraft || categories[0]?.name || 'Planters & Pots',
        description: `Uploaded directly from Purchase Invoice ${activeInvoice.invoiceNumber} (${formatDateDisplay(activeInvoice.invoiceDate)}).`,
        status: 'Active',
        pageCount: pages.length,
        totalCatalogueItems: activeInvoice.items.filter((i) => i.include).length,
        coverImage: pages[0]?.imageUrl,
        uploadedAt: new Date().toISOString(),
        fileType,
        fileName,
        pages,
      };

      const nextBrochures = [newBrochure, ...brochures];
      setBrochures(nextBrochures);
      saveBrochures(nextBrochures);

      const nextIds = Array.from(
        new Set([...(activeInvoice.linkedBrochureIds || []), newBrochure.id])
      );
      persistInvoices(
        invoices.map((inv) =>
          inv.id === activeInvoice.id ? { ...inv, linkedBrochureIds: nextIds } : inv
        )
      );
      syncBrochuresToMatchedInvoiceProducts(activeInvoice, nextIds);
      setSelectedBrochurePreviewId(newBrochure.id);
      setBrochureUploadPct(100);
      setBrochureUploadStage(`Uploaded ${pages.length} page${pages.length === 1 ? '' : 's'} · 100%`);
      setBrochureUploadedToast({
        title: 'Brochure is uploaded',
        detail: `${newBrochure.title} (${pages.length} page${pages.length === 1 ? '' : 's'})`,
      });
    } catch {
      setBrochureUploadPct(null);
      setBrochureUploadStage(null);
    } finally {
      setIsUploadingBrochure(false);
    }
  };

  const handleOpenInProductGallery = (invoiceId: string) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('invoice', invoiceId);
      url.searchParams.delete('collection');
      url.searchParams.delete('brochure');
      url.searchParams.delete('product');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
    setShowInvoiceGalleryModal(false);
    setShowInvoiceBrochureModal(false);
    setActiveTab('product-gallery');
  };

  const mapInvoiceLinesToShareItems = (
    lines: PurchaseInvoiceLineItem[]
  ): ShareableProductItem[] =>
    lines.map((item) => {
      const catObj = categories.find((c) => c.id === item.categoryId);
      const subObj = catObj?.subcategories.find((s) => s.id === item.subcategoryId);
      const linkedProd = item.matchedProductId
        ? products.find((p) => p.id === item.matchedProductId)
        : undefined;
      const imgs =
        (item.images?.length || 0) > 0 ? item.images || [] : linkedProd?.images || [];
      return {
        id: linkedProd?.id || item.lineId,
        name: item.productName || 'Product',
        sku: item.productCode,
        categoryLabel: subObj
          ? `${catObj?.name || ''} › ${subObj.name}`
          : catObj?.name,
        size: item.size,
        color: item.color,
        variety: item.variety,
        availability: linkedProd?.availability || 'In Stock',
        retailPrice: item.retailPrice || linkedProd?.retailRate || linkedProd?.price,
        wholesalePrice: item.wholesalePrice || linkedProd?.wholesaleRate,
        gstPercent: item.gstPercent,
        taxInclusive: item.sellingTaxInclusive,
        productUrl: linkedProd
          ? `${window.location.origin}${window.location.pathname}?product=${encodeURIComponent(
              linkedProd.id
            )}`
          : undefined,
        images: imgs.map((im) => ({
          id: im.id,
          dataUrl: im.dataUrl,
          caption: im.caption,
        })),
      };
    });

  const handleDownloadInvoicePdf = async (
    targetInvoice: PurchaseInvoice,
    overrides?: {
      includeCostColumns?: boolean;
      includeProductImages?: boolean;
    }
  ) => {
    if (isGeneratingPdfId) return;
    setIsGeneratingPdfId(targetInvoice.id);
    try {
      const fileName = await exportPurchaseInvoicePdf({
        invoice: targetInvoice,
        categories,
        products,
        brochures,
        priceViewOption,
        gstViewMode,
        includeCostColumns:
          overrides?.includeCostColumns ?? pdfIncludeCostColumns,
        includeProductImages:
          overrides?.includeProductImages ?? pdfIncludePhotos,
      });
      setPdfDownloadedToast(`Downloaded ${fileName}`);
      window.setTimeout(() => {
        setPdfDownloadedToast((prev) =>
          prev === `Downloaded ${fileName}` ? null : prev
        );
      }, 4000);
    } catch (err) {
      console.error('Failed to generate invoice PDF:', err);
      setExtractError(
        err instanceof Error ? err.message : 'Unable to generate invoice PDF.'
      );
    } finally {
      setIsGeneratingPdfId(null);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto pb-12">
      <ProductOperationsHeader
        currentScreen="purchase-invoices"
        title="Purchase Invoices & AI Extraction"
        subtitle="Upload supplier bills (PDF, image, or Excel), verify product matches, calculate landed costs with GST accuracy, set retail/wholesale prices, and update stock."
        draftInvoiceCount={draftInvoiceCount}
        storedInvoicesCount={invoices.length}
        totalProductsCount={products.length}
        totalBatchesCount={batchesCount}
        needsPhotoCount={needsPhotoCount}
        rightActions={
          <>
            <button
              type="button"
              onClick={handleLoadSampleInvoice}
              className="px-3.5 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-xs font-bold text-[#4b4640] transition-colors whitespace-nowrap shrink-0"
            >
              Load Sample INV-2026-048
            </button>
            <button
              type="button"
              onClick={handleCreateBlankManualInvoice}
              className="px-4 py-2 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Manual Invoice</span>
            </button>
          </>
        }
      />

      {pdfDownloadedToast && (
        <div className="mb-4 px-4 py-2.5 rounded-full bg-[#111115] text-white text-xs font-bold flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2">
            <FileDown className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{pdfDownloadedToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setPdfDownloadedToast(null)}
            className="p-1 rounded-lg hover:bg-white/10 text-white/75"
            title="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {confirmBanner && (
        <div className="mb-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-950 space-y-0.5">
              <div className="font-extrabold">
                Invoice {confirmBanner.invoiceNumber} Confirmed — Inventory &amp; Price History Updated
              </div>
              <div className="text-emerald-800">
                Created {confirmBanner.createdCount} new master product(s) (image optional) · Updated{' '}
                {confirmBanner.updatedCount} existing product(s) · Logged {confirmBanner.batchesCount}{' '}
                immutable purchase batch record(s).
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('product-master')}
              className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-xs font-bold hover:bg-emerald-100 whitespace-nowrap"
            >
              Open Product Master
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('price-history')}
              className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-xs font-bold hover:bg-emerald-100 whitespace-nowrap"
            >
              View Price History
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('product-gallery')}
              className="px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 whitespace-nowrap"
            >
              Add Images in Gallery
            </button>
          </div>
        </div>
      )}

      {/* Top Grid: Compact Full-Width Upload Bar + Spacious Full-Width Invoice Register */}
      <div className="flex flex-col gap-4 mb-5">
        {/* Section 1: Upload Supplier Purchase Invoice (Compact Horizontal Dropzone) */}
        <div className="bg-white rounded-[26px] border border-[#ebe4d8] p-3.5 sm:p-4 space-y-3 shadow-2xs">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              if (!isExtracting) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (!isExtracting) {
                void handleInvoiceFileUpload(e.dataTransfer.files);
              }
            }}
            className={`w-full border-2 border-dashed rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
              isExtracting
                ? 'border-amber-300 bg-[#fbf3e1]/50 cursor-wait opacity-90'
                : isDragging
                ? 'border-emerald-600 bg-emerald-50/50 cursor-pointer'
                : 'border-[#ddd4c6] bg-[#faf7f2]/80 hover:bg-[#f5efe6] cursor-pointer'
            }`}
          >
            <input
              type="file"
              accept=".pdf,image/*,.xlsx,.xls,.csv"
              onChange={(e) => {
                const selectedFiles = e.target.files;
                void handleInvoiceFileUpload(selectedFiles);
                e.target.value = '';
              }}
              className="hidden"
              disabled={isExtracting}
            />

            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-2xl bg-white border border-[#e6dccb] text-[#57534e] flex items-center justify-center shrink-0 shadow-2xs">
                {isExtracting ? (
                  <Sparkles className="w-5 h-5 text-amber-700 animate-pulse" />
                ) : (
                  <Upload className="w-5 h-5" />
                )}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#1e1e24] truncate">
                  {isExtracting
                    ? extractStatusText || 'Extracting invoice line items...'
                    : 'Upload Supplier Purchase Invoice'}
                </div>
                <div className="text-xs text-[#78716c] truncate">
                  {isExtracting
                    ? 'Parsing supplier, codes, sizes, GST & rates'
                    : 'Drop PDF, JPG/PNG, or Excel/CSV bill here — products can be created without images'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#ebe4d8] text-[11px] font-semibold text-[#6b655e]">
                <FileText className="w-3 h-3" />
                <span>PDF</span>
                <span aria-hidden="true">·</span>
                <ImageIcon className="w-3 h-3" />
                <span>Image</span>
                <span aria-hidden="true">·</span>
                <FileSpreadsheet className="w-3 h-3" />
                <span>Excel</span>
              </span>
              <span className="px-4 py-2 rounded-full bg-[#111115] text-white text-xs font-bold whitespace-nowrap shadow-2xs">
                {isExtracting ? 'Processing...' : 'Browse File'}
              </span>
            </div>
          </label>

          {/* Compact Process Pipeline Steps */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#6b655e]">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                {
                  key: 'upload',
                  label: '1. Upload Bill',
                  active:
                    uploadProgress?.stage === 'reading' ||
                    uploadProgress?.stage === 'rendering',
                  done:
                    uploadProgress?.stage === 'extracting' ||
                    uploadProgress?.stage === 'matching' ||
                    uploadProgress?.stage === 'done',
                },
                {
                  key: 'extract',
                  label: '2. AI Extract',
                  active: uploadProgress?.stage === 'extracting',
                  done:
                    uploadProgress?.stage === 'matching' ||
                    uploadProgress?.stage === 'done',
                },
                {
                  key: 'match',
                  label: '3. Match & Landed Cost',
                  active: uploadProgress?.stage === 'matching',
                  done: uploadProgress?.stage === 'done',
                },
                {
                  key: 'confirm',
                  label: '4. Review & Confirm Stock',
                  active:
                    !isExtracting &&
                    Boolean(activeInvoice && activeInvoice.status === 'Draft Review'),
                  done: Boolean(activeInvoice && activeInvoice.status === 'Confirmed'),
                },
              ].map((step, idx) => (
                <React.Fragment key={step.key}>
                  {idx > 0 && (
                    <ArrowRight className="w-3 h-3 text-[#c7bdb0] shrink-0" />
                  )}
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border font-bold transition-colors ${
                      step.active
                        ? 'bg-[#fbf3e1] border-[#ecdab1] text-[#6b5122]'
                        : step.done
                        ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
                        : 'bg-[#faf7f2] border-[#ebe4d8] text-[#78716c]'
                    }`}
                  >
                    {step.done && <Check className="w-3 h-3 shrink-0" />}
                    <span>{step.label}</span>
                  </span>
                </React.Fragment>
              ))}
            </div>
            {activeInvoice && (
              <span className="text-[11px] font-semibold text-[#57534e]">
                Active: <strong className="text-[#1e1e24]">{activeInvoice.invoiceNumber}</strong> (
                {activeInvoice.status})
              </span>
            )}
          </div>

          {/* Mini Document Upload & Extraction Progress Bar */}
          {uploadProgress && (
            <div
              className={`rounded-xl border px-3 py-2 space-y-1.5 transition-colors ${
                uploadProgress.stage === 'error'
                  ? 'bg-rose-50/70 border-rose-200'
                  : uploadProgress.stage === 'done'
                  ? 'bg-[#e9f7ee]/75 border-[#bee2cc]'
                  : 'bg-[#fbf3e1]/65 border-[#ecdab1]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full bg-white border flex items-center justify-center shrink-0 ${
                      uploadProgress.stage === 'error'
                        ? 'border-rose-200 text-rose-700'
                        : uploadProgress.stage === 'done'
                        ? 'border-[#bee2cc] text-[#1d5235]'
                        : 'border-[#ecdab1] text-[#755318]'
                    }`}
                  >
                    {uploadProgress.fileKind === 'excel' ? (
                      <FileSpreadsheet className="w-3 h-3" />
                    ) : uploadProgress.fileKind === 'image' ? (
                      <ImageIcon className="w-3 h-3" />
                    ) : (
                      <FileText className="w-3 h-3" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-[#1e1e24] truncate">
                      {uploadProgress.fileName}
                    </div>
                    <div className="text-[10px] text-[#6b655e] flex items-center gap-1.5">
                      <span>{uploadProgress.fileSizeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          uploadProgress.stage === 'error'
                            ? 'text-rose-700'
                            : uploadProgress.stage === 'done'
                            ? 'text-[#1d5235]'
                            : 'text-[#755318]'
                        }`}
                      >
                        {uploadProgress.stage === 'reading' && 'Uploading document...'}
                        {uploadProgress.stage === 'rendering' && 'Preparing document pages...'}
                        {uploadProgress.stage === 'extracting' && 'Extracting invoice items...'}
                        {uploadProgress.stage === 'matching' && 'Matching products & taxes...'}
                        {uploadProgress.stage === 'done' && 'Document extracted & ready'}
                        {uploadProgress.stage === 'error' && 'Upload failed'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                      uploadProgress.stage === 'error'
                        ? 'bg-rose-100 text-rose-800'
                        : uploadProgress.stage === 'done'
                        ? 'bg-white text-[#1d5235] border border-[#bee2cc]'
                        : 'bg-white text-[#6b5122] border border-[#ecdab1]'
                    }`}
                  >
                    {uploadProgress.percent}%
                  </span>
                  {(uploadProgress.stage === 'done' || uploadProgress.stage === 'error') && (
                    <button
                      type="button"
                      onClick={() => setUploadProgress(null)}
                      className="p-0.5 rounded-full text-[#78716c] hover:text-[#1e1e24] hover:bg-white/80"
                      title="Dismiss upload progress"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="h-1.5 w-full rounded-full bg-white/90 border border-[#ebe4d8]/80 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    uploadProgress.stage === 'error'
                      ? 'bg-rose-500'
                      : uploadProgress.stage === 'done'
                      ? 'bg-emerald-600'
                      : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.max(4, Math.min(100, uploadProgress.percent))}%` }}
                />
              </div>
            </div>
          )}

          {extractError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{extractError}</span>
              </div>
              <button
                type="button"
                onClick={() => setExtractError(null)}
                className="p-0.5 rounded-full text-rose-700 hover:bg-rose-100 shrink-0"
                title="Dismiss error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Section 2: Simplified Stored Invoices Bar */}
        <div className="bg-white rounded-[26px] border border-[#ebe4d8] px-4 py-3 sm:px-5 sm:py-3.5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0">
                <Archive className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#1e1e24] leading-tight">
                  Stored Invoices
                </div>
                <div className="text-xs text-[#78716c] truncate tabular-nums">
                  {invoices.length} saved · {formatRupee(vaultSummary.totalValue)}
                  {vaultSummary.draftsCount > 0 ? ` · ${vaultSummary.draftsCount} draft` : ''}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {invoices.length > 0 && (
                <select
                  value={activeInvoice?.id || ''}
                  onChange={(e) => handleOpenInvoiceReview(e.target.value, false)}
                  aria-label="Switch active working invoice"
                  className="px-3 py-1.5 rounded-full border border-[#e5ddd0] bg-[#faf7f2] hover:bg-white text-xs font-bold text-[#1e1e24] outline-none max-w-[220px]"
                >
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} · {inv.supplierName}
                    </option>
                  ))}
                </select>
              )}

              {activeInvoice && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSupplierControls(true);
                      handleOpenInvoiceReview(activeInvoice.id, true);
                    }}
                    className={EDIT_CIRCLE_BTN}
                    title={`Edit ${activeInvoice.invoiceNumber}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmInvoice(activeInvoice)}
                    className={DELETE_CIRCLE_BTN}
                    title={`Delete ${activeInvoice.invoiceNumber}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('uploaded-invoices')}
                className="px-4 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-2xs"
              >
                <span>Open All ({invoices.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full Purchase Invoice Review Workspace */}
      {activeInvoice && (
        <div ref={reviewWorkspaceRef} className="space-y-4 scroll-mt-4">
          {/* Top Pastel KPI Row Container (matches screenshot top strip) */}
          <div className="bg-white rounded-[26px] border border-[#ebe4d8] p-3.5 sm:p-4 shadow-2xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* KPI 1: Cream/Gold - Items */}
              <div className="rounded-[20px] bg-[#fbf3e1] border border-[#ecdab1] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-full bg-white border border-[#ecdab1]/70 text-[#755318] flex items-center justify-center shadow-2xs">
                    <Layers className="w-4 h-4" />
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#9a7432]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#5e481b]">Invoice Items</div>
                  <div className="text-2xl font-black text-[#1e1e24] tabular-nums tracking-tight mt-0.5">
                    {includedStats.itemsCount}
                  </div>
                  <div className="text-[11px] text-[#7c6131] mt-0.5 truncate">
                    {uncertainCount > 0
                      ? `${uncertainCount} match check pending`
                      : 'Active extracted SKUs'}
                  </div>
                </div>
              </div>

              {/* KPI 2: Sky Blue - Quantity */}
              <div className="rounded-[20px] bg-[#eef5fc] border border-[#cddff2] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-full bg-white border border-[#cddff2]/80 text-[#1d4d7a] flex items-center justify-center shadow-2xs">
                    <Package className="w-4 h-4" />
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#43729e]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#1d4870]">Total Quantity</div>
                  <div className="text-2xl font-black text-[#142538] tabular-nums tracking-tight mt-0.5">
                    {includedStats.totalQty}
                  </div>
                  <div className="text-[11px] text-[#35628c] mt-0.5 truncate">
                    Showroom + Warehouse units
                  </div>
                </div>
              </div>

              {/* KPI 3: Soft Peach - Invoice Value */}
              <div className="rounded-[20px] bg-[#fdf0e8] border border-[#f0d1be] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-full bg-white border border-[#f0d1be]/80 text-[#8a3a18] flex items-center justify-center shadow-2xs">
                    <IndianRupee className="w-4 h-4" />
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#a85734]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#6e2d18]">Invoice Value</div>
                  <div className="text-2xl font-black text-[#2a120a] tabular-nums tracking-tight mt-0.5">
                    {formatRupee(activeInvoice.grandInvoiceTotal)}
                  </div>
                  <div className="text-[11px] text-[#8a472e] mt-0.5 truncate">
                    Incl. GST &amp; supplier bill total
                  </div>
                </div>
              </div>

              {/* KPI 4: Mint Green - Landed Inventory (Without Tax) */}
              <div className="rounded-[20px] bg-[#e9f7ee] border border-[#bee2cc] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="w-8 h-8 rounded-full bg-white border border-[#bee2cc]/80 text-[#1d5235] flex items-center justify-center shadow-2xs">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#377853]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#1d5235]">
                    Landed Inventory (Without Tax)
                  </div>
                  <div className="text-2xl font-black text-[#122b1d] tabular-nums tracking-tight mt-0.5">
                    {formatRupee(activeInvoice.totalLandedInventoryCost)}
                  </div>
                  <div className="text-[11px] text-[#286342] mt-0.5 truncate tabular-nums">
                    Without Tax Amt: {formatRupee(activeInvoice.subtotalTaxable)} · Excl. ITC
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Lower Operations Summary Card (matches screenshot main container) */}
          <div className="bg-white rounded-[26px] border border-[#ebe4d8] p-4 sm:p-6 space-y-5 shadow-2xs">
            {/* Summary Header with Mint Icon, Inline Status Pills & Action Pills */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-[#f0ece5]">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0 mt-0.5">
                  <Receipt className="w-5 h-5" />
                </span>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24] tracking-tight">
                      {activeInvoice.supplierName || 'Unnamed Supplier'}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold tabular-nums">
                      {activeInvoice.invoiceNumber}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
                        isReadOnly ? 'text-[#1d5235]' : 'text-[#8a5310]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isReadOnly ? 'bg-emerald-600' : 'bg-amber-500'
                        }`}
                      />
                      {activeInvoice.status}
                    </span>
                    {(() => {
                      const activePay: InvoicePaymentStatus =
                        activeInvoice.paymentStatus || 'Pending';
                      const pillCls =
                        activePay === 'Paid'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : activePay === 'Overdue'
                          ? 'bg-rose-50 border-rose-200 text-rose-800'
                          : 'bg-amber-50 border-amber-200 text-amber-800';
                      const dotCls =
                        activePay === 'Paid'
                          ? 'bg-emerald-600'
                          : activePay === 'Overdue'
                          ? 'bg-rose-600'
                          : 'bg-amber-500';
                      return (
                        <div className="inline-flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${pillCls}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${dotCls}`} />
                            <span>Payment: {activePay}</span>
                          </span>
                          <div className="inline-flex items-center p-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                            {(['Paid', 'Pending', 'Overdue'] as const).map((opt) => {
                              const isAct = activePay === opt;
                              const actCls =
                                opt === 'Paid'
                                  ? 'bg-emerald-600 text-white'
                                  : opt === 'Overdue'
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-500 text-white';
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    handleChangePaymentStatus(activeInvoice.id, opt)
                                  }
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors ${
                                    isAct
                                      ? actCls
                                      : 'text-[#6b655e] hover:text-[#1e1e24]'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                  <p className="text-xs text-[#6b655e] truncate">
                    Purchase invoice review · {formatDateDisplay(activeInvoice.invoiceDate)}
                    {activeInvoice.sourceFileName ? ` · Source: ${activeInvoice.sourceFileName}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <span className="px-2.5 py-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[10px] font-bold text-[#57534e] whitespace-nowrap">
                  Exp:{' '}
                  <strong className="text-[#1e1e24]">
                    {activeInvoice.expenseAllocationMethod === 'by_quantity'
                      ? 'By Qty'
                      : 'By Value'}
                  </strong>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full border text-[10px] font-bold whitespace-nowrap ${
                    activeInvoice.isGstRecoverableDefault
                      ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
                      : 'bg-[#fdf0e8] border-[#f0d1be] text-[#8a3a18]'
                  }`}
                >
                  {activeInvoice.isGstRecoverableDefault ? 'GST: ITC Credit' : 'GST: In Cost'}
                </span>
                {(activeInvoice.dynamicFields?.length || 0) > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] text-[10px] font-bold whitespace-nowrap">
                    {activeInvoice.dynamicFields?.length} Invoice Field
                    {activeInvoice.dynamicFields?.length === 1 ? '' : 's'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowSupplierControls((v) => !v)}
                  className="px-3 py-1 rounded-full bg-white hover:bg-[#f5efe6] border border-[#ebe4d8] text-[#1e1e24] text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>{showSupplierControls ? 'Hide Controls' : 'Invoice Controls'}</span>
                </button>
              </div>
            </div>

            {/* Collapsible Supplier Details & Freight/Expense Controls */}
            {showSupplierControls && (
              <div className="rounded-[22px] bg-[#fdfbf8] border border-[#ebe4d8] p-3.5 sm:p-4 text-xs space-y-3">
                {/* Row 1: Supplier & Bill Info */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1 min-w-0">
                    <label className="block text-[11px] font-bold text-[#57534e]">
                      Supplier Name
                    </label>
                    <input
                      type="text"
                      list="gn-suppliers-datalist"
                      disabled={isReadOnly}
                      value={activeInvoice.supplierName}
                      onChange={(e) =>
                        updateActiveInvoice((inv) => ({ ...inv, supplierName: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-semibold outline-none disabled:opacity-75"
                    />
                    <datalist id="gn-suppliers-datalist">
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.name} />
                      ))}
                    </datalist>
                  </div>

                  <div className="space-y-1 min-w-0">
                    <label className="block text-[11px] font-bold text-[#57534e]">
                      Invoice Number
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={activeInvoice.invoiceNumber}
                      onChange={(e) =>
                        updateActiveInvoice((inv) => ({ ...inv, invoiceNumber: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-semibold tabular-nums outline-none disabled:opacity-75"
                    />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <label className="block text-[11px] font-bold text-[#57534e]">
                      Invoice Date
                    </label>
                    <input
                      type="date"
                      disabled={isReadOnly}
                      value={activeInvoice.invoiceDate}
                      onChange={(e) =>
                        updateActiveInvoice((inv) => ({ ...inv, invoiceDate: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-semibold tabular-nums outline-none disabled:opacity-75"
                    />
                  </div>
                </div>

                {/* Row 2: Transport, Loading, Expenses %, Other Expenses */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <label className="block text-[11px] font-bold text-[#57534e]">
                        Transport (₹)
                      </label>
                      {activeInvoice.expenseInputMode === 'percent' && (
                        <span className="text-[10px] font-semibold text-[#78716c]">Auto from %</span>
                      )}
                    </div>
                    <input
                      type="number"
                      min={0}
                      disabled={isReadOnly}
                      value={activeInvoice.transportExpense}
                      onChange={(e) =>
                        updateActiveInvoice((inv) => ({
                          ...inv,
                          expenseInputMode: 'amount',
                          transportExpense: Number(e.target.value || 0),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-semibold tabular-nums outline-none disabled:opacity-75"
                    />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <label className="block text-[11px] font-bold text-[#57534e]">
                        Loading / Packing (₹)
                      </label>
                      {activeInvoice.expenseInputMode === 'percent' && (
                        <span className="text-[10px] font-semibold text-[#78716c]">By %</span>
                      )}
                    </div>
                    <input
                      type="number"
                      min={0}
                      disabled={isReadOnly}
                      value={activeInvoice.loadingOtherExpense}
                      onChange={(e) =>
                        updateActiveInvoice((inv) => ({
                          ...inv,
                          expenseInputMode: 'amount',
                          loadingOtherExpense: Number(e.target.value || 0),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-semibold tabular-nums outline-none disabled:opacity-75"
                    />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <label className="text-[11px] font-bold text-[#57534e]">
                        Expenses (%)
                      </label>
                      <span className="text-[10px] font-semibold text-[#78716c]">
                        {activeInvoice.expenseInputMode === 'percent' ? 'By %' : 'From ₹'}
                      </span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      step="0.1"
                      disabled={isReadOnly}
                      value={activeInvoice.expensePercent ?? 0}
                      onChange={(e) =>
                        updateActiveInvoice((inv) => ({
                          ...inv,
                          expenseInputMode: 'percent',
                          expensePercent: Math.max(0, Number(e.target.value || 0)),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-bold text-[#1e1e24] tabular-nums outline-none disabled:opacity-75"
                    />
                  </div>

                  {/* Other Expenses (Category) */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <label className="text-[11px] font-bold text-[#57534e] truncate">
                        Other Expenses{activeInvoice.expenseInputMode === 'percent' ? ' (By %)' : ''}
                      </label>
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={handleAddDynamicExpenseRow}
                          className="text-[10px] font-bold text-[#1d5235] hover:underline whitespace-nowrap shrink-0"
                          title="Add another expense category"
                        >
                          + Add
                        </button>
                      )}
                    </div>
                    {(() => {
                      const catExpenses: InvoiceCategoryExpense[] =
                        activeInvoice.otherExpensesByCategory || [];
                      const firstEntry = catExpenses[0] || {
                        id: 'oexp-default',
                        category: dynamicOtherExpenseCategories[0] || 'Other Expense',
                        amount: 0,
                      };
                      const totalOther = catExpenses.reduce(
                        (s, e) => s + (Number(e.amount) || 0),
                        0
                      );

                      if (catExpenses.length <= 1) {
                        if (creatingCatTarget === 'first' && !isReadOnly) {
                          return (
                            <div className="flex items-center gap-1 rounded-xl border border-[#1d5235] bg-white px-2.5 py-1.5">
                              <input
                                type="text"
                                autoFocus
                                value={customCatDraft}
                                onChange={(e) => setCustomCatDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSaveCustomExpenseCategory('first');
                                  } else if (e.key === 'Escape') {
                                    setCreatingCatTarget(null);
                                    setCustomCatDraft('');
                                  }
                                }}
                                placeholder="New category..."
                                className="w-full min-w-0 text-[11px] font-semibold text-[#1e1e24] bg-transparent outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveCustomExpenseCategory('first')}
                                className="p-1 rounded-lg bg-[#1d5235] text-white shrink-0"
                                title="Save category"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCreatingCatTarget(null);
                                  setCustomCatDraft('');
                                }}
                                className="p-1 rounded-lg text-[#6b655e] hover:bg-[#f5f0e8] shrink-0"
                                title="Cancel"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        }

                        const catOptions = dynamicOtherExpenseCategories.includes(
                          firstEntry.category
                        )
                          ? dynamicOtherExpenseCategories
                          : [firstEntry.category, ...dynamicOtherExpenseCategories];

                        return (
                          <div className="flex items-center rounded-xl border border-[#ece5db] bg-white overflow-hidden">
                            <select
                              disabled={isReadOnly}
                              value={firstEntry.category}
                              aria-label="Other expense category"
                              onChange={(e) => {
                                const nextCategory = e.target.value;
                                if (nextCategory === NEW_CATEGORY_SENTINEL) {
                                  setCreatingCatTarget('first');
                                  setCustomCatDraft('');
                                  return;
                                }
                                updateActiveInvoice((inv) => {
                                  const cur = inv.otherExpensesByCategory || [];
                                  if (cur.length === 0) {
                                    return {
                                      ...inv,
                                      expenseInputMode: 'amount',
                                      otherExpensesByCategory: [
                                        {
                                          id: `oexp-${Date.now()}`,
                                          category: nextCategory,
                                          amount: 0,
                                        },
                                      ],
                                    };
                                  }
                                  return {
                                    ...inv,
                                    expenseInputMode: 'amount',
                                    otherExpensesByCategory: cur.map((row, idx) =>
                                      idx === 0
                                        ? { ...row, category: nextCategory }
                                        : row
                                    ),
                                  };
                                });
                              }}
                              className="min-w-0 flex-1 px-2.5 py-2 bg-transparent text-[11px] font-semibold text-[#4b4640] border-r border-[#ece5db] outline-none disabled:opacity-75 truncate"
                            >
                              {catOptions.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                              {!isReadOnly && (
                                <option value={NEW_CATEGORY_SENTINEL}>
                                  + New Category...
                                </option>
                              )}
                            </select>
                            <input
                              type="number"
                              min={0}
                              disabled={isReadOnly}
                              value={firstEntry.amount}
                              aria-label="Other expense amount"
                              placeholder="₹0"
                              onChange={(e) => {
                                const amt = Math.max(0, Number(e.target.value || 0));
                                updateActiveInvoice((inv) => {
                                  const cur = inv.otherExpensesByCategory || [];
                                  if (cur.length === 0) {
                                    return {
                                      ...inv,
                                      expenseInputMode: 'amount',
                                      otherExpensesByCategory: [
                                        {
                                          id: `oexp-${Date.now()}`,
                                          category: firstEntry.category,
                                          amount: amt,
                                        },
                                      ],
                                    };
                                  }
                                  return {
                                    ...inv,
                                    expenseInputMode: 'amount',
                                    otherExpensesByCategory: cur.map((row, idx) =>
                                      idx === 0 ? { ...row, amount: amt } : row
                                    ),
                                  };
                                });
                              }}
                              className="w-20 sm:w-24 shrink-0 px-2.5 py-2 bg-transparent text-xs font-semibold tabular-nums text-[#1e1e24] outline-none disabled:opacity-75"
                            />
                          </div>
                        );
                      }

                      return (
                        <div className="px-3 py-2 rounded-xl border border-[#ece5db] bg-white font-bold text-[#1e1e24] tabular-nums flex items-center justify-between gap-2">
                          <span className="truncate">{formatRupee(totalOther)}</span>
                          <span className="text-[10px] font-semibold text-[#1d5235] shrink-0">
                            {catExpenses.length} items
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Multi-Category Breakdown (responsive grid when 2+ categories) */}
                {(activeInvoice.otherExpensesByCategory?.length || 0) > 1 && (
                  <div className="pt-2.5 border-t border-[#ece5db] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#57534e]">
                        Other Expenses Breakdown
                      </span>
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={handleAddDynamicExpenseRow}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-[#1d5235]/50 text-[#1d5235] hover:bg-[#e9f7ee] text-[11px] font-bold transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          Add Category
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {(activeInvoice.otherExpensesByCategory || []).map((entry) => {
                        const rowCats = dynamicOtherExpenseCategories.includes(
                          entry.category
                        )
                          ? dynamicOtherExpenseCategories
                          : [entry.category, ...dynamicOtherExpenseCategories];
                        const isEditingRowCat = creatingCatTarget === entry.id;

                        return (
                          <div
                            key={entry.id}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-[#e5ddd0] min-w-0"
                          >
                            {isEditingRowCat && !isReadOnly ? (
                              <div className="flex items-center gap-1 flex-1 min-w-0">
                                <input
                                  type="text"
                                  autoFocus
                                  value={customCatDraft}
                                  onChange={(e) => setCustomCatDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveCustomExpenseCategory(entry.id);
                                    } else if (e.key === 'Escape') {
                                      setCreatingCatTarget(null);
                                      setCustomCatDraft('');
                                    }
                                  }}
                                  placeholder="New category..."
                                  className="min-w-0 flex-1 px-1.5 py-0.5 rounded-lg border border-[#1d5235] text-[11px] font-semibold text-[#1e1e24] outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveCustomExpenseCategory(entry.id)}
                                  className="p-1 rounded-md bg-[#1d5235] text-white shrink-0"
                                  title="Save category"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCreatingCatTarget(null);
                                    setCustomCatDraft('');
                                  }}
                                  className="p-1 rounded-md text-[#6b655e] hover:bg-[#f5f0e8] shrink-0"
                                  title="Cancel"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <select
                                disabled={isReadOnly}
                                value={entry.category}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === NEW_CATEGORY_SENTINEL) {
                                    setCreatingCatTarget(entry.id);
                                    setCustomCatDraft('');
                                    return;
                                  }
                                  updateActiveInvoice((inv) => ({
                                    ...inv,
                                    expenseInputMode: 'amount',
                                    otherExpensesByCategory: (
                                      inv.otherExpensesByCategory || []
                                    ).map((row) =>
                                      row.id === entry.id ? { ...row, category: val } : row
                                    ),
                                  }));
                                }}
                                className="min-w-0 flex-1 text-[11px] font-semibold text-[#262422] bg-transparent outline-none disabled:opacity-75 truncate"
                              >
                                {rowCats.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {cat}
                                  </option>
                                ))}
                                {!isReadOnly && (
                                  <option value={NEW_CATEGORY_SENTINEL}>
                                    + New Category...
                                  </option>
                                )}
                              </select>
                            )}
                            <span className="text-[#8a7d6d] text-[11px] shrink-0">₹</span>
                            <input
                              type="number"
                              min={0}
                              disabled={isReadOnly}
                              value={entry.amount}
                              onChange={(e) => {
                                const amt = Math.max(0, Number(e.target.value || 0));
                                updateActiveInvoice((inv) => ({
                                  ...inv,
                                  expenseInputMode: 'amount',
                                  otherExpensesByCategory: (
                                    inv.otherExpensesByCategory || []
                                  ).map((row) =>
                                    row.id === entry.id ? { ...row, amount: amt } : row
                                  ),
                                }));
                              }}
                              className="w-20 shrink-0 px-1.5 py-0.5 rounded-lg border border-[#ebe4d8] bg-[#faf7f2] text-xs font-bold tabular-nums text-[#1e1e24] outline-none disabled:opacity-75"
                            />
                            {!isReadOnly && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateActiveInvoice((inv) => ({
                                    ...inv,
                                    expenseInputMode: 'amount',
                                    otherExpensesByCategory: (
                                      inv.otherExpensesByCategory || []
                                    ).filter((row) => row.id !== entry.id),
                                  }))
                                }
                                className="p-0.5 rounded-full text-[#9b2c43] hover:bg-[#fdecef] shrink-0"
                                title={`Remove ${entry.category}`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Dynamic Supplier Metadata, Notes & Custom Invoice Fields */}
                <div className="pt-2.5 border-t border-[#ece5db] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowInvoiceMetaDetails((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white hover:bg-[#fbf3e1] border border-[#e5ddd0] text-[11px] font-bold text-[#4e4842] transition-colors"
                      >
                        <Building2 className="w-3 h-3 text-[#6b5122]" />
                        <span>
                          {showInvoiceMetaDetails
                            ? 'Hide Supplier GSTIN / Notes'
                            : 'Supplier GSTIN, Contact & Notes'}
                        </span>
                        {showInvoiceMetaDetails ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>

                      <span className="text-[11px] font-bold text-[#6b5122]">
                        Invoice Dynamic Fields ({activeInvoice.dynamicFields?.length || 0})
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddInvoiceDynamicField()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white hover:bg-[#e9f7ee] border border-[#e5ddd0] text-[#1d5235] text-[11px] font-bold transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Invoice Field</span>
                    </button>
                  </div>

                  {showInvoiceMetaDetails && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <div className="space-y-1 min-w-0">
                        <label className="block text-[10px] font-bold text-[#57534e]">
                          Supplier GSTIN
                        </label>
                        <input
                          type="text"
                          value={activeInvoice.supplierGstin || ''}
                          placeholder="e.g. 29ABCDE1234F1Z5"
                          onChange={(e) =>
                            updateInvoiceMetadata({ supplierGstin: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-white text-[11px] font-semibold uppercase tabular-nums outline-none"
                        />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <label className="block text-[10px] font-bold text-[#57534e]">
                          Supplier City
                        </label>
                        <input
                          type="text"
                          value={activeInvoice.supplierCity || ''}
                          placeholder="City / State"
                          onChange={(e) =>
                            updateInvoiceMetadata({ supplierCity: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-white text-[11px] font-semibold outline-none"
                        />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <label className="block text-[10px] font-bold text-[#57534e]">
                          Supplier Phone
                        </label>
                        <input
                          type="text"
                          value={activeInvoice.supplierPhone || ''}
                          placeholder="Phone / Contact"
                          onChange={(e) =>
                            updateInvoiceMetadata({ supplierPhone: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-white text-[11px] font-semibold tabular-nums outline-none"
                        />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <label className="block text-[10px] font-bold text-[#57534e]">
                          Invoice Notes / Terms
                        </label>
                        <input
                          type="text"
                          value={activeInvoice.notes || ''}
                          placeholder="Transport LR, payment terms..."
                          onChange={(e) =>
                            updateInvoiceMetadata({ notes: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-xl border border-[#ece5db] bg-white text-[11px] outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {(activeInvoice.dynamicFields?.length || 0) > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {(activeInvoice.dynamicFields || []).map((df) => (
                        <div
                          key={df.id}
                          className="grid grid-cols-[1fr_1.2fr_auto] items-center gap-1.5 rounded-xl bg-white border border-[#e5ddd0] px-2 py-1.5"
                        >
                          <input
                            type="text"
                            value={df.label}
                            placeholder="Field (e.g. E-Way Bill)"
                            onChange={(e) =>
                              handleUpdateInvoiceDynamicField(df.id, {
                                label: e.target.value,
                              })
                            }
                            className="min-w-0 px-1.5 py-0.5 rounded-lg border border-[#ece5db] bg-[#faf7f2] text-[11px] font-bold text-[#5c4b37] outline-none"
                          />
                          <input
                            type="text"
                            value={df.value}
                            placeholder="Value"
                            onChange={(e) =>
                              handleUpdateInvoiceDynamicField(df.id, {
                                value: e.target.value,
                              })
                            }
                            className="min-w-0 px-1.5 py-0.5 rounded-lg border border-[#ece5db] bg-white text-[11px] text-[#1e1e24] outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveInvoiceDynamicField(df.id)}
                            title="Remove invoice field"
                            className="w-6 h-6 rounded-full hover:bg-[#fdecef] text-[#9b2c43] inline-flex items-center justify-center shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tax & Landed Cost Breakdown + Quick Bulk Markup (div:nth-of-type(3) > div:nth-of-type(3)) */}
            <div className="rounded-[24px] bg-[#fdfbf8] border border-[#ebe4d8] p-4 sm:p-5 space-y-4 text-xs">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-2xl bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] flex items-center justify-center shrink-0">
                    <Calculator className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-extrabold text-[#1e1e24] text-sm">
                      Tax &amp; Landed Cost Breakdown
                    </div>
                    <div className="text-[11px] text-[#6b655e]">
                      Landed Cost = Taxable Base + Non-Claimable GST + Freight &amp; Packing (ITC excluded)
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {isReadOnly && (
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#faf7f2] border border-[#e5ddd0] text-[10px] font-bold text-[#6b655e] whitespace-nowrap"
                      title="Confirmed invoices lock costs, GST ITC, and allocation. Selling prices remain editable."
                    >
                      <Lock className="w-3 h-3" />
                      <span>Costs Locked</span>
                    </span>
                  )}

                  <div className="inline-flex items-center p-0.5 rounded-full bg-white border border-[#ebe4d8]">
                    {(
                      [
                        { id: 'by_value', label: 'Alloc: By Value' },
                        { id: 'by_quantity', label: 'Alloc: By Qty' },
                      ] as Array<{ id: ExpenseAllocationMethod; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isReadOnly}
                        onClick={() =>
                          updateActiveInvoice((inv) => ({
                            ...inv,
                            expenseAllocationMethod: opt.id,
                          }))
                        }
                        title={
                          isReadOnly
                            ? 'Confirmed invoice allocation is locked'
                            : 'Switch expense distribution method across items'
                        }
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors whitespace-nowrap disabled:opacity-55 disabled:cursor-not-allowed ${
                          activeInvoice.expenseAllocationMethod === opt.id
                            ? 'bg-[#f1edfc] text-[#482a82]'
                            : 'text-[#6b655e] hover:text-[#1e1e24]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center p-0.5 rounded-full bg-white border border-[#ebe4d8]">
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() =>
                        updateActiveInvoice((inv) => ({
                          ...inv,
                          isGstRecoverableDefault: true,
                          items: inv.items.map((it) => ({
                            ...it,
                            isGstRecoverable: true,
                          })),
                        }))
                      }
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors whitespace-nowrap disabled:opacity-55 disabled:cursor-not-allowed ${
                        activeInvoice.isGstRecoverableDefault
                          ? 'bg-[#e9f7ee] text-[#1d5235]'
                          : 'text-[#6b655e] hover:text-[#1d5235]'
                      }`}
                      title={
                        isReadOnly
                          ? 'Confirmed invoice GST ITC setting is locked'
                          : 'Set all invoice items to claim GST Input Tax Credit (exclude GST from landed cost)'
                      }
                    >
                      All ITC
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() =>
                        updateActiveInvoice((inv) => ({
                          ...inv,
                          isGstRecoverableDefault: false,
                          items: inv.items.map((it) => ({
                            ...it,
                            isGstRecoverable: false,
                          })),
                        }))
                      }
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors whitespace-nowrap disabled:opacity-55 disabled:cursor-not-allowed ${
                        !activeInvoice.isGstRecoverableDefault
                          ? 'bg-[#fdf0e8] text-[#8a3a18]'
                          : 'text-[#6b655e] hover:text-[#8a3a18]'
                      }`}
                      title={
                        isReadOnly
                          ? 'Confirmed invoice GST ITC setting is locked'
                          : 'Include purchase GST into unit landed cost for all items'
                      }
                    >
                      All Non-ITC
                    </button>
                  </div>

                  <span className="px-3 py-1 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold whitespace-nowrap">
                    Expenses {(activeInvoice.expensePercent ?? 0).toFixed(2).replace(/\.00$/, '')}% on base
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {/* Breakdown 1: Cream/Gold */}
                <div className="rounded-[18px] bg-[#fbf3e1] border border-[#ecdab1] p-3.5 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="w-7 h-7 rounded-full bg-white border border-[#ecdab1]/75 text-[#6b5122] flex items-center justify-center shadow-2xs">
                      <Receipt className="w-3.5 h-3.5" />
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#9a7432]" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-[#6b5122]">1. Taxable Base</div>
                    <div className="text-lg font-extrabold text-[#1e1e24] tabular-nums mt-0.5">
                      {formatRupee(activeInvoice.subtotalTaxable)}
                    </div>
                    <div className="text-[11px] text-[#7c6131]">Net value after discount</div>
                  </div>
                </div>

                {/* Breakdown 2: Mint Green */}
                <div className="rounded-[18px] bg-[#e9f7ee] border border-[#bee2cc] p-3.5 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="w-7 h-7 rounded-full bg-white border border-[#bee2cc]/80 text-[#1d5235] flex items-center justify-center shadow-2xs">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#377853]" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-[#1d5235]">2. Recoverable GST (ITC)</div>
                    <div className="text-lg font-extrabold text-[#122b1d] tabular-nums mt-0.5">
                      {formatRupee(includedStats.recoverableGst)}
                    </div>
                    <div className="text-[11px] text-[#286342]">Claimable credit · Not in cost</div>
                  </div>
                </div>

                {/* Breakdown 3: Soft Peach */}
                <div className="rounded-[18px] bg-[#fdf0e8] border border-[#f0d1be] p-3.5 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="w-7 h-7 rounded-full bg-white border border-[#f0d1be]/80 text-[#8a3a18] flex items-center justify-center shadow-2xs">
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#a85734]" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-[#6e2d18]">3. Non-Recoverable GST</div>
                    <div className="text-lg font-extrabold text-[#2a120a] tabular-nums mt-0.5">
                      {formatRupee(includedStats.nonRecoverableGst)}
                    </div>
                    <div className="text-[11px] text-[#8a472e]">Included in landed cost</div>
                  </div>
                </div>

                {/* Breakdown 4: Soft Lavender */}
                <div className="rounded-[18px] bg-[#f1edfc] border border-[#d6ccf2] p-3.5 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="w-7 h-7 rounded-full bg-white border border-[#d6ccf2]/80 text-[#482a82] flex items-center justify-center shadow-2xs">
                      <Truck className="w-3.5 h-3.5" />
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#6646a8]" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-[#482a82]">4. Addl. Expenses</div>
                    <div className="text-lg font-extrabold text-[#291352] tabular-nums mt-0.5 flex items-baseline gap-1.5">
                      <span>{formatRupee(activeInvoice.totalAdditionalExpenses)}</span>
                      <span className="text-xs font-bold text-[#5e3fa1]">
                        ({(activeInvoice.expensePercent ?? 0).toFixed(2).replace(/\.00$/, '')}%)
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5e4399]">Included in landed cost</div>
                  </div>
                </div>
              </div>

              {/* Dynamic Pricing & Landed Cost Profit Calculator (div:nth-of-type(3)) */}
              <div className="pt-3 border-t border-[#ebe4d8] space-y-2.5">
                {/* 1. Compact Header */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#4e4842]">
                    <Calculator className="w-3.5 h-3.5 text-[#1d5235] shrink-0" />
                    <span>Pricing &amp; Landed Profit</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#faf7f2] border border-[#e6dccb] text-[10px] font-bold text-[#6b5122] tabular-nums">
                      Landed {formatRupee(bulkMarkupPreview.totalLandedCost)} ({bulkMarkupPreview.matchedCount} items · {bulkMarkupPreview.totalQty}u)
                    </span>
                    {bulkAppliedNotice && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[10px] font-extrabold">
                        <span>{bulkAppliedNotice}</span>
                        {priceUndoSnapshot && priceUndoSnapshot.invoiceId === activeInvoice.id && (
                          <button
                            type="button"
                            onClick={handleUndoLastPriceChange}
                            className="underline font-black text-[#122b1d] hover:text-black"
                          >
                            Undo
                          </button>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex items-center gap-1">
                      <select
                        value={selectedMarkupPresetId}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) {
                            setSelectedMarkupPresetId('');
                            return;
                          }
                          if (val === '__save__') {
                            setIsSavingMarkupPreset(true);
                            return;
                          }
                          const found = markupPresets.find((p) => p.id === val);
                          if (found) {
                            setSelectedMarkupPresetId(found.id);
                            setBulkMarkupMode(found.mode);
                            setBulkMarkupBasis(found.basis);
                            setBulkMarkupRounding(found.rounding);
                            setBulkRetailMarkupPct(found.retailVal);
                            setBulkWholesaleMarkupPct(found.wholesaleVal);
                          }
                        }}
                        aria-label="Load or save pricing preset"
                        className="px-2.5 py-1 rounded-full border border-[#e5ddd0] bg-white text-[10px] font-bold text-[#3c352d] outline-none"
                      >
                        <option value="">Presets...</option>
                        {markupPresets.map((preset) => (
                          <option key={preset.id} value={preset.id}>
                            {preset.label}
                          </option>
                        ))}
                        <option value="__save__">+ Save Current Preset</option>
                      </select>

                      {selectedMarkupPresetId &&
                        markupPresets.some(
                          (p) => p.id === selectedMarkupPresetId && !p.isDefault
                        ) && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMarkupPreset(selectedMarkupPresetId)}
                            title="Delete selected custom preset"
                            className="p-1 rounded-full border border-[#f5c6d0] bg-[#fdecef] hover:bg-[#fadbe1] text-[#881d38]"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreserveMarginAfterGst((v) => !v)}
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-bold whitespace-nowrap transition-colors ${
                        preserveMarginAfterGst
                          ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
                          : 'bg-[#fdf0e8] border-[#f0d1be] text-[#8a3a18]'
                      }`}
                      title="Keep target Margin % net of Output GST on Tax-Inclusive items"
                    >
                      {preserveMarginAfterGst ? 'GST-Aware: ON' : 'Direct Rate'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowBulkCalcBreakdown((v) => !v)}
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-bold whitespace-nowrap transition-colors ${
                        showBulkCalcBreakdown || Object.keys(productMarkupRules).length > 0
                          ? 'bg-[#eef5fc] border-[#cddff2] text-[#1d4870]'
                          : 'bg-white hover:bg-[#eef5fc] border-[#e5ddd0] text-[#1d4870]'
                      }`}
                    >
                      Per-Product ({bulkMarkupPreview.perItemCalcs.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowDynamicRulesPanel((v) => !v)}
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-bold whitespace-nowrap transition-colors ${
                        showDynamicRulesPanel || categoryMarkupRules.length > 0
                          ? 'bg-[#f1edfc] border-[#d6ccf2] text-[#482a82]'
                          : 'bg-white hover:bg-[#f5efe6] border-[#e5ddd0] text-[#57534e]'
                      }`}
                    >
                      Categories{categoryMarkupRules.length > 0 ? ` (${categoryMarkupRules.length})` : ''}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowHowMarginCalcWorks((v) => !v)}
                      className={`px-2 py-1 rounded-full border text-[10px] font-bold whitespace-nowrap transition-colors ${
                        showHowMarginCalcWorks
                          ? 'bg-[#111115] border-[#111115] text-white'
                          : 'bg-[#faf7f2] hover:bg-[#fbf3e1] border-[#e6dccb] text-[#6b5122]'
                      }`}
                      title="Show plain-English cost & margin guide"
                    >
                      ? Guide
                    </button>
                  </div>
                </div>

                {/* Optional Formula Guide */}
                {showHowMarginCalcWorks && (
                  <div className="rounded-xl bg-white border border-[#ecdab1] p-2.5 text-[10px] text-[#4e4842] space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>
                        <strong className="text-[#1e1e24]">Purchase Cost:</strong> Supplier bill rate after discount
                      </span>
                      <span>
                        <strong className="text-[#1e1e24]">Landed Cost:</strong> Purchase + transport/expenses (+ Non-ITC GST)
                      </span>
                      <span>
                        <strong className="text-[#1e1e24]">Markup +%:</strong> Profit ÷ Cost
                      </span>
                      <span>
                        <strong className="text-[#1e1e24]">Margin %:</strong> Profit ÷ Ex-Tax Sale
                      </span>
                    </div>
                    {bulkMarkupPreview.perItemCalcs[0] && (() => {
                      const ex = bulkMarkupPreview.perItemCalcs[0];
                      return (
                        <div className="font-bold text-[#1d5235] tabular-nums">
                          Example ({ex.productName}): Cost {formatRupee(ex.basisCost)} → Retail {formatRupee(ex.estRetail)} ({ex.retailProfitUnit >= 0 ? 'Profit +' : 'Loss '}{formatRupee(ex.retailProfitUnit)}/u · {ex.retailMarkupPct >= 0 ? '+' : ''}{ex.retailMarkupPct}% on landed)
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Optional Save Preset Bar */}
                {isSavingMarkupPreset && (
                  <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-white border border-[#ecdab1]">
                    <input
                      type="text"
                      autoFocus
                      value={presetNameDraft}
                      onChange={(e) => setPresetNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveCustomMarkupPreset();
                        } else if (e.key === 'Escape') {
                          setIsSavingMarkupPreset(false);
                          setPresetNameDraft('');
                        }
                      }}
                      placeholder="Preset name (e.g. Festive +55/30)"
                      className="flex-1 min-w-[180px] px-2.5 py-1 rounded-lg border border-[#e5ddd0] text-[11px] font-semibold outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveCustomMarkupPreset}
                      className="px-3 py-1 rounded-full bg-[#1d5235] text-white text-[11px] font-bold"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSavingMarkupPreset(false);
                        setPresetNameDraft('');
                      }}
                      className="px-2.5 py-1 rounded-full bg-[#faf7f2] text-[#57534e] text-[11px] font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {/* 2. Clean Bulk Rule Row + Profit Calculator Card */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-extrabold text-[#6b655e] uppercase tracking-wide pr-0.5">
                        By Rule (Per-Item):
                      </span>
                      <select
                        value={bulkMarkupMode}
                        onChange={(e) => {
                          setBulkMarkupMode(e.target.value as BulkMarkupMode);
                          setSelectedMarkupPresetId('');
                        }}
                        aria-label="Pricing calculation mode"
                        className="px-2.5 py-1 rounded-full border border-[#e5ddd0] bg-white text-[11px] font-bold text-[#1e1e24] outline-none"
                      >
                        <option value="markup_pct">Markup +%</option>
                        <option value="margin_pct">Margin %</option>
                        <option value="fixed_add">Fixed +₹</option>
                      </select>

                      <select
                        value={bulkMarkupBasis}
                        onChange={(e) => {
                          setBulkMarkupBasis(e.target.value as BulkMarkupBasis);
                          setSelectedMarkupPresetId('');
                        }}
                        aria-label="Base cost reference"
                        className="px-2.5 py-1 rounded-full border border-[#e5ddd0] bg-white text-[11px] font-bold text-[#4e4842] outline-none"
                      >
                        <option value="landed">On Landed</option>
                        <option value="taxable_rate">On Taxable</option>
                        <option value="incl_gst_rate">On Incl. GST</option>
                      </select>

                      <select
                        value={bulkMarkupScope}
                        onChange={(e) => setBulkMarkupScope(e.target.value)}
                        aria-label="Target items scope"
                        className="px-2.5 py-1 rounded-full border border-[#e5ddd0] bg-white text-[11px] font-bold text-[#4e4842] outline-none max-w-[160px]"
                      >
                        <option value="all">All Items</option>
                        <option value="new">New Items</option>
                        <option value="matched">Matched Items</option>
                        {combineSelectedLineIds.length > 0 && (
                          <option value="selected">Selected ({combineSelectedLineIds.length})</option>
                        )}
                        {Array.from(
                          new Set(
                            activeInvoice.items
                              .filter((it) => it.include && it.categoryId)
                              .map((it) => it.categoryId)
                          )
                        ).map((cid) => (
                          <option key={cid} value={`cat:${cid}`}>
                            {categories.find((c) => c.id === cid)?.name || 'Category'}
                          </option>
                        ))}
                      </select>

                      <select
                        value={bulkMarkupRounding}
                        onChange={(e) => {
                          setBulkMarkupRounding(e.target.value as BulkMarkupRounding);
                          setSelectedMarkupPresetId('');
                        }}
                        aria-label="Price rounding step"
                        className="px-2.5 py-1 rounded-full border border-[#e5ddd0] bg-white text-[11px] font-bold text-[#4e4842] outline-none"
                      >
                        <option value="exact">Round ₹1</option>
                        <option value="5">Round ₹5</option>
                        <option value="10">Round ₹10</option>
                        <option value="charm_9">Charm ₹_9</option>
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <label
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                          applyRetailTarget
                            ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
                            : 'bg-[#f5f3ef] border-[#e2dcd2] text-[#6b655e] opacity-60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={applyRetailTarget}
                          onChange={(e) => setApplyRetailTarget(e.target.checked)}
                          className="accent-[#1d5235] w-3 h-3 cursor-pointer"
                        />
                        <span>R {bulkMarkupMode === 'fixed_add' ? '+₹' : bulkMarkupMode === 'margin_pct' ? 'M%' : '+%'}</span>
                        <input
                          type="number"
                          disabled={!applyRetailTarget}
                          value={bulkRetailMarkupPct}
                          onChange={(e) => {
                            setBulkRetailMarkupPct(e.target.value);
                            setSelectedMarkupPresetId('');
                          }}
                          className="w-11 px-1 py-0.5 border border-[#bee2cc] bg-white rounded-full text-center font-extrabold text-[#122b1d] tabular-nums outline-none"
                        />
                      </label>

                      <label
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                          applyWholesaleTarget
                            ? 'bg-[#eef5fc] border-[#cddff2] text-[#1d4870]'
                            : 'bg-[#f5f3ef] border-[#e2dcd2] text-[#6b655e] opacity-60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={applyWholesaleTarget}
                          onChange={(e) => setApplyWholesaleTarget(e.target.checked)}
                          className="accent-[#1d4870] w-3 h-3 cursor-pointer"
                        />
                        <span>W {bulkMarkupMode === 'fixed_add' ? '+₹' : bulkMarkupMode === 'margin_pct' ? 'M%' : '+%'}</span>
                        <input
                          type="number"
                          disabled={!applyWholesaleTarget}
                          value={bulkWholesaleMarkupPct}
                          onChange={(e) => {
                            setBulkWholesaleMarkupPct(e.target.value);
                            setSelectedMarkupPresetId('');
                          }}
                          className="w-11 px-1 py-0.5 border border-[#cddff2] bg-white rounded-full text-center font-extrabold text-[#142538] tabular-nums outline-none"
                        />
                      </label>

                      <button
                        type="button"
                        disabled={
                          (!applyRetailTarget && !applyWholesaleTarget) ||
                          bulkMarkupPreview.blankCount === 0
                        }
                        onClick={() => handleApplyBulkMarkupToInvoice(true)}
                        className="px-3 py-1 rounded-full bg-[#111115] hover:bg-black disabled:opacity-45 text-white text-[11px] font-bold whitespace-nowrap"
                      >
                        Fill Blank ({bulkMarkupPreview.blankCount})
                      </button>
                      <button
                        type="button"
                        disabled={
                          (!applyRetailTarget && !applyWholesaleTarget) ||
                          bulkMarkupPreview.matchedCount === 0
                        }
                        onClick={() => handleApplyBulkMarkupToInvoice(false)}
                        className="px-3 py-1 rounded-full bg-[#fdecef] hover:bg-[#fadbe1] disabled:opacity-45 border border-[#f5c6d0] text-[#7a1e33] text-[11px] font-bold whitespace-nowrap"
                      >
                        Apply ({bulkMarkupPreview.matchedCount})
                      </button>
                    </div>
                  </div>

                  {/* Unified Landed Cost -> Retail & Wholesale Profit Calculator */}
                  <div className="rounded-2xl bg-white border border-[#e5ddd0] p-3 space-y-2.5 text-[11px] tabular-nums">
                        {/* Selector 1: Purchase Cost + Landed Cost + Tax & Mode Strip */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {landedProfitCalcData.items.length > 0 && (
                              <select
                                value={
                                  landedProfitCalcData.isAllProducts
                                    ? '__all__'
                                    : landedProfitCalcData.selectedItem?.lineId || '__all__'
                                }
                                onChange={(e) => {
                                  setProfitCalcLineId(e.target.value);
                                  setProfitCalcCustomLanded('');
                                  setProfitCalcRetailInput('');
                                  setProfitCalcWholesaleInput('');
                                }}
                                aria-label="Select product for profit calculator"
                                className="px-2.5 py-1 rounded-full border border-[#e5ddd0] bg-[#faf7f2] text-[11px] font-bold text-[#1e1e24] outline-none max-w-[230px]"
                              >
                                <option value="__all__">
                                  All Products ({landedProfitCalcData.items.length} items · {landedProfitCalcData.items.reduce((s, it) => s + Math.max(0, Number(it.quantity) || 0), 0)}u)
                                </option>
                                {landedProfitCalcData.items.map((it) => (
                                  <option key={it.lineId} value={it.lineId}>
                                    {it.productName || 'Untitled'} ({it.quantity}u)
                                  </option>
                                ))}
                              </select>
                            )}

                            <span
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f5efe6] border border-[#e5ddd0] text-[10px] font-bold text-[#4e4842]"
                              title="Base ex-tax purchase cost per unit (after discount)"
                            >
                              {landedProfitCalcData.isAllProducts ? 'Avg Purchase' : 'Purchase'}{' '}
                              {formatRupee(landedProfitCalcData.itemPurchaseCost)}
                            </span>

                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[10px]">
                              <span className="font-bold text-[#6b5122]">
                                {landedProfitCalcData.isAllProducts ? 'Avg Landed ₹' : 'Landed ₹'}
                              </span>
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={
                                  profitCalcCustomLanded !== ''
                                    ? profitCalcCustomLanded
                                    : landedProfitCalcData.itemLandedCost > 0
                                    ? String(landedProfitCalcData.itemLandedCost)
                                    : ''
                                }
                                onChange={(e) => setProfitCalcCustomLanded(e.target.value)}
                                placeholder="0"
                                className="w-16 bg-transparent font-extrabold text-[#1e1e24] outline-none"
                                title="Unit landed cost (editable to simulate scenarios; invoice cost stays unchanged)"
                              />
                              {landedProfitCalcData.hasCustomLanded && (
                                <button
                                  type="button"
                                  onClick={() => setProfitCalcCustomLanded('')}
                                  className="text-[#9b2c43] font-bold hover:underline"
                                >
                                  Reset
                                </button>
                              )}
                            </div>

                            <span className="text-[10px] text-[#78716c]">
                              GST {landedProfitCalcData.gstPercent}%
                            </span>

                            {landedProfitCalcData.selectedItem ? (
                              <button
                                type="button"
                                onClick={() =>
                                  updateLineEditableFields(
                                    landedProfitCalcData.selectedItem!.lineId,
                                    { sellingTaxInclusive: !landedProfitCalcData.taxInclusive },
                                    { recordPriceHistory: isReadOnly }
                                  )
                                }
                                className="px-2 py-0.5 rounded-full bg-[#f1edfc] text-[#482a82] text-[10px] font-bold hover:bg-[#e5dcfb]"
                                title="Toggle whether selling price includes GST or adds GST at billing"
                              >
                                {landedProfitCalcData.taxInclusive ? 'Incl. GST' : '+GST'}
                              </button>
                            ) : (
                              landedProfitCalcData.items.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleAllSellingTaxInclusive(
                                      landedProfitCalcData.hasMixedTaxMode
                                        ? true
                                        : !landedProfitCalcData.taxInclusive
                                    )
                                  }
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    landedProfitCalcData.hasMixedTaxMode
                                      ? 'bg-[#fbf3e1] text-[#6b5122] hover:bg-[#f4e6c7]'
                                      : 'bg-[#f1edfc] text-[#482a82] hover:bg-[#e5dcfb]'
                                  }`}
                                  title={
                                    landedProfitCalcData.hasMixedTaxMode
                                      ? 'Mixed tax modes across items — click to set all to Incl. GST'
                                      : 'Click to toggle Incl. GST / +GST across all included items'
                                  }
                                >
                                  {landedProfitCalcData.hasMixedTaxMode
                                    ? `Mixed (${landedProfitCalcData.inclCount} Incl · ${landedProfitCalcData.exclCount} +GST)`
                                    : landedProfitCalcData.taxInclusive
                                    ? 'All Incl. GST'
                                    : 'All +GST'}
                                </button>
                              )
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <div className="inline-flex items-center rounded-full bg-[#faf7f2] border border-[#e5ddd0] p-0.5">
                              <button
                                type="button"
                                onClick={() => handleSwitchCalcInputMode('by_rate')}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  profitCalcInputMode === 'by_rate'
                                    ? 'bg-[#111115] text-white'
                                    : 'text-[#6b655e]'
                                }`}
                              >
                                Amount (₹)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSwitchCalcInputMode('by_pct')}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  profitCalcInputMode === 'by_pct'
                                    ? 'bg-[#111115] text-white'
                                    : 'text-[#6b655e]'
                                }`}
                              >
                                {landedProfitCalcData.activePctMode === 'margin_pct'
                                  ? 'Margin (%)'
                                  : 'Markup (%)'}
                              </button>
                            </div>

                            {landedProfitCalcData.items.length > 0 && (
                              <button
                                type="button"
                                onClick={handleSaveCalculatorPrices}
                                className="px-2.5 py-1 rounded-full bg-[#111115] hover:bg-black text-white text-[10px] font-bold whitespace-nowrap"
                              >
                                {landedProfitCalcData.isAllProducts
                                  ? profitCalcInputMode === 'by_pct'
                                    ? `Apply % to Each (${landedProfitCalcData.items.length})`
                                    : `Save Same ₹ to All (${landedProfitCalcData.items.length})`
                                  : 'Save to Item'}
                              </button>
                            )}
                          </div>
                        </div>

                        {(landedProfitCalcData.hasCustomLanded ||
                          landedProfitCalcData.invertedRateItemCount > 0 ||
                          landedProfitCalcData.retailLossItemCount > 0 ||
                          landedProfitCalcData.wholesaleLossItemCount > 0 ||
                          (landedProfitCalcData.isAllProducts && profitCalcInputMode === 'by_pct')) && (
                          <div className="flex flex-wrap items-center gap-2 text-[10px]">
                            {landedProfitCalcData.isAllProducts && profitCalcInputMode === 'by_pct' && (
                              <span className="px-2 py-0.5 rounded-full bg-[#e9f7ee] text-[#1d5235] font-semibold">
                                Each product uses its own Landed Cost + %
                              </span>
                            )}
                            {landedProfitCalcData.hasCustomLanded && (
                              <span className="px-2 py-0.5 rounded-full bg-[#fbf3e1] text-[#6b5122] font-semibold">
                                Test landed cost only (saved cost: {formatRupee(landedProfitCalcData.itemLandedCost)}) — Save stores selling prices only
                              </span>
                            )}
                            {(landedProfitCalcData.retailLossItemCount > 0 ||
                              landedProfitCalcData.wholesaleLossItemCount > 0) && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                                ⚠ Loss Alert:{' '}
                                {landedProfitCalcData.isAllProducts
                                  ? `${Math.max(
                                      landedProfitCalcData.retailLossItemCount,
                                      landedProfitCalcData.wholesaleLossItemCount
                                    )} item(s) sell below landed cost`
                                  : 'Selling below landed cost'}
                              </span>
                            )}
                            {landedProfitCalcData.invertedRateItemCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-bold">
                                ⚠ Wholesale ≥ Retail — check rates
                              </span>
                            )}
                          </div>
                        )}

                        {/* Selector 2: Retail & Wholesale Amount / % Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {/* Retail */}
                          <div className="rounded-xl bg-[#e9f7ee]/65 border border-[#bee2cc] px-3 py-2 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-[#1d5235]">Retail</span>
                                <span className="text-[10px] font-semibold text-[#286342]">
                                  {profitCalcInputMode === 'by_pct' ? '%' : '₹'}
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={landedProfitCalcData.effectiveRetailInputValue}
                                  onChange={(e) => setProfitCalcRetailInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveCalculatorPrices();
                                    }
                                  }}
                                  placeholder={profitCalcInputMode === 'by_pct' ? '%' : '₹'}
                                  className="w-20 px-2 py-0.5 rounded-lg border border-[#bee2cc] bg-white text-right font-extrabold text-[#122b1d] outline-none"
                                />
                                <span className="text-[10px] font-bold text-[#1d5235]">
                                  {profitCalcInputMode === 'by_pct'
                                    ? landedProfitCalcData.isAllProducts &&
                                      landedProfitCalcData.minRetailRate !==
                                        landedProfitCalcData.maxRetailRate
                                      ? `= ${formatRupee(landedProfitCalcData.minRetailRate)}–${formatRupee(landedProfitCalcData.maxRetailRate)}`
                                      : `= ${formatRupee(landedProfitCalcData.retailRate)}`
                                    : `= ${landedProfitCalcData.retailMetrics.markupOnCostPct >= 0 ? '+' : ''}${landedProfitCalcData.retailMetrics.markupOnCostPct}%`}
                                </span>
                              </div>
                              <div
                                className={`text-xs font-extrabold ${
                                  landedProfitCalcData.retailMetrics.profitPerUnit >= 0
                                    ? 'text-[#15803d]'
                                    : 'text-[#b91c1c]'
                                }`}
                              >
                                {landedProfitCalcData.retailMetrics.profitPerUnit >= 0 ? '+' : ''}
                                {formatRupee(landedProfitCalcData.retailMetrics.profitPerUnit)}/u
                              </div>
                            </div>
                            <div className="pt-1.5 border-t border-[#bee2cc]/60 space-y-0.5 text-[10px] text-[#286342]">
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span>
                                  {landedProfitCalcData.isAllProducts ? 'Avg Selling ' : 'Selling '}
                                  <strong className="text-[#122b1d]">{formatRupee(landedProfitCalcData.retailRate)}</strong>{' '}
                                  = Ex-Tax <strong className="text-[#122b1d]">{formatRupee(landedProfitCalcData.retailMetrics.exTaxSellingPrice)}</strong>{' '}
                                  + GST {formatRupee(landedProfitCalcData.retailMetrics.taxComponent)}
                                </span>
                                <span className="font-bold text-[#122b1d]">
                                  Margin {landedProfitCalcData.retailMetrics.marginOnSellingPct}%
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span>
                                  vs Purchase ({formatRupee(landedProfitCalcData.itemPurchaseCost)}):{' '}
                                  <strong
                                    className={
                                      landedProfitCalcData.retailOnPurchaseProfit >= 0
                                        ? 'text-[#122b1d]'
                                        : 'text-[#b91c1c]'
                                    }
                                  >
                                    {landedProfitCalcData.retailOnPurchaseProfit >= 0 ? 'Profit +' : 'Loss '}
                                    {formatRupee(landedProfitCalcData.retailOnPurchaseProfit)}/u (
                                    {landedProfitCalcData.retailOnPurchasePct >= 0 ? '+' : ''}
                                    {landedProfitCalcData.retailOnPurchasePct}%)
                                  </strong>
                                </span>
                                <span>
                                  vs Landed ({formatRupee(landedProfitCalcData.landedCost)}):{' '}
                                  <strong
                                    className={
                                      landedProfitCalcData.retailMetrics.profitPerUnit >= 0
                                        ? 'text-[#15803d]'
                                        : 'text-[#b91c1c]'
                                    }
                                  >
                                    {landedProfitCalcData.retailMetrics.profitPerUnit >= 0
                                      ? 'Profit +'
                                      : 'Loss '}
                                    {formatRupee(landedProfitCalcData.retailMetrics.profitPerUnit)}/u (
                                    {landedProfitCalcData.retailMetrics.markupOnCostPct >= 0 ? '+' : ''}
                                    {landedProfitCalcData.retailMetrics.markupOnCostPct}%)
                                  </strong>
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-1 font-extrabold text-[#122b1d]">
                                <span>
                                  Batch Net Profit ({landedProfitCalcData.qty} units)
                                  {landedProfitCalcData.isAllProducts && landedProfitCalcData.items.length > 1
                                    ? ` · Min ${landedProfitCalcData.minRetailProfitUnit >= 0 ? '+' : ''}${formatRupee(landedProfitCalcData.minRetailProfitUnit)}/u`
                                    : ''}
                                </span>
                                <span
                                  className={
                                    landedProfitCalcData.retailBatchProfit >= 0
                                      ? 'text-[#15803d]'
                                      : 'text-[#b91c1c]'
                                  }
                                >
                                  {landedProfitCalcData.retailBatchProfit >= 0 ? '+' : ''}
                                  {formatRupee(landedProfitCalcData.retailBatchProfit)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Wholesale */}
                          <div className="rounded-xl bg-[#eef5fc]/75 border border-[#cddff2] px-3 py-2 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-[#1d4870]">Wholesale</span>
                                <span className="text-[10px] font-semibold text-[#35628c]">
                                  {profitCalcInputMode === 'by_pct' ? '%' : '₹'}
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={landedProfitCalcData.effectiveWholesaleInputValue}
                                  onChange={(e) => setProfitCalcWholesaleInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveCalculatorPrices();
                                    }
                                  }}
                                  placeholder={profitCalcInputMode === 'by_pct' ? '%' : '₹'}
                                  className="w-20 px-2 py-0.5 rounded-lg border border-[#cddff2] bg-white text-right font-extrabold text-[#142538] outline-none"
                                />
                                <span className="text-[10px] font-bold text-[#1d4870]">
                                  {profitCalcInputMode === 'by_pct'
                                    ? landedProfitCalcData.isAllProducts &&
                                      landedProfitCalcData.minWholesaleRate !==
                                        landedProfitCalcData.maxWholesaleRate
                                      ? `= ${formatRupee(landedProfitCalcData.minWholesaleRate)}–${formatRupee(landedProfitCalcData.maxWholesaleRate)}`
                                      : `= ${formatRupee(landedProfitCalcData.wholesaleRate)}`
                                    : `= ${landedProfitCalcData.wholesaleMetrics.markupOnCostPct >= 0 ? '+' : ''}${landedProfitCalcData.wholesaleMetrics.markupOnCostPct}%`}
                                </span>
                              </div>
                              <div
                                className={`text-xs font-extrabold ${
                                  landedProfitCalcData.wholesaleMetrics.profitPerUnit >= 0
                                    ? 'text-[#1d4870]'
                                    : 'text-[#b91c1c]'
                                }`}
                              >
                                {landedProfitCalcData.wholesaleMetrics.profitPerUnit >= 0 ? '+' : ''}
                                {formatRupee(landedProfitCalcData.wholesaleMetrics.profitPerUnit)}/u
                              </div>
                            </div>
                            <div className="pt-1.5 border-t border-[#cddff2]/70 space-y-0.5 text-[10px] text-[#35628c]">
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span>
                                  {landedProfitCalcData.isAllProducts ? 'Avg Selling ' : 'Selling '}
                                  <strong className="text-[#142538]">{formatRupee(landedProfitCalcData.wholesaleRate)}</strong>{' '}
                                  = Ex-Tax <strong className="text-[#142538]">{formatRupee(landedProfitCalcData.wholesaleMetrics.exTaxSellingPrice)}</strong>{' '}
                                  + GST {formatRupee(landedProfitCalcData.wholesaleMetrics.taxComponent)}
                                </span>
                                <span className="font-bold text-[#142538]">
                                  Margin {landedProfitCalcData.wholesaleMetrics.marginOnSellingPct}%
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span>
                                  vs Purchase ({formatRupee(landedProfitCalcData.itemPurchaseCost)}):{' '}
                                  <strong
                                    className={
                                      landedProfitCalcData.wholesaleOnPurchaseProfit >= 0
                                        ? 'text-[#142538]'
                                        : 'text-[#b91c1c]'
                                    }
                                  >
                                    {landedProfitCalcData.wholesaleOnPurchaseProfit >= 0 ? 'Profit +' : 'Loss '}
                                    {formatRupee(landedProfitCalcData.wholesaleOnPurchaseProfit)}/u (
                                    {landedProfitCalcData.wholesaleOnPurchasePct >= 0 ? '+' : ''}
                                    {landedProfitCalcData.wholesaleOnPurchasePct}%)
                                  </strong>
                                </span>
                                <span>
                                  vs Landed ({formatRupee(landedProfitCalcData.landedCost)}):{' '}
                                  <strong
                                    className={
                                      landedProfitCalcData.wholesaleMetrics.profitPerUnit >= 0
                                        ? 'text-[#1d4870]'
                                        : 'text-[#b91c1c]'
                                    }
                                  >
                                    {landedProfitCalcData.wholesaleMetrics.profitPerUnit >= 0
                                      ? 'Profit +'
                                      : 'Loss '}
                                    {formatRupee(landedProfitCalcData.wholesaleMetrics.profitPerUnit)}/u (
                                    {landedProfitCalcData.wholesaleMetrics.markupOnCostPct >= 0 ? '+' : ''}
                                    {landedProfitCalcData.wholesaleMetrics.markupOnCostPct}%)
                                  </strong>
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-1 font-extrabold text-[#142538]">
                                <span>
                                  Batch Net Profit ({landedProfitCalcData.qty} units)
                                  {landedProfitCalcData.isAllProducts && landedProfitCalcData.items.length > 1
                                    ? ` · Min ${landedProfitCalcData.minWholesaleProfitUnit >= 0 ? '+' : ''}${formatRupee(landedProfitCalcData.minWholesaleProfitUnit)}/u`
                                    : ''}
                                </span>
                                <span
                                  className={
                                    landedProfitCalcData.wholesaleBatchProfit >= 0
                                      ? 'text-[#1d4870]'
                                      : 'text-[#b91c1c]'
                                  }
                                >
                                  {landedProfitCalcData.wholesaleBatchProfit >= 0 ? '+' : ''}
                                  {formatRupee(landedProfitCalcData.wholesaleBatchProfit)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                    {/* Expandable Per-Product Breakdown Table */}
                    {showBulkCalcBreakdown && bulkMarkupPreview.perItemCalcs.length > 0 && (
                      <div className="overflow-x-auto pt-2 border-t border-[#f0ece5] space-y-2">
                        {Object.keys(productMarkupRules).length > 0 && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setProductMarkupRules({})}
                              className="px-2 py-0.5 rounded-full bg-[#fdecef] hover:bg-[#fadbe1] text-[#881d38] text-[10px] font-bold"
                            >
                              Reset Custom ({Object.keys(productMarkupRules).length})
                            </button>
                          </div>
                        )}
                        <table className="w-full text-left border-collapse text-[10px]">
                          <thead>
                            <tr className="text-[#78716c] border-b border-[#efe8dc]">
                              <th className="py-1.5 pr-2 font-bold">Product</th>
                              <th className="py-1.5 px-2 text-right font-bold">Landed/u</th>
                              <th className="py-1.5 px-2 font-bold text-[#1d5235]">
                                Retail ({bulkMarkupMode === 'fixed_add' ? '+₹' : bulkMarkupMode === 'margin_pct' ? 'M%' : '+%'})
                              </th>
                              <th className="py-1.5 px-2 font-bold text-[#1d4870]">
                                W/sale ({bulkMarkupMode === 'fixed_add' ? '+₹' : bulkMarkupMode === 'margin_pct' ? 'M%' : '+%'})
                              </th>
                              <th className="py-1.5 pl-2 text-right font-bold">Apply</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#f5efe6]">
                            {bulkMarkupPreview.perItemCalcs.map((row) => {
                              const applyRowNow = () => {
                                if (!activeInvoice) return;
                                const prevItemsSnapshot = activeInvoice.items.map((it) => ({ ...it }));
                                const prevProductsSnapshot = products.map((p) => ({ ...p }));
                                updateLineEditableFields(
                                  row.lineId,
                                  {
                                    ...(applyRetailTarget ? { retailPrice: row.estRetail } : {}),
                                    ...(applyWholesaleTarget ? { wholesalePrice: row.estWholesale } : {}),
                                  },
                                  { recordPriceHistory: isReadOnly }
                                );
                                setPriceUndoSnapshot({
                                  invoiceId: activeInvoice.id,
                                  label: `Updated ${row.productName}`,
                                  prevItems: prevItemsSnapshot,
                                  prevProducts: prevProductsSnapshot,
                                });
                                showPricingNotice(`Updated ${row.productName}`, 7000);
                              };
                              const isInverted =
                                row.estRetail > 0 &&
                                row.estWholesale > 0 &&
                                row.estWholesale >= row.estRetail;

                              return (
                                <tr key={row.lineId} className="align-middle">
                                  <td className="py-1.5 pr-2 max-w-[170px]">
                                    <div className="font-bold text-[#1e1e24] truncate">{row.productName}</div>
                                    <div className="text-[9px] text-[#78716c]">
                                      {row.qty}u · GST {row.gstPercent}% ({row.sellingTaxInclusive ? 'Incl.' : '+GST'})
                                      {isInverted && (
                                        <span className="ml-1 text-amber-700 font-bold">· W ≥ R!</span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-1.5 px-2 text-right font-extrabold text-[#1e1e24] whitespace-nowrap">
                                    {formatRupee(row.landedCost)}
                                  </td>
                                  <td className="py-1.5 px-2">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="number"
                                        disabled={!applyRetailTarget}
                                        value={row.retailRuleStr}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setProductMarkupRules((prev) => ({
                                            ...prev,
                                            [row.lineId]: { ...prev[row.lineId], retailVal: val },
                                          }));
                                        }}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            applyRowNow();
                                          }
                                        }}
                                        className="w-12 px-1 py-0.5 rounded-lg border border-[#bee2cc] bg-[#e9f7ee]/45 text-center font-extrabold text-[#122b1d] outline-none"
                                      />
                                      <span
                                        className={`font-bold whitespace-nowrap ${
                                          row.retailProfitUnit >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                                        }`}
                                      >
                                        {formatRupee(row.estRetail)} ({row.retailProfitUnit >= 0 ? '+' : ''}
                                        {formatRupee(row.retailProfitUnit)} · {row.retailMarkupPct >= 0 ? '+' : ''}
                                        {row.retailMarkupPct}%)
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-1.5 px-2">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="number"
                                        disabled={!applyWholesaleTarget}
                                        value={row.wholesaleRuleStr}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setProductMarkupRules((prev) => ({
                                            ...prev,
                                            [row.lineId]: { ...prev[row.lineId], wholesaleVal: val },
                                          }));
                                        }}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            applyRowNow();
                                          }
                                        }}
                                        className="w-12 px-1 py-0.5 rounded-lg border border-[#cddff2] bg-[#eef5fc]/55 text-center font-extrabold text-[#142538] outline-none"
                                      />
                                      <span
                                        className={`font-bold whitespace-nowrap ${
                                          row.wholesaleProfitUnit >= 0 ? 'text-[#1d4870]' : 'text-[#b91c1c]'
                                        }`}
                                      >
                                        {formatRupee(row.estWholesale)} ({row.wholesaleProfitUnit >= 0 ? '+' : ''}
                                        {formatRupee(row.wholesaleProfitUnit)} · {row.wholesaleMarkupPct >= 0 ? '+' : ''}
                                        {row.wholesaleMarkupPct}%)
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-1.5 pl-2 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={!applyRetailTarget && !applyWholesaleTarget}
                                        onClick={applyRowNow}
                                        className="px-2 py-0.5 rounded-full bg-[#111115] hover:bg-black text-white text-[10px] font-bold"
                                      >
                                        Apply
                                      </button>
                                      {row.hasProductOverride && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setProductMarkupRules((prev) => {
                                              const copy = { ...prev };
                                              delete copy[row.lineId];
                                              return copy;
                                            })
                                          }
                                          className="w-4 h-4 rounded-full hover:bg-[#fdecef] text-[#9b2c43] inline-flex items-center justify-center"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* Expandable Per-Category Overrides */}
                {showDynamicRulesPanel && (
                  <div className="rounded-2xl bg-white border border-[#e5ddd0] p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#482a82]">
                        Category Overrides
                      </span>
                      <button
                        type="button"
                        onClick={handleAddCategoryMarkupRule}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f1edfc] hover:bg-[#e5dcfb] border border-[#d6ccf2] text-[#482a82] text-[10px] font-bold"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Rule</span>
                      </button>
                    </div>

                    {categoryMarkupRules.length === 0 ? (
                      <div className="text-[11px] text-[#78716c]">
                        No category overrides added yet.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {categoryMarkupRules.map((rule) => (
                          <div
                            key={rule.id}
                            className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 rounded-xl bg-[#faf7f2] border border-[#ebe4d8] px-2.5 py-1.5"
                          >
                            <select
                              value={rule.categoryId}
                              onChange={(e) =>
                                setCategoryMarkupRules((prev) =>
                                  prev.map((r) =>
                                    r.id === rule.id
                                      ? { ...r, categoryId: e.target.value }
                                      : r
                                  )
                                )
                              }
                              className="min-w-0 flex-1 px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white text-[11px] font-bold text-[#1e1e24] outline-none"
                            >
                              {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>

                            <div className="flex items-center gap-1">
                              <span className="text-[10px] font-bold text-[#1d5235]">R</span>
                              <input
                                type="number"
                                value={rule.retailVal}
                                onChange={(e) =>
                                  setCategoryMarkupRules((prev) =>
                                    prev.map((r) =>
                                      r.id === rule.id
                                        ? { ...r, retailVal: e.target.value }
                                        : r
                                    )
                                  )
                                }
                                className="w-14 px-1.5 py-1 rounded-lg border border-[#bee2cc] bg-white text-center text-[11px] font-extrabold text-[#122b1d] tabular-nums outline-none"
                              />
                            </div>

                            <div className="flex items-center gap-1">
                              <span className="text-[10px] font-bold text-[#1d4870]">W</span>
                              <input
                                type="number"
                                value={rule.wholesaleVal}
                                onChange={(e) =>
                                  setCategoryMarkupRules((prev) =>
                                    prev.map((r) =>
                                      r.id === rule.id
                                        ? { ...r, wholesaleVal: e.target.value }
                                        : r
                                    )
                                  )
                                }
                                className="w-14 px-1.5 py-1 rounded-lg border border-[#cddff2] bg-white text-center text-[11px] font-extrabold text-[#142538] tabular-nums outline-none"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setCategoryMarkupRules((prev) =>
                                  prev.filter((r) => r.id !== rule.id)
                                )
                              }
                              title="Remove category rule"
                              className="w-6 h-6 rounded-full hover:bg-[#fdecef] text-[#9b2c43] inline-flex items-center justify-center shrink-0"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Duplicate Protection Warning Banner */}
            {!isReadOnly && uncertainCount > 0 && (
              <div className="p-3.5 rounded-[20px] bg-[#fbf3e1] border border-[#ecdab1] flex items-start sm:items-center justify-between gap-3 text-xs text-[#4a2e08]">
                <div className="flex items-start sm:items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-white border border-[#ecdab1] text-[#8a5310] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="font-extrabold text-[#3d2304]">
                      Duplicate Protection: {uncertainCount} item(s) need product match confirmation
                    </div>
                    <div className="text-[11px] text-[#6b4614]">
                      Review the highlighted item(s) below — link to an existing master product or choose &ldquo;+ Create New Master Product&rdquo;.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Invoice View Options Bar */}
            <div className="rounded-2xl bg-[#f9f6f0] border border-[#ebe4d8] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#78716c] shrink-0" />
                <div className="inline-flex items-center p-0.5 rounded-full bg-white border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setPriceViewOption('both')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                      priceViewOption === 'both'
                        ? 'bg-[#111115] text-white'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    Both
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceViewOption('retail')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                      priceViewOption === 'retail'
                        ? 'bg-[#e9f7ee] text-[#1d5235]'
                        : 'text-[#57534e] hover:text-[#1d5235]'
                    }`}
                  >
                    Retail
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceViewOption('wholesale')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                      priceViewOption === 'wholesale'
                        ? 'bg-[#eef5fc] text-[#1d4870]'
                        : 'text-[#57534e] hover:text-[#1d4870]'
                    }`}
                  >
                    Wholesale
                  </button>
                </div>

                <div className="inline-flex items-center p-0.5 rounded-full bg-white border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setGstViewMode('incl')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                      gstViewMode === 'incl'
                        ? 'bg-[#f1edfc] text-[#482a82]'
                        : 'text-[#57534e] hover:text-[#482a82]'
                    }`}
                  >
                    Incl. GST
                  </button>
                  <button
                    type="button"
                    onClick={() => setGstViewMode('excl')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                      gstViewMode === 'excl'
                        ? 'bg-[#fdf0e8] text-[#6e2d18]'
                        : 'text-[#57534e] hover:text-[#6e2d18]'
                    }`}
                  >
                    Excl. GST
                  </button>
                </div>

                <div className="hidden sm:flex items-center gap-2 text-[11px] text-[#57534e] tabular-nums pl-1">
                  {priceViewOption !== 'wholesale' && (
                    <span>
                      Retail: <strong className="text-[#1d5235]">{formatRupee(includedStats.totalRetailValue)}</strong>
                    </span>
                  )}
                  {priceViewOption === 'both' && <span className="text-[#d6cec2]">·</span>}
                  {priceViewOption !== 'retail' && (
                    <span>
                      Wholesale: <strong className="text-[#1d4870]">{formatRupee(includedStats.totalWholesaleValue)}</strong>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowMissingInfoModal(true)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors border ${
                    missingInfoSummary.totalMissingFields > 0
                      ? 'bg-[#fdf0e8] hover:bg-[#fae2d3] border-[#f0d1be] text-[#8a3a18]'
                      : 'bg-white hover:bg-[#faf7f2] border-[#ebe4d8] text-[#1e1e24]'
                  }`}
                >
                  <Pencil className="w-3 h-3" />
                  <span>
                    {missingInfoSummary.totalMissingFields > 0
                      ? `Missing Info (${missingInfoSummary.totalMissingFields})`
                      : 'Edit Info'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={openCompanyImageDrawer}
                  className="px-3 py-1.5 rounded-full bg-white hover:bg-[#fbf3e1] border border-[#ebe4d8] text-[#5e481b] text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Building2 className="w-3 h-3" />
                  <span>Add Images</span>
                  {totalAttachedImagesCount > 0 && (
                    <span className="text-[10px] font-extrabold text-[#1e1e24] tabular-nums">
                      ({totalAttachedImagesCount})
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowInvoicePreviewModal(true)}
                  className="px-3 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <FileText className="w-3 h-3" />
                  <span>View Invoice</span>
                </button>

                <button
                  type="button"
                  disabled={isGeneratingPdfId === activeInvoice.id}
                  onClick={() => void handleDownloadInvoicePdf(activeInvoice)}
                  className="px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  title="Download formatted Purchase Invoice PDF for sharing"
                >
                  <FileDown className="w-3 h-3" />
                  <span>{isGeneratingPdfId === activeInvoice.id ? 'PDF...' : 'PDF'}</span>
                </button>
              </div>
            </div>

            {/* Per-Invoice Linked Brochures & Gallery Strip */}
            <div className="rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <BookOpen className="w-3.5 h-3.5 text-[#1d5235] shrink-0" />
                <span className="font-bold text-[#1e1e24]">
                  Brochures ({linkedBrochuresForActiveInvoice.length})
                </span>
                {linkedBrochuresForActiveInvoice.length === 0 ? (
                  <span className="text-[11px] text-[#8c847a]">None linked</span>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {linkedBrochuresForActiveInvoice.map((br) => (
                      <button
                        key={br.id}
                        type="button"
                        onClick={() => {
                          setSelectedBrochurePreviewId(br.id);
                          setShowInvoiceBrochureModal(true);
                        }}
                        className="px-2.5 py-0.5 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-[11px] font-semibold flex items-center gap-1"
                      >
                        <span className="truncate max-w-[160px]">{br.title}</span>
                        <span className="text-[10px] opacity-70">({br.pageCount}p)</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={openInvoiceBrochureModal}
                  className="px-2.5 py-1 rounded-full bg-white hover:bg-[#e9f7ee] border border-[#ebe4d8] text-[#1d5235] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>Link Brochure</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowInvoiceGalleryModal(true)}
                  className="px-2.5 py-1 rounded-full bg-white hover:bg-[#f1edfc] border border-[#ebe4d8] text-[#482a82] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  <Images className="w-3 h-3" />
                  <span>Invoice Gallery</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenInProductGallery(activeInvoice.id)}
                  className="px-2.5 py-1 rounded-full bg-white hover:bg-[#f5efe6] border border-[#ebe4d8] text-[#1e1e24] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  <span>Full Gallery</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Company & Category Tagged Images Strip on Invoice (when uploaded) */}
            {companyCatalogCount > 0 && (
              <div className="rounded-[20px] bg-[#fdfbf8] border border-[#ebe4d8] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#1e1e24]">
                    <Building2 className="w-4 h-4 text-[#6b5122]" />
                    <span>Company &amp; Category Images ({companyCatalogCount})</span>
                  </div>
                  <button
                    type="button"
                    onClick={openCompanyImageDrawer}
                    className="px-3 py-1 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold whitespace-nowrap"
                  >
                    + Add More Company Images
                  </button>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {(activeInvoice.companyCatalogImages || []).map((im) => (
                    <div
                      key={im.id}
                      className="rounded-xl border border-[#ebe4d8] bg-white p-1.5 flex items-center gap-2 max-w-[240px]"
                    >
                      <img
                        src={im.dataUrl}
                        alt={im.caption || 'Company catalog'}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-lg object-cover border border-[#ebe4d8] shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-[11px] font-bold text-[#1e1e24] truncate">
                          {im.caption || 'Product Photo'}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {im.companyName && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] text-[9px] font-bold truncate max-w-[100px]">
                              {im.companyName}
                            </span>
                          )}
                          {im.categoryName && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[9px] font-bold truncate max-w-[100px]">
                              {im.categoryName}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveCompanyCatalogImage(im.id)}
                        className="p-1 rounded-full text-[#78716c] hover:text-rose-700 hover:bg-rose-50 shrink-0"
                        title="Remove image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Extracted Items Section Header & Smart Combine Panel */}
            <div className="rounded-2xl bg-[#faf8f4] border border-[#ebe4d8] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-3 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-sm font-extrabold text-[#1e1e24] tracking-tight">
                      Extracted Items
                    </h3>
                    <span className="text-[11px] text-[#6b655e] tabular-nums">
                      {includedStats.itemsCount} item{includedStats.itemsCount === 1 ? '' : 's'} ·{' '}
                      {includedStats.totalQty} units · {formatRupee(activeInvoice.grandInvoiceTotal)}
                    </span>
                  </div>

                  {/* Cards vs List vs Table View Switcher */}
                  <div className="inline-flex items-center p-0.5 rounded-full bg-white border border-[#ebe4d8]">
                    <button
                      type="button"
                      onClick={() => setReviewItemsLayout('cards')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                        reviewItemsLayout === 'cards'
                          ? 'bg-[#e9f7ee] text-[#1d5235]'
                          : 'text-[#6b655e] hover:text-[#1e1e24]'
                      }`}
                    >
                      <LayoutGrid className="w-3 h-3" />
                      <span>Cards</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewItemsLayout('list')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                        reviewItemsLayout === 'list'
                          ? 'bg-[#e9f7ee] text-[#1d5235]'
                          : 'text-[#6b655e] hover:text-[#1e1e24]'
                      }`}
                    >
                      <List className="w-3 h-3" />
                      <span>List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewItemsLayout('table')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                        reviewItemsLayout === 'table'
                          ? 'bg-[#e9f7ee] text-[#1d5235]'
                          : 'text-[#6b655e] hover:text-[#1e1e24]'
                      }`}
                    >
                      <Table2 className="w-3 h-3" />
                      <span>Table</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {combineSelectedLineIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCombineSelectedLineIds([])}
                      className="px-2.5 py-1.5 rounded-full bg-[#fdecef] hover:bg-[#fadbe2] border border-[#f4c0cb] text-[#881d38] text-[11px] font-bold transition-colors whitespace-nowrap"
                    >
                      Clear ({combineSelectedLineIds.length})
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={activeInvoice.items.length < 2 && combineSuggestions.length === 0}
                    onClick={() => openCombineModalWithIds()}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors border whitespace-nowrap disabled:opacity-45 ${
                      combineSelectedLineIds.length >= 2
                        ? 'bg-[#d5f4e0] hover:bg-[#c1edd1] border-[#8fd6aa] text-[#0f4725]'
                        : combineSuggestions.length > 0
                        ? 'bg-[#fef3d6] hover:bg-[#fde7b2] border-[#f0ce82] text-[#6d450e]'
                        : 'bg-white hover:bg-[#f1edfc] border-[#ebe4d8] text-[#43287c]'
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    <span>
                      {combineSelectedLineIds.length >= 2
                        ? `Combine (${combineSelectedLineIds.length})`
                        : combineSuggestions.length > 0
                        ? `Combine (${combineSuggestions.length} Match${
                            combineSuggestions.length === 1 ? '' : 'es'
                          })`
                        : 'Combine'}
                    </span>
                  </button>

                  {activeInvoice.sourcePreviewDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setSourcePreviewUrl(activeInvoice.sourcePreviewDataUrl || null)
                      }
                      className="px-2.5 py-1.5 rounded-full bg-white hover:bg-[#eef5fc] border border-[#ebe4d8] text-[#1d4870] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                    >
                      <Eye className="w-3 h-3" />
                      <span>View Bill</span>
                    </button>
                  )}

                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={handleAddLineRow}
                      className="px-3 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Item</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowSupplierControls((v) => !v)}
                    className="px-2.5 py-1.5 rounded-full bg-white hover:bg-[#f5efe6] border border-[#ebe4d8] text-[#57534e] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                  >
                    <span>{showSupplierControls ? 'Hide Details' : 'Show Details'}</span>
                    {showSupplierControls ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </div>

              {/* Dynamic Search, Filter, Sort, Quick Expand & Bulk Operations Toolbar */}
              <div className="pt-2 border-t border-[#ece5db] space-y-2">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                    <div className="relative flex-1 min-w-[200px] max-w-xs">
                      <Search className="w-3.5 h-3.5 text-[#8a7d6d] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={itemSearchQuery}
                        onChange={(e) => setItemSearchQuery(e.target.value)}
                        placeholder="Search name, SKU, HSN, color, custom fields..."
                        className="w-full pl-8 pr-7 py-1.5 rounded-full border border-[#e5ddd0] bg-white text-[11px] font-medium text-[#1e1e24] outline-none focus:border-[#1d5235]"
                      />
                      {itemSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setItemSearchQuery('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[#78716c] hover:text-[#1e1e24]"
                          title="Clear search"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className="inline-flex flex-wrap items-center p-0.5 rounded-full bg-white border border-[#ebe4d8]">
                      {(
                        [
                          { id: 'all', label: `All (${itemFilterCounts.all})` },
                          { id: 'matched', label: `Matched (${itemFilterCounts.matched})` },
                          { id: 'uncertain', label: `Review (${itemFilterCounts.uncertain})` },
                          { id: 'new', label: `New (${itemFilterCounts.new})` },
                          { id: 'missing', label: `Missing (${itemFilterCounts.missing})` },
                          ...(itemFilterCounts.excluded > 0
                            ? [{ id: 'excluded', label: `Excluded (${itemFilterCounts.excluded})` }]
                            : []),
                        ] as Array<{
                          id: typeof itemMatchFilter;
                          label: string;
                        }>
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setItemMatchFilter(tab.id)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors whitespace-nowrap ${
                            itemMatchFilter === tab.id
                              ? 'bg-[#111115] text-white'
                              : 'text-[#6b655e] hover:text-[#1e1e24]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {invoiceItemCategories.length > 1 && (
                      <select
                        value={itemCategoryFilter}
                        onChange={(e) => setItemCategoryFilter(e.target.value)}
                        aria-label="Filter items by category"
                        className="px-2.5 py-1.5 rounded-full border border-[#e5ddd0] bg-white text-[11px] font-bold text-[#4e4842] outline-none max-w-[165px]"
                      >
                        <option value="all">All Categories</option>
                        {invoiceItemCategories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#e5ddd0] bg-white">
                      <ArrowUpDown className="w-3 h-3 text-[#78716c] shrink-0" />
                      <select
                        value={itemSortBy}
                        onChange={(e) =>
                          setItemSortBy(e.target.value as typeof itemSortBy)
                        }
                        aria-label="Sort extracted items"
                        className="bg-transparent text-[11px] font-bold text-[#4e4842] outline-none"
                      >
                        <option value="default">Sort: Invoice Order</option>
                        <option value="name_asc">Name (A → Z)</option>
                        <option value="landed_desc">Landed Cost (High → Low)</option>
                        <option value="landed_asc">Landed Cost (Low → High)</option>
                        <option value="margin_asc">Margin (Low → High)</option>
                        <option value="margin_desc">Margin (High → Low)</option>
                        <option value="qty_desc">Qty (High → Low)</option>
                        <option value="total_desc">Line Total (High → Low)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {reviewItemsLayout !== 'table' && (
                      <button
                        type="button"
                        onClick={() => {
                          const allOpen =
                            filteredAndSortedItems.length > 0 &&
                            filteredAndSortedItems.every(
                              (it) =>
                                expandedItemCardIds[it.lineId] ??
                                it.matchStatus === 'uncertain'
                            );
                          const next: Record<string, boolean> = { ...expandedItemCardIds };
                          filteredAndSortedItems.forEach((it) => {
                            next[it.lineId] = !allOpen;
                          });
                          setExpandedItemCardIds(next);
                        }}
                        className="px-2.5 py-1 rounded-full bg-white hover:bg-[#fbf3e1] border border-[#e5ddd0] text-[#5c4b37] text-[10px] font-bold whitespace-nowrap transition-colors"
                      >
                        {filteredAndSortedItems.length > 0 &&
                        filteredAndSortedItems.every(
                          (it) =>
                            expandedItemCardIds[it.lineId] ??
                            it.matchStatus === 'uncertain'
                        )
                          ? 'Collapse Inspect'
                          : 'Inspect All'}
                      </button>
                    )}

                    {reviewItemsLayout === 'cards' && (
                      <button
                        type="button"
                        onClick={() => {
                          const allCalc =
                            filteredAndSortedItems.length > 0 &&
                            filteredAndSortedItems.every(
                              (it) => expandedCardCalcIds[it.lineId]
                            );
                          const next: Record<string, boolean> = { ...expandedCardCalcIds };
                          filteredAndSortedItems.forEach((it) => {
                            next[it.lineId] = !allCalc;
                          });
                          setExpandedCardCalcIds(next);
                        }}
                        className="px-2.5 py-1 rounded-full bg-white hover:bg-[#eef5fc] border border-[#e5ddd0] text-[#1d4870] text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <Calculator className="w-3 h-3" />
                        <span>
                          {filteredAndSortedItems.length > 0 &&
                          filteredAndSortedItems.every(
                            (it) => expandedCardCalcIds[it.lineId]
                          )
                            ? 'Hide All Calc'
                            : 'Calc All'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowBulkItemOps((v) => !v)}
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                        showBulkItemOps
                          ? 'bg-[#111115] border-[#111115] text-white'
                          : 'bg-white hover:bg-[#e9f7ee] border-[#e5ddd0] text-[#1d5235]'
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Bulk Edit</span>
                    </button>

                    {(itemSearchQuery ||
                      itemMatchFilter !== 'all' ||
                      itemCategoryFilter !== 'all' ||
                      itemSortBy !== 'default') && (
                      <button
                        type="button"
                        onClick={() => {
                          setItemSearchQuery('');
                          setItemMatchFilter('all');
                          setItemCategoryFilter('all');
                          setItemSortBy('default');
                        }}
                        className="px-2.5 py-1 rounded-full bg-[#fdecef] hover:bg-[#fadbe1] text-[#881d38] text-[10px] font-bold whitespace-nowrap"
                      >
                        Reset ({filteredAndSortedItems.length}/{activeInvoice.items.length})
                      </button>
                    )}
                  </div>
                </div>

                {showBulkItemOps && (
                  <div className="rounded-2xl bg-white border border-[#e5ddd0] p-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-[#1e1e24] px-1">
                        Target:{' '}
                        {combineSelectedLineIds.length > 0
                          ? `${combineSelectedLineIds.length} Selected`
                          : `${filteredAndSortedItems.length} Visible`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const visibleIds = filteredAndSortedItems.map((it) => it.lineId);
                          const allVisibleSelected =
                            visibleIds.length > 0 &&
                            visibleIds.every((id) =>
                              combineSelectedLineIds.includes(id)
                            );
                          setCombineSelectedLineIds(
                            allVisibleSelected ? [] : visibleIds
                          );
                        }}
                        className="px-2 py-1 rounded-full bg-[#faf7f2] hover:bg-[#e9f7ee] border border-[#e5ddd0] font-bold text-[#1d5235]"
                      >
                        {filteredAndSortedItems.length > 0 &&
                        filteredAndSortedItems.every((it) =>
                          combineSelectedLineIds.includes(it.lineId)
                        )
                          ? 'Unselect Visible'
                          : 'Select All Visible'}
                      </button>

                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '') return;
                          const gstVal = Number(val);
                          handleBulkUpdateFilteredItems(
                            () => ({ gstPercent: gstVal }),
                            `Set GST ${gstVal}%`
                          );
                          e.target.value = '';
                        }}
                        aria-label="Bulk set GST percent"
                        className="px-2 py-1 rounded-full border border-[#e5ddd0] bg-[#faf7f2] font-bold text-[#6e2d18] outline-none"
                      >
                        <option value="">Set GST %...</option>
                        {[0, 5, 12, 18, 28].map((rate) => (
                          <option key={rate} value={rate}>
                            GST {rate}%
                          </option>
                        ))}
                      </select>

                      {!isReadOnly && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleBulkUpdateFilteredItems(
                                () => ({ isGstRecoverable: true }),
                                'Set ITC Claimable'
                              )
                            }
                            className="px-2 py-1 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] font-bold text-[#1d5235]"
                          >
                            Set ITC
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleBulkUpdateFilteredItems(
                                () => ({ isGstRecoverable: false }),
                                'Set Non-ITC'
                              )
                            }
                            className="px-2 py-1 rounded-full bg-[#fdf0e8] hover:bg-[#fae2d3] border border-[#f0d1be] font-bold text-[#8a3a18]"
                          >
                            Set Non-ITC
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          handleBulkUpdateFilteredItems(
                            () => ({ sellingTaxInclusive: true }),
                            'Selling: Tax Incl.'
                          )
                        }
                        className="px-2 py-1 rounded-full bg-[#f1edfc] hover:bg-[#e5dcfb] border border-[#d6ccf2] font-bold text-[#482a82]"
                      >
                        Sell Tax Incl.
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleBulkUpdateFilteredItems(
                            () => ({ sellingTaxInclusive: false }),
                            'Selling: +GST'
                          )
                        }
                        className="px-2 py-1 rounded-full bg-[#f1edfc] hover:bg-[#e5dcfb] border border-[#d6ccf2] font-bold text-[#482a82]"
                      >
                        Sell +GST
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {!isReadOnly && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleBulkUpdateFilteredItems(
                                (it) => ({
                                  showroomQty: it.quantity,
                                  warehouseQty: 0,
                                }),
                                '100% Showroom'
                              )
                            }
                            className="px-2 py-1 rounded-full bg-[#faf7f2] hover:bg-[#e9f7ee] border border-[#e5ddd0] font-bold text-[#1e1e24]"
                          >
                            100% SR
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleBulkUpdateFilteredItems(
                                (it) => {
                                  const sr = Math.ceil((Number(it.quantity) || 0) / 2);
                                  return {
                                    showroomQty: sr,
                                    warehouseQty: Math.max(0, (Number(it.quantity) || 0) - sr),
                                  };
                                },
                                'Split 50/50 Stock'
                              )
                            }
                            className="px-2 py-1 rounded-full bg-[#faf7f2] hover:bg-[#eef5fc] border border-[#e5ddd0] font-bold text-[#1e1e24]"
                          >
                            50/50 Split
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleBulkUpdateFilteredItems(
                                () => ({ include: true }),
                                'Included items'
                              )
                            }
                            className="px-2 py-1 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] font-bold text-[#1d5235]"
                          >
                            Include
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleBulkUpdateFilteredItems(
                                () => ({ include: false }),
                                'Excluded items'
                              )
                            }
                            className="px-2 py-1 rounded-full bg-[#fdecef] hover:bg-[#fadbe1] border border-[#f5c6d0] font-bold text-[#881d38]"
                          >
                            Exclude
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={handleBulkSyncMatchedItems}
                        className="px-2.5 py-1 rounded-full bg-[#f1edfc] hover:bg-[#e4dbfa] border border-[#d6ccf2] font-bold text-[#482a82] inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-2.5 h-2.5" />
                        <span>Sync Matched</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Compact Auto-Suggested Combine Banner */}
              {combineSuggestions.length > 0 ? (
                <div className="rounded-xl bg-[#fff9ec] border border-[#f1dbb0] p-2.5 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[#5c3a0b] text-[11px]">
                    <Sparkles className="w-3.5 h-3.5 text-[#9a6314] shrink-0" />
                    <span>
                      Smart Merge Suggestions ({combineSuggestions.length})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                    {combineSuggestions.map((grp) => (
                      <div
                        key={grp.groupId}
                        className="rounded-xl bg-white border border-[#ecd7ad] px-3 py-2 flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="font-bold text-[#1e1e24] flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="truncate">{grp.suggestedParentName}</span>
                            <span className="text-[#78716c] font-semibold">· {grp.size}</span>
                            <span className="text-[#175530] font-bold">· {grp.items.length} items</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {grp.distinctColors.map((clr) => (
                              <span
                                key={clr}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#f8f5ef] border border-[#e7dfd1] text-[#3f3831] text-[10px]"
                              >
                                <span
                                  className="w-2 h-2 rounded-full border border-black/15 shrink-0"
                                  style={{ backgroundColor: getVariantColorSwatch(clr) }}
                                />
                                <span>{clr}</span>
                              </span>
                            ))}
                            {grp.hasDifferentPrices && (
                              <span className="text-[10px] font-semibold text-[#164270] tabular-nums ml-1">
                                {formatRupee(grp.minUnitPrice)}–{formatRupee(grp.maxUnitPrice)}
                              </span>
                            )}
                            {grp.hasDuplicateColors && (
                              <span className="text-[10px] font-semibold text-[#9b1c36] ml-1">
                                Dup: {grp.duplicateColors.join(', ')}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            openCombineModalWithIds(grp.items.map((it) => it.lineId))
                          }
                          className="px-2.5 py-1.5 rounded-full bg-[#e9f7ee] hover:bg-[#d5f0df] border border-[#bee2cc] text-[#134e2a] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                        >
                          <span>Combine</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                !isReadOnly &&
                combineSelectedLineIds.length === 1 && (
                  <div className="text-[11px] text-[#4b2e83] flex items-center gap-1.5 px-1">
                    <Sparkles className="w-3 h-3 text-[#6d45c2] shrink-0" />
                    <span>1 item selected — select 1 more item below to combine into variants.</span>
                  </div>
                )
              )}

              {/* Combined / Variant Sync Confirmation Strip */}
              {combineSuccessNotice && (
                <div className="rounded-xl bg-[#e7f7ed] border border-[#b7e2c7] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#122b1d]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1d5235] shrink-0" />
                    <span>
                      &ldquo;{combineSuccessNotice.productName}&rdquo; saved with{' '}
                      {combineSuccessNotice.variantCount} variant(s) and synced to Product Gallery.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenInProductGallery(activeInvoice.id)}
                      className="px-2.5 py-1 rounded-full bg-white hover:bg-[#f2fbf5] border border-[#9fdcb8] text-[#134e2a] text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                    >
                      <span>View in Gallery</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCombineSuccessNotice(null)}
                      className="p-1 rounded-full hover:bg-white/70 text-[#1d5235]"
                      title="Dismiss"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {filteredAndSortedItems.length === 0 ? (
              <div className="rounded-[22px] border border-dashed border-[#dfd6c7] bg-[#faf7f2] p-8 text-center space-y-2.5">
                <div className="text-sm font-extrabold text-[#1e1e24]">
                  {activeInvoice.items.length === 0
                    ? 'No items in this invoice yet'
                    : 'No items match your active search or filters'}
                </div>
                <div className="text-xs text-[#6b655e]">
                  {activeInvoice.items.length === 0
                    ? 'Add a manual item or upload a bill to populate extracted items.'
                    : `Showing 0 of ${activeInvoice.items.length} invoice items.`}
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  {activeInvoice.items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setItemSearchQuery('');
                        setItemMatchFilter('all');
                        setItemCategoryFilter('all');
                        setItemSortBy('default');
                      }}
                      className="px-4 py-1.5 rounded-full bg-[#111115] text-white text-xs font-bold"
                    >
                      Reset Filters
                    </button>
                  )}
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={handleAddLineRow}
                      className="px-4 py-1.5 rounded-full bg-white border border-[#e5ddd0] text-[#1e1e24] text-xs font-bold"
                    >
                      + Add Item
                    </button>
                  )}
                </div>
              </div>
            ) : reviewItemsLayout === 'cards' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredAndSortedItems.map((item) => {
                  const linkedProd = item.matchedProductId
                    ? products.find((p) => p.id === item.matchedProductId)
                    : undefined;
                  const catObj =
                    categories.find((c) => c.id === item.categoryId) ||
                    (linkedProd
                      ? categories.find((c) => c.id === linkedProd.categoryId)
                      : undefined) ||
                    categories[0];
                  const subObj = catObj?.subcategories.find(
                    (s) => s.id === (item.subcategoryId || linkedProd?.subcategoryId)
                  );
                  const displayContent =
                    item.description ||
                    item.confidenceNote ||
                    linkedProd?.description ||
                    '';
                  const dynamicFieldsList = item.dynamicFields || [];
                  const retailMargin = computeSellingMargin(
                    item.landedCostPerUnit,
                    item.retailPrice,
                    item.gstPercent,
                    item.sellingTaxInclusive
                  );
                  const wholesaleMargin = computeSellingMargin(
                    item.landedCostPerUnit,
                    item.wholesalePrice,
                    item.gstPercent,
                    item.sellingTaxInclusive
                  );
                  const retailGst = getSellingGstDisplay(
                    item.retailPrice,
                    item.gstPercent,
                    item.sellingTaxInclusive,
                    gstViewMode
                  );
                  const wholesaleGst = getSellingGstDisplay(
                    item.wholesalePrice,
                    item.gstPercent,
                    item.sellingTaxInclusive,
                    gstViewMode
                  );
                  const itemMissing = missingInfoSummary.itemMissingMap[item.lineId] || [];
                  const draftImages = item.images || [];
                  const displayImages =
                    draftImages.length > 0 ? draftImages : linkedProd?.images || [];
                  const canUploadDirectly =
                    !isReadOnly || Boolean(item.matchedProductId);
                  const isExpanded =
                    expandedItemCardIds[item.lineId] ??
                    item.matchStatus === 'uncertain';
                  const activeMargin =
                    priceViewOption === 'wholesale' ? wholesaleMargin : retailMargin;
                  const activeMarginPct = activeMargin.marginOnSellingPct;
                  const activeLineAmount =
                    gstViewMode === 'incl' ? item.lineTotal : item.taxableLineTotal;
                  const totalUnits = Math.max(1, Number(item.quantity) || 0);
                  const showroomSharePct = Math.min(
                    100,
                    Math.max(4, Math.round(((Number(item.showroomQty) || 0) / totalUnits) * 100))
                  );
                  const progressFillPct =
                    activeMarginPct > 0
                      ? Math.min(100, Math.max(4, activeMarginPct))
                      : showroomSharePct;
                  const qtyNum = Math.max(0, Number(item.quantity) || 0);
                  const grossLineAmt = roundCurrency(qtyNum * (Number(item.unitPrice) || 0));
                  const discLineAmt = roundCurrency(
                    (grossLineAmt * (Number(item.discountPercent) || 0)) / 100
                  );
                  const netUnitRate =
                    qtyNum > 0
                      ? roundCurrency(item.taxableLineTotal / qtyNum)
                      : roundCurrency(Number(item.unitPrice) || 0);
                  const gstUnitAmt =
                    qtyNum > 0
                      ? roundCurrency(item.gstLineAmount / qtyNum)
                      : roundCurrency((netUnitRate * (Number(item.gstPercent) || 0)) / 100);
                  const nonItcGstUnit = item.isGstRecoverable ? 0 : gstUnitAmt;
                  const allocExpUnit = roundCurrency(item.allocatedExpensePerUnit || 0);
                  const allocExpLineTotal = roundCurrency(allocExpUnit * qtyNum);
                  const totalLandedLine = roundCurrency(
                    (item.landedCostPerUnit || 0) * qtyNum
                  );
                  const totalActiveProfitLine = roundCurrency(
                    activeMargin.profitPerUnit * qtyNum
                  );
                  const showCardCalc = expandedCardCalcIds[item.lineId] ?? false;

                  return (
                    <div
                      key={item.lineId}
                      className={`rounded-[22px] border overflow-hidden flex flex-col justify-between transition-all shadow-[0_1px_3px_rgba(30,30,36,0.04)] ${
                        !item.include
                          ? 'opacity-55 bg-[#f5f3ef] border-[#e2dcd2]'
                          : item.matchStatus === 'uncertain'
                          ? 'bg-white border-[#e5c790]'
                          : 'bg-white border-[#ebe4d8] hover:border-[#d8cebe]'
                      }`}
                    >
                      {/* Zone 1: Crisp White Card Header */}
                      <div className="bg-white px-4 sm:px-5 pt-4 pb-3.5 border-b border-[#f1ebe0] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <input
                              type="checkbox"
                              disabled={isReadOnly}
                              checked={item.include}
                              onChange={(e) =>
                                updateLineItem(item.lineId, { include: e.target.checked })
                              }
                              title="Include item in invoice"
                              className="accent-[#1e1e24] w-3.5 h-3.5 cursor-pointer shrink-0"
                            />
                            <span className="px-2.5 py-0.5 rounded-full bg-[#fdf2db] border border-[#efe0b9] text-[#78571e] text-[11px] font-bold tabular-nums truncate max-w-[110px]">
                              {item.productCode || 'NO-SKU'}
                            </span>
                            {item.matchStatus === 'matched' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#dcfce7] border border-[#b5f0c9] text-[#15803d] text-[11px] font-bold whitespace-nowrap">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Matched</span>
                              </span>
                            )}
                            {item.matchStatus === 'uncertain' && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#fef3c7] border border-[#fde68a] text-[#92400e] text-[11px] font-bold whitespace-nowrap">
                                Review Match
                              </span>
                            )}
                            {item.matchStatus === 'new' && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#e0f2fe] border border-[#bae6fd] text-[#0369a1] text-[11px] font-bold whitespace-nowrap">
                                New Product
                              </span>
                            )}
                            {linkedProd && (
                              <button
                                type="button"
                                onClick={() => handleSyncLineFromMaster(item)}
                                title={`Sync description, specs & pricing from master "${linkedProd.name}"`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f1edfc] hover:bg-[#e4dbfa] border border-[#d6ccf2] text-[#482a82] text-[10px] font-bold transition-colors whitespace-nowrap"
                              >
                                <RefreshCw className="w-2.5 h-2.5" />
                                <span>Sync</span>
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleCombineLineSelection(item.lineId)}
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold transition-colors whitespace-nowrap ${
                                combineSelectedLineIds.includes(item.lineId)
                                  ? 'bg-[#1d5235] border-[#1d5235] text-white'
                                  : 'bg-[#faf7f2] hover:bg-[#e9f7ee] border-[#e6dccb] text-[#57534e]'
                              }`}
                              title="Select item to combine with matching products"
                            >
                              <Check className="w-3 h-3" />
                              <span>
                                {combineSelectedLineIds.includes(item.lineId)
                                  ? 'Selected'
                                  : 'Combine'}
                              </span>
                            </button>
                            {!isReadOnly && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateActiveInvoice((inv) => ({
                                    ...inv,
                                    items: inv.items.filter(
                                      (x) => x.lineId !== item.lineId
                                    ),
                                  }))
                                }
                                title="Remove item"
                                className={DELETE_CIRCLE_BTN}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2.5">
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-[15px] font-extrabold text-[#1e1e24] leading-snug truncate">
                              {item.productName || 'Untitled Product'}
                            </div>
                            <div className="text-xs text-[#8a7d6d] truncate">
                              {[
                                item.size || 'Standard',
                                catObj?.name,
                                subObj?.name,
                                item.color,
                                item.variety,
                                item.hsnCode ? `HSN ${item.hsnCode}` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>
                          {displayImages[0]?.dataUrl && (
                            <img
                              src={displayImages[0].dataUrl}
                              alt={item.productName}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-xl object-cover border border-[#ebe4d8] shrink-0"
                            />
                          )}
                        </div>

                        {(displayContent || dynamicFieldsList.length > 0) && (
                          <div className="space-y-1.5 pt-0.5">
                            {displayContent && (
                              <p className="text-[11px] text-[#57534e] leading-snug line-clamp-2">
                                {displayContent}
                              </p>
                            )}
                            {dynamicFieldsList.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1">
                                {dynamicFieldsList.map((df) => (
                                  <span
                                    key={df.id}
                                    className="px-2 py-0.5 rounded-full bg-[#faf7f2] border border-[#e6dccb] text-[10px] text-[#3c352d]"
                                  >
                                    <strong className="font-bold text-[#6b5122]">
                                      {df.label || 'Attr'}:
                                    </strong>{' '}
                                    <span>{df.value || '—'}</span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Combined Variants Chips Strip */}
                        {item.combinedVariants && item.combinedVariants.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            <span className="px-2 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[10px] font-extrabold">
                              {item.combinedVariants.length} Variants
                            </span>
                            {item.combinedVariants.map((cv) => (
                              <span
                                key={cv.variantId}
                                className="px-2 py-0.5 rounded-full bg-[#faf7f2] border border-[#e6dccb] text-[#3c352d] text-[10px] font-semibold tabular-nums"
                                title={`SKU: ${cv.sku || '—'} · Rate: ${formatRupee(cv.unitPrice)} · Retail: ${formatRupee(cv.retailPrice)}`}
                              >
                                {cv.color} ({cv.quantity})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Zone 2: Warm Beige Body with 2x2 White Tiles + Gradient Progress Card + 3 Pastel Chips + Detail Calculation */}
                      <div className="bg-[#faf7f2] px-4 sm:px-5 py-3.5 space-y-2.5 flex-1">
                        {/* 2x2 Metric Grid */}
                        <div className="grid grid-cols-2 gap-2.5">
                          {/* Tile 1: Unit Rate (Editable) */}
                          <div className="rounded-2xl bg-white border border-[#efe8dc] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(30,30,36,0.02)]">
                            <div className="text-[11px] font-medium text-[#7c6f60] truncate">
                              Unit Rate ({item.quantity} {item.unit || 'pcs'})
                            </div>
                            <div className="flex items-center gap-0.5 mt-0.5">
                              <span className="text-sm font-extrabold text-[#1e1e24]">₹</span>
                              <input
                                type="number"
                                min={0}
                                disabled={isReadOnly}
                                value={item.unitPrice}
                                onChange={(e) =>
                                  updateLineItem(item.lineId, {
                                    unitPrice: Number(e.target.value || 0),
                                  })
                                }
                                className="w-full text-[15px] font-black text-[#1e1e24] tabular-nums bg-transparent outline-none disabled:opacity-90"
                              />
                            </div>
                            <div className="text-[10px] text-[#7c6f60] tabular-nums mt-0.5 truncate">
                              Gross {formatRupee(grossLineAmt)}
                              {discLineAmt > 0 ? ` − ${item.discountPercent}% (${formatRupee(discLineAmt)})` : ''}
                            </div>
                          </div>

                          {/* Tile 2: Line Total (Blue Highlight) */}
                          <div className="rounded-2xl bg-white border border-[#efe8dc] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(30,30,36,0.02)]">
                            <div className="text-[11px] font-medium text-[#7c6f60] truncate">
                              Line ({gstViewMode === 'incl' ? 'Incl. GST' : 'Excl. GST'})
                            </div>
                            <div className="text-[15px] font-black text-[#145d96] tabular-nums mt-0.5 truncate">
                              {formatRupee(activeLineAmount)}
                            </div>
                            <div className="text-[10px] text-[#5c728a] tabular-nums mt-0.5 truncate">
                              {formatRupee(item.taxableLineTotal)} + {formatRupee(item.gstLineAmount)} GST
                            </div>
                          </div>

                          {/* Tile 3: Landed Cost/u */}
                          <div className="rounded-2xl bg-white border border-[#efe8dc] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(30,30,36,0.02)]">
                            <div className="text-[11px] font-medium text-[#7c6f60] truncate">
                              Landed Cost / {item.unit || 'u'}
                            </div>
                            <div className="text-[15px] font-black text-[#1e1e24] tabular-nums mt-0.5 truncate">
                              {formatRupee(item.landedCostPerUnit)}
                            </div>
                            <div className="text-[10px] text-[#7c6f60] tabular-nums mt-0.5 truncate">
                              {formatRupee(netUnitRate)} + {formatRupee(allocExpUnit)} exp
                              {nonItcGstUnit > 0 ? ` + ${formatRupee(nonItcGstUnit)} tax` : ' (ITC)'}
                            </div>
                          </div>

                          {/* Tile 4: Active Selling Price (Editable, Green/Red Profit Accent) */}
                          {priceViewOption === 'wholesale' ? (
                            <div className="rounded-2xl bg-white border border-[#efe8dc] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(30,30,36,0.02)]">
                              <div className="text-[11px] font-medium text-[#7c6f60] truncate">
                                Wholesale ({wholesaleGst.primaryLabel})
                              </div>
                              <div className="flex items-center gap-0.5 mt-0.5">
                                <span
                                  className={`text-sm font-extrabold ${
                                    wholesaleMargin.profitPerUnit >= 0
                                      ? 'text-[#15803d]'
                                      : 'text-[#b91c1c]'
                                  }`}
                                >
                                  ₹
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  value={item.wholesalePrice}
                                  onChange={(e) =>
                                    updateLineEditableFields(item.lineId, {
                                      wholesalePrice: Number(e.target.value || 0),
                                    })
                                  }
                                  className={`w-full text-[15px] font-black tabular-nums bg-transparent outline-none ${
                                    wholesaleMargin.profitPerUnit >= 0
                                      ? 'text-[#15803d]'
                                      : 'text-[#b91c1c]'
                                  }`}
                                />
                              </div>
                              <div className="text-[10px] text-[#5c728a] tabular-nums mt-0.5 truncate">
                                Ex-tax {formatRupee(wholesaleMargin.exTaxSellingPrice)} · +{wholesaleMargin.markupOnCostPct}% cost
                              </div>
                            </div>
                          ) : (
                            <div className="rounded-2xl bg-white border border-[#efe8dc] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(30,30,36,0.02)]">
                              <div className="text-[11px] font-medium text-[#7c6f60] truncate">
                                Retail ({retailGst.primaryLabel})
                              </div>
                              <div className="flex items-center gap-0.5 mt-0.5">
                                <span
                                  className={`text-sm font-extrabold ${
                                    retailMargin.profitPerUnit >= 0
                                      ? 'text-[#15803d]'
                                      : 'text-[#b91c1c]'
                                  }`}
                                >
                                  ₹
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  value={item.retailPrice}
                                  onChange={(e) =>
                                    updateLineEditableFields(item.lineId, {
                                      retailPrice: Number(e.target.value || 0),
                                    })
                                  }
                                  className={`w-full text-[15px] font-black tabular-nums bg-transparent outline-none ${
                                    retailMargin.profitPerUnit >= 0
                                      ? 'text-[#15803d]'
                                      : 'text-[#b91c1c]'
                                  }`}
                                />
                              </div>
                              <div className="text-[10px] text-[#286342] tabular-nums mt-0.5 truncate">
                                Ex-tax {formatRupee(retailMargin.exTaxSellingPrice)} · +{retailMargin.markupOnCostPct}% cost
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Full-Width White Gradient Progress Summary Card */}
                        <div className="rounded-2xl bg-white border border-[#efe8dc] px-3.5 py-2.5 space-y-2 shadow-[0_1px_2px_rgba(30,30,36,0.02)]">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#6b5e50]">
                              <BarChart2 className="w-3.5 h-3.5 text-[#8a7d6d]" />
                              <span>
                                {priceViewOption === 'wholesale'
                                  ? 'Wholesale Margin'
                                  : 'Retail Margin & Stock'}
                              </span>
                            </span>
                            <span
                              className={`font-extrabold tabular-nums ${
                                activeMarginPct >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                              }`}
                            >
                              {activeMarginPct}% margin · +{activeMargin.markupOnCostPct}% markup
                            </span>
                          </div>

                          <div className="h-1.5 w-full rounded-full bg-[#f1ece4] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#34d399] via-[#6ee7b7] to-[#c084fc] transition-all"
                              style={{ width: `${progressFillPct}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#7c6f60] tabular-nums">
                            <span>
                              Stock:{' '}
                              <strong className="font-bold text-[#1e1e24]">
                                SR {item.showroomQty} / WH {item.warehouseQty}
                              </strong>
                            </span>
                            {priceViewOption === 'both' ? (
                              <label className="inline-flex items-center gap-1 truncate cursor-text">
                                <span>W/sale:</span>
                                <span className="font-bold text-[#1d4870]">₹</span>
                                <input
                                  type="number"
                                  min={0}
                                  value={item.wholesalePrice}
                                  onChange={(e) =>
                                    updateLineEditableFields(item.lineId, {
                                      wholesalePrice: Number(e.target.value || 0),
                                    })
                                  }
                                  title="Edit wholesale price"
                                  className="w-16 px-1 py-0.5 rounded-md border border-transparent hover:border-[#cddff2] focus:border-[#1d4870] bg-transparent focus:bg-[#eef5fc]/45 font-extrabold text-[#1e1e24] text-right tabular-nums outline-none"
                                />
                                <span className="text-[10px] text-[#1d4870] font-semibold">
                                  ({wholesaleMargin.marginOnSellingPct}%)
                                </span>
                              </label>
                            ) : (
                              <span className="truncate">
                                {gstViewMode === 'incl' ? 'Excl. GST' : 'Incl. GST'}:{' '}
                                <strong className="font-bold text-[#1e1e24]">
                                  {formatRupee(
                                    gstViewMode === 'incl'
                                      ? item.taxableLineTotal
                                      : item.lineTotal
                                  )}
                                </strong>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* 3 Pastel Tinted Pill Chips + Detail Calc Toggle */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <label className="px-2.5 py-1 rounded-full bg-[#fae2e8] text-[#831843] text-[11px] font-bold tabular-nums inline-flex items-center gap-1">
                            <span>Qty:</span>
                            <input
                              type="number"
                              min={0}
                              disabled={isReadOnly}
                              value={item.quantity}
                              onChange={(e) =>
                                updateLineItem(item.lineId, {
                                  quantity: Number(e.target.value || 0),
                                })
                              }
                              className="w-10 bg-transparent font-extrabold text-[#831843] outline-none tabular-nums"
                            />
                          </label>
                          <span className="px-2.5 py-1 rounded-full bg-[#efe3fb] text-[#581c87] text-[11px] font-bold tabular-nums">
                            GST: {item.gstPercent}% ({formatRupee(item.gstLineAmount)})
                          </span>
                          <span className="px-2.5 py-1 rounded-full bg-[#fae9c8] text-[#784b12] text-[11px] font-bold tabular-nums">
                            Profit: {formatRupee(activeMargin.profitPerUnit)}/u ({formatRupee(totalActiveProfitLine)})
                          </span>
                          {itemMissing.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setEditingLineId(item.lineId)}
                              className="px-2.5 py-1 rounded-full bg-[#fdecef] hover:bg-[#fadbe1] text-[#881d38] text-[11px] font-bold tabular-nums transition-colors"
                              title={`Missing: ${itemMissing.join(', ')}`}
                            >
                              Missing: {itemMissing.length}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCardCalcIds((prev) => ({
                                ...prev,
                                [item.lineId]: !showCardCalc,
                              }))
                            }
                            className={`px-2.5 py-1 rounded-full border text-[10px] font-bold inline-flex items-center gap-1 transition-colors ${
                              showCardCalc
                                ? 'bg-[#111115] border-[#111115] text-white'
                                : 'bg-white hover:bg-[#f2eadc] border-[#e6dccb] text-[#5c4b37]'
                            }`}
                          >
                            <Calculator className="w-3 h-3" />
                            <span>{showCardCalc ? 'Hide Calc' : 'Calc Details'}</span>
                          </button>
                        </div>

                        {/* Collapsible Step-by-Step Card Calculation Ledger */}
                        {showCardCalc && (
                          <div className="rounded-2xl bg-white border border-[#e5ddd0] p-3 space-y-1.5 text-[10px] text-[#3c352d] tabular-nums">
                            <div className="font-extrabold text-[#1e1e24] flex items-center justify-between border-b border-[#f0ece5] pb-1">
                              <span>Step-by-Step Line Calculation</span>
                              <span className="text-[#6b5122]">
                                {item.isGstRecoverable ? 'ITC Claimable' : 'GST in Cost'}
                              </span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#6b655e]">
                                1. Gross ({qtyNum} × {formatRupee(item.unitPrice)} − {item.discountPercent}% disc):
                              </span>
                              <strong className="text-[#1e1e24]">
                                {formatRupee(item.taxableLineTotal)} ({formatRupee(netUnitRate)}/u)
                              </strong>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#6b655e]">
                                2. Input GST ({item.gstPercent}% = {formatRupee(gstUnitAmt)}/u):
                              </span>
                              <strong className="text-[#581c87]">
                                +{formatRupee(item.gstLineAmount)} → Bill {formatRupee(item.lineTotal)}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#6b655e]">
                                3. Alloc. Expense (+{(item.allocatedExpensePercent ?? 0).toFixed(1).replace(/\.0$/, '')}% = {formatRupee(allocExpUnit)}/u):
                              </span>
                              <strong className="text-[#482a82]">
                                +{formatRupee(allocExpLineTotal)}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-2 pt-1 border-t border-[#f5efe6] font-bold">
                              <span>
                                4. Landed Cost ({formatRupee(netUnitRate)} + {formatRupee(allocExpUnit)}
                                {nonItcGstUnit > 0 ? ` + ${formatRupee(nonItcGstUnit)} GST` : ''}):
                              </span>
                              <span className="text-[#1e1e24]">
                                {formatRupee(item.landedCostPerUnit)}/u · {formatRupee(totalLandedLine)}
                              </span>
                            </div>
                            <div className="flex justify-between gap-2 pt-1 border-t border-[#f5efe6]">
                              <span className="text-[#1d5235] font-semibold">
                                5. Retail ({item.sellingTaxInclusive ? 'Incl.' : '+GST'} {formatRupee(item.retailPrice)} → Ex-tax {formatRupee(retailMargin.exTaxSellingPrice)}):
                              </span>
                              <strong className={retailMargin.profitPerUnit >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'}>
                                +{formatRupee(retailMargin.profitPerUnit)}/u ({retailMargin.marginOnSellingPct}% / {formatRupee(roundCurrency(retailMargin.profitPerUnit * qtyNum))})
                              </strong>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#1d4870] font-semibold">
                                6. W/sale ({item.sellingTaxInclusive ? 'Incl.' : '+GST'} {formatRupee(item.wholesalePrice)} → Ex-tax {formatRupee(wholesaleMargin.exTaxSellingPrice)}):
                              </span>
                              <strong className={wholesaleMargin.profitPerUnit >= 0 ? 'text-[#1d4870]' : 'text-[#b91c1c]'}>
                                +{formatRupee(wholesaleMargin.profitPerUnit)}/u ({wholesaleMargin.marginOnSellingPct}% / {formatRupee(roundCurrency(wholesaleMargin.profitPerUnit * qtyNum))})
                              </strong>
                            </div>
                          </div>
                        )}

                        {/* Attached Product Photos Thumbnail Strip */}
                        {displayImages.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {displayImages.map((im) => (
                              <div
                                key={im.id}
                                className="relative w-10 h-9 rounded-lg overflow-hidden border border-[#e3d7c3] bg-white shrink-0"
                              >
                                <img
                                  src={im.dataUrl}
                                  alt={im.caption || item.productName}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                {!isReadOnly && draftImages.some((x) => x.id === im.id) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateLineItem(item.lineId, {
                                        images: draftImages.filter((x) => x.id !== im.id),
                                      })
                                    }
                                    className="absolute top-0 right-0 w-3.5 h-3.5 bg-black/70 text-white flex items-center justify-center rounded-bl"
                                    title="Remove photo"
                                  >
                                    <X className="w-2.5 h-2.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Zone 3: White Footer Action Bar matching Screenshot Buttons */}
                      <div className="bg-white px-4 sm:px-5 py-3 border-t border-[#f1ebe0] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedItemCardIds((prev) => ({
                                ...prev,
                                [item.lineId]: !isExpanded,
                              }))
                            }
                            className="px-3 py-1.5 rounded-full bg-[#faf6ef] hover:bg-[#f2eadc] border border-[#e6dccb] text-[#5c4b37] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isExpanded ? 'Hide' : 'Inspect'}</span>
                          </button>

                          {canUploadDirectly && (
                            <label
                              title={
                                displayImages.length > 0
                                  ? `Upload more photos (${displayImages.length} attached)`
                                  : 'Upload product photos'
                              }
                              className="w-8 h-8 rounded-lg bg-[#e8faef] hover:bg-[#d3f5e1] border border-[#b5eccb] text-[#15803d] inline-flex items-center justify-center cursor-pointer transition-colors relative"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={(e) => {
                                  handleLineItemImagesUpload(item, e.target.files);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                          <button
                            type="button"
                            onClick={() => setVariantEditingLineId(item.lineId)}
                            className="w-8 h-8 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] inline-flex items-center justify-center transition-colors shrink-0"
                            aria-label={
                              item.combinedVariants?.length
                                ? `Edit Variants (${item.combinedVariants.length})`
                                : 'Edit Variants'
                            }
                            title={
                              item.combinedVariants?.length
                                ? `Variants (${item.combinedVariants.length}) — Add, rename, or remove colors and edit per-variant SKU, qty, prices & images`
                                : 'Add, rename, or remove colors and edit per-variant SKU, qty, prices & images'
                            }
                          >
                            <Palette className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingLineId(item.lineId)}
                            className={`${EDIT_CIRCLE_BTN} w-8 h-8 shrink-0`}
                            aria-label="Edit item"
                            title="Edit Retail, Wholesale & all product details"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setQuickWaShareTitle(
                                `Share ${item.productName || 'Product'} on WhatsApp`
                              );
                              setQuickWaShareItems(mapInvoiceLinesToShareItems([item]));
                            }}
                            className="w-8 h-8 rounded-full bg-[#221c18] hover:bg-black text-white inline-flex items-center justify-center transition-colors shrink-0"
                            aria-label="Share on WhatsApp"
                            title="Share product details & photo on WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Expandable Full Details & Missing-Info Drawer inside Card */}
                      {isExpanded && (
                        <div className="bg-white px-4 sm:px-5 pb-4 pt-3 border-t border-[#ebe4d8] space-y-2.5 text-[11px]">
                          {/* Inline Retail, Wholesale, Qty & Cost Strip + Detailed Calculation Ledger (div:nth-of-type(4) > div:nth-of-type(1)) */}
                          <div className="p-2.5 rounded-2xl bg-[#faf7f2] border border-[#ebe4d8] space-y-2.5">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <div className="space-y-0.5">
                                <label className="text-[10px] font-bold text-[#1d5235]">Retail ₹</label>
                                <input
                                  type="number"
                                  min={0}
                                  value={item.retailPrice}
                                  onChange={(e) =>
                                    updateLineEditableFields(item.lineId, {
                                      retailPrice: Number(e.target.value || 0),
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded-lg border border-[#bee2cc] bg-white font-extrabold text-[#122b1d] tabular-nums outline-none"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <label className="text-[10px] font-bold text-[#1d4870]">W/sale ₹</label>
                                <input
                                  type="number"
                                  min={0}
                                  value={item.wholesalePrice}
                                  onChange={(e) =>
                                    updateLineEditableFields(item.lineId, {
                                      wholesalePrice: Number(e.target.value || 0),
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded-lg border border-[#cddff2] bg-white font-extrabold text-[#142538] tabular-nums outline-none"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <label className="text-[10px] font-bold text-[#57534e]">Qty</label>
                                <input
                                  type="number"
                                  min={0}
                                  disabled={isReadOnly}
                                  value={item.quantity}
                                  onChange={(e) =>
                                    updateLineItem(item.lineId, {
                                      quantity: Number(e.target.value || 0),
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white font-bold tabular-nums outline-none disabled:opacity-75"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <label className="text-[10px] font-bold text-[#57534e]">Rate ₹</label>
                                <input
                                  type="number"
                                  min={0}
                                  disabled={isReadOnly}
                                  value={item.unitPrice}
                                  onChange={(e) =>
                                    updateLineItem(item.lineId, {
                                      unitPrice: Number(e.target.value || 0),
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white font-bold tabular-nums outline-none disabled:opacity-75"
                                />
                              </div>
                            </div>

                            {/* Detailed Item Cost, GST, Landed Cost & Margin Calculation Ledger */}
                            <div className="rounded-xl bg-white border border-[#efe8dc] p-2.5 space-y-1.5 text-[10px] text-[#3c352d] tabular-nums">
                              <div className="flex items-center justify-between font-extrabold text-[#1e1e24] border-b border-[#f4efe7] pb-1">
                                <span>Item Cost &amp; Profit Calculation</span>
                                <span className="text-[#6b5122]">
                                  Total Landed: {formatRupee(totalLandedLine)}
                                </span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span className="text-[#6b655e]">
                                  Base ({qtyNum} × {formatRupee(item.unitPrice)}
                                  {item.discountPercent > 0 ? ` − ${item.discountPercent}% disc` : ''}):
                                </span>
                                <strong>{formatRupee(item.taxableLineTotal)} ({formatRupee(netUnitRate)}/u)</strong>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span className="text-[#6b655e]">
                                  GST ({item.gstPercent}% · {item.isGstRecoverable ? 'ITC Excluded' : 'Added to Cost'}):
                                </span>
                                <strong>+{formatRupee(item.gstLineAmount)} → Bill {formatRupee(item.lineTotal)}</strong>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span className="text-[#6b655e]">
                                  Addl. Expenses ({(item.allocatedExpensePercent ?? 0).toFixed(1).replace(/\.0$/, '')}%):
                                </span>
                                <strong>+{formatRupee(allocExpUnit)}/u ({formatRupee(allocExpLineTotal)} total)</strong>
                              </div>
                              <div className="flex justify-between gap-2 pt-1 border-t border-[#f4efe7] font-bold">
                                <span>
                                  Landed/u = {formatRupee(netUnitRate)} + {formatRupee(allocExpUnit)}
                                  {nonItcGstUnit > 0 ? ` + ${formatRupee(nonItcGstUnit)} tax` : ''}:
                                </span>
                                <span className="text-[#1e1e24]">{formatRupee(item.landedCostPerUnit)}/u</span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-[#f4efe7]">
                                <div className="rounded-lg bg-[#e9f7ee]/70 px-2 py-1 text-[#122b1d]">
                                  <div className="font-bold text-[#1d5235]">
                                    Retail: {formatRupee(retailGst.primary)} ({retailGst.primaryLabel})
                                  </div>
                                  <div>
                                    Ex-tax {formatRupee(retailMargin.exTaxSellingPrice)} · GST {formatRupee(retailMargin.taxComponent)}
                                  </div>
                                  <div className="font-extrabold">
                                    Profit: {formatRupee(retailMargin.profitPerUnit)}/u · {retailMargin.marginOnSellingPct}% ({formatRupee(roundCurrency(retailMargin.profitPerUnit * qtyNum))} total)
                                  </div>
                                </div>
                                <div className="rounded-lg bg-[#eef5fc]/80 px-2 py-1 text-[#142538]">
                                  <div className="font-bold text-[#1d4870]">
                                    Wholesale: {formatRupee(wholesaleGst.primary)} ({wholesaleGst.primaryLabel})
                                  </div>
                                  <div>
                                    Ex-tax {formatRupee(wholesaleMargin.exTaxSellingPrice)} · GST {formatRupee(wholesaleMargin.taxComponent)}
                                  </div>
                                  <div className="font-extrabold">
                                    Profit: {formatRupee(wholesaleMargin.profitPerUnit)}/u · {wholesaleMargin.marginOnSellingPct}% ({formatRupee(roundCurrency(wholesaleMargin.profitPerUnit * qtyNum))} total)
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="sm:col-span-2 space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">
                                Product Name
                              </label>
                              <input
                                type="text"
                                value={item.productName}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, { productName: e.target.value })
                                }
                                onBlur={() =>
                                  !isReadOnly &&
                                  handleRematchLine(
                                    item.lineId,
                                    item.productName,
                                    item.productCode,
                                    item.size,
                                    item.variety
                                  )
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-bold text-[#1e1e24] outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">SKU / Code</label>
                              <input
                                type="text"
                                value={item.productCode}
                                placeholder="Add missing SKU"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { productCode: e.target.value })
                                }
                                onBlur={() =>
                                  !isReadOnly &&
                                  handleRematchLine(
                                    item.lineId,
                                    item.productName,
                                    item.productCode,
                                    item.size,
                                    item.variety
                                  )
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-semibold tabular-nums outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">HSN Code</label>
                              <input
                                type="text"
                                value={item.hsnCode || ''}
                                placeholder="Add HSN"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { hsnCode: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-semibold tabular-nums outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">Size</label>
                              <input
                                type="text"
                                value={item.size}
                                placeholder="Add size"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { size: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">Color</label>
                              <input
                                type="text"
                                value={item.color}
                                placeholder="Add color"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { color: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">Variety</label>
                              <input
                                type="text"
                                value={item.variety}
                                placeholder="Add variety"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { variety: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">Unit</label>
                              <input
                                type="text"
                                value={item.unit || 'pcs'}
                                placeholder="pcs / box / bag"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { unit: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                          </div>

                          {/* Master Product Link & Category */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-[10px] font-bold text-[#482a82]">
                                Master Product Match
                              </label>
                              {linkedProd && (
                                <button
                                  type="button"
                                  onClick={() => handleSyncLineFromMaster(item)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f1edfc] hover:bg-[#e5dcfb] border border-[#d6ccf2] text-[#482a82] text-[10px] font-bold transition-colors"
                                >
                                  <RefreshCw className="w-2.5 h-2.5" />
                                  <span>Sync Master</span>
                                </button>
                              )}
                            </div>
                            <select
                              disabled={isReadOnly}
                              value={
                                item.matchStatus === 'new'
                                  ? '__NEW__'
                                  : item.matchedProductId || '__NEW__'
                              }
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '__NEW__') {
                                  updateLineItem(item.lineId, {
                                    matchStatus: 'new',
                                    matchedProductId: undefined,
                                    matchReason: 'Create separate new product',
                                  });
                                } else {
                                  const found = products.find((p) => p.id === val);
                                  if (found) {
                                    updateLineItem(
                                      item.lineId,
                                      syncLineItemWithMasterProduct(item, found)
                                    );
                                  }
                                }
                              }}
                              className={`w-full px-2.5 py-1.5 rounded-xl border font-semibold outline-none ${
                                item.matchStatus === 'uncertain'
                                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                                  : 'border-[#d6ccf2] bg-[#f1edfc]/60 text-[#2c1952]'
                              }`}
                            >
                              <option value="__NEW__">+ Create New Master Product</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  Link: {p.name} ({p.sku} · {p.size || 'Std'})
                                </option>
                              ))}
                            </select>

                            {item.matchReason && (
                              <div className="text-[10px] text-[#6b655e]">{item.matchReason}</div>
                            )}

                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={item.categoryId}
                                onChange={(e) => {
                                  const nextCat = categories.find(
                                    (c) => c.id === e.target.value
                                  );
                                  updateLineEditableFields(item.lineId, {
                                    categoryId: e.target.value,
                                    subcategoryId: nextCat?.subcategories[0]?.id || '',
                                  });
                                }}
                                className="px-2 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-medium outline-none"
                              >
                                {categories.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={item.subcategoryId}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    subcategoryId: e.target.value,
                                  })
                                }
                                className="px-2 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-medium outline-none"
                              >
                                {(catObj?.subcategories || []).map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Stock Split, Batch, Discount & Tax Controls */}
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="text-[10px] font-bold text-[#1d5235]">Showroom</label>
                              <input
                                type="number"
                                min={0}
                                max={item.quantity}
                                disabled={isReadOnly}
                                value={item.showroomQty}
                                onChange={(e) => {
                                  const sr = Math.max(
                                    0,
                                    Math.min(item.quantity, Number(e.target.value || 0))
                                  );
                                  updateLineItem(item.lineId, {
                                    showroomQty: sr,
                                    warehouseQty: Math.max(0, item.quantity - sr),
                                  });
                                }}
                                className="w-full px-2 py-1 rounded-xl border border-[#bee2cc] bg-white font-semibold tabular-nums outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-[#1d4870]">Warehouse</label>
                              <input
                                type="number"
                                min={0}
                                max={item.quantity}
                                disabled={isReadOnly}
                                value={item.warehouseQty}
                                onChange={(e) => {
                                  const wh = Math.max(
                                    0,
                                    Math.min(item.quantity, Number(e.target.value || 0))
                                  );
                                  updateLineItem(item.lineId, {
                                    warehouseQty: wh,
                                    showroomQty: Math.max(0, item.quantity - wh),
                                  });
                                }}
                                className="w-full px-2 py-1 rounded-xl border border-[#cddff2] bg-white font-semibold tabular-nums outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-[#57534e]">Batch #</label>
                              <input
                                type="text"
                                value={item.batchNumber}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, { batchNumber: e.target.value })
                                }
                                className="w-full px-2 py-1 rounded-xl border border-[#e5ddd0] bg-white tabular-nums outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] font-bold text-[#6b5122]">Disc %</label>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                disabled={isReadOnly}
                                value={item.discountPercent}
                                onChange={(e) =>
                                  updateLineItem(item.lineId, {
                                    discountPercent: Number(e.target.value || 0),
                                  })
                                }
                                className="w-full px-2 py-1 rounded-xl border border-[#ecdab1] bg-white font-semibold tabular-nums outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-[#6e2d18]">GST %</label>
                              <input
                                type="number"
                                min={0}
                                max={28}
                                value={item.gstPercent}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    gstPercent: Number(e.target.value || 0),
                                  })
                                }
                                className="w-full px-2 py-1 rounded-xl border border-[#f0d1be] bg-white font-semibold tabular-nums outline-none"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <label className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#1d5235] cursor-pointer">
                              <input
                                type="checkbox"
                                disabled={isReadOnly}
                                checked={item.isGstRecoverable}
                                onChange={(e) =>
                                  updateLineItem(item.lineId, {
                                    isGstRecoverable: e.target.checked,
                                  })
                                }
                                className="accent-emerald-700"
                              />
                              <span>
                                {item.isGstRecoverable ? 'GST Credit (ITC)' : 'GST Added to Cost'}
                              </span>
                            </label>

                            <button
                              type="button"
                              onClick={() =>
                                updateLineEditableFields(item.lineId, {
                                  sellingTaxInclusive: !item.sellingTaxInclusive,
                                })
                              }
                              className="px-2.5 py-1 rounded-full bg-[#f1edfc] border border-[#d6ccf2] text-[#482a82] text-[10px] font-bold whitespace-nowrap"
                            >
                              {item.sellingTaxInclusive ? 'Selling: Tax Incl.' : 'Selling: + GST'}
                            </button>
                          </div>

                          {/* Item Content & Dynamic Fields Editor */}
                          <div className="rounded-2xl bg-[#faf7f2] border border-[#ebe4d8] p-2.5 space-y-2">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">
                                Content / Specifications
                              </label>
                              <input
                                type="text"
                                value={item.description || ''}
                                placeholder={
                                  linkedProd?.description ||
                                  'Add product specs, material, pack contents or notes'
                                }
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    description: e.target.value,
                                  })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white text-[11px] text-[#1e1e24] outline-none"
                              />
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold text-[#6b5122]">
                                Dynamic Fields ({dynamicFieldsList.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => handleAddItemDynamicField(item.lineId)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white hover:bg-[#fbf3e1] border border-[#e6dccb] text-[#5c4b37] text-[10px] font-bold transition-colors"
                              >
                                <Plus className="w-2.5 h-2.5" />
                                <span>Add Field</span>
                              </button>
                            </div>

                            {dynamicFieldsList.length > 0 && (
                              <div className="space-y-1.5">
                                {dynamicFieldsList.map((df) => (
                                  <div
                                    key={df.id}
                                    className="grid grid-cols-[1fr_1.2fr_auto] items-center gap-1.5"
                                  >
                                    <input
                                      type="text"
                                      value={df.label}
                                      placeholder="Field (e.g. Finish)"
                                      onChange={(e) =>
                                        handleUpdateItemDynamicField(item.lineId, df.id, {
                                          label: e.target.value,
                                        })
                                      }
                                      className="px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white text-[10px] font-bold text-[#5c4b37] outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={df.value}
                                      placeholder="Value (e.g. Matte)"
                                      onChange={(e) =>
                                        handleUpdateItemDynamicField(item.lineId, df.id, {
                                          value: e.target.value,
                                        })
                                      }
                                      className="px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white text-[10px] text-[#1e1e24] outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveItemDynamicField(item.lineId, df.id)
                                      }
                                      title="Remove field"
                                      className="w-6 h-6 rounded-full hover:bg-[#fdecef] text-[#9b2c43] inline-flex items-center justify-center transition-colors"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between text-[10px] font-semibold text-[#57534e] pt-1 border-t border-[#f0ece5]">
                            <span>
                              +Exp: {formatRupee(item.allocatedExpensePerUnit)} (
                              {(item.allocatedExpensePercent ?? 0).toFixed(1).replace(/\.0$/, '')}%)
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingLineId(item.lineId)}
                              className="font-extrabold text-[#1d4870] hover:underline"
                            >
                              Open Full Edit Popup →
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : reviewItemsLayout === 'list' ? (
              /* LIST VIEW (Responsive full-width horizontal rows with inline quick edits & expandable drawer) */
              <div className="space-y-2.5">
                {filteredAndSortedItems.map((item) => {
                  const linkedProd = item.matchedProductId
                    ? products.find((p) => p.id === item.matchedProductId)
                    : undefined;
                  const catObj =
                    categories.find((c) => c.id === item.categoryId) ||
                    (linkedProd
                      ? categories.find((c) => c.id === linkedProd.categoryId)
                      : undefined) ||
                    categories[0];
                  const subObj = catObj?.subcategories.find(
                    (s) => s.id === (item.subcategoryId || linkedProd?.subcategoryId)
                  );
                  const displayContent =
                    item.description ||
                    item.confidenceNote ||
                    linkedProd?.description ||
                    '';
                  const dynamicFieldsList = item.dynamicFields || [];
                  const retailMargin = computeSellingMargin(
                    item.landedCostPerUnit,
                    item.retailPrice,
                    item.gstPercent,
                    item.sellingTaxInclusive
                  );
                  const wholesaleMargin = computeSellingMargin(
                    item.landedCostPerUnit,
                    item.wholesalePrice,
                    item.gstPercent,
                    item.sellingTaxInclusive
                  );
                  const retailGst = getSellingGstDisplay(
                    item.retailPrice,
                    item.gstPercent,
                    item.sellingTaxInclusive,
                    gstViewMode
                  );
                  const wholesaleGst = getSellingGstDisplay(
                    item.wholesalePrice,
                    item.gstPercent,
                    item.sellingTaxInclusive,
                    gstViewMode
                  );
                  const itemMissing = missingInfoSummary.itemMissingMap[item.lineId] || [];
                  const draftImages = item.images || [];
                  const displayImages =
                    draftImages.length > 0 ? draftImages : linkedProd?.images || [];
                  const canUploadDirectly =
                    !isReadOnly || Boolean(item.matchedProductId);
                  const isExpanded =
                    expandedItemCardIds[item.lineId] ??
                    item.matchStatus === 'uncertain';

                  return (
                    <div
                      key={item.lineId}
                      className={`rounded-[20px] border p-3.5 sm:p-4 space-y-3 transition-all ${
                        !item.include
                          ? 'opacity-55 bg-[#f5f3ef] border-[#e2dcd2]'
                          : item.matchStatus === 'uncertain'
                          ? 'bg-[#fffaf0] border-[#e7c58a] shadow-2xs'
                          : 'bg-[#fdfbf8] border-[#ebe4d8] hover:border-[#d8cebe]'
                      }`}
                    >
                      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
                        {/* Left: Checkbox, Thumbnail, Pills & Product Identity */}
                        <div className="flex items-start gap-3 min-w-0 xl:w-[36%]">
                          <input
                            type="checkbox"
                            disabled={isReadOnly}
                            checked={item.include}
                            onChange={(e) =>
                              updateLineItem(item.lineId, { include: e.target.checked })
                            }
                            title="Include item in invoice"
                            className="accent-[#1e1e24] mt-1.5 w-3.5 h-3.5 cursor-pointer shrink-0"
                          />

                          {displayImages.length > 0 ? (
                            <img
                              src={displayImages[0].dataUrl}
                              alt={item.productName}
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 rounded-xl object-cover border border-[#ebe4d8] bg-white shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-[#fbf3e1] border border-[#ecdab1] text-[#755318] flex items-center justify-center shrink-0">
                              <ImageIcon className="w-4 h-4" />
                            </div>
                          )}

                          <div className="min-w-0 space-y-1 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[10px] font-bold tabular-nums">
                                {item.productCode || 'NO-SKU'}
                              </span>
                              {item.matchStatus === 'matched' && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[10px] font-bold">
                                  Matched
                                </span>
                              )}
                              {item.matchStatus === 'uncertain' && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#755318] text-[10px] font-bold">
                                  Review Match
                                </span>
                              )}
                              {item.matchStatus === 'new' && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#eef5fc] border border-[#cddff2] text-[#1d4870] text-[10px] font-bold">
                                  New Product
                                </span>
                              )}
                              {itemMissing.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedItemCardIds((prev) => ({
                                      ...prev,
                                      [item.lineId]: true,
                                    }))
                                  }
                                  className="px-2 py-0.5 rounded-full bg-[#fdf0e8] hover:bg-[#fae2d3] border border-[#f0d1be] text-[#8a3a18] text-[10px] font-extrabold"
                                  title={`Missing: ${itemMissing.join(', ')}`}
                                >
                                  {itemMissing.length} Missing · Add
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleCombineLineSelection(item.lineId)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold transition-colors ${
                                  combineSelectedLineIds.includes(item.lineId)
                                    ? 'bg-[#1d5235] border-[#1d5235] text-white'
                                    : 'bg-white hover:bg-[#e9f7ee] border-[#ebe4d8] text-[#57534e]'
                                }`}
                              >
                                <Check className="w-2.5 h-2.5" />
                                <span>
                                  {combineSelectedLineIds.includes(item.lineId)
                                    ? 'Selected'
                                    : 'Combine'}
                                </span>
                              </button>
                              {item.combinedVariants && item.combinedVariants.length > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] text-[10px] font-extrabold">
                                  {item.combinedVariants.length} Color Variants
                                </span>
                              )}
                              {linkedProd && (
                                <button
                                  type="button"
                                  onClick={() => handleSyncLineFromMaster(item)}
                                  title={`Sync description, specs & pricing from "${linkedProd.name}"`}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f1edfc] hover:bg-[#e4dbfa] border border-[#d6ccf2] text-[#482a82] text-[10px] font-bold transition-colors"
                                >
                                  <RefreshCw className="w-2.5 h-2.5" />
                                  <span>Sync Master</span>
                                </button>
                              )}
                            </div>

                            <div className="text-sm font-extrabold text-[#1e1e24] truncate">
                              {item.productName || 'Untitled Product'}
                            </div>
                            <div className="text-[11px] text-[#6b655e] truncate">
                              {[
                                item.size || 'Standard',
                                item.color,
                                item.variety,
                                catObj?.name,
                                subObj?.name,
                                item.hsnCode ? `HSN ${item.hsnCode}` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}{' '}
                              · SR {item.showroomQty} / WH {item.warehouseQty}
                            </div>
                            {(displayContent || dynamicFieldsList.length > 0) && (
                              <div className="space-y-1 pt-0.5">
                                {displayContent && (
                                  <div className="text-[11px] text-[#57534e] truncate">
                                    {displayContent}
                                  </div>
                                )}
                                {dynamicFieldsList.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1">
                                    {dynamicFieldsList.map((df) => (
                                      <span
                                        key={df.id}
                                        className="px-2 py-0.5 rounded-full bg-white border border-[#e6dccb] text-[10px] text-[#3c352d]"
                                      >
                                        <strong className="font-bold text-[#6b5122]">
                                          {df.label || 'Attr'}:
                                        </strong>{' '}
                                        <span>{df.value || '—'}</span>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Middle: Inline Editable Metrics Grid */}
                        <div
                          className={`grid gap-2 xl:flex-1 ${
                            priceViewOption === 'both'
                              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-6'
                              : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
                          }`}
                        >
                          <div className="rounded-xl bg-white border border-[#ebe4d8] px-2.5 py-1.5">
                            <div className="text-[10px] font-semibold text-[#78716c]">Qty</div>
                            <input
                              type="number"
                              min={0}
                              disabled={isReadOnly}
                              value={item.quantity}
                              onChange={(e) =>
                                updateLineItem(item.lineId, {
                                  quantity: Number(e.target.value || 0),
                                })
                              }
                              className="w-full text-xs font-extrabold text-[#1e1e24] tabular-nums bg-transparent outline-none disabled:opacity-75"
                            />
                          </div>

                          <div className="rounded-xl bg-white border border-[#ebe4d8] px-2.5 py-1.5">
                            <div className="text-[10px] font-semibold text-[#78716c]">Rate ₹</div>
                            <input
                              type="number"
                              min={0}
                              disabled={isReadOnly}
                              value={item.unitPrice}
                              onChange={(e) =>
                                updateLineItem(item.lineId, {
                                  unitPrice: Number(e.target.value || 0),
                                })
                              }
                              className="w-full text-xs font-extrabold text-[#1e1e24] tabular-nums bg-transparent outline-none disabled:opacity-75"
                            />
                          </div>

                          <div className="rounded-xl bg-[#fbf3e1]/65 border border-[#ecdab1] px-2.5 py-1.5">
                            <div className="text-[10px] font-semibold text-[#6b5122]">Landed/u</div>
                            <div className="text-xs font-extrabold text-[#1e1e24] tabular-nums pt-0.5">
                              {formatRupee(item.landedCostPerUnit)}
                            </div>
                          </div>

                          {priceViewOption !== 'wholesale' && (
                            <div className="rounded-xl bg-[#e9f7ee]/65 border border-[#bee2cc] px-2.5 py-1.5">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-bold text-[#1d5235]">Retail</span>
                                <span className="font-extrabold text-[#1d5235] tabular-nums">
                                  {retailMargin.marginOnSellingPct}%
                                </span>
                              </div>
                              <input
                                type="number"
                                min={0}
                                value={item.retailPrice}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    retailPrice: Number(e.target.value || 0),
                                  })
                                }
                                className="w-full text-xs font-extrabold text-[#122b1d] tabular-nums bg-transparent outline-none"
                              />
                              <div className="text-[9px] font-semibold text-[#286342] tabular-nums truncate">
                                {retailGst.primaryLabel}: {formatRupee(retailGst.primary)}
                              </div>
                            </div>
                          )}

                          {priceViewOption !== 'retail' && (
                            <div className="rounded-xl bg-[#eef5fc]/85 border border-[#cddff2] px-2.5 py-1.5">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-bold text-[#1d4870]">W/sale</span>
                                <span className="font-extrabold text-[#1d4870] tabular-nums">
                                  {wholesaleMargin.marginOnSellingPct}%
                                </span>
                              </div>
                              <input
                                type="number"
                                min={0}
                                value={item.wholesalePrice}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    wholesalePrice: Number(e.target.value || 0),
                                  })
                                }
                                className="w-full text-xs font-extrabold text-[#142538] tabular-nums bg-transparent outline-none"
                              />
                              <div className="text-[9px] font-semibold text-[#35628c] tabular-nums truncate">
                                {wholesaleGst.primaryLabel}: {formatRupee(wholesaleGst.primary)}
                              </div>
                            </div>
                          )}

                          <div className="rounded-xl bg-white border border-[#ebe4d8] px-2.5 py-1.5 text-right">
                            <div className="text-[10px] font-semibold text-[#78716c]">
                              {gstViewMode === 'incl' ? 'Total (Incl. GST)' : 'Total (Excl. GST)'}
                            </div>
                            <div className="text-xs font-black text-[#1e1e24] tabular-nums pt-0.5">
                              {formatRupee(
                                gstViewMode === 'incl'
                                  ? item.lineTotal
                                  : item.taxableLineTotal
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Photos Pill + Edit Modal, Inspect Drawer, WhatsApp & Delete Actions */}
                        <div className="flex flex-wrap xl:flex-nowrap items-center justify-between xl:justify-end gap-2 lg:gap-1.5 shrink-0">
                          {canUploadDirectly && (
                            <label
                              title={
                                displayImages.length > 0
                                  ? `Upload more photos (${displayImages.length} attached)`
                                  : 'Upload product photos'
                              }
                              aria-label={
                                displayImages.length > 0
                                  ? `Upload more photos (${displayImages.length} attached)`
                                  : 'Upload product photos'
                              }
                              className="px-3 py-1.5 lg:px-0 lg:py-0 lg:w-8 lg:h-8 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold inline-flex items-center justify-center gap-1 lg:gap-0 cursor-pointer whitespace-nowrap transition-colors shrink-0"
                            >
                              <Upload className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
                              <span className="lg:hidden">
                                {displayImages.length > 0
                                  ? `+ Photos (${displayImages.length})`
                                  : '+ Upload Photos'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={(e) => {
                                  handleLineItemImagesUpload(item, e.target.files);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setVariantEditingLineId(item.lineId)}
                              aria-label={
                                item.combinedVariants?.length
                                  ? `Edit Variants (${item.combinedVariants.length})`
                                  : 'Edit Variants'
                              }
                              title={
                                item.combinedVariants?.length
                                  ? `Variants (${item.combinedVariants.length}) — Edit Product Variants (colors, SKUs, qty, prices & images)`
                                  : 'Edit Product Variants (colors, SKUs, qty, prices & images)'
                              }
                              className="px-3 py-1.5 lg:px-0 lg:py-0 lg:w-8 lg:h-8 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 lg:gap-0 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Palette className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
                              <span className="lg:hidden">
                                Variants
                                {item.combinedVariants?.length
                                  ? ` (${item.combinedVariants.length})`
                                  : ''}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingLineId(item.lineId)}
                              aria-label="Edit item"
                              title="Edit Retail, Wholesale & all product details"
                              className="px-3 py-1.5 rounded-full bg-[#fbf3e1] hover:bg-[#f5e7c9] border border-[#ecdab1] text-[#6b5122] text-[11px] font-extrabold inline-flex lg:hidden items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedItemCardIds((prev) => ({
                                  ...prev,
                                  [item.lineId]: !isExpanded,
                                }))
                              }
                              title={isExpanded ? 'Hide inline details' : 'Inspect & edit inline details'}
                              className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
                                isExpanded
                                  ? 'bg-[#111115] border-[#111115] text-white'
                                  : 'bg-[#faf6ef] hover:bg-[#f0e8da] border-[#e6dccb] text-[#5c4b37]'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setQuickWaShareTitle(
                                  `Share ${item.productName || 'Product'} on WhatsApp`
                                );
                                setQuickWaShareItems(mapInvoiceLinesToShareItems([item]));
                              }}
                              title="Share product details & photo on WhatsApp"
                              className="w-8 h-8 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] flex lg:hidden items-center justify-center transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>

                            {!isReadOnly && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateActiveInvoice((inv) => ({
                                    ...inv,
                                    items: inv.items.filter(
                                      (x) => x.lineId !== item.lineId
                                    ),
                                  }))
                                }
                                title="Remove item"
                                className={`${DELETE_CIRCLE_BTN} w-8 h-8 flex lg:hidden`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Desktop-only 3-dots dropdown containing Edit, WhatsApp & Delete */}
                            <div className="hidden lg:block relative" data-list-actions-menu>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenListActionsLineId((prev) =>
                                    prev === item.lineId ? null : item.lineId
                                  )
                                }
                                aria-label="More item actions"
                                aria-expanded={openListActionsLineId === item.lineId}
                                title="More actions (Edit, WhatsApp, Remove)"
                                className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${
                                  openListActionsLineId === item.lineId
                                    ? 'bg-[#111115] border-[#111115] text-white'
                                    : 'bg-[#faf6ef] hover:bg-[#f0e8da] border-[#e6dccb] text-[#5c4b37]'
                                }`}
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>

                              {openListActionsLineId === item.lineId && (
                                <div className="absolute right-0 top-full mt-1.5 w-48 rounded-2xl bg-white border border-[#e6dccb] shadow-lg p-1.5 z-30 space-y-0.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingLineId(item.lineId);
                                      setOpenListActionsLineId(null);
                                    }}
                                    className="w-full px-3 py-2 rounded-xl hover:bg-[#fbf3e1] text-left text-xs font-bold text-[#4a3512] flex items-center gap-2 transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5 text-[#6b5122] shrink-0" />
                                    <span>Edit Details</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setQuickWaShareTitle(
                                        `Share ${item.productName || 'Product'} on WhatsApp`
                                      );
                                      setQuickWaShareItems(mapInvoiceLinesToShareItems([item]));
                                      setOpenListActionsLineId(null);
                                    }}
                                    className="w-full px-3 py-2 rounded-xl hover:bg-[#e9f7ee] text-left text-xs font-bold text-[#1d5235] flex items-center gap-2 transition-colors"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 text-[#1d5235] shrink-0" />
                                    <span>Share on WhatsApp</span>
                                  </button>

                                  {!isReadOnly && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateActiveInvoice((inv) => ({
                                          ...inv,
                                          items: inv.items.filter(
                                            (x) => x.lineId !== item.lineId
                                          ),
                                        }));
                                        setOpenListActionsLineId(null);
                                      }}
                                      className="w-full px-3 py-2 rounded-xl hover:bg-[#fdecef] text-left text-xs font-bold text-[#9b2c43] flex items-center gap-2 transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 text-[#9b2c43] shrink-0" />
                                      <span>Remove Item</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Attached Photos Strip when multiple images exist */}
                      {displayImages.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5 pl-6">
                          {displayImages.map((im) => (
                            <div
                              key={im.id}
                              className="relative w-10 h-9 rounded-lg overflow-hidden border border-[#e3d7c3] bg-white shrink-0"
                            >
                              <img
                                src={im.dataUrl}
                                alt={im.caption || item.productName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              {!isReadOnly && draftImages.some((x) => x.id === im.id) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateLineItem(item.lineId, {
                                      images: draftImages.filter((x) => x.id !== im.id),
                                    })
                                  }
                                  className="absolute top-0 right-0 w-3.5 h-3.5 bg-black/70 text-white flex items-center justify-center rounded-bl"
                                  title="Remove photo"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Expandable Full Details & Matching Drawer inside List Row */}
                      {isExpanded && (
                        <div className="pt-3 border-t border-[#ebe4d8] grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#1d5235]">Retail ₹</label>
                              <input
                                type="number"
                                min={0}
                                value={item.retailPrice}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    retailPrice: Number(e.target.value || 0),
                                  })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#bee2cc] bg-white font-extrabold text-[#122b1d] tabular-nums outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#1d4870]">Wholesale ₹</label>
                              <input
                                type="number"
                                min={0}
                                value={item.wholesalePrice}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    wholesalePrice: Number(e.target.value || 0),
                                  })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#cddff2] bg-white font-extrabold text-[#142538] tabular-nums outline-none"
                              />
                            </div>
                            <div className="col-span-2 space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">
                                Product Name
                              </label>
                              <input
                                type="text"
                                value={item.productName}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, { productName: e.target.value })
                                }
                                onBlur={() =>
                                  !isReadOnly &&
                                  handleRematchLine(
                                    item.lineId,
                                    item.productName,
                                    item.productCode,
                                    item.size,
                                    item.variety
                                  )
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-bold text-[#1e1e24] outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">SKU / Code</label>
                              <input
                                type="text"
                                value={item.productCode}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, { productCode: e.target.value })
                                }
                                onBlur={() =>
                                  !isReadOnly &&
                                  handleRematchLine(
                                    item.lineId,
                                    item.productName,
                                    item.productCode,
                                    item.size,
                                    item.variety
                                  )
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-semibold tabular-nums outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">Size</label>
                              <input
                                type="text"
                                value={item.size}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, { size: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">Color</label>
                              <input
                                type="text"
                                value={item.color}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, { color: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#57534e]">Variety</label>
                              <input
                                type="text"
                                value={item.variety}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, { variety: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <label className="text-[10px] font-bold text-[#482a82]">
                                  Master Product Match
                                </label>
                                {linkedProd && (
                                  <button
                                    type="button"
                                    onClick={() => handleSyncLineFromMaster(item)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f1edfc] hover:bg-[#e5dcfb] border border-[#d6ccf2] text-[#482a82] text-[10px] font-bold transition-colors"
                                  >
                                    <RefreshCw className="w-2.5 h-2.5" />
                                    <span>Sync Master</span>
                                  </button>
                                )}
                              </div>
                              <select
                                disabled={isReadOnly}
                                value={
                                  item.matchStatus === 'new'
                                    ? '__NEW__'
                                    : item.matchedProductId || '__NEW__'
                                }
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === '__NEW__') {
                                    updateLineItem(item.lineId, {
                                      matchStatus: 'new',
                                      matchedProductId: undefined,
                                      matchReason: 'Create separate new product',
                                    });
                                  } else {
                                    const found = products.find((p) => p.id === val);
                                    if (found) {
                                      updateLineItem(
                                        item.lineId,
                                        syncLineItemWithMasterProduct(item, found)
                                      );
                                    }
                                  }
                                }}
                                className={`w-full px-2.5 py-1.5 rounded-xl border font-semibold outline-none ${
                                  item.matchStatus === 'uncertain'
                                    ? 'border-amber-300 bg-amber-50 text-amber-950'
                                    : 'border-[#d6ccf2] bg-[#f1edfc]/60 text-[#2c1952]'
                                }`}
                              >
                                <option value="__NEW__">+ Create New Master Product</option>
                                {products.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    Link: {p.name} ({p.sku} · {p.size || 'Std'})
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-[#57534e]">Category</label>
                                <select
                                  value={item.categoryId}
                                  onChange={(e) => {
                                    const nextCat = categories.find(
                                      (c) => c.id === e.target.value
                                    );
                                    updateLineEditableFields(item.lineId, {
                                      categoryId: e.target.value,
                                      subcategoryId: nextCat?.subcategories[0]?.id || '',
                                    });
                                  }}
                                  className="w-full px-2 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-medium outline-none"
                                >
                                  {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-[#57534e]">Subcategory</label>
                                <select
                                  value={item.subcategoryId}
                                  onChange={(e) =>
                                    updateLineEditableFields(item.lineId, {
                                      subcategoryId: e.target.value,
                                    })
                                  }
                                  className="w-full px-2 py-1.5 rounded-xl border border-[#e5ddd0] bg-white font-medium outline-none"
                                >
                                  {(catObj?.subcategories || []).map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="text-[10px] font-bold text-[#1d5235]">Showroom</label>
                                <input
                                  type="number"
                                  min={0}
                                  max={item.quantity}
                                  disabled={isReadOnly}
                                  value={item.showroomQty}
                                  onChange={(e) => {
                                    const sr = Math.max(
                                      0,
                                      Math.min(item.quantity, Number(e.target.value || 0))
                                    );
                                    updateLineItem(item.lineId, {
                                      showroomQty: sr,
                                      warehouseQty: Math.max(0, item.quantity - sr),
                                    });
                                  }}
                                  className="w-full px-2 py-1 rounded-xl border border-[#bee2cc] bg-white font-semibold tabular-nums outline-none"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-bold text-[#1d4870]">Warehouse</label>
                                <input
                                  type="number"
                                  min={0}
                                  max={item.quantity}
                                  disabled={isReadOnly}
                                  value={item.warehouseQty}
                                  onChange={(e) => {
                                    const wh = Math.max(
                                      0,
                                      Math.min(item.quantity, Number(e.target.value || 0))
                                    );
                                    updateLineItem(item.lineId, {
                                      warehouseQty: wh,
                                      showroomQty: Math.max(0, item.quantity - wh),
                                    });
                                  }}
                                  className="w-full px-2 py-1 rounded-xl border border-[#cddff2] bg-white font-semibold tabular-nums outline-none"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-bold text-[#57534e]">Batch #</label>
                                <input
                                  type="text"
                                  value={item.batchNumber}
                                  onChange={(e) =>
                                    updateLineEditableFields(item.lineId, { batchNumber: e.target.value })
                                  }
                                  className="w-full px-2 py-1 rounded-xl border border-[#e5ddd0] bg-white tabular-nums outline-none"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[10px] font-bold text-[#6b5122]">Disc %</label>
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  disabled={isReadOnly}
                                  value={item.discountPercent}
                                  onChange={(e) =>
                                    updateLineItem(item.lineId, {
                                      discountPercent: Number(e.target.value || 0),
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded-xl border border-[#ecdab1] bg-white font-semibold tabular-nums outline-none"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-bold text-[#6e2d18]">GST %</label>
                                <input
                                  type="number"
                                  min={0}
                                  max={28}
                                  value={item.gstPercent}
                                  onChange={(e) =>
                                    updateLineEditableFields(item.lineId, {
                                      gstPercent: Number(e.target.value || 0),
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded-xl border border-[#f0d1be] bg-white font-semibold tabular-nums outline-none"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                              <label className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#1d5235] cursor-pointer">
                                <input
                                  type="checkbox"
                                  disabled={isReadOnly}
                                  checked={item.isGstRecoverable}
                                  onChange={(e) =>
                                    updateLineItem(item.lineId, {
                                      isGstRecoverable: e.target.checked,
                                    })
                                  }
                                  className="accent-emerald-700"
                                />
                                <span>
                                  {item.isGstRecoverable ? 'GST Credit (ITC)' : 'GST Added to Cost'}
                                </span>
                              </label>

                              <button
                                type="button"
                                onClick={() =>
                                  updateLineEditableFields(item.lineId, {
                                    sellingTaxInclusive: !item.sellingTaxInclusive,
                                  })
                                }
                                className="px-2.5 py-1 rounded-full bg-[#f1edfc] border border-[#d6ccf2] text-[#482a82] text-[10px] font-bold whitespace-nowrap"
                              >
                                {item.sellingTaxInclusive ? 'Selling: Tax Incl.' : 'Selling: + GST'}
                              </button>
                            </div>

                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                onClick={() => setEditingLineId(item.lineId)}
                                className="text-[10px] font-extrabold text-[#1d4870] hover:underline"
                              >
                                Open Full Edit Popup →
                              </button>
                            </div>
                          </div>

                          {/* Full-width Content & Dynamic Fields Editor inside List Inspect Drawer */}
                          <div className="md:col-span-3 rounded-2xl bg-white border border-[#ebe4d8] p-3 space-y-2">
                            <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-2 items-end">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-[#57534e]">
                                  Content / Specifications
                                </label>
                                <input
                                  type="text"
                                  value={item.description || ''}
                                  placeholder={
                                    linkedProd?.description ||
                                    'Add product specs, material, pack contents or notes'
                                  }
                                  onChange={(e) =>
                                    updateLineEditableFields(item.lineId, {
                                      description: e.target.value,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-xl border border-[#e5ddd0] bg-[#faf7f2]/50 focus:bg-white text-[11px] text-[#1e1e24] outline-none"
                                />
                              </div>

                              <div className="flex items-center justify-between gap-2 pb-0.5">
                                <span className="text-[10px] font-bold text-[#6b5122]">
                                  Dynamic Fields ({dynamicFieldsList.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleAddItemDynamicField(item.lineId)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#faf7f2] hover:bg-[#fbf3e1] border border-[#e6dccb] text-[#5c4b37] text-[10px] font-bold transition-colors"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Add Dynamic Field</span>
                                </button>
                              </div>
                            </div>

                            {dynamicFieldsList.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                                {dynamicFieldsList.map((df) => (
                                  <div
                                    key={df.id}
                                    className="grid grid-cols-[1fr_1.2fr_auto] items-center gap-1.5 rounded-xl bg-[#faf7f2] border border-[#ebe4d8] p-1.5"
                                  >
                                    <input
                                      type="text"
                                      value={df.label}
                                      placeholder="Field label"
                                      onChange={(e) =>
                                        handleUpdateItemDynamicField(item.lineId, df.id, {
                                          label: e.target.value,
                                        })
                                      }
                                      className="px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white text-[10px] font-bold text-[#5c4b37] outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={df.value}
                                      placeholder="Value"
                                      onChange={(e) =>
                                        handleUpdateItemDynamicField(item.lineId, df.id, {
                                          value: e.target.value,
                                        })
                                      }
                                      className="px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white text-[10px] text-[#1e1e24] outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveItemDynamicField(item.lineId, df.id)
                                      }
                                      title="Remove field"
                                      className="w-6 h-6 rounded-full hover:bg-[#fdecef] text-[#9b2c43] inline-flex items-center justify-center transition-colors"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* TABLE VIEW (Toggleable Full Spreadsheet Mode) */
              <div className="overflow-x-auto border border-[#ebe4d8] rounded-[22px] shadow-2xs bg-white">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="text-[11px] font-bold border-b border-[#ebe4d8]">
                    <tr>
                      <th className="py-2.5 px-2.5 w-8 bg-[#fdfbf8] text-[#57534e] text-center">Use</th>
                      <th className="py-2.5 px-3 min-w-[235px] bg-[#fbf3e1] text-[#5e481b]">
                        <div>Product &amp; Variant</div>
                        <div className="text-[10px] font-medium text-[#7c6131]">
                          Name, SKU, Size, Color &amp; Variety
                        </div>
                      </th>
                      <th className="py-2.5 px-3 min-w-[195px] bg-[#f2edfc] text-[#482a82]">
                        <div>Master Match &amp; Category</div>
                        <div className="text-[10px] font-medium text-[#5e4399]">
                          Link Existing or Create New
                        </div>
                      </th>
                      <th className="py-2.5 px-2.5 text-right min-w-[170px] bg-[#eef5fc] text-[#1d4870]">
                        <div>Qty &amp; Stock Split</div>
                        <div className="text-[10px] font-medium text-[#35628c]">
                          Showroom + Warehouse &amp; Batch
                        </div>
                      </th>
                      <th className="py-2.5 px-2.5 text-right min-w-[168px] bg-[#fdf0e8] text-[#6e2d18]">
                        <div>Purchase Rate &amp; GST</div>
                        <div className="text-[10px] font-medium text-[#8a472e]">
                          Unit Rate, Disc % &amp; ITC Credit
                        </div>
                      </th>
                      <th className="py-2.5 px-2.5 text-right min-w-[115px] bg-[#e9f7ee] text-[#1d5235]">
                        <div>Landed Cost</div>
                        <div className="text-[10px] font-medium text-[#286342]">
                          True Unit Cost (+Exp)
                        </div>
                      </th>
                      <th className="py-2.5 px-3 min-w-[230px] bg-[#fdecef] text-[#881d38]">
                        <div>Selling Prices &amp; Profit</div>
                        <div className="text-[10px] font-medium text-[#9b3d54]">
                          Retail, Wholesale &amp; Margins
                        </div>
                      </th>
                      <th className="py-2.5 px-2.5 w-20 text-right bg-[#fdfbf8] text-[#57534e]">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#efe8dc]">
                    {filteredAndSortedItems.map((item) => {
                      const linkedProd = item.matchedProductId
                        ? products.find((p) => p.id === item.matchedProductId)
                        : undefined;
                      const catObj =
                        categories.find((c) => c.id === item.categoryId) ||
                        (linkedProd
                          ? categories.find((c) => c.id === linkedProd.categoryId)
                          : undefined) ||
                        categories[0];
                      const dynamicFieldsList = item.dynamicFields || [];
                      const retailMargin = computeSellingMargin(
                        item.landedCostPerUnit,
                        item.retailPrice,
                        item.gstPercent,
                        item.sellingTaxInclusive
                      );
                      const wholesaleMargin = computeSellingMargin(
                        item.landedCostPerUnit,
                        item.wholesalePrice,
                        item.gstPercent,
                        item.sellingTaxInclusive
                      );

                      return (
                        <tr
                          key={item.lineId}
                          className={`align-top transition-colors ${
                            !item.include
                              ? 'opacity-50 bg-stone-100 border-l-4 border-l-stone-300'
                              : item.matchStatus === 'uncertain'
                              ? 'bg-amber-50/50 hover:bg-amber-50/80 border-l-4 border-l-amber-500'
                              : item.matchStatus === 'matched'
                              ? 'bg-white hover:bg-emerald-50/25 border-l-4 border-l-emerald-500'
                              : 'bg-sky-50/15 hover:bg-sky-50/40 border-l-4 border-l-sky-500'
                          }`}
                        >
                          {/* Include checkbox */}
                          <td className="py-3 px-2.5 text-center">
                            <input
                              type="checkbox"
                              disabled={isReadOnly}
                              checked={item.include}
                              onChange={(e) =>
                                updateLineItem(item.lineId, { include: e.target.checked })
                              }
                              className="accent-[#1e1e24] mt-1.5 w-3.5 h-3.5 cursor-pointer"
                            />
                          </td>

                          {/* Product & Variant */}
                          <td className="py-3 px-3 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => toggleCombineLineSelection(item.lineId)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold transition-colors ${
                                  combineSelectedLineIds.includes(item.lineId)
                                    ? 'bg-[#1d5235] border-[#1d5235] text-white'
                                    : 'bg-[#faf7f2] hover:bg-[#e9f7ee] border-[#e3d7c3] text-[#57534e]'
                                }`}
                              >
                                <Check className="w-2.5 h-2.5" />
                                <span>
                                  {combineSelectedLineIds.includes(item.lineId)
                                    ? 'Selected for Combine'
                                    : 'Select to Combine'}
                                </span>
                              </button>
                              {item.combinedVariants && item.combinedVariants.length > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[10px] font-extrabold">
                                  {item.combinedVariants.length} Color Variants
                                </span>
                              )}
                            </div>
                            <input
                              type="text"
                              disabled={isReadOnly}
                              value={item.productName}
                              placeholder="Product name *"
                              onChange={(e) => {
                                const val = e.target.value;
                                updateLineItem(item.lineId, { productName: val });
                              }}
                              onBlur={() =>
                                !isReadOnly &&
                                handleRematchLine(
                                  item.lineId,
                                  item.productName,
                                  item.productCode,
                                  item.size,
                                  item.variety
                                )
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-[#e3d7c3] bg-[#fffdf8] focus:bg-white focus:border-amber-500 font-bold text-[#1e1e24] outline-none disabled:bg-stone-50"
                            />
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                disabled={isReadOnly}
                                value={item.productCode}
                                placeholder="SKU / Code"
                                onChange={(e) =>
                                  updateLineItem(item.lineId, { productCode: e.target.value })
                                }
                                onBlur={() =>
                                  !isReadOnly &&
                                  handleRematchLine(
                                    item.lineId,
                                    item.productName,
                                    item.productCode,
                                    item.size,
                                    item.variety
                                  )
                                }
                                className="px-2 py-1 rounded-lg border border-[#ebe3d5] bg-[#faf7f2] focus:bg-white text-[11px] font-semibold tabular-nums outline-none disabled:bg-stone-50"
                              />
                              <input
                                type="text"
                                disabled={isReadOnly}
                                value={item.size}
                                placeholder="Size (12 inch)"
                                onChange={(e) =>
                                  updateLineItem(item.lineId, { size: e.target.value })
                                }
                                className="px-2 py-1 rounded-lg border border-[#ebe3d5] bg-[#faf7f2] focus:bg-white text-[11px] outline-none disabled:bg-stone-50"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                disabled={isReadOnly}
                                value={item.color}
                                placeholder="Color"
                                onChange={(e) =>
                                  updateLineItem(item.lineId, { color: e.target.value })
                                }
                                className="px-2 py-1 rounded-lg border border-[#ebe3d5] bg-[#faf7f2] focus:bg-white text-[11px] outline-none disabled:bg-stone-50"
                              />
                              <input
                                type="text"
                                disabled={isReadOnly}
                                value={item.variety}
                                placeholder="Variety"
                                onChange={(e) =>
                                  updateLineItem(item.lineId, { variety: e.target.value })
                                }
                                className="px-2 py-1 rounded-lg border border-[#ebe3d5] bg-[#faf7f2] focus:bg-white text-[11px] outline-none disabled:bg-stone-50"
                              />
                            </div>

                            <input
                              type="text"
                              value={item.description || ''}
                              placeholder={
                                linkedProd?.description || 'Content / specifications...'
                              }
                              onChange={(e) =>
                                updateLineEditableFields(item.lineId, {
                                  description: e.target.value,
                                })
                              }
                              className="w-full px-2 py-1 rounded-lg border border-[#ebe3d5] bg-[#faf7f2] focus:bg-white text-[11px] text-[#3c352d] outline-none"
                            />

                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span className="text-[10px] font-bold text-[#6b5122]">
                                  Fields ({dynamicFieldsList.length})
                                  {item.hsnCode ? ` · HSN ${item.hsnCode}` : ''}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleAddItemDynamicField(item.lineId)}
                                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#faf7f2] hover:bg-[#fbf3e1] border border-[#e3d7c3] text-[10px] font-bold text-[#5c4b37]"
                                >
                                  <Plus className="w-2.5 h-2.5" />
                                  <span>Field</span>
                                </button>
                              </div>
                              {dynamicFieldsList.length > 0 && (
                                <div className="space-y-1">
                                  {dynamicFieldsList.map((df) => (
                                    <div
                                      key={df.id}
                                      className="grid grid-cols-[0.9fr_1.1fr_auto] items-center gap-1"
                                    >
                                      <input
                                        type="text"
                                        value={df.label}
                                        placeholder="Label"
                                        onChange={(e) =>
                                          handleUpdateItemDynamicField(item.lineId, df.id, {
                                            label: e.target.value,
                                          })
                                        }
                                        className="px-1.5 py-0.5 rounded border border-[#ebe3d5] bg-white text-[10px] font-semibold outline-none"
                                      />
                                      <input
                                        type="text"
                                        value={df.value}
                                        placeholder="Value"
                                        onChange={(e) =>
                                          handleUpdateItemDynamicField(item.lineId, df.id, {
                                            value: e.target.value,
                                          })
                                        }
                                        className="px-1.5 py-0.5 rounded border border-[#ebe3d5] bg-white text-[10px] outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRemoveItemDynamicField(item.lineId, df.id)
                                        }
                                        title="Remove field"
                                        className="w-5 h-5 rounded-full hover:bg-[#fdecef] text-[#9b2c43] inline-flex items-center justify-center"
                                      >
                                        <X className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Direct Multi-Image Upload Strip for Product */}
                            {(() => {
                              const draftImages = item.images || [];
                              const canUploadDirectly = !isReadOnly || Boolean(item.matchedProductId);
                              return (
                                <div className="pt-1 space-y-1.5">
                                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    {canUploadDirectly && (
                                      <label className="px-2.5 py-1 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors">
                                        <Upload className="w-3 h-3" />
                                        <span>
                                          {draftImages.length > 0 || (linkedProd?.images.length || 0) > 0
                                            ? '+ Add More Photos'
                                            : '+ Upload Photos'}
                                        </span>
                                        <input
                                          type="file"
                                          accept="image/*"
                                          multiple
                                          className="hidden"
                                          onChange={(e) => {
                                            handleLineItemImagesUpload(item, e.target.files);
                                            e.target.value = '';
                                          }}
                                        />
                                      </label>
                                    )}
                                    <span className="text-[10px] font-semibold text-[#78716c]">
                                      {linkedProd
                                        ? `${linkedProd.images.length} saved${
                                            draftImages.length > 0 ? ` + ${draftImages.length} new` : ''
                                          }`
                                        : draftImages.length > 0
                                        ? `${draftImages.length} photo(s) ready`
                                        : 'No photos yet'}
                                    </span>
                                  </div>

                                  {(draftImages.length > 0 || (isReadOnly && (linkedProd?.images.length || 0) > 0)) && (
                                    <div className="flex flex-wrap gap-1">
                                      {(draftImages.length > 0 ? draftImages : linkedProd?.images || []).map((im) => (
                                        <div
                                          key={im.id}
                                          className="relative w-9 h-8 rounded-md overflow-hidden border border-[#e3d7c3] bg-white shrink-0"
                                        >
                                          <img
                                            src={im.dataUrl}
                                            alt={im.caption || item.productName}
                                            referrerPolicy="no-referrer"
                                            className="w-full h-full object-cover"
                                          />
                                          {!isReadOnly && draftImages.some((x) => x.id === im.id) && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                updateLineItem(item.lineId, {
                                                  images: draftImages.filter((x) => x.id !== im.id),
                                                })
                                              }
                                              className="absolute top-0 right-0 w-3.5 h-3.5 bg-black/70 text-white flex items-center justify-center rounded-bl"
                                              title="Remove photo"
                                            >
                                              <X className="w-2.5 h-2.5" />
                                            </button>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </td>

                          {/* Master Match & Category */}
                          <td className="py-3 px-3 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                              {item.matchStatus === 'matched' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                                  Matched Existing
                                </span>
                              )}
                              {item.matchStatus === 'uncertain' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300">
                                  <AlertTriangle className="w-3 h-3 text-amber-700" />
                                  Review Match
                                </span>
                              )}
                              {item.matchStatus === 'new' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900 border border-sky-200">
                                  <Tag className="w-3 h-3 text-sky-700" />
                                  New Product
                                </span>
                              )}
                              {linkedProd && (
                                <button
                                  type="button"
                                  onClick={() => handleSyncLineFromMaster(item)}
                                  title={`Sync description, specs & pricing from "${linkedProd.name}"`}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f1edfc] hover:bg-[#e4dbfa] border border-[#d6ccf2] text-[#482a82] text-[10px] font-bold transition-colors"
                                >
                                  <RefreshCw className="w-2.5 h-2.5" />
                                  <span>Sync</span>
                                </button>
                              )}
                            </div>

                            <select
                              disabled={isReadOnly}
                              value={
                                item.matchStatus === 'new'
                                  ? '__NEW__'
                                  : item.matchedProductId || '__NEW__'
                              }
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '__NEW__') {
                                  updateLineItem(item.lineId, {
                                    matchStatus: 'new',
                                    matchedProductId: undefined,
                                    matchReason: 'Create separate new product',
                                  });
                                } else {
                                  const found = products.find((p) => p.id === val);
                                  if (found) {
                                    updateLineItem(
                                      item.lineId,
                                      syncLineItemWithMasterProduct(item, found)
                                    );
                                  }
                                }
                              }}
                              className={`w-full px-2 py-1 rounded-lg border text-[11px] font-semibold outline-none disabled:bg-stone-50 ${
                                item.matchStatus === 'uncertain'
                                  ? 'border-amber-300 bg-amber-50/70 text-amber-950'
                                  : 'border-[#dcd0f5] bg-[#f8f5fe] text-[#2c1952]'
                              }`}
                            >
                              <option value="__NEW__">+ Create New Master Product</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  Link: {p.name} ({p.sku} · {p.size || 'Std'})
                                </option>
                              ))}
                            </select>

                            {item.matchReason && (
                              <div
                                className={`text-[10px] leading-snug ${
                                  item.matchStatus === 'uncertain'
                                    ? 'text-amber-800 font-semibold'
                                    : 'text-[#6e675f]'
                                }`}
                              >
                                {item.matchReason}
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                              <select
                                disabled={isReadOnly}
                                value={item.categoryId}
                                onChange={(e) => {
                                  const nextCat = categories.find(
                                    (c) => c.id === e.target.value
                                  );
                                  updateLineItem(item.lineId, {
                                    categoryId: e.target.value,
                                    subcategoryId: nextCat?.subcategories[0]?.id || '',
                                  });
                                }}
                                className="px-2 py-1 rounded-lg border border-[#e3dbf5] bg-[#faf8ff] text-[11px] font-medium text-[#2f1d54] outline-none disabled:bg-stone-50"
                              >
                                {categories.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                              <select
                                disabled={isReadOnly}
                                value={item.subcategoryId}
                                onChange={(e) =>
                                  updateLineItem(item.lineId, {
                                    subcategoryId: e.target.value,
                                  })
                                }
                                className="px-2 py-1 rounded-lg border border-[#e3dbf5] bg-[#faf8ff] text-[11px] font-medium text-[#2f1d54] outline-none disabled:bg-stone-50"
                              >
                                {(catObj?.subcategories || []).map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>

                          {/* Quantity & Showroom/Warehouse Stock Split */}
                          <td className="py-3 px-2.5 space-y-1.5">
                            <div className="flex items-center justify-end gap-1.5 bg-[#e3eef8]/70 border border-[#bfd8f0] rounded-lg px-2 py-1">
                              <span className="text-[10px] font-bold text-[#1e4b75]">Total Qty</span>
                              <input
                                type="number"
                                min={0}
                                disabled={isReadOnly}
                                value={item.quantity}
                                onChange={(e) =>
                                  updateLineItem(item.lineId, {
                                    quantity: Number(e.target.value || 0),
                                  })
                                }
                                className="w-14 px-1.5 py-0.5 rounded border border-[#a9c9e8] bg-white text-right font-extrabold text-[#163152] tabular-nums outline-none disabled:bg-stone-50"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-1 text-[10px]">
                              <div className="space-y-0.5">
                                <span className="text-[#1d5235] font-bold block text-right">
                                  Showroom
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  max={item.quantity}
                                  disabled={isReadOnly}
                                  value={item.showroomQty}
                                  onChange={(e) => {
                                    const sr = Math.max(
                                      0,
                                      Math.min(item.quantity, Number(e.target.value || 0))
                                    );
                                    updateLineItem(item.lineId, {
                                      showroomQty: sr,
                                      warehouseQty: Math.max(0, item.quantity - sr),
                                    });
                                  }}
                                  className="w-full px-1.5 py-1 rounded border border-[#c5e3cf] bg-[#f4fbf6] focus:bg-white text-right font-semibold text-[#143d26] tabular-nums outline-none disabled:bg-stone-50"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <span className="text-[#224e77] font-bold block text-right">
                                  Warehouse
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  max={item.quantity}
                                  disabled={isReadOnly}
                                  value={item.warehouseQty}
                                  onChange={(e) => {
                                    const wh = Math.max(
                                      0,
                                      Math.min(item.quantity, Number(e.target.value || 0))
                                    );
                                    updateLineItem(item.lineId, {
                                      warehouseQty: wh,
                                      showroomQty: Math.max(0, item.quantity - wh),
                                    });
                                  }}
                                  className="w-full px-1.5 py-1 rounded border border-[#c5dbf0] bg-[#f3f8fe] focus:bg-white text-right font-semibold text-[#163152] tabular-nums outline-none disabled:bg-stone-50"
                                />
                              </div>
                            </div>
                            <input
                              type="text"
                              disabled={isReadOnly}
                              value={item.batchNumber}
                              placeholder="Batch #"
                              onChange={(e) =>
                                updateLineItem(item.lineId, { batchNumber: e.target.value })
                              }
                              className="w-full px-2 py-0.5 rounded border border-[#dce6f2] bg-[#f6f9fd] text-[10px] font-medium text-[#3b526b] tabular-nums outline-none"
                            />
                          </td>

                          {/* Purchase Rate, Discount & GST */}
                          <td className="py-3 px-2.5 space-y-1.5">
                            <div className="flex items-center justify-end gap-1.5 bg-[#f7c0ae]/30 border border-[#eab4a2] rounded-lg px-2 py-1">
                              <span className="text-[10px] font-bold text-[#6e2d18]">Rate ₹</span>
                              <input
                                type="number"
                                min={0}
                                disabled={isReadOnly}
                                value={item.unitPrice}
                                onChange={(e) =>
                                  updateLineItem(item.lineId, {
                                    unitPrice: Number(e.target.value || 0),
                                  })
                                }
                                className="w-20 px-1.5 py-0.5 rounded border border-[#e3a895] bg-white text-right font-extrabold text-[#45190b] tabular-nums outline-none disabled:bg-stone-50"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-1 text-[10px]">
                              <div>
                                <span className="text-[#72531d] font-bold block text-right">
                                  Disc %
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  disabled={isReadOnly}
                                  value={item.discountPercent}
                                  onChange={(e) =>
                                    updateLineItem(item.lineId, {
                                      discountPercent: Number(e.target.value || 0),
                                    })
                                  }
                                  className="w-full px-1.5 py-1 rounded border border-[#e8d5b3] bg-[#fffaf0] focus:bg-white text-right font-semibold tabular-nums outline-none disabled:bg-stone-50"
                                />
                              </div>
                              <div>
                                <span className="text-[#6e2d18] font-bold block text-right">
                                  GST %
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  max={28}
                                  disabled={isReadOnly}
                                  value={item.gstPercent}
                                  onChange={(e) =>
                                    updateLineItem(item.lineId, {
                                      gstPercent: Number(e.target.value || 0),
                                    })
                                  }
                                  className="w-full px-1.5 py-1 rounded border border-[#ecc4b7] bg-[#fff6f3] focus:bg-white text-right font-semibold tabular-nums outline-none disabled:bg-stone-50"
                                />
                              </div>
                            </div>
                            <label
                              className={`flex items-center justify-end gap-1.5 text-[10px] font-bold cursor-pointer px-2 py-1 rounded-md border ${
                                item.isGstRecoverable
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                  : 'bg-amber-50 border-amber-200 text-amber-900'
                              }`}
                            >
                              <input
                                type="checkbox"
                                disabled={isReadOnly}
                                checked={item.isGstRecoverable}
                                onChange={(e) =>
                                  updateLineItem(item.lineId, {
                                    isGstRecoverable: e.target.checked,
                                  })
                                }
                                className="accent-emerald-700"
                              />
                              <span>
                                {item.isGstRecoverable ? 'GST Credit (ITC)' : 'GST Added to Cost'}
                              </span>
                            </label>
                          </td>

                          {/* Landed Cost / Unit */}
                          <td className="py-3 px-2.5">
                            <div className="p-2 rounded-xl bg-[#def0e4]/65 border border-[#b4dfc3] text-right space-y-1">
                              <div className="text-[10px] font-bold uppercase tracking-wide text-[#1d5235]">
                                Per Unit
                              </div>
                              <div className="text-sm font-extrabold text-[#122b1d] tabular-nums">
                                {formatRupee(item.landedCostPerUnit)}
                              </div>
                              <div className="text-[10px] font-semibold text-[#48317d] tabular-nums">
                                +Exp: {formatRupee(item.allocatedExpensePerUnit)} (
                                {(item.allocatedExpensePercent ?? 0).toFixed(1).replace(/\.0$/, '')}%)
                              </div>
                              <div className="pt-1 border-t border-[#bce0c8] text-[10px] font-bold text-[#1f5939] tabular-nums">
                                {gstViewMode === 'incl' ? 'Incl. GST' : 'Excl. GST'}:{' '}
                                {formatRupee(
                                  gstViewMode === 'incl'
                                    ? item.lineTotal
                                    : item.taxableLineTotal
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Retail, Wholesale, Tax Inclusive & Margins */}
                          <td className="py-3 px-3 space-y-1.5">
                            <div
                              className={`grid gap-1.5 ${
                                priceViewOption === 'both' ? 'grid-cols-2' : 'grid-cols-1'
                              }`}
                            >
                              {priceViewOption !== 'wholesale' && (
                                <div className="p-1.5 rounded-lg bg-[#def0e4]/50 border border-[#b7dec5] space-y-1">
                                  <div className="flex items-center justify-between text-[10px]">
                                    <span className="font-bold text-[#194d31]">Retail ₹</span>
                                    <span
                                      className={`font-extrabold tabular-nums ${
                                        retailMargin.marginOnSellingPct >= 0
                                          ? 'text-emerald-800'
                                          : 'text-rose-700'
                                      }`}
                                    >
                                      {retailMargin.marginOnSellingPct}%
                                    </span>
                                  </div>
                                  <input
                                    type="number"
                                    min={0}
                                    value={item.retailPrice}
                                    onChange={(e) =>
                                      updateLineEditableFields(item.lineId, {
                                        retailPrice: Number(e.target.value || 0),
                                      })
                                    }
                                    className="w-full px-2 py-1 rounded border border-[#9fd1b2] bg-white font-extrabold text-[#142a1e] tabular-nums outline-none"
                                  />
                                  <div className="text-[9px] font-semibold text-[#1d5235] tabular-nums truncate">
                                    {(() => {
                                      const rGst = getSellingGstDisplay(
                                        item.retailPrice,
                                        item.gstPercent,
                                        item.sellingTaxInclusive,
                                        gstViewMode
                                      );
                                      return `${rGst.primaryLabel}: ${formatRupee(rGst.primary)}`;
                                    })()}
                                  </div>
                                </div>
                              )}
                              {priceViewOption !== 'retail' && (
                                <div className="p-1.5 rounded-lg bg-[#e3eef8]/65 border border-[#b5d2ed] space-y-1">
                                  <div className="flex items-center justify-between text-[10px]">
                                    <span className="font-bold text-[#1d4870]">Wholesale ₹</span>
                                    <span
                                      className={`font-extrabold tabular-nums ${
                                        wholesaleMargin.marginOnSellingPct >= 0
                                          ? 'text-sky-800'
                                          : 'text-rose-700'
                                      }`}
                                    >
                                      {wholesaleMargin.marginOnSellingPct}%
                                    </span>
                                  </div>
                                  <input
                                    type="number"
                                    min={0}
                                    value={item.wholesalePrice}
                                    onChange={(e) =>
                                      updateLineEditableFields(item.lineId, {
                                        wholesalePrice: Number(e.target.value || 0),
                                      })
                                    }
                                    className="w-full px-2 py-1 rounded border border-[#9dc3e6] bg-white font-extrabold text-[#163152] tabular-nums outline-none"
                                  />
                                  <div className="text-[9px] font-semibold text-[#1d4870] tabular-nums truncate">
                                    {(() => {
                                      const wGst = getSellingGstDisplay(
                                        item.wholesalePrice,
                                        item.gstPercent,
                                        item.sellingTaxInclusive,
                                        gstViewMode
                                      );
                                      return `${wGst.primaryLabel}: ${formatRupee(wGst.primary)}`;
                                    })()}
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[10px]">
                              <button
                                type="button"
                                onClick={() =>
                                  updateLineEditableFields(item.lineId, {
                                    sellingTaxInclusive: !item.sellingTaxInclusive,
                                  })
                                }
                                className={`px-2.5 py-0.5 rounded-full border font-bold transition-colors whitespace-nowrap ${
                                  item.sellingTaxInclusive
                                    ? 'bg-[#f2edfc] border-[#ddd3f5] text-[#482a82] hover:bg-[#eae2fa]'
                                    : 'bg-[#fbf3e1] border-[#f0e0be] text-[#5e481b] hover:bg-[#f9edd3]'
                                }`}
                              >
                                {item.sellingTaxInclusive ? 'Selling: Tax Inclusive' : 'Selling: + GST Exclusive'}
                              </button>
                              <span
                                className={`font-bold tabular-nums ${
                                  (priceViewOption === 'wholesale'
                                    ? wholesaleMargin.profitPerUnit
                                    : retailMargin.profitPerUnit) >= 0
                                    ? 'text-emerald-800'
                                    : 'text-rose-700'
                                }`}
                              >
                                Profit:{' '}
                                {formatRupee(
                                  priceViewOption === 'wholesale'
                                    ? wholesaleMargin.profitPerUnit
                                    : retailMargin.profitPerUnit
                                )}
                              </span>
                            </div>
                          </td>

                          {/* Row Actions: Edit Variants + Full Edit Modal + WhatsApp + Remove */}
                          <td className="py-3 px-2 text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setVariantEditingLineId(item.lineId)}
                                className="p-1.5 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] transition-colors"
                                title="Edit Product Variants (colors, SKUs, qty, prices & images)"
                              >
                                <Palette className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingLineId(item.lineId)}
                                className={EDIT_CIRCLE_BTN}
                                title="Edit Retail, Wholesale & all details"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setQuickWaShareTitle(
                                    `Share ${item.productName || 'Product'} on WhatsApp`
                                  );
                                  setQuickWaShareItems(mapInvoiceLinesToShareItems([item]));
                                }}
                                className="p-1.5 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] transition-colors"
                                title="Share product details on WhatsApp"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                              {!isReadOnly && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateActiveInvoice((inv) => ({
                                      ...inv,
                                      items: inv.items.filter((x) => x.lineId !== item.lineId),
                                    }))
                                  }
                                  className={DELETE_CIRCLE_BTN}
                                  title="Remove line item"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Footer Action Bar + Persistent View Invoice Options */}
            <div className="space-y-3 pt-3 border-t border-[#f0ece5]">
              {/* Minimal Footer Utility Strip */}
              <div className="rounded-2xl bg-[#faf7f2] border border-[#ebe4d8] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#57534e] tabular-nums">
                  <span className="font-bold text-[#1e1e24]">
                    {includedStats.itemsCount} active item{includedStats.itemsCount === 1 ? '' : 's'} · {includedStats.totalQty} units
                  </span>
                  <span className="text-[#d6cec2]">·</span>
                  <span>
                    Total <strong className="text-[#1e1e24]">{formatRupee(activeInvoice.grandInvoiceTotal)}</strong>
                  </span>
                  <span className="text-[#d6cec2]">·</span>
                  <span>
                    {priceViewOption === 'both'
                      ? 'Wholesale & Retail'
                      : priceViewOption === 'retail'
                      ? 'Retail'
                      : 'Wholesale'}{' '}
                    ({gstViewMode === 'incl' ? 'Incl. GST' : 'Excl. GST'})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {missingInfoSummary.totalMissingFields > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowMissingInfoModal(true)}
                      className="px-2.5 py-1 rounded-full bg-[#fdf0e8] hover:bg-[#fae2d3] border border-[#f0d1be] text-[#8a3a18] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Missing Info ({missingInfoSummary.totalMissingFields})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowInvoicePreviewModal(true)}
                    className="px-3 py-1 rounded-full bg-white hover:bg-[#eef5fc] border border-[#ebe4d8] text-[#1d4870] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                  >
                    <FileText className="w-3 h-3" />
                    <span>View Invoice</span>
                  </button>
                  <button
                    type="button"
                    disabled={isGeneratingPdfId === activeInvoice.id}
                    onClick={() => void handleDownloadInvoicePdf(activeInvoice)}
                    className="px-3 py-1 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors"
                  >
                    <FileDown className="w-3 h-3" />
                    <span>
                      {isGeneratingPdfId === activeInvoice.id ? 'Generating...' : 'Download PDF'}
                    </span>
                  </button>
                </div>
              </div>

              {confirmError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{confirmError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmError(null)}
                    className="p-0.5 rounded-full text-rose-700 hover:bg-rose-100 shrink-0"
                    title="Dismiss error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  {!isReadOnly ? (
                    <label className="flex items-center gap-2 text-xs text-[#57534e] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hideNewNoImageProducts}
                        onChange={(e) => setHideNewNoImageProducts(e.target.checked)}
                        className="accent-[#1e1e24]"
                      />
                      <span>
                        Keep new image-less products hidden from customer Gallery until photos are added
                      </span>
                    </label>
                  ) : (
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        Confirmed on {formatDateDisplay(activeInvoice.confirmedAt || activeInvoice.invoiceDate)} ·
                        Batches &amp; purchase history locked to preserve audit trail.
                      </span>
                    </div>
                  )}
                </div>

                {!isReadOnly ? (
                  <button
                    type="button"
                    onClick={handleConfirmInvoice}
                    disabled={includedStats.itemsCount === 0}
                    className="px-5 py-2.5 rounded-full bg-[#111115] hover:bg-black disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs transition-colors whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm Invoice &amp; Update Stock</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('price-history')}
                      className="px-4 py-2 rounded-full bg-[#faf7f2] hover:bg-[#fbf3e1] border border-[#ebe4d8] text-xs font-bold text-[#1e1e24] whitespace-nowrap"
                    >
                      View Batch &amp; Price History
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenInProductGallery(activeInvoice.id)}
                      className="px-4 py-2 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Images className="w-3.5 h-3.5" />
                      <span>Open Gallery (This Invoice)</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bill Source Preview Modal (Multi-Layout + Expandable) */}
      {sourcePreviewUrl && (
        <div
          onClick={() => setSourcePreviewUrl(null)}
          className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center ${
            isPopupExpanded ? 'p-1.5 sm:p-3' : 'p-4'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`bg-white border border-[#ebe4d8] overflow-y-auto p-4 sm:p-5 space-y-4 shadow-2xl transition-all ${
              isPopupExpanded
                ? 'w-full max-w-[97vw] h-[95vh] max-h-[95vh] rounded-[22px]'
                : billModalLayout === 'split'
                ? 'max-w-6xl w-full max-h-[90vh] rounded-[26px]'
                : 'max-w-3xl w-full max-h-[88vh] rounded-[26px]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#f0ece5]">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-[#eef5fc] border border-[#cddff2] text-[#1d4870] flex items-center justify-center shrink-0">
                  <Eye className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-sm font-extrabold text-[#1e1e24]">
                    Uploaded Invoice Preview
                  </div>
                  <div className="text-[11px] text-[#6b655e]">
                    {activeInvoice?.supplierName || 'Supplier Bill'}
                    {activeInvoice?.invoiceNumber ? ` · ${activeInvoice.invoiceNumber}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Multi-layout Switcher */}
                <div className="inline-flex items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setBillModalLayout('fit')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      billModalLayout === 'fit'
                        ? 'bg-[#111115] text-white'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <FileText className="w-3 h-3" />
                    <span>Fit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillModalLayout('split')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      billModalLayout === 'split'
                        ? 'bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]'
                        : 'text-[#57534e] hover:text-[#1d5235]'
                    }`}
                  >
                    <Columns2 className="w-3 h-3" />
                    <span>Split + Items</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillModalLayout('zoom')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      billModalLayout === 'zoom'
                        ? 'bg-[#fbf3e1] text-[#6b5122] border border-[#ecdab1]'
                        : 'text-[#57534e] hover:text-[#6b5122]'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>Zoom</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPopupExpanded((v) => !v)}
                  className="px-2.5 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-[11px] font-bold flex items-center gap-1"
                  title={isPopupExpanded ? 'Restore modal size' : 'Expand popup'}
                >
                  {isPopupExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isPopupExpanded ? 'Restore' : 'Expand'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSourcePreviewUrl(null)}
                  className="p-1.5 rounded-full hover:bg-stone-100 text-[#57534e]"
                  title="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {billModalLayout === 'split' && activeInvoice ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-7 overflow-auto rounded-2xl border border-[#ece5db] bg-[#faf7f2] p-2">
                  <img
                    src={sourcePreviewUrl}
                    alt="Uploaded supplier invoice"
                    referrerPolicy="no-referrer"
                    className="w-full rounded-xl"
                  />
                </div>
                <div className="lg:col-span-5 space-y-2.5">
                  <div className="text-xs font-extrabold text-[#1e1e24] flex items-center justify-between">
                    <span>Extracted Items ({activeInvoice.items.length})</span>
                    <span className="text-[11px] font-bold text-[#1d5235]">
                      {formatRupee(activeInvoice.grandInvoiceTotal)}
                    </span>
                  </div>
                  <div className="space-y-2 max-h-[68vh] overflow-y-auto pr-1">
                    {activeInvoice.items.map((it, idx) => (
                      <div
                        key={it.lineId}
                        className="rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] p-2.5 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#1e1e24] truncate">
                            {idx + 1}. {it.productName || 'Untitled'}
                          </div>
                          <div className="text-[10px] text-[#6b655e] truncate">
                            {it.productCode || 'NO-SKU'} · Qty {it.quantity} · Landed{' '}
                            {formatRupee(it.landedCostPerUnit)}
                          </div>
                        </div>
                        <div className="font-extrabold text-[#1e1e24] tabular-nums shrink-0">
                          {formatRupee(
                            gstViewMode === 'incl' ? it.lineTotal : it.taxableLineTotal
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className={billModalLayout === 'zoom' ? 'overflow-x-auto' : ''}>
                <img
                  src={sourcePreviewUrl}
                  alt="Uploaded supplier invoice"
                  referrerPolicy="no-referrer"
                  className={
                    billModalLayout === 'zoom'
                      ? 'min-w-[900px] w-full rounded-xl border border-[#ece5db]'
                      : 'w-full rounded-xl border border-[#ece5db]'
                  }
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Formatted View Invoice Modal (Multi-Layout + Expandable + GST Toggle) */}
      {showInvoicePreviewModal && activeInvoice && (
        <div
          onClick={() => setShowInvoicePreviewModal(false)}
          className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center ${
            isPopupExpanded ? 'p-1.5 sm:p-3' : 'p-3 sm:p-5'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`bg-white border border-[#ebe4d8] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl transition-all ${
              isPopupExpanded
                ? 'w-full max-w-[97vw] h-[95vh] max-h-[95vh] rounded-[22px]'
                : 'max-w-5xl w-full max-h-[90vh] rounded-[26px]'
            }`}
          >
            {/* Modal Header + View Options & Multi-Layout Switcher Inside Preview */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-[#f0ece5]">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                      {activeInvoice.supplierName || 'Supplier Invoice'}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold tabular-nums">
                      {activeInvoice.invoiceNumber}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] text-[11px] font-bold">
                      {activeInvoice.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#6b655e] mt-0.5">
                    Date: {formatDateDisplay(activeInvoice.invoiceDate)}
                    {activeInvoice.supplierGstin ? ` · GSTIN: ${activeInvoice.supplierGstin}` : ''}
                    {activeInvoice.supplierCity ? ` · ${activeInvoice.supplierCity}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Multi-layout Switcher */}
                <div className="inline-flex items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setInvoiceModalLayout('table')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                      invoiceModalLayout === 'table'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    <span>Table</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceModalLayout('cards')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                      invoiceModalLayout === 'cards'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceModalLayout('list')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                      invoiceModalLayout === 'list'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>List</span>
                  </button>
                </div>

                <div className="inline-flex flex-wrap items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setPriceViewOption('both')}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                      priceViewOption === 'both'
                        ? 'bg-[#111115] text-white'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    Wholesale &amp; Retail
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceViewOption('retail')}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                      priceViewOption === 'retail'
                        ? 'bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]'
                        : 'text-[#57534e] hover:text-[#1d5235]'
                    }`}
                  >
                    Retail Price
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceViewOption('wholesale')}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                      priceViewOption === 'wholesale'
                        ? 'bg-[#eef5fc] text-[#1d4870] border border-[#cddff2]'
                        : 'text-[#57534e] hover:text-[#1d4870]'
                    }`}
                  >
                    Wholesale Price
                  </button>
                </div>

                <div className="inline-flex items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setGstViewMode('incl')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                      gstViewMode === 'incl'
                        ? 'bg-[#f1edfc] text-[#482a82] border border-[#d6ccf2]'
                        : 'text-[#57534e] hover:text-[#482a82]'
                    }`}
                  >
                    Incl. GST
                  </button>
                  <button
                    type="button"
                    onClick={() => setGstViewMode('excl')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                      gstViewMode === 'excl'
                        ? 'bg-[#fdf0e8] text-[#6e2d18] border border-[#f0d1be]'
                        : 'text-[#57534e] hover:text-[#6e2d18]'
                    }`}
                  >
                    Excl. GST
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowInvoicePreviewModal(false);
                    setShowMissingInfoModal(true);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#fdf0e8] hover:bg-[#fae2d3] border border-[#f0d1be] text-[#8a3a18] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit / Add Missing</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowInvoicePreviewModal(false);
                    openCompanyImageDrawer();
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#fbf3e1] hover:bg-[#f6e6c3] border border-[#ecdab1] text-[#5e481b] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Add Images</span>
                </button>

                {activeInvoice.sourcePreviewDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowInvoicePreviewModal(false);
                      setSourcePreviewUrl(activeInvoice.sourcePreviewDataUrl || null);
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#eef5fc] hover:bg-[#dfeeff] border border-[#cddff2] text-[#1d4870] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Original Bill</span>
                  </button>
                )}

                <label className="px-2.5 py-1.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[11px] font-bold text-[#1e1e24] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={pdfIncludeCostColumns}
                    onChange={(e) => setPdfIncludeCostColumns(e.target.checked)}
                    className="accent-[#1e1e24]"
                  />
                  <span>Cost &amp; Landed in PDF</span>
                </label>

                <label className="px-2.5 py-1.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[11px] font-bold text-[#1e1e24] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={pdfIncludePhotos}
                    onChange={(e) => setPdfIncludePhotos(e.target.checked)}
                    className="accent-[#1e1e24]"
                  />
                  <span>Photos in PDF</span>
                </label>

                <button
                  type="button"
                  disabled={isGeneratingPdfId === activeInvoice.id}
                  onClick={() => void handleDownloadInvoicePdf(activeInvoice)}
                  className="px-3.5 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-2xs transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>
                    {isGeneratingPdfId === activeInvoice.id
                      ? 'Generating PDF...'
                      : 'Download as PDF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsPopupExpanded((v) => !v)}
                  className="px-3 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                  title={isPopupExpanded ? 'Restore modal size' : 'Expand popup'}
                >
                  {isPopupExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isPopupExpanded ? 'Restore' : 'Expand'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInvoicePreviewModal(false)}
                  className="p-1.5 rounded-full hover:bg-[#f5efe6] text-[#57534e]"
                  title="Close invoice preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-2xl bg-[#fbf3e1] border border-[#ecdab1] p-3">
                <div className="text-[11px] font-semibold text-[#6b5122]">Active Items / Qty</div>
                <div className="text-base font-black text-[#1e1e24] tabular-nums mt-0.5">
                  {includedStats.itemsCount} items · {includedStats.totalQty} units
                </div>
              </div>
              <div className="rounded-2xl bg-[#fdf0e8] border border-[#f0d1be] p-3">
                <div className="text-[11px] font-semibold text-[#6e2d18]">
                  Bill Total ({gstViewMode === 'incl' ? 'Incl. GST' : 'Excl. GST'})
                </div>
                <div className="text-base font-black text-[#2a120a] tabular-nums mt-0.5">
                  {formatRupee(
                    gstViewMode === 'incl'
                      ? activeInvoice.grandInvoiceTotal
                      : activeInvoice.subtotalTaxable
                  )}
                </div>
                <div className="text-[10px] font-semibold text-[#8a472e] tabular-nums">
                  {gstViewMode === 'incl'
                    ? `Excl. GST: ${formatRupee(activeInvoice.subtotalTaxable)}`
                    : `Incl. GST: ${formatRupee(activeInvoice.grandInvoiceTotal)}`}
                </div>
              </div>
              {priceViewOption !== 'wholesale' && (
                <div className="rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] p-3">
                  <div className="text-[11px] font-semibold text-[#1d5235]">
                    Retail ({gstViewMode === 'incl' ? 'Incl. GST' : 'Excl. GST'})
                  </div>
                  <div className="text-base font-black text-[#122b1d] tabular-nums mt-0.5">
                    {formatRupee(includedStats.totalRetailValue)}
                  </div>
                  <div className="text-[10px] font-semibold text-[#286342] tabular-nums">
                    {gstViewMode === 'incl'
                      ? `Excl. GST: ${formatRupee(includedStats.totalRetailExclGst)}`
                      : `Incl. GST: ${formatRupee(includedStats.totalRetailInclGst)}`}
                  </div>
                </div>
              )}
              {priceViewOption !== 'retail' && (
                <div className="rounded-2xl bg-[#eef5fc] border border-[#cddff2] p-3">
                  <div className="text-[11px] font-semibold text-[#1d4870]">
                    Wholesale ({gstViewMode === 'incl' ? 'Incl. GST' : 'Excl. GST'})
                  </div>
                  <div className="text-base font-black text-[#142538] tabular-nums mt-0.5">
                    {formatRupee(includedStats.totalWholesaleValue)}
                  </div>
                  <div className="text-[10px] font-semibold text-[#35628c] tabular-nums">
                    {gstViewMode === 'incl'
                      ? `Excl. GST: ${formatRupee(includedStats.totalWholesaleExclGst)}`
                      : `Incl. GST: ${formatRupee(includedStats.totalWholesaleInclGst)}`}
                  </div>
                </div>
              )}
            </div>

            {/* Multi-Layout Content: Table / Cards / List */}
            {invoiceModalLayout === 'table' ? (
              <div className="overflow-x-auto rounded-2xl border border-[#ebe4d8]">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-[#faf7f2] border-b border-[#ebe4d8] text-[11px] font-bold text-[#57534e]">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Product / Category</th>
                      <th className="py-2.5 px-3 text-right">Qty</th>
                      <th className="py-2.5 px-3 text-right">Landed/u</th>
                      {priceViewOption !== 'wholesale' && (
                        <th className="py-2.5 px-3 text-right text-[#1d5235]">
                          Retail ({gstViewMode === 'incl' ? 'Incl.' : 'Excl.'} GST)
                        </th>
                      )}
                      {priceViewOption !== 'retail' && (
                        <th className="py-2.5 px-3 text-right text-[#1d4870]">
                          Wholesale ({gstViewMode === 'incl' ? 'Incl.' : 'Excl.'} GST)
                        </th>
                      )}
                      <th className="py-2.5 px-3 text-right">
                        Line ({gstViewMode === 'incl' ? 'Incl.' : 'Excl.'} GST)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0ece5]">
                    {activeInvoice.items
                      .filter((it) => it.include)
                      .map((item, idx) => {
                        const catObj =
                          categories.find((c) => c.id === item.categoryId) || categories[0];
                        const linkedProd = item.matchedProductId
                          ? products.find((p) => p.id === item.matchedProductId)
                          : undefined;
                        const thumb =
                          item.images?.[0]?.dataUrl || linkedProd?.images?.[0]?.dataUrl;
                        const rGst = getSellingGstDisplay(
                          item.retailPrice,
                          item.gstPercent,
                          item.sellingTaxInclusive,
                          gstViewMode
                        );
                        const wGst = getSellingGstDisplay(
                          item.wholesalePrice,
                          item.gstPercent,
                          item.sellingTaxInclusive,
                          gstViewMode
                        );
                        return (
                          <tr key={item.lineId} className="hover:bg-[#fdfbf8]">
                            <td className="py-2.5 px-3 font-bold text-[#78716c] tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2.5">
                                {thumb ? (
                                  <img
                                    src={thumb}
                                    alt={item.productName}
                                    referrerPolicy="no-referrer"
                                    className="w-9 h-9 rounded-lg object-cover border border-[#ebe4d8] shrink-0"
                                  />
                                ) : (
                                  <span className="w-9 h-9 rounded-lg bg-[#faf7f2] border border-[#ebe4d8] text-[#9b9389] flex items-center justify-center shrink-0">
                                    <ImageIcon className="w-4 h-4" />
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <div className="font-extrabold text-[#1e1e24] truncate">
                                    {item.productName || 'Untitled Product'}
                                  </div>
                                  <div className="text-[10px] text-[#6b655e] truncate">
                                    {item.productCode || 'NO-SKU'}
                                    {item.hsnCode ? ` · HSN ${item.hsnCode}` : ''} · {catObj?.name}
                                    {item.size ? ` · ${item.size}` : ''}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold tabular-nums">
                              {item.quantity} {item.unit || 'pcs'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-[#1d5235] tabular-nums">
                              {formatRupee(item.landedCostPerUnit)}
                            </td>
                            {priceViewOption !== 'wholesale' && (
                              <td className="py-2.5 px-3 text-right tabular-nums">
                                <div className="font-extrabold text-[#122b1d]">
                                  {formatRupee(rGst.primary)}
                                </div>
                                <div className="text-[10px] text-[#286342]">
                                  {rGst.secondaryLabel}: {formatRupee(rGst.secondary)}
                                </div>
                              </td>
                            )}
                            {priceViewOption !== 'retail' && (
                              <td className="py-2.5 px-3 text-right tabular-nums">
                                <div className="font-extrabold text-[#142538]">
                                  {formatRupee(wGst.primary)}
                                </div>
                                <div className="text-[10px] text-[#35628c]">
                                  {wGst.secondaryLabel}: {formatRupee(wGst.secondary)}
                                </div>
                              </td>
                            )}
                            <td className="py-2.5 px-3 text-right tabular-nums">
                              <div className="font-black text-[#1e1e24]">
                                {formatRupee(
                                  gstViewMode === 'incl'
                                    ? item.lineTotal
                                    : item.taxableLineTotal
                                )}
                              </div>
                              <div className="text-[10px] text-[#6b655e]">
                                {gstViewMode === 'incl'
                                  ? `Excl: ${formatRupee(item.taxableLineTotal)}`
                                  : `Incl: ${formatRupee(item.lineTotal)}`}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            ) : invoiceModalLayout === 'cards' ? (
              <div
                className={`grid gap-3 ${
                  isPopupExpanded
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {activeInvoice.items
                  .filter((it) => it.include)
                  .map((item, idx) => {
                    const catObj =
                      categories.find((c) => c.id === item.categoryId) || categories[0];
                    const linkedProd = item.matchedProductId
                      ? products.find((p) => p.id === item.matchedProductId)
                      : undefined;
                    const thumb =
                      item.images?.[0]?.dataUrl || linkedProd?.images?.[0]?.dataUrl;
                    const rGst = getSellingGstDisplay(
                      item.retailPrice,
                      item.gstPercent,
                      item.sellingTaxInclusive,
                      gstViewMode
                    );
                    const wGst = getSellingGstDisplay(
                      item.wholesalePrice,
                      item.gstPercent,
                      item.sellingTaxInclusive,
                      gstViewMode
                    );
                    return (
                      <div
                        key={item.lineId}
                        className="rounded-2xl border border-[#ebe4d8] bg-[#fdfbf8] p-3.5 space-y-2.5 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={item.productName}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-xl object-cover border border-[#ebe4d8] shrink-0"
                              />
                            ) : (
                              <span className="w-11 h-11 rounded-xl bg-white border border-[#ebe4d8] text-[#9b9389] flex items-center justify-center shrink-0">
                                <ImageIcon className="w-4 h-4" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="font-extrabold text-[#1e1e24] truncate">
                                {idx + 1}. {item.productName || 'Untitled Product'}
                              </div>
                              <div className="text-[10px] text-[#6b655e] truncate">
                                {item.productCode || 'NO-SKU'} · {catObj?.name}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-black text-[#1e1e24] tabular-nums">
                              {formatRupee(
                                gstViewMode === 'incl'
                                  ? item.lineTotal
                                  : item.taxableLineTotal
                              )}
                            </div>
                            <div className="text-[10px] text-[#6b655e]">
                              Qty {item.quantity} {item.unit || 'pcs'}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div className="rounded-xl bg-white border border-[#ebe4d8] p-2">
                            <div className="text-[10px] text-[#78716c]">Landed/u</div>
                            <div className="font-bold text-[#1e1e24] tabular-nums">
                              {formatRupee(item.landedCostPerUnit)}
                            </div>
                          </div>
                          {priceViewOption !== 'wholesale' && (
                            <div className="rounded-xl bg-[#e9f7ee]/75 border border-[#bee2cc] p-2">
                              <div className="text-[10px] font-bold text-[#1d5235]">
                                Retail ({rGst.primaryLabel})
                              </div>
                              <div className="font-extrabold text-[#122b1d] tabular-nums">
                                {formatRupee(rGst.primary)}
                              </div>
                            </div>
                          )}
                          {priceViewOption !== 'retail' && (
                            <div className="rounded-xl bg-[#eef5fc]/85 border border-[#cddff2] p-2">
                              <div className="text-[10px] font-bold text-[#1d4870]">
                                W/sale ({wGst.primaryLabel})
                              </div>
                              <div className="font-extrabold text-[#142538] tabular-nums">
                                {formatRupee(wGst.primary)}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="space-y-2">
                {activeInvoice.items
                  .filter((it) => it.include)
                  .map((item, idx) => {
                    const catObj =
                      categories.find((c) => c.id === item.categoryId) || categories[0];
                    const linkedProd = item.matchedProductId
                      ? products.find((p) => p.id === item.matchedProductId)
                      : undefined;
                    const thumb =
                      item.images?.[0]?.dataUrl || linkedProd?.images?.[0]?.dataUrl;
                    const rGst = getSellingGstDisplay(
                      item.retailPrice,
                      item.gstPercent,
                      item.sellingTaxInclusive,
                      gstViewMode
                    );
                    const wGst = getSellingGstDisplay(
                      item.wholesalePrice,
                      item.gstPercent,
                      item.sellingTaxInclusive,
                      gstViewMode
                    );
                    return (
                      <div
                        key={item.lineId}
                        className="rounded-2xl border border-[#ebe4d8] bg-[#fdfbf8] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-[11px] font-bold text-[#78716c] w-5 tabular-nums">
                            {idx + 1}.
                          </span>
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={item.productName}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-xl object-cover border border-[#ebe4d8] shrink-0"
                            />
                          ) : (
                            <span className="w-10 h-10 rounded-xl bg-white border border-[#ebe4d8] text-[#9b9389] flex items-center justify-center shrink-0">
                              <ImageIcon className="w-4 h-4" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="font-extrabold text-[#1e1e24] truncate">
                              {item.productName || 'Untitled Product'}
                            </div>
                            <div className="text-[11px] text-[#6b655e] truncate">
                              {item.productCode || 'NO-SKU'}
                              {item.hsnCode ? ` · HSN ${item.hsnCode}` : ''} · {catObj?.name} · Qty{' '}
                              {item.quantity} {item.unit || 'pcs'}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                          <span className="px-2.5 py-1 rounded-full bg-white border border-[#ebe4d8] text-[11px] font-bold tabular-nums">
                            Landed {formatRupee(item.landedCostPerUnit)}
                          </span>
                          {priceViewOption !== 'wholesale' && (
                            <span className="px-2.5 py-1 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold tabular-nums">
                              Retail {formatRupee(rGst.primary)}
                            </span>
                          )}
                          {priceViewOption !== 'retail' && (
                            <span className="px-2.5 py-1 rounded-full bg-[#eef5fc] border border-[#cddff2] text-[#1d4870] text-[11px] font-bold tabular-nums">
                              W/sale {formatRupee(wGst.primary)}
                            </span>
                          )}
                          <span className="font-black text-sm text-[#1e1e24] tabular-nums">
                            {formatRupee(
                              gstViewMode === 'incl'
                                ? item.lineTotal
                                : item.taxableLineTotal
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Company & Category Tagged Images inside Invoice View */}
            {companyCatalogCount > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-[#1e1e24] flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#6b5122]" />
                  <span>Company &amp; Category Product Images ({companyCatalogCount})</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {(activeInvoice.companyCatalogImages || []).map((im) => (
                    <div
                      key={im.id}
                      className="rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] p-2 flex items-center gap-2"
                    >
                      <img
                        src={im.dataUrl}
                        alt={im.caption || 'Company product'}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-lg object-cover border border-[#ebe4d8]"
                      />
                      <div className="space-y-0.5">
                        <div className="text-[11px] font-bold text-[#1e1e24]">
                          {im.caption || 'Photo'}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {im.companyName && (
                            <span className="px-2 py-0.5 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] text-[9px] font-bold">
                              {im.companyName}
                            </span>
                          )}
                          {im.categoryName && (
                            <span className="px-2 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[9px] font-bold">
                              {im.categoryName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit & Add Missing Information Modal (Multi-Layout + Expandable) */}
      {showMissingInfoModal && activeInvoice && (
        <div
          onClick={() => setShowMissingInfoModal(false)}
          className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center ${
            isPopupExpanded ? 'p-1.5 sm:p-3' : 'p-3 sm:p-5'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`bg-white border border-[#ebe4d8] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl transition-all ${
              isPopupExpanded
                ? 'w-full max-w-[97vw] h-[95vh] max-h-[95vh] rounded-[22px]'
                : 'max-w-5xl w-full max-h-[90vh] rounded-[26px]'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#f0ece5]">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#fdf0e8] border border-[#f0d1be] text-[#8a3a18] flex items-center justify-center shrink-0">
                  <Pencil className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                    Edit Invoice &amp; Add Missing Information
                  </h3>
                  <p className="text-xs text-[#6b655e]">
                    {missingInfoSummary.totalMissingFields > 0
                      ? `${missingInfoSummary.totalMissingFields} missing detail(s) detected across invoice & items — fill or update below.`
                      : 'All core supplier and product fields are populated. Edit any details below.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Multi-layout Switcher */}
                <div className="inline-flex items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setMissingModalLayout('list')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                      missingModalLayout === 'list'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>List</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMissingModalLayout('cards')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                      missingModalLayout === 'cards'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMissingModalLayout('table')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                      missingModalLayout === 'table'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    <span>Table</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPopupExpanded((v) => !v)}
                  className="px-3 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                  title={isPopupExpanded ? 'Restore modal size' : 'Expand popup'}
                >
                  {isPopupExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isPopupExpanded ? 'Restore' : 'Expand'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowMissingInfoModal(false)}
                  className="p-1.5 rounded-full hover:bg-[#f5efe6] text-[#57534e]"
                  title="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Section 1: Supplier & Invoice Missing Fields */}
            <div className="rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-[#1e1e24]">
                  Supplier &amp; Invoice Details
                </span>
                {missingInfoSummary.invoiceMissing.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#fdf0e8] border border-[#f0d1be] text-[#8a3a18] text-[10px] font-bold">
                    Missing: {missingInfoSummary.invoiceMissing.join(', ')}
                  </span>
                )}
              </div>

              <div
                className={`grid gap-3 ${
                  isPopupExpanded
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-6'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#57534e] flex items-center justify-between">
                    <span>Supplier Name</span>
                    {!activeInvoice.supplierName?.trim() && (
                      <span className="text-[10px] text-[#8a3a18]">Missing</span>
                    )}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={activeInvoice.supplierName}
                    placeholder="Add supplier name"
                    onChange={(e) => updateInvoiceMetadata({ supplierName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-semibold outline-none disabled:opacity-75"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#57534e] flex items-center justify-between">
                    <span>Supplier GSTIN</span>
                    {!activeInvoice.supplierGstin?.trim() && (
                      <span className="text-[10px] text-[#8a3a18]">Missing</span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={activeInvoice.supplierGstin || ''}
                    placeholder="Add 15-digit GSTIN"
                    onChange={(e) => updateInvoiceMetadata({ supplierGstin: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-semibold tabular-nums outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#57534e] flex items-center justify-between">
                    <span>Supplier City</span>
                    {!activeInvoice.supplierCity?.trim() && (
                      <span className="text-[10px] text-[#8a3a18]">Missing</span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={activeInvoice.supplierCity || ''}
                    placeholder="Add city"
                    onChange={(e) => updateInvoiceMetadata({ supplierCity: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-semibold outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#57534e] flex items-center justify-between">
                    <span>Supplier Phone</span>
                    {!activeInvoice.supplierPhone?.trim() && (
                      <span className="text-[10px] text-[#8a3a18]">Missing</span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={activeInvoice.supplierPhone || ''}
                    placeholder="Add phone number"
                    onChange={(e) => updateInvoiceMetadata({ supplierPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-semibold tabular-nums outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#57534e]">Invoice Number</label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={activeInvoice.invoiceNumber}
                    placeholder="Add invoice #"
                    onChange={(e) => updateInvoiceMetadata({ invoiceNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-semibold tabular-nums outline-none disabled:opacity-75"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#57534e]">Notes</label>
                  <input
                    type="text"
                    value={activeInvoice.notes || ''}
                    placeholder="Add remarks or missing bill notes"
                    onChange={(e) => updateInvoiceMetadata({ notes: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5ddd0] bg-white font-medium outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Line Item Missing Information */}
            <div className="space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-[#1e1e24]">
                  Line Items ({activeInvoice.items.length}) · Missing Details &amp; GST Pricing
                </span>
                <div className="inline-flex items-center p-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setGstViewMode('incl')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      gstViewMode === 'incl'
                        ? 'bg-[#f1edfc] text-[#482a82]'
                        : 'text-[#57534e]'
                    }`}
                  >
                    Incl. GST
                  </button>
                  <button
                    type="button"
                    onClick={() => setGstViewMode('excl')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      gstViewMode === 'excl'
                        ? 'bg-[#fdf0e8] text-[#6e2d18]'
                        : 'text-[#57534e]'
                    }`}
                  >
                    Excl. GST
                  </button>
                </div>
              </div>

              {missingModalLayout === 'table' ? (
                <div className="overflow-x-auto rounded-2xl border border-[#ebe4d8]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#faf7f2] border-b border-[#ebe4d8] text-[10px] font-bold text-[#57534e]">
                        <th className="py-2 px-2.5">Photo</th>
                        <th className="py-2 px-2.5 min-w-[160px]">Product</th>
                        <th className="py-2 px-2">SKU</th>
                        <th className="py-2 px-2">HSN</th>
                        <th className="py-2 px-2">Size</th>
                        <th className="py-2 px-2">Color</th>
                        <th className="py-2 px-2">Variety</th>
                        <th className="py-2 px-2">Batch #</th>
                        <th className="py-2 px-2">GST %</th>
                        <th className="py-2 px-2">Retail ₹</th>
                        <th className="py-2 px-2">W/sale ₹</th>
                        <th className="py-2 px-2">Tax Mode</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0ece5]">
                      {activeInvoice.items.map((item) => {
                        const missing = missingInfoSummary.itemMissingMap[item.lineId] || [];
                        const linkedProd = item.matchedProductId
                          ? products.find((p) => p.id === item.matchedProductId)
                          : undefined;
                        const draftImages = item.images || [];
                        const displayImages =
                          draftImages.length > 0 ? draftImages : linkedProd?.images || [];
                        return (
                          <tr key={item.lineId} className="hover:bg-[#fdfbf8]">
                            <td className="py-2 px-2.5">
                              <label
                                className={`w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer overflow-hidden ${
                                  displayImages.length > 0
                                    ? 'border border-[#d8cebe] bg-white'
                                    : 'border-2 border-dashed border-[#bee2cc] bg-[#e9f7ee]/55 hover:bg-[#e9f7ee] text-[#1d5235]'
                                }`}
                                title={`Upload photo for ${item.productName || 'product'}`}
                              >
                                {displayImages.length > 0 ? (
                                  <img
                                    src={displayImages[0].dataUrl}
                                    alt={item.productName}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <ImageIcon className="w-4 h-4" />
                                )}
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={(e) => {
                                    handleLineItemImagesUpload(item, e.target.files);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </td>
                            <td className="py-2 px-2.5">
                              <div className="font-bold text-[#1e1e24] truncate max-w-[180px]">
                                {item.productName || 'Untitled'}
                              </div>
                              <div className="text-[10px] text-[#8a3a18]">
                                {missing.length > 0 ? `${missing.length} missing` : 'Complete'}
                              </div>
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={item.productCode}
                                placeholder="SKU"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { productCode: e.target.value })
                                }
                                className="w-24 px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white outline-none"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={item.hsnCode || ''}
                                placeholder="HSN"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { hsnCode: e.target.value })
                                }
                                className="w-20 px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white outline-none"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={item.size}
                                placeholder="Size"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { size: e.target.value })
                                }
                                className="w-20 px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white outline-none"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={item.color}
                                placeholder="Color"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { color: e.target.value })
                                }
                                className="w-20 px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white outline-none"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={item.variety}
                                placeholder="Variety"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { variety: e.target.value })
                                }
                                className="w-24 px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white outline-none"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="text"
                                value={item.batchNumber}
                                placeholder="Batch"
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, { batchNumber: e.target.value })
                                }
                                className="w-24 px-2 py-1 rounded-lg border border-[#e5ddd0] bg-white outline-none"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                min={0}
                                max={28}
                                value={item.gstPercent}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    gstPercent: Number(e.target.value || 0),
                                  })
                                }
                                className="w-14 px-2 py-1 rounded-lg border border-[#f0d1be] bg-white font-bold tabular-nums outline-none"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                min={0}
                                value={item.retailPrice}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    retailPrice: Number(e.target.value || 0),
                                  })
                                }
                                className="w-20 px-2 py-1 rounded-lg border border-[#bee2cc] bg-white font-bold tabular-nums outline-none"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="number"
                                min={0}
                                value={item.wholesalePrice}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    wholesalePrice: Number(e.target.value || 0),
                                  })
                                }
                                className="w-20 px-2 py-1 rounded-lg border border-[#cddff2] bg-white font-bold tabular-nums outline-none"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <button
                                type="button"
                                onClick={() =>
                                  updateLineEditableFields(item.lineId, {
                                    sellingTaxInclusive: !item.sellingTaxInclusive,
                                  })
                                }
                                className="px-2 py-1 rounded-lg border border-[#d6ccf2] bg-[#f1edfc] text-[#482a82] text-[10px] font-bold whitespace-nowrap"
                              >
                                {item.sellingTaxInclusive ? 'Incl. GST' : 'Excl. GST'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div
                  className={
                    missingModalLayout === 'cards'
                      ? `grid gap-3 ${
                          isPopupExpanded
                            ? 'grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3'
                            : 'grid-cols-1 lg:grid-cols-2'
                        }`
                      : 'space-y-3'
                  }
                >
                {activeInvoice.items.map((item) => {
                  const missing = missingInfoSummary.itemMissingMap[item.lineId] || [];
                  const linkedProd = item.matchedProductId
                    ? products.find((p) => p.id === item.matchedProductId)
                    : undefined;
                  const draftImages = item.images || [];
                  const displayImages =
                    draftImages.length > 0 ? draftImages : linkedProd?.images || [];
                  const rGst = getSellingGstDisplay(
                    item.retailPrice,
                    item.gstPercent,
                    item.sellingTaxInclusive,
                    gstViewMode
                  );
                  const wGst = getSellingGstDisplay(
                    item.wholesalePrice,
                    item.gstPercent,
                    item.sellingTaxInclusive,
                    gstViewMode
                  );
                  return (
                    <div
                      key={item.lineId}
                      className="rounded-2xl border border-[#ebe4d8] bg-[#fdfbf8] p-3.5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-extrabold text-[#1e1e24]">
                          {item.productName || 'Untitled Product'}{' '}
                          <span className="text-[11px] font-semibold text-[#6b655e]">
                            ({formatRupee(gstViewMode === 'incl' ? item.lineTotal : item.taxableLineTotal)}{' '}
                            {gstViewMode === 'incl' ? 'Incl. GST' : 'Excl. GST'})
                          </span>
                        </div>
                        {missing.length > 0 ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#fdf0e8] border border-[#f0d1be] text-[#8a3a18] text-[10px] font-bold">
                            Missing: {missing.join(' · ')}
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[10px] font-bold">
                            Complete
                          </span>
                        )}
                      </div>

                      {/* Product-wise Image Upload Placeholder + Editable Missing Fields */}
                      <div className="flex flex-col sm:flex-row gap-3.5 items-stretch">
                        {/* Clickable Image Placeholder / Uploaded Preview Column */}
                        <div className="sm:w-36 shrink-0 flex flex-col gap-2">
                          <label
                            className={`group relative rounded-2xl overflow-hidden flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[112px] ${
                              displayImages.length > 0
                                ? 'border border-[#d8cebe] bg-white hover:border-[#1d5235]'
                                : 'border-2 border-dashed border-[#bee2cc] bg-[#e9f7ee]/45 hover:bg-[#e9f7ee]/85 hover:border-[#78b991] p-2.5'
                            }`}
                            title={`Upload photos for ${item.productName || 'this product'}`}
                          >
                            {displayImages.length > 0 ? (
                              <>
                                <img
                                  src={displayImages[0].dataUrl}
                                  alt={item.productName || 'Product photo'}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-28 object-cover"
                                />
                                <span className="absolute inset-x-1.5 bottom-1.5 px-2 py-1 rounded-full bg-black/75 group-hover:bg-[#1d5235] text-white text-[10px] font-bold inline-flex items-center justify-center gap-1 transition-colors">
                                  <Upload className="w-3 h-3" />
                                  <span>+ Add ({displayImages.length})</span>
                                </span>
                              </>
                            ) : (
                              <div className="space-y-1.5 flex flex-col items-center">
                                <span className="w-9 h-9 rounded-full bg-white border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                                  <ImageIcon className="w-4 h-4" />
                                </span>
                                <div className="text-[11px] font-extrabold text-[#122b1d] leading-tight">
                                  Upload Photo
                                </div>
                                <div className="text-[9px] font-semibold text-[#286342] leading-tight">
                                  Click to add images
                                </div>
                              </div>
                            )}
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                handleLineItemImagesUpload(item, e.target.files);
                                e.target.value = '';
                              }}
                            />
                          </label>

                          {/* Additional Thumbnails Strip + Quick Add Slot */}
                          {displayImages.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              {displayImages.map((im) => (
                                <div
                                  key={im.id}
                                  className="relative w-8 h-8 rounded-lg overflow-hidden border border-[#e3d7c3] bg-white shrink-0"
                                >
                                  <img
                                    src={im.dataUrl}
                                    alt={im.caption || item.productName}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                  {draftImages.some((x) => x.id === im.id) && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateLineMetadata(item.lineId, {
                                          images: draftImages.filter((x) => x.id !== im.id),
                                        })
                                      }
                                      className="absolute top-0 right-0 w-3.5 h-3.5 bg-black/75 text-white flex items-center justify-center rounded-bl"
                                      title="Remove photo"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  )}
                                </div>
                              ))}
                              <label
                                className="w-8 h-8 rounded-lg border border-dashed border-[#bee2cc] bg-[#e9f7ee]/55 hover:bg-[#e9f7ee] text-[#1d5235] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                                title="Add another photo"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={(e) => {
                                    handleLineItemImagesUpload(item, e.target.files);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </div>
                          )}
                        </div>

                        {/* Right Column: Missing Fields & Pricing Inputs */}
                        <div className="flex-1 space-y-2.5 min-w-0">
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                            <div>
                              <label className="text-[10px] font-bold text-[#57534e]">SKU / Code</label>
                              <input
                                type="text"
                                value={item.productCode}
                                placeholder="Missing SKU"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { productCode: e.target.value })
                                }
                                className="w-full px-2 py-1.5 rounded-lg border border-[#e5ddd0] bg-white font-semibold outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-[#57534e]">HSN Code</label>
                              <input
                                type="text"
                                value={item.hsnCode || ''}
                                placeholder="Add HSN"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { hsnCode: e.target.value })
                                }
                                className="w-full px-2 py-1.5 rounded-lg border border-[#e5ddd0] bg-white font-semibold outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-[#57534e]">Size</label>
                              <input
                                type="text"
                                value={item.size}
                                placeholder="Add size"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { size: e.target.value })
                                }
                                className="w-full px-2 py-1.5 rounded-lg border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-[#57534e]">Color</label>
                              <input
                                type="text"
                                value={item.color}
                                placeholder="Add color"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { color: e.target.value })
                                }
                                className="w-full px-2 py-1.5 rounded-lg border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-[#57534e]">Variety</label>
                              <input
                                type="text"
                                value={item.variety}
                                placeholder="Add variety"
                                onChange={(e) =>
                                  updateLineMetadata(item.lineId, { variety: e.target.value })
                                }
                                className="w-full px-2 py-1.5 rounded-lg border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-[#57534e]">Batch #</label>
                              <input
                                type="text"
                                value={item.batchNumber}
                                placeholder="Add batch"
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, { batchNumber: e.target.value })
                                }
                                className="w-full px-2 py-1.5 rounded-lg border border-[#e5ddd0] bg-white outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                            <div>
                              <label className="text-[10px] font-bold text-[#6e2d18]">GST %</label>
                              <input
                                type="number"
                                min={0}
                                max={28}
                                value={item.gstPercent}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    gstPercent: Number(e.target.value || 0),
                                  })
                                }
                                className="w-full px-2 py-1.5 rounded-lg border border-[#f0d1be] bg-white font-bold tabular-nums outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-[#1d5235]">
                                Retail ({rGst.primaryLabel}: {formatRupee(rGst.primary)})
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={item.retailPrice}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    retailPrice: Number(e.target.value || 0),
                                  })
                                }
                                className="w-full px-2 py-1.5 rounded-lg border border-[#bee2cc] bg-white font-bold tabular-nums outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-[#1d4870]">
                                Wholesale ({wGst.primaryLabel}: {formatRupee(wGst.primary)})
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={item.wholesalePrice}
                                onChange={(e) =>
                                  updateLineEditableFields(item.lineId, {
                                    wholesalePrice: Number(e.target.value || 0),
                                  })
                                }
                                className="w-full px-2 py-1.5 rounded-lg border border-[#cddff2] bg-white font-bold tabular-nums outline-none"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateLineEditableFields(item.lineId, {
                                  sellingTaxInclusive: !item.sellingTaxInclusive,
                                })
                              }
                              className="px-2.5 py-2 rounded-lg border border-[#d6ccf2] bg-[#f1edfc] text-[#482a82] text-[11px] font-bold whitespace-nowrap"
                            >
                              {item.sellingTaxInclusive ? 'Selling: Incl. GST' : 'Selling: Excl. GST'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#f0ece5]">
              <button
                type="button"
                onClick={() => setShowMissingInfoModal(false)}
                className="px-5 py-2 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold"
              >
                Save &amp; Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Company Name & Category Image Upload Modal (Multi-Layout + Expandable) */}
      {showCompanyImageModal && activeInvoice && (
        <div
          onClick={() => setShowCompanyImageModal(false)}
          className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center ${
            isPopupExpanded ? 'p-1.5 sm:p-3' : 'p-4'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`bg-white border border-[#ebe4d8] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-xl transition-all ${
              isPopupExpanded
                ? 'w-full max-w-[97vw] h-[95vh] max-h-[95vh] rounded-[22px]'
                : companyModalLayout === 'split'
                ? 'max-w-5xl w-full max-h-[90vh] rounded-[26px]'
                : 'max-w-2xl w-full max-h-[90vh] rounded-[26px]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#f0ece5]">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-[#1e1e24]">
                    Add Images by Company Name &amp; Category
                  </h3>
                  <p className="text-xs text-[#6b655e]">
                    Categorize product photos under a company name &amp; category for invoice{' '}
                    <span className="font-bold text-[#1e1e24]">{activeInvoice.invoiceNumber}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* Multi-layout Switcher */}
                <div className="inline-flex items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setCompanyModalLayout('cards')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      companyModalLayout === 'cards'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompanyModalLayout('split')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      companyModalLayout === 'split'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <Columns2 className="w-3 h-3" />
                    <span>Split</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompanyModalLayout('list')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      companyModalLayout === 'list'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <List className="w-3 h-3" />
                    <span>List</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPopupExpanded((v) => !v)}
                  className="px-2.5 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-[11px] font-bold flex items-center gap-1"
                  title={isPopupExpanded ? 'Restore modal size' : 'Expand popup'}
                >
                  {isPopupExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isPopupExpanded ? 'Restore' : 'Expand'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCompanyImageModal(false)}
                  className="p-1.5 rounded-full hover:bg-[#f5efe6] text-[#57534e]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className={
                companyModalLayout === 'split'
                  ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
                  : 'space-y-4'
              }
            >
              {/* Controls Column */}
              <div className={companyModalLayout === 'split' ? 'lg:col-span-6 space-y-4' : 'space-y-4'}>
                {/* Company Name Category Input + Quick Company Pills */}
                <div className="space-y-2 text-xs">
                  <label className="text-[11px] font-bold text-[#57534e] block">
                    Company Name (Category)
                  </label>
                  <input
                    type="text"
                    list="gn-image-company-list"
                    value={imageCompanyName}
                    onChange={(e) => setImageCompanyName(e.target.value)}
                    placeholder="Enter or pick company name..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e3d7c3] bg-[#fdfbf8] focus:bg-white font-bold text-[#1e1e24] outline-none"
                  />
                  <datalist id="gn-image-company-list">
                    {knownCompanyNames.map((cn) => (
                      <option key={cn} value={cn} />
                    ))}
                  </datalist>

                  {knownCompanyNames.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {knownCompanyNames.slice(0, 8).map((cn) => (
                        <button
                          key={cn}
                          type="button"
                          onClick={() => setImageCompanyName(cn)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                            imageCompanyName === cn
                              ? 'bg-[#fbf3e1] border-[#ecdab1] text-[#5e481b]'
                              : 'bg-[#faf7f2] border-[#ebe4d8] text-[#6b655e] hover:text-[#1e1e24]'
                          }`}
                        >
                          {cn}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Product Category & Subcategory Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#57534e]">Product Category</label>
                    <select
                      value={imageCategoryId}
                      onChange={(e) => {
                        const nextCat = categories.find((c) => c.id === e.target.value);
                        setImageCategoryId(e.target.value);
                        setImageSubcategoryId(nextCat?.subcategories[0]?.id || '');
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] font-semibold outline-none"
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
                      value={imageSubcategoryId}
                      onChange={(e) => setImageSubcategoryId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] font-semibold outline-none"
                    >
                      {(
                        categories.find((c) => c.id === imageCategoryId)?.subcategories || []
                      ).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Assign Target Mode */}
                <div className="space-y-2 text-xs">
                  <label className="text-[11px] font-bold text-[#57534e] block">
                    Attach Uploaded Images To
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setImageTargetMode('company_catalog')}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        imageTargetMode === 'company_catalog'
                          ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
                          : 'bg-[#fdfbf8] border-[#ebe4d8] text-[#57534e]'
                      }`}
                    >
                      <div className="font-extrabold">Company &amp; Category Folder</div>
                      <div className="text-[10px] opacity-85">Save grouped under this company</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageTargetMode('category_items')}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        imageTargetMode === 'category_items'
                          ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
                          : 'bg-[#fdfbf8] border-[#ebe4d8] text-[#57534e]'
                      }`}
                    >
                      <div className="font-extrabold">Matching Category Items</div>
                      <div className="text-[10px] opacity-85">Attach to invoice items in category</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageTargetMode('specific_item')}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        imageTargetMode === 'specific_item'
                          ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
                          : 'bg-[#fdfbf8] border-[#ebe4d8] text-[#57534e]'
                      }`}
                    >
                      <div className="font-extrabold">Specific Invoice Item</div>
                      <div className="text-[10px] opacity-85">Attach directly to 1 item</div>
                    </button>
                  </div>

                  {imageTargetMode === 'specific_item' && (
                    <select
                      value={imageTargetLineId}
                      onChange={(e) => setImageTargetLineId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#ebe4d8] bg-white font-semibold outline-none"
                    >
                      {activeInvoice.items.map((it) => (
                        <option key={it.lineId} value={it.lineId}>
                          {it.productName || 'Untitled'} ({it.productCode || 'NO-SKU'} · Qty{' '}
                          {it.quantity})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Multi-Image Dropzone / Browse */}
                <label className="border-2 border-dashed border-[#bee2cc] bg-[#e9f7ee]/45 hover:bg-[#e9f7ee]/80 rounded-2xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-colors space-y-1.5">
                  <Upload className="w-6 h-6 text-[#1d5235]" />
                  <div className="text-xs font-extrabold text-[#122b1d]">
                    Select Multiple Images for{' '}
                    {imageCompanyName || activeInvoice.supplierName || 'Company'} ·{' '}
                    {categories.find((c) => c.id === imageCategoryId)?.name || 'Category'}
                  </div>
                  <div className="text-[11px] text-[#286342]">
                    Browse JPG, PNG, or WEBP photos · Tagged automatically with company name &amp; category
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      handleCompanyCategoryImagesUpload(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {/* Preview Column / Section of Uploaded Company & Category Images */}
              <div className={companyModalLayout === 'split' ? 'lg:col-span-6 space-y-2' : 'space-y-2 pt-1'}>
                <div className="text-xs font-extrabold text-[#1e1e24]">
                  Saved Company &amp; Category Photos ({activeInvoice.companyCatalogImages?.length || 0})
                </div>

                {(activeInvoice.companyCatalogImages || []).length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#ebe4d8] bg-[#fdfbf8] p-6 text-center text-xs text-[#78716c]">
                    No company-categorized photos uploaded yet. Select images on the upload area to group them here.
                  </div>
                ) : (
                  <div
                    className={
                      companyModalLayout === 'list'
                        ? 'space-y-2'
                        : companyModalLayout === 'split'
                        ? 'grid grid-cols-1 sm:grid-cols-2 gap-2'
                        : `grid gap-2 ${
                            isPopupExpanded
                              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                              : 'grid-cols-1 sm:grid-cols-2'
                          }`
                    }
                  >
                    {(activeInvoice.companyCatalogImages || []).map((im) => (
                      <div
                        key={im.id}
                        className="rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] p-2 flex items-center gap-2.5"
                      >
                        <img
                          src={im.dataUrl}
                          alt={im.caption || 'Company photo'}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover border border-[#ebe4d8] shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-xs font-bold text-[#1e1e24] truncate">
                            {im.caption}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {im.companyName && (
                              <span className="px-2 py-0.5 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#6b5122] text-[10px] font-bold">
                                {im.companyName}
                              </span>
                            )}
                            {im.categoryName && (
                              <span className="px-2 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[10px] font-bold">
                                {im.categoryName}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCompanyCatalogImage(im.id)}
                          className={DELETE_CIRCLE_BTN}
                          title="Remove photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#f0ece5]">
              <button
                type="button"
                onClick={() => setShowCompanyImageModal(false)}
                className="px-5 py-2 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Per-Invoice Brochure Option Modal (Multi-Layout + Expandable) */}
      {showInvoiceBrochureModal && activeInvoice && (
        <div
          onClick={() => setShowInvoiceBrochureModal(false)}
          className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center ${
            isPopupExpanded ? 'p-1.5 sm:p-3' : 'p-3 sm:p-5'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`bg-white border border-[#ebe4d8] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl transition-all ${
              isPopupExpanded
                ? 'w-full max-w-[97vw] h-[95vh] max-h-[95vh] rounded-[22px]'
                : 'max-w-5xl w-full max-h-[90vh] rounded-[26px]'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#f0ece5]">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                    Invoice Brochures · {activeInvoice.invoiceNumber}
                  </h3>
                  <p className="text-xs text-[#6b655e]">
                    Link or upload supplier brochures per invoice for{' '}
                    <span className="font-bold text-[#1e1e24]">
                      {activeInvoice.supplierName || 'Supplier'}
                    </span>{' '}
                    and browse its gallery view directly.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setBrochureModalLayout('split')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      brochureModalLayout === 'split'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <Columns2 className="w-3 h-3" />
                    <span>Split</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrochureModalLayout('cards')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      brochureModalLayout === 'cards'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrochureModalLayout('list')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      brochureModalLayout === 'list'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <List className="w-3 h-3" />
                    <span>List</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowInvoiceBrochureModal(false);
                    setShowInvoiceGalleryModal(true);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#f1edfc] hover:bg-[#e7e0fa] border border-[#d6ccf2] text-[#482a82] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Images className="w-3.5 h-3.5" />
                  <span>View Invoice Gallery</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsPopupExpanded((v) => !v)}
                  className="px-2.5 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-xs font-bold flex items-center gap-1"
                  title={isPopupExpanded ? 'Restore modal size' : 'Expand popup'}
                >
                  {isPopupExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isPopupExpanded ? 'Restore' : 'Expand'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInvoiceBrochureModal(false)}
                  className="p-1.5 rounded-full hover:bg-[#f5efe6] text-[#57534e]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className={
                brochureModalLayout === 'split'
                  ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
                  : 'space-y-5'
              }
            >
              {/* Left / Upload & Link Column */}
              <div className={brochureModalLayout === 'split' ? 'lg:col-span-5 space-y-4' : 'space-y-4'}>
                <div className="rounded-2xl border border-[#bee2cc] bg-[#e9f7ee]/45 p-4 space-y-3 text-xs">
                  <div className="font-extrabold text-[#122b1d] flex items-center gap-1.5">
                    <Upload className="w-4 h-4 text-[#1d5235]" />
                    <span>Upload New Brochure for This Invoice</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#286342]">Brochure Title</label>
                      <input
                        type="text"
                        value={brochureTitleDraft}
                        onChange={(e) => setBrochureTitleDraft(e.target.value)}
                        placeholder={`${activeInvoice.supplierName || 'Supplier'} Catalog`}
                        className="w-full px-3 py-2 rounded-xl border border-[#bee2cc] bg-white font-semibold outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#286342]">Category</label>
                      <select
                        value={brochureCategoryDraft}
                        onChange={(e) => setBrochureCategoryDraft(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#bee2cc] bg-white font-semibold outline-none"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <label className="border-2 border-dashed border-[#8fc7a4] bg-white hover:bg-[#f4fbf6] rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-colors space-y-1">
                    <Upload className="w-5 h-5 text-[#1d5235]" />
                    <div className="font-extrabold text-[#122b1d]">
                      {isUploadingBrochure && brochureUploadPct !== null
                        ? `Uploading brochure (${brochureUploadPct}%)...`
                        : isUploadingBrochure
                        ? 'Processing brochure pages...'
                        : 'Select Brochure PDF or Catalogue Photos'}
                    </div>
                    <div className="text-[10px] text-[#356b4c]">
                      Auto-links to invoice {activeInvoice.invoiceNumber} &amp; its products
                    </div>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      multiple
                      disabled={isUploadingBrochure}
                      className="hidden"
                      onChange={(e) => {
                        handleUploadBrochureForInvoice(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <BrochureUploadProgressBar
                    percent={brochureUploadPct}
                    label={brochureUploadStage}
                    compact
                  />
                </div>

                {/* Available Brochures to Link/Unlink */}
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-[#1e1e24] flex items-center justify-between">
                    <span>Link Existing Brochures ({brochures.length})</span>
                    <span className="text-[11px] font-bold text-[#1d5235]">
                      {linkedBrochuresForActiveInvoice.length} linked
                    </span>
                  </div>

                  <div
                    className={
                      brochureModalLayout === 'cards'
                        ? `grid gap-2.5 ${
                            isPopupExpanded
                              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                              : 'grid-cols-1 sm:grid-cols-2'
                          }`
                        : 'space-y-2 max-h-[340px] overflow-y-auto pr-1'
                    }
                  >
                    {[...brochures]
                      .sort((a, b) => {
                        const aSup =
                          a.supplierName.toLowerCase() ===
                          (activeInvoice.supplierName || '').toLowerCase()
                            ? 1
                            : 0;
                        const bSup =
                          b.supplierName.toLowerCase() ===
                          (activeInvoice.supplierName || '').toLowerCase()
                            ? 1
                            : 0;
                        return bSup - aSup;
                      })
                      .map((br) => {
                        const isLinked = linkedBrochureIdsForActiveInvoice.includes(br.id);
                        const isPreviewing = selectedBrochurePreviewId === br.id;
                        return (
                          <div
                            key={br.id}
                            className={`rounded-2xl border p-3 text-xs flex items-center justify-between gap-2.5 transition-colors ${
                              isLinked
                                ? 'bg-[#e9f7ee]/70 border-[#bee2cc]'
                                : 'bg-[#fdfbf8] border-[#ebe4d8]'
                            }`}
                          >
                            <div
                              onClick={() => setSelectedBrochurePreviewId(br.id)}
                              className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1"
                            >
                              {br.coverImage ? (
                                <img
                                  src={br.coverImage}
                                  alt={br.title}
                                  referrerPolicy="no-referrer"
                                  className="w-11 h-11 rounded-xl object-cover border border-[#ebe4d8] shrink-0"
                                />
                              ) : (
                                <span className="w-11 h-11 rounded-xl bg-white border border-[#ebe4d8] text-[#1d5235] flex items-center justify-center shrink-0">
                                  <BookOpen className="w-4 h-4" />
                                </span>
                              )}
                              <div className="min-w-0">
                                <div className="font-extrabold text-[#1e1e24] truncate">
                                  {br.title}
                                </div>
                                <div className="text-[10px] text-[#6b655e] truncate">
                                  {br.supplierName} · {br.category} · {br.pageCount} page(s)
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setSelectedBrochurePreviewId(br.id)}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                                  isPreviewing
                                    ? 'bg-[#111115] text-white border-[#111115]'
                                    : 'bg-white text-[#57534e] border-[#ebe4d8]'
                                }`}
                              >
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleInvoiceBrochureLink(br.id)}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border flex items-center gap-1 ${
                                  isLinked
                                    ? 'bg-[#1d5235] text-white border-[#1d5235]'
                                    : 'bg-white hover:bg-[#e9f7ee] text-[#1d5235] border-[#bee2cc]'
                                }`}
                              >
                                <Link2 className="w-3 h-3" />
                                <span>{isLinked ? 'Linked' : 'Link'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>

              {/* Right / Brochure Pages Preview Column */}
              <div className={brochureModalLayout === 'split' ? 'lg:col-span-7 space-y-3' : 'space-y-3'}>
                {(() => {
                  const previewBr =
                    brochures.find((b) => b.id === selectedBrochurePreviewId) ||
                    linkedBrochuresForActiveInvoice[0] ||
                    brochures[0];
                  if (!previewBr) {
                    return (
                      <div className="rounded-2xl border border-dashed border-[#ebe4d8] bg-[#fdfbf8] p-8 text-center text-xs text-[#78716c]">
                        No brochures in library yet. Upload a PDF or image catalog on the left.
                      </div>
                    );
                  }
                  const isLinked = linkedBrochureIdsForActiveInvoice.includes(previewBr.id);
                  return (
                    <div className="rounded-2xl border border-[#ebe4d8] bg-[#fdfbf8] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-extrabold text-[#1e1e24]">
                            {previewBr.title}
                          </div>
                          <div className="text-[11px] text-[#6b655e]">
                            {previewBr.supplierName} · {previewBr.category} · {previewBr.pages.length} page(s)
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleInvoiceBrochureLink(previewBr.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-extrabold border flex items-center gap-1.5 ${
                            isLinked
                              ? 'bg-[#1d5235] text-white border-[#1d5235]'
                              : 'bg-white text-[#1d5235] border-[#bee2cc]'
                          }`}
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>
                            {isLinked
                              ? `Linked to ${activeInvoice.invoiceNumber}`
                              : `Link to ${activeInvoice.invoiceNumber}`}
                          </span>
                        </button>
                      </div>

                      <div
                        className={`grid gap-3 max-h-[54vh] overflow-y-auto pr-1 ${
                          isPopupExpanded
                            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                            : 'grid-cols-1 sm:grid-cols-2'
                        }`}
                      >
                        {previewBr.pages.map((pg) => (
                          <div
                            key={`${previewBr.id}-p-${pg.pageNumber}`}
                            className="rounded-xl border border-[#ebe4d8] bg-white overflow-hidden"
                          >
                            {pg.imageUrl ? (
                              <img
                                src={pg.imageUrl}
                                alt={pg.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-44 object-cover border-b border-[#f0ece5]"
                              />
                            ) : (
                              <div className="w-full h-44 bg-[#faf7f2] flex flex-col items-center justify-center text-[#9b9389] text-xs p-3 text-center">
                                <BookOpen className="w-6 h-6 mb-1" />
                                <span>Page {pg.pageNumber}</span>
                              </div>
                            )}
                            <div className="p-2.5 text-xs">
                              <div className="font-bold text-[#1e1e24] truncate">
                                p.{pg.pageNumber} · {pg.title}
                              </div>
                              {pg.hotspots.length > 0 && (
                                <div className="text-[10px] text-[#1d5235] font-semibold mt-0.5">
                                  {pg.hotspots.length} catalog item(s)
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#f0ece5]">
              <button
                type="button"
                onClick={() => handleOpenInProductGallery(activeInvoice.id)}
                className="px-4 py-2 rounded-full bg-[#f1edfc] hover:bg-[#e7e0fa] border border-[#d6ccf2] text-[#482a82] text-xs font-extrabold flex items-center gap-1.5"
              >
                <Images className="w-3.5 h-3.5" />
                <span>Open Full Gallery (As Per Invoice)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowInvoiceBrochureModal(false)}
                className="px-5 py-2 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Per-Invoice Gallery Viewer Modal (Multi-Layout + Expandable) */}
      {showInvoiceGalleryModal && activeInvoice && (
        <div
          onClick={() => setShowInvoiceGalleryModal(false)}
          className={`fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center ${
            isPopupExpanded ? 'p-1.5 sm:p-3' : 'p-3 sm:p-5'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`bg-white border border-[#ebe4d8] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl transition-all ${
              isPopupExpanded
                ? 'w-full max-w-[97vw] h-[95vh] max-h-[95vh] rounded-[22px]'
                : 'max-w-6xl w-full max-h-[90vh] rounded-[26px]'
            }`}
          >
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-[#f0ece5]">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#f1edfc] border border-[#d6ccf2] text-[#482a82] flex items-center justify-center shrink-0">
                  <Images className="w-5 h-5" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">
                      Invoice Gallery · {activeInvoice.supplierName || 'Supplier'}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold tabular-nums">
                      {activeInvoice.invoiceNumber}
                    </span>
                  </div>
                  <p className="text-xs text-[#6b655e]">
                    Showing products, attached images, company photos &amp; linked brochures specifically for this invoice.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* Multi-layout Switcher */}
                <div className="inline-flex items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setInvoiceGalleryLayout('cards')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      invoiceGalleryLayout === 'cards'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>Gallery Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceGalleryLayout('brochure')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      invoiceGalleryLayout === 'brochure'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Brochure + Products</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceGalleryLayout('list')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      invoiceGalleryLayout === 'list'
                        ? 'bg-[#e9f7ee] text-[#1d5235] shadow-2xs'
                        : 'text-[#57534e] hover:text-[#1e1e24]'
                    }`}
                  >
                    <List className="w-3 h-3" />
                    <span>List</span>
                  </button>
                </div>

                <div className="inline-flex items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setPriceViewOption('both')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      priceViewOption === 'both' ? 'bg-[#111115] text-white' : 'text-[#57534e]'
                    }`}
                  >
                    Both
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceViewOption('retail')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      priceViewOption === 'retail' ? 'bg-[#e9f7ee] text-[#1d5235]' : 'text-[#57534e]'
                    }`}
                  >
                    Retail
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriceViewOption('wholesale')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      priceViewOption === 'wholesale' ? 'bg-[#eef5fc] text-[#1d4870]' : 'text-[#57534e]'
                    }`}
                  >
                    Wholesale
                  </button>
                </div>

                <div className="inline-flex items-center p-1 rounded-full bg-[#faf7f2] border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => setGstViewMode('incl')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      gstViewMode === 'incl' ? 'bg-[#f1edfc] text-[#482a82]' : 'text-[#57534e]'
                    }`}
                  >
                    Incl. GST
                  </button>
                  <button
                    type="button"
                    onClick={() => setGstViewMode('excl')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      gstViewMode === 'excl' ? 'bg-[#fdf0e8] text-[#6e2d18]' : 'text-[#57534e]'
                    }`}
                  >
                    Excl. GST
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowInvoiceGalleryModal(false);
                    openInvoiceBrochureModal();
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-xs font-bold flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Brochures ({linkedBrochuresForActiveInvoice.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setQuickWaShareTitle(
                      `Share Invoice ${activeInvoice.invoiceNumber} Products on WhatsApp`
                    );
                    setQuickWaShareItems(
                      mapInvoiceLinesToShareItems(
                        activeInvoice.items.filter((i) => i.include)
                      )
                    );
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#166534] hover:bg-[#14532d] text-white text-xs font-extrabold flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Share All</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenInProductGallery(activeInvoice.id)}
                  className="px-3 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <span>Open Full Gallery</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsPopupExpanded((v) => !v)}
                  className="px-2.5 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-xs font-bold flex items-center gap-1"
                  title={isPopupExpanded ? 'Restore modal size' : 'Expand popup'}
                >
                  {isPopupExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isPopupExpanded ? 'Restore' : 'Expand'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInvoiceGalleryModal(false)}
                  className="p-1.5 rounded-full hover:bg-[#f5efe6] text-[#57534e]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {invoiceGalleryLayout === 'brochure' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-6 space-y-3">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#1e1e24]">
                    <span>Linked Invoice Brochures ({linkedBrochuresForActiveInvoice.length})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowInvoiceGalleryModal(false);
                        openInvoiceBrochureModal();
                      }}
                      className="text-[11px] font-bold text-[#1d5235] underline"
                    >
                      + Link / Upload Brochure
                    </button>
                  </div>
                  {linkedBrochuresForActiveInvoice.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#bee2cc] bg-[#e9f7ee]/40 p-6 text-center text-xs text-[#1d5235] space-y-2">
                      <div>No brochure linked to this invoice yet.</div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowInvoiceGalleryModal(false);
                          openInvoiceBrochureModal();
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-[#1d5235] text-white font-bold"
                      >
                        Link / Upload Brochure for {activeInvoice.invoiceNumber}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                      {linkedBrochuresForActiveInvoice.map((br) => (
                        <div
                          key={br.id}
                          className="rounded-2xl border border-[#ebe4d8] bg-[#fdfbf8] p-3 space-y-2"
                        >
                          <div className="text-xs font-extrabold text-[#1e1e24] flex items-center justify-between">
                            <span>{br.title}</span>
                            <span className="text-[10px] text-[#1d5235]">{br.pages.length} page(s)</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {br.pages.map((pg) => (
                              <div
                                key={`${br.id}-${pg.pageNumber}`}
                                className="rounded-xl border border-[#ebe4d8] bg-white overflow-hidden"
                              >
                                {pg.imageUrl && (
                                  <img
                                    src={pg.imageUrl}
                                    alt={pg.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-32 object-cover"
                                  />
                                )}
                                <div className="p-1.5 text-[10px] font-bold text-[#1e1e24] truncate">
                                  p.{pg.pageNumber} · {pg.title}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-6 space-y-2.5">
                  <div className="text-xs font-extrabold text-[#1e1e24]">
                    Invoice Products ({activeInvoice.items.length})
                  </div>
                  <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
                    {activeInvoice.items.map((item) => {
                      const linkedProd = item.matchedProductId
                        ? products.find((p) => p.id === item.matchedProductId)
                        : undefined;
                      const imgs =
                        (item.images?.length || 0) > 0
                          ? item.images || []
                          : linkedProd?.images || [];
                      const canUpload = !isReadOnly || Boolean(item.matchedProductId);
                      const rGst = getSellingGstDisplay(
                        item.retailPrice,
                        item.gstPercent,
                        item.sellingTaxInclusive,
                        gstViewMode
                      );
                      const wGst = getSellingGstDisplay(
                        item.wholesalePrice,
                        item.gstPercent,
                        item.sellingTaxInclusive,
                        gstViewMode
                      );
                      return (
                        <div
                          key={item.lineId}
                          className="rounded-2xl border border-[#ebe4d8] bg-[#fdfbf8] p-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {imgs[0]?.dataUrl ? (
                              <img
                                src={imgs[0].dataUrl}
                                alt={item.productName}
                                referrerPolicy="no-referrer"
                                className="w-12 h-12 rounded-xl object-cover border border-[#ebe4d8] shrink-0"
                              />
                            ) : canUpload ? (
                              <label className="w-12 h-12 rounded-xl border-2 border-dashed border-[#bee2cc] bg-white hover:bg-[#e9f7ee] text-[#1d5235] flex items-center justify-center cursor-pointer shrink-0">
                                <Upload className="w-4 h-4" />
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={(e) => {
                                    handleLineItemImagesUpload(item, e.target.files);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            ) : (
                              <span className="w-12 h-12 rounded-xl bg-white border border-[#ebe4d8] text-[#9b9389] flex items-center justify-center shrink-0">
                                <ImageIcon className="w-4 h-4" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="font-extrabold text-[#1e1e24] truncate">
                                {item.productName || 'Untitled'}
                              </div>
                              <div className="text-[10px] text-[#6b655e] truncate">
                                {item.productCode || 'NO-SKU'} · Qty {item.quantity} · {imgs.length} photo(s)
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0 space-y-0.5 tabular-nums">
                            {priceViewOption !== 'wholesale' && (
                              <div className="font-extrabold text-[#1d5235]">
                                R: {formatRupee(rGst.primary)}
                              </div>
                            )}
                            {priceViewOption !== 'retail' && (
                              <div className="font-extrabold text-[#1d4870]">
                                W: {formatRupee(wGst.primary)}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : invoiceGalleryLayout === 'cards' ? (
              <div
                className={`grid gap-3.5 ${
                  isPopupExpanded
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {activeInvoice.items.map((item) => {
                  const catObj = categories.find((c) => c.id === item.categoryId);
                  const linkedProd = item.matchedProductId
                    ? products.find((p) => p.id === item.matchedProductId)
                    : undefined;
                  const imgs =
                    (item.images?.length || 0) > 0
                      ? item.images || []
                      : linkedProd?.images || [];
                  const canUpload = !isReadOnly || Boolean(item.matchedProductId);
                  const rGst = getSellingGstDisplay(
                    item.retailPrice,
                    item.gstPercent,
                    item.sellingTaxInclusive,
                    gstViewMode
                  );
                  const wGst = getSellingGstDisplay(
                    item.wholesalePrice,
                    item.gstPercent,
                    item.sellingTaxInclusive,
                    gstViewMode
                  );
                  return (
                    <div
                      key={item.lineId}
                      className="rounded-[22px] border border-[#ebe4d8] bg-[#fdfbf8] overflow-hidden flex flex-col justify-between text-xs"
                    >
                      <div className="relative h-44 bg-[#faf7f2] border-b border-[#ebe4d8] flex items-center justify-center">
                        {imgs[0]?.dataUrl ? (
                          <img
                            src={imgs[0].dataUrl}
                            alt={item.productName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : canUpload ? (
                          <label className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#1d5235] cursor-pointer hover:bg-[#e9f7ee]/45 transition-colors">
                            <Upload className="w-6 h-6" />
                            <span className="font-extrabold">Upload Product Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                handleLineItemImagesUpload(item, e.target.files);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        ) : (
                          <div className="flex flex-col items-center text-[#9b9389]">
                            <ImageIcon className="w-7 h-7" />
                            <span className="text-[11px] mt-1">No photo</span>
                          </div>
                        )}
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 border border-[#ebe4d8] text-[#1e1e24] text-[10px] font-extrabold tabular-nums">
                          {item.productCode || 'NO-SKU'}
                        </span>
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#111115]/85 text-white text-[10px] font-bold">
                          {imgs.length} photo{imgs.length === 1 ? '' : 's'}
                        </span>
                      </div>

                      <div className="p-3.5 space-y-2.5">
                        <div>
                          <div className="font-extrabold text-sm text-[#1e1e24] truncate">
                            {item.productName || 'Untitled Product'}
                          </div>
                          <div className="text-[11px] text-[#6b655e] truncate">
                            {catObj?.name || 'Uncategorized'}
                            {item.size ? ` · ${item.size}` : ''}
                            {item.color ? ` · ${item.color}` : ''} · Qty {item.quantity}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                          {priceViewOption !== 'wholesale' && (
                            <span className="px-2.5 py-1 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[11px] font-extrabold">
                              Retail {formatRupee(rGst.primary)}
                            </span>
                          )}
                          {priceViewOption !== 'retail' && (
                            <span className="px-2.5 py-1 rounded-full bg-[#eef5fc] border border-[#cddff2] text-[#1d4870] text-[11px] font-extrabold">
                              W/sale {formatRupee(wGst.primary)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-1">
                            {imgs.slice(0, 3).map((im) => (
                              <img
                                key={im.id}
                                src={im.dataUrl}
                                alt={item.productName}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-lg object-cover border border-[#ebe4d8]"
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {canUpload && (
                              <label className="px-2.5 py-1 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] text-[10px] font-bold cursor-pointer">
                                + Photo
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={(e) => {
                                    handleLineItemImagesUpload(item, e.target.files);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setQuickWaShareTitle(
                                  `Share ${item.productName || 'Product'} on WhatsApp`
                                );
                                setQuickWaShareItems(mapInvoiceLinesToShareItems([item]));
                              }}
                              className="px-2.5 py-1 rounded-full bg-[#166534] hover:bg-[#14532d] text-white text-[10px] font-extrabold flex items-center gap-1"
                            >
                              <MessageCircle className="w-3 h-3" />
                              <span>WhatsApp</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {activeInvoice.items.map((item) => {
                  const catObj = categories.find((c) => c.id === item.categoryId);
                  const linkedProd = item.matchedProductId
                    ? products.find((p) => p.id === item.matchedProductId)
                    : undefined;
                  const imgs =
                    (item.images?.length || 0) > 0
                      ? item.images || []
                      : linkedProd?.images || [];
                  const canUpload = !isReadOnly || Boolean(item.matchedProductId);
                  const rGst = getSellingGstDisplay(
                    item.retailPrice,
                    item.gstPercent,
                    item.sellingTaxInclusive,
                    gstViewMode
                  );
                  const wGst = getSellingGstDisplay(
                    item.wholesalePrice,
                    item.gstPercent,
                    item.sellingTaxInclusive,
                    gstViewMode
                  );
                  return (
                    <div
                      key={item.lineId}
                      className="rounded-2xl border border-[#ebe4d8] bg-[#fdfbf8] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {imgs[0]?.dataUrl ? (
                          <img
                            src={imgs[0].dataUrl}
                            alt={item.productName}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover border border-[#ebe4d8] shrink-0"
                          />
                        ) : (
                          <span className="w-12 h-12 rounded-xl bg-white border border-[#ebe4d8] text-[#9b9389] flex items-center justify-center shrink-0">
                            <ImageIcon className="w-4 h-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="font-extrabold text-[#1e1e24] truncate">
                            {item.productName || 'Untitled Product'}
                          </div>
                          <div className="text-[11px] text-[#6b655e] truncate">
                            {item.productCode || 'NO-SKU'} · {catObj?.name} · Qty {item.quantity} ·{' '}
                            {imgs.length} photo(s)
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {priceViewOption !== 'wholesale' && (
                          <span className="px-2.5 py-1 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold tabular-nums">
                            Retail {formatRupee(rGst.primary)}
                          </span>
                        )}
                        {priceViewOption !== 'retail' && (
                          <span className="px-2.5 py-1 rounded-full bg-[#eef5fc] border border-[#cddff2] text-[#1d4870] text-[11px] font-bold tabular-nums">
                            W/sale {formatRupee(wGst.primary)}
                          </span>
                        )}
                        {canUpload && (
                          <label className="px-3 py-1 rounded-full bg-white hover:bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold cursor-pointer">
                            + Photos
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                handleLineItemImagesUpload(item, e.target.files);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setQuickWaShareTitle(
                              `Share ${item.productName || 'Product'} on WhatsApp`
                            );
                            setQuickWaShareItems(mapInvoiceLinesToShareItems([item]));
                          }}
                          className="px-3 py-1 rounded-full bg-[#166534] hover:bg-[#14532d] text-white text-[11px] font-extrabold flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Company & Category Catalog Photos on Invoice */}
            {companyCatalogCount > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#f0ece5]">
                <div className="text-xs font-extrabold text-[#1e1e24] flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#6b5122]" />
                  <span>Company &amp; Category Folder Photos ({companyCatalogCount})</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {(activeInvoice.companyCatalogImages || []).map((im) => (
                    <div
                      key={im.id}
                      className="rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] p-2 flex items-center gap-2"
                    >
                      <img
                        src={im.dataUrl}
                        alt={im.caption || 'Company photo'}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-lg object-cover border border-[#ebe4d8]"
                      />
                      <div className="text-[11px]">
                        <div className="font-bold text-[#1e1e24]">{im.caption || 'Photo'}</div>
                        <div className="text-[10px] text-[#6b655e]">
                          {[im.companyName, im.categoryName].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeInvoice && (
        <EditInvoiceItemModal
          isOpen={Boolean(editingLineItem)}
          onClose={() => setEditingLineId(null)}
          invoice={activeInvoice}
          item={editingLineItem}
          categories={categories}
          products={products}
          gstViewMode={gstViewMode}
          onSave={handleSaveFullLineItemEdit}
          onProcessImageFiles={processLineItemImageFiles}
          onOpenVariantsEditor={(lineId) => setVariantEditingLineId(lineId)}
        />
      )}

      {activeInvoice && (
        <CombineProductsModal
          isOpen={isCombineModalOpen}
          onClose={() => setIsCombineModalOpen(false)}
          invoice={activeInvoice}
          suggestions={combineSuggestions}
          initialSelectedLineIds={combineModalInitialIds}
          onConfirmMerge={handleConfirmCombineMerge}
        />
      )}

      {activeInvoice && (
        <EditProductVariantsModal
          isOpen={Boolean(variantEditingLineItem)}
          onClose={() => setVariantEditingLineId(null)}
          invoice={activeInvoice}
          item={variantEditingLineItem}
          products={products}
          purchaseBatches={loadPurchaseBatches()}
          onSaveVariants={handleSaveProductVariants}
          onProcessImageFiles={processLineItemImageFiles}
        />
      )}

      <QuickWhatsAppShareModal
        isOpen={Boolean(quickWaShareItems && quickWaShareItems.length > 0)}
        onClose={() => setQuickWaShareItems(null)}
        items={quickWaShareItems || []}
        title={quickWaShareTitle}
        defaultPriceMode={priceViewOption === 'wholesale' ? 'wholesale' : 'retail'}
      />

      <BrochureUploadToast
        notice={brochureUploadedToast}
        onClose={() => setBrochureUploadedToast(null)}
      />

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
                    Delete Purchase Invoice?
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
                This will permanently remove <strong className="text-[#1e1e24]">{deleteConfirmInvoice.invoiceNumber}</strong> ({formatRupee(deleteConfirmInvoice.grandInvoiceTotal)}) and its archived source file.
              </p>
              {deleteConfirmInvoice.status === 'Confirmed' && (
                <p className="p-2.5 rounded-xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] font-semibold">
                  Note: Previously confirmed stock and batch records in Product Master will remain intact.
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
                onClick={handleConfirmDeleteActiveInvoice}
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
