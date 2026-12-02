import { GalleryProductImage } from './gallery';

export type PurchaseInvoiceStatus = 'Draft Review' | 'Confirmed';

export type InvoicePaymentStatus = 'Paid' | 'Pending' | 'Overdue';

export type ExpenseAllocationMethod = 'by_value' | 'by_quantity';

export type InvoiceMatchStatus = 'matched' | 'uncertain' | 'new';

export interface CandidateProductMatch {
  productId: string;
  productName: string;
  sku: string;
  size?: string;
  variety?: string;
  score: number;
  reason: string;
}

export interface CombinedInvoiceVariant {
  variantId: string;
  color: string;
  size: string;
  variety?: string;
  sku: string;
  quantity: number;
  showroomQty: number;
  warehouseQty: number;
  unitPrice: number;
  discountPercent: number;
  allocatedExpensePerUnit?: number;
  landedCostPerUnit?: number;
  retailPrice: number;
  wholesalePrice: number;
  batchNumber: string;
  supplierName?: string;
  invoiceNumber?: string;
  sourceLineId?: string;
  images?: GalleryProductImage[];
}

export interface MergedInvoiceItemRef {
  sourceLineId: string;
  originalProductName: string;
  originalProductCode: string;
  size: string;
  color: string;
  variety?: string;
  quantity: number;
  showroomQty: number;
  warehouseQty: number;
  unitPrice: number;
  discountPercent: number;
  gstPercent: number;
  retailPrice: number;
  wholesalePrice: number;
  batchNumber: string;
  supplierId?: string;
  supplierName: string;
  invoiceId?: string;
  invoiceNumber?: string;
  matchedProductId?: string;
  images?: GalleryProductImage[];
  mergedAt: string;
}

export interface InvoiceDynamicField {
  id: string;
  label: string;
  value: string;
}

export interface PurchaseInvoiceLineItem {
  lineId: string;
  include: boolean;
  productName: string;
  productCode: string;
  size: string;
  color: string;
  variety: string;
  categoryId: string;
  subcategoryId: string;
  unit: string;
  hsnCode?: string;
  description?: string;
  dynamicFields?: InvoiceDynamicField[];
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  gstPercent: number;
  isGstRecoverable: boolean;
  taxableLineTotal: number;
  gstLineAmount: number;
  lineTotal: number;
  allocatedExpensePerUnit: number;
  allocatedExpensePercent?: number;
  landedCostPerUnit: number;
  retailPrice: number;
  wholesalePrice: number;
  sellingTaxInclusive: boolean;
  showroomQty: number;
  warehouseQty: number;
  batchNumber: string;
  matchStatus: InvoiceMatchStatus;
  matchedProductId?: string;
  matchReason?: string;
  matchConfidence?: number;
  candidateMatches?: CandidateProductMatch[];
  uncertainFields: string[];
  confidenceNote?: string;
  images?: GalleryProductImage[];
  combinedVariants?: CombinedInvoiceVariant[];
  sourceMergedItems?: MergedInvoiceItemRef[];
}

export interface InvoiceCategoryExpense {
  id: string;
  category: string;
  amount: number;
}

export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  supplierId?: string;
  supplierName: string;
  supplierGstin?: string;
  supplierCity?: string;
  supplierPhone?: string;
  sourceFileName?: string;
  sourceFileType: 'pdf' | 'image' | 'excel' | 'manual';
  sourcePreviewDataUrl?: string;
  status: PurchaseInvoiceStatus;
  paymentStatus?: InvoicePaymentStatus;
  paymentUpdatedAt?: string;
  transportExpense: number;
  loadingOtherExpense: number;
  otherExpensesByCategory?: InvoiceCategoryExpense[];
  dynamicFields?: InvoiceDynamicField[];
  expensePercent?: number;
  expenseInputMode?: 'amount' | 'percent';
  expenseAllocationMethod: ExpenseAllocationMethod;
  isGstRecoverableDefault: boolean;
  subtotalTaxable: number;
  totalDiscount: number;
  totalGst: number;
  totalAdditionalExpenses: number;
  grandInvoiceTotal: number;
  totalLandedInventoryCost: number;
  items: PurchaseInvoiceLineItem[];
  companyCatalogImages?: GalleryProductImage[];
  linkedBrochureIds?: string[];
  notes?: string;
  createdAt: string;
  confirmedAt?: string;
}

export interface PurchaseBatchRecord {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  purchaseDate: string;
  supplierId?: string;
  supplierName: string;
  supplierGstin?: string;
  productId: string;
  productName: string;
  productCode: string;
  size: string;
  color: string;
  variety: string;
  batchNumber: string;
  quantity: number;
  showroomAllocated: number;
  warehouseAllocated: number;
  grossUnitRate: number;
  discountPercent: number;
  discountAmount: number;
  netUnitPurchaseRate: number;
  gstPercent: number;
  gstAmountPerUnit: number;
  gstTotalAmount: number;
  isGstRecoverable: boolean;
  allocatedAdditionalExpensePerUnit: number;
  allocatedAdditionalExpensePercent?: number;
  allocatedAdditionalExpenseTotal: number;
  landedCostPerUnit: number;
  retailPriceAtPurchase: number;
  wholesalePriceAtPurchase: number;
  notes?: string;
  createdAt: string;
}

export interface SellingPriceHistoryEntry {
  id: string;
  productId: string;
  variantLabel?: string;
  effectiveDate: string;
  retailPrice: number;
  wholesalePrice: number;
  taxInclusive: boolean;
  gstPercent: number;
  source: 'invoice_confirmation' | 'manual_edit' | 'bulk_pricing';
  invoiceNumber?: string;
  notes?: string;
  updatedAt: string;
}

export interface ProductStockAllocation {
  productId: string;
  showroomStock: number;
  warehouseStock: number;
  minThreshold: number;
  unit: string;
  hsnCode?: string;
  updatedAt: string;
}

export interface PhotoMatchCandidate {
  productId: string;
  productName: string;
  sku: string;
  size: string;
  variety: string;
  imageCount: number;
  score: number;
  reason: string;
}
