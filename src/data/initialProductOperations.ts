import {
  GalleryCategory,
  GalleryProduct,
  GalleryProductImage,
  ProductVariantRate,
} from '../types/gallery';
import {
  CandidateProductMatch,
  CombinedInvoiceVariant,
  InvoiceCategoryExpense,
  InvoiceDynamicField,
  InvoiceMatchStatus,
  MergedInvoiceItemRef,
  PhotoMatchCandidate,
  PurchaseBatchRecord,
  PurchaseInvoice,
  PurchaseInvoiceLineItem,
  SellingPriceHistoryEntry,
} from '../types/inventory';
import { Supplier } from '../types/suppliers';
import {
  findCategoryMatchForExtracted,
  loadGalleryCategories,
  loadGalleryProducts,
  saveGalleryProducts,
} from './initialGallery';
import { loadInventory, saveInventory } from './initialInventory';
import { loadSuppliers, saveSuppliers } from './initialSuppliers';

export const PURCHASE_INVOICES_STORAGE_KEY = 'gn_purchase_invoices_v1';
export const PURCHASE_BATCHES_STORAGE_KEY = 'gn_purchase_batches_v1';
export const SELLING_PRICE_HISTORY_STORAGE_KEY = 'gn_selling_price_history_v1';

export function emitProductOperationsUpdate(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gn-products-updated'));
  }
}

export function roundCurrency(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
}

export function computeSellingMargin(
  landedCostPerUnit: number,
  sellingRate: number,
  gstPercent: number,
  taxInclusive: boolean
): {
  exTaxSellingPrice: number;
  taxComponent: number;
  profitPerUnit: number;
  marginOnSellingPct: number;
  markupOnCostPct: number;
} {
  const rate = Number(sellingRate) || 0;
  const gst = Number(gstPercent) || 0;
  const cost = Number(landedCostPerUnit) || 0;

  if (rate <= 0) {
    return {
      exTaxSellingPrice: 0,
      taxComponent: 0,
      profitPerUnit: 0,
      marginOnSellingPct: 0,
      markupOnCostPct: 0,
    };
  }

  const exTaxSellingPrice = taxInclusive
    ? roundCurrency(rate / (1 + gst / 100))
    : roundCurrency(rate);
  const taxComponent = taxInclusive
    ? roundCurrency(rate - exTaxSellingPrice)
    : roundCurrency((rate * gst) / 100);
  const profitPerUnit = roundCurrency(exTaxSellingPrice - cost);
  const marginOnSellingPct =
    exTaxSellingPrice > 0 ? roundCurrency((profitPerUnit / exTaxSellingPrice) * 100) : 0;
  const markupOnCostPct =
    cost > 0 ? roundCurrency((profitPerUnit / cost) * 100) : 0;

  return {
    exTaxSellingPrice,
    taxComponent,
    profitPerUnit,
    marginOnSellingPct,
    markupOnCostPct,
  };
}

function syncVariantStockSplit(
  qty: number,
  srRaw: number,
  whRaw: number
): { showroomQty: number; warehouseQty: number } {
  let showroomQty = Math.max(0, Number(srRaw) || 0);
  let warehouseQty = Math.max(0, Number(whRaw) || 0);
  if (showroomQty + warehouseQty !== qty) {
    if (qty === 0) {
      showroomQty = 0;
      warehouseQty = 0;
    } else if (showroomQty > qty) {
      showroomQty = qty;
      warehouseQty = 0;
    } else {
      warehouseQty = Math.max(0, qty - showroomQty);
    }
  }
  return { showroomQty, warehouseQty };
}

export function recalculateInvoiceTotals(invoice: PurchaseInvoice): PurchaseInvoice {
  const includedItems = invoice.items.filter((it) => it.include);

  // First pass: calculate taxable base and quantity sum for expense allocation
  let totalTaxableBase = 0;
  let totalQtySum = 0;
  let totalDiscount = 0;

  const baseLines = invoice.items.map((item) => {
    const gstPct = Math.max(0, Math.min(28, Number(item.gstPercent) || 0));

    if (item.combinedVariants && item.combinedVariants.length > 0) {
      let sumQty = 0;
      let sumShowroom = 0;
      let sumWarehouse = 0;
      let sumGross = 0;
      let sumDisc = 0;
      let sumTaxable = 0;

      const syncedVariants: CombinedInvoiceVariant[] = item.combinedVariants.map((v) => {
        const vQty = Math.max(0, Number(v.quantity) || 0);
        const vRate = Math.max(0, Number(v.unitPrice) || 0);
        const vDiscPct = Math.max(0, Math.min(100, Number(v.discountPercent) || 0));
        const vGross = vQty * vRate;
        const vDiscAmt = roundCurrency((vGross * vDiscPct) / 100);
        const vTaxable = roundCurrency(vGross - vDiscAmt);
        const split = syncVariantStockSplit(vQty, v.showroomQty, v.warehouseQty);

        sumQty += vQty;
        sumShowroom += split.showroomQty;
        sumWarehouse += split.warehouseQty;
        sumGross += vGross;
        sumDisc += vDiscAmt;
        sumTaxable += vTaxable;

        return {
          ...v,
          quantity: vQty,
          unitPrice: vRate,
          discountPercent: vDiscPct,
          showroomQty: split.showroomQty,
          warehouseQty: split.warehouseQty,
        };
      });

      const taxableLineTotal = roundCurrency(sumTaxable);
      const gstLineAmount = roundCurrency((taxableLineTotal * gstPct) / 100);
      const lineTotal = roundCurrency(taxableLineTotal + gstLineAmount);
      const avgUnitPrice = sumQty > 0 ? roundCurrency(sumGross / sumQty) : Math.max(0, Number(item.unitPrice) || 0);
      const effDiscPct = sumGross > 0 ? roundCurrency((sumDisc / sumGross) * 100) : 0;

      const uniqueColors = Array.from(
        new Set(syncedVariants.map((v) => v.color.trim()).filter(Boolean))
      );
      const uniqueSizes = Array.from(
        new Set(syncedVariants.map((v) => v.size.trim()).filter(Boolean))
      );

      if (item.include) {
        totalTaxableBase += taxableLineTotal;
        totalQtySum += sumQty;
        totalDiscount += roundCurrency(sumDisc);
      }

      const firstRetail = syncedVariants.find((v) => v.retailPrice > 0)?.retailPrice ?? item.retailPrice;
      const firstWholesale =
        syncedVariants.find((v) => v.wholesalePrice > 0)?.wholesalePrice ?? item.wholesalePrice;

      return {
        ...item,
        color: uniqueColors.join(', ') || item.color,
        size: uniqueSizes.length === 1 ? uniqueSizes[0] : uniqueSizes.join(', ') || item.size,
        quantity: sumQty,
        unitPrice: avgUnitPrice,
        discountPercent: effDiscPct,
        gstPercent: gstPct,
        taxableLineTotal,
        gstLineAmount,
        lineTotal,
        showroomQty: sumShowroom,
        warehouseQty: sumWarehouse,
        retailPrice: firstRetail,
        wholesalePrice: firstWholesale,
        combinedVariants: syncedVariants,
      };
    }

    const qty = Math.max(0, Number(item.quantity) || 0);
    const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
    const discPct = Math.max(0, Math.min(100, Number(item.discountPercent) || 0));

    const grossLine = qty * unitPrice;
    const discAmt = roundCurrency((grossLine * discPct) / 100);
    const taxableLineTotal = roundCurrency(grossLine - discAmt);
    const gstLineAmount = roundCurrency((taxableLineTotal * gstPct) / 100);
    const lineTotal = roundCurrency(taxableLineTotal + gstLineAmount);

    if (item.include) {
      totalTaxableBase += taxableLineTotal;
      totalQtySum += qty;
      totalDiscount += discAmt;
    }

    const { showroomQty, warehouseQty } = syncVariantStockSplit(
      qty,
      item.showroomQty,
      item.warehouseQty
    );

    return {
      ...item,
      quantity: qty,
      unitPrice,
      discountPercent: discPct,
      gstPercent: gstPct,
      taxableLineTotal,
      gstLineAmount,
      lineTotal,
      showroomQty,
      warehouseQty,
    };
  });

  // Resolve additional expenses either from Expenses % or from Rupee amounts + categorized other expenses
  const expenseInputMode = invoice.expenseInputMode || 'amount';
  let transportExpense = Math.max(0, Number(invoice.transportExpense) || 0);
  let loadingOtherExpense = Math.max(0, Number(invoice.loadingOtherExpense) || 0);
  const otherCategoryExpensesTotal = roundCurrency(
    (invoice.otherExpensesByCategory || []).reduce(
      (sum, entry) => sum + Math.max(0, Number(entry.amount) || 0),
      0
    )
  );
  let totalAdditionalExpenses = 0;
  let expensePercent = 0;

  let nextOtherExpensesByCategory = invoice.otherExpensesByCategory;

  if (expenseInputMode === 'percent') {
    expensePercent = Math.max(0, Number(invoice.expensePercent) || 0);
    totalAdditionalExpenses = roundCurrency((totalTaxableBase * expensePercent) / 100);
    transportExpense = totalAdditionalExpenses;
    loadingOtherExpense = 0;
    if (invoice.otherExpensesByCategory && invoice.otherExpensesByCategory.length > 0) {
      nextOtherExpensesByCategory = invoice.otherExpensesByCategory.map((entry) => ({
        ...entry,
        amount: 0,
      }));
    }
  } else {
    totalAdditionalExpenses = roundCurrency(
      transportExpense + loadingOtherExpense + otherCategoryExpensesTotal
    );
    expensePercent =
      totalTaxableBase > 0
        ? roundCurrency((totalAdditionalExpenses / totalTaxableBase) * 100)
        : 0;
  }

  // Second pass: allocate additional expenses and compute landed cost per unit
  let totalGst = 0;
  let grandInvoiceTotal = 0;
  let totalLandedInventoryCost = 0;

  const finalItems: PurchaseInvoiceLineItem[] = baseLines.map((item) => {
    const qty = item.quantity;
    let allocatedExpenseTotal = 0;

    if (item.include && qty > 0 && totalAdditionalExpenses > 0) {
      if (invoice.expenseAllocationMethod === 'by_quantity' && totalQtySum > 0) {
        allocatedExpenseTotal = (totalAdditionalExpenses * qty) / totalQtySum;
      } else if (totalTaxableBase > 0) {
        allocatedExpenseTotal =
          (totalAdditionalExpenses * item.taxableLineTotal) / totalTaxableBase;
      } else if (includedItems.length > 0) {
        allocatedExpenseTotal = totalAdditionalExpenses / includedItems.length;
      }
    }

    const allocatedExpensePerUnit =
      qty > 0 ? roundCurrency(allocatedExpenseTotal / qty) : 0;
    const netUnitPurchase =
      qty > 0
        ? roundCurrency(item.taxableLineTotal / qty)
        : roundCurrency(item.unitPrice * (1 - (item.discountPercent || 0) / 100));
    const allocatedExpensePercent =
      netUnitPurchase > 0
        ? roundCurrency((allocatedExpensePerUnit / netUnitPurchase) * 100)
        : 0;
    const gstPerUnit = qty > 0 ? roundCurrency(item.gstLineAmount / qty) : 0;

    const landedCostPerUnit = roundCurrency(
      netUnitPurchase +
        allocatedExpensePerUnit +
        (item.isGstRecoverable ? 0 : gstPerUnit)
    );

    let updatedCombinedVariants = item.combinedVariants;
    if (updatedCombinedVariants && updatedCombinedVariants.length > 0) {
      updatedCombinedVariants = updatedCombinedVariants.map((v) => {
        const vNetUnit = roundCurrency(v.unitPrice * (1 - (v.discountPercent || 0) / 100));
        const vTaxable = roundCurrency(vNetUnit * v.quantity);
        let vAllocExpTotal = 0;
        if (item.include && v.quantity > 0 && totalAdditionalExpenses > 0) {
          if (invoice.expenseAllocationMethod === 'by_quantity' && totalQtySum > 0) {
            vAllocExpTotal = (totalAdditionalExpenses * v.quantity) / totalQtySum;
          } else if (totalTaxableBase > 0) {
            vAllocExpTotal = (totalAdditionalExpenses * vTaxable) / totalTaxableBase;
          } else {
            vAllocExpTotal = allocatedExpenseTotal / updatedCombinedVariants!.length;
          }
        }
        const vAllocPerUnit =
          v.quantity > 0 ? roundCurrency(vAllocExpTotal / v.quantity) : allocatedExpensePerUnit;
        const vGstPerUnit = roundCurrency((vNetUnit * item.gstPercent) / 100);
        const vLanded = roundCurrency(
          vNetUnit + vAllocPerUnit + (item.isGstRecoverable ? 0 : vGstPerUnit)
        );
        return {
          ...v,
          allocatedExpensePerUnit: vAllocPerUnit,
          landedCostPerUnit: vLanded,
        };
      });
    }

    if (item.include) {
      totalGst += item.gstLineAmount;
      grandInvoiceTotal += item.lineTotal;
      totalLandedInventoryCost += roundCurrency(landedCostPerUnit * qty);
    }

    return {
      ...item,
      allocatedExpensePerUnit,
      allocatedExpensePercent,
      landedCostPerUnit,
      combinedVariants: updatedCombinedVariants,
    };
  });

  return {
    ...invoice,
    items: finalItems,
    transportExpense,
    loadingOtherExpense,
    otherExpensesByCategory: nextOtherExpensesByCategory,
    expensePercent,
    expenseInputMode,
    subtotalTaxable: roundCurrency(totalTaxableBase),
    totalDiscount: roundCurrency(totalDiscount),
    totalGst: roundCurrency(totalGst),
    totalAdditionalExpenses,
    grandInvoiceTotal: roundCurrency(grandInvoiceTotal + totalAdditionalExpenses),
    totalLandedInventoryCost: roundCurrency(totalLandedInventoryCost),
  };
}

