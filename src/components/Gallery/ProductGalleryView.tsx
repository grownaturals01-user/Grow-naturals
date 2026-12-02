import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Images,
  Plus,
  Search,
  BookOpen,
  Share2,
  FolderTree,
  Check,
  X,
  Upload,
  Star,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Download,
  MessageCircle,
  Mail,
  ExternalLink,
  Heart,
  Layers,
  ChevronLeft,
  ChevronRight,
  Link2,
  History,
  CheckCircle2,
  Sparkles,
  SlidersHorizontal,
  AlertTriangle,
  FileText,
  Copy,
  BarChart2,
  ArrowUpRight,
} from 'lucide-react';
import {
  DARK_CTA_PILL,
  DELETE_CIRCLE_BTN,
  EDIT_CIRCLE_BTN,
  KPI_STRIP_WRAPPER,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
  PASTEL_KPI_THEMES,
} from '../../utils/cardTheme';
import { Brochure } from '../../types/brochures';
import {
  BrochureScopeLink,
  CustomerCollectionShare,
  CustomerPriceVisibility,
  ExtractedBrochureProductDraft,
  GalleryCategory,
  GalleryProduct,
  GalleryProductImage,
  ProductApprovalStatus,
  ProductAvailability,
  ProductVariantRate,
  SharedBrochurePageRef,
} from '../../types/gallery';
import { CustomerRequirement } from '../../types/requirements';
import { loadBrochures, saveBrochures } from '../../data/initialBrochures';
import { InventoryItem, loadInventory } from '../../data/initialInventory';
import { loadRequirements } from '../../data/initialRequirements';
import {
  getMatchingBrochuresForProduct,
  loadBrochureScopeLinks,
  loadGalleryCategories,
  loadGalleryProducts,
  loadGalleryShares,
  saveBrochureScopeLinks,
  saveGalleryCategories,
  saveGalleryProducts,
  saveGalleryShares,
  syncGalleryCollectionToRequirements,
} from '../../data/initialGallery';
import { useFinance } from '../../context/FinanceContext';
import { formatDateDisplay, formatRupee } from '../../utils/formatters';
import { exportGalleryCollectionPdf } from '../../utils/galleryPdfGenerator';
import { exportRequirementPdf } from '../../utils/requirementPdfGenerator';
import { SmartBrochureUploadView } from './SmartBrochureUploadView';
import { PhotoMatcherView } from './PhotoMatcherView';
import { ProductOperationsHeader } from '../ProductOperations/ProductOperationsHeader';
import {
  QuickWhatsAppShareModal,
  ShareableProductItem,
} from '../Common/QuickWhatsAppShareModal';
import {
  loadPurchaseBatches,
  loadPurchaseInvoices,
} from '../../data/initialProductOperations';

const EMPTY_SHARE_ITEMS: ShareableProductItem[] = [];

type GalleryTab =
  | 'dashboard'
  | 'photo-matcher'
  | 'smart-upload'
  | 'product-form'
  | 'categories'
  | 'brochure-matching'
  | 'share-collection'
  | 'history';

