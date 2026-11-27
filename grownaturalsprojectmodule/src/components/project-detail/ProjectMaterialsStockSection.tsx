import React, { useState, useEffect, useMemo } from 'react';
import { LandscapingProject } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { formatCurrency } from '../../utils/calculations';
import {
  MaterialStockItem,
  buildInitialMaterialItems,
  mapMaterialStockCategory,
  stockItemsToProcurementPlan,
} from '../../utils/materialStockSync';
import {
  buildWorkspaceProductCatalog,
  findCatalogProduct,
} from '../../utils/productCatalog';
import { resolveProjectQuotations } from './ProjectQuotationsSection';
import { QuotationCustomerFieldAndExtraBilling } from './QuotationCustomerFieldAndExtraBilling';
import {
  CheckCircle2,
  Plus,
  Calculator,
  ChevronDown,
  ChevronUp,
  Layers,
  Sparkles,
} from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import { useCalculator } from '../../context/CalculatorContext';

interface ProjectMaterialsStockSectionProps {
  project: LandscapingProject;
}

export const ProjectMaterialsStockSection: React.FC<ProjectMaterialsStockSectionProps> = ({
  project,
}) => {
  const { projects, updateProject } = useProjects();
  const { openCalculator } = useCalculator();
  const currency = project.currency || '₹';

  const [items, setItems] = useState<MaterialStockItem[]>(() =>
    buildInitialMaterialItems(project)
  );

  useEffect(() => {
    setItems(buildInitialMaterialItems(project));
  }, [project, project.id, project.step4Planning?.procurementPlan, project.customerFieldProducts]);

  const syncProcurementPlan = (nextItems: MaterialStockItem[]) => {
    const mappedPlan = stockItemsToProcurementPlan(nextItems);
    updateProject({
      ...project,
      step4Planning: {
        ...project.step4Planning,
        procurementPlan: mappedPlan,
      },
      updatedAt: new Date().toISOString().split('T')[0],
    });
  };

  // ============================================================================
  // MOVED FROM STEP 03: SELECT QUOTATION PRODUCTS -> CUSTOMER FIELD & STOCK
  // ============================================================================
  const { revisions, approvedRevision, latestRevision } = useMemo(
    () => resolveProjectQuotations(project, projects),
    [project, projects]
  );

  const activeRevision = approvedRevision || latestRevision || null;
  const totalQuotationItemsCount = useMemo(() => {
    if (activeRevision?.items && activeRevision.items.length > 0) {
      return activeRevision.items.length;
    }
    return project.step3Quotation?.items?.length || 0;
  }, [activeRevision?.items, project.step3Quotation?.items]);

  const [showQuotationCustomerField, setShowQuotationCustomerField] = useState(true);

  // ============================================================================
  // DYNAMIC PRODUCT CATALOG FOR ADD / EDIT MATERIAL MODAL
  // ============================================================================
  const catalog = useMemo(
    () => buildWorkspaceProductCatalog(projects, project),
    [projects, project]
  );

  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MaterialStockItem | null>(null);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] =
    useState<MaterialStockItem['category']>('Grass Sod');
  const [formSpec, setFormSpec] = useState('');
  const [formSize, setFormSize] = useState('');
  const [formColor, setFormColor] = useState('');
  const [formVariety, setFormVariety] = useState('');
  const [formAllocated, setFormAllocated] = useState(100);
  const [formUsed, setFormUsed] = useState(0);
  const [formUnit, setFormUnit] = useState('sq.ft');
  const [formSource, setFormSource] =
    useState<MaterialStockItem['source']>('Warehouse Stock');
  const [formUnitRate, setFormUnitRate] = useState(50);
  const [formWastage, setFormWastage] = useState(1.5);
  const [formStatus, setFormStatus] = useState<MaterialStockItem['status']>('In Stock');
  const [autoFetchedLabel, setAutoFetchedLabel] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleFormNameChange = (val: string) => {
    setFormName(val);
    const matched = findCatalogProduct(catalog, val);
    if (matched) {
      setFormCategory(
        mapMaterialStockCategory(`${matched.category} ${matched.name} ${matched.spec}`)
      );
      setFormSpec(matched.spec || '');
      setFormSize(matched.size || '');
      setFormColor(matched.color || '');
      setFormVariety(matched.variety || '');
      setFormUnit(matched.unit || 'Nos');
      setFormUnitRate(Number(matched.unitPrice) || 50);
      setAutoFetchedLabel(matched.source);
    } else {
      setAutoFetchedLabel(null);
    }
  };

  const handleOpenAdd = () => {
    setFormName('');
    setFormCategory('Grass Sod');
    setFormSpec('');
    setFormSize('');
    setFormColor('');
    setFormVariety('');
    setFormAllocated(100);
    setFormUsed(0);
    setFormUnit('sq.ft');
    setFormSource('Warehouse Stock');
    setFormUnitRate(50);
    setFormWastage(1.5);
    setFormStatus('In Stock');
    setAutoFetchedLabel(null);
    setShowAddModal(true);
  };

  const handleOpenEdit = (item: MaterialStockItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormSpec(item.spec || '');
    setFormSize(item.size || '');
    setFormColor(item.color || '');
    setFormVariety(item.variety || '');
    setFormAllocated(item.quantityAllocated);
    setFormUsed(item.quantityUsed);
    setFormUnit(item.unit);
    setFormSource(item.source);
    setFormUnitRate(item.unitRate);
    setFormWastage(item.wastagePercent);
    setFormStatus(item.status);
    setAutoFetchedLabel(null);
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    const newItem: MaterialStockItem = {
      id: `mat-${Date.now()}`,
      name: formName.trim(),
      category: formCategory,
      spec: formSpec.trim() || undefined,
      size: formSize.trim() || undefined,
      color: formColor.trim() || undefined,
      variety: formVariety.trim() || undefined,
      quantityAllocated: Number(formAllocated) || 0,
      quantityUsed: Number(formUsed) || 0,
      unit: formUnit.trim() || 'Nos',
      source: formSource,
      unitRate: Number(formUnitRate) || 0,
      wastagePercent: Number(formWastage) || 0,
      status: formStatus,
    };
    setItems((prev) => {
      const next = [...prev, newItem];
      syncProcurementPlan(next);
      return next;
    });
    setShowAddModal(false);
    showToast('Material stock item added successfully');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !formName.trim()) return;
    setItems((prev) => {
      const next = prev.map((item) =>
        item.id === editingItem.id
          ? {
              ...item,
              name: formName.trim(),
              category: formCategory,
              spec: formSpec.trim() || undefined,
              size: formSize.trim() || undefined,
              color: formColor.trim() || undefined,
              variety: formVariety.trim() || undefined,
              quantityAllocated: Number(formAllocated) || 0,
              quantityUsed: Number(formUsed) || 0,
              unit: formUnit.trim() || 'Nos',
              source: formSource,
              unitRate: Number(formUnitRate) || 0,
              wastagePercent: Number(formWastage) || 0,
              status: formStatus,
            }
          : item
      );
      syncProcurementPlan(next);
      return next;
    });
    setEditingItem(null);
    showToast('Material stock item updated');
  };

  const handleDelete = (id: string) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== id);
      syncProcurementPlan(next);
      return next;
    });
    setDeleteItemId(null);
    showToast('Material stock item deleted');
  };

  const totalValueAllocated = items.reduce(
    (sum, item) => sum + item.quantityAllocated * item.unitRate,
    0
  );
  const totalValueUsed = items.reduce(
    (sum, item) => sum + item.quantityUsed * item.unitRate,
    0
  );
  const avgWastage =
    items.length > 0
      ? (items.reduce((s, i) => s + i.wastagePercent, 0) / items.length).toFixed(1)
      : '0.0';

  const highlightedStockItem = useMemo(() => {
    if (items.length === 0) return null;
    const turf = items.find((i) => i.category === 'Grass Sod');
    if (turf) return turf;
    return [...items].sort(
      (a, b) => b.quantityAllocated * b.unitRate - a.quantityAllocated * a.unitRate
    )[0];
  }, [items]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toast */}
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-neutral-200/90 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
            Step 07 · Materials &amp; Stock
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
            Materials &amp; Stock Inventory
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Move quotation products to Customer Field &amp; Stock, add extra products with separate customer billing, and manage warehouse stock &amp; wastage
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setShowQuotationCustomerField((prev) => !prev)}
            className="px-3.5 py-2 rounded-xl bg-[#E9F4ED] hover:bg-[#D6ECDF] text-[#143D2B] border border-[#CBE4D4] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span>
              Customer Field &amp; Separate Bill ({totalQuotationItemsCount})
            </span>
            {showQuotationCustomerField ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Material Item</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Allocated Stock Value
          </span>
          <div className="text-2xl font-black font-mono text-neutral-900">
            {formatCurrency(totalValueAllocated, currency)}
          </div>
          <span className="text-[10px] text-neutral-500">
            {items.length} material line items
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Installed On-Site Value
          </span>
          <div className="text-2xl font-black font-mono text-emerald-800">
            {formatCurrency(totalValueUsed, currency)}
          </div>
          <span className="text-[10px] text-emerald-700 font-medium">
            {totalValueAllocated > 0
              ? Math.round((totalValueUsed / totalValueAllocated) * 100)
              : 0}
            % utilization
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Average Wastage
          </span>
          <div className="text-2xl font-black font-mono text-emerald-800">
            {avgWastage}%
          </div>
          <span className="text-[10px] text-emerald-700 font-medium">
            Target &lt; 3% threshold
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            {highlightedStockItem?.category === 'Grass Sod'
              ? 'Primary Turf Grass'
              : 'Top Stock Item'}
          </span>
          <div className="text-sm font-black text-neutral-900 truncate">
            {highlightedStockItem ? highlightedStockItem.name : 'No items yet'}
          </div>
          <span className="text-[10px] text-neutral-500">
            {highlightedStockItem
              ? `${highlightedStockItem.quantityAllocated.toLocaleString()} ${highlightedStockItem.unit} allocated`
              : 'Select from Quotation or add stock'}
          </span>
        </div>
      </div>

      {/* MOVED FROM STEP 03: Customer Field Allocation & Extra Products Separate Billing */}
      {showQuotationCustomerField && (
        <QuotationCustomerFieldAndExtraBilling
          project={project}
          activeRevision={activeRevision}
          allRevisions={revisions}
          allProjects={projects}
          currency={currency}
          mode="both"
          standaloneStep7
          onSaveProjectUpdates={(patch) =>
            updateProject({
              ...project,
              ...patch,
              updatedAt: new Date().toISOString().split('T')[0],
            })
          }
          onNotify={showToast}
        />
      )}

      {/* Materials Table */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-neutral-200/90 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-base font-extrabold text-neutral-900">
            Project Material Inventory Items
          </h3>
          <span className="text-xs font-mono font-bold text-neutral-500">
            {items.length} Items Listed
          </span>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Material / Item</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Stock Source</th>
                <th className="py-3 px-4">Allocated / Used</th>
                <th className="py-3 px-4">Rate &amp; Value</th>
                <th className="py-3 px-4">Wastage</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-neutral-400">
                    No materials recorded. Select items from Quotation Products above or click &quot;Add Material Item&quot;.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const utilPct =
                    item.quantityAllocated > 0
                      ? Math.min(
                          100,
                          Math.round((item.quantityUsed / item.quantityAllocated) * 100)
                        )
                      : 0;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-neutral-50/80 transition-colors group"
                    >
                      <td className="py-3.5 px-4 font-bold text-neutral-900">
                        <div>{item.name}</div>
                        {item.spec && (
                          <div className="text-[11px] font-normal text-neutral-500">
                            {item.spec}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          <span className="text-[10px] text-neutral-400 font-normal">
                            Unit: {item.unit}
                          </span>
                          {item.revisionCode && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E9F2FC] text-[#184B8C] font-mono text-[9px] font-bold">
                              {item.revisionCode}
                            </span>
                          )}
                          {item.size && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[9px] font-semibold text-neutral-700">
                              {item.size}
                            </span>
                          )}
                          {item.color && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#FCF3E1] text-[9px] font-semibold text-[#7A5108]">
                              {item.color}
                            </span>
                          )}
                          {item.variety && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#E9F4ED] text-[9px] font-semibold text-[#17593A]">
                              {item.variety}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-[10px] font-bold text-neutral-700 border border-neutral-200 whitespace-nowrap">
                          {item.category}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-neutral-700 font-medium">
                        {item.source}
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold">
                        <div>
                          {item.quantityUsed} / {item.quantityAllocated} {item.unit}
                        </div>
                        <div className="w-24 bg-neutral-200 rounded-full h-1 mt-1 overflow-hidden">
                          <div
                            style={{ width: `${utilPct}%` }}
                            className="bg-emerald-600 h-full rounded-full"
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-neutral-900">
                        <div>
                          {formatCurrency(item.quantityAllocated * item.unitRate, currency)}
                        </div>
                        <span className="text-[10px] text-neutral-400 font-normal">
                          @{formatCurrency(item.unitRate, currency)}/{item.unit}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-neutral-600">
                        <span
                          className={
                            item.wastagePercent > 2.5 ? 'text-amber-800 font-bold' : ''
                          }
                        >
                          {item.wastagePercent}%
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                            item.status === 'Fully Installed'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : item.status === 'Partially Used'
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : item.status === 'In Stock'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <EditActionButton
                            onClick={() => handleOpenEdit(item)}
                            title="Edit material item"
                          />
                          <DeleteActionButton
                            onClick={() => setDeleteItemId(item.id)}
                            title="Delete material item"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT MATERIAL MODAL */}
      <AdaptiveModalShell
        isOpen={showAddModal || Boolean(editingItem)}
        onClose={() => {
          setShowAddModal(false);
          setEditingItem(null);
        }}
        title={editingItem ? 'Edit Material Item' : 'Add Material Stock Item'}
        subtitle="Select from All Products or enter custom specs — category, rate, size, color & variety auto-fill dynamically"
      >
        <form
          onSubmit={editingItem ? handleSaveEdit : handleSaveAdd}
          className="p-6 space-y-4"
        >
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-neutral-700">Item Name *</label>
              {autoFetchedLabel && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] text-[10px] font-bold">
                  <Sparkles className="w-3 h-3" />
                  Auto-filled from {autoFetchedLabel}
                </span>
              )}
            </div>
            <input
              type="text"
              required
              list="material-stock-product-catalog"
              value={formName}
              onChange={(e) => handleFormNameChange(e.target.value)}
              placeholder="e.g. Bermuda Selection 1 Sod, Red Topsoil, Foxtail Palm"
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
            <datalist id="material-stock-product-catalog">
              {catalog.map((prod) => (
                <option key={prod.id} value={prod.name}>
                  {prod.spec ? `${prod.spec} · ` : ''}
                  {prod.unit} ({formatCurrency(prod.unitPrice, currency)})
                </option>
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Category</label>
              <select
                value={formCategory}
                onChange={(e) =>
                  setFormCategory(e.target.value as MaterialStockItem['category'])
                }
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              >
                <option value="Grass Sod">Grass Sod</option>
                <option value="Soil & Manure">Soil &amp; Manure</option>
                <option value="Plants & Trees">Plants &amp; Trees</option>
                <option value="Hardscape & Stone">Hardscape &amp; Stone</option>
                <option value="Pipes & Irrigation">Pipes &amp; Irrigation</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Stock Source</label>
              <select
                value={formSource}
                onChange={(e) =>
                  setFormSource(e.target.value as MaterialStockItem['source'])
                }
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              >
                <option value="Warehouse Stock">Warehouse Stock</option>
                <option value="External Farm Purchase">External Farm Purchase</option>
                <option value="Showroom Inventory">Showroom Inventory</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Spec</label>
              <input
                type="text"
                value={formSpec}
                onChange={(e) => setFormSpec(e.target.value)}
                placeholder="Spec / grade"
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Size</label>
              <input
                type="text"
                value={formSize}
                onChange={(e) => setFormSize(e.target.value)}
                placeholder="e.g. 10-12 ft"
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Color</label>
              <input
                type="text"
                value={formColor}
                onChange={(e) => setFormColor(e.target.value)}
                placeholder="e.g. Terracotta"
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Variety</label>
              <input
                type="text"
                value={formVariety}
                onChange={(e) => setFormVariety(e.target.value)}
                placeholder="e.g. Selection 1"
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Allocated Qty</label>
              <input
                type="number"
                min="0"
                value={formAllocated}
                onChange={(e) => setFormAllocated(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Used Qty</label>
              <input
                type="number"
                min="0"
                value={formUsed}
                onChange={(e) => setFormUsed(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Unit</label>
              <input
                type="text"
                value={formUnit}
                onChange={(e) => setFormUnit(e.target.value)}
                placeholder="sq.ft, cu.ft, nos, bags"
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1">
                <label className="text-xs font-bold text-neutral-700">
                  Unit Rate ({currency})
                </label>
                <button
                  type="button"
                  onClick={() =>
                    openCalculator({
                      layout: 'pricing',
                      buyingPrice: Number(formUnitRate) || 300,
                      itemName: formName.trim() || 'Material Stock Item',
                      unit: formUnit || 'Nos',
                      onApplyPrice: (price) => setFormUnitRate(price),
                    })
                  }
                  className="text-[11px] font-bold text-[#17593A] hover:text-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Calculator className="w-3 h-3" />
                  <span>Calc</span>
                </button>
              </div>
              <input
                type="number"
                min="0"
                value={formUnitRate}
                onChange={(e) => setFormUnitRate(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Wastage %</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={formWastage}
                onChange={(e) => setFormWastage(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Status</label>
              <select
                value={formStatus}
                onChange={(e) =>
                  setFormStatus(e.target.value as MaterialStockItem['status'])
                }
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              >
                <option value="In Stock">In Stock</option>
                <option value="Partially Used">Partially Used</option>
                <option value="Fully Installed">Fully Installed</option>
                <option value="Pending Delivery">Pending Delivery</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddModal(false);
                setEditingItem(null);
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-black text-white cursor-pointer"
            >
              {editingItem ? 'Save Changes' : 'Add Item'}
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* CONFIRM DELETE MODAL */}
      <AdaptiveModalShell
        isOpen={Boolean(deleteItemId)}
        onClose={() => setDeleteItemId(null)}
        title="Delete Material Stock Item"
        subtitle="Are you sure you want to remove this item?"
      >
        <div className="p-6 space-y-4">
          <p className="text-xs text-neutral-600">
            This will remove this material entry from the project stock inventory ledger.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setDeleteItemId(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => deleteItemId && handleDelete(deleteItemId)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </AdaptiveModalShell>
    </div>
  );
};