function normalizeTokenText(v: string): string {
  return (v || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function matchInvoiceItemToProducts(
  candidate: {
    productName: string;
    productCode: string;
    size?: string;
    variety?: string;
  },
  existingProducts: GalleryProduct[]
): {
  matchStatus: InvoiceMatchStatus;
  matchedProductId?: string;
  matchReason?: string;
  matchConfidence: number;
  candidateMatches: CandidateProductMatch[];
} {
  const normCode = (candidate.productCode || '').trim().toLowerCase();
  const normName = normalizeTokenText(candidate.productName);
  const normSize = normalizeTokenText(candidate.size || '');
  const normVariety = normalizeTokenText(candidate.variety || '');

  const scored: CandidateProductMatch[] = [];

  existingProducts.forEach((p) => {
    let score = 0;
    const reasons: string[] = [];

    const pSku = (p.sku || '').trim().toLowerCase();
    const hasSupplierCodeMatch = (p.supplierMappings || []).some(
      (m) => (m.supplierCode || '').trim().toLowerCase() === normCode && normCode !== ''
    );

    if (normCode && (pSku === normCode || hasSupplierCodeMatch)) {
      score += 75;
      reasons.push(`Code ${candidate.productCode}`);
    }

    const pName = normalizeTokenText(p.name);
    if (normName && pName === normName) {
      score += 55;
      reasons.push('Exact name');
    } else if (normName && pName) {
      const cTokens = normName.split(' ').filter((t) => t.length >= 2);
      const pTokens = pName.split(' ').filter((t) => t.length >= 2);
      const overlap = cTokens.filter((t) =>
        pTokens.some((pt) => pt === t || pt.includes(t) || t.includes(pt))
      );
      if (overlap.length > 0) {
        const ratio = overlap.length / Math.max(cTokens.length, pTokens.length);
        const partialScore = Math.round(ratio * 45);
        if (partialScore >= 18) {
          score += partialScore;
          reasons.push(`Name overlap (${overlap.join(', ')})`);
        }
      }
    }

    if (normSize && p.size) {
      const pSize = normalizeTokenText(p.size);
      const variantSizeMatch = (p.variants || []).some((v) =>
        normalizeTokenText(v.size).includes(normSize) || normSize.includes(normalizeTokenText(v.size))
      );
      if (pSize === normSize || variantSizeMatch) {
        score += 15;
        reasons.push(`Size ${p.size}`);
      } else if (score >= 45) {
        // Same product name/code, different size variant -> prompt review!
        reasons.push(`Different size (${p.size} vs ${candidate.size})`);
      }
    }

    if (normVariety && p.variety) {
      const pVar = normalizeTokenText(p.variety);
      if (pVar.includes(normVariety) || normVariety.includes(pVar)) {
        score += 10;
        reasons.push('Variety match');
      }
    }

    if (score >= 28) {
      scored.push({
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        size: p.size,
        variety: p.variety,
        score: Math.min(100, score),
        reason: reasons.join(' · '),
      });
    }
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];

  if (!top) {
    return {
      matchStatus: 'new',
      matchConfidence: 0,
      candidateMatches: [],
    };
  }

  if (top.score >= 82) {
    return {
      matchStatus: 'matched',
      matchedProductId: top.productId,
      matchReason: top.reason,
      matchConfidence: top.score,
      candidateMatches: scored.slice(0, 4),
    };
  }

  return {
    matchStatus: 'uncertain',
    matchedProductId: top.productId,
    matchReason: `Uncertain match: ${top.reason}`,
    matchConfidence: top.score,
    candidateMatches: scored.slice(0, 4),
  };
}

export function matchPhotoToExistingProducts(
  hintText: string,
  existingProducts: GalleryProduct[]
): PhotoMatchCandidate[] {
  const normHint = normalizeTokenText(hintText);
  const tokens = normHint.split(' ').filter((t) => t.length >= 2);

  const candidates: PhotoMatchCandidate[] = existingProducts.map((p) => {
    let score = 0;
    const reasons: string[] = [];

    const pSku = normalizeTokenText(p.sku);
    const pName = normalizeTokenText(p.name);
    const pSize = normalizeTokenText(p.size);
    const pVar = normalizeTokenText(p.variety);
    const pColors = p.availableColors.map(normalizeTokenText);

    if (pSku && normHint.includes(pSku.replace(/\s+/g, ''))) {
      score += 65;
      reasons.push(`SKU ${p.sku}`);
    } else if (pSku) {
      const skuParts = pSku.split(' ').filter((x) => x.length >= 2);
      const skuHits = skuParts.filter((sp) => tokens.some((t) => t.includes(sp) || sp.includes(t)));
      if (skuHits.length === skuParts.length && skuParts.length > 0) {
        score += 55;
        reasons.push(`SKU ${p.sku}`);
      }
    }

    const nameTokens = pName.split(' ').filter((t) => t.length >= 2);
    const nameHits = nameTokens.filter((nt) =>
      tokens.some((t) => t === nt || t.includes(nt) || nt.includes(t))
    );
    if (nameHits.length > 0) {
      score += Math.round((nameHits.length / Math.max(1, nameTokens.length)) * 45);
      reasons.push(`Name (${nameHits.join(', ')})`);
    }

    if (pSize) {
      const sizeTokens = pSize.split(' ').filter((t) => t.length >= 1);
      const sizeHits = sizeTokens.filter((st) => tokens.includes(st));
      if (sizeHits.length > 0) {
        score += 15;
        reasons.push(`Size ${p.size}`);
      }
    }

    if (pVar) {
      const varTokens = pVar.split(' ').filter((t) => t.length >= 3);
      const varHits = varTokens.filter((vt) => tokens.some((t) => t.includes(vt) || vt.includes(t)));
      if (varHits.length > 0) {
        score += 12;
        reasons.push(`Variety`);
      }
    }

    if (pColors.some((c) => c && tokens.some((t) => c.includes(t)))) {
      score += 8;
      reasons.push('Color');
    }

    // Slight boost for products missing images when there's already a textual match
    if (score > 0 && p.images.length === 0) {
      score += 10;
      reasons.push('Needs photo');
    }

    return {
      productId: p.id,
      productName: p.name,
      sku: p.sku,
      size: p.size,
      variety: p.variety,
      imageCount: p.images.length,
      score: Math.min(100, score),
      reason: reasons.join(' · ') || 'Manual selection',
    };
  });

  return candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.imageCount - b.imageCount;
  });
}

// --- Seed Historical Batches, Selling Price History & Invoices ---

export const INITIAL_PURCHASE_BATCHES: PurchaseBatchRecord[] = [
  {
    id: 'PB-2026-001',
    invoiceId: 'PINV-031',
    invoiceNumber: 'INV-2026-031',
    purchaseDate: '2026-08-10',
    supplierId: 'SUP-002',
    supplierName: 'Supplier A',
    productId: 'GP-002',
    productName: 'Ceramic Planter',
    productCode: 'CP001',
    size: '12 inch',
    color: 'White',
    variety: 'Fluted Stoneware & Tapered Cylinders',
    batchNumber: 'B-2608-A',
    quantity: 12,
    showroomAllocated: 4,
    warehouseAllocated: 8,
    grossUnitRate: 650,
    discountPercent: 0,
    discountAmount: 0,
    netUnitPurchaseRate: 650,
    gstPercent: 12,
    gstAmountPerUnit: 78,
    gstTotalAmount: 936,
    isGstRecoverable: true,
    allocatedAdditionalExpensePerUnit: 20,
    allocatedAdditionalExpenseTotal: 240,
    landedCostPerUnit: 670,
    retailPriceAtPurchase: 1180,
    wholesalePriceAtPurchase: 920,
    notes: 'August kiln batch (ITC claimed)',
    createdAt: '2026-08-10T10:30:00.000Z',
  },
  {
    id: 'PB-2026-002',
    invoiceId: 'PINV-036',
    invoiceNumber: 'INV-2026-036',
    purchaseDate: '2026-09-12',
    supplierName: 'Supplier B',
    productId: 'GP-002',
    productName: 'Ceramic Planter',
    productCode: 'CP001',
    size: '12 inch',
    color: 'White',
    variety: 'Fluted Stoneware & Tapered Cylinders',
    batchNumber: 'B-2609-B',
    quantity: 10,
    showroomAllocated: 4,
    warehouseAllocated: 6,
    grossUnitRate: 680,
    discountPercent: 0,
    discountAmount: 0,
    netUnitPurchaseRate: 680,
    gstPercent: 12,
    gstAmountPerUnit: 81.6,
    gstTotalAmount: 816,
    isGstRecoverable: true,
    allocatedAdditionalExpensePerUnit: 22,
    allocatedAdditionalExpenseTotal: 220,
    landedCostPerUnit: 702,
    retailPriceAtPurchase: 1200,
    wholesalePriceAtPurchase: 950,
    notes: 'September alternate kiln batch',
    createdAt: '2026-09-12T11:15:00.000Z',
  },
  {
    id: 'PB-2026-003',
    invoiceId: 'PINV-042',
    invoiceNumber: 'INV-2026-042',
    purchaseDate: '2026-10-15',
    supplierId: 'SUP-002',
    supplierName: 'Supplier A',
    productId: 'GP-002',
    productName: 'Ceramic Planter',
    productCode: 'CP001',
    size: '12 inch',
    color: 'Green',
    variety: 'Fluted Stoneware & Tapered Cylinders',
    batchNumber: 'B-2610-A',
    quantity: 15,
    showroomAllocated: 5,
    warehouseAllocated: 10,
    grossUnitRate: 720,
    discountPercent: 0,
    discountAmount: 0,
    netUnitPurchaseRate: 720,
    gstPercent: 12,
    gstAmountPerUnit: 86.4,
    gstTotalAmount: 1296,
    isGstRecoverable: true,
    allocatedAdditionalExpensePerUnit: 25,
    allocatedAdditionalExpenseTotal: 375,
    landedCostPerUnit: 745,
    retailPriceAtPurchase: 1250,
    wholesalePriceAtPurchase: 1000,
    notes: 'Festive season ceramic restock',
    createdAt: '2026-10-15T14:20:00.000Z',
  },
  {
    id: 'PB-2026-004',
    invoiceId: 'PINV-045',
    invoiceNumber: 'INV-2026-045',
    purchaseDate: '2026-11-10',
    supplierName: 'Supplier C',
    productId: 'GP-002',
    productName: 'Ceramic Planter',
    productCode: 'CP001',
    size: '12 inch',
    color: 'White',
    variety: 'Fluted Stoneware & Tapered Cylinders',
    batchNumber: 'B-2611-C',
    quantity: 10,
    showroomAllocated: 4,
    warehouseAllocated: 6,
    grossUnitRate: 700,
    discountPercent: 0,
    discountAmount: 0,
    netUnitPurchaseRate: 700,
    gstPercent: 12,
    gstAmountPerUnit: 84,
    gstTotalAmount: 840,
    isGstRecoverable: true,
    allocatedAdditionalExpensePerUnit: 20,
    allocatedAdditionalExpenseTotal: 200,
    landedCostPerUnit: 720,
    retailPriceAtPurchase: 1250,
    wholesalePriceAtPurchase: 1050,
    notes: 'November direct kiln dispatch',
    createdAt: '2026-11-10T09:40:00.000Z',
  },
  {
    id: 'PB-2026-005',
    invoiceId: 'PINV-045',
    invoiceNumber: 'INV-2026-045',
    purchaseDate: '2026-11-10',
    supplierId: 'SUP-001',
    supplierName: 'Flora Wholesale Nursery',
    productId: 'GP-009',
    productName: 'Aglaonema Green',
    productCode: 'AG-GRN-01',
    size: 'Medium (10 inch)',
    color: 'Green',
    variety: 'Silver Bay / Emerald Foliage',
    batchNumber: 'B-2611-AG',
    quantity: 20,
    showroomAllocated: 8,
    warehouseAllocated: 12,
    grossUnitRate: 250,
    discountPercent: 0,
    discountAmount: 0,
    netUnitPurchaseRate: 250,
    gstPercent: 0,
    gstAmountPerUnit: 0,
    gstTotalAmount: 0,
    isGstRecoverable: true,
    allocatedAdditionalExpensePerUnit: 15,
    allocatedAdditionalExpenseTotal: 300,
    landedCostPerUnit: 265,
    retailPriceAtPurchase: 550,
    wholesalePriceAtPurchase: 400,
    notes: 'Created from invoice without image yet',
    createdAt: '2026-11-10T11:00:00.000Z',
  },
  {
    id: 'PB-2026-006',
    invoiceId: 'PINV-042',
    invoiceNumber: 'INV-2026-042',
    purchaseDate: '2026-10-15',
    supplierId: 'SUP-003',
    supplierName: 'GreenLeaf Imports',
    productId: 'GP-001',
    productName: 'Zamia Zenzi',
    productCode: 'GN-IN-038',
    size: '18 inch',
    color: 'Deep Emerald',
    variety: 'Dwarf Compact Curl',
    batchNumber: 'B-2610-ZZ',
    quantity: 15,
    showroomAllocated: 5,
    warehouseAllocated: 10,
    grossUnitRate: 1120,
    discountPercent: 0,
    discountAmount: 0,
    netUnitPurchaseRate: 1120,
    gstPercent: 0,
    gstAmountPerUnit: 0,
    gstTotalAmount: 0,
    isGstRecoverable: true,
    allocatedAdditionalExpensePerUnit: 25,
    allocatedAdditionalExpenseTotal: 375,
    landedCostPerUnit: 1145,
    retailPriceAtPurchase: 1750,
    wholesalePriceAtPurchase: 1480,
    notes: 'Acclimatized nursery batch',
    createdAt: '2026-10-15T14:20:00.000Z',
  },
];

export const INITIAL_SELLING_PRICE_HISTORY: SellingPriceHistoryEntry[] = [
  {
    id: 'SPH-001',
    productId: 'GP-002',
    variantLabel: '12 inch · White',
    effectiveDate: '2026-08-10',
    retailPrice: 1180,
    wholesalePrice: 920,
    taxInclusive: true,
    gstPercent: 12,
    source: 'invoice_confirmation',
    invoiceNumber: 'INV-2026-031',
    notes: 'Initial Q3 selling rates',
    updatedAt: '2026-08-10T10:30:00.000Z',
  },
  {
    id: 'SPH-002',
    productId: 'GP-002',
    variantLabel: '12 inch · White',
    effectiveDate: '2026-09-12',
    retailPrice: 1200,
    wholesalePrice: 950,
    taxInclusive: true,
    gstPercent: 12,
    source: 'manual_edit',
    notes: 'Adjusted wholesale tier for landscapers',
    updatedAt: '2026-09-12T12:00:00.000Z',
  },
  {
    id: 'SPH-003',
    productId: 'GP-002',
    variantLabel: '12 inch · White',
    effectiveDate: '2026-10-15',
    retailPrice: 1250,
    wholesalePrice: 1000,
    taxInclusive: true,
    gstPercent: 12,
    source: 'invoice_confirmation',
    invoiceNumber: 'INV-2026-042',
    notes: 'Updated after October kiln rate increase',
    updatedAt: '2026-10-15T14:25:00.000Z',
  },
  {
    id: 'SPH-004',
    productId: 'GP-002',
    variantLabel: '12 inch · White',
    effectiveDate: '2026-11-10',
    retailPrice: 1250,
    wholesalePrice: 1050,
    taxInclusive: true,
    gstPercent: 12,
    source: 'manual_edit',
    notes: 'Updated showroom wholesale margin',
    updatedAt: '2026-11-10T09:45:00.000Z',
  },
  {
    id: 'SPH-005',
    productId: 'GP-009',
    variantLabel: 'Medium (10 inch) · Green',
    effectiveDate: '2026-11-10',
    retailPrice: 550,
    wholesalePrice: 400,
    taxInclusive: true,
    gstPercent: 0,
    source: 'invoice_confirmation',
    invoiceNumber: 'INV-2026-045',
    notes: 'Initial pricing on creation from invoice',
    updatedAt: '2026-11-10T11:00:00.000Z',
  },
  {
    id: 'SPH-006',
    productId: 'GP-001',
    variantLabel: '18 inch · Deep Emerald',
    effectiveDate: '2026-10-15',
    retailPrice: 1750,
    wholesalePrice: 1480,
    taxInclusive: true,
    gstPercent: 0,
    source: 'invoice_confirmation',
    invoiceNumber: 'INV-2026-042',
    notes: 'Standard retail & landscaper wholesale tariff',
    updatedAt: '2026-10-15T14:20:00.000Z',
  },
];

function buildSampleDraftInvoice(): PurchaseInvoice {
  const raw: PurchaseInvoice = {
    id: 'PINV-048',
    invoiceNumber: 'INV-2026-048',
    invoiceDate: '2026-11-14',
    supplierId: 'SUP-002',
    supplierName: 'ClayCraft & Flora Wholesale',
    supplierGstin: '33AABCC4821K1Z9',
    supplierCity: 'Chennai',
    supplierPhone: '9900144556',
    sourceFileName: 'INV-2026-048_Supplier_Bill.pdf',
    sourceFileType: 'pdf',
    status: 'Draft Review',
    paymentStatus: 'Pending',
    transportExpense: 1850,
    loadingOtherExpense: 450,
    expenseAllocationMethod: 'by_value',
    isGstRecoverableDefault: true,
    subtotalTaxable: 0,
    totalDiscount: 0,
    totalGst: 0,
    totalAdditionalExpenses: 0,
    grandInvoiceTotal: 0,
    totalLandedInventoryCost: 0,
    notes: 'Sample extracted supplier invoice ready for pricing verification, match review, and stock allocation.',
    createdAt: '2026-11-14T08:30:00.000Z',
    items: [
      {
        lineId: 'line-048-1',
        include: true,
        productName: 'Ceramic Pot',
        productCode: 'CP001',
        size: '12 inch',
        color: 'White',
        variety: 'Fluted Stoneware',
        categoryId: 'cat-pots',
        subcategoryId: 'sub-ceramic',
        unit: 'pcs',
        hsnCode: '6914',
        quantity: 10,
        unitPrice: 700,
        discountPercent: 0,
        gstPercent: 12,
        isGstRecoverable: true,
        taxableLineTotal: 7000,
        gstLineAmount: 840,
        lineTotal: 7840,
        allocatedExpensePerUnit: 0,
        landedCostPerUnit: 700,
        retailPrice: 1250,
        wholesalePrice: 950,
        sellingTaxInclusive: true,
        showroomQty: 4,
        warehouseQty: 6,
        batchNumber: 'B-2611-048-1',
        matchStatus: 'matched',
        matchedProductId: 'GP-002',
        matchReason: 'Matched SKU CP001 · Ceramic Planter',
        matchConfidence: 96,
        candidateMatches: [
          {
            productId: 'GP-002',
            productName: 'Ceramic Planter',
            sku: 'CP001',
            size: '12 inch',
            variety: 'Fluted Stoneware & Tapered Cylinders',
            score: 96,
            reason: 'Exact SKU CP001 · Size 12 inch',
          },
        ],
        uncertainFields: [],
      },
      {
        lineId: 'line-048-2',
        include: true,
        productName: 'Zamia Zenzi',
        productCode: 'GN-IN-038',
        size: 'Medium',
        color: 'Deep Emerald',
        variety: 'Dwarf Compact Curl',
        categoryId: 'cat-indoor',
        subcategoryId: 'sub-zamia',
        unit: 'pots',
        hsnCode: '0602',
        quantity: 15,
        unitPrice: 450,
        discountPercent: 0,
        gstPercent: 0,
        isGstRecoverable: true,
        taxableLineTotal: 6750,
        gstLineAmount: 0,
        lineTotal: 6750,
        allocatedExpensePerUnit: 0,
        landedCostPerUnit: 450,
        retailPrice: 850,
        wholesalePrice: 650,
        sellingTaxInclusive: true,
        showroomQty: 5,
        warehouseQty: 10,
        batchNumber: 'B-2611-048-2',
        matchStatus: 'uncertain',
        matchedProductId: 'GP-001',
        matchReason: 'Name matches Zamia Zenzi, size differs (Medium vs 18 inch)',
        matchConfidence: 74,
        candidateMatches: [
          {
            productId: 'GP-001',
            productName: 'Zamia Zenzi',
            sku: 'GN-IN-038',
            size: '18 inch',
            variety: 'Dwarf Compact Curl',
            score: 74,
            reason: 'Code GN-IN-038 · Different size (18 inch vs Medium)',
          },
        ],
        uncertainFields: ['size'],
        confidenceNote: 'Verify whether Medium should be added as a variant on GP-001 or created separately.',
      },
      {
        lineId: 'line-048-3',
        include: true,
        productName: 'Aglaonema',
        productCode: 'AG-GRN-01',
        size: 'Green · Medium',
        color: 'Green',
        variety: 'Emerald Foliage',
        categoryId: 'cat-indoor',
        subcategoryId: 'sub-aglaonema',
        unit: 'pots',
        hsnCode: '0602',
        quantity: 20,
        unitPrice: 250,
        discountPercent: 0,
        gstPercent: 0,
        isGstRecoverable: true,
        taxableLineTotal: 5000,
        gstLineAmount: 0,
        lineTotal: 5000,
        allocatedExpensePerUnit: 0,
        landedCostPerUnit: 250,
        retailPrice: 550,
        wholesalePrice: 400,
        sellingTaxInclusive: true,
        showroomQty: 8,
        warehouseQty: 12,
        batchNumber: 'B-2611-048-3',
        matchStatus: 'matched',
        matchedProductId: 'GP-009',
        matchReason: 'Matched SKU AG-GRN-01 · Aglaonema Green',
        matchConfidence: 95,
        candidateMatches: [
          {
            productId: 'GP-009',
            productName: 'Aglaonema Green',
            sku: 'AG-GRN-01',
            size: 'Medium (10 inch)',
            variety: 'Silver Bay / Emerald Foliage',
            score: 95,
            reason: 'Code AG-GRN-01',
          },
        ],
        uncertainFields: [],
      },
      {
        lineId: 'line-048-4',
        include: true,
        productName: 'Terracotta Bell Planter',
        productCode: 'TP-014',
        size: '14 inch',
        color: 'Natural Clay',
        variety: 'Hand-thrown Breathable Terracotta',
        categoryId: 'cat-pots',
        subcategoryId: 'sub-ceramic',
        unit: 'pcs',
        hsnCode: '6914',
        quantity: 25,
        unitPrice: 360,
        discountPercent: 5,
        gstPercent: 12,
        isGstRecoverable: true,
        taxableLineTotal: 8550,
        gstLineAmount: 1026,
        lineTotal: 9576,
        allocatedExpensePerUnit: 0,
        landedCostPerUnit: 342,
        retailPrice: 680,
        wholesalePrice: 510,
        sellingTaxInclusive: true,
        showroomQty: 10,
        warehouseQty: 15,
        batchNumber: 'B-2611-048-4',
        matchStatus: 'new',
        uncertainFields: [],
        confidenceNote: 'New product — will be created in Product Master & Gallery without requiring an image.',
      },
      {
        lineId: 'line-048-5',
        include: true,
        productName: 'Ceramic Pot',
        productCode: 'CP001-GRN',
        size: '12 inch',
        color: 'Emerald Green',
        variety: 'Fluted Stoneware',
        categoryId: 'cat-pots',
        subcategoryId: 'sub-ceramic',
        unit: 'pcs',
        hsnCode: '6914',
        quantity: 8,
        unitPrice: 720,
        discountPercent: 0,
        gstPercent: 12,
        isGstRecoverable: true,
        taxableLineTotal: 5760,
        gstLineAmount: 691.2,
        lineTotal: 6451.2,
        allocatedExpensePerUnit: 0,
        landedCostPerUnit: 720,
        retailPrice: 1280,
        wholesalePrice: 980,
        sellingTaxInclusive: true,
        showroomQty: 3,
        warehouseQty: 5,
        batchNumber: 'B-2611-048-5',
        matchStatus: 'matched',
        matchedProductId: 'GP-002',
        matchReason: 'Matched Ceramic Planter (12 inch · Emerald Green color variant)',
        matchConfidence: 92,
        candidateMatches: [
          {
            productId: 'GP-002',
            productName: 'Ceramic Planter',
            sku: 'CP001',
            size: '12 inch',
            variety: 'Fluted Stoneware & Tapered Cylinders',
            score: 92,
            reason: 'Matching Ceramic Pot 12 inch — distinct Emerald Green color variant',
          },
        ],
        uncertainFields: [],
      },
    ],
  };
  return recalculateInvoiceTotals(raw);
}

function buildConfirmedSampleInvoices(): PurchaseInvoice[] {
  const inv045: PurchaseInvoice = recalculateInvoiceTotals({
    id: 'PINV-045',
    invoiceNumber: 'INV-2026-045',
    invoiceDate: '2026-11-10',
    supplierName: 'Supplier C & Flora Nursery',
    supplierCity: 'Bengaluru',
    sourceFileName: 'INV-2026-045.pdf',
    sourceFileType: 'pdf',
    status: 'Confirmed',
    paymentStatus: 'Overdue',
    transportExpense: 500,
    loadingOtherExpense: 0,
    expenseAllocationMethod: 'by_quantity',
    isGstRecoverableDefault: true,
    subtotalTaxable: 0,
    totalDiscount: 0,
    totalGst: 0,
    totalAdditionalExpenses: 0,
    grandInvoiceTotal: 0,
    totalLandedInventoryCost: 0,
    createdAt: '2026-11-10T09:30:00.000Z',
    confirmedAt: '2026-11-10T09:45:00.000Z',
    items: [
      {
        lineId: 'l-045-1',
        include: true,
        productName: 'Ceramic Planter',
        productCode: 'CP001',
        size: '12 inch',
        color: 'White',
        variety: 'Fluted Stoneware',
        categoryId: 'cat-pots',
        subcategoryId: 'sub-ceramic',
        unit: 'pcs',
        quantity: 10,
        unitPrice: 700,
        discountPercent: 0,
        gstPercent: 12,
        isGstRecoverable: true,
        taxableLineTotal: 7000,
        gstLineAmount: 840,
        lineTotal: 7840,
        allocatedExpensePerUnit: 20,
        landedCostPerUnit: 720,
        retailPrice: 1250,
        wholesalePrice: 1050,
        sellingTaxInclusive: true,
        showroomQty: 4,
        warehouseQty: 6,
        batchNumber: 'B-2611-C',
        matchStatus: 'matched',
        matchedProductId: 'GP-002',
        uncertainFields: [],
      },
      {
        lineId: 'l-045-2',
        include: true,
        productName: 'Aglaonema Green',
        productCode: 'AG-GRN-01',
        size: 'Medium (10 inch)',
        color: 'Green',
        variety: 'Silver Bay / Emerald Foliage',
        categoryId: 'cat-indoor',
        subcategoryId: 'sub-aglaonema',
        unit: 'pots',
        quantity: 20,
        unitPrice: 250,
        discountPercent: 0,
        gstPercent: 0,
        isGstRecoverable: true,
        taxableLineTotal: 5000,
        gstLineAmount: 0,
        lineTotal: 5000,
        allocatedExpensePerUnit: 15,
        landedCostPerUnit: 265,
        retailPrice: 550,
        wholesalePrice: 400,
        sellingTaxInclusive: true,
        showroomQty: 8,
        warehouseQty: 12,
        batchNumber: 'B-2611-AG',
        matchStatus: 'matched',
        matchedProductId: 'GP-009',
        uncertainFields: [],
      },
    ],
  });

  const inv042: PurchaseInvoice = recalculateInvoiceTotals({
    id: 'PINV-042',
    invoiceNumber: 'INV-2026-042',
    invoiceDate: '2026-10-15',
    supplierId: 'SUP-002',
    supplierName: 'Supplier A',
    supplierCity: 'Chennai',
    sourceFileName: 'SupplierA_Oct_2026.xlsx',
    sourceFileType: 'excel',
    status: 'Confirmed',
    paymentStatus: 'Paid',
    transportExpense: 750,
    loadingOtherExpense: 0,
    expenseAllocationMethod: 'by_quantity',
    isGstRecoverableDefault: true,
    subtotalTaxable: 0,
    totalDiscount: 0,
    totalGst: 0,
    totalAdditionalExpenses: 0,
    grandInvoiceTotal: 0,
    totalLandedInventoryCost: 0,
    createdAt: '2026-10-15T14:00:00.000Z',
    confirmedAt: '2026-10-15T14:20:00.000Z',
    items: [
      {
        lineId: 'l-042-1',
        include: true,
        productName: 'Ceramic Planter',
        productCode: 'CP001',
        size: '12 inch',
        color: 'Green',
        variety: 'Fluted Stoneware',
        categoryId: 'cat-pots',
        subcategoryId: 'sub-ceramic',
        unit: 'pcs',
        quantity: 15,
        unitPrice: 720,
        discountPercent: 0,
        gstPercent: 12,
        isGstRecoverable: true,
        taxableLineTotal: 10800,
        gstLineAmount: 1296,
        lineTotal: 12096,
        allocatedExpensePerUnit: 25,
        landedCostPerUnit: 745,
        retailPrice: 1250,
        wholesalePrice: 1000,
        sellingTaxInclusive: true,
        showroomQty: 5,
        warehouseQty: 10,
        batchNumber: 'B-2610-A',
        matchStatus: 'matched',
        matchedProductId: 'GP-002',
        uncertainFields: [],
      },
      {
        lineId: 'l-042-2',
        include: true,
        productName: 'Zamia Zenzi',
        productCode: 'GN-IN-038',
        size: '18 inch',
        color: 'Deep Emerald',
        variety: 'Dwarf Compact Curl',
        categoryId: 'cat-indoor',
        subcategoryId: 'sub-zamia',
        unit: 'pots',
        quantity: 15,
        unitPrice: 1120,
        discountPercent: 0,
        gstPercent: 0,
        isGstRecoverable: true,
        taxableLineTotal: 16800,
        gstLineAmount: 0,
        lineTotal: 16800,
        allocatedExpensePerUnit: 25,
        landedCostPerUnit: 1145,
        retailPrice: 1750,
        wholesalePrice: 1480,
        sellingTaxInclusive: true,
        showroomQty: 5,
        warehouseQty: 10,
        batchNumber: 'B-2610-ZZ',
        matchStatus: 'matched',
        matchedProductId: 'GP-001',
        uncertainFields: [],
      },
    ],
  });

  return [buildSampleDraftInvoice(), inv045, inv042];
}

export const INITIAL_PURCHASE_INVOICES: PurchaseInvoice[] = buildConfirmedSampleInvoices();

export function loadPurchaseInvoices(): PurchaseInvoice[] {
  try {
    const raw = localStorage.getItem(PURCHASE_INVOICES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((inv: PurchaseInvoice) => {
          const normalized =
            inv.expensePercent === undefined ? recalculateInvoiceTotals(inv) : inv;
          if (!normalized.paymentStatus) {
            return {
              ...normalized,
              paymentStatus:
                normalized.status === 'Confirmed' ? ('Paid' as const) : ('Pending' as const),
            };
          }
          return normalized;
        });
      }
    }
  } catch {
    // ignore
  }
  return INITIAL_PURCHASE_INVOICES;
}

