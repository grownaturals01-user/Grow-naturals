export interface GallerySubcategory {
  id: string;
  name: string;
  order: number;
  isHidden: boolean;
}

export interface GalleryCategory {
  id: string;
  name: string;
  order: number;
  isHidden: boolean;
  subcategories: GallerySubcategory[];
}

export interface GalleryProductImage {
  id: string;
  dataUrl: string;
  caption?: string;
  isCover: boolean;
  companyName?: string;
  categoryId?: string;
  categoryName?: string;
  subcategoryId?: string;
}

export type ProductAvailability =
  | 'In Stock'
  | 'Made to Order'
  | 'Seasonal'
  | 'Out of Stock';

export type ProductApprovalStatus =
  | 'Draft'
  | 'Needs Review'
  | 'Approved'
  | 'Published';

export interface ProductVariantRate {
  id: string;
  size: string;
  color: string;
  variety?: string;
  sku?: string;
  skuSuffix?: string;
  supplierRate?: number;
  purchaseRate?: number;
  retailRate: number;
  wholesaleRate?: number;
  showroomStock?: number;
  warehouseStock?: number;
  gstPercent?: number;
  taxInclusive?: boolean;
  images?: GalleryProductImage[];
  sourceLineIds?: string[];
}

export interface ProductSupplierMapping {
  id: string;
  supplierName: string;
  supplierCode?: string;
  supplierRate?: number;
  currency?: string;
  sourceBrochureId?: string;
  sourceBrochureTitle?: string;
  pageNumber?: number;
  lastUpdatedAt: string;
  notes?: string;
}

export interface ProductSourceBrochureRef {
  brochureId: string;
  brochureTitle: string;
  supplierName: string;
  pageNumber: number;
  extractedAt?: string;
}

export interface GalleryProduct {
  id: string;
  /** Links to POS Material Inventory item ID without duplicating stock qty fields */
  commonProductId?: string;
  name: string;
  sku: string;
  categoryId: string;
  subcategoryId: string;
  variety: string;
  size: string;
  availableColors: string[];
  description: string;
  /** Legacy/default retail rate alias for quick sorting & display */
  price?: number;
  supplierRate?: number;
  purchaseRate?: number;
  retailRate?: number;
  wholesaleRate?: number;
  gstPercent?: number;
  taxInclusive?: boolean;
  variants?: ProductVariantRate[];
  supplierMappings?: ProductSupplierMapping[];
  sourceBrochures?: ProductSourceBrochureRef[];
  approvalStatus?: ProductApprovalStatus;
  isHidden?: boolean;
  uncertainFields?: string[];
  availability: ProductAvailability;
  tags: string[];
  images: GalleryProductImage[];
  manualBrochureIds: string[];
  showroomStock?: number;
  warehouseStock?: number;
  minStockThreshold?: number;
  unit?: string;
  hsnCode?: string;
  lastPurchaseRate?: number;
  lastLandedCost?: number;
  lastSupplierName?: string;
  lastPurchaseDate?: string;
  costAlertEnabled?: boolean;
  costBaselineRate?: number;
  costAlertMaxAmount?: number;
  costAlertPctThreshold?: number;
  costAlertAcknowledgedCost?: number;
  costAlertAcknowledgedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BrochureScopeLink {
  brochureId: string;
  categoryIds: string[];
  subcategoryIds: string[];
  productIds: string[];
}

export interface SharedBrochurePageRef {
  brochureId: string;
  brochureTitle: string;
  pageNumber: number;
}

export type CustomerPriceVisibility =
  | 'retail'
  | 'wholesale'
  | 'both'
  | 'custom'
  | 'none';

export interface CustomerCollectionShare {
  id: string;
  shareCode: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string;
  projectName?: string;
  linkedRequirementId?: string;
  productIds: string[];
  /** Specific image IDs chosen per product when preparing this share */
  selectedImageIdsByProduct?: Record<string, string[]>;
  /** Selected variant label per product (e.g. "12 inch / White") */
  selectedVariantsByProduct?: Record<string, { size: string; color: string; variety?: string }>;
  brochurePageRefs: SharedBrochurePageRef[];
  includePrices: boolean;
  priceDisplayMode?: CustomerPriceVisibility;
  customPricesByProduct?: Record<string, number>;
  channel: 'WhatsApp' | 'Email' | 'Combined PDF' | 'Shareable Link';
  selectedByCustomerProductIds: string[];
  syncedToRequirementsAt?: string;
  notes?: string;
  sharedAt: string;
}

export interface ExtractedCropBox {
  /** Normalized 0..100 coordinates on source page */
  x: number;
  y: number;
  width: number;
  height: number;
}

export type DuplicateResolutionAction =
  | 'create_new'
  | 'update_supplier_rate_only'
  | 'skip';

export interface ExtractedBrochureProductDraft {
  draftId: string;
  include: boolean;
  pageNumber: number;
  croppedImageDataUrl: string;
  sourcePageImageUrl?: string;
  cropBox?: ExtractedCropBox;
  productName: string;
  productCode: string;
  suggestedMainCategory: string;
  suggestedSubcategory: string;
  mappedCategoryId: string;
  mappedSubcategoryId: string;
  isNewCategorySuggested: boolean;
  size: string;
  colors: string[];
  variety: string;
  supplierRate: number | null;
  currency: string;
  retailRate: number | null;
  wholesaleRate: number | null;
  purchaseRate: number | null;
  gstPercent: number;
  taxInclusive: boolean;
  description: string;
  uncertainFields: string[];
  confidenceNote?: string;
  approvalStatus: ProductApprovalStatus;
  matchedExistingProductId?: string;
  duplicateReason?: string;
  duplicateAction: DuplicateResolutionAction;
}
