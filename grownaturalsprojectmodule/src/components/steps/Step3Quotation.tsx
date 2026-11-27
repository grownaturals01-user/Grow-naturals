import React, { useState, useEffect } from 'react';
import { LandscapingProject, QuotationData, QuotationLineItem } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { calculateQuotationSummary, formatCurrency } from '../../utils/calculations';
import { PdfQuotationService } from '../../services/pdfQuotationService';
import { AiQuickQuoteModal } from '../modals/AiQuickQuoteModal';
import { Calculator, Plus, Trash2, CheckCircle, ArrowRight, Printer, Check, Clock, XCircle, FileText, Download, Loader2, Sparkles, Pencil, X, ShieldCheck, CheckCircle2, Lock } from 'lucide-react';
import { QuickTurfVarietySelector } from '../common/QuickTurfVarietySelector';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import { useCalculator } from '../../context/CalculatorContext';

interface Step3QuotationProps {
  project: LandscapingProject;
  onOpenPrintModal: () => void;
}

const PRESET_ITEMS: Array<Omit<QuotationLineItem, 'id' | 'total'>> = [
  { category: 'materials', name: 'Premium Red Topsoil', spec: 'Screened agricultural red soil', quantity: 2, unit: 'Truck', unitPrice: 18500 },
  { category: 'materials', name: 'Washed River Sand', spec: 'Cushion & aeration sand', quantity: 1, unit: 'Truck', unitPrice: 14000 },
  { category: 'materials', name: 'Organic Vermicompost', spec: 'Enriched cow dung compost (50kg bag)', quantity: 30, unit: 'Bags', unitPrice: 420 },
  { category: 'materials', name: 'Kadappa Stone Steppers', spec: '2ft x 1ft natural black stepping slabs', quantity: 50, unit: 'Pcs', unitPrice: 380 },
  { category: 'plants', name: 'Bermuda Tifdwarf Turf Sod', spec: 'Farm fresh carpet grass rolls', quantity: 1500, unit: 'Sq.Ft', unitPrice: 28 },
  { category: 'plants', name: 'Korean Velvet Grass Turf', spec: 'Dense carpet lawn sod for ornamental beds', quantity: 500, unit: 'Sq.Ft', unitPrice: 32 },
  { category: 'plants', name: 'Specimen Plumeria Alba Tree', spec: '7ft height, branched flowering frangipani', quantity: 2, unit: 'Nos', unitPrice: 6500 },
  { category: 'plants', name: 'Areca Palm Screening Clumps', spec: '6ft bushy multi-stem palms', quantity: 20, unit: 'Nos', unitPrice: 950 },
  { category: 'pots', name: 'FRP Contemporary Planters', spec: '24 inch tall cylindrical matte charcoal', quantity: 4, unit: 'Nos', unitPrice: 3800 },
  { category: 'labour', name: 'Site Earthwork & Soil Grading', spec: 'Levelling, rotavating & grading crew', quantity: 12, unit: 'Man-days', unitPrice: 900 },
  { category: 'labour', name: 'Turf Laying & Stone Masonry Team', spec: 'Specialist lawn turf installation', quantity: 15, unit: 'Man-days', unitPrice: 1050 },
  { category: 'transport', name: 'Nursery Stock Transport', spec: 'Mini-truck freight from farm to site', quantity: 2, unit: 'Trips', unitPrice: 3200 },
];