export function savePurchaseInvoices(data: PurchaseInvoice[]): void {
  try {
    localStorage.setItem(PURCHASE_INVOICES_STORAGE_KEY, JSON.stringify(data));
    emitProductOperationsUpdate();
  } catch {
    // Fallback if large sourcePreviewDataUrl base64 strings exceed localStorage quota:
    // keep only the newest preview first, then strip all source previews if still over quota.
    try {
      let keptNewestPreview = false;
      const compacted = data.map((inv) => {
        if (inv.sourcePreviewDataUrl && !keptNewestPreview) {
          keptNewestPreview = true;
          return inv;
        }
        if (!inv.sourcePreviewDataUrl) return inv;
        const { sourcePreviewDataUrl: _omit, ...rest } = inv;
        return rest;
      });
      localStorage.setItem(PURCHASE_INVOICES_STORAGE_KEY, JSON.stringify(compacted));
      emitProductOperationsUpdate();
    } catch {
      try {
        const stripped = data.map(({ sourcePreviewDataUrl: _omit, ...rest }) => rest);
        localStorage.setItem(PURCHASE_INVOICES_STORAGE_KEY, JSON.stringify(stripped));
        emitProductOperationsUpdate();
      } catch {
        // ignore if storage is completely unavailable
      }
    }
  }
}

