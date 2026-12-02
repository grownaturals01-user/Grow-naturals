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

export const INITIAL_BROCHURES: Brochure[] = [
  {
    id: 'BR-001',
    title: 'Premium Ceramic Planters',
    supplierName: 'Supplier A',
    category: 'Ceramic Pots',
    description:
      'Artisan stoneware, fluted matte cylinders, drainage bowls, and architectural glaze series for residential & boutique interiors.',
    status: 'Active',
    pageCount: 42,
    totalCatalogueItems: 318,
    coverImage: ceramicPlantersImg,
    uploadedAt: '2026-11-02T09:15:00.000Z',
    fileType: 'catalog',
    fileName: 'Supplier-A-Premium-Ceramic-Planters-2026.pdf',
    pages: [
      {
        pageNumber: 1,
        title: 'Studio Glaze Signature Trio',
        subtitle: 'Terracotta Matte Bowl · Sage Cylinder · Cream Speckled Column',
        imageUrl: ceramicPlantersImg,
        layoutType: 'catalog-sheet',
        searchKeywords: ['ceramic', 'terracotta', 'sage', 'cream', 'cylinder', 'pot', 'planter', 'matte'],
        hotspots: [
          {
            id: 'hs-001-1a',
            productName: 'Terracotta Low Studio Planter',
            sku: 'SUP-A-101',
            size: '10 inch',
            colorVariety: 'Matte Terracotta / Round',
            expectedPrice: 950,
            budget: 1200,
            notes: 'Includes matching ceramic saucer and center drainage hole.',
            x: 11,
            y: 35,
            width: 24,
            height: 41,
          },
          {
            id: 'hs-001-1b',
            productName: 'Sage Green Glazed Planter',
            sku: 'SUP-A-104',
            size: '12 inch',
            colorVariety: 'Sage Matte / Tapered',
            expectedPrice: 1250,
            budget: 1500,
            notes: 'Ideal for trailing String of Pearls or lush indoor foliage.',
            x: 38,
            y: 33,
            width: 25,
            height: 44,
          },
          {
            id: 'hs-001-1c',
            productName: 'Cream Tall Ceramic Cylinder',
            sku: 'SUP-A-109',
            size: '14 inch',
            colorVariety: 'Speckled Cream / Tall',
            expectedPrice: 1650,
            budget: 2000,
            notes: 'High-fired stoneware cylinder suited for Sansevieria.',
            x: 66,
            y: 26,
            width: 22,
            height: 50,
          },
        ],
      },
      {
        pageNumber: 4,
        title: 'Fluted Architectural Bowls & Table Pots',
        subtitle: 'Minimalist matte stone finishes for lobby consoles and dining spaces',
        imageUrl: ceramicPlantersImg,
        layoutType: 'catalog-sheet',
        searchKeywords: ['fluted', 'bowl', 'table pot', 'stoneware', 'white', 'ivory'],
        hotspots: [
          {
            id: 'hs-001-4a',
            productName: 'Ivory Fluted Table Bowl',
            sku: 'SUP-A-204',
            size: '12 inch',
            colorVariety: 'White / Fluted Round',
            expectedPrice: 1150,
            budget: 1450,
            x: 14,
            y: 34,
            width: 24,
            height: 40,
          },
          {
            id: 'hs-001-4b',
            productName: 'Moss Stoneware Cylinder',
            sku: 'SUP-A-212',
            size: '15 inch',
            colorVariety: 'Moss Green / Matte',
            expectedPrice: 1550,
            budget: 1900,
            x: 41,
            y: 32,
            width: 23,
            height: 43,
          },
        ],
      },
      {
        pageNumber: 12,
        title: 'Large Floor Planters & Pedestal Cylinders',
        subtitle: 'Heavy-gauge vitrified clay series for living corners and covered verandas',
        imageUrl: outdoorPotsImg,
        layoutType: 'catalog-sheet',
        searchKeywords: ['floor planter', '18 inch', 'tall', 'charcoal', 'pedestal', 'black'],
        hotspots: [
          {
            id: 'hs-001-12a',
            productName: 'Ribbed Charcoal Floor Planter',
            sku: 'SUP-A-418',
            size: '18 inch',
            colorVariety: 'Charcoal Black / Tall Ribbed',
            expectedPrice: 2400,
            budget: 3000,
            notes: 'Frost-resistant finish; suitable for indoor-outdoor transitions.',
            x: 22,
            y: 53,
            width: 20,
            height: 36,
          },
          {
            id: 'hs-001-12b',
            productName: 'Carved Travertine Heritage Urn',
            sku: 'SUP-A-422',
            size: '20 inch',
            colorVariety: 'Natural Sandstone / Relief',
            expectedPrice: 4200,
            budget: 5000,
            notes: 'Hand-carved relief pedestal urn for statement specimen trees.',
            x: 44,
            y: 54,
            width: 22,
            height: 33,
          },
        ],
      },
    ],
  },
  {
    id: 'BR-002',
    title: 'Indoor Plants Collection',
    supplierName: 'Grow Naturals',
    category: 'Indoor Plants',
    description:
      'Acclimatized shade-tolerant foliage, flowering tabletop plants, and air-purifying specimen greens ready for home & office styling.',
    status: 'Active',
    pageCount: 68,
    totalCatalogueItems: 462,
    coverImage: indoorPlantsImg,
    uploadedAt: '2026-11-04T11:30:00.000Z',
    fileType: 'catalog',
    fileName: 'Grow-Naturals-Indoor-Plants-Edition-2026.pdf',
    pages: [
      {
        pageNumber: 1,
        title: 'Bestselling Indoor Foliage & Blooms',
        subtitle: 'Monstera Deliciosa · Pink Anthurium · Zamia Zenzi',
        imageUrl: indoorPlantsImg,
        layoutType: 'catalog-sheet',
        searchKeywords: ['monstera', 'anthurium', 'zamia', 'zz', 'indoor', 'pink', 'flowering'],
        hotspots: [
          {
            id: 'hs-002-1a',
            productName: 'Monstera Deliciosa (Split-Leaf)',
            sku: 'GN-IN-011',
            size: '24-28 inch height',
            colorVariety: 'Lush Green / Fenestrated',
            expectedPrice: 1200,
            budget: 1500,
            notes: 'Well-rooted 8-inch nursery pot; bright indirect light.',
            x: 6,
            y: 26,
            width: 34,
            height: 60,
          },
          {
            id: 'hs-002-1b',
            productName: 'Anthurium Pink Flamingo',
            sku: 'GN-IN-024',
            size: 'Medium (14 inch)',
            colorVariety: 'Pink / Flowering',
            expectedPrice: 650,
            budget: 900,
            notes: '4-6 active spathes per plant in cocopeat-perlite mix.',
            x: 41,
            y: 35,
            width: 26,
            height: 51,
          },
          {
            id: 'hs-002-1c',
            productName: 'Zamia Zenzi Dwarf ZZ',
            sku: 'GN-IN-038',
            size: 'Large Bushy (18 inch)',
            colorVariety: 'Deep Emerald / Compact Curl',
            expectedPrice: 1750,
            budget: 2300,
            notes: 'Low-maintenance sculptural stems with glossy leaves.',
            x: 68,
            y: 31,
            width: 26,
            height: 55,
          },
        ],
      },
      {
        pageNumber: 8,
        title: 'Air-Purifying Desk & Corner Greens',
        subtitle: 'Sansevieria, Peace Lily, and Peperomia specimens in starter pots',
        imageUrl: ceramicPlantersImg,
        layoutType: 'catalog-sheet',
        searchKeywords: ['sansevieria', 'peperomia', 'string of pearls', 'desk', 'air purifying'],
        hotspots: [
          {
            id: 'hs-002-8a',
            productName: 'Pilea Peperomioides (Chinese Money Plant)',
            sku: 'GN-IN-105',
            size: '8 inch pot',
            colorVariety: 'Vibrant Green / Coin Leaf',
            expectedPrice: 480,
            budget: 650,
            x: 11,
            y: 28,
            width: 25,
            height: 46,
          },
          {
            id: 'hs-002-8b',
            productName: 'Sansevieria Cylindrica Spear',
            sku: 'GN-IN-112',
            size: '14 inch height',
            colorVariety: 'Variegated Olive / Upright',
            expectedPrice: 780,
            budget: 950,
            x: 65,
            y: 22,
            width: 22,
            height: 53,
          },
        ],
      },
    ],
  },
  {
    id: 'BR-003',
    title: 'Landscape Pots Catalogue',
    supplierName: 'Supplier B',
    category: 'Outdoor Plants',
    description:
      'UV-stabilized FRP outdoor planters, carved sandstone urns, olive & bamboo terrace screening specimens for villa gardens.',
    status: 'Active',
    pageCount: 35,
    totalCatalogueItems: 280,
    coverImage: outdoorPotsImg,
    uploadedAt: '2026-11-06T14:20:00.000Z',
    fileType: 'catalog',
    fileName: 'Supplier-B-Landscape-Pots-FRP-2026.pdf',
    pages: [
      {
        pageNumber: 1,
        title: 'Terrace & Patio Architectural Planters',
        subtitle: 'Charcoal Fluted FRP · Carved Sandstone Urn · Screening Bamboo',
        imageUrl: outdoorPotsImg,
        layoutType: 'catalog-sheet',
        searchKeywords: ['frp', 'outdoor', 'charcoal', 'sandstone', 'urn', 'olive', 'bamboo', 'patio'],
        hotspots: [
          {
            id: 'hs-003-1a',
            productName: 'Charcoal Fluted FRP Tall Planter + Golden Bamboo',
            sku: 'SUP-B-301',
            size: '28 inch height',
            colorVariety: 'Anthracite Charcoal / Ribbed FRP',
            expectedPrice: 3800,
            budget: 4500,
            notes: 'Lightweight UV-coated fiberglass composite for rooftop load limits.',
            x: 18,
            y: 18,
            width: 26,
            height: 70,
          },
          {
            id: 'hs-003-1b',
            productName: 'Carved Sandstone Heritage Urn + Specimen Olive',
            sku: 'SUP-B-308',
            size: '24 inch diameter',
            colorVariety: 'Warm Sandstone / Classic Carved',
            expectedPrice: 6400,
            budget: 7500,
            notes: 'Heavy carved finish ideal for courtyard focal point.',
            x: 42,
            y: 12,
            width: 25,
            height: 75,
          },
        ],
      },
      {
        pageNumber: 14,
        title: 'Courtyard Border & Balcony Troughs',
        subtitle: 'Weatherproof outdoor pots paired with evergreen hedges and flowering shrubs',
        imageUrl: indoorPlantsImg,
        layoutType: 'catalog-sheet',
        searchKeywords: ['balcony', 'trough', 'evergreen', 'courtyard', 'hedge'],
        hotspots: [
          {
            id: 'hs-003-14a',
            productName: 'Matte Beige Patio Planter',
            sku: 'SUP-B-410',
            size: '16 inch',
            colorVariety: 'Warm Beige / Cylindrical',
            expectedPrice: 1850,
            budget: 2200,
            x: 15,
            y: 58,
            width: 22,
            height: 28,
          },
        ],
      },
    ],
  },
  {
    id: 'BR-004',
    title: 'Architectural Stone & Mulch Spec Book',
    supplierName: 'TerraStone Quarry',
    category: 'Landscaping Materials',
    description:
      'Polished river pebbles, honed basalt stepping pavers, quartz top-dressing gravel, and organic pine bark mulch.',
    status: 'Active',
    pageCount: 24,
    totalCatalogueItems: 180,
    coverImage: landscapeMaterialsImg,
    uploadedAt: '2026-11-08T16:00:00.000Z',
    fileType: 'catalog',
    fileName: 'TerraStone-Landscaping-Materials-Spec.pdf',
    pages: [
      {
        pageNumber: 1,
        title: 'Natural Aggregates, Mulch & Honed Pavers',
        subtitle: 'Material sample board for pathway beds, planter top-dressing & Zen courtyards',
        imageUrl: landscapeMaterialsImg,
        layoutType: 'catalog-sheet',
        searchKeywords: ['pebbles', 'basalt', 'pavers', 'gravel', 'quartz', 'pine bark', 'mulch', 'stone'],
        hotspots: [
          {
            id: 'hs-004-1a',
            productName: 'Smooth Black River Pebbles (20-40mm)',
            sku: 'TS-MAT-01',
            size: '25 kg Bag',
            colorVariety: 'Tumbled Jet Black',
            expectedPrice: 850,
            budget: 1000,
            notes: 'Washed natural river cobbles for dry-stream beds & pot dressing.',
            x: 6,
            y: 4,
            width: 42,
            height: 44,
          },
          {
            id: 'hs-004-1b',
            productName: 'Organic Pine Bark Mulch Chips',
            sku: 'TS-MAT-02',
            size: '50 L Bag',
            colorVariety: 'Natural Warm Brown',
            expectedPrice: 650,
            budget: 800,
            notes: 'Moisture-retaining screened bark for shrub beds.',
            x: 52,
            y: 4,
            width: 42,
            height: 44,
          },
          {
            id: 'hs-004-1c',
            productName: 'White Quartz Decorative Gravel (6-12mm)',
            sku: 'TS-MAT-03',
            size: '25 kg Bag',
            colorVariety: 'Crystalline White',
            expectedPrice: 720,
            budget: 900,
            notes: 'High-contrast clean drainage aggregate.',
            x: 6,
            y: 52,
            width: 42,
            height: 44,
          },
          {
            id: 'hs-004-1d',
            productName: 'Honed Basalt Stepping Pavers',
            sku: 'TS-MAT-04',
            size: '24 x 12 x 2 inch',
            colorVariety: 'Charcoal Slate Honed',
            expectedPrice: 920,
            budget: 1150,
            notes: 'Anti-slip flamed/honed natural basalt pathway slabs.',
            x: 52,
            y: 52,
            width: 42,
            height: 44,
          },
        ],
      },
    ],
  },
];

