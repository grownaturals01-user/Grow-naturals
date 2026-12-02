import {
  INITIAL_PROJECTS,
  STORAGE_DYNAMIC_PROJECTS_KEY,
  WorkLocationProject,
} from '../types/labour';

export const MATERIAL_EXPENSE_CATEGORIES: string[] = [
  'Fertilizer & Soil',
  'Irrigation Parts',
  'Sapling Bags & Trays',
  'Plant Nutrition',
  'Hardware & Tools',
  'Pots & Planters',
  'Plants & Saplings',
  'Stones & Landscaping',
  'Fuel & Logistics',
];

export interface AiExpenseCategorizationResult {
  category: string;
  subcategory: string;
  expenseNature: 'personal' | 'business';
  suggestedProject: string;
  suggestedMaterialCategory: string;
  suggestedTags: string[];
  confidence: number;
  reason: string;
}

export function loadActiveWorkProjects(): WorkLocationProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_DYNAMIC_PROJECTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((p: WorkLocationProject) => p.active !== false);
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_PROJECTS.filter((p) => p.active !== false);
}

export async function requestAiExpenseCategorization(params: {
  description: string;
  paidTo?: string;
  amount?: number;
  availableCategories: Array<{ name: string; subcategories: string[] }>;
  availableProjects: Array<{ name: string; type: string; location?: string }>;
  availableMaterialCategories?: string[];
  signal?: AbortSignal;
}): Promise<AiExpenseCategorizationResult> {
  const materialCats =
    params.availableMaterialCategories && params.availableMaterialCategories.length > 0
      ? params.availableMaterialCategories
      : MATERIAL_EXPENSE_CATEGORIES;

  const response = await fetch('/api/expenses/auto-categorize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      description: params.description,
      paidTo: params.paidTo || '',
      amount: params.amount || 0,
      availableCategories: params.availableCategories,
      availableProjects: params.availableProjects,
      availableMaterialCategories: materialCats,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to auto-categorize expense');
  }

  const raw = (data.suggestion || {}) as Partial<AiExpenseCategorizationResult>;

  // Snap returned category to availableCategories cleanly
  const matchedCat =
    params.availableCategories.find(
      (c) => c.name.toLowerCase() === (raw.category || '').trim().toLowerCase()
    ) || params.availableCategories[0];

  const matchedSub =
    matchedCat?.subcategories.find(
      (s) => s.toLowerCase() === (raw.subcategory || '').trim().toLowerCase()
    ) ||
    raw.subcategory?.trim() ||
    matchedCat?.subcategories[0] ||
    'General';

  const matchedProject =
    params.availableProjects.find(
      (p) => p.name.toLowerCase() === (raw.suggestedProject || '').trim().toLowerCase()
    )?.name || '';

  const matchedMaterial =
    materialCats.find(
      (m) => m.toLowerCase() === (raw.suggestedMaterialCategory || '').trim().toLowerCase()
    ) || '';

  return {
    category: matchedCat?.name || raw.category || 'Operations',
    subcategory: matchedSub,
    expenseNature: raw.expenseNature === 'business' ? 'business' : 'personal',
    suggestedProject: matchedProject,
    suggestedMaterialCategory: matchedMaterial,
    suggestedTags: Array.isArray(raw.suggestedTags)
      ? raw.suggestedTags
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 3)
      : [],
    confidence: Math.max(0, Math.min(100, Number(raw.confidence) || 0)),
    reason: (raw.reason || '').trim(),
  };
}
