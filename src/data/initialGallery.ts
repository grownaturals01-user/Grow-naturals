import ceramicPlantersImg from '../assets/images/brochure_ceramic_planters_1794659660390.jpg';
import indoorPlantsImg from '../assets/images/brochure_indoor_plants_1794659659381.jpg';
import outdoorPotsImg from '../assets/images/brochure_outdoor_pots_1794659660790.jpg';
import landscapeMaterialsImg from '../assets/images/brochure_landscape_materials_1794659661033.jpg';
import zamiaZenziImg from '../assets/images/product_zamia_zenzi_1794661467308.jpg';
import succulentsImg from '../assets/images/product_succulents_collection_1794661467861.jpg';
import bonsaiImg from '../assets/images/product_bonsai_ficus_1794661469199.jpg';
import waterLotusImg from '../assets/images/product_water_lotus_1794661468741.jpg';
import { Brochure } from '../types/brochures';
import {
  BrochureScopeLink,
  CustomerCollectionShare,
  ExtractedCropBox,
  GalleryCategory,
  GalleryProduct,
} from '../types/gallery';
import { CustomerRequirement, RequirementProductItem } from '../types/requirements';
import { loadRequirements, saveRequirements } from './initialRequirements';

export const GALLERY_CATEGORIES_STORAGE_KEY = 'gn_gallery_categories_v1';
export const GALLERY_PRODUCTS_STORAGE_KEY = 'gn_gallery_products_v1';
export const GALLERY_BROCHURE_LINKS_STORAGE_KEY = 'gn_gallery_brochure_links_v1';
export const GALLERY_SHARES_STORAGE_KEY = 'gn_gallery_shares_v1';

export const INITIAL_GALLERY_CATEGORIES: GalleryCategory[] = [
  {
    id: 'cat-indoor',
    name: 'Indoor Plants',
    order: 1,
    isHidden: false,
    subcategories: [
      { id: 'sub-zamia', name: 'Zamia', order: 1, isHidden: false },
      { id: 'sub-sansevieria', name: 'Sansevieria', order: 2, isHidden: false },
      { id: 'sub-aglaonema', name: 'Aglaonema', order: 3, isHidden: false },
      { id: 'sub-dracaena', name: 'Dracaena', order: 4, isHidden: false },
      { id: 'sub-anthurium', name: 'Anthurium', order: 5, isHidden: false },
    ],
  },
  {
    id: 'cat-outdoor',
    name: 'Outdoor Plants',
    order: 2,
    isHidden: false,
    subcategories: [
      { id: 'sub-flowering', name: 'Flowering', order: 1, isHidden: false },
      { id: 'sub-shrubs', name: 'Shrubs', order: 2, isHidden: false },
      { id: 'sub-palms', name: 'Palms', order: 3, isHidden: false },
      { id: 'sub-trees', name: 'Trees', order: 4, isHidden: false },
    ],
  },
  {
    id: 'cat-bonsai',
    name: 'Bonsai Plants',
    order: 3,
    isHidden: false,
    subcategories: [
      { id: 'sub-indoor-bonsai', name: 'Indoor Bonsai', order: 1, isHidden: false },
      { id: 'sub-outdoor-bonsai', name: 'Outdoor Bonsai', order: 2, isHidden: false },
    ],
  },
  {
    id: 'cat-cacti',
    name: 'Cacti & Succulents',
    order: 4,
    isHidden: false,
    subcategories: [
      { id: 'sub-cactus', name: 'Cactus', order: 1, isHidden: false },
      { id: 'sub-succulents', name: 'Succulents', order: 2, isHidden: false },
    ],
  },
  {
    id: 'cat-bamboo',
    name: 'Bamboo Plants',
    order: 5,
    isHidden: false,
    subcategories: [
      { id: 'sub-lucky-bamboo', name: 'Lucky Bamboo', order: 1, isHidden: false },
      { id: 'sub-decorative-bamboo', name: 'Decorative Bamboo', order: 2, isHidden: false },
    ],
  },
  {
    id: 'cat-water',
    name: 'Water Plants',
    order: 6,
    isHidden: false,
    subcategories: [
      { id: 'sub-aquatic', name: 'Aquatic', order: 1, isHidden: false },
      { id: 'sub-lotus', name: 'Lotus', order: 2, isHidden: false },
      { id: 'sub-water-lily', name: 'Water Lily', order: 3, isHidden: false },
    ],
  },
  {
    id: 'cat-pots',
    name: 'Pots & Planters',
    order: 7,
    isHidden: false,
    subcategories: [
      { id: 'sub-ceramic', name: 'Ceramic', order: 1, isHidden: false },
      { id: 'sub-plastic', name: 'Plastic', order: 2, isHidden: false },
      { id: 'sub-fiber', name: 'Fiber', order: 3, isHidden: false },
      { id: 'sub-large-planters', name: 'Large Planters', order: 4, isHidden: false },
    ],
  },
  {
    id: 'cat-potting',
    name: 'Potting Mix & Fertilizers',
    order: 8,
    isHidden: false,
    subcategories: [
      { id: 'sub-soil-mix', name: 'Soil Mix', order: 1, isHidden: false },
      { id: 'sub-organic-fertilizer', name: 'Organic Fertilizer', order: 2, isHidden: false },
    ],
  },
  {
    id: 'cat-stones',
    name: 'Stones & Pebbles',
    order: 9,
    isHidden: false,
    subcategories: [
      { id: 'sub-decorative-stones', name: 'Decorative Stones', order: 1, isHidden: false },
      { id: 'sub-pebbles', name: 'Pebbles', order: 2, isHidden: false },
    ],
  },
];

