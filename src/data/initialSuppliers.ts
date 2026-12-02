import { Supplier } from '../types/suppliers';

export const SUPPLIERS_STORAGE_KEY = 'gn_suppliers_v1';

export const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: 'SUP-001',
    name: 'Flora Wholesale Nursery',
    contactPerson: 'Ramesh',
    phone: '9845098765',
    city: 'Bengaluru',
    specializations: ['Anthurium', 'Flowering Plants', 'Indoor Plants'],
    notes: 'Reliable weekly delivery on Thursdays',
    lastOrderDate: '2026-11-07',
  },
  {
    id: 'SUP-002',
    name: 'ClayCraft Ceramics',
    contactPerson: 'Suresh',
    phone: '9900144556',
    city: 'Chennai',
    specializations: ['Ceramic Planter', 'Ceramic Pot', '12 inch', '18 inch'],
    notes: 'Minimum order 10 pots for wholesale rate',
    lastOrderDate: '2026-11-02',
  },
  {
    id: 'SUP-003',
    name: 'GreenLeaf Imports',
    contactPerson: 'Vikram',
    phone: '9740011223',
    city: 'Pune',
    specializations: ['Zamia Zenzi', 'Exotic Foliage', 'Large'],
    notes: 'Premium imported stock',
    lastOrderDate: '2026-11-05',
  },
];

export function loadSuppliers(): Supplier[] {
  try {
    const raw = localStorage.getItem(SUPPLIERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_SUPPLIERS;
}

export function saveSuppliers(data: Supplier[]): void {
  try {
    localStorage.setItem(SUPPLIERS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}
