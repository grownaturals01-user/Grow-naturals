import ceramicPlantersImg from '../assets/images/brochure_ceramic_planters_1794659660390.jpg';
import indoorPlantsImg from '../assets/images/brochure_indoor_plants_1794659659381.jpg';
import outdoorPotsImg from '../assets/images/brochure_outdoor_pots_1794659660790.jpg';
import landscapeMaterialsImg from '../assets/images/brochure_landscape_materials_1794659661033.jpg';
import zamiaZenziImg from '../assets/images/product_zamia_zenzi_1794661467308.jpg';
import succulentsImg from '../assets/images/product_succulents_collection_1794661467861.jpg';
import bonsaiImg from '../assets/images/product_bonsai_ficus_1794661469199.jpg';
import waterLotusImg from '../assets/images/product_water_lotus_1794661468741.jpg';
import { Brochure } from '../types/brochures';
import {
  BrochureScopeLink,
  CustomerCollectionShare,
  ExtractedCropBox,
  GalleryCategory,
  GalleryProduct,
} from '../types/gallery';
import { CustomerRequirement, RequirementProductItem } from '../types/requirements';
import { loadRequirements, saveRequirements } from './initialRequirements';

export const GALLERY_CATEGORIES_STORAGE_KEY = 'gn_gallery_categories_v1';
export const GALLERY_PRODUCTS_STORAGE_KEY = 'gn_gallery_products_v1';
export const GALLERY_BROCHURE_LINKS_STORAGE_KEY = 'gn_gallery_brochure_links_v1';
export const GALLERY_SHARES_STORAGE_KEY = 'gn_gallery_shares_v1';

export const INITIAL_GALLERY_CATEGORIES: GalleryCategory[] = [];

export const INITIAL_GALLERY_PRODUCTS: GalleryProduct[] = [];

export const INITIAL_BROCHURE_SCOPE_LINKS: BrochureScopeLink[] = [];

export const INITIAL_GALLERY_SHARES: CustomerCollectionShare[] = [];