export const INITIAL_GALLERY_PRODUCTS: GalleryProduct[] = [
  {
    id: 'GP-001',
    commonProductId: 'INV-003',
    name: 'Zamia Zenzi',
    sku: 'GN-IN-038',
    categoryId: 'cat-indoor',
    subcategoryId: 'sub-zamia',
    variety: 'Dwarf Compact Curl',
    size: '18 inch',
    availableColors: ['Deep Emerald', 'Dark Raven'],
    description:
      'Compact sculptural ZZ plant with thick glossy leaves, suited for low-light corporate desks and modern interiors.',
    price: 1750,
    supplierRate: 1120,
    purchaseRate: 1200,
    retailRate: 1750,
    wholesaleRate: 1480,
    gstPercent: 0,
    taxInclusive: true,
    approvalStatus: 'Published',
    variants: [
      {
        id: 'var-gp1-1',
        size: '14 inch',
        color: 'Deep Emerald',
        variety: 'Dwarf Compact Curl',
        supplierRate: 880,
        purchaseRate: 950,
        retailRate: 1350,
        wholesaleRate: 1150,
        showroomStock: 2,
        warehouseStock: 4,
        gstPercent: 0,
        taxInclusive: true,
      },
      {
        id: 'var-gp1-2',
        size: '18 inch',
        color: 'Deep Emerald',
        variety: 'Dwarf Compact Curl',
        supplierRate: 1120,
        purchaseRate: 1200,
        retailRate: 1750,
        wholesaleRate: 1480,
        showroomStock: 2,
        warehouseStock: 4,
        gstPercent: 0,
        taxInclusive: true,
      },
      {
        id: 'var-gp1-3',
        size: '18 inch',
        color: 'Dark Raven',
        variety: 'Raven Black Foliage',
        supplierRate: 1250,
        purchaseRate: 1340,
        retailRate: 1950,
        wholesaleRate: 1650,
        showroomStock: 1,
        warehouseStock: 2,
        gstPercent: 0,
        taxInclusive: true,
      },
    ],
    supplierMappings: [
      {
        id: 'supmap-gp1-1',
        supplierName: 'Grow Naturals Nursery',
        supplierCode: 'GN-IN-038',
        supplierRate: 1120,
        currency: 'INR',
        sourceBrochureId: 'BR-002',
        sourceBrochureTitle: 'Indoor Plants Collection',
        pageNumber: 1,
        lastUpdatedAt: '2026-11-10T09:15:00.000Z',
        notes: 'Acclimatized nursery batch',
      },
      {
        id: 'supmap-gp1-2',
        supplierName: 'GreenLeaf Imports',
        supplierCode: 'GL-ZZ-18',
        supplierRate: 1190,
        currency: 'INR',
        lastUpdatedAt: '2026-11-08T14:00:00.000Z',
        notes: 'Backup Holland tissue-culture import stock',
      },
    ],
    sourceBrochures: [
      {
        brochureId: 'BR-002',
        brochureTitle: 'Indoor Plants Collection',
        supplierName: 'Grow Naturals',
        pageNumber: 1,
      },
    ],
    availability: 'In Stock',
    tags: ['air-purifying', 'low-light', 'indoor', 'compact', 'zz'],
    images: [
      { id: 'img-gp1-1', dataUrl: zamiaZenziImg, caption: 'Studio Matte Cream Pot', isCover: true },
      { id: 'img-gp1-2', dataUrl: indoorPlantsImg, caption: 'Nursery Batch View', isCover: false },
    ],
    manualBrochureIds: ['BR-002'],
    showroomStock: 5,
    warehouseStock: 10,
    minStockThreshold: 3,
    unit: 'pots',
    hsnCode: '0602',
    lastPurchaseRate: 1120,
    lastLandedCost: 1145,
    lastSupplierName: 'GreenLeaf Imports',
    lastPurchaseDate: '2026-11-08',
    costAlertEnabled: true,
    costBaselineRate: 1120,
    costAlertMaxAmount: 1220,
    costAlertPctThreshold: 8,
    createdAt: '2026-11-02T10:00:00.000Z',
    updatedAt: '2026-11-10T09:15:00.000Z',
  },
  {
    id: 'GP-002',
    commonProductId: 'INV-001',
    name: 'Ceramic Planter',
    sku: 'CP001',
    categoryId: 'cat-pots',
    subcategoryId: 'sub-ceramic',
    variety: 'Fluted Stoneware & Tapered Cylinders',
    size: '12 inch',
    availableColors: ['White', 'Black', 'Green'],
    description:
      'High-fired architectural ceramic planters with matching drainage saucers for indoor foliage and covered verandas.',
    price: 1250,
    supplierRate: 780,
    purchaseRate: 840,
    retailRate: 1250,
    wholesaleRate: 1050,
    gstPercent: 12,
    taxInclusive: true,
    approvalStatus: 'Published',
    variants: [
      {
        id: 'var-gp2-8w',
        size: '8"',
        color: 'White',
        variety: 'Tapered Cylinder',
        skuSuffix: '08-W',
        supplierRate: 520,
        purchaseRate: 560,
        retailRate: 850,
        wholesaleRate: 720,
        showroomStock: 2,
        warehouseStock: 3,
        gstPercent: 12,
        taxInclusive: true,
      },
      {
        id: 'var-gp2-10b',
        size: '10"',
        color: 'Black',
        variety: 'Matte Ribbed Cylinder',
        skuSuffix: '10-B',
        supplierRate: 640,
        purchaseRate: 690,
        retailRate: 1050,
        wholesaleRate: 890,
        showroomStock: 1,
        warehouseStock: 3,
        gstPercent: 12,
        taxInclusive: true,
      },
      {
        id: 'var-gp2-12w',
        size: '12"',
        color: 'White',
        variety: 'Fluted Stoneware',
        skuSuffix: '12-W',
        supplierRate: 780,
        purchaseRate: 840,
        retailRate: 1250,
        wholesaleRate: 1050,
        showroomStock: 2,
        warehouseStock: 4,
        gstPercent: 12,
        taxInclusive: true,
      },
      {
        id: 'var-gp2-12g',
        size: '12"',
        color: 'Green',
        variety: 'Glazed Fluted Stoneware',
        skuSuffix: '12-G',
        supplierRate: 810,
        purchaseRate: 870,
        retailRate: 1320,
        wholesaleRate: 1100,
        showroomStock: 1,
        warehouseStock: 2,
        gstPercent: 12,
        taxInclusive: true,
      },
    ],
    supplierMappings: [
      {
        id: 'supmap-gp2-1',
        supplierName: 'Supplier A',
        supplierCode: 'SUP-A-104',
        supplierRate: 780,
        currency: 'INR',
        sourceBrochureId: 'BR-001',
        sourceBrochureTitle: 'Premium Ceramic Planters',
        pageNumber: 1,
        lastUpdatedAt: '2026-11-10T11:30:00.000Z',
        notes: 'Primary ceramic kiln supplier',
      },
      {
        id: 'supmap-gp2-2',
        supplierName: 'Supplier B',
        supplierCode: 'SUP-B-410',
        supplierRate: 825,
        currency: 'INR',
        sourceBrochureId: 'BR-003',
        sourceBrochureTitle: 'Landscape Pots Catalogue',
        pageNumber: 14,
        lastUpdatedAt: '2026-11-09T16:00:00.000Z',
        notes: 'Alternate patio matte stoneware batch',
      },
    ],
    sourceBrochures: [
      {
        brochureId: 'BR-001',
        brochureTitle: 'Premium Ceramic Planters',
        supplierName: 'Supplier A',
        pageNumber: 1,
      },
      {
        brochureId: 'BR-003',
        brochureTitle: 'Landscape Pots Catalogue',
        supplierName: 'Supplier B',
        pageNumber: 14,
      },
    ],
    availability: 'In Stock',
    tags: ['ceramic', 'stoneware', 'planter', 'pot', 'glazed'],
    images: [
      { id: 'img-gp2-1', dataUrl: ceramicPlantersImg, caption: 'Signature Trio Glaze', isCover: true },
      { id: 'img-gp2-2', dataUrl: outdoorPotsImg, caption: 'Large Pedestal Options', isCover: false },
    ],
    manualBrochureIds: ['BR-001', 'BR-003'],
    showroomStock: 6,
    warehouseStock: 12,
    minStockThreshold: 5,
    unit: 'pcs',
    hsnCode: '6914',
    lastPurchaseRate: 700,
    lastLandedCost: 720,
    lastSupplierName: 'Supplier C',
    lastPurchaseDate: '2026-11-10',
    costAlertEnabled: true,
    costBaselineRate: 670,
    costAlertMaxAmount: 700,
    costAlertPctThreshold: 5,
    createdAt: '2026-11-03T11:30:00.000Z',
    updatedAt: '2026-11-10T11:30:00.000Z',
  },
  {
    id: 'GP-003',
    commonProductId: 'INV-002',
    name: 'Anthurium Pink Flamingo',
    sku: 'GN-IN-024',
    categoryId: 'cat-indoor',
    subcategoryId: 'sub-anthurium',
    variety: 'Flowering Spathe Hybrid',
    size: '14 inch pot',
    availableColors: ['Flamingo Pink', 'Crimson Red', 'Pure White'],
    description:
      'Long-blooming tabletop anthurium acclimatized in cocopeat-perlite mix with 4-6 active spathes per plant.',
    price: 650,
    availability: 'In Stock',
    tags: ['flowering', 'tabletop', 'gift', 'indoor'],
    images: [
      { id: 'img-gp3-1', dataUrl: indoorPlantsImg, caption: 'Pink Flowering Specimen', isCover: true },
      { id: 'img-gp3-2', dataUrl: ceramicPlantersImg, caption: 'With Designer Pot', isCover: false },
    ],
    manualBrochureIds: ['BR-002'],
    showroomStock: 1,
    warehouseStock: 2,
    minStockThreshold: 5,
    unit: 'pots',
    createdAt: '2026-11-04T09:45:00.000Z',
    updatedAt: '2026-11-11T08:00:00.000Z',
  },
  {
    id: 'GP-004',
    name: 'Succulents & Cacti Assortment',
    sku: 'GN-SC-109',
    categoryId: 'cat-cacti',
    subcategoryId: 'sub-succulents',
    variety: 'Echeveria Rosette & Golden Barrel',
    size: '3-5 inch mini pots',
    availableColors: ['Sage Green', 'Dusty Rose', 'Burgundy Black'],
    description:
      'Sun-loving desk and windowsill succulent assortment potted in breathable terracotta and sage stoneware.',
    price: 380,
    availability: 'In Stock',
    tags: ['succulents', 'cactus', 'desk', 'gifting', 'low-water'],
    images: [
      { id: 'img-gp4-1', dataUrl: succulentsImg, caption: 'Assorted Tray of 7', isCover: true },
    ],
    manualBrochureIds: ['BR-002'],
    createdAt: '2026-11-05T13:20:00.000Z',
    updatedAt: '2026-11-11T10:15:00.000Z',
  },
  {
    id: 'GP-005',
    name: 'Ficus Microcarpa Specimen Bonsai',
    sku: 'GN-BN-007',
    categoryId: 'cat-bonsai',
    subcategoryId: 'sub-indoor-bonsai',
    variety: 'Aged Exposed Root Ficus',
    size: '16 inch tray · 22 inch height',
    availableColors: ['Deep Forest Canopy'],
    description:
      'Hand-trained bonsai specimen with sculpted aerial roots and live moss ground cover in glazed rectangular stoneware tray.',
    price: 4800,
    availability: 'Made to Order',
    tags: ['bonsai', 'luxury', 'living-art', 'collector'],
    images: [
      { id: 'img-gp5-1', dataUrl: bonsaiImg, caption: 'Glazed Tray View', isCover: true },
    ],
    manualBrochureIds: ['BR-002'],
    createdAt: '2026-11-06T15:00:00.000Z',
    updatedAt: '2026-11-11T16:10:00.000Z',
  },
  {
    id: 'GP-006',
    name: 'Pink Water Lily & Lotus Bowl',
    sku: 'GN-WP-015',
    categoryId: 'cat-water',
    subcategoryId: 'sub-water-lily',
    variety: 'Miniature Hardy Nymphaea',
    size: '24 inch charcoal bowl',
    availableColors: ['Blush Pink', 'Ivory Lotus'],
    description:
      'Complete courtyard water-garden centerpiece featuring hardy miniature water lilies in a wide basalt stoneware basin.',
    price: 5400,
    availability: 'Seasonal',
    tags: ['water-plant', 'lotus', 'patio', 'courtyard', 'bowl'],
    images: [
      { id: 'img-gp6-1', dataUrl: waterLotusImg, caption: 'Patio Water Bowl', isCover: true },
    ],
    manualBrochureIds: ['BR-003'],
    showroomStock: 0,
    warehouseStock: 2,
    minStockThreshold: 4,
    unit: 'bowls',
    createdAt: '2026-11-07T10:00:00.000Z',
    updatedAt: '2026-11-12T09:00:00.000Z',
  },
  {
    id: 'GP-007',
    name: 'Architectural Bamboo & FRP Screening Planter',
    sku: 'SUP-B-301',
    categoryId: 'cat-bamboo',
    subcategoryId: 'sub-decorative-bamboo',
    variety: 'Golden Bamboo + Anthracite FRP',
    size: '28 inch FRP trough · 6 ft canes',
    availableColors: ['Anthracite Charcoal', 'Sandstone'],
    description:
      'UV-stabilized lightweight fiberglass terrace planter paired with dense golden screening bamboo for villa balconies.',
    price: 3800,
    availability: 'In Stock',
    tags: ['bamboo', 'frp', 'screening', 'terrace', 'outdoor'],
    images: [
      { id: 'img-gp7-1', dataUrl: outdoorPotsImg, caption: 'Terrace Screening Set', isCover: true },
    ],
    manualBrochureIds: ['BR-003'],
    createdAt: '2026-11-08T11:00:00.000Z',
    updatedAt: '2026-11-12T12:00:00.000Z',
  },
  {
    id: 'GP-008',
    name: 'River Pebbles & Basalt Stepping Pavers',
    sku: 'TS-MAT-01',
    categoryId: 'cat-stones',
    subcategoryId: 'sub-pebbles',
    variety: 'Tumbled River Cobble & Honed Basalt',
    size: '25 kg bags · 24x12 inch pavers',
    availableColors: ['Jet Black', 'Quartz White', 'Warm Pine Mulch'],
    description:
      'Washed natural river pebbles, crystalline white quartz gravel, and anti-slip honed basalt stepping pavers for Zen paths.',
    price: 850,
    availability: 'In Stock',
    tags: ['pebbles', 'stones', 'basalt', 'mulch', 'pathway'],
    images: [
      { id: 'img-gp8-1', dataUrl: landscapeMaterialsImg, caption: 'Material Board Sample', isCover: true },
    ],
    manualBrochureIds: ['BR-004'],
    showroomStock: 10,
    warehouseStock: 24,
    minStockThreshold: 8,
    unit: 'bags',
    hsnCode: '2517',
    createdAt: '2026-11-09T14:00:00.000Z',
    updatedAt: '2026-11-12T14:30:00.000Z',
  },
  {
    id: 'GP-009',
    name: 'Aglaonema Green',
    sku: 'AG-GRN-01',
    categoryId: 'cat-indoor',
    subcategoryId: 'sub-aglaonema',
    variety: 'Silver Bay / Emerald Foliage',
    size: 'Medium (10 inch)',
    availableColors: ['Green', 'Silver Variegated'],
    description:
      'Shade-tolerant indoor foliage plant created directly from supplier purchase invoice; product photography pending.',
    price: 550,
    supplierRate: 250,
    purchaseRate: 250,
    retailRate: 550,
    wholesaleRate: 400,
    gstPercent: 0,
    taxInclusive: true,
    approvalStatus: 'Draft',
    isHidden: true,
    variants: [
      {
        id: 'var-gp9-1',
        size: 'Medium (10 inch)',
        color: 'Green',
        variety: 'Emerald Foliage',
        supplierRate: 250,
        purchaseRate: 265,
        retailRate: 550,
        wholesaleRate: 400,
        showroomStock: 8,
        warehouseStock: 12,
        gstPercent: 0,
        taxInclusive: true,
      },
    ],
    supplierMappings: [
      {
        id: 'supmap-gp9-1',
        supplierName: 'Flora Wholesale Nursery',
        supplierCode: 'AG-GRN-01',
        supplierRate: 250,
        currency: 'INR',
        lastUpdatedAt: '2026-11-10T11:00:00.000Z',
        notes: 'Created from purchase invoice without image',
      },
    ],
    availability: 'In Stock',
    tags: ['indoor', 'aglaonema', 'shade-tolerant', 'needs-photo'],
    images: [],
    manualBrochureIds: [],
    showroomStock: 8,
    warehouseStock: 12,
    minStockThreshold: 5,
    unit: 'pots',
    hsnCode: '0602',
    lastPurchaseRate: 250,
    lastLandedCost: 265,
    lastSupplierName: 'Flora Wholesale Nursery',
    lastPurchaseDate: '2026-11-10',
    costAlertEnabled: true,
    costBaselineRate: 250,
    costAlertMaxAmount: 280,
    costAlertPctThreshold: 10,
    createdAt: '2026-11-10T11:00:00.000Z',
    updatedAt: '2026-11-10T11:00:00.000Z',
  },
];

