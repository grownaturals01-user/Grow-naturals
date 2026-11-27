import React, { useState } from 'react';
import { LandscapingProject, CustomerEnquiry, EnquiryStatus, QuotationLineItem } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { calculateQuotationSummary, formatCurrency } from '../../utils/calculations';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Wallet,
  CheckCircle,
  ArrowRight,
  Save,
  RefreshCw,
  Plus,
  CheckCircle2,
  FolderCheck,
  History,
  Layers,
  Sparkles,
  ShieldCheck,
  Building2,
  AlertCircle,
  Pencil,
  Trash2,
  X,
  Check,
  Truck
} from 'lucide-react';
import { fetchGSTDetails, SAMPLE_GST_PRESETS } from '../../utils/gstService';
import { QuickTurfVarietySelector } from '../common/QuickTurfVarietySelector';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';

interface Step1EnquiryProps {
  project: LandscapingProject;
}

const COMMON_REQUIREMENTS = [
  'Lawn Turf (Carpet / Bermuda / Zoysia)',
  'Natural Stone Flagstone Stepping Pathways',
  'Automated Sprinkler & Drip Irrigation',
  'Ornamental Palms & Specimen Trees',
  'Fragrant Flowering Shrub Borders',
  'Architectural Water Fountain / Cascade',
  'Low-voltage Outdoor LED Garden Lights',
  'Designer FRP / Ceramic Planters',
  'Pergola / Timber Gazebo Shading',
  'Vertical Living Green Wall',
  'Soil Enrichment & Agricultural Grading',
  'Regular AMC Garden Maintenance',
];

const TURF_SPECIES = [
  { name: 'Bermuda Tifdwarf Turf Sod', spec: 'Standard high-traffic sports & villa lawn', price: 28 },
  { name: 'Korean Velvet Grass Carpet Sod', spec: 'Dense luxury velvet soft lawn (Barefoot feel)', price: 32 },
  { name: 'Zoysia Japonica Coastal Turf Sod', spec: 'Salt-tolerant fine blade luxury turf', price: 34 },
  { name: 'Centipede Farm Hybrid Lawn', spec: 'Hardy drought-tolerant farm turf', price: 24 },
];