export const INITIAL_PROJECTS: LandscapingProject[] = [
  {
    id: 'PRJ-101',
    projectName: 'Villa Fernwood Terrace Garden',
    clientName: 'Meena',
    clientMobile: '9740055667',
    siteLocation: 'Whitefield, Bengaluru',
    status: 'Confirmed Project',
    sourceRequirementId: 'REQ-004',
    convertedFromEnquiryAt: '2026-11-10T12:00:00.000Z',
    budgetEstimate: 48500,
    createdAt: '2026-11-09T11:45:00.000Z',
    notes: 'Full balcony & patio makeover with planters, flowering indoor plants & gravel border.',
  },
  {
    id: 'PRJ-102',
    projectName: 'Indiranagar Courtyard Zen Bed',
    clientName: 'Vikram Rao',
    clientMobile: '9880112244',
    siteLocation: '100ft Road, Indiranagar',
    status: 'In Progress',
    budgetEstimate: 72000,
    createdAt: '2026-11-05T09:00:00.000Z',
    notes: 'Basalt stepping pavers with charcoal FRP bamboo screening.',
  },
];

export const INITIAL_SELECTIONS: BrochureSelection[] = [
  {
    id: 'SEL-001',
    brochureId: 'BR-001',
    brochureTitle: 'Premium Ceramic Planters',
    supplierName: 'Supplier A',
    category: 'Ceramic Pots',
    pageNumber: 12,
    selectionBox: { x: 22, y: 53, width: 20, height: 36 },
    croppedImageDataUrl: outdoorPotsImg,
    productName: 'Ribbed Charcoal Floor Planter',
    size: '18 inch',
    colorVariety: 'Black / Tall Ribbed',
    quantity: 2,
    expectedPrice: 2400,
    budget: 3000,
    additionalRequirements: 'With bottom felt pads for patio tile protection.',
    assignmentType: 'project',
    linkedRequirementId: 'REQ-004',
    linkedRequirementItemId: 'item-004-a',
    linkedProjectId: 'PRJ-101',
    linkedProjectName: 'Villa Fernwood Terrace Garden',
    customerName: 'Meena',
    customerMobile: '9740055667',
    purchaseStatus: 'Requested',
    createdAt: '2026-11-09T12:15:00.000Z',
    updatedAt: '2026-11-09T12:15:00.000Z',
  },
  {
    id: 'SEL-002',
    brochureId: 'BR-002',
    brochureTitle: 'Indoor Plants Collection',
    supplierName: 'Grow Naturals',
    category: 'Indoor Plants',
    pageNumber: 1,
    selectionBox: { x: 41, y: 35, width: 26, height: 51 },
    croppedImageDataUrl: indoorPlantsImg,
    productName: 'Anthurium Pink Flamingo',
    size: 'Medium',
    colorVariety: 'Pink / Flowering',
    quantity: 2,
    expectedPrice: 650,
    budget: 900,
    additionalRequirements: 'Select dense blooming stems for patio dining nook.',
    assignmentType: 'project',
    linkedRequirementId: 'REQ-004',
    linkedRequirementItemId: 'item-004-b',
    linkedProjectId: 'PRJ-101',
    linkedProjectName: 'Villa Fernwood Terrace Garden',
    customerName: 'Meena',
    customerMobile: '9740055667',
    purchaseStatus: 'Requested',
    createdAt: '2026-11-09T12:25:00.000Z',
    updatedAt: '2026-11-09T12:25:00.000Z',
  },
  {
    id: 'SEL-003',
    brochureId: 'BR-004',
    brochureTitle: 'Architectural Stone & Mulch Spec Book',
    supplierName: 'TerraStone Quarry',
    category: 'Landscaping Materials',
    pageNumber: 1,
    selectionBox: { x: 52, y: 52, width: 42, height: 44 },
    croppedImageDataUrl: landscapeMaterialsImg,
    productName: 'Honed Basalt Stepping Pavers',
    size: '24 x 12 x 2 inch',
    colorVariety: 'Charcoal Slate Honed',
    quantity: 14,
    expectedPrice: 920,
    budget: 1150,
    additionalRequirements: 'Pre-sealed anti-slip edge finish.',
    assignmentType: 'project',
    linkedProjectId: 'PRJ-102',
    linkedProjectName: 'Indiranagar Courtyard Zen Bed',
    customerName: 'Vikram Rao',
    customerMobile: '9880112244',
    purchaseStatus: 'Ordered',
    createdAt: '2026-11-10T15:10:00.000Z',
    updatedAt: '2026-11-11T09:30:00.000Z',
  },
  {
    id: 'SEL-004',
    brochureId: 'BR-001',
    brochureTitle: 'Premium Ceramic Planters',
    supplierName: 'Supplier A',
    category: 'Ceramic Pots',
    pageNumber: 1,
    selectionBox: { x: 38, y: 33, width: 25, height: 44 },
    croppedImageDataUrl: ceramicPlantersImg,
    productName: 'Sage Green Glazed Planter',
    size: '12 inch',
    colorVariety: 'Sage Matte / Tapered',
    quantity: 3,
    expectedPrice: 1250,
    budget: 1500,
    additionalRequirements: 'Matching drainage tray required.',
    assignmentType: 'enquiry',
    linkedRequirementId: 'REQ-001',
    linkedRequirementItemId: 'item-001-a',
    customerName: 'Arun',
    customerMobile: '9876543210',
    purchaseStatus: 'Requested',
    createdAt: '2026-11-08T10:40:00.000Z',
    updatedAt: '2026-11-08T10:40:00.000Z',
  },
];