export function loadPurchaseBatches(): PurchaseBatchRecord[] {
  try {
    const raw = localStorage.getItem(PURCHASE_BATCHES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return INITIAL_PURCHASE_BATCHES;
}

export function savePurchaseBatches(data: PurchaseBatchRecord[]): void {
  try {
    localStorage.setItem(PURCHASE_BATCHES_STORAGE_KEY, JSON.stringify(data));
    emitProductOperationsUpdate();
  } catch {
    // ignore
  }
}

export function loadSellingPriceHistory(): SellingPriceHistoryEntry[] {
  try {
    const raw = localStorage.getItem(SELLING_PRICE_HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return INITIAL_SELLING_PRICE_HISTORY;
}

export function saveSellingPriceHistory(data: SellingPriceHistoryEntry[]): void {
  try {
    localStorage.setItem(SELLING_PRICE_HISTORY_STORAGE_KEY, JSON.stringify(data));
    emitProductOperationsUpdate();
  } catch {
    // ignore
  }
}

export function createSampleDraftInvoice(): PurchaseInvoice {
  const sample = buildSampleDraftInvoice();
  return {
    ...sample,
    id: `PINV-${Date.now()}`,
    invoiceNumber: `INV-2026-048`,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Confirms a Purchase Invoice:
 * 1. Creates new Master Products (without requiring images!) or updates matched products + variants
 * 2. Appends immutable PurchaseBatchRecord entries (never overwriting historical purchase rates)
 * 3. Appends SellingPriceHistoryEntry entries when selling prices are set/updated
 * 4. Updates Showroom & Warehouse stock allocations and syncs Material Inventory + Suppliers
 */
export function confirmPurchaseInvoice(
  invoice: PurchaseInvoice,
  options?: { hideNewImageLessFromGallery?: boolean }
): {
  confirmedInvoice: PurchaseInvoice;
  createdProductsCount: number;
  updatedProductsCount: number;
  batchesAddedCount: number;
} {
  const existingInvoicesBeforeConfirm = loadPurchaseInvoices();
  const alreadyConfirmedCopy = existingInvoicesBeforeConfirm.find(
    (inv) => inv.id === invoice.id && inv.status === 'Confirmed'
  );
  if (alreadyConfirmedCopy) {
    return {
      confirmedInvoice: alreadyConfirmedCopy,
      createdProductsCount: 0,
      updatedProductsCount: 0,
      batchesAddedCount: 0,
    };
  }

  const now = new Date().toISOString();
  const hideNewImageLess = options?.hideNewImageLessFromGallery ?? true;
  const recalculated = recalculateInvoiceTotals(invoice);

  const existingProducts = loadGalleryProducts();
  const categories: GalleryCategory[] = loadGalleryCategories();
  const existingBatches = loadPurchaseBatches();
  const existingPriceHistory = loadSellingPriceHistory();
  const existingInventory = loadInventory();
  const existingSuppliers = loadSuppliers();
  const invoiceBrochureIds = recalculated.linkedBrochureIds || [];

  let maxGpNum = existingProducts.reduce((max, p) => {
    const m = p.id.match(/GP-(\d+)/);
    return m ? Math.max(max, parseInt(m[1], 10)) : max;
  }, 0);

  const productMap = new Map<string, GalleryProduct>();
  existingProducts.forEach((p) => productMap.set(p.id, p));

  const newBatches: PurchaseBatchRecord[] = [];
  const newPriceEntries: SellingPriceHistoryEntry[] = [];
  const confirmedLineItems: PurchaseInvoiceLineItem[] = [];

  let createdProductsCount = 0;
  let updatedProductsCount = 0;

  // Upsert Supplier in gn_suppliers_v1 if new
  if (recalculated.supplierName.trim()) {
    const supExists = existingSuppliers.some(
      (s) => s.name.trim().toLowerCase() === recalculated.supplierName.trim().toLowerCase()
    );
    if (!supExists) {
      const maxSupNum = existingSuppliers.reduce((max, s) => {
        const m = s.id.match(/SUP-(\d+)/);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 0);
      const nextSup: Supplier = {
        id: `SUP-${String(maxSupNum + 1).padStart(3, '0')}`,
        name: recalculated.supplierName.trim(),
        contactPerson: recalculated.supplierName.trim(),
        phone: recalculated.supplierPhone || '',
        city: recalculated.supplierCity || '',
        specializations: Array.from(
          new Set(
            recalculated.items
              .filter((i) => i.include)
              .map((i) => i.productName)
              .filter(Boolean)
          )
        ),
        lastOrderDate: recalculated.invoiceDate,
      };
      saveSuppliers([...existingSuppliers, nextSup]);
    }
  }

  recalculated.items.forEach((line, idx) => {
    if (!line.include) {
      confirmedLineItems.push(line);
      return;
    }

    const qty = Math.max(0, line.quantity);
    const grossLine = qty * line.unitPrice;
    const discountAmount = roundCurrency((grossLine * line.discountPercent) / 100);
    const netUnitRate = qty > 0 ? roundCurrency(line.taxableLineTotal / qty) : line.unitPrice;
    const gstPerUnit = qty > 0 ? roundCurrency(line.gstLineAmount / qty) : 0;
    const batchNum =
      line.batchNumber.trim() ||
      `B-${recalculated.invoiceDate.replace(/-/g, '').slice(2)}-${idx + 1}`;

    const hasCombinedVariants =
      Array.isArray(line.combinedVariants) && line.combinedVariants.length > 0;

    // Collect all unique images from parent + combined variants
    const allLineImages: GalleryProductImage[] = [];
    const seenImgUrls = new Set<string>();
    const pushUniqueImage = (im: GalleryProductImage) => {
      if (!im?.dataUrl || seenImgUrls.has(im.dataUrl)) return;
      seenImgUrls.add(im.dataUrl);
      allLineImages.push(im);
    };
    (line.images || []).forEach(pushUniqueImage);
    (line.combinedVariants || []).forEach((v) => (v.images || []).forEach(pushUniqueImage));

    let targetProductId = line.matchedProductId;
    let targetProduct = targetProductId ? productMap.get(targetProductId) : undefined;

    if (line.matchStatus === 'new' || !targetProduct) {
      maxGpNum += 1;
      const newProdId = `GP-${String(maxGpNum).padStart(3, '0')}`;
      targetProductId = newProdId;

      const fallbackCat =
        categories.find((c) => c.id === line.categoryId) ||
        categories[
          categories.findIndex(
            (c) =>
              c.id ===
              findCategoryMatchForExtracted(line.productName, '', categories).categoryId
          )
        ] ||
        categories[0];

      const catId = line.categoryId || fallbackCat?.id || '';
      const subId = line.subcategoryId || fallbackCat?.subcategories[0]?.id || '';
      const colors = hasCombinedVariants
        ? Array.from(
            new Set(
              (line.combinedVariants || [])
                .map((v) => v.color.trim())
                .filter(Boolean)
            )
          )
        : line.color
        ? line.color
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const initialVariants: ProductVariantRate[] = hasCombinedVariants
        ? (line.combinedVariants || []).map((v, vIdx) => {
            const vNetRate = roundCurrency(
              v.unitPrice * (1 - (v.discountPercent || 0) / 100)
            );
            return {
              id: `var-${newProdId}-${vIdx + 1}`,
              size: v.size.trim() || line.size || 'Standard',
              color: v.color.trim() || 'Standard',
              variety: v.variety?.trim() || line.variety.trim() || undefined,
              sku: v.sku.trim() || undefined,
              supplierRate: vNetRate,
              purchaseRate: v.landedCostPerUnit ?? vNetRate,
              retailRate: v.retailPrice,
              wholesaleRate: v.wholesalePrice,
              showroomStock: v.showroomQty,
              warehouseStock: v.warehouseQty,
              gstPercent: line.gstPercent,
              taxInclusive: line.sellingTaxInclusive,
              images: v.images && v.images.length > 0 ? v.images : undefined,
              sourceLineIds: v.sourceLineId ? [v.sourceLineId] : [line.lineId],
            };
          })
        : [
            {
              id: `var-${newProdId}-1`,
              size: line.size || 'Standard',
              color: colors[0] || 'Standard',
              variety: line.variety.trim() || undefined,
              sku: line.productCode.trim() || undefined,
              supplierRate: netUnitRate,
              purchaseRate: line.landedCostPerUnit,
              retailRate: line.retailPrice,
              wholesaleRate: line.wholesalePrice,
              showroomStock: line.showroomQty,
              warehouseStock: line.warehouseQty,
              gstPercent: line.gstPercent,
              taxInclusive: line.sellingTaxInclusive,
              images: allLineImages.length > 0 ? allLineImages : undefined,
              sourceLineIds: [line.lineId],
            },
          ];

      const normalizedLineImages: GalleryProductImage[] = allLineImages.map((im, imIdx) => ({
        ...im,
        isCover: allLineImages.some((x) => x.isCover) ? im.isCover : imIdx === 0,
      }));
      const shouldHideNew = normalizedLineImages.length === 0 && hideNewImageLess;

      const createdProduct: GalleryProduct = {
        id: newProdId,
        name: line.productName.trim() || `Purchased Item ${idx + 1}`,
        sku: line.productCode.trim() || `GN-${String(maxGpNum).padStart(3, '0')}`,
        categoryId: catId,
        subcategoryId: subId,
        variety: line.variety.trim(),
        size: line.size.trim() || initialVariants[0]?.size || 'Standard',
        availableColors: colors,
        description: `Created from purchase invoice ${recalculated.invoiceNumber}.`,
        price: line.retailPrice > 0 ? line.retailPrice : initialVariants[0]?.retailRate,
        supplierRate: netUnitRate,
        purchaseRate: line.landedCostPerUnit,
        retailRate:
          line.retailPrice > 0 ? line.retailPrice : initialVariants[0]?.retailRate,
        wholesaleRate:
          line.wholesalePrice > 0 ? line.wholesalePrice : initialVariants[0]?.wholesaleRate,
        gstPercent: line.gstPercent,
        taxInclusive: line.sellingTaxInclusive,
        variants: initialVariants,
        supplierMappings: [
          {
            id: `supmap-${newProdId}-1`,
            supplierName: recalculated.supplierName,
            supplierCode: line.productCode.trim() || undefined,
            supplierRate: netUnitRate,
            currency: 'INR',
            lastUpdatedAt: now,
            notes: `Invoice ${recalculated.invoiceNumber}`,
          },
        ],
        approvalStatus: shouldHideNew
          ? 'Draft'
          : normalizedLineImages.length > 0
          ? 'Published'
          : 'Approved',
        isHidden: shouldHideNew,
        availability: qty > 0 ? 'In Stock' : 'Out of Stock',
        tags: [line.variety, line.size, ...colors]
          .map((t) => t.toLowerCase().trim())
          .filter(Boolean),
        images: normalizedLineImages,
        manualBrochureIds: [...invoiceBrochureIds],
        showroomStock: line.showroomQty,
        warehouseStock: line.warehouseQty,
        minStockThreshold: 4,
        unit: line.unit || 'pcs',
        hsnCode: line.hsnCode,
        lastPurchaseRate: netUnitRate,
        lastLandedCost: line.landedCostPerUnit,
        lastSupplierName: recalculated.supplierName,
        lastPurchaseDate: recalculated.invoiceDate,
        createdAt: now,
        updatedAt: now,
      };

      productMap.set(newProdId, createdProduct);
      targetProduct = createdProduct;
      createdProductsCount += 1;
    } else {
      // Update existing Master Product: preserve images & older batches, upsert all variants cleanly
      const nextVariants = [...(targetProduct.variants || [])];
      const variantInputs: Array<{
        size: string;
        color: string;
        variety?: string;
        sku?: string;
        netRate: number;
        landed: number;
        retail: number;
        wholesale: number;
        sr: number;
        wh: number;
        imgs?: GalleryProductImage[];
        srcId: string;
      }> = hasCombinedVariants
        ? (line.combinedVariants || []).map((v) => {
            const vNetRate = roundCurrency(
              v.unitPrice * (1 - (v.discountPercent || 0) / 100)
            );
            return {
              size: (v.size || line.size || 'Standard').trim(),
              color: (v.color || 'Standard').trim(),
              variety: v.variety?.trim() || line.variety.trim() || targetProduct!.variety || undefined,
              sku: v.sku.trim() || undefined,
              netRate: vNetRate,
              landed: v.landedCostPerUnit ?? vNetRate,
              retail: v.retailPrice,
              wholesale: v.wholesalePrice,
              sr: v.showroomQty,
              wh: v.warehouseQty,
              imgs: v.images && v.images.length > 0 ? v.images : undefined,
              srcId: v.sourceLineId || line.lineId,
            };
          })
        : [
            {
              size: (line.size || 'Standard').trim(),
              color: (line.color || targetProduct.availableColors[0] || 'Standard').trim(),
              variety: line.variety.trim() || targetProduct.variety || undefined,
              sku: line.productCode.trim() || undefined,
              netRate: netUnitRate,
              landed: line.landedCostPerUnit,
              retail: line.retailPrice,
              wholesale: line.wholesalePrice,
              sr: line.showroomQty,
              wh: line.warehouseQty,
              imgs: allLineImages.length > 0 ? allLineImages : undefined,
              srcId: line.lineId,
            },
          ];

      const alreadyBatchedForInvoice = existingBatches.some(
        (b) => b.invoiceId === recalculated.id && b.productId === targetProduct!.id
      );

      variantInputs.forEach((vi, vIdx) => {
        const matchingVarIdx = nextVariants.findIndex(
          (v) =>
            v.size.toLowerCase() === vi.size.toLowerCase() &&
            v.color.toLowerCase() === vi.color.toLowerCase()
        );
        if (matchingVarIdx >= 0) {
          const existingVar = nextVariants[matchingVarIdx];
          const alreadySyncedFromThisLine =
            !alreadyBatchedForInvoice &&
            Boolean(existingVar.sourceLineIds?.includes(vi.srcId));
          nextVariants[matchingVarIdx] = {
            ...existingVar,
            variety: vi.variety || existingVar.variety,
            sku: vi.sku || existingVar.sku,
            supplierRate: vi.netRate,
            purchaseRate: vi.landed,
            retailRate: vi.retail > 0 ? vi.retail : existingVar.retailRate,
            wholesaleRate: vi.wholesale > 0 ? vi.wholesale : existingVar.wholesaleRate,
            showroomStock: alreadySyncedFromThisLine
              ? vi.sr
              : (existingVar.showroomStock || 0) + vi.sr,
            warehouseStock: alreadySyncedFromThisLine
              ? vi.wh
              : (existingVar.warehouseStock || 0) + vi.wh,
            gstPercent: line.gstPercent,
            taxInclusive: line.sellingTaxInclusive,
            images: vi.imgs || existingVar.images,
            sourceLineIds: Array.from(
              new Set([...(existingVar.sourceLineIds || []), vi.srcId])
            ),
          };
        } else {
          nextVariants.push({
            id: `var-${targetProduct!.id}-${Date.now()}-${idx}-${vIdx}`,
            size: vi.size,
            color: vi.color,
            variety: vi.variety,
            sku: vi.sku,
            supplierRate: vi.netRate,
            purchaseRate: vi.landed,
            retailRate: vi.retail || targetProduct!.retailRate || 0,
            wholesaleRate: vi.wholesale || targetProduct!.wholesaleRate,
            showroomStock: vi.sr,
            warehouseStock: vi.wh,
            gstPercent: line.gstPercent,
            taxInclusive: line.sellingTaxInclusive,
            images: vi.imgs,
            sourceLineIds: [vi.srcId],
          });
        }
      });

      const prevMappings = targetProduct.supplierMappings || [];
      const supIdx = prevMappings.findIndex(
        (m) => m.supplierName.toLowerCase() === recalculated.supplierName.toLowerCase()
      );
      const nextMappingEntry = {
        id: supIdx >= 0 ? prevMappings[supIdx].id : `supmap-${Date.now()}-${idx}`,
        supplierName: recalculated.supplierName,
        supplierCode: line.productCode || targetProduct.sku,
        supplierRate: netUnitRate,
        currency: 'INR',
        lastUpdatedAt: now,
        notes: `Invoice ${recalculated.invoiceNumber}`,
      };
      const nextMappings =
        supIdx >= 0
          ? prevMappings.map((m, i) => (i === supIdx ? nextMappingEntry : m))
          : [...prevMappings, nextMappingEntry];

      const nextColors = Array.from(
        new Set([
          ...targetProduct.availableColors,
          ...variantInputs.map((v) => v.color).filter(Boolean),
          ...line.color
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        ])
      );

      const existingImages = targetProduct.images || [];
      const lineAddedImages: GalleryProductImage[] = allLineImages.filter(
        (im) => !existingImages.some((ex) => ex.id === im.id || ex.dataUrl === im.dataUrl)
      );
      const mergedImages: GalleryProductImage[] =
        lineAddedImages.length > 0
          ? [
              ...existingImages,
              ...lineAddedImages.map((im, imIdx) => ({
                ...im,
                isCover:
                  existingImages.length === 0 &&
                  !lineAddedImages.some((x) => x.isCover)
                    ? imIdx === 0
                    : existingImages.some((x) => x.isCover)
                    ? false
                    : im.isCover,
              })),
            ]
          : existingImages;

      const sumVariantSr = nextVariants.reduce((s, v) => s + (v.showroomStock || 0), 0);
      const sumVariantWh = nextVariants.reduce((s, v) => s + (v.warehouseStock || 0), 0);
      const lineSyncedBefore =
        !alreadyBatchedForInvoice &&
        Boolean(
          targetProduct.variants?.some(
            (ev) =>
              ev.sourceLineIds?.includes(line.lineId) ||
              (line.sourceMergedItems || []).some((m) =>
                ev.sourceLineIds?.includes(m.sourceLineId)
              )
          )
        );

      const updatedProduct: GalleryProduct = {
        ...targetProduct,
        availableColors: nextColors,
        images: mergedImages,
        manualBrochureIds: Array.from(
          new Set([...(targetProduct.manualBrochureIds || []), ...invoiceBrochureIds])
        ),
        price:
          line.retailPrice > 0
            ? line.retailPrice
            : targetProduct.retailRate ?? targetProduct.price,
        retailRate:
          line.retailPrice > 0 ? line.retailPrice : targetProduct.retailRate,
        wholesaleRate:
          line.wholesalePrice > 0 ? line.wholesalePrice : targetProduct.wholesaleRate,
        supplierRate: netUnitRate,
        purchaseRate: line.landedCostPerUnit,
        gstPercent: line.gstPercent,
        taxInclusive: line.sellingTaxInclusive,
        variants: nextVariants,
        supplierMappings: nextMappings,
        showroomStock: lineSyncedBefore
          ? sumVariantSr
          : (targetProduct.showroomStock || 0) + line.showroomQty,
        warehouseStock: lineSyncedBefore
          ? sumVariantWh
          : (targetProduct.warehouseStock || 0) + line.warehouseQty,
        availability: 'In Stock',
        hsnCode: line.hsnCode || targetProduct.hsnCode,
        lastPurchaseRate: netUnitRate,
        lastLandedCost: line.landedCostPerUnit,
        lastSupplierName: recalculated.supplierName,
        lastPurchaseDate: recalculated.invoiceDate,
        updatedAt: now,
      };

      productMap.set(targetProduct.id, updatedProduct);
      targetProduct = updatedProduct;
      updatedProductsCount += 1;
    }

    // Create immutable PurchaseBatchRecord(s) — 1 per combined variant so no variant/reference/batch is lost
    if (hasCombinedVariants) {
      (line.combinedVariants || []).forEach((v, vIdx) => {
        const vQty = Math.max(0, v.quantity);
        const vGross = vQty * v.unitPrice;
        const vDiscAmt = roundCurrency((vGross * (v.discountPercent || 0)) / 100);
        const vNetUnit = roundCurrency(v.unitPrice * (1 - (v.discountPercent || 0) / 100));
        const vGstUnit = roundCurrency((vNetUnit * line.gstPercent) / 100);
        const vGstTotal = roundCurrency(vGstUnit * vQty);
        const vAllocExpUnit = v.allocatedExpensePerUnit ?? line.allocatedExpensePerUnit;
        const vLanded = v.landedCostPerUnit ?? roundCurrency(vNetUnit + vAllocExpUnit);

        newBatches.push({
          id: `PB-${Date.now()}-${idx}-${vIdx}`,
          invoiceId: recalculated.id,
          invoiceNumber: v.invoiceNumber || recalculated.invoiceNumber,
          purchaseDate: recalculated.invoiceDate,
          supplierId: recalculated.supplierId,
          supplierName: v.supplierName || recalculated.supplierName,
          supplierGstin: recalculated.supplierGstin,
          productId: targetProduct!.id,
          productName: targetProduct!.name,
          productCode: v.sku || line.productCode || targetProduct!.sku,
          size: v.size || line.size || targetProduct!.size,
          color: v.color || 'Standard',
          variety: v.variety || line.variety || targetProduct!.variety,
          batchNumber: v.batchNumber || batchNum,
          quantity: vQty,
          showroomAllocated: v.showroomQty,
          warehouseAllocated: v.warehouseQty,
          grossUnitRate: v.unitPrice,
          discountPercent: v.discountPercent || 0,
          discountAmount: vDiscAmt,
          netUnitPurchaseRate: vNetUnit,
          gstPercent: line.gstPercent,
          gstAmountPerUnit: vGstUnit,
          gstTotalAmount: vGstTotal,
          isGstRecoverable: line.isGstRecoverable,
          allocatedAdditionalExpensePerUnit: vAllocExpUnit,
          allocatedAdditionalExpensePercent:
            vNetUnit > 0 ? roundCurrency((vAllocExpUnit / vNetUnit) * 100) : 0,
          allocatedAdditionalExpenseTotal: roundCurrency(vAllocExpUnit * vQty),
          landedCostPerUnit: vLanded,
          retailPriceAtPurchase: v.retailPrice,
          wholesalePriceAtPurchase: v.wholesalePrice,
          notes: v.sourceLineId
            ? `Combined variant (ref line: ${v.sourceLineId})`
            : line.confidenceNote,
          createdAt: now,
        });

        if (v.retailPrice > 0 || v.wholesalePrice > 0) {
          newPriceEntries.push({
            id: `SPH-${Date.now()}-${idx}-${vIdx}`,
            productId: targetProduct!.id,
            variantLabel: [v.size, v.color].filter(Boolean).join(' · ') || 'Standard',
            effectiveDate: recalculated.invoiceDate,
            retailPrice: v.retailPrice,
            wholesalePrice: v.wholesalePrice,
            taxInclusive: line.sellingTaxInclusive,
            gstPercent: line.gstPercent,
            source: 'invoice_confirmation',
            invoiceNumber: recalculated.invoiceNumber,
            notes: `Confirmed with ${recalculated.invoiceNumber}`,
            updatedAt: now,
          });
        }
      });
    } else {
      const batchRecord: PurchaseBatchRecord = {
        id: `PB-${Date.now()}-${idx}`,
        invoiceId: recalculated.id,
        invoiceNumber: recalculated.invoiceNumber,
        purchaseDate: recalculated.invoiceDate,
        supplierId: recalculated.supplierId,
        supplierName: recalculated.supplierName,
        supplierGstin: recalculated.supplierGstin,
        productId: targetProduct.id,
        productName: targetProduct.name,
        productCode: line.productCode || targetProduct.sku,
        size: line.size || targetProduct.size,
        color: line.color || targetProduct.availableColors[0] || 'Standard',
        variety: line.variety || targetProduct.variety,
        batchNumber: batchNum,
        quantity: qty,
        showroomAllocated: line.showroomQty,
        warehouseAllocated: line.warehouseQty,
        grossUnitRate: line.unitPrice,
        discountPercent: line.discountPercent,
        discountAmount,
        netUnitPurchaseRate: netUnitRate,
        gstPercent: line.gstPercent,
        gstAmountPerUnit: gstPerUnit,
        gstTotalAmount: line.gstLineAmount,
        isGstRecoverable: line.isGstRecoverable,
        allocatedAdditionalExpensePerUnit: line.allocatedExpensePerUnit,
        allocatedAdditionalExpensePercent:
          line.allocatedExpensePercent ??
          (netUnitRate > 0
            ? roundCurrency((line.allocatedExpensePerUnit / netUnitRate) * 100)
            : 0),
        allocatedAdditionalExpenseTotal: roundCurrency(line.allocatedExpensePerUnit * qty),
        landedCostPerUnit: line.landedCostPerUnit,
        retailPriceAtPurchase: line.retailPrice,
        wholesalePriceAtPurchase: line.wholesalePrice,
        notes: line.confidenceNote,
        createdAt: now,
      };
      newBatches.push(batchRecord);

      if (line.retailPrice > 0 || line.wholesalePrice > 0) {
        newPriceEntries.push({
          id: `SPH-${Date.now()}-${idx}`,
          productId: targetProduct.id,
          variantLabel: [line.size, line.color].filter(Boolean).join(' · ') || 'Standard',
          effectiveDate: recalculated.invoiceDate,
          retailPrice: line.retailPrice,
          wholesalePrice: line.wholesalePrice,
          taxInclusive: line.sellingTaxInclusive,
          gstPercent: line.gstPercent,
          source: 'invoice_confirmation',
          invoiceNumber: recalculated.invoiceNumber,
          notes: `Confirmed with ${recalculated.invoiceNumber}`,
          updatedAt: now,
        });
      }
    }

    confirmedLineItems.push({
      ...line,
      batchNumber: batchNum,
      matchedProductId: targetProduct.id,
      matchStatus: 'matched',
    });
  });

  // Save updated products
  const updatedProductList = Array.from(productMap.values());
  saveGalleryProducts(updatedProductList);

  // Sync material inventory total quantities
  const nextInventory = [...existingInventory];
  updatedProductList.forEach((p) => {
    const totalStock = (p.showroomStock || 0) + (p.warehouseStock || 0);
    const fallbackInvId = `INV-${p.id}`;
    const targetInvId = p.commonProductId || fallbackInvId;
    const invIdx = nextInventory.findIndex(
      (inv) =>
        (p.commonProductId && inv.id === p.commonProductId) ||
        inv.id === fallbackInvId ||
        inv.name.toLowerCase() === p.name.toLowerCase()
    );
    const cat = categories.find((c) => c.id === p.categoryId);
    if (invIdx >= 0) {
      nextInventory[invIdx] = {
        ...nextInventory[invIdx],
        name: p.name || nextInventory[invIdx].name,
        stockQty: totalStock,
        unit: p.unit || nextInventory[invIdx].unit,
      };
    } else if (totalStock > 0 && !nextInventory.some((inv) => inv.id === targetInvId)) {
      nextInventory.push({
        id: targetInvId,
        name: p.name,
        category: cat?.name || 'Nursery Stock',
        stockQty: totalStock,
        unit: p.unit || 'pcs',
        minThreshold: p.minStockThreshold ?? 4,
      });
    }
  });
  saveInventory(nextInventory);

  // Save purchase batches (newest first, never overwriting older records)
  savePurchaseBatches([...newBatches, ...existingBatches]);

  // Save selling price history
  if (newPriceEntries.length > 0) {
    saveSellingPriceHistory([...newPriceEntries, ...existingPriceHistory]);
  }

  // Save confirmed invoice
  const confirmedInvoice: PurchaseInvoice = {
    ...recalculated,
    items: confirmedLineItems,
    status: 'Confirmed',
    confirmedAt: now,
  };
  const existingInvoices = loadPurchaseInvoices();
  const invExists = existingInvoices.some((i) => i.id === confirmedInvoice.id);
  const nextInvoices = invExists
    ? existingInvoices.map((i) => (i.id === confirmedInvoice.id ? confirmedInvoice : i))
    : [confirmedInvoice, ...existingInvoices];
  savePurchaseInvoices(nextInvoices);

  return {
    confirmedInvoice,
    createdProductsCount,
    updatedProductsCount,
    batchesAddedCount: newBatches.length,
  };
}

// --- Combine Products & Product Variants Management Helpers ---

export interface CombineProductSuggestionGroup {
  groupId: string;
  suggestedParentName: string;
  size: string;
  items: PurchaseInvoiceLineItem[];
  distinctColors: string[];
  minUnitPrice: number;
  maxUnitPrice: number;
  hasDifferentPrices: boolean;
  hasDuplicateColors: boolean;
  duplicateColors: string[];
}

export function buildVariantsFromInvoiceLine(
  item: PurchaseInvoiceLineItem,
  invoice?: Pick<PurchaseInvoice, 'supplierName' | 'invoiceNumber'>
): CombinedInvoiceVariant[] {
  if (item.combinedVariants && item.combinedVariants.length > 0) {
    return item.combinedVariants.map((v) => ({
      ...v,
      supplierName: v.supplierName || invoice?.supplierName,
      invoiceNumber: v.invoiceNumber || invoice?.invoiceNumber,
      sourceLineId: v.sourceLineId || item.lineId,
    }));
  }

  return [
    {
      variantId: `var-${item.lineId}-1`,
      color: (item.color || '').trim() || 'Standard',
      size: (item.size || '').trim() || 'Standard',
      variety: (item.variety || '').trim() || undefined,
      sku: (item.productCode || '').trim(),
      quantity: Math.max(0, Number(item.quantity) || 0),
      showroomQty: Math.max(0, Number(item.showroomQty) || 0),
      warehouseQty: Math.max(0, Number(item.warehouseQty) || 0),
      unitPrice: Math.max(0, Number(item.unitPrice) || 0),
      discountPercent: Math.max(0, Number(item.discountPercent) || 0),
      allocatedExpensePerUnit: item.allocatedExpensePerUnit,
      landedCostPerUnit: item.landedCostPerUnit,
      retailPrice: Math.max(0, Number(item.retailPrice) || 0),
      wholesalePrice: Math.max(0, Number(item.wholesalePrice) || 0),
      batchNumber: (item.batchNumber || '').trim(),
      supplierName: invoice?.supplierName,
      invoiceNumber: invoice?.invoiceNumber,
      sourceLineId: item.lineId,
      images: item.images ? [...item.images] : undefined,
    },
  ];
}

export function findDuplicateVariantColorKeys(
  variants: Array<Pick<CombinedInvoiceVariant, 'color' | 'size'>>
): string[] {
  const counts = new Map<string, { label: string; count: number }>();
  variants.forEach((v) => {
    const colorClean = (v.color || '').trim();
    const sizeClean = (v.size || 'Standard').trim() || 'Standard';
    if (!colorClean) return;
    const key = `${sizeClean.toLowerCase()}::${colorClean.toLowerCase()}`;
    const existing = counts.get(key);
    counts.set(key, {
      label: `${colorClean} (${sizeClean})`,
      count: (existing?.count || 0) + 1,
    });
  });

  const duplicates: string[] = [];
  counts.forEach((val) => {
    if (val.count > 1) duplicates.push(val.label);
  });
  return duplicates;
}

export function findCombineProductSuggestions(
  items: PurchaseInvoiceLineItem[]
): CombineProductSuggestionGroup[] {
  const buckets = new Map<string, PurchaseInvoiceLineItem[]>();

  items.forEach((it) => {
    const cleanName = normalizeTokenText(it.productName);
    if (!cleanName) return;
    const cleanSize = normalizeTokenText(it.size || 'standard');
    const key = `${cleanName}||${cleanSize}`;
    const arr = buckets.get(key) || [];
    arr.push(it);
    buckets.set(key, arr);
  });

  const suggestions: CombineProductSuggestionGroup[] = [];

  buckets.forEach((groupItems, key) => {
    if (groupItems.length < 2) return;

    const allColors: string[] = [];
    const colorCounts = new Map<string, number>();
    const allPrices: number[] = [];

    groupItems.forEach((it) => {
      if (it.combinedVariants && it.combinedVariants.length > 0) {
        it.combinedVariants.forEach((v) => {
          const c = v.color.trim() || 'Standard';
          allColors.push(c);
          const ck = c.toLowerCase();
          colorCounts.set(ck, (colorCounts.get(ck) || 0) + 1);
          allPrices.push(Number(v.unitPrice) || 0);
        });
      } else {
        const c = it.color.trim() || 'Standard';
        allColors.push(c);
        const ck = c.toLowerCase();
        colorCounts.set(ck, (colorCounts.get(ck) || 0) + 1);
        allPrices.push(Number(it.unitPrice) || 0);
      }
    });

    const distinctColors = Array.from(
      new Set(allColors.map((c) => c.trim()).filter(Boolean))
    );
    const distinctPrices = Array.from(new Set(allPrices.map((p) => roundCurrency(p))));
    const hasDifferentPrices = distinctPrices.length >= 2;
    if (distinctColors.length < 2 && !hasDifferentPrices) return;

    const minUnitPrice = allPrices.length > 0 ? Math.min(...allPrices) : 0;
    const maxUnitPrice = allPrices.length > 0 ? Math.max(...allPrices) : 0;

    const duplicateColors = Array.from(colorCounts.entries())
      .filter(([, count]) => count > 1)
      .map(([ck]) => allColors.find((c) => c.toLowerCase() === ck) || ck);

    suggestions.push({
      groupId: key,
      suggestedParentName: groupItems[0].productName.trim(),
      size: (groupItems[0].size || 'Standard').trim(),
      items: groupItems,
      distinctColors,
      minUnitPrice,
      maxUnitPrice,
      hasDifferentPrices,
      hasDuplicateColors: duplicateColors.length > 0,
      duplicateColors,
    });
  });

  return suggestions;
}

export function mergeInvoiceLineItemsIntoParent(params: {
  invoice: PurchaseInvoice;
  selectedLineIds: string[];
  parentProductName?: string;
  variantColorOverrides?: Record<string, string>;
}): {
  updatedInvoice: PurchaseInvoice;
  mergedParentItem?: PurchaseInvoiceLineItem;
  error?: string;
} {
  const { invoice, selectedLineIds, parentProductName, variantColorOverrides } = params;
  const selectedSet = new Set(selectedLineIds);
  const selectedItems = invoice.items.filter((it) => selectedSet.has(it.lineId));

  if (selectedItems.length < 2) {
    return {
      updatedInvoice: invoice,
      error: 'Select at least 2 invoice items to combine into a parent product.',
    };
  }

  const now = new Date().toISOString();
  const nextVariants: CombinedInvoiceVariant[] = [];
  const nextMergedRefs: MergedInvoiceItemRef[] = [];
  const mergedImages: GalleryProductImage[] = [];
  const seenImgData = new Set<string>();

  const pushUniqueImg = (im: GalleryProductImage) => {
    if (!im?.dataUrl || seenImgData.has(im.dataUrl)) return;
    seenImgData.add(im.dataUrl);
    mergedImages.push(im);
  };

  selectedItems.forEach((item) => {
    // Preserve original line item reference & supplier/batch details without losing any data
    if (item.sourceMergedItems && item.sourceMergedItems.length > 0) {
      item.sourceMergedItems.forEach((ref) => nextMergedRefs.push({ ...ref }));
    } else {
      nextMergedRefs.push({
        sourceLineId: item.lineId,
        originalProductName: item.productName,
        originalProductCode: item.productCode,
        size: item.size || 'Standard',
        color: variantColorOverrides?.[item.lineId]?.trim() || item.color || 'Standard',
        variety: item.variety || undefined,
        quantity: item.quantity,
        showroomQty: item.showroomQty,
        warehouseQty: item.warehouseQty,
        unitPrice: item.unitPrice,
        discountPercent: item.discountPercent,
        gstPercent: item.gstPercent,
        retailPrice: item.retailPrice,
        wholesalePrice: item.wholesalePrice,
        batchNumber: item.batchNumber,
        supplierId: invoice.supplierId,
        supplierName: invoice.supplierName,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        matchedProductId: item.matchedProductId,
        images: item.images ? [...item.images] : undefined,
        mergedAt: now,
      });
    }

    const itemVariants = buildVariantsFromInvoiceLine(item, invoice);
    itemVariants.forEach((v, idx) => {
      const overrideColor =
        idx === 0 && !item.combinedVariants?.length
          ? variantColorOverrides?.[item.lineId]?.trim()
          : variantColorOverrides?.[v.variantId]?.trim();
      const color = (overrideColor || v.color || 'Standard').trim();
      (v.images || []).forEach(pushUniqueImg);
      nextVariants.push({
        ...v,
        variantId: v.variantId || `var-${item.lineId}-${idx + 1}`,
        color,
      });
    });

    (item.images || []).forEach(pushUniqueImg);
  });

  // Prevent duplicate color variants
  const duplicateColors = findDuplicateVariantColorKeys(nextVariants);
  if (duplicateColors.length > 0) {
    return {
      updatedInvoice: invoice,
      error: `Duplicate color variant detected: ${duplicateColors.join(
        ', '
      )}. Rename duplicate colors before combining.`,
    };
  }

  const primary = selectedItems[0];
  const existingMatched = selectedItems.find((i) => i.matchedProductId);
  const firstColorSku = nextVariants.find((v) => v.sku)?.sku || primary.productCode;
  const uniqueColors = Array.from(
    new Set(nextVariants.map((v) => v.color.trim()).filter(Boolean))
  );
  const uniqueSizes = Array.from(
    new Set(nextVariants.map((v) => v.size.trim()).filter(Boolean))
  );
  const uniqueBatches = Array.from(
    new Set(nextVariants.map((v) => v.batchNumber.trim()).filter(Boolean))
  );

  const normalizedImgs = mergedImages.map((im, idx) => ({
    ...im,
    isCover: mergedImages.some((x) => x.isCover) ? im.isCover : idx === 0,
  }));

  const mergedParent: PurchaseInvoiceLineItem = {
    ...primary,
    lineId: primary.lineId,
    include: selectedItems.some((i) => i.include),
    productName: (parentProductName || primary.productName).trim(),
    productCode: primary.productCode || firstColorSku,
    size: uniqueSizes.length === 1 ? uniqueSizes[0] : uniqueSizes.join(', '),
    color: uniqueColors.join(', '),
    batchNumber: uniqueBatches.join(', ') || primary.batchNumber,
    matchStatus: existingMatched ? existingMatched.matchStatus : primary.matchStatus,
    matchedProductId: existingMatched?.matchedProductId || primary.matchedProductId,
    matchReason: `Combined parent product (${nextVariants.length} color variants: ${uniqueColors.join(
      ', '
    )})`,
    images: normalizedImgs,
    combinedVariants: nextVariants,
    sourceMergedItems: nextMergedRefs,
    confidenceNote: `Combined ${selectedItems.length} invoice items preserving original SKUs, batches, and supplier references.`,
  };

  let inserted = false;
  const nextItems: PurchaseInvoiceLineItem[] = [];
  invoice.items.forEach((it) => {
    if (selectedSet.has(it.lineId)) {
      if (!inserted) {
        nextItems.push(mergedParent);
        inserted = true;
      }
    } else {
      nextItems.push(it);
    }
  });

  const updatedInvoice = recalculateInvoiceTotals({
    ...invoice,
    items: nextItems,
  });
  const recalculatedParent = updatedInvoice.items.find(
    (it) => it.lineId === mergedParent.lineId
  );

  return {
    updatedInvoice,
    mergedParentItem: recalculatedParent || mergedParent,
  };
}

/**
 * Syncs a saved combined or variant-edited invoice item into the Product Gallery
 * and Purchase Batches so that the combined product always appears as ONE single
 * parent item in the Product Gallery with separate selectable color & size variants,
 * while preserving all original batch history, supplier details, and stock totals.
 */
export function syncCombinedItemToGalleryAndBatches(params: {
  invoice: PurchaseInvoice;
  savedItem: PurchaseInvoiceLineItem;
  mergedProductIdsToConsolidate?: string[];
}): {
  syncedInvoice: PurchaseInvoice;
  parentProductId: string;
} {
  const { invoice, savedItem, mergedProductIdsToConsolidate = [] } = params;
  const now = new Date().toISOString();
  const categories = loadGalleryCategories();
  const existingProducts = loadGalleryProducts();
  const existingBatches = loadPurchaseBatches();
  const existingPriceHistory = loadSellingPriceHistory();

  const variants = buildVariantsFromInvoiceLine(savedItem, invoice);
  const allImages: GalleryProductImage[] = [];
  const seenImg = new Set<string>();
  const addImg = (im: GalleryProductImage) => {
    if (!im?.dataUrl || seenImg.has(im.dataUrl)) return;
    seenImg.add(im.dataUrl);
    allImages.push(im);
  };
  (savedItem.images || []).forEach(addImg);
  variants.forEach((v) => (v.images || []).forEach(addImg));

  const primaryMatchedId =
    savedItem.matchedProductId ||
    savedItem.sourceMergedItems?.find((r) => r.matchedProductId)?.matchedProductId;
  const existingTarget = primaryMatchedId
    ? existingProducts.find((p) => p.id === primaryMatchedId)
    : undefined;

  const uniqueColors = Array.from(
    new Set(variants.map((v) => v.color.trim()).filter(Boolean))
  );
  const uniqueSizes = Array.from(
    new Set(variants.map((v) => v.size.trim()).filter(Boolean))
  );

  const mappedVariants: ProductVariantRate[] = variants.map((v, idx) => {
    const netUnit = roundCurrency(v.unitPrice * (1 - (v.discountPercent || 0) / 100));
    return {
      id: v.variantId || `var-${Date.now()}-${idx + 1}`,
      size: (v.size || savedItem.size || 'Standard').trim(),
      color: (v.color || 'Standard').trim(),
      variety: v.variety?.trim() || savedItem.variety.trim() || undefined,
      sku: v.sku.trim() || undefined,
      supplierRate: netUnit,
      purchaseRate: v.landedCostPerUnit ?? netUnit,
      retailRate: v.retailPrice,
      wholesaleRate: v.wholesalePrice,
      showroomStock: v.showroomQty,
      warehouseStock: v.warehouseQty,
      gstPercent: savedItem.gstPercent,
      taxInclusive: savedItem.sellingTaxInclusive,
      images: v.images && v.images.length > 0 ? v.images : undefined,
      sourceLineIds: v.sourceLineId ? [v.sourceLineId] : [savedItem.lineId],
    };
  });

  const totalSr = variants.reduce((s, v) => s + (v.showroomQty || 0), 0);
  const totalWh = variants.reduce((s, v) => s + (v.warehouseQty || 0), 0);
  const avgNetRate =
    savedItem.quantity > 0
      ? roundCurrency(savedItem.taxableLineTotal / savedItem.quantity)
      : savedItem.unitPrice;
  const firstRetail =
    variants.find((v) => v.retailPrice > 0)?.retailPrice ?? savedItem.retailPrice;
  const firstWholesale =
    variants.find((v) => v.wholesalePrice > 0)?.wholesalePrice ??
    savedItem.wholesalePrice;

  let parentProductId = existingTarget?.id || '';
  let nextProducts = [...existingProducts];

  // Collect images from any consolidated products before removing duplicate separate cards
  const consolidateSet = new Set(
    mergedProductIdsToConsolidate.filter((id) => id && id !== existingTarget?.id)
  );
  if (consolidateSet.size > 0) {
    existingProducts
      .filter((p) => consolidateSet.has(p.id))
      .forEach((p) => (p.images || []).forEach(addImg));
  }

  const finalImages: GalleryProductImage[] = [
    ...(existingTarget?.images || []),
    ...allImages.filter(
      (im) => !(existingTarget?.images || []).some((ex) => ex.dataUrl === im.dataUrl)
    ),
  ].map((im, idx, arr) => ({
    ...im,
    isCover: arr.some((x) => x.isCover) ? im.isCover : idx === 0,
  }));

  const ownedLineIds = new Set<string>([
    savedItem.lineId,
    ...(savedItem.sourceMergedItems || []).map((r) => r.sourceLineId),
  ]);

  if (existingTarget) {
    parentProductId = existingTarget.id;

    // Keep unrelated variants from other invoices while replacing/updating variants owned by this item so color renames & removals stay clean
    const preservedExternalVariants = (existingTarget.variants || []).filter((ev) => {
      const evIds = ev.sourceLineIds || [];
      if (evIds.length === 0) return false;
      const onlyOwnedByThisLine = evIds.every((id) => ownedLineIds.has(id));
      return !onlyOwnedByThisLine;
    });

    const mergedProductVariants = [...preservedExternalVariants];
    mappedVariants.forEach((mv) => {
      const idx = mergedProductVariants.findIndex(
        (ev) =>
          ev.size.toLowerCase() === mv.size.toLowerCase() &&
          ev.color.toLowerCase() === mv.color.toLowerCase()
      );
      if (idx >= 0) {
        mergedProductVariants[idx] = {
          ...mergedProductVariants[idx],
          ...mv,
          sourceLineIds: Array.from(
            new Set([
              ...(mergedProductVariants[idx].sourceLineIds || []),
              ...(mv.sourceLineIds || []),
            ])
          ),
        };
      } else {
        mergedProductVariants.push(mv);
      }
    });

    const nextAvailableColors = Array.from(
      new Set(
        mergedProductVariants
          .map((v) => v.color.trim())
          .filter(Boolean)
      )
    );

    const existingSupMappings = [...(existingTarget.supplierMappings || [])];
    const supNamesToEnsure = Array.from(
      new Set([
        invoice.supplierName,
        ...(savedItem.sourceMergedItems || []).map((r) => r.supplierName),
      ].filter(Boolean))
    );
    supNamesToEnsure.forEach((supName, sIdx) => {
      if (!existingSupMappings.some((m) => m.supplierName.toLowerCase() === supName.toLowerCase())) {
        existingSupMappings.push({
          id: `supmap-${parentProductId}-${Date.now()}-${sIdx}`,
          supplierName: supName,
          supplierCode: savedItem.productCode || undefined,
          supplierRate: avgNetRate,
          currency: 'INR',
          lastUpdatedAt: now,
          notes: `Invoice ${invoice.invoiceNumber}`,
        });
      }
    });

    const updatedParent: GalleryProduct = {
      ...existingTarget,
      name: savedItem.productName.trim() || existingTarget.name,
      sku: savedItem.productCode.trim() || existingTarget.sku,
      categoryId: savedItem.categoryId || existingTarget.categoryId,
      subcategoryId: savedItem.subcategoryId || existingTarget.subcategoryId,
      variety: savedItem.variety.trim() || existingTarget.variety,
      size: uniqueSizes[0] || savedItem.size || existingTarget.size,
      availableColors:
        nextAvailableColors.length > 0 ? nextAvailableColors : uniqueColors,
      retailRate: firstRetail > 0 ? firstRetail : existingTarget.retailRate,
      price: firstRetail > 0 ? firstRetail : existingTarget.price,
      wholesaleRate: firstWholesale > 0 ? firstWholesale : existingTarget.wholesaleRate,
      supplierRate: avgNetRate,
      purchaseRate: savedItem.landedCostPerUnit,
      gstPercent: savedItem.gstPercent,
      taxInclusive: savedItem.sellingTaxInclusive,
      variants: mergedProductVariants,
      supplierMappings: existingSupMappings,
      images: finalImages,
      showroomStock:
        mergedProductVariants.reduce((s, v) => s + (v.showroomStock ?? 0), 0) ||
        totalSr,
      warehouseStock:
        mergedProductVariants.reduce((s, v) => s + (v.warehouseStock ?? 0), 0) ||
        totalWh,
      availability: totalSr + totalWh > 0 ? 'In Stock' : existingTarget.availability,
      approvalStatus: finalImages.length > 0 ? 'Published' : 'Approved',
      isHidden: false,
      updatedAt: now,
    };

    nextProducts = nextProducts
      .filter((p) => !consolidateSet.has(p.id))
      .map((p) => (p.id === parentProductId ? updatedParent : p));
  } else {
    const maxGpNum = existingProducts.reduce((max, p) => {
      const m = p.id.match(/GP-(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0);
    parentProductId = `GP-${String(maxGpNum + 1).padStart(3, '0')}`;
    const catObj =
      categories.find((c) => c.id === savedItem.categoryId) || categories[0];

    const extraSupNames = Array.from(
      new Set(
        [
          invoice.supplierName,
          ...(savedItem.sourceMergedItems || []).map((r) => r.supplierName),
        ].filter(Boolean)
      )
    );

    const createdParent: GalleryProduct = {
      id: parentProductId,
      name: savedItem.productName.trim() || 'Combined Product',
      sku: savedItem.productCode.trim() || `GN-${String(maxGpNum + 1).padStart(3, '0')}`,
      categoryId: savedItem.categoryId || catObj?.id || '',
      subcategoryId:
        savedItem.subcategoryId || catObj?.subcategories[0]?.id || '',
      variety: savedItem.variety.trim(),
      size: uniqueSizes[0] || savedItem.size.trim() || 'Standard',
      availableColors: uniqueColors,
      description: `Combined product from purchase invoice ${invoice.invoiceNumber}.`,
      price: firstRetail > 0 ? firstRetail : undefined,
      supplierRate: avgNetRate,
      purchaseRate: savedItem.landedCostPerUnit,
      retailRate: firstRetail > 0 ? firstRetail : undefined,
      wholesaleRate: firstWholesale > 0 ? firstWholesale : undefined,
      gstPercent: savedItem.gstPercent,
      taxInclusive: savedItem.sellingTaxInclusive,
      variants: mappedVariants,
      supplierMappings: extraSupNames.map((supName, sIdx) => ({
        id: `supmap-${parentProductId}-${sIdx + 1}`,
        supplierName: supName,
        supplierCode: savedItem.productCode || undefined,
        supplierRate: avgNetRate,
        currency: 'INR',
        lastUpdatedAt: now,
        notes: `Invoice ${invoice.invoiceNumber}`,
      })),
      approvalStatus: finalImages.length > 0 ? 'Published' : 'Approved',
      isHidden: false,
      availability: totalSr + totalWh > 0 ? 'In Stock' : 'Out of Stock',
      tags: [savedItem.variety, ...uniqueSizes, ...uniqueColors]
        .map((t) => t.toLowerCase().trim())
        .filter(Boolean),
      images: finalImages,
      manualBrochureIds: [...(invoice.linkedBrochureIds || [])],
      showroomStock: totalSr,
      warehouseStock: totalWh,
      minStockThreshold: 4,
      unit: savedItem.unit || 'pcs',
      hsnCode: savedItem.hsnCode,
      lastPurchaseRate: avgNetRate,
      lastLandedCost: savedItem.landedCostPerUnit,
      lastSupplierName: invoice.supplierName,
      lastPurchaseDate: invoice.invoiceDate,
      createdAt: now,
      updatedAt: now,
    };

    nextProducts = [
      createdParent,
      ...nextProducts.filter((p) => !consolidateSet.has(p.id)),
    ];
  }

  saveGalleryProducts(nextProducts);

  // Remap any existing batches/price-history entries pointing to consolidated child product IDs
  // so zero batch history or supplier details are lost!
  let nextBatches = existingBatches.map((b) =>
    consolidateSet.has(b.productId)
      ? {
          ...b,
          productId: parentProductId,
          productName: savedItem.productName.trim() || b.productName,
        }
      : b
  );

  // Ensure each variant in the combined product preserves/updates its batch record for this invoice
  const matchedBatchIds = new Set<string>();
  variants.forEach((v, idx) => {
    const targetSize = (v.size || savedItem.size || 'Standard').trim().toLowerCase();
    const targetColor = v.color.trim().toLowerCase();
    const existingBatch =
      nextBatches.find(
        (b) =>
          !matchedBatchIds.has(b.id) &&
          b.invoiceId === invoice.id &&
          b.productId === parentProductId &&
          b.color.toLowerCase() === targetColor &&
          b.size.toLowerCase() === targetSize
      ) ||
      (v.sourceLineId
        ? nextBatches.find(
            (b) =>
              !matchedBatchIds.has(b.id) &&
              b.invoiceId === invoice.id &&
              b.productId === parentProductId &&
              Boolean(b.notes?.includes(v.sourceLineId!))
          )
        : undefined);

    const vNet = roundCurrency(v.unitPrice * (1 - (v.discountPercent || 0) / 100));
    const vQty = Math.max(0, v.quantity);
    const vAllocExpUnit = v.allocatedExpensePerUnit ?? 0;
    const vLanded = v.landedCostPerUnit ?? roundCurrency(vNet + vAllocExpUnit);

    if (existingBatch) {
      matchedBatchIds.add(existingBatch.id);
      nextBatches = nextBatches.map((b) =>
        b.id === existingBatch.id
          ? {
              ...b,
              productName: savedItem.productName.trim() || b.productName,
              productCode: v.sku || b.productCode,
              size: v.size || savedItem.size || b.size,
              color: v.color || b.color,
              quantity: vQty,
              showroomAllocated: v.showroomQty,
              warehouseAllocated: v.warehouseQty,
              grossUnitRate: v.unitPrice,
              discountPercent: v.discountPercent || 0,
              discountAmount: roundCurrency((vQty * v.unitPrice * (v.discountPercent || 0)) / 100),
              netUnitPurchaseRate: vNet,
              allocatedAdditionalExpensePerUnit: vAllocExpUnit,
              allocatedAdditionalExpenseTotal: roundCurrency(vAllocExpUnit * vQty),
              landedCostPerUnit: vLanded,
              retailPriceAtPurchase: v.retailPrice,
              wholesalePriceAtPurchase: v.wholesalePrice,
              batchNumber: v.batchNumber || b.batchNumber,
            }
          : b
      );
    } else if (invoice.status === 'Confirmed') {
      const newBatchId = `PB-COMB-${Date.now()}-${idx}`;
      matchedBatchIds.add(newBatchId);
      nextBatches = [
        {
          id: newBatchId,
          invoiceId: invoice.id,
          invoiceNumber: v.invoiceNumber || invoice.invoiceNumber,
          purchaseDate: invoice.invoiceDate,
          supplierId: invoice.supplierId,
          supplierName: v.supplierName || invoice.supplierName,
          supplierGstin: invoice.supplierGstin,
          productId: parentProductId,
          productName: savedItem.productName.trim() || 'Combined Product',
          productCode: v.sku || savedItem.productCode,
          size: v.size || savedItem.size || 'Standard',
          color: v.color || 'Standard',
          variety: v.variety || savedItem.variety,
          batchNumber:
            v.batchNumber ||
            savedItem.batchNumber ||
            `B-${invoice.invoiceDate.replace(/-/g, '').slice(2)}-${idx + 1}`,
          quantity: vQty,
          showroomAllocated: v.showroomQty,
          warehouseAllocated: v.warehouseQty,
          grossUnitRate: v.unitPrice,
          discountPercent: v.discountPercent || 0,
          discountAmount: roundCurrency((vQty * v.unitPrice * (v.discountPercent || 0)) / 100),
          netUnitPurchaseRate: vNet,
          gstPercent: savedItem.gstPercent,
          gstAmountPerUnit: roundCurrency((vNet * savedItem.gstPercent) / 100),
          gstTotalAmount: roundCurrency(((vNet * savedItem.gstPercent) / 100) * vQty),
          isGstRecoverable: savedItem.isGstRecoverable,
          allocatedAdditionalExpensePerUnit: vAllocExpUnit,
          allocatedAdditionalExpensePercent:
            vNet > 0 ? roundCurrency((vAllocExpUnit / vNet) * 100) : 0,
          allocatedAdditionalExpenseTotal: roundCurrency(vAllocExpUnit * vQty),
          landedCostPerUnit: vLanded,
          retailPriceAtPurchase: v.retailPrice,
          wholesalePriceAtPurchase: v.wholesalePrice,
          notes: v.sourceLineId
            ? `Combined variant (ref line: ${v.sourceLineId})`
            : undefined,
          createdAt: now,
        },
        ...nextBatches,
      ];
    }
  });
  savePurchaseBatches(nextBatches);

  if (consolidateSet.size > 0) {
    const remappedHistory = existingPriceHistory.map((h) =>
      consolidateSet.has(h.productId) ? { ...h, productId: parentProductId } : h
    );
    saveSellingPriceHistory(remappedHistory);
  }

  const syncedInvoice = recalculateInvoiceTotals({
    ...invoice,
    items: invoice.items.map((it) =>
      it.lineId === savedItem.lineId
        ? {
            ...savedItem,
            matchedProductId: parentProductId,
            matchStatus: 'matched',
          }
        : it
    ),
  });

  const existingInvoices = loadPurchaseInvoices();
  const nextInvoices = existingInvoices.map((inv) =>
    inv.id === syncedInvoice.id ? syncedInvoice : inv
  );
  savePurchaseInvoices(nextInvoices);
  emitProductOperationsUpdate();

  return {
    syncedInvoice,
    parentProductId,
  };
}

export interface RawExtractedDynamicFieldInput {
  label?: string;
  value?: string;
}

export interface RawExtractedChargeInput {
  category?: string;
  amount?: number;
}

export interface RawExtractedInvoiceItemInput {
  productName?: string;
  productCode?: string;
  size?: string;
  color?: string;
  variety?: string;
  unit?: string;
  hsnCode?: string;
  description?: string;
  quantity?: number;
  unitPrice?: number;
  rateIsTaxInclusive?: boolean;
  printedTaxableAmount?: number;
  printedLineTotal?: number;
  discountPercent?: number;
  gstPercent?: number;
  dynamicFields?: RawExtractedDynamicFieldInput[];
  suggestedMainCategory?: string;
  suggestedSubcategory?: string;
  uncertainFields?: string[];
  confidenceNote?: string;
}

export interface RawExtractedInvoiceInput {
  supplierName?: string;
  supplierGstin?: string;
  supplierCity?: string;
  supplierPhone?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  transportExpense?: number;
  loadingOtherExpense?: number;
  expensePercent?: number;
  notes?: string;
  otherCharges?: RawExtractedChargeInput[];
  dynamicFields?: RawExtractedDynamicFieldInput[];
  items?: RawExtractedInvoiceItemInput[];
}

export function normalizeDynamicFieldsList(
  rawFields?: RawExtractedDynamicFieldInput[],
  idPrefix = 'df'
): InvoiceDynamicField[] {
  if (!Array.isArray(rawFields)) return [];
  const seen = new Set<string>();
  const result: InvoiceDynamicField[] = [];
  rawFields.forEach((f, idx) => {
    const label = (f?.label || '').trim();
    const value = (f?.value || '').trim();
    if (!label || !value) return;
    const key = label.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push({
      id: `${idPrefix}-${Date.now()}-${idx}`,
      label,
      value,
    });
  });
  return result;
}

export function buildNormalizedExtractedInvoiceData(params: {
  extracted: RawExtractedInvoiceInput;
  products: GalleryProduct[];
  categories: GalleryCategory[];
  invDate: string;
}): {
  lines: PurchaseInvoiceLineItem[];
  otherExpensesByCategory: InvoiceCategoryExpense[];
  dynamicFields: InvoiceDynamicField[];
} {
  const { extracted, products, categories, invDate } = params;
  const rawItems = Array.isArray(extracted.items) ? extracted.items : [];

  const lines: PurchaseInvoiceLineItem[] = rawItems.map((raw, idx) => {
    const name = (raw.productName || '').trim() || `Extracted Item ${idx + 1}`;
    const code = (raw.productCode || '').trim();
    const size = (raw.size || '').trim();
    const variety = (raw.variety || '').trim();

    const matchRes = matchInvoiceItemToProducts(
      { productName: name, productCode: code, size, variety },
      products
    );
    const matchedProd = matchRes.matchedProductId
      ? products.find((p) => p.id === matchRes.matchedProductId)
      : undefined;

    const catMatch = findCategoryMatchForExtracted(
      raw.suggestedMainCategory || '',
      raw.suggestedSubcategory || '',
      categories
    );

    const qty = Math.max(0, Number(raw.quantity) || 0);
    const gstPct = Math.max(0, Math.min(28, Number(raw.gstPercent) || 0));
    const discPct = Math.max(0, Math.min(100, Number(raw.discountPercent) || 0));

    let unitPrice = Math.max(0, Number(raw.unitPrice) || 0);
    const printedTaxable = Math.max(0, Number(raw.printedTaxableAmount) || 0);
    const printedTotal = Math.max(0, Number(raw.printedLineTotal) || 0);

    // If unit rate was printed inclusive of GST, normalize cleanly to pre-tax purchase rate
    if (raw.rateIsTaxInclusive && unitPrice > 0 && gstPct > 0) {
      unitPrice = roundCurrency(unitPrice / (1 + gstPct / 100));
    }

    // Cross-check / back-calculate when rate is missing or printedTaxable clearly conflicts with incl-tax rate
    if (unitPrice === 0 && qty > 0) {
      if (printedTaxable > 0) {
        const denom = qty * Math.max(0.01, 1 - discPct / 100);
        unitPrice = roundCurrency(printedTaxable / denom);
      } else if (printedTotal > 0) {
        const preTaxLine = gstPct > 0 ? printedTotal / (1 + gstPct / 100) : printedTotal;
        const denom = qty * Math.max(0.01, 1 - discPct / 100);
        unitPrice = roundCurrency(preTaxLine / denom);
      }
    } else if (
      !raw.rateIsTaxInclusive &&
      unitPrice > 0 &&
      qty > 0 &&
      gstPct > 0 &&
      printedTaxable > 0
    ) {
      const calcTaxable = roundCurrency(qty * unitPrice * (1 - discPct / 100));
      const calcIfIncl = roundCurrency(calcTaxable / (1 + gstPct / 100));
      if (
        Math.abs(calcIfIncl - printedTaxable) <= Math.max(1.5, printedTaxable * 0.015) &&
        Math.abs(calcTaxable - printedTaxable) > Math.max(2, printedTaxable * 0.03)
      ) {
        unitPrice = roundCurrency(unitPrice / (1 + gstPct / 100));
      }
    }

    const defaultShowroom = Math.ceil(qty * 0.35);
    const defaultWarehouse = Math.max(0, qty - defaultShowroom);

    const suggestedRetail =
      matchedProd?.retailRate ??
      matchedProd?.price ??
      (unitPrice > 0 ? Math.round(unitPrice * 1.45) : 0);
    const suggestedWholesale =
      matchedProd?.wholesaleRate ??
      (unitPrice > 0 ? Math.round(unitPrice * 1.22) : 0);

    const dynamicFields = normalizeDynamicFieldsList(
      raw.dynamicFields,
      `df-${idx}`
    );

    const extractedDesc = (raw.description || '').trim();
    const resolvedDesc = extractedDesc || matchedProd?.description?.trim() || undefined;

    return {
      lineId: `line-${Date.now()}-${idx}`,
      include: true,
      productName: name,
      productCode: code || matchedProd?.sku || '',
      size: size || matchedProd?.size || '',
      color: (raw.color || '').trim() || matchedProd?.availableColors[0] || '',
      variety: variety || matchedProd?.variety || '',
      categoryId: matchedProd?.categoryId || catMatch.categoryId,
      subcategoryId: matchedProd?.subcategoryId || catMatch.subcategoryId,
      unit: (raw.unit || '').trim() || matchedProd?.unit || 'pcs',
      hsnCode: (raw.hsnCode || '').trim() || matchedProd?.hsnCode || '',
      description: resolvedDesc,
      dynamicFields,
      quantity: qty,
      unitPrice,
      discountPercent: discPct,
      gstPercent: gstPct,
      isGstRecoverable: true,
      taxableLineTotal: 0,
      gstLineAmount: 0,
      lineTotal: 0,
      allocatedExpensePerUnit: 0,
      landedCostPerUnit: unitPrice,
      retailPrice: suggestedRetail,
      wholesalePrice: suggestedWholesale,
      sellingTaxInclusive: matchedProd?.taxInclusive ?? true,
      showroomQty: defaultShowroom,
      warehouseQty: defaultWarehouse,
      batchNumber: `B-${invDate.replace(/-/g, '').slice(2)}-${idx + 1}`,
      matchStatus: matchRes.matchStatus,
      matchedProductId: matchRes.matchedProductId,
      matchReason: matchRes.matchReason,
      matchConfidence: matchRes.matchConfidence,
      candidateMatches: matchRes.candidateMatches,
      uncertainFields: Array.isArray(raw.uncertainFields)
        ? raw.uncertainFields.map(String)
        : [],
      confidenceNote: raw.confidenceNote,
    };
  });

  const otherExpensesByCategory: InvoiceCategoryExpense[] = [];
  if (Array.isArray(extracted.otherCharges)) {
    extracted.otherCharges.forEach((ch, idx) => {
      const cat = (ch?.category || '').trim();
      const amt = Math.max(0, Number(ch?.amount) || 0);
      if (!cat || amt <= 0) return;
      const existing = otherExpensesByCategory.find(
        (e) => e.category.toLowerCase() === cat.toLowerCase()
      );
      if (existing) {
        existing.amount = roundCurrency(existing.amount + amt);
      } else {
        otherExpensesByCategory.push({
          id: `oexp-${Date.now()}-${idx + 1}`,
          category: cat,
          amount: roundCurrency(amt),
        });
      }
    });
  }

  const dynamicFields = normalizeDynamicFieldsList(
    extracted.dynamicFields,
    'invdf'
  );

  return {
    lines,
    otherExpensesByCategory,
    dynamicFields,
  };
}

export function syncLineItemWithMasterProduct(
  item: PurchaseInvoiceLineItem,
  product: GalleryProduct
): Partial<PurchaseInvoiceLineItem> {
  const existingFields = item.dynamicFields ? [...item.dynamicFields] : [];
  const ensureField = (label: string, value?: string) => {
    const val = (value || '').trim();
    if (!val) return;
    if (!existingFields.some((f) => f.label.toLowerCase() === label.toLowerCase())) {
      existingFields.push({
        id: `df-sync-${Date.now()}-${existingFields.length + 1}`,
        label,
        value: val,
      });
    }
  };
  if (product.tags && product.tags.length > 0) {
    ensureField('Tags', product.tags.join(', '));
  }
  if (product.availability) {
    ensureField('Availability', product.availability);
  }

  return {
    matchStatus: 'matched',
    matchedProductId: product.id,
    productCode: item.productCode.trim() || product.sku,
    hsnCode: (item.hsnCode || '').trim() || product.hsnCode || '',
    size: item.size.trim() || product.size || '',
    color: item.color.trim() || product.availableColors[0] || '',
    variety: item.variety.trim() || product.variety || '',
    unit: item.unit.trim() || product.unit || 'pcs',
    categoryId: product.categoryId || item.categoryId,
    subcategoryId: product.subcategoryId || item.subcategoryId,
    description: (item.description || '').trim() || product.description || '',
    retailPrice:
      item.retailPrice > 0
        ? item.retailPrice
        : product.retailRate ?? product.price ?? 0,
    wholesalePrice:
      item.wholesalePrice > 0
        ? item.wholesalePrice
        : product.wholesaleRate ?? 0,
    sellingTaxInclusive: product.taxInclusive ?? item.sellingTaxInclusive,
    gstPercent:
      item.gstPercent > 0 ? item.gstPercent : product.gstPercent ?? item.gstPercent,
    dynamicFields: existingFields,
    matchReason: `Synced with ${product.name} (${product.sku})`,
  };
}
