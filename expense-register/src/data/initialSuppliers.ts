import { Supplier } from '../types/suppliers';

export const SUPPLIERS_STORAGE_KEY = 'gn_suppliers_v1';

export const INITIAL_SUPPLIERS: Supplier[] = [];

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
