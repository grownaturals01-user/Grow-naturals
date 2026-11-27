import {
  CustomerFieldProductItem,
  LandscapingProject,
  MaterialProcurementItem,
  QuotationLineItem,
} from '../types/landscaping';

export interface MaterialStockItem {
  id: string;
  name: string;
  category:
    | 'Grass Sod'
    | 'Soil & Manure'
    | 'Plants & Trees'
    | 'Hardscape & Stone'
    | 'Pipes & Irrigation';
  spec?: string;
  size?: string;
  color?: string;
  variety?: string;
  sourceQuotationItemId?: string;
  revisionCode?: string;
  quantityAllocated: number;
  quantityUsed: number;
  unit: string;
  source: 'Warehouse Stock' | 'External Farm Purchase' | 'Showroom Inventory';
  unitRate: number;
  wastagePercent: number;
  status: 'In Stock' | 'Partially Used' | 'Fully Installed' | 'Pending Delivery';
}

export const mapMaterialStockCategory = (text: string): MaterialStockItem['category'] => {
  const lower = text.toLowerCase();
  if (lower.includes('turf') || lower.includes('sod') || lower.includes('grass')) {
    return 'Grass Sod';
  }
  if (
    lower.includes('soil') ||
    lower.includes('compost') ||
    lower.includes('manure') ||
    lower.includes('fertilizer')
  ) {
    return 'Soil & Manure';
  }
  if (lower.includes('pipe') || lower.includes('sprinkler') || lower.includes('irrigation')) {
    return 'Pipes & Irrigation';
  }
  if (
    lower.includes('stone') ||
    lower.includes('paver') ||
    lower.includes('hardscape') ||
    lower.includes('pot') ||
    lower.includes('planter') ||
    lower.includes('pebble')
  ) {
    return 'Hardscape & Stone';
  }
  return 'Plants & Trees';
};

