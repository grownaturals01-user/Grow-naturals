import { CustomerRequirement } from '../types/requirements';

export const REQUIREMENTS_STORAGE_KEY = 'gn_customer_requirements_v1';

export const INITIAL_REQUIREMENTS: CustomerRequirement[] = [
  {
    id: 'REQ-001',
    customerName: 'Arun',
    mobileNumber: '9876543210',
    requiredBy: '2026-11-20',
    priority: 'Normal',
    followUpReminderDate: '2026-11-15',
    notes: 'Customer prefers a premium ceramic finish.',
    createdAt: '2026-11-08T10:30:00.000Z',
    items: [
      {
        id: 'item-001-a',
        productName: 'Ceramic Planter',
        size: '12 inch',
        color: 'White',
        variety: 'Round',
        quantity: 3,
        minBudget: 800,
        maxBudget: 1500,
        referencePhotos: [],
        status: 'Pending',
        stockAvailableQty: 0,
      },
    ],
  },
  {
    id: 'REQ-002',
    customerName: 'Priya',
    mobileNumber: '9845012345',
    requiredBy: '2026-11-18',
    priority: 'High',
    followUpReminderDate: '2026-11-12',
    notes: 'Needs healthy flowering plants for living room.',
    createdAt: '2026-11-07T14:15:00.000Z',
    items: [
      {
        id: 'item-002-a',
        productName: 'Anthurium',
        size: 'Medium',
        color: 'Pink',
        variety: 'Flowering',
        quantity: 3,
        minBudget: 500,
        maxBudget: 900,
        referencePhotos: [],
        status: 'Sourcing',
        stockAvailableQty: 0,
        supplierName: 'Flora Wholesale Nursery',
        quotedPrice: 550,
        expectedArrivalDate: '2026-11-14',
      },
    ],
  },
  {
    id: 'REQ-003',
    customerName: 'Kumar',
    mobileNumber: '9900112233',
    requiredBy: '2026-11-15',
    priority: 'Urgent',
    followUpReminderDate: '2026-11-11',
    notes: 'Ready for pickup once notified.',
    createdAt: '2026-11-05T09:00:00.000Z',
    items: [
      {
        id: 'item-003-a',
        productName: 'Zamia Zenzi',
        size: 'Large',
        color: 'Green',
        variety: 'Bushy',
        quantity: 2,
        minBudget: 1500,
        maxBudget: 2500,
        referencePhotos: [],
        status: 'Arrived',
        stockAvailableQty: 2,
        supplierName: 'GreenLeaf Imports',
        quotedPrice: 1750,
      },
    ],
  },
  {
    id: 'REQ-004',
    customerName: 'Meena',
    mobileNumber: '9740055667',
    requiredBy: '2026-11-22',
    priority: 'Normal',
    followUpReminderDate: '2026-11-16',
    notes: 'Patio makeover order — multiple items.',
    createdAt: '2026-11-09T11:45:00.000Z',
    items: [
      {
        id: 'item-004-a',
        productName: 'Ceramic Pot',
        size: '18 inch',
        color: 'Black',
        variety: 'Tall',
        quantity: 2,
        minBudget: 2000,
        maxBudget: 3000,
        referencePhotos: [],
        status: 'Pending',
        stockAvailableQty: 0,
      },
      {
        id: 'item-004-b',
        productName: 'Anthurium',
        size: 'Medium',
        color: 'Pink',
        variety: 'Flowering',
        quantity: 2,
        minBudget: 500,
        maxBudget: 900,
        referencePhotos: [],
        status: 'Pending',
        stockAvailableQty: 0,
      },
    ],
  },
];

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
