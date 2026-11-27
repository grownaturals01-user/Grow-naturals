import { TurfGrassVariety } from '../types/landscaping';

export const DEFAULT_TURF_VARIETIES: TurfGrassVariety[] = [
  {
    id: 'turf-bermuda-tifdwarf',
    name: 'Bermuda Tifdwarf Turf Sod',
    category: 'Natural Sod',
    shortDesc: 'High-traffic dwarf hybrid sod for villa lawns & play areas',
    spec: 'Fine-textured dwarf hybrid sod rolls (Cynodon dactylon) for high-traffic villa lawns, golf greens & pool decks',
    pricePerSqFt: 28,
    maintenanceLevel: 'Medium',
    sunlightRequirement: 'Full Sun',
    waterNeed: 'Medium',
    features: ['High Foot Traffic', 'Rapid Self-Repair', 'Sports & Play Safe', 'Deep Root System'],
    isCustom: false,
  },
  {
    id: 'turf-korean-velvet',
    name: 'Korean Velvet Grass Carpet Sod',
    category: 'Natural Sod',
    shortDesc: 'Ultra-dense barefoot-soft luxury velvet carpet sod',
    spec: 'Ultra-dense, slow-growing luxury velvet carpet sod (Zoysia Tenuifolia) with soft barefoot feel',
    pricePerSqFt: 32,
    maintenanceLevel: 'Low',
    sunlightRequirement: 'Full Sun',
    waterNeed: 'Medium',
    features: ['Barefoot Softness', 'Slow Vertical Growth', 'Dense Weed Barrier', 'Ornamental Courtyards'],
    isCustom: false,
  },
  {
    id: 'turf-mexican-zoysia',
    name: 'Mexican Zoysia Japonica Turf',
    category: 'Natural Sod',
    shortDesc: 'Salt-tolerant emerald green sod for luxury seaside villas',
    spec: 'Salt-tolerant, drought-resistant luxury sod (Zoysia Japonica) for seaside villas and elite residences',
    pricePerSqFt: 45,
    maintenanceLevel: 'Low',
    sunlightRequirement: 'Full Sun',
    waterNeed: 'Low',
    features: ['Salt-Tolerant', 'Drought Hardy', 'Rich Emerald Shade', 'Resistant to Leaf Disease'],
    isCustom: false,
  },
  {
    id: 'turf-nilgiri-carpet',
    name: 'Nilgiri Grass Carpet Sod',
    category: 'Natural Sod',
    shortDesc: 'Acclimatized tropical carpet sod for humid residential lawns',
    spec: 'Acclimatized tropical carpet sod for humid and moderate climates with uniform lush aesthetic',
    pricePerSqFt: 30,
    maintenanceLevel: 'Medium',
    sunlightRequirement: 'Partial Shade',
    waterNeed: 'Medium',
    features: ['Lush Green Tint', 'Semi-shade Adaptable', 'Quick Sod Establishment', 'Residential Front Lawns'],
    isCustom: false,
  },
  {
    id: 'turf-selection-1',
    name: 'Selection 1 Hybrid Lawn Turf',
    category: 'Natural Sod',
    shortDesc: 'Fast-spreading resilient hybrid sod for high wear areas',
    spec: 'Dense, fast-spreading hybrid turf selected for tropical resilience and high wear recovery',
    pricePerSqFt: 35,
    maintenanceLevel: 'Medium',
    sunlightRequirement: 'Full Sun',
    waterNeed: 'Medium',
    features: ['Commercial Grade', 'Uniform Texture', 'Resilient Sub-base', 'Clubhouse & Resort Lawns'],
    isCustom: false,
  },
  {
    id: 'turf-st-augustine',
    name: 'St. Augustine Shade Grass',
    category: 'Natural Sod',
    shortDesc: 'Deep-green broad blade shade-tolerant grass under trees',
    spec: 'Broad-blade deep green turf engineered specifically for shade under mature canopy trees and pergolas',
    pricePerSqFt: 52,
    maintenanceLevel: 'Medium',
    sunlightRequirement: 'Dense Shade',
    waterNeed: 'Medium',
    features: ['Superior Shade Survival', 'Broad Blade', 'Tolerates Poor Drainage', 'Under-Tree Carpet'],
    isCustom: false,
  },
  {
    id: 'turf-centipede-farm',
    name: 'Centipede Farm Hybrid Lawn',
    category: 'Natural Sod',
    shortDesc: 'Hardy low-maintenance apple-green turf for acreage & farms',
    spec: 'Low-cost, low-maintenance apple-green turf ideal for farmhouses, orchards and expansive rural acreage',
    pricePerSqFt: 24,
    maintenanceLevel: 'Low',
    sunlightRequirement: 'Full Sun',
    waterNeed: 'Low',
    features: ['Low Fertilizer Requirement', 'Low Mowing Needs', 'Acidic Soil Tolerant', 'Large Farm Acreage'],
    isCustom: false,
  },
  {
    id: 'turf-synthetic-35mm',
    name: 'Luxury Artificial Turf 35mm',
    category: 'Artificial Turf',
    shortDesc: '4-tone all-weather zero-water turf for balconies & rooftops',
    spec: 'Four-tone monofilament synthetic grass with drainage perforations for rooftop terraces, balconies and zero-sun courtyards',
    pricePerSqFt: 85,
    maintenanceLevel: 'Low',
    sunlightRequirement: 'Any',
    waterNeed: 'Low',
    features: ['Zero Watering / Mowing', 'UV Stabilized (8-Yr Life)', 'Rapid Drainage Perforations', 'Pet & Child Friendly'],
    isCustom: false,
  },
  {
    id: 'turf-synthetic-45mm',
    name: 'Royal Synthetic Turf 45mm Natural Touch',
    category: 'Artificial Turf',
    shortDesc: 'Extra-plush dual thatch luxury turf with natural feel',
    spec: 'High-density 45mm dual straight + curly thatch synthetic turf with ultra-plush feel for luxury penthouses',
    pricePerSqFt: 110,
    maintenanceLevel: 'Low',
    sunlightRequirement: 'Any',
    waterNeed: 'Low',
    features: ['45mm Extra Plush Pile', 'Dual Micro-curled Thatch', 'Zero Maintenance', 'Indoor / Rooftop Gardens'],
    isCustom: false,
  },
];

