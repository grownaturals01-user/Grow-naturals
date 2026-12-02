import { CustomerRequirement } from '../types/requirements';

export const REQUIREMENTS_STORAGE_KEY = 'gn_customer_requirements_v1';

export const INITIAL_REQUIREMENTS: CustomerRequirement[] = [];

export function loadRequirements(): CustomerRequirement[] {
  try {
    const raw = localStorage.getItem(REQUIREMENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_REQUIREMENTS;
}

export function saveRequirements(data: CustomerRequirement[]): void {
  try {
    localStorage.setItem(REQUIREMENTS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}
