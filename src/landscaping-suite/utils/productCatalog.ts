import {
  LandscapingProject,
  ProductSelectionItem,
  QuotationLineItem,
} from '../types/landscaping';
import { DEFAULT_TURF_VARIETIES, getStoredTurfVarieties } from '../data/turfGrassVarieties';

export interface CatalogProductItem {
  id: string;
  name: string;
  category: QuotationLineItem['category'];
  spec: string;
  size: string;
  color: string;
  variety: string;
  unit: string;
  unitPrice: number;
  taxPercent: number;
  source:
    | 'Turf Catalog'
    | 'Nursery & Landscape Catalog'
    | 'Project Quotation'
    | 'Material Selection';
}

const BASE_LANDSCAPE_CATALOG: CatalogProductItem[] = [
  {
    id: 'cat-plumeria-alba',
    name: 'Specimen Plumeria Alba Tree',
    category: 'plants',
    spec: '7ft height, branched flowering frangipani specimen',
    size: '6-8 ft',
    color: 'Ivory White',
    variety: 'Plumeria Alba',
    unit: 'Nos',
    unitPrice: 6500,
    taxPercent: 0,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-areca-palm',
    name: 'Areca Palm Screening Clumps',
    category: 'plants',
    spec: '6ft bushy multi-stem screening palms',
    size: '4-6 ft',
    color: 'Natural Green',
    variety: 'Areca Golden Cane',
    unit: 'Nos',
    unitPrice: 950,
    taxPercent: 0,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-foxtail-palm',
    name: 'Foxtail Palm Avenue Specimen',
    category: 'plants',
    spec: '8-10ft clear trunk acclimatized nursery palm',
    size: '6-8 ft',
    color: 'Natural Green',
    variety: 'Foxtail Palm',
    unit: 'Nos',
    unitPrice: 4800,
    taxPercent: 0,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-ficus-panda',
    name: 'Ficus Panda Topiary Hedge',
    category: 'plants',
    spec: 'Dense clipped evergreen border shrub',
    size: '2-3 ft',
    color: 'Natural Green',
    variety: 'Ficus Panda',
    unit: 'Nos',
    unitPrice: 380,
    taxPercent: 0,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-bougainvillea-bush',
    name: 'Bougainvillea Dwarf Flowering Bush',
    category: 'plants',
    spec: 'Hardy sun-loving colorful flowering cluster',
    size: '2-3 ft',
    color: 'Magenta',
    variety: 'Dwarf Hybrid',
    unit: 'Nos',
    unitPrice: 260,
    taxPercent: 0,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-bird-of-paradise',
    name: 'Bird of Paradise Clump',
    category: 'plants',
    spec: 'Lush architectural tropical foliage plant',
    size: '3-4 ft',
    color: 'Natural Green',
    variety: 'Strelitzia Reginae',
    unit: 'Nos',
    unitPrice: 750,
    taxPercent: 0,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-frp-planter-24',
    name: 'FRP Contemporary Planter',
    category: 'pots',
    spec: '24 inch tall cylindrical UV-coated outdoor planter',
    size: '24 inch',
    color: 'Matte Black',
    variety: 'FRP Planter',
    unit: 'Nos',
    unitPrice: 3800,
    taxPercent: 18,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-ceramic-glazed-18',
    name: 'Ceramic Glazed Belly Pot',
    category: 'pots',
    spec: '18 inch kiln-fired frost-resistant outdoor pot',
    size: '18 inch',
    color: 'Ivory White',
    variety: 'Ceramic Glazed',
    unit: 'Nos',
    unitPrice: 2450,
    taxPercent: 18,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-terracotta-trough',
    name: 'Terracotta Rectangular Trough',
    category: 'pots',
    spec: 'Heavy-duty natural breathable clay planter trough',
    size: '12 inch',
    color: 'Terracotta',
    variety: 'Fired Clay',
    unit: 'Nos',
    unitPrice: 1350,
    taxPercent: 12,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-red-topsoil',
    name: 'Premium Red Topsoil',
    category: 'materials',
    spec: 'Screened agricultural red loam planting soil',
    size: '6 Ton Load',
    color: 'Red Laterite',
    variety: 'Screened Red Loam',
    unit: 'Truck',
    unitPrice: 18500,
    taxPercent: 5,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-river-sand',
    name: 'Washed River Sand',
    category: 'materials',
    spec: 'Cushion & aeration sub-base sand for sodding',
    size: '6 Ton Load',
    color: 'River Brown',
    variety: 'Washed Fine Sand',
    unit: 'Truck',
    unitPrice: 14000,
    taxPercent: 5,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-vermicompost',
    name: 'Organic Vermicompost',
    category: 'materials',
    spec: 'Enriched organic manure (25 kg / 50 kg bag)',
    size: '25 kg Bag',
    color: 'Dark Brown',
    variety: 'Enriched Organic',
    unit: 'Bags',
    unitPrice: 420,
    taxPercent: 5,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-kadappa-steppers',
    name: 'Kadappa Stone Steppers',
    category: 'materials',
    spec: '2ft x 1ft honed black pathway stepping slabs',
    size: '2ft x 1ft',
    color: 'Matte Black',
    variety: 'Honed Kadappa',
    unit: 'Pcs',
    unitPrice: 380,
    taxPercent: 18,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-river-pebbles',
    name: 'Polished River Pebbles',
    category: 'materials',
    spec: '30-50mm decorative garden mulch pebbles',
    size: '50 mm',
    color: 'Stone Grey',
    variety: 'Natural River Pebble',
    unit: 'Bags',
    unitPrice: 480,
    taxPercent: 18,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-drip-irrigation',
    name: 'Automated Drip Irrigation Kit',
    category: 'materials',
    spec: '16mm lateral line with timer & inline drippers',
    size: '16 mm',
    color: 'Matte Black',
    variety: 'Netafim Grade',
    unit: 'Set',
    unitPrice: 12500,
    taxPercent: 18,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-earthwork-labour',
    name: 'Site Earthwork & Soil Grading',
    category: 'labour',
    spec: 'Levelling, rotavating & topsoil grading crew',
    size: 'Full Day',
    color: '—',
    variety: 'Skilled Crew',
    unit: 'Man-days',
    unitPrice: 900,
    taxPercent: 18,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-turf-laying-labour',
    name: 'Turf Laying & Stone Masonry Team',
    category: 'labour',
    spec: 'Specialist sod laying & hardscape edging crew',
    size: 'Full Day',
    color: '—',
    variety: 'Specialist Team',
    unit: 'Man-days',
    unitPrice: 1050,
    taxPercent: 18,
    source: 'Nursery & Landscape Catalog',
  },
  {
    id: 'cat-nursery-transport',
    name: 'Nursery Stock Transport',
    category: 'transport',
    spec: 'Mini-truck nursery freight from farm to site',
    size: '14 ft Truck',
    color: '—',
    variety: 'Dedicated Trip',
    unit: 'Trips',
    unitPrice: 3200,
    taxPercent: 18,
    source: 'Nursery & Landscape Catalog',
  },
];

