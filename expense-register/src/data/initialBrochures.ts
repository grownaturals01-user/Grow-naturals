import ceramicPlantersImg from '../assets/images/brochure_ceramic_planters_1794659660390.jpg';
import indoorPlantsImg from '../assets/images/brochure_indoor_plants_1794659659381.jpg';
import outdoorPotsImg from '../assets/images/brochure_outdoor_pots_1794659660790.jpg';
import landscapeMaterialsImg from '../assets/images/brochure_landscape_materials_1794659661033.jpg';
import {
  Brochure,
  BrochurePurchaseStatus,
  BrochureSelection,
  BrochureSelectionHistoryEntry,
  LandscapingProject,
} from '../types/brochures';
import {
  CustomerRequirement,
  RequirementProductItem,
  RequirementStatus,
} from '../types/requirements';
import { loadRequirements, saveRequirements } from './initialRequirements';

export const BROCHURES_STORAGE_KEY = 'gn_brochures_v1';
export const BROCHURE_SELECTIONS_STORAGE_KEY = 'gn_brochure_selections_v1';
export const LANDSCAPING_PROJECTS_STORAGE_KEY = 'gn_landscaping_projects_v1';
export const BROCHURE_HISTORY_STORAGE_KEY = 'gn_brochure_history_v1';
export const BROCHURE_CATEGORIES_STORAGE_KEY = 'gn_brochure_categories_v1';

export const DEFAULT_BROCHURE_CATEGORIES: string[] = [
  'Indoor Plants',
  'Ceramic Pots',
  'Outdoor Plants',
  'Landscaping Materials',
];

export const BROCHURE_STATUS_TO_REQ_STATUS: Record<BrochurePurchaseStatus, RequirementStatus> = {
  Requested: 'Pending',
  Ordered: 'Sourcing',
  Received: 'Arrived',
  Delivered: 'Completed',
};

export const REQ_STATUS_TO_BROCHURE_STATUS: Record<RequirementStatus, BrochurePurchaseStatus> = {
  Pending: 'Requested',
  Sourcing: 'Ordered',
  Arrived: 'Received',
  Notified: 'Received',
  Completed: 'Delivered',
  Cancelled: 'Requested',
};

export const INITIAL_BROCHURES: Brochure[] = [];

export const INITIAL_PROJECTS: LandscapingProject[] = [];

export const INITIAL_SELECTIONS: BrochureSelection[] = [];

export const INITIAL_SELECTION_HISTORY: BrochureSelectionHistoryEntry[] = [];

