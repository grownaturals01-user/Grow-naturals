import React, { useState, useMemo } from 'react';
import { LandscapingProject, QuotationRevision } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { formatCurrency } from '../../utils/calculations';
import {
  X,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Coins,
  Eye,
  EyeOff,
  Lock,
  ExternalLink,
  ShieldCheck,
  Camera,
  Package,
  Compass,
  FileText,
  User,
  Sparkles,
} from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';

interface ConvertEnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  enquiry: LandscapingProject;
  currency?: string;
  onConvert: (
    enquiryId: string,
    config: {
      projectId: string;
      startingStatus: 'Upcoming' | 'In Progress' | 'On Hold' | string;
      advanceAmount: number;
      advanceReceivedAmount?: number;
      advancePaymentMode?: 'Bank Transfer' | 'UPI / QR' | 'Cheque' | 'Cash' | 'Card';
      advancePaymentDate?: string;
      advanceReference?: string;
      approvedRevisionId?: string;
      approvedRevisionCode: string;
      extraConditions?: string;
      notes?: string;
    }
  ) => void;
}

export const ConvertEnquiryModal: React.FC<ConvertEnquiryModalProps> = ({
  isOpen,
  onClose,
  enquiry,
  currency = '₹',
  onConvert,
}) => {
  const { projects, selectProject } = useProjects();
  const enquiryCode = enquiry.enquiryId || enquiry.code || 'ENQ-001';

  // Detect duplicate conversion
  const existingLinkedProject = useMemo(
    () =>
      projects.find(
        (p) =>
          p.id !== enquiry.id &&
          (p.id === enquiry.convertedToProjectRecordId ||
            p.convertedFromEnquiryRecordId === enquiry.id ||
            (enquiry.convertedProjectId &&
              p.recordType === 'project' &&
              (p.convertedProjectId === enquiry.convertedProjectId || p.code === enquiry.convertedProjectId)))
      ),
    [projects, enquiry]
  );

  const isAlreadyConverted = Boolean(
    enquiry.isConvertedToProject && (enquiry.convertedToProjectRecordId || existingLinkedProject || enquiry.step1Enquiry?.enquiryStatus === 'Converted to Project')
  );

  // Build selectable quotation revisions list
  const revisionsList: QuotationRevision[] = useMemo(() => {
    if (enquiry.quotationRevisions && enquiry.quotationRevisions.length > 0) {
      return enquiry.quotationRevisions;
    }
    const items = enquiry.step3Quotation?.items || [];
    const fallbackTotal =
      items.reduce((s, i) => s + (Number(i.total) || Number(i.quantity) * Number(i.unitPrice) || 0), 0) ||
      enquiry.step1Enquiry?.estimatedBudget ||
      0;
    return [
      {
        id: 'rev-step3-default',
        revisionCode: enquiry.step3Quotation?.quotationNumber || 'QTN-001',
        versionNumber: 1,
        createdDate: enquiry.updatedAt || new Date().toISOString().split('T')[0],
        grandTotal: fallbackTotal,
        status: enquiry.step3Quotation?.status === 'Approved' ? 'Approved' : 'Sent',
        plantsAmount: 0,
        potsAmount: 0,
        soilFertilizersAmount: 0,
        labourInstallationAmount: 0,
        transportOtherAmount: 0,
        subtotal: fallbackTotal,
        taxAmount: 0,
        taxPercent: enquiry.step3Quotation?.taxPercent || 0,
        discountAmount: enquiry.step3Quotation?.discountAmount || 0,
        isLocked: false,
        items,
        changeDescription: 'Current prepared quotation from Enquiry Step 3',
      },
    ];
  }, [enquiry]);

  const initialSelectedRev =
    revisionsList.find((r) => r.status === 'Approved') || revisionsList[revisionsList.length - 1];

  // Auto-generate unique Project ID that doesn't collide with existing projects
  const suggestedProjectCode = useMemo(() => {
    const existingCodes = new Set(
      projects
        .filter((p) => p.isConvertedToProject && p.recordType !== 'enquiry')
        .map((p) => (p.convertedProjectId || p.code || '').toUpperCase())
    );
    const cleaned = enquiryCode.replace(/^ENQ-/i, '');
    const base = `PRJ-${cleaned || '001'}`;
    if (!existingCodes.has(base.toUpperCase())) return base;
    let idx = 1;
    while (existingCodes.has(`${base}-${idx}`.toUpperCase())) {
      idx++;
    }
    return `${base}-${idx}`;
  }, [projects, enquiryCode]);

  const [selectedRevisionId, setSelectedRevisionId] = useState<string>(initialSelectedRev?.id || '');
  const selectedRev =
    revisionsList.find((r) => r.id === selectedRevisionId) || initialSelectedRev;

  const approvedProjectValue = selectedRev?.grandTotal || 0;

  const [proposedProjectId, setProposedProjectId] = useState<string>(suggestedProjectCode);
  const [startingStatus, setStartingStatus] = useState<'Upcoming' | 'In Progress' | 'On Hold'>('Upcoming');
  const [advanceRequirement, setAdvanceRequirement] = useState<number>(Math.round(approvedProjectValue * 0.4));
  const [hasEditedAdvance, setHasEditedAdvance] = useState(false);
  const [advanceReceived, setAdvanceReceived] = useState<number>(
    Number(enquiry.step4Planning?.advanceReceivedAmount || 0)
  );
  const [advancePaymentMode, setAdvancePaymentMode] = useState<
    'Bank Transfer' | 'UPI / QR' | 'Cheque' | 'Cash' | 'Card'
  >(enquiry.step4Planning?.paymentMode || 'UPI / QR');
  const [advancePaymentDate, setAdvancePaymentDate] = useState<string>(
    enquiry.step4Planning?.advancePaymentDate || new Date().toISOString().split('T')[0]
  );
  const [advanceReference, setAdvanceReference] = useState<string>(
    enquiry.step4Planning?.transactionReference || ''
  );
  const [extraConditions, setExtraConditions] = useState<string>(
    (enquiry.approvedExtraConditions || []).join('\n')
  );
  const [showPreview, setShowPreview] = useState(false);

  if (!isOpen) return null;

  const handleSelectRevision = (rev: QuotationRevision) => {
    setSelectedRevisionId(rev.id);
    if (!hasEditedAdvance) {
      setAdvanceRequirement(Math.round(rev.grandTotal * 0.4));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAlreadyConverted || !proposedProjectId.trim() || !selectedRev) return;

    const cleanReceived = Math.max(0, Number(advanceReceived) || 0);

    onConvert(enquiry.id, {
      projectId: proposedProjectId.trim(),
      startingStatus,
      advanceAmount: Math.max(0, Number(advanceRequirement) || 0),
      advanceReceivedAmount: cleanReceived,
      advancePaymentMode,
      advancePaymentDate: cleanReceived > 0 ? advancePaymentDate : '',
      advanceReference: advanceReference.trim(),
      approvedRevisionId: selectedRev.id,
      approvedRevisionCode: selectedRev.revisionCode,
      extraConditions: extraConditions.trim() || undefined,
      notes: `Finalized with ${selectedRev.revisionCode} (${formatCurrency(approvedProjectValue, currency)}).`,
    });
  };

  const siteVisitsCount = enquiry.siteVisits?.length || 1;
  const sitePhotosCount = enquiry.step2SiteVisit?.photos?.length || 0;
  const selectedProductsCount = enquiry.productSelections?.length || 0;
  const requirementsCount = enquiry.step1Enquiry?.projectRequirements?.length || 0;

  const idCollision = projects.some(
    (p) =>
      p.isConvertedToProject &&
      p.recordType !== 'enquiry' &&
      (p.convertedProjectId || p.code || '').toUpperCase() === proposedProjectId.trim().toUpperCase()
  );

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Convert Enquiry to Project"
      subtitle={`${enquiryCode} · ${enquiry.title}`}
      icon={<FolderKanban className="w-5 h-5" />}
      badge={
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E5F2EA] text-[#143D2B] border border-[#CBE4D4]">
          {isAlreadyConverted ? 'Converted to Project' : 'Finalized'}
        </span>
      }
      popupWidth="max-w-3xl"
      sidePanel={
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
              Conversion Contract Snapshot
            </span>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Target Project ID</span>
              <span className="font-mono font-extrabold text-[#1E2522]">{proposedProjectId || '—'}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Approved Revision</span>
              <span className="font-bold text-[#1E2522]">{selectedRev?.revisionCode || '—'}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Starting Status</span>
              <span className="font-bold text-[#143D2B]">{startingStatus}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Expected Advance</span>
              <span className="font-bold text-[#1E2522] tabular-nums">
                {formatCurrency(Number(advanceRequirement || 0), currency)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Advance Received</span>
              <span className={`font-extrabold tabular-nums ${Number(advanceReceived || 0) > 0 ? 'text-[#17593A]' : 'text-[#6B726E]'}`}>
                {formatCurrency(Math.max(0, Number(advanceReceived || 0)), currency)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Balance After Advance</span>
              <span className="font-bold text-[#1E2522] tabular-nums">
                {formatCurrency(Math.max(0, approvedProjectValue - Math.max(0, Number(advanceReceived || 0))), currency)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-[#EAE5DC] flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#1E2522]">Locked Contract Value</span>
              <span className="text-base font-extrabold text-[#143D2B] tabular-nums">
                {formatCurrency(approvedProjectValue, currency)}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2 text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
              Automatic Data Transfer
            </span>
            <p className="text-[#5C6661]">· {revisionsList.length} quotation revision(s) archived</p>
            <p className="text-[#5C6661]">· {siteVisitsCount} site visit record(s) & {sitePhotosCount} photo(s)</p>
            <p className="text-[#5C6661]">· {requirementsCount} scope item(s) & {selectedProductsCount} product(s)</p>
          </div>
        </div>
      }
      footer={
        <>
          <span className="text-[11px] text-[#6B726E]">
            Enquiry {enquiryCode} stays accessible as <strong className="text-[#1E2522]">Converted to Project</strong>.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#DFD8CC] text-[#4B524E] hover:bg-[#FAF8F4] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            {!isAlreadyConverted && (
              <button
                type="submit"
                form="convert-enquiry-form"
                disabled={!proposedProjectId.trim() || !selectedRev}
                className="px-5 py-2 rounded-xl bg-[#161918] hover:bg-[#2A2F2D] disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Move to Project</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </>
      }
    >
      <form id="convert-enquiry-form" onSubmit={handleSubmit} className="space-y-5">
          {/* Duplicate Conversion Guard */}
          {isAlreadyConverted && (
            <div className="p-4 rounded-2xl bg-[#E9F4ED] border border-[#CBE4D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#143D2B]">
                  <CheckCircle2 className="w-4 h-4 text-[#165738]" />
                  <span>Already Converted to Project {enquiry.convertedProjectId || existingLinkedProject?.code}</span>
                </div>
                <p className="text-xs text-[#2A5C43]">
                  Duplicate project creation is blocked. Open the linked project workspace to manage operations, extra work, and payments.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const targetId = existingLinkedProject?.id || enquiry.convertedToProjectRecordId || enquiry.id;
                  selectProject(targetId);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Project</span>
              </button>
            </div>
          )}

          {/* Customer & Project Type Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B726E] block">
                Customer
              </span>
              <span className="text-sm font-extrabold text-[#1E2522] block mt-0.5 truncate">
                {enquiry.step1Enquiry.clientName}
              </span>
              <span className="text-[11px] text-[#6B726E] block truncate">
                {enquiry.step1Enquiry.city || 'Madurai'}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B726E] block">
                Project Type
              </span>
              <span className="text-sm font-extrabold text-[#1E2522] block mt-0.5 truncate">
                {enquiry.step1Enquiry.clientType || 'Residential Landscaping'}
              </span>
              <span className="text-[11px] text-[#6B726E] block truncate">
                {enquiry.step2SiteVisit?.measurements?.totalPlotAreaSqFt?.toLocaleString() || '—'} sq ft plot
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8]">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#7A6647] block">
                Project ID (Auto-Generated)
              </label>
              <input
                type="text"
                required
                disabled={isAlreadyConverted}
                value={proposedProjectId}
                onChange={(e) => setProposedProjectId(e.target.value)}
                className="w-full mt-1 px-2.5 py-1 rounded-lg border border-[#E6D3AF] bg-white text-sm font-mono font-extrabold text-[#1E1A14] focus:outline-none focus:ring-2 focus:ring-[#143D2B] disabled:opacity-60"
              />
              {idCollision && !isAlreadyConverted && (
                <span className="text-[10px] font-bold text-rose-700 block mt-1">
                  ID already in use; suffix will be added automatically.
                </span>
              )}
            </div>
          </div>

          {/* Select Approved Quotation */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold text-[#1E2522] uppercase tracking-wider">
                Select Approved Quotation ({revisionsList.length})
              </label>
              <span className="text-[11px] text-[#6B726E] flex items-center gap-1">
                <Lock className="w-3 h-3 text-[#143D2B]" />
                <span>Locks as original contract value</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {revisionsList.map((rev, idx) => {
                const isSelected = selectedRev?.id === rev.id;
                const isFinal = idx === revisionsList.length - 1 || rev.status === 'Approved';
                return (
                  <button
                    key={rev.id}
                    type="button"
                    disabled={isAlreadyConverted}
                    onClick={() => handleSelectRevision(rev)}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-[#E9F4ED] border-[#143D2B] ring-1 ring-[#143D2B]'
                        : 'bg-[#FAF8F4] border-[#EAE5DC] hover:border-[#C9C1B4]'
                    } disabled:opacity-60`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-[#1E2522]">
                        Quotation V{rev.versionNumber || idx + 1}
                        {isFinal ? ' — Final' : ''}
                      </span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-[#143D2B] shrink-0" />}
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#6B726E]">
                      {rev.revisionCode}
                    </span>
                    <div className="text-base font-extrabold text-[#143D2B] tabular-nums pt-0.5">
                      {formatCurrency(rev.grandTotal, currency)}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Approved project value banner */}
            <div className="p-4 rounded-2xl bg-[#E9F4ED] border border-[#CBE4D4] flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3B6E54] block">
                  Approved Project Value
                </span>
                <span className="text-xs text-[#2A5C43] font-medium">
                  Original contract locked from {selectedRev?.revisionCode || 'selected quotation'} · Earlier revisions archived in history
                </span>
              </div>
              <div className="text-2xl font-extrabold text-[#143D2B] tabular-nums shrink-0">
                {formatCurrency(approvedProjectValue, currency)}
              </div>
            </div>
          </div>

          {/* Initial Project Status + Expected Advance Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-extrabold text-[#1E2522] uppercase tracking-wider">
                Initial Project Status
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['Upcoming', 'In Progress', 'On Hold'] as const).map((statusOption) => {
                  const active = startingStatus === statusOption;
                  return (
                    <button
                      key={statusOption}
                      type="button"
                      disabled={isAlreadyConverted}
                      onClick={() => setStartingStatus(statusOption)}
                      className={`px-2.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-black text-white border-black'
                          : 'bg-[#FAF8F4] text-[#4B524E] border-[#EAE5DC] hover:bg-[#F3EFE7]'
                      } disabled:opacity-60`}
                    >
                      {statusOption}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] text-[#6B726E] block">
                Sets initial execution workflow state in Projects
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold text-[#1E2522] uppercase tracking-wider">
                  Expected Advance Amount ({currency})
                </label>
                <div className="flex items-center gap-1">
                  {[30, 40, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      disabled={isAlreadyConverted}
                      onClick={() => {
                        setHasEditedAdvance(true);
                        setAdvanceRequirement(Math.round((approvedProjectValue * pct) / 100));
                      }}
                      className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#F7F3EC] hover:bg-[#E5F2EA] text-[#143D2B] border border-[#E6DFD3] cursor-pointer tabular-nums"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                min={0}
                disabled={isAlreadyConverted}
                value={advanceRequirement}
                onChange={(e) => {
                  setHasEditedAdvance(true);
                  setAdvanceRequirement(Number(e.target.value));
                }}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DFD8CC] text-sm font-mono font-extrabold text-[#1E2522] bg-white focus:outline-none focus:ring-2 focus:ring-[#143D2B] tabular-nums disabled:opacity-60"
              />
              <p className="text-[11px] text-[#7A5108] font-medium flex items-center gap-1">
                <Coins className="w-3 h-3 shrink-0" />
                <span>Expected advance target for mobilization.</span>
              </p>
            </div>
          </div>

          {/* Advance Amount Already Received Before Moving to Project */}
          <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <label className="text-xs font-extrabold text-[#1E2522] uppercase tracking-wider block">
                  Advance Received Before Conversion ({currency})
                </label>
                <span className="text-[11px] text-[#6B726E]">
                  Enter any advance payment already collected from the client (leave 0 if not received yet).
                </span>
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  disabled={isAlreadyConverted}
                  onClick={() => setAdvanceReceived(0)}
                  className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white hover:bg-[#F3EFE7] text-[#4B524E] border border-[#DFD8CC] cursor-pointer"
                >
                  None (0)
                </button>
                {[25, 40, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    disabled={isAlreadyConverted}
                    onClick={() => setAdvanceReceived(Math.round((approvedProjectValue * pct) / 100))}
                    className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#E9F4ED] hover:bg-[#D2EAD9] text-[#143D2B] border border-[#CBE4D4] cursor-pointer tabular-nums"
                  >
                    {pct}%
                  </button>
                ))}
                {Number(advanceRequirement) > 0 && (
                  <button
                    type="button"
                    disabled={isAlreadyConverted}
                    onClick={() => setAdvanceReceived(Math.max(0, Number(advanceRequirement) || 0))}
                    className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#FCF3E1] hover:bg-[#FAE8C8] text-[#7A5108] border border-[#F0D8A8] cursor-pointer"
                  >
                    Match Expected
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6B726E] mb-1">
                  Received Amount ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={isAlreadyConverted}
                  value={advanceReceived}
                  onChange={(e) => setAdvanceReceived(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD8CC] text-sm font-mono font-extrabold text-[#143D2B] bg-white focus:outline-none focus:ring-2 focus:ring-[#143D2B] tabular-nums disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6B726E] mb-1">
                  Payment Mode
                </label>
                <select
                  disabled={isAlreadyConverted}
                  value={advancePaymentMode}
                  onChange={(e) =>
                    setAdvancePaymentMode(
                      e.target.value as 'Bank Transfer' | 'UPI / QR' | 'Cheque' | 'Cash' | 'Card'
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD8CC] text-xs font-bold text-[#1E2522] bg-white focus:outline-none focus:ring-2 focus:ring-[#143D2B] disabled:opacity-60"
                >
                  <option value="UPI / QR">UPI / QR</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6B726E] mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  disabled={isAlreadyConverted}
                  value={advancePaymentDate}
                  onChange={(e) => setAdvancePaymentDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD8CC] text-xs font-semibold text-[#1E2522] bg-white focus:outline-none focus:ring-2 focus:ring-[#143D2B] disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#6B726E] mb-1">
                  Ref / UTR / Receipt No.
                </label>
                <input
                  type="text"
                  disabled={isAlreadyConverted}
                  value={advanceReference}
                  onChange={(e) => setAdvanceReference(e.target.value)}
                  placeholder="Optional reference..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DFD8CC] text-xs font-medium text-[#1E2522] bg-white focus:outline-none focus:ring-2 focus:ring-[#143D2B] disabled:opacity-60"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap pt-1 text-xs">
              <span className="text-[#5C6661]">
                {Number(advanceReceived || 0) > 0 ? (
                  <span className="font-bold text-[#17593A]">
                    Advance of {formatCurrency(Number(advanceReceived || 0), currency)} will be recorded directly in Project Billing &amp; Accounts.
                  </span>
                ) : (
                  <span>No advance received yet — advance collection can still be recorded inside the Project later.</span>
                )}
              </span>
              <span className="font-bold text-[#1E2522] tabular-nums">
                Balance Due: {formatCurrency(Math.max(0, approvedProjectValue - Math.max(0, Number(advanceReceived || 0))), currency)}
              </span>
            </div>
          </div>

          {/* Approved Extra Conditions / Agreements */}
          <div className="space-y-1.5">
            <label className="block text-xs font-extrabold text-[#1E2522] uppercase tracking-wider">
              Approved Extra Conditions & Project Agreements
            </label>
            <textarea
              rows={2}
              disabled={isAlreadyConverted}
              value={extraConditions}
              onChange={(e) => setExtraConditions(e.target.value)}
              placeholder="Optional agreed terms, warranty clauses, or client instructions carried into Project Notes..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#DFD8CC] text-xs text-[#1E2522] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#143D2B] disabled:opacity-60"
            />
          </div>

          {/* Preview Project Details Toggle & Card */}
          <div className="border border-[#EAE5DC] rounded-2xl overflow-hidden bg-[#FAF8F4]">
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-[#143D2B] hover:bg-[#F3EFE7] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>Preview Project Details — Automatic Data Transfer Summary</span>
              </span>
              <span className="text-[11px] font-semibold text-[#6B726E]">
                {showPreview ? 'Hide Preview' : 'Show Transfer Map'}
              </span>
            </button>

            {showPreview && (
              <div className="px-4 pb-4 pt-2 border-t border-[#EAE5DC] bg-white grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#F0EBE3] flex items-start gap-2">
                  <User className="w-3.5 h-3.5 text-[#143D2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1E2522] block">Customer Profile</strong>
                    <span className="text-[11px] text-[#6B726E]">
                      {enquiry.step1Enquiry.clientName} · {enquiry.step1Enquiry.phone}
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#F0EBE3] flex items-start gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#143D2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1E2522] block">Original Contract Value</strong>
                    <span className="text-[11px] text-[#6B726E] tabular-nums">
                      {selectedRev?.revisionCode} · {formatCurrency(approvedProjectValue, currency)} (Locked)
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#F0EBE3] flex items-start gap-2">
                  <FileText className="w-3.5 h-3.5 text-[#143D2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1E2522] block">Quotation Revision History</strong>
                    <span className="text-[11px] text-[#6B726E]">
                      {revisionsList.length} version(s) preserved
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#F0EBE3] flex items-start gap-2">
                  <Compass className="w-3.5 h-3.5 text-[#143D2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1E2522] block">Site Information & Visits</strong>
                    <span className="text-[11px] text-[#6B726E]">
                      {siteVisitsCount} visit record(s) · {enquiry.step2SiteVisit?.measurements?.soilType || 'Soil survey'}
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#F0EBE3] flex items-start gap-2">
                  <Camera className="w-3.5 h-3.5 text-[#143D2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1E2522] block">Project Gallery</strong>
                    <span className="text-[11px] text-[#6B726E]">
                      {sitePhotosCount} site survey photo(s) mapped to Before phase
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#F0EBE3] flex items-start gap-2">
                  <Package className="w-3.5 h-3.5 text-[#143D2B] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1E2522] block">Scope & Material Planning</strong>
                    <span className="text-[11px] text-[#6B726E]">
                      {requirementsCount} scope item(s) · {selectedProductsCount} selected product(s)
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

        </form>
    </AdaptiveModalShell>
  );
};