function readGalleryImageOptimized(file: File): Promise<string> {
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
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

function getGalleryColorHex(colorName: string): string {
  const c = (colorName || '').toLowerCase();
  if (c.includes('white') || c.includes('ivory') || c.includes('cream')) return '#f8fafc';
  if (c.includes('black') || c.includes('raven') || c.includes('charcoal') || c.includes('anthracite'))
    return '#1e1e24';
  if (c.includes('emerald') || c.includes('forest') || c.includes('green')) return '#15803d';
  if (c.includes('sage')) return '#6b8f71';
  if (c.includes('flamingo') || c.includes('blush') || c.includes('pink')) return '#ec4899';
  if (c.includes('crimson') || c.includes('red')) return '#dc2626';
  if (c.includes('rose') || c.includes('burgundy')) return '#9f1239';
  if (c.includes('clay') || c.includes('terracotta')) return '#b45309';
  if (c.includes('sand') || c.includes('pine') || c.includes('gold')) return '#d97706';
  if (c.includes('silver') || c.includes('quartz')) return '#94a3b8';
  if (c.includes('blue')) return '#0284c7';
  return '#78716c';
}

export const ProductGalleryView: React.FC = () => {
  const { setActiveTab } = useFinance();

  const [categories, setCategories] = useState<GalleryCategory[]>(() =>
    loadGalleryCategories()
  );
  const [products, setProducts] = useState<GalleryProduct[]>(() => loadGalleryProducts());
  const [brochures, setBrochures] = useState<Brochure[]>(() => loadBrochures());
  const [scopeLinks, setScopeLinks] = useState<BrochureScopeLink[]>(() =>
    loadBrochureScopeLinks()
  );
  const [shares, setShares] = useState<CustomerCollectionShare[]>(() =>
    loadGalleryShares()
  );
  const [inventoryItems] = useState<InventoryItem[]>(() => loadInventory());
  const [requirements, setRequirements] = useState<CustomerRequirement[]>(() =>
    loadRequirements()
  );

  const [activeTabView, setActiveTabView] = useState<GalleryTab>('dashboard');

  // Gallery Dashboard filters, approval filter, bulk edit & multi-select
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string>('ALL');
  const [selectedApprovalFilter, setSelectedApprovalFilter] = useState<
    'ALL' | ProductApprovalStatus
  >('ALL');
  const [selectedInvoiceIdFilter, setSelectedInvoiceIdFilter] = useState<string>('ALL');
  const [showHiddenProducts, setShowHiddenProducts] = useState(false);
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);

  const purchaseInvoices = useMemo(() => loadPurchaseInvoices(), [products]);
  const purchaseBatches = useMemo(() => loadPurchaseBatches(), [products]);
  const activeFilterInvoice = useMemo(
    () =>
      selectedInvoiceIdFilter === 'ALL'
        ? null
        : purchaseInvoices.find((inv) => inv.id === selectedInvoiceIdFilter) || null,
    [purchaseInvoices, selectedInvoiceIdFilter]
  );

  const [quickWaShareItems, setQuickWaShareItems] = useState<
    ShareableProductItem[] | null
  >(null);
  const [quickWaShareTitle, setQuickWaShareTitle] = useState<string>(
    'Share Product Details & Images on WhatsApp'
  );

  // Bulk Edit Drawer state
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [bulkSubcategoryId, setBulkSubcategoryId] = useState('');
  const [bulkApprovalStatus, setBulkApprovalStatus] = useState<
    '' | ProductApprovalStatus
  >('');
  const [bulkVisibilityAction, setBulkVisibilityAction] = useState<
    'unchanged' | 'show' | 'hide'
  >('unchanged');
  const [bulkRateAdjustPct, setBulkRateAdjustPct] = useState('');
  const [bulkMinThreshold, setBulkMinThreshold] = useState('');

  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([
    'GP-001',
    'GP-002',
  ]);
  const [selectedImageIdsByProduct, setSelectedImageIdsByProduct] = useState<
    Record<string, string[]>
  >(() => {
    const initial = loadGalleryProducts();
    const map: Record<string, string[]> = {};
    ['GP-001', 'GP-002'].forEach((id) => {
      const p = initial.find((x) => x.id === id);
      if (p && p.images.length > 0) {
        const cover = p.images.find((im) => im.isCover) || p.images[0];
        map[id] = [cover.id];
      }
    });
    return map;
  });
  const [selectedVariantsByProduct, setSelectedVariantsByProduct] = useState<
    Record<string, { size: string; color: string; variety?: string }>
  >({});
  const [selectedPriceTierByProduct, setSelectedPriceTierByProduct] = useState<
    Record<string, 'retail' | 'wholesale'>
  >({});
  const [previewProduct, setPreviewProduct] = useState<GalleryProduct | null>(null);
  const [previewImageIdx, setPreviewImageIdx] = useState<number>(0);
  const [lookbookImgIdxByProduct, setLookbookImgIdxByProduct] = useState<
    Record<string, number>
  >({});

  // Add / Edit Product Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formCommonPosId, setFormCommonPosId] = useState('');
  const [formCategoryId, setFormCategoryId] = useState<string>(
    () => loadGalleryCategories()[0]?.id || ''
  );
  const [formSubcategoryId, setFormSubcategoryId] = useState<string>(
    () => loadGalleryCategories()[0]?.subcategories[0]?.id || ''
  );
  const [formVariety, setFormVariety] = useState('');
  const [formSize, setFormSize] = useState('');
  const [formColorsText, setFormColorsText] = useState('');
  const [formSupplierRate, setFormSupplierRate] = useState<number>(0);
  const [formPurchaseRate, setFormPurchaseRate] = useState<number>(0);
  const [formWholesaleRate, setFormWholesaleRate] = useState<number>(0);
  const [formRetailRate, setFormRetailRate] = useState<number>(0);
  const [formGstPercent, setFormGstPercent] = useState<number>(0);
  const [formTaxInclusive, setFormTaxInclusive] = useState<boolean>(true);
  const [formApprovalStatus, setFormApprovalStatus] =
    useState<ProductApprovalStatus>('Published');
  const [formIsHidden, setFormIsHidden] = useState<boolean>(false);
  const [formVariants, setFormVariants] = useState<ProductVariantRate[]>([]);
  const [formAvailability, setFormAvailability] =
    useState<ProductAvailability>('In Stock');
  const [formShowroomStock, setFormShowroomStock] = useState<number>(4);
  const [formWarehouseStock, setFormWarehouseStock] = useState<number>(8);
  const [formMinStockThreshold, setFormMinStockThreshold] = useState<number>(4);
  const [formUnit, setFormUnit] = useState<string>('pcs');
  const [formTagsText, setFormTagsText] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formImages, setFormImages] = useState<GalleryProductImage[]>([]);
  const [formManualBrochureIds, setFormManualBrochureIds] = useState<string[]>([]);
  const [isDraggingImages, setIsDraggingImages] = useState(false);
  const [dragOverCardId, setDragOverCardId] = useState<string | null>(null);
  const [isDraggingModalImages, setIsDraggingModalImages] = useState(false);

  // Category & Subcategory Manager state
  const [newCatName, setNewCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');
  const [newSubNamesByCat, setNewSubNamesByCat] = useState<Record<string, string>>({});
  const [editingSubKey, setEditingSubKey] = useState<string | null>(null);
  const [editingSubName, setEditingSubName] = useState('');

  // Brochure Matching & PDF Page Preview state
  const [matchingBrochureId, setMatchingBrochureId] = useState<string>(
    () => loadBrochures()[0]?.id || ''
  );
  const [previewBrochurePageNum, setPreviewBrochurePageNum] = useState<number>(1);
  const [collectionPageRefs, setCollectionPageRefs] = useState<SharedBrochurePageRef[]>([]);

  // Create Customer Collection / Share state
  const [shareAssignmentMode, setShareAssignmentMode] = useState<'existing' | 'new'>(
    'existing'
  );
  const [shareRequirementId, setShareRequirementId] = useState<string>(
    () => loadRequirements()[0]?.id || ''
  );
  const [shareCustomerName, setShareCustomerName] = useState('');
  const [shareCustomerMobile, setShareCustomerMobile] = useState('');
  const [shareCustomerEmail, setShareCustomerEmail] = useState('');
  const [shareProjectName, setShareProjectName] = useState('');
  const [priceDisplayMode, setPriceDisplayMode] =
    useState<CustomerPriceVisibility>('none');
  const [customPricesByProduct, setCustomPricesByProduct] = useState<
    Record<string, number>
  >({});
  const shareIncludePrices = priceDisplayMode !== 'none';
  const [shareNotes, setShareNotes] = useState('');
  const [preparedShare, setPreparedShare] = useState<CustomerCollectionShare | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [copiedWhatsAppTemplate, setCopiedWhatsAppTemplate] = useState(false);
  const [collectionToast, setCollectionToast] = useState<string | null>(null);
  const [isShareMethodModalOpen, setIsShareMethodModalOpen] = useState(false);

  // Download Brochure PDF Modal (Retail / Wholesale · With Rates / Without Rates)
  const [pdfBrochureProductIds, setPdfBrochureProductIds] = useState<string[] | null>(
    null
  );
  const [pdfAudienceType, setPdfAudienceType] = useState<
    'retail' | 'wholesale' | 'both'
  >('retail');
  const [pdfIncludeRates, setPdfIncludeRates] = useState<boolean>(true);
  const [pdfRecipientName, setPdfRecipientName] = useState<string>('');
  const [isGeneratingBrochurePdf, setIsGeneratingBrochurePdf] = useState<boolean>(false);

  // Interactive Customer Collection Preview Modal (simulates or opens ?collection=...)
  const [activeCustomerCollection, setActiveCustomerCollection] =
    useState<CustomerCollectionShare | null>(null);

  // Simplified horizontal slide-scroll strips (hidden scrollbar + auto slide)
  const filterStripRef = useRef<HTMLDivElement | null>(null);
  const categoryStripRef = useRef<HTMLDivElement | null>(null);
  const subcategoryStripRef = useRef<HTMLDivElement | null>(null);
  const autoSlideRafRef = useRef<number | null>(null);
  const [catScrollEdges, setCatScrollEdges] = useState({ left: false, right: false });
  const [subScrollEdges, setSubScrollEdges] = useState({ left: false, right: false });

  const updateStripEdges = (
    el: HTMLDivElement | null,
    setter: React.Dispatch<React.SetStateAction<{ left: boolean; right: boolean }>>
  ) => {
    if (!el) {
      setter({ left: false, right: false });
      return;
    }
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setter((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right }
    );
  };

  const stopAutoSlide = () => {
    if (autoSlideRafRef.current !== null) {
      cancelAnimationFrame(autoSlideRafRef.current);
      autoSlideRafRef.current = null;
    }
  };

  const startAutoSlide = (el: HTMLDivElement | null, direction: -1 | 1) => {
    stopAutoSlide();
    if (!el) return;
    const step = () => {
      el.scrollLeft += direction * 3;
      const atStart = direction < 0 && el.scrollLeft <= 0;
      const atEnd =
        direction > 0 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      if (!atStart && !atEnd) {
        autoSlideRafRef.current = requestAnimationFrame(step);
      } else {
        autoSlideRafRef.current = null;
      }
    };
    autoSlideRafRef.current = requestAnimationFrame(step);
  };

  const handleHorizontalWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      el.scrollBy({ left: e.deltaY, behavior: 'smooth' });
    }
  };

  const scrollPillIntoCenter = (el: HTMLButtonElement | null) => {
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  useEffect(() => {
    return () => stopAutoSlide();
  }, []);

  // Persist to localStorage
  useEffect(() => {
    saveGalleryCategories(categories);
  }, [categories]);

  const isSavingOwnProductsRef = useRef(false);
  const isSyncingFromExternalRef = useRef(false);
  const isInitialProductsMountRef = useRef(true);

  useEffect(() => {
    if (isInitialProductsMountRef.current) {
      isInitialProductsMountRef.current = false;
      return;
    }
    if (isSyncingFromExternalRef.current) {
      isSyncingFromExternalRef.current = false;
      return;
    }
    isSavingOwnProductsRef.current = true;
    try {
      saveGalleryProducts(products);
    } finally {
      isSavingOwnProductsRef.current = false;
    }
  }, [products]);

  useEffect(() => {
    saveBrochures(brochures);
  }, [brochures]);

  useEffect(() => {
    saveBrochureScopeLinks(scopeLinks);
  }, [scopeLinks]);

  useEffect(() => {
    saveGalleryShares(shares);
  }, [shares]);

  useEffect(() => {
    const handleSync = () => {
      if (isSavingOwnProductsRef.current) return;
      isSyncingFromExternalRef.current = true;
      setProducts(loadGalleryProducts());
    };
    window.addEventListener('gn-products-updated', handleSync);
    return () => window.removeEventListener('gn-products-updated', handleSync);
  }, []);

  const handleAttachMatchedPhotos = (
    attachments: Array<{
      productId: string;
      image: GalleryProductImage;
      categoryId?: string;
      subcategoryId?: string;
      publishNow?: boolean;
    }>
  ) => {
    const now = new Date().toISOString();
    setProducts((prev) =>
      prev.map((prod) => {
        const matched = attachments.filter((a) => a.productId === prod.id);
        if (matched.length === 0) return prod;

        const hasNewCover = matched.some((m) => m.image.isCover);
        const existingImages = hasNewCover
          ? prod.images.map((im) => ({ ...im, isCover: false }))
          : prod.images;
        const addedImages = matched.map((m, idx) => ({
          ...m.image,
          isCover:
            m.image.isCover ||
            (existingImages.length === 0 && idx === 0),
        }));

        const lastAttachment = matched[matched.length - 1];
        const shouldPublish = matched.some((m) => m.publishNow);

        return {
          ...prod,
          categoryId: lastAttachment.categoryId || prod.categoryId,
          subcategoryId: lastAttachment.subcategoryId || prod.subcategoryId,
          images: [...existingImages, ...addedImages],
          isHidden: shouldPublish ? false : prod.isHidden,
          approvalStatus: shouldPublish ? 'Published' : prod.approvalStatus,
          updatedAt: now,
        };
      })
    );
    setCollectionToast(
      `Attached ${attachments.length} photo(s) to existing product(s).`
    );
    setTimeout(() => setCollectionToast(null), 4000);
  };

  const handleDirectUploadProductImages = async (
    productId: string,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const loaded: GalleryProductImage[] = [];
    for (let i = 0; i < imageFiles.length; i++) {
      const f = imageFiles[i];
      const dataUrl = await readGalleryImageOptimized(f);
      loaded.push({
        id: `img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
        dataUrl,
        caption: f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Product Photo',
        isCover: false,
      });
    }

    const targetProd = products.find((p) => p.id === productId);
    if (!targetProd) return;

    const now = new Date().toISOString();
    const hadNoImages = targetProd.images.length === 0;
    const firstAddedIndex = targetProd.images.length;
    const appended = loaded.map((im, idx) => ({
      ...im,
      isCover: hadNoImages && idx === 0,
    }));
    const updatedTarget: GalleryProduct = {
      ...targetProd,
      images: [...targetProd.images, ...appended],
      updatedAt: now,
    };

    setProducts((prev) =>
      prev.map((prod) => (prod.id === productId ? updatedTarget : prod))
    );

    if (previewProduct?.id === productId) {
      setPreviewProduct(updatedTarget);
      setPreviewImageIdx(firstAddedIndex === 0 ? 0 : firstAddedIndex);
    }

    if (loaded.length > 0) {
      setCollectionToast(
        `Uploaded ${loaded.length} image(s) directly to ${targetProd.name}.`
      );
      setTimeout(() => setCollectionToast(null), 4000);
    }
  };

  const handleDirectSetCoverImage = (productId: string, imageId: string) => {
    const targetProd = products.find((p) => p.id === productId);
    if (!targetProd) return;
    const now = new Date().toISOString();
    const updatedTarget: GalleryProduct = {
      ...targetProd,
      images: targetProd.images.map((im) => ({
        ...im,
        isCover: im.id === imageId,
      })),
      updatedAt: now,
    };
    setProducts((prev) =>
      prev.map((prod) => (prod.id === productId ? updatedTarget : prod))
    );
    if (previewProduct?.id === productId) {
      setPreviewProduct(updatedTarget);
    }
  };

  const handleDirectDeleteProductImage = (
    productId: string,
    imageId: string,
    imageUrl?: string
  ) => {
    const targetProd = products.find((p) => p.id === productId);
    if (!targetProd) return;
    const now = new Date().toISOString();

    const matchesTarget = (im: GalleryProductImage) =>
      im.id === imageId || (imageUrl ? im.dataUrl === imageUrl : false);

    const filtered = targetProd.images.filter((im) => !matchesTarget(im));
    const normalized =
      filtered.length > 0 && !filtered.some((im) => im.isCover)
        ? filtered.map((im, idx) => ({ ...im, isCover: idx === 0 }))
        : filtered;

    const nextVariants = targetProd.variants?.map((v) => {
      if (!v.images || v.images.length === 0) return v;
      const vFiltered = v.images.filter((im) => !matchesTarget(im));
      const vNormalized =
        vFiltered.length > 0 && !vFiltered.some((im) => im.isCover)
          ? vFiltered.map((im, idx) => ({ ...im, isCover: idx === 0 }))
          : vFiltered;
      return { ...v, images: vNormalized };
    });

    const updatedTarget: GalleryProduct = {
      ...targetProd,
      images: normalized,
      variants: nextVariants,
      updatedAt: now,
    };

    setProducts((prev) =>
      prev.map((prod) => (prod.id === productId ? updatedTarget : prod))
    );
    setSelectedImageIdsByProduct((prev) => {
      const cur = prev[productId];
      if (!cur) return prev;
      return {
        ...prev,
        [productId]: cur.filter((id) => id !== imageId),
      };
    });
    if (previewProduct?.id === productId) {
      setPreviewProduct(updatedTarget);
      setPreviewImageIdx((idx) =>
        Math.max(0, Math.min(idx, Math.max(0, normalized.length - 1)))
      );
    }
  };

  const handleDirectDeleteSelectedImages = (
    productId: string,
    imageIds: string[],
    imageUrls: string[]
  ) => {
    if (imageIds.length === 0) return;
    const targetProd = products.find((p) => p.id === productId);
    if (!targetProd) return;

    const idSet = new Set(imageIds);
    const urlSet = new Set(imageUrls.filter(Boolean));
    const now = new Date().toISOString();

    const matchesAny = (im: GalleryProductImage) =>
      idSet.has(im.id) || urlSet.has(im.dataUrl);

    const filtered = targetProd.images.filter((im) => !matchesAny(im));
    const normalized =
      filtered.length > 0 && !filtered.some((im) => im.isCover)
        ? filtered.map((im, idx) => ({ ...im, isCover: idx === 0 }))
        : filtered;

    const nextVariants = targetProd.variants?.map((v) => {
      if (!v.images || v.images.length === 0) return v;
      const vFiltered = v.images.filter((im) => !matchesAny(im));
      const vNormalized =
        vFiltered.length > 0 && !vFiltered.some((im) => im.isCover)
          ? vFiltered.map((im, idx) => ({ ...im, isCover: idx === 0 }))
          : vFiltered;
      return { ...v, images: vNormalized };
    });

    const updatedTarget: GalleryProduct = {
      ...targetProd,
      images: normalized,
      variants: nextVariants,
      updatedAt: now,
    };

    setProducts((prev) =>
      prev.map((prod) => (prod.id === productId ? updatedTarget : prod))
    );
    setSelectedImageIdsByProduct((prev) => {
      const cur = prev[productId];
      if (!cur) return prev;
      return {
        ...prev,
        [productId]: cur.filter((id) => !idSet.has(id)),
      };
    });
    if (previewProduct?.id === productId) {
      setPreviewProduct(updatedTarget);
      setPreviewImageIdx((idx) =>
        Math.max(0, Math.min(idx, Math.max(0, normalized.length - 1)))
      );
    }
  };

  const handledDeepLinkRef = useRef(false);

  // Support opening ?collection=COL-..., ?brochure=BR-...&page=..., or ?product=GP-... directly
  useEffect(() => {
    if (handledDeepLinkRef.current) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const colCode = params.get('collection');
      if (colCode) {
        const found = shares.find(
          (s) => s.id === colCode || s.shareCode === colCode
        );
        if (found) {
          setActiveCustomerCollection(found);
          handledDeepLinkRef.current = true;
        }
      }
      const brochureIdParam = params.get('brochure');
      if (brochureIdParam) {
        const foundBrochure = brochures.find((b) => b.id === brochureIdParam);
        if (foundBrochure) {
          const pageNum = parseInt(params.get('page') || '', 10);
          setMatchingBrochureId(foundBrochure.id);
          setPreviewBrochurePageNum(
            !Number.isNaN(pageNum) && pageNum > 0
              ? pageNum
              : foundBrochure.pages[0]?.pageNumber || 1
          );
          setActiveTabView('brochure-matching');
          handledDeepLinkRef.current = true;
        }
      }
      const productIdParam = params.get('product');
      if (productIdParam) {
        const foundProduct = products.find(
          (p) => p.id === productIdParam || p.sku === productIdParam
        );
        if (foundProduct) {
          setPreviewProduct(foundProduct);
          setPreviewImageIdx(0);
          setActiveTabView('dashboard');
          handledDeepLinkRef.current = true;
        }
      }
      const invoiceIdParam = params.get('invoice');
      if (invoiceIdParam) {
        const foundInvoice = purchaseInvoices.find(
          (inv) => inv.id === invoiceIdParam || inv.invoiceNumber === invoiceIdParam
        );
        if (foundInvoice) {
          setSelectedInvoiceIdFilter(foundInvoice.id);
          setShowHiddenProducts(true);
          setActiveTabView('dashboard');
          handledDeepLinkRef.current = true;
        }
      }
    } catch {
      // ignore
    }
  }, [shares, brochures, products, purchaseInvoices]);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order),
    [categories]
  );

  const visibleCategories = useMemo(
    () => sortedCategories.filter((c) => !c.isHidden),
    [sortedCategories]
  );

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) || null,
    [categories, selectedCategoryId]
  );

  const getProductLowStockSummary = (prod: GalleryProduct) => {
    const minThreshold = prod.minStockThreshold ?? 4;
    const variants = prod.variants || [];
    const hasVariantStock = variants.some(
      (v) => v.showroomStock !== undefined || v.warehouseStock !== undefined
    );
    const lowStockVariants =
      minThreshold > 0 && hasVariantStock
        ? variants.filter(
            (v) =>
              (v.showroomStock !== undefined || v.warehouseStock !== undefined) &&
              (v.showroomStock ?? 0) + (v.warehouseStock ?? 0) < minThreshold
          )
        : [];
    const prodBatches = purchaseBatches.filter((b) => b.productId === prod.id);
    const totalSr = hasVariantStock
      ? variants.reduce((s, v) => s + (v.showroomStock ?? 0), 0)
      : prodBatches.length > 0
      ? prodBatches.reduce((s, b) => s + (b.showroomAllocated || 0), 0)
      : prod.showroomStock ?? 0;
    const totalWh = hasVariantStock
      ? variants.reduce((s, v) => s + (v.warehouseStock ?? 0), 0)
      : prodBatches.length > 0
      ? prodBatches.reduce((s, b) => s + (b.warehouseAllocated || 0), 0)
      : prod.warehouseStock ?? 0;
    const totalQty = totalSr + totalWh;
    const isProductLevelLow = minThreshold > 0 && totalQty < minThreshold;
    const isOutOfStock = minThreshold > 0 && totalQty <= 0;
    const isLowStock = isProductLevelLow || lowStockVariants.length > 0;
    return {
      minThreshold,
      totalSr,
      totalWh,
      totalQty,
      hasVariantStock,
      lowStockVariants,
      isProductLevelLow,
      isOutOfStock,
      isLowStock,
    };
  };

  const kpis = useMemo(() => {
    const totalImages = products.reduce((sum, p) => sum + p.images.length, 0);
    const totalSubcategories = categories.reduce(
      (sum, c) => sum + c.subcategories.length,
      0
    );
    const needsReviewCount = products.filter(
      (p) => p.approvalStatus === 'Needs Review' || p.approvalStatus === 'Draft'
    ).length;
    const needsPhotoCount = products.filter((p) => p.images.length === 0).length;
    const visibleScope = products.filter((p) => showHiddenProducts || !p.isHidden);
    const lowStockProducts = visibleScope.filter(
      (p) => getProductLowStockSummary(p).isLowStock
    );
    const outOfStockCount = lowStockProducts.filter(
      (p) => getProductLowStockSummary(p).isOutOfStock
    ).length;
    return {
      totalProducts: products.length,
      totalImages,
      totalBrochures: brochures.length,
      totalShares: shares.length,
      totalCategories: visibleCategories.length,
      totalSubcategories,
      needsReviewCount,
      needsPhotoCount,
      lowStockCount: lowStockProducts.length,
      outOfStockCount,
    };
  }, [
    products,
    brochures,
    shares,
    categories,
    visibleCategories.length,
    showHiddenProducts,
    purchaseBatches,
  ]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const hiddenCatIds = new Set(categories.filter((c) => c.isHidden).map((c) => c.id));
    const hiddenSubIds = new Set(
      categories.flatMap((c) => c.subcategories.filter((s) => s.isHidden).map((s) => s.id))
    );

    const invoiceMatchedIds = new Set<string>();
    const invoiceItemSkus = new Set<string>();
    const invoiceItemNames = new Set<string>();
    const invoiceBrochureIds = new Set<string>(
      activeFilterInvoice?.linkedBrochureIds || []
    );
    if (activeFilterInvoice) {
      activeFilterInvoice.items.forEach((it) => {
        if (it.matchedProductId) invoiceMatchedIds.add(it.matchedProductId);
        if (it.productCode?.trim()) invoiceItemSkus.add(it.productCode.trim().toLowerCase());
        if (it.productName?.trim()) invoiceItemNames.add(it.productName.trim().toLowerCase());
      });
      purchaseBatches
        .filter((b) => b.invoiceId === activeFilterInvoice.id)
        .forEach((b) => {
          if (b.productId) invoiceMatchedIds.add(b.productId);
        });
    }

    return products.filter((p) => {
      if (activeFilterInvoice) {
        const matchesInvoice =
          invoiceMatchedIds.has(p.id) ||
          (p.sku && invoiceItemSkus.has(p.sku.trim().toLowerCase())) ||
          invoiceItemNames.has(p.name.trim().toLowerCase()) ||
          p.manualBrochureIds.some((bid) => invoiceBrochureIds.has(bid));
        if (!matchesInvoice) return false;
      }
      if (!showHiddenProducts && !activeFilterInvoice && p.isHidden) return false;
      if (showLowStockOnly && !getProductLowStockSummary(p).isLowStock) return false;
      if (selectedApprovalFilter !== 'ALL') {
        const status = p.approvalStatus || 'Published';
        if (status !== selectedApprovalFilter) return false;
      }
      if (selectedCategoryId === 'ALL' && hiddenCatIds.has(p.categoryId)) return false;
      if (selectedCategoryId === 'ALL' && hiddenSubIds.has(p.subcategoryId)) return false;
      if (selectedCategoryId !== 'ALL' && p.categoryId !== selectedCategoryId) return false;
      if (selectedSubcategoryId !== 'ALL' && p.subcategoryId !== selectedSubcategoryId) {
        return false;
      }
      if (!q) return true;
      const cat = categories.find((c) => c.id === p.categoryId);
      const sub = cat?.subcategories.find((s) => s.id === p.subcategoryId);
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.variety.toLowerCase().includes(q) ||
        p.size.toLowerCase().includes(q) ||
        p.availableColors.some((clr) => clr.toLowerCase().includes(q)) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        (cat?.name.toLowerCase().includes(q) ?? false) ||
        (sub?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    products,
    categories,
    selectedCategoryId,
    selectedSubcategoryId,
    selectedApprovalFilter,
    showHiddenProducts,
    showLowStockOnly,
    searchQuery,
    activeFilterInvoice,
    purchaseBatches,
  ]);

  const getProductVariantRate = (
    prod: GalleryProduct,
    selVar?: { size: string; color: string; variety?: string }
  ): ProductVariantRate | undefined => {
    if (!prod.variants || prod.variants.length === 0) return undefined;
    if (selVar) {
      const sz = (selVar.size || '').trim().toLowerCase();
      const clr = (selVar.color || '').trim().toLowerCase();
      const vty = (selVar.variety || '').trim().toLowerCase();
      if (vty) {
        const exactWithVariety = prod.variants.find(
          (v) =>
            (!sz || v.size.trim().toLowerCase() === sz) &&
            (!clr || v.color.trim().toLowerCase() === clr) &&
            (!v.variety || v.variety.trim().toLowerCase() === vty)
        );
        if (exactWithVariety) return exactWithVariety;
      }
      const exact = prod.variants.find(
        (v) =>
          (!sz || v.size.trim().toLowerCase() === sz) &&
          (!clr || v.color.trim().toLowerCase() === clr)
      );
      if (exact) return exact;
      const byColorOrVariety = prod.variants.find(
        (v) =>
          (clr && v.color.trim().toLowerCase() === clr) ||
          (vty && (v.variety || '').trim().toLowerCase() === vty)
      );
      if (byColorOrVariety) return byColorOrVariety;
      const bySize = prod.variants.find(
        (v) => sz && v.size.trim().toLowerCase() === sz
      );
      if (bySize) return bySize;
    }
    return prod.variants[0];
  };

  const getResolvedRatesForProduct = (
    prod: GalleryProduct
  ): { retailRate?: number; wholesaleRate?: number } => {
    const selVar = selectedVariantsByProduct[prod.id];
    const matchedVar = getProductVariantRate(prod, selVar);
    const matchingBatches = purchaseBatches.filter((b) => {
      if (b.productId !== prod.id) return false;
      const sizeOk =
        !selVar?.size || !b.size || b.size.toLowerCase() === selVar.size.toLowerCase();
      const colorOk =
        !selVar?.color ||
        !b.color ||
        b.color.toLowerCase() === selVar.color.toLowerCase();
      const varietyOk =
        !selVar?.variety ||
        !b.variety ||
        b.variety.toLowerCase() === selVar.variety.toLowerCase();
      return sizeOk && colorOk && varietyOk;
    });

    const retailRate =
      matchedVar?.retailRate ??
      matchingBatches[0]?.retailPriceAtPurchase ??
      prod.retailRate ??
      prod.price;
    const wholesaleRate =
      matchedVar?.wholesaleRate ??
      matchingBatches[0]?.wholesalePriceAtPurchase ??
      prod.wholesaleRate;

    return { retailRate, wholesaleRate };
  };

  const getProductRetailPrice = (prod: GalleryProduct): number | undefined => {
    return getResolvedRatesForProduct(prod).retailRate;
  };

  const getProductWholesalePrice = (prod: GalleryProduct): number | undefined => {
    return getResolvedRatesForProduct(prod).wholesaleRate;
  };

  const buildResolvedRatesMap = (prods: GalleryProduct[]) => {
    const map: Record<string, { retailRate?: number; wholesaleRate?: number }> = {};
    prods.forEach((p) => {
      map[p.id] = getResolvedRatesForProduct(p);
    });
    return map;
  };

  const getCustomerSharePrice = (prod: GalleryProduct): number | undefined => {
    if (priceDisplayMode === 'none') return undefined;
    if (priceDisplayMode === 'custom' && customPricesByProduct[prod.id] !== undefined) {
      return customPricesByProduct[prod.id];
    }
    if (priceDisplayMode === 'wholesale') {
      return getProductWholesalePrice(prod);
    }
    return getProductRetailPrice(prod);
  };

  const getCategoryLabels = (prod: Pick<GalleryProduct, 'categoryId' | 'subcategoryId'>) => {
    const cat = categories.find((c) => c.id === prod.categoryId);
    const sub = cat?.subcategories.find((s) => s.id === prod.subcategoryId);
    return {
      catName: cat?.name || 'Uncategorized',
      subName: sub?.name || '',
    };
  };

  const mapGalleryProductsToShareItems = (
    prods: GalleryProduct[]
  ): ShareableProductItem[] =>
    prods.map((p) => {
      const { catName, subName } = getCategoryLabels(p);
      const selVar = selectedVariantsByProduct[p.id];
      const varRate = getProductVariantRate(p, selVar);
      const chosenIds = selectedImageIdsByProduct[p.id];
      const orderedImgs =
        chosenIds && chosenIds.length > 0
          ? p.images.filter((im) => chosenIds.includes(im.id))
          : p.images;
      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        categoryLabel: subName ? `${catName} › ${subName}` : catName,
        size: selVar?.size || p.size,
        color: selVar?.color || p.availableColors.join(', '),
        variety: p.variety,
        availability: p.availability,
        retailPrice: varRate?.retailRate ?? p.retailRate ?? p.price,
        wholesalePrice: varRate?.wholesaleRate ?? p.wholesaleRate,
        gstPercent: varRate?.gstPercent ?? p.gstPercent,
        taxInclusive: varRate?.taxInclusive ?? p.taxInclusive,
        description: p.description,
        productUrl: `${window.location.origin}${window.location.pathname}?product=${encodeURIComponent(
          p.id
        )}`,
        images: (orderedImgs.length > 0 ? orderedImgs : p.images).map((im) => ({
          id: im.id,
          dataUrl: im.dataUrl,
          caption: im.caption,
        })),
      };
    });

  const getSelectedImagesForProduct = (
    prod: GalleryProduct,
    overrideMap?: Record<string, string[]>
  ): GalleryProductImage[] => {
    const sourceMap = overrideMap || selectedImageIdsByProduct;
    const chosenIds = sourceMap[prod.id];
    if (chosenIds && chosenIds.length > 0) {
      const matched = prod.images.filter((im) => chosenIds.includes(im.id));
      if (matched.length > 0) return matched;
    }
    const cover = prod.images.find((im) => im.isCover) || prod.images[0];
    return cover ? [cover] : [];
  };

  const selectedImagesPayload = useMemo(() => {
    const pairs: { product: GalleryProduct; image: GalleryProductImage }[] = [];
    products
      .filter((p) => selectedProductIds.includes(p.id))
      .forEach((prod) => {
        const chosen = getSelectedImagesForProduct(prod);
        chosen.forEach((img) => pairs.push({ product: prod, image: img }));
      });
    return pairs;
  }, [products, selectedProductIds, selectedImageIdsByProduct]);

  const toggleProductSelection = (productId: string) => {
    const isCurrentlySelected = selectedProductIds.includes(productId);
    if (isCurrentlySelected) {
      setSelectedProductIds((prev) => prev.filter((id) => id !== productId));
      setSelectedImageIdsByProduct((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
      return;
    }
    const prod = products.find((p) => p.id === productId);
    setSelectedProductIds((prev) => [...prev, productId]);
    if (prod && prod.images.length > 0) {
      const cover = prod.images.find((im) => im.isCover) || prod.images[0];
      setSelectedImageIdsByProduct((prev) => ({
        ...prev,
        [productId]: prev[productId]?.length ? prev[productId] : [cover.id],
      }));
    }
  };

  const toggleProductImageSelection = (prod: GalleryProduct, imageId: string) => {
    const isProdSelected = selectedProductIds.includes(prod.id);
    const currentImgs = selectedImageIdsByProduct[prod.id] || [];

    if (!isProdSelected) {
      setSelectedProductIds((prev) => [...prev, prod.id]);
      setSelectedImageIdsByProduct((prev) => ({
        ...prev,
        [prod.id]: [imageId],
      }));
      return;
    }

    const exists = currentImgs.includes(imageId);
    const nextImgs = exists
      ? currentImgs.filter((id) => id !== imageId)
      : [...currentImgs, imageId];

    if (nextImgs.length === 0) {
      setSelectedProductIds((prev) => prev.filter((id) => id !== prod.id));
      setSelectedImageIdsByProduct((prev) => {
        const copy = { ...prev };
        delete copy[prod.id];
        return copy;
      });
    } else {
      setSelectedImageIdsByProduct((prev) => ({
        ...prev,
        [prod.id]: nextImgs,
      }));
    }
  };

  const selectAllImagesForProduct = (prod: GalleryProduct) => {
    if (prod.images.length === 0) return;
    if (!selectedProductIds.includes(prod.id)) {
      setSelectedProductIds((prev) => [...prev, prod.id]);
    }
    setSelectedImageIdsByProduct((prev) => ({
      ...prev,
      [prod.id]: prod.images.map((im) => im.id),
    }));
  };

  // --- Product Form Handlers ---
  const resetProductForm = () => {
    setEditingProductId(null);
    setFormName('');
    setFormSku('');
    setFormCommonPosId('');
    const firstCat = visibleCategories[0] || sortedCategories[0];
    setFormCategoryId(firstCat?.id || '');
    setFormSubcategoryId(firstCat?.subcategories[0]?.id || '');
    setFormVariety('');
    setFormSize('');
    setFormColorsText('');
    setFormSupplierRate(0);
    setFormPurchaseRate(0);
    setFormWholesaleRate(0);
    setFormRetailRate(0);
    setFormGstPercent(0);
    setFormTaxInclusive(true);
    setFormApprovalStatus('Published');
    setFormIsHidden(false);
    setFormVariants([]);
    setFormAvailability('In Stock');
    setFormShowroomStock(4);
    setFormWarehouseStock(8);
    setFormMinStockThreshold(4);
    setFormUnit('pcs');
    setFormTagsText('');
    setFormDescription('');
    setFormImages([]);
    setFormManualBrochureIds([]);
  };

  const openEditProduct = (prod: GalleryProduct) => {
    setEditingProductId(prod.id);
    setFormName(prod.name);
    setFormSku(prod.sku);
    setFormCommonPosId(prod.commonProductId || '');
    setFormCategoryId(prod.categoryId);
    setFormSubcategoryId(prod.subcategoryId);
    setFormVariety(prod.variety);
    setFormSize(prod.size);
    setFormColorsText(prod.availableColors.join(', '));
    setFormSupplierRate(prod.supplierRate || 0);
    setFormPurchaseRate(prod.purchaseRate || 0);
    setFormWholesaleRate(prod.wholesaleRate || 0);
    setFormRetailRate(prod.retailRate ?? prod.price ?? 0);
    setFormGstPercent(prod.gstPercent ?? 0);
    setFormTaxInclusive(prod.taxInclusive ?? true);
    setFormApprovalStatus(prod.approvalStatus || 'Published');
    setFormIsHidden(Boolean(prod.isHidden));
    setFormVariants((prod.variants || []).map((v) => ({ ...v })));
    setFormAvailability(prod.availability);
    setFormShowroomStock(prod.showroomStock ?? 0);
    setFormWarehouseStock(prod.warehouseStock ?? 0);
    setFormMinStockThreshold(prod.minStockThreshold ?? 4);
    setFormUnit(prod.unit || 'pcs');
    setFormTagsText(prod.tags.join(', '));
    setFormDescription(prod.description);
    setFormImages(prod.images.map((im) => ({ ...im })));
    setFormManualBrochureIds([...prod.manualBrochureIds]);
    setActiveTabView('product-form');
  };

  const handleBulkImageFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const loaded: GalleryProductImage[] = [];
    for (let i = 0; i < imageFiles.length; i++) {
      const f = imageFiles[i];
      const dataUrl = await readGalleryImageOptimized(f);
      loaded.push({
        id: `img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
        dataUrl,
        caption: f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
        isCover: false,
      });
    }

    setFormImages((prev) => {
      const merged = [...prev, ...loaded];
      if (!merged.some((m) => m.isCover) && merged.length > 0) {
        merged[0] = { ...merged[0], isCover: true };
      }
      return merged;
    });
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    const now = new Date().toISOString();
    const parsedColors = formColorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedTags = formTagsText
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const normalizedImages =
      formImages.length > 0
        ? formImages.map((im, idx) => ({
            ...im,
            isCover: formImages.some((x) => x.isCover) ? im.isCover : idx === 0,
          }))
        : [];

    const sanitizedVariants = formVariants
      .filter((v) => v.size.trim() || v.color.trim() || v.retailRate > 0)
      .map((v) => ({
        ...v,
        size: v.size.trim() || formSize.trim() || 'Standard',
        color: v.color.trim() || parsedColors[0] || 'Standard',
        gstPercent: v.gstPercent ?? formGstPercent,
        taxInclusive: v.taxInclusive ?? formTaxInclusive,
      }));

    const hasVariantStockTotals = sanitizedVariants.some(
      (v) => v.showroomStock !== undefined || v.warehouseStock !== undefined
    );
    const resolvedShowroomStock = hasVariantStockTotals
      ? sanitizedVariants.reduce((s, v) => s + (v.showroomStock ?? 0), 0)
      : Math.max(0, formShowroomStock);
    const resolvedWarehouseStock = hasVariantStockTotals
      ? sanitizedVariants.reduce((s, v) => s + (v.warehouseStock ?? 0), 0)
      : Math.max(0, formWarehouseStock);
    const resolvedMinThreshold = Math.max(0, formMinStockThreshold);
    const resolvedUnit = formUnit.trim() || 'pcs';

    if (editingProductId) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === editingProductId
            ? {
                ...p,
                commonProductId: formCommonPosId || undefined,
                name: formName.trim(),
                sku: formSku.trim() || p.sku,
                categoryId: formCategoryId,
                subcategoryId: formSubcategoryId,
                variety: formVariety.trim(),
                size: formSize.trim(),
                availableColors: parsedColors,
                description: formDescription.trim(),
                price: formRetailRate > 0 ? formRetailRate : undefined,
                supplierRate: formSupplierRate > 0 ? formSupplierRate : undefined,
                purchaseRate: formPurchaseRate > 0 ? formPurchaseRate : undefined,
                wholesaleRate: formWholesaleRate > 0 ? formWholesaleRate : undefined,
                retailRate: formRetailRate > 0 ? formRetailRate : undefined,
                gstPercent: formGstPercent,
                taxInclusive: formTaxInclusive,
                approvalStatus: formApprovalStatus,
                isHidden: formIsHidden,
                variants: sanitizedVariants.length > 0 ? sanitizedVariants : p.variants,
                availability: formAvailability,
                showroomStock: resolvedShowroomStock,
                warehouseStock: resolvedWarehouseStock,
                minStockThreshold: resolvedMinThreshold,
                unit: resolvedUnit,
                tags: parsedTags,
                images: normalizedImages,
                manualBrochureIds: formManualBrochureIds,
                updatedAt: now,
              }
            : p
        )
      );
    } else {
      const nextNum =
        products.reduce((max, p) => {
          const m = p.id.match(/GP-(\d+)/);
          return m ? Math.max(max, parseInt(m[1], 10)) : max;
        }, 0) + 1;
      const newProd: GalleryProduct = {
        id: `GP-${String(nextNum).padStart(3, '0')}`,
        commonProductId: formCommonPosId || undefined,
        name: formName.trim(),
        sku: formSku.trim() || `GN-${String(nextNum).padStart(3, '0')}`,
        categoryId: formCategoryId,
        subcategoryId: formSubcategoryId,
        variety: formVariety.trim(),
        size: formSize.trim(),
        availableColors: parsedColors,
        description: formDescription.trim(),
        price: formRetailRate > 0 ? formRetailRate : undefined,
        supplierRate: formSupplierRate > 0 ? formSupplierRate : undefined,
        purchaseRate: formPurchaseRate > 0 ? formPurchaseRate : undefined,
        wholesaleRate: formWholesaleRate > 0 ? formWholesaleRate : undefined,
        retailRate: formRetailRate > 0 ? formRetailRate : undefined,
        gstPercent: formGstPercent,
        taxInclusive: formTaxInclusive,
        approvalStatus: formApprovalStatus,
        isHidden: formIsHidden,
        variants: sanitizedVariants.length > 0 ? sanitizedVariants : undefined,
        availability: formAvailability,
        showroomStock: resolvedShowroomStock,
        warehouseStock: resolvedWarehouseStock,
        minStockThreshold: resolvedMinThreshold,
        unit: resolvedUnit,
        tags: parsedTags,
        images: normalizedImages,
        manualBrochureIds: formManualBrochureIds,
        createdAt: now,
        updatedAt: now,
      };
      setProducts((prev) => [newProd, ...prev]);
    }

    resetProductForm();
    setActiveTabView('dashboard');
  };

  // --- Bulk Edit Handler ---
  const handleApplyBulkEdit = () => {
    if (selectedProductIds.length === 0) return;
    const now = new Date().toISOString();
    const adjustPct = parseFloat(bulkRateAdjustPct);
    const hasPct = !Number.isNaN(adjustPct) && adjustPct !== 0;

    const parsedMinThreshold = parseInt(bulkMinThreshold, 10);
    const hasMinThreshold =
      bulkMinThreshold.trim() !== '' &&
      !Number.isNaN(parsedMinThreshold) &&
      parsedMinThreshold >= 0;

    setProducts((prev) =>
      prev.map((p) => {
        if (!selectedProductIds.includes(p.id)) return p;
        const factor = hasPct ? 1 + adjustPct / 100 : 1;
        const baseRetail = p.retailRate ?? p.price;
        const nextRetail =
          hasPct && baseRetail ? Math.max(1, Math.round(baseRetail * factor)) : baseRetail;
        const nextWholesale =
          hasPct && p.wholesaleRate
            ? Math.max(1, Math.round(p.wholesaleRate * factor))
            : p.wholesaleRate;

        return {
          ...p,
          categoryId: bulkCategoryId || p.categoryId,
          subcategoryId: bulkCategoryId
            ? bulkSubcategoryId || p.subcategoryId
            : bulkSubcategoryId || p.subcategoryId,
          approvalStatus: bulkApprovalStatus || p.approvalStatus,
          isHidden:
            bulkVisibilityAction === 'hide'
              ? true
              : bulkVisibilityAction === 'show'
              ? false
              : p.isHidden,
          minStockThreshold: hasMinThreshold ? parsedMinThreshold : p.minStockThreshold,
          retailRate: nextRetail,
          price: nextRetail,
          wholesaleRate: nextWholesale,
          variants:
            hasPct && p.variants
              ? p.variants.map((v) => ({
                  ...v,
                  retailRate: Math.max(1, Math.round(v.retailRate * factor)),
                  wholesaleRate: v.wholesaleRate
                    ? Math.max(1, Math.round(v.wholesaleRate * factor))
                    : undefined,
                }))
              : p.variants,
          updatedAt: now,
        };
      })
    );

    setCollectionToast(`Bulk updated ${selectedProductIds.length} product(s)`);
    setTimeout(() => setCollectionToast(null), 3500);
    setIsBulkEditOpen(false);
    setBulkRateAdjustPct('');
    setBulkMinThreshold('');
    setBulkApprovalStatus('');
    setBulkVisibilityAction('unchanged');
  };

  // --- Smart Brochure Extraction & Duplicate-Safe Publishing ---
  const handleCreateCategoryAndSubcategoryFromAi = (
    mainName: string,
    subName: string
  ): { categoryId: string; subcategoryId: string } => {
    const cleanMain = mainName.trim() || 'General Products';
    const cleanSub = subName.trim() || 'General';
    let targetCat = categories.find(
      (c) => c.name.trim().toLowerCase() === cleanMain.toLowerCase()
    );
    let targetSubId = '';

    if (targetCat) {
      const existingSub = targetCat.subcategories.find(
        (s) => s.name.trim().toLowerCase() === cleanSub.toLowerCase()
      );
      if (existingSub) {
        return { categoryId: targetCat.id, subcategoryId: existingSub.id };
      }
      targetSubId = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const updatedCat: GalleryCategory = {
        ...targetCat,
        subcategories: [
          ...targetCat.subcategories,
          {
            id: targetSubId,
            name: cleanSub,
            order: targetCat.subcategories.length + 1,
            isHidden: false,
          },
        ],
      };
      setCategories((prev) =>
        prev.map((c) => (c.id === targetCat!.id ? updatedCat : c))
      );
      return { categoryId: targetCat.id, subcategoryId: targetSubId };
    }

    const newCatId = `cat-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`;
    targetSubId = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const createdCat: GalleryCategory = {
      id: newCatId,
      name: cleanMain,
      order: categories.length + 1,
      isHidden: false,
      subcategories: [
        {
          id: targetSubId,
          name: cleanSub,
          order: 1,
          isHidden: false,
        },
      ],
    };
    setCategories((prev) => [...prev, createdCat]);
    return { categoryId: newCatId, subcategoryId: targetSubId };
  };

  const handlePublishExtractedProducts = ({
    savedBrochure,
    draftsToProcess,
  }: {
    savedBrochure: Brochure;
    draftsToProcess: ExtractedBrochureProductDraft[];
    isRevisionUpdate: boolean;
  }): { createdCount: number; updatedCount: number } => {
    const now = new Date().toISOString();

    // 1. Upsert brochure in brochures library
    setBrochures((prev) => {
      const exists = prev.some((b) => b.id === savedBrochure.id);
      if (exists) {
        return prev.map((b) => (b.id === savedBrochure.id ? savedBrochure : b));
      }
      return [savedBrochure, ...prev];
    });

    let createdCount = 0;
    let updatedCount = 0;
    const newlyLinkedProductIds: string[] = [];

    // Compute starting GP index
    let maxGpNum = products.reduce((max, p) => {
      const m = p.id.match(/GP-(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0);

    const updatedProductsMap = new Map<string, GalleryProduct>();
    products.forEach((p) => updatedProductsMap.set(p.id, p));

    const newProductsToPrepend: GalleryProduct[] = [];

    draftsToProcess.forEach((draft) => {
      if (draft.duplicateAction === 'skip') return;

      const supName = savedBrochure.supplierName || 'Supplier';
      const supRate = draft.supplierRate ?? 0;
      const retRate = draft.retailRate ?? 0;
      const wholeRate = draft.wholesaleRate ?? 0;
      const purRate = draft.purchaseRate ?? 0;

      // Updating existing product or supplier rate: NEVER overwrite existing verified retail/wholesale/purchase rates!
      if (
        draft.duplicateAction === 'update_supplier_rate_only' &&
        draft.matchedExistingProductId &&
        updatedProductsMap.has(draft.matchedExistingProductId)
      ) {
        const existing = updatedProductsMap.get(draft.matchedExistingProductId)!;
        const supMapEntry = {
          id: `supmap-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          supplierName: supName,
          supplierCode: draft.productCode || existing.sku,
          supplierRate: supRate > 0 ? supRate : existing.supplierRate || 0,
          currency: draft.currency || 'INR',
          sourceBrochureId: savedBrochure.id,
          sourceBrochureTitle: savedBrochure.title,
          pageNumber: draft.pageNumber,
          lastUpdatedAt: now,
          notes: 'Updated supplier rate from brochure (selling price preserved)',
        };

        const prevSupMappings = existing.supplierMappings || [];
        const existingSupIdx = prevSupMappings.findIndex(
          (m) =>
            m.supplierName.toLowerCase() === supName.toLowerCase() &&
            (!draft.productCode ||
              (m.supplierCode || '').toLowerCase() === draft.productCode.toLowerCase())
        );
        const nextSupMappings =
          existingSupIdx >= 0
            ? prevSupMappings.map((m, idx) =>
                idx === existingSupIdx ? { ...m, ...supMapEntry, id: m.id } : m
              )
            : [...prevSupMappings, supMapEntry];

        const prevRefs = existing.sourceBrochures || [];
        const hasRef = prevRefs.some(
          (r) =>
            r.brochureId === savedBrochure.id && r.pageNumber === draft.pageNumber
        );
        const nextRefs = hasRef
          ? prevRefs
          : [
              ...prevRefs,
              {
                brochureId: savedBrochure.id,
                brochureTitle: savedBrochure.title,
                supplierName: supName,
                pageNumber: draft.pageNumber,
                extractedAt: now,
              },
            ];

        const pageCaption = `${savedBrochure.title} · p.${draft.pageNumber}`;
        const prevImages = existing.images || [];
        const alreadyHasPageImg = prevImages.some(
          (im) => im.caption === pageCaption
        );
        const nextImages =
          draft.croppedImageDataUrl && !alreadyHasPageImg
            ? [
                ...prevImages,
                {
                  id: `img-ext-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  dataUrl: draft.croppedImageDataUrl,
                  caption: pageCaption,
                  isCover: prevImages.length === 0,
                },
              ]
            : prevImages;

        const nextManualBrochureIds = existing.manualBrochureIds.includes(savedBrochure.id)
          ? existing.manualBrochureIds
          : [...existing.manualBrochureIds, savedBrochure.id];

        updatedProductsMap.set(existing.id, {
          ...existing,
          supplierRate: supRate > 0 ? supRate : existing.supplierRate,
          supplierMappings: nextSupMappings,
          sourceBrochures: nextRefs,
          images: nextImages,
          manualBrochureIds: nextManualBrochureIds,
          updatedAt: now,
        });
        newlyLinkedProductIds.push(existing.id);
        updatedCount += 1;
        return;
      }

      // Create brand-new GalleryProduct
      maxGpNum += 1;
      const newProdId = `GP-${String(maxGpNum).padStart(3, '0')}`;
      const colorsList = draft.colors.length > 0 ? draft.colors : [];
      const fallbackRetail =
        retRate > 0
          ? retRate
          : supRate > 0
          ? Math.round(supRate * 1.45)
          : 0;

      const generatedVariants: ProductVariantRate[] = [];
      if (draft.size.trim() || colorsList.length > 0) {
        const targetColors = colorsList.length > 0 ? colorsList : ['Standard'];
        targetColors.forEach((clr, idx) => {
          generatedVariants.push({
            id: `var-${newProdId}-${idx + 1}`,
            size: draft.size.trim() || 'Standard',
            color: clr,
            supplierRate: supRate > 0 ? supRate : undefined,
            purchaseRate: purRate > 0 ? purRate : undefined,
            retailRate: fallbackRetail,
            wholesaleRate: wholeRate > 0 ? wholeRate : undefined,
            gstPercent: draft.gstPercent,
            taxInclusive: draft.taxInclusive,
          });
        });
      }

      const newProduct: GalleryProduct = {
        id: newProdId,
        name: draft.productName.trim() || `Brochure Item p.${draft.pageNumber}`,
        sku: draft.productCode.trim() || `GN-${String(maxGpNum).padStart(3, '0')}`,
        categoryId: draft.mappedCategoryId || categories[0]?.id || '',
        subcategoryId:
          draft.mappedSubcategoryId || categories[0]?.subcategories[0]?.id || '',
        variety: draft.variety.trim(),
        size: draft.size.trim(),
        availableColors: colorsList,
        description:
          draft.description.trim() ||
          `Extracted from ${savedBrochure.title} (Page ${draft.pageNumber}).`,
        price: fallbackRetail > 0 ? fallbackRetail : undefined,
        supplierRate: supRate > 0 ? supRate : undefined,
        purchaseRate: purRate > 0 ? purRate : undefined,
        wholesaleRate: wholeRate > 0 ? wholeRate : undefined,
        retailRate: fallbackRetail > 0 ? fallbackRetail : undefined,
        gstPercent: draft.gstPercent,
        taxInclusive: draft.taxInclusive,
        approvalStatus: draft.approvalStatus,
        isHidden: false,
        uncertainFields: draft.uncertainFields,
        variants: generatedVariants.length > 0 ? generatedVariants : undefined,
        supplierMappings: [
          {
            id: `supmap-${newProdId}-1`,
            supplierName: supName,
            supplierCode: draft.productCode.trim() || undefined,
            supplierRate: supRate,
            currency: draft.currency || 'INR',
            sourceBrochureId: savedBrochure.id,
            sourceBrochureTitle: savedBrochure.title,
            pageNumber: draft.pageNumber,
            lastUpdatedAt: now,
          },
        ],
        sourceBrochures: [
          {
            brochureId: savedBrochure.id,
            brochureTitle: savedBrochure.title,
            supplierName: supName,
            pageNumber: draft.pageNumber,
            extractedAt: now,
          },
        ],
        availability: 'In Stock',
        tags: [
          draft.suggestedMainCategory.toLowerCase(),
          draft.suggestedSubcategory.toLowerCase(),
          ...colorsList.map((c) => c.toLowerCase()),
        ].filter(Boolean),
        images: draft.croppedImageDataUrl
          ? [
              {
                id: `img-${newProdId}-1`,
                dataUrl: draft.croppedImageDataUrl,
                caption: `${savedBrochure.title} · p.${draft.pageNumber}`,
                isCover: true,
              },
            ]
          : [],
        manualBrochureIds: [savedBrochure.id],
        createdAt: now,
        updatedAt: now,
      };

      newProductsToPrepend.push(newProduct);
      newlyLinkedProductIds.push(newProdId);
      createdCount += 1;
    });

    setProducts([
      ...newProductsToPrepend,
      ...products.map((p) => updatedProductsMap.get(p.id) || p),
    ]);

    if (newlyLinkedProductIds.length > 0) {
      setScopeLinks((prev) => {
        const existing = prev.find((l) => l.brochureId === savedBrochure.id);
        if (existing) {
          return prev.map((l) =>
            l.brochureId === savedBrochure.id
              ? {
                  ...l,
                  productIds: Array.from(
                    new Set([...l.productIds, ...newlyLinkedProductIds])
                  ),
                }
              : l
          );
        }
        return [
          ...prev,
          {
            brochureId: savedBrochure.id,
            categoryIds: [],
            subcategoryIds: [],
            productIds: newlyLinkedProductIds,
          },
        ];
      });
    }

    setCollectionToast(
      `Published ${createdCount} new & updated ${updatedCount} existing product(s) from ${savedBrochure.title}`
    );
    setTimeout(() => setCollectionToast(null), 5000);

    return { createdCount, updatedCount };
  };

  // --- Category & Subcategory Manager Handlers ---
  const handleAddMainCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const newCat: GalleryCategory = {
      id: `cat-${Date.now()}`,
      name: trimmed,
      order: categories.length + 1,
      isHidden: false,
      subcategories: [],
    };
    setCategories((prev) => [...prev, newCat]);
    setNewCatName('');
  };

  const handleMoveCategory = (catId: string, dir: -1 | 1) => {
    const ordered = [...sortedCategories];
    const idx = ordered.findIndex((c) => c.id === catId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ordered.length) return;
    [ordered[idx], ordered[targetIdx]] = [ordered[targetIdx], ordered[idx]];
    setCategories(ordered.map((c, i) => ({ ...c, order: i + 1 })));
  };

  const handleAddSubcategory = (catId: string) => {
    const name = (newSubNamesByCat[catId] || '').trim();
    if (!name) return;
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== catId) return c;
        return {
          ...c,
          subcategories: [
            ...c.subcategories,
            {
              id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
              name,
              order: c.subcategories.length + 1,
              isHidden: false,
            },
          ],
        };
      })
    );
    setNewSubNamesByCat((prev) => ({ ...prev, [catId]: '' }));
  };

  const handleMoveSubcategory = (catId: string, subId: string, dir: -1 | 1) => {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== catId) return c;
        const subs = [...c.subcategories].sort((a, b) => a.order - b.order);
        const idx = subs.findIndex((s) => s.id === subId);
        const target = idx + dir;
        if (idx < 0 || target < 0 || target >= subs.length) return c;
        [subs[idx], subs[target]] = [subs[target], subs[idx]];
        return {
          ...c,
          subcategories: subs.map((s, i) => ({ ...s, order: i + 1 })),
        };
      })
    );
  };

  // --- Brochure Scope Linking Helpers ---
  const activeMatchingBrochure = useMemo(
    () => brochures.find((b) => b.id === matchingBrochureId) || brochures[0] || null,
    [brochures, matchingBrochureId]
  );

  const activeBrochureScope = useMemo(() => {
    if (!activeMatchingBrochure) {
      return { brochureId: '', categoryIds: [], subcategoryIds: [], productIds: [] };
    }
    return (
      scopeLinks.find((l) => l.brochureId === activeMatchingBrochure.id) || {
        brochureId: activeMatchingBrochure.id,
        categoryIds: [],
        subcategoryIds: [],
        productIds: [],
      }
    );
  }, [activeMatchingBrochure, scopeLinks]);

  const toggleBrochureScopeItem = (
    field: 'categoryIds' | 'subcategoryIds' | 'productIds',
    targetId: string
  ) => {
    if (!activeMatchingBrochure) return;
    setScopeLinks((prev) => {
      const exists = prev.find((l) => l.brochureId === activeMatchingBrochure.id);
      const current: BrochureScopeLink = exists || {
        brochureId: activeMatchingBrochure.id,
        categoryIds: [],
        subcategoryIds: [],
        productIds: [],
      };
      const hasVal = current[field].includes(targetId);
      const updated: BrochureScopeLink = {
        ...current,
        [field]: hasVal
          ? current[field].filter((x) => x !== targetId)
          : [...current[field], targetId],
      };
      return exists
        ? prev.map((l) => (l.brochureId === activeMatchingBrochure.id ? updated : l))
        : [...prev, updated];
    });
  };

  const toggleCollectionPageRef = (brochure: Brochure, pageNumber: number) => {
    setCollectionPageRefs((prev) => {
      const exists = prev.some(
        (r) => r.brochureId === brochure.id && r.pageNumber === pageNumber
      );
      if (exists) {
        return prev.filter(
          (r) => !(r.brochureId === brochure.id && r.pageNumber === pageNumber)
        );
      }
      return [
        ...prev,
        { brochureId: brochure.id, brochureTitle: brochure.title, pageNumber },
      ];
    });
  };

  // --- Customer Collection & Share Handlers ---
  const handlePrepareShare = (channel: CustomerCollectionShare['channel']) => {
    if (selectedProductIds.length === 0) return;

    let customerName = shareCustomerName.trim();
    let customerMobile = shareCustomerMobile.trim();
    let linkedReqId: string | undefined;

    if (shareAssignmentMode === 'existing') {
      const req = requirements.find((r) => r.id === shareRequirementId);
      if (!req) return;
      customerName = req.customerName;
      customerMobile = req.mobileNumber;
      linkedReqId = req.id;
    } else if (!customerName) {
      customerName = 'Walk-in Customer';
    }

    const nextNum =
      shares.reduce((max, s) => {
        const m = s.id.match(/COL-(\d+)/);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 0) + 1;
    const newId = `COL-${String(nextNum).padStart(3, '0')}`;
    const slug = `${customerName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${nextNum}`;

    const filteredImageMap: Record<string, string[]> = {};
    selectedProductIds.forEach((pid) => {
      const prod = products.find((p) => p.id === pid);
      if (prod) {
        filteredImageMap[pid] = getSelectedImagesForProduct(prod).map((im) => im.id);
      }
    });

    const newShare: CustomerCollectionShare = {
      id: newId,
      shareCode: slug,
      customerName,
      customerMobile,
      customerEmail: shareCustomerEmail.trim() || undefined,
      projectName: shareProjectName.trim() || undefined,
      linkedRequirementId: linkedReqId,
      productIds: [...selectedProductIds],
      selectedImageIdsByProduct: filteredImageMap,
      selectedVariantsByProduct: { ...selectedVariantsByProduct },
      brochurePageRefs: [...collectionPageRefs],
      includePrices: shareIncludePrices,
      priceDisplayMode,
      customPricesByProduct:
        priceDisplayMode === 'custom' ? { ...customPricesByProduct } : undefined,
      channel,
      selectedByCustomerProductIds: [],
      notes: shareNotes.trim() || undefined,
      sharedAt: new Date().toISOString(),
    };

    setShares((prev) => [newShare, ...prev]);
    setPreparedShare(newShare);
    setCollectionToast(
      `Collection ${newId} prepared (${selectedImagesPayload.length} selected photo${
        selectedImagesPayload.length === 1 ? '' : 's'
      }) for ${customerName}`
    );
    setTimeout(() => setCollectionToast(null), 4000);
    return newShare;
  };

  const getShareUrl = (share: CustomerCollectionShare) => {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}?collection=${encodeURIComponent(share.shareCode)}`;
  };

  const getBrochureShareUrl = (brochureId: string, pageNumber?: number) => {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}?brochure=${encodeURIComponent(brochureId)}${
      pageNumber ? `&page=${pageNumber}` : ''
    }`;
  };

  const getProductShareUrl = (productId: string) => {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}?product=${encodeURIComponent(productId)}`;
  };

  const copyTextWithFallback = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  };

  const buildWhatsAppMessageTemplate = (params: {
    customerName: string;
    activeProds: GalleryProduct[];
    shareObj?: CustomerCollectionShare;
    notes?: string;
  }) => {
    const nextNum =
      shares.reduce((max, s) => {
        const m = s.id.match(/COL-(\d+)/);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 0) + 1;
    const previewSlug = `${params.customerName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-${nextNum}`;
    const collectionLink = params.shareObj
      ? getShareUrl(params.shareObj)
      : `${window.location.origin}${
          window.location.pathname
        }?collection=${encodeURIComponent(previewSlug)}`;

    const totalPhotos = params.activeProds.reduce(
      (sum, p) => sum + getSelectedImagesForProduct(p).length,
      0
    );

    const productBlocks = params.activeProds.map((p, idx) => {
      const { catName, subName } = getCategoryLabels(p);
      const chosenImgs = getSelectedImagesForProduct(p);
      const selVar = selectedVariantsByProduct[p.id];
      const varLabel = [
        selVar?.size || p.size,
        selVar?.color || p.availableColors[0],
      ]
        .filter(Boolean)
        .join(' · ');
      const unitPrice = shareIncludePrices ? getCustomerSharePrice(p) : undefined;
      const matchedBrochures = getMatchingBrochuresForProduct(
        p,
        brochures,
        scopeLinks
      );

      const imageCaptions = chosenImgs
        .map((im, i) => im.caption || `Photo ${i + 1}`)
        .join(', ');

      const brochureLines = matchedBrochures.slice(0, 2).map(({ brochure }) => {
        const sourceRef = p.sourceBrochures?.find(
          (sr) => sr.brochureId === brochure.id
        );
        const targetPage =
          sourceRef?.pageNumber || brochure.pages[0]?.pageNumber || 1;
        return `   📄 Brochure (${brochure.title}, p.${targetPage}): ${getBrochureShareUrl(
          brochure.id,
          targetPage
        )}`;
      });

      return [
        `🪴 *${idx + 1}. ${p.name}* (${p.sku})`,
        `   🏷️ ${catName}${subName ? ` › ${subName}` : ''}${
          varLabel ? ` | 📏 ${varLabel}` : ''
        }${p.variety ? ` | 🌱 ${p.variety}` : ''}`,
        unitPrice !== undefined && unitPrice > 0
          ? `   💰 Price: *${formatRupee(unitPrice)}*`
          : null,
        `   🔗 Product Link: ${getProductShareUrl(p.id)}`,
        `   📸 Selected Photos (${chosenImgs.length}): ${imageCaptions}`,
        ...brochureLines,
      ]
        .filter(Boolean)
        .join('\n');
    });

    return [
      `🌿 *Grow Naturals — Curated Product Selection*`,
      `👋 Hello *${params.customerName}*${
        shareProjectName.trim() ? `, here is your shortlisted catalogue for *${shareProjectName.trim()}*` : ''
      }!`,
      `✨ We've handpicked *${params.activeProds.length} product(s)* & *${totalPhotos} photo(s)* for your review:`,
      '',
      ...productBlocks,
      '',
      `🖼️ *View All Photos & Interactive Shortlist:*`,
      collectionLink,
      params.notes?.trim() ? `\n📝 *Note:* ${params.notes.trim()}` : null,
      '',
      `👉 *Next Steps:* Reply to this message with your preferred product numbers & quantities (or tap the gallery link above to shortlist items) so we can share final availability & delivery timelines! 💬🌱`,
    ]
      .filter((line) => line !== null)
      .join('\n');
  };

  const handleCopyWhatsAppTemplate = async (params: {
    customerName: string;
    activeProds: GalleryProduct[];
    notes?: string;
  }) => {
    if (params.activeProds.length === 0) return;
    const savedShare = preparedShare || handlePrepareShare('WhatsApp');
    const formattedMessage = buildWhatsAppMessageTemplate({
      customerName: savedShare?.customerName || params.customerName,
      activeProds: params.activeProds,
      shareObj: savedShare,
      notes: params.notes,
    });

    await copyTextWithFallback(formattedMessage);
    setCopiedWhatsAppTemplate(true);
    setTimeout(() => setCopiedWhatsAppTemplate(false), 2400);
    setCollectionToast(
      `WhatsApp template copied for ${savedShare?.customerName || params.customerName}!`
    );
    setTimeout(() => setCollectionToast(null), 4000);
  };

  const handleQuickWhatsAppShare = async (params: {
    customerName: string;
    customerMobile: string;
    activeProds: GalleryProduct[];
    notes?: string;
  }) => {
    if (params.activeProds.length === 0) return;
    const savedShare = preparedShare || handlePrepareShare('WhatsApp');
    const formattedMessage = buildWhatsAppMessageTemplate({
      customerName: savedShare?.customerName || params.customerName,
      activeProds: params.activeProds,
      shareObj: savedShare,
      notes: params.notes,
    });

    await copyTextWithFallback(formattedMessage);

    const cleanPhone = params.customerMobile
      ? `91${params.customerMobile.replace(/\D/g, '')}`
      : '';
    const waAnchor = document.createElement('a');
    waAnchor.href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
      formattedMessage
    )}`;
    waAnchor.target = '_blank';
    waAnchor.rel = 'noreferrer';
    waAnchor.click();

    setIsShareMethodModalOpen(false);
    setCollectionToast(
      `WhatsApp Share opened & message template copied for ${
        savedShare?.customerName || params.customerName
      }`
    );
    setTimeout(() => setCollectionToast(null), 5000);
  };

  const handleDownloadCollectionImages = (
    items: { product: GalleryProduct; image: GalleryProductImage }[]
  ) => {
    items.forEach(({ product, image }, idx) => {
      if (!image?.dataUrl) return;
      const safeCaption = (image.caption || `photo-${idx + 1}`)
        .replace(/[^a-z0-9]+/gi, '_')
        .replace(/^_|_$/g, '');
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = image.dataUrl;
        a.download = `${product.sku || product.id}-${product.name.replace(
          /\s+/g,
          '_'
        )}-${safeCaption}.jpg`;
        a.click();
      }, idx * 200);
    });
  };

  const handleSendSelectedImagesToCustomer = async (
    items: { product: GalleryProduct; image: GalleryProductImage }[],
    whatsappText: string,
    customerMobile: string
  ) => {
    if (items.length === 0) return;
    handlePrepareShare('WhatsApp');

    // Convert selected product images into File objects for Web Share API (works directly with WhatsApp on mobile/PWA & modern browsers)
    try {
      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const { product, image } = items[i];
        const res = await fetch(image.dataUrl);
        const blob = await res.blob();
        const ext = blob.type.includes('png') ? 'png' : 'jpg';
        const safeName = `${product.name.replace(/[^a-z0-9]+/gi, '_')}-${i + 1}.${ext}`;
        files.push(new File([blob], safeName, { type: blob.type || 'image/jpeg' }));
      }

      const navShare = navigator as Navigator & {
        canShare?: (data: { files?: File[]; text?: string; title?: string }) => boolean;
      };
      if (navShare.share && navShare.canShare && navShare.canShare({ files })) {
        await navShare.share({
          files,
          title: 'Grow Naturals Product Images',
          text: whatsappText,
        });
        setCollectionToast(
          `Shared ${files.length} selected product image(s) directly`
        );
        setTimeout(() => setCollectionToast(null), 4000);
        return;
      }
    } catch (err) {
      // User cancelled native share sheet or browser blocked file share -> fallback below
      if ((err as Error)?.name === 'AbortError') return;
    }

    // Desktop / iFrame fallback: download all selected images + copy WhatsApp summary + open WhatsApp chat
    handleDownloadCollectionImages(items);
    try {
      await navigator.clipboard.writeText(whatsappText);
    } catch {
      // ignore
    }
    const cleanPhone = customerMobile ? `91${customerMobile.replace(/\D/g, '')}` : '';
    const waAnchor = document.createElement('a');
    waAnchor.href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappText)}`;
    waAnchor.target = '_blank';
    waAnchor.rel = 'noreferrer';
    waAnchor.click();

    setCollectionToast(
      `Downloaded ${items.length} selected image(s) & opened WhatsApp — attach the downloaded photos in chat`
    );
    setTimeout(() => setCollectionToast(null), 5000);
  };

  const handleSendSelectedImagesViaEmail = async (
    items: { product: GalleryProduct; image: GalleryProductImage }[],
    customerName: string,
    customerEmail: string
  ) => {
    if (items.length === 0) return;
    const savedShare = handlePrepareShare('Email');
    const selectedProds = products.filter((p) => selectedProductIds.includes(p.id));
    const shareUrl = savedShare ? getShareUrl(savedShare) : '';

    const subject = `Grow Naturals — Curated Product Images (${items.length} photos) for ${customerName}`;
    const bodyLines = [
      `Hello ${customerName},`,
      '',
      `Please find your selected Grow Naturals product images (${items.length} photos across ${selectedProds.length} products):`,
      '',
      ...selectedProds.map((p, i) => {
        const chosenCount = getSelectedImagesForProduct(p).length;
        const unitPrice = getCustomerSharePrice(p);
        const selVar = selectedVariantsByProduct[p.id];
        const varLabel = [selVar?.size || p.size, selVar?.color]
          .filter(Boolean)
          .join(' · ');
        const priceText =
          unitPrice !== undefined && unitPrice > 0
            ? ` — ${formatRupee(unitPrice)}`
            : '';
        return `${i + 1}. ${p.name} (${varLabel || p.sku})${priceText} [${chosenCount} photo${
          chosenCount === 1 ? '' : 's'
        }]`;
      }),
      '',
      shareUrl ? `View interactive product gallery: ${shareUrl}` : null,
      shareNotes ? `Note: ${shareNotes}` : null,
      '',
      'Warm regards,',
      'Grow Naturals',
    ]
      .filter((line) => line !== null)
      .join('\n');

    // Download the selected image files so the user can attach them directly in the email draft
    handleDownloadCollectionImages(items);

    const mailAnchor = document.createElement('a');
    mailAnchor.href = `mailto:${encodeURIComponent(
      customerEmail.trim()
    )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines)}`;
    mailAnchor.click();

    setIsShareMethodModalOpen(false);
    setCollectionToast(
      `Opened Email draft & downloaded ${items.length} selected image(s) to attach`
    );
    setTimeout(() => setCollectionToast(null), 5000);
  };

  const handleSyncCollectionToRequirement = (
    share: CustomerCollectionShare,
    productIdsToSync: string[],
    alsoDownloadQuotationPdf = false
  ) => {
    const targetProducts = products.filter((p) => productIdsToSync.includes(p.id));
    if (targetProducts.length === 0) return;

    const reqId = syncGalleryCollectionToRequirements({
      customerName: share.customerName,
      customerMobile: share.customerMobile,
      projectName: share.projectName,
      linkedRequirementId: share.linkedRequirementId,
      products: targetProducts,
      selectedImageIdsByProduct:
        share.selectedImageIdsByProduct || selectedImageIdsByProduct,
      selectedVariantsByProduct:
        share.selectedVariantsByProduct || selectedVariantsByProduct,
      customPricesByProduct:
        share.customPricesByProduct ||
        (priceDisplayMode === 'custom' ? customPricesByProduct : undefined),
      allBrochures: brochures,
      scopeLinks,
    });

    const updatedReqs = loadRequirements();
    setRequirements(updatedReqs);

    const now = new Date().toISOString();
    setShares((prev) =>
      prev.map((s) =>
        s.id === share.id
          ? {
              ...s,
              linkedRequirementId: reqId,
              selectedByCustomerProductIds: productIdsToSync,
              syncedToRequirementsAt: now,
            }
          : s
      )
    );

    if (activeCustomerCollection?.id === share.id) {
      setActiveCustomerCollection((prev) =>
        prev
          ? {
              ...prev,
              linkedRequirementId: reqId,
              selectedByCustomerProductIds: productIdsToSync,
              syncedToRequirementsAt: now,
            }
          : null
      );
    }

    if (alsoDownloadQuotationPdf) {
      const reqObj = updatedReqs.find((r) => r.id === reqId);
      if (reqObj) exportRequirementPdf(reqObj);
    }

    setCollectionToast(
      `Added ${targetProducts.length} product(s) to Customer Requirement ${reqId}`
    );
    setTimeout(() => setCollectionToast(null), 4000);
  };

  const formSelectedCategory = useMemo(
    () => categories.find((c) => c.id === formCategoryId) || categories[0],
    [categories, formCategoryId]
  );

  const formAutoMatchedBrochures = useMemo(() => {
    return getMatchingBrochuresForProduct(
      {
        id: editingProductId || 'NEW',
        categoryId: formCategoryId,
        subcategoryId: formSubcategoryId,
        manualBrochureIds: formManualBrochureIds,
      },
      brochures,
      scopeLinks
    );
  }, [
    editingProductId,
    formCategoryId,
    formSubcategoryId,
    formManualBrochureIds,
    brochures,
    scopeLinks,
  ]);

  const tabItems: {
    id: GalleryTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Product Gallery', icon: Images, badge: products.length },
    {
      id: 'photo-matcher',
      label: 'Add Images Later',
      icon: Upload,
      badge: kpis.needsPhotoCount > 0 ? kpis.needsPhotoCount : undefined,
    },
    {
      id: 'brochure-matching',
      label: 'Brochure Matching',
      icon: BookOpen,
      badge: brochures.length,
    },
    {
      id: 'share-collection',
      label: 'Customer Collection',
      icon: Share2,
      badge: selectedProductIds.length,
    },
    { id: 'history', label: 'Sharing History', icon: History, badge: shares.length },
  ];

  const draftInvoiceCount = useMemo(
    () => loadPurchaseInvoices().filter((i) => i.status === 'Draft Review').length,
    [products]
  );
  const totalBatchesCount = useMemo(() => loadPurchaseBatches().length, [products]);

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto pb-12">
      <ProductOperationsHeader
        currentScreen="product-gallery"
        title="Product Gallery & Customer Catalogues"
        subtitle="Attach product photos later by matching code, name, size, and variety; assign categories; keep draft items hidden until ready; and share curated collections."
        draftInvoiceCount={draftInvoiceCount}
        totalProductsCount={products.length}
        totalBatchesCount={totalBatchesCount}
        needsPhotoCount={kpis.needsPhotoCount}
        rightActions={
          <>
            <button
              type="button"
              onClick={() => setActiveTabView('photo-matcher')}
              className={`${NEUTRAL_PILL_BTN} px-3.5 py-2 font-bold text-[#1e1e24] flex items-center gap-1.5 shrink-0`}
            >
              <Upload className="w-3.5 h-3.5 text-[#1d5235]" />
              <span>
                Add Images Later
                {kpis.needsPhotoCount > 0 ? ` (${kpis.needsPhotoCount})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTabView('smart-upload')}
              className={`${MINT_PILL_BTN} px-3.5 py-2 text-xs flex items-center gap-1.5 shrink-0`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1d5235]" />
              <span>Upload Brochure</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTabView('share-collection')}
              className={`${NEUTRAL_PILL_BTN} bg-white px-3.5 py-2 font-bold text-[#1e1e24] flex items-center gap-1.5 shrink-0 tabular-nums`}
            >
              <Share2 className="w-3.5 h-3.5 text-[#1d5235]" />
              <span>Share ({selectedProductIds.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                resetProductForm();
                setActiveTabView('product-form');
              }}
              className={`${DARK_CTA_PILL} flex items-center gap-1.5 shrink-0`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </>
        }
      />

      {/* Horizontal Sub-Navigation Tabs */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
        style={{ scrollbarWidth: 'none' }}
      >
        {tabItems.map((t) => {
          const Icon = t.icon;
          const isActive = activeTabView === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTabView(t.id)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 border ${
                isActive
                  ? 'bg-[#111115] text-white border-[#111115] shadow-2xs'
                  : 'bg-white text-[#57534e] border-[#ebe4d8] hover:bg-[#faf7f2] hover:text-[#1e1e24]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#bee2cc]' : ''}`} />
              <span>{t.label}</span>
              {t.badge !== undefined && (
                <span
                  className={`text-[10px] font-extrabold tabular-nums ${
                    isActive ? 'text-[#bee2cc]' : 'text-[#78716c]'
                  }`}
                >
                  ({t.badge})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {collectionToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs font-bold text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{collectionToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('customer-requirements')}
            className="underline text-emerald-800 whitespace-nowrap"
          >
            Open Customer Requirements
          </button>
        </div>
      )}

      {/* ADD IMAGES LATER & SMART PHOTO MATCHER */}
      {activeTabView === 'photo-matcher' && (
        <PhotoMatcherView
          products={products}
          categories={categories}
          onAttachPhotosToProducts={handleAttachMatchedPhotos}
          onBackToGallery={() => setActiveTabView('dashboard')}
        />
      )}

      {/* SMART BROCHURE UPLOAD TO GALLERY WORKFLOW */}
      {activeTabView === 'smart-upload' && (
        <SmartBrochureUploadView
          brochures={brochures}
          categories={categories}
          existingProducts={products}
          onCreateCategoryAndSubcategory={handleCreateCategoryAndSubcategoryFromAi}
          onPublishExtractedProducts={handlePublishExtractedProducts}
          onCancelToGallery={() => setActiveTabView('dashboard')}
          onGoToCustomerShare={() => setActiveTabView('share-collection')}
        />
      )}

      {/* 1. GALLERY DASHBOARD */}
      {activeTabView === 'dashboard' && (
        <div className="space-y-5">
          {/* Pastel KPI Overview Strip */}
          <div className={`${KPI_STRIP_WRAPPER} grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5`}>
            <div className={`${PASTEL_KPI_THEMES.cream.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2.5`}>
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center`}>
                  <Layers className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title}`}>Products</div>
                <div className={`text-2xl sm:text-[26px] font-black ${PASTEL_KPI_THEMES.cream.value} tracking-tight mt-0.5 tabular-nums leading-tight`}>
                  {kpis.totalProducts}
                </div>
                <div className={`text-[11px] font-medium ${PASTEL_KPI_THEMES.cream.sub} mt-1`}>
                  {kpis.needsReviewCount > 0
                    ? `${kpis.needsReviewCount} pending verification`
                    : `${kpis.totalImages} verified photos`}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowLowStockOnly((v) => !v)}
              className={`text-left cursor-pointer p-4 rounded-[20px] border transition-all flex flex-col justify-between gap-2.5 ${
                showLowStockOnly
                  ? 'bg-[#fde7c6] border-[#d97706] ring-2 ring-[#fcd34d]'
                  : kpis.lowStockCount > 0
                  ? 'bg-[#fdf0e8] hover:bg-[#fbe6d9] border-[#f2d6c4]'
                  : 'bg-[#e9f7ee] hover:bg-[#ddf3e5] border-[#c3e6cf]'
              }`}
              title="Click to filter items below minimum stock threshold"
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-8 h-8 rounded-full bg-white border shadow-2xs flex items-center justify-center ${
                    kpis.lowStockCount > 0
                      ? 'border-[#f2d6c4] text-[#b45309]'
                      : 'border-[#c3e6cf] text-[#1d5235]'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <ArrowUpRight
                  className={`w-3.5 h-3.5 ${
                    kpis.lowStockCount > 0 ? 'text-[#a85734]' : 'text-[#377853]'
                  }`}
                />
              </div>
              <div>
                <div
                  className={`text-xs font-semibold flex items-center justify-between gap-1 ${
                    kpis.lowStockCount > 0 ? 'text-[#7c2d12]' : 'text-[#1d5235]'
                  }`}
                >
                  <span>Low Stock Alerts</span>
                  {showLowStockOnly && (
                    <span className="text-[9px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-[#111115] text-white">
                      Active
                    </span>
                  )}
                </div>
                <div
                  className={`text-2xl sm:text-[26px] font-black tracking-tight mt-0.5 tabular-nums leading-tight ${
                    kpis.lowStockCount > 0 ? 'text-[#9a3412]' : 'text-[#122b1d]'
                  }`}
                >
                  {kpis.lowStockCount}
                </div>
                <div
                  className={`text-[11px] font-medium mt-1 ${
                    kpis.lowStockCount > 0 ? 'text-[#9a3412]/80' : 'text-[#286342]'
                  }`}
                >
                  {kpis.lowStockCount > 0
                    ? kpis.outOfStockCount > 0
                      ? `${kpis.outOfStockCount} out of stock · Click to filter`
                      : 'Below min threshold · Click to filter'
                    : 'All items above min threshold'}
                </div>
              </div>
            </button>

            <div
              onClick={() => setActiveTabView('categories')}
              className={`cursor-pointer ${PASTEL_KPI_THEMES.sky.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2.5`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center`}>
                  <FolderTree className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.sky.title}`}>Categories</div>
                <div className={`text-2xl sm:text-[26px] font-black ${PASTEL_KPI_THEMES.sky.value} tracking-tight mt-0.5 tabular-nums leading-tight`}>
                  {kpis.totalCategories}
                </div>
                <div className={`text-[11px] font-medium ${PASTEL_KPI_THEMES.sky.sub} mt-1`}>
                  {kpis.totalSubcategories} subcategories mapped
                </div>
              </div>
            </div>

            <div
              onClick={() => setActiveTabView('brochure-matching')}
              className={`cursor-pointer ${PASTEL_KPI_THEMES.mint.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2.5`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center`}>
                  <BookOpen className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.mint.title}`}>Brochures</div>
                <div className={`text-2xl sm:text-[26px] font-black ${PASTEL_KPI_THEMES.mint.value} tracking-tight mt-0.5 tabular-nums leading-tight`}>
                  {kpis.totalBrochures}
                </div>
                <div className={`text-[11px] font-medium ${PASTEL_KPI_THEMES.mint.sub} mt-1`}>
                  Linked to categories &amp; products
                </div>
              </div>
            </div>

            <div
              onClick={() => setActiveTabView('history')}
              className={`cursor-pointer ${PASTEL_KPI_THEMES.lavender.card} p-4 rounded-[20px] transition-colors flex flex-col justify-between gap-2.5`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.lavender.iconCircle} flex items-center justify-center`}>
                  <Share2 className="w-4 h-4" />
                </div>
                <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
              </div>
              <div>
                <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.lavender.title}`}>Shared Collections</div>
                <div className={`text-2xl sm:text-[26px] font-black ${PASTEL_KPI_THEMES.lavender.value} tracking-tight mt-0.5 tabular-nums leading-tight`}>
                  {kpis.totalShares}
                </div>
                <div className={`text-[11px] font-medium ${PASTEL_KPI_THEMES.lavender.sub} mt-1`}>
                  WhatsApp, PDF &amp; gallery links
                </div>
              </div>
            </div>
          </div>

          {/* Simplified Search, Filter & Auto-Sliding Category Bar */}
          <div className="bg-white p-3.5 sm:p-4 rounded-[22px] border border-[#ebe4d8] shadow-2xs space-y-2.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              <div
                ref={filterStripRef}
                onWheel={handleHorizontalWheel}
                className="flex items-center gap-2 flex-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scroll-smooth"
              >
                <div className="relative flex-1 min-w-[200px] max-w-xs shrink-0">
                  <Search className="w-3.5 h-3.5 text-[#78716c] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products, SKU, size..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[#ece5db] bg-[#faf7f2] focus:bg-white text-xs outline-none"
                  />
                </div>

                <select
                  value={selectedApprovalFilter}
                  onChange={(e) =>
                    setSelectedApprovalFilter(
                      e.target.value as 'ALL' | ProductApprovalStatus
                    )
                  }
                  className="px-3 py-1.5 rounded-full border border-[#ece5db] bg-[#faf7f2] text-xs font-bold text-[#262422] outline-none shrink-0"
                  title="Filter by verification status"
                >
                  <option value="ALL">All Status</option>
                  <option value="Published">Published</option>
                  <option value="Approved">Approved</option>
                  <option value="Needs Review">Needs Review</option>
                  <option value="Draft">Draft</option>
                </select>

                <select
                  value={selectedInvoiceIdFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedInvoiceIdFilter(val);
                    if (val !== 'ALL') setShowHiddenProducts(true);
                  }}
                  className={`px-3 py-1.5 rounded-full border text-xs font-bold outline-none max-w-[190px] shrink-0 ${
                    activeFilterInvoice
                      ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
                      : 'bg-[#faf7f2] border-[#ece5db] text-[#262422]'
                  }`}
                  title="Filter gallery as per purchase invoice"
                >
                  <option value="ALL">All Invoices</option>
                  {purchaseInvoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} · {inv.supplierName || 'Supplier'}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setShowLowStockOnly((v) => !v)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    showLowStockOnly
                      ? 'bg-[#fef3c7] border-[#f59e0b] text-[#92400e] ring-1 ring-[#fcd34d]'
                      : 'bg-[#faf7f2] hover:bg-[#f0ece5] border-[#ece5db] text-[#57534e]'
                  }`}
                  title="Show only products falling below their minimum stock threshold"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Low Stock ({kpis.lowStockCount})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowHiddenProducts((v) => !v)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    showHiddenProducts
                      ? 'bg-[#1e1e24] border-[#1e1e24] text-white'
                      : 'bg-[#faf7f2] hover:bg-[#f0ece5] border-[#ece5db] text-[#57534e]'
                  }`}
                  title="Toggle hidden products"
                >
                  {showHiddenProducts ? (
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>Hidden</span>
                </button>
              </div>

              {/* Compact Selection Actions */}
              {selectedProductIds.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden shrink-0">
                  <span className="px-2.5 py-1 rounded-full bg-[#faf7f2] border border-[#ece5db] text-[#262422] font-bold tabular-nums whitespace-nowrap">
                    {selectedProductIds.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setPdfBrochureProductIds([...selectedProductIds])}
                    className="px-3 py-1.5 rounded-full bg-[#1e1e24] hover:bg-black text-white font-bold flex items-center gap-1.5 whitespace-nowrap"
                    title="Download PDF brochure with or without retail/wholesale rates"
                  >
                    <Download className="w-3.5 h-3.5 text-[#fce5be]" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = products.filter((p) =>
                        selectedProductIds.includes(p.id)
                      );
                      setQuickWaShareTitle(
                        `Share ${chosen.length} Selected Product(s) on WhatsApp`
                      );
                      setQuickWaShareItems(mapGalleryProductsToShareItems(chosen));
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#166534] hover:bg-[#14532d] text-white font-bold flex items-center gap-1.5 whitespace-nowrap"
                    title="Share selected products on WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTabView('share-collection')}
                    className="px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1.5 whitespace-nowrap"
                    title="Create customer collection"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Collection</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsBulkEditOpen((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-full border font-bold flex items-center gap-1 whitespace-nowrap ${
                      isBulkEditOpen
                        ? 'bg-[#1e1e24] text-white border-[#1e1e24]'
                        : 'bg-[#faf7f2] hover:bg-[#f0ece5] text-[#262422] border-[#ece5db]'
                    }`}
                    title="Bulk edit selected products"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProductIds([]);
                      setSelectedImageIdsByProduct({});
                    }}
                    className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center shrink-0"
                    title="Clear selection"
                    aria-label="Clear selection"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Bulk Edit Drawer */}
            {isBulkEditOpen && selectedProductIds.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-[#faf7f2] border border-[#e7d3a3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 text-xs items-end">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Move Category
                  </label>
                  <select
                    value={bulkCategoryId}
                    onChange={(e) => {
                      setBulkCategoryId(e.target.value);
                      setBulkSubcategoryId('');
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-semibold outline-none"
                  >
                    <option value="">Keep existing</option>
                    {sortedCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Move Subcategory
                  </label>
                  <select
                    value={bulkSubcategoryId}
                    onChange={(e) => setBulkSubcategoryId(e.target.value)}
                    disabled={!bulkCategoryId}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-semibold outline-none disabled:opacity-50"
                  >
                    <option value="">Keep existing</option>
                    {(
                      categories.find((c) => c.id === bulkCategoryId)?.subcategories ||
                      []
                    ).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Approval Status
                  </label>
                  <select
                    value={bulkApprovalStatus}
                    onChange={(e) =>
                      setBulkApprovalStatus(
                        e.target.value as '' | ProductApprovalStatus
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-semibold outline-none"
                  >
                    <option value="">Keep existing</option>
                    <option value="Draft">Draft</option>
                    <option value="Needs Review">Needs Review</option>
                    <option value="Approved">Approved</option>
                    <option value="Published">Published</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Customer Visibility
                  </label>
                  <select
                    value={bulkVisibilityAction}
                    onChange={(e) =>
                      setBulkVisibilityAction(
                        e.target.value as 'unchanged' | 'show' | 'hide'
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-semibold outline-none"
                  >
                    <option value="unchanged">Keep existing</option>
                    <option value="show">Show in gallery</option>
                    <option value="hide">Hide from gallery</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Retail Rate Adjust %
                  </label>
                  <input
                    type="number"
                    value={bulkRateAdjustPct}
                    onChange={(e) => setBulkRateAdjustPct(e.target.value)}
                    placeholder="e.g. +10 or -5"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Min Stock Alert
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bulkMinThreshold}
                    onChange={(e) => setBulkMinThreshold(e.target.value)}
                    placeholder="Keep existing"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white outline-none tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyBulkEdit}
                  className="px-3.5 py-2 rounded-xl bg-[#1e1e24] hover:bg-black text-white font-bold whitespace-nowrap"
                >
                  Apply to {selectedProductIds.length} Item(s)
                </button>
              </div>
            )}

            {/* Main Category Slide Strip (Hidden Scrollbar + Automatic Slide Scroll) */}
            <div className="relative group/catstrip">
              {catScrollEdges.left && (
                <button
                  type="button"
                  aria-label="Slide categories left"
                  onMouseEnter={() => startAutoSlide(categoryStripRef.current, -1)}
                  onMouseLeave={stopAutoSlide}
                  onClick={() =>
                    categoryStripRef.current?.scrollBy({
                      left: -200,
                      behavior: 'smooth',
                    })
                  }
                  className="absolute left-0 top-0 bottom-0 z-10 pr-4 pl-1 bg-gradient-to-r from-white via-white/95 to-transparent flex items-center text-[#57534e] hover:text-[#1e1e24]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}

              <div
                ref={categoryStripRef}
                onScroll={(e) =>
                  updateStripEdges(e.currentTarget, setCatScrollEdges)
                }
                onWheel={handleHorizontalWheel}
                className="flex items-center gap-1.5 overflow-x-auto scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    setSelectedCategoryId('ALL');
                    setSelectedSubcategoryId('ALL');
                    scrollPillIntoCenter(e.currentTarget);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategoryId === 'ALL'
                      ? 'bg-[#1e1e24] text-white'
                      : 'bg-[#faf7f2] text-[#57534e] hover:bg-[#f0ece5]'
                  }`}
                >
                  All Products
                </button>
                {visibleCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={(e) => {
                      setSelectedCategoryId(cat.id);
                      setSelectedSubcategoryId('ALL');
                      scrollPillIntoCenter(e.currentTarget);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      selectedCategoryId === cat.id
                        ? 'bg-[#1e1e24] text-white'
                        : 'bg-[#faf7f2] text-[#57534e] hover:bg-[#f0ece5]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {catScrollEdges.right && (
                <button
                  type="button"
                  aria-label="Slide categories right"
                  onMouseEnter={() => startAutoSlide(categoryStripRef.current, 1)}
                  onMouseLeave={stopAutoSlide}
                  onClick={() =>
                    categoryStripRef.current?.scrollBy({
                      left: 200,
                      behavior: 'smooth',
                    })
                  }
                  className="absolute right-0 top-0 bottom-0 z-10 pl-4 pr-1 bg-gradient-to-l from-white via-white/95 to-transparent flex items-center text-[#57534e] hover:text-[#1e1e24]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Subcategory Slide Strip (Hidden Scrollbar + Automatic Slide Scroll) */}
            {activeCategoryObj && (
              <div className="relative pt-2 border-t border-[#f4efe8]">
                {subScrollEdges.left && (
                  <button
                    type="button"
                    aria-label="Slide subcategories left"
                    onMouseEnter={() => startAutoSlide(subcategoryStripRef.current, -1)}
                    onMouseLeave={stopAutoSlide}
                    onClick={() =>
                      subcategoryStripRef.current?.scrollBy({
                        left: -180,
                        behavior: 'smooth',
                      })
                    }
                    className="absolute left-0 top-2 bottom-0 z-10 pr-4 pl-1 bg-gradient-to-r from-white via-white/95 to-transparent flex items-center text-[#57534e] hover:text-[#1e1e24]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                )}

                <div
                  ref={subcategoryStripRef}
                  onScroll={(e) =>
                    updateStripEdges(e.currentTarget, setSubScrollEdges)
                  }
                  onWheel={handleHorizontalWheel}
                  className="flex items-center gap-1.5 overflow-x-auto scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      setSelectedSubcategoryId('ALL');
                      scrollPillIntoCenter(e.currentTarget);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                      selectedSubcategoryId === 'ALL'
                        ? 'bg-[#fae4be] text-[#3c2a1d]'
                        : 'bg-[#faf7f2] text-[#57534e] hover:bg-[#f0ece5]'
                    }`}
                  >
                    All {activeCategoryObj.name}
                  </button>
                  {activeCategoryObj.subcategories
                    .filter((s) => !s.isHidden)
                    .sort((a, b) => a.order - b.order)
                    .map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={(e) => {
                          setSelectedSubcategoryId(sub.id);
                          scrollPillIntoCenter(e.currentTarget);
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                          selectedSubcategoryId === sub.id
                            ? 'bg-[#fae4be] text-[#3c2a1d]'
                            : 'bg-[#faf7f2] text-[#57534e] hover:bg-[#f0ece5]'
                        }`}
                      >
                        {sub.name}
                      </button>
                    ))}
                </div>

                {subScrollEdges.right && (
                  <button
                    type="button"
                    aria-label="Slide subcategories right"
                    onMouseEnter={() => startAutoSlide(subcategoryStripRef.current, 1)}
                    onMouseLeave={stopAutoSlide}
                    onClick={() =>
                      subcategoryStripRef.current?.scrollBy({
                        left: 180,
                        behavior: 'smooth',
                      })
                    }
                    className="absolute right-0 top-2 bottom-0 z-10 pl-4 pr-1 bg-gradient-to-l from-white via-white/95 to-transparent flex items-center text-[#57534e] hover:text-[#1e1e24]"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Active Invoice Filter Summary Banner (As Per Invoice Gallery View) */}
          {activeFilterInvoice && (
            <div className="bg-white p-4 rounded-3xl border border-[#bee2cc] shadow-xs space-y-3 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <span className="w-9 h-9 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-extrabold text-sm text-[#1e1e24] flex flex-wrap items-center gap-2">
                      <span>
                        Viewing Gallery for Invoice {activeFilterInvoice.invoiceNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#fbf3e1] border border-[#ecdab1] text-[#5e481b] text-[10px] font-bold">
                        {activeFilterInvoice.supplierName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] text-[10px] font-bold">
                        {filteredProducts.length} product(s)
                      </span>
                    </div>
                    <div className="text-[11px] text-[#6b655e]">
                      Date: {formatDateDisplay(activeFilterInvoice.invoiceDate)} · Status:{' '}
                      {activeFilterInvoice.status}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {filteredProducts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuickWaShareTitle(
                          `Share Invoice ${activeFilterInvoice.invoiceNumber} Products on WhatsApp`
                        );
                        setQuickWaShareItems(
                          mapGalleryProductsToShareItems(filteredProducts)
                        );
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#166534] hover:bg-[#14532d] text-white font-bold flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp Share ({filteredProducts.length})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('purchase-invoices')}
                    className="px-3 py-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f0e9dd] border border-[#ebe4d8] text-[#1e1e24] font-bold"
                  >
                    Back to Purchase Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedInvoiceIdFilter('ALL');
                      try {
                        const url = new URL(window.location.href);
                        url.searchParams.delete('invoice');
                        window.history.replaceState({}, '', url.toString());
                      } catch {
                        // ignore
                      }
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#111115] hover:bg-black text-white font-bold flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Show All Gallery</span>
                  </button>
                </div>
              </div>

              {(activeFilterInvoice.linkedBrochureIds?.length || 0) > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#f0ece5]">
                  <span className="font-bold text-[#1d5235] flex items-center gap-1 mr-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Linked Invoice Brochures:</span>
                  </span>
                  {brochures
                    .filter((b) =>
                      (activeFilterInvoice.linkedBrochureIds || []).includes(b.id)
                    )
                    .map((br) => (
                      <button
                        key={br.id}
                        type="button"
                        onClick={() => {
                          setMatchingBrochureId(br.id);
                          setPreviewBrochurePageNum(br.pages[0]?.pageNumber || 1);
                          setActiveTabView('brochure-matching');
                        }}
                        className="px-2.5 py-1 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] text-[11px] font-bold flex items-center gap-1"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>{br.title}</span>
                      </button>
                    ))}
                </div>
              )}

              {(activeFilterInvoice.companyCatalogImages?.length || 0) > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#f0ece5]">
                  <span className="font-bold text-[#5e481b] mr-1">
                    Invoice Company &amp; Category Photos (
                    {activeFilterInvoice.companyCatalogImages?.length || 0}):
                  </span>
                  {(activeFilterInvoice.companyCatalogImages || []).map((im) => (
                    <div
                      key={im.id}
                      className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-[#fdfbf8] border border-[#ebe4d8]"
                    >
                      <img
                        src={im.dataUrl}
                        alt={im.caption || 'Company photo'}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-lg object-cover border border-[#ebe4d8]"
                      />
                      <span className="text-[10px] font-bold text-[#1e1e24] max-w-[110px] truncate">
                        {im.caption || im.categoryName || 'Photo'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Product Gallery Grid (4 Cards per Row on Desktop: Photo, Title, Retail & Wholesale Price + Quick Actions) */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-3.5 transition-[padding] duration-200 ${
              previewProduct
                ? 'lg:grid-cols-2 xl:grid-cols-3 lg:pr-[456px] xl:pr-[476px]'
                : 'lg:grid-cols-4'
            }`}
          >
            {filteredProducts.map((prod) => {
              const { catName, subName } = getCategoryLabels(prod);
              const primarySourceRef = prod.sourceBrochures?.[0];
              const isChecked = selectedProductIds.includes(prod.id);
              const isPreviewActive = previewProduct?.id === prod.id;

              const variants = prod.variants || [];
              const prodBatches = purchaseBatches.filter((b) => b.productId === prod.id);
              const activeSel = selectedVariantsByProduct[prod.id] || {
                size: variants[0]?.size || prod.size || '',
                color:
                  variants[0]?.color ||
                  prod.availableColors[0] ||
                  '',
                variety:
                  variants[0]?.variety ||
                  prod.variety ||
                  '',
              };

              const matchedVar = getProductVariantRate(prod, activeSel);
              const displayCardImages =
                matchedVar?.images && matchedVar.images.length > 0
                  ? matchedVar.images
                  : prod.images;
              const cover =
                displayCardImages.find((i) => i.isCover) ||
                displayCardImages[0] ||
                prod.images.find((i) => i.isCover) ||
                prod.images[0];
              const matchingBatches = prodBatches.filter((b) => {
                const sizeOk =
                  !activeSel.size ||
                  !b.size ||
                  b.size.toLowerCase() === activeSel.size.toLowerCase();
                const colorOk =
                  !activeSel.color ||
                  !b.color ||
                  b.color.toLowerCase() === activeSel.color.toLowerCase();
                const varietyOk =
                  !activeSel.variety ||
                  !b.variety ||
                  b.variety.toLowerCase() === activeSel.variety.toLowerCase();
                return sizeOk && colorOk && varietyOk;
              });

              const displayRetailPrice =
                matchedVar?.retailRate ??
                matchingBatches[0]?.retailPriceAtPurchase ??
                prod.retailRate ??
                prod.price ??
                0;
              const wholesaleRate =
                matchedVar?.wholesaleRate ??
                matchingBatches[0]?.wholesalePriceAtPurchase ??
                prod.wholesaleRate ??
                0;

              const hasVariantStock =
                matchedVar &&
                (matchedVar.showroomStock !== undefined ||
                  matchedVar.warehouseStock !== undefined);
              const batchSrStock = matchingBatches.reduce(
                (s, b) => s + (b.showroomAllocated || 0),
                0
              );
              const batchWhStock = matchingBatches.reduce(
                (s, b) => s + (b.warehouseAllocated || 0),
                0
              );
              const srStock = hasVariantStock
                ? matchedVar?.showroomStock ?? 0
                : matchingBatches.length > 0
                ? batchSrStock
                : prod.showroomStock ?? 0;
              const whStock = hasVariantStock
                ? matchedVar?.warehouseStock ?? 0
                : matchingBatches.length > 0
                ? batchWhStock
                : prod.warehouseStock ?? 0;
              const totalStock = srStock + whStock;
              const stockSummary = getProductLowStockSummary(prod);
              const minThreshold = stockSummary.minThreshold;
              const isCurrentLowStock = minThreshold > 0 && totalStock < minThreshold;
              const isCurrentOutOfStock = minThreshold > 0 && totalStock <= 0;
              const shortfall = Math.max(0, minThreshold - totalStock);
              const lowStockVariants = stockSummary.lowStockVariants;
              const hasOtherLowVariant = !isCurrentLowStock && lowStockVariants.length > 0;

              const subtitleLine = [
                subName || catName,
                matchedVar?.sku ||
                  `${prod.sku}${matchedVar?.skuSuffix ? `-${matchedVar.skuSuffix}` : ''}`,
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <div
                  key={prod.id}
                  className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                    isPreviewActive
                      ? 'bg-white border-2 border-[#1e1e24]'
                      : isChecked
                      ? 'bg-white border-2 border-[#1d5235]'
                      : isCurrentOutOfStock
                      ? 'bg-[#fff8f8] border-[#f29b9b]'
                      : isCurrentLowStock
                      ? 'bg-[#fffcf3] border-[#f5b942]'
                      : 'bg-white border-[#ebe4d8] hover:border-[#d6cab8]'
                  } ${prod.isHidden ? 'opacity-75' : ''}`}
                >
                  {/* Top: Photo & Title */}
                  <div className="px-3.5 pt-3.5 pb-2.5 space-y-2 bg-white">
                    {/* 16:9 Photo Frame */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverCardId(prod.id);
                      }}
                      onDragLeave={() =>
                        setDragOverCardId((id) => (id === prod.id ? null : id))
                      }
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverCardId(null);
                        handleDirectUploadProductImages(prod.id, e.dataTransfer.files);
                      }}
                      className={`relative aspect-[16/9] rounded-xl border border-[#efe9df] bg-[#fbf8f4] overflow-hidden group ${
                        dragOverCardId === prod.id
                          ? 'ring-2 ring-[#86efac] ring-inset'
                          : ''
                      }`}
                    >
                      {cover?.dataUrl ? (
                        <img
                          src={cover.dataUrl}
                          alt={prod.name}
                          referrerPolicy="no-referrer"
                          onClick={() => {
                            setPreviewProduct(prod);
                            setPreviewImageIdx(0);
                          }}
                          className="w-full h-full object-cover cursor-pointer group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      ) : (
                        <div
                          onClick={() => {
                            setPreviewProduct(prod);
                            setPreviewImageIdx(0);
                          }}
                          className="w-full h-full flex flex-col items-center justify-center text-[#8a7d6d] cursor-pointer hover:bg-[#f5efe6] transition-colors px-3 text-center"
                        >
                          <Images className="w-5 h-5 mb-1 text-[#9a8f80]" />
                          <span className="text-[11px] font-medium text-[#6b655e]">
                            Click to view &amp; add photos
                          </span>
                        </div>
                      )}

                      {dragOverCardId === prod.id && cover?.dataUrl && (
                        <div className="absolute inset-0 bg-[#15803d]/45 text-white flex items-center justify-center pointer-events-none text-xs font-bold">
                          Drop to add photos
                        </div>
                      )}

                      <button
                        type="button"
                        aria-pressed={isChecked}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleProductSelection(prod.id);
                        }}
                        className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 transition-colors ${
                          isChecked
                            ? 'bg-[#1d5235] border border-[#1d5235] text-white'
                            : 'bg-white/90 border border-[#e5dccb] text-[#3c352d] hover:bg-white'
                        }`}
                        title={
                          isChecked
                            ? 'Deselect product for sharing'
                            : 'Select product to share'
                        }
                      >
                        <Check className="w-2.5 h-2.5" />
                        <span>
                          {isChecked
                            ? `${(selectedImageIdsByProduct[prod.id] || []).length || 1}`
                            : 'Select'}
                        </span>
                      </button>
                    </div>

                    <div
                      onClick={() => {
                        setPreviewProduct(prod);
                        setPreviewImageIdx(0);
                      }}
                      className="cursor-pointer"
                    >
                      <h3 className="text-sm font-bold text-[#1e1e24] leading-snug truncate">
                        {prod.name}
                      </h3>
                      <div className="text-[11px] text-[#8a7d6d] truncate tabular-nums">
                        {subtitleLine}
                      </div>
                    </div>
                  </div>

                  {/* Bottom: Retail & Wholesale Price + Quick Icons */}
                  <div className="bg-[#fcfaf7] px-3.5 py-2.5 border-t border-[#f3ede4] space-y-2 flex-1 flex flex-col justify-between">
                    {/* Retail & Wholesale Prices */}
                    <div className="grid grid-cols-2 gap-1.5 text-xs tabular-nums">
                      <div className="rounded-xl bg-white border border-[#ebe4d8] px-2.5 py-1.5 min-w-0">
                        <div className="text-[10px] font-semibold text-[#6b655e] truncate">
                          Retail Price
                        </div>
                        <div className="text-xs sm:text-sm font-extrabold text-[#1e1e24] mt-0.5 truncate">
                          {displayRetailPrice > 0 ? formatRupee(displayRetailPrice) : '—'}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white border border-[#ebe4d8] px-2.5 py-1.5 min-w-0">
                        <div className="text-[10px] font-semibold text-[#6b655e] truncate">
                          Wholesale
                        </div>
                        <div className="text-xs sm:text-sm font-extrabold text-[#1e1e24] mt-0.5 truncate">
                          {wholesaleRate > 0 ? formatRupee(wholesaleRate) : '—'}
                        </div>
                      </div>
                    </div>

                    {/* Minimal Icon Action Footer with Centered Low Stock Alert */}
                    <div className="pt-0.5 flex items-center justify-between gap-1.5 text-xs">
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewProduct(prod);
                            setPreviewImageIdx(0);
                          }}
                          title="View product details in right sidebar"
                          aria-label="View product details"
                          className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                            isPreviewActive
                              ? 'bg-[#1e1e24] border-[#1e1e24] text-white'
                              : 'bg-white hover:bg-[#f5efe6] border-[#e7dfd1] text-[#3c352d]'
                          }`}
                        >
                          <Eye
                            className={`w-3.5 h-3.5 ${
                              isPreviewActive ? 'text-white' : 'text-[#57534e]'
                            }`}
                          />
                        </button>

                        {primarySourceRef && (
                          <button
                            type="button"
                            onClick={() => {
                              setMatchingBrochureId(primarySourceRef.brochureId);
                              setPreviewBrochurePageNum(primarySourceRef.pageNumber);
                              setActiveTabView('brochure-matching');
                            }}
                            title={`Open ${primarySourceRef.brochureTitle} Page ${primarySourceRef.pageNumber}`}
                            aria-label={`Open ${primarySourceRef.brochureTitle} Page ${primarySourceRef.pageNumber}`}
                            className="w-7 h-7 rounded-full bg-[#e9f9ef] hover:bg-[#d5f5e1] border border-[#b5ebc8] text-[#15803d] flex items-center justify-center transition-colors shrink-0"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {(isCurrentLowStock || hasOtherLowVariant) && (
                        <div className="flex-1 min-w-0 flex justify-center">
                          <div
                            title={
                              isCurrentOutOfStock
                                ? `Low Stock Alert · Out of stock (Min ${minThreshold} ${prod.unit || 'pcs'})`
                                : isCurrentLowStock
                                ? `Low Stock Alert · ${totalStock} ${prod.unit || 'pcs'} left (Min ${minThreshold})`
                                : `Low Stock Alert · ${lowStockVariants.length} variant${
                                    lowStockVariants.length === 1 ? '' : 's'
                                  } below Min ${minThreshold}`
                            }
                            className={`max-w-full h-7 px-2 rounded-full border text-[10px] font-bold inline-flex items-center justify-center gap-1 ${
                              isCurrentOutOfStock
                                ? 'bg-[#fdeceb] border-[#f5b4ae] text-[#991b1b]'
                                : 'bg-[#fef3c7] border-[#fcd34d] text-[#92400e]'
                            }`}
                          >
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {isCurrentOutOfStock
                                ? `Out · Min ${minThreshold}`
                                : isCurrentLowStock
                                ? `Low · ${totalStock}/${minThreshold}`
                                : `Low · ${lowStockVariants.length} var`}
                            </span>
                            {isCurrentLowStock && shortfall > 0 && (
                              <span
                                className={`px-1 py-0.5 rounded-full text-[9px] font-extrabold tabular-nums shrink-0 ${
                                  isCurrentOutOfStock
                                    ? 'bg-white/85 text-[#991b1b]'
                                    : 'bg-white/85 text-[#92400e]'
                                }`}
                              >
                                -{shortfall}
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setPdfBrochureProductIds(
                              isChecked && selectedProductIds.length > 1
                                ? [...selectedProductIds]
                                : [prod.id]
                            )
                          }
                          className="w-7 h-7 rounded-full bg-[#f5f0e8] hover:bg-[#ebe1d1] border border-[#e3d7c3] text-[#1e1e24] flex items-center justify-center transition-colors shrink-0"
                          title={
                            isChecked && selectedProductIds.length > 1
                              ? `Download PDF Brochure for ${selectedProductIds.length} selected products`
                              : 'Download Product Brochure PDF (With / Without Rates)'
                          }
                          aria-label="Download Product Brochure PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditProduct(prod)}
                          className={`${EDIT_CIRCLE_BTN} shrink-0`}
                          title="Edit product"
                          aria-label="Edit product"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setQuickWaShareTitle(`Share ${prod.name} on WhatsApp`);
                            setQuickWaShareItems(mapGalleryProductsToShareItems([prod]));
                          }}
                          className="w-7 h-7 rounded-full bg-[#dcfce7] hover:bg-[#c5f7d6] border border-[#9ce3b4] text-[#15803d] flex items-center justify-center transition-colors shrink-0"
                          title="Share product details & photos on WhatsApp"
                          aria-label="Share on WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {selectedProductIds.length > 0 && filteredProducts.length > 0 && (
              <div className="col-span-full sticky bottom-4 z-20">
                <div className="bg-[#1e1e24] text-white px-4 py-3 rounded-2xl border border-[#32323c] shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-[#fce5be] text-[#1e1e24] flex items-center justify-center font-black tabular-nums shrink-0">
                      {selectedProductIds.length}
                    </span>
                    <div className="min-w-0">
                      <div className="font-extrabold text-white truncate">
                        {selectedProductIds.length} Product
                        {selectedProductIds.length === 1 ? '' : 's'} Selected for Brochure
                      </div>
                      <div className="text-[11px] text-stone-300 truncate">
                        Download PDF brochure with or without Wholesale &amp; Retail rates
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {filteredProducts.some((p) => !selectedProductIds.includes(p.id)) && (
                      <button
                        type="button"
                        onClick={() => {
                          const allIds = Array.from(
                            new Set([
                              ...selectedProductIds,
                              ...filteredProducts.map((p) => p.id),
                            ])
                          );
                          setSelectedProductIds(allIds);
                          setSelectedImageIdsByProduct((prev) => {
                            const next = { ...prev };
                            filteredProducts.forEach((p) => {
                              if (!next[p.id]?.length && p.images.length > 0) {
                                const cover = p.images.find((im) => im.isCover) || p.images[0];
                                next[p.id] = [cover.id];
                              }
                            });
                            return next;
                          });
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold whitespace-nowrap transition-colors"
                      >
                        Select All ({filteredProducts.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPdfBrochureProductIds([...selectedProductIds])}
                      className="px-4 py-2 rounded-xl bg-[#fce5be] hover:bg-[#f7d8a3] text-[#1e1e24] font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-xs transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Brochure PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProductIds([]);
                        setSelectedImageIdsByProduct({});
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-stone-200 font-bold"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>
            )}

            {filteredProducts.length === 0 && (
              <div className="sm:col-span-2 lg:col-span-4 bg-white p-10 rounded-[26px] border border-[#ebe4d8] shadow-2xs text-center space-y-3">
                <div className="text-sm font-bold text-[#1e1e24]">
                  No products match this filter
                </div>
                <p className="text-xs text-[#6b655e]">
                  Try clearing search filters, uploading a brochure, or adding a new product.
                </p>
                <div className="flex items-center justify-center gap-2">
                  {showLowStockOnly && (
                    <button
                      type="button"
                      onClick={() => setShowLowStockOnly(false)}
                      className="px-4 py-2 rounded-full bg-[#fef3c7] border border-[#fcd34d] text-[#92400e] text-xs font-bold"
                    >
                      Show All Stock Levels
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTabView('smart-upload')}
                    className={`${MINT_PILL_BTN} px-4 py-2 text-xs`}
                  >
                    Upload Brochure
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetProductForm();
                      setActiveTabView('product-form');
                    }}
                    className={DARK_CTA_PILL}
                  >
                    + Add Product
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. PRODUCT UPLOAD & BROCHURE LINKING */}
      {activeTabView === 'product-form' && (
        <form
          onSubmit={handleSaveProduct}
          className="bg-white p-5 sm:p-7 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-6 max-w-5xl"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#f0ece5] pb-4">
            <div>
              <h2 className="text-base font-extrabold text-[#262422]">
                {editingProductId ? 'Edit Gallery Product' : 'Add Product to Gallery'}
              </h2>
              <p className="text-xs text-[#78716c]">
                Upload multiple images, link POS Product ID, set variants, and attach PDF brochures
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetProductForm();
                setActiveTabView('dashboard');
              }}
              className="text-xs font-bold text-[#78716c] hover:text-[#1e1e24]"
            >
              Back to Gallery
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Zamia Zenzi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                SKU / Gallery Code
              </label>
              <input
                type="text"
                value={formSku}
                onChange={(e) => setFormSku(e.target.value)}
                placeholder="e.g. GN-IN-038"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Link Common POS Product ID
              </label>
              <select
                value={formCommonPosId}
                onChange={(e) => setFormCommonPosId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
              >
                <option value="">Not linked to POS inventory</option>
                {inventoryItems.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.id} · {inv.name} ({inv.stockQty} {inv.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Main Category *
              </label>
              <select
                value={formCategoryId}
                onChange={(e) => {
                  const newCatId = e.target.value;
                  setFormCategoryId(newCatId);
                  const catObj = categories.find((c) => c.id === newCatId);
                  setFormSubcategoryId(catObj?.subcategories[0]?.id || '');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
              >
                {sortedCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                    {cat.isHidden ? ' (Hidden)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Subcategory
              </label>
              <select
                value={formSubcategoryId}
                onChange={(e) => setFormSubcategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
              >
                <option value="">None</option>
                {(formSelectedCategory?.subcategories || [])
                  .slice()
                  .sort((a, b) => a.order - b.order)
                  .map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Variety
              </label>
              <input
                type="text"
                value={formVariety}
                onChange={(e) => setFormVariety(e.target.value)}
                placeholder="e.g. Compact Dwarf Curl"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Size
              </label>
              <input
                type="text"
                value={formSize}
                onChange={(e) => setFormSize(e.target.value)}
                placeholder="e.g. 14 inch pot"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Available Colors (comma-separated)
              </label>
              <input
                type="text"
                value={formColorsText}
                onChange={(e) => setFormColorsText(e.target.value)}
                placeholder="e.g. Sage Matte, Cream, Charcoal"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Availability
              </label>
              <select
                value={formAvailability}
                onChange={(e) =>
                  setFormAvailability(e.target.value as ProductAvailability)
                }
                className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
              >
                <option value="In Stock">In Stock</option>
                <option value="Made to Order">Made to Order</option>
                <option value="Seasonal">Seasonal</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>

            {/* Stock Quantities & Low Stock Alert Threshold */}
            <div className="sm:col-span-2 lg:col-span-3 p-4 rounded-2xl bg-[#eefaf3] border border-[#cbeed8] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-extrabold text-[#166534] uppercase">
                    Stock Quantities &amp; Low Stock Alert Threshold
                  </div>
                  <p className="text-[10px] text-[#244a35]/80">
                    Highlight this product in the gallery whenever total stock falls below the minimum threshold
                  </p>
                </div>
                {formMinStockThreshold > 0 &&
                  formShowroomStock + formWarehouseStock < formMinStockThreshold && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fef3c7] border border-[#fcd34d] text-[#92400e] text-[10px] font-bold">
                      <AlertTriangle className="w-3 h-3" />
                      <span>
                        Currently below Min ({formShowroomStock + formWarehouseStock} &lt;{' '}
                        {formMinStockThreshold})
                      </span>
                    </span>
                  )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#166534] uppercase">
                    Showroom Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formShowroomStock}
                    onChange={(e) =>
                      setFormShowroomStock(Math.max(0, Number(e.target.value || 0)))
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-[#bce0c8] bg-white outline-none font-bold tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#166534] uppercase">
                    Warehouse Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formWarehouseStock}
                    onChange={(e) =>
                      setFormWarehouseStock(Math.max(0, Number(e.target.value || 0)))
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-[#bce0c8] bg-white outline-none font-bold tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#92400e] uppercase">
                    Min Stock Threshold *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formMinStockThreshold}
                    onChange={(e) =>
                      setFormMinStockThreshold(Math.max(0, Number(e.target.value || 0)))
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-[#f5d08a] bg-[#fffcf3] outline-none font-bold text-[#92400e] tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#166534] uppercase">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    placeholder="pcs / pots / bags"
                    className="w-full px-2.5 py-2 rounded-xl border border-[#bce0c8] bg-white outline-none font-medium"
                  />
                </div>
              </div>
            </div>

            {/* Separate Pricing & Approval Fields (Supplier, Purchase, Wholesale, Retail, GST, Status) */}
            <div className="sm:col-span-2 lg:col-span-3 p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-extrabold text-[#262422] uppercase">
                  Separate Rates, Tax &amp; Approval Status
                </div>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#57534e] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsHidden}
                    onChange={(e) => setFormIsHidden(e.target.checked)}
                    className="accent-[#1e1e24]"
                  />
                  <span>Hide from customer gallery</span>
                </label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Supplier Rate (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formSupplierRate || ''}
                    onChange={(e) => setFormSupplierRate(Number(e.target.value))}
                    placeholder="780"
                    className="w-full px-2.5 py-2 rounded-xl border border-[#ece5db] bg-white outline-none tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Purchase Rate (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formPurchaseRate || ''}
                    onChange={(e) => setFormPurchaseRate(Number(e.target.value))}
                    placeholder="840"
                    className="w-full px-2.5 py-2 rounded-xl border border-[#ece5db] bg-white outline-none tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Wholesale Rate (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formWholesaleRate || ''}
                    onChange={(e) => setFormWholesaleRate(Number(e.target.value))}
                    placeholder="1050"
                    className="w-full px-2.5 py-2 rounded-xl border border-[#ece5db] bg-white outline-none tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-emerald-800 uppercase">
                    Retail Rate (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formRetailRate || ''}
                    onChange={(e) => setFormRetailRate(Number(e.target.value))}
                    placeholder="1250"
                    className="w-full px-2.5 py-2 rounded-xl border border-emerald-300 bg-white outline-none font-bold tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    GST % / Tax
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={28}
                      value={formGstPercent}
                      onChange={(e) => setFormGstPercent(Number(e.target.value))}
                      className="w-14 px-2 py-2 rounded-xl border border-[#ece5db] bg-white outline-none tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setFormTaxInclusive((v) => !v)}
                      className="px-2 py-2 rounded-xl border border-[#ece5db] bg-white text-[10px] font-bold"
                    >
                      {formTaxInclusive ? 'Incl' : 'Excl'}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Approval Status
                  </label>
                  <select
                    value={formApprovalStatus}
                    onChange={(e) =>
                      setFormApprovalStatus(e.target.value as ProductApprovalStatus)
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-[#ece5db] bg-white font-semibold outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Needs Review">Needs Review</option>
                    <option value="Approved">Approved</option>
                    <option value="Published">Published</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Variants & Rate Matrix Editor */}
            <div className="sm:col-span-2 lg:col-span-3 p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-extrabold text-[#262422] uppercase">
                    Product Variants &amp; Size / Color Pricing ({formVariants.length})
                  </div>
                  <p className="text-[10px] text-[#78716c]">
                    Keep multiple sizes &amp; colors inside one product card without duplicate entries
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFormVariants((prev) => [
                      ...prev,
                      {
                        id: `var-${Date.now()}-${prev.length + 1}`,
                        size: formSize || '12"',
                        color:
                          formColorsText.split(',')[0]?.trim() || 'White',
                        supplierRate: formSupplierRate || undefined,
                        purchaseRate: formPurchaseRate || undefined,
                        wholesaleRate: formWholesaleRate || undefined,
                        retailRate: formRetailRate || 0,
                        gstPercent: formGstPercent,
                        taxInclusive: formTaxInclusive,
                      },
                    ])
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[#1e1e24] text-white text-[11px] font-bold"
                >
                  + Add Variant
                </button>
              </div>
              {formVariants.length > 0 && (
                <div className="space-y-2">
                  {formVariants.map((v, vIdx) => (
                    <div
                      key={v.id}
                      className="grid grid-cols-2 sm:grid-cols-8 gap-2 bg-white p-2 rounded-xl border border-[#ece5db] items-center"
                    >
                      <input
                        type="text"
                        value={v.size}
                        onChange={(e) =>
                          setFormVariants((prev) =>
                            prev.map((row, idx) =>
                              idx === vIdx ? { ...row, size: e.target.value } : row
                            )
                          )
                        }
                        placeholder='Size (e.g. 12")'
                        className="px-2 py-1.5 rounded-lg border border-[#ece5db] text-[11px] outline-none"
                      />
                      <input
                        type="text"
                        value={v.color}
                        onChange={(e) =>
                          setFormVariants((prev) =>
                            prev.map((row, idx) =>
                              idx === vIdx ? { ...row, color: e.target.value } : row
                            )
                          )
                        }
                        placeholder="Color"
                        className="px-2 py-1.5 rounded-lg border border-[#ece5db] text-[11px] outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.supplierRate || ''}
                        onChange={(e) =>
                          setFormVariants((prev) =>
                            prev.map((row, idx) =>
                              idx === vIdx
                                ? { ...row, supplierRate: Number(e.target.value) }
                                : row
                            )
                          )
                        }
                        placeholder="Supplier ₹"
                        className="px-2 py-1.5 rounded-lg border border-[#ece5db] text-[11px] outline-none tabular-nums"
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.wholesaleRate || ''}
                        onChange={(e) =>
                          setFormVariants((prev) =>
                            prev.map((row, idx) =>
                              idx === vIdx
                                ? { ...row, wholesaleRate: Number(e.target.value) }
                                : row
                            )
                          )
                        }
                        placeholder="Wholesale ₹"
                        className="px-2 py-1.5 rounded-lg border border-[#ece5db] text-[11px] outline-none tabular-nums"
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.retailRate || ''}
                        onChange={(e) =>
                          setFormVariants((prev) =>
                            prev.map((row, idx) =>
                              idx === vIdx
                                ? { ...row, retailRate: Number(e.target.value) }
                                : row
                            )
                          )
                        }
                        placeholder="Retail ₹"
                        className="px-2 py-1.5 rounded-lg border border-emerald-300 font-bold text-[11px] outline-none tabular-nums"
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.showroomStock ?? ''}
                        onChange={(e) =>
                          setFormVariants((prev) =>
                            prev.map((row, idx) =>
                              idx === vIdx
                                ? { ...row, showroomStock: Math.max(0, Number(e.target.value || 0)) }
                                : row
                            )
                          )
                        }
                        placeholder="SR Qty"
                        title="Showroom Stock Quantity"
                        className="px-2 py-1.5 rounded-lg border border-[#bce0c8] text-[11px] outline-none tabular-nums"
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.warehouseStock ?? ''}
                        onChange={(e) =>
                          setFormVariants((prev) =>
                            prev.map((row, idx) =>
                              idx === vIdx
                                ? { ...row, warehouseStock: Math.max(0, Number(e.target.value || 0)) }
                                : row
                            )
                          )
                        }
                        placeholder="WH Qty"
                        title="Warehouse Stock Quantity"
                        className="px-2 py-1.5 rounded-lg border border-[#bce0c8] text-[11px] outline-none tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFormVariants((prev) => prev.filter((_, i) => i !== vIdx))
                        }
                        className="text-rose-600 hover:bg-rose-50 px-2 py-1.5 rounded-lg text-[11px] font-bold justify-self-end"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="sm:col-span-2 lg:col-span-3 space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Search Tags (comma-separated)
              </label>
              <input
                type="text"
                value={formTagsText}
                onChange={(e) => setFormTagsText(e.target.value)}
                placeholder="e.g. indoor, low-light, tabletop, gifting"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 space-y-1.5">
              <label className="text-[11px] font-bold text-[#78716c] uppercase">
                Product Description
              </label>
              <textarea
                rows={2}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Care notes, light requirements, pot pairing details..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
              />
            </div>
          </div>

          {/* Drag & Drop Bulk Image Upload & Reordering */}
          <div className="space-y-3">
            <div className="text-xs font-extrabold text-[#262422] uppercase">
              Product Images ({formImages.length})
            </div>
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingImages(true);
              }}
              onDragLeave={() => setIsDraggingImages(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingImages(false);
                handleBulkImageFiles(e.dataTransfer.files);
              }}
              className={`block border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${
                isDraggingImages
                  ? 'border-emerald-600 bg-emerald-50/70'
                  : 'border-[#d8cfc2] bg-[#faf7f2] hover:border-[#1e1e24]'
              }`}
            >
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleBulkImageFiles(e.target.files)}
              />
              <Upload className="w-6 h-6 mx-auto text-[#57534e] mb-2" />
              <div className="text-xs font-bold text-[#262422]">
                Drag &amp; drop bulk product images here, or click to upload
              </div>
              <div className="text-[11px] text-[#78716c] mt-0.5">
                Reorder images or pick a Cover Image below
              </div>
            </label>

            {formImages.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
                {formImages.map((img, idx) => (
                  <div
                    key={img.id}
                    className={`rounded-2xl border p-2 space-y-2 ${
                      img.isCover
                        ? 'border-emerald-600 bg-emerald-50/40'
                        : 'border-[#ece5db] bg-[#faf7f2]'
                    }`}
                  >
                    <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white">
                      <img
                        src={img.dataUrl}
                        alt={img.caption || `Image ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <button
                        type="button"
                        onClick={() =>
                          setFormImages((prev) =>
                            prev.map((m, i) => ({ ...m, isCover: i === idx }))
                          )
                        }
                        className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 ${
                          img.isCover
                            ? 'bg-emerald-700 text-white'
                            : 'bg-white border border-[#ece5db] text-[#57534e]'
                        }`}
                      >
                        <Star className="w-2.5 h-2.5" />
                        <span>{img.isCover ? 'Cover' : 'Set Cover'}</span>
                      </button>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            setFormImages((prev) => {
                              const arr = [...prev];
                              [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                              return arr;
                            })
                          }
                          className="p-1 rounded bg-white border border-[#ece5db] disabled:opacity-35"
                          title="Move Left"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === formImages.length - 1}
                          onClick={() =>
                            setFormImages((prev) => {
                              const arr = [...prev];
                              [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                              return arr;
                            })
                          }
                          className="p-1 rounded bg-white border border-[#ece5db] disabled:opacity-35"
                          title="Move Right"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className={DELETE_CIRCLE_BTN}
                          title="Remove image"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PDF Brochure Attachments (Auto-Matched + Manual Multi-Select) */}
          <div className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="font-extrabold text-[#262422] uppercase text-[11px]">
                  Matching &amp; Attached PDF Brochures
                </div>
                <p className="text-[11px] text-[#78716c]">
                  Auto-matched from selected category/subcategory plus manual brochure links
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('brochures')}
                className="text-[11px] font-bold text-amber-900 hover:underline whitespace-nowrap"
              >
                Upload New PDF Brochure →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {brochures.map((b) => {
                const isManual = formManualBrochureIds.includes(b.id);
                const matchEntry = formAutoMatchedBrochures.find(
                  (m) => m.brochure.id === b.id
                );
                const autoReason = matchEntry?.matchReasons
                  .filter((r) => r !== 'Product Link')
                  .join(', ');
                return (
                  <label
                    key={b.id}
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-colors ${
                      isManual || autoReason
                        ? 'bg-white border-emerald-300'
                        : 'bg-white/60 border-[#ece5db]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isManual}
                      onChange={() =>
                        setFormManualBrochureIds((prev) =>
                          prev.includes(b.id)
                            ? prev.filter((id) => id !== b.id)
                            : [...prev, b.id]
                        )
                      }
                      className="mt-0.5 accent-[#1e1e24]"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-[#262422]">{b.title}</div>
                      <div className="text-[11px] text-[#78716c]">
                        {b.supplierName} · {b.pageCount} pages
                        {autoReason ? ` · Auto: ${autoReason}` : ''}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                resetProductForm();
                setActiveTabView('dashboard');
              }}
              className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#1e1e24] hover:bg-black text-white text-xs font-bold shadow-xs"
            >
              {editingProductId ? 'Save Changes' : 'Save Product to Gallery'}
            </button>
          </div>
        </form>
      )}

      {/* 3. DYNAMIC CATEGORY & SUBCATEGORY MANAGER */}
      {activeTabView === 'categories' && (
        <div className="bg-white p-5 sm:p-6 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ebe4d8] pb-4">
            <div>
              <h2 className="text-base font-extrabold text-[#1e1e24]">
                Main Categories &amp; Subcategories
              </h2>
              <p className="text-xs text-[#6b655e]">
                Add, rename, reorder, hide, or delete categories and subcategories dynamically
              </p>
            </div>

            <form onSubmit={handleAddMainCategory} className="flex items-center gap-2 text-xs">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New main category..."
                className="px-3.5 py-2 rounded-xl border border-[#ebe4d8] bg-[#faf7f2] focus:bg-white outline-none w-52"
              />
              <button
                type="submit"
                className={DARK_CTA_PILL}
              >
                + Add Category
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedCategories.map((cat, idx) => (
              <div
                key={cat.id}
                className={`p-4 rounded-[20px] border space-y-3 text-xs shadow-2xs ${
                  cat.isHidden
                    ? 'bg-stone-50 border-stone-200 opacity-70'
                    : 'bg-[#fdfbf8] border-[#ebe4d8]'
                }`}
              >
                {/* Category Header Row */}
                <div className="flex items-center justify-between gap-2">
                  {editingCatId === cat.id ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={editingCatName}
                        onChange={(e) => setEditingCatName(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white font-bold outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (editingCatName.trim()) {
                            setCategories((prev) =>
                              prev.map((c) =>
                                c.id === cat.id
                                  ? { ...c, name: editingCatName.trim() }
                                  : c
                              )
                            );
                          }
                          setEditingCatId(null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white font-bold"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="font-extrabold text-sm text-[#262422]">
                      {cat.name}
                      {cat.isHidden && (
                        <span className="ml-2 text-[10px] font-bold text-stone-500">
                          (Hidden)
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveCategory(cat.id, -1)}
                      className="p-1.5 rounded-lg bg-white border border-[#ece5db] disabled:opacity-35"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sortedCategories.length - 1}
                      onClick={() => handleMoveCategory(cat.id, 1)}
                      className="p-1.5 rounded-lg bg-white border border-[#ece5db] disabled:opacity-35"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCategories((prev) =>
                          prev.map((c) =>
                            c.id === cat.id ? { ...c, isHidden: !c.isHidden } : c
                          )
                        )
                      }
                      className="p-1.5 rounded-lg bg-white border border-[#ece5db] text-[#57534e]"
                      title={cat.isHidden ? 'Show Category' : 'Hide Category'}
                    >
                      {cat.isHidden ? (
                        <Eye className="w-3 h-3" />
                      ) : (
                        <EyeOff className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(cat.id);
                        setEditingCatName(cat.name);
                      }}
                      className={EDIT_CIRCLE_BTN}
                      title="Rename Category"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCategories((prev) => prev.filter((c) => c.id !== cat.id))
                      }
                      className={DELETE_CIRCLE_BTN}
                      title="Delete Category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Subcategories List */}
                <div className="space-y-1.5 pl-2 border-l border-[#e3dbd0]">
                  {cat.subcategories
                    .slice()
                    .sort((a, b) => a.order - b.order)
                    .map((sub, sIdx, arr) => {
                      const subKey = `${cat.id}:${sub.id}`;
                      return (
                        <div
                          key={sub.id}
                          className={`bg-white px-3 py-1.5 rounded-xl border border-[#ece5db] flex items-center justify-between gap-2 ${
                            sub.isHidden ? 'opacity-55' : ''
                          }`}
                        >
                          {editingSubKey === subKey ? (
                            <div className="flex items-center gap-1.5 flex-1">
                              <input
                                type="text"
                                value={editingSubName}
                                onChange={(e) => setEditingSubName(e.target.value)}
                                className="flex-1 px-2 py-1 rounded border border-[#ece5db] outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingSubName.trim()) {
                                    setCategories((prev) =>
                                      prev.map((c) =>
                                        c.id === cat.id
                                          ? {
                                              ...c,
                                              subcategories: c.subcategories.map((s) =>
                                                s.id === sub.id
                                                  ? { ...s, name: editingSubName.trim() }
                                                  : s
                                              ),
                                            }
                                          : c
                                      )
                                    );
                                  }
                                  setEditingSubKey(null);
                                }}
                                className="px-2 py-1 rounded bg-emerald-700 text-white font-bold text-[10px]"
                              >
                                Save
                              </button>
                            </div>
                          ) : (
                            <span className="font-semibold text-[#262422]">
                              {sub.name}
                              {sub.isHidden ? ' (Hidden)' : ''}
                            </span>
                          )}

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={sIdx === 0}
                              onClick={() => handleMoveSubcategory(cat.id, sub.id, -1)}
                              className="p-1 rounded hover:bg-stone-100 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={sIdx === arr.length - 1}
                              onClick={() => handleMoveSubcategory(cat.id, sub.id, 1)}
                              className="p-1 rounded hover:bg-stone-100 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setCategories((prev) =>
                                  prev.map((c) =>
                                    c.id === cat.id
                                      ? {
                                          ...c,
                                          subcategories: c.subcategories.map((s) =>
                                            s.id === sub.id
                                              ? { ...s, isHidden: !s.isHidden }
                                              : s
                                          ),
                                        }
                                      : c
                                  )
                                )
                              }
                              className="p-1 rounded hover:bg-stone-100 text-[#57534e]"
                            >
                              {sub.isHidden ? (
                                <Eye className="w-3 h-3" />
                              ) : (
                                <EyeOff className="w-3 h-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSubKey(subKey);
                                setEditingSubName(sub.name);
                              }}
                              className={EDIT_CIRCLE_BTN}
                              title="Rename Subcategory"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setCategories((prev) =>
                                  prev.map((c) =>
                                    c.id === cat.id
                                      ? {
                                          ...c,
                                          subcategories: c.subcategories.filter(
                                            (s) => s.id !== sub.id
                                          ),
                                        }
                                      : c
                                  )
                                )
                              }
                              className={DELETE_CIRCLE_BTN}
                              title="Delete Subcategory"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                  {/* Add Subcategory inline */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <input
                      type="text"
                      value={newSubNamesByCat[cat.id] || ''}
                      onChange={(e) =>
                        setNewSubNamesByCat((prev) => ({
                          ...prev,
                          [cat.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSubcategory(cat.id);
                        }
                      }}
                      placeholder={`Add subcategory to ${cat.name}...`}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#ece5db] bg-white text-[11px] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSubcategory(cat.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#1e1e24] text-white text-[11px] font-bold"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. BROCHURE MATCHING & PDF PAGE PREVIEW */}
      {activeTabView === 'brochure-matching' && activeMatchingBrochure && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Scope Assignment */}
          <div className="xl:col-span-5 bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-4 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-[#ebe4d8] pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#262422]">
                  Brochure Scope Linking
                </h2>
                <p className="text-[11px] text-[#78716c]">
                  Assign a brochure to entire categories, subcategories, or specific products
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('brochures')}
                className="text-[11px] font-bold text-amber-900 hover:underline whitespace-nowrap"
              >
                Upload PDF →
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#78716c] uppercase">
                Select Brochure
              </label>
              <select
                value={activeMatchingBrochure.id}
                onChange={(e) => {
                  const b = brochures.find((x) => x.id === e.target.value);
                  setMatchingBrochureId(e.target.value);
                  setPreviewBrochurePageNum(b?.pages[0]?.pageNumber || 1);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] font-bold outline-none"
              >
                {brochures.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.supplierName} · {b.pageCount} pages)
                  </option>
                ))}
              </select>
            </div>

            {/* Assign Main Categories */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-[#78716c] uppercase">
                Auto-Match Entire Main Categories
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {sortedCategories.map((cat) => {
                  const checked = activeBrochureScope.categoryIds.includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className={`px-2.5 py-2 rounded-xl border flex items-center gap-2 cursor-pointer ${
                        checked
                          ? 'bg-emerald-50 border-emerald-300 font-bold text-emerald-950'
                          : 'bg-[#faf7f2] border-[#ece5db] text-[#57534e]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBrochureScopeItem('categoryIds', cat.id)}
                        className="accent-emerald-700"
                      />
                      <span className="truncate">{cat.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Assign Subcategories */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-[#78716c] uppercase">
                Match Specific Subcategories
              </div>
              <div className="max-h-40 overflow-y-auto grid grid-cols-2 gap-1.5 pr-1">
                {sortedCategories.flatMap((cat) =>
                  cat.subcategories.map((sub) => {
                    const checked = activeBrochureScope.subcategoryIds.includes(sub.id);
                    return (
                      <label
                        key={sub.id}
                        className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-2 cursor-pointer text-[11px] ${
                          checked
                            ? 'bg-[#fae4be]/60 border-[#e0c28c] font-bold text-[#3c2a1d]'
                            : 'bg-[#faf7f2] border-[#ece5db] text-[#57534e]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleBrochureScopeItem('subcategoryIds', sub.id)
                          }
                          className="accent-[#1e1e24]"
                        />
                        <span className="truncate">
                          {cat.name} / {sub.name}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* Assign Individual Products */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-[#78716c] uppercase">
                Match Individual Products
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                {products.map((p) => {
                  const checked = activeBrochureScope.productIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`px-3 py-1.5 rounded-xl border flex items-center justify-between cursor-pointer ${
                        checked
                          ? 'bg-white border-[#1e1e24] font-bold'
                          : 'bg-[#faf7f2] border-[#ece5db]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleBrochureScopeItem('productIds', p.id)}
                          className="accent-[#1e1e24]"
                        />
                        <span>{p.name}</span>
                      </span>
                      <span className="text-[10px] font-mono text-[#78716c]">{p.sku}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: PDF Page Preview & Bookmark Pages for Customer Collection */}
          <div className="xl:col-span-7 bg-white p-5 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebe4d8] pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#262422]">
                  {activeMatchingBrochure.title} — Page Preview
                </h3>
                <p className="text-[11px] text-[#78716c]">
                  Preview PDF pages and bookmark specific pages to include in a customer collection
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.setItem(
                      'gn_brochure_jump',
                      JSON.stringify({
                        brochureId: activeMatchingBrochure.id,
                        pageNumber: previewBrochurePageNum,
                      })
                    );
                  } catch {
                    // ignore
                  }
                  setActiveTab('brochures');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#1e1e24] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#fce5be]" />
                <span>Crop Region in PDF Selector</span>
              </button>
            </div>

            {/* Page Strip */}
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {activeMatchingBrochure.pages.map((pg) => {
                const isActive = pg.pageNumber === previewBrochurePageNum;
                const isBookmarked = collectionPageRefs.some(
                  (r) =>
                    r.brochureId === activeMatchingBrochure.id &&
                    r.pageNumber === pg.pageNumber
                );
                return (
                  <button
                    key={pg.pageNumber}
                    type="button"
                    onClick={() => setPreviewBrochurePageNum(pg.pageNumber)}
                    className={`w-28 shrink-0 rounded-2xl border p-1.5 text-left transition-all ${
                      isActive
                        ? 'border-[#1e1e24] bg-[#fae4be]/40'
                        : 'border-[#ece5db] bg-[#faf7f2]'
                    }`}
                  >
                    <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white">
                      {pg.imageUrl && (
                        <img
                          src={pg.imageUrl}
                          alt={`Page ${pg.pageNumber}`}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] font-bold px-0.5 tabular-nums">
                      <span>Page {pg.pageNumber}</span>
                      {isBookmarked && (
                        <span className="text-emerald-700">Saved</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {(() => {
              const currentPg =
                activeMatchingBrochure.pages.find(
                  (p) => p.pageNumber === previewBrochurePageNum
                ) || activeMatchingBrochure.pages[0];
              if (!currentPg) return null;
              const isPageBookmarked = collectionPageRefs.some(
                (r) =>
                  r.brochureId === activeMatchingBrochure.id &&
                  r.pageNumber === currentPg.pageNumber
              );
              return (
                <div className="space-y-3">
                  <div className="rounded-2xl overflow-hidden border border-[#ece5db] bg-[#faf7f2]">
                    {currentPg.imageUrl && (
                      <img
                        src={currentPg.imageUrl}
                        alt={currentPg.title}
                        className="w-full max-h-[420px] object-contain mx-auto bg-white"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-[#262422]">{currentPg.title}</div>
                      {currentPg.subtitle && (
                        <div className="text-[11px] text-[#78716c]">{currentPg.subtitle}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        toggleCollectionPageRef(
                          activeMatchingBrochure,
                          currentPg.pageNumber
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                        isPageBookmarked
                          ? 'bg-emerald-700 text-white'
                          : 'bg-[#fae4be] hover:bg-[#f5d8a4] text-[#3c2a1d]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {isPageBookmarked
                          ? `Page ${currentPg.pageNumber} Added to Collection`
                          : `Add Page ${currentPg.pageNumber} to Customer Collection`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* 5. CREATE CUSTOMER COLLECTION & SHARE */}
      {activeTabView === 'share-collection' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Create Customer Collection Form (Matches Prompt Section 4) */}
          <div className="lg:col-span-6 bg-white p-5 sm:p-6 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-4 text-xs">
            <div className="border-b border-[#ebe4d8] pb-3">
              <h2 className="text-base font-extrabold text-[#262422]">
                Create Customer Collection
              </h2>
              <p className="text-[11px] text-[#78716c]">
                Select products and matching brochures to share via WhatsApp, PDF catalogue, or gallery link
              </p>
            </div>

            {/* Customer / Project Target */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 bg-[#faf7f2] p-1 rounded-xl border border-[#ece5db]">
                <button
                  type="button"
                  onClick={() => setShareAssignmentMode('existing')}
                  className={`py-1.5 rounded-lg font-bold transition-colors ${
                    shareAssignmentMode === 'existing'
                      ? 'bg-[#1e1e24] text-white'
                      : 'text-[#57534e]'
                  }`}
                >
                  Existing Customer Enquiry
                </button>
                <button
                  type="button"
                  onClick={() => setShareAssignmentMode('new')}
                  className={`py-1.5 rounded-lg font-bold transition-colors ${
                    shareAssignmentMode === 'new'
                      ? 'bg-[#1e1e24] text-white'
                      : 'text-[#57534e]'
                  }`}
                >
                  New Customer / Project
                </button>
              </div>

              {shareAssignmentMode === 'existing' ? (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#78716c] uppercase">
                    Customer / Enquiry
                  </label>
                  <select
                    value={shareRequirementId}
                    onChange={(e) => setShareRequirementId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] font-semibold outline-none"
                  >
                    {requirements.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.id} · {r.customerName} ({r.mobileNumber || 'No phone'})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={shareCustomerName}
                    onChange={(e) => setShareCustomerName(e.target.value)}
                    placeholder="Customer Name *"
                    className="px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
                  />
                  <input
                    type="tel"
                    value={shareCustomerMobile}
                    onChange={(e) => setShareCustomerMobile(e.target.value)}
                    placeholder="WhatsApp / Mobile No."
                    className="px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                  />
                </div>
              )}

              <input
                type="text"
                value={shareProjectName}
                onChange={(e) => setShareProjectName(e.target.value)}
                placeholder="Customer / Project Name (optional, e.g. Villa Terrace Garden)"
                className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
              />
            </div>

            {/* Select Products & Individual Images to Share Checklist */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-[#78716c] uppercase">
                  Select products &amp; photos to share
                </span>
                <span className="text-[11px] font-bold text-emerald-800 tabular-nums">
                  {selectedProductIds.length} product
                  {selectedProductIds.length === 1 ? '' : 's'} ·{' '}
                  {selectedImagesPayload.length} image
                  {selectedImagesPayload.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="max-h-96 overflow-y-auto divide-y divide-[#f4efe8] rounded-2xl border border-[#ece5db] bg-[#faf7f2]">
                {products.map((prod) => {
                  const checked = selectedProductIds.includes(prod.id);
                  const chosenImgIds = checked
                    ? selectedImageIdsByProduct[prod.id] || []
                    : [];
                  const cover = prod.images.find((i) => i.isCover) || prod.images[0];
                  const { catName, subName } = getCategoryLabels(prod);
                  return (
                    <div
                      key={prod.id}
                      className={`p-3 space-y-2.5 transition-colors ${
                        checked ? 'bg-white' : 'hover:bg-white/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProductSelection(prod.id)}
                            className="accent-emerald-700 shrink-0"
                          />
                          {cover?.dataUrl && (
                            <img
                              src={cover.dataUrl}
                              alt={prod.name}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-xl object-cover border border-[#ece5db] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-[#262422] truncate">
                              {prod.name}
                            </div>
                            <div className="text-[10px] text-[#78716c] truncate">
                              {catName}
                              {subName ? ` / ${subName}` : ''} ·{' '}
                              {checked
                                ? `${chosenImgIds.length} of ${prod.images.length} photo${
                                    prod.images.length === 1 ? '' : 's'
                                  } selected`
                                : `${prod.images.length} photo${
                                    prod.images.length === 1 ? '' : 's'
                                  } available`}
                            </div>
                          </div>
                        </label>
                        <div className="flex items-center gap-2 shrink-0">
                          {prod.images.length > 1 && (
                            <button
                              type="button"
                              onClick={() => selectAllImagesForProduct(prod)}
                              className="px-2 py-1 rounded-lg bg-[#faf7f2] hover:bg-[#fae4be]/60 border border-[#ece5db] text-[10px] font-bold text-[#3c2a1d]"
                            >
                              All ({prod.images.length})
                            </button>
                          )}
                          {prod.price ? (
                            <span className="font-bold text-[#262422] tabular-nums">
                              {formatRupee(prod.price)}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {/* Select specific images for this product */}
                      {prod.images.length > 0 && (
                        <div className="pl-6 flex items-center gap-2 overflow-x-auto pb-1">
                          {prod.images.map((im, imIdx) => {
                            const isImgSelected =
                              checked && chosenImgIds.includes(im.id);
                            return (
                              <button
                                key={im.id}
                                type="button"
                                onClick={() => toggleProductImageSelection(prod, im.id)}
                                className={`group flex flex-col items-start rounded-xl border p-1 transition-all shrink-0 text-left ${
                                  isImgSelected
                                    ? 'border-emerald-700 bg-emerald-50/60 ring-1 ring-emerald-600/40'
                                    : 'border-[#ece5db] bg-[#faf7f2] hover:border-[#c8beb0] opacity-80 hover:opacity-100'
                                }`}
                              >
                                <div className="relative w-16 h-12 rounded-lg overflow-hidden bg-white">
                                  <img
                                    src={im.dataUrl}
                                    alt={im.caption || `Photo ${imIdx + 1}`}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                  <span
                                    className={`absolute top-1 right-1 w-4 h-4 rounded flex items-center justify-center shadow-2xs ${
                                      isImgSelected
                                        ? 'bg-emerald-700 text-white'
                                        : 'bg-white/90 border border-[#cfc6b8] text-transparent'
                                    }`}
                                  >
                                    <Check className="w-3 h-3" />
                                  </span>
                                </div>
                                <span className="text-[9px] font-semibold text-[#57534e] truncate max-w-[64px] pt-1 px-0.5">
                                  {im.caption || `Photo ${imIdx + 1}`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bookmarked Brochure Pages */}
            {collectionPageRefs.length > 0 && (
              <div className="p-3 rounded-xl bg-[#faf7f2] border border-[#ece5db] space-y-1.5">
                <div className="text-[10px] font-bold text-[#78716c] uppercase">
                  Included Brochure Pages ({collectionPageRefs.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {collectionPageRefs.map((ref) => (
                    <span
                      key={`${ref.brochureId}-${ref.pageNumber}`}
                      className="text-[11px] font-semibold text-[#262422] bg-white px-2.5 py-1 rounded-lg border border-[#ece5db] inline-flex items-center gap-1.5"
                    >
                      <span>
                        {ref.brochureTitle} · p.{ref.pageNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCollectionPageRefs((prev) =>
                            prev.filter(
                              (x) =>
                                !(
                                  x.brochureId === ref.brochureId &&
                                  x.pageNumber === ref.pageNumber
                                )
                            )
                          )
                        }
                        className="text-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Private Pricing Selector: Retail / Custom Quote / Hide Prices */}
            <div className="p-3.5 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-2.5">
              <div className="text-[10px] font-bold text-[#78716c] uppercase">
                Customer Pricing Visibility (Private Supplier &amp; Purchase Rates stay hidden)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-white p-1 rounded-xl border border-[#ece5db]">
                {(
                  [
                    { id: 'none', label: 'Without Rates' },
                    { id: 'retail', label: 'Retail Rates' },
                    { id: 'wholesale', label: 'Wholesale Rates' },
                    { id: 'both', label: 'Both Rates' },
                    { id: 'custom', label: 'Custom Quote' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPriceDisplayMode(mode.id)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                      priceDisplayMode === mode.id
                        ? 'bg-[#1e1e24] text-white'
                        : 'text-[#57534e] hover:bg-[#faf7f2]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {priceDisplayMode === 'custom' && selectedProductIds.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[10px] font-semibold text-[#57534e]">
                    Set custom quotation rates for this customer:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {products
                      .filter((p) => selectedProductIds.includes(p.id))
                      .map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-[#ece5db]"
                        >
                          <span className="truncate font-bold text-[#262422]">
                            {p.name}
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={
                              customPricesByProduct[p.id] ??
                              getProductRetailPrice(p) ??
                              ''
                            }
                            onChange={(e) =>
                              setCustomPricesByProduct((prev) => ({
                                ...prev,
                                [p.id]: Number(e.target.value),
                              }))
                            }
                            className="w-24 px-2 py-1 rounded-lg border border-emerald-300 text-right font-bold tabular-nums outline-none"
                          />
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <input
              type="text"
              value={shareNotes}
              onChange={(e) => setShareNotes(e.target.value)}
              placeholder="Optional greeting or customization note for customer..."
              className="w-full px-3 py-2 rounded-xl border border-[#ece5db] bg-[#faf7f2] outline-none"
            />

            <button
              type="button"
              disabled={selectedImagesPayload.length === 0}
              onClick={() => handlePrepareShare('Shareable Link')}
              className="w-full py-3 rounded-2xl bg-[#1e1e24] hover:bg-black disabled:opacity-45 text-white font-bold shadow-xs flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4 text-[#fce5be]" />
              <span>
                Prepare Share ({selectedImagesPayload.length} image
                {selectedImagesPayload.length === 1 ? '' : 's'} ·{' '}
                {selectedProductIds.length} product
                {selectedProductIds.length === 1 ? '' : 's'})
              </span>
            </button>
          </div>

          {/* Right: Share Outputs (Direct Selected Image Sharing, WhatsApp, Combined PDF, Download Images, Shareable Link) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white p-5 sm:p-6 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-4 text-xs">
              <div className="border-b border-[#ebe4d8] pb-3">
                <h3 className="text-base font-extrabold text-[#262422]">
                  Send Selected Images &amp; Brochures
                </h3>
                <p className="text-[11px] text-[#78716c]">
                  Send the exact selected product photos via WhatsApp, download a combined PDF lookbook, or share an interactive gallery link
                </p>
              </div>

              {(() => {
                const activeProducts = products.filter((p) =>
                  selectedProductIds.includes(p.id)
                );
                const reqObj =
                  shareAssignmentMode === 'existing'
                    ? requirements.find((r) => r.id === shareRequirementId)
                    : undefined;
                const displayCustomer =
                  reqObj?.customerName || shareCustomerName.trim() || 'Customer';
                const displayMobile =
                  reqObj?.mobileNumber || shareCustomerMobile.trim() || '';
                const currentShare =
                  preparedShare ||
                  ({
                    id: 'COL-PREVIEW',
                    shareCode: 'preview',
                    customerName: displayCustomer,
                    customerMobile: displayMobile,
                    projectName: shareProjectName.trim() || undefined,
                    linkedRequirementId: reqObj?.id,
                    productIds: selectedProductIds,
                    selectedImageIdsByProduct,
                    selectedVariantsByProduct,
                    brochurePageRefs: collectionPageRefs,
                    includePrices: shareIncludePrices,
                    priceDisplayMode,
                    customPricesByProduct:
                      priceDisplayMode === 'custom'
                        ? customPricesByProduct
                        : undefined,
                    channel: 'WhatsApp',
                    selectedByCustomerProductIds: [],
                    sharedAt: new Date().toISOString(),
                  } as CustomerCollectionShare);

                const whatsappLines = [
                  `Hello ${displayCustomer}, here are your selected Grow Naturals product images${
                    shareProjectName ? ` for ${shareProjectName}` : ''
                  }:`,
                  ...activeProducts.map((p, i) => {
                    const unitPrice = getCustomerSharePrice(p);
                    const selVar = selectedVariantsByProduct[p.id];
                    const varLabel = [selVar?.size || p.size, selVar?.color]
                      .filter(Boolean)
                      .join(' · ');
                    const priceText =
                      unitPrice !== undefined && unitPrice > 0
                        ? ` — ${formatRupee(unitPrice)}`
                        : '';
                    const chosenCount = getSelectedImagesForProduct(p).length;
                    return `${i + 1}. ${p.name} (${varLabel || p.sku})${priceText} [${chosenCount} photo${
                      chosenCount === 1 ? '' : 's'
                    }]`;
                  }),
                  preparedShare ? `View interactive gallery: ${getShareUrl(preparedShare)}` : null,
                  shareNotes ? `Note: ${shareNotes}` : null,
                ]
                  .filter(Boolean)
                  .join('\n');

                return (
                  <div className="space-y-4">
                    {/* Live Preview Strip of Exact Images Selected to Send */}
                    <div className="p-3.5 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-[#78716c]">
                          Selected Images Ready to Send ({selectedImagesPayload.length})
                        </span>
                        {selectedImagesPayload.length > 0 && (
                          <span className="text-[10px] font-bold text-emerald-800">
                            Click × to remove any photo
                          </span>
                        )}
                      </div>
                      {selectedImagesPayload.length > 0 ? (
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {selectedImagesPayload.map(({ product, image }) => (
                            <div
                              key={`${product.id}-${image.id}`}
                              className="relative w-20 shrink-0 rounded-xl bg-white border border-[#ece5db] p-1 space-y-1"
                            >
                              <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#faf7f2]">
                                <img
                                  src={image.dataUrl}
                                  alt={`${product.name} ${image.caption || ''}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleProductImageSelection(product, image.id)
                                  }
                                  title="Remove image from share"
                                  className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </div>
                              <div className="text-[9px] font-bold text-[#262422] truncate px-0.5">
                                {product.name}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-3 text-center text-[11px] text-[#78716c]">
                          Select one or more product photos from the left list to send.
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={selectedImagesPayload.length === 0}
                        onClick={() =>
                          handleSendSelectedImagesToCustomer(
                            selectedImagesPayload,
                            whatsappLines,
                            displayMobile
                          )
                        }
                        className="sm:col-span-2 px-4 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white font-bold flex items-center justify-center gap-2 whitespace-nowrap shadow-xs"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>
                          Send {selectedImagesPayload.length} Selected Image
                          {selectedImagesPayload.length === 1 ? '' : 's'} to{' '}
                          {displayCustomer} (WhatsApp / Share)
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={activeProducts.length === 0}
                        onClick={async () => {
                          const saved = handlePrepareShare('Combined PDF');
                          await exportGalleryCollectionPdf({
                            customerName: saved?.customerName || displayCustomer,
                            projectName: shareProjectName.trim() || undefined,
                            includePrices: shareIncludePrices,
                            priceDisplayMode,
                            customPricesByProduct:
                              priceDisplayMode === 'custom'
                                ? customPricesByProduct
                                : undefined,
                            resolvedRatesByProduct: buildResolvedRatesMap(activeProducts),
                            selectedVariantsByProduct,
                            products: activeProducts,
                            selectedImageIdsByProduct,
                            categories,
                            allBrochures: brochures,
                            scopeLinks,
                            brochurePageRefs: collectionPageRefs,
                            notes: shareNotes,
                          });
                        }}
                        className="px-4 py-3 rounded-2xl bg-[#1e1e24] hover:bg-black disabled:opacity-45 text-white font-bold flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <Download className="w-4 h-4 text-[#fce5be]" />
                        <span>Download Combined PDF</span>
                      </button>

                      <button
                        type="button"
                        disabled={selectedImagesPayload.length === 0}
                        onClick={() =>
                          handleDownloadCollectionImages(selectedImagesPayload)
                        }
                        className="px-4 py-2.5 rounded-2xl bg-[#faf7f2] hover:bg-[#f0ece5] disabled:opacity-45 border border-[#ece5db] text-[#262422] font-bold flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <Images className="w-4 h-4" />
                        <span>
                          Download Selected Images ({selectedImagesPayload.length})
                        </span>
                      </button>

                      <a
                        href={`https://wa.me/${
                          displayMobile ? `91${displayMobile.replace(/\D/g, '')}` : ''
                        }?text=${encodeURIComponent(whatsappLines)}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => handlePrepareShare('WhatsApp')}
                        className="px-4 py-2.5 rounded-2xl bg-[#eef8f2] hover:bg-[#dff2e7] border border-emerald-200 text-emerald-900 font-bold flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Send WhatsApp Message Only</span>
                      </a>

                      <button
                        type="button"
                        disabled={activeProducts.length === 0}
                        onClick={async () => {
                          const shareObj = preparedShare || handlePrepareShare('Shareable Link');
                          if (!shareObj) return;
                          try {
                            await navigator.clipboard.writeText(getShareUrl(shareObj));
                          } catch {
                            // ignore
                          }
                          setCopiedShareLink(true);
                          setTimeout(() => setCopiedShareLink(false), 2200);
                        }}
                        className="px-4 py-2.5 rounded-2xl bg-[#faf7f2] hover:bg-[#f0ece5] border border-[#ece5db] text-[#262422] font-bold flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        {copiedShareLink ? (
                          <>
                            <Check className="w-4 h-4 text-emerald-700" />
                            <span className="text-emerald-700">Collection Link Copied</span>
                          </>
                        ) : (
                          <>
                            <Link2 className="w-4 h-4" />
                            <span>Copy Shareable Link</span>
                          </>
                        )}
                      </button>
                    </div>

                    {preparedShare && (
                      <div className="p-3.5 rounded-2xl bg-[#f8ecd0]/60 border border-[#e7d3a3] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-[#3c2a1d]">
                            Shareable Link Ready ({preparedShare.id})
                          </div>
                          <div className="text-[11px] font-mono text-[#64573e] truncate">
                            {getShareUrl(preparedShare)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveCustomerCollection(preparedShare)}
                          className="px-3 py-1.5 rounded-xl bg-[#1e1e24] text-white font-bold whitespace-nowrap shrink-0"
                        >
                          Open Customer View
                        </button>
                      </div>
                    )}

                    {/* Direct Sync to Customer Requirements & Quotation PDF */}
                    <div className="p-4 rounded-2xl bg-[#faf7f2] border border-[#ece5db] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-[#262422]">
                          Save Selected Products to Customer Requirements &amp; Quotation
                        </div>
                        <div className="text-[11px] text-[#78716c]">
                          Creates/updates enquiry items with all selected photos, matching PDF brochures &amp; To-Do status
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={activeProducts.length === 0}
                        onClick={() => {
                          const target = preparedShare || handlePrepareShare('Shareable Link') || currentShare;
                          handleSyncCollectionToRequirement(target, selectedProductIds, true);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white font-bold whitespace-nowrap shrink-0"
                      >
                        Add to Enquiry &amp; Quote PDF
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* 6. SHARING HISTORY */}
      {activeTabView === 'history' && (
        <div className="bg-white p-5 sm:p-6 rounded-[26px] border border-[#ebe4d8] shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ebe4d8] pb-3">
            <div>
              <h2 className="text-base font-extrabold text-[#1e1e24]">
                Customer Sharing History &amp; Selections
              </h2>
              <p className="text-xs text-[#6b655e]">
                Track every shared product collection, customer likes, and conversions to Customer Requirements &amp; Quotations
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTabView('share-collection')}
              className={DARK_CTA_PILL}
            >
              + New Collection Share
            </button>
          </div>

          <div className="divide-y divide-[#ebe4d8]/70">
            {shares.map((sh) => {
              const sharedProds = products.filter((p) => sh.productIds.includes(p.id));
              const likedIds =
                sh.selectedByCustomerProductIds.length > 0
                  ? sh.selectedByCustomerProductIds
                  : sh.productIds;
              return (
                <div
                  key={sh.id}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-sm text-[#1e1e24]">
                        {sh.customerName}
                      </span>
                      {sh.projectName && (
                        <span className="text-xs font-semibold text-[#1d5235]">
                          · {sh.projectName}
                        </span>
                      )}
                      <span className="text-[11px] font-mono text-[#6b655e]">
                        · {sh.id} · {sh.channel}
                      </span>
                      {sh.linkedRequirementId && (
                        <span className="text-[11px] font-bold text-[#6b5122]">
                          · Linked {sh.linkedRequirementId}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#6b655e] tabular-nums">
                      Shared {sharedProds.length} products ({sharedProds.map((p) => p.name).join(', ')}) ·{' '}
                      {sh.includePrices ? 'Prices included' : 'Prices hidden'} ·{' '}
                      {formatDateDisplay(sh.sharedAt)}
                    </div>
                    {sh.notes && (
                      <div className="text-[11px] text-[#57534e]">{sh.notes}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveCustomerCollection(sh)}
                      className={NEUTRAL_PILL_BTN}
                    >
                      Open Customer Selection ({sh.selectedByCustomerProductIds.length}/{sh.productIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleSyncCollectionToRequirement(sh, likedIds, true)
                      }
                      className={DARK_CTA_PILL}
                    >
                      Add to Enquiry &amp; Quote PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FIXED RIGHT SIDEBAR: PRODUCT DETAILS & OPTIONS */}
      {previewProduct && (
        <>
          <div
            onClick={() => setPreviewProduct(null)}
            className="lg:hidden fixed inset-0 z-40 bg-black/35 backdrop-blur-[1px]"
          />
          <aside
            aria-label="Product details sidebar"
            className="fixed top-0 right-0 bottom-0 z-50 w-full sm:w-[440px] xl:w-[460px] bg-white border-l border-[#ebe4d8] shadow-[-10px_0_32px_rgba(30,30,36,0.09)] flex flex-col"
          >
            {/* Sticky Sidebar Header */}
            <div className="px-5 py-4 border-b border-[#ebe4d8] flex items-start justify-between gap-3 bg-white shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                  <span className="px-2 py-0.5 rounded-full bg-[#faf7f2] border border-[#ebe4d8] text-[#57534e] text-[10px] font-bold tabular-nums">
                    {previewProduct.sku}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      previewProduct.approvalStatus === 'Needs Review'
                        ? 'bg-[#fef3c7] text-[#92400e]'
                        : previewProduct.isHidden || previewProduct.approvalStatus === 'Draft'
                        ? 'bg-[#f5f3ef] text-[#6b655e]'
                        : 'bg-[#e9f9ef] text-[#15803d]'
                    }`}
                  >
                    {previewProduct.isHidden
                      ? 'Hidden'
                      : previewProduct.approvalStatus || 'Published'}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-[#1e1e24] leading-snug truncate">
                  {previewProduct.name}
                </h3>
                <p className="text-[11px] text-[#78716c] truncate">
                  {getCategoryLabels(previewProduct).catName}
                  {getCategoryLabels(previewProduct).subName
                    ? ` / ${getCategoryLabels(previewProduct).subName}`
                    : ''}
                  {previewProduct.commonProductId
                    ? ` · POS ID: ${previewProduct.commonProductId}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
                aria-label="Close product details"
                title="Close sidebar"
                className="w-8 h-8 rounded-full border border-[#ebe4d8] bg-[#fdfbf8] hover:bg-[#f2ece2] text-[#57534e] flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Sidebar Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              {(() => {
                const variants = previewProduct.variants || [];
                const prodBatches = purchaseBatches.filter(
                  (b) => b.productId === previewProduct.id
                );
                const uniqueSizes = Array.from(
                  new Set(
                    [
                      ...variants.map((v) => v.size),
                      ...prodBatches.map((b) => b.size),
                      previewProduct.size,
                    ]
                      .map((s) => (s || '').trim())
                      .filter(Boolean)
                  )
                );
                const uniqueColors = Array.from(
                  new Set(
                    [
                      ...variants.map((v) => v.color),
                      ...previewProduct.availableColors,
                      ...prodBatches.map((b) => b.color),
                    ]
                      .map((s) => (s || '').trim())
                      .filter(Boolean)
                  )
                );
                const uniqueVarieties = Array.from(
                  new Set(
                    [
                      ...variants.map((v) => v.variety || ''),
                      ...prodBatches.map((b) => b.variety || ''),
                      previewProduct.variety,
                    ]
                      .map((s) => (s || '').trim())
                      .filter(Boolean)
                  )
                );

                const activeSel = selectedVariantsByProduct[previewProduct.id] || {
                  size: variants[0]?.size || uniqueSizes[0] || previewProduct.size || '',
                  color:
                    variants[0]?.color ||
                    uniqueColors[0] ||
                    previewProduct.availableColors[0] ||
                    '',
                  variety:
                    variants[0]?.variety ||
                    uniqueVarieties[0] ||
                    previewProduct.variety ||
                    '',
                };

                const matchedVar = getProductVariantRate(previewProduct, activeSel);
                const previewImagesList =
                  matchedVar?.images && matchedVar.images.length > 0
                    ? [
                        ...matchedVar.images,
                        ...previewProduct.images.filter(
                          (pim) =>
                            !matchedVar.images!.some(
                              (vim) => vim.id === pim.id || vim.dataUrl === pim.dataUrl
                            )
                        ),
                      ]
                    : previewProduct.images;
                const activePreviewImg =
                  previewImagesList[previewImageIdx] || previewImagesList[0];
                const chosenForPreview = selectedProductIds.includes(previewProduct.id)
                  ? selectedImageIdsByProduct[previewProduct.id] || []
                  : [];
                const isActiveImgSelected = Boolean(
                  activePreviewImg && chosenForPreview.includes(activePreviewImg.id)
                );

                const matchingBatches = prodBatches.filter((b) => {
                  const sizeOk =
                    !activeSel.size ||
                    !b.size ||
                    b.size.toLowerCase() === activeSel.size.toLowerCase();
                  const colorOk =
                    !activeSel.color ||
                    !b.color ||
                    b.color.toLowerCase() === activeSel.color.toLowerCase();
                  const varietyOk =
                    !activeSel.variety ||
                    !b.variety ||
                    b.variety.toLowerCase() === activeSel.variety.toLowerCase();
                  return sizeOk && colorOk && varietyOk;
                });
                const fallbackBatch = matchingBatches[0] || prodBatches[0];

                const activeRetail =
                  matchedVar?.retailRate ??
                  matchingBatches[0]?.retailPriceAtPurchase ??
                  previewProduct.retailRate ??
                  previewProduct.price ??
                  0;
                const activeWholesale =
                  matchedVar?.wholesaleRate ??
                  matchingBatches[0]?.wholesalePriceAtPurchase ??
                  previewProduct.wholesaleRate ??
                  0;
                const activeSupplier =
                  matchedVar?.supplierRate ?? previewProduct.supplierRate ?? 0;
                const activePurchase =
                  matchedVar?.purchaseRate ??
                  fallbackBatch?.landedCostPerUnit ??
                  previewProduct.lastLandedCost ??
                  previewProduct.purchaseRate ??
                  activeSupplier ??
                  0;

                const gstPct = matchedVar?.gstPercent ?? previewProduct.gstPercent ?? 0;
                const taxInc =
                  matchedVar?.taxInclusive ?? previewProduct.taxInclusive ?? true;
                const retailExTax =
                  activeRetail > 0
                    ? taxInc
                      ? activeRetail / (1 + gstPct / 100)
                      : activeRetail
                    : 0;
                const wholesaleExTax =
                  activeWholesale > 0
                    ? taxInc
                      ? activeWholesale / (1 + gstPct / 100)
                      : activeWholesale
                    : 0;
                const retailProfit =
                  activeRetail > 0 && activePurchase > 0
                    ? Math.round((retailExTax - activePurchase) * 100) / 100
                    : 0;
                const retailMarginPct =
                  retailExTax > 0 && activePurchase > 0
                    ? Math.round(((retailExTax - activePurchase) / retailExTax) * 1000) /
                      10
                    : 0;
                const wholesaleProfit =
                  activeWholesale > 0 && activePurchase > 0
                    ? Math.round((wholesaleExTax - activePurchase) * 100) / 100
                    : 0;

                const previewSummary = getProductLowStockSummary(previewProduct);
                const hasVarStock =
                  matchedVar &&
                  (matchedVar.showroomStock !== undefined ||
                    matchedVar.warehouseStock !== undefined);
                const previewSr = hasVarStock
                  ? matchedVar?.showroomStock ?? 0
                  : matchingBatches.length > 0
                  ? matchingBatches.reduce((s, b) => s + (b.showroomAllocated || 0), 0)
                  : previewProduct.showroomStock ?? previewSummary.totalSr;
                const previewWh = hasVarStock
                  ? matchedVar?.warehouseStock ?? 0
                  : matchingBatches.length > 0
                  ? matchingBatches.reduce((s, b) => s + (b.warehouseAllocated || 0), 0)
                  : previewProduct.warehouseStock ?? previewSummary.totalWh;
                const previewTotal = previewSr + previewWh;
                const previewMin = previewSummary.minThreshold;
                const previewIsLow = previewMin > 0 && previewTotal < previewMin;
                const previewIsOut = previewMin > 0 && previewTotal <= 0;

                return (
                  <>
                    {/* Photo Preview & Quick Upload */}
                    <div className="space-y-2.5">
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingModalImages(true);
                        }}
                        onDragLeave={() => setIsDraggingModalImages(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDraggingModalImages(false);
                          handleDirectUploadProductImages(
                            previewProduct.id,
                            e.dataTransfer.files
                          );
                        }}
                        className={`relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#faf7f2] border transition-colors ${
                          isDraggingModalImages
                            ? 'border-emerald-600 ring-2 ring-emerald-500/40'
                            : 'border-[#ebe4d8]'
                        }`}
                      >
                        {activePreviewImg?.dataUrl ? (
                          <img
                            src={activePreviewImg.dataUrl}
                            alt={previewProduct.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <label className="w-full h-full flex flex-col items-center justify-center text-[#78716c] cursor-pointer hover:bg-[#f3ede4] transition-colors px-4 text-center">
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                handleDirectUploadProductImages(
                                  previewProduct.id,
                                  e.target.files
                                );
                                e.target.value = '';
                              }}
                            />
                            <Upload className="w-8 h-8 mb-1.5 text-emerald-700" />
                            <span className="text-xs font-bold text-[#1e1e24]">
                              Click or drop product photos
                            </span>
                            <span className="text-[11px] text-[#78716c] mt-0.5">
                              Upload one or more JPG/PNG images
                            </span>
                          </label>
                        )}
                        {activePreviewImg && (
                          <button
                            type="button"
                            onClick={() =>
                              toggleProductImageSelection(
                                previewProduct,
                                activePreviewImg.id
                              )
                            }
                            className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 shadow-xs transition-colors ${
                              isActiveImgSelected
                                ? 'bg-emerald-700 text-white'
                                : 'bg-white/95 hover:bg-white text-[#262422] border border-[#ebe4d8]'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                            <span>{isActiveImgSelected ? 'Selected' : 'Select Photo'}</span>
                          </button>
                        )}
                        {activePreviewImg && (
                          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleDirectSetCoverImage(
                                  previewProduct.id,
                                  activePreviewImg.id
                                )
                              }
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 shadow-xs transition-colors ${
                                activePreviewImg.isCover
                                  ? 'bg-[#fae4be] text-[#3c2a1d] border border-[#e7d3a3]'
                                  : 'bg-white/95 hover:bg-white text-[#262422] border border-[#ebe4d8]'
                              }`}
                            >
                              <Star className="w-3 h-3" />
                              <span>{activePreviewImg.isCover ? 'Cover' : 'Set Cover'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDirectDeleteProductImage(
                                  previewProduct.id,
                                  activePreviewImg.id,
                                  activePreviewImg.dataUrl
                                )
                              }
                              title="Delete this image"
                              aria-label="Delete image"
                              className="px-2.5 py-1 rounded-full bg-[#fdecef]/95 hover:bg-[#f9d8de] border border-[#f6cad3] text-[#9b2c43] text-[11px] font-bold flex items-center gap-1 shadow-xs transition-colors"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {previewImagesList.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-[#78716c] tabular-nums">
                              {chosenForPreview.length} of {previewImagesList.length}{' '}
                              selected
                            </span>
                            <div className="flex items-center gap-2.5 flex-wrap justify-end">
                              {chosenForPreview.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const targetImgs = previewImagesList.filter((im) =>
                                      chosenForPreview.includes(im.id)
                                    );
                                    handleDirectDeleteSelectedImages(
                                      previewProduct.id,
                                      chosenForPreview,
                                      targetImgs.map((im) => im.dataUrl)
                                    );
                                  }}
                                  className="font-bold text-[#b43c2a] hover:underline inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Delete ({chosenForPreview.length})</span>
                                </button>
                              )}
                              {previewImagesList.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => selectAllImagesForProduct(previewProduct)}
                                  className="font-bold text-emerald-800 hover:underline"
                                >
                                  Select all
                                </button>
                              )}
                              <label className="font-bold text-[#1e1e24] hover:underline cursor-pointer">
                                + Add photos
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={(e) => {
                                    handleDirectUploadProductImages(
                                      previewProduct.id,
                                      e.target.files
                                    );
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                          <div className="flex gap-2 overflow-x-auto pb-1">
                            {previewImagesList.map((im, idx) => {
                              const isImgChosen = chosenForPreview.includes(im.id);
                              return (
                                <div
                                  key={im.id}
                                  className={`group/thumb relative w-16 h-12 rounded-xl overflow-hidden border shrink-0 transition-all ${
                                    previewImageIdx === idx
                                      ? 'border-[#1e1e24] ring-1 ring-[#1e1e24]'
                                      : isImgChosen
                                      ? 'border-emerald-600'
                                      : 'border-[#ebe4d8]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setPreviewImageIdx(idx)}
                                    className="w-full h-full block"
                                  >
                                    <img
                                      src={im.dataUrl}
                                      alt={im.caption || `View ${idx + 1}`}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleProductImageSelection(previewProduct, im.id)
                                    }
                                    title={
                                      isImgChosen
                                        ? 'Remove from share'
                                        : 'Include in share'
                                    }
                                    className={`absolute top-1 left-1 w-4 h-4 rounded flex items-center justify-center shadow-2xs ${
                                      isImgChosen
                                        ? 'bg-emerald-700 text-white'
                                        : 'bg-white/90 border border-[#cfc6b8] text-transparent'
                                    }`}
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDirectDeleteProductImage(
                                        previewProduct.id,
                                        im.id,
                                        im.dataUrl
                                      );
                                    }}
                                    title="Delete this image"
                                    aria-label="Delete this image"
                                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#fdecef] hover:bg-[#f9d8de] border border-[#f6cad3] text-[#9b2c43] flex items-center justify-center shadow-2xs opacity-90 sm:opacity-0 sm:group-hover/thumb:opacity-100 focus:opacity-100 transition-opacity"
                                  >
                                    <Trash2 className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Low Stock Alert Banner inside Sidebar */}
                    {(previewIsLow || previewSummary.lowStockVariants.length > 0) && (
                      <div
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-2 text-xs ${
                          previewIsOut
                            ? 'bg-[#fdeceb] border-[#f5b4ae] text-[#991b1b]'
                            : 'bg-[#fef3c7] border-[#fcd34d] text-[#92400e]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-extrabold">
                              {previewIsOut
                                ? 'Out of Stock Alert'
                                : previewIsLow
                                ? 'Low Stock Alert'
                                : 'Variant Low Stock Alert'}
                            </div>
                            <div className="text-[11px] font-medium">
                              {previewIsLow
                                ? `Current stock (${previewTotal} ${
                                    previewProduct.unit || 'pcs'
                                  }) is below min ${previewMin}.`
                                : `${previewSummary.lowStockVariants.length} variant(s) below min ${previewMin}.`}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const target = previewProduct;
                            setPreviewProduct(null);
                            openEditProduct(target);
                          }}
                          className="px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-[11px] font-bold shrink-0"
                        >
                          Adjust
                        </button>
                      </div>
                    )}

                    {/* Variants Selector (Sizes, Colors, Varieties) */}
                    {(uniqueSizes.length > 0 ||
                      uniqueColors.length > 0 ||
                      uniqueVarieties.length > 1) && (
                      <div className="p-3.5 rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] space-y-3">
                        <div className="text-[10px] font-bold uppercase tracking-wide text-[#78716c]">
                          Variants &amp; Options
                        </div>
                        {uniqueSizes.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-[#57534e]">
                              Size
                            </div>
                            <div
                              className="flex items-center gap-1.5 overflow-x-auto flex-nowrap pb-0.5 [&::-webkit-scrollbar]:hidden"
                              style={{ scrollbarWidth: 'none' }}
                            >
                              {uniqueSizes.map((sz) => {
                                const isSelected = activeSel.size === sz;
                                return (
                                  <button
                                    key={sz}
                                    type="button"
                                    onClick={() => {
                                      setSelectedVariantsByProduct((prev) => ({
                                        ...prev,
                                        [previewProduct.id]: {
                                          size: sz,
                                          color: activeSel.color,
                                          variety: activeSel.variety,
                                        },
                                      }));
                                      setPreviewImageIdx(0);
                                    }}
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                                      isSelected
                                        ? 'bg-[#1e1e24] text-white border-[#1e1e24]'
                                        : 'bg-white text-[#262422] border-[#ebe4d8] hover:border-[#1e1e24]'
                                    }`}
                                  >
                                    {sz}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {uniqueColors.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-[#57534e]">
                              Color
                            </div>
                            <div
                              className="flex items-center gap-1.5 overflow-x-auto flex-nowrap pb-0.5 [&::-webkit-scrollbar]:hidden"
                              style={{ scrollbarWidth: 'none' }}
                            >
                              {uniqueColors.map((clr) => {
                                const isSelected = activeSel.color === clr;
                                return (
                                  <button
                                    key={clr}
                                    type="button"
                                    onClick={() => {
                                      setSelectedVariantsByProduct((prev) => ({
                                        ...prev,
                                        [previewProduct.id]: {
                                          size: activeSel.size,
                                          color: clr,
                                          variety: activeSel.variety,
                                        },
                                      }));
                                      setPreviewImageIdx(0);
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                                      isSelected
                                        ? 'bg-[#1e1e24] text-white border-[#1e1e24]'
                                        : 'bg-white text-[#262422] border-[#ebe4d8] hover:border-[#1e1e24]'
                                    }`}
                                  >
                                    <span
                                      className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                                      style={{ backgroundColor: getGalleryColorHex(clr) }}
                                    />
                                    <span>{clr}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {uniqueVarieties.length > 1 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-[#57534e]">
                              Variety
                            </div>
                            <div
                              className="flex items-center gap-1.5 overflow-x-auto flex-nowrap pb-0.5 [&::-webkit-scrollbar]:hidden"
                              style={{ scrollbarWidth: 'none' }}
                            >
                              {uniqueVarieties.map((vty) => {
                                const isSelected = activeSel.variety === vty;
                                return (
                                  <button
                                    key={vty}
                                    type="button"
                                    onClick={() => {
                                      setSelectedVariantsByProduct((prev) => ({
                                        ...prev,
                                        [previewProduct.id]: {
                                          size: activeSel.size,
                                          color: activeSel.color,
                                          variety: vty,
                                        },
                                      }));
                                      setPreviewImageIdx(0);
                                    }}
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                                      isSelected
                                        ? 'bg-[#1e1e24] text-white border-[#1e1e24]'
                                        : 'bg-white text-[#262422] border-[#ebe4d8] hover:border-[#1e1e24]'
                                    }`}
                                  >
                                    {vty}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Pricing, Cost & Profit Breakdown */}
                    <div className="p-3.5 rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#78716c]">
                          Pricing &amp; Margin
                        </span>
                        {gstPct > 0 && (
                          <span className="text-[10px] font-semibold text-[#78716c]">
                            {taxInc ? 'Incl.' : 'Excl.'} {gstPct}% GST
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                        <div className="rounded-xl bg-white border border-[#ebe4d8] p-2.5">
                          <div className="text-[10px] font-semibold text-[#6b655e]">
                            Retail Price
                          </div>
                          <div className="text-sm font-extrabold text-[#1e1e24] mt-0.5">
                            {activeRetail > 0 ? formatRupee(activeRetail) : '—'}
                          </div>
                          {activePurchase > 0 && activeRetail > 0 && (
                            <div
                              className={`text-[10px] font-semibold mt-0.5 ${
                                retailProfit >= 0 ? 'text-[#15803d]' : 'text-[#b43c2a]'
                              }`}
                            >
                              Profit {formatRupee(retailProfit)} ({retailMarginPct}%)
                            </div>
                          )}
                        </div>
                        <div className="rounded-xl bg-white border border-[#ebe4d8] p-2.5">
                          <div className="text-[10px] font-semibold text-[#6b655e]">
                            Wholesale Price
                          </div>
                          <div className="text-sm font-extrabold text-[#1e1e24] mt-0.5">
                            {activeWholesale > 0 ? formatRupee(activeWholesale) : '—'}
                          </div>
                          {activePurchase > 0 && activeWholesale > 0 && (
                            <div
                              className={`text-[10px] font-semibold mt-0.5 ${
                                wholesaleProfit >= 0
                                  ? 'text-[#15803d]'
                                  : 'text-[#b43c2a]'
                              }`}
                            >
                              Profit {formatRupee(wholesaleProfit)}
                            </div>
                          )}
                        </div>
                        <div className="rounded-xl bg-white border border-[#ebe4d8] p-2.5">
                          <div className="text-[10px] font-semibold text-[#6b655e]">
                            Landed / Purchase
                          </div>
                          <div className="font-bold text-[#1e1e24] mt-0.5">
                            {activePurchase > 0 ? formatRupee(activePurchase) : '—'}
                          </div>
                        </div>
                        <div className="rounded-xl bg-white border border-[#ebe4d8] p-2.5">
                          <div className="text-[10px] font-semibold text-[#6b655e]">
                            Supplier Rate
                          </div>
                          <div className="font-bold text-[#1e1e24] mt-0.5">
                            {activeSupplier > 0 ? formatRupee(activeSupplier) : '—'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Stock Locations Breakdown */}
                    <div className="p-3.5 rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#78716c]">
                          Stock Locations
                        </span>
                        <span className="text-[10px] font-bold text-[#57534e] tabular-nums">
                          {previewIsOut
                            ? 'Out of Stock'
                            : previewIsLow
                            ? 'Low Stock'
                            : previewProduct.availability}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                        <div className="rounded-xl bg-white border border-[#ebe4d8] p-2.5">
                          <div className="text-[10px] font-semibold text-[#6b655e]">
                            Showroom
                          </div>
                          <div className="font-extrabold text-[#1e1e24] mt-0.5">
                            {previewSr} {previewProduct.unit || 'pcs'}
                          </div>
                        </div>
                        <div className="rounded-xl bg-white border border-[#ebe4d8] p-2.5">
                          <div className="text-[10px] font-semibold text-[#6b655e]">
                            Warehouse
                          </div>
                          <div className="font-extrabold text-[#1e1e24] mt-0.5">
                            {previewWh} {previewProduct.unit || 'pcs'}
                          </div>
                        </div>
                        <div className="rounded-xl bg-white border border-[#ebe4d8] p-2.5">
                          <div className="text-[10px] font-semibold text-[#6b655e]">
                            Total / Min
                          </div>
                          <div className="font-extrabold text-[#1e1e24] mt-0.5">
                            {previewTotal}
                            {previewMin > 0 ? ` / ${previewMin}` : ''}
                          </div>
                        </div>
                      </div>
                    </div>

                    {previewProduct.description && (
                      <p className="text-xs text-[#57534e] leading-relaxed">
                        {previewProduct.description}
                      </p>
                    )}

                    {/* Supplier Mappings & Original Brochure Source Pages */}
                    {((previewProduct.supplierMappings?.length || 0) > 0 ||
                      (previewProduct.sourceBrochures?.length || 0) > 0) && (
                      <div className="p-3.5 rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] space-y-2">
                        <div className="text-[10px] font-bold uppercase text-[#78716c]">
                          Supplier Mappings &amp; Source References
                        </div>
                        {(previewProduct.supplierMappings || []).map((sup) => (
                          <div
                            key={sup.id}
                            className="p-2 rounded-xl bg-white border border-[#ebe4d8] flex items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-[#262422] truncate">
                                {sup.supplierName}
                                {sup.supplierCode ? ` · ${sup.supplierCode}` : ''}
                              </div>
                              <div className="text-[10px] text-[#78716c] truncate">
                                {sup.sourceBrochureTitle
                                  ? `${sup.sourceBrochureTitle}${
                                      sup.pageNumber ? ` (p.${sup.pageNumber})` : ''
                                    }`
                                  : 'Direct supplier mapping'}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-extrabold text-[#1e1e24] tabular-nums">
                                {sup.supplierRate ? formatRupee(sup.supplierRate) : '—'}
                              </span>
                              {sup.sourceBrochureId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMatchingBrochureId(sup.sourceBrochureId!);
                                    setPreviewBrochurePageNum(sup.pageNumber || 1);
                                    setPreviewProduct(null);
                                    setActiveTabView('brochure-matching');
                                  }}
                                  className="px-2 py-1 rounded-full bg-[#fae4be] hover:bg-[#f5d8a4] text-[#3c2a1d] font-bold text-[10px] whitespace-nowrap"
                                >
                                  Open p.{sup.pageNumber || 1}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Matching PDF Brochures */}
                    <div className="p-3.5 rounded-2xl bg-[#fdfbf8] border border-[#ebe4d8] space-y-2">
                      <div className="text-[10px] font-bold uppercase text-[#78716c]">
                        Matching PDF Brochures
                      </div>
                      {getMatchingBrochuresForProduct(
                        previewProduct,
                        brochures,
                        scopeLinks
                      ).map(({ brochure, matchReasons }) => {
                        const sourcePageRef = previewProduct.sourceBrochures?.find(
                          (s) => s.brochureId === brochure.id
                        );
                        const targetPage =
                          sourcePageRef?.pageNumber || brochure.pages[0]?.pageNumber || 1;
                        return (
                          <div
                            key={brochure.id}
                            className="p-2.5 rounded-xl bg-white border border-[#ebe4d8] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-[#262422] truncate">
                                {brochure.title}
                              </div>
                              <div className="text-[10px] text-[#78716c]">
                                {brochure.supplierName} · {brochure.pageCount} pages ·{' '}
                                {matchReasons.join(', ')}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setMatchingBrochureId(brochure.id);
                                setPreviewBrochurePageNum(targetPage);
                                setPreviewProduct(null);
                                setActiveTabView('brochure-matching');
                              }}
                              className="px-2.5 py-1 rounded-full bg-[#1e1e24] text-white font-bold text-[10px] whitespace-nowrap shrink-0"
                            >
                              Open p.{targetPage}
                            </button>
                          </div>
                        );
                      })}
                      {getMatchingBrochuresForProduct(
                        previewProduct,
                        brochures,
                        scopeLinks
                      ).length === 0 && (
                        <div className="text-[11px] text-[#78716c]">
                          No brochure linked yet. Link one in Brochure Matching or Edit Product.
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Sticky Sidebar Footer Actions */}
            <div className="px-5 py-3.5 border-t border-[#ebe4d8] bg-[#fdfbf8] flex items-center gap-2 shrink-0 text-xs">
              <button
                type="button"
                onClick={() => {
                  const prod = previewProduct;
                  setQuickWaShareTitle(`Share ${prod.name} on WhatsApp`);
                  setQuickWaShareItems(mapGalleryProductsToShareItems([prod]));
                }}
                className="flex-1 px-3.5 py-2 rounded-full bg-[#166534] hover:bg-[#14532d] text-white font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shadow-2xs transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedProductIds.includes(previewProduct.id)) {
                    toggleProductSelection(previewProduct.id);
                  }
                  setPreviewProduct(null);
                  setActiveTabView('share-collection');
                }}
                className="px-3.5 py-2 rounded-full bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>
                  Collection (
                  {selectedProductIds.includes(previewProduct.id)
                    ? (selectedImageIdsByProduct[previewProduct.id] || []).length || 1
                    : 1}
                  )
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const prod = previewProduct;
                  setPreviewProduct(null);
                  openEditProduct(prod);
                }}
                className="px-3.5 py-2 rounded-full bg-white hover:bg-[#faf7f2] border border-[#ebe4d8] text-[#262422] font-bold whitespace-nowrap transition-colors"
              >
                Edit
              </button>
            </div>
          </aside>
        </>
      )}

      {/* INTERACTIVE CUSTOMER COLLECTION LOOKBOOK MODAL */}
      {activeCustomerCollection && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#faf7f2] rounded-[26px] border border-[#ebe4d8] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-5 sm:p-6 bg-white border-b border-[#ebe4d8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sticky top-0 z-10">
              <div>
                <div className="text-[11px] font-bold text-emerald-800">
                  Grow Naturals · Curated Product Collection ({activeCustomerCollection.id})
                </div>
                <h3 className="text-lg font-extrabold text-[#262422]">
                  Prepared for {activeCustomerCollection.customerName}
                  {activeCustomerCollection.projectName
                    ? ` — ${activeCustomerCollection.projectName}`
                    : ''}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCustomerCollection(null)}
                className="p-2 rounded-xl hover:bg-stone-100 text-[#57534e] self-end sm:self-auto"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {products
                  .filter((p) => activeCustomerCollection.productIds.includes(p.id))
                  .map((prod) => {
                    const sharedImages = getSelectedImagesForProduct(
                      prod,
                      activeCustomerCollection.selectedImageIdsByProduct
                    );
                    const activeIdx = Math.min(
                      lookbookImgIdxByProduct[prod.id] || 0,
                      Math.max(0, sharedImages.length - 1)
                    );
                    const activePhoto = sharedImages[activeIdx] || sharedImages[0];
                    const isLiked =
                      activeCustomerCollection.selectedByCustomerProductIds.includes(
                        prod.id
                      );
                    const { catName, subName } = getCategoryLabels(prod);
                    const colPriceMode =
                      activeCustomerCollection.priceDisplayMode ||
                      (activeCustomerCollection.includePrices ? 'retail' : 'none');
                    const selVar =
                      activeCustomerCollection.selectedVariantsByProduct?.[prod.id];
                    const varMatch = getProductVariantRate(prod, selVar);
                    const resolvedRetail =
                      varMatch?.retailRate ?? prod.retailRate ?? prod.price;
                    const resolvedWholesale =
                      varMatch?.wholesaleRate ?? prod.wholesaleRate;
                    const shownPrice =
                      colPriceMode === 'none'
                        ? undefined
                        : colPriceMode === 'custom' &&
                          activeCustomerCollection.customPricesByProduct?.[prod.id] !==
                            undefined
                        ? activeCustomerCollection.customPricesByProduct[prod.id]
                        : colPriceMode === 'wholesale'
                        ? resolvedWholesale
                        : resolvedRetail;

                    return (
                      <div
                        key={prod.id}
                        className={`bg-white rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                          isLiked
                            ? 'border-emerald-600 ring-1 ring-emerald-500/40'
                            : 'border-[#ece5db]'
                        }`}
                      >
                        <div>
                          <div className="relative aspect-[4/3] bg-[#faf7f2] overflow-hidden">
                            {activePhoto?.dataUrl && (
                              <img
                                src={activePhoto.dataUrl}
                                alt={prod.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                            {sharedImages.length > 1 && (
                              <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-black/70 text-white text-[10px] font-bold tabular-nums">
                                {activeIdx + 1}/{sharedImages.length}
                              </span>
                            )}
                          </div>
                          {sharedImages.length > 1 && (
                            <div className="px-3 pt-2 flex gap-1.5 overflow-x-auto">
                              {sharedImages.map((im, idx) => (
                                <button
                                  key={im.id}
                                  type="button"
                                  onClick={() =>
                                    setLookbookImgIdxByProduct((prev) => ({
                                      ...prev,
                                      [prod.id]: idx,
                                    }))
                                  }
                                  className={`w-10 h-8 rounded-lg overflow-hidden border shrink-0 ${
                                    activeIdx === idx
                                      ? 'border-[#1e1e24] ring-1 ring-[#1e1e24]'
                                      : 'border-[#ece5db]'
                                  }`}
                                >
                                  <img
                                    src={im.dataUrl}
                                    alt={im.caption || `${prod.name} ${idx + 1}`}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                          <div className="p-3.5 space-y-1">
                            <div className="font-extrabold text-sm text-[#262422]">
                              {prod.name}
                            </div>
                            <div className="text-[11px] text-[#78716c]">
                              {catName}
                              {subName ? ` / ${subName}` : ''} ·{' '}
                              {[selVar?.size || prod.size, selVar?.color]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                            {colPriceMode === 'both' ? (
                              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs font-black text-[#1e1e24] tabular-nums">
                                {resolvedWholesale !== undefined && resolvedWholesale > 0 && (
                                  <span>Wholesale: {formatRupee(resolvedWholesale)}</span>
                                )}
                                {resolvedRetail !== undefined && resolvedRetail > 0 && (
                                  <span>Retail: {formatRupee(resolvedRetail)}</span>
                                )}
                              </div>
                            ) : (
                              shownPrice !== undefined &&
                              shownPrice > 0 && (
                                <div className="font-black text-sm text-[#1e1e24] tabular-nums pt-0.5">
                                  {colPriceMode === 'wholesale' ? 'Wholesale: ' : ''}
                                  {formatRupee(shownPrice)}
                                </div>
                              )
                            )}
                          </div>
                        </div>

                        <div className="p-3 pt-0">
                          <button
                            type="button"
                            onClick={() => {
                              const nextLiked = isLiked
                                ? activeCustomerCollection.selectedByCustomerProductIds.filter(
                                    (id) => id !== prod.id
                                  )
                                : [
                                    ...activeCustomerCollection.selectedByCustomerProductIds,
                                    prod.id,
                                  ];
                              setActiveCustomerCollection({
                                ...activeCustomerCollection,
                                selectedByCustomerProductIds: nextLiked,
                              });
                              setShares((prev) =>
                                prev.map((s) =>
                                  s.id === activeCustomerCollection.id
                                    ? { ...s, selectedByCustomerProductIds: nextLiked }
                                    : s
                                )
                              );
                            }}
                            className={`w-full py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors ${
                              isLiked
                                ? 'bg-emerald-700 text-white'
                                : 'bg-[#faf7f2] hover:bg-[#fae4be]/50 border border-[#ece5db] text-[#262422]'
                            }`}
                          >
                            <Heart className="w-3.5 h-3.5" />
                            <span>{isLiked ? 'Selected by Customer' : 'Select This Item'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>

              <div className="bg-white p-4 rounded-2xl border border-[#ece5db] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-[#57534e]">
                  <span className="font-bold text-[#262422] tabular-nums">
                    {activeCustomerCollection.selectedByCustomerProductIds.length}
                  </span>{' '}
                  item(s) marked as liked by {activeCustomerCollection.customerName}. Save directly to Customer Requirements &amp; To-Do List.
                </div>
                <button
                  type="button"
                  disabled={
                    activeCustomerCollection.selectedByCustomerProductIds.length === 0
                  }
                  onClick={() => {
                    handleSyncCollectionToRequirement(
                      activeCustomerCollection,
                      activeCustomerCollection.selectedByCustomerProductIds,
                      false
                    );
                    setActiveCustomerCollection(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#1e1e24] hover:bg-black disabled:opacity-45 text-white font-bold whitespace-nowrap shrink-0"
                >
                  Add Liked Items to Enquiry &amp; To-Do
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SHARE METHOD MODAL (WHATSAPP OR EMAIL) */}
      {isShareMethodModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-5 sm:p-6 border-b border-[#ebe4d8] flex items-center justify-between gap-3 sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-lg font-extrabold text-[#262422]">
                  Share Selected Images
                </h3>
                <p className="text-xs text-[#78716c] tabular-nums">
                  Choose WhatsApp or Email to send {selectedImagesPayload.length} selected
                  product image{selectedImagesPayload.length === 1 ? '' : 's'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsShareMethodModalOpen(false)}
                className="p-2 rounded-xl hover:bg-stone-100 text-[#57534e]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 text-xs">
              {/* Selected Images Strip */}
              <div className="p-3 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-2">
                <div className="text-[10px] font-bold uppercase text-[#78716c]">
                  Selected Photos ({selectedImagesPayload.length})
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {selectedImagesPayload.map(({ product, image }) => (
                    <div
                      key={`${product.id}-${image.id}`}
                      className="relative w-18 shrink-0 rounded-xl bg-white border border-[#ece5db] p-1 space-y-1"
                    >
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden">
                        <img
                          src={image.dataUrl}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => toggleProductImageSelection(product, image.id)}
                          title="Remove photo"
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                      <div className="text-[9px] font-bold text-[#262422] truncate">
                        {product.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recipient Target */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5 bg-[#faf7f2] p-1 rounded-xl border border-[#ece5db]">
                  <button
                    type="button"
                    onClick={() => setShareAssignmentMode('existing')}
                    className={`py-1.5 rounded-lg font-bold transition-colors ${
                      shareAssignmentMode === 'existing'
                        ? 'bg-[#1e1e24] text-white'
                        : 'text-[#57534e]'
                    }`}
                  >
                    Existing Enquiry
                  </button>
                  <button
                    type="button"
                    onClick={() => setShareAssignmentMode('new')}
                    className={`py-1.5 rounded-lg font-bold transition-colors ${
                      shareAssignmentMode === 'new'
                        ? 'bg-[#1e1e24] text-white'
                        : 'text-[#57534e]'
                    }`}
                  >
                    Enter Recipient
                  </button>
                </div>

                {shareAssignmentMode === 'existing' ? (
                  <select
                    value={shareRequirementId}
                    onChange={(e) => setShareRequirementId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] font-semibold outline-none"
                  >
                    {requirements.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.id} · {r.customerName} ({r.mobileNumber || 'No phone'})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={shareCustomerName}
                      onChange={(e) => setShareCustomerName(e.target.value)}
                      placeholder="Customer Name"
                      className="px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                    />
                    <input
                      type="tel"
                      value={shareCustomerMobile}
                      onChange={(e) => setShareCustomerMobile(e.target.value)}
                      placeholder="WhatsApp Mobile No."
                      className="px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                    />
                  </div>
                )}

                <input
                  type="email"
                  value={shareCustomerEmail}
                  onChange={(e) => setShareCustomerEmail(e.target.value)}
                  placeholder="Customer Email address (for Email sharing)"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none"
                />

                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-[#78716c] uppercase">
                    Customer Pricing Visibility
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-[#faf7f2] p-1 rounded-xl border border-[#ece5db]">
                    {(
                      [
                        { id: 'none', label: 'Without Rates' },
                        { id: 'retail', label: 'Retail Rates' },
                        { id: 'wholesale', label: 'Wholesale Rates' },
                        { id: 'both', label: 'Both Rates' },
                        { id: 'custom', label: 'Custom Quote' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setPriceDisplayMode(mode.id)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                          priceDisplayMode === mode.id
                            ? 'bg-[#1e1e24] text-white'
                            : 'text-[#57534e]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>

                  {priceDisplayMode === 'custom' && selectedProductIds.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      {products
                        .filter((p) => selectedProductIds.includes(p.id))
                        .map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-2 bg-[#faf7f2] px-2.5 py-1.5 rounded-xl border border-[#ece5db]"
                          >
                            <span className="truncate font-bold text-[#262422]">
                              {p.name}
                            </span>
                            <input
                              type="number"
                              min={0}
                              value={
                                customPricesByProduct[p.id] ??
                                getProductRetailPrice(p) ??
                                ''
                              }
                              onChange={(e) =>
                                setCustomPricesByProduct((prev) => ({
                                  ...prev,
                                  [p.id]: Number(e.target.value),
                                }))
                              }
                              className="w-20 px-2 py-1 rounded-lg border border-emerald-300 bg-white text-right font-bold tabular-nums outline-none"
                            />
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Share Method Choices: WhatsApp Share Quick-Action + Message Template Preview + Email */}
              {(() => {
                const activeProds = products.filter((p) =>
                  selectedProductIds.includes(p.id)
                );
                const reqObj =
                  shareAssignmentMode === 'existing'
                    ? requirements.find((r) => r.id === shareRequirementId)
                    : undefined;
                const displayCustomer =
                  reqObj?.customerName || shareCustomerName.trim() || 'Customer';
                const displayMobile =
                  reqObj?.mobileNumber || shareCustomerMobile.trim() || '';

                const formattedTemplate = buildWhatsAppMessageTemplate({
                  customerName: displayCustomer,
                  activeProds,
                  shareObj: preparedShare || undefined,
                  notes: shareNotes,
                });

                return (
                  <div className="space-y-3 pt-1">
                    {/* Clickable WhatsApp Message Template Preview */}
                    <div className="p-3 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase text-[#78716c]">
                          WhatsApp Message Preview ({shareIncludePrices ? 'Pricing Enabled' : 'Prices Hidden'})
                        </span>
                        <button
                          type="button"
                          disabled={selectedImagesPayload.length === 0}
                          onClick={() =>
                            handleCopyWhatsAppTemplate({
                              customerName: displayCustomer,
                              activeProds,
                              notes: shareNotes,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-[#1e1e24] hover:bg-black disabled:opacity-45 text-white text-[10px] font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs whitespace-nowrap"
                        >
                          {copiedWhatsAppTemplate ? (
                            <>
                              <Check className="w-3 h-3 text-[#fce5be]" />
                              <span className="text-[#fce5be]">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 text-[#fce5be]" />
                              <span>Copy WhatsApp Template</span>
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap break-words font-sans text-[11px] leading-relaxed text-[#262422] bg-white p-2.5 rounded-xl border border-[#ece5db]">
                        {formattedTemplate}
                      </pre>
                    </div>

                    {/* Prominent Quick Actions: Copy WhatsApp Template + WhatsApp Share */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={selectedImagesPayload.length === 0}
                        onClick={() =>
                          handleCopyWhatsAppTemplate({
                            customerName: displayCustomer,
                            activeProds,
                            notes: shareNotes,
                          })
                        }
                        className="p-3.5 rounded-2xl bg-[#faf7f2] hover:bg-[#f2ece3] disabled:opacity-45 border border-[#dcd2c4] text-[#262422] flex items-center justify-between gap-2.5 transition-colors text-left"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-[#1e1e24] text-[#fce5be] flex items-center justify-center shrink-0">
                            {copiedWhatsAppTemplate ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-extrabold text-xs truncate">
                              {copiedWhatsAppTemplate ? 'Template Copied!' : 'Copy WhatsApp Template'}
                            </div>
                            <div className="text-[10px] text-[#78716c] leading-snug">
                              Links, {shareIncludePrices ? 'prices & ' : ''}CTA ready to paste
                            </div>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={selectedImagesPayload.length === 0}
                        onClick={() =>
                          handleQuickWhatsAppShare({
                            customerName: displayCustomer,
                            customerMobile: displayMobile,
                            activeProds,
                            notes: shareNotes,
                          })
                        }
                        className="p-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white flex items-center justify-between gap-2.5 transition-colors shadow-xs text-left"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                            <MessageCircle className="w-4 h-4 text-[#fce5be]" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-extrabold text-xs truncate">WhatsApp Share</div>
                            <div className="text-[10px] text-emerald-100 leading-snug truncate">
                              Open WhatsApp for {displayCustomer}
                            </div>
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-emerald-100" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={selectedImagesPayload.length === 0}
                        onClick={async () => {
                          await handleSendSelectedImagesToCustomer(
                            selectedImagesPayload,
                            formattedTemplate,
                            displayMobile
                          );
                          setIsShareMethodModalOpen(false);
                        }}
                        className="p-3.5 rounded-2xl bg-[#eef8f2] hover:bg-[#dff2e7] disabled:opacity-45 border border-emerald-200 text-emerald-950 text-left space-y-1 transition-colors"
                      >
                        <div className="flex items-center gap-2 font-extrabold text-xs">
                          <Images className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Send Photos + WhatsApp</span>
                        </div>
                        <p className="text-[11px] text-emerald-800 leading-snug">
                          Attach/download {selectedImagesPayload.length} photo(s) with message
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={selectedImagesPayload.length === 0}
                        onClick={() =>
                          handleSendSelectedImagesViaEmail(
                            selectedImagesPayload,
                            displayCustomer,
                            shareCustomerEmail
                          )
                        }
                        className="p-3.5 rounded-2xl bg-[#1e1e24] hover:bg-black disabled:opacity-45 text-white text-left space-y-1 transition-colors"
                      >
                        <div className="flex items-center gap-2 font-extrabold text-xs">
                          <Mail className="w-3.5 h-3.5 text-[#fce5be]" />
                          <span>Email</span>
                        </div>
                        <p className="text-[11px] text-stone-300 leading-snug">
                          Open email draft &amp; download photos to attach
                        </p>
                      </button>
                    </div>
                  </div>
                );
              })()}

              <div className="pt-2 border-t border-[#f0ece5] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setIsShareMethodModalOpen(false);
                    setActiveTabView('share-collection');
                  }}
                  className="text-[11px] font-bold text-emerald-800 hover:underline"
                >
                  Open full Collection, PDF &amp; Link options →
                </button>
                <button
                  type="button"
                  onClick={() => setIsShareMethodModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#262422] font-bold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <QuickWhatsAppShareModal
        isOpen={Boolean(quickWaShareItems && quickWaShareItems.length > 0)}
        onClose={() => setQuickWaShareItems(null)}
        items={quickWaShareItems || EMPTY_SHARE_ITEMS}
        title={quickWaShareTitle}
      />

      {/* DOWNLOAD PRODUCT BROCHURE PDF MODAL (WHOLESALE / RETAIL · WITH RATES / WITHOUT RATES) */}
      {pdfBrochureProductIds && pdfBrochureProductIds.length > 0 && (() => {
        const targetProducts = products.filter((p) =>
          pdfBrochureProductIds.includes(p.id)
        );
        const effectivePdfMode: 'retail' | 'wholesale' | 'both' | 'none' = !pdfIncludeRates
          ? 'none'
          : pdfAudienceType;
        const audienceLabel =
          pdfAudienceType === 'wholesale'
            ? 'Wholesale'
            : pdfAudienceType === 'both'
            ? 'Wholesale & Retail'
            : 'Retail';

        return (
          <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
              <div className="p-5 sm:p-6 border-b border-[#ebe4d8] flex items-center justify-between gap-3 sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-lg font-extrabold text-[#1e1e24] flex items-center gap-2">
                    <FileText className="w-5 h-5 text-[#1d5235]" />
                    <span>Download Product Brochure (PDF)</span>
                  </h3>
                  <p className="text-xs text-[#6b655e] mt-0.5 tabular-nums">
                    {targetProducts.length} selected product
                    {targetProducts.length === 1 ? '' : 's'} · Choose Wholesale or Retail &amp; whether to include rates
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPdfBrochureProductIds(null)}
                  className="p-2 rounded-xl hover:bg-stone-100 text-[#57534e]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-4 text-xs">
                {/* Step 1: Brochure Type (Retail / Wholesale / Both) */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#78716c]">
                    1. Brochure For (Customer Type)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: 'retail',
                          title: 'Retail',
                          sub: 'End-customer brochure',
                        },
                        {
                          id: 'wholesale',
                          title: 'Wholesale',
                          sub: 'Trade / dealer brochure',
                        },
                        {
                          id: 'both',
                          title: 'Both',
                          sub: 'Wholesale & Retail',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = pdfAudienceType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPdfAudienceType(opt.id)}
                          className={`p-3 rounded-2xl border text-left transition-all ${
                            active
                              ? 'bg-[#1e1e24] border-[#1e1e24] text-white shadow-xs'
                              : 'bg-[#faf7f2] hover:bg-[#f2ece3] border-[#ece5db] text-[#262422]'
                          }`}
                        >
                          <div className="font-extrabold text-xs">{opt.title}</div>
                          <div
                            className={`text-[10px] mt-0.5 ${
                              active ? 'text-[#fce5be]' : 'text-[#78716c]'
                            }`}
                          >
                            {opt.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: Rate Visibility (With Rates vs Without Rates) */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#78716c]">
                    2. Rate Display in PDF
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPdfIncludeRates(true)}
                      className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-2.5 ${
                        pdfIncludeRates
                          ? 'bg-[#e9f7ee] border-[#15803d] text-[#14532d] ring-1 ring-[#86efac]'
                          : 'bg-[#faf7f2] hover:bg-[#f2ece3] border-[#ece5db] text-[#262422]'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          pdfIncludeRates ? 'text-[#15803d]' : 'text-[#a8a29e]'
                        }`}
                      />
                      <div>
                        <div className="font-extrabold text-xs">With Rates</div>
                        <div className="text-[10px] opacity-80 mt-0.5">
                          Include {audienceLabel} prices in summary table &amp; lookbook
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPdfIncludeRates(false)}
                      className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-2.5 ${
                        !pdfIncludeRates
                          ? 'bg-[#fdf4e3] border-[#b45309] text-[#78350f] ring-1 ring-[#fcd34d]'
                          : 'bg-[#faf7f2] hover:bg-[#f2ece3] border-[#ece5db] text-[#262422]'
                      }`}
                    >
                      <EyeOff
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          !pdfIncludeRates ? 'text-[#b45309]' : 'text-[#a8a29e]'
                        }`}
                      />
                      <div>
                        <div className="font-extrabold text-xs">Without Rates</div>
                        <div className="text-[10px] opacity-80 mt-0.5">
                          Hide all rates · Show photos, SKU, specs &amp; availability only
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Optional Prepared For */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#78716c]">
                    Prepared For (Optional)
                  </label>
                  <input
                    type="text"
                    value={pdfRecipientName}
                    onChange={(e) => setPdfRecipientName(e.target.value)}
                    placeholder={`e.g. ${
                      pdfAudienceType === 'wholesale'
                        ? 'Wholesale Partner / Nursery'
                        : 'Retail Customer'
                    }`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ece5db] bg-[#faf7f2] focus:bg-white outline-none font-medium"
                  />
                </div>

                {/* Preview of Selected Products & Rates */}
                <div className="p-3.5 rounded-2xl bg-[#faf7f2] border border-[#ece5db] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase text-[#78716c]">
                      PDF Preview ({targetProducts.length} product
                      {targetProducts.length === 1 ? '' : 's'})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        pdfIncludeRates
                          ? 'bg-[#dcfce7] text-[#14532d]'
                          : 'bg-[#fef3c7] text-[#92400e]'
                      }`}
                    >
                      {audienceLabel} · {pdfIncludeRates ? 'With Rates' : 'Without Rates'}
                    </span>
                  </div>

                  <div className="max-h-52 overflow-y-auto divide-y divide-[#ece5db] bg-white rounded-xl border border-[#ebe4d8]">
                    {targetProducts.map((prod) => {
                      const cover = prod.images.find((im) => im.isCover) || prod.images[0];
                      const { retailRate, wholesaleRate } =
                        getResolvedRatesForProduct(prod);
                      return (
                        <div
                          key={prod.id}
                          className="p-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {cover?.dataUrl ? (
                              <img
                                src={cover.dataUrl}
                                alt={prod.name}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-lg object-cover border border-[#ece5db] shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-[#faf7f2] border border-[#ece5db] flex items-center justify-center shrink-0">
                                <Images className="w-4 h-4 text-[#a8a29e]" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-[#1e1e24] truncate">
                                {prod.name}
                              </div>
                              <div className="text-[10px] text-[#78716c] truncate tabular-nums">
                                {prod.sku}
                                {prod.size ? ` · ${prod.size}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0 tabular-nums">
                            {!pdfIncludeRates ? (
                              <span className="text-[10px] font-bold text-[#78716c]">
                                Rates Hidden
                              </span>
                            ) : pdfAudienceType === 'both' ? (
                              <div className="space-y-0.5 text-[11px]">
                                <div className="font-bold text-[#1e1e24]">
                                  W: {wholesaleRate && wholesaleRate > 0 ? formatRupee(wholesaleRate) : '—'}
                                </div>
                                <div className="font-semibold text-[#57534e]">
                                  R: {retailRate && retailRate > 0 ? formatRupee(retailRate) : '—'}
                                </div>
                              </div>
                            ) : pdfAudienceType === 'wholesale' ? (
                              <div>
                                <div className="text-[9px] font-semibold text-[#78716c]">
                                  Wholesale
                                </div>
                                <div className="font-extrabold text-[#1e1e24]">
                                  {wholesaleRate && wholesaleRate > 0
                                    ? formatRupee(wholesaleRate)
                                    : 'On Request'}
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div className="text-[9px] font-semibold text-[#78716c]">
                                  Retail
                                </div>
                                <div className="font-extrabold text-[#1e1e24]">
                                  {retailRate && retailRate > 0
                                    ? formatRupee(retailRate)
                                    : 'On Request'}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPdfBrochureProductIds(null)}
                    className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#262422] font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isGeneratingBrochurePdf || targetProducts.length === 0}
                    onClick={async () => {
                      setIsGeneratingBrochurePdf(true);
                      try {
                        await exportGalleryCollectionPdf({
                          customerName:
                            pdfRecipientName.trim() || `${audienceLabel} Customer`,
                          includePrices: pdfIncludeRates,
                          priceDisplayMode: effectivePdfMode,
                          audienceType: pdfAudienceType,
                          resolvedRatesByProduct: buildResolvedRatesMap(targetProducts),
                          selectedVariantsByProduct,
                          products: targetProducts,
                          selectedImageIdsByProduct,
                          categories,
                          allBrochures: brochures,
                          scopeLinks,
                        });
                        setCollectionToast(
                          `Downloaded ${audienceLabel} PDF Brochure (${
                            pdfIncludeRates ? 'With Rates' : 'Without Rates'
                          }) for ${targetProducts.length} product(s).`
                        );
                        setTimeout(() => setCollectionToast(null), 4000);
                        setPdfBrochureProductIds(null);
                      } finally {
                        setIsGeneratingBrochurePdf(false);
                      }
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#1e1e24] hover:bg-black disabled:opacity-50 text-white font-extrabold flex items-center gap-2 shadow-sm"
                  >
                    <Download className="w-4 h-4 text-[#fce5be]" />
                    <span>
                      {isGeneratingBrochurePdf
                        ? 'Generating PDF...'
                        : `Download ${audienceLabel} PDF (${
                            pdfIncludeRates ? 'With Rates' : 'Without Rates'
                          })`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