export function mapSelectionCategoryToBoqCategory(
  cat: ProductSelectionItem['category'] | string
): QuotationLineItem['category'] {
  if (cat === 'Pots & Planters') return 'pots';
  if (cat === 'Soil & Fertilizers' || cat === 'Hardscape Elements') return 'materials';
  return 'plants';
}

export function mapBoqCategoryToSelectionCategory(
  cat: QuotationLineItem['category'] | string
): ProductSelectionItem['category'] {
  if (cat === 'pots') return 'Pots & Planters';
  if (cat === 'materials') return 'Hardscape Elements';
  if (cat === 'plants') return 'Plants';
  return 'Brochure Items';
}

export function buildWorkspaceProductCatalog(
  allProjects: LandscapingProject[] = [],
  currentProject?: LandscapingProject
): CatalogProductItem[] {
  const byName = new Map<string, CatalogProductItem>();

  const upsert = (item: CatalogProductItem, preferNewerMetadata = false) => {
    const key = item.name.trim().toLowerCase();
    if (!key) return;
    const existing = byName.get(key);
    if (!existing) {
      byName.set(key, item);
      return;
    }
    byName.set(key, {
      ...existing,
      category: preferNewerMetadata ? item.category : existing.category,
      spec: existing.spec || item.spec,
      size: preferNewerMetadata && item.size ? item.size : existing.size || item.size,
      color: preferNewerMetadata && item.color ? item.color : existing.color || item.color,
      variety: preferNewerMetadata && item.variety ? item.variety : existing.variety || item.variety,
      unit: preferNewerMetadata && item.unit ? item.unit : existing.unit || item.unit,
      unitPrice:
        preferNewerMetadata && item.unitPrice > 0
          ? item.unitPrice
          : existing.unitPrice > 0
          ? existing.unitPrice
          : item.unitPrice,
      taxPercent: existing.taxPercent || item.taxPercent,
    });
  };

  // 1. Curated nursery & landscape base catalog
  BASE_LANDSCAPE_CATALOG.forEach((item) => upsert(item));

  // 2. Turf & Grass Varieties (default + stored custom varieties)
  const storedTurfs = getStoredTurfVarieties();
  const turfs = storedTurfs.length > 0 ? storedTurfs : DEFAULT_TURF_VARIETIES;
  turfs.forEach((turf) => {
    upsert({
      id: `turf-${turf.id}`,
      name: turf.name,
      category: 'plants',
      spec: turf.spec || turf.shortDesc || `${turf.category} (${turf.sunlightRequirement})`,
      size: turf.category === 'Artificial Turf' ? 'Roll / Sq.Ft' : '1x1 ft Sod Roll',
      color: 'Natural Green',
      variety: turf.category,
      unit: 'Sq.Ft',
      unitPrice: Number(turf.pricePerSqFt) || 0,
      taxPercent: turf.category === 'Artificial Turf' ? 18 : 0,
      source: 'Turf Catalog',
    });
  });

  // 3. Project quotation items & material selections (currentProject last so its latest prices win)
  const orderedProjects = [
    ...allProjects.filter((p) => !currentProject || p.id !== currentProject.id),
    ...(currentProject ? [currentProject] : []),
  ];

  orderedProjects.forEach((proj) => {
    const isCurrent = Boolean(currentProject && proj.id === currentProject.id);

    (proj.productSelections || []).forEach((sel) => {
      const lower = sel.name.toLowerCase();
      upsert(
        {
          id: `sel-${sel.id}`,
          name: sel.name,
          category: mapSelectionCategoryToBoqCategory(sel.category),
          spec: sel.spec || sel.notes || sel.category,
          size: '',
          color: lower.includes('terracotta') ? 'Terracotta' : lower.includes('green') ? 'Natural Green' : '',
          variety: sel.category === 'Lawn & Turf' ? 'Turf Sod' : '',
          unit: sel.unit || 'Nos',
          unitPrice: Number(sel.estimatedRate) || 0,
          taxPercent: sel.category === 'Pots & Planters' || sel.category === 'Hardscape Elements' ? 18 : 0,
          source: 'Material Selection',
        },
        isCurrent
      );
    });

    const quoteSources: QuotationLineItem[][] = [
      proj.step3Quotation?.items || [],
      proj.lockedApprovedQuotation?.items || [],
      ...(proj.quotationRevisions || []).map((r) => r.items || []),
    ];

    quoteSources.forEach((items) => {
      items.forEach((qi) => {
        upsert(
          {
            id: `qi-${qi.id}`,
            name: qi.name,
            category: qi.category,
            spec: qi.spec || '',
            size: qi.size || '',
            color: qi.color || '',
            variety: qi.variety || '',
            unit: qi.unit || 'Nos',
            unitPrice: Number(qi.unitPrice) || 0,
            taxPercent: qi.category === 'plants' ? 0 : 18,
            source: 'Project Quotation',
          },
          isCurrent
        );
      });
    });
  });

  const usedIds = new Set<string>();
  return Array.from(byName.values()).map((item, idx) => {
    let uniqueId = item.id;
    if (usedIds.has(uniqueId)) {
      const slug = item.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 24);
      uniqueId = `${item.id}-${slug || idx}`;
      let counter = 2;
      while (usedIds.has(uniqueId)) {
        uniqueId = `${item.id}-${slug || idx}-${counter++}`;
      }
    }
    usedIds.add(uniqueId);
    return uniqueId === item.id ? item : { ...item, id: uniqueId };
  });
}

export function findCatalogProduct(
  catalog: CatalogProductItem[],
  nameOrId: string
): CatalogProductItem | undefined {
  const q = nameOrId.trim().toLowerCase();
  if (!q) return undefined;
  return catalog.find(
    (c) => c.id.toLowerCase() === q || c.name.trim().toLowerCase() === q
  );
}