export const INITIAL_SELECTION_HISTORY: BrochureSelectionHistoryEntry[] = [
  {
    id: 'HIST-001',
    selectionId: 'SEL-001',
    brochureId: 'BR-001',
    brochureTitle: 'Premium Ceramic Planters',
    pageNumber: 12,
    productName: 'Ribbed Charcoal Floor Planter',
    customerName: 'Meena',
    targetLabel: 'Villa Fernwood Terrace Garden (PRJ-101)',
    action: 'Created',
    newValue: 'Requested · 2 qty',
    timestamp: '2026-11-09T12:15:00.000Z',
    note: 'Selected from PDF Page 12 and added to Patio Makeover order.',
  },
  {
    id: 'HIST-002',
    selectionId: 'SEL-002',
    brochureId: 'BR-002',
    brochureTitle: 'Indoor Plants Collection',
    pageNumber: 1,
    productName: 'Anthurium Pink Flamingo',
    customerName: 'Meena',
    targetLabel: 'Villa Fernwood Terrace Garden (PRJ-101)',
    action: 'Converted to Project',
    previousValue: 'Enquiry REQ-004',
    newValue: 'Confirmed Project PRJ-101',
    timestamp: '2026-11-10T12:00:00.000Z',
    note: 'Enquiry converted into confirmed project; all brochure selections preserved.',
  },
  {
    id: 'HIST-003',
    selectionId: 'SEL-003',
    brochureId: 'BR-004',
    brochureTitle: 'Architectural Stone & Mulch Spec Book',
    pageNumber: 1,
    productName: 'Honed Basalt Stepping Pavers',
    customerName: 'Vikram Rao',
    targetLabel: 'Indiranagar Courtyard Zen Bed (PRJ-102)',
    action: 'Status Changed',
    previousValue: 'Requested',
    newValue: 'Ordered',
    timestamp: '2026-11-11T09:30:00.000Z',
    note: 'Purchase order placed with TerraStone Quarry.',
  },
];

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