export function loadGalleryCategories(): GalleryCategory[] {
  try {
    const raw = localStorage.getItem(GALLERY_CATEGORIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_GALLERY_CATEGORIES;
}

export function saveGalleryCategories(data: GalleryCategory[]): void {
  try {
    localStorage.setItem(GALLERY_CATEGORIES_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function normalizeGalleryProduct(p: GalleryProduct): GalleryProduct {
  const retail = p.retailRate ?? p.price;
  return {
    ...p,
    price: retail,
    retailRate: retail,
    approvalStatus: p.approvalStatus || 'Published',
    gstPercent: p.gstPercent ?? 5,
    taxInclusive: p.taxInclusive ?? true,
    variants: p.variants || [],
    supplierMappings: p.supplierMappings || [],
    sourceBrochures: p.sourceBrochures || [],
    showroomStock: p.showroomStock ?? 4,
    warehouseStock: p.warehouseStock ?? 8,
    minStockThreshold: p.minStockThreshold ?? 4,
    unit: p.unit || 'pcs',
  };
}

export function loadGalleryProducts(): GalleryProduct[] {
  try {
    const raw = localStorage.getItem(GALLERY_PRODUCTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(normalizeGalleryProduct);
      }
    }
  } catch {
    // fallback
  }
  return INITIAL_GALLERY_PRODUCTS.map(normalizeGalleryProduct);
}

export function saveGalleryProducts(data: GalleryProduct[]): void {
  try {
    const serialized = JSON.stringify(data);
    const prevRaw = localStorage.getItem(GALLERY_PRODUCTS_STORAGE_KEY);
    if (prevRaw === serialized) return;
    localStorage.setItem(GALLERY_PRODUCTS_STORAGE_KEY, serialized);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gn-products-updated'));
    }
  } catch {
    // ignore
  }
}

export function loadBrochureScopeLinks(): BrochureScopeLink[] {
  try {
    const raw = localStorage.getItem(GALLERY_BROCHURE_LINKS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_BROCHURE_SCOPE_LINKS;
}

export function saveBrochureScopeLinks(data: BrochureScopeLink[]): void {
  try {
    localStorage.setItem(GALLERY_BROCHURE_LINKS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function loadGalleryShares(): CustomerCollectionShare[] {
  try {
    const raw = localStorage.getItem(GALLERY_SHARES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_GALLERY_SHARES;
}

export function saveGalleryShares(data: CustomerCollectionShare[]): void {
  try {
    localStorage.setItem(GALLERY_SHARES_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

/**
 * Computes all matching brochures for a GalleryProduct via:
 * 1) Explicit product.manualBrochureIds
 * 2) BrochureScopeLink matching categoryId, subcategoryId, or productId
 */
export function getMatchingBrochuresForProduct(
  product: Pick<GalleryProduct, 'id' | 'categoryId' | 'subcategoryId' | 'manualBrochureIds'>,
  allBrochures: Brochure[],
  scopeLinks: BrochureScopeLink[]
): { brochure: Brochure; matchReasons: string[] }[] {
  const results: { brochure: Brochure; matchReasons: string[] }[] = [];

  allBrochures.forEach((brochure) => {
    const reasons: string[] = [];
    if (product.manualBrochureIds.includes(brochure.id)) {
      reasons.push('Product Link');
    }
    const link = scopeLinks.find((l) => l.brochureId === brochure.id);
    if (link) {
      if (link.productIds.includes(product.id) && !reasons.includes('Product Link')) {
        reasons.push('Product Link');
      }
      if (link.categoryIds.includes(product.categoryId)) {
        reasons.push('Category Match');
      }
      if (link.subcategoryIds.includes(product.subcategoryId)) {
        reasons.push('Subcategory Match');
      }
    }
    if (reasons.length > 0) {
      results.push({ brochure, matchReasons: reasons });
    }
  });

  return results;
}

/**
 * Adds customer-selected GalleryProducts directly to Customer Requirements (gn_customer_requirements_v1)
 * preserving product photos, specifications, optional price range, and matching brochure source.
 */
export function syncGalleryCollectionToRequirements(params: {
  customerName: string;
  customerMobile: string;
  projectName?: string;
  linkedRequirementId?: string;
  products: GalleryProduct[];
  selectedImageIdsByProduct?: Record<string, string[]>;
  selectedVariantsByProduct?: Record<string, { size: string; color: string }>;
  customPricesByProduct?: Record<string, number>;
  allBrochures: Brochure[];
  scopeLinks: BrochureScopeLink[];
}): string {
  const existing = loadRequirements();
  const now = new Date().toISOString();

  const newItems: RequirementProductItem[] = params.products.map((prod, idx) => {
    const chosenIds = params.selectedImageIdsByProduct?.[prod.id];
    const chosenImages =
      chosenIds && chosenIds.length > 0
        ? prod.images.filter((im) => chosenIds.includes(im.id))
        : [];
    const cover =
      chosenImages[0] || prod.images.find((i) => i.isCover) || prod.images[0];
    const referencePhotos =
      chosenImages.length > 0
        ? chosenImages.map((im) => im.dataUrl).filter(Boolean)
        : cover?.dataUrl
        ? [cover.dataUrl]
        : [];

    const matchedBrochures = getMatchingBrochuresForProduct(
      prod,
      params.allBrochures,
      params.scopeLinks
    );
    const sourceBrochure = prod.sourceBrochures?.[0];
    const primaryBrochure =
      (sourceBrochure
        ? params.allBrochures.find((b) => b.id === sourceBrochure.brochureId)
        : undefined) || matchedBrochures[0]?.brochure;

    const chosenVar = params.selectedVariantsByProduct?.[prod.id];
    const matchedVariant = chosenVar
      ? prod.variants?.find(
          (v) =>
            (!chosenVar.size || v.size === chosenVar.size) &&
            (!chosenVar.color || v.color === chosenVar.color)
        )
      : undefined;

    const customPrice = params.customPricesByProduct?.[prod.id];
    const price =
      customPrice ??
      matchedVariant?.retailRate ??
      prod.retailRate ??
      prod.price ??
      0;

    return {
      id: `item-gal-${Date.now()}-${idx}`,
      productName: prod.name,
      size: chosenVar?.size || prod.size || 'Standard',
      color: chosenVar?.color || prod.availableColors[0] || '',
      variety: prod.variety || '',
      quantity: 1,
      minBudget: price ? Math.round(price * 0.9) : 0,
      maxBudget: price ? Math.round(price * 1.15) : 0,
      referencePhotos,
      status: 'Pending',
      supplierName: prod.supplierMappings?.[0]?.supplierName,
      quotedPrice: price || undefined,
      notes: `Added from Product Gallery (${prod.sku})${
        prod.commonProductId ? ` · POS ID: ${prod.commonProductId}` : ''
      }`,
      activityLog: [{ status: 'Pending', timestamp: now }],
      brochureSource: primaryBrochure
        ? {
            brochureId: primaryBrochure.id,
            brochureTitle: primaryBrochure.title,
            supplierName: primaryBrochure.supplierName,
            pageNumber:
              sourceBrochure?.pageNumber ||
              primaryBrochure.pages[0]?.pageNumber ||
              1,
            selectionId: `GAL-${prod.id}`,
            croppedImage: cover?.dataUrl,
            purchaseStatus: 'Requested',
          }
        : undefined,
    };
  });

  let targetReq = params.linkedRequirementId
    ? existing.find((r) => r.id === params.linkedRequirementId)
    : undefined;

  if (!targetReq && params.customerMobile) {
    targetReq = existing.find(
      (r) =>
        r.mobileNumber === params.customerMobile &&
        r.customerName.toLowerCase() === params.customerName.trim().toLowerCase()
    );
  }

  if (targetReq) {
    const updated = existing.map((r) => {
      if (r.id !== targetReq!.id) return r;
      const existingNames = new Set(r.items.map((i) => i.productName.toLowerCase()));
      const filteredNew = newItems.filter(
        (ni) => !existingNames.has(ni.productName.toLowerCase())
      );
      return {
        ...r,
        items: [...r.items, ...(filteredNew.length > 0 ? filteredNew : newItems)],
      };
    });
    saveRequirements(updated);
    return targetReq.id;
  }

  const nextNum =
    existing.reduce((max, r) => {
      const m = r.id.match(/REQ-(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0) + 1;
  const newReqId = `REQ-${String(nextNum).padStart(3, '0')}`;

  const createdReq: CustomerRequirement = {
    id: newReqId,
    customerName: params.customerName.trim(),
    mobileNumber: params.customerMobile.trim(),
    requiredBy: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    priority: 'Normal',
    followUpReminderDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    notes: params.projectName
      ? `Gallery selection for project: ${params.projectName}`
      : 'Created from Product Gallery Customer Collection.',
    createdAt: now,
    items: newItems,
  };

  saveRequirements([createdReq, ...existing]);
  return newReqId;
}

/**
 * Duplicate Detection: Matches candidate extracted products against existing master catalogue
 * by SKU, supplier code, or normalized name similarity.
 */
export function findDuplicateGalleryProduct(
  candidate: { name: string; code: string; size?: string },
  existingProducts: GalleryProduct[]
): { product: GalleryProduct; reason: string } | null {
  const normCode = candidate.code.trim().toLowerCase();
  const normName = candidate.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');

  if (normCode) {
    const bySku = existingProducts.find(
      (p) =>
        p.sku.trim().toLowerCase() === normCode ||
        (p.supplierMappings || []).some(
          (m) => (m.supplierCode || '').trim().toLowerCase() === normCode
        )
    );
    if (bySku) {
      return { product: bySku, reason: `Matched SKU / Supplier Code (${candidate.code})` };
    }
  }

  if (normName.length >= 3) {
    const byName = existingProducts.find((p) => {
      const existingNorm = p.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');
      return (
        existingNorm === normName ||
        (existingNorm.length >= 5 &&
          (existingNorm.includes(normName) || normName.includes(existingNorm)))
      );
    });
    if (byName) {
      return { product: byName, reason: `Similar Name (${byName.name})` };
    }
  }

  return null;
}

/**
 * Matches AI-suggested main category & subcategory names against dynamic GalleryCategory[]
 */
export function findCategoryMatchForExtracted(
  mainName: string,
  subName: string,
  categories: GalleryCategory[]
): { categoryId: string; subcategoryId: string; matchedExact: boolean } {
  const mNorm = mainName.trim().toLowerCase();
  const sNorm = subName.trim().toLowerCase();

  let matchedCat = categories.find(
    (c) =>
      c.name.toLowerCase() === mNorm ||
      (mNorm && (c.name.toLowerCase().includes(mNorm) || mNorm.includes(c.name.toLowerCase())))
  );

  // Also check if subcategory name uniquely identifies a parent category
  if (!matchedCat && sNorm) {
    matchedCat = categories.find((c) =>
      c.subcategories.some(
        (s) =>
          s.name.toLowerCase() === sNorm ||
          s.name.toLowerCase().includes(sNorm) ||
          sNorm.includes(s.name.toLowerCase())
      )
    );
  }

  if (!matchedCat) {
    const fallbackCat = categories[0];
    return {
      categoryId: fallbackCat?.id || '',
      subcategoryId: fallbackCat?.subcategories[0]?.id || '',
      matchedExact: false,
    };
  }

  const matchedSub = matchedCat.subcategories.find(
    (s) =>
      s.name.toLowerCase() === sNorm ||
      (sNorm && (s.name.toLowerCase().includes(sNorm) || sNorm.includes(s.name.toLowerCase())))
  );

  return {
    categoryId: matchedCat.id,
    subcategoryId: matchedSub?.id || matchedCat.subcategories[0]?.id || '',
    matchedExact: Boolean(matchedSub),
  };
}

/**
 * Crops an individual product photo from a rendered brochure page image using 0..100 coordinates.
 */
export function cropProductImageFromPage(
  pageImageUrl: string,
  cropBox?: ExtractedCropBox
): Promise<string> {
  return new Promise((resolve) => {
    if (!pageImageUrl) {
      resolve('');
      return;
    }
    if (!cropBox || cropBox.width <= 0 || cropBox.height <= 0) {
      resolve(pageImageUrl);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const sx = Math.max(0, Math.min(0.95, cropBox.x / 100)) * img.width;
        const sy = Math.max(0, Math.min(0.95, cropBox.y / 100)) * img.height;
        const sw = Math.max(40, Math.min(img.width - sx, (cropBox.width / 100) * img.width));
        const sh = Math.max(40, Math.min(img.height - sy, (cropBox.height / 100) * img.height));

        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(sw, sh));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(sw * scale));
        canvas.height = Math.max(1, Math.round(sh * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(pageImageUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      } catch {
        resolve(pageImageUrl);
      }
    };
    img.onerror = () => resolve(pageImageUrl);
    img.src = pageImageUrl;
  });
}