const STORAGE_TURF_KEY = 'grow_naturals_turf_varieties_v2';
const LEGACY_STORAGE_CUSTOM_TURF_KEY = 'grow_naturals_custom_turf_varieties_v1';

export const getStoredTurfVarieties = (): TurfGrassVariety[] => {
  try {
    const raw = localStorage.getItem(STORAGE_TURF_KEY);
    if (raw) {
      const parsed: TurfGrassVariety[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }

    // Migration from legacy custom key if present
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_CUSTOM_TURF_KEY);
    if (legacyRaw) {
      const legacyParsed: TurfGrassVariety[] = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
        const customIds = new Set(legacyParsed.map(p => p.id));
        const nonDuplicateDefaults = DEFAULT_TURF_VARIETIES.filter(d => !customIds.has(d.id));
        const merged = [...legacyParsed, ...nonDuplicateDefaults];
        localStorage.setItem(STORAGE_TURF_KEY, JSON.stringify(merged));
        return merged;
      }
    }
  } catch (e) {
    console.warn('Could not read stored turf varieties:', e);
  }
  return DEFAULT_TURF_VARIETIES;
};

export const saveTurfVariety = (variety: TurfGrassVariety): TurfGrassVariety[] => {
  const current = getStoredTurfVarieties();
  const existingIdx = current.findIndex(v => v.id === variety.id);
  let updated: TurfGrassVariety[];
  if (existingIdx >= 0) {
    updated = current.map((v, i) => (i === existingIdx ? variety : v));
  } else {
    updated = [variety, ...current];
  }
  try {
    localStorage.setItem(STORAGE_TURF_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Could not save turf varieties:', e);
  }
  return updated;
};

// Aliases for backward compatibility
export const saveCustomTurfVariety = (variety: TurfGrassVariety): TurfGrassVariety[] => {
  return saveTurfVariety({ ...variety, isCustom: true });
};

export const deleteTurfVariety = (id: string): TurfGrassVariety[] => {
  const current = getStoredTurfVarieties();
  const updated = current.filter(v => v.id !== id);
  try {
    localStorage.setItem(STORAGE_TURF_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Could not delete turf variety:', e);
  }
  return updated;
};

export const deleteCustomTurfVariety = (id: string): TurfGrassVariety[] => {
  return deleteTurfVariety(id);
};

export const resetTurfVarietiesToDefault = (): TurfGrassVariety[] => {
  try {
    localStorage.setItem(STORAGE_TURF_KEY, JSON.stringify(DEFAULT_TURF_VARIETIES));
  } catch (e) {
    console.warn('Could not reset turf varieties:', e);
  }
  return DEFAULT_TURF_VARIETIES;
};

export interface LawnCostBreakdown {
  turfSodCost: number;
  soilPrepCost: number;
  layingLaborCost: number;
  totalLawnPackage: number;
}

export const calculateLawnBreakdown = (
  areaSqFt: number,
  pricePerSqFt: number,
  includeSoilPrep: boolean = false,
  soilPrepRate: number = 8,
  includeLayingLabor: boolean = false,
  layingLaborRate: number = 6
): LawnCostBreakdown => {
  const safeArea = Math.max(0, Number(areaSqFt) || 0);
  const safePrice = Math.max(0, Number(pricePerSqFt) || 0);
  const turfSodCost = safeArea * safePrice;
  const soilPrepCost = includeSoilPrep ? safeArea * (Number(soilPrepRate) || 8) : 0;
  const layingLaborCost = includeLayingLabor ? safeArea * (Number(layingLaborRate) || 6) : 0;
  return {
    turfSodCost,
    soilPrepCost,
    layingLaborCost,
    totalLawnPackage: turfSodCost + soilPrepCost + layingLaborCost,
  };
};
