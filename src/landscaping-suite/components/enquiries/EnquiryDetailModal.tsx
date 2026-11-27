import React, { useState, useEffect } from 'react';
import {
  LandscapingProject,
  SiteVisitRecord,
  QuotationRevision,
  ProductSelectionItem,
  FollowUpRecord,
  ActivityHistoryItem,
  QuotationLineItem,
} from '../../types/landscaping';
import { formatCurrency } from '../../utils/calculations';
import { CompareQuotationModal } from './CompareQuotationModal';
import { SendQuotationModal } from './SendQuotationModal';
import { ConvertEnquiryModal } from './ConvertEnquiryModal';
import { PdfQuotationService } from '../../services/pdfQuotationService';
import {
  X,
  User,
  MapPin,
  Phone,
  Mail,
  Building,
  Calendar,
  Compass,
  FileText,
  Camera,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Download,
  Copy,
  Plus,
  Trash2,
  Edit3,
  Lock,
  ArrowRight,
  ShieldCheck,
  Coins,
  ChevronRight,
  Eye,
  Check,
  Tag,
  Scale,
  DollarSign,
  Printer,
  TrendingUp,
  Calculator,
} from 'lucide-react';

import { useProjects } from '../../context/ProjectContext';
import { useCalculator } from '../../context/CalculatorContext';
import { ExternalLink } from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { EditActionButton } from '../common/ActionIconButtons';

interface EnquiryDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  enquiry: LandscapingProject;
  currency?: string;
  onUpdateEnquiry: (updatedEnquiry: LandscapingProject) => void;
  onConvertToProject: (
    enquiryId: string,
    config: {
      projectId: string;
      startingStatus: string;
      advanceAmount: number;
      approvedRevisionId?: string;
      approvedRevisionCode: string;
      extraConditions?: string;
      notes?: string;
    }
  ) => void;
  embedded?: boolean;
  initialEditMode?: boolean;
}

type TabType =
  | 'customer'
  | 'requirements'
  | 'site_visits'
  | 'site_photos'
  | 'product_selection'
  | 'quotations'
  | 'follow_ups'
  | 'activity_history';

