import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Images,
  Eye,
  EyeOff,
  TrendingUp,
  ArrowLeftRight,
  CheckCircle2,
  SlidersHorizontal,
  Pencil,
  X,
  Upload,
  Package,
  Star,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Building2,
  FileText,
  Layers,
  AlertTriangle,
  BellRing,
  Check,
  ClipboardList,
  ShoppingCart,
} from 'lucide-react';
import {
  QuickWhatsAppShareModal,
  ShareableProductItem,
} from '../Common/QuickWhatsAppShareModal';
import { PurchaseRequestModal } from './PurchaseRequestModal';
import {
  evaluateProductStockAlert,
  loadPurchaseRequests,
  loadStockAlertConfig,
  ProductStockAlertEvaluation,
  PurchaseRequestItem,
  PurchaseRequestRecord,
  PurchaseRequestStatus,
  savePurchaseRequests,
  saveStockAlertConfig,
  StockAlertConfig,
} from '../../utils/stockAlertsAndRequests';
import { useFinance } from '../../context/FinanceContext';
import {
  GalleryCategory,
  GalleryProduct,
  ProductVariantRate,
} from '../../types/gallery';
import {
  PurchaseBatchRecord,
  PurchaseInvoice,
  SellingPriceHistoryEntry,
} from '../../types/inventory';
import {
  loadGalleryCategories,
  loadGalleryProducts,
  saveGalleryProducts,
} from '../../data/initialGallery';
import { loadInventory, saveInventory } from '../../data/initialInventory';
import {
  computeSellingMargin,
  loadPurchaseBatches,
  loadPurchaseInvoices,
  loadSellingPriceHistory,
  saveSellingPriceHistory,
} from '../../data/initialProductOperations';
import { formatDateDisplay, formatRupee } from '../../utils/formatters';
import { ProductOperationsHeader } from './ProductOperationsHeader';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
  DARK_CTA_PILL,
  EDIT_CIRCLE_BTN,
} from '../../utils/cardTheme';

type QuickProductFilter =
  | 'all'
  | 'no_image'
  | 'hidden'
  | 'low_stock'
  | 'cost_alert';

interface CostAlertConfig {
  enabled: boolean;
  defaultPctThreshold: number;
}

interface ProductCostAlertEvaluation {
  productId: string;
  currentCost: number;
  baselineCost: number;
  deltaAmount: number;
  deltaPct: number;
  maxAmount?: number;
  pctThreshold: number;
  enabled: boolean;
  exceedsMaxAmount: boolean;
  exceedsPctSpike: boolean;
  isTriggered: boolean;
  isAcknowledged: boolean;
  isActiveAlert: boolean;
  reasonText: string;
}

const COST_ALERT_CONFIG_STORAGE_KEY = 'gn_product_cost_alert_config_v1';

function loadCostAlertConfig(): CostAlertConfig {
  try {
    const raw = localStorage.getItem(COST_ALERT_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          enabled: parsed.enabled !== false,
          defaultPctThreshold:
            typeof parsed.defaultPctThreshold === 'number' &&
            parsed.defaultPctThreshold >= 0
              ? parsed.defaultPctThreshold
              : 5,
        };
      }
    }
  } catch {
    // ignore
  }
  return { enabled: true, defaultPctThreshold: 5 };
}

