import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Layers,
  Plus,
  Check,
  Sun,
  CloudSun,
  Moon,
  Droplets,
  TrendingUp,
  TrendingDown,
  Trash2,
  X,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Pencil,
  List,
  LayoutGrid,
  RotateCcw,
  Tag,
  Calculator
} from 'lucide-react';
import { EditActionButton, DeleteActionButton } from './ActionIconButtons';
import { AdaptiveModalShell } from './AdaptiveModalShell';
import { LandscapingProject, TurfGrassVariety } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { useCalculator } from '../../context/CalculatorContext';
import { useFeedback } from '../../context/FeedbackContext';
import {
  getStoredTurfVarieties,
  saveTurfVariety,
  deleteTurfVariety,
  resetTurfVarietiesToDefault,
  calculateLawnBreakdown,
  DEFAULT_TURF_VARIETIES,
} from '../../data/turfGrassVarieties';
import { formatCurrency } from '../../utils/calculations';

interface QuickTurfVarietySelectorProps {
  project: LandscapingProject;
  compact?: boolean;
  onApplied?: () => void;
}

export const QuickTurfVarietySelector: React.FC<QuickTurfVarietySelectorProps> = ({
  project,
  compact = false,
  onApplied,
}) => {
  const { applyTurfGrassVarietyChange, currency } = useProjects();
  const { openCalculator } = useCalculator();
  const { confirmAction, showToast } = useFeedback();

  // Loaded varieties list
  const [varieties, setVarieties] = useState<TurfGrassVariety[]>(getStoredTurfVarieties());
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Natural Sod' | 'Artificial Turf'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  // List view is default as requested ("I NEED IT LIST VIEW")
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Find currently active variety in project quotation
  const activeQuotationTurfItem = useMemo(() => {
    return project.step3Quotation.items.find(
      i =>
        (i.category === 'plants' || i.category === 'materials') &&
        (i.name.toLowerCase().includes('turf') ||
          i.name.toLowerCase().includes('grass') ||
          i.name.toLowerCase().includes('lawn sod') ||
          i.name.toLowerCase().includes('bermuda') ||
          i.name.toLowerCase().includes('zoysia') ||
          i.name.toLowerCase().includes('korean'))
    );
  }, [project.step3Quotation.items]);

  // Initial area from site visit measurements or quotation or fallback 1000
  const initialArea = useMemo(() => {
    if (activeQuotationTurfItem && activeQuotationTurfItem.quantity > 0) {
      return activeQuotationTurfItem.quantity;
    }
    if (project.step2SiteVisit?.measurements?.lawnAreaSqFt) {
      return project.step2SiteVisit.measurements.lawnAreaSqFt;
    }
    if (project.step1Enquiry?.turfRequirement?.lawnAreaSqFt) {
      return project.step1Enquiry.turfRequirement.lawnAreaSqFt;
    }
    return 1000;
  }, [activeQuotationTurfItem, project.step2SiteVisit, project.step1Enquiry]);

  // Selected variety state
  const [selectedVarietyId, setSelectedVarietyId] = useState<string>(() => {
    if (project.step1Enquiry?.turfRequirement?.varietyId) {
      return project.step1Enquiry.turfRequirement.varietyId;
    }
    if (activeQuotationTurfItem) {
      const match = varieties.find(v =>
        v.name.toLowerCase().includes(activeQuotationTurfItem.name.toLowerCase().split(' ')[0])
      );
      if (match) return match.id;
    }
    return varieties[0]?.id || 'turf-bermuda-tifdwarf';
  });

  const [lawnArea, setLawnArea] = useState<number>(initialArea);
  const [includeSoilPrep, setIncludeSoilPrep] = useState<boolean>(() => {
    return (
      project.step1Enquiry?.turfRequirement?.includeSoilPrep ??
      project.step3Quotation.items.some(
        i => i.name.toLowerCase().includes('soil') || i.name.toLowerCase().includes('grading')
      )
    );
  });
  const [soilPrepRate, setSoilPrepRate] = useState<number>(
    project.step1Enquiry?.turfRequirement?.soilPrepRatePerSqFt || 8
  );

  const [includeLayingLabor, setIncludeLayingLabor] = useState<boolean>(() => {
    return (
      project.step1Enquiry?.turfRequirement?.includeLayingLabor ??
      project.step3Quotation.items.some(
        i => i.name.toLowerCase().includes('laying') || i.name.toLowerCase().includes('rolling')
      )
    );
  });
  const [layingLaborRate, setLayingLaborRate] = useState<number>(
    project.step1Enquiry?.turfRequirement?.layingLaborRatePerSqFt || 6
  );

  // Success flash notice
  const [appliedFeedback, setAppliedFeedback] = useState<{
    varietyName: string;
    newTotal: number;
    difference: number;
  } | null>(null);

  // Add / Edit Modal state
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [varietyForm, setVarietyForm] = useState<{
    name: string;
    category: 'Natural Sod' | 'Artificial Turf';
    shortDesc: string;
    spec: string;
    pricePerSqFt: number;
    maintenanceLevel: 'Low' | 'Medium' | 'High';
    sunlightRequirement: 'Full Sun' | 'Partial Shade' | 'Dense Shade' | 'Any';
    waterNeed: 'Low' | 'Medium' | 'High';
    features: string;
  }>({
    name: '',
    category: 'Natural Sod',
    shortDesc: '',
    spec: '',
    pricePerSqFt: 30,
    maintenanceLevel: 'Medium',
    sunlightRequirement: 'Full Sun',
    waterNeed: 'Medium',
    features: '',
  });

  // Collapsed state for compact mode
  const [isExpanded, setIsExpanded] = useState(!compact);

  // Refresh varieties when storage changes
  const refreshVarieties = () => {
    const list = getStoredTurfVarieties();
    setVarieties(list);
    return list;
  };

  const selectedVariety = useMemo(() => {
    return varieties.find(v => v.id === selectedVarietyId) || varieties[0] || DEFAULT_TURF_VARIETIES[0];
  }, [varieties, selectedVarietyId]);

  // Current calculation breakdown
  const costBreakdown = useMemo(() => {
    return calculateLawnBreakdown(
      lawnArea,
      selectedVariety.pricePerSqFt,
      includeSoilPrep,
      soilPrepRate,
      includeLayingLabor,
      layingLaborRate
    );
  }, [lawnArea, selectedVariety, includeSoilPrep, soilPrepRate, includeLayingLabor, layingLaborRate]);

  // Difference vs existing quotation turf item
  const currentQuotationLawnTotal = useMemo(() => {
    let sum = 0;
    project.step3Quotation.items.forEach(item => {
      const n = item.name.toLowerCase();
      if (
        n.includes('turf') ||
        n.includes('grass') ||
        n.includes('lawn') ||
        n.includes('sod') ||
        (n.includes('soil') && n.includes('prep')) ||
        (n.includes('laying') && n.includes('labor'))
      ) {
        sum += Number(item.total) || 0;
      }
    });
    return sum;
  }, [project.step3Quotation.items]);

  const priceDifference = costBreakdown.totalLawnPackage - currentQuotationLawnTotal;

  // Filtered varieties list
  const filteredVarieties = useMemo(() => {
    return varieties.filter(v => {
      if (categoryFilter !== 'All' && v.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          v.name.toLowerCase().includes(q) ||
          (v.shortDesc && v.shortDesc.toLowerCase().includes(q)) ||
          v.spec.toLowerCase().includes(q) ||
          v.sunlightRequirement.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [varieties, categoryFilter, searchQuery]);

  // Apply turf variety change
  const handleApplyTurfChange = () => {
    const prevQuotationTotal = project.step3Quotation.items.reduce(
      (sum, i) => sum + (Number(i.total) || 0),
      0
    );

    applyTurfGrassVarietyChange(project.id, selectedVariety, lawnArea, {
      includeSoilPrep,
      soilPrepRate,
      includeLayingLabor,
      layingLaborRate,
    });

    const diff = costBreakdown.totalLawnPackage - currentQuotationLawnTotal;
    setAppliedFeedback({
      varietyName: selectedVariety.name,
      newTotal: prevQuotationTotal + diff,
      difference: diff,
    });

    if (onApplied) {
      onApplied();
    }

    setTimeout(() => {
      setAppliedFeedback(null), 6000;
    });
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    setModalMode('add');
    setEditingId(null);
    setVarietyForm({
      name: '',
      category: 'Natural Sod',
      shortDesc: 'Acclimatized fresh lawn sod carpet with dense root system',
      spec: 'Nursery-grown premium sod rolls with high tensile strength for quick establishment',
      pricePerSqFt: 30,
      maintenanceLevel: 'Medium',
      sunlightRequirement: 'Full Sun',
      waterNeed: 'Medium',
      features: 'Barefoot Soft, Fast Rooting, Weed Free',
    });
  };

  // Open Edit Modal
  const handleOpenEditModal = (v: TurfGrassVariety, e: React.MouseEvent) => {
    e.stopPropagation();
    setModalMode('edit');
    setEditingId(v.id);
    setVarietyForm({
      name: v.name,
      category: v.category,
      shortDesc: v.shortDesc || v.spec,
      spec: v.spec,
      pricePerSqFt: v.pricePerSqFt,
      maintenanceLevel: v.maintenanceLevel,
      sunlightRequirement: v.sunlightRequirement,
      waterNeed: v.waterNeed,
      features: (v.features || []).join(', '),
    });
  };

  // Save (Add or Edit) Variety
  const handleSaveVariety = (e: React.FormEvent) => {
    e.preventDefault();
    if (!varietyForm.name.trim()) return;

    const id = modalMode === 'edit' && editingId ? editingId : `turf-${Date.now()}`;
    const updated: TurfGrassVariety = {
      id,
      name: varietyForm.name.trim(),
      category: varietyForm.category,
      shortDesc: varietyForm.shortDesc.trim() || varietyForm.spec.trim(),
      spec: varietyForm.spec.trim() || varietyForm.shortDesc.trim(),
      pricePerSqFt: Math.max(1, Number(varietyForm.pricePerSqFt) || 30),
      maintenanceLevel: varietyForm.maintenanceLevel,
      sunlightRequirement: varietyForm.sunlightRequirement,
      waterNeed: varietyForm.waterNeed,
      features: varietyForm.features
        .split(',')
        .map(f => f.trim())
        .filter(Boolean),
      isCustom: true,
    };

    saveTurfVariety(updated);
    const updatedList = refreshVarieties();
    if (modalMode === 'add') {
      setSelectedVarietyId(id);
    } else if (modalMode === 'edit' && selectedVarietyId === id) {
      // Refresh active selection
      setSelectedVarietyId(id);
    }
    setModalMode(null);
    setEditingId(null);
  };

  // Delete Variety
  const handleDeleteVariety = async (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (varieties.length <= 1) {
      showToast('At least one turf grass variety must remain in the list.', 'warning');
      return;
    }
    const ok = await confirmAction({
      title: 'Delete Turf Variety?',
      message: `Are you sure you want to delete variety "${name}"?`,
      confirmLabel: 'Delete Variety',
      tone: 'danger',
    });
    if (ok) {
      deleteTurfVariety(id);
      const remaining = refreshVarieties();
      if (selectedVarietyId === id) {
        setSelectedVarietyId(remaining[0]?.id || DEFAULT_TURF_VARIETIES[0].id);
      }
      showToast(`Deleted "${name}".`, 'info');
    }
  };

  // Reset to Defaults
  const handleResetDefaults = async () => {
    const ok = await confirmAction({
      title: 'Reset Turf Grass Varieties?',
      message: 'Reset all turf grass varieties back to the 9 default varieties? Any custom varieties will be replaced.',
      confirmLabel: 'Reset to Defaults',
      tone: 'warning',
    });
    if (ok) {
      const resetList = resetTurfVarietiesToDefault();
      setVarieties(resetList);
      setSelectedVarietyId(resetList[0].id);
      showToast('Turf grass varieties reset to defaults.');
    }
  };

  const getSunIcon = (sun: string) => {
    switch (sun) {
      case 'Full Sun':
        return <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
      case 'Partial Shade':
        return <CloudSun className="w-3.5 h-3.5 text-amber-600 shrink-0" />;
      case 'Dense Shade':
        return <Moon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />;
    }
  };

  return (
    <div className="bg-gradient-to-br from-emerald-50/70 via-white to-neutral-50 border-2 border-emerald-300/80 rounded-2xl shadow-sm overflow-hidden">
      {/* Header Bar */}
      <div className="px-5 py-4 border-b border-emerald-100 bg-white/80 backdrop-blur-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shadow-emerald-200">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-neutral-900 text-sm sm:text-base">
                Quick Turf Grass Variety Change
              </h3>
              <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200">
                Auto-Recalculates Lawn Quotation
              </span>
            </div>
            <p className="text-xs text-neutral-500">
              Select grass variety from list view with short descriptions, adjust lawn area, and instantly sync quotation line items.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {/* View mode toggle: List vs Grid */}
          <div className="flex items-center bg-neutral-100 p-0.5 rounded-lg border border-neutral-200 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              title="List View with Short Descriptions"
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
                viewMode === 'list'
                  ? 'bg-white text-emerald-900 font-bold shadow-2xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">List View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Grid View"
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
                viewMode === 'grid'
                  ? 'bg-white text-emerald-900 font-bold shadow-2xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Grid</span>
            </button>
          </div>

          {/* Add Variety Button */}
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors shadow-2xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Variety</span>
          </button>

          {compact && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100 rounded-lg transition-colors"
              title={isExpanded ? 'Collapse panel' : 'Expand panel'}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Applied Feedback Banner */}
      {appliedFeedback && (
        <div className="mx-4 mt-4 p-3 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="text-xs text-emerald-950">
              <span className="font-bold">Quotation Updated! </span>
              Active turf is now <span className="font-semibold text-emerald-800">{appliedFeedback.varietyName}</span>.
              Quotation recalculated to{' '}
              <span className="font-bold text-emerald-900 tabular-nums">
                {formatCurrency(appliedFeedback.newTotal, currency)}
              </span>{' '}
              ({appliedFeedback.difference >= 0 ? '+' : ''}
              {formatCurrency(appliedFeedback.difference, currency)} net change).
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAppliedFeedback(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {isExpanded && (
        <div className="p-4 sm:p-5 space-y-4 sm:space-y-5">
          {/* Top Controls: Lawn Area Input & Presets */}
          <div className="bg-white p-4 rounded-xl border border-neutral-200/90 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-emerald-600" />
                <span>Target Lawn Turf Area (Sq.Ft):</span>
              </label>
              <span className="text-[11px] text-neutral-500">
                Synced with Site Visit Measurements & Bill of Quantities
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[150px] max-w-[220px]">
                <input
                  type="number"
                  min="10"
                  step="50"
                  value={lawnArea}
                  onChange={e => setLawnArea(Math.max(1, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 pr-12 border border-neutral-300 rounded-lg text-sm font-semibold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="absolute right-3 top-2.5 text-xs font-medium text-neutral-400">sq.ft</span>
              </div>

              {/* Quick Area Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[500, 1000, 1500, 2500, 5000].map(area => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setLawnArea(area)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
                      lawnArea === area
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs font-bold'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100 hover:border-neutral-300'
                    }`}
                  >
                    {area.toLocaleString()} sq.ft
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Scope Inclusions */}
            <div className="pt-2 border-t border-neutral-100 flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-neutral-700">
                <input
                  type="checkbox"
                  checked={includeSoilPrep}
                  onChange={e => setIncludeSoilPrep(e.target.checked)}
                  className="rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span>Include Red Topsoil & Subgrade Preparation</span>
                <span className="text-neutral-400 text-[11px]">
                  (+{formatCurrency(soilPrepRate, currency)}/sq.ft)
                </span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-neutral-700">
                <input
                  type="checkbox"
                  checked={includeLayingLabor}
                  onChange={e => setIncludeLayingLabor(e.target.checked)}
                  className="rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span>Include Specialist Laying & Water-Rolling Labor</span>
                <span className="text-neutral-400 text-[11px]">
                  (+{formatCurrency(layingLaborRate, currency)}/sq.ft)
                </span>
              </label>
            </div>
          </div>

          {/* Turf Variety Section with Filter Bar */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-neutral-800">
                  Select Turf Grass Variety:
                </span>
                <span className="text-[11px] text-neutral-500">
                  ({filteredVarieties.length} varieties · click row to select)
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Search input */}
                <input
                  type="text"
                  placeholder="Search turf varieties..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="px-2.5 py-1 text-xs border border-neutral-300 rounded-lg bg-white w-40 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />

                {/* Category tabs */}
                <div className="flex items-center gap-1 bg-neutral-100 p-0.5 rounded-lg text-xs">
                  {(['All', 'Natural Sod', 'Artificial Turf'] as const).map(tab => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setCategoryFilter(tab)}
                      className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer ${
                        categoryFilter === tab
                          ? 'bg-white text-neutral-900 shadow-2xs font-semibold'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Price Calculator Button */}
                <button
                  type="button"
                  onClick={() => {
                    const activeTurf = varieties.find(v => v.id === selectedVarietyId);
                    openCalculator({
                      layout: 'pricing',
                      buyingPrice: activeTurf?.pricePerSqFt || 300,
                      itemName: activeTurf?.name || 'Turf Grass Variety',
                      unit: 'sq.ft',
                    });
                  }}
                  title="Open Product Pricing & GST Calculator"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F1EDE5] border border-[#E7DEC9] rounded-lg transition-colors cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5 text-[#17593A]" />
                  <span>Calculator</span>
                </button>

                {/* Reset button */}
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  title="Reset to default 9 varieties"
                  className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* LIST VIEW (PRIMARY USER REQUEST: LIST VIEW WITH SHORT DESC & CRUD ACTIONS) */}
            {/* ========================================================================= */}
            {viewMode === 'list' ? (
              <div className="bg-white border border-neutral-200/90 rounded-xl overflow-hidden divide-y divide-neutral-100 shadow-2xs">
                {filteredVarieties.map(turf => {
                  const isSelected = selectedVarietyId === turf.id;
                  const isActiveInQuote =
                    activeQuotationTurfItem &&
                    activeQuotationTurfItem.name.toLowerCase().includes(turf.name.toLowerCase().split(' ')[0]);
                  const turfLineCost = (Number(lawnArea) || 0) * turf.pricePerSqFt;
                  const shortDescription = turf.shortDesc || turf.spec;

                  return (
                    <div
                      key={turf.id}
                      onClick={() => setSelectedVarietyId(turf.id)}
                      className={`p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer group ${
                        isSelected
                          ? 'bg-emerald-50/90 ring-1 ring-inset ring-emerald-500'
                          : 'hover:bg-neutral-50/80'
                      }`}
                    >
                      {/* Left side: Radio selector, Variety Name, Short Desc, and Spec Tags */}
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        {/* Radio selection circle */}
                        <div className="pt-0.5 shrink-0">
                          <div
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                              isSelected
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-neutral-300 bg-white group-hover:border-neutral-400'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>

                        {/* Text and badges */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-xs sm:text-sm text-neutral-900 group-hover:text-emerald-950">
                              {turf.name}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                turf.category === 'Natural Sod'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-indigo-100 text-indigo-800'
                              }`}
                            >
                              {turf.category}
                            </span>
                            {turf.isCustom && (
                              <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded border border-amber-200">
                                Custom
                              </span>
                            )}
                            {isActiveInQuote && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded-full inline-flex items-center gap-1 border border-emerald-300">
                                <Check className="w-2.5 h-2.5 stroke-[3]" /> Active in Quote
                              </span>
                            )}
                          </div>

                          {/* Short Description */}
                          <p className="text-xs text-neutral-600 mt-1 font-medium leading-relaxed">
                            {shortDescription}
                          </p>

                          {/* Meta Tags (Sunlight, Water, Maintenance) */}
                          <div className="flex items-center gap-2.5 text-[11px] text-neutral-500 mt-1.5 flex-wrap">
                            <span className="flex items-center gap-1 font-medium">
                              {getSunIcon(turf.sunlightRequirement)}
                              <span>{turf.sunlightRequirement}</span>
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-0.5 text-sky-700 font-medium">
                              <Droplets className="w-3 h-3 shrink-0" />
                              <span>{turf.waterNeed} Water</span>
                            </span>
                            <span>•</span>
                            <span className="text-neutral-500">
                              Maint: <strong className="text-neutral-700">{turf.maintenanceLevel}</strong>
                            </span>
                            {turf.features && turf.features.length > 0 && (
                              <>
                                <span>•</span>
                                <span className="text-neutral-400 line-clamp-1">
                                  {turf.features.slice(0, 2).join(' · ')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right side: Pricing and Action Buttons (Edit / Delete) */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100">
                        {/* Price columns */}
                        <div className="text-left sm:text-right">
                          <div className="text-sm sm:text-base font-extrabold text-emerald-800 tabular-nums">
                            {formatCurrency(turf.pricePerSqFt, currency)}
                            <span className="text-[11px] font-normal text-neutral-500">/sq.ft</span>
                          </div>
                          <div className="text-[11px] font-semibold text-neutral-600 tabular-nums">
                            {formatCurrency(turfLineCost, currency)}{' '}
                            <span className="text-[10px] text-neutral-400 font-normal">
                              ({lawnArea.toLocaleString()} sq.ft)
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons: Edit and Delete */}
                        <div className="flex items-center gap-1.5">
                          <EditActionButton
                            size="sm"
                            onClick={e => handleOpenEditModal(turf, e)}
                            title="Edit this variety (Name, Rate, Short Desc, Sunlight)"
                          />

                          <DeleteActionButton
                            size="sm"
                            onClick={e => handleDeleteVariety(turf.id, turf.name, e)}
                            title="Delete this variety"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* GRID VIEW ALTERNATIVE */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredVarieties.map(turf => {
                  const isSelected = selectedVarietyId === turf.id;
                  const isActiveInQuote =
                    activeQuotationTurfItem &&
                    activeQuotationTurfItem.name.toLowerCase().includes(turf.name.toLowerCase().split(' ')[0]);
                  const turfLineCost = (Number(lawnArea) || 0) * turf.pricePerSqFt;

                  return (
                    <div
                      key={turf.id}
                      onClick={() => setSelectedVarietyId(turf.id)}
                      className={`relative p-3.5 rounded-xl border-2 text-left cursor-pointer transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'bg-emerald-50/90 border-emerald-600 ring-2 ring-emerald-500/20 shadow-sm'
                          : 'bg-white border-neutral-200/80 hover:border-emerald-300 hover:bg-neutral-50/50'
                      }`}
                    >
                      <div>
                        {/* Top Row: Name and Price */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-xs sm:text-sm text-neutral-900">
                                {turf.name}
                              </span>
                              {turf.isCustom && (
                                <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded border border-amber-200">
                                  Custom
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-neutral-500 mt-0.5">
                              <span className="flex items-center gap-1 font-medium">
                                {getSunIcon(turf.sunlightRequirement)}
                                <span>{turf.sunlightRequirement}</span>
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-0.5 text-sky-700">
                                <Droplets className="w-2.5 h-2.5" />
                                <span>{turf.waterNeed} water</span>
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-sm font-extrabold text-emerald-800 tabular-nums">
                              {formatCurrency(turf.pricePerSqFt, currency)}
                              <span className="text-[10px] font-normal text-neutral-500">/sq.ft</span>
                            </div>
                            <div className="text-[10px] font-semibold text-neutral-500 tabular-nums">
                              ≈ {formatCurrency(turfLineCost, currency)}
                            </div>
                          </div>
                        </div>

                        {/* Short Description */}
                        <p className="text-[11px] text-neutral-600 mt-2 line-clamp-2 leading-relaxed font-medium">
                          {turf.shortDesc || turf.spec}
                        </p>
                      </div>

                      {/* Bottom Action Footer */}
                      <div className="pt-2.5 mt-2.5 border-t border-neutral-100/80 flex items-center justify-between text-[11px]">
                        <div>
                          {isActiveInQuote ? (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                              <Check className="w-3 h-3 stroke-[3]" /> In Quotation
                            </span>
                          ) : isSelected ? (
                            <span className="text-[10px] font-bold text-emerald-800 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Selected
                            </span>
                          ) : (
                            <span className="text-[10px] text-neutral-400">Click to select</span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <EditActionButton
                            size="sm"
                            onClick={e => handleOpenEditModal(turf, e)}
                            title="Edit variety"
                          />
                          <DeleteActionButton
                            size="sm"
                            onClick={e => handleDeleteVariety(turf.id, turf.name, e)}
                            title="Delete variety"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Recalculation & Action Footer */}
          <div className="bg-emerald-900 text-white rounded-xl p-4 sm:p-5 shadow-md space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    Live Lawn Package Breakdown
                  </span>
                  <span className="text-[10px] bg-emerald-800 text-emerald-200 px-2 py-0.5 rounded font-mono">
                    {lawnArea.toLocaleString()} SQ.FT · {selectedVariety.name}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6 mt-3 text-xs">
                  <div>
                    <span className="text-[11px] text-emerald-300 block">Turf Grass Sod:</span>
                    <span className="font-bold text-sm sm:text-base tabular-nums">
                      {formatCurrency(costBreakdown.turfSodCost, currency)}
                    </span>
                    <span className="text-[10px] text-emerald-400 block">
                      @{formatCurrency(selectedVariety.pricePerSqFt, currency)}/sq.ft
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-emerald-300 block">Red Soil & Grading:</span>
                    <span className="font-bold text-sm sm:text-base tabular-nums">
                      {includeSoilPrep ? formatCurrency(costBreakdown.soilPrepCost, currency) : 'Excluded'}
                    </span>
                    {includeSoilPrep && (
                      <span className="text-[10px] text-emerald-400 block">
                        @{formatCurrency(soilPrepRate, currency)}/sq.ft
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-[11px] text-emerald-300 block">Laying & Rolling Labor:</span>
                    <span className="font-bold text-sm sm:text-base tabular-nums">
                      {includeLayingLabor ? formatCurrency(costBreakdown.layingLaborCost, currency) : 'Excluded'}
                    </span>
                    {includeLayingLabor && (
                      <span className="text-[10px] text-emerald-400 block">
                        @{formatCurrency(layingLaborRate, currency)}/sq.ft
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-[11px] text-emerald-300 block">Total Lawn Package:</span>
                    <span className="font-extrabold text-base sm:text-lg text-emerald-100 tabular-nums">
                      {formatCurrency(costBreakdown.totalLawnPackage, currency)}
                    </span>
                    {currentQuotationLawnTotal > 0 && (
                      <span
                        className={`text-[10px] font-semibold flex items-center gap-0.5 ${
                          priceDifference > 0
                            ? 'text-amber-300'
                            : priceDifference < 0
                            ? 'text-emerald-300'
                            : 'text-neutral-300'
                        }`}
                      >
                        {priceDifference > 0 ? (
                          <>
                            <TrendingUp className="w-2.5 h-2.5" /> +{formatCurrency(priceDifference, currency)}
                          </>
                        ) : priceDifference < 0 ? (
                          <>
                            <TrendingDown className="w-2.5 h-2.5" /> -{formatCurrency(Math.abs(priceDifference), currency)}
                          </>
                        ) : (
                          'No price change'
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="shrink-0 flex items-center">
                <button
                  type="button"
                  onClick={handleApplyTurfChange}
                  className="w-full sm:w-auto px-5 py-3 bg-white text-emerald-950 hover:bg-emerald-50 active:bg-neutral-100 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 ring-2 ring-white/30 cursor-pointer"
                >
                  <Check className="w-4 h-4 text-emerald-700 stroke-[3]" />
                  <span>Apply Variety & Recalculate Quotation</span>
                  <ArrowRight className="w-4 h-4 text-emerald-700" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ADD / EDIT TURF VARIETY MODAL (FULL CRUD AS REQUESTED)                   */}
      {/* ========================================================================= */}
      {modalMode !== null && (
        <AdaptiveModalShell
          isOpen={modalMode !== null}
          onClose={() => setModalMode(null)}
          title={modalMode === 'add' ? 'Add New Turf Grass Variety' : 'Edit Turf Grass Variety'}
          subtitle="Configure name, rate per sq.ft, category, and short description"
          icon={modalMode === 'add' ? <Plus className="w-5 h-5" /> : <Pencil className="w-5 h-5" />}
          popupWidth="max-w-xl"
          sidePanel={
            <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2.5 text-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
                Variety Card Preview
              </span>
              <div className="font-extrabold text-sm text-[#1E2522]">
                {varietyForm.name || 'New Turf Variety'}
              </div>
              <p className="text-[#5C6661] text-xs">
                {varietyForm.shortDesc || 'Short summary will appear in catalog selector.'}
              </p>
              <div className="pt-2.5 border-t border-[#EAE5DC] flex items-center justify-between">
                <span className="text-[#5C6661]">Rate per sq.ft</span>
                <span className="text-base font-extrabold text-[#143D2B] tabular-nums">
                  {currency}{varietyForm.pricePerSqFt}/sq.ft
                </span>
              </div>
            </div>
          }
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Available immediately across all quotations</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 border border-[#EAE5DC] text-[#4B524E] hover:bg-[#FAF8F4] rounded-xl font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="turf-variety-modal-form"
                  className="px-5 py-2 bg-[#161918] hover:bg-[#2A2F2D] text-white rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>{modalMode === 'add' ? 'Add Variety' : 'Save Changes'}</span>
                </button>
              </div>
            </>
          }
        >
          <form id="turf-variety-modal-form" onSubmit={handleSaveVariety} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-neutral-800 mb-1">
                  Turf Variety Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bermuda Tifdwarf Turf Sod"
                  value={varietyForm.name}
                  onChange={e => setVarietyForm({ ...varietyForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold"
                />
              </div>

              {/* Short Description (Explicitly requested by user) */}
              <div>
                <label className="block font-semibold text-neutral-800 mb-1 flex items-center justify-between">
                  <span>Short Description (Shown in List View) <span className="text-rose-500">*</span></span>
                  <span className="text-[10px] text-neutral-400">Brief 1-sentence summary</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. High-traffic dwarf hybrid sod for villa lawns & play areas"
                  value={varietyForm.shortDesc}
                  onChange={e => setVarietyForm({ ...varietyForm, shortDesc: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Category</label>
                  <select
                    value={varietyForm.category}
                    onChange={e =>
                      setVarietyForm({ ...varietyForm, category: e.target.value as 'Natural Sod' | 'Artificial Turf' })
                    }
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Natural Sod">Natural Turf Sod</option>
                    <option value="Artificial Turf">Artificial Synthetic Turf</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="font-semibold text-neutral-800">
                      Price Rate ({currency}/Sq.Ft) <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        openCalculator({
                          layout: 'pricing',
                          buyingPrice: Number(varietyForm.pricePerSqFt) || 300,
                          itemName: varietyForm.name.trim() || 'Turf Variety Rate',
                          unit: 'sq.ft',
                          onApplyPrice: (price) =>
                            setVarietyForm((prev) => ({ ...prev, pricePerSqFt: price })),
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
                    required
                    min="1"
                    step="0.5"
                    value={varietyForm.pricePerSqFt}
                    onChange={e => setVarietyForm({ ...varietyForm, pricePerSqFt: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-emerald-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Sunlight</label>
                  <select
                    value={varietyForm.sunlightRequirement}
                    onChange={e =>
                      setVarietyForm({
                        ...varietyForm,
                        sunlightRequirement: e.target.value as any,
                      })
                    }
                    className="w-full px-2 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                  >
                    <option value="Full Sun">Full Sun</option>
                    <option value="Partial Shade">Partial Shade</option>
                    <option value="Dense Shade">Dense Shade</option>
                    <option value="Any">Any / Rooftop</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Water Need</label>
                  <select
                    value={varietyForm.waterNeed}
                    onChange={e =>
                      setVarietyForm({ ...varietyForm, waterNeed: e.target.value as 'Low' | 'Medium' | 'High' })
                    }
                    className="w-full px-2 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Maintenance</label>
                  <select
                    value={varietyForm.maintenanceLevel}
                    onChange={e =>
                      setVarietyForm({
                        ...varietyForm,
                        maintenanceLevel: e.target.value as 'Low' | 'Medium' | 'High',
                      })
                    }
                    className="w-full px-2 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-800 mb-1">Detailed Technical Spec</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Fine-textured dwarf hybrid sod rolls (Cynodon dactylon) for high-traffic villa lawns..."
                  value={varietyForm.spec}
                  onChange={e => setVarietyForm({ ...varietyForm, spec: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-800 mb-1">Key Features (comma-separated)</label>
                <input
                  type="text"
                  placeholder="Barefoot soft, Rapid self-repair, Sports safe, Deep root system"
                  value={varietyForm.features}
                  onChange={e => setVarietyForm({ ...varietyForm, features: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

            </form>
        </AdaptiveModalShell>
      )}
    </div>
  );
};
