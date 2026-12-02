import * as XLSX from 'xlsx';
import { GalleryProduct } from '../types/gallery';

export interface StockAlertConfig {
  enabled: boolean;
  defaultMinThreshold: number;
}

export interface ProductStockAlertEvaluation {
  productId: string;
  totalStock: number;
  showroomStock: number;
  warehouseStock: number;
  threshold: number;
  isUsingCustomThreshold: boolean;
  isOutOfStock: boolean;
  isLowStock: boolean;
  deficit: number;
  suggestedReorderQty: number;
  fillRatioPct: number;
  severity: 'critical' | 'warning' | 'ok';
}

export interface PurchaseRequestItem {
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  currentStock: number;
  minThreshold: number;
  requestedQty: number;
  estimatedUnitCost: number;
  supplierName: string;
  lineTotal: number;
}

export type PurchaseRequestStatus = 'Draft' | 'Sent to Supplier' | 'Ordered';

export interface PurchaseRequestRecord {
  id: string;
  requestNumber: string;
  createdAt: string;
  requiredByDate: string;
  supplierName: string;
  status: PurchaseRequestStatus;
  notes?: string;
  items: PurchaseRequestItem[];
  estimatedTotal: number;
}

export const STOCK_ALERT_CONFIG_STORAGE_KEY = 'gn_stock_alert_config_v1';
export const PURCHASE_REQUESTS_STORAGE_KEY = 'gn_purchase_requests_v1';

export function loadStockAlertConfig(): StockAlertConfig {
  try {
    const raw = localStorage.getItem(STOCK_ALERT_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          enabled: parsed.enabled !== false,
          defaultMinThreshold:
            typeof parsed.defaultMinThreshold === 'number' &&
            parsed.defaultMinThreshold >= 0
              ? parsed.defaultMinThreshold
              : 4,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { enabled: true, defaultMinThreshold: 4 };
}

export function saveStockAlertConfig(cfg: StockAlertConfig): void {
  try {
    localStorage.setItem(STOCK_ALERT_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export function evaluateProductStockAlert(
  prod: GalleryProduct,
  config: StockAlertConfig
): ProductStockAlertEvaluation {
  const showroomStock = Number(prod.showroomStock ?? 0);
  const warehouseStock = Number(prod.warehouseStock ?? 0);
  const totalStock = showroomStock + warehouseStock;
  const isUsingCustomThreshold =
    typeof prod.minStockThreshold === 'number' && prod.minStockThreshold >= 0;
  const threshold = isUsingCustomThreshold
    ? Number(prod.minStockThreshold)
    : config.defaultMinThreshold;

  const isOutOfStock =
    config.enabled && (totalStock <= 0 || prod.availability === 'Out of Stock');
  const isLowStock =
    config.enabled && threshold > 0 && (totalStock < threshold || isOutOfStock);

  const deficit = threshold > 0 ? Math.max(0, threshold - totalStock) : 0;
  const targetStock = Math.max(threshold * 2, threshold + 5, 6);
  const suggestedReorderQty = Math.max(1, targetStock - totalStock);
  const fillRatioPct =
    threshold > 0
      ? Math.min(100, Math.max(0, Math.round((totalStock / threshold) * 100)))
      : totalStock > 0
      ? 100
      : 0;

  let severity: 'critical' | 'warning' | 'ok' = 'ok';
  if (isOutOfStock || (isLowStock && totalStock <= Math.floor(threshold / 2))) {
    severity = 'critical';
  } else if (isLowStock) {
    severity = 'warning';
  }

  return {
    productId: prod.id,
    totalStock,
    showroomStock,
    warehouseStock,
    threshold,
    isUsingCustomThreshold,
    isOutOfStock,
    isLowStock,
    deficit,
    suggestedReorderQty,
    fillRatioPct,
    severity,
  };
}

export function loadPurchaseRequests(): PurchaseRequestRecord[] {
  try {
    const raw = localStorage.getItem(PURCHASE_REQUESTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function savePurchaseRequests(list: PurchaseRequestRecord[]): void {
  try {
    localStorage.setItem(PURCHASE_REQUESTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function generatePurchaseRequestNumber(
  existing: PurchaseRequestRecord[]
): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `PR-${datePart}-`;
  const matching = existing.filter((r) => r.requestNumber.startsWith(prefix));
  const seq = String(matching.length + 1).padStart(3, '0');
  return `${prefix}${seq}`;
}

export function exportPurchaseRequestToExcel(req: PurchaseRequestRecord): string {
  const workbook = XLSX.utils.book_new();
  const totalQty = req.items.reduce((s, it) => s + (it.requestedQty || 0), 0);

  const sheetAoA: (string | number)[][] = [
    ['GROW NATURALS — STOCK REPLENISHMENT PURCHASE REQUEST'],
    ['Request Number:', req.requestNumber],
    ['Created Date:', new Date(req.createdAt).toLocaleString('en-IN')],
    ['Required By Date:', req.requiredByDate || 'ASAP'],
    ['Target Supplier:', req.supplierName || 'Multiple / Preferred Suppliers'],
    ['Status:', req.status],
    ['Notes:', req.notes || ''],
    [],
    [
      'SKU',
      'Product Name',
      'Preferred Supplier',
      'Current Stock',
      'Min Threshold',
      'Requested Qty',
      'Unit',
      'Est. Unit Cost (₹)',
      'Est. Line Total (₹)',
    ],
    ...req.items.map((it) => [
      it.sku,
      it.productName,
      it.supplierName || req.supplierName || '',
      it.currentStock,
      it.minThreshold,
      it.requestedQty,
      it.unit,
      Math.round(it.estimatedUnitCost * 100) / 100,
      Math.round(it.lineTotal * 100) / 100,
    ]),
    [
      'TOTAL',
      `${req.items.length} item(s)`,
      '',
      '',
      '',
      totalQty,
      '',
      '',
      Math.round(req.estimatedTotal * 100) / 100,
    ],
  ];

  const ws = XLSX.utils.aoa_to_sheet(sheetAoA);
  ws['!cols'] = [
    { wch: 16 },
    { wch: 30 },
    { wch: 24 },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 },
    { wch: 10 },
    { wch: 18 },
    { wch: 18 },
  ];

  XLSX.utils.book_append_sheet(workbook, ws, 'Purchase_Request');
  const filename = `GrowNaturals_${req.requestNumber}.xlsx`;
  XLSX.writeFile(workbook, filename);
  return filename;
}

export function formatPurchaseRequestWhatsAppText(
  req: PurchaseRequestRecord
): string {
  const lines = [
    `*Grow Naturals — Purchase Request (${req.requestNumber})*`,
    `Supplier: ${req.supplierName || 'To Be Assigned'}`,
    `Required By: ${req.requiredByDate || 'ASAP'}`,
    '',
    '*Items Requested:*',
    ...req.items.map(
      (it, idx) =>
        `${idx + 1}. ${it.productName} (${it.sku}) — *${it.requestedQty} ${it.unit}* (In Stock: ${it.currentStock}, Min: ${it.minThreshold})`
    ),
  ];

  if (req.estimatedTotal > 0) {
    lines.push(
      '',
      `Est. Total: ₹${Math.round(req.estimatedTotal).toLocaleString('en-IN')}`
    );
  }
  if (req.notes?.trim()) {
    lines.push(`Notes: ${req.notes.trim()}`);
  }
  return lines.join('\n');
}