export function loadBrochures(): Brochure[] {
  try {
    const raw = localStorage.getItem(BROCHURES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_BROCHURES;
}

export function saveBrochures(data: Brochure[]): void {
  try {
    localStorage.setItem(BROCHURES_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function loadBrochureSelections(): BrochureSelection[] {
  try {
    const raw = localStorage.getItem(BROCHURE_SELECTIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_SELECTIONS;
}

export function saveBrochureSelections(data: BrochureSelection[]): void {
  try {
    localStorage.setItem(BROCHURE_SELECTIONS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function loadLandscapingProjects(): LandscapingProject[] {
  try {
    const raw = localStorage.getItem(LANDSCAPING_PROJECTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_PROJECTS;
}

export function saveLandscapingProjects(data: LandscapingProject[]): void {
  try {
    localStorage.setItem(LANDSCAPING_PROJECTS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function loadBrochureHistory(): BrochureSelectionHistoryEntry[] {
  try {
    const raw = localStorage.getItem(BROCHURE_HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_SELECTION_HISTORY;
}

export function saveBrochureHistory(data: BrochureSelectionHistoryEntry[]): void {
  try {
    localStorage.setItem(BROCHURE_HISTORY_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function loadBrochureCategories(): string[] {
  try {
    const raw = localStorage.getItem(BROCHURE_CATEGORIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((c) => String(c).trim()).filter(Boolean);
      }
    }
  } catch {
    // fallback
  }
  return DEFAULT_BROCHURE_CATEGORIES;
}

export function saveBrochureCategories(categories: string[]): void {
  try {
    localStorage.setItem(BROCHURE_CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
  } catch {
    // ignore
  }
}

/**
 * Syncs a newly saved BrochureSelection directly into Customer Requirements (gn_customer_requirements_v1),
 * preserving brochure title, page number, cropped product image, and purchase status.
 * Returns the updated linkedRequirementId and linkedRequirementItemId.
 */
export function syncBrochureSelectionToRequirements(selection: BrochureSelection): {
  requirementId: string;
  requirementItemId: string;
} {
  const existing = loadRequirements();
  const [colorPart = '', varietyPart = ''] = selection.colorVariety.split('/').map((s) => s.trim());
  const itemId =
    selection.linkedRequirementItemId ||
    `item-br-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const newProductItem: RequirementProductItem = {
    id: itemId,
    productName: selection.productName,
    size: selection.size || 'Standard',
    color: colorPart || selection.colorVariety || '',
    variety: varietyPart || '',
    quantity: selection.quantity || 1,
    minBudget: selection.expectedPrice || selection.budget || 0,
    maxBudget: selection.budget || selection.expectedPrice || 0,
    referencePhotos: selection.croppedImageDataUrl ? [selection.croppedImageDataUrl] : [],
    status: BROCHURE_STATUS_TO_REQ_STATUS[selection.purchaseStatus] || 'Pending',
    supplierName: selection.supplierName,
    quotedPrice: selection.expectedPrice || undefined,
    notes: selection.additionalRequirements || undefined,
    activityLog: [
      {
        status: BROCHURE_STATUS_TO_REQ_STATUS[selection.purchaseStatus] || 'Pending',
        timestamp: selection.createdAt,
      },
    ],
    brochureSource: {
      brochureId: selection.brochureId,
      brochureTitle: selection.brochureTitle,
      supplierName: selection.supplierName,
      pageNumber: selection.pageNumber,
      selectionId: selection.id,
      croppedImage: selection.croppedImageDataUrl,
      purchaseStatus: selection.purchaseStatus,
    },
  };

  let targetReq: CustomerRequirement | undefined;

  if (selection.linkedRequirementId) {
    targetReq = existing.find((r) => r.id === selection.linkedRequirementId);
  }
  if (!targetReq && selection.linkedProjectId) {
    targetReq = existing.find((r) => r.linkedProjectId === selection.linkedProjectId);
  }
  if (!targetReq && selection.customerMobile) {
    targetReq = existing.find(
      (r) =>
        r.mobileNumber === selection.customerMobile &&
        r.customerName.toLowerCase() === selection.customerName.toLowerCase()
    );
  }

  let updatedList: CustomerRequirement[];
  let finalReqId: string;

  if (targetReq) {
    finalReqId = targetReq.id;
    updatedList = existing.map((req) => {
      if (req.id !== targetReq!.id) return req;
      const alreadyExists = req.items.some((i) => i.id === itemId);
      return {
        ...req,
        linkedProjectId: selection.linkedProjectId || req.linkedProjectId,
        linkedProjectName: selection.linkedProjectName || req.linkedProjectName,
        items: alreadyExists
          ? req.items.map((i) => (i.id === itemId ? { ...i, ...newProductItem } : i))
          : [...req.items, newProductItem],
      };
    });
  } else {
    const nextNum =
      existing.reduce((max, r) => {
        const m = r.id.match(/REQ-(\d+)/);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 0) + 1;
    finalReqId = `REQ-${String(nextNum).padStart(3, '0')}`;
    const createdReq: CustomerRequirement = {
      id: finalReqId,
      customerName: selection.customerName,
      mobileNumber: selection.customerMobile,
      requiredBy: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      priority: 'Normal',
      followUpReminderDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      notes: selection.linkedProjectName
        ? `Linked to Landscaping Project: ${selection.linkedProjectName}`
        : `Brochure Selection from ${selection.brochureTitle}`,
      linkedProjectId: selection.linkedProjectId,
      linkedProjectName: selection.linkedProjectName,
      createdAt: selection.createdAt,
      items: [newProductItem],
    };
    updatedList = [createdReq, ...existing];
  }

  saveRequirements(updatedList);
  return { requirementId: finalReqId, requirementItemId: itemId };
}

export function syncPurchaseStatusToRequirement(
  selection: BrochureSelection,
  newStatus: BrochurePurchaseStatus
): void {
  const existing = loadRequirements();
  const mappedReqStatus = BROCHURE_STATUS_TO_REQ_STATUS[newStatus];
  let changed = false;

  const updated = existing.map((req) => {
    const hasMatch =
      req.id === selection.linkedRequirementId ||
      req.items.some(
        (i) =>
          i.id === selection.linkedRequirementItemId ||
          i.brochureSource?.selectionId === selection.id
      );
    if (!hasMatch) return req;

    changed = true;
    return {
      ...req,
      items: req.items.map((item) => {
        if (
          item.id !== selection.linkedRequirementItemId &&
          item.brochureSource?.selectionId !== selection.id
        ) {
          return item;
        }
        return {
          ...item,
          status: mappedReqStatus,
          brochureSource: item.brochureSource
            ? { ...item.brochureSource, purchaseStatus: newStatus }
            : undefined,
          activityLog: [
            ...(item.activityLog || []),
            { status: mappedReqStatus, timestamp: new Date().toISOString() },
          ],
        };
      }),
    };
  });

  if (changed) {
    saveRequirements(updated);
  }
}

export function linkEnquiryToConfirmedProject(
  requirementId: string,
  project: LandscapingProject
): void {
  const existing = loadRequirements();
  const updated = existing.map((r) =>
    r.id === requirementId
      ? {
          ...r,
          linkedProjectId: project.id,
          linkedProjectName: project.projectName,
        }
      : r
  );
  saveRequirements(updated);
}