export const INITIAL_BROCHURE_SCOPE_LINKS: BrochureScopeLink[] = [
  {
    brochureId: 'BR-001',
    categoryIds: ['cat-pots'],
    subcategoryIds: ['sub-ceramic', 'sub-large-planters'],
    productIds: ['GP-002'],
  },
  {
    brochureId: 'BR-002',
    categoryIds: ['cat-indoor'],
    subcategoryIds: ['sub-zamia', 'sub-anthurium', 'sub-succulents'],
    productIds: ['GP-001', 'GP-003', 'GP-004'],
  },
  {
    brochureId: 'BR-003',
    categoryIds: ['cat-outdoor', 'cat-bamboo'],
    subcategoryIds: ['sub-fiber', 'sub-large-planters', 'sub-decorative-bamboo'],
    productIds: ['GP-002', 'GP-006', 'GP-007'],
  },
  {
    brochureId: 'BR-004',
    categoryIds: ['cat-stones', 'cat-potting'],
    subcategoryIds: ['sub-pebbles', 'sub-decorative-stones', 'sub-soil-mix'],
    productIds: ['GP-008'],
  },
];

export const INITIAL_GALLERY_SHARES: CustomerCollectionShare[] = [
  {
    id: 'COL-001',
    shareCode: 'meena-patio-nov26',
    customerName: 'Meena',
    customerMobile: '9740055667',
    projectName: 'Villa Fernwood Terrace Garden',
    linkedRequirementId: 'REQ-004',
    productIds: ['GP-001', 'GP-002', 'GP-003'],
    brochurePageRefs: [
      { brochureId: 'BR-001', brochureTitle: 'Premium Ceramic Planters', pageNumber: 12 },
      { brochureId: 'BR-002', brochureTitle: 'Indoor Plants Collection', pageNumber: 1 },
    ],
    includePrices: true,
    channel: 'WhatsApp',
    selectedByCustomerProductIds: ['GP-002', 'GP-003'],
    syncedToRequirementsAt: '2026-11-10T12:15:00.000Z',
    notes: 'Shared indoor planters + flowering plants curated for terrace nook.',
    sharedAt: '2026-11-10T10:30:00.000Z',
  },
  {
    id: 'COL-002',
    shareCode: 'arun-ceramic-lookbook',
    customerName: 'Arun',
    customerMobile: '9876543210',
    linkedRequirementId: 'REQ-001',
    productIds: ['GP-001', 'GP-002'],
    brochurePageRefs: [
      { brochureId: 'BR-001', brochureTitle: 'Premium Ceramic Planters', pageNumber: 1 },
    ],
    includePrices: false,
    channel: 'Shareable Link',
    selectedByCustomerProductIds: ['GP-002'],
    notes: 'Sent ceramic finish comparison without pricing.',
    sharedAt: '2026-11-11T15:20:00.000Z',
  },
];