export const EnquiryDetailModal: React.FC<EnquiryDetailModalProps> = ({
  isOpen,
  onClose,
  enquiry,
  currency = '₹',
  onUpdateEnquiry,
  onConvertToProject,
  embedded = false,
  initialEditMode = false,
}) => {
  const { selectProject, projects } = useProjects();
  const { openCalculator } = useCalculator();
  const [activeTab, setActiveTab] = useState<TabType>('customer');
  const [isEditingEnquiry, setIsEditingEnquiry] = useState<boolean>(initialEditMode);
  const [modalToast, setModalToast] = useState<string | null>(null);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [selectedRevisionId, setSelectedRevisionId] = useState<string>('');

  // Editable Enquiry Form State
  const [editTitle, setEditTitle] = useState(enquiry.title || '');
  const [editStageBadge, setEditStageBadge] = useState<string>(enquiry.enquiryStageBadge || 'Site Visit');
  const [editSubtitle, setEditSubtitle] = useState(enquiry.enquirySubtitle || '');
  const [editClientName, setEditClientName] = useState(enquiry.step1Enquiry?.clientName || '');
  const [editPhone, setEditPhone] = useState(enquiry.step1Enquiry?.phone || '');
  const [editEmail, setEditEmail] = useState(enquiry.step1Enquiry?.email || '');
  const [editClientType, setEditClientType] = useState(enquiry.step1Enquiry?.clientType || 'Residential Garden');
  const [editEnquirySource, setEditEnquirySource] = useState(enquiry.step1Enquiry?.enquirySource || 'Local Referral');
  const [editSiteAddress, setEditSiteAddress] = useState(enquiry.step1Enquiry?.siteAddress || '');
  const [editCity, setEditCity] = useState(enquiry.step1Enquiry?.city || 'Madurai');
  const [editLandmark, setEditLandmark] = useState(enquiry.step1Enquiry?.landmark || '');
  const [editPincode, setEditPincode] = useState(enquiry.step1Enquiry?.pincode || '');
  const [editLocationType, setEditLocationType] = useState<'Inside Madurai' | 'Outside Madurai'>(
    enquiry.step1Enquiry?.locationType || 'Inside Madurai'
  );
  const [editEstimatedBudget, setEditEstimatedBudget] = useState<number>(enquiry.step1Enquiry?.estimatedBudget || 0);
  const [editTargetStartDate, setEditTargetStartDate] = useState(enquiry.step1Enquiry?.targetStartDate || '');
  const [editLawnArea, setEditLawnArea] = useState<number>(
    enquiry.step1Enquiry?.turfRequirement?.lawnAreaSqFt ?? enquiry.step2SiteVisit?.measurements?.lawnAreaSqFt ?? 0
  );
  const [editTurfVariety, setEditTurfVariety] = useState(
    enquiry.step1Enquiry?.turfRequirement?.varietyName || 'Bermuda Selection 1 Natural Sod'
  );
  const [editNotes, setEditNotes] = useState(enquiry.step1Enquiry?.notes || '');
  const [editRequirementsText, setEditRequirementsText] = useState(
    (enquiry.step1Enquiry?.projectRequirements || []).join('\n')
  );

  const syncEditFormFromEnquiry = (src: LandscapingProject) => {
    const c = src.step1Enquiry;
    setEditTitle(src.title || '');
    setEditStageBadge(src.enquiryStageBadge || 'Site Visit');
    setEditSubtitle(src.enquirySubtitle || '');
    setEditClientName(c?.clientName || '');
    setEditPhone(c?.phone || '');
    setEditEmail(c?.email || '');
    setEditClientType(c?.clientType || 'Residential Garden');
    setEditEnquirySource(c?.enquirySource || 'Local Referral');
    setEditSiteAddress(c?.siteAddress || '');
    setEditCity(c?.city || 'Madurai');
    setEditLandmark(c?.landmark || '');
    setEditPincode(c?.pincode || '');
    setEditLocationType(c?.locationType || 'Inside Madurai');
    setEditEstimatedBudget(Number(c?.estimatedBudget || 0));
    setEditTargetStartDate(c?.targetStartDate || '');
    setEditLawnArea(Number(c?.turfRequirement?.lawnAreaSqFt ?? src.step2SiteVisit?.measurements?.lawnAreaSqFt ?? 0));
    setEditTurfVariety(c?.turfRequirement?.varietyName || 'Bermuda Selection 1 Natural Sod');
    setEditNotes(c?.notes || '');
    setEditRequirementsText((c?.projectRequirements || []).join('\n'));
  };

  useEffect(() => {
    syncEditFormFromEnquiry(enquiry);
  }, [enquiry]);

  useEffect(() => {
    if (isOpen) {
      setIsEditingEnquiry(initialEditMode);
    }
  }, [isOpen, initialEditMode, enquiry.id]);

  const showToast = (msg: string) => {
    setModalToast(msg);
    setTimeout(() => {
      setModalToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const linkedProjectRecord = projects.find(
    (p) =>
      p.id !== enquiry.id &&
      (p.id === enquiry.convertedToProjectRecordId || p.convertedFromEnquiryRecordId === enquiry.id)
  );
  const isAlreadyConverted = Boolean(
    enquiry.isConvertedToProject &&
      (enquiry.convertedToProjectRecordId ||
        linkedProjectRecord ||
        enquiry.enquiryStageBadge === 'Converted' ||
        enquiry.step1Enquiry?.enquiryStatus === 'Converted to Project')
  );
  const targetProjectRecordId =
    linkedProjectRecord?.id || enquiry.convertedToProjectRecordId || enquiry.id;

  // Interactive Site Visit Calculator State
  const initialHasCharge =
    enquiry.step2SiteVisit?.isFreeVisit === false ||
    (enquiry.siteVisits || []).some((v) => (v.totalCharge || 0) > 0);
  const [siteLocationType, setSiteLocationType] = useState<'Inside Madurai' | 'Outside Madurai'>(
    enquiry.step1Enquiry.locationType || 'Inside Madurai'
  );
  const [visitChargeType, setVisitChargeType] = useState<'Chargeable' | 'Free / Waived'>(
    initialHasCharge ? 'Chargeable' : 'Free / Waived'
  );
  const [distanceKm, setDistanceKm] = useState<number>(
    enquiry.step2SiteVisit?.distanceFromHubKm || (initialHasCharge ? 15 : 0)
  );
  const [ratePerKm, setRatePerKm] = useState<number>(enquiry.step2SiteVisit?.ratePerKm || 20);
  const [otherCharges, setOtherCharges] = useState<number>(0);
  const [amountCollected, setAmountCollected] = useState<number>(0);
  const [visitStaff, setVisitStaff] = useState<string>('Karthik Raja & Senior Agronomist');
  const [visitDateInput, setVisitDateInput] = useState<string>(new Date().toISOString().split('T')[0]);
  const [visitPaymentMethod, setVisitPaymentMethod] = useState<'Cash' | 'UPI / GPay' | 'Bank Transfer' | 'Waived'>('UPI / GPay');
  const [visitWaiverReason, setVisitWaiverReason] = useState<string>('Complimentary site inspection (waived)');
  const [visitNotes, setVisitNotes] = useState<string>('');

  // Follow-up logging form state
  const [newFollowUpNote, setNewFollowUpNote] = useState('');
  const [newFollowUpType, setNewFollowUpType] = useState<'Phone Call' | 'WhatsApp' | 'Site Meeting'>('Phone Call');
  const [newNextActionDate, setNewNextActionDate] = useState('');
  const [newNextActionSummary, setNewNextActionSummary] = useState('');

  // Product Selection Form State
  const [showAddProductForm, setShowAddProductForm] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<ProductSelectionItem['category']>('Plants');
  const [newProdQty, setNewProdQty] = useState(10);
  const [newProdUnit, setNewProdUnit] = useState('Nos');
  const [newProdRate, setNewProdRate] = useState(450);
  const [newProdPref, setNewProdPref] = useState<ProductSelectionItem['customerPreference']>('Preferred');

  if (!isOpen && !embedded) return null;

  const enquiryCode = enquiry.enquiryId || enquiry.code || 'ENQ-001';
  const client = enquiry.step1Enquiry;

  // Travel Charge calculations (flexible: charge customer whenever needed)
  const isWaived = visitChargeType === 'Free / Waived';
  const calculatedTotalVisitCharge = isWaived ? 0 : distanceKm * ratePerKm + Number(otherCharges || 0);
  const calculatedBalance = Math.max(0, calculatedTotalVisitCharge - Number(amountCollected || 0));

  // Quotation Revisions
  const revisions = enquiry.quotationRevisions || [];
  const activeRev =
    revisions.find((r) => r.id === selectedRevisionId) ||
    revisions.find((r) => r.status === 'Approved') ||
    revisions[revisions.length - 1] ||
    null;

  // Multi-visit history
  const siteVisitsList = enquiry.siteVisits || [];

  // Handlers
  const handleSaveSiteVisit = () => {
    const newVisit: SiteVisitRecord = {
      id: `sv-${Date.now()}`,
      visitNumber: siteVisitsList.length + 1,
      visitDate: visitDateInput,
      staffMember: visitStaff,
      siteLocationType,
      visitChargeType,
      chargeableDistanceKm: distanceKm,
      ratePerKm,
      otherVisitCharges: Number(otherCharges || 0),
      amountCollected: Number(amountCollected || 0),
      totalCharge: calculatedTotalVisitCharge,
      balance: calculatedBalance,
      paymentMethod: visitPaymentMethod,
      waiverReason: isWaived ? visitWaiverReason : undefined,
      notes: visitNotes || 'Site inspection and gradient level measurements recorded.',
    };

    const newActivity: ActivityHistoryItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'visit_completed',
      title: `Site Visit #${newVisit.visitNumber} Recorded`,
      description: `Visited by ${visitStaff}. Distance: ${distanceKm} km · Charges: ${formatCurrency(calculatedTotalVisitCharge, currency)} · Collected: ${formatCurrency(amountCollected, currency)}`,
      performedBy: visitStaff,
      amount: calculatedTotalVisitCharge,
    };

    onUpdateEnquiry({
      ...enquiry,
      siteVisits: [...siteVisitsList, newVisit],
      activityLogs: [newActivity, ...(enquiry.activityLogs || [])],
    });

    setVisitNotes('');
    showToast(`Site Visit #${newVisit.visitNumber} saved successfully.`);
  };

  const handleSaveEnquiryEdits = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedReqs = editRequirementsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const updatedStatus =
      editStageBadge === 'Confirmed'
        ? 'Client Confirmed'
        : editStageBadge === 'Quotation'
        ? 'Quotation Sent'
        : editStageBadge === 'Site Visit'
        ? 'Site Visit Scheduled'
        : editStageBadge === 'On Hold'
        ? 'On Hold'
        : 'New Lead';

    const newActivity: ActivityHistoryItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'status_changed',
      title: 'Enquiry Details Updated',
      description: `Updated details for ${editClientName.trim() || client.clientName}. Stage: ${editStageBadge} · Est. Budget: ${formatCurrency(Number(editEstimatedBudget) || 0, currency)}`,
      performedBy: 'Account Lead',
    };

    onUpdateEnquiry({
      ...enquiry,
      title: editTitle.trim() || enquiry.title,
      enquiryStageBadge: editStageBadge as LandscapingProject['enquiryStageBadge'],
      enquirySubtitle: editSubtitle.trim() || enquiry.enquirySubtitle,
      step1Enquiry: {
        ...client,
        clientName: editClientName.trim() || client.clientName,
        phone: editPhone.trim() || client.phone,
        email: editEmail.trim(),
        clientType: editClientType.trim() || client.clientType,
        enquirySource: (editEnquirySource.trim() || client.enquirySource) as LandscapingProject['step1Enquiry']['enquirySource'],
        siteAddress: editSiteAddress.trim() || client.siteAddress,
        city: editCity.trim() || client.city,
        landmark: editLandmark.trim(),
        pincode: editPincode.trim(),
        locationType: editLocationType,
        estimatedBudget: Number(editEstimatedBudget) || 0,
        targetStartDate: editTargetStartDate.trim(),
        enquiryStatus: updatedStatus as LandscapingProject['step1Enquiry']['enquiryStatus'],
        notes: editNotes.trim(),
        projectRequirements: parsedReqs.length > 0 ? parsedReqs : client.projectRequirements,
        turfRequirement: {
          varietyId: client.turfRequirement?.varietyId || 'turf-custom',
          varietyName: editTurfVariety.trim() || 'Bermuda Selection 1 Natural Sod',
          lawnAreaSqFt: Number(editLawnArea) || 0,
          pricePerSqFt: client.turfRequirement?.pricePerSqFt ?? 28,
          includeSoilPrep: client.turfRequirement?.includeSoilPrep ?? true,
          soilPrepRatePerSqFt: client.turfRequirement?.soilPrepRatePerSqFt ?? 8,
          includeLayingLabor: client.turfRequirement?.includeLayingLabor ?? true,
          layingLaborRatePerSqFt: client.turfRequirement?.layingLaborRatePerSqFt ?? 6,
          updatedAt: new Date().toISOString().split('T')[0],
        },
      },
      activityLogs: [newActivity, ...(enquiry.activityLogs || [])],
    });

    setIsEditingEnquiry(false);
    showToast('Enquiry changes saved successfully.');
  };

  const handleDuplicateRevision = (revToDuplicate: QuotationRevision) => {
    const nextVer = revisions.length + 1;
    const newRevCode = `${revToDuplicate.revisionCode.split(' / ')[0]} / V${nextVer}`;

    const newRev: QuotationRevision = {
      ...revToDuplicate,
      id: `rev-${Date.now()}`,
      revisionCode: newRevCode,
      versionNumber: nextVer,
      createdDate: new Date().toISOString().split('T')[0],
      status: 'Draft',
      isLocked: false,
      approvedDate: undefined,
      approvedByName: undefined,
      changeDescription: `Duplicated from ${revToDuplicate.revisionCode} for customer price optimization.`,
    };

    const updatedRevisions = [...revisions, newRev];

    const newActivity: ActivityHistoryItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'quote_revised',
      title: `Quotation Revision ${newRevCode} Created`,
      description: `Created revision ${newRevCode} with total value ${formatCurrency(newRev.grandTotal, currency)}`,
      performedBy: 'Estimator / Account Lead',
      amount: newRev.grandTotal,
    };

    onUpdateEnquiry({
      ...enquiry,
      quotationRevisions: updatedRevisions,
      activityLogs: [newActivity, ...(enquiry.activityLogs || [])],
    });

    setSelectedRevisionId(newRev.id);
  };

  const handleMarkRevisionApproved = (revToApprove: QuotationRevision) => {
    const today = new Date().toISOString().split('T')[0];
    const updatedRevisions = revisions.map((r) => {
      if (r.id === revToApprove.id) {
        return {
          ...r,
          status: 'Approved' as const,
          isLocked: true,
          approvedDate: today,
          approvedByName: client.clientName,
        };
      }
      if (r.status === 'Approved') {
        return {
          ...r,
          status: 'Superseded' as const,
          isLocked: true,
        };
      }
      return r;
    });

    const newActivity: ActivityHistoryItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'quote_approved',
      title: `Quotation ${revToApprove.revisionCode} Approved by Client`,
      description: `Client ${client.clientName} officially confirmed & approved total ${formatCurrency(revToApprove.grandTotal, currency)}.`,
      performedBy: client.clientName,
      amount: revToApprove.grandTotal,
    };

    onUpdateEnquiry({
      ...enquiry,
      quotationRevisions: updatedRevisions,
      enquiryStageBadge: 'Confirmed',
      enquirySubtitle: 'Approved • Ready for project conversion',
      step1Enquiry: {
        ...client,
        enquiryStatus: 'Client Confirmed',
      },
      activityLogs: [newActivity, ...(enquiry.activityLogs || [])],
    });
  };

  const handleAddFollowUp = () => {
    if (!newFollowUpNote.trim()) return;

    const newRecord: FollowUpRecord = {
      id: `fu-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: newFollowUpType,
      staffMember: 'Karthik Raja',
      discussionNotes: newFollowUpNote.trim(),
      nextActionDate: newNextActionDate || undefined,
      nextActionSummary: newNextActionSummary || undefined,
      status: 'Completed',
    };

    const newActivity: ActivityHistoryItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'follow_up',
      title: `Customer ${newFollowUpType} Logged`,
      description: newFollowUpNote.trim(),
      performedBy: 'Karthik Raja',
    };

    onUpdateEnquiry({
      ...enquiry,
      followUpLogs: [newRecord, ...(enquiry.followUpLogs || [])],
      activityLogs: [newActivity, ...(enquiry.activityLogs || [])],
    });

    setNewFollowUpNote('');
    setNewNextActionDate('');
    setNewNextActionSummary('');
  };

  const handleAddProduct = () => {
    if (!newProdName.trim()) return;

    const newItem: ProductSelectionItem = {
      id: `ps-${Date.now()}`,
      name: newProdName.trim(),
      category: newProdCategory,
      quantity: Number(newProdQty) || 1,
      unit: newProdUnit,
      estimatedRate: Number(newProdRate) || 0,
      customerPreference: newProdPref,
      notes: 'Added from client landscape preferences.',
    };

    onUpdateEnquiry({
      ...enquiry,
      productSelections: [...(enquiry.productSelections || []), newItem],
    });

    setNewProdName('');
    setShowAddProductForm(false);
  };

  const handleDownloadQuotationPdf = () => {
    try {
      const doc = PdfQuotationService.createQuotationPdfDoc(enquiry, {
        companyName: 'Grow Naturals Landscaping',
        tagline: 'Madurai Botanical Architecture & Landscape Contracting',
        companyAddress: 'Central Nursery & Design Hub, Airport Bypass Road, Madurai 625022',
        companyPhone: '+91 94441 55210 / +91 98401 23456',
        companyEmail: 'grownaturalsin@gmail.com',
        taxRegistrationNumber: 'GSTIN: 33AAAAA0000A1Z5 · PAN: AABCG1234F',
      });
      doc.save(`GrowNaturals_Quotation_${enquiryCode}_${activeRev?.revisionCode.replace(/[^a-zA-Z0-9]/g, '_') || 'Estimate'}.pdf`);
    } catch (e) {
      console.error(e);
      showToast('Could not generate PDF. Please ensure all line items are valid.');
    }
  };

  const actionButtons = (
    <>
      <EditActionButton
        size="lg"
        onClick={() => {
          if (!isEditingEnquiry) {
            syncEditFormFromEnquiry(enquiry);
          }
          setIsEditingEnquiry((prev) => !prev);
        }}
        title={isEditingEnquiry ? 'Back to Enquiry Details' : 'Edit Enquiry Details'}
        className={isEditingEnquiry ? '!bg-black !text-white !border-black' : ''}
      />
      {isAlreadyConverted ? (
        <button
          type="button"
          onClick={() => {
            selectProject(targetProjectRecordId);
            onClose();
          }}
          className="px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>View Project</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowConvertModal(true)}
          className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
          <span>Move to Projects</span>
        </button>
      )}

      <button
        type="button"
        onClick={handleDownloadQuotationPdf}
        title="Download PDF Quotation"
        aria-label="Download PDF Quotation"
        className="w-8 h-8 rounded-full bg-[#F4F3F0] hover:bg-[#EAE7E1] text-[#333835] border border-[#E6DFD3] flex items-center justify-center transition-colors cursor-pointer shrink-0"
      >
        <FileText className="w-3.5 h-3.5" />
      </button>
    </>
  );

  const wrapWithShell = (content: React.ReactNode) =>
    embedded ? (
      <div className="w-full bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-neutral-200 overflow-hidden flex flex-col">
        <div className="w-full flex flex-col">
          {/* Top Header */}
          <div className="px-5 sm:px-7 py-4 border-b border-neutral-100 bg-[#fbf9f5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-800 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Compass className="w-5 h-5 text-emerald-200" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-extrabold text-neutral-900">
                    {client.clientName}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold font-mono">
                    {enquiryCode}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                      enquiry.enquiryStageBadge === 'Confirmed' || client.enquiryStatus === 'Client Confirmed'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : enquiry.enquiryStageBadge === 'Quotation'
                        ? 'bg-purple-100 text-purple-800 border border-purple-200'
                        : 'bg-blue-100 text-blue-800 border border-blue-200'
                    }`}
                  >
                    {enquiry.enquiryStageBadge || 'Site Visit'}
                  </span>
                </div>
                <p className="text-xs text-neutral-500 mt-0.5 flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                  <span>
                    {client.city || 'Madurai'} · {client.siteAddress}
                  </span>
                  <span className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline text-neutral-600 font-medium">
                    {enquiry.enquirySubtitle || 'Visit scheduled • Photos pending'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              {actionButtons}
            </div>
          </div>
          {content}
          <div className="px-6 py-3.5 border-t border-neutral-100 bg-[#fbf9f5] flex items-center justify-between">
            <div className="text-xs text-neutral-500 font-medium">
              Stage 1: Customer Enquiry Management · {enquiryCode}
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Close Details
            </button>
          </div>
        </div>
      </div>
    ) : (
      <AdaptiveModalShell
        isOpen={isOpen}
        onClose={onClose}
        title={client.clientName}
        subtitle={`${client.city || 'Madurai'} · ${client.siteAddress} · ${enquiry.enquirySubtitle || 'Visit scheduled • Photos pending'}`}
        icon={<Compass className="w-5 h-5" />}
        badge={
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold font-mono">
              {enquiryCode}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                enquiry.enquiryStageBadge === 'Confirmed' || client.enquiryStatus === 'Client Confirmed'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : enquiry.enquiryStageBadge === 'Quotation'
                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                  : 'bg-blue-100 text-blue-800 border border-blue-200'
              }`}
            >
              {enquiry.enquiryStageBadge || 'Site Visit'}
            </span>
          </div>
        }
        headerExtras={actionButtons}
        popupWidth="max-w-6xl"
        sidebarWidth="w-full lg:w-[88vw] xl:w-[1220px] max-w-[96vw]"
        bodyClassName="!p-0 flex flex-col"
        footer={
          <>
            <div className="text-xs text-[#6B726E] font-medium">
              Stage 1: Customer Enquiry Management · {enquiryCode}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#161918] hover:bg-[#2A2F2D] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Close Details
            </button>
          </>
        }
      >
        {content}
      </AdaptiveModalShell>
    );

  return (
    <>
      {wrapWithShell(
        <>

        {/* 8 Required Navigation Tabs */}
        <div className="border-b border-neutral-200 bg-white px-4 sm:px-7 overflow-x-auto touch-scroll flex gap-1">
          {[
            { id: 'customer', label: 'Customer Details', icon: User },
            { id: 'requirements', label: 'Requirements', icon: FileText },
            { id: 'site_visits', label: 'Site Visits & Travel Charges', icon: Compass },
            { id: 'site_photos', label: 'Site Photos & Measurements', icon: Camera },
            { id: 'product_selection', label: 'Product Selection', icon: Sparkles },
            { id: 'quotations', label: 'Quotations & Revisions', icon: Coins },
            { id: 'follow_ups', label: 'Follow-ups', icon: Phone },
            { id: 'activity_history', label: 'Activity History', icon: Clock },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as TabType);
                  setIsEditingEnquiry(false);
                }}
                className={`py-3 px-3 sm:px-3.5 text-xs font-bold whitespace-nowrap flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  isActive && !isEditingEnquiry
                    ? 'border-emerald-700 text-emerald-900 bg-emerald-50/40'
                    : 'border-transparent text-neutral-500 hover:text-neutral-800 hover:border-neutral-300'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-700' : 'text-neutral-400'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className={`p-5 sm:p-7 flex-1 bg-white space-y-6 ${embedded ? '' : 'overflow-y-auto'}`}>
          {modalToast && (
            <div className="px-4 py-2.5 rounded-2xl bg-[#E2F2E8] border border-[#CBE4D4] text-[#143D2B] text-xs font-bold flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#17593A] shrink-0" />
                <span>{modalToast}</span>
              </span>
              <button type="button" onClick={() => setModalToast(null)} className="text-[#143D2B] hover:opacity-70 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {isEditingEnquiry ? (
            <form onSubmit={handleSaveEnquiryEdits} className="space-y-5 animate-fade-in max-w-4xl">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#F1EDE5] flex-wrap">
                <div>
                  <h3 className="text-base font-extrabold text-[#1E2522]">
                    Edit Enquiry &amp; Customer Details
                  </h3>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    Update client contact, site location, enquiry stage, budget, turf requirements, and scope notes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    syncEditFormFromEnquiry(enquiry);
                    setIsEditingEnquiry(false);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#3B423D] border border-[#E6DFD3] text-xs font-bold cursor-pointer"
                >
                  Cancel Edit
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Enquiry / Project Title *</label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Pipeline Stage</label>
                  <select
                    value={editStageBadge}
                    onChange={(e) => setEditStageBadge(e.target.value)}
                    className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  >
                    <option value="New Enquiry">New Lead</option>
                    <option value="Site Visit">Site Visit</option>
                    <option value="Quotation">Quotation</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Client Name *</label>
                  <input
                    type="text"
                    required
                    value={editClientName}
                    onChange={(e) => setEditClientName(e.target.value)}
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Mobile Phone *</label>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Email Address</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Property Type</label>
                  <input
                    type="text"
                    value={editClientType}
                    onChange={(e) => setEditClientType(e.target.value)}
                    placeholder="Residential Garden, Villa, Commercial..."
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Enquiry Source</label>
                  <input
                    type="text"
                    value={editEnquirySource}
                    onChange={(e) => setEditEnquirySource(e.target.value)}
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Estimated Budget ({currency})</label>
                  <input
                    type="number"
                    min={0}
                    value={editEstimatedBudget}
                    onChange={(e) => setEditEstimatedBudget(Number(e.target.value) || 0)}
                    className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Site Street / Plot Address</label>
                  <input
                    type="text"
                    value={editSiteAddress}
                    onChange={(e) => setEditSiteAddress(e.target.value)}
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">City / District</label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Landmark</label>
                  <input
                    type="text"
                    value={editLandmark}
                    onChange={(e) => setEditLandmark(e.target.value)}
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Postal Code (PIN)</label>
                  <input
                    type="text"
                    value={editPincode}
                    onChange={(e) => setEditPincode(e.target.value)}
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Site Location Zone</label>
                  <select
                    value={editLocationType}
                    onChange={(e) => setEditLocationType(e.target.value as 'Inside Madurai' | 'Outside Madurai')}
                    className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  >
                    <option value="Inside Madurai">Inside Madurai</option>
                    <option value="Outside Madurai">Outside Madurai</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Proposed Lawn Area (sq ft)</label>
                  <input
                    type="number"
                    min={0}
                    value={editLawnArea}
                    onChange={(e) => setEditLawnArea(Number(e.target.value) || 0)}
                    className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Preferred Turf Variety</label>
                  <input
                    type="text"
                    value={editTurfVariety}
                    onChange={(e) => setEditTurfVariety(e.target.value)}
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Target Start / Timeline</label>
                  <input
                    type="text"
                    value={editTargetStartDate}
                    onChange={(e) => setEditTargetStartDate(e.target.value)}
                    placeholder="e.g. Within 30 Days"
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Pipeline Subtitle / Quick Summary</label>
                  <input
                    type="text"
                    value={editSubtitle}
                    onChange={(e) => setEditSubtitle(e.target.value)}
                    placeholder="e.g. Site visit scheduled • Quotation in progress"
                    className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Scope Requirements (one item per line)</label>
                  <textarea
                    rows={3}
                    value={editRequirementsText}
                    onChange={(e) => setEditRequirementsText(e.target.value)}
                    placeholder="Lawn / Natural Turf Grass installation&#10;Automated drip irrigation system"
                    className="w-full text-xs font-medium p-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Customer Consultation Notes</label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full text-xs font-medium p-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
                <button
                  type="button"
                  onClick={() => {
                    syncEditFormFromEnquiry(enquiry);
                    setIsEditingEnquiry(false);
                  }}
                  className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] bg-[#F7F3EC] hover:bg-[#EFE9DF] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Enquiry Changes</span>
                </button>
              </div>
            </form>
          ) : (
            <>
          {/* TAB 1: CUSTOMER DETAILS */}
          {activeTab === 'customer' && (
            <div className="space-y-6 animate-fade-in max-w-4xl">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-neutral-500">Customer contact &amp; site address summary</span>
                <EditActionButton
                  size="lg"
                  onClick={() => {
                    syncEditFormFromEnquiry(enquiry);
                    setIsEditingEnquiry(true);
                  }}
                  title="Edit Customer Details"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-[#fbf9f5] border border-neutral-200/90 rounded-2xl p-5 space-y-3.5">
                  <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider flex items-center gap-2">
                    <User className="w-4 h-4 text-emerald-700" /> Primary Contact Information
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-neutral-200/60">
                      <span className="text-neutral-500">Full Name</span>
                      <strong className="text-neutral-900">{client.clientName}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-200/60">
                      <span className="text-neutral-500">Mobile Phone</span>
                      <strong className="text-neutral-900 font-mono">{client.phone}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-200/60">
                      <span className="text-neutral-500">Email Address</span>
                      <strong className="text-neutral-900">{client.email || 'Not specified'}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-200/60">
                      <span className="text-neutral-500">Client Property Type</span>
                      <strong className="text-neutral-900">{client.clientType}</strong>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-neutral-500">Enquiry Source</span>
                      <strong className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md font-bold">
                        {client.enquirySource || 'Google Search / Local Referral'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="bg-[#fbf9f5] border border-neutral-200/90 rounded-2xl p-5 space-y-3.5">
                  <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-700" /> Site Address & Municipal Zone
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-neutral-200/60">
                      <span className="text-neutral-500">Visit Billing</span>
                      <strong
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isWaived
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {isWaived ? 'Waived (₹0)' : 'Chargeable'}
                      </strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-200/60">
                      <span className="text-neutral-500">Street / Plot Address</span>
                      <strong className="text-neutral-900 text-right max-w-[240px]">
                        {client.siteAddress}
                      </strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-200/60">
                      <span className="text-neutral-500">City / District</span>
                      <strong className="text-neutral-900">{client.city || 'Madurai'}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-neutral-200/60">
                      <span className="text-neutral-500">Landmark</span>
                      <strong className="text-neutral-900">{client.landmark || 'Near Main Gate'}</strong>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-neutral-500">Postal Code (PIN)</span>
                      <strong className="text-neutral-900 font-mono">{client.pincode || '625001'}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Communication Actions */}
              <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-emerald-950 font-medium">
                  Direct client communications for <strong>{client.clientName}</strong>:
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${client.phone}`}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-700" /> Call Client
                  </a>
                  <button
                    onClick={() => setShowSendModal(true)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Send WhatsApp Message
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: REQUIREMENTS */}
          {activeTab === 'requirements' && (
            <div className="space-y-6 animate-fade-in max-w-4xl">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-neutral-500">Budget, scope checklist &amp; turf preferences</span>
                <EditActionButton
                  size="lg"
                  onClick={() => {
                    syncEditFormFromEnquiry(enquiry);
                    setIsEditingEnquiry(true);
                  }}
                  title="Edit Requirements & Budget"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#fbf9f5] border border-neutral-200 p-4 rounded-2xl">
                  <span className="text-[11px] text-neutral-500 font-semibold uppercase tracking-wider block">
                    Estimated Budget
                  </span>
                  <div className="text-xl font-extrabold text-neutral-900 mt-1">
                    {formatCurrency(client.estimatedBudget, currency)}
                  </div>
                </div>
                <div className="bg-[#fbf9f5] border border-neutral-200 p-4 rounded-2xl">
                  <span className="text-[11px] text-neutral-500 font-semibold uppercase tracking-wider block">
                    Enquiry Date
                  </span>
                  <div className="text-base font-bold text-neutral-900 mt-1">
                    {client.enquiryDate || 'Recent'}
                  </div>
                </div>
                <div className="bg-[#fbf9f5] border border-neutral-200 p-4 rounded-2xl">
                  <span className="text-[11px] text-neutral-500 font-semibold uppercase tracking-wider block">
                    Target Completion
                  </span>
                  <div className="text-base font-bold text-emerald-800 mt-1">
                    {client.targetStartDate || 'Within 45 Days'}
                  </div>
                </div>
              </div>

              {/* Scope Checklist */}
              <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-3">
                <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                  Customer Requirements & Landscaping Scope
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(client.projectRequirements && client.projectRequirements.length > 0
                    ? client.projectRequirements
                    : [
                        'Lawn / Natural Turf Grass installation with soil enrichment',
                        'Tropical specimen palms and perimeter privacy hedge planting',
                        'Automated drip irrigation system with timer controller',
                        'Outdoor Kadappa / stone stepping pathway with gravel border',
                        'Architectural landscape lighting and garden accent spots',
                      ]
                  ).map((req, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-3 rounded-xl bg-neutral-50 border border-neutral-200/80 text-xs font-medium text-neutral-800"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Initial Customer Notes */}
              <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4">
                <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1.5">
                  Customer Consultation Notes
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {client.notes || 'Client requested low-maintenance plants suitable for sunny courtyard. Prefers green lawn turf and decorative terracotta pots along entryway.'}
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: SITE VISITS & TRAVEL CHARGES */}
          {activeTab === 'site_visits' && (
            <div className="space-y-6 animate-fade-in max-w-4xl">
              {/* Flexible Visit Billing Banner */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
                <Compass className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-950 leading-relaxed">
                  <strong>Flexible Site Visit Billing:</strong> Choose <strong>Free / Waived</strong> for complimentary visits, or select <strong>Chargeable</strong> anytime to bill the customer based on distance (km × rate) and inspection/travel allowance.
                </div>
              </div>

              {/* Interactive Travel Charge Calculator */}
              <div className="bg-[#fbf9f5] border border-neutral-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-2">
                    <Scale className="w-4 h-4 text-emerald-700" /> Site Visit & Travelling Charge Calculator
                  </h4>
                  <span className="text-[11px] font-semibold text-neutral-500">
                    Supports multiple site visits per customer
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                  {/* Site Zone */}
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Site Zone
                    </label>
                    <select
                      value={siteLocationType}
                      onChange={(e) => {
                        const val = e.target.value as 'Inside Madurai' | 'Outside Madurai';
                        setSiteLocationType(val);
                      }}
                      className="w-full text-xs font-bold bg-white"
                    >
                      <option value="Inside Madurai">Local Area</option>
                      <option value="Outside Madurai">Outstation</option>
                    </select>
                  </div>

                  {/* Visit Charge Type */}
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Visit Charge Type
                    </label>
                    <select
                      value={visitChargeType}
                      onChange={(e) => {
                        const val = e.target.value as 'Chargeable' | 'Free / Waived';
                        setVisitChargeType(val);
                        if (val === 'Free / Waived') {
                          setDistanceKm(0);
                          setOtherCharges(0);
                        } else if (distanceKm === 0 && otherCharges === 0) {
                          setDistanceKm(15);
                        }
                      }}
                      className="w-full text-xs font-bold bg-white"
                    >
                      <option value="Free / Waived">Free / Waived (₹0)</option>
                      <option value="Chargeable">Charge Customer</option>
                    </select>
                  </div>

                  {/* Chargeable Distance */}
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Chargeable Distance (km)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={distanceKm}
                      onChange={(e) => setDistanceKm(Number(e.target.value) || 0)}
                      disabled={isWaived}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 bg-white disabled:bg-neutral-100 disabled:text-neutral-400"
                    />
                  </div>

                  {/* Rate per km */}
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Rate per km (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={ratePerKm}
                      onChange={(e) => setRatePerKm(Number(e.target.value) || 0)}
                      disabled={isWaived}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 bg-white disabled:bg-neutral-100 disabled:text-neutral-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Other Visit Charges (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={otherCharges}
                      onChange={(e) => setOtherCharges(Number(e.target.value) || 0)}
                      disabled={isWaived}
                      placeholder="e.g. Toll / Driver fee"
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 bg-white disabled:bg-neutral-100 disabled:text-neutral-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Amount Collected (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={amountCollected}
                      onChange={(e) => setAmountCollected(Number(e.target.value) || 0)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                      Payment Method
                    </label>
                    <select
                      value={visitPaymentMethod}
                      onChange={(e) => setVisitPaymentMethod(e.target.value as any)}
                      className="w-full text-xs font-bold bg-white"
                    >
                      <option value="UPI / GPay">UPI / GPay</option>
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Waived">Waived / Free</option>
                    </select>
                  </div>
                </div>

                {/* Calculator Results Display Card matching prompt example */}
                <div className="mt-4 p-4 rounded-xl bg-white border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-6">
                    <div>
                      <span className="text-[11px] text-neutral-500 font-bold uppercase tracking-wider block">
                        Total site visit charge
                      </span>
                      <span className="text-xl font-extrabold text-neutral-900">
                        {formatCurrency(calculatedTotalVisitCharge, currency)}
                      </span>
                    </div>
                    <div className="h-8 w-px bg-neutral-200" />
                    <div>
                      <span className="text-[11px] text-neutral-500 font-bold uppercase tracking-wider block">
                        Amount Collected
                      </span>
                      <span className="text-xl font-extrabold text-emerald-700">
                        {formatCurrency(amountCollected, currency)}
                      </span>
                    </div>
                    <div className="h-8 w-px bg-neutral-200" />
                    <div>
                      <span className="text-[11px] text-neutral-500 font-bold uppercase tracking-wider block">
                        Balance
                      </span>
                      <span
                        className={`text-xl font-extrabold ${
                          calculatedBalance > 0 ? 'text-amber-800' : 'text-neutral-900'
                        }`}
                      >
                        {formatCurrency(calculatedBalance, currency)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handleSaveSiteVisit}
                    className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Save Site Visit Record
                  </button>
                </div>
              </div>

              {/* Recorded Site Visits History */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider flex items-center justify-between">
                  <span>Saved Site Visit Logs ({siteVisitsList.length})</span>
                  <span className="text-neutral-400 font-normal">Each visit is logged separately</span>
                </h4>

                {siteVisitsList.length === 0 ? (
                  <div className="bg-neutral-50 rounded-2xl p-6 text-center text-xs text-neutral-500 border border-dashed border-neutral-200">
                    No individual site visit entries recorded yet. Use the calculator above to log Visit #1.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {siteVisitsList.map((sv, idx) => (
                      <div
                        key={sv.id || idx}
                        className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                              Visit #{sv.visitNumber || idx + 1}
                            </span>
                            <span className="text-xs font-bold text-neutral-900">{sv.visitDate}</span>
                            <span className="text-xs text-neutral-500">· Staff: {sv.staffMember}</span>
                          </div>
                          <p className="text-xs text-neutral-600">{sv.notes || 'Site assessment completed'}</p>
                          <div className="text-[11px] text-neutral-400">
                            Zone: {sv.siteLocationType} · Distance: {sv.chargeableDistanceKm} km · Mode: {sv.paymentMethod || 'UPI'}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs text-neutral-500 font-medium">Visit Charge</div>
                          <div className="text-sm font-extrabold text-neutral-900">
                            {formatCurrency(sv.totalCharge, currency)}
                          </div>
                          <div className="text-[11px] text-emerald-700 font-bold">
                            Collected: {formatCurrency(sv.amountCollected, currency)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: SITE PHOTOS & INSPECTION */}
          {activeTab === 'site_photos' && (
            <div className="space-y-6 animate-fade-in max-w-4xl">
              {/* Site Measurements Grid */}
              <div className="bg-[#fbf9f5] border border-neutral-200 rounded-2xl p-5 space-y-3">
                <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                  Site Measurements & Environmental Conditions
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-white p-3 rounded-xl border border-neutral-200">
                    <span className="text-neutral-500 block text-[11px]">Total Plot Area</span>
                    <strong className="text-neutral-900 text-sm">
                      {enquiry.step2SiteVisit?.measurements?.totalPlotAreaSqFt || 2400} sq.ft
                    </strong>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-neutral-200">
                    <span className="text-neutral-500 block text-[11px]">Lawn Turf Area</span>
                    <strong className="text-emerald-800 text-sm">
                      {enquiry.step2SiteVisit?.measurements?.lawnAreaSqFt || 1200} sq.ft
                    </strong>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-neutral-200">
                    <span className="text-neutral-500 block text-[11px]">Soil Condition</span>
                    <strong className="text-neutral-900">
                      {enquiry.step2SiteVisit?.measurements?.soilType || 'Red Loam Soil'}
                    </strong>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-neutral-200">
                    <span className="text-neutral-500 block text-[11px]">Water Source & TDS</span>
                    <strong className="text-neutral-900">
                      {enquiry.step2SiteVisit?.measurements?.waterSource || 'Deep Borewell'} (280 ppm)
                    </strong>
                  </div>
                </div>
              </div>

              {/* Photos Gallery */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                    Site Inspection Photos & Before Survey ({enquiry.step2SiteVisit?.photos?.length || 2})
                  </h4>
                  <span className="text-xs text-neutral-500">Categorized by site aspect</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {(enquiry.step2SiteVisit?.photos && enquiry.step2SiteVisit.photos.length > 0
                    ? enquiry.step2SiteVisit.photos
                    : [
                        {
                          id: 'p1',
                          title: 'Courtyard Lawn Excavation Zone',
                          category: 'Soil Condition',
                          dateTaken: '2026-10-16',
                          caption: 'Initial red soil grading before turf laying',
                          aspectColor: '#10b981',
                        },
                        {
                          id: 'p2',
                          title: 'Perimeter Boundary Wall',
                          category: 'Site Boundary',
                          dateTaken: '2026-10-16',
                          caption: 'Location marked for vertical green trellis & creepers',
                          aspectColor: '#3b82f6',
                        },
                      ]
                  ).map((photo, pIdx) => (
                    <div
                      key={photo.id || pIdx}
                      className="group bg-neutral-900 text-white rounded-2xl overflow-hidden shadow-sm border border-neutral-200 relative aspect-4/3 flex flex-col justify-end p-3.5 bg-cover bg-center"
                      style={{
                        backgroundImage: `linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 60%), url('https://images.unsplash.com/photo-1558904541-efa8c4a08931?auto=format&fit=crop&w=600&q=80')`,
                      }}
                    >
                      <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[10px] font-bold text-emerald-300 border border-white/10 uppercase tracking-wider">
                        {photo.category}
                      </span>
                      <div className="relative z-10">
                        <div className="text-xs font-bold text-white">{photo.title}</div>
                        <p className="text-[11px] text-neutral-300 line-clamp-1 mt-0.5">
                          {photo.caption}
                        </p>
                        <div className="text-[10px] text-neutral-400 mt-1">{photo.dateTaken}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: PRODUCT SELECTION */}
          {activeTab === 'product_selection' && (
            <div className="space-y-6 animate-fade-in max-w-4xl">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                    Client Selected Plants, Pots & Materials
                  </h4>
                  <p className="text-xs text-neutral-500">
                    Curated nursery stock, designer planters, and turf varieties chosen by client
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openCalculator({
                        layout: 'pricing',
                        buyingPrice: Number(newProdRate) || 300,
                        itemName: newProdName.trim() || 'Product Rate',
                        unit: newProdUnit || 'Nos',
                        onApplyPrice: (price) => setNewProdRate(price),
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-[#FAF8F4] hover:bg-[#F1EDE5] text-[#1E2522] border border-[#E7DEC9] text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5 text-[#17593A]" /> Calculator
                  </button>
                  <button
                    onClick={() => setShowAddProductForm((prev) => !prev)}
                    className="px-3 py-1.5 rounded-xl bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Product
                  </button>
                </div>
              </div>

              {/* Add Product Form */}
              {showAddProductForm && (
                <div className="bg-[#fbf9f5] border border-neutral-200 rounded-2xl p-4 space-y-3 animate-fade-in">
                  <div className="text-xs font-bold text-neutral-800">New Product Item</div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-neutral-600 mb-1">
                        Product / Variety Name
                      </label>
                      <input
                        type="text"
                        value={newProdName}
                        onChange={(e) => setNewProdName(e.target.value)}
                        placeholder="e.g. Foxtail Palm 8ft"
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-neutral-600 mb-1">
                        Category
                      </label>
                      <select
                        value={newProdCategory}
                        onChange={(e) => setNewProdCategory(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                      >
                        <option value="Plants">Plants</option>
                        <option value="Pots & Planters">Pots & Planters</option>
                        <option value="Lawn & Turf">Lawn & Turf</option>
                        <option value="Soil & Fertilizers">Soil & Fertilizers</option>
                        <option value="Brochure Items">Brochure Items</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-neutral-600 mb-1">
                        Quantity & Unit
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="number"
                          value={newProdQty}
                          onChange={(e) => setNewProdQty(Number(e.target.value) || 1)}
                          className="w-20 px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                        />
                        <input
                          type="text"
                          value={newProdUnit}
                          onChange={(e) => setNewProdUnit(e.target.value)}
                          className="w-20 px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <label className="text-[11px] font-bold text-neutral-600">
                          Estimated Rate ({currency})
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            openCalculator({
                              layout: 'pricing',
                              buyingPrice: Number(newProdRate) || 300,
                              itemName: newProdName.trim() || 'New Product',
                              unit: newProdUnit || 'Nos',
                              onApplyPrice: (price) => setNewProdRate(price),
                            })
                          }
                          className="text-[10px] font-bold text-[#17593A] hover:text-black inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <Calculator className="w-3 h-3" /> Calc
                        </button>
                      </div>
                      <input
                        type="number"
                        value={newProdRate}
                        onChange={(e) => setNewProdRate(Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      onClick={() => setShowAddProductForm(false)}
                      className="px-3 py-1.5 rounded-xl border border-neutral-300 text-xs font-semibold text-neutral-600"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleAddProduct}
                      className="px-4 py-1.5 rounded-xl bg-emerald-800 text-white text-xs font-bold"
                    >
                      Save Item
                    </button>
                  </div>
                </div>
              )}

              {/* Product Selection List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(enquiry.productSelections && enquiry.productSelections.length > 0
                  ? enquiry.productSelections
                  : [
                      {
                        id: 'ps1',
                        name: 'Foxtail Palm (Wodyetia bifurcata) 8-10 ft',
                        category: 'Plants' as const,
                        quantity: 4,
                        unit: 'Nos',
                        estimatedRate: 3500,
                        customerPreference: 'Must Have' as const,
                        notes: 'Specimen entrance avenue trees',
                      },
                      {
                        id: 'ps2',
                        name: 'FRP Designer Ribbed Planters (Anthracite 24")',
                        category: 'Pots & Planters' as const,
                        quantity: 6,
                        unit: 'Nos',
                        estimatedRate: 2800,
                        customerPreference: 'Preferred' as const,
                        notes: 'Entryway focal planters',
                      },
                      {
                        id: 'ps3',
                        name: 'Bermuda Grass Sod Rolls (Fresh Farm Turf)',
                        category: 'Lawn & Turf' as const,
                        quantity: 1200,
                        unit: 'sq.ft',
                        estimatedRate: 35,
                        customerPreference: 'Must Have' as const,
                        notes: 'Sun-tolerant drought hardy sod',
                      },
                      {
                        id: 'ps4',
                        name: 'Vermicompost & Enriched Red Loam Mix',
                        category: 'Soil & Fertilizers' as const,
                        quantity: 5,
                        unit: 'Tons',
                        estimatedRate: 4000,
                        customerPreference: 'Must Have' as const,
                        notes: 'Sub-base organic preparation',
                      },
                    ]
                ).map((prod, idx) => (
                  <div
                    key={prod.id || idx}
                    className="p-4 rounded-2xl bg-white border border-neutral-200/90 shadow-2xs flex flex-col justify-between space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md uppercase tracking-wider">
                          {prod.category}
                        </span>
                        <h5 className="text-xs font-bold text-neutral-900 mt-1">{prod.name}</h5>
                        <p className="text-[11px] text-neutral-500">{prod.notes}</p>
                      </div>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase shrink-0 ${
                          prod.customerPreference === 'Must Have'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {prod.customerPreference}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-neutral-100 text-xs">
                      <span className="text-neutral-500 font-medium">
                        Qty: <strong>{prod.quantity} {prod.unit}</strong> @ {formatCurrency(prod.estimatedRate, currency)}
                      </span>
                      <strong className="text-neutral-900">
                        {formatCurrency(prod.quantity * prod.estimatedRate, currency)}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: QUOTATIONS & MULTIPLE REVISIONS */}
          {activeTab === 'quotations' && (
            <div className="space-y-6 animate-fade-in max-w-4xl">
              {/* Revision Management Principle Notice */}
              <div className="bg-amber-50/70 border border-amber-200/90 rounded-2xl p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-950 leading-relaxed">
                  <strong>Version Control Rule:</strong> Never overwrite the original quotation! Maintain full version history (e.g. QT-001/V1, V2, V3) so you can compare what changed during client negotiations. Once approved by the client, that version is locked.
                </div>
              </div>

              {/* Version History Table matching user prompt */}
              <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-2xs">
                <div className="px-4 sm:px-5 py-3.5 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between flex-wrap gap-2">
                  <h4 className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                    Quotation Version History ({revisions.length || 3} Revisions)
                  </h4>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setShowCompareModal(true)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-neutral-100 border border-neutral-200 text-neutral-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-emerald-700" /> Compare Versions
                    </button>
                    {activeRev && (
                      <button
                        onClick={() => handleDuplicateRevision(activeRev)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" /> Duplicate to New Revision
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto no-scrollbar">
                <table className="w-full min-w-[600px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-neutral-50/80 text-neutral-500 border-b border-neutral-200 font-semibold">
                      <th className="py-2.5 px-4 whitespace-nowrap">Version</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">Amount</th>
                      <th className="py-2.5 px-4 text-center whitespace-nowrap">Status</th>
                      <th className="py-2.5 px-4">Date & Notes</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-neutral-800">
                    {(revisions.length > 0
                      ? revisions
                      : [
                          {
                            id: 'r1',
                            revisionCode: 'QT-001 / V1',
                            versionNumber: 1,
                            createdDate: '2026-10-02',
                            grandTotal: 245000,
                            status: 'Superseded' as const,
                            plantsAmount: 95000,
                            potsAmount: 75000,
                            soilFertilizersAmount: 25000,
                            labourInstallationAmount: 32000,
                            transportOtherAmount: 18000,
                            subtotal: 245000,
                            taxAmount: 0,
                            taxPercent: 0,
                            discountAmount: 0,
                            isLocked: true,
                            items: [],
                            changeDescription: 'Initial quote with specimen imported date palms and ceramic pots',
                          },
                          {
                            id: 'r2',
                            revisionCode: 'QT-001 / V2',
                            versionNumber: 2,
                            createdDate: '2026-10-05',
                            grandTotal: 228000,
                            status: 'Superseded' as const,
                            plantsAmount: 90000,
                            potsAmount: 68000,
                            soilFertilizersAmount: 22000,
                            labourInstallationAmount: 32000,
                            transportOtherAmount: 16000,
                            subtotal: 228000,
                            taxAmount: 0,
                            taxPercent: 0,
                            discountAmount: 0,
                            isLocked: true,
                            items: [],
                            changeDescription: 'Substituted imported palms with acclimatized native Foxtail palms',
                          },
                          {
                            id: 'r3',
                            revisionCode: 'QT-001 / V3',
                            versionNumber: 3,
                            createdDate: '2026-10-08',
                            grandTotal: 215000,
                            status: 'Approved' as const,
                            plantsAmount: 85000,
                            potsAmount: 65000,
                            soilFertilizersAmount: 20000,
                            labourInstallationAmount: 30000,
                            transportOtherAmount: 15000,
                            subtotal: 215000,
                            taxAmount: 0,
                            taxPercent: 0,
                            discountAmount: 0,
                            isLocked: true,
                            items: [],
                            changeDescription: 'Final agreed scope approved by client with 50% advance terms',
                          },
                        ]
                    ).map((rev) => {
                      const isSelected = activeRev?.id === rev.id || (!selectedRevisionId && rev.versionNumber === 3);
                      return (
                        <tr
                          key={rev.id}
                          onClick={() => setSelectedRevisionId(rev.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-emerald-50/70 font-semibold' : 'hover:bg-neutral-50/60'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />}
                              <strong className="text-neutral-900 font-mono">{rev.revisionCode}</strong>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-extrabold text-neutral-900">
                            {formatCurrency(rev.grandTotal, currency)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                rev.status === 'Approved'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : rev.status === 'Superseded'
                                  ? 'bg-neutral-100 text-neutral-600'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {rev.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-neutral-500">
                            <span>{rev.createdDate}</span>
                            <span className="block text-[11px] text-neutral-400 line-clamp-1">
                              {rev.changeDescription || rev.notes}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {rev.status !== 'Approved' && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMarkRevisionApproved(rev as any);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold text-[11px]"
                                >
                                  Mark Approved
                                </button>
                              )}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowSendModal(true);
                                }}
                                className="p-1 text-neutral-500 hover:text-emerald-700"
                                title="Send to Customer"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>

              {/* Selected Revision Details Breakdown matching prompt format */}
              {activeRev && (
                <div className="bg-[#fbf9f5] border border-neutral-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-neutral-200/80">
                    <div>
                      <span className="text-[11px] text-neutral-500 uppercase tracking-wider font-bold">
                        Detailed Breakdown
                      </span>
                      <h4 className="text-base font-extrabold text-neutral-900 flex items-center gap-2">
                        {activeRev.revisionCode}
                        {activeRev.status === 'Approved' && (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center gap-1 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Approved
                          </span>
                        )}
                      </h4>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-neutral-500 block uppercase tracking-wider font-bold">
                        Approved Total
                      </span>
                      <span className="text-xl font-extrabold text-emerald-900">
                        {formatCurrency(activeRev.grandTotal, currency)}
                      </span>
                    </div>
                  </div>

                  {/* 5-Category Breakdown Matrix */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                    <div className="bg-white p-3.5 rounded-xl border border-neutral-200">
                      <span className="text-[11px] text-neutral-500 font-medium block">Plants</span>
                      <strong className="text-base font-bold text-neutral-900">
                        {formatCurrency(activeRev.plantsAmount, currency)}
                      </strong>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-neutral-200">
                      <span className="text-[11px] text-neutral-500 font-medium block">Pots & Planters</span>
                      <strong className="text-base font-bold text-neutral-900">
                        {formatCurrency(activeRev.potsAmount, currency)}
                      </strong>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-neutral-200">
                      <span className="text-[11px] text-neutral-500 font-medium block">Soil & Fertilizers</span>
                      <strong className="text-base font-bold text-neutral-900">
                        {formatCurrency(activeRev.soilFertilizersAmount, currency)}
                      </strong>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-neutral-200">
                      <span className="text-[11px] text-neutral-500 font-medium block">Labour & Installation</span>
                      <strong className="text-base font-bold text-neutral-900">
                        {formatCurrency(activeRev.labourInstallationAmount, currency)}
                      </strong>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-neutral-200">
                      <span className="text-[11px] text-neutral-500 font-medium block">Transport & Other</span>
                      <strong className="text-base font-bold text-neutral-900">
                        {formatCurrency(activeRev.transportOtherAmount, currency)}
                      </strong>
                    </div>
                  </div>

                  {/* Design Revision Management Actions */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200/80">
                    <span className="text-xs text-neutral-500">
                      {activeRev.isLocked ? '🔒 This revision is locked against further edits.' : 'Draft revision ready for adjustments.'}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleDownloadQuotationPdf}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-neutral-600" /> Download PDF
                      </button>
                      <button
                        onClick={() => setShowSendModal(true)}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5 text-emerald-700" /> Send to Customer
                      </button>
                      {activeRev.status !== 'Approved' && (
                        <button
                          onClick={() => handleMarkRevisionApproved(activeRev)}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Mark Approved
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 7: FOLLOW-UPS */}
          {activeTab === 'follow_ups' && (
            <div className="space-y-6 animate-fade-in max-w-4xl">
              {/* Log new call / follow-up */}
              <div className="bg-[#fbf9f5] border border-neutral-200 rounded-2xl p-5 space-y-3.5">
                <h4 className="text-xs font-bold text-neutral-800 uppercase tracking-wider flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-700" /> Log Customer Call / Interaction
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-neutral-600 mb-1">
                      Channel
                    </label>
                    <select
                      value={newFollowUpType}
                      onChange={(e) => setNewFollowUpType(e.target.value as any)}
                      className="w-full text-xs font-bold bg-white"
                    >
                      <option value="Phone Call">Phone Call</option>
                      <option value="WhatsApp">WhatsApp Message</option>
                      <option value="Site Meeting">In-Person Meeting</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-neutral-600 mb-1">
                      Next Action Date & Reminder
                    </label>
                    <input
                      type="date"
                      value={newNextActionDate}
                      onChange={(e) => setNewNextActionDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-600 mb-1">
                    Discussion Notes
                  </label>
                  <textarea
                    rows={2}
                    value={newFollowUpNote}
                    onChange={(e) => setNewFollowUpNote(e.target.value)}
                    placeholder="e.g. Spoke to client regarding Quotation V3. Agreed on 50% advance payment; site mobilization planned for Monday."
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white resize-none"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={handleAddFollowUp}
                    disabled={!newFollowUpNote.trim()}
                    className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:bg-neutral-200 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Save Follow-up Entry
                  </button>
                </div>
              </div>

              {/* Follow-up logs */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                  Call Log & Interaction History ({enquiry.followUpLogs?.length || 1})
                </h4>

                <div className="space-y-2.5">
                  {(enquiry.followUpLogs && enquiry.followUpLogs.length > 0
                    ? enquiry.followUpLogs
                    : [
                        {
                          id: 'fu1',
                          date: '2026-10-09',
                          time: '11:30 AM',
                          type: 'Phone Call' as const,
                          staffMember: 'Karthik Raja',
                          discussionNotes:
                            'Client confirmed approval of Quotation V3. Requested start date on next Monday following token advance disbursement.',
                          nextActionDate: '2026-10-14',
                          status: 'Completed' as const,
                        },
                      ]
                  ).map((fu, idx) => (
                    <div
                      key={fu.id || idx}
                      className="p-4 rounded-xl bg-white border border-neutral-200 shadow-2xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold text-[10px]">
                            {fu.type}
                          </span>
                          <strong className="text-neutral-900">{fu.date} {fu.time}</strong>
                          <span className="text-neutral-500">· By {fu.staffMember}</span>
                        </div>
                        {fu.nextActionDate && (
                          <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">
                            Follow-up: {fu.nextActionDate}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-700 leading-relaxed">{fu.discussionNotes}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: ACTIVITY HISTORY */}
          {activeTab === 'activity_history' && (
            <div className="space-y-4 animate-fade-in max-w-4xl">
              <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                Full Audit Trail & Decision Log
              </h4>
              <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-neutral-200">
                {(enquiry.activityLogs && enquiry.activityLogs.length > 0
                  ? enquiry.activityLogs
                  : [
                      {
                        id: 'act1',
                        timestamp: '2026-10-08 04:30 PM',
                        type: 'quote_approved' as const,
                        title: 'Quotation V3 Approved by Client',
                        description: `Client approved final scope with total contract value ${formatCurrency(215000, currency)}.`,
                        performedBy: client.clientName,
                        amount: 215000,
                      },
                      {
                        id: 'act2',
                        timestamp: '2026-10-05 02:15 PM',
                        type: 'quote_revised' as const,
                        title: 'Quotation Revision V2 Generated',
                        description: 'Adjusted plant species and planter specifications to meet client budget.',
                        performedBy: 'Estimator',
                        amount: 228000,
                      },
                      {
                        id: 'act3',
                        timestamp: '2026-10-03 10:00 AM',
                        type: 'visit_completed' as const,
                        title: 'Site Visit Completed',
                        description: 'Topography inspection, soil acidity test, and courtyard dimensions recorded.',
                        performedBy: 'Senior Agronomist',
                        amount: 0,
                      },
                      {
                        id: 'act4',
                        timestamp: '2026-09-28 11:20 AM',
                        type: 'enquiry_created' as const,
                        title: 'New Customer Enquiry Registered',
                        description: `Customer ${client.clientName} initiated enquiry from ${client.enquirySource || 'Madurai'}.`,
                        performedBy: 'Intake Desk',
                      },
                    ]
                ).map((act, idx) => (
                  <div key={act.id || idx} className="relative flex items-start gap-3">
                    <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-emerald-600 ring-4 ring-white shrink-0" />
                    <div className="bg-[#fbf9f5] border border-neutral-200/90 rounded-xl p-3.5 flex-1">
                      <div className="flex items-center justify-between text-xs">
                        <strong className="text-neutral-900">{act.title}</strong>
                        <span className="text-[11px] text-neutral-400 font-mono">{act.timestamp}</span>
                      </div>
                      <p className="text-xs text-neutral-600 mt-1">{act.description}</p>
                      <div className="text-[10px] text-neutral-400 mt-1 flex items-center justify-between">
                        <span>Logged by: {act.performedBy}</span>
                        {act.amount !== undefined && act.amount > 0 && (
                          <span className="font-bold text-neutral-800">
                            {formatCurrency(act.amount, currency)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Persistent Project Conversion Section */}
          <div className="mt-6 p-4 rounded-2xl bg-[#fbf9f5] border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                  Project Conversion
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {isAlreadyConverted ? 'Converted to Project' : activeRev?.status || 'Quotation Ready'}
                </span>
              </div>
              <div className="text-xs font-bold text-neutral-900">
                Final Quotation: {enquiry.lockedApprovedQuotation?.revisionCode || activeRev?.revisionCode || 'QTN-001'} ·{' '}
                <span className="tabular-nums text-emerald-900">
                  {formatCurrency(
                    enquiry.originalContractValue || activeRev?.grandTotal || client.estimatedBudget,
                    currency
                  )}
                </span>
              </div>
            </div>

            {isAlreadyConverted ? (
              <button
                type="button"
                onClick={() => {
                  selectProject(targetProjectRecordId);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Project</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConvertModal(true)}
                className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                <span>Move to Project</span>
              </button>
            )}
          </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        </>
      )}

      {/* Compare Revisions Modal */}
      <CompareQuotationModal
        isOpen={showCompareModal}
        onClose={() => setShowCompareModal(false)}
        revisions={
          revisions.length > 0
            ? revisions
            : [
                {
                  id: 'r1',
                  revisionCode: 'QT-001 / V1',
                  versionNumber: 1,
                  createdDate: '2026-10-02',
                  grandTotal: 245000,
                  status: 'Superseded',
                  plantsAmount: 95000,
                  potsAmount: 75000,
                  soilFertilizersAmount: 25000,
                  labourInstallationAmount: 32000,
                  transportOtherAmount: 18000,
                  subtotal: 245000,
                  taxAmount: 0,
                  taxPercent: 0,
                  discountAmount: 0,
                  isLocked: true,
                  items: [],
                  changeDescription: 'Initial quote with specimen imported date palms and ceramic pots',
                },
                {
                  id: 'r2',
                  revisionCode: 'QT-001 / V2',
                  versionNumber: 2,
                  createdDate: '2026-10-05',
                  grandTotal: 228000,
                  status: 'Superseded',
                  plantsAmount: 90000,
                  potsAmount: 68000,
                  soilFertilizersAmount: 22000,
                  labourInstallationAmount: 32000,
                  transportOtherAmount: 16000,
                  subtotal: 228000,
                  taxAmount: 0,
                  taxPercent: 0,
                  discountAmount: 0,
                  isLocked: true,
                  items: [],
                  changeDescription: 'Substituted imported palms with native Foxtail palms',
                },
                {
                  id: 'r3',
                  revisionCode: 'QT-001 / V3',
                  versionNumber: 3,
                  createdDate: '2026-10-08',
                  grandTotal: 215000,
                  status: 'Approved',
                  plantsAmount: 85000,
                  potsAmount: 65000,
                  soilFertilizersAmount: 20000,
                  labourInstallationAmount: 30000,
                  transportOtherAmount: 15000,
                  subtotal: 215000,
                  taxAmount: 0,
                  taxPercent: 0,
                  discountAmount: 0,
                  isLocked: true,
                  items: [],
                  changeDescription: 'Final agreed scope approved by client with 50% advance terms',
                },
              ]
        }
        currency={currency}
        enquiryCode={enquiryCode}
        clientName={client.clientName}
      />

      {/* Send to Customer Modal */}
      {activeRev && (
        <SendQuotationModal
          isOpen={showSendModal}
          onClose={() => setShowSendModal(false)}
          revision={activeRev}
          clientName={client.clientName}
          clientPhone={client.phone}
          clientEmail={client.email}
          enquiryCode={enquiryCode}
          currency={currency}
        />
      )}

      {/* Convert to Project Modal */}
      <ConvertEnquiryModal
        isOpen={showConvertModal}
        onClose={() => setShowConvertModal(false)}
        enquiry={enquiry}
        currency={currency}
        onConvert={(eId, config) => {
          setShowConvertModal(false);
          onConvertToProject(eId, config);
        }}
      />
    </>
  );
};