export const buildInitialMaterialItems = (
  project: LandscapingProject
): MaterialStockItem[] => {
  const proc = project.step4Planning?.procurementPlan || [];
  if (proc.length > 0) {
    return proc.map((item) => {
      const matchedProd = project.productSelections?.find(
        (ps) => ps.name.toLowerCase() === item.name.toLowerCase()
      );
      const matchedField = project.customerFieldProducts?.find(
        (cf) =>
          (item.sourceQuotationItemId &&
            cf.sourceQuotationItemId === item.sourceQuotationItemId) ||
          cf.name.toLowerCase() === item.name.toLowerCase()
      );
      const qty = Number(item.quantity) || 1;
      const derivedRate =
        item.unitRate ??
        matchedField?.unitPrice ??
        matchedProd?.estimatedRate ??
        (item.estimatedCost && qty > 0 ? Math.round(item.estimatedCost / qty) : 450);

      // Parse used qty from supplierNotes if saved as "Category · Used 10 Nos"
      let parsedUsed = item.status === 'Delivered' ? qty : 0;
      const usedMatch = item.supplierNotes?.match(/Used\s+(\d+(?:\.\d+)?)/i);
      if (usedMatch) {
        parsedUsed = Number(usedMatch[1]) || 0;
      }

      return {
        id: item.id,
        name: item.name,
        category: mapMaterialStockCategory(
          `${item.name} ${item.spec || ''} ${item.supplierNotes || ''}`
        ),
        spec: item.spec || matchedField?.spec || matchedProd?.spec,
        size: item.size || matchedField?.size,
        color: item.color || matchedField?.color,
        variety: item.variety || matchedField?.variety,
        sourceQuotationItemId:
          item.sourceQuotationItemId || matchedField?.sourceQuotationItemId,
        revisionCode: item.revisionCode || matchedField?.revisionCode,
        quantityAllocated: qty,
        quantityUsed: parsedUsed,
        unit: item.unit || 'Nos',
        source:
          item.source === 'Nursery Stock'
            ? 'Warehouse Stock'
            : 'External Farm Purchase',
        unitRate: derivedRate,
        wastagePercent: 1.0,
        status:
          item.status === 'Delivered'
            ? 'In Stock'
            : item.status === 'Allocated'
            ? 'In Stock'
            : 'Pending Delivery',
      };
    });
  }

  if (project.productSelections && project.productSelections.length > 0) {
    return project.productSelections.map((prod) => ({
      id: prod.id,
      name: prod.name,
      category: mapMaterialStockCategory(`${prod.category} ${prod.name}`),
      spec: prod.spec,
      quantityAllocated: prod.quantity,
      quantityUsed: 0,
      unit: prod.unit,
      source: 'External Farm Purchase',
      unitRate: prod.estimatedRate || 450,
      wastagePercent: 1.0,
      status: 'In Stock',
    }));
  }

  if (project.convertedFromEnquiryId) {
    return [];
  }

  return [
    {
      id: 'mat-1',
      name: 'Bermuda Selection 1 Natural Sod',
      category: 'Grass Sod',
      quantityAllocated: 2200,
      quantityUsed: 1800,
      unit: 'sq.ft',
      source: 'External Farm Purchase',
      unitRate: 42,
      wastagePercent: 1.8,
      status: 'Partially Used',
    },
    {
      id: 'mat-2',
      name: 'Agricultural Red Loam Topsoil',
      category: 'Soil & Manure',
      quantityAllocated: 120,
      quantityUsed: 120,
      unit: 'cu.ft',
      source: 'Warehouse Stock',
      unitRate: 350,
      wastagePercent: 2.1,
      status: 'Fully Installed',
    },
    {
      id: 'mat-3',
      name: 'Organic Vermicompost & Cow Dung Manure',
      category: 'Soil & Manure',
      quantityAllocated: 25,
      quantityUsed: 25,
      unit: 'bags (50kg)',
      source: 'Warehouse Stock',
      unitRate: 600,
      wastagePercent: 0.5,
      status: 'Fully Installed',
    },
    {
      id: 'mat-4',
      name: 'Specimen Royal Foxtail Palms (10-12 ft)',
      category: 'Plants & Trees',
      quantityAllocated: 12,
      quantityUsed: 6,
      unit: 'nos',
      source: 'External Farm Purchase',
      unitRate: 4500,
      wastagePercent: 0,
      status: 'Partially Used',
    },
    {
      id: 'mat-5',
      name: 'Perimeter Flowering Shrubs & Golden Thuja',
      category: 'Plants & Trees',
      quantityAllocated: 120,
      quantityUsed: 40,
      unit: 'nos',
      source: 'Warehouse Stock',
      unitRate: 320,
      wastagePercent: 1.2,
      status: 'Partially Used',
    },
    {
      id: 'mat-6',
      name: 'Hunter Pop-up Sprinklers & Solenoid Kit',
      category: 'Pipes & Irrigation',
      quantityAllocated: 16,
      quantityUsed: 16,
      unit: 'nos',
      source: 'Showroom Inventory',
      unitRate: 2100,
      wastagePercent: 0,
      status: 'Fully Installed',
    },
    {
      id: 'mat-7',
      name: 'Kadappa Natural Flagstone Pathway Steppers',
      category: 'Hardscape & Stone',
      quantityAllocated: 75,
      quantityUsed: 20,
      unit: 'pieces',
      source: 'Showroom Inventory',
      unitRate: 450,
      wastagePercent: 2.5,
      status: 'Partially Used',
    },
  ];
};

export const stockItemsToProcurementPlan = (
  items: MaterialStockItem[]
): MaterialProcurementItem[] =>
  items.map((it) => ({
    id: it.id,
    name: it.name,
    quantity: it.quantityAllocated,
    unit: it.unit,
    source:
      it.source === 'Warehouse Stock'
        ? 'Nursery Stock'
        : 'External Vendor Purchase',
    estimatedCost: (Number(it.quantityAllocated) || 0) * (Number(it.unitRate) || 0),
    unitRate: Number(it.unitRate) || 0,
    spec: it.spec,
    size: it.size,
    color: it.color,
    variety: it.variety,
    sourceQuotationItemId: it.sourceQuotationItemId,
    revisionCode: it.revisionCode,
    status:
      it.status === 'In Stock' ||
      it.status === 'Partially Used' ||
      it.status === 'Fully Installed'
        ? 'Delivered'
        : 'Ordered',
    supplierNotes: `${it.category} · Used ${it.quantityUsed} ${it.unit}`,
  }));