export function loadGalleryCategories(): GalleryCategory[] {
  try {
    const raw = localStorage.getItem(GALLERY_CATEGORIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_GALLERY_CATEGORIES;
}

export function saveGalleryCategories(data: GalleryCategory[]): void {
  try {
    localStorage.setItem(GALLERY_CATEGORIES_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function normalizeGalleryProduct(p: GalleryProduct): GalleryProduct {
  const retail = p.retailRate ?? p.price;
  return {
    ...p,
    price: retail,
    retailRate: retail,
    approvalStatus: p.approvalStatus || 'Published',
    gstPercent: p.gstPercent ?? 5,
    taxInclusive: p.taxInclusive ?? true,
    variants: p.variants || [],
    supplierMappings: p.supplierMappings || [],
    sourceBrochures: p.sourceBrochures || [],
    showroomStock: p.showroomStock ?? 4,
    warehouseStock: p.warehouseStock ?? 8,
    minStockThreshold: p.minStockThreshold ?? 4,
    unit: p.unit || 'pcs',
  };
}

export function loadGalleryProducts(): GalleryProduct[] {
  try {
    const raw = localStorage.getItem(GALLERY_PRODUCTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(normalizeGalleryProduct);
      }
    }
  } catch {
    // fallback
  }
  return INITIAL_GALLERY_PRODUCTS.map(normalizeGalleryProduct);
}

export function saveGalleryProducts(data: GalleryProduct[]): void {
  try {
    const serialized = JSON.stringify(data);
    const prevRaw = localStorage.getItem(GALLERY_PRODUCTS_STORAGE_KEY);
    if (prevRaw === serialized) return;
    localStorage.setItem(GALLERY_PRODUCTS_STORAGE_KEY, serialized);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gn-products-updated'));
    }
  } catch {
    // ignore
  }
}

export function loadBrochureScopeLinks(): BrochureScopeLink[] {
  try {
    const raw = localStorage.getItem(GALLERY_BROCHURE_LINKS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_BROCHURE_SCOPE_LINKS;
}

export function saveBrochureScopeLinks(data: BrochureScopeLink[]): void {
  try {
    localStorage.setItem(GALLERY_BROCHURE_LINKS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function loadGalleryShares(): CustomerCollectionShare[] {
  try {
    const raw = localStorage.getItem(GALLERY_SHARES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_GALLERY_SHARES;
}

export function saveGalleryShares(data: CustomerCollectionShare[]): void {
  try {
    localStorage.setItem(GALLERY_SHARES_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

/**
 * Computes all matching brochures for a GalleryProduct via:
 * 1) Explicit product.manualBrochureIds
 * 2) BrochureScopeLink matching categoryId, subcategoryId, or productId
 */
export function getMatchingBrochuresForProduct(
  product: Pick<GalleryProduct, 'id' | 'categoryId' | 'subcategoryId' | 'manualBrochureIds'>,
  allBrochures: Brochure[],
  scopeLinks: BrochureScopeLink[]
): { brochure: Brochure; matchReasons: string[] }[] {
  const results: { brochure: Brochure; matchReasons: string[] }[] = [];

  allBrochures.forEach((brochure) => {
    const reasons: string[] = [];
    if (product.manualBrochureIds.includes(brochure.id)) {
      reasons.push('Product Link');
    }
    const link = scopeLinks.find((l) => l.brochureId === brochure.id);
    if (link) {
      if (link.productIds.includes(product.id) && !reasons.includes('Product Link')) {
        reasons.push('Product Link');
      }
      if (link.categoryIds.includes(product.categoryId)) {
        reasons.push('Category Match');
      }
      if (link.subcategoryIds.includes(product.subcategoryId)) {
        reasons.push('Subcategory Match');
      }
    }
    if (reasons.length > 0) {
      results.push({ brochure, matchReasons: reasons });
    }
  });

  return results;
}

/**
 * Adds customer-selected GalleryProducts directly to Customer Requirements (gn_customer_requirements_v1)
 * preserving product photos, specifications, optional price range, and matching brochure source.
 */
export function syncGalleryCollectionToRequirements(params: {
  customerName: string;
  customerMobile: string;
  projectName?: string;
  linkedRequirementId?: string;
  products: GalleryProduct[];
  selectedImageIdsByProduct?: Record<string, string[]>;
  selectedVariantsByProduct?: Record<string, { size: string; color: string }>;
  customPricesByProduct?: Record<string, number>;
  allBrochures: Brochure[];
  scopeLinks: BrochureScopeLink[];
}): string {
  const existing = loadRequirements();
  const now = new Date().toISOString();

  const newItems: RequirementProductItem[] = params.products.map((prod, idx) => {
    const chosenIds = params.selectedImageIdsByProduct?.[prod.id];
    const chosenImages =
      chosenIds && chosenIds.length > 0
        ? prod.images.filter((im) => chosenIds.includes(im.id))
        : [];
    const cover =
      chosenImages[0] || prod.images.find((i) => i.isCover) || prod.images[0];
    const referencePhotos =
      chosenImages.length > 0
        ? chosenImages.map((im) => im.dataUrl).filter(Boolean)
        : cover?.dataUrl
        ? [cover.dataUrl]
        : [];

    const matchedBrochures = getMatchingBrochuresForProduct(
      prod,
      params.allBrochures,
      params.scopeLinks
    );
    const sourceBrochure = prod.sourceBrochures?.[0];
    const primaryBrochure =
      (sourceBrochure
        ? params.allBrochures.find((b) => b.id === sourceBrochure.brochureId)
        : undefined) || matchedBrochures[0]?.brochure;

    const chosenVar = params.selectedVariantsByProduct?.[prod.id];
    const matchedVariant = chosenVar
      ? prod.variants?.find(
          (v) =>
            (!chosenVar.size || v.size === chosenVar.size) &&
            (!chosenVar.color || v.color === chosenVar.color)
        )
      : undefined;

    const customPrice = params.customPricesByProduct?.[prod.id];
    const price =
      customPrice ??
      matchedVariant?.retailRate ??
      prod.retailRate ??
      prod.price ??
      0;

    return {
      id: `item-gal-${Date.now()}-${idx}`,
      productName: prod.name,
      size: chosenVar?.size || prod.size || 'Standard',
      color: chosenVar?.color || prod.availableColors[0] || '',
      variety: prod.variety || '',
      quantity: 1,
      minBudget: price ? Math.round(price * 0.9) : 0,
      maxBudget: price ? Math.round(price * 1.15) : 0,
      referencePhotos,
      status: 'Pending',
      supplierName: prod.supplierMappings?.[0]?.supplierName,
      quotedPrice: price || undefined,
      notes: `Added from Product Gallery (${prod.sku})${
        prod.commonProductId ? ` · POS ID: ${prod.commonProductId}` : ''
      }`,
      activityLog: [{ status: 'Pending', timestamp: now }],
      brochureSource: primaryBrochure
        ? {
            brochureId: primaryBrochure.id,
            brochureTitle: primaryBrochure.title,
            supplierName: primaryBrochure.supplierName,
            pageNumber:
              sourceBrochure?.pageNumber ||
              primaryBrochure.pages[0]?.pageNumber ||
              1,
            selectionId: `GAL-${prod.id}`,
            croppedImage: cover?.dataUrl,
            purchaseStatus: 'Requested',
          }
        : undefined,
    };
  });

  let targetReq = params.linkedRequirementId
    ? existing.find((r) => r.id === params.linkedRequirementId)
    : undefined;

  if (!targetReq && params.customerMobile) {
    targetReq = existing.find(
      (r) =>
        r.mobileNumber === params.customerMobile &&
        r.customerName.toLowerCase() === params.customerName.trim().toLowerCase()
    );
  }

  if (targetReq) {
    const updated = existing.map((r) => {
      if (r.id !== targetReq!.id) return r;
      const existingNames = new Set(r.items.map((i) => i.productName.toLowerCase()));
      const filteredNew = newItems.filter(
        (ni) => !existingNames.has(ni.productName.toLowerCase())
      );
      return {
        ...r,
        items: [...r.items, ...(filteredNew.length > 0 ? filteredNew : newItems)],
      };
    });
    saveRequirements(updated);
    return targetReq.id;
  }

  const nextNum =
    existing.reduce((max, r) => {
      const m = r.id.match(/REQ-(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0) + 1;
  const newReqId = `REQ-${String(nextNum).padStart(3, '0')}`;

  const createdReq: CustomerRequirement = {
    id: newReqId,
    customerName: params.customerName.trim(),
    mobileNumber: params.customerMobile.trim(),
    requiredBy: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    priority: 'Normal',
    followUpReminderDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    notes: params.projectName
      ? `Gallery selection for project: ${params.projectName}`
      : 'Created from Product Gallery Customer Collection.',
    createdAt: now,
    items: newItems,
  };

  saveRequirements([createdReq, ...existing]);
  return newReqId;
}

/**
 * Duplicate Detection: Matches candidate extracted products against existing master catalogue
 * by SKU, supplier code, or normalized name similarity.
 */
export function findDuplicateGalleryProduct(
  candidate: { name: string; code: string; size?: string },
  existingProducts: GalleryProduct[]
): { product: GalleryProduct; reason: string } | null {
  const normCode = candidate.code.trim().toLowerCase();
  const normName = candidate.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');

  if (normCode) {
    const bySku = existingProducts.find(
      (p) =>
        p.sku.trim().toLowerCase() === normCode ||
        (p.supplierMappings || []).some(
          (m) => (m.supplierCode || '').trim().toLowerCase() === normCode
        )
    );
    if (bySku) {
      return { product: bySku, reason: `Matched SKU / Supplier Code (${candidate.code})` };
    }
  }

  if (normName.length >= 3) {
    const byName = existingProducts.find((p) => {
      const existingNorm = p.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');
      return (
        existingNorm === normName ||
        (existingNorm.length >= 5 &&
          (existingNorm.includes(normName) || normName.includes(existingNorm)))
      );
    });
    if (byName) {
      return { product: byName, reason: `Similar Name (${byName.name})` };
    }
  }

  return null;
}

/**
 * Matches AI-suggested main category & subcategory names against dynamic GalleryCategory[]
 */
export function findCategoryMatchForExtracted(
  mainName: string,
  subName: string,
  categories: GalleryCategory[]
): { categoryId: string; subcategoryId: string; matchedExact: boolean } {
  const mNorm = mainName.trim().toLowerCase();
  const sNorm = subName.trim().toLowerCase();

  let matchedCat = categories.find(
    (c) =>
      c.name.toLowerCase() === mNorm ||
      (mNorm && (c.name.toLowerCase().includes(mNorm) || mNorm.includes(c.name.toLowerCase())))
  );

  // Also check if subcategory name uniquely identifies a parent category
  if (!matchedCat && sNorm) {
    matchedCat = categories.find((c) =>
      c.subcategories.some(
        (s) =>
          s.name.toLowerCase() === sNorm ||
          s.name.toLowerCase().includes(sNorm) ||
          sNorm.includes(s.name.toLowerCase())
      )
    );
  }

  if (!matchedCat) {
    const fallbackCat = categories[0];
    return {
      categoryId: fallbackCat?.id || '',
      subcategoryId: fallbackCat?.subcategories[0]?.id || '',
      matchedExact: false,
    };
  }

  const matchedSub = matchedCat.subcategories.find(
    (s) =>
      s.name.toLowerCase() === sNorm ||
      (sNorm && (s.name.toLowerCase().includes(sNorm) || sNorm.includes(s.name.toLowerCase())))
  );

  return {
    categoryId: matchedCat.id,
    subcategoryId: matchedSub?.id || matchedCat.subcategories[0]?.id || '',
    matchedExact: Boolean(matchedSub),
  };
}

/**
 * Crops an individual product photo from a rendered brochure page image using 0..100 coordinates.
 */
export function cropProductImageFromPage(
  pageImageUrl: string,
  cropBox?: ExtractedCropBox
): Promise<string> {
  return new Promise((resolve) => {
    if (!pageImageUrl) {
      resolve('');
      return;
    }
    if (!cropBox || cropBox.width <= 0 || cropBox.height <= 0) {
      resolve(pageImageUrl);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const sx = Math.max(0, Math.min(0.95, cropBox.x / 100)) * img.width;
        const sy = Math.max(0, Math.min(0.95, cropBox.y / 100)) * img.height;
        const sw = Math.max(40, Math.min(img.width - sx, (cropBox.width / 100) * img.width));
        const sh = Math.max(40, Math.min(img.height - sy, (cropBox.height / 100) * img.height));

        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(sw, sh));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(sw * scale));
        canvas.height = Math.max(1, Math.round(sh * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(pageImageUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      } catch {
        resolve(pageImageUrl);
      }
    };
    img.onerror = () => resolve(pageImageUrl);
    img.src = pageImageUrl;
  });
}