function saveCostAlertConfig(cfg: CostAlertConfig): void {
  try {
    localStorage.setItem(COST_ALERT_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

function deriveBatchBaselineCost(
  prod: GalleryProduct,
  batches: PurchaseBatchRecord[]
): number {
  const prodBatches = batches
    .filter((b) => b.productId === prod.id && (b.landedCostPerUnit || 0) > 0)
    .sort((a, b) => (a.purchaseDate || '').localeCompare(b.purchaseDate || ''));
  if (prodBatches.length > 0) {
    return prodBatches[0].landedCostPerUnit;
  }
  return prod.supplierRate ?? prod.purchaseRate ?? 0;
}

function evaluateProductCostAlert(
  prod: GalleryProduct,
  batches: PurchaseBatchRecord[],
  config: CostAlertConfig
): ProductCostAlertEvaluation {
  const currentCost =
    prod.lastLandedCost ?? prod.purchaseRate ?? prod.supplierRate ?? 0;
  const baselineCost =
    typeof prod.costBaselineRate === 'number' && prod.costBaselineRate > 0
      ? prod.costBaselineRate
      : deriveBatchBaselineCost(prod, batches);

  const deltaAmount =
    currentCost > 0 && baselineCost > 0
      ? Math.round((currentCost - baselineCost) * 100) / 100
      : 0;
  const deltaPct =
    currentCost > 0 && baselineCost > 0
      ? Math.round(((currentCost - baselineCost) / baselineCost) * 1000) / 10
      : 0;

  const enabled = config.enabled && prod.costAlertEnabled !== false;
  const pctThreshold =
    typeof prod.costAlertPctThreshold === 'number' &&
    prod.costAlertPctThreshold > 0
      ? prod.costAlertPctThreshold
      : config.defaultPctThreshold;
  const maxAmount =
    typeof prod.costAlertMaxAmount === 'number' && prod.costAlertMaxAmount > 0
      ? prod.costAlertMaxAmount
      : undefined;

  const exceedsMaxAmount =
    enabled && maxAmount !== undefined && currentCost > maxAmount;
  const exceedsPctSpike =
    enabled &&
    pctThreshold > 0 &&
    baselineCost > 0 &&
    currentCost > baselineCost &&
    deltaPct > pctThreshold;

  const isTriggered = exceedsMaxAmount || exceedsPctSpike;
  const isAcknowledged =
    isTriggered &&
    typeof prod.costAlertAcknowledgedCost === 'number' &&
    currentCost <= prod.costAlertAcknowledgedCost;
  const isActiveAlert = isTriggered && !isAcknowledged;

  let reasonText = '';
  if (exceedsMaxAmount && exceedsPctSpike && maxAmount !== undefined) {
    reasonText = `Exceeds ${formatRupee(maxAmount)} limit & +${deltaPct}% vs ${formatRupee(
      baselineCost
    )} baseline`;
  } else if (exceedsMaxAmount && maxAmount !== undefined) {
    reasonText = `Exceeds ${formatRupee(maxAmount)} max limit by ${formatRupee(
      currentCost - maxAmount
    )}`;
  } else if (exceedsPctSpike) {
    reasonText = `+${deltaPct}% above ${formatRupee(
      baselineCost
    )} baseline (limit ${pctThreshold}%)`;
  }

  return {
    productId: prod.id,
    currentCost,
    baselineCost,
    deltaAmount,
    deltaPct,
    maxAmount,
    pctThreshold,
    enabled,
    exceedsMaxAmount,
    exceedsPctSpike,
    isTriggered,
    isAcknowledged,
    isActiveAlert,
    reasonText,
  };
}

function readImageCompressed(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const src = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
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

export const ProductMasterView: React.FC = () => {
  const { setActiveTab, setGlobalSearchQuery } = useFinance();

  const [products, setProducts] = useState<GalleryProduct[]>(() =>
    loadGalleryProducts()
  );
  const [categories] = useState<GalleryCategory[]>(() => loadGalleryCategories());
  const [batches, setBatches] = useState<PurchaseBatchRecord[]>(() =>
    loadPurchaseBatches()
  );
  const [priceHistory, setPriceHistory] = useState<SellingPriceHistoryEntry[]>(() =>
    loadSellingPriceHistory()
  );
  const [invoices, setInvoices] = useState<PurchaseInvoice[]>(() =>
    loadPurchaseInvoices()
  );
  const draftInvoiceCount = useMemo(
    () => invoices.filter((i) => i.status === 'Draft Review').length,
    [invoices]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [companyFilter, setCompanyFilter] = useState('ALL');
  const [invoiceFilter, setInvoiceFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [quickFilter, setQuickFilter] = useState<QuickProductFilter>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Bulk Pricing Toolbar
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkRetailAdjPct, setBulkRetailAdjPct] = useState('');
  const [bulkWholesaleAdjPct, setBulkWholesaleAdjPct] = useState('');
  const [bulkVisibility, setBulkVisibility] = useState<
    'unchanged' | 'publish' | 'hide'
  >('unchanged');
  const [bulkEffectiveDate, setBulkEffectiveDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [alertToastMsg, setAlertToastMsg] = useState<string | null>(null);

  // Price Fluctuation Alert System State
  const [costAlertConfig, setCostAlertConfig] = useState<CostAlertConfig>(() =>
    loadCostAlertConfig()
  );
  const [isAlertThresholdsOpen, setIsAlertThresholdsOpen] = useState(false);
  const [isAlertBannerCollapsed, setIsAlertBannerCollapsed] = useState(false);
  const [thresholdSearchQuery, setThresholdSearchQuery] = useState('');

  // Stock Threshold Visual Indicator & Purchase Request System State
  const [stockAlertConfig, setStockAlertConfig] = useState<StockAlertConfig>(() =>
    loadStockAlertConfig()
  );
  const [isStockThresholdsOpen, setIsStockThresholdsOpen] = useState(false);
  const [isLowStockBannerCollapsed, setIsLowStockBannerCollapsed] = useState(false);
  const [stockThresholdSearch, setStockThresholdSearch] = useState('');
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequestRecord[]>(
    () => loadPurchaseRequests()
  );
  const [purchaseRequestModal, setPurchaseRequestModal] = useState<{
    isOpen: boolean;
    tab: 'create' | 'history';
    items: PurchaseRequestItem[];
  }>({ isOpen: false, tab: 'create', items: [] });

  // Drawer Editor (Edit Pricing, Variants, Stock & Optional Images)
  const [editingProduct, setEditingProduct] = useState<GalleryProduct | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [editEffectiveDate, setEditEffectiveDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [editPriceNote, setEditPriceNote] = useState('');
  const [transferQty, setTransferQty] = useState<number>(1);
  const [transferDir, setTransferDir] = useState<'wh_to_sr' | 'sr_to_wh'>('wh_to_sr');
  const [isDrawerDraggingImages, setIsDrawerDraggingImages] = useState(false);
  const [quickWaShareItems, setQuickWaShareItems] = useState<ShareableProductItem[] | null>(
    null
  );

  const mapMasterProductsToShareItems = (
    list: GalleryProduct[]
  ): ShareableProductItem[] =>
    list.map((p) => {
      const { catName } = getCategoryNames(p);
      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        categoryLabel: catName,
        size: p.size,
        variety: p.variety,
        colors: p.availableColors,
        unit: p.unit || 'pcs',
        retailPrice: p.retailRate ?? p.price,
        wholesalePrice: p.wholesaleRate,
        gstPercent: p.gstPercent,
        taxInclusive: p.taxInclusive,
        images: p.images.map((img) => ({
          id: img.id,
          dataUrl: img.dataUrl,
          caption: img.caption || p.name,
        })),
      };
    });

  useEffect(() => {
    const sync = () => {
      setProducts(loadGalleryProducts());
      setBatches(loadPurchaseBatches());
      setPriceHistory(loadSellingPriceHistory());
      setInvoices(loadPurchaseInvoices());
    };
    window.addEventListener('gn-products-updated', sync);
    return () => window.removeEventListener('gn-products-updated', sync);
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const showAlertToast = (msg: string) => {
    setAlertToastMsg(msg);
    setTimeout(() => setAlertToastMsg(null), 6000);
  };

  const syncMaterialInventory = (updatedProducts: GalleryProduct[]) => {
    const inv = loadInventory();
    const nextInv = [...inv];
    updatedProducts.forEach((p) => {
      const total = (p.showroomStock || 0) + (p.warehouseStock || 0);
      const fallbackInvId = `INV-${p.id}`;
      const idx = nextInv.findIndex(
        (x) =>
          (p.commonProductId && x.id === p.commonProductId) ||
          x.id === fallbackInvId ||
          x.name.toLowerCase() === p.name.toLowerCase()
      );
      if (idx >= 0) {
        nextInv[idx] = {
          ...nextInv[idx],
          stockQty: total,
          unit: p.unit || nextInv[idx].unit,
        };
      }
    });
    saveInventory(nextInv);
  };

  const persistProducts = (next: GalleryProduct[]) => {
    setProducts(next);
    saveGalleryProducts(next);
    syncMaterialInventory(next);
  };

  const costAlertsByProductId = useMemo(() => {
    const map = new Map<string, ProductCostAlertEvaluation>();
    products.forEach((p) => {
      map.set(p.id, evaluateProductCostAlert(p, batches, costAlertConfig));
    });
    return map;
  }, [products, batches, costAlertConfig]);

  const triggeredCostAlerts = useMemo(
    () =>
      products
        .map((p) => ({
          product: p,
          eval: costAlertsByProductId.get(p.id)!,
        }))
        .filter((x) => x.eval?.isTriggered),
    [products, costAlertsByProductId]
  );

  const activeCostAlerts = useMemo(
    () => triggeredCostAlerts.filter((x) => x.eval.isActiveAlert),
    [triggeredCostAlerts]
  );

  const handleUpdateGlobalAlertConfig = (next: CostAlertConfig) => {
    setCostAlertConfig(next);
    saveCostAlertConfig(next);
  };

  const handleAcknowledgeCostAlert = (prod: GalleryProduct) => {
    const evaluation = costAlertsByProductId.get(prod.id);
    if (!evaluation) return;
    const now = new Date().toISOString();
    const next = products.map((p) =>
      p.id === prod.id
        ? {
            ...p,
            costAlertAcknowledgedCost: evaluation.currentCost,
            costAlertAcknowledgedAt: now,
          }
        : p
    );
    persistProducts(next);
    showToast(`Acknowledged cost alert for ${prod.name}.`);
  };

  const handleAcknowledgeAllCostAlerts = () => {
    if (activeCostAlerts.length === 0) return;
    const now = new Date().toISOString();
    const activeIds = new Set(activeCostAlerts.map((x) => x.product.id));
    const next = products.map((p) => {
      if (!activeIds.has(p.id)) return p;
      const evaluation = costAlertsByProductId.get(p.id);
      return {
        ...p,
        costAlertAcknowledgedCost: evaluation?.currentCost ?? p.lastLandedCost ?? 0,
        costAlertAcknowledgedAt: now,
      };
    });
    persistProducts(next);
    showToast(`Acknowledged ${activeCostAlerts.length} price fluctuation alert(s).`);
  };

  const handleQuickUpdateProductThreshold = (
    productId: string,
    patch: Partial<GalleryProduct>
  ) => {
    const now = new Date().toISOString();
    const next = products.map((p) => {
      if (p.id !== productId) return p;
      const updated = {
        ...p,
        ...patch,
        updatedAt: now,
      };
      if (
        patch.lastLandedCost !== undefined &&
        p.costAlertAcknowledgedCost !== undefined &&
        patch.lastLandedCost > p.costAlertAcknowledgedCost
      ) {
        updated.costAlertAcknowledgedCost = undefined;
        updated.costAlertAcknowledgedAt = undefined;
      }
      return updated;
    });
    persistProducts(next);
  };

  const stockAlertsByProductId = useMemo(() => {
    const map = new Map<string, ProductStockAlertEvaluation>();
    products.forEach((p) => {
      map.set(p.id, evaluateProductStockAlert(p, stockAlertConfig));
    });
    return map;
  }, [products, stockAlertConfig]);

  const lowStockProducts = useMemo(
    () =>
      products
        .map((p) => ({
          product: p,
          eval: stockAlertsByProductId.get(p.id)!,
        }))
        .filter((x) => x.eval?.isLowStock)
        .sort((a, b) => a.eval.totalStock - b.eval.totalStock),
    [products, stockAlertsByProductId]
  );

  const outOfStockCount = useMemo(
    () => lowStockProducts.filter((x) => x.eval.isOutOfStock).length,
    [lowStockProducts]
  );

  const handleUpdateStockAlertConfig = (next: StockAlertConfig) => {
    setStockAlertConfig(next);
    saveStockAlertConfig(next);
  };

  const buildPurchaseRequestItems = (
    targetProducts: GalleryProduct[]
  ): PurchaseRequestItem[] =>
    targetProducts.map((p) => {
      const ev =
        stockAlertsByProductId.get(p.id) ??
        evaluateProductStockAlert(p, stockAlertConfig);
      const unitCost =
        p.lastLandedCost ?? p.purchaseRate ?? p.supplierRate ?? 0;
      const qty = Math.max(1, ev.suggestedReorderQty);
      return {
        productId: p.id,
        sku: p.sku,
        productName: p.name,
        unit: p.unit || 'pcs',
        currentStock: ev.totalStock,
        minThreshold: ev.threshold,
        requestedQty: qty,
        estimatedUnitCost: unitCost,
        supplierName: p.lastSupplierName || '',
        lineTotal: qty * unitCost,
      };
    });

  const openPurchaseRequestForProducts = (
    targetProducts: GalleryProduct[],
    tab: 'create' | 'history' = 'create'
  ) => {
    setPurchaseRequestModal({
      isOpen: true,
      tab,
      items: buildPurchaseRequestItems(targetProducts),
    });
  };

  const handleSavePurchaseRequest = (record: PurchaseRequestRecord) => {
    const next = [record, ...purchaseRequests];
    setPurchaseRequests(next);
    savePurchaseRequests(next);
    showToast(
      `Purchase Request ${record.requestNumber} saved (${record.items.length} item${
        record.items.length === 1 ? '' : 's'
      }).`
    );
  };

  const handleUpdatePurchaseRequestStatus = (
    requestId: string,
    nextStatus: PurchaseRequestStatus
  ) => {
    const next = purchaseRequests.map((r) =>
      r.id === requestId ? { ...r, status: nextStatus } : r
    );
    setPurchaseRequests(next);
    savePurchaseRequests(next);
  };

  const handleDeletePurchaseRequest = (requestId: string) => {
    const next = purchaseRequests.filter((r) => r.id !== requestId);
    setPurchaseRequests(next);
    savePurchaseRequests(next);
  };

  const stats = useMemo(() => {
    const noImage = products.filter((p) => p.images.length === 0).length;
    const hidden = products.filter((p) => p.isHidden).length;
    const totalShowroom = products.reduce((s, p) => s + (p.showroomStock || 0), 0);
    const totalWarehouse = products.reduce((s, p) => s + (p.warehouseStock || 0), 0);
    const totalStockValue = products.reduce((s, p) => {
      const qty = (p.showroomStock || 0) + (p.warehouseStock || 0);
      const cost = p.lastLandedCost ?? p.purchaseRate ?? p.supplierRate ?? 0;
      return s + qty * cost;
    }, 0);
    return {
      total: products.length,
      noImage,
      hidden,
      costAlerts: triggeredCostAlerts.length,
      activeCostAlerts: activeCostAlerts.length,
      lowStockCount: lowStockProducts.length,
      outOfStockCount,
      totalUnits: totalShowroom + totalWarehouse,
      totalShowroom,
      totalWarehouse,
      totalStockValue,
    };
  }, [
    products,
    triggeredCostAlerts.length,
    activeCostAlerts.length,
    lowStockProducts.length,
    outOfStockCount,
  ]);

  // Map every product to its linked Companies (Suppliers), Invoices, and Batches
  const productLinksMap = useMemo(() => {
    const map = new Map<
      string,
      { companies: Set<string>; invoices: Set<string>; batches: Set<string> }
    >();

    const ensure = (id: string) => {
      let entry = map.get(id);
      if (!entry) {
        entry = {
          companies: new Set<string>(),
          invoices: new Set<string>(),
          batches: new Set<string>(),
        };
        map.set(id, entry);
      }
      return entry;
    };

    const skuToIds = new Map<string, string[]>();
    const nameToIds = new Map<string, string[]>();

    products.forEach((p) => {
      const entry = ensure(p.id);
      if (p.lastSupplierName?.trim()) entry.companies.add(p.lastSupplierName.trim());
      p.supplierMappings?.forEach((m) => {
        if (m.supplierName?.trim()) entry.companies.add(m.supplierName.trim());
      });
      p.sourceBrochures?.forEach((sb) => {
        if (sb.supplierName?.trim()) entry.companies.add(sb.supplierName.trim());
      });
      p.images?.forEach((im) => {
        if (im.companyName?.trim()) entry.companies.add(im.companyName.trim());
      });

      const normSku = (p.sku || '').trim().toLowerCase();
      if (normSku) {
        skuToIds.set(normSku, [...(skuToIds.get(normSku) || []), p.id]);
      }
      const normName = (p.name || '').trim().toLowerCase();
      if (normName) {
        nameToIds.set(normName, [...(nameToIds.get(normName) || []), p.id]);
      }
    });

    priceHistory.forEach((h) => {
      if (h.invoiceNumber?.trim() && h.productId) {
        ensure(h.productId).invoices.add(h.invoiceNumber.trim());
      }
    });

    batches.forEach((b) => {
      const matchedIds = new Set<string>();
      if (b.productId) matchedIds.add(b.productId);
      const normCode = (b.productCode || '').trim().toLowerCase();
      if (normCode) {
        skuToIds.get(normCode)?.forEach((id) => matchedIds.add(id));
      }
      matchedIds.forEach((pid) => {
        const entry = ensure(pid);
        if (b.supplierName?.trim()) entry.companies.add(b.supplierName.trim());
        if (b.invoiceNumber?.trim()) entry.invoices.add(b.invoiceNumber.trim());
        if (b.batchNumber?.trim()) entry.batches.add(b.batchNumber.trim());
      });
    });

    invoices.forEach((inv) => {
      inv.items.forEach((it) => {
        const matchedIds = new Set<string>();
        if (it.matchedProductId) matchedIds.add(it.matchedProductId);
        const normCode = (it.productCode || '').trim().toLowerCase();
        if (normCode) {
          skuToIds.get(normCode)?.forEach((id) => matchedIds.add(id));
        }
        const normName = (it.productName || '').trim().toLowerCase();
        if (normName && matchedIds.size === 0) {
          nameToIds.get(normName)?.forEach((id) => matchedIds.add(id));
        }
        matchedIds.forEach((pid) => {
          const entry = ensure(pid);
          if (inv.supplierName?.trim()) entry.companies.add(inv.supplierName.trim());
          if (inv.invoiceNumber?.trim()) entry.invoices.add(inv.invoiceNumber.trim());
          if (it.batchNumber?.trim()) entry.batches.add(it.batchNumber.trim());
        });
      });
    });

    return map;
  }, [products, batches, invoices, priceHistory]);

  const companyOptions = useMemo(() => {
    const byKey = new Map<string, string>();
    const addCompany = (name?: string) => {
      const trimmed = (name || '').trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (!byKey.has(key)) byKey.set(key, trimmed);
    };
    productLinksMap.forEach((links) => {
      links.companies.forEach((c) => addCompany(c));
    });
    invoices.forEach((inv) => addCompany(inv.supplierName));
    batches.forEach((b) => addCompany(b.supplierName));
    return Array.from(byKey.values()).sort((a, b) => a.localeCompare(b));
  }, [productLinksMap, invoices, batches]);

  const invoiceOptions = useMemo(() => {
    const byInv = new Map<
      string,
      { invoiceNumber: string; supplierName: string; invoiceDate: string; status: string }
    >();
    invoices.forEach((inv) => {
      const num = (inv.invoiceNumber || '').trim();
      if (!num) return;
      byInv.set(num, {
        invoiceNumber: num,
        supplierName: inv.supplierName || '',
        invoiceDate: inv.invoiceDate || '',
        status: inv.status,
      });
    });
    batches.forEach((b) => {
      const num = (b.invoiceNumber || '').trim();
      if (!num || byInv.has(num)) return;
      byInv.set(num, {
        invoiceNumber: num,
        supplierName: b.supplierName || '',
        invoiceDate: b.purchaseDate || '',
        status: 'Confirmed',
      });
    });

    const list = Array.from(byInv.values());
    const filtered =
      companyFilter === 'ALL'
        ? list
        : list.filter(
            (x) => x.supplierName.trim().toLowerCase() === companyFilter.toLowerCase()
          );
    return filtered.sort((a, b) =>
      (b.invoiceDate || b.invoiceNumber).localeCompare(a.invoiceDate || a.invoiceNumber)
    );
  }, [invoices, batches, companyFilter]);

  const batchOptions = useMemo(() => {
    const byBatch = new Map<
      string,
      { batchNumber: string; supplierName: string; invoiceNumber: string; date: string }
    >();

    batches.forEach((b) => {
      const bn = (b.batchNumber || '').trim();
      if (!bn) return;
      if (
        companyFilter !== 'ALL' &&
        (b.supplierName || '').trim().toLowerCase() !== companyFilter.toLowerCase()
      ) {
        return;
      }
      if (invoiceFilter !== 'ALL' && (b.invoiceNumber || '').trim() !== invoiceFilter) {
        return;
      }
      if (!byBatch.has(bn)) {
        byBatch.set(bn, {
          batchNumber: bn,
          supplierName: b.supplierName || '',
          invoiceNumber: b.invoiceNumber || '',
          date: b.purchaseDate || '',
        });
      }
    });

    invoices.forEach((inv) => {
      if (
        companyFilter !== 'ALL' &&
        (inv.supplierName || '').trim().toLowerCase() !== companyFilter.toLowerCase()
      ) {
        return;
      }
      if (invoiceFilter !== 'ALL' && (inv.invoiceNumber || '').trim() !== invoiceFilter) {
        return;
      }
      inv.items.forEach((it) => {
        const bn = (it.batchNumber || '').trim();
        if (!bn || byBatch.has(bn)) return;
        byBatch.set(bn, {
          batchNumber: bn,
          supplierName: inv.supplierName || '',
          invoiceNumber: inv.invoiceNumber || '',
          date: inv.invoiceDate || '',
        });
      });
    });

    return Array.from(byBatch.values()).sort((a, b) =>
      (b.date || b.batchNumber).localeCompare(a.date || a.batchNumber)
    );
  }, [batches, invoices, companyFilter, invoiceFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'ALL' ||
    companyFilter !== 'ALL' ||
    invoiceFilter !== 'ALL' ||
    batchFilter !== 'ALL' ||
    quickFilter !== 'all';

  const clearAllFilters = () => {
    setSearchQuery('');
    setCategoryFilter('ALL');
    setCompanyFilter('ALL');
    setInvoiceFilter('ALL');
    setBatchFilter('ALL');
    setQuickFilter('all');
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.categoryId !== categoryFilter) return false;

      const links = productLinksMap.get(p.id);
      if (companyFilter !== 'ALL') {
        const matchesCompany =
          links &&
          Array.from(links.companies).some(
            (c) => c.toLowerCase() === companyFilter.toLowerCase()
          );
        if (!matchesCompany) return false;
      }
      if (invoiceFilter !== 'ALL') {
        const matchesInvoice = links && links.invoices.has(invoiceFilter);
        if (!matchesInvoice) return false;
      }
      if (batchFilter !== 'ALL') {
        const matchesBatch = links && links.batches.has(batchFilter);
        if (!matchesBatch) return false;
      }

      if (quickFilter === 'no_image' && p.images.length > 0) return false;
      if (quickFilter === 'hidden' && !p.isHidden) return false;
      if (quickFilter === 'low_stock' && !stockAlertsByProductId.get(p.id)?.isLowStock) {
        return false;
      }
      if (quickFilter === 'cost_alert' && !costAlertsByProductId.get(p.id)?.isTriggered) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.size.toLowerCase().includes(q) ||
        p.variety.toLowerCase().includes(q) ||
        p.availableColors.some((c) => c.toLowerCase().includes(q)) ||
        (p.lastSupplierName || '').toLowerCase().includes(q) ||
        (links
          ? Array.from(links.companies).some((c) => c.toLowerCase().includes(q)) ||
            Array.from(links.invoices).some((i) => i.toLowerCase().includes(q)) ||
            Array.from(links.batches).some((b) => b.toLowerCase().includes(q))
          : false)
      );
    });
  }, [
    products,
    productLinksMap,
    costAlertsByProductId,
    stockAlertsByProductId,
    categoryFilter,
    companyFilter,
    invoiceFilter,
    batchFilter,
    quickFilter,
    searchQuery,
  ]);

  const getCategoryNames = (prod: GalleryProduct) => {
    const cat = categories.find((c) => c.id === prod.categoryId);
    const sub = cat?.subcategories.find((s) => s.id === prod.subcategoryId);
    return { catName: cat?.name || 'Uncategorized', subName: sub?.name || '' };
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleGalleryVisibility = (prod: GalleryProduct) => {
    const nextHidden = !prod.isHidden;
    const next = products.map((p) =>
      p.id === prod.id
        ? {
            ...p,
            isHidden: nextHidden,
            approvalStatus: nextHidden ? ('Draft' as const) : ('Published' as const),
            updatedAt: new Date().toISOString(),
          }
        : p
    );
    persistProducts(next);
    showToast(
      nextHidden
        ? `${prod.name} hidden from customer Gallery.`
        : `${prod.name} published to customer Gallery.`
    );
  };

  const handleApplyBulkUpdate = () => {
    if (selectedIds.length === 0) return;
    const rAdj = parseFloat(bulkRetailAdjPct);
    const wAdj = parseFloat(bulkWholesaleAdjPct);
    const hasRetailAdj = !Number.isNaN(rAdj) && bulkRetailAdjPct.trim() !== '';
    const hasWholesaleAdj = !Number.isNaN(wAdj) && bulkWholesaleAdjPct.trim() !== '';
    const now = new Date().toISOString();
    const newHistEntries: SellingPriceHistoryEntry[] = [];

    const next = products.map((p) => {
      if (!selectedIds.includes(p.id)) return p;
      const curRetail = p.retailRate ?? p.price ?? 0;
      const curWholesale = p.wholesaleRate ?? 0;
      const nextRetail = hasRetailAdj
        ? Math.max(0, Math.round(curRetail * (1 + rAdj / 100)))
        : curRetail;
      const nextWholesale = hasWholesaleAdj
        ? Math.max(0, Math.round(curWholesale * (1 + wAdj / 100)))
        : curWholesale;

      if (nextRetail !== curRetail || nextWholesale !== curWholesale) {
        newHistEntries.push({
          id: `SPH-BLK-${Date.now()}-${p.id}`,
          productId: p.id,
          variantLabel: `${p.size || 'Standard'}`,
          effectiveDate: bulkEffectiveDate,
          retailPrice: nextRetail,
          wholesalePrice: nextWholesale,
          taxInclusive: p.taxInclusive ?? true,
          gstPercent: p.gstPercent ?? 5,
          source: 'bulk_pricing',
          notes: `Bulk price update (${hasRetailAdj ? `R ${rAdj > 0 ? '+' : ''}${rAdj}%` : ''} ${hasWholesaleAdj ? `W ${wAdj > 0 ? '+' : ''}${wAdj}%` : ''})`.trim(),
          updatedAt: now,
        });
      }

      const nextHidden =
        bulkVisibility === 'unchanged'
          ? p.isHidden
          : bulkVisibility === 'hide';

      return {
        ...p,
        price: nextRetail,
        retailRate: nextRetail,
        wholesaleRate: nextWholesale,
        isHidden: nextHidden,
        approvalStatus:
          bulkVisibility === 'publish'
            ? ('Published' as const)
            : bulkVisibility === 'hide'
            ? ('Draft' as const)
            : p.approvalStatus,
        updatedAt: now,
      };
    });

    persistProducts(next);
    if (newHistEntries.length > 0) {
      const nextHist = [...newHistEntries, ...priceHistory];
      setPriceHistory(nextHist);
      saveSellingPriceHistory(nextHist);
    }
    showToast(`Updated ${selectedIds.length} product(s) successfully.`);
    setBulkRetailAdjPct('');
    setBulkWholesaleAdjPct('');
    setBulkVisibility('unchanged');
  };

  const openCreateBlankProduct = () => {
    const defaultCat = categories[0];
    const now = new Date().toISOString();
    setIsCreatingNew(true);
    setEditingProduct({
      id: `GP-NEW-${Date.now()}`,
      name: '',
      sku: '',
      categoryId: defaultCat?.id || '',
      subcategoryId: defaultCat?.subcategories[0]?.id || '',
      variety: '',
      size: '',
      availableColors: [],
      description: '',
      price: 0,
      supplierRate: 0,
      purchaseRate: 0,
      retailRate: 0,
      wholesaleRate: 0,
      gstPercent: 5,
      taxInclusive: true,
      variants: [],
      supplierMappings: [],
      approvalStatus: 'Draft',
      isHidden: true,
      availability: 'In Stock',
      tags: [],
      images: [],
      manualBrochureIds: [],
      showroomStock: 0,
      warehouseStock: 0,
      minStockThreshold: 4,
      unit: 'pcs',
      createdAt: now,
      updatedAt: now,
    });
    setEditEffectiveDate(new Date().toISOString().slice(0, 10));
    setEditPriceNote('New master product created (image optional)');
  };

  const openEditDrawer = (prod: GalleryProduct) => {
    setIsCreatingNew(false);
    setEditingProduct(JSON.parse(JSON.stringify(prod)));
    setEditEffectiveDate(new Date().toISOString().slice(0, 10));
    setEditPriceNote('');
  };

  const handleSaveDrawerProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name.trim()) return;
    const now = new Date().toISOString();

    if (isCreatingNew) {
      const maxNum = products.reduce((max, p) => {
        const m = p.id.match(/GP-(\d+)/);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 0);
      const nextId = `GP-${String(maxNum + 1).padStart(3, '0')}`;
      const newProd: GalleryProduct = {
        ...editingProduct,
        id: nextId,
        sku: editingProduct.sku.trim() || `GN-${String(maxNum + 1).padStart(3, '0')}`,
        price: editingProduct.retailRate,
        updatedAt: now,
      };
      persistProducts([newProd, ...products]);
      if ((newProd.retailRate || 0) > 0 || (newProd.wholesaleRate || 0) > 0) {
        const nextHist: SellingPriceHistoryEntry[] = [
          {
            id: `SPH-${Date.now()}`,
            productId: newProd.id,
            variantLabel: newProd.size || 'Standard',
            effectiveDate: editEffectiveDate,
            retailPrice: newProd.retailRate || 0,
            wholesalePrice: newProd.wholesaleRate || 0,
            taxInclusive: newProd.taxInclusive ?? true,
            gstPercent: newProd.gstPercent ?? 5,
            source: 'manual_edit',
            notes: editPriceNote || 'Initial product pricing',
            updatedAt: now,
          },
          ...priceHistory,
        ];
        setPriceHistory(nextHist);
        saveSellingPriceHistory(nextHist);
      }
      setEditingProduct(null);
      showToast(`Created ${newProd.name} (${newProd.sku}).`);
      return;
    }

    const original = products.find((p) => p.id === editingProduct.id);
    const retailChanged =
      (original?.retailRate ?? original?.price ?? 0) !== (editingProduct.retailRate ?? 0);
    const wholesaleChanged =
      (original?.wholesaleRate ?? 0) !== (editingProduct.wholesaleRate ?? 0);

    const nextCost =
      editingProduct.lastLandedCost ??
      editingProduct.purchaseRate ??
      editingProduct.supplierRate ??
      0;
    const ackCleared =
      editingProduct.costAlertAcknowledgedCost !== undefined &&
      nextCost > editingProduct.costAlertAcknowledgedCost;

    const savedProd: GalleryProduct = {
      ...editingProduct,
      price: editingProduct.retailRate,
      costAlertAcknowledgedCost: ackCleared
        ? undefined
        : editingProduct.costAlertAcknowledgedCost,
      costAlertAcknowledgedAt: ackCleared
        ? undefined
        : editingProduct.costAlertAcknowledgedAt,
      updatedAt: now,
    };

    persistProducts(products.map((p) => (p.id === savedProd.id ? savedProd : p)));

    if (retailChanged || wholesaleChanged) {
      const nextHist: SellingPriceHistoryEntry[] = [
        {
          id: `SPH-${Date.now()}`,
          productId: savedProd.id,
          variantLabel: savedProd.size || 'Standard',
          effectiveDate: editEffectiveDate,
          retailPrice: savedProd.retailRate || 0,
          wholesalePrice: savedProd.wholesaleRate || 0,
          taxInclusive: savedProd.taxInclusive ?? true,
          gstPercent: savedProd.gstPercent ?? 5,
          source: 'manual_edit',
          notes: editPriceNote || 'Manual selling price revision',
          updatedAt: now,
        },
        ...priceHistory,
      ];
      setPriceHistory(nextHist);
      saveSellingPriceHistory(nextHist);
    }

    const postSaveEval = evaluateProductCostAlert(savedProd, batches, costAlertConfig);
    setEditingProduct(null);
    showToast(`Saved updates for ${savedProd.name}.`);
    if (postSaveEval.isActiveAlert) {
      showAlertToast(
        `${savedProd.name}: ${postSaveEval.reasonText}. Review selling prices or threshold.`
      );
    }
  };

  const handleStockTransferInDrawer = () => {
    if (!editingProduct) return;
    const qty = Math.max(1, transferQty);
    const sr = editingProduct.showroomStock || 0;
    const wh = editingProduct.warehouseStock || 0;
    if (transferDir === 'wh_to_sr') {
      const move = Math.min(qty, wh);
      setEditingProduct({
        ...editingProduct,
        warehouseStock: wh - move,
        showroomStock: sr + move,
      });
    } else {
      const move = Math.min(qty, sr);
      setEditingProduct({
        ...editingProduct,
        showroomStock: sr - move,
        warehouseStock: wh + move,
      });
    }
  };

  const handleAddVariantRow = () => {
    if (!editingProduct) return;
    const nextVar: ProductVariantRate = {
      id: `var-${Date.now()}`,
      size: editingProduct.size || 'Standard',
      color: editingProduct.availableColors[0] || 'Standard',
      supplierRate: editingProduct.lastPurchaseRate || editingProduct.supplierRate || 0,
      purchaseRate: editingProduct.lastLandedCost || editingProduct.purchaseRate || 0,
      retailRate: editingProduct.retailRate || 0,
      wholesaleRate: editingProduct.wholesaleRate || 0,
      gstPercent: editingProduct.gstPercent ?? 5,
      taxInclusive: editingProduct.taxInclusive ?? true,
    };
    setEditingProduct({
      ...editingProduct,
      variants: [...(editingProduct.variants || []), nextVar],
    });
  };

  const handleDrawerImageUpload = async (files: FileList | null) => {
    if (!files || !editingProduct) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const uploaded = await Promise.all(
      imageFiles.map(async (f, idx) => ({
        id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        dataUrl: await readImageCompressed(f),
        caption: f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
        isCover: editingProduct.images.length === 0 && idx === 0,
      }))
    );
    setEditingProduct((prev) =>
      prev
        ? {
            ...prev,
            images: [...prev.images, ...uploaded],
          }
        : null
    );
  };

  const handleDirectRowImageUpload = async (
    prod: GalleryProduct,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const uploaded = await Promise.all(
      imageFiles.map(async (f, idx) => ({
        id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        dataUrl: await readImageCompressed(f),
        caption: f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
        isCover: prod.images.length === 0 && idx === 0,
      }))
    );

    const now = new Date().toISOString();
    const next = products.map((p) =>
      p.id === prod.id
        ? {
            ...p,
            images: [...p.images, ...uploaded],
            updatedAt: now,
          }
        : p
    );
    persistProducts(next);
    showToast(`Uploaded ${uploaded.length} photo(s) directly to ${prod.name}.`);
  };

  const goToPriceHistory = (prod: GalleryProduct) => {
    setGlobalSearchQuery(prod.id);
    setActiveTab('price-history');
  };

  return (
    <div className="max-w-[1440px] mx-auto pb-12">
      <ProductOperationsHeader
        currentScreen="product-master"
        title="Product Master & Stock Control"
        subtitle="Manage retail and wholesale pricing, tax modes, multi-variant sizes/colors, showroom vs. warehouse stock, and customer gallery visibility — even for products without images."
        draftInvoiceCount={draftInvoiceCount}
        totalProductsCount={products.length}
        totalBatchesCount={batches.length}
        needsPhotoCount={stats.noImage}
        rightActions={
          <>
            <button
              type="button"
              onClick={() => setIsStockThresholdsOpen(true)}
              className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                stats.lowStockCount > 0
                  ? 'bg-[#fffbeb] hover:bg-[#fef3c7] border-[#fcd34d] text-[#92400e]'
                  : 'bg-[#faf7f2] hover:bg-[#f2ece2] border-[#ebe4d8] text-[#1e1e24]'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>
                {stats.lowStockCount > 0
                  ? `Low Stock (${stats.lowStockCount})`
                  : 'Stock Thresholds'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                openPurchaseRequestForProducts(
                  lowStockProducts.map((x) => x.product),
                  purchaseRequests.length > 0 ? 'history' : 'create'
                )
              }
              className="px-3.5 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-xs font-bold text-[#1e1e24] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>
                Purchase Requests
                {purchaseRequests.length > 0 ? ` (${purchaseRequests.length})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsAlertThresholdsOpen(true)}
              className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                stats.activeCostAlerts > 0
                  ? 'bg-[#fef2f2] hover:bg-[#fee2e2] border-[#fca5a5] text-[#b91c1c]'
                  : 'bg-[#faf7f2] hover:bg-[#f2ece2] border-[#ebe4d8] text-[#1e1e24]'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>
                {stats.activeCostAlerts > 0
                  ? `Cost Alerts (${stats.activeCostAlerts})`
                  : 'Cost Thresholds'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('purchase-invoices')}
              className="px-3.5 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-xs font-bold text-[#1e1e24] whitespace-nowrap shrink-0"
            >
              Upload Invoice
            </button>
            <button
              type="button"
              onClick={openCreateBlankProduct}
              className="px-4 py-2 rounded-full bg-[#111115] hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Product (Image Optional)</span>
            </button>
          </>
        }
      />

      {toastMsg && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {alertToastMsg && (
        <div className="mb-4 p-3 rounded-xl bg-[#fef2f2] border border-[#fca5a5] text-xs font-bold text-[#991b1b] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#dc2626] shrink-0" />
            <span>{alertToastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setAlertToastMsg(null)}
            className="text-[#991b1b] hover:text-[#7f1d1d]"
            aria-label="Dismiss alert toast"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip inside Screenshot White Wrapper */}
      <div className={`${KPI_STRIP_WRAPPER} mb-5`}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div
            onClick={() => setQuickFilter('all')}
            className={`cursor-pointer ${PASTEL_KPI_THEMES.cream.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.cream.iconCircle}`}>
                <Package className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title}`}>Master Products</div>
              <div className={`text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                {stats.total}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.cream.sub}`}>
                Single SKU truth across invoices &amp; gallery
              </div>
            </div>
          </div>

          <div
            onClick={() => setQuickFilter('no_image')}
            className={`cursor-pointer ${PASTEL_KPI_THEMES.peach.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.peach.iconCircle}`}>
                <Images className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.peach.title}`}>No Image Yet</div>
              <div className={`text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.peach.value}`}>
                {stats.noImage}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.peach.sub}`}>
                Active in stock &amp; billing · Add photos later
              </div>
            </div>
          </div>

          <div
            onClick={() => setQuickFilter('hidden')}
            className={`cursor-pointer ${PASTEL_KPI_THEMES.sky.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.sky.iconCircle}`}>
                <EyeOff className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.sky.title}`}>Hidden from Gallery</div>
              <div className={`text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.sky.value}`}>
                {stats.hidden}
              </div>
              <div className={`text-[11px] mt-0.5 ${PASTEL_KPI_THEMES.sky.sub}`}>
                Held internally until ready for customers
              </div>
            </div>
          </div>

          <div className={`${PASTEL_KPI_THEMES.mint.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${PASTEL_KPI_THEMES.mint.iconCircle}`}>
                <Layers className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.mint.title}`}>Showroom + Warehouse</div>
              <div className={`text-2xl font-black tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.mint.value}`}>
                {stats.totalUnits} units
              </div>
              <div className={`text-[11px] tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.mint.sub}`}>
                {stats.totalShowroom} showroom · {stats.totalWarehouse} warehouse · Val{' '}
                {formatRupee(stats.totalStockValue)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Low Stock Threshold Alert Banner & Quick Purchase Request Trigger */}
      {lowStockProducts.length > 0 && (
        <div className="mb-5 rounded-[22px] bg-[#fffbeb] border border-[#fcd34d] overflow-hidden">
          <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#fde68a]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-full bg-[#fef3c7] border border-[#fcd34d] text-[#b45309] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#78350f]">
                  Low Stock Threshold Alert
                </div>
                <div className="text-[11px] text-[#92400e] tabular-nums">
                  {lowStockProducts.length} product{lowStockProducts.length === 1 ? '' : 's'} below stock threshold
                  {stats.outOfStockCount > 0 ? ` (${stats.outOfStockCount} out of stock)` : ''} · Default min {stockAlertConfig.defaultMinThreshold} units
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setQuickFilter((prev) =>
                    prev === 'low_stock' ? 'all' : 'low_stock'
                  )
                }
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 transition-colors ${
                  quickFilter === 'low_stock'
                    ? 'bg-[#b45309] border-[#b45309] text-white'
                    : 'bg-white hover:bg-[#fef3c7] border-[#fcd34d] text-[#92400e]'
                }`}
              >
                {quickFilter === 'low_stock' ? 'Showing Low Stock' : 'Filter Low Stock'}
              </button>
              <button
                type="button"
                onClick={() => setIsStockThresholdsOpen(true)}
                className="px-3 py-1.5 rounded-full bg-white hover:bg-[#fef3c7] border border-[#fcd34d] text-[#78350f] text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                Set Thresholds
              </button>
              <button
                type="button"
                onClick={() =>
                  openPurchaseRequestForProducts(
                    lowStockProducts.map((x) => x.product),
                    'create'
                  )
                }
                className="px-3.5 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Generate Purchase Request ({lowStockProducts.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setIsLowStockBannerCollapsed((v) => !v)}
                className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold text-[#92400e] hover:bg-[#fef3c7] whitespace-nowrap shrink-0 transition-colors"
              >
                {isLowStockBannerCollapsed ? 'Expand' : 'Collapse'}
              </button>
            </div>
          </div>

          {!isLowStockBannerCollapsed && (
            <div className="divide-y divide-[#fde68a] bg-white/80">
              {lowStockProducts.map(({ product: p, eval: stEv }) => (
                <div
                  key={p.id}
                  className="px-4 sm:px-5 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-[#1e1e24]">{p.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                          stEv.isOutOfStock
                            ? 'bg-[#fee2e2] text-[#991b1b]'
                            : 'bg-[#fef3c7] text-[#92400e]'
                        }`}
                      >
                        {stEv.isOutOfStock ? 'Out of Stock' : 'Below Threshold'}
                      </span>
                      <span className="text-[11px] text-[#78716c] tabular-nums">
                        {p.sku}
                        {p.lastSupplierName ? ` · ${p.lastSupplierName}` : ''}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#92400e] font-semibold tabular-nums">
                      Current: {stEv.totalStock} {p.unit || 'pcs'} (SR {stEv.showroomStock} / WH {stEv.warehouseStock}) · Threshold: {stEv.threshold} · Short by {stEv.deficit} {p.unit || 'pcs'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditDrawer(p)}
                      className="px-2.5 py-1 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#4b4640] text-[11px] font-bold whitespace-nowrap"
                    >
                      Edit Threshold
                    </button>
                    <button
                      type="button"
                      onClick={() => openPurchaseRequestForProducts([p], 'create')}
                      className="px-3 py-1 rounded-full bg-[#b45309] hover:bg-[#92400e] text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                    >
                      <ShoppingCart className="w-3 h-3" />
                      <span>Request Purchase ({stEv.suggestedReorderQty} {p.unit || 'pcs'})</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Material Cost Fluctuation Alert Notification Panel */}
      {activeCostAlerts.length > 0 && (
        <div className="mb-5 rounded-[22px] bg-[#fff8f7] border border-[#f2c6c2] overflow-hidden">
          <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#f7dedb]">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#dc2626] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#7f1d1d]">
                  Material Cost Fluctuation Alert
                </div>
                <div className="text-[11px] text-[#991b1b] tabular-nums">
                  {activeCostAlerts.length} product{activeCostAlerts.length === 1 ? '' : 's'} exceeded cost threshold · Global spike limit {costAlertConfig.defaultPctThreshold}%
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setQuickFilter((prev) =>
                    prev === 'cost_alert' ? 'all' : 'cost_alert'
                  )
                }
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 transition-colors ${
                  quickFilter === 'cost_alert'
                    ? 'bg-[#b91c1c] border-[#b91c1c] text-white'
                    : 'bg-white hover:bg-[#fef2f2] border-[#f2c6c2] text-[#991b1b]'
                }`}
              >
                {quickFilter === 'cost_alert' ? 'Showing Flagged' : 'Filter Flagged'}
              </button>
              <button
                type="button"
                onClick={() => setIsAlertThresholdsOpen(true)}
                className="px-3 py-1.5 rounded-full bg-white hover:bg-[#fef2f2] border border-[#f2c6c2] text-[#7f1d1d] text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                Configure Thresholds
              </button>
              <button
                type="button"
                onClick={handleAcknowledgeAllCostAlerts}
                className="px-3 py-1.5 rounded-full bg-white hover:bg-[#fef2f2] border border-[#f2c6c2] text-[#57534e] text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                Acknowledge All
              </button>
              <button
                type="button"
                onClick={() => setIsAlertBannerCollapsed((v) => !v)}
                className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold text-[#7f1d1d] hover:bg-[#fee2e2]/60 whitespace-nowrap shrink-0 transition-colors"
              >
                {isAlertBannerCollapsed ? 'Expand' : 'Collapse'}
              </button>
            </div>
          </div>

          {!isAlertBannerCollapsed && (
            <div className="divide-y divide-[#f7dedb] bg-white/75">
              {activeCostAlerts.map(({ product: p, eval: ev }) => {
                const retail = p.retailRate ?? p.price ?? 0;
                const margin = computeSellingMargin(
                  ev.currentCost,
                  retail,
                  p.gstPercent ?? 0,
                  p.taxInclusive ?? true
                );
                return (
                  <div
                    key={p.id}
                    className="px-4 sm:px-5 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-extrabold text-[#1e1e24]">{p.name}</span>
                        <span className="text-[11px] text-[#78716c] tabular-nums">
                          {p.sku}
                          {p.lastSupplierName ? ` · ${p.lastSupplierName}` : ''}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#b91c1c] font-semibold tabular-nums">
                        {ev.reasonText}
                        <span className="text-[#57534e] font-normal">
                          {' '}
                          · Retail margin {margin.marginOnSellingPct}%
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 tabular-nums">
                      <div className="text-right pr-2">
                        <span className="text-[11px] text-[#78716c] line-through mr-1.5">
                          {ev.baselineCost > 0 ? formatRupee(ev.baselineCost) : ''}
                        </span>
                        <span className="text-xs font-extrabold text-[#b91c1c]">
                          {formatRupee(ev.currentCost)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditDrawer(p)}
                        className="px-3 py-1 rounded-full bg-[#111115] hover:bg-black text-white text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors"
                      >
                        Adjust Price &amp; Limit
                      </button>
                      <button
                        type="button"
                        onClick={() => goToPriceHistory(p)}
                        className="px-2.5 py-1 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#1e1e24] text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors"
                      >
                        History
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAcknowledgeCostAlert(p)}
                        className="px-2.5 py-1 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#57534e] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                        title="Dismiss alert until material cost increases further"
                      >
                        <Check className="w-3 h-3" />
                        <span>Acknowledge</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Filter & Bulk Pricing Bar (Colorful Screenshot Design) */}
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xs overflow-hidden mb-5">
        {/* Zone 1: Crisp White Top Controls Strip */}
        <div className="bg-white px-4 sm:px-5 py-3.5 border-b border-[#f1ebe0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#0369a1] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search product, SKU, size, variety, supplier..."
                className="w-full pl-9 pr-3 py-2 rounded-full border border-[#e5dccb] bg-[#faf7f2] focus:bg-white focus:border-[#1e1e24] text-xs font-medium text-[#1e1e24] outline-none transition-colors"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={`px-3.5 py-2 rounded-full border text-xs font-bold outline-none transition-colors ${
                categoryFilter !== 'ALL'
                  ? 'border-[#ebd197] bg-[#f9e9c2] text-[#714f12]'
                  : 'border-[#efe0b9] bg-[#fdf2db]/80 text-[#78571e] hover:bg-[#fdf2db]'
              }`}
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#faf7f2] border border-[#ebe4d8] rounded-full">
              {(
                [
                  {
                    id: 'all',
                    label: 'All',
                    activeCls: 'bg-[#221c16] text-white shadow-2xs',
                    idleCls: 'text-[#57534e] hover:text-[#1e1e24]',
                  },
                  {
                    id: 'no_image',
                    label: `No Image (${stats.noImage})`,
                    activeCls: 'bg-[#f9e9c2] text-[#714f12] border border-[#ebd197] shadow-2xs',
                    idleCls: 'text-[#78571e] hover:bg-[#fdf2db]/70',
                  },
                  {
                    id: 'hidden',
                    label: `Hidden (${stats.hidden})`,
                    activeCls: 'bg-[#efe4fa] text-[#5e2a84] border border-[#dcc7f2] shadow-2xs',
                    idleCls: 'text-[#5e2a84] hover:bg-[#efe4fa]/60',
                  },
                  {
                    id: 'low_stock',
                    label: `Low Stock (${stats.lowStockCount})`,
                    activeCls: 'bg-[#fde7e3] text-[#b43c2a] border border-[#f6c9c1] shadow-2xs',
                    idleCls: 'text-[#b43c2a] hover:bg-[#fde7e3]/60',
                  },
                  {
                    id: 'cost_alert',
                    label: `Cost Alerts (${stats.costAlerts})`,
                    activeCls: 'bg-[#fee2e2] text-[#991b1b] border border-[#fca5a5] shadow-2xs',
                    idleCls: 'text-[#b91c1c] hover:bg-[#fee2e2]/60',
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQuickFilter(tab.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all whitespace-nowrap shrink-0 ${
                    quickFilter === tab.id ? tab.activeCls : tab.idleCls
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span
              className={`px-3 py-1 rounded-full border text-[11px] font-bold tabular-nums whitespace-nowrap ${
                selectedIds.length > 0
                  ? 'bg-[#dcfce7] border-[#b5f0c9] text-[#15803d]'
                  : 'bg-[#faf7f2] border-[#e8dfd1] text-[#6b5d4d]'
              }`}
            >
              {selectedIds.length} selected
            </span>
            {selectedIds.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const chosen = products.filter((p) => selectedIds.includes(p.id));
                    if (chosen.length > 0) {
                      openPurchaseRequestForProducts(chosen, 'create');
                    }
                  }}
                  className="px-3.5 py-2 rounded-full bg-[#fef3c7] hover:bg-[#fde68a] border border-[#fcd34d] text-[#92400e] font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-2xs transition-colors"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Purchase Request ({selectedIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const chosen = products.filter((p) => selectedIds.includes(p.id));
                    if (chosen.length > 0) {
                      setQuickWaShareItems(mapMasterProductsToShareItems(chosen));
                    }
                  }}
                  className="px-3.5 py-2 rounded-full bg-[#dcfce7] hover:bg-[#c5f7d6] border border-[#9ce3b4] text-[#15803d] font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-2xs transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Share ({selectedIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsBulkOpen((v) => !v)}
                  className={`px-3.5 py-2 rounded-full border font-extrabold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    isBulkOpen
                      ? 'bg-[#111115] text-white border-[#111115]'
                      : 'bg-[#fbf3e1] hover:bg-[#f9edd3] text-[#5e481b] border-[#f0e0be]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Bulk Pricing &amp; Visibility</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Thin Screenshot Pastel Gradient Divider */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#5fd3b3] via-[#9dc4fa] to-[#df9fe6]" />

        {/* Zone 2: Minimal Neutral Filter Bar & Contextual Bulk Drawer */}
        <div className="bg-[#fdfbf8] px-4 sm:px-5 py-3.5 space-y-3">
          {/* Company, Invoice & Batch Minimal Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            {/* Company Filter */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <label
                  htmlFor="pm-company-filter"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6b655e]"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#8a7d6d]" />
                  <span>Company</span>
                  <span className="text-[10px] font-medium text-[#9a8f80] tabular-nums">
                    ({companyOptions.length})
                  </span>
                </label>
                {companyFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => {
                      setCompanyFilter('ALL');
                      setInvoiceFilter('ALL');
                      setBatchFilter('ALL');
                    }}
                    className="text-[10px] font-semibold text-[#6b655e] hover:text-[#1e1e24] inline-flex items-center gap-0.5"
                    title="Clear company filter"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              <select
                id="pm-company-filter"
                aria-label="Filter by Company"
                value={companyFilter}
                onChange={(e) => {
                  const nextComp = e.target.value;
                  setCompanyFilter(nextComp);
                  setInvoiceFilter('ALL');
                  setBatchFilter('ALL');
                }}
                className={`w-full px-3 py-2 rounded-xl border text-xs outline-none transition-colors ${
                  companyFilter !== 'ALL'
                    ? 'border-[#1e1e24]/30 bg-white font-bold text-[#1e1e24] shadow-2xs'
                    : 'border-[#ebe4d8] bg-white hover:border-[#d6cab8] font-medium text-[#262422]'
                }`}
              >
                <option value="ALL">All Companies</option>
                {companyOptions.map((company) => (
                  <option key={company} value={company}>
                    {company}
                  </option>
                ))}
              </select>
            </div>

            {/* Invoice Filter */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <label
                  htmlFor="pm-invoice-filter"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6b655e]"
                >
                  <FileText className="w-3.5 h-3.5 text-[#8a7d6d]" />
                  <span>Invoice</span>
                  <span className="text-[10px] font-medium text-[#9a8f80] tabular-nums">
                    ({invoiceOptions.length})
                  </span>
                </label>
                {invoiceFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => {
                      setInvoiceFilter('ALL');
                      setBatchFilter('ALL');
                    }}
                    className="text-[10px] font-semibold text-[#6b655e] hover:text-[#1e1e24] inline-flex items-center gap-0.5"
                    title="Clear invoice filter"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              <select
                id="pm-invoice-filter"
                aria-label="Filter by Invoice"
                value={invoiceFilter}
                onChange={(e) => {
                  setInvoiceFilter(e.target.value);
                  setBatchFilter('ALL');
                }}
                className={`w-full px-3 py-2 rounded-xl border text-xs outline-none transition-colors ${
                  invoiceFilter !== 'ALL'
                    ? 'border-[#1e1e24]/30 bg-white font-bold text-[#1e1e24] shadow-2xs'
                    : 'border-[#ebe4d8] bg-white hover:border-[#d6cab8] font-medium text-[#262422]'
                }`}
              >
                <option value="ALL">All Invoices</option>
                {invoiceOptions.map((inv) => (
                  <option key={inv.invoiceNumber} value={inv.invoiceNumber}>
                    {inv.invoiceNumber}
                    {inv.supplierName ? ` · ${inv.supplierName}` : ''}
                    {inv.status === 'Draft Review' ? ' (Draft)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Batch Filter */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <label
                  htmlFor="pm-batch-filter"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6b655e]"
                >
                  <Layers className="w-3.5 h-3.5 text-[#8a7d6d]" />
                  <span>Batch</span>
                  <span className="text-[10px] font-medium text-[#9a8f80] tabular-nums">
                    ({batchOptions.length})
                  </span>
                </label>
                {batchFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setBatchFilter('ALL')}
                    className="text-[10px] font-semibold text-[#6b655e] hover:text-[#1e1e24] inline-flex items-center gap-0.5"
                    title="Clear batch filter"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              <select
                id="pm-batch-filter"
                aria-label="Filter by Batch"
                value={batchFilter}
                onChange={(e) => setBatchFilter(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs outline-none transition-colors ${
                  batchFilter !== 'ALL'
                    ? 'border-[#1e1e24]/30 bg-white font-bold text-[#1e1e24] shadow-2xs'
                    : 'border-[#ebe4d8] bg-white hover:border-[#d6cab8] font-medium text-[#262422]'
                }`}
              >
                <option value="ALL">All Batches</option>
                {batchOptions.map((b) => (
                  <option key={b.batchNumber} value={b.batchNumber}>
                    {b.batchNumber}
                    {b.invoiceNumber ? ` · ${b.invoiceNumber}` : ''}
                    {b.supplierName ? ` (${b.supplierName})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quiet Results Count, Dismissible Active Filter Chips & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#f0e9dd] text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[#6b655e] font-medium tabular-nums pr-1">
                Showing <strong className="text-[#1e1e24] font-bold">{filteredProducts.length}</strong> of{' '}
                <span className="tabular-nums">{products.length}</span> products
              </span>
              {companyFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => {
                    setCompanyFilter('ALL');
                    setInvoiceFilter('ALL');
                    setBatchFilter('ALL');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#1e1e24] font-semibold transition-colors"
                >
                  <span>Company: {companyFilter}</span>
                  <X className="w-3 h-3 text-[#8a7d6d]" />
                </button>
              )}
              {invoiceFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => {
                    setInvoiceFilter('ALL');
                    setBatchFilter('ALL');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#1e1e24] font-semibold transition-colors"
                >
                  <span>Invoice: {invoiceFilter}</span>
                  <X className="w-3 h-3 text-[#8a7d6d]" />
                </button>
              )}
              {batchFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setBatchFilter('ALL')}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#1e1e24] font-semibold transition-colors"
                >
                  <span>Batch: {batchFilter}</span>
                  <X className="w-3 h-3 text-[#8a7d6d]" />
                </button>
              )}
              {categoryFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setCategoryFilter('ALL')}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#1e1e24] font-semibold transition-colors"
                >
                  <span>
                    Category: {categories.find((c) => c.id === categoryFilter)?.name || categoryFilter}
                  </span>
                  <X className="w-3 h-3 text-[#8a7d6d]" />
                </button>
              )}
              {searchQuery.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#1e1e24] font-semibold transition-colors"
                >
                  <span>Search: &ldquo;{searchQuery.trim()}&rdquo;</span>
                  <X className="w-3 h-3 text-[#8a7d6d]" />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-2.5 py-1 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#1e1e24] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              >
                <X className="w-3 h-3 text-[#6b655e]" />
                <span>Reset all</span>
              </button>
            )}
          </div>

          {isBulkOpen && selectedIds.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-white border border-[#ebe4d8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs items-end">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#6b655e]">
                  Retail Price Adjust (%)
                </label>
                <input
                  type="number"
                  value={bulkRetailAdjPct}
                  onChange={(e) => setBulkRetailAdjPct(e.target.value)}
                  placeholder="e.g. +10 or -5"
                  className="w-full px-3 py-2 rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] focus:bg-white focus:border-[#1e1e24] font-semibold text-[#1e1e24] tabular-nums outline-none transition-colors"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#6b655e]">
                  Wholesale Price Adjust (%)
                </label>
                <input
                  type="number"
                  value={bulkWholesaleAdjPct}
                  onChange={(e) => setBulkWholesaleAdjPct(e.target.value)}
                  placeholder="e.g. +8 or -5"
                  className="w-full px-3 py-2 rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] focus:bg-white focus:border-[#1e1e24] font-semibold text-[#1e1e24] tabular-nums outline-none transition-colors"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#6b655e]">
                  Effective Date
                </label>
                <input
                  type="date"
                  value={bulkEffectiveDate}
                  onChange={(e) => setBulkEffectiveDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] focus:bg-white focus:border-[#1e1e24] font-semibold text-[#1e1e24] tabular-nums outline-none transition-colors"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#6b655e]">
                  Gallery Visibility
                </label>
                <select
                  value={bulkVisibility}
                  onChange={(e) =>
                    setBulkVisibility(
                      e.target.value as 'unchanged' | 'publish' | 'hide'
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#ebe4d8] bg-[#fdfbf8] focus:bg-white focus:border-[#1e1e24] font-semibold text-[#1e1e24] outline-none transition-colors"
                >
                  <option value="unchanged">Keep Existing</option>
                  <option value="publish">Publish to Customer Gallery</option>
                  <option value="hide">Hide from Customers</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleApplyBulkUpdate}
                className="px-4 py-2 rounded-full bg-[#111115] hover:bg-black text-white font-bold whitespace-nowrap shadow-2xs transition-colors"
              >
                Apply to {selectedIds.length} Product(s)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Product Master Table */}
      <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#fdfbf8] text-[11px] font-bold text-[#6b655e] border-b border-[#ebe4d8]">
              <tr>
                <th className="py-3 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={
                      filteredProducts.length > 0 &&
                      filteredProducts.every((p) => selectedIds.includes(p.id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds(filteredProducts.map((p) => p.id));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                    className="accent-[#1e1e24]"
                  />
                </th>
                <th className="py-3 px-3 min-w-[240px]">Product &amp; Identity</th>
                <th className="py-3 px-3 min-w-[140px]">Variants &amp; Specs</th>
                <th className="py-3 px-3 text-right min-w-[130px]">Last Cost / Landed</th>
                <th className="py-3 px-3 text-right min-w-[145px]">Retail &amp; Wholesale</th>
                <th className="py-3 px-3 text-right min-w-[130px]">Stock (SR / WH)</th>
                <th className="py-3 px-3 text-center min-w-[96px]">Gallery Status</th>
                <th className="py-3 px-3 text-right min-w-[116px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2ece3]">
              {filteredProducts.map((prod) => {
                const cover = prod.images.find((i) => i.isCover) || prod.images[0];
                const { catName, subName } = getCategoryNames(prod);
                const cost = prod.lastLandedCost ?? prod.purchaseRate ?? prod.supplierRate ?? 0;
                const retail = prod.retailRate ?? prod.price ?? 0;
                const wholesale = prod.wholesaleRate ?? 0;
                const gst = prod.gstPercent ?? 0;
                const taxInc = prod.taxInclusive ?? true;
                const retailMgn = computeSellingMargin(cost, retail, gst, taxInc);
                const srStock = prod.showroomStock ?? 0;
                const whStock = prod.warehouseStock ?? 0;
                const totalStock = srStock + whStock;
                const stockEval = stockAlertsByProductId.get(prod.id);
                const isLow = Boolean(stockEval?.isLowStock);
                const isOutOfStock = Boolean(stockEval?.isOutOfStock);
                const prodBatchCount = batches.filter(
                  (b) => b.productId === prod.id
                ).length;

                return (
                  <tr
                    key={prod.id}
                    className={`transition-colors ${
                      isOutOfStock
                        ? 'bg-[#fff5f5]/75 hover:bg-[#fee2e2]/45'
                        : isLow
                        ? 'bg-[#fffbeb]/70 hover:bg-[#fef3c7]/45'
                        : 'hover:bg-[#faf7f2]/70'
                    }`}
                  >
                    <td
                      className={`py-3 px-3 ${
                        isOutOfStock
                          ? 'border-l-4 border-l-[#dc2626]'
                          : isLow
                          ? 'border-l-4 border-l-[#d97706]'
                          : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(prod.id)}
                        onChange={() => toggleSelect(prod.id)}
                        className="accent-[#1e1e24]"
                      />
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <label
                          title="Click to upload multiple photos directly"
                          className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#faf7f2] border border-[#ece5db] hover:border-emerald-600 shrink-0 flex items-center justify-center cursor-pointer group"
                        >
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              handleDirectRowImageUpload(prod, e.target.files);
                              e.target.value = '';
                            }}
                          />
                          {cover?.dataUrl ? (
                            <>
                              <img
                                src={cover.dataUrl}
                                alt={prod.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <Upload className="w-3.5 h-3.5" />
                              </span>
                            </>
                          ) : (
                            <div className="text-[9px] font-bold text-emerald-800 text-center px-1 leading-tight flex flex-col items-center gap-0.5">
                              <Upload className="w-3 h-3" />
                              <span>+ Photo</span>
                            </div>
                          )}
                        </label>
                        <div className="min-w-0">
                          <div className="font-extrabold text-[#1e1e24] text-sm truncate">
                            {prod.name}
                          </div>
                          <div className="text-[11px] text-[#78716c] font-medium tabular-nums">
                            {prod.sku} · {catName}
                            {subName ? ` / ${subName}` : ''}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#78716c]">
                            <span>
                              {prod.images.length === 0
                                ? 'No image yet'
                                : `${prod.images.length} photo${prod.images.length > 1 ? 's' : ''}`}
                              {prodBatchCount > 0 ? ` · ${prodBatchCount} purchase batch(es)` : ''}
                            </span>
                            <label className="text-emerald-800 font-bold hover:underline cursor-pointer inline-flex items-center gap-0.5">
                              <Plus className="w-2.5 h-2.5" />
                              <span>Add Photos</span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={(e) => {
                                  handleDirectRowImageUpload(prod, e.target.files);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#262422]">{prod.size || 'Standard'}</div>
                      <div className="text-[11px] text-[#78716c] truncate max-w-[170px]">
                        {prod.variety || 'Standard variety'}
                      </div>
                      {prod.availableColors.length > 0 && (
                        <div className="text-[10px] text-[#57534e]">
                          {prod.availableColors.join(', ')}
                          {prod.variants && prod.variants.length > 1
                            ? ` · ${prod.variants.length} variants`
                            : ''}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right tabular-nums">
                      {(() => {
                        const costEval = costAlertsByProductId.get(prod.id);
                        return (
                          <>
                            <div className="flex items-center justify-end gap-1 font-extrabold text-[#1e1e24]">
                              {costEval?.isTriggered && (
                                <AlertTriangle
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    costEval.isActiveAlert
                                      ? 'text-[#dc2626]'
                                      : 'text-[#d97706]'
                                  }`}
                                />
                              )}
                              <span
                                className={
                                  costEval?.isActiveAlert
                                    ? 'text-[#b91c1c]'
                                    : costEval?.isTriggered
                                    ? 'text-[#b45309]'
                                    : ''
                                }
                              >
                                {cost > 0 ? formatRupee(cost) : '—'}
                              </span>
                            </div>
                            <div className="text-[10px] text-[#78716c]">
                              Purch: {prod.lastPurchaseRate ? formatRupee(prod.lastPurchaseRate) : '—'}
                            </div>
                            {costEval?.isTriggered ? (
                              <button
                                type="button"
                                onClick={() => openEditDrawer(prod)}
                                className={`text-[10px] font-bold hover:underline block ml-auto text-right ${
                                  costEval.isActiveAlert
                                    ? 'text-[#b91c1c]'
                                    : 'text-[#b45309]'
                                }`}
                                title={costEval.reasonText}
                              >
                                {costEval.exceedsMaxAmount && costEval.maxAmount
                                  ? `Exceeds ${formatRupee(costEval.maxAmount)} max`
                                  : `+${costEval.deltaPct}% vs ${formatRupee(
                                      costEval.baselineCost
                                    )}`}
                                {costEval.isAcknowledged ? ' (Ack)' : ''}
                              </button>
                            ) : (
                              costEval &&
                              (costEval.maxAmount || costEval.baselineCost > 0) &&
                              cost > 0 && (
                                <div className="text-[10px] text-[#78716c]">
                                  {costEval.maxAmount
                                    ? `Max ${formatRupee(costEval.maxAmount)}`
                                    : `${costEval.deltaPct > 0 ? '+' : ''}${costEval.deltaPct}% vs base`}
                                </div>
                              )
                            )}
                            {prod.lastSupplierName && (
                              <div className="text-[10px] text-[#78716c] truncate max-w-[140px] ml-auto">
                                {prod.lastSupplierName}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </td>

                    <td className="py-3 px-3 text-right tabular-nums">
                      <div className="font-extrabold text-[#1e1e24]">
                        R: {retail > 0 ? formatRupee(retail) : '—'}{' '}
                        <span className="text-[10px] font-bold text-emerald-700">
                          ({retailMgn.marginOnSellingPct}%)
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-[#57534e]">
                        W: {wholesale > 0 ? formatRupee(wholesale) : '—'}
                      </div>
                      <div className="text-[10px] text-[#78716c]">
                        GST {gst}% · {taxInc ? 'Tax Incl.' : '+ GST Excl.'}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right tabular-nums">
                      <div className="flex items-center justify-end gap-1.5">
                        {isLow && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide ${
                              isOutOfStock
                                ? 'bg-[#fee2e2] text-[#991b1b] border border-[#fca5a5]'
                                : 'bg-[#fef3c7] text-[#92400e] border border-[#fcd34d]'
                            }`}
                          >
                            {isOutOfStock ? 'Out' : 'Low'}
                          </span>
                        )}
                        <span
                          className={`font-extrabold ${
                            isOutOfStock
                              ? 'text-[#b91c1c]'
                              : isLow
                              ? 'text-[#b45309]'
                              : 'text-[#1e1e24]'
                          }`}
                        >
                          {totalStock} {prod.unit || 'pcs'}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#78716c]">
                        SR {srStock} · WH {whStock} · Min {stockEval?.threshold ?? stockAlertConfig.defaultMinThreshold}
                      </div>
                      <div className="w-24 ml-auto mt-1 h-1.5 rounded-full bg-[#efe8de] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isOutOfStock
                              ? 'bg-[#dc2626]'
                              : isLow
                              ? 'bg-[#f59e0b]'
                              : 'bg-[#10b981]'
                          }`}
                          style={{
                            width: `${stockEval?.fillRatioPct ?? 100}%`,
                          }}
                        />
                      </div>
                      {isLow && (
                        <button
                          type="button"
                          onClick={() => openPurchaseRequestForProducts([prod], 'create')}
                          className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fef3c7] hover:bg-[#fde68a] border border-[#fcd34d] text-[#92400e] text-[10px] font-extrabold transition-colors"
                          title="Generate purchase request for this low-stock item"
                        >
                          <ShoppingCart className="w-2.5 h-2.5" />
                          <span>Purchase Req</span>
                        </button>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleGalleryVisibility(prod)}
                        title={
                          prod.isHidden
                            ? 'Hidden from Gallery — Click to publish'
                            : 'Published to Gallery — Click to hide'
                        }
                        aria-label={
                          prod.isHidden
                            ? 'Hidden from Gallery — Click to publish'
                            : 'Published to Gallery — Click to hide'
                        }
                        className={`w-8 h-8 rounded-full border inline-flex items-center justify-center transition-colors ${
                          prod.isHidden
                            ? 'bg-stone-100 border-stone-200 text-stone-700 hover:bg-stone-200'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        {prod.isHidden ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </td>

                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openPurchaseRequestForProducts([prod], 'create')}
                          className={`w-8 h-8 rounded-full border inline-flex items-center justify-center transition-colors shrink-0 ${
                            isLow
                              ? 'bg-[#fef3c7] hover:bg-[#fde68a] border-[#fcd34d] text-[#92400e]'
                              : 'bg-[#faf7f2] hover:bg-[#f0ece5] border-[#ebe4d8] text-[#262422]'
                          }`}
                          title={
                            isLow
                              ? 'Generate Purchase Request (Low Stock)'
                              : 'Create Purchase Request'
                          }
                          aria-label="Create purchase request"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setQuickWaShareItems(mapMasterProductsToShareItems([prod]))
                          }
                          className="w-8 h-8 rounded-full bg-[#dcfce7] hover:bg-[#c5f7d6] border border-[#9ce3b4] text-[#15803d] inline-flex items-center justify-center transition-colors shrink-0"
                          title="Share product details and photos on WhatsApp"
                          aria-label="Share on WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => goToPriceHistory(prod)}
                          className="w-8 h-8 rounded-full bg-[#faf7f2] hover:bg-[#f0ece5] border border-[#ebe4d8] text-[#262422] inline-flex items-center justify-center transition-colors shrink-0"
                          title="View purchase batch & price history"
                          aria-label="View price history"
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditDrawer(prod)}
                          className={`${EDIT_CIRCLE_BTN} w-8 h-8 shrink-0`}
                          title="Edit product"
                          aria-label="Edit product"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-[#78716c]">
                    No products match the active filter. Try clearing filters or upload a purchase invoice.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Edit / Create Drawer */}
      {editingProduct && (
        <div
          onClick={() => setEditingProduct(null)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex justify-end"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveDrawerProduct}
            className="w-full max-w-2xl bg-white h-full overflow-y-auto p-5 sm:p-6 shadow-2xl border-l border-[#ece5db] space-y-5 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#ece5db]">
              <div>
                <h2 className="text-base font-extrabold text-[#1e1e24]">
                  {isCreatingNew
                    ? 'Create Master Product (Image Optional)'
                    : `Edit ${editingProduct.name}`}
                </h2>
                <p className="text-[11px] text-[#78716c]">
                  {isCreatingNew
                    ? 'Products without images remain active in inventory & billing'
                    : `SKU ${editingProduct.sku} · Price edits log a new revision with effective date`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Identity & Taxonomy */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#57534e]">Product Name *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white font-bold outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#57534e]">Product Code / SKU</label>
                <input
                  type="text"
                  value={editingProduct.sku}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, sku: e.target.value })
                  }
                  placeholder="Auto-generated if empty"
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white tabular-nums outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#57534e]">Main Category</label>
                <select
                  value={editingProduct.categoryId}
                  onChange={(e) => {
                    const nextCat = categories.find((c) => c.id === e.target.value);
                    setEditingProduct({
                      ...editingProduct,
                      categoryId: e.target.value,
                      subcategoryId: nextCat?.subcategories[0]?.id || '',
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] outline-none"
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
                  value={editingProduct.subcategoryId}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      subcategoryId: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] outline-none"
                >
                  {(
                    categories.find((c) => c.id === editingProduct.categoryId)
                      ?.subcategories || []
                  ).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#57534e]">Size / Dimensions</label>
                <input
                  type="text"
                  value={editingProduct.size}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, size: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#57534e]">Variety</label>
                <input
                  type="text"
                  value={editingProduct.variety}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, variety: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                />
              </div>
            </div>

            {/* Pricing & Effective Date */}
            <div className="p-4 rounded-xl bg-[#faf7f2] border border-[#ece5db] space-y-3">
              <div className="font-extrabold text-[#1e1e24]">
                Retail &amp; Wholesale Pricing (Preserves Price History)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#57534e]">Retail Rate (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.retailRate ?? 0}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        retailRate: Number(e.target.value || 0),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-bold tabular-nums outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#57534e]">Wholesale Rate (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.wholesaleRate ?? 0}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        wholesaleRate: Number(e.target.value || 0),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-bold tabular-nums outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#57534e]">GST %</label>
                  <input
                    type="number"
                    min={0}
                    max={28}
                    value={editingProduct.gstPercent ?? 5}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        gstPercent: Number(e.target.value || 0),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white tabular-nums outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#57534e]">Tax Mode</label>
                  <select
                    value={editingProduct.taxInclusive ?? true ? 'inc' : 'exc'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        taxInclusive: e.target.value === 'inc',
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-semibold outline-none"
                  >
                    <option value="inc">Tax Inclusive</option>
                    <option value="exc">Tax Exclusive</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#57534e]">Effective Date</label>
                  <input
                    type="date"
                    value={editEffectiveDate}
                    onChange={(e) => setEditEffectiveDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white tabular-nums outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#57534e]">Price Revision Note</label>
                  <input
                    type="text"
                    value={editPriceNote}
                    onChange={(e) => setEditPriceNote(e.target.value)}
                    placeholder="Reason for price change..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Material Cost & Price Fluctuation Alert Thresholds */}
            {(() => {
              const drawerEval = evaluateProductCostAlert(
                editingProduct,
                batches,
                costAlertConfig
              );
              const derivedBatchBase = deriveBatchBaselineCost(editingProduct, batches);
              const drawerMargin = computeSellingMargin(
                drawerEval.currentCost,
                editingProduct.retailRate ?? editingProduct.price ?? 0,
                editingProduct.gstPercent ?? 0,
                editingProduct.taxInclusive ?? true
              );
              return (
                <div className="p-4 rounded-xl bg-[#fdfbf8] border border-[#ece5db] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-[#1e1e24] flex items-center gap-1.5">
                      <BellRing className="w-3.5 h-3.5 text-[#78716c]" />
                      <span>Material Cost &amp; Fluctuation Alert Threshold</span>
                    </span>
                    <span
                      className={`text-[11px] font-bold tabular-nums inline-flex items-center gap-1 ${
                        drawerEval.isTriggered
                          ? 'text-[#b91c1c]'
                          : 'text-[#15803d]'
                      }`}
                    >
                      {drawerEval.isTriggered ? (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Alert Triggered</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Within Limit</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#57534e]">
                        Landed Cost (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.lastLandedCost ?? ''}
                        placeholder={String(
                          editingProduct.purchaseRate ??
                            editingProduct.supplierRate ??
                            0
                        )}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            lastLandedCost:
                              e.target.value === ''
                                ? undefined
                                : Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-bold tabular-nums outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#57534e]">
                        Purchase Rate (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.lastPurchaseRate ?? ''}
                        placeholder="0"
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            lastPurchaseRate:
                              e.target.value === ''
                                ? undefined
                                : Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white tabular-nums outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#57534e]">
                        Baseline Cost (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.costBaselineRate ?? ''}
                        placeholder={
                          derivedBatchBase > 0 ? `Auto ₹${derivedBatchBase}` : '0'
                        }
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            costBaselineRate:
                              e.target.value === ''
                                ? undefined
                                : Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white tabular-nums outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#57534e]">
                        Max Cost Limit (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.costAlertMaxAmount ?? ''}
                        placeholder="e.g. 700"
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            costAlertMaxAmount:
                              e.target.value === ''
                                ? undefined
                                : Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-bold tabular-nums outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-bold text-[#57534e] whitespace-nowrap">
                        Spike Alert (%):
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={200}
                        step={0.5}
                        value={editingProduct.costAlertPctThreshold ?? ''}
                        placeholder={`Default ${costAlertConfig.defaultPctThreshold}%`}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            costAlertPctThreshold:
                              e.target.value === ''
                                ? undefined
                                : Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-28 px-2.5 py-1 rounded-lg border border-[#ece5db] bg-white tabular-nums outline-none"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-[11px] font-semibold text-[#262422] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingProduct.costAlertEnabled !== false}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            costAlertEnabled: e.target.checked,
                          })
                        }
                        className="accent-[#1e1e24]"
                      />
                      <span>Enable alert for this product</span>
                    </label>
                  </div>

                  <div
                    className={`rounded-lg px-3 py-2 text-[11px] border tabular-nums ${
                      drawerEval.isTriggered
                        ? 'bg-[#fef2f2] border-[#fca5a5] text-[#991b1b]'
                        : 'bg-white border-[#ece5db] text-[#57534e]'
                    }`}
                  >
                    {drawerEval.isTriggered ? (
                      <span className="font-semibold">
                        {drawerEval.reasonText} · Retail margin at this cost:{' '}
                        {drawerMargin.marginOnSellingPct}% ({formatRupee(drawerMargin.profitPerUnit)}/unit)
                      </span>
                    ) : (
                      <span>
                        Current cost {drawerEval.currentCost > 0 ? formatRupee(drawerEval.currentCost) : '—'}
                        {drawerEval.baselineCost > 0
                          ? ` vs ${formatRupee(drawerEval.baselineCost)} baseline (${
                              drawerEval.deltaPct > 0 ? '+' : ''
                            }${drawerEval.deltaPct}%)`
                          : ''}
                        {' · '}Retail margin {drawerMargin.marginOnSellingPct}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Showroom & Warehouse Stock Allocation */}
            <div className="p-4 rounded-xl bg-[#def0e4]/40 border border-[#bce0c8] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#142a1e] flex items-center gap-1.5">
                  <Package className="w-4 h-4" />
                  <span>Showroom &amp; Warehouse Stock</span>
                </span>
                <span className="font-bold text-[#1d5235] tabular-nums">
                  Total: {(editingProduct.showroomStock || 0) + (editingProduct.warehouseStock || 0)}{' '}
                  {editingProduct.unit || 'pcs'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#244a35]">Showroom Qty</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.showroomStock ?? 0}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        showroomStock: Math.max(0, Number(e.target.value || 0)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#bce0c8] bg-white font-bold tabular-nums outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#244a35]">Warehouse Qty</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.warehouseStock ?? 0}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        warehouseStock: Math.max(0, Number(e.target.value || 0)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#bce0c8] bg-white font-bold tabular-nums outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#244a35]">Min Threshold</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.minStockThreshold ?? 4}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        minStockThreshold: Math.max(0, Number(e.target.value || 0)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#bce0c8] bg-white tabular-nums outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-semibold text-[#244a35]">Quick Move:</span>
                <input
                  type="number"
                  min={1}
                  value={transferQty}
                  onChange={(e) => setTransferQty(Number(e.target.value || 1))}
                  className="w-16 px-2 py-1 rounded-lg border border-[#bce0c8] bg-white text-center font-bold tabular-nums"
                />
                <select
                  value={transferDir}
                  onChange={(e) =>
                    setTransferDir(e.target.value as 'wh_to_sr' | 'sr_to_wh')
                  }
                  className="px-2.5 py-1 rounded-lg border border-[#bce0c8] bg-white text-[11px] font-semibold"
                >
                  <option value="wh_to_sr">Warehouse → Showroom</option>
                  <option value="sr_to_wh">Showroom → Warehouse</option>
                </select>
                <button
                  type="button"
                  onClick={handleStockTransferInDrawer}
                  className="px-2.5 py-1 rounded-lg bg-[#1d5235] text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  <span>Transfer</span>
                </button>
              </div>
            </div>

            {/* Variants Matrix */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#1e1e24]">
                  Size, Color &amp; Variety Variants ({(editingProduct.variants || []).length})
                </span>
                <button
                  type="button"
                  onClick={handleAddVariantRow}
                  className="px-2.5 py-1 rounded-lg bg-[#faf7f2] border border-[#ece5db] font-bold text-[11px]"
                >
                  + Add Variant
                </button>
              </div>
              {(editingProduct.variants || []).map((v, idx) => (
                <div
                  key={v.id}
                  className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 items-center bg-[#faf7f2] p-2 rounded-xl border border-[#ece5db]"
                >
                  <input
                    type="text"
                    value={v.size}
                    placeholder="Size"
                    onChange={(e) => {
                      const next = [...(editingProduct.variants || [])];
                      next[idx] = { ...v, size: e.target.value };
                      setEditingProduct({ ...editingProduct, variants: next });
                    }}
                    className="px-2 py-1 rounded-lg border border-[#ece5db] bg-white"
                  />
                  <input
                    type="text"
                    value={v.color}
                    placeholder="Color"
                    onChange={(e) => {
                      const next = [...(editingProduct.variants || [])];
                      next[idx] = { ...v, color: e.target.value };
                      setEditingProduct({ ...editingProduct, variants: next });
                    }}
                    className="px-2 py-1 rounded-lg border border-[#ece5db] bg-white"
                  />
                  <input
                    type="number"
                    value={v.retailRate}
                    placeholder="Retail ₹"
                    onChange={(e) => {
                      const next = [...(editingProduct.variants || [])];
                      next[idx] = { ...v, retailRate: Number(e.target.value || 0) };
                      setEditingProduct({ ...editingProduct, variants: next });
                    }}
                    className="px-2 py-1 rounded-lg border border-[#ece5db] bg-white tabular-nums font-bold"
                  />
                  <input
                    type="number"
                    value={v.wholesaleRate ?? 0}
                    placeholder="Wholesale ₹"
                    onChange={(e) => {
                      const next = [...(editingProduct.variants || [])];
                      next[idx] = {
                        ...v,
                        wholesaleRate: Number(e.target.value || 0),
                      };
                      setEditingProduct({ ...editingProduct, variants: next });
                    }}
                    className="px-2 py-1 rounded-lg border border-[#ece5db] bg-white tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = (editingProduct.variants || []).filter(
                        (x) => x.id !== v.id
                      );
                      setEditingProduct({ ...editingProduct, variants: next });
                    }}
                    className="text-rose-700 font-bold text-[11px] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Optional Images & Gallery Visibility */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDrawerDraggingImages(true);
              }}
              onDragLeave={() => setIsDrawerDraggingImages(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDrawerDraggingImages(false);
                handleDrawerImageUpload(e.dataTransfer.files);
              }}
              className={`p-4 rounded-xl border space-y-3 transition-colors ${
                isDrawerDraggingImages
                  ? 'bg-emerald-50/70 border-emerald-600'
                  : 'bg-[#faf7f2] border-[#ece5db]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-extrabold text-[#1e1e24]">
                    Product Photos ({editingProduct.images.length})
                  </div>
                  <div className="text-[11px] text-[#78716c]">
                    Upload or drag &amp; drop multiple photos directly, pick cover, and reorder
                  </div>
                </div>
                <label className="px-3.5 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      handleDrawerImageUpload(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {editingProduct.images.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {editingProduct.images.map((im, idx) => (
                    <div
                      key={im.id}
                      className={`rounded-xl border p-1.5 space-y-1.5 ${
                        im.isCover
                          ? 'border-emerald-600 bg-emerald-50/40'
                          : 'border-[#ece5db] bg-white'
                      }`}
                    >
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#faf7f2]">
                        <img
                          src={im.dataUrl}
                          alt={im.caption || editingProduct.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const filtered = editingProduct.images.filter(
                              (x) => x.id !== im.id
                            );
                            const normalized =
                              filtered.length > 0 && !filtered.some((x) => x.isCover)
                                ? filtered.map((x, i) => ({ ...x, isCover: i === 0 }))
                                : filtered;
                            setEditingProduct({
                              ...editingProduct,
                              images: normalized,
                            });
                          }}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-rose-700 text-white flex items-center justify-center"
                          title="Remove image"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingProduct({
                              ...editingProduct,
                              images: editingProduct.images.map((x, i) => ({
                                ...x,
                                isCover: i === idx,
                              })),
                            })
                          }
                          className={`px-2 py-0.5 rounded font-bold inline-flex items-center gap-1 ${
                            im.isCover
                              ? 'bg-emerald-700 text-white'
                              : 'bg-[#faf7f2] border border-[#ece5db] text-[#57534e]'
                          }`}
                        >
                          <Star className="w-2.5 h-2.5" />
                          <span>{im.isCover ? 'Cover' : 'Set Cover'}</span>
                        </button>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const arr = [...editingProduct.images];
                              [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                              setEditingProduct({ ...editingProduct, images: arr });
                            }}
                            className="p-1 rounded bg-[#faf7f2] border border-[#ece5db] disabled:opacity-35"
                            title="Move left"
                          >
                            <ChevronLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === editingProduct.images.length - 1}
                            onClick={() => {
                              const arr = [...editingProduct.images];
                              [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                              setEditingProduct({ ...editingProduct, images: arr });
                            }}
                            className="p-1 rounded bg-[#faf7f2] border border-[#ece5db] disabled:opacity-35"
                            title="Move right"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <label className="py-5 rounded-lg border-2 border-dashed border-[#d8cec0] hover:border-emerald-600 text-center text-[11px] text-[#78716c] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      handleDrawerImageUpload(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <Images className="w-5 h-5 text-emerald-700" />
                  <span className="font-bold text-[#1e1e24]">
                    Click or drop multiple product photos here
                  </span>
                  <span>Optional — product remains active in inventory even without photos</span>
                </label>
              )}

              <label className="flex items-center gap-2 text-xs font-semibold text-[#262422] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.isHidden)}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      isHidden: e.target.checked,
                      approvalStatus: e.target.checked ? 'Draft' : 'Published',
                    })
                  }
                  className="accent-[#1e1e24]"
                />
                <span>Keep hidden from customer Gallery until images &amp; details are ready</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#ece5db]">
              {!isCreatingNew ? (
                <button
                  type="button"
                  onClick={() =>
                    setQuickWaShareItems(
                      mapMasterProductsToShareItems([editingProduct])
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Share on WhatsApp</span>
                </button>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] font-bold text-[#4b4640]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#111115] hover:bg-black text-white font-extrabold"
                >
                  Save Master Product
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Material Cost Thresholds Configuration Modal */}
      {isAlertThresholdsOpen && (
        <div
          onClick={() => setIsAlertThresholdsOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[88vh] bg-white rounded-[24px] border border-[#ebe4d8] shadow-2xl flex flex-col overflow-hidden text-xs"
          >
            <div className="px-5 py-4 border-b border-[#ece5db] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#1e1e24]">
                  Material Cost Fluctuation Thresholds
                </h2>
                <p className="text-[11px] text-[#6b655e]">
                  Get notified automatically whenever landed material costs exceed a product ceiling or percentage spike.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAlertThresholdsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-stone-100"
                aria-label="Close threshold settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3.5 bg-[#fdfbf8] border-b border-[#ece5db] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 font-bold text-[#1e1e24] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={costAlertConfig.enabled}
                    onChange={(e) =>
                      handleUpdateGlobalAlertConfig({
                        ...costAlertConfig,
                        enabled: e.target.checked,
                      })
                    }
                    className="accent-[#1e1e24]"
                  />
                  <span>Enable Price Fluctuation Alerts</span>
                </label>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="global-cost-pct-threshold"
                    className="text-[11px] font-semibold text-[#57534e]"
                  >
                    Default Spike Threshold (%):
                  </label>
                  <input
                    id="global-cost-pct-threshold"
                    type="number"
                    min={0}
                    max={200}
                    step={0.5}
                    value={costAlertConfig.defaultPctThreshold}
                    onChange={(e) =>
                      handleUpdateGlobalAlertConfig({
                        ...costAlertConfig,
                        defaultPctThreshold: Math.max(
                          0,
                          Number(e.target.value || 0)
                        ),
                      })
                    }
                    className="w-20 px-2.5 py-1 rounded-lg border border-[#ebe4d8] bg-white font-bold tabular-nums outline-none"
                  />
                </div>
              </div>

              <div className="relative w-full sm:w-auto sm:min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#78716c] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={thresholdSearchQuery}
                  onChange={(e) => setThresholdSearchQuery(e.target.value)}
                  placeholder="Filter products..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[#ebe4d8] bg-white text-[11px] outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              <table className="w-full min-w-[660px] text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[#fdfbf8] text-[11px] font-bold text-[#6b655e] border-b border-[#ebe4d8] z-10">
                  <tr>
                    <th className="py-2.5 px-4">Product</th>
                    <th className="py-2.5 px-3 text-right">Current Cost (₹)</th>
                    <th className="py-2.5 px-3 text-right">Baseline (₹)</th>
                    <th className="py-2.5 px-3 text-right">Max Limit (₹)</th>
                    <th className="py-2.5 px-3 text-right">Spike %</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-4 text-center">Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2ece3]">
                  {products
                    .filter((p) => {
                      const q = thresholdSearchQuery.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        p.name.toLowerCase().includes(q) ||
                        p.sku.toLowerCase().includes(q)
                      );
                    })
                    .map((p) => {
                      const ev = costAlertsByProductId.get(p.id);
                      const derivedBase = deriveBatchBaselineCost(p, batches);
                      return (
                        <tr key={p.id} className="hover:bg-[#faf7f2]/70">
                          <td className="py-2.5 px-4">
                            <div className="font-bold text-[#1e1e24]">{p.name}</div>
                            <div className="text-[10px] text-[#78716c] tabular-nums">
                              {p.sku}
                              {p.lastPurchaseDate
                                ? ` · Last ${formatDateDisplay(p.lastPurchaseDate)}`
                                : ''}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              min={0}
                              value={p.lastLandedCost ?? p.purchaseRate ?? ''}
                              placeholder="0"
                              onChange={(e) =>
                                handleQuickUpdateProductThreshold(p.id, {
                                  lastLandedCost:
                                    e.target.value === ''
                                      ? undefined
                                      : Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="w-24 px-2 py-1 rounded-lg border border-[#ebe4d8] bg-white text-right font-bold tabular-nums outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              min={0}
                              value={p.costBaselineRate ?? ''}
                              placeholder={
                                derivedBase > 0 ? String(derivedBase) : 'Auto'
                              }
                              onChange={(e) =>
                                handleQuickUpdateProductThreshold(p.id, {
                                  costBaselineRate:
                                    e.target.value === ''
                                      ? undefined
                                      : Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="w-24 px-2 py-1 rounded-lg border border-[#ebe4d8] bg-white text-right tabular-nums outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              min={0}
                              value={p.costAlertMaxAmount ?? ''}
                              placeholder="None"
                              onChange={(e) =>
                                handleQuickUpdateProductThreshold(p.id, {
                                  costAlertMaxAmount:
                                    e.target.value === ''
                                      ? undefined
                                      : Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="w-24 px-2 py-1 rounded-lg border border-[#ebe4d8] bg-white text-right font-bold tabular-nums outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              min={0}
                              max={200}
                              step={0.5}
                              value={p.costAlertPctThreshold ?? ''}
                              placeholder={`${costAlertConfig.defaultPctThreshold}%`}
                              onChange={(e) =>
                                handleQuickUpdateProductThreshold(p.id, {
                                  costAlertPctThreshold:
                                    e.target.value === ''
                                      ? undefined
                                      : Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="w-20 px-2 py-1 rounded-lg border border-[#ebe4d8] bg-white text-right tabular-nums outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-[11px] tabular-nums">
                            {ev?.isTriggered ? (
                              <span
                                className={`font-bold inline-flex items-center gap-1 ${
                                  ev.isActiveAlert
                                    ? 'text-[#b91c1c]'
                                    : 'text-[#b45309]'
                                }`}
                              >
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>
                                  {ev.exceedsMaxAmount && ev.maxAmount
                                    ? `>${formatRupee(ev.maxAmount)}`
                                    : `+${ev.deltaPct}%`}
                                  {ev.isAcknowledged ? ' (Ack)' : ''}
                                </span>
                              </span>
                            ) : ev && ev.currentCost > 0 ? (
                              <span className="text-[#15803d] font-medium">
                                OK
                                {ev.baselineCost > 0
                                  ? ` (${ev.deltaPct > 0 ? '+' : ''}${ev.deltaPct}%)`
                                  : ''}
                              </span>
                            ) : (
                              <span className="text-[#9a8f80]">No cost</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <input
                              type="checkbox"
                              checked={p.costAlertEnabled !== false}
                              onChange={(e) =>
                                handleQuickUpdateProductThreshold(p.id, {
                                  costAlertEnabled: e.target.checked,
                                })
                              }
                              className="accent-[#1e1e24]"
                            />
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 border-t border-[#ece5db] bg-[#fdfbf8] flex items-center justify-between gap-2 text-[11px] text-[#6b655e]">
              <span className="tabular-nums">
                {stats.activeCostAlerts} active alert{stats.activeCostAlerts === 1 ? '' : 's'} ·{' '}
                {stats.costAlerts} total threshold breach{stats.costAlerts === 1 ? '' : 'es'}
              </span>
              <button
                type="button"
                onClick={() => setIsAlertThresholdsOpen(false)}
                className="px-4 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Thresholds & Reorder Configuration Modal */}
      {isStockThresholdsOpen && (
        <div
          onClick={() => setIsStockThresholdsOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[88vh] bg-white rounded-[24px] border border-[#ebe4d8] shadow-2xl flex flex-col overflow-hidden text-xs"
          >
            <div className="px-5 py-4 border-b border-[#ece5db] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#1e1e24]">
                  Low Stock Thresholds &amp; Reorder Alerts
                </h2>
                <p className="text-[11px] text-[#6b655e]">
                  Flag products automatically when combined Showroom + Warehouse stock falls below your minimum threshold.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsStockThresholdsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-stone-100"
                aria-label="Close stock threshold settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3.5 bg-[#fdfbf8] border-b border-[#ece5db] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 font-bold text-[#1e1e24] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stockAlertConfig.enabled}
                    onChange={(e) =>
                      handleUpdateStockAlertConfig({
                        ...stockAlertConfig,
                        enabled: e.target.checked,
                      })
                    }
                    className="accent-[#1e1e24]"
                  />
                  <span>Enable Low Stock Visual Alerts</span>
                </label>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="global-stock-min-threshold"
                    className="text-[11px] font-semibold text-[#57534e]"
                  >
                    Default Min Threshold:
                  </label>
                  <input
                    id="global-stock-min-threshold"
                    type="number"
                    min={0}
                    value={stockAlertConfig.defaultMinThreshold}
                    onChange={(e) =>
                      handleUpdateStockAlertConfig({
                        ...stockAlertConfig,
                        defaultMinThreshold: Math.max(
                          0,
                          Number(e.target.value || 0)
                        ),
                      })
                    }
                    className="w-20 px-2.5 py-1 rounded-lg border border-[#ebe4d8] bg-white font-bold tabular-nums outline-none"
                  />
                </div>
              </div>

              <div className="relative w-full sm:w-auto sm:min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#78716c] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={stockThresholdSearch}
                  onChange={(e) => setStockThresholdSearch(e.target.value)}
                  placeholder="Filter products..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[#ebe4d8] bg-white text-[11px] outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              <table className="w-full min-w-[660px] text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[#fdfbf8] text-[11px] font-bold text-[#6b655e] border-b border-[#ebe4d8] z-10">
                  <tr>
                    <th className="py-2.5 px-4">Product</th>
                    <th className="py-2.5 px-3 text-right">Showroom</th>
                    <th className="py-2.5 px-3 text-right">Warehouse</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 px-3 text-right">Min Threshold</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-4 text-right">Purchase Req</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2ece3]">
                  {products
                    .filter((p) => {
                      const q = stockThresholdSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        p.name.toLowerCase().includes(q) ||
                        p.sku.toLowerCase().includes(q)
                      );
                    })
                    .map((p) => {
                      const ev = stockAlertsByProductId.get(p.id);
                      return (
                        <tr key={p.id} className="hover:bg-[#faf7f2]/70">
                          <td className="py-2.5 px-4">
                            <div className="font-bold text-[#1e1e24]">{p.name}</div>
                            <div className="text-[10px] text-[#78716c] tabular-nums">
                              {p.sku} · {p.unit || 'pcs'}
                              {p.lastSupplierName ? ` · ${p.lastSupplierName}` : ''}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            <input
                              type="number"
                              min={0}
                              value={p.showroomStock ?? 0}
                              onChange={(e) =>
                                handleQuickUpdateProductThreshold(p.id, {
                                  showroomStock: Math.max(
                                    0,
                                    Number(e.target.value || 0)
                                  ),
                                })
                              }
                              className="w-20 px-2 py-1 rounded-lg border border-[#ebe4d8] bg-white text-right tabular-nums outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            <input
                              type="number"
                              min={0}
                              value={p.warehouseStock ?? 0}
                              onChange={(e) =>
                                handleQuickUpdateProductThreshold(p.id, {
                                  warehouseStock: Math.max(
                                    0,
                                    Number(e.target.value || 0)
                                  ),
                                })
                              }
                              className="w-20 px-2 py-1 rounded-lg border border-[#ebe4d8] bg-white text-right tabular-nums outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right font-extrabold tabular-nums">
                            {ev?.totalStock ?? 0}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              min={0}
                              value={p.minStockThreshold ?? ''}
                              placeholder={String(stockAlertConfig.defaultMinThreshold)}
                              onChange={(e) =>
                                handleQuickUpdateProductThreshold(p.id, {
                                  minStockThreshold:
                                    e.target.value === ''
                                      ? undefined
                                      : Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="w-20 px-2 py-1 rounded-lg border border-[#ebe4d8] bg-white text-right font-bold tabular-nums outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-[11px] tabular-nums">
                            {ev?.isOutOfStock ? (
                              <span className="font-bold text-[#b91c1c] inline-flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                <span>Out of Stock</span>
                              </span>
                            ) : ev?.isLowStock ? (
                              <span className="font-bold text-[#b45309] inline-flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                <span>Low (-{ev.deficit})</span>
                              </span>
                            ) : (
                              <span className="text-[#15803d] font-medium">
                                Healthy
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setIsStockThresholdsOpen(false);
                                openPurchaseRequestForProducts([p], 'create');
                              }}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                                ev?.isLowStock
                                  ? 'bg-[#b45309] hover:bg-[#92400e] text-white'
                                  : 'bg-[#faf7f2] hover:bg-[#efe8de] border border-[#ebe4d8] text-[#4b4640]'
                              }`}
                            >
                              <ShoppingCart className="w-3 h-3" />
                              <span>Request</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 border-t border-[#ece5db] bg-[#fdfbf8] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6b655e]">
              <span className="tabular-nums">
                {stats.lowStockCount} product{stats.lowStockCount === 1 ? '' : 's'} below threshold ·{' '}
                {stats.outOfStockCount} out of stock
              </span>
              <div className="flex items-center gap-2">
                {lowStockProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsStockThresholdsOpen(false);
                      openPurchaseRequestForProducts(
                        lowStockProducts.map((x) => x.product),
                        'create'
                      );
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-[#b45309] hover:bg-[#92400e] text-white font-bold inline-flex items-center gap-1.5"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Request All Low Stock ({lowStockProducts.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsStockThresholdsOpen(false)}
                  className="px-4 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white font-bold"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <PurchaseRequestModal
        isOpen={purchaseRequestModal.isOpen}
        initialTab={purchaseRequestModal.tab}
        initialItems={purchaseRequestModal.items}
        allProducts={products}
        existingRequests={purchaseRequests}
        onClose={() =>
          setPurchaseRequestModal((prev) => ({ ...prev, isOpen: false }))
        }
        onSaveRequest={handleSavePurchaseRequest}
        onUpdateStatus={handleUpdatePurchaseRequestStatus}
        onDeleteRequest={handleDeletePurchaseRequest}
      />

      <QuickWhatsAppShareModal
        isOpen={Boolean(quickWaShareItems)}
        onClose={() => setQuickWaShareItems(null)}
        items={quickWaShareItems || []}
        title={
          quickWaShareItems && quickWaShareItems.length === 1
            ? `Share ${quickWaShareItems[0].name} on WhatsApp`
            : `Share ${quickWaShareItems?.length || 0} Products on WhatsApp`
        }
      />
    </div>
  );
};
