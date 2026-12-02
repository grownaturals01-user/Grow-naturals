export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  stockQty: number;
  unit: string;
  minThreshold: number;
}

export const INVENTORY_STORAGE_KEY = 'gn_material_inventory_v1';

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'INV-001',
    name: 'Ceramic Planter',
    category: 'Planters',
    stockQty: 12,
    unit: 'pcs',
    minThreshold: 5,
  },
  {
    id: 'INV-002',
    name: 'Anthurium',
    category: 'Flowering Plants',
    stockQty: 8,
    unit: 'pots',
    minThreshold: 4,
  },
  {
    id: 'INV-003',
    name: 'Zamia Zenzi',
    category: 'Indoor Plants',
    stockQty: 5,
    unit: 'pots',
    minThreshold: 3,
  },
  {
    id: 'INV-004',
    name: 'Ceramic Pot',
    category: 'Planters',
    stockQty: 6,
    unit: 'pcs',
    minThreshold: 4,
  },
];

export function deduplicateInventoryItems(items: InventoryItem[]): InventoryItem[] {
  const byId = new Map<string, InventoryItem>();
  for (const item of items) {
    if (!item || !item.id) continue;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else {
      byId.set(item.id, {
        ...prev,
        ...item,
        stockQty: Math.max(prev.stockQty ?? 0, item.stockQty ?? 0),
      });
    }
  }
  return Array.from(byId.values());
}

export function loadInventory(): InventoryItem[] {
  try {
    const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const deduped = deduplicateInventoryItems(parsed);
        if (deduped.length !== parsed.length) {
          localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(deduped));
        }
        return deduped;
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_INVENTORY;
}

export function saveInventory(data: InventoryItem[]): void {
  try {
    const deduped = deduplicateInventoryItems(data);
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(deduped));
  } catch {
    // ignore storage errors
  }
}