export function mergeQuotationItemsIntoMaterialStock(
  project: LandscapingProject,
  chosenItems: Array<{
    item: QuotationLineItem;
    quantityOverride?: number;
    revisionCode?: string;
  }>
): {
  nextProcurementPlan: MaterialProcurementItem[];
  nextCustomerFieldProducts: CustomerFieldProductItem[];
  addedCount: number;
  updatedCount: number;
} {
  const today = new Date().toISOString().split('T')[0];

  // Seed procurement plan from current baseline if empty so existing stock items are preserved
  const existingPlan =
    project.step4Planning?.procurementPlan &&
    project.step4Planning.procurementPlan.length > 0
      ? [...project.step4Planning.procurementPlan]
      : stockItemsToProcurementPlan(buildInitialMaterialItems(project));

  const nextCustomerField = [...(project.customerFieldProducts || [])];
  let addedCount = 0;
  let updatedCount = 0;

  chosenItems.forEach(({ item, quantityOverride, revisionCode }, idx) => {
    const qty = Math.max(0, Number(quantityOverride ?? item.quantity) || 0);
    const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
    const totalCost = qty * unitPrice;
    const stockCategory = mapMaterialStockCategory(
      `${item.category} ${item.name} ${item.spec || ''}`
    );

    // 1. Merge into Step 07 Materials & Stock (step4Planning.procurementPlan)
    const procIdx = existingPlan.findIndex(
      (p) =>
        (p.sourceQuotationItemId && p.sourceQuotationItemId === item.id) ||
        p.name.trim().toLowerCase() === item.name.trim().toLowerCase()
    );

    const procSource: MaterialProcurementItem['source'] =
      item.category === 'plants' ? 'Nursery Stock' : 'External Vendor Purchase';

    const procEntry: MaterialProcurementItem = {
      id:
        procIdx >= 0
          ? existingPlan[procIdx].id
          : `mat-q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      name: item.name,
      quantity: qty,
      unit: item.unit || 'Nos',
      source: procSource,
      estimatedCost: totalCost,
      unitRate: unitPrice,
      spec: item.spec || undefined,
      size: item.size || undefined,
      color: item.color || undefined,
      variety: item.variety || undefined,
      sourceQuotationItemId: item.id,
      revisionCode,
      status: 'Allocated',
      supplierNotes: `${stockCategory} · From ${revisionCode || 'Quotation'} · Used 0 ${item.unit || 'Nos'}`,
    };

    if (procIdx >= 0) {
      existingPlan[procIdx] = {
        ...existingPlan[procIdx],
        ...procEntry,
        quantity: qty > 0 ? qty : existingPlan[procIdx].quantity,
        estimatedCost:
          (qty > 0 ? qty : existingPlan[procIdx].quantity) * unitPrice,
      };
      updatedCount += 1;
    } else {
      existingPlan.push(procEntry);
      addedCount += 1;
    }

    // 2. Keep Customer Field list in sync as well
    const cfIdx = nextCustomerField.findIndex(
      (cf) =>
        cf.sourceQuotationItemId === item.id ||
        cf.name.trim().toLowerCase() === item.name.trim().toLowerCase()
    );
    if (cfIdx >= 0) {
      const existingCf = nextCustomerField[cfIdx];
      const nextQty = qty > 0 ? qty : existingCf.quantity;
      nextCustomerField[cfIdx] = {
        ...existingCf,
        sourceQuotationItemId: item.id,
        revisionCode: revisionCode || existingCf.revisionCode,
        category: item.category,
        spec: item.spec || existingCf.spec,
        size: item.size || existingCf.size,
        color: item.color || existingCf.color,
        variety: item.variety || existingCf.variety,
        unit: item.unit || existingCf.unit,
        unitPrice,
        quantity: nextQty,
        total: nextQty * unitPrice,
        movedAt: today,
      };
    } else {
      nextCustomerField.push({
        id: `cf-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        sourceQuotationItemId: item.id,
        revisionCode,
        category: item.category,
        name: item.name,
        spec: item.spec || '',
        size: item.size,
        color: item.color,
        variety: item.variety,
        quantity: qty,
        unit: item.unit || 'Nos',
        unitPrice,
        total: totalCost,
        movedAt: today,
        fieldStatus: 'Allocated',
      });
    }
  });

  return {
    nextProcurementPlan: existingPlan,
    nextCustomerFieldProducts: nextCustomerField,
    addedCount,
    updatedCount,
  };
}