export const Step3Quotation: React.FC<Step3QuotationProps> = ({ project, onOpenPrintModal }) => {
  const {
    updateProjectStep,
    updateQuotationStatus,
    approveAndConvertToProject,
    markEnquiryClientRejected,
    markEnquiryNoResponse,
    recordMaterialChange,
    setSelectedStep,
    currency,
  } = useProjects();
  const { openCalculator } = useCalculator();
  const [data, setData] = useState<QuotationData>(project.step3Quotation);
  const [showAiQuoteModal, setShowAiQuoteModal] = useState(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all');
  const [isSavedNotice, setIsSavedNotice] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  useEffect(() => {
    setData(project.step3Quotation);
  }, [project.step3Quotation]);

  // New item state
  const [newItemName, setNewItemName] = useState('');
  const [newItemSpec, setNewItemSpec] = useState('');
  const [newItemCat, setNewItemCat] = useState<QuotationLineItem['category']>('materials');
  const [newItemQty, setNewItemQty] = useState(1);
  const [newItemUnit, setNewItemUnit] = useState('Nos');
  const [newItemPrice, setNewItemPrice] = useState(1000);

  // Approval modal / quick approve state
  const [approverName, setApproverName] = useState(project.step1Enquiry.clientName || '');
  const [poReference, setPoReference] = useState(`PO-${new Date().toISOString().split('T')[0]}`);

  const isContractLocked = Boolean(project.isConvertedToProject || project.lockedApprovedQuotation);
  const summary = calculateQuotationSummary(data.items, data.taxPercent, data.discountAmount);

  const handleSave = () => {
    if (isContractLocked) return;
    updateProjectStep(project.id, 'step3Quotation', data);
    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 2000);
  };

  const updateItem = (id: string, field: keyof QuotationLineItem, value: any) => {
    if (isContractLocked) return;
    const updated = data.items.map(item => {
      if (item.id === id) {
        const next = { ...item, [field]: value };
        if (field === 'quantity' || field === 'unitPrice') {
          next.total = Number(next.quantity) * Number(next.unitPrice);
        }
        return next;
      }
      return item;
    });
    setData({ ...data, items: updated });
    updateProjectStep(project.id, 'step3Quotation', { ...data, items: updated });
  };

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemForm, setEditItemForm] = useState<QuotationLineItem | null>(null);

  const startEditItem = (item: QuotationLineItem) => {
    if (isContractLocked) return;
    setEditingItemId(item.id);
    setEditItemForm({ ...item });
  };

  const saveEditItem = () => {
    if (isContractLocked || !editItemForm) return;
    const qty = Number(editItemForm.quantity) || 0;
    const price = Number(editItemForm.unitPrice) || 0;
    const updatedForm: QuotationLineItem = {
      ...editItemForm,
      quantity: qty,
      unitPrice: price,
      total: qty * price,
    };
    const updated = data.items.map(item => (item.id === editItemForm.id ? updatedForm : item));
    setData({ ...data, items: updated });
    updateProjectStep(project.id, 'step3Quotation', { ...data, items: updated });
    setEditingItemId(null);
    setEditItemForm(null);
  };

  const cancelEditItem = () => {
    setEditingItemId(null);
    setEditItemForm(null);
  };

  const removeItem = (id: string) => {
    if (isContractLocked) return;
    const updated = data.items.filter(i => i.id !== id);
    setData({ ...data, items: updated });
    updateProjectStep(project.id, 'step3Quotation', { ...data, items: updated });
    if (editingItemId === id) {
      setEditingItemId(null);
      setEditItemForm(null);
    }
  };

  const addItem = () => {
    if (isContractLocked) return;
    if (!newItemName.trim()) return;
    const item: QuotationLineItem = {
      id: `item-${Date.now()}`,
      category: newItemCat,
      name: newItemName.trim(),
      spec: newItemSpec.trim() || 'Standard landscape specification',
      quantity: Number(newItemQty) || 1,
      unit: newItemUnit.trim() || 'Nos',
      unitPrice: Number(newItemPrice) || 0,
      total: (Number(newItemQty) || 1) * (Number(newItemPrice) || 0),
    };
    const updated = [...data.items, item];
    setData({ ...data, items: updated });
    recordMaterialChange(project.id, `Added material: ${item.name} (${item.quantity} ${item.unit})`, updated);
    setNewItemName('');
    setNewItemSpec('');
  };

  const quickAddPreset = (preset: typeof PRESET_ITEMS[0]) => {
    if (isContractLocked) return;
    const item: QuotationLineItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      category: preset.category,
      name: preset.name,
      spec: preset.spec,
      quantity: preset.quantity,
      unit: preset.unit,
      unitPrice: preset.unitPrice,
      total: preset.quantity * preset.unitPrice,
    };
    const updated = [...data.items, item];
    setData({ ...data, items: updated });
    recordMaterialChange(project.id, `Added material preset: ${item.name}`, updated);
  };

  const handleStatusChange = (status: QuotationData['status']) => {
    if (isContractLocked) return;
    const isApproved = status === 'Approved';
    if (isApproved && !project.isConvertedToProject) {
      approveAndConvertToProject(project.id, approverName || project.step1Enquiry.clientName, poReference);
      return;
    }

    const updated: QuotationData = {
      ...data,
      status,
      approvedDate: isApproved ? new Date().toISOString().split('T')[0] : data.approvedDate,
      approvedByName: isApproved ? (approverName || project.step1Enquiry.clientName) : data.approvedByName,
      approvalReferencePo: isApproved ? poReference : data.approvalReferencePo,
    };
    setData(updated);
    updateProjectStep(project.id, 'step3Quotation', updated);
    updateQuotationStatus(project.id, status, approverName, poReference);
  };

  const handleNextStep = () => {
    handleSave();
    setSelectedStep('advance_planning');
  };

  const filteredItems = activeCategoryFilter === 'all'
    ? data.items
    : data.items.filter(i => i.category === activeCategoryFilter);

  const getStatusBadge = () => {
    switch (data.status) {
      case 'Approved':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-md">
            <Check className="w-3.5 h-3.5" /> Approved by Customer
          </span>
        );
      case 'Sent':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold text-blue-800 bg-blue-100 px-2.5 py-1 rounded-md">
            <Clock className="w-3.5 h-3.5" /> Sent to Customer
          </span>
        );
      case 'In Review':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-md">
            <Clock className="w-3.5 h-3.5" /> In Negotiation / Review
          </span>
        );
      case 'Rejected':
        return (
          <span className="flex items-center gap-1 text-xs font-semibold text-rose-800 bg-rose-100 px-2.5 py-1 rounded-md">
            <XCircle className="w-3.5 h-3.5" /> Rejected / Needs Revision
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-xs font-semibold text-neutral-700 bg-neutral-200 px-2.5 py-1 rounded-md">
            Draft Quotation
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-neutral-200 rounded-xl p-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
              Step 3 of 7 · Commercial Proposal
            </span>
            <span aria-hidden="true" className="text-neutral-300">·</span>
            <span className="text-xs text-neutral-500 font-mono">{data.quotationNumber}</span>
          </div>
          <h2 className="text-xl font-bold text-neutral-900 mt-1">Itemized Quotation & Customer Approval</h2>
          <p className="text-xs text-neutral-500 mt-1">
            Bill of quantities across materials, plants & lawn sod, pots, labour, and transport with tax and approval sign-off.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {getStatusBadge()}

          <button
            type="button"
            onClick={() =>
              openCalculator({
                layout: 'pricing',
                buyingPrice: Number(newItemPrice) || 300,
                gstPercent: Number(data.taxPercent) || 18,
                itemName: newItemName.trim() || 'Quotation Item Price',
                unit: newItemUnit || 'Nos',
                onApplyPrice: (price) => setNewItemPrice(price),
              })
            }
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F1EDE5] border border-[#E7DEC9] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            title="Open Product Pricing & GST Calculator"
          >
            <Calculator className="w-3.5 h-3.5 text-[#17593A]" />
            <span>Calculator</span>
          </button>

          {!isContractLocked && (
            <button
              onClick={() => setShowAiQuoteModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-800 to-teal-800 hover:from-emerald-900 hover:to-teal-900 rounded-lg shadow-xs transition-all hover:scale-[1.02]"
              title="Generate AI-powered Quick Quote with material and labor costs"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
              <span>AI Quick Quote</span>
            </button>
          )}

          <button
            onClick={async () => {
              try {
                setIsDownloadingPdf(true);
                await PdfQuotationService.downloadQuotationPdf(project);
              } catch (e) {
                console.error(e);
              } finally {
                setIsDownloadingPdf(false);
              }
            }}
            disabled={isDownloadingPdf}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors shadow-xs disabled:opacity-50"
            title="Download formatted PDF quotation document with company branding and cost breakdowns"
          >
            {isDownloadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>{isDownloadingPdf ? 'Generating PDF...' : 'Download Formatted PDF'}</span>
          </button>

          <button
            onClick={onOpenPrintModal}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
            title="Preview quotation document with company branding and custom options"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Preview & Customize</span>
          </button>

          {isSavedNotice && (
            <span className="text-xs text-emerald-700 flex items-center gap-1 font-medium">
              <CheckCircle className="w-3.5 h-3.5" /> Saved
            </span>
          )}

          {!isContractLocked && (
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] rounded-full shadow-2xs transition-all cursor-pointer"
              title="Save Quotation Data"
            >
              <CheckCircle className="w-3.5 h-3.5 text-[#17593A]" />
              <span>Save Quotation</span>
            </button>
          )}

          {!isContractLocked ? (
            <button
              type="button"
              onClick={() => approveAndConvertToProject(project.id)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full shadow-xs transition-all cursor-pointer"
              title="Convert Enquiry to Active Project and Enter Projects Pipeline"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#A7E3BF]" />
              <span>Move to Projects</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#A7E3BF]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSelectedStep('extra_work')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-800" />
              <span>Add Variation / Extra Work</span>
              <ArrowRight className="w-3.5 h-3.5 text-amber-900" />
            </button>
          )}
        </div>
      </div>

      {/* Locked Original Contract Banner + Revision History */}
      {isContractLocked && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-emerald-950">
                  Original Approved Quotation Locked ({project.lockedApprovedQuotation?.revisionCode || data.quotationNumber})
                </h4>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Original Contract Value:{' '}
                  <strong className="tabular-nums font-black">
                    {formatCurrency(project.originalContractValue || summary.totalQuotation, currency)}
                  </strong>
                  . Any new work added after conversion must be recorded as a separate Extra Work variation without overwriting this agreement.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedStep('extra_work')}
              className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Extra Work Variation</span>
            </button>
          </div>

          {project.quotationRevisions && project.quotationRevisions.length > 0 && (
            <div className="pt-2 border-t border-emerald-200/80 flex items-center gap-2 flex-wrap text-[11px]">
              <span className="font-bold text-emerald-900">Revision History:</span>
              {project.quotationRevisions.map((rev) => (
                <span
                  key={rev.id}
                  className={`px-2.5 py-0.5 rounded-full font-mono font-bold border ${
                    rev.status === 'Approved'
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white text-neutral-600 border-emerald-200'
                  }`}
                >
                  {rev.revisionCode} · {formatCurrency(rev.grandTotal, currency)} ({rev.status})
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* AI Quick Quote Recommendation Banner (hidden once original contract is locked) */}
      {!isContractLocked && (
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50/60 border border-emerald-200/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4 text-emerald-700" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wide">
                Smart Estimator: AI Quick Quote
              </h4>
              <span className="text-[10px] bg-emerald-200/70 text-emerald-900 px-2 py-0.2 rounded-full font-semibold">
                Powered by Gemini
              </span>
            </div>
            <p className="text-xs text-neutral-600 mt-0.5">
              Estimate plant counts, carpet sod rolls, garden pavers, soil volumes, and labor wages tailored to {project.title}&apos;s plot dimensions.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowAiQuoteModal(true)}
          className="self-start sm:self-auto px-4 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 active:scale-[0.98] rounded-xl transition-all shadow-xs flex items-center gap-1.5 shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
          <span>Launch AI Quick Quote</span>
        </button>
      </div>
      )}

      {/* Customer Approval Card */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-700" />
              <span>Customer Approval Workflow</span>
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              {isContractLocked
                ? 'Original contract quotation is locked. Track additional changes via Extra Work variations.'
                : 'Track client sign-off before collecting advance and mobilizing resources.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={isContractLocked}
              onClick={() => handleStatusChange('Draft')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                data.status === 'Draft' ? 'bg-neutral-800 text-white font-semibold' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Draft
            </button>
            <button
              disabled={isContractLocked}
              onClick={() => handleStatusChange('Sent')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                data.status === 'Sent' ? 'bg-blue-700 text-white font-semibold' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Mark Sent
            </button>
            <button
              disabled={isContractLocked}
              onClick={() => handleStatusChange('In Review')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                data.status === 'In Review' ? 'bg-amber-600 text-white font-semibold' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              In Review
            </button>
            <button
              disabled={isContractLocked}
              onClick={() => handleStatusChange('Approved')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-75 disabled:cursor-not-allowed ${
                data.status === 'Approved' ? 'bg-emerald-800 text-white shadow-xs' : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isContractLocked ? 'Approved & Locked' : 'Approve & Move to Active Projects'}</span>
            </button>
          </div>
        </div>

        {data.status === 'Approved' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 bg-emerald-50/40 -mx-5 -mb-5 p-5 rounded-b-xl border-t border-emerald-100">
            <div>
              <label className="block text-xs font-medium text-emerald-900 mb-1">Approved By (Customer)</label>
              <input
                type="text"
                readOnly={isContractLocked}
                value={approverName}
                onChange={e => !isContractLocked && setApproverName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-emerald-300 rounded-lg bg-white read-only:bg-emerald-50/60"
                placeholder="Dr. Arvind Swaminathan"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-900 mb-1">Client PO / Approval Ref</label>
              <input
                type="text"
                readOnly={isContractLocked}
                value={poReference}
                onChange={e => !isContractLocked && setPoReference(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-emerald-300 rounded-lg bg-white font-mono read-only:bg-emerald-50/60"
                placeholder="PO-2026-081"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-900 mb-1">Approval Date</label>
              <input
                type="date"
                readOnly={isContractLocked}
                value={data.approvedDate || new Date().toISOString().split('T')[0]}
                onChange={e => !isContractLocked && setData({ ...data, approvedDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-emerald-300 rounded-lg bg-white read-only:bg-emerald-50/60"
              />
            </div>
          </div>
        )}
      </div>

      {/* Quick Dynamic Turf Grass Variety Change (Auto-recalculates Lawn Quotation) */}
      {!isContractLocked && <QuickTurfVarietySelector project={project} compact={true} />}

      {/* Bill of Quantities Items Table */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        {/* Filter bar */}
        <div className="p-4 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-neutral-50/50">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-xs font-medium text-neutral-500 mr-1">Filter:</span>
            {['all', 'materials', 'plants', 'pots', 'labour', 'transport'].map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategoryFilter(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                  activeCategoryFilter === cat
                    ? 'bg-emerald-800 text-white font-semibold'
                    : 'bg-white text-neutral-600 hover:text-neutral-900 border border-neutral-200'
                }`}
              >
                {cat === 'all' ? 'All Items' : cat}
              </button>
            ))}
          </div>

          <div className="text-xs text-neutral-500 font-medium">
            {filteredItems.length} items listed
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-600 font-semibold border-b border-neutral-200">
              <tr>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Item Name & Botanical/Material Spec</th>
                <th className="py-2.5 px-3 w-20 text-right">Qty</th>
                <th className="py-2.5 px-3 w-24">Unit</th>
                <th className="py-2.5 px-3 w-28 text-right">Unit Price ({currency})</th>
                <th className="py-2.5 px-4 w-32 text-right">Total ({currency})</th>
                <th className="py-2.5 px-2 w-10 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-neutral-400">
                    <p className="font-semibold text-xs text-neutral-600">No quotation line items in this view</p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">Use the form below to add items or click AI Quick Quote above.</p>
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => {
                  const isEditing = editingItemId === item.id && editItemForm;
                  if (isEditing) {
                    const rowTotal = (Number(editItemForm.quantity) || 0) * (Number(editItemForm.unitPrice) || 0);
                    return (
                      <tr key={item.id} className="bg-emerald-50/80 border-y-2 border-emerald-300">
                        <td className="py-2.5 px-3">
                          <select
                            value={editItemForm.category}
                            onChange={e => setEditItemForm({ ...editItemForm, category: e.target.value as any })}
                            className="w-full pl-2.5 pr-7 py-1 text-xs border border-emerald-400 rounded bg-white capitalize bg-[length:12px_12px] bg-[position:right_0.45rem_center]"
                          >
                            <option value="materials">Materials</option>
                            <option value="plants">Plants & Turf</option>
                            <option value="pots">Pots & Planters</option>
                            <option value="labour">Labour & Trades</option>
                            <option value="transport">Transport</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            value={editItemForm.name}
                            onChange={e => setEditItemForm({ ...editItemForm, name: e.target.value })}
                            placeholder="Item name"
                            className="w-full px-2 py-1 text-xs border border-emerald-400 rounded bg-white font-semibold mb-1"
                          />
                          <input
                            type="text"
                            value={editItemForm.spec}
                            onChange={e => setEditItemForm({ ...editItemForm, spec: e.target.value })}
                            placeholder="Botanical / material specification"
                            className="w-full px-2 py-0.5 text-[11px] border border-emerald-300 rounded bg-white text-neutral-600"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <input
                            type="number"
                            value={editItemForm.quantity}
                            onChange={e => setEditItemForm({ ...editItemForm, quantity: Number(e.target.value) })}
                            className="w-16 px-1.5 py-1 text-right border border-emerald-400 rounded bg-white tabular-nums text-xs"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <input
                            type="text"
                            value={editItemForm.unit}
                            onChange={e => setEditItemForm({ ...editItemForm, unit: e.target.value })}
                            className="w-16 px-1.5 py-1 border border-emerald-400 rounded bg-white text-xs"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <input
                            type="number"
                            value={editItemForm.unitPrice}
                            onChange={e => setEditItemForm({ ...editItemForm, unitPrice: Number(e.target.value) })}
                            className="w-20 px-1.5 py-1 text-right border border-emerald-400 rounded bg-white tabular-nums text-xs"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-950 tabular-nums">
                          {formatCurrency(rowTotal, currency)}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={saveEditItem}
                              className="p-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
                              title="Save changes"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditItem}
                              className="p-1 rounded bg-neutral-200 hover:bg-neutral-300 text-neutral-700 transition-colors"
                              title="Cancel edit"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={item.id} className="hover:bg-neutral-50/70 transition-colors">
                      <td className="py-2.5 px-4">
                        <span className="capitalize font-semibold text-neutral-700">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-neutral-900">{item.name}</div>
                        <div className="text-[11px] text-neutral-500">{item.spec}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {isContractLocked ? (
                          <span className="font-semibold text-neutral-800 tabular-nums">{item.quantity}</span>
                        ) : (
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={e => updateItem(item.id, 'quantity', Number(e.target.value))}
                            className="w-16 px-1.5 py-1 text-right border border-neutral-300 rounded tabular-nums"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {isContractLocked ? (
                          <span className="text-neutral-700">{item.unit}</span>
                        ) : (
                          <input
                            type="text"
                            value={item.unit}
                            onChange={e => updateItem(item.id, 'unit', e.target.value)}
                            className="w-20 px-1.5 py-1 border border-neutral-300 rounded"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {isContractLocked ? (
                          <span className="font-semibold text-neutral-800 tabular-nums">{formatCurrency(item.unitPrice, currency)}</span>
                        ) : (
                          <input
                            type="number"
                            value={item.unitPrice}
                            onChange={e => updateItem(item.id, 'unitPrice', Number(e.target.value))}
                            className="w-24 px-1.5 py-1 text-right border border-neutral-300 rounded tabular-nums"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold text-neutral-900 tabular-nums">
                        {formatCurrency(item.total, currency)}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        {isContractLocked ? (
                          <span className="inline-flex items-center justify-center p-1 text-emerald-700" title="Locked original contract item">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                openCalculator({
                                  layout: 'pricing',
                                  buyingPrice: Number(item.unitPrice) || 0,
                                  gstPercent: Number(data.taxPercent) || 18,
                                  itemName: item.name,
                                  unit: item.unit,
                                  onApplyPrice: (price) => updateItem(item.id, 'unitPrice', price),
                                })
                              }
                              className="p-1.5 rounded-lg bg-[#FAF8F4] hover:bg-black text-[#4B524E] hover:text-white border border-[#EAE5DC] transition-colors cursor-pointer"
                              title="Calculate Selling Price & GST"
                            >
                              <Calculator className="w-3 h-3" />
                            </button>
                            <EditActionButton
                              size="sm"
                              onClick={() => startEditItem(item)}
                              title="Edit full item specifications"
                            />
                            <DeleteActionButton
                              size="sm"
                              onClick={() => removeItem(item.id)}
                              title="Remove item"
                            />
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Quick Add Custom Item Row (locked after conversion) */}
        {!isContractLocked && (
        <div className="p-4 bg-neutral-50 border-t border-neutral-200">
          <div className="text-xs font-bold text-neutral-800 mb-2">Add Item to Quotation:</div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <select
              value={newItemCat}
              onChange={e => setNewItemCat(e.target.value as any)}
              className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
            >
              <option value="materials">Materials</option>
              <option value="plants">Plants & Turf</option>
              <option value="pots">Pots & Planters</option>
              <option value="labour">Labour & Trades</option>
              <option value="transport">Transport & Machinery</option>
            </select>

            <input
              type="text"
              placeholder="Item name (e.g. Red Soil)"
              value={newItemName}
              onChange={e => setNewItemName(e.target.value)}
              className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
            />

            <input
              type="text"
              placeholder="Specification..."
              value={newItemSpec}
              onChange={e => setNewItemSpec(e.target.value)}
              className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
            />

            <input
              type="number"
              placeholder="Qty"
              value={newItemQty}
              onChange={e => setNewItemQty(Number(e.target.value))}
              className="sm:col-span-1 px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums text-right"
            />

            <input
              type="text"
              placeholder="Unit"
              value={newItemUnit}
              onChange={e => setNewItemUnit(e.target.value)}
              className="sm:col-span-1 px-2.5 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
            />

            <div className="sm:col-span-1 flex items-center gap-1">
              <input
                type="number"
                placeholder="Price"
                value={newItemPrice}
                onChange={e => setNewItemPrice(Number(e.target.value))}
                className="w-full min-w-0 px-2 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums text-right"
              />
              <button
                type="button"
                onClick={() =>
                  openCalculator({
                    layout: 'pricing',
                    buyingPrice: Number(newItemPrice) || 300,
                    gstPercent: Number(data.taxPercent) || 18,
                    itemName: newItemName.trim() || 'New Quotation Item',
                    unit: newItemUnit || 'Nos',
                    onApplyPrice: (price) => setNewItemPrice(price),
                  })
                }
                title="Open Product Pricing Calculator"
                className="p-1.5 rounded-lg bg-white hover:bg-black text-neutral-700 hover:text-white border border-neutral-300 transition-colors shrink-0 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={addItem}
              className="sm:col-span-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          {/* Quick preset chips */}
          <div className="mt-3 flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-neutral-500 font-medium mr-1">Quick Add Presets:</span>
            {PRESET_ITEMS.slice(0, 5).map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => quickAddPreset(p)}
                className="text-[11px] bg-white border border-neutral-300 hover:border-emerald-500 hover:text-emerald-800 text-neutral-700 px-2 py-0.5 rounded transition-colors"
              >
                + {p.name}
              </button>
            ))}
          </div>
        </div>
        )}
      </div>

      {/* Financial Summary & Tax Calculation Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown Bar */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-neutral-900">Quotation Category Breakdown</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-neutral-100">
              <span className="text-neutral-600">Materials & Hardscape</span>
              <span className="font-semibold text-neutral-900 tabular-nums">
                {formatCurrency(summary.materialsTotal, currency)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-neutral-100">
              <span className="text-neutral-600">Plants & Lawn Turf</span>
              <span className="font-semibold text-neutral-900 tabular-nums">
                {formatCurrency(summary.plantsTotal, currency)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-neutral-100">
              <span className="text-neutral-600">Pots, Planters & Decor</span>
              <span className="font-semibold text-neutral-900 tabular-nums">
                {formatCurrency(summary.potsTotal, currency)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-neutral-100">
              <span className="text-neutral-600">Skilled & Unskilled Labour</span>
              <span className="font-semibold text-neutral-900 tabular-nums">
                {formatCurrency(summary.labourTotal, currency)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-neutral-100">
              <span className="text-neutral-600">Transport & Machinery Trips</span>
              <span className="font-semibold text-neutral-900 tabular-nums">
                {formatCurrency(summary.transportTotal, currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Subtotal, Tax, Discount & Total */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-neutral-900">Commercial Total & Tax Configuration</h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1 border-b border-neutral-100">
              <span className="text-neutral-600 font-medium">Subtotal (Gross Item Total)</span>
              <span className="font-bold text-neutral-900 tabular-nums text-sm">
                {formatCurrency(summary.subtotal, currency)}
              </span>
            </div>

            <div className="flex justify-between items-center py-1 border-b border-neutral-100">
              <span className="text-neutral-600">Project Discount ({currency})</span>
              <input
                type="number"
                readOnly={isContractLocked}
                value={data.discountAmount}
                onChange={e => !isContractLocked && setData({ ...data, discountAmount: Number(e.target.value) })}
                className="w-28 px-2 py-1 text-right text-xs border border-neutral-300 rounded tabular-nums read-only:bg-neutral-50"
                placeholder="0"
              />
            </div>

            <div className="flex justify-between items-center py-1 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="text-neutral-600">Tax / GST Rate:</span>
                <select
                  disabled={isContractLocked}
                  value={data.taxPercent}
                  onChange={e => !isContractLocked && setData({ ...data, taxPercent: Number(e.target.value) })}
                  className="px-2 py-1 text-xs border border-neutral-300 rounded bg-white disabled:bg-neutral-50 disabled:cursor-not-allowed"
                >
                  <option value={0}>0% (Tax Exempt)</option>
                  <option value={5}>5% (Reduced)</option>
                  <option value={12}>12% (Standard Horticulture)</option>
                  <option value={18}>18% (Commercial / GST)</option>
                </select>
              </div>
              <span className="font-semibold text-neutral-800 tabular-nums">
                +{formatCurrency(summary.taxAmount, currency)}
              </span>
            </div>

            <div className="flex justify-between items-baseline pt-2 bg-emerald-50/60 p-3 rounded-lg border border-emerald-200">
              <div>
                <span className="text-xs font-bold text-emerald-950 uppercase tracking-wide">
                  Final Quoted Total
                </span>
                <div className="text-[10px] text-neutral-500">Includes all materials, plants, labour, and taxes</div>
              </div>
              <span className="text-xl font-bold text-emerald-900 tabular-nums">
                {formatCurrency(summary.totalQuotation, currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Client Decision & Flow Transition Panel (shown prior to conversion) */}
      {!isContractLocked && (
      <div className="bg-white border border-[#EAE5DC] rounded-[24px] p-5 space-y-3 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#17593A]" />
            <h3 className="text-sm font-bold text-[#1E2522]">
              Client Quotation Decision & Project Works Transition
            </h3>
          </div>
          <span className="text-xs text-[#6B726E] font-medium">Separated Outcome Workflow</span>
        </div>

        <p className="text-xs text-[#5C6661]">
          Once the 3 enquiry steps are complete and client accepts this quotation, click <strong>Move to Projects</strong> to graduate this enquiry into the active projects pipeline. If the client declines or stops responding, mark them accordingly so they remain standing in the Enquiry registry.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
          {/* Confirmed -> Move to Project */}
          <button
            type="button"
            onClick={() => {
              approveAndConvertToProject(project.id);
            }}
            className="p-3.5 bg-black hover:bg-[#1E1E1E] text-white rounded-2xl text-xs font-bold transition-all shadow-xs flex flex-col items-start gap-1 text-left sm:col-span-2 cursor-pointer border border-black"
          >
            <div className="flex items-center gap-1.5 text-[#A7E3BF]">
              <Sparkles className="w-4 h-4 text-[#A7E3BF]" />
              <span className="text-sm font-black text-white">Move to Projects (Start Execution)</span>
            </div>
            <span className="text-[11px] font-normal text-[#DDF0E4]">
              Graduates enquiry through Step 3 and starts active Projects Pipeline →
            </span>
          </button>

          {/* Save Option */}
          <button
            type="button"
            onClick={handleSave}
            className="p-3.5 bg-[#FAF8F4] hover:bg-[#F7F3EC] text-[#1E2522] border border-[#EAE5DC] rounded-2xl text-xs font-bold transition-all shadow-2xs flex flex-col items-start gap-1 text-left cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-[#143D2B]">
              <CheckCircle className="w-4 h-4" />
              <span>Save Quotation</span>
            </div>
            <span className="text-[11px] font-normal text-[#6B726E]">
              Save current items, tax & margins
            </span>
          </button>

          {/* No Response -> Stands in Enquiry */}
          <button
            type="button"
            onClick={() => {
              markEnquiryNoResponse(project.id, 'Quotation sent; awaiting client decision');
              setIsSavedNotice(true);
              setTimeout(() => setIsSavedNotice(false), 2500);
            }}
            className="p-3.5 bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 rounded-xl text-xs font-bold transition-all flex flex-col items-start gap-1 text-left"
          >
            <div className="flex items-center gap-1.5 text-amber-800">
              <Clock className="w-4 h-4" />
              <span>No Response (Stands in Enquiry)</span>
            </div>
            <span className="text-[11px] font-normal text-amber-800">
              Client hasn&apos;t answered; logs follow-up reminder
            </span>
          </button>

          {/* Client Rejected -> Stands in Enquiry */}
          <button
            type="button"
            onClick={() => {
              markEnquiryClientRejected(project.id, 'Client declined quotation or opted out');
              setIsSavedNotice(true);
              setTimeout(() => setIsSavedNotice(false), 2500);
            }}
            className="p-3.5 bg-rose-50 hover:bg-rose-100 text-rose-950 border border-rose-300 rounded-xl text-xs font-bold transition-all flex flex-col items-start gap-1 text-left"
          >
            <div className="flex items-center gap-1.5 text-rose-800">
              <XCircle className="w-4 h-4" />
              <span>Client Rejected (Stands in Enquiry)</span>
            </div>
            <span className="text-[11px] font-normal text-rose-800">
              Client declined; recorded in Enquiry page
            </span>
          </button>
        </div>
      </div>
      )}

      {showAiQuoteModal && (
        <AiQuickQuoteModal
          project={project}
          isOpen={showAiQuoteModal}
          onClose={() => setShowAiQuoteModal(false)}
          onApplySuccess={() => {
            setData(project.step3Quotation);
          }}
        />
      )}
    </div>
  );
};