export const Step1Enquiry: React.FC<Step1EnquiryProps> = ({ project }) => {
  const {
    updateProjectStep,
    setSelectedStep,
    approveAndConvertToProject,
    recordMaterialChange,
    currency,
  } = useProjects();

  const [formData, setFormData] = useState<CustomerEnquiry>(project.step1Enquiry);
  const initialOutside = project.step1Enquiry.locationType === 'Outside Madurai';
  const initialOutstationCharge = Number(
    project.step1Enquiry.outstationLogisticsCharge ?? (initialOutside ? 15000 : 0)
  );
  const [baseBudget, setBaseBudget] = useState<number>(
    initialOutside
      ? Math.max(0, (Number(project.step1Enquiry.estimatedBudget) || 0) - initialOutstationCharge)
      : Number(project.step1Enquiry.estimatedBudget) || 0
  );
  const [outstationCharge, setOutstationCharge] = useState<number>(
    initialOutstationCharge > 0 ? initialOutstationCharge : 15000
  );
  const [customReq, setCustomReq] = useState('');
  const [isSavedNotice, setIsSavedNotice] = useState(false);

  const isOutsideMadurai = formData.locationType === 'Outside Madurai';

  const syncBudgetAndLocation = (
    nextBase: number,
    nextOutside: boolean,
    nextCharge: number
  ) => {
    const safeBase = Math.max(0, Number(nextBase) || 0);
    const safeCharge = nextOutside ? Math.max(0, Number(nextCharge) || 0) : 0;
    setBaseBudget(safeBase);
    if (nextOutside) setOutstationCharge(safeCharge);
    setFormData((prev) => ({
      ...prev,
      locationType: nextOutside ? 'Outside Madurai' : 'Inside Madurai',
      outstationLogisticsCharge: safeCharge,
      estimatedBudget: safeBase + safeCharge,
    }));
  };

  // GST state & auto-fetch
  const [gstInput, setGstInput] = useState(formData.gstin || '');
  const [gstFeedback, setGstFeedback] = useState<string | null>(formData.gstin ? `Verified GST (${formData.city || 'State'}) · Active ✓` : null);
  const [gstError, setGstError] = useState<string | null>(null);
  const [isFetchingGST, setIsFetchingGST] = useState(false);

  const handleFetchGSTStep1 = (customGstin?: string) => {
    const raw = (customGstin !== undefined ? customGstin : gstInput).trim();
    if (!raw) {
      setGstError('Please enter a 15-character GSTIN number');
      setGstFeedback(null);
      return;
    }
    setIsFetchingGST(true);
    setGstError(null);
    const res = fetchGSTDetails(raw);
    setIsFetchingGST(false);
    if (res.success && res.data) {
      const d = res.data;
      setGstInput(d.gstin);
      setFormData(prev => ({
        ...prev,
        gstin: d.gstin,
        companyName: d.companyName,
        clientName: prev.clientName || d.tradeName || d.legalName,
        siteAddress: d.siteAddress,
        city: d.city,
        pincode: d.pincode,
        panNumber: d.panNumber,
        taxpayerType: d.taxpayerType,
      }));
      setGstFeedback(`${d.state} (${d.stateCode}) · ${d.taxpayerType} · Active Registry ✓`);
      setGstError(null);
    } else {
      setGstError(res.error || 'Failed to fetch GST details');
      setGstFeedback(null);
    }
  };

  // Material change form state
  const [changeDesc, setChangeDesc] = useState('');
  const [matName, setMatName] = useState('');
  const [matSpec, setMatSpec] = useState('');
  const [matCategory, setMatCategory] = useState<QuotationLineItem['category']>('plants');
  const [matQty, setMatQty] = useState(1);
  const [matUnit, setMatUnit] = useState('Nos');
  const [matPrice, setMatPrice] = useState(2500);

  const quoteSummary = calculateQuotationSummary(
    project.step3Quotation.items,
    project.step3Quotation.taxPercent,
    project.step3Quotation.discountAmount
  );

  const handleSave = () => {
    updateProjectStep(project.id, 'step1Enquiry', formData);
    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 2000);
  };

  const handleStatusChange = (status: EnquiryStatus) => {
    const updated = { ...formData, enquiryStatus: status };
    setFormData(updated);
    updateProjectStep(project.id, 'step1Enquiry', updated);
  };

  const [editingReqIndex, setEditingReqIndex] = useState<number | null>(null);
  const [editingReqText, setEditingReqText] = useState('');

  const handleStartEditReq = (index: number, text: string) => {
    setEditingReqIndex(index);
    setEditingReqText(text);
  };

  const handleSaveEditReq = (index: number) => {
    const trimmed = editingReqText.trim();
    if (!trimmed) return;
    const updated = [...formData.projectRequirements];
    updated[index] = trimmed;
    setFormData({ ...formData, projectRequirements: updated });
    setEditingReqIndex(null);
    setEditingReqText('');
  };

  const handleDeleteReq = (index: number) => {
    const updated = formData.projectRequirements.filter((_, i) => i !== index);
    setFormData({ ...formData, projectRequirements: updated });
    if (editingReqIndex === index) {
      setEditingReqIndex(null);
      setEditingReqText('');
    }
  };

  const handleAddSuggestedReq = (req: string) => {
    if (!formData.projectRequirements.includes(req)) {
      setFormData({
        ...formData,
        projectRequirements: [...formData.projectRequirements, req],
      });
    }
  };

  const addCustomRequirement = () => {
    if (!customReq.trim()) return;
    if (!formData.projectRequirements.includes(customReq.trim())) {
      setFormData({
        ...formData,
        projectRequirements: [...formData.projectRequirements, customReq.trim()],
      });
    }
    setCustomReq('');
  };

  const handleDeleteMaterialChange = (recId: string) => {
    const updatedHistory = (formData.materialChangeHistory || []).filter(h => h.id !== recId);
    setFormData({
      ...formData,
      materialChangeHistory: updatedHistory,
    });
  };

  // Swap turf grass species directly from enquiry
  const handleSwapTurf = (turf: typeof TURF_SPECIES[0]) => {
    const items = [...project.step3Quotation.items];
    const existingTurfIndex = items.findIndex(
      i => i.category === 'plants' && (i.name.toLowerCase().includes('turf') || i.name.toLowerCase().includes('grass'))
    );

    let updatedItems: QuotationLineItem[];
    const areaSqFt = project.step2SiteVisit?.measurements?.lawnAreaSqFt || 1000;

    if (existingTurfIndex >= 0) {
      const old = items[existingTurfIndex];
      const updatedItem: QuotationLineItem = {
        ...old,
        name: turf.name,
        spec: turf.spec,
        unitPrice: turf.price,
        total: (Number(old.quantity) || areaSqFt) * turf.price,
      };
      updatedItems = items.map((item, idx) => (idx === existingTurfIndex ? updatedItem : item));
    } else {
      const newItem: QuotationLineItem = {
        id: `turf-${Date.now()}`,
        category: 'plants',
        name: turf.name,
        spec: turf.spec,
        quantity: areaSqFt,
        unit: 'Sq.Ft',
        unitPrice: turf.price,
        total: areaSqFt * turf.price,
      };
      updatedItems = [...items, newItem];
    }

    recordMaterialChange(
      project.id,
      `Client selected ${turf.name} at ${formatCurrency(turf.price, currency)}/sq.ft`,
      updatedItems
    );

    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 2000);
  };

  // Add custom material change
  const handleApplyMaterialChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matName.trim()) return;

    const newItem: QuotationLineItem = {
      id: `item-${Date.now()}`,
      category: matCategory,
      name: matName.trim(),
      spec: matSpec.trim() || 'Client requested specification change',
      quantity: Number(matQty) || 1,
      unit: matUnit.trim() || 'Nos',
      unitPrice: Number(matPrice) || 0,
      total: (Number(matQty) || 1) * (Number(matPrice) || 0),
    };

    const updatedItems = [...project.step3Quotation.items, newItem];
    const desc = changeDesc.trim() || `Added/changed material: ${matName} (${matQty} ${matUnit})`;

    recordMaterialChange(project.id, desc, updatedItems);

    setMatName('');
    setMatSpec('');
    setChangeDesc('');
    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 2000);
  };

  const handleNextStep = () => {
    handleSave();
    setSelectedStep('site_visit');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Enquiry Status & Convert CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-neutral-200 rounded-xl p-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
              Step 1 of 7 · Client Intake & Enquiry
            </span>
            <span aria-hidden="true" className="text-neutral-300">·</span>
            <span className="text-xs font-mono font-medium text-neutral-500">{project.code}</span>
          </div>
          <h2 className="text-xl font-bold text-neutral-900 mt-1">
            Customer Enquiry, Requirements & Material Specifications
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Manage customer contact, site address, scope requirements, material revisions, and approval conversion.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Enquiry Status Picker */}
          <div className="flex items-center gap-1.5 bg-neutral-100 p-1 rounded-lg">
            <span className="text-[11px] font-medium text-neutral-600 pl-1.5">Enquiry Status:</span>
            <select
              value={formData.enquiryStatus || 'New Enquiry'}
              onChange={e => {
                const val = e.target.value as EnquiryStatus;
                if (val === 'Client Confirmed' || val === 'Quotation Approved') {
                  approveAndConvertToProject(project.id);
                } else {
                  handleStatusChange(val);
                }
              }}
              className="text-xs font-semibold border-none rounded bg-white px-2 py-1 text-neutral-900 shadow-xs"
            >
              <option value="New Enquiry">New Enquiry</option>
              <option value="Site Visit Scheduled">Site Visit Scheduled</option>
              <option value="Site Visit Completed">Site Visit Completed</option>
              <option value="Quotation Drafted">Quotation Drafted</option>
              <option value="Materials Revised">Materials Revised</option>
              <option value="Client Confirmed">Client Confirmed (Move to Works)</option>
              <option value="No Response">No Response (Stands in Enquiry)</option>
              <option value="Client Rejected">Client Rejected (Stands in Enquiry)</option>
              <option value="Enquiry Lost">Enquiry Dropped</option>
            </select>
          </div>

          {/* If already converted to project */}
          {project.isConvertedToProject ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-100 rounded-lg">
              <FolderCheck className="w-4 h-4" />
              <span>Project Works (Active Execution)</span>
            </div>
          ) : (
            <button
              onClick={() => approveAndConvertToProject(project.id)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors shadow-xs"
              title="Customer confirmed project -> move to Active Project Works"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
              <span>Confirm Project & Move to Works</span>
            </button>
          )}

          {isSavedNotice && (
            <span className="text-xs text-emerald-700 flex items-center gap-1 font-medium">
              <CheckCircle className="w-3.5 h-3.5" /> Saved
            </span>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full shadow-xs transition-all cursor-pointer"
            title="Save Step 1 Enquiry Details"
          >
            <Save className="w-3.5 h-3.5 text-[#A7E3BF]" />
            <span>Save Enquiry</span>
          </button>

          <button
            type="button"
            onClick={handleNextStep}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] rounded-full transition-colors cursor-pointer"
          >
            <span>Next: Site Visit</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Material Change & Quotation Auto-Sync Panel */}
      <div className="bg-white border-2 border-purple-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 text-sm font-bold text-purple-950">
                <RefreshCw className="w-4 h-4 text-purple-700" />
                <span>Client Material Revision & Quotation Synchronizer</span>
              </span>
              <span className="text-[11px] font-semibold text-purple-900 bg-purple-100 px-2 py-0.5 rounded-full">
                Revision #{formData.revisionCount || 0}
              </span>
            </div>
            <p className="text-xs text-neutral-500 mt-0.5">
              When client requests material changes (e.g. changing grass variety, adding palms or planters), modify them here to automatically recalculate the commercial quotation!
            </p>
          </div>

          <div className="text-right">
            <span className="text-[11px] text-neutral-500 block">Current Quotation Total:</span>
            <span className="text-lg font-bold text-emerald-900 tabular-nums">
              {formatCurrency(quoteSummary.totalQuotation, currency)}
            </span>
          </div>
        </div>

        {/* Quick Dynamic Turf Variety Selector & Recalculator */}
        <div>
          <QuickTurfVarietySelector project={project} />
        </div>

        {/* Add / Modify Custom Material in Quotation Form */}
        <form onSubmit={handleApplyMaterialChange} className="pt-2 border-t border-purple-100 space-y-2">
          <label className="block text-xs font-bold text-neutral-800">
            2. Add / Upgrade Material in Client Scope:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
            <select
              value={matCategory}
              onChange={e => setMatCategory(e.target.value as any)}
              className="sm:col-span-2 px-2.5 py-1.5 border border-neutral-300 rounded-lg bg-white"
            >
              <option value="plants">Plants & Turf</option>
              <option value="materials">Materials & Soil</option>
              <option value="pots">Pots & Planters</option>
              <option value="labour">Special Labour</option>
              <option value="transport">Transport</option>
            </select>

            <input
              type="text"
              placeholder="Material / Plant Name (e.g. 4 Tall FRP Planters)"
              value={matName}
              onChange={e => setMatName(e.target.value)}
              className="sm:col-span-3 px-2.5 py-1.5 border border-neutral-300 rounded-lg bg-white"
              required
            />

            <input
              type="text"
              placeholder="Reason / change notes..."
              value={changeDesc}
              onChange={e => setChangeDesc(e.target.value)}
              className="sm:col-span-3 px-2.5 py-1.5 border border-neutral-300 rounded-lg bg-white"
            />

            <input
              type="number"
              placeholder="Qty"
              value={matQty}
              onChange={e => setMatQty(Number(e.target.value))}
              className="sm:col-span-1 px-2 py-1.5 border border-neutral-300 rounded-lg bg-white tabular-nums text-right"
            />

            <input
              type="text"
              placeholder="Unit"
              value={matUnit}
              onChange={e => setMatUnit(e.target.value)}
              className="sm:col-span-1 px-2 py-1.5 border border-neutral-300 rounded-lg bg-white"
            />

            <input
              type="number"
              placeholder="Price"
              value={matPrice}
              onChange={e => setMatPrice(Number(e.target.value))}
              className="sm:col-span-1 px-2 py-1.5 border border-neutral-300 rounded-lg bg-white tabular-nums text-right"
            />

            <button
              type="submit"
              className="sm:col-span-1 px-3 py-1.5 font-bold text-white bg-purple-800 hover:bg-purple-900 rounded-lg transition-colors flex items-center justify-center gap-1 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Apply
            </button>
          </div>
        </form>

        {/* Material Change Revision History Log */}
        {formData.materialChangeHistory && formData.materialChangeHistory.length > 0 && (
          <div className="pt-2 border-t border-purple-100 space-y-1.5">
            <span className="text-[11px] font-bold text-purple-950 flex items-center gap-1">
              <History className="w-3 h-3 text-purple-700" />
              <span>Material Revision Audit Log:</span>
            </span>
            <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
              {formData.materialChangeHistory.map(rec => (
                <div key={rec.id} className="text-[11px] p-2 rounded bg-purple-50/60 border border-purple-100 flex items-center justify-between gap-2">
                  <div className="flex-1">
                    <span className="font-semibold text-purple-900">{rec.description}</span>
                    <span className="text-neutral-500 ml-2">({rec.date} by {rec.changedBy})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold tabular-nums text-purple-950">
                      {formatCurrency(rec.previousQuotationTotal, currency)} → {formatCurrency(rec.newQuotationTotal, currency)}
                    </span>
                    <DeleteActionButton
                      size="sm"
                      onClick={() => handleDeleteMaterialChange(rec.id)}
                      title="Delete revision record"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Client Details */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
          <div className="border-b border-neutral-100 pb-3">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-700" />
              <span>Customer Identification</span>
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">Primary project owner or authorized representative.</p>
          </div>

          <div className="space-y-3">
            {/* GSTIN Auto-Fetch Engine Box */}
            <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-neutral-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>GSTIN Lookup & Auto-Fetch</span>
                </label>
                <span className="text-[10px] text-neutral-400 font-mono">15-char Tax ID</span>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={15}
                  value={gstInput}
                  onChange={e => setGstInput(e.target.value.toUpperCase())}
                  placeholder="e.g. 29AAABO1984K1ZP"
                  className="flex-1 px-2.5 py-1.5 text-xs font-mono font-semibold uppercase bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
                />
                <button
                  type="button"
                  onClick={() => handleFetchGSTStep1()}
                  disabled={isFetchingGST}
                  className="px-3 py-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-colors shrink-0"
                >
                  <Sparkles className="w-3 h-3 text-emerald-300" />
                  <span>{isFetchingGST ? '...' : 'Auto Fetch'}</span>
                </button>
              </div>

              {/* Sample GST quick buttons */}
              <div className="flex items-center gap-1 flex-wrap pt-0.5">
                <span className="text-[9px] font-bold text-neutral-400">Quick Test:</span>
                {SAMPLE_GST_PRESETS.slice(0, 3).map(p => (
                  <button
                    key={p.gstin}
                    type="button"
                    onClick={() => handleFetchGSTStep1(p.gstin)}
                    className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-white border border-neutral-200 hover:bg-neutral-100 text-neutral-600 transition-colors"
                  >
                    + {p.label}
                  </button>
                ))}
              </div>

              {/* Status / Error feedback */}
              {gstFeedback && (
                <div className="p-1.5 rounded bg-emerald-100/70 border border-emerald-300 text-emerald-900 text-[10px] font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                  <span>{gstFeedback}</span>
                </div>
              )}
              {gstError && (
                <div className="p-1.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-medium flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 text-rose-500 shrink-0" />
                  <span>{gstError}</span>
                </div>
              )}
            </div>

            {/* Company Name */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Company / Organization Legal Name</label>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={formData.companyName || ''}
                  onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                  className="w-full pl-8 pr-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
                  placeholder="e.g. Oberoi Luxury Resorts & Hotels Ltd"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Customer / Contact Full Name *</label>
              <input
                type="text"
                value={formData.clientName}
                onChange={e => setFormData({ ...formData, clientName: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
                placeholder="e.g. Dr. Arvind Swaminathan"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Phone Number *</label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full pl-8 pr-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
                    placeholder="+91 98401 23456"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full pl-8 pr-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
                    placeholder="client@example.com"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Property / Client Classification</label>
              <select
                value={formData.clientType}
                onChange={e => setFormData({ ...formData, clientType: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700 bg-white"
              >
                <option value="Residential Villa">Residential Villa</option>
                <option value="Commercial Plaza">Commercial Plaza</option>
                <option value="Corporate Campus">Corporate Campus</option>
                <option value="Rooftop Terrace">Rooftop Terrace</option>
                <option value="Farmhouse">Farmhouse Estate</option>
                <option value="Resort">Resort / Hotel</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Enquiry Date</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                  <input
                    type="date"
                    value={formData.enquiryDate}
                    onChange={e => setFormData({ ...formData, enquiryDate: e.target.value })}
                    className="w-full pl-8 pr-2 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Target Start Date</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                  <input
                    type="date"
                    value={formData.targetStartDate}
                    onChange={e => setFormData({ ...formData, targetStartDate: e.target.value })}
                    className="w-full pl-8 pr-2 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-neutral-700">
                  {isOutsideMadurai ? `Base Target Budget (${currency})` : `Client Target Budget (${currency})`}
                </label>
                <span className="text-[11px] font-bold text-[#143D2B] tabular-nums">
                  Total: {formatCurrency(formData.estimatedBudget, currency)}
                </span>
              </div>
              <div className="relative">
                <Wallet className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                <input
                  type="number"
                  value={baseBudget}
                  onChange={e => syncBudgetAndLocation(Number(e.target.value), isOutsideMadurai, outstationCharge)}
                  className="w-full pl-8 pr-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700 tabular-nums font-medium"
                  placeholder="500000"
                />
              </div>

              {/* Location Toggle: Outside Madurai + Dynamic Outstation Logistics Charge */}
              <div className="mt-3 p-3 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Truck className={`w-4 h-4 shrink-0 ${isOutsideMadurai ? 'text-[#6B4E1B]' : 'text-[#143D2B]'}`} />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#1E2522] block">
                        Location · Outside Madurai
                      </span>
                      <span className="text-[10px] text-[#6B726E] block truncate">
                        {isOutsideMadurai
                          ? 'Outstation logistics charge added to budget'
                          : 'Toggle ON to add outstation logistics charge'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isOutsideMadurai}
                    onClick={() =>
                      syncBudgetAndLocation(baseBudget, !isOutsideMadurai, outstationCharge)
                    }
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                      isOutsideMadurai ? 'bg-black' : 'bg-[#D5CEC2]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition duration-200 ${
                        isOutsideMadurai ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {isOutsideMadurai && (
                  <div className="pt-2 border-t border-[#EAE5DC] space-y-1.5 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-[#1E2522]">
                        Outstation Logistics Charge ({currency})
                      </label>
                      <span className="text-[10px] font-bold text-[#6B4E1B] bg-[#FCF3E1] px-2 py-0.5 rounded-full tabular-nums">
                        +{formatCurrency(outstationCharge, currency)}
                      </span>
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={outstationCharge}
                      onChange={e =>
                        syncBudgetAndLocation(baseBudget, true, Number(e.target.value))
                      }
                      className="w-full px-3 py-1.5 text-xs bg-white border border-[#EAE5DC] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#143D2B] font-mono font-bold text-[#1E2522]"
                      placeholder="15000"
                    />
                  </div>
                )}
              </div>

              <p className="text-[11px] text-neutral-500 mt-1.5 tabular-nums">
                Estimated Budget Total: <strong>{formatCurrency(formData.estimatedBudget, currency)}</strong>
                {isOutsideMadurai && ` (Base ${formatCurrency(baseBudget, currency)} + Logistics ${formatCurrency(outstationCharge, currency)})`}
              </p>
            </div>
          </div>
        </div>

        {/* Center Column: Site Location Details */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
          <div className="border-b border-neutral-100 pb-3">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-700" />
              <span>Site Location & Address</span>
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">Physical destination for site inspection & logistics.</p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Site Street Address *</label>
              <textarea
                rows={3}
                value={formData.siteAddress}
                onChange={e => setFormData({ ...formData, siteAddress: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700 resize-none"
                placeholder="e.g. Villa 42, Palm Meadows Enclave, Phase 2, Sarjapur Road"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">City / Region</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={e => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
                  placeholder="e.g. Bengaluru"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Postal / Pin Code</label>
                <input
                  type="text"
                  value={formData.pincode}
                  onChange={e => setFormData({ ...formData, pincode: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
                  placeholder="560035"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Prominent Landmark</label>
              <input
                type="text"
                value={formData.landmark}
                onChange={e => setFormData({ ...formData, landmark: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
                placeholder="e.g. Behind Wipro Corporate Office, Gate 3"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Special Client Directives & Notes</label>
              <textarea
                rows={4}
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700 resize-none"
                placeholder="Specific aesthetic preferences, pet-friendly plants, fragrance requests, accessibility constraints..."
              />
            </div>
          </div>
        </div>

        {/* Right Column: Project Requirements Scope Checklist */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
          <div className="border-b border-neutral-100 pb-3">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center justify-between">
              <span>Required Scope Elements</span>
              <span className="text-xs font-semibold text-emerald-800">
                {formData.projectRequirements.length} added
              </span>
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">Elements requested by client. Edit, delete, or add as needed.</p>
          </div>

          {/* List of requirements or empty state */}
          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {formData.projectRequirements.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-neutral-300 text-center bg-neutral-50/60">
                <p className="text-xs font-semibold text-neutral-700">No scope elements added yet</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">Options start empty. Click a suggestion below or type a custom element to add it.</p>
              </div>
            ) : (
              formData.projectRequirements.map((req, i) => {
                const isEditing = editingReqIndex === i;
                if (isEditing) {
                  return (
                    <div key={i} className="flex items-center gap-1.5 p-2 bg-emerald-50/80 border border-emerald-300 rounded-lg">
                      <input
                        type="text"
                        value={editingReqText}
                        onChange={e => setEditingReqText(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveEditReq(i);
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            setEditingReqIndex(null);
                          }
                        }}
                        autoFocus
                        className="flex-1 px-2 py-1 text-xs bg-white border border-emerald-400 rounded focus:outline-none focus:ring-1 focus:ring-emerald-700 font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEditReq(i)}
                        className="p-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
                        title="Save edit"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingReqIndex(null)}
                        className="p-1 rounded bg-neutral-200 hover:bg-neutral-300 text-neutral-700 transition-colors"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                }

                return (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg text-xs border border-neutral-200 bg-white hover:border-emerald-300 hover:bg-neutral-50/70 transition-all group"
                  >
                    <span className="font-medium text-neutral-800 break-words flex-1">{req}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <EditActionButton
                        size="sm"
                        onClick={() => handleStartEditReq(i, req)}
                        title="Edit requirement"
                      />
                      <DeleteActionButton
                        size="sm"
                        onClick={() => handleDeleteReq(i)}
                        title="Delete requirement"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Suggestions Chips (only if not already added) */}
          <div className="pt-2 border-t border-neutral-100">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1.5">
              Quick Suggestions (Click to Add):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_REQUIREMENTS.filter(r => !formData.projectRequirements.includes(r)).slice(0, 8).map(sug => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => handleAddSuggestedReq(sug)}
                  className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-100 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-200 border border-neutral-200 text-neutral-600 transition-colors"
                >
                  + {sug}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-neutral-100">
            <label className="block text-xs font-medium text-neutral-700 mb-1">Add Custom Scope Element</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={customReq}
                onChange={e => setCustomReq(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCustomRequirement())}
                placeholder="e.g. Zen Buddha Statue with lily pond"
                className="flex-1 px-3 py-1.5 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-700"
              />
              <button
                type="button"
                onClick={addCustomRequirement}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors shadow-2xs flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Save & Next Step Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#EAE5DC] mt-4">
        <div className="flex items-center gap-2">
          {isSavedNotice && (
            <span className="text-xs text-[#185437] bg-[#E2F2E8] border border-[#CBE4D4] px-3 py-1.5 rounded-full flex items-center gap-1.5 font-bold animate-fade-in shadow-2xs">
              <CheckCircle className="w-4 h-4 text-[#17593A]" />
              <span>Step 1: Enquiry details saved successfully!</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full shadow-xs transition-all cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#A7E3BF]" />
            <span>Save Enquiry</span>
          </button>

          <button
            type="button"
            onClick={handleNextStep}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#184B8C] bg-[#E9F2FC] hover:bg-[#D6E6F9] border border-[#D6E6F9] rounded-full shadow-2xs transition-all cursor-pointer"
          >
            <span>Proceed to Step 2: Site Assessment</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#184B8C]" />
          </button>
        </div>
      </div>
    </div>
  );
};
