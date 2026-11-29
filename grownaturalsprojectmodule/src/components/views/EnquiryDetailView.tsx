import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useProjects } from '../../context/ProjectContext';
import {
  LandscapingProject,
  SiteVisitRecord,
  SitePhoto,
  QuotationRevision,
  QuotationLineItem,
  ProductSelectionItem,
  FollowUpRecord,
  ActivityHistoryItem,
  SiteLocationAttachment,
  SiteLocationShareRecord,
  ProjectDocument,
} from '../../types/landscaping';
import { calculateQuotationSummary, formatCurrency } from '../../utils/calculations';
import { CompareQuotationModal } from '../enquiries/CompareQuotationModal';
import { SendQuotationModal } from '../enquiries/SendQuotationModal';
import { ConvertEnquiryModal } from '../enquiries/ConvertEnquiryModal';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { SiteLocationMapModal } from '../common/SiteLocationMapModal';
import {
  PdfActionButton,
  EditActionButton,
  DeleteActionButton,
} from '../common/ActionIconButtons';
import { PdfQuotationService } from '../../services/pdfQuotationService';
import { compressImageFile } from '../../utils/imageUpload';
import {
  buildWorkspaceProductCatalog,
  findCatalogProduct,
  mapBoqCategoryToSelectionCategory,
} from '../../utils/productCatalog';
import { QuotationCustomerFieldAndExtraBilling } from '../project-detail/QuotationCustomerFieldAndExtraBilling';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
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
  Clock,
  Send,
  Download,
  Copy,
  Plus,
  Trash2,
  Edit3,
  Pencil,
  ShieldCheck,
  Eye,
  Check,
  Tag,
  Scale,
  DollarSign,
  TrendingUp,
  MessageSquare,
  AlertTriangle,
  ExternalLink,
  ChevronDown,
  Car,
  Receipt,
  Printer,
  Package,
  ArrowRight,
  Save,
  ListChecks,
  RotateCcw,
  LayoutList,
  LayoutGrid,
  Calculator,
  Coins,
  X,
  Share2,
  FolderOpen,
} from 'lucide-react';
import { useCalculator } from '../../context/CalculatorContext';

export type EnquiryDetailSection =
  | 'customer'
  | 'requirements'
  | 'site_visits'
  | 'site_photos'
  | 'product_selection'
  | 'quotations'
  | 'follow_ups'
  | 'activity_history'
  | 'convert';

export const EnquiryDetailView: React.FC = () => {
  const {
    projects,
    activeEnquiryId,
    setActiveEnquiryId,
    activeEnquirySection,
    setCurrentView,
    updateEnquiry,
    convertEnquiryToProject,
    selectProject,
    deleteProject,
    addCallLog,
    currency,
    companyResources,
    resourceAssignments,
  } = useProjects();
  const { openCalculator } = useCalculator();

  const [activeSection, setActiveSection] = useState<EnquiryDetailSection>(
    activeEnquirySection === 'site_photos'
      ? 'site_visits'
      : activeEnquirySection === 'activity_history'
      ? 'follow_ups'
      : (activeEnquirySection as EnquiryDetailSection) || 'customer'
  );
  const [step3SubTab, setStep3SubTab] = useState<'all' | 'visits' | 'photos'>(() =>
    activeEnquirySection === 'site_photos' ? 'photos' : 'all'
  );

  useEffect(() => {
    if (activeEnquirySection) {
      if (activeEnquirySection === 'site_photos') {
        setActiveSection('site_visits');
        setStep3SubTab('photos');
      } else if (activeEnquirySection === 'activity_history') {
        setActiveSection('follow_ups');
      } else {
        setActiveSection(activeEnquirySection as EnquiryDetailSection);
        if (activeEnquirySection === 'site_visits') {
          setStep3SubTab('all');
        }
      }
    }
  }, [activeEnquiryId, activeEnquirySection]);
  const [stepFilter, setStepFilter] = useState<'all' | 'completed' | 'pending'>('all');
  const [stepTrackView, setStepTrackView] = useState<'default' | 'icon'>(() => {
    try {
      const saved = localStorage.getItem('tf_step_track_view');
      return saved === 'icon' ? 'icon' : 'default';
    } catch {
      return 'default';
    }
  });
  const [showStepsChecklist, setShowStepsChecklist] = useState(false);
  const [stepNoteInput, setStepNoteInput] = useState('');
  const stepButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const handleChangeStepTrackView = (mode: 'default' | 'icon') => {
    setStepTrackView(mode);
    try {
      localStorage.setItem('tf_step_track_view', mode);
    } catch {
      // Ignore storage errors
    }
  };
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [showEditEnquiryModal, setShowEditEnquiryModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [showSiteMapModal, setShowSiteMapModal] = useState(false);
  const [siteMapModalTab, setSiteMapModalTab] = useState<'pin' | 'share'>('pin');
  const [selectedRevisionId, setSelectedRevisionId] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const photoInputRef = useRef<HTMLInputElement>(null);

  // Edit enquiry modal form state
  const [editClientName, setEditClientName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editLocationType, setEditLocationType] = useState<'Inside Madurai' | 'Outside Madurai'>('Inside Madurai');
  const [editBudget, setEditBudget] = useState(0);
  const [editLawnArea, setEditLawnArea] = useState(0);
  const [editTurfVariety, setEditTurfVariety] = useState('Bermuda Selection 1 Natural Sod');
  const [editStageBadge, setEditStageBadge] = useState<any>('Site Visit');
  const [editNotes, setEditNotes] = useState('');

  // Section 2 (Requirements & Specs) modal state
  const [showEditSpecsModal, setShowEditSpecsModal] = useState(false);
  const [specPlotArea, setSpecPlotArea] = useState(0);
  const [specLawnArea, setSpecLawnArea] = useState(0);
  const [specSoilType, setSpecSoilType] = useState('Red Loam Soil');
  const [specSunlight, setSpecSunlight] = useState('Full Direct Sun (6+ hrs)');
  const [specSlope, setSpecSlope] = useState('Flat');
  const [specWaterSource, setSpecWaterSource] = useState('Deep Borewell');
  const [specTurfVariety, setSpecTurfVariety] = useState('Bermuda Selection 1 Natural Sod');
  const [specTurfRate, setSpecTurfRate] = useState(28);

  // Sub-section Edit & Delete Confirmation Modal States
  const [editingVisit, setEditingVisit] = useState<SiteVisitRecord | null>(null);
  const [deleteConfirmVisit, setDeleteConfirmVisit] = useState<SiteVisitRecord | null>(null);

  const [editingPhoto, setEditingPhoto] = useState<SitePhoto | null>(null);
  const [deleteConfirmPhoto, setDeleteConfirmPhoto] = useState<SitePhoto | null>(null);

  const [editingProduct, setEditingProduct] = useState<ProductSelectionItem | null>(null);
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState<ProductSelectionItem | null>(null);

  const [editingRevision, setEditingRevision] = useState<QuotationRevision | null>(null);
  const [deleteConfirmRevision, setDeleteConfirmRevision] = useState<QuotationRevision | null>(null);

  const [editingFollowUp, setEditingFollowUp] = useState<FollowUpRecord | null>(null);
  const [deleteConfirmFollowUp, setDeleteConfirmFollowUp] = useState<FollowUpRecord | null>(null);

  // All enquiries list for cycling one by one (excludes created Project records, preserves converted Enquiry history)
  const allEnquiries = useMemo(() => {
    return projects.filter(
      (p) =>
        p.recordType !== 'project' &&
        (!p.isConvertedToProject ||
          p.recordType === 'enquiry' ||
          p.enquiryStageBadge === 'Converted' ||
          p.step1Enquiry?.enquiryStatus === 'Converted to Project' ||
          p.step1Enquiry?.enquiryStatus === 'Client Confirmed' ||
          p.enquiryStageBadge === 'Confirmed')
    );
  }, [projects]);

  // Current active enquiry
  const currentEnquiry = useMemo(() => {
    if (activeEnquiryId) {
      const found = projects.find((p) => p.id === activeEnquiryId);
      if (found) return found;
    }
    return allEnquiries[0] || projects[0] || null;
  }, [activeEnquiryId, projects, allEnquiries]);

  const hasEnquiry = Boolean(currentEnquiry && currentEnquiry.step1Enquiry);
  const client = currentEnquiry?.step1Enquiry || ({} as any);
  const enquiryCode = currentEnquiry?.enquiryId || currentEnquiry?.code || 'ENQ-001';
  const linkedProjectRecord = useMemo(
    () =>
      projects.find(
        (p) =>
          currentEnquiry &&
          p.id !== currentEnquiry.id &&
          (p.id === currentEnquiry.convertedToProjectRecordId ||
            p.convertedFromEnquiryRecordId === currentEnquiry.id)
      ),
    [projects, currentEnquiry]
  );
  const isAlreadyConverted = Boolean(
    currentEnquiry?.isConvertedToProject &&
      (currentEnquiry.convertedToProjectRecordId ||
        linkedProjectRecord ||
        currentEnquiry.enquiryStageBadge === 'Converted' ||
        client.enquiryStatus === 'Converted to Project')
  );
  const targetProjectRecordId =
    linkedProjectRecord?.id || currentEnquiry?.convertedToProjectRecordId || currentEnquiry?.id || '';

  // Site Visit Calculator State
  const initialHasChargeableVisit =
    currentEnquiry?.step2SiteVisit?.isFreeVisit === false ||
    (currentEnquiry?.siteVisits || []).some((v) => (v.totalCharge || 0) > 0);
  const [siteLocationType, setSiteLocationType] = useState<'Inside Madurai' | 'Outside Madurai'>(
    client.locationType || 'Inside Madurai'
  );
  const [visitChargeType, setVisitChargeType] = useState<'Chargeable' | 'Free / Waived'>(
    initialHasChargeableVisit ? 'Chargeable' : 'Free / Waived'
  );
  const [distanceKm, setDistanceKm] = useState<number>(
    currentEnquiry.step2SiteVisit?.distanceFromHubKm || 0
  );
  const [ratePerKm, setRatePerKm] = useState<number>(currentEnquiry.step2SiteVisit?.ratePerKm || 20);
  const [otherCharges, setOtherCharges] = useState<number>(0);
  const [amountCollected, setAmountCollected] = useState<number>(0);
  const [visitStaff, setVisitStaff] = useState<string>(
    currentEnquiry.step2SiteVisit?.assessedBy || 'Site Surveyor'
  );
  const [visitDateInput, setVisitDateInput] = useState<string>(new Date().toISOString().split('T')[0]);
  const [visitPaymentMethod, setVisitPaymentMethod] = useState<'Cash' | 'UPI / GPay' | 'Bank Transfer' | 'Waived'>('UPI / GPay');
  const [visitWaiverReason, setVisitWaiverReason] = useState<string>('Complimentary site inspection (waived)');
  const [visitNotes, setVisitNotes] = useState<string>('');

  // Follow-up state
  const [newFollowUpNote, setNewFollowUpNote] = useState('');
  const [newFollowUpType, setNewFollowUpType] = useState<'Phone Call' | 'WhatsApp' | 'Site Meeting'>('Phone Call');
  const [newFollowUpStaff, setNewFollowUpStaff] = useState('Account Lead');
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

  // Inline one-by-one material row entry state
  const [inlineProductInsertAfterIdx, setInlineProductInsertAfterIdx] = useState<number | null>(null);
  const [inlineProdName, setInlineProdName] = useState('');
  const [inlineProdCategory, setInlineProdCategory] = useState<ProductSelectionItem['category']>('Plants');
  const [inlineProdQty, setInlineProdQty] = useState(1);
  const [inlineProdUnit, setInlineProdUnit] = useState('Nos');
  const [inlineProdRate, setInlineProdRate] = useState(0);
  const [inlineProdPref, setInlineProdPref] = useState<ProductSelectionItem['customerPreference']>('Preferred');
  const inlineProdInputRef = useRef<HTMLInputElement>(null);

  // Dynamic Revision Details BOQ item add / edit state
  const [boqInsertAfterIdx, setBoqInsertAfterIdx] = useState<number | null>(null);
  const [boqItemName, setBoqItemName] = useState('');
  const [boqItemSpec, setBoqItemSpec] = useState('');
  const [boqItemSize, setBoqItemSize] = useState('');
  const [boqItemColor, setBoqItemColor] = useState('');
  const [boqItemVariety, setBoqItemVariety] = useState('');
  const [boqItemCategory, setBoqItemCategory] = useState<QuotationLineItem['category']>('plants');
  const [boqItemQty, setBoqItemQty] = useState(1);
  const [boqItemUnit, setBoqItemUnit] = useState('Nos');
  const [boqItemRate, setBoqItemRate] = useState(0);
  const boqItemInputRef = useRef<HTMLInputElement>(null);
  const [editBoqDraft, setEditBoqDraft] = useState<QuotationLineItem | null>(null);

  const workspaceCatalog = useMemo(
    () => buildWorkspaceProductCatalog(projects, currentEnquiry),
    [projects, currentEnquiry]
  );

  // Pre-conversion Advance Received state (Step 7)
  const [preConvAdvanceAmount, setPreConvAdvanceAmount] = useState<number>(
    Number(currentEnquiry?.step4Planning?.advanceReceivedAmount || 0)
  );
  const [preConvPaymentMode, setPreConvPaymentMode] = useState<
    'Bank Transfer' | 'UPI / QR' | 'Cheque' | 'Cash' | 'Card'
  >(currentEnquiry?.step4Planning?.paymentMode || 'UPI / QR');
  const [preConvPaymentDate, setPreConvPaymentDate] = useState<string>(
    currentEnquiry?.step4Planning?.advancePaymentDate || new Date().toISOString().split('T')[0]
  );
  const [preConvReference, setPreConvReference] = useState<string>(
    currentEnquiry?.step4Planning?.transactionReference || ''
  );

  // Sync state when active enquiry changes
  useEffect(() => {
    if (client && currentEnquiry) {
      const hasCharge =
        currentEnquiry.step2SiteVisit?.isFreeVisit === false ||
        (currentEnquiry.siteVisits || []).some((v) => (v.totalCharge || 0) > 0);
      setSiteLocationType(client.locationType || 'Inside Madurai');
      setVisitChargeType(hasCharge ? 'Chargeable' : 'Free / Waived');
      setDistanceKm(currentEnquiry.step2SiteVisit?.distanceFromHubKm || (hasCharge ? 15 : 0));
      setVisitStaff(currentEnquiry.step2SiteVisit?.assessedBy || 'Site Surveyor');
    }
    setPreConvAdvanceAmount(Number(currentEnquiry?.step4Planning?.advanceReceivedAmount || 0));
    setPreConvPaymentMode(currentEnquiry?.step4Planning?.paymentMode || 'UPI / QR');
    setPreConvPaymentDate(
      currentEnquiry?.step4Planning?.advancePaymentDate || new Date().toISOString().split('T')[0]
    );
    setPreConvReference(currentEnquiry?.step4Planning?.transactionReference || '');
    setInlineProductInsertAfterIdx(null);
    setBoqInsertAfterIdx(null);
    setEditBoqDraft(null);
  }, [currentEnquiry?.id]);

  useEffect(() => {
    setBoqInsertAfterIdx(null);
    setEditBoqDraft(null);
  }, [selectedRevisionId]);

  // Travel Charge calculations (optional: charge customer anytime when needed)
  const isWaived = visitChargeType === 'Free / Waived';
  const calculatedTotalVisitCharge = isWaived ? 0 : distanceKm * ratePerKm + Number(otherCharges || 0);
  const calculatedBalance = Math.max(0, calculatedTotalVisitCharge - Number(amountCollected || 0));

  // Quotation Revisions & Final Quotation Summary
  const revisions = currentEnquiry?.quotationRevisions || [];
  const activeRev =
    revisions.find((r) => r.id === selectedRevisionId) ||
    revisions.find((r) => r.status === 'Approved') ||
    revisions[revisions.length - 1] ||
    null;

  const finalQuote = useMemo(() => {
    const rev =
      currentEnquiry?.lockedApprovedQuotation ||
      revisions.find((r) => r.status === 'Approved') ||
      activeRev;
    if (rev) {
      return {
        revisionCode: rev.revisionCode,
        versionLabel: `V${rev.versionNumber || 1}`,
        status: rev.status,
        isApproved: rev.status === 'Approved',
        subtotal: rev.subtotal || rev.grandTotal,
        taxAmount: rev.taxAmount || 0,
        taxPercent: rev.taxPercent || 0,
        discountAmount: rev.discountAmount || 0,
        grandTotal: currentEnquiry.originalContractValue ?? rev.grandTotal,
        plantsAmount: rev.plantsAmount || 0,
        potsAmount: rev.potsAmount || 0,
        soilAmount: rev.soilFertilizersAmount || 0,
        labourAmount: rev.labourInstallationAmount || 0,
        transportAmount: rev.transportOtherAmount || 0,
        approvedDate: rev.approvedDate,
        approvedByName: rev.approvedByName,
        notes: rev.changeDescription || rev.notes,
        itemCount: rev.items?.length || currentEnquiry.step3Quotation?.items?.length || 0,
      };
    }
    const step3 = currentEnquiry.step3Quotation;
    const summary = calculateQuotationSummary(
      step3?.items || [],
      step3?.taxPercent || 0,
      step3?.discountAmount || 0
    );
    const grandTotal =
      currentEnquiry.originalContractValue ??
      (summary.totalQuotation > 0 ? summary.totalQuotation : client.estimatedBudget || 0);
    return {
      revisionCode: step3?.quotationNumber || 'QTN-001',
      versionLabel: 'V1',
      status: step3?.status || 'Draft',
      isApproved: step3?.status === 'Approved',
      subtotal: summary.subtotal || grandTotal,
      taxAmount: summary.taxAmount,
      taxPercent: step3?.taxPercent || 0,
      discountAmount: summary.discountAmount,
      grandTotal,
      plantsAmount: summary.plantsTotal,
      potsAmount: summary.potsTotal,
      soilAmount: summary.materialsTotal,
      labourAmount: summary.labourTotal,
      transportAmount: summary.transportTotal,
      approvedDate: step3?.approvedDate,
      approvedByName: step3?.approvedByName,
      notes: step3?.clientNotes,
      itemCount: step3?.items?.length || 0,
    };
  }, [currentEnquiry, revisions, activeRev, client.estimatedBudget]);

  // Multi-visit history
  const siteVisitsList = currentEnquiry.siteVisits || [];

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

    updateEnquiry({
      ...currentEnquiry,
      siteVisits: [...siteVisitsList, newVisit],
      activityLogs: [newActivity, ...(currentEnquiry.activityLogs || [])],
    });

    setVisitNotes('');
    showToast(`Site Visit #${newVisit.visitNumber} saved successfully.`, 'success');
  };

  const handleOpenEditModal = () => {
    setEditClientName(client.clientName || '');
    setEditPhone(client.phone || '');
    setEditEmail(client.email || '');
    setEditTitle(currentEnquiry.title || '');
    setEditCity(client.city || 'Madurai');
    setEditAddress(client.siteAddress || '');
    setEditLocationType(client.locationType || (client.city?.toLowerCase().includes('madurai') ? 'Inside Madurai' : 'Outside Madurai'));
    setEditBudget(client.estimatedBudget || 0);
    setEditLawnArea(client.turfRequirement?.lawnAreaSqFt ?? currentEnquiry.step2SiteVisit?.measurements?.lawnAreaSqFt ?? 0);
    setEditTurfVariety(client.turfRequirement?.varietyName || 'Bermuda Selection 1 Natural Sod');
    setEditStageBadge(currentEnquiry.enquiryStageBadge || 'Site Visit');
    setEditNotes(currentEnquiry.enquirySubtitle || '');
    setShowEditEnquiryModal(true);
  };

  const handleOpenSpecsModal = () => {
    const m = currentEnquiry.step2SiteVisit?.measurements;
    setSpecPlotArea(m?.totalPlotAreaSqFt ?? 0);
    setSpecLawnArea(client.turfRequirement?.lawnAreaSqFt ?? m?.lawnAreaSqFt ?? 0);
    setSpecSoilType(m?.soilType || 'Red Loam Soil');
    setSpecSunlight(m?.sunlightExposure || 'Full Direct Sun (6+ hrs)');
    setSpecSlope(m?.slopeGrading || 'Flat');
    setSpecWaterSource(m?.waterSource || 'Deep Borewell');
    setSpecTurfVariety(client.turfRequirement?.varietyName || 'Bermuda Selection 1 Natural Sod');
    setSpecTurfRate(client.turfRequirement?.pricePerSqFt ?? 28);
    setShowEditSpecsModal(true);
  };

  const handleSaveSpecs = (e: React.FormEvent) => {
    e.preventDefault();
    const existingVisit = currentEnquiry.step2SiteVisit;
    const baseMeasurements = existingVisit?.measurements || {
      totalPlotAreaSqFt: 0,
      lawnAreaSqFt: 0,
      hardscapeAreaSqFt: 0,
      plantingBedAreaSqFt: 0,
      slopeGrading: 'Flat',
      soilType: 'Red Loam Soil',
      sunlightExposure: 'Full Direct Sun (6+ hrs)',
      waterSource: 'Deep Borewell',
      waterTdsPpm: 0,
      siteAccessibility: 'Direct Truck Access' as const,
    };

    updateEnquiry({
      ...currentEnquiry,
      step1Enquiry: {
        ...client,
        turfRequirement: {
          varietyId: client.turfRequirement?.varietyId || 'turf-custom',
          varietyName: specTurfVariety,
          lawnAreaSqFt: Number(specLawnArea) || 0,
          pricePerSqFt: Number(specTurfRate) || 0,
          includeSoilPrep: client.turfRequirement?.includeSoilPrep ?? true,
          soilPrepRatePerSqFt: client.turfRequirement?.soilPrepRatePerSqFt ?? 8,
          includeLayingLabor: client.turfRequirement?.includeLayingLabor ?? true,
          layingLaborRatePerSqFt: client.turfRequirement?.layingLaborRatePerSqFt ?? 6,
          updatedAt: new Date().toISOString().split('T')[0],
        },
      },
      step2SiteVisit: {
        visitDate: existingVisit?.visitDate || new Date().toISOString().split('T')[0],
        assessedBy: existingVisit?.assessedBy || visitStaff || 'Site Surveyor',
        distanceFromHubKm: existingVisit?.distanceFromHubKm ?? distanceKm,
        ratePerKm: existingVisit?.ratePerKm ?? ratePerKm,
        isFreeVisit: existingVisit?.isFreeVisit ?? isWaived,
        distanceChargeTotal: existingVisit?.distanceChargeTotal ?? calculatedTotalVisitCharge,
        photos: existingVisit?.photos || [],
        requiredMachinery: existingVisit?.requiredMachinery || [],
        initialMaterialNotes: existingVisit?.initialMaterialNotes,
        measurements: {
          ...baseMeasurements,
          totalPlotAreaSqFt: Number(specPlotArea) || 0,
          lawnAreaSqFt: Number(specLawnArea) || 0,
          soilType: specSoilType,
          sunlightExposure: specSunlight,
          slopeGrading: specSlope,
          waterSource: specWaterSource,
        },
      },
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'status_changed',
          title: 'Site Specifications Updated',
          description: `Updated plot area (${specPlotArea} sq ft), lawn area (${specLawnArea} sq ft), soil (${specSoilType}), and turf variety (${specTurfVariety}).`,
          performedBy: 'Surveyor / Estimator',
        },
        ...(currentEnquiry.activityLogs || []),
      ],
    });
    setShowEditSpecsModal(false);
    showToast('Scope & site specifications updated.', 'success');
  };

  const handleSaveEditEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: LandscapingProject = {
      ...currentEnquiry,
      title: editTitle.trim() || currentEnquiry.title,
      enquiryStageBadge: editStageBadge,
      enquirySubtitle: editNotes.trim() || currentEnquiry.enquirySubtitle,
      step1Enquiry: {
        ...client,
        clientName: editClientName.trim() || client.clientName,
        phone: editPhone.trim() || client.phone,
        email: editEmail.trim() || client.email,
        city: editCity.trim() || client.city,
        siteAddress: editAddress.trim() || client.siteAddress,
        locationType: editLocationType,
        estimatedBudget: Number(editBudget) || client.estimatedBudget,
        turfRequirement: client.turfRequirement ? {
          ...client.turfRequirement,
          lawnAreaSqFt: Number(editLawnArea) || client.turfRequirement.lawnAreaSqFt,
          varietyName: editTurfVariety || client.turfRequirement.varietyName,
        } : undefined,
      },
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'status_changed',
          title: 'Enquiry Profile Updated',
          description: `Updated profile details for ${editClientName}. Stage: ${editStageBadge}`,
          performedBy: 'Account Lead',
        },
        ...(currentEnquiry.activityLogs || []),
      ],
    };
    updateEnquiry(updated);
    setShowEditEnquiryModal(false);
  };

  const handleDeleteEnquiry = () => {
    const remaining = allEnquiries.filter((e) => e.id !== currentEnquiry.id);
    deleteProject(currentEnquiry.id);
    setShowDeleteConfirmModal(false);
    if (remaining.length > 0) {
      setActiveEnquiryId(remaining[0].id);
    } else {
      setCurrentView('enquiries');
    }
  };

  const handleQuickStageChange = (newStage: any) => {
    const updated: LandscapingProject = {
      ...currentEnquiry,
      enquiryStageBadge: newStage,
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'status_changed',
          title: `Stage Changed to ${newStage}`,
          description: `Stage moved from ${currentEnquiry.enquiryStageBadge} to ${newStage}`,
          performedBy: 'Account Lead',
        },
        ...(currentEnquiry.activityLogs || []),
      ],
    };
    updateEnquiry(updated);
  };

  const handleSaveSiteLocationAttachment = (
    attachment: SiteLocationAttachment,
    options?: { alsoSaveToDocuments?: boolean }
  ) => {
    const existingDocs = currentEnquiry.documents || [];
    let nextDocs = existingDocs;
    if (options?.alsoSaveToDocuments) {
      const mapDocIndex = existingDocs.findIndex((d) =>
        d.tags?.includes('google-maps-pin')
      );
      const mapDocEntry: ProjectDocument = {
        id: mapDocIndex >= 0 ? existingDocs[mapDocIndex].id : `doc-map-${Date.now()}`,
        title: `Google Map Pin — ${currentEnquiry.title}`,
        category: 'Site Plan',
        type: 'link',
        url: attachment.mapsUrl,
        uploadedAt: new Date().toISOString().split('T')[0],
        uploadedBy: attachment.attachedBy || 'Account Lead',
        locationTag: `${attachment.lat.toFixed(6)}, ${attachment.lng.toFixed(6)}`,
        notes: [attachment.formattedAddress, attachment.pinNotes].filter(Boolean).join(' · '),
        tags: ['google-maps-pin', 'site-location'],
      };
      nextDocs =
        mapDocIndex >= 0
          ? existingDocs.map((d, idx) => (idx === mapDocIndex ? mapDocEntry : d))
          : [mapDocEntry, ...existingDocs];
    }

    updateEnquiry({
      ...currentEnquiry,
      siteLocationAttachment: attachment,
      documents: nextDocs,
      activityLogs: [
        {
          id: `act-map-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'follow_up',
          title: 'Google Map Location Attached',
          description: `${attachment.formattedAddress} (${attachment.lat.toFixed(5)}, ${attachment.lng.toFixed(5)})`,
          performedBy: attachment.attachedBy || 'Account Lead',
        },
        ...(currentEnquiry.activityLogs || []),
      ],
    });
    showToast('Google Maps site location attached.', 'success');
  };

  const handleRemoveSiteLocationAttachment = () => {
    const nextDocs = (currentEnquiry.documents || []).filter(
      (d) => !d.tags?.includes('google-maps-pin')
    );
    updateEnquiry({
      ...currentEnquiry,
      siteLocationAttachment: undefined,
      documents: nextDocs,
    });
    showToast('Google Maps attachment removed.', 'info');
  };

  const handleRecordSiteLocationShare = (
    attachment: SiteLocationAttachment,
    shareRecord: SiteLocationShareRecord
  ) => {
    updateEnquiry({
      ...currentEnquiry,
      siteLocationAttachment: attachment,
      activityLogs: [
        {
          id: `act-map-share-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'follow_up',
          title: `Site Map Shared with ${shareRecord.recipientName}`,
          description: `Sent via ${shareRecord.channel} to ${shareRecord.recipientRole}${shareRecord.phone ? ` (${shareRecord.phone})` : ''}`,
          performedBy: 'Account Lead',
        },
        ...(currentEnquiry.activityLogs || []),
      ],
    });
    showToast(`Site location shared with ${shareRecord.recipientName}.`, 'success');
  };

  const handleSaveEditedVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVisit) return;
    const isVisitWaived = editingVisit.visitChargeType === 'Free / Waived';
    const totalCharge = isVisitWaived
      ? 0
      : Number(editingVisit.chargeableDistanceKm || 0) * Number(editingVisit.ratePerKm || 0) +
        Number(editingVisit.otherVisitCharges || 0);
    const balance = Math.max(0, totalCharge - Number(editingVisit.amountCollected || 0));
    const updatedVisit: SiteVisitRecord = {
      ...editingVisit,
      totalCharge,
      balance,
    };
    updateEnquiry({
      ...currentEnquiry,
      siteVisits: siteVisitsList.map((v) => (v.id === editingVisit.id ? updatedVisit : v)),
    });
    setEditingVisit(null);
    showToast('Site visit log updated.', 'success');
  };

  const confirmDeleteSiteVisit = () => {
    if (!deleteConfirmVisit) return;
    updateEnquiry({
      ...currentEnquiry,
      siteVisits: siteVisitsList.filter((v) => v.id !== deleteConfirmVisit.id),
    });
    setDeleteConfirmVisit(null);
    showToast('Site visit record removed.', 'info');
  };

  const handleSaveEditedPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPhoto || !currentEnquiry.step2SiteVisit) return;
    updateEnquiry({
      ...currentEnquiry,
      step2SiteVisit: {
        ...currentEnquiry.step2SiteVisit,
        photos: (currentEnquiry.step2SiteVisit.photos || []).map((p) =>
          p.id === editingPhoto.id ? editingPhoto : p
        ),
      },
    });
    setEditingPhoto(null);
    showToast('Site photo details updated.', 'success');
  };

  const confirmDeletePhoto = () => {
    if (!deleteConfirmPhoto || !currentEnquiry.step2SiteVisit) return;
    updateEnquiry({
      ...currentEnquiry,
      step2SiteVisit: {
        ...currentEnquiry.step2SiteVisit,
        photos: (currentEnquiry.step2SiteVisit.photos || []).filter((p) => p.id !== deleteConfirmPhoto.id),
      },
    });
    setDeleteConfirmPhoto(null);
    showToast('Site photo removed.', 'info');
  };

  const handleSaveEditedProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    updateEnquiry({
      ...currentEnquiry,
      productSelections: (currentEnquiry.productSelections || []).map((p) =>
        p.id === editingProduct.id ? editingProduct : p
      ),
    });
    setEditingProduct(null);
    showToast('Material item updated.', 'success');
  };

  const confirmDeleteProduct = () => {
    if (!deleteConfirmProduct) return;
    updateEnquiry({
      ...currentEnquiry,
      productSelections: (currentEnquiry.productSelections || []).filter((p) => p.id !== deleteConfirmProduct.id),
    });
    setDeleteConfirmProduct(null);
    showToast('Product item removed.', 'info');
  };

  const handleSaveEditedFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFollowUp) return;
    updateEnquiry({
      ...currentEnquiry,
      followUpLogs: (currentEnquiry.followUpLogs || []).map((f) =>
        f.id === editingFollowUp.id ? editingFollowUp : f
      ),
    });
    setEditingFollowUp(null);
    showToast('Follow-up log updated.', 'success');
  };

  const confirmDeleteFollowUp = () => {
    if (!deleteConfirmFollowUp) return;
    updateEnquiry({
      ...currentEnquiry,
      followUpLogs: (currentEnquiry.followUpLogs || []).filter((f) => f.id !== deleteConfirmFollowUp.id),
    });
    setDeleteConfirmFollowUp(null);
    showToast('Follow-up record removed.', 'info');
  };

  const handleSaveEditedRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRevision) return;
    const nextRevs = revisions.map((r) => (r.id === editingRevision.id ? editingRevision : r));
    const isNowApproved = editingRevision.status === 'Approved';
    updateEnquiry({
      ...currentEnquiry,
      quotationRevisions: nextRevs,
      lockedApprovedQuotation: isNowApproved
        ? editingRevision
        : currentEnquiry.lockedApprovedQuotation?.id === editingRevision.id
        ? editingRevision
        : currentEnquiry.lockedApprovedQuotation,
      originalContractValue: isNowApproved
        ? editingRevision.grandTotal
        : currentEnquiry.originalApprovedQuotationRevisionId === editingRevision.id
        ? editingRevision.grandTotal
        : currentEnquiry.originalContractValue,
    });
    setEditingRevision(null);
    showToast('Quotation revision updated.', 'success');
  };

  const confirmDeleteRevision = () => {
    if (!deleteConfirmRevision) return;
    const remainingRevs = revisions.filter((r) => r.id !== deleteConfirmRevision.id);
    updateEnquiry({
      ...currentEnquiry,
      quotationRevisions: remainingRevs,
    });
    if (selectedRevisionId === deleteConfirmRevision.id) {
      setSelectedRevisionId(remainingRevs[0]?.id || '');
    }
    setDeleteConfirmRevision(null);
    showToast('Quotation revision removed.', 'info');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      const newPhoto: SitePhoto = {
        id: `photo-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ''),
        caption: `Site assessment photo captured on ${new Date().toISOString().split('T')[0]}`,
        category: 'Site Boundary',
        dateTaken: new Date().toISOString().split('T')[0],
        aspectColor: 'bg-emerald-800',
        dataUrl,
      };
      const currentPhotos = currentEnquiry.step2SiteVisit?.photos || [];
      updateEnquiry({
        ...currentEnquiry,
        step2SiteVisit: {
          ...(currentEnquiry.step2SiteVisit || {
            visitDate: new Date().toISOString().split('T')[0],
            assessedBy: visitStaff || 'Site Surveyor',
            distanceFromHubKm: distanceKm || 0,
            ratePerKm: ratePerKm || 20,
            isFreeVisit: isWaived,
            distanceChargeTotal: calculatedTotalVisitCharge,
            measurements: {
              totalPlotAreaSqFt: client.turfRequirement?.lawnAreaSqFt || 0,
              lawnAreaSqFt: client.turfRequirement?.lawnAreaSqFt || 0,
              hardscapeAreaSqFt: 0,
              plantingBedAreaSqFt: 0,
              slopeGrading: 'Flat',
              soilType: 'Red Loam Soil',
              sunlightExposure: 'Full Direct Sun (6+ hrs)',
              waterSource: 'Deep Borewell',
              waterTdsPpm: 0,
              siteAccessibility: 'Direct Truck Access',
            },
            photos: [],
            requiredMachinery: [],
          }),
          photos: [...currentPhotos, newPhoto],
        },
      });
      showToast('Site survey photo uploaded successfully.', 'success');
    } catch {
      showToast('Could not process photo.', 'error');
    } finally {
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const mapProductCategoryToBoqCategory = (
    cat: ProductSelectionItem['category']
  ): QuotationLineItem['category'] => {
    if (cat === 'Plants') return 'plants';
    if (cat === 'Pots & Planters') return 'pots';
    return 'materials';
  };

  const recalculateRevisionFromItems = (
    rev: QuotationRevision,
    nextItems: QuotationLineItem[],
    nextTaxPercent = rev.taxPercent,
    nextDiscountAmount = rev.discountAmount
  ): QuotationRevision => {
    const normalizedItems = nextItems.map((it) => {
      const qty = Math.max(0, Number(it.quantity) || 0);
      const unitPrice = Math.max(0, Number(it.unitPrice) || 0);
      return {
        ...it,
        quantity: qty,
        unitPrice,
        total: qty * unitPrice,
      };
    });
    const summary = calculateQuotationSummary(normalizedItems, nextTaxPercent, nextDiscountAmount);
    return {
      ...rev,
      items: normalizedItems,
      taxPercent: nextTaxPercent,
      discountAmount: nextDiscountAmount,
      plantsAmount: summary.plantsTotal,
      potsAmount: summary.potsTotal,
      soilFertilizersAmount: summary.materialsTotal,
      labourInstallationAmount: summary.labourTotal,
      transportOtherAmount: summary.transportTotal,
      subtotal: summary.subtotal,
      taxAmount: summary.taxAmount,
      grandTotal: summary.totalQuotation,
    };
  };

  const persistRevisionBoqUpdate = (
    targetRev: QuotationRevision,
    nextItems: QuotationLineItem[],
    opts?: {
      taxPercent?: number;
      discountAmount?: number;
      activityTitle?: string;
      activityDesc?: string;
    }
  ) => {
    const updatedRev = recalculateRevisionFromItems(
      targetRev,
      nextItems,
      opts?.taxPercent ?? targetRev.taxPercent ?? 0,
      opts?.discountAmount ?? targetRev.discountAmount ?? 0
    );
    const existsInRevisions = revisions.some((r) => r.id === targetRev.id);
    const nextRevisions = existsInRevisions
      ? revisions.map((r) => (r.id === targetRev.id ? updatedRev : r))
      : [...revisions, updatedRev];

    const shouldSyncStep3 =
      updatedRev.status === 'Approved' ||
      !revisions.some((r) => r.status === 'Approved') ||
      targetRev.id === activeRev?.id;

    const nextLockedApproved =
      updatedRev.status === 'Approved' ? updatedRev : currentEnquiry.lockedApprovedQuotation;

    const nextActivityLogs = opts?.activityTitle
      ? [
          {
            id: `act-${Date.now()}`,
            timestamp: new Date().toISOString(),
            type: 'quote_revised' as const,
            title: opts.activityTitle,
            description:
              opts.activityDesc ||
              `Updated ${updatedRev.revisionCode} (${updatedRev.items.length} items · ${formatCurrency(updatedRev.grandTotal, currency)})`,
            performedBy: 'Estimator / Account Lead',
            amount: updatedRev.grandTotal,
          },
          ...(currentEnquiry.activityLogs || []),
        ]
      : currentEnquiry.activityLogs;

    updateEnquiry({
      ...currentEnquiry,
      quotationRevisions: nextRevisions,
      lockedApprovedQuotation: nextLockedApproved,
      originalContractValue:
        updatedRev.status === 'Approved' || currentEnquiry.originalContractValue !== undefined
          ? updatedRev.status === 'Approved'
            ? updatedRev.grandTotal
            : currentEnquiry.originalContractValue
          : undefined,
      step3Quotation: shouldSyncStep3
        ? {
            ...currentEnquiry.step3Quotation,
            quotationNumber: updatedRev.revisionCode,
            items: updatedRev.items,
            taxPercent: updatedRev.taxPercent,
            discountAmount: updatedRev.discountAmount,
          }
        : currentEnquiry.step3Quotation,
      activityLogs: nextActivityLogs,
    });

    if (!existsInRevisions) {
      setSelectedRevisionId(updatedRev.id);
    }
  };

  const handleCreateNewRevision = () => {
    const nextVer = revisions.length + 1;
    const baseCode =
      revisions[0]?.revisionCode?.split(' / ')[0] ||
      currentEnquiry.step3Quotation?.quotationNumber?.split(' / ')[0] ||
      `QT-${enquiryCode.replace(/[^A-Z0-9-]/gi, '')}`;
    const newRevCode = `${baseCode} / V${nextVer}`;

    const seedItems: QuotationLineItem[] =
      activeRev?.items?.length
        ? activeRev.items.map((it, idx) => ({ ...it, id: `qi-${Date.now()}-${idx}` }))
        : currentEnquiry.step3Quotation?.items?.length
        ? currentEnquiry.step3Quotation.items.map((it, idx) => ({
            ...it,
            id: `qi-${Date.now()}-${idx}`,
          }))
        : (currentEnquiry.productSelections || []).map((p, idx) => ({
            id: `qi-${Date.now()}-${idx}`,
            category: mapProductCategoryToBoqCategory(p.category),
            name: p.name,
            spec: p.spec || p.notes || '',
            quantity: Number(p.quantity) || 1,
            unit: p.unit || 'Nos',
            unitPrice: Number(p.estimatedRate) || 0,
            total: (Number(p.quantity) || 1) * (Number(p.estimatedRate) || 0),
          }));

    const baseDraft: QuotationRevision = {
      id: `rev-${Date.now()}`,
      revisionCode: newRevCode,
      versionNumber: nextVer,
      createdDate: new Date().toISOString().split('T')[0],
      status: 'Draft',
      isLocked: false,
      items: seedItems,
      taxPercent: activeRev?.taxPercent ?? currentEnquiry.step3Quotation?.taxPercent ?? 18,
      discountAmount: activeRev?.discountAmount ?? currentEnquiry.step3Quotation?.discountAmount ?? 0,
      plantsAmount: 0,
      potsAmount: 0,
      soilFertilizersAmount: 0,
      labourInstallationAmount: 0,
      transportOtherAmount: 0,
      subtotal: 0,
      taxAmount: 0,
      grandTotal: 0,
      changeDescription:
        revisions.length === 0
          ? 'Initial itemized landscape quotation.'
          : `New quotation revision V${nextVer} created for product & rate updates.`,
    };

    const newRev = recalculateRevisionFromItems(baseDraft, seedItems);
    const newActivity: ActivityHistoryItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'quote_drafted',
      title: `Quotation Revision ${newRevCode} Created`,
      description: `Created ${newRevCode} with ${newRev.items.length} item(s) totaling ${formatCurrency(newRev.grandTotal, currency)}.`,
      performedBy: 'Estimator / Account Lead',
      amount: newRev.grandTotal,
    };

    updateEnquiry({
      ...currentEnquiry,
      quotationRevisions: [...revisions, newRev],
      activityLogs: [newActivity, ...(currentEnquiry.activityLogs || [])],
    });
    setSelectedRevisionId(newRev.id);
    showToast(`Created revision ${newRevCode}.`, 'success');
  };

  const handleOpenBoqAddAfter = (afterIdx: number, template?: QuotationLineItem) => {
    setEditBoqDraft(null);
    setBoqInsertAfterIdx(afterIdx);
    setBoqItemName('');
    setBoqItemSpec('');
    setBoqItemSize('');
    setBoqItemColor('');
    setBoqItemVariety('');
    setBoqItemCategory(template?.category || 'plants');
    setBoqItemQty(1);
    setBoqItemUnit(template?.unit || 'Nos');
    setBoqItemRate(template?.unitPrice ?? 0);
    setTimeout(() => {
      boqItemInputRef.current?.focus();
    }, 30);
  };

  const handleSaveBoqInlineItem = (targetRev: QuotationRevision, keepAddingNext: boolean) => {
    if (!boqItemName.trim()) {
      showToast('Enter a product or service name first.', 'error');
      boqItemInputRef.current?.focus();
      return;
    }

    const qty = Math.max(0, Number(boqItemQty) || 1);
    const unitPrice = Math.max(0, Number(boqItemRate) || 0);
    const newItem: QuotationLineItem = {
      id: `qi-${Date.now()}`,
      category: boqItemCategory,
      name: boqItemName.trim(),
      spec: boqItemSpec.trim(),
      size: boqItemSize.trim() || undefined,
      color: boqItemColor.trim() || undefined,
      variety: boqItemVariety.trim() || undefined,
      quantity: qty,
      unit: boqItemUnit.trim() || 'Nos',
      unitPrice,
      total: qty * unitPrice,
    };

    const existing = targetRev.items || [];
    const insertAt =
      boqInsertAfterIdx === null || boqInsertAfterIdx < -1
        ? existing.length
        : Math.min(existing.length, boqInsertAfterIdx + 1);
    const nextItems = [...existing];
    nextItems.splice(insertAt, 0, newItem);

    persistRevisionBoqUpdate(targetRev, nextItems, {
      activityTitle: `Product Added to ${targetRev.revisionCode}`,
      activityDesc: `Added "${newItem.name}" (${newItem.quantity} ${newItem.unit} @ ${formatCurrency(newItem.unitPrice, currency)}) to ${targetRev.revisionCode}.`,
    });
    showToast(`Added "${newItem.name}" to ${targetRev.revisionCode}.`, 'success');

    if (keepAddingNext) {
      setBoqInsertAfterIdx(insertAt);
      setBoqItemName('');
      setBoqItemSpec('');
      setBoqItemSize('');
      setBoqItemColor('');
      setBoqItemVariety('');
      setBoqItemQty(1);
      setTimeout(() => {
        boqItemInputRef.current?.focus();
      }, 30);
    } else {
      setBoqInsertAfterIdx(null);
      setBoqItemName('');
      setBoqItemSpec('');
      setBoqItemSize('');
      setBoqItemColor('');
      setBoqItemVariety('');
    }
  };

  const handleSaveEditBoqRow = (targetRev: QuotationRevision) => {
    if (!editBoqDraft) return;
    if (!editBoqDraft.name.trim()) {
      showToast('Item name cannot be empty.', 'error');
      return;
    }
    const qty = Math.max(0, Number(editBoqDraft.quantity) || 0);
    const rate = Math.max(0, Number(editBoqDraft.unitPrice) || 0);
    const updatedItem: QuotationLineItem = {
      ...editBoqDraft,
      name: editBoqDraft.name.trim(),
      spec: editBoqDraft.spec.trim(),
      size: editBoqDraft.size?.trim() || undefined,
      color: editBoqDraft.color?.trim() || undefined,
      variety: editBoqDraft.variety?.trim() || undefined,
      unit: editBoqDraft.unit.trim() || 'Nos',
      quantity: qty,
      unitPrice: rate,
      total: qty * rate,
    };
    const nextItems = (targetRev.items || []).map((it) =>
      it.id === updatedItem.id ? updatedItem : it
    );
    persistRevisionBoqUpdate(targetRev, nextItems);
    setEditBoqDraft(null);
    showToast(`Updated "${updatedItem.name}" in ${targetRev.revisionCode}.`, 'success');
  };

  const handleDeleteBoqRow = (targetRev: QuotationRevision, itemToDelete: QuotationLineItem) => {
    const nextItems = (targetRev.items || []).filter((it) => it.id !== itemToDelete.id);
    persistRevisionBoqUpdate(targetRev, nextItems);
    if (editBoqDraft?.id === itemToDelete.id) {
      setEditBoqDraft(null);
    }
    showToast(`Removed "${itemToDelete.name}" from ${targetRev.revisionCode}.`, 'info');
  };

  const handleSyncProductsToRevision = (targetRev: QuotationRevision) => {
    const selections = currentEnquiry.productSelections || [];
    if (selections.length === 0) {
      showToast('No items found in Plants & Turf yet. Add products directly using + Add Product.', 'info');
      return;
    }
    const existingNames = new Set(
      (targetRev.items || []).map((it) => it.name.trim().toLowerCase())
    );
    const newBoqItems: QuotationLineItem[] = [];
    selections.forEach((p, idx) => {
      if (!existingNames.has(p.name.trim().toLowerCase())) {
        const qty = Number(p.quantity) || 1;
        const rate = Number(p.estimatedRate) || 0;
        newBoqItems.push({
          id: `qi-${Date.now()}-${idx}`,
          category: mapProductCategoryToBoqCategory(p.category),
          name: p.name,
          spec: p.spec || p.notes || `${p.category} (${p.customerPreference})`,
          quantity: qty,
          unit: p.unit || 'Nos',
          unitPrice: rate,
          total: qty * rate,
        });
      }
    });

    if (newBoqItems.length === 0) {
      showToast('All selected products from Plants & Turf are already in this revision.', 'info');
      return;
    }

    const nextItems = [...(targetRev.items || []), ...newBoqItems];
    persistRevisionBoqUpdate(targetRev, nextItems, {
      activityTitle: `Synced ${newBoqItems.length} Product(s) to ${targetRev.revisionCode}`,
      activityDesc: `Imported ${newBoqItems.map((i) => i.name).join(', ')} from Plants & Turf into ${targetRev.revisionCode}.`,
    });
    showToast(`Added ${newBoqItems.length} product(s) from Plants & Turf.`, 'success');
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

    updateEnquiry({
      ...currentEnquiry,
      quotationRevisions: updatedRevisions,
      activityLogs: [newActivity, ...(currentEnquiry.activityLogs || [])],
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

    updateEnquiry({
      ...currentEnquiry,
      quotationRevisions: updatedRevisions,
      enquiryStageBadge: 'Confirmed',
      enquirySubtitle: 'Approved • Ready for project conversion',
      step1Enquiry: {
        ...client,
        enquiryStatus: 'Client Confirmed',
      },
      activityLogs: [newActivity, ...(currentEnquiry.activityLogs || [])],
    });
  };

  const handleAddFollowUp = () => {
    if (!newFollowUpNote.trim()) return;

    const newRecord: FollowUpRecord = {
      id: `fu-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: newFollowUpType,
      staffMember: newFollowUpStaff.trim() || 'Account Lead',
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
      performedBy: newFollowUpStaff.trim() || 'Account Lead',
    };

    updateEnquiry({
      ...currentEnquiry,
      followUpLogs: [newRecord, ...(currentEnquiry.followUpLogs || [])],
      activityLogs: [newActivity, ...(currentEnquiry.activityLogs || [])],
    });

    if (newFollowUpType === 'Phone Call') {
      addCallLog(
        {
          callDate: newRecord.date,
          callTime: new Date().toTimeString().slice(0, 5),
          direction: 'Outgoing',
          contactType: currentEnquiry.isConvertedToProject ? 'Client' : 'Enquiry Lead',
          contactName: currentEnquiry.step1Enquiry?.clientName || currentEnquiry.title,
          phone: currentEnquiry.step1Enquiry?.phone || 'N/A',
          durationMinutes: 5,
          outcome: newNextActionDate ? 'Follow-up Needed' : 'Connected',
          summary: newFollowUpNote.trim(),
          linkedRecordId: currentEnquiry.id,
          linkedRecordCode: currentEnquiry.code,
          linkedRecordTitle: currentEnquiry.title,
          staffMember: newFollowUpStaff.trim() || 'Account Lead',
          nextFollowUpDate: newNextActionDate || undefined,
          followUpCompleted: !newNextActionDate,
        },
        { syncToLinkedFollowUp: false }
      );
    }

    setNewFollowUpNote('');
    setNewNextActionDate('');
    setNewNextActionSummary('');
  };

  const handleAddProduct = (keepOpen = false) => {
    if (!newProdName.trim()) {
      showToast('Please enter a material or plant name.', 'error');
      return;
    }

    const newItem: ProductSelectionItem = {
      id: `prod-${Date.now()}`,
      name: newProdName.trim(),
      category: newProdCategory,
      quantity: Number(newProdQty) || 1,
      unit: newProdUnit.trim() || 'Nos',
      estimatedRate: Number(newProdRate) || 0,
      customerPreference: newProdPref,
    };

    const lineTotal = newItem.quantity * newItem.estimatedRate;

    const newActivity: ActivityHistoryItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'status_changed',
      title: `Product Added: ${newItem.name}`,
      description: `Added ${newItem.quantity} ${newItem.unit} @ ${formatCurrency(newItem.estimatedRate, currency)}`,
      performedBy: 'Landscape Designer',
      amount: lineTotal,
    };

    updateEnquiry({
      ...currentEnquiry,
      productSelections: [...(currentEnquiry.productSelections || []), newItem],
      activityLogs: [newActivity, ...(currentEnquiry.activityLogs || [])],
    });

    setNewProdName('');
    showToast(`Added "${newItem.name}" to materials.`, 'success');
    if (!keepOpen) {
      setShowAddProductForm(false);
    }
  };

  const handleOpenInlineAddAfter = (afterIdx: number, template?: ProductSelectionItem) => {
    setInlineProductInsertAfterIdx(afterIdx);
    setInlineProdName('');
    setInlineProdCategory(template?.category || 'Plants');
    setInlineProdQty(1);
    setInlineProdUnit(template?.unit || 'Nos');
    setInlineProdRate(template?.estimatedRate ?? 0);
    setInlineProdPref(template?.customerPreference || 'Preferred');
    setTimeout(() => {
      inlineProdInputRef.current?.focus();
    }, 30);
  };

  const handleSaveInlineProduct = (keepAddingNext: boolean) => {
    if (!inlineProdName.trim()) {
      showToast('Enter a material or plant name first.', 'error');
      inlineProdInputRef.current?.focus();
      return;
    }

    const newItem: ProductSelectionItem = {
      id: `prod-${Date.now()}`,
      name: inlineProdName.trim(),
      category: inlineProdCategory,
      quantity: Number(inlineProdQty) || 1,
      unit: inlineProdUnit.trim() || 'Nos',
      estimatedRate: Number(inlineProdRate) || 0,
      customerPreference: inlineProdPref,
    };

    const existing = currentEnquiry.productSelections || [];
    const insertAt =
      inlineProductInsertAfterIdx === null
        ? existing.length
        : Math.min(existing.length, Math.max(0, inlineProductInsertAfterIdx + 1));

    const nextList = [...existing];
    nextList.splice(insertAt, 0, newItem);

    const lineTotal = newItem.quantity * newItem.estimatedRate;
    const newActivity: ActivityHistoryItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'status_changed',
      title: `Product Added: ${newItem.name}`,
      description: `Added ${newItem.quantity} ${newItem.unit} @ ${formatCurrency(newItem.estimatedRate, currency)}`,
      performedBy: 'Landscape Designer',
      amount: lineTotal,
    };

    updateEnquiry({
      ...currentEnquiry,
      productSelections: nextList,
      activityLogs: [newActivity, ...(currentEnquiry.activityLogs || [])],
    });

    showToast(`Added "${newItem.name}" to materials.`, 'success');

    if (keepAddingNext) {
      setInlineProductInsertAfterIdx(insertAt);
      setInlineProdName('');
      setInlineProdQty(1);
      setTimeout(() => {
        inlineProdInputRef.current?.focus();
      }, 30);
    } else {
      setInlineProductInsertAfterIdx(null);
      setInlineProdName('');
    }
  };

  const handleDownloadQuotationPdf = () => {
    PdfQuotationService.downloadQuotationPdf(currentEnquiry);
  };

  // Ordered 8-step sequential Enquiry Pipeline matching ProjectDetailView
  const orderedSteps: Array<{
    stepNumber: number;
    stepCode: string;
    id: EnquiryDetailSection;
    label: string;
    phase: 'Intake' | 'Survey' | 'Commercial' | 'Conversion';
    stageKey?: 'enquiry' | 'site_visit' | 'quotation';
    icon: React.ElementType;
    iconBg: string;
    iconColor: string;
  }> = [
    { stepNumber: 1, stepCode: '01', id: 'customer', label: 'Customer Profile', phase: 'Intake', stageKey: 'enquiry', icon: User, iconBg: 'bg-[#E2F2E8]', iconColor: 'text-[#185437]' },
    { stepNumber: 2, stepCode: '02', id: 'site_visits', label: 'Visits & Photos', phase: 'Survey', stageKey: 'site_visit', icon: Car, iconBg: 'bg-[#FCF3E1]', iconColor: 'text-[#6B4E1B]' },
    { stepNumber: 3, stepCode: '03', id: 'requirements', label: 'Scope & Specs', phase: 'Intake', icon: Compass, iconBg: 'bg-[#E9F2FC]', iconColor: 'text-[#1B4D7E]' },
    { stepNumber: 4, stepCode: '04', id: 'product_selection', label: 'Plants & Turf', phase: 'Survey', icon: Layers, iconBg: 'bg-[#FCECE2]', iconColor: 'text-[#7A3B1E]' },
    { stepNumber: 5, stepCode: '05', id: 'quotations', label: 'Quotations', phase: 'Commercial', stageKey: 'quotation', icon: Receipt, iconBg: 'bg-[#E9F2FC]', iconColor: 'text-[#1B4D7E]' },
    { stepNumber: 6, stepCode: '06', id: 'follow_ups', label: 'Follow-ups', phase: 'Commercial', icon: Clock, iconBg: 'bg-[#FCF3E1]', iconColor: 'text-[#6B4E1B]' },
    { stepNumber: 7, stepCode: '07', id: 'convert', label: isAlreadyConverted ? 'View Project' : 'Project Conversion', phase: 'Conversion', icon: Sparkles, iconBg: 'bg-[#E2F2E8]', iconColor: 'text-[#143D2B]' },
  ];

  // Resolve completed vs pending enquiry steps (persisted explicitly or derived from enquiry records)
  const completedStepIds = useMemo<EnquiryDetailSection[]>(() => {
    if (Array.isArray(currentEnquiry.completedDetailSteps)) {
      const normalized = new Set<EnquiryDetailSection>();
      currentEnquiry.completedDetailSteps.forEach((step) => {
        if (step === 'site_photos') {
          normalized.add('site_visits');
        } else if (step !== 'activity_history') {
          normalized.add(step as EnquiryDetailSection);
        }
      });
      return Array.from(normalized);
    }
    const derived = new Set<EnquiryDetailSection>();
    const stages = currentEnquiry.completedStages || [];
    if (stages.includes('enquiry') || Boolean(client.clientName && client.phone)) derived.add('customer');
    if (Boolean(client.turfRequirement || (client.projectRequirements && client.projectRequirements.length > 0))) derived.add('requirements');
    if (
      stages.includes('site_visit') ||
      siteVisitsList.length > 0 ||
      (currentEnquiry.step2SiteVisit?.photos?.length || 0) > 0
    ) {
      derived.add('site_visits');
    }
    if ((currentEnquiry.productSelections?.length || 0) > 0) derived.add('product_selection');
    if (stages.includes('quotation') || finalQuote.isApproved || revisions.length > 0) derived.add('quotations');
    if ((currentEnquiry.followUpLogs?.length || 0) > 0) derived.add('follow_ups');
    if (isAlreadyConverted) derived.add('convert');
    return Array.from(derived);
  }, [currentEnquiry, client, siteVisitsList.length, finalQuote.isApproved, revisions.length, isAlreadyConverted]);

  const completedStepsList = orderedSteps.filter((s) => completedStepIds.includes(s.id));
  const pendingStepsList = orderedSteps.filter((s) => !completedStepIds.includes(s.id));
  const completedCount = completedStepsList.length;
  const pendingCount = pendingStepsList.length;
  const stepCompletionPercent = Math.round((completedCount / orderedSteps.length) * 100);

  const visibleSteps =
    stepFilter === 'completed'
      ? completedStepsList
      : stepFilter === 'pending'
      ? pendingStepsList
      : orderedSteps;

  const normalizedActiveSection: EnquiryDetailSection =
    activeSection === 'site_photos'
      ? 'site_visits'
      : activeSection === 'activity_history'
      ? 'follow_ups'
      : activeSection;
  const currentStepIndex = Math.max(
    0,
    orderedSteps.findIndex((s) => s.id === normalizedActiveSection)
  );
  const currentStepMeta = orderedSteps[currentStepIndex] || orderedSteps[0];
  const prevStepMeta = currentStepIndex > 0 ? orderedSteps[currentStepIndex - 1] : null;
  const nextStepMeta = currentStepIndex < orderedSteps.length - 1 ? orderedSteps[currentStepIndex + 1] : null;
  const isCurrentStepCompleted = completedStepIds.includes(currentStepMeta.id);
  const currentStepSavedAt = currentEnquiry.stepSavedAt?.[currentStepMeta.id];

  useEffect(() => {
    setStepNoteInput(currentEnquiry.stepCheckNotes?.[normalizedActiveSection] || '');
    const activeBtn = stepButtonRefs.current[normalizedActiveSection];
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [normalizedActiveSection, currentEnquiry.id]);

  const handleSelectSection = (sectionId: EnquiryDetailSection) => {
    if (sectionId === 'site_photos') {
      setActiveSection('site_visits');
      setStep3SubTab('photos');
    } else if (sectionId === 'activity_history') {
      setActiveSection('follow_ups');
    } else {
      setActiveSection(sectionId);
      if (sectionId === 'site_visits') {
        setStep3SubTab('all');
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveStep = (
    stepId: EnquiryDetailSection,
    options: { markComplete?: boolean; markPending?: boolean; goNext?: boolean; note?: string } = {}
  ) => {
    const resolvedStepId: EnquiryDetailSection = stepId === 'site_photos' ? 'site_visits' : stepId;
    const stepMeta = orderedSteps.find((s) => s.id === resolvedStepId) || currentStepMeta;
    const nextCompletedSet = new Set<EnquiryDetailSection>(completedStepIds);

    if (options.markComplete) {
      nextCompletedSet.add(resolvedStepId);
    } else if (options.markPending) {
      nextCompletedSet.delete(resolvedStepId);
    }

    const nextStagesSet = new Set(currentEnquiry.completedStages || []);
    if (stepMeta.stageKey) {
      if (options.markComplete) {
        nextStagesSet.add(stepMeta.stageKey);
      } else if (options.markPending) {
        nextStagesSet.delete(stepMeta.stageKey);
      }
    }

    const nowLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    const trimmedNote = (options.note !== undefined ? options.note : stepNoteInput).trim();
    const nextNotes = { ...(currentEnquiry.stepCheckNotes || {}) };
    if (trimmedNote) {
      nextNotes[resolvedStepId] = trimmedNote;
    } else {
      delete nextNotes[resolvedStepId];
    }

    const idx = orderedSteps.findIndex((s) => s.id === resolvedStepId);
    const nextStep = idx >= 0 && idx < orderedSteps.length - 1 ? orderedSteps[idx + 1] : null;

    const cleanPreConvAdvance = Math.max(0, Number(preConvAdvanceAmount) || 0);
    const updatedStep4Planning =
      resolvedStepId === 'convert'
        ? {
            ...currentEnquiry.step4Planning,
            advanceReceivedAmount: cleanPreConvAdvance,
            advancePaymentDate: cleanPreConvAdvance > 0 ? preConvPaymentDate || new Date().toISOString().split('T')[0] : '',
            paymentMode: preConvPaymentMode,
            transactionReference: preConvReference.trim(),
            isAdvanceReceived: cleanPreConvAdvance > 0,
          }
        : currentEnquiry.step4Planning;

    updateEnquiry({
      ...currentEnquiry,
      step4Planning: updatedStep4Planning,
      completedDetailSteps: Array.from(nextCompletedSet),
      stepSavedAt: {
        ...(currentEnquiry.stepSavedAt || {}),
        [resolvedStepId]: nowLabel,
      },
      stepCheckNotes: nextNotes,
      completedStages: Array.from(nextStagesSet),
      currentStage:
        options.goNext && nextStep?.stageKey
          ? nextStep.stageKey
          : stepMeta.stageKey || currentEnquiry.currentStage,
    });

    if (options.markComplete && options.goNext && nextStep) {
      showToast(`Step ${stepMeta.stepCode} (${stepMeta.label}) saved & completed. Moving to Step ${nextStep.stepCode}.`);
    } else if (options.markComplete) {
      showToast(`Step ${stepMeta.stepCode} (${stepMeta.label}) saved & marked Completed.`);
    } else if (options.markPending) {
      showToast(`Step ${stepMeta.stepCode} (${stepMeta.label}) saved & marked Pending.`);
    } else {
      showToast(`Step ${stepMeta.stepCode} (${stepMeta.label}) progress saved.`);
    }

    if (options.goNext && nextStep) {
      setStepFilter('all');
      handleSelectSection(nextStep.id);
    }
  };

  if (!currentEnquiry || !hasEnquiry) {
    return (
      <div className="w-full max-w-[1440px] mx-auto py-20 px-4 text-center">
        <div className="bg-white rounded-[24px] border border-[#EAE5DC] p-10 max-w-md mx-auto space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF8F4] border border-[#DFD8CC] text-[#1E2522] flex items-center justify-center mx-auto">
            <FolderOpen className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#1E2522]">No Enquiry Selected</h3>
            <p className="text-xs text-[#6B726E] mt-1">
              Select an enquiry from the Enquiries Pipeline or create a new client enquiry.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentView('enquiries')}
            className="px-5 py-2.5 bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold rounded-full transition-all cursor-pointer inline-flex items-center gap-2"
          >
            <span>Go to Enquiries Pipeline</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1440px] mx-auto pb-20 flex flex-col gap-4 sm:gap-5 animate-fade-in relative">
      {/* =========================================================================
          1. STEP-BY-STEP ENQUIRY PIPELINE NAVIGATOR (COMPLETED vs PENDING TRACKER)
         ========================================================================= */}
      <aside className="w-full">
        <div className="bg-white rounded-[24px] border border-[#EAE5DC] p-3.5 sm:px-5 sm:py-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
          {/* Tier 1: Step-by-Step Progress Summary, Filters, Steps List & Enquiry Cycler */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            {/* Left: Current Step + Completed vs Pending Counters */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-full bg-black text-white text-xs font-extrabold tabular-nums whitespace-nowrap shrink-0">
                Step {currentStepMeta.stepCode} of {orderedSteps.length}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#E2F2E8] text-[#143D2B] border border-[#CBE4D4] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#17593A]" />
                <span>{completedCount} Completed</span>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#FCF3E1] text-[#7A5108] border border-[#F0D8A8] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <Clock className="w-3.5 h-3.5 text-[#B45309]" />
                <span>{pendingCount} Pending</span>
              </span>
              <span className="text-xs font-extrabold text-[#1E2522] tabular-nums px-1">
                {stepCompletionPercent}%
              </span>
            </div>

            {/* Right: Filter Switcher + View Switcher + Steps Summary + Step Prev/Next */}
            <div className="flex items-center gap-2 flex-wrap justify-between sm:justify-end">
              <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF]">
                <button
                  type="button"
                  onClick={() => setStepFilter('all')}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    stepFilter === 'all'
                      ? 'bg-black text-white shadow-2xs'
                      : 'text-[#3B423D] hover:text-black hover:bg-white/60'
                  }`}
                >
                  All ({orderedSteps.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStepFilter('completed')}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    stepFilter === 'completed'
                      ? 'bg-black text-white shadow-2xs'
                      : 'text-[#17593A] hover:bg-white/60'
                  }`}
                >
                  Completed ({completedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStepFilter('pending')}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    stepFilter === 'pending'
                      ? 'bg-[#9A5B0A] text-white shadow-2xs'
                      : 'text-[#7A5108] hover:bg-white/60'
                  }`}
                >
                  Pending ({pendingCount})
                </button>
              </div>

              <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF]">
                <button
                  type="button"
                  onClick={() => handleChangeStepTrackView('default')}
                  className={`w-7 h-7 rounded-full transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                    stepTrackView === 'default'
                      ? 'bg-black text-white shadow-2xs'
                      : 'text-[#3B423D] hover:text-black hover:bg-white/60'
                  }`}
                  title="Default View"
                  aria-label="Default View"
                >
                  <LayoutList className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeStepTrackView('icon')}
                  className={`w-7 h-7 rounded-full transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                    stepTrackView === 'icon'
                      ? 'bg-black text-white shadow-2xs'
                      : 'text-[#3B423D] hover:text-black hover:bg-white/60'
                  }`}
                  title="Icon View"
                  aria-label="Icon View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowStepsChecklist((prev) => !prev)}
                className={`w-8 h-8 rounded-full border transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                  showStepsChecklist
                    ? 'bg-black text-white border-black'
                    : 'bg-[#FAF8F4] text-[#3B423D] border-[#E6DFD3] hover:bg-[#F7F3EC]'
                }`}
                title={showStepsChecklist ? 'Hide Steps Summary' : 'Steps Summary'}
                aria-label={showStepsChecklist ? 'Hide Steps Summary' : 'Steps Summary'}
              >
                <ListChecks className="w-3.5 h-3.5" />
              </button>

              <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF]">
                <button
                  type="button"
                  disabled={!prevStepMeta}
                  onClick={() => prevStepMeta && handleSelectSection(prevStepMeta.id)}
                  className="w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer text-[#3B423D] hover:bg-white hover:text-black disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                  title={prevStepMeta ? `Previous: Step ${prevStepMeta.stepCode} - ${prevStepMeta.label}` : 'First step'}
                  aria-label={prevStepMeta ? `Previous: Step ${prevStepMeta.stepCode} - ${prevStepMeta.label}` : 'Previous step'}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!nextStepMeta}
                  onClick={() => nextStepMeta && handleSelectSection(nextStepMeta.id)}
                  className="w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer text-[#143D2B] hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                  title={nextStepMeta ? `Next: Step ${nextStepMeta.stepCode} - ${nextStepMeta.label}` : 'Last step'}
                  aria-label={nextStepMeta ? `Next: Step ${nextStepMeta.stepCode} - ${nextStepMeta.label}` : 'Next step'}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Slim Step Progress Bar */}
          <div className="w-full h-1.5 bg-[#F1EDE5] rounded-full overflow-hidden">
            <div
              style={{ width: `${stepCompletionPercent}%` }}
              className="h-full bg-[#143D2B] rounded-full transition-all duration-300"
            />
          </div>

          {/* Expandable Completed vs Pending Steps Summary Drawer */}
          {showStepsChecklist && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="bg-[#E2F2E8]/55 border border-[#CBE4D4] rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#143D2B] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#17593A]" />
                    <span>Completed Steps ({completedCount})</span>
                  </span>
                  <span className="text-[11px] font-bold text-[#185437] tabular-nums">
                    {stepCompletionPercent}% Done
                  </span>
                </div>
                {completedStepsList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {completedStepsList.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSection(s.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                          normalizedActiveSection === s.id
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-[#143D2B] border-[#CBE4D4] hover:bg-[#DDF0E4]'
                        }`}
                      >
                        <Check className="w-3 h-3 stroke-[2.5]" />
                        <span>
                          {s.stepCode}. {s.label}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] font-medium text-[#2A5C43]">
                    No steps marked completed yet. Save &amp; complete Step 01 to begin.
                  </p>
                )}
              </div>

              <div className="bg-[#FCF3E1]/65 border border-[#F0D8A8] rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#6B4E1B] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#B45309]" />
                    <span>Pending Steps ({pendingCount})</span>
                  </span>
                  <span className="text-[11px] font-bold text-[#7A5108]">Click any step to open</span>
                </div>
                {pendingStepsList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {pendingStepsList.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSection(s.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                          normalizedActiveSection === s.id
                            ? 'bg-[#7A5108] text-white border-[#7A5108]'
                            : 'bg-white text-[#6B4E1B] border-[#F0D8A8] hover:bg-[#FDF0CC]'
                        }`}
                      >
                        <span className="font-mono">{s.stepCode}.</span>
                        <span>{s.label}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] font-bold text-[#143D2B]">
                    All {orderedSteps.length} steps are completed!
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Tier 2: Step-by-Step Sequential Track (Pastel Icons & Badges) */}
          <div className="pt-2.5 border-t border-[#F1EDE5] flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
            {visibleSteps.length === 0 ? (
              <div className="w-full py-2 text-center text-xs font-semibold text-[#5C6661]">
                {stepFilter === 'completed'
                  ? 'No completed steps yet. Switch to Pending or All Steps to save & complete steps.'
                  : `All ${orderedSteps.length} enquiry steps are completed!`}
              </div>
            ) : (
              visibleSteps.map((item, idx) => {
                const isActive = normalizedActiveSection === item.id;
                const isDone = completedStepIds.includes(item.id);
                const IconComp = item.icon;
                return (
                  <React.Fragment key={item.id}>
                    {stepTrackView === 'icon' ? (
                      <button
                        ref={(el) => {
                          stepButtonRefs.current[item.id] = el;
                        }}
                        type="button"
                        onClick={() => handleSelectSection(item.id)}
                        title={`Step ${item.stepCode}: ${item.label} (${isDone ? 'Completed' : 'Pending'})`}
                        className={`group px-2.5 py-2.5 rounded-[20px] transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 min-w-[82px] sm:min-w-[92px] text-center shrink-0 border relative ${
                          isActive
                            ? 'bg-white text-[#112B1B] font-extrabold border-[#9DD1B3] shadow-xs'
                            : 'bg-[#FAF8F4] text-[#4B524E] hover:text-[#1E2522] hover:bg-[#FCF3E1]/60 font-semibold border-[#EAE5DC]'
                        }`}
                      >
                        <div className="relative">
                          <span
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs ${
                              isActive
                                ? `${item.iconBg} ${item.iconColor} ring-2 ring-[#9DD1B3]/60`
                                : `${item.iconBg} ${item.iconColor}`
                            }`}
                          >
                            <IconComp className="w-5 h-5" strokeWidth={2} />
                          </span>
                          <span
                            className={`absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-mono font-black shadow-2xs ring-2 ring-white ${
                              isDone
                                ? 'bg-[#DDF0E2] text-[#185437] border border-[#B7DEC4]'
                                : isActive
                                ? 'bg-[#DFECFA] text-[#1B4D7E] border border-[#B5D3F2]'
                                : 'bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8]'
                            }`}
                          >
                            {isDone ? <Check className="w-3 h-3 stroke-[3]" /> : item.stepCode}
                          </span>
                        </div>

                        <span className="text-[11px] leading-tight truncate max-w-[80px] block">
                          {item.label}
                        </span>

                        <span
                          className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-full ${
                            isDone
                              ? 'bg-[#DDF0E4] text-[#143D2B]'
                              : 'bg-[#FCF3E1] text-[#7A5108]'
                          }`}
                        >
                          {isDone ? 'Done' : 'Pending'}
                        </span>

                        {isActive && (
                          <span className="w-5 h-1 bg-[#2D6A4F] rounded-full" />
                        )}
                      </button>
                    ) : (
                      <button
                        ref={(el) => {
                          stepButtonRefs.current[item.id] = el;
                        }}
                        type="button"
                        onClick={() => handleSelectSection(item.id)}
                        className={`px-3 py-2 rounded-2xl text-xs transition-all cursor-pointer flex items-center gap-2.5 whitespace-nowrap shrink-0 border ${
                          isActive
                            ? 'bg-white text-[#112B1B] font-extrabold border-[#9DD1B3] shadow-2xs'
                            : 'bg-[#FAF8F4] text-[#4B524E] hover:text-[#1E2522] hover:bg-[#FCF3E1]/60 font-semibold border-[#EAE5DC]'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono font-extrabold shrink-0 transition-colors ${
                            isDone
                              ? 'bg-[#DDF0E2] text-[#185437] border border-[#B7DEC4]'
                              : isActive
                              ? 'bg-[#DFECFA] text-[#1B4D7E] border border-[#B5D3F2]'
                              : 'bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8]'
                          }`}
                        >
                          {isDone ? <Check className="w-3.5 h-3.5 stroke-[2.75]" /> : item.stepCode}
                        </span>

                        <span
                          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors ${item.iconBg} ${item.iconColor}`}
                        >
                          <IconComp className="w-3.5 h-3.5" strokeWidth={2.1} />
                        </span>

                        <div className="text-left leading-tight">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono font-bold opacity-75">
                              Step {item.stepCode}
                            </span>
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-full ${
                                isDone
                                  ? 'bg-[#DDF0E4] text-[#143D2B]'
                                  : 'bg-[#FCF3E1] text-[#7A5108]'
                              }`}
                            >
                              {isDone ? 'Done' : 'Pending'}
                            </span>
                          </div>
                          <span className="block text-xs">{item.label}</span>
                        </div>
                      </button>
                    )}

                    {idx < visibleSteps.length - 1 && (
                      <ChevronRight className="w-3.5 h-3.5 text-[#D8D0C5] shrink-0" aria-hidden="true" />
                    )}
                  </React.Fragment>
                );
              })
            )}
          </div>
        </div>
      </aside>

      {/* =========================================================================
          2. MAIN WORKSPACE: TOP WORKSPACE HEADER CARD + ACTIVE SECTION CONTENT
         ========================================================================= */}
      <div className="flex-1 min-w-0 space-y-4 sm:space-y-5 w-full">
      {/* TOP ENQUIRY WORKSPACE HEADER CARD */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-5">
        {/* Top Breadcrumb & Action Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[#F1EDE5]">
          <div className="flex items-center gap-2 flex-wrap text-xs font-bold">
            <button
              type="button"
              onClick={() => setCurrentView('enquiries')}
              className="text-[#5E4B3C] hover:text-[#1E2522] flex items-center gap-1.5 cursor-pointer transition-colors bg-[#F7F3EC] hover:bg-[#EFE9DF] px-3 py-1.5 rounded-full border border-[#E6DFD3] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Enquiries</span>
            </button>
            <span className="font-mono text-[#17593A] font-extrabold bg-[#E9F4ED] px-2.5 py-1 rounded-full border border-[#D3E9DB] text-xs whitespace-nowrap shrink-0">
              {enquiryCode}
            </span>
            <span className="text-xs font-semibold text-[#17593A] bg-[#E9F4ED] px-3 py-1 rounded-full whitespace-nowrap shrink-0">
              Customer Enquiry Workspace
            </span>
            {isWaived ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#E2F2E8] text-[#185437] border border-[#CBE4D4] whitespace-nowrap shrink-0">
                Visit Fee · ₹0 Waived
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8] whitespace-nowrap shrink-0">
                Visit Charge · {formatCurrency(calculatedTotalVisitCharge, currency)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={currentEnquiry.enquiryStageBadge || 'Site Visit'}
              onChange={(e) => handleQuickStageChange(e.target.value as any)}
              className="text-xs font-bold py-1.5 px-3 rounded-full border border-[#E6DFD3] bg-[#F7F3EC] text-[#1E2522] focus:outline-none focus:border-[#143D2B] cursor-pointer"
              title="Change enquiry stage"
            >
              <option value="Site Visit">Stage: Site Visit</option>
              <option value="Quotation">Stage: Quotation</option>
              <option value="Confirmed">Stage: Confirmed</option>
              <option value="New Enquiry">Stage: New Lead</option>
              <option value="On Hold">Stage: On Hold</option>
            </select>

            <PdfActionButton
              size="lg"
              onClick={handleDownloadQuotationPdf}
              title="Quotation PDF"
            />

            <EditActionButton
              size="lg"
              onClick={handleOpenEditModal}
              title="Edit Enquiry"
            />

            <DeleteActionButton
              size="lg"
              onClick={() => setShowDeleteConfirmModal(true)}
              title="Delete Enquiry"
            />

            {isAlreadyConverted ? (
              <button
                type="button"
                onClick={() => selectProject(targetProjectRecordId)}
                className="px-4 py-1.5 bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold rounded-full flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#A7E3BF]" />
                <span>View Project</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConvertModal(true)}
                className="px-4 py-1.5 bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold rounded-full flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#A7E3BF]" />
                <span>Move to Project</span>
              </button>
            )}
          </div>
        </div>

        {/* Title & Client Meta Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E2522] tracking-tight">
                {currentEnquiry.title || `${client.clientName}'s Landscape Project`}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  isAlreadyConverted ||
                  currentEnquiry.enquiryStageBadge === 'Confirmed' ||
                  client.enquiryStatus === 'Client Confirmed'
                    ? 'bg-[#E9F4ED] text-[#17593A]'
                    : currentEnquiry.enquiryStageBadge === 'Quotation'
                    ? 'bg-[#EFEBFB] text-[#42307D]'
                    : 'bg-[#E9F2FC] text-[#184B8C]'
                }`}
              >
                {isAlreadyConverted ? 'Converted to Project' : currentEnquiry.enquiryStageBadge || 'Site Visit'}
              </span>
            </div>
            <p className="text-xs text-[#6B726E] mt-1.5 flex items-center gap-2 flex-wrap">
              <span className="font-medium text-[#4B524E]">
                {client.clientName} · {client.city || 'Madurai'}
              </span>
              <span>·</span>
              <span className="tabular-nums">{client.phone}</span>
              {client.email && (
                <>
                  <span>·</span>
                  <span>{client.email}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* 6 PASTEL KPI METRIC CARDS (PROJECT PAGE DESIGN) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 pt-1">
          {/* Card 1: Soft Mint - Final Quote Value */}
          <div className="bg-[#DDF0E2] border border-[#CBE4D3] rounded-[22px] p-3.5 sm:p-4 text-[#163B24] flex items-center gap-3 transition-all hover:shadow-xs">
            <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4 text-[#1B4D2E]" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#2E573D] block truncate">Final Quote Value</span>
              <div className="text-lg sm:text-xl font-extrabold text-[#112B1B] tabular-nums tracking-tight leading-tight truncate mt-0.5">
                {formatCurrency(finalQuote.grandTotal, currency)}
              </div>
              <div className="text-[11px] font-medium text-[#1E6B3B] truncate pt-0.5">
                {finalQuote.revisionCode} · {finalQuote.versionLabel}
              </div>
            </div>
          </div>

          {/* Card 2: Soft Sky Blue - Proposed Lawn */}
          <div className="bg-[#DFECFA] border border-[#CCE0F6] rounded-[22px] p-3.5 sm:p-4 text-[#0F2942] flex items-center gap-3 transition-all hover:shadow-xs">
            <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4 text-[#1B4D7E]" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#2E5072] block truncate">Proposed Lawn</span>
              <div className="text-lg sm:text-xl font-extrabold text-[#0B1E30] tabular-nums tracking-tight leading-tight truncate mt-0.5">
                {client.turfRequirement?.lawnAreaSqFt ?? currentEnquiry.step2SiteVisit?.measurements?.lawnAreaSqFt ?? 0} sq ft
              </div>
              <div className="text-[11px] font-medium text-[#2E5072] truncate pt-0.5">
                {client.turfRequirement?.varietyName || 'Not Selected'}
              </div>
            </div>
          </div>

          {/* Card 3: Soft Peach - Site Visits */}
          <div className="bg-[#FCEAE1] border border-[#F5D8C9] rounded-[22px] p-3.5 sm:p-4 text-[#3D1D12] flex items-center gap-3 transition-all hover:shadow-xs">
            <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
              <Car className="w-4 h-4 text-[#7A3B1E]" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#6E3E28] block truncate">Site Visits</span>
              <div className="text-lg sm:text-xl font-extrabold text-[#2B150C] tabular-nums tracking-tight leading-tight truncate mt-0.5">
                {siteVisitsList.length} Recorded
              </div>
              <div className="text-[11px] font-medium text-[#6E3E28] truncate pt-0.5">
                {isWaived ? 'Fee Waived (₹0)' : `Chargeable · ${formatCurrency(calculatedTotalVisitCharge, currency)}`}
              </div>
            </div>
          </div>

          {/* Card 4: Butter Cream - Materials & Photos */}
          <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[22px] p-3.5 sm:p-4 text-[#2A1E11] flex items-center gap-3 transition-all hover:shadow-xs">
            <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4 text-[#6B4E1B]" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#5E4A2C] block truncate">Materials &amp; Photos</span>
              <div className="text-lg sm:text-xl font-extrabold text-[#1E1A14] tabular-nums tracking-tight leading-tight truncate mt-0.5">
                {currentEnquiry.productSelections?.length ?? 0} Items
              </div>
              <div className="text-[11px] font-medium text-[#7A6647] truncate pt-0.5">
                {currentEnquiry.step2SiteVisit?.photos?.length ?? 0} Survey Photos
              </div>
            </div>
          </div>

          {/* Card 5: Soft Lavender - Progress */}
          <div className="bg-[#EAE4FA] border border-[#DDD4F5] rounded-[22px] p-3.5 sm:p-4 text-[#28184C] flex items-center gap-3 transition-all hover:shadow-xs">
            <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4 text-[#4E3596]" strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#4B397A] truncate">Progress</span>
                <span className="tabular-nums font-extrabold text-[#1B0F33] text-sm">{stepCompletionPercent}%</span>
              </div>
              <div className="w-full bg-white/80 rounded-full h-1.5 overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, Math.max(0, stepCompletionPercent))}%` }}
                  className="h-full bg-[#4E3596] rounded-full transition-all duration-300"
                />
              </div>
              <div className="text-[11px] font-medium text-[#4B397A] truncate">
                {revisions.length} Quotes · {finalQuote.status}
              </div>
            </div>
          </div>

          {/* Card 6: Soft Rose - Follow-ups */}
          <div className="bg-[#FAE8EC] border border-[#F2D1D9] rounded-[22px] p-3.5 sm:p-4 text-[#3F1221] flex items-center gap-3 transition-all hover:shadow-xs">
            <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 text-[#7D263A]" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#6E2D3D] block truncate">Follow-ups</span>
              <div className="text-lg sm:text-xl font-extrabold text-[#2B0D15] tabular-nums tracking-tight leading-tight truncate mt-0.5">
                {currentEnquiry.followUpLogs?.length ?? 0} Logs
              </div>
              <div className="text-[11px] font-medium text-[#874354] truncate pt-0.5">
                {client.lastFollowUpNote || 'Client interactions'}
              </div>
            </div>
          </div>
        </div>
      </div>

          {/* =========================================================================
              3. ACTIVE SECTION CONTENT (WITH STEP HEADER & SAVE OPTIONS)
             ========================================================================= */}
          <main className="space-y-5 w-full min-w-0">
            {/* Active Step Header & Quick Save Bar */}
            <div className="bg-white rounded-[22px] border border-[#EAE5DC] px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="px-2.5 py-1 rounded-full bg-black text-white text-[11px] font-mono font-extrabold">
                  STEP {currentStepMeta.stepCode} / {orderedSteps.length}
                </span>
                <span className="text-sm font-extrabold text-[#1E2522]">
                  {currentStepMeta.label}
                </span>
                <span className="text-[11px] font-semibold text-[#6B726E] bg-[#FAF8F4] px-2.5 py-0.5 rounded-full border border-[#EAE5DC]">
                  {currentStepMeta.phase}
                </span>
                {isCurrentStepCompleted ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E2F2E8] text-[#143D2B] border border-[#CBE4D4] text-[11px] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Completed</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FCF3E1] text-[#7A5108] border border-[#F0D8A8] text-[11px] font-bold flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Pending</span>
                  </span>
                )}
                {currentStepSavedAt && (
                  <span className="text-[11px] font-medium text-[#6B726E]">
                    Saved {currentStepSavedAt}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleSaveStep(currentStepMeta.id)}
                  className="px-3.5 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#F7F3EC] text-[#1E2522] border border-[#E6DFD3] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-[#143D2B]" />
                  <span>Save Step</span>
                </button>

                {isCurrentStepCompleted ? (
                  <button
                    type="button"
                    onClick={() => handleSaveStep(currentStepMeta.id, { markPending: true })}
                    className="px-3.5 py-1.5 rounded-full bg-[#FCF3E1] hover:bg-[#FAE8C8] text-[#7A5108] border border-[#F0D8A8] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Mark Pending</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSaveStep(currentStepMeta.id, { markComplete: true })}
                    className="px-3.5 py-1.5 rounded-full bg-[#E2F2E8] hover:bg-[#D2EAD9] text-[#143D2B] border border-[#CBE4D4] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save &amp; Complete</span>
                  </button>
                )}

                {nextStepMeta && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveStep(currentStepMeta.id, { markComplete: true, goNext: true })
                    }
                    className="px-4 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Save &amp; Next Step</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

          {/* SECTION 1: CUSTOMER PROFILE & CONTACT DETAILS */}
          {activeSection === 'customer' && (
            <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#F1EDE5] flex-wrap gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#1E2522]">
                    1. Customer Profile & Contact Information
                  </h2>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    Direct client communication, physical site address & intake metadata
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <EditActionButton
                    size="lg"
                    onClick={handleOpenEditModal}
                    title="Edit Customer Profile"
                  />
                  <a
                    href={`tel:${client.phone}`}
                    className="px-3.5 py-1.5 rounded-full bg-[#E9F4ED] hover:bg-[#DDF0E4] text-[#17593A] border border-[#CBE4D4] text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Client</span>
                  </a>
                  <a
                    href={`https://wa.me/${client.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-[20px] bg-[#FAF8F4] border border-[#EAE5DC]">
                  <span className="text-[11px] font-bold text-[#6B726E] uppercase tracking-wider block">
                    Client Name
                  </span>
                  <p className="text-sm font-extrabold text-[#1E2522] mt-1">
                    {client.clientName}
                  </p>
                  <span className="text-[11px] text-[#6B726E]">Primary Contact Person</span>
                </div>

                <div className="p-4 rounded-[20px] bg-[#FAF8F4] border border-[#EAE5DC]">
                  <span className="text-[11px] font-bold text-[#6B726E] uppercase tracking-wider block">
                    Contact Phone
                  </span>
                  <p className="text-sm font-extrabold text-[#1E2522] tabular-nums mt-1">
                    {client.phone}
                  </p>
                  <span className="text-[11px] text-[#6B726E]">Active Mobile / WhatsApp</span>
                </div>

                <div className="p-4 rounded-[20px] bg-[#FAF8F4] border border-[#EAE5DC]">
                  <span className="text-[11px] font-bold text-[#6B726E] uppercase tracking-wider block">
                    Email Address
                  </span>
                  <p className="text-sm font-extrabold text-[#1E2522] mt-1 truncate">
                    {client.email || 'Not provided'}
                  </p>
                  <span className="text-[11px] text-[#6B726E]">Quotation dispatch target</span>
                </div>

                <div className="p-4 rounded-[20px] bg-[#FAF8F4] border border-[#EAE5DC]">
                  <span className="text-[11px] font-bold text-[#6B726E] uppercase tracking-wider block">
                    City & Property Type
                  </span>
                  <p className="text-sm font-extrabold text-[#1E2522] mt-1">
                    {client.city || 'Not provided'}
                  </p>
                  <span className="text-[11px] text-[#17593A] font-semibold">
                    {client.clientType || 'Landscape Site'}
                  </span>
                </div>

                <div className="p-4 rounded-[20px] bg-[#FAF8F4] border border-[#EAE5DC] sm:col-span-2 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-[#6B726E] uppercase tracking-wider block">
                        Site Location Address
                      </span>
                      <p className="text-sm font-extrabold text-[#1E2522] mt-1">
                        {client.siteAddress || 'Not provided'}
                      </p>
                      <span className="text-[11px] text-[#6B726E]">Physical inspection address</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSiteMapModalTab('pin');
                          setShowSiteMapModal(true);
                        }}
                        className="px-3.5 py-2 rounded-full bg-[#143D2B] hover:bg-[#1B5139] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>
                          {currentEnquiry.siteLocationAttachment ? 'Edit Map Pin' : 'Attach Google Map'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSiteMapModalTab('share');
                          setShowSiteMapModal(true);
                        }}
                        className="px-3.5 py-2 rounded-full bg-white hover:bg-[#E9F4ED] text-[#143D2B] border border-[#CBE4D4] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share to Supervisor / Resource</span>
                      </button>
                    </div>
                  </div>

                  {currentEnquiry.siteLocationAttachment ? (
                    <div className="p-3 rounded-2xl bg-white border border-[#EAE5DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#CBE4D4] text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Google Map Attached
                          </span>
                          <span className="text-[11px] font-mono font-bold text-[#4B524E]">
                            {currentEnquiry.siteLocationAttachment.lat.toFixed(5)},{' '}
                            {currentEnquiry.siteLocationAttachment.lng.toFixed(5)}
                          </span>
                          {currentEnquiry.siteLocationAttachment.sharedWith &&
                            currentEnquiry.siteLocationAttachment.sharedWith.length > 0 && (
                              <span className="text-[11px] font-bold text-[#143D2B] bg-[#FAF8F4] px-2 py-0.5 rounded-md border border-[#EAE5DC]">
                                Shared with {currentEnquiry.siteLocationAttachment.sharedWith.length}{' '}
                                {currentEnquiry.siteLocationAttachment.sharedWith.length === 1
                                  ? 'resource'
                                  : 'resources'}
                              </span>
                            )}
                        </div>
                        <p className="text-xs font-semibold text-[#1E2522] truncate">
                          {currentEnquiry.siteLocationAttachment.formattedAddress}
                        </p>
                        {currentEnquiry.siteLocationAttachment.pinNotes && (
                          <p className="text-[11px] text-[#6B726E]">
                            Landmark / Gate Note: {currentEnquiry.siteLocationAttachment.pinNotes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={currentEnquiry.siteLocationAttachment.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-[#FAF8F4] hover:bg-[#E9F4ED] text-[#17593A] border border-[#EAE5DC] text-xs font-bold flex items-center gap-1.5 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Map</span>
                        </a>
                        <button
                          type="button"
                          onClick={handleRemoveSiteLocationAttachment}
                          title="Remove Google Maps attachment"
                          className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-[#6B726E] hover:text-rose-700 border border-[#EAE5DC] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="px-3 py-2 rounded-xl bg-white/80 border border-dashed border-[#D8D1C4] text-[11px] text-[#6B726E] flex items-center justify-between gap-2 flex-wrap">
                      <span>
                        No Google Maps pin attached yet. Pin the exact site gate to share directions with your supervisor, crew, or drivers.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Enquiry Notes & Scope Summary */}
              <div className="p-4 rounded-[20px] bg-[#FCF3E1] border border-[#F3E5C8]">
                <span className="text-xs font-bold text-[#6B4E1B] uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#6B4E1B]" />
                  Client Vision & Initial Scope Notes
                </span>
                <p className="text-xs text-[#1E1A14] mt-1.5 leading-relaxed font-medium">
                  {currentEnquiry.enquirySubtitle || client.notes || 'No initial scope notes recorded.'}
                </p>
              </div>
            </div>
          )}

          {/* SECTION 3: REQUIREMENTS, SPECS & TURF GRASS */}
          {activeSection === 'requirements' && (
            <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#F1EDE5] flex-wrap gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#1E2522]">
                    3. Landscape Requirements, Site Area & Turf Variety
                  </h2>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    Site dimensions, soil assessment, sunlight condition & grass variety preferences
                  </p>
                </div>
                <EditActionButton
                  size="lg"
                  onClick={handleOpenSpecsModal}
                  title="Edit Specs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-[20px] bg-[#FCF3E1] border border-[#F3E5C8]">
                  <span className="text-[11px] font-bold text-[#5E4A2C] uppercase tracking-wider block">
                    Total Plot Size
                  </span>
                  <p className="text-base font-extrabold text-[#1E1A14] tabular-nums mt-1">
                    {currentEnquiry.step2SiteVisit?.measurements?.totalPlotAreaSqFt
                      ? `${currentEnquiry.step2SiteVisit.measurements.totalPlotAreaSqFt} sq ft`
                      : 'Not measured'}
                  </p>
                  <span className="text-[10px] text-[#7A6647]">
                    Slope: {currentEnquiry.step2SiteVisit?.measurements?.slopeGrading || 'Not assessed'}
                  </span>
                </div>

                <div className="p-4 rounded-[20px] bg-[#E2F2E8] border border-[#CBE4D4]">
                  <span className="text-[11px] font-bold text-[#2A5C43] uppercase tracking-wider block">
                    Proposed Lawn Area
                  </span>
                  <p className="text-base font-extrabold text-[#123825] tabular-nums mt-1">
                    {client.turfRequirement?.lawnAreaSqFt ?? currentEnquiry.step2SiteVisit?.measurements?.lawnAreaSqFt ?? 0} sq ft
                  </p>
                  <span className="text-[10px] text-[#3B6E54] font-semibold">Natural sodding target</span>
                </div>

                <div className="p-4 rounded-[20px] bg-[#E9F2FC] border border-[#D6E6F9]">
                  <span className="text-[11px] font-bold text-[#2E5072] uppercase tracking-wider block">
                    Soil Texture / Type
                  </span>
                  <p className="text-base font-extrabold text-[#102438] mt-1">
                    {currentEnquiry.step2SiteVisit?.measurements?.soilType || 'Not assessed'}
                  </p>
                  <span className="text-[10px] text-[#46688A]">
                    Water: {currentEnquiry.step2SiteVisit?.measurements?.waterSource || 'Not recorded'}
                  </span>
                </div>

                <div className="p-4 rounded-[20px] bg-[#EFEBFB] border border-[#DFD8F7]">
                  <span className="text-[11px] font-bold text-[#4E3E78] uppercase tracking-wider block">
                    Sunlight Availability
                  </span>
                  <p className="text-base font-extrabold text-[#1E143B] mt-1">
                    {currentEnquiry.step2SiteVisit?.measurements?.sunlightExposure || 'Not assessed'}
                  </p>
                  <span className="text-[10px] text-[#6B5A96]">Site light profile</span>
                </div>
              </div>

              {/* Turf Grass Variety Detail Card */}
              <div className="p-5 rounded-[22px] bg-black text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#A7E3BF] block">
                    Preferred Lawn Grass Variety
                  </span>
                  <h3 className="text-lg font-extrabold text-white mt-0.5">
                    {client.turfRequirement?.varietyName || 'Not Selected'}
                  </h3>
                  <p className="text-xs text-[#DDF0E4] mt-1 max-w-xl">
                    {client.turfRequirement?.notes || (client.projectRequirements?.length ? client.projectRequirements.join(' · ') : 'Click Edit Specs above to set preferred turf variety and site measurements.')}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs text-[#A7E3BF] block">Unit Supply & Laying</span>
                  <span className="text-xl font-extrabold text-white tabular-nums">
                    {formatCurrency(client.turfRequirement?.pricePerSqFt ?? 0, currency)} / sq ft
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: MERGED SITE VISITS, TRAVEL CHARGES & SURVEY PHOTOS */}
          {(activeSection === 'site_visits' || activeSection === 'site_photos') && (
            <div className="space-y-5">
              {/* Sub-view Switcher within Step 02 */}
              <div className="bg-white rounded-[22px] border border-[#EAE5DC] px-4 py-3 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1E2522]">
                    2. Site Visits, Travel Charges &amp; Survey Photos
                  </h2>
                  <p className="text-xs text-[#6B726E]">
                    Log inspection trips, calculate travel charges, and upload site survey photos in one step
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] shrink-0 self-start sm:self-auto">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'visits', label: `Visits & Travel (${siteVisitsList.length})` },
                      {
                        id: 'photos',
                        label: `Site Photos (${(currentEnquiry.step2SiteVisit?.photos || []).length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStep3SubTab(tab.id)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        step3SubTab === tab.id
                          ? 'bg-black text-white'
                          : 'text-[#4B524E] hover:text-black'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {(step3SubTab === 'all' || step3SubTab === 'visits') && (
                <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
                  <div className="pb-4 border-b border-[#F1EDE5]">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
                          Site Visits &amp; Travel Charges Calculator
                        </h3>
                        <p className="text-xs text-[#6B726E] mt-0.5">
                          Flexible visit billing: waive fee or charge customer by distance &amp; flat visit allowance when needed
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        isWaived
                          ? 'bg-[#E9F4ED] text-[#17593A] border-[#CBE4D4]'
                          : 'bg-[#FCF3E1] text-[#6B4E1B] border-[#F3E5C8]'
                      }`}>
                        {isWaived ? '₹0 Visit (Waived)' : 'Customer Chargeable Visit'}
                      </span>
                    </div>
                  </div>

                  {/* Interactive Travel Charge Calculator */}
                  <div className="p-5 rounded-[22px] bg-[#FAF8F4] border border-[#EAE5DC] space-y-4">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1E2522] flex items-center gap-1.5">
                      <Car className="w-4 h-4 text-[#143D2B]" />
                      Site Visit &amp; Travel Charge Calculator
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                          Visit Billing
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
                          className="w-full text-xs font-bold py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522] focus:outline-none focus:border-[#143D2B]"
                        >
                          <option value="Free / Waived">Free / Waived (₹0)</option>
                          <option value="Chargeable">Charge Customer</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                          Distance (Km)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={distanceKm}
                          onChange={(e) => setDistanceKm(Number(e.target.value) || 0)}
                          disabled={isWaived}
                          className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522] disabled:bg-[#F7F3EC]"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                          Rate per Km (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={ratePerKm}
                          onChange={(e) => setRatePerKm(Number(e.target.value) || 0)}
                          disabled={isWaived}
                          className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522] disabled:bg-[#F7F3EC]"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                          Flat / Other Fee (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={otherCharges}
                          onChange={(e) => setOtherCharges(Number(e.target.value) || 0)}
                          disabled={isWaived}
                          placeholder="0"
                          className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522] disabled:bg-[#F7F3EC]"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                          Total Visit Charge
                        </label>
                        <div className="py-2 px-3 rounded-xl bg-black text-white font-extrabold tabular-nums text-xs text-right">
                          {formatCurrency(calculatedTotalVisitCharge, currency)}
                        </div>
                      </div>
                    </div>

                    {/* Additional Log Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <div>
                        <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                          Staff / Surveyor Assigned
                        </label>
                        <input
                          type="text"
                          value={visitStaff}
                          onChange={(e) => setVisitStaff(e.target.value)}
                          className="w-full text-xs py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                          Visit Date
                        </label>
                        <input
                          type="date"
                          value={visitDateInput}
                          onChange={(e) => setVisitDateInput(e.target.value)}
                          className="w-full text-xs py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                          Amount Collected On-site
                        </label>
                        <input
                          type="number"
                          value={amountCollected}
                          onChange={(e) => setAmountCollected(Number(e.target.value))}
                          placeholder="0"
                          className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        onClick={handleSaveSiteVisit}
                        className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Record Site Visit Log</span>
                      </button>
                    </div>
                  </div>

                  {/* Multi-Visit History Table */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#4B524E] mb-2">
                      Recorded Site Visits History ({siteVisitsList.length})
                    </h4>
                    {siteVisitsList.length === 0 ? (
                      <p className="text-xs text-[#6B726E] italic p-4 bg-[#FAF8F4] border border-[#EAE5DC] rounded-2xl text-center">
                        No site visits recorded yet. Use the form above to record visit #1.
                      </p>
                    ) : (
                      <div className="border border-[#EAE5DC] rounded-[20px] overflow-x-auto no-scrollbar">
                        <table className="w-full min-w-[740px] text-xs text-left">
                          <thead className="bg-[#FAF8F4] text-[#5E4B3C] font-bold border-b border-[#EAE5DC]">
                            <tr>
                              <th className="p-3 whitespace-nowrap">#</th>
                              <th className="p-3 whitespace-nowrap">Date</th>
                              <th className="p-3 whitespace-nowrap">Staff</th>
                              <th className="p-3 whitespace-nowrap">Classification</th>
                              <th className="p-3 text-right whitespace-nowrap">Distance</th>
                              <th className="p-3 text-right whitespace-nowrap">Fee</th>
                              <th className="p-3 text-right whitespace-nowrap">Collected</th>
                              <th className="p-3 whitespace-nowrap">Payment</th>
                              <th className="p-3 text-right whitespace-nowrap">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F1EDE5]">
                            {siteVisitsList.map((sv, idx) => (
                              <tr key={sv.id || idx} className="hover:bg-[#FAF8F4]">
                                <td className="p-3 font-bold tabular-nums whitespace-nowrap">#{sv.visitNumber || idx + 1}</td>
                                <td className="p-3 tabular-nums whitespace-nowrap">{sv.visitDate}</td>
                                <td className="p-3 font-semibold text-[#1E2522] whitespace-nowrap">{sv.staffMember}</td>
                                <td className="p-3 whitespace-nowrap">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                                      (sv.totalCharge || 0) > 0 || sv.visitChargeType === 'Chargeable'
                                        ? 'bg-[#FCF3E1] text-[#6B4E1B]'
                                        : 'bg-[#E9F4ED] text-[#17593A]'
                                    }`}
                                  >
                                    {(sv.totalCharge || 0) > 0 || sv.visitChargeType === 'Chargeable' ? 'Chargeable' : 'Waived (₹0)'}
                                  </span>
                                </td>
                                <td className="p-3 text-right tabular-nums whitespace-nowrap">{sv.chargeableDistanceKm || 0} km</td>
                                <td className="p-3 text-right tabular-nums font-bold whitespace-nowrap">
                                  {formatCurrency(sv.totalCharge || 0, currency)}
                                </td>
                                <td className="p-3 text-right tabular-nums text-[#17593A] font-bold whitespace-nowrap">
                                  {formatCurrency(sv.amountCollected || 0, currency)}
                                </td>
                                <td className="p-3 text-[#6B726E] whitespace-nowrap">{sv.paymentMethod || 'UPI'}</td>
                                <td className="p-3 text-right">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    <EditActionButton
                                      onClick={() => setEditingVisit({ ...sv })}
                                      title="Edit visit record"
                                    />
                                    <DeleteActionButton
                                      onClick={() => setDeleteConfirmVisit(sv)}
                                      title="Delete visit record"
                                    />
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {(step3SubTab === 'all' || step3SubTab === 'photos') && (
                <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-[#F1EDE5] flex-wrap gap-3">
                    <div>
                      <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
                        Site Survey Photos &amp; Visual Survey
                      </h3>
                      <p className="text-xs text-[#6B726E] mt-0.5">
                        Before condition photos, boundary measurements &amp; elevation gradients
                      </p>
                    </div>
                    <div>
                      <input
                        type="file"
                        ref={photoInputRef}
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => photoInputRef.current?.click()}
                        className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Upload Site Photo</span>
                      </button>
                    </div>
                  </div>

                  {/* Photo Grid */}
                  {(currentEnquiry.step2SiteVisit?.photos || []).length === 0 ? (
                    <div className="p-8 rounded-[22px] bg-[#FAF8F4] border border-dashed border-[#D8D0C2] text-center space-y-3">
                      <Camera className="w-9 h-9 text-[#8A918D] mx-auto" />
                      <div>
                        <h4 className="text-sm font-extrabold text-[#1E2522]">No Site Survey Photos Yet</h4>
                        <p className="text-xs text-[#6B726E] mt-1">
                          Upload boundary, soil, slope, or water connection survey photos for this enquiry.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Upload First Photo</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {(currentEnquiry.step2SiteVisit?.photos || []).map((photo, i) => (
                        <div
                          key={photo.id || i}
                          className="rounded-[20px] border border-[#EAE5DC] overflow-hidden bg-[#FAF8F4] flex flex-col group hover:shadow-md transition-all"
                        >
                          <div className="h-44 bg-[#EFE9DF] flex items-center justify-center relative overflow-hidden">
                            {photo.dataUrl ? (
                              <img src={photo.dataUrl} alt={photo.title} className="w-full h-full object-cover" />
                            ) : (
                              <div className="text-[#5E4B3C] flex flex-col items-center">
                                <Camera className="w-8 h-8 opacity-40 mb-1" />
                                <span className="text-[11px] font-bold">{photo.category || `Site Photo #${i + 1}`}</span>
                              </div>
                            )}
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#143D2B]/85 text-white text-[10px] tabular-nums font-semibold">
                              {photo.dateTaken || 'Site Inspection'}
                            </span>
                            <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 text-[#1E2522] text-[10px] font-bold">
                              {photo.category}
                            </span>
                          </div>
                          <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                            <div>
                              <h4 className="text-xs font-extrabold text-[#1E2522]">{photo.title}</h4>
                              <p className="text-[11px] text-[#6B726E] mt-1">{photo.caption}</p>
                            </div>
                            <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#EAE5DC]">
                              <EditActionButton
                                onClick={() => setEditingPhoto({ ...photo })}
                                title="Edit photo"
                              />
                              <DeleteActionButton
                                onClick={() => setDeleteConfirmPhoto(photo)}
                                title="Delete photo"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SECTION 4: PRODUCT & TURF SELECTION */}
          {activeSection === 'product_selection' && (
            <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#F1EDE5] flex-wrap gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#1E2522]">
                    4. Plant, Turf & Hardscape Product Selection
                  </h2>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    Itemized materials, quantities & customer preferences
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      openCalculator({
                        layout: 'pricing',
                        buyingPrice: Number(newProdRate) || 300,
                        itemName: newProdName.trim() || 'Product Pricing',
                        unit: newProdUnit || 'Nos',
                        onApplyPrice: (price) => {
                          setNewProdRate(price);
                          showToast(`Applied calculated rate ${formatCurrency(price, currency)}`, 'success');
                        },
                      })
                    }
                    className="px-4 py-2 rounded-full bg-[#FAF8F4] hover:bg-[#F1EDE5] text-[#1E2522] border border-[#E7DEC9] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    title="Open Product Pricing & GST Calculator"
                  >
                    <Calculator className="w-3.5 h-3.5 text-[#17593A]" />
                    <span>Calculator</span>
                  </button>
                  <button
                    onClick={() => setShowAddProductForm(!showAddProductForm)}
                    className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddProductForm ? 'Cancel' : 'Add Material Item'}</span>
                  </button>
                </div>
              </div>

              {/* Add Product Form */}
              {showAddProductForm && (
                <div className="p-4 rounded-[20px] bg-[#FAF8F4] border border-[#EAE5DC] space-y-3">
                  <h4 className="text-xs font-extrabold text-[#1E2522] uppercase tracking-wider">
                    Add Material / Plant to Selection
                  </h4>
                  <datalist id="enq-product-catalog-list">
                    {workspaceCatalog.map((prod) => (
                      <option key={prod.id} value={prod.name} />
                    ))}
                  </datalist>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Item Name</label>
                      <input
                        type="text"
                        list="enq-product-catalog-list"
                        value={newProdName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNewProdName(val);
                          const matched = findCatalogProduct(workspaceCatalog, val);
                          if (matched) {
                            setNewProdCategory(mapBoqCategoryToSelectionCategory(matched.category));
                            setNewProdUnit(matched.unit || 'Nos');
                            setNewProdRate(Number(matched.unitPrice) || 0);
                          }
                        }}
                        placeholder="e.g. Foxtail Palm 8ft"
                        className="w-full text-xs py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Category</label>
                      <select
                        value={newProdCategory}
                        onChange={(e) => setNewProdCategory(e.target.value as ProductSelectionItem['category'])}
                        className="w-full text-xs py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                      >
                        <option value="Plants">Plants</option>
                        <option value="Lawn & Turf">Lawn & Turf</option>
                        <option value="Pots & Planters">Pots & Planters</option>
                        <option value="Soil & Fertilizers">Soil & Fertilizers</option>
                        <option value="Hardscape Elements">Hardscape Elements</option>
                        <option value="Brochure Items">Brochure Items</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Preference</label>
                      <select
                        value={newProdPref}
                        onChange={(e) => setNewProdPref(e.target.value as ProductSelectionItem['customerPreference'])}
                        className="w-full text-xs py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                      >
                        <option value="Must Have">Must Have</option>
                        <option value="Preferred">Preferred</option>
                        <option value="Optional">Optional</option>
                        <option value="Alternative">Alternative</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Quantity</label>
                      <input
                        type="number"
                        value={newProdQty}
                        onChange={(e) => setNewProdQty(Number(e.target.value))}
                        className="w-full text-xs tabular-nums py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Unit</label>
                      <input
                        type="text"
                        value={newProdUnit}
                        onChange={(e) => setNewProdUnit(e.target.value)}
                        placeholder="Nos / sq ft / Tons"
                        className="w-full text-xs py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="text-[11px] font-bold text-[#4B524E]">Unit Rate ({currency})</label>
                        <button
                          type="button"
                          onClick={() =>
                            openCalculator({
                              layout: 'pricing',
                              buyingPrice: Number(newProdRate) || 300,
                              itemName: newProdName.trim() || 'New Material Item',
                              unit: newProdUnit || 'Nos',
                              onApplyPrice: (price) => {
                                setNewProdRate(price);
                              },
                            })
                          }
                          className="text-[11px] font-bold text-[#17593A] hover:text-black inline-flex items-center gap-1 cursor-pointer"
                          title="Calculate Selling Price with GST & Markup/Margin"
                        >
                          <Calculator className="w-3 h-3" />
                          <span>Calculator</span>
                        </button>
                      </div>
                      <input
                        type="number"
                        value={newProdRate}
                        onChange={(e) => setNewProdRate(Number(e.target.value))}
                        className="w-full text-xs tabular-nums py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleAddProduct(true)}
                      className="px-4 py-2 rounded-full bg-[#E9F4ED] hover:bg-[#DDF0E4] text-[#17593A] border border-[#CBE4D4] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Save &amp; Add Next</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddProduct(false)}
                      className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      Save Product Item
                    </button>
                  </div>
                </div>
              )}

              {/* Product Table */}
              {(currentEnquiry.productSelections || []).length === 0 ? (
                <div className="p-8 rounded-[20px] bg-[#FAF8F4] border border-dashed border-[#D8D0C2] text-center space-y-3">
                  <Package className="w-8 h-8 text-[#8A918D] mx-auto" />
                  <p className="text-xs font-bold text-[#1E2522]">No material items selected yet</p>
                  <p className="text-[11px] text-[#6B726E]">
                    Add plants, turf varieties, soil, or hardscape materials one by one.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddProductForm(true)}
                    className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add First Material</span>
                  </button>
                </div>
              ) : (
                <div className="border border-[#EAE5DC] rounded-[20px] overflow-x-auto no-scrollbar">
                  <table className="w-full min-w-[740px] text-xs text-left">
                    <thead className="bg-[#FAF8F4] text-[#5E4B3C] font-bold border-b border-[#EAE5DC]">
                      <tr>
                        <th className="p-3">Item Description</th>
                        <th className="p-3 whitespace-nowrap">Category</th>
                        <th className="p-3 text-right whitespace-nowrap">Quantity</th>
                        <th className="p-3 text-right whitespace-nowrap">Unit Rate</th>
                        <th className="p-3 text-right whitespace-nowrap">Line Total</th>
                        <th className="p-3 whitespace-nowrap">Preference</th>
                        <th className="p-3 text-right whitespace-nowrap">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1EDE5]">
                      {(currentEnquiry.productSelections || []).map((prod, rowIdx) => (
                        <React.Fragment key={prod.id}>
                          <tr className="hover:bg-[#FAF8F4]">
                            <td className="p-3 font-bold text-[#1E2522] min-w-[160px]">{prod.name}</td>
                            <td className="p-3 text-[#6B726E] whitespace-nowrap">{prod.category}</td>
                            <td className="p-3 text-right tabular-nums whitespace-nowrap">{prod.quantity} {prod.unit || 'Nos'}</td>
                            <td className="p-3 text-right tabular-nums whitespace-nowrap">{formatCurrency(prod.estimatedRate, currency)}</td>
                            <td className="p-3 text-right tabular-nums font-extrabold text-[#1E2522] whitespace-nowrap">
                              {formatCurrency(prod.quantity * prod.estimatedRate, currency)}
                            </td>
                            <td className="p-3 whitespace-nowrap">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                                  prod.customerPreference === 'Must Have'
                                    ? 'bg-[#FAE8EC] text-[#7D263A]'
                                    : prod.customerPreference === 'Preferred'
                                    ? 'bg-[#E9F4ED] text-[#17593A]'
                                    : 'bg-[#F7F3EC] text-[#5E4B3C]'
                                }`}
                              >
                                {prod.customerPreference}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenInlineAddAfter(rowIdx, prod)}
                                  title="Add next material item below"
                                  aria-label={`Add material after ${prod.name}`}
                                  className="w-7 h-7 rounded-lg bg-[#E9F4ED] hover:bg-black text-[#17593A] hover:text-white border border-[#CBE4D4] flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openCalculator({
                                      layout: 'pricing',
                                      buyingPrice: Number(prod.estimatedRate) || 0,
                                      itemName: prod.name,
                                      unit: prod.unit || 'Nos',
                                      onApplyPrice: (price) => {
                                        const nextList = (currentEnquiry.productSelections || []).map((p) =>
                                          p.id === prod.id ? { ...p, estimatedRate: price } : p
                                        );
                                        updateEnquiry({ ...currentEnquiry, productSelections: nextList });
                                        showToast(
                                          `Updated "${prod.name}" rate to ${formatCurrency(price, currency)}`,
                                          'success'
                                        );
                                      },
                                    })
                                  }
                                  title="Calculate selling price & GST for this product"
                                  className="w-7 h-7 rounded-lg bg-[#FAF8F4] hover:bg-black text-[#4B524E] hover:text-white border border-[#EAE5DC] flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Calculator className="w-3.5 h-3.5" />
                                </button>
                                <EditActionButton
                                  onClick={() => setEditingProduct({ ...prod })}
                                  title="Edit product item"
                                />
                                <DeleteActionButton
                                  onClick={() => setDeleteConfirmProduct(prod)}
                                  title="Delete product item"
                                />
                              </div>
                            </td>
                          </tr>

                          {inlineProductInsertAfterIdx === rowIdx && (
                            <tr className="bg-[#FAF8F4] border-y border-[#D7E8DD]">
                              <td className="p-2.5 min-w-[180px]">
                                <input
                                  ref={inlineProdInputRef}
                                  type="text"
                                  list="enq-product-catalog-list"
                                  value={inlineProdName}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setInlineProdName(val);
                                    const matched = findCatalogProduct(workspaceCatalog, val);
                                    if (matched) {
                                      setInlineProdCategory(
                                        mapBoqCategoryToSelectionCategory(matched.category)
                                      );
                                      setInlineProdUnit(matched.unit || 'Nos');
                                      setInlineProdRate(Number(matched.unitPrice) || 0);
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveInlineProduct(true);
                                    } else if (e.key === 'Escape') {
                                      setInlineProductInsertAfterIdx(null);
                                    }
                                  }}
                                  placeholder="Enter material / plant name..."
                                  className="w-full text-xs font-semibold py-1.5 px-2.5 rounded-lg bg-white border border-[#CBE4D4] text-[#1E2522] focus:outline-none focus:border-[#143D2B]"
                                />
                              </td>
                              <td className="p-2.5 whitespace-nowrap">
                                <select
                                  value={inlineProdCategory}
                                  onChange={(e) => setInlineProdCategory(e.target.value as ProductSelectionItem['category'])}
                                  className="text-xs py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                >
                                  <option value="Plants">Plants</option>
                                  <option value="Lawn & Turf">Lawn &amp; Turf</option>
                                  <option value="Pots & Planters">Pots &amp; Planters</option>
                                  <option value="Soil & Fertilizers">Soil &amp; Fertilizers</option>
                                  <option value="Hardscape Elements">Hardscape Elements</option>
                                  <option value="Brochure Items">Brochure Items</option>
                                </select>
                              </td>
                              <td className="p-2.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1">
                                  <input
                                    type="number"
                                    min={1}
                                    value={inlineProdQty}
                                    onChange={(e) => setInlineProdQty(Number(e.target.value) || 0)}
                                    className="w-16 text-xs text-right tabular-nums py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                  />
                                  <input
                                    type="text"
                                    value={inlineProdUnit}
                                    onChange={(e) => setInlineProdUnit(e.target.value)}
                                    placeholder="Nos"
                                    className="w-14 text-xs py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                  />
                                </div>
                              </td>
                              <td className="p-2.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1">
                                  <input
                                    type="number"
                                    min={0}
                                    value={inlineProdRate}
                                    onChange={(e) => setInlineProdRate(Number(e.target.value) || 0)}
                                    className="w-20 text-xs text-right tabular-nums py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openCalculator({
                                        layout: 'pricing',
                                        buyingPrice: Number(inlineProdRate) || 0,
                                        itemName: inlineProdName.trim() || 'New Material',
                                        unit: inlineProdUnit || 'Nos',
                                        onApplyPrice: (price) => setInlineProdRate(price),
                                      })
                                    }
                                    title="Calculate selling price"
                                    className="w-7 h-7 rounded-lg bg-white hover:bg-black text-[#4B524E] hover:text-white border border-[#EAE5DC] flex items-center justify-center transition-colors cursor-pointer"
                                  >
                                    <Calculator className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                              <td className="p-2.5 text-right tabular-nums font-extrabold text-[#17593A] whitespace-nowrap">
                                {formatCurrency((Number(inlineProdQty) || 0) * (Number(inlineProdRate) || 0), currency)}
                              </td>
                              <td className="p-2.5 whitespace-nowrap">
                                <select
                                  value={inlineProdPref}
                                  onChange={(e) => setInlineProdPref(e.target.value as ProductSelectionItem['customerPreference'])}
                                  className="text-xs py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                >
                                  <option value="Must Have">Must Have</option>
                                  <option value="Preferred">Preferred</option>
                                  <option value="Optional">Optional</option>
                                  <option value="Alternative">Alternative</option>
                                </select>
                              </td>
                              <td className="p-2.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveInlineProduct(true)}
                                    title="Save & add another material"
                                    className="h-7 px-2.5 rounded-lg bg-black hover:bg-[#1E1E1E] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>Next</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveInlineProduct(false)}
                                    title="Save & finish"
                                    className="w-7 h-7 rounded-lg bg-[#E2F2E8] hover:bg-[#143D2B] text-[#143D2B] hover:text-white border border-[#CBE4D4] flex items-center justify-center transition-colors cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setInlineProductInsertAfterIdx(null)}
                                    title="Cancel inline add"
                                    className="w-7 h-7 rounded-lg bg-white hover:bg-[#FCEAEA] text-[#6B726E] hover:text-[#9B3B3B] border border-[#EAE5DC] flex items-center justify-center transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                    <tfoot className="bg-[#FAF8F4] border-t border-[#EAE5DC]">
                      <tr>
                        <td colSpan={4} className="p-3">
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenInlineAddAfter(
                                Math.max(0, (currentEnquiry.productSelections || []).length - 1),
                                (currentEnquiry.productSelections || []).slice(-1)[0]
                              )
                            }
                            className="px-3 py-1.5 rounded-full bg-[#E9F4ED] hover:bg-black text-[#17593A] hover:text-white border border-[#CBE4D4] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Material Item</span>
                          </button>
                        </td>
                        <td className="p-3 text-right tabular-nums font-extrabold text-[#143D2B] whitespace-nowrap">
                          {formatCurrency(
                            (currentEnquiry.productSelections || []).reduce(
                              (sum, p) => sum + (Number(p.quantity) || 0) * (Number(p.estimatedRate) || 0),
                              0
                            ),
                            currency
                          )}
                        </td>
                        <td colSpan={2} className="p-3 text-right text-[11px] font-semibold text-[#6B726E] whitespace-nowrap">
                          {(currentEnquiry.productSelections || []).length} item(s) selected
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* SECTION 5: QUOTATIONS & REVISIONS */}
          {activeSection === 'quotations' && (() => {
            const sortedRevs = [...revisions].sort(
              (a, b) => (a.versionNumber || 0) - (b.versionNumber || 0)
            );
            const approvedRev =
              currentEnquiry.lockedApprovedQuotation ||
              sortedRevs.find((r) => r.status === 'Approved') ||
              null;

            const fallbackStep3Items = currentEnquiry.step3Quotation?.items || [];
            const fallbackSummary = calculateQuotationSummary(
              fallbackStep3Items,
              currentEnquiry.step3Quotation?.taxPercent || 0,
              currentEnquiry.step3Quotation?.discountAmount || 0
            );
            const fallbackRevision: QuotationRevision = {
              id: `rev-step3-${currentEnquiry.id}`,
              revisionCode: currentEnquiry.step3Quotation?.quotationNumber || `QT-${enquiryCode} / V1`,
              versionNumber: 1,
              createdDate:
                currentEnquiry.step3Quotation?.createdDate ||
                new Date().toISOString().split('T')[0],
              status:
                currentEnquiry.step3Quotation?.status === 'Approved'
                  ? 'Approved'
                  : currentEnquiry.step3Quotation?.status === 'Sent'
                  ? 'Sent'
                  : 'Draft',
              items: fallbackStep3Items,
              taxPercent: currentEnquiry.step3Quotation?.taxPercent || 0,
              discountAmount: currentEnquiry.step3Quotation?.discountAmount || 0,
              plantsAmount: fallbackSummary.plantsTotal,
              potsAmount: fallbackSummary.potsTotal,
              soilFertilizersAmount: fallbackSummary.materialsTotal,
              labourInstallationAmount: fallbackSummary.labourTotal,
              transportOtherAmount: fallbackSummary.transportTotal,
              subtotal: fallbackSummary.subtotal,
              taxAmount: fallbackSummary.taxAmount,
              grandTotal: fallbackSummary.totalQuotation,
              isLocked: false,
              notes: currentEnquiry.step3Quotation?.clientNotes,
              changeDescription: 'Initial Bill of Quantities & Pricing Estimate',
            };

            const inspectedRev = activeRev || sortedRevs[sortedRevs.length - 1] || fallbackRevision;
            const inspectedRevItems = inspectedRev.items || [];
            const liveSummary = calculateQuotationSummary(
              inspectedRevItems,
              inspectedRev.taxPercent || 0,
              inspectedRev.discountAmount || 0
            );
            const availableSyncProducts = (currentEnquiry.productSelections || []).filter(
              (p) =>
                !inspectedRevItems.some(
                  (it) => it.name.trim().toLowerCase() === p.name.trim().toLowerCase()
                )
            );

            const applyCatalogMatchToBoqAdd = (nameVal: string) => {
              setBoqItemName(nameVal);
              const matched = findCatalogProduct(workspaceCatalog, nameVal);
              if (matched) {
                setBoqItemCategory(matched.category);
                setBoqItemSpec(matched.spec || '');
                setBoqItemSize(matched.size || '');
                setBoqItemColor(matched.color && matched.color !== '—' ? matched.color : '');
                setBoqItemVariety(matched.variety || '');
                setBoqItemUnit(matched.unit || 'Nos');
                setBoqItemRate(Number(matched.unitPrice) || 0);
              }
            };

            const renderInlineBoqAddRow = () => (
              <tr className="bg-[#FAF8F4] border-y border-[#D7E8DD]">
                <td className="py-2.5 px-3 text-[11px] font-mono font-bold text-[#17593A] align-top pt-3.5">+</td>
                <td className="py-2.5 px-3 min-w-[220px] space-y-1.5 align-top">
                  <select
                    value=""
                    onChange={(e) => {
                      const found = workspaceCatalog.find((c) => c.id === e.target.value);
                      if (found) applyCatalogMatchToBoqAdd(found.name);
                    }}
                    className="w-full text-[11px] font-semibold py-1 px-2 rounded-lg bg-[#E9F4ED] border border-[#CBE4D4] text-[#143D2B]"
                  >
                    <option value="">Dynamic catalog pick (auto-fills specs &amp; rate)...</option>
                    {workspaceCatalog.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.name} · {formatCurrency(prod.unitPrice, currency)}/{prod.unit}
                      </option>
                    ))}
                  </select>
                  <input
                    ref={boqItemInputRef}
                    type="text"
                    list="boq-product-catalog"
                    value={boqItemName}
                    onChange={(e) => applyCatalogMatchToBoqAdd(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveBoqInlineItem(inspectedRev, true);
                      } else if (e.key === 'Escape') {
                        setBoqInsertAfterIdx(null);
                      }
                    }}
                    placeholder="Product / plant / service name..."
                    className="w-full text-xs font-semibold py-1.5 px-2.5 rounded-lg bg-white border border-[#CBE4D4] text-[#1E2522] focus:outline-none focus:border-[#143D2B]"
                  />
                  <input
                    type="text"
                    value={boqItemSpec}
                    onChange={(e) => setBoqItemSpec(e.target.value)}
                    placeholder="Specification / notes (optional)"
                    className="w-full text-[11px] py-1 px-2.5 rounded-lg bg-white border border-[#EAE5DC] text-[#4B524E] focus:outline-none focus:border-[#143D2B]"
                  />
                  {availableSyncProducts.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap pt-0.5">
                      <span className="text-[10px] font-bold text-[#6B726E]">Quick pick:</span>
                      {availableSyncProducts.slice(0, 4).map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            setBoqItemName(sp.name);
                            setBoqItemSpec(sp.spec || sp.notes || sp.category);
                            setBoqItemCategory(mapProductCategoryToBoqCategory(sp.category));
                            setBoqItemQty(Number(sp.quantity) || 1);
                            setBoqItemUnit(sp.unit || 'Nos');
                            setBoqItemRate(Number(sp.estimatedRate) || 0);
                          }}
                          className="px-2 py-0.5 rounded-full bg-[#E9F4ED] hover:bg-black text-[#17593A] hover:text-white text-[10px] font-bold transition-colors cursor-pointer"
                        >
                          + {sp.name}
                        </button>
                      ))}
                    </div>
                  )}
                </td>
                <td className="py-2.5 px-3 align-top whitespace-nowrap">
                  <select
                    value={boqItemCategory}
                    onChange={(e) => setBoqItemCategory(e.target.value as QuotationLineItem['category'])}
                    className="text-xs py-1.5 pl-2.5 pr-9 min-w-[118px] rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                  >
                    <option value="plants">Plants</option>
                    <option value="pots">Pots</option>
                    <option value="materials">Materials</option>
                    <option value="labour">Labour</option>
                    <option value="transport">Transport</option>
                  </select>
                </td>
                <td className="py-2.5 px-3 align-top min-w-[195px] space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-[#6B726E] w-11 shrink-0">Size</span>
                    <input
                      type="text"
                      list="boq-size-presets"
                      value={boqItemSize}
                      onChange={(e) => setBoqItemSize(e.target.value)}
                      placeholder="e.g. 3-4 ft / 12&quot;"
                      className="w-full text-[11px] py-1 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522] focus:outline-none focus:border-[#143D2B]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-[#6B726E] w-11 shrink-0">Color</span>
                    <input
                      type="text"
                      list="boq-color-presets"
                      value={boqItemColor}
                      onChange={(e) => setBoqItemColor(e.target.value)}
                      placeholder="e.g. Terracotta"
                      className="w-full text-[11px] py-1 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522] focus:outline-none focus:border-[#143D2B]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-[#6B726E] w-11 shrink-0">Variety</span>
                    <input
                      type="text"
                      list="boq-variety-presets"
                      value={boqItemVariety}
                      onChange={(e) => setBoqItemVariety(e.target.value)}
                      placeholder="e.g. Dwarf / Hybrid"
                      className="w-full text-[11px] py-1 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522] focus:outline-none focus:border-[#143D2B]"
                    />
                  </div>
                </td>
                <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-1">
                    <input
                      type="number"
                      min={1}
                      value={boqItemQty}
                      onChange={(e) => setBoqItemQty(Number(e.target.value) || 0)}
                      className="w-16 text-xs text-right tabular-nums py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                    />
                    <input
                      type="text"
                      value={boqItemUnit}
                      onChange={(e) => setBoqItemUnit(e.target.value)}
                      placeholder="Nos"
                      className="w-14 text-xs py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                    />
                  </div>
                </td>
                <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-1">
                    <input
                      type="number"
                      min={0}
                      value={boqItemRate}
                      onChange={(e) => setBoqItemRate(Number(e.target.value) || 0)}
                      className="w-20 text-xs text-right tabular-nums py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        openCalculator({
                          layout: 'pricing',
                          buyingPrice: Number(boqItemRate) || 0,
                          itemName: boqItemName.trim() || 'Quotation Item',
                          unit: boqItemUnit || 'Nos',
                          onApplyPrice: (price) => setBoqItemRate(price),
                        })
                      }
                      title="Calculate rate with GST & markup"
                      className="w-7 h-7 rounded-lg bg-white hover:bg-black text-[#4B524E] hover:text-white border border-[#EAE5DC] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
                <td className="py-2.5 px-3 text-right align-top tabular-nums font-extrabold text-[#17593A] whitespace-nowrap pt-4">
                  {formatCurrency((Number(boqItemQty) || 0) * (Number(boqItemRate) || 0), currency)}
                </td>
                <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSaveBoqInlineItem(inspectedRev, true)}
                      title="Save & add next product"
                      className="h-7 px-2.5 rounded-lg bg-black hover:bg-[#1E1E1E] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Next</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveBoqInlineItem(inspectedRev, false)}
                      title="Save & finish"
                      className="w-7 h-7 rounded-lg bg-[#E2F2E8] hover:bg-[#143D2B] text-[#143D2B] hover:text-white border border-[#CBE4D4] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBoqInsertAfterIdx(null)}
                      title="Cancel"
                      className="w-7 h-7 rounded-lg bg-white hover:bg-[#FCEAEA] text-[#6B726E] hover:text-[#9B3B3B] border border-[#EAE5DC] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );

            return (
              <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-[#F1EDE5] flex-wrap gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#1E2522]">
                      5. Quotation Revisions & Approved Quote
                    </h2>
                    <p className="text-xs text-[#6B726E] mt-0.5">
                      Review quotation revisions, dynamically add or edit products in the BOQ & download PDFs
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleCreateNewRevision}
                      className="px-3.5 py-1.5 rounded-full bg-[#E9F4ED] hover:bg-[#DDF0E4] text-[#17593A] border border-[#CBE4D4] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Revision</span>
                    </button>
                    {revisions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setShowCompareModal(true)}
                        className="px-3.5 py-1.5 rounded-full bg-[#EFEBFB] hover:bg-[#DFD8F7] text-[#42307D] border border-[#DFD8F7] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Scale className="w-3.5 h-3.5 text-[#42307D]" />
                        <span>Compare Revisions</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowSendModal(true)}
                      className="px-4 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Quote</span>
                    </button>
                  </div>
                </div>

                {/* Approved Quotation Highlight */}
                {approvedRev ? (
                  <div className="p-4 sm:p-5 rounded-[20px] bg-[#E9F4ED] border border-[#CBE4D4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#143D2B]">
                          <ShieldCheck className="w-4 h-4" />
                          <span>Approved Quotation</span>
                        </span>
                        <span className="font-mono text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-black text-white">
                          {approvedRev.revisionCode}
                        </span>
                      </div>
                      <div className="text-2xl font-extrabold text-[#123825] tabular-nums">
                        {formatCurrency(approvedRev.grandTotal, currency)}
                      </div>
                      <p className="text-xs text-[#2A5C43]">
                        Approved by <strong className="font-bold">{approvedRev.approvedByName || client.clientName}</strong>
                        {approvedRev.approvedDate ? ` on ${approvedRev.approvedDate}` : ''}
                        {approvedRev.approvalReferencePo ? ` · Ref ${approvedRev.approvalReferencePo}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setSelectedRevisionId(approvedRev.id)}
                        className="px-3.5 py-2 rounded-full bg-white hover:bg-[#FAF8F4] text-[#143D2B] border border-[#CBE4D4] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Approved BOQ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const projectForPdf: LandscapingProject = {
                            ...currentEnquiry,
                            step3Quotation: {
                              ...currentEnquiry.step3Quotation,
                              quotationNumber: approvedRev.revisionCode,
                              createdDate: approvedRev.createdDate,
                              items: approvedRev.items || currentEnquiry.step3Quotation.items,
                              taxPercent: approvedRev.taxPercent,
                              discountAmount: approvedRev.discountAmount,
                              status: 'Approved',
                            },
                          };
                          PdfQuotationService.downloadQuotationPdf(projectForPdf);
                        }}
                        className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Approved PDF</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-[20px] bg-[#FCF3E1]/60 border border-[#F3E5C8] flex items-center justify-between gap-3 flex-wrap text-xs">
                    <div className="flex items-center gap-2 text-[#7A5108] font-bold">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>No quotation revision has been approved yet. Select a revision below and click Approve once confirmed by client.</span>
                    </div>
                  </div>
                )}

                {/* Revision Cards List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sortedRevs.map((rev, idx) => {
                    const isSelected = rev.id === inspectedRev.id;
                    const isApproved = rev.status === 'Approved';
                    return (
                      <div
                        key={rev.id}
                        className={`p-4 rounded-[20px] border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#143D2B] bg-[#E9F4ED]/60 shadow-2xs'
                            : 'border-[#EAE5DC] hover:border-[#D0C8BA] bg-[#FAF8F4]'
                        }`}
                        onClick={() => setSelectedRevisionId(rev.id)}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-extrabold text-[#143D2B]">
                              {rev.revisionCode}
                            </span>
                            <span className="text-[11px] font-bold text-[#6B726E]">
                              V{rev.versionNumber || idx + 1}
                            </span>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              isApproved
                                ? 'bg-black text-white'
                                : rev.status === 'Superseded'
                                ? 'bg-[#F7F3EC] text-[#6B726E]'
                                : 'bg-[#E9F2FC] text-[#184B8C]'
                            }`}
                          >
                            {rev.status}
                          </span>
                        </div>

                        <div className="text-xl font-extrabold tabular-nums text-[#1E2522] mt-2">
                          {formatCurrency(rev.grandTotal, currency)}
                        </div>

                        <p className="text-[11px] text-[#6B726E] mt-1 line-clamp-2">
                          {rev.changeDescription || rev.notes || 'Initial landscape development proposal.'}
                        </p>

                        <div className="mt-3 pt-3 border-t border-[#EAE5DC] flex items-center justify-between gap-2 flex-wrap text-[11px]">
                          <span className="text-[#6B726E]">
                            Created: {rev.createdDate} · {(rev.items || []).length} items
                          </span>
                          <div className="flex items-center gap-2">
                            <EditActionButton
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingRevision({ ...rev });
                              }}
                              title="Edit quotation revision"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDuplicateRevision(rev);
                              }}
                              className="text-[#4B524E] hover:text-black font-bold flex items-center gap-1 cursor-pointer"
                              title="Duplicate revision to optimize price"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Duplicate</span>
                            </button>
                            {!isApproved && (
                              <DeleteActionButton
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteConfirmRevision(rev);
                                }}
                                title="Delete revision"
                              />
                            )}
                            {!isApproved && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkRevisionApproved(rev);
                                }}
                                className="text-[#17593A] hover:text-black font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>Approve</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Inline Selected Revision BOQ & Cost Breakdown Inspector (Dynamic Add/Edit Products) */}
                <div className="pt-5 border-t border-[#F1EDE5] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-wrap">
                    <div>
                      <h3 className="text-base font-extrabold text-[#1E2522] flex items-center gap-2 flex-wrap">
                        <span>Revision Details · {inspectedRev.revisionCode}</span>
                        <span className="text-xs font-bold text-[#6B726E]">
                          (Version {inspectedRev.versionNumber || 1})
                        </span>
                      </h3>
                      <p className="text-xs text-[#6B726E] mt-0.5">
                        {inspectedRev.changeDescription || inspectedRev.notes || 'Itemized Bill of Quantities breakdown — add or edit products directly'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {sortedRevs.length > 1 && (
                        <div className="flex items-center gap-1 p-1 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl overflow-x-auto">
                          {sortedRevs.map((r, idx) => {
                            const activeTab = r.id === inspectedRev.id;
                            return (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => setSelectedRevisionId(r.id)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                  activeTab
                                    ? 'bg-black text-white'
                                    : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-white'
                                }`}
                              >
                                V{r.versionNumber || idx + 1} · {formatCurrency(r.grandTotal, currency)}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {(currentEnquiry.productSelections || []).length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleSyncProductsToRevision(inspectedRev)}
                          title="Import items from Step 4 (Plants & Turf) into this revision"
                          className="px-3.5 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#F1EDE5] text-[#17593A] border border-[#CBE4D4] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>
                            Import Plants &amp; Turf
                            {availableSyncProducts.length > 0 ? ` (${availableSyncProducts.length})` : ''}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          handleOpenBoqAddAfter(
                            inspectedRevItems.length - 1,
                            inspectedRevItems[inspectedRevItems.length - 1]
                          )
                        }
                        className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Product</span>
                      </button>

                      <PdfActionButton
                        size="lg"
                        onClick={() => {
                          const projectForPdf: LandscapingProject = {
                            ...currentEnquiry,
                            step3Quotation: {
                              ...currentEnquiry.step3Quotation,
                              quotationNumber: inspectedRev.revisionCode,
                              createdDate: inspectedRev.createdDate,
                              items: inspectedRevItems,
                              taxPercent: inspectedRev.taxPercent,
                              discountAmount: inspectedRev.discountAmount,
                              status:
                                inspectedRev.status === 'Approved'
                                  ? 'Approved'
                                  : inspectedRev.status === 'Rejected'
                                  ? 'Rejected'
                                  : 'Sent',
                            },
                          };
                          PdfQuotationService.downloadQuotationPdf(projectForPdf);
                        }}
                        title="Download PDF"
                      />
                    </div>
                  </div>

                  {/* Category Breakdown Strip (Dynamically derived from live BOQ items) */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {[
                      { label: 'Plants & Flora', value: liveSummary.plantsTotal },
                      { label: 'Pots & Planters', value: liveSummary.potsTotal },
                      { label: 'Soil & Materials', value: liveSummary.materialsTotal },
                      { label: 'Labour & Crew', value: liveSummary.labourTotal },
                      { label: 'Transport & Other', value: liveSummary.transportTotal },
                    ].map((cat) => (
                      <div key={cat.label} className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC]">
                        <span className="text-[11px] font-semibold text-[#6B726E] block truncate">
                          {cat.label}
                        </span>
                        <span className="text-sm font-extrabold text-[#1E2522] tabular-nums mt-0.5 block">
                          {formatCurrency(cat.value || 0, currency)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Presets for Size, Color & Variety in BOQ */}
                  <datalist id="boq-size-presets">
                    <option value="6 inch" />
                    <option value="10 inch" />
                    <option value="12 inch" />
                    <option value="18 inch" />
                    <option value="2-3 ft" />
                    <option value="4-6 ft" />
                    <option value="6-8 ft" />
                    <option value="25 kg Bag" />
                    <option value="50 mm" />
                  </datalist>
                  <datalist id="boq-color-presets">
                    <option value="Natural Green" />
                    <option value="Variegated Green" />
                    <option value="Terracotta" />
                    <option value="Matte Black" />
                    <option value="Stone Grey" />
                    <option value="Ivory White" />
                    <option value="River Brown" />
                    <option value="Red Laterite" />
                  </datalist>
                  <datalist id="boq-variety-presets">
                    <option value="Bermuda Selection 1" />
                    <option value="Mexican Grass" />
                    <option value="Korean Carpet" />
                    <option value="Areca Golden Cane" />
                    <option value="Foxtail Palm" />
                    <option value="Ficus Panda" />
                    <option value="FRP Planter" />
                    <option value="Ceramic Glazed" />
                  </datalist>
                  <datalist id="boq-product-catalog">
                    {workspaceCatalog.map((prod) => (
                      <option key={prod.id} value={prod.name} />
                    ))}
                  </datalist>

                  {/* BOQ Line Items Table */}
                  <div className="rounded-2xl border border-[#EAE5DC] overflow-hidden">
                    <div className="overflow-x-auto no-scrollbar">
                      <table className="w-full text-left border-collapse min-w-[920px]">
                        <thead>
                          <tr className="bg-[#FAF8F4] border-b border-[#EAE5DC] text-[11px] font-bold text-[#6B726E]">
                            <th className="py-2.5 px-3 w-10">#</th>
                            <th className="py-2.5 px-3">Item &amp; Specification</th>
                            <th className="py-2.5 px-3">Category</th>
                            <th className="py-2.5 px-3">Size / Color / Variety</th>
                            <th className="py-2.5 px-3 text-right">Qty &amp; Unit</th>
                            <th className="py-2.5 px-3 text-right">Rate</th>
                            <th className="py-2.5 px-3 text-right">Total</th>
                            <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EDE5] text-xs">
                          {inspectedRevItems.length === 0 && boqInsertAfterIdx === null ? (
                            <tr>
                              <td colSpan={8} className="py-6 text-center text-[#6B726E] space-y-2">
                                <p>No itemized BOQ lines recorded for this revision yet.</p>
                                <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenBoqAddAfter(-1)}
                                    className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Add First Product</span>
                                  </button>
                                  {(currentEnquiry.productSelections || []).length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => handleSyncProductsToRevision(inspectedRev)}
                                      className="px-3.5 py-1.5 rounded-full bg-[#E9F4ED] hover:bg-[#DDF0E4] text-[#17593A] border border-[#CBE4D4] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <Layers className="w-3.5 h-3.5" />
                                      <span>Import from Plants &amp; Turf ({(currentEnquiry.productSelections || []).length})</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ) : (
                            <>
                              {boqInsertAfterIdx === -1 && renderInlineBoqAddRow()}
                              {inspectedRevItems.map((item, idx) => {
                                const isEditingThisRow = editBoqDraft?.id === item.id;
                                return (
                                  <React.Fragment key={item.id || idx}>
                                    {isEditingThisRow && editBoqDraft ? (
                                      <tr className="bg-[#FCF3E1]/40 border-y border-[#F0D8A8]">
                                        <td className="py-2.5 px-3 tabular-nums text-[#6B726E] font-semibold align-top pt-3.5">
                                          {idx + 1}
                                        </td>
                                        <td className="py-2.5 px-3 min-w-[190px] space-y-1 align-top">
                                          <input
                                            type="text"
                                            list="boq-product-catalog"
                                            value={editBoqDraft.name}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              const matched = findCatalogProduct(workspaceCatalog, val);
                                              if (matched) {
                                                setEditBoqDraft({
                                                  ...editBoqDraft,
                                                  name: matched.name,
                                                  category: matched.category,
                                                  spec: matched.spec || editBoqDraft.spec,
                                                  size: matched.size || editBoqDraft.size,
                                                  color:
                                                    matched.color && matched.color !== '—'
                                                      ? matched.color
                                                      : editBoqDraft.color,
                                                  variety: matched.variety || editBoqDraft.variety,
                                                  unit: matched.unit || editBoqDraft.unit,
                                                  unitPrice: Number(matched.unitPrice) || editBoqDraft.unitPrice,
                                                });
                                              } else {
                                                setEditBoqDraft({ ...editBoqDraft, name: val });
                                              }
                                            }}
                                            className="w-full text-xs font-bold py-1.5 px-2.5 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                          />
                                          <input
                                            type="text"
                                            value={editBoqDraft.spec}
                                            onChange={(e) =>
                                              setEditBoqDraft({ ...editBoqDraft, spec: e.target.value })
                                            }
                                            placeholder="Spec / notes"
                                            className="w-full text-[11px] py-1 px-2.5 rounded-lg bg-white border border-[#EAE5DC] text-[#4B524E]"
                                          />
                                        </td>
                                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                                          <select
                                            value={editBoqDraft.category}
                                            onChange={(e) =>
                                              setEditBoqDraft({
                                                ...editBoqDraft,
                                                category: e.target.value as QuotationLineItem['category'],
                                              })
                                            }
                                            className="text-xs py-1.5 pl-2.5 pr-9 min-w-[118px] rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                          >
                                            <option value="plants">Plants</option>
                                            <option value="pots">Pots</option>
                                            <option value="materials">Materials</option>
                                            <option value="labour">Labour</option>
                                            <option value="transport">Transport</option>
                                          </select>
                                        </td>
                                        <td className="py-2.5 px-3 align-top min-w-[195px] space-y-1">
                                          <div className="flex items-center gap-1.5">
                                            <span className="text-[10px] font-bold text-[#6B726E] w-11 shrink-0">Size</span>
                                            <input
                                              type="text"
                                              list="boq-size-presets"
                                              value={editBoqDraft.size || ''}
                                              onChange={(e) =>
                                                setEditBoqDraft({ ...editBoqDraft, size: e.target.value })
                                              }
                                              placeholder="e.g. 3-4 ft"
                                              className="w-full text-[11px] py-1 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                            />
                                          </div>
                                          <div className="flex items-center gap-1.5">
                                            <span className="text-[10px] font-bold text-[#6B726E] w-11 shrink-0">Color</span>
                                            <input
                                              type="text"
                                              list="boq-color-presets"
                                              value={editBoqDraft.color || ''}
                                              onChange={(e) =>
                                                setEditBoqDraft({ ...editBoqDraft, color: e.target.value })
                                              }
                                              placeholder="e.g. Terracotta"
                                              className="w-full text-[11px] py-1 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                            />
                                          </div>
                                          <div className="flex items-center gap-1.5">
                                            <span className="text-[10px] font-bold text-[#6B726E] w-11 shrink-0">Variety</span>
                                            <input
                                              type="text"
                                              list="boq-variety-presets"
                                              value={editBoqDraft.variety || ''}
                                              onChange={(e) =>
                                                setEditBoqDraft({ ...editBoqDraft, variety: e.target.value })
                                              }
                                              placeholder="e.g. Dwarf"
                                              className="w-full text-[11px] py-1 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                            />
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                                          <div className="inline-flex items-center justify-end gap-1">
                                            <input
                                              type="number"
                                              min={0}
                                              value={editBoqDraft.quantity}
                                              onChange={(e) =>
                                                setEditBoqDraft({
                                                  ...editBoqDraft,
                                                  quantity: Number(e.target.value) || 0,
                                                })
                                              }
                                              className="w-16 text-xs text-right tabular-nums py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC]"
                                            />
                                            <input
                                              type="text"
                                              value={editBoqDraft.unit}
                                              onChange={(e) =>
                                                setEditBoqDraft({ ...editBoqDraft, unit: e.target.value })
                                              }
                                              className="w-14 text-xs py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC]"
                                            />
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                                          <div className="inline-flex items-center justify-end gap-1">
                                            <input
                                              type="number"
                                              min={0}
                                              value={editBoqDraft.unitPrice}
                                              onChange={(e) =>
                                                setEditBoqDraft({
                                                  ...editBoqDraft,
                                                  unitPrice: Number(e.target.value) || 0,
                                                })
                                              }
                                              className="w-20 text-xs text-right tabular-nums py-1.5 px-2 rounded-lg bg-white border border-[#EAE5DC]"
                                            />
                                            <button
                                              type="button"
                                              onClick={() =>
                                                openCalculator({
                                                  layout: 'pricing',
                                                  buyingPrice: Number(editBoqDraft.unitPrice) || 0,
                                                  itemName: editBoqDraft.name,
                                                  unit: editBoqDraft.unit,
                                                  onApplyPrice: (price) =>
                                                    setEditBoqDraft((prev) =>
                                                      prev ? { ...prev, unitPrice: price } : null
                                                    ),
                                                })
                                              }
                                              title="Calculate rate"
                                              className="w-7 h-7 rounded-lg bg-white hover:bg-black text-[#4B524E] hover:text-white border border-[#EAE5DC] flex items-center justify-center cursor-pointer"
                                            >
                                              <Calculator className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-3 text-right align-top tabular-nums font-extrabold text-[#1E2522] whitespace-nowrap pt-4">
                                          {formatCurrency(
                                            (Number(editBoqDraft.quantity) || 0) *
                                              (Number(editBoqDraft.unitPrice) || 0),
                                            currency
                                          )}
                                        </td>
                                        <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                                          <div className="inline-flex items-center justify-end gap-1.5">
                                            <button
                                              type="button"
                                              onClick={() => handleSaveEditBoqRow(inspectedRev)}
                                              title="Save line item"
                                              className="w-7 h-7 rounded-lg bg-black hover:bg-[#1E1E1E] text-white flex items-center justify-center cursor-pointer"
                                            >
                                              <Check className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setEditBoqDraft(null)}
                                              title="Cancel edit"
                                              className="w-7 h-7 rounded-lg bg-white hover:bg-[#FCEAEA] text-[#6B726E] hover:text-[#9B3B3B] border border-[#EAE5DC] flex items-center justify-center cursor-pointer"
                                            >
                                              <X className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    ) : (
                                      <tr className="hover:bg-[#FAF8F4]/70">
                                        <td className="py-3 px-3 tabular-nums text-[#6B726E] font-semibold">
                                          {idx + 1}
                                        </td>
                                        <td className="py-3 px-3">
                                          <div className="font-bold text-[#1E2522]">{item.name}</div>
                                          {item.spec && (
                                            <div className="text-[11px] text-[#6B726E] mt-0.5">{item.spec}</div>
                                          )}
                                        </td>
                                        <td className="py-3 px-3 capitalize text-[#4B524E] font-medium whitespace-nowrap">
                                          {item.category}
                                        </td>
                                        <td className="py-3 px-3">
                                          {item.size || item.color || item.variety ? (
                                            <div className="flex flex-wrap items-center gap-1">
                                              {item.size && (
                                                <span className="px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[10px] font-semibold text-[#1E2522] whitespace-nowrap">
                                                  Size: {item.size}
                                                </span>
                                              )}
                                              {item.color && (
                                                <span className="px-2 py-0.5 rounded-full bg-[#FCF3E1]/70 border border-[#F0D8A8] text-[10px] font-semibold text-[#6B4E1B] whitespace-nowrap">
                                                  Color: {item.color}
                                                </span>
                                              )}
                                              {item.variety && (
                                                <span className="px-2 py-0.5 rounded-full bg-[#E9F4ED] border border-[#CBE4D4] text-[10px] font-semibold text-[#17593A] whitespace-nowrap">
                                                  Variety: {item.variety}
                                                </span>
                                              )}
                                            </div>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setBoqInsertAfterIdx(null);
                                                setEditBoqDraft({ ...item });
                                              }}
                                              className="text-[11px] font-semibold text-[#6B726E] hover:text-[#17593A] underline decoration-dotted cursor-pointer whitespace-nowrap"
                                              title="Add size, color or variety"
                                            >
                                              + Size / Color / Variety
                                            </button>
                                          )}
                                        </td>
                                        <td className="py-3 px-3 text-right tabular-nums text-[#4B524E] whitespace-nowrap">
                                          {item.quantity} {item.unit}
                                        </td>
                                        <td className="py-3 px-3 text-right tabular-nums text-[#4B524E] whitespace-nowrap">
                                          {formatCurrency(item.unitPrice, currency)}
                                        </td>
                                        <td className="py-3 px-3 text-right tabular-nums font-extrabold text-[#1E2522] whitespace-nowrap">
                                          {formatCurrency(item.total, currency)}
                                        </td>
                                        <td className="py-3 px-3 text-right whitespace-nowrap">
                                          <div className="inline-flex items-center justify-end gap-1.5">
                                            <button
                                              type="button"
                                              onClick={() => handleOpenBoqAddAfter(idx, item)}
                                              title="Add product below this line"
                                              aria-label={`Add product after ${item.name}`}
                                              className="w-7 h-7 rounded-lg bg-[#E9F4ED] hover:bg-black text-[#17593A] hover:text-white border border-[#CBE4D4] flex items-center justify-center transition-colors cursor-pointer"
                                            >
                                              <Plus className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                openCalculator({
                                                  layout: 'pricing',
                                                  buyingPrice: Number(item.unitPrice) || 0,
                                                  itemName: item.name,
                                                  unit: item.unit || 'Nos',
                                                  onApplyPrice: (price) => {
                                                    const nextItems = inspectedRevItems.map((it) =>
                                                      it.id === item.id
                                                        ? {
                                                            ...it,
                                                            unitPrice: price,
                                                            total: (Number(it.quantity) || 0) * price,
                                                          }
                                                        : it
                                                    );
                                                    persistRevisionBoqUpdate(inspectedRev, nextItems);
                                                    showToast(
                                                      `Updated "${item.name}" rate to ${formatCurrency(price, currency)}`,
                                                      'success'
                                                    );
                                                  },
                                                })
                                              }
                                              title="Calculate unit rate"
                                              className="w-7 h-7 rounded-lg bg-[#FAF8F4] hover:bg-black text-[#4B524E] hover:text-white border border-[#EAE5DC] flex items-center justify-center transition-colors cursor-pointer"
                                            >
                                              <Calculator className="w-3.5 h-3.5" />
                                            </button>
                                            <EditActionButton
                                              onClick={() => {
                                                setBoqInsertAfterIdx(null);
                                                setEditBoqDraft({ ...item });
                                              }}
                                              title="Edit BOQ line"
                                            />
                                            <DeleteActionButton
                                              onClick={() => handleDeleteBoqRow(inspectedRev, item)}
                                              title="Remove BOQ line"
                                            />
                                          </div>
                                        </td>
                                      </tr>
                                    )}
                                    {boqInsertAfterIdx === idx && renderInlineBoqAddRow()}
                                  </React.Fragment>
                                );
                              })}
                            </>
                          )}
                        </tbody>
                        <tfoot className="bg-[#FAF8F4] border-t border-[#EAE5DC] text-xs">
                          <tr>
                            <td colSpan={4} className="py-2.5 px-3">
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenBoqAddAfter(
                                    inspectedRevItems.length - 1,
                                    inspectedRevItems[inspectedRevItems.length - 1]
                                  )
                                }
                                className="px-3 py-1.5 rounded-full bg-[#E9F4ED] hover:bg-black text-[#17593A] hover:text-white border border-[#CBE4D4] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Product to BOQ</span>
                              </button>
                            </td>
                            <td colSpan={4} className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center flex-wrap justify-end gap-4">
                                <span className="text-[11px] font-semibold text-[#6B726E]">
                                  Subtotal:{' '}
                                  <strong className="text-[#1E2522] tabular-nums">
                                    {formatCurrency(liveSummary.subtotal, currency)}
                                  </strong>
                                </span>
                                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6B726E]">
                                  <span>GST %</span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={inspectedRev.taxPercent || 0}
                                    onChange={(e) =>
                                      persistRevisionBoqUpdate(inspectedRev, inspectedRevItems, {
                                        taxPercent: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="w-14 text-xs text-right font-bold tabular-nums py-1 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                  />
                                </label>
                                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6B726E]">
                                  <span>Discount</span>
                                  <input
                                    type="number"
                                    min={0}
                                    value={inspectedRev.discountAmount || 0}
                                    onChange={(e) =>
                                      persistRevisionBoqUpdate(inspectedRev, inspectedRevItems, {
                                        discountAmount: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="w-20 text-xs text-right font-bold tabular-nums py-1 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                  />
                                </label>
                              </div>
                            </td>
                          </tr>
                          <tr className="bg-[#E9F4ED]/60 border-t border-[#CBE4D4]">
                            <td colSpan={6} className="py-3 px-3 text-right font-extrabold text-[#143D2B]">
                              Revision Grand Total ({inspectedRev.revisionCode})
                            </td>
                            <td className="py-3 px-3 text-right tabular-nums font-extrabold text-base text-[#143D2B] whitespace-nowrap">
                              {formatCurrency(liveSummary.totalQuotation, currency)}
                            </td>
                            <td className="py-3 px-3 text-right text-[11px] font-semibold text-[#17593A] whitespace-nowrap">
                              {inspectedRevItems.length} item(s)
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  {/* Quotation Products -> Customer Field & All Products -> Separate Billing */}
                  <QuotationCustomerFieldAndExtraBilling
                    project={currentEnquiry}
                    activeRevision={inspectedRev}
                    allRevisions={sortedRevs}
                    allProjects={projects}
                    currency={currency}
                    onSaveProjectUpdates={(patch) =>
                      updateEnquiry({
                        ...currentEnquiry,
                        ...patch,
                        updatedAt: new Date().toISOString().split('T')[0],
                      })
                    }
                    onNotify={(msg) => showToast(msg, 'success')}
                  />
                </div>
              </div>
            );
          })()}

          {/* SECTION 6: CLIENT FOLLOW-UPS */}
          {activeSection === 'follow_ups' && (
            <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
              <div className="pb-4 border-b border-[#F1EDE5]">
                <h2 className="text-lg sm:text-xl font-extrabold text-[#1E2522]">
                  6. Customer Follow-up & Interaction Logs
                </h2>
                <p className="text-xs text-[#6B726E] mt-0.5">
                  Record phone discussions, WhatsApp exchanges and schedule next follow-up dates
                </p>
              </div>

              {/* Add Follow-up Form */}
              <div className="p-4 rounded-[20px] bg-[#FAF8F4] border border-[#EAE5DC] space-y-3">
                <h4 className="text-xs font-extrabold text-[#1E2522] uppercase tracking-wider">
                  Log New Communication
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Channel</label>
                    <select
                      value={newFollowUpType}
                      onChange={(e) => setNewFollowUpType(e.target.value as any)}
                      className="w-full text-xs py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                    >
                      <option value="Phone Call">Phone Call</option>
                      <option value="WhatsApp">WhatsApp Message</option>
                      <option value="Site Meeting">In-person Meeting</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Staff Member</label>
                    <input
                      type="text"
                      value={newFollowUpStaff}
                      onChange={(e) => setNewFollowUpStaff(e.target.value)}
                      placeholder="Account Lead"
                      className="w-full text-xs py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#4B524E] block mb-1">Next Action Date</label>
                    <input
                      type="date"
                      value={newNextActionDate}
                      onChange={(e) => setNewNextActionDate(e.target.value)}
                      className="w-full text-xs py-2 px-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-[11px] font-bold text-[#4B524E] block mb-1">
                      Discussion Summary & Client Feedback
                    </label>
                    <textarea
                      rows={2}
                      value={newFollowUpNote}
                      onChange={(e) => setNewFollowUpNote(e.target.value)}
                      placeholder="e.g. Client requested 5% discount on grass sod laying, will approve next revision."
                      className="w-full text-xs p-3 rounded-xl bg-white border border-[#EAE5DC] text-[#1E2522]"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddFollowUp}
                    className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold cursor-pointer"
                  >
                    Save Follow-up Log
                  </button>
                </div>
              </div>

              {/* Follow-up Timeline */}
              {(currentEnquiry.followUpLogs || []).length === 0 ? (
                <div className="p-6 rounded-[20px] bg-[#FAF8F4] border border-dashed border-[#D8D0C2] text-center text-xs text-[#6B726E]">
                  No follow-up communications logged yet. Use the form above to record the first interaction.
                </div>
              ) : (
                <div className="space-y-3">
                  {(currentEnquiry.followUpLogs || []).map((fu: FollowUpRecord) => (
                    <div key={fu.id} className="p-3.5 rounded-[20px] border border-[#EAE5DC] bg-[#FAF8F4] flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-[#E2F2E8] text-[#143D2B] flex items-center justify-center shrink-0 mt-0.5">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-extrabold text-[#1E2522]">{fu.type}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-[#6B726E] tabular-nums">{fu.date} · {fu.time || '10:00 AM'}</span>
                            <EditActionButton
                              size="sm"
                              onClick={() => setEditingFollowUp({ ...fu })}
                              title="Edit follow-up log"
                            />
                            <DeleteActionButton
                              size="sm"
                              onClick={() => setDeleteConfirmFollowUp(fu)}
                              title="Delete follow-up log"
                            />
                          </div>
                        </div>
                        <p className="text-xs text-[#4B524E] mt-1 leading-relaxed">{fu.discussionNotes}</p>
                        <div className="flex items-center gap-3 flex-wrap mt-1 text-[10px] text-[#6B726E]">
                          <span>Logged by: {fu.staffMember}</span>
                          {fu.nextActionDate && <span>Next action: {fu.nextActionDate}</span>}
                          <span className="px-2 py-0.5 rounded-full bg-white border border-[#EAE5DC] font-semibold text-[#17593A]">
                            {fu.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 7: SUMMARY (STEPS 1–6) & PROJECT CONVERSION */}
          {activeSection === 'convert' && (() => {
            const measurements = currentEnquiry.step2SiteVisit?.measurements;
            const surveyPhotos = currentEnquiry.step2SiteVisit?.photos || [];
            const selectedProducts = currentEnquiry.productSelections || [];
            const selectedProductsTotal = selectedProducts.reduce(
              (sum, p) => sum + (Number(p.quantity) || 0) * (Number(p.estimatedRate) || 0),
              0
            );
            const followUpLogsList = currentEnquiry.followUpLogs || [];
            const sortedSummaryRevs = [...revisions].sort(
              (a, b) => (a.versionNumber || 0) - (b.versionNumber || 0)
            );
            const approvedFinalRev =
              currentEnquiry.lockedApprovedQuotation ||
              sortedSummaryRevs.find((r) => r.status === 'Approved') ||
              null;
            const finalTargetRev =
              approvedFinalRev || sortedSummaryRevs[sortedSummaryRevs.length - 1] || null;
            const completed1To6Count = orderedSteps
              .slice(0, 6)
              .filter((s) => completedStepIds.includes(s.id)).length;

            const downloadRevisionPdf = (revToPrint?: typeof finalTargetRev) => {
              const target = revToPrint || finalTargetRev;
              const projectForPdf: LandscapingProject = target
                ? {
                    ...currentEnquiry,
                    step3Quotation: {
                      ...currentEnquiry.step3Quotation,
                      quotationNumber: target.revisionCode,
                      createdDate: target.createdDate,
                      items:
                        target.items && target.items.length > 0
                          ? target.items
                          : currentEnquiry.step3Quotation.items,
                      taxPercent: target.taxPercent,
                      discountAmount: target.discountAmount,
                      status:
                        target.status === 'Approved'
                          ? 'Approved'
                          : target.status === 'Rejected'
                          ? 'Rejected'
                          : 'Sent',
                    },
                  }
                : currentEnquiry;
              PdfQuotationService.downloadQuotationPdf(projectForPdf);
            };

            return (
              <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F1EDE5]">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#1E2522]">
                      7. Enquiry Summary (Steps 1–6) &amp; Project Conversion
                    </h2>
                    <p className="text-xs text-[#6B726E] mt-0.5">
                      Review all details from Steps 1 to 6, edit any section directly, verify Final &amp; Revised Quotations, and move to Project
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#CBE4D4] text-xs font-extrabold tabular-nums">
                      {completed1To6Count} / 6 Steps Completed
                    </span>
                  </div>
                </div>

                {/* STEPS 1–4 SUMMARY GRID */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* STEP 01 SUMMARY: CUSTOMER PROFILE */}
                  <div className="p-4 sm:p-5 rounded-[22px] bg-[#FAF8F4] border border-[#EAE5DC] space-y-3 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap pb-2.5 border-b border-[#EAE5DC]">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-[#E2F2E8] text-[#185437] text-[10px] font-mono font-extrabold">
                            STEP 01
                          </span>
                          <h3 className="text-sm font-extrabold text-[#1E2522]">Customer Profile</h3>
                          {completedStepIds.includes('customer') && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#17593A]" />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <EditActionButton
                            onClick={handleOpenEditModal}
                            title="Edit customer profile"
                          />
                          <button
                            type="button"
                            onClick={() => handleSelectSection('customer')}
                            className="px-2.5 py-1 rounded-full bg-white hover:bg-black text-[#1E2522] hover:text-white border border-[#EAE5DC] text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            Step 01
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Client Name</span>
                          <span className="font-extrabold text-[#1E2522]">{client.clientName || '—'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Phone</span>
                          <span className="font-bold text-[#1E2522] tabular-nums">{client.phone || '—'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Email</span>
                          <span className="font-semibold text-[#4B524E] truncate block">{client.email || 'Not provided'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">City &amp; Type</span>
                          <span className="font-semibold text-[#1E2522]">
                            {client.city || '—'} · {client.clientType || 'Landscape Site'}
                          </span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Site Address</span>
                          <span className="font-semibold text-[#1E2522]">{client.siteAddress || 'Not provided'}</span>
                        </div>
                        {(currentEnquiry.enquirySubtitle || client.notes) && (
                          <div className="sm:col-span-2 p-2.5 rounded-xl bg-white border border-[#EAE5DC]">
                            <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Scope Notes</span>
                            <p className="text-[11px] text-[#4B524E] mt-0.5 line-clamp-2">
                              {currentEnquiry.enquirySubtitle || client.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* STEP 03 SUMMARY: SCOPE & SPECS */}
                  <div className="p-4 sm:p-5 rounded-[22px] bg-[#FAF8F4] border border-[#EAE5DC] space-y-3 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap pb-2.5 border-b border-[#EAE5DC]">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-[#E9F2FC] text-[#1B4D7E] text-[10px] font-mono font-extrabold">
                            STEP 03
                          </span>
                          <h3 className="text-sm font-extrabold text-[#1E2522]">Scope &amp; Site Specs</h3>
                          {completedStepIds.includes('requirements') && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#17593A]" />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <EditActionButton
                            onClick={handleOpenSpecsModal}
                            title="Edit scope & site specifications"
                          />
                          <button
                            type="button"
                            onClick={() => handleSelectSection('requirements')}
                            className="px-2.5 py-1 rounded-full bg-white hover:bg-black text-[#1E2522] hover:text-white border border-[#EAE5DC] text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            Step 03
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Plot Size</span>
                          <span className="font-extrabold text-[#1E2522] tabular-nums">
                            {measurements?.totalPlotAreaSqFt ? `${measurements.totalPlotAreaSqFt} sq ft` : 'Not measured'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Proposed Lawn</span>
                          <span className="font-extrabold text-[#17593A] tabular-nums">
                            {client.turfRequirement?.lawnAreaSqFt ?? measurements?.lawnAreaSqFt ?? 0} sq ft
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Slope</span>
                          <span className="font-semibold text-[#1E2522]">{measurements?.slopeGrading || 'Flat'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Soil Type</span>
                          <span className="font-semibold text-[#1E2522]">{measurements?.soilType || 'Red Loam Soil'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Sunlight</span>
                          <span className="font-semibold text-[#1E2522] truncate block">
                            {measurements?.sunlightExposure || 'Full Direct Sun'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Water Source</span>
                          <span className="font-semibold text-[#1E2522]">{measurements?.waterSource || 'Deep Borewell'}</span>
                        </div>
                        <div className="col-span-2 sm:col-span-3 p-2.5 rounded-xl bg-white border border-[#EAE5DC] flex items-center justify-between gap-2 flex-wrap">
                          <div>
                            <span className="text-[10px] font-bold text-[#6B726E] uppercase block">Selected Turf Variety</span>
                            <span className="font-extrabold text-[#1E2522]">
                              {client.turfRequirement?.varietyName || 'Not specified'}
                            </span>
                          </div>
                          {client.turfRequirement?.pricePerSqFt ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] text-[11px] font-extrabold tabular-nums">
                              {formatCurrency(client.turfRequirement.pricePerSqFt, currency)} / sq ft
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* STEP 02 SUMMARY: VISITS & PHOTOS */}
                  <div className="p-4 sm:p-5 rounded-[22px] bg-[#FAF8F4] border border-[#EAE5DC] space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap pb-2.5 border-b border-[#EAE5DC]">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-[#FCF3E1] text-[#6B4E1B] text-[10px] font-mono font-extrabold">
                          STEP 02
                        </span>
                        <h3 className="text-sm font-extrabold text-[#1E2522]">
                          Visits &amp; Photos ({siteVisitsList.length} visits · {surveyPhotos.length} photos)
                        </h3>
                        {completedStepIds.includes('site_visits') && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#17593A]" />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectSection('site_visits')}
                        className="px-2.5 py-1 rounded-full bg-white hover:bg-black text-[#1E2522] hover:text-white border border-[#EAE5DC] text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit in Step 02</span>
                      </button>
                    </div>

                    {siteVisitsList.length === 0 ? (
                      <p className="text-xs text-[#6B726E] bg-white border border-dashed border-[#D8D0C2] rounded-xl p-3 text-center">
                        No site visits recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
                        {siteVisitsList.map((sv, idx) => (
                          <div
                            key={sv.id || idx}
                            className="p-2.5 rounded-xl bg-white border border-[#EAE5DC] flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-[#1E2522] flex items-center gap-1.5 flex-wrap">
                                <span>Visit #{sv.visitNumber || idx + 1}</span>
                                <span className="text-[#6B726E] font-medium tabular-nums">· {sv.visitDate}</span>
                                <span className="text-[#4B524E] font-semibold">· {sv.staffMember}</span>
                              </div>
                              <div className="text-[11px] text-[#6B726E] mt-0.5 tabular-nums">
                                {sv.chargeableDistanceKm || 0} km · Fee:{' '}
                                <strong className="text-[#1E2522]">
                                  {formatCurrency(sv.totalCharge || 0, currency)}
                                </strong>{' '}
                                · Collected:{' '}
                                <strong className="text-[#17593A]">
                                  {formatCurrency(sv.amountCollected || 0, currency)}
                                </strong>
                              </div>
                            </div>
                            <EditActionButton
                              size="sm"
                              onClick={() => setEditingVisit({ ...sv })}
                              title={`Edit Visit #${sv.visitNumber || idx + 1}`}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {surveyPhotos.length > 0 && (
                      <div className="pt-1">
                        <span className="text-[10px] font-bold text-[#6B726E] uppercase block mb-1.5">
                          Site Survey Photos ({surveyPhotos.length})
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {surveyPhotos.map((photo, idx) => (
                            <div
                              key={photo.id || idx}
                              className="p-2 rounded-xl bg-white border border-[#EAE5DC] flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {photo.dataUrl ? (
                                  <img
                                    src={photo.dataUrl}
                                    alt={photo.title}
                                    className="w-8 h-8 rounded-lg object-cover shrink-0"
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded-lg bg-[#FAF8F4] flex items-center justify-center shrink-0">
                                    <Camera className="w-3.5 h-3.5 text-[#6B726E]" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="text-[11px] font-bold text-[#1E2522] truncate">
                                    {photo.title}
                                  </div>
                                  <div className="text-[10px] text-[#6B726E] truncate">
                                    {photo.category}
                                  </div>
                                </div>
                              </div>
                              <EditActionButton
                                size="sm"
                                onClick={() => setEditingPhoto({ ...photo })}
                                title={`Edit photo ${photo.title}`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* STEP 04 SUMMARY: PLANTS & TURF (MATERIAL SELECTIONS) */}
                  <div className="p-4 sm:p-5 rounded-[22px] bg-[#FAF8F4] border border-[#EAE5DC] space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap pb-2.5 border-b border-[#EAE5DC]">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-[#FCECE2] text-[#7A3B1E] text-[10px] font-mono font-extrabold">
                          STEP 04
                        </span>
                        <h3 className="text-sm font-extrabold text-[#1E2522]">
                          Plants &amp; Turf ({selectedProducts.length} items)
                        </h3>
                        {completedStepIds.includes('product_selection') && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#17593A]" />
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-[#143D2B] tabular-nums">
                          {formatCurrency(selectedProductsTotal, currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectSection('product_selection')}
                          className="px-2.5 py-1 rounded-full bg-white hover:bg-black text-[#1E2522] hover:text-white border border-[#EAE5DC] text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit in Step 04</span>
                        </button>
                      </div>
                    </div>

                    {selectedProducts.length === 0 ? (
                      <p className="text-xs text-[#6B726E] bg-white border border-dashed border-[#D8D0C2] rounded-xl p-3 text-center">
                        No material or plant selections recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                        {selectedProducts.map((prod) => (
                          <div
                            key={prod.id}
                            className="p-2.5 rounded-xl bg-white border border-[#EAE5DC] flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-[#1E2522] truncate">{prod.name}</div>
                              <div className="text-[11px] text-[#6B726E] mt-0.5 tabular-nums">
                                {prod.category} · {prod.quantity} {prod.unit || 'Nos'} @{' '}
                                {formatCurrency(prod.estimatedRate, currency)} ·{' '}
                                <strong className="text-[#1E2522]">
                                  {formatCurrency(
                                    (Number(prod.quantity) || 0) * (Number(prod.estimatedRate) || 0),
                                    currency
                                  )}
                                </strong>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[10px] font-bold text-[#5E4B3C]">
                                {prod.customerPreference}
                              </span>
                              <EditActionButton
                                size="sm"
                                onClick={() => setEditingProduct({ ...prod })}
                                title={`Edit ${prod.name}`}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* STEP 05 SUMMARY: FINAL QUOTATION & ALL REVISED QUOTATIONS */}
                <div className="p-4 sm:p-5 rounded-[22px] bg-[#FAF8F4] border border-[#EAE5DC] space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-[#EAE5DC]">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#E9F2FC] text-[#1B4D7E] text-[10px] font-mono font-extrabold">
                        STEP 05
                      </span>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#1E2522]">
                        Final Quotation &amp; Revised Quotations ({sortedSummaryRevs.length || 1})
                      </h3>
                      {completedStepIds.includes('quotations') && (
                        <CheckCircle2 className="w-4 h-4 text-[#17593A]" />
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {sortedSummaryRevs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setShowCompareModal(true)}
                          className="px-3 py-1 rounded-full bg-[#EFEBFB] hover:bg-[#DFD8F7] text-[#42307D] border border-[#DFD8F7] text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Scale className="w-3 h-3" />
                          <span>Compare Revisions</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSelectSection('quotations')}
                        className="px-3 py-1 rounded-full bg-white hover:bg-black text-[#1E2522] hover:text-white border border-[#EAE5DC] text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit Quotations (Step 05)</span>
                      </button>
                    </div>
                  </div>

                  {/* FINAL QUOTATION SPOTLIGHT */}
                  <div
                    className={`p-4 sm:p-5 rounded-[20px] border space-y-3 ${
                      finalQuote.isApproved
                        ? 'bg-[#E9F4ED] border-[#CBE4D4]'
                        : 'bg-white border-[#EAE5DC]'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#143D2B]">
                            <ShieldCheck className="w-4 h-4" />
                            <span>
                              {finalQuote.isApproved ? 'Final Approved Quotation' : 'Final / Active Quotation'}
                            </span>
                          </span>
                          <span className="font-mono text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-black text-white">
                            {finalQuote.revisionCode} · {finalQuote.versionLabel}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              finalQuote.isApproved
                                ? 'bg-[#143D2B] text-white'
                                : 'bg-[#FCF3E1] text-[#7A5108] border border-[#F0D8A8]'
                            }`}
                          >
                            {finalQuote.status}
                          </span>
                        </div>
                        <div className="text-2xl font-extrabold text-[#112B1B] tabular-nums">
                          {formatCurrency(finalQuote.grandTotal, currency)}
                        </div>
                        <p className="text-[11px] text-[#4B524E] tabular-nums">
                          Subtotal: {formatCurrency(finalQuote.subtotal, currency)} · Tax ({finalQuote.taxPercent}%):{' '}
                          {formatCurrency(finalQuote.taxAmount, currency)} · Discount:{' '}
                          {formatCurrency(finalQuote.discountAmount, currency)} · {finalQuote.itemCount} BOQ item(s)
                          {finalQuote.approvedByName ? ` · Approved by ${finalQuote.approvedByName}` : ''}
                          {finalQuote.approvedDate ? ` on ${finalQuote.approvedDate}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {finalTargetRev && (
                          <button
                            type="button"
                            onClick={() => setEditingRevision({ ...finalTargetRev })}
                            className="px-3 py-1.5 rounded-full bg-white hover:bg-[#FAF8F4] text-[#1E2522] border border-[#EAE5DC] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit Final Quote</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (finalTargetRev) setSelectedRevisionId(finalTargetRev.id);
                            handleSelectSection('quotations');
                          }}
                          className="px-3 py-1.5 rounded-full bg-white hover:bg-[#FAF8F4] text-[#17593A] border border-[#CBE4D4] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit BOQ Items</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadRevisionPdf(finalTargetRev)}
                          className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Final PDF</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-black/10 text-xs">
                      <div className="p-2 rounded-xl bg-white/80 border border-[#EAE5DC]">
                        <span className="text-[10px] font-semibold text-[#6B726E] block">Plants</span>
                        <span className="font-extrabold text-[#1E2522] tabular-nums">
                          {formatCurrency(finalQuote.plantsAmount, currency)}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-white/80 border border-[#EAE5DC]">
                        <span className="text-[10px] font-semibold text-[#6B726E] block">Pots</span>
                        <span className="font-extrabold text-[#1E2522] tabular-nums">
                          {formatCurrency(finalQuote.potsAmount, currency)}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-white/80 border border-[#EAE5DC]">
                        <span className="text-[10px] font-semibold text-[#6B726E] block">Materials</span>
                        <span className="font-extrabold text-[#1E2522] tabular-nums">
                          {formatCurrency(finalQuote.soilAmount, currency)}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-white/80 border border-[#EAE5DC]">
                        <span className="text-[10px] font-semibold text-[#6B726E] block">Labour</span>
                        <span className="font-extrabold text-[#1E2522] tabular-nums">
                          {formatCurrency(finalQuote.labourAmount, currency)}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-white/80 border border-[#EAE5DC]">
                        <span className="text-[10px] font-semibold text-[#6B726E] block">Transport</span>
                        <span className="font-extrabold text-[#1E2522] tabular-nums">
                          {formatCurrency(finalQuote.transportAmount, currency)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* PRE-CONVERSION ADVANCE RECEIVED ENTRY (BEFORE MOVING TO PROJECT) */}
                  {(() => {
                    const savedAdvanceAmt = Number(
                      (isAlreadyConverted
                        ? linkedProjectRecord?.step4Planning?.advanceReceivedAmount ??
                          currentEnquiry.step4Planning?.advanceReceivedAmount
                        : preConvAdvanceAmount) || 0
                    );
                    const displayPayMode = isAlreadyConverted
                      ? linkedProjectRecord?.step4Planning?.paymentMode ||
                        currentEnquiry.step4Planning?.paymentMode ||
                        'UPI / QR'
                      : preConvPaymentMode;
                    const displayPayDate = isAlreadyConverted
                      ? linkedProjectRecord?.step4Planning?.advancePaymentDate ||
                        currentEnquiry.step4Planning?.advancePaymentDate ||
                        ''
                      : preConvPaymentDate;
                    const displayRef = isAlreadyConverted
                      ? linkedProjectRecord?.step4Planning?.transactionReference ||
                        currentEnquiry.step4Planning?.transactionReference ||
                        ''
                      : preConvReference;
                    const balanceDueAfterAdvance = Math.max(0, finalQuote.grandTotal - savedAdvanceAmt);
                    const hasUnsavedAdvanceChanges =
                      !isAlreadyConverted &&
                      (Math.max(0, Number(preConvAdvanceAmount) || 0) !==
                        Number(currentEnquiry.step4Planning?.advanceReceivedAmount || 0) ||
                        preConvPaymentMode !== (currentEnquiry.step4Planning?.paymentMode || 'UPI / QR') ||
                        (preConvAdvanceAmount > 0 &&
                          preConvPaymentDate !== (currentEnquiry.step4Planning?.advancePaymentDate || '')) ||
                        preConvReference.trim() !== (currentEnquiry.step4Planning?.transactionReference || ''));

                    const handleSavePreConversionAdvance = () => {
                      const cleanAmt = Math.max(0, Number(preConvAdvanceAmount) || 0);
                      const todayStr = new Date().toISOString().split('T')[0];
                      const nextDate = cleanAmt > 0 ? preConvPaymentDate || todayStr : '';
                      const nextRef = preConvReference.trim();

                      updateEnquiry({
                        ...currentEnquiry,
                        step4Planning: {
                          ...currentEnquiry.step4Planning,
                          advanceReceivedAmount: cleanAmt,
                          advancePaymentDate: nextDate,
                          paymentMode: preConvPaymentMode,
                          transactionReference: nextRef,
                          isAdvanceReceived: cleanAmt > 0,
                        },
                        activityLogs: [
                          {
                            id: `act-adv-${Date.now()}`,
                            timestamp: new Date().toISOString(),
                            type: 'payment_collected',
                            title:
                              cleanAmt > 0
                                ? `Pre-Conversion Advance Recorded (${formatCurrency(cleanAmt, currency)})`
                                : 'Pre-Conversion Advance Cleared',
                            description:
                              cleanAmt > 0
                                ? `Recorded ${formatCurrency(cleanAmt, currency)} via ${preConvPaymentMode}${nextDate ? ` on ${nextDate}` : ''}${nextRef ? ` · Ref: ${nextRef}` : ''}.`
                                : 'Advance received amount reset to 0 prior to project conversion.',
                            performedBy: 'Account Lead',
                            amount: cleanAmt,
                          },
                          ...(currentEnquiry.activityLogs || []),
                        ],
                      });
                      showToast(
                        cleanAmt > 0
                          ? `Advance of ${formatCurrency(cleanAmt, currency)} saved.`
                          : 'Pre-conversion advance updated to 0.',
                        'success'
                      );
                    };

                    return (
                      <div className="p-4 sm:p-5 rounded-[20px] bg-white border border-[#EAE5DC] space-y-3.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#F1EDE5]">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1E2522]">
                                <Coins className="w-4 h-4 text-[#143D2B]" />
                                <span>Advance Amount Received (Before Moving to Project)</span>
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                                  savedAdvanceAmt > 0
                                    ? 'bg-[#E9F4ED] text-[#17593A] border border-[#CBE4D4]'
                                    : 'bg-[#FAF8F4] text-[#6B726E] border border-[#EAE5DC]'
                                }`}
                              >
                                {savedAdvanceAmt > 0
                                  ? `Collected: ${formatCurrency(savedAdvanceAmt, currency)}`
                                  : 'Optional · None Entered Yet'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#6B726E]">
                              If any advance payment is collected before converting to a Project, record it here so it transfers straight into Project Billing.
                            </p>
                          </div>

                          {!isAlreadyConverted && (
                            <div className="flex items-center gap-1 flex-wrap shrink-0">
                              <button
                                type="button"
                                onClick={() => setPreConvAdvanceAmount(0)}
                                className={`px-2 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                                  preConvAdvanceAmount === 0
                                    ? 'bg-black text-white border-black'
                                    : 'bg-[#FAF8F4] text-[#4B524E] border-[#EAE5DC] hover:bg-[#F1EDE5]'
                                }`}
                              >
                                No Advance (0)
                              </button>
                              {[25, 40, 50].map((pct) => {
                                const presetAmt = Math.round((finalQuote.grandTotal * pct) / 100);
                                return (
                                  <button
                                    key={pct}
                                    type="button"
                                    onClick={() => setPreConvAdvanceAmount(presetAmt)}
                                    className={`px-2 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer tabular-nums ${
                                      preConvAdvanceAmount === presetAmt && presetAmt > 0
                                        ? 'bg-[#143D2B] text-white border-[#143D2B]'
                                        : 'bg-[#E9F4ED] text-[#143D2B] border-[#CBE4D4] hover:bg-[#D2EAD9]'
                                    }`}
                                  >
                                    {pct}%
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {isAlreadyConverted ? (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC]">
                              <span className="text-[10px] font-bold uppercase text-[#6B726E] block">
                                Advance Received
                              </span>
                              <span className="font-extrabold text-[#17593A] text-sm tabular-nums">
                                {formatCurrency(savedAdvanceAmt, currency)}
                              </span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC]">
                              <span className="text-[10px] font-bold uppercase text-[#6B726E] block">
                                Payment Mode
                              </span>
                              <span className="font-bold text-[#1E2522]">{displayPayMode}</span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC]">
                              <span className="text-[10px] font-bold uppercase text-[#6B726E] block">
                                Payment Date
                              </span>
                              <span className="font-semibold text-[#1E2522] tabular-nums">
                                {displayPayDate || '—'}
                              </span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC]">
                              <span className="text-[10px] font-bold uppercase text-[#6B726E] block">
                                Ref / Balance Due
                              </span>
                              <span className="font-bold text-[#1E2522] tabular-nums">
                                {displayRef ? `${displayRef} · ` : ''}
                                {formatCurrency(balanceDueAfterAdvance, currency)}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B726E] mb-1">
                                  Advance Amount ({currency})
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  value={preConvAdvanceAmount}
                                  onChange={(e) =>
                                    setPreConvAdvanceAmount(Math.max(0, Number(e.target.value) || 0))
                                  }
                                  placeholder="0"
                                  className="w-full px-3 py-2 rounded-xl border border-[#DFD8CC] bg-[#FAF8F4] focus:bg-white text-sm font-mono font-extrabold text-[#143D2B] focus:outline-none focus:ring-2 focus:ring-[#143D2B] tabular-nums"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B726E] mb-1">
                                  Payment Mode
                                </label>
                                <select
                                  value={preConvPaymentMode}
                                  onChange={(e) =>
                                    setPreConvPaymentMode(
                                      e.target.value as
                                        | 'Bank Transfer'
                                        | 'UPI / QR'
                                        | 'Cheque'
                                        | 'Cash'
                                        | 'Card'
                                    )
                                  }
                                  className="w-full px-3 py-2 rounded-xl border border-[#DFD8CC] bg-[#FAF8F4] focus:bg-white text-xs font-bold text-[#1E2522] focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
                                >
                                  <option value="UPI / QR">UPI / QR</option>
                                  <option value="Bank Transfer">Bank Transfer</option>
                                  <option value="Cash">Cash</option>
                                  <option value="Cheque">Cheque</option>
                                  <option value="Card">Card</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B726E] mb-1">
                                  Payment Date
                                </label>
                                <input
                                  type="date"
                                  value={preConvPaymentDate}
                                  onChange={(e) => setPreConvPaymentDate(e.target.value)}
                                  className="w-full px-3 py-2 rounded-xl border border-[#DFD8CC] bg-[#FAF8F4] focus:bg-white text-xs font-semibold text-[#1E2522] focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B726E] mb-1">
                                  Ref / UTR / Receipt No.
                                </label>
                                <input
                                  type="text"
                                  value={preConvReference}
                                  onChange={(e) => setPreConvReference(e.target.value)}
                                  placeholder="e.g. UPI-8842 / Cash Rec"
                                  className="w-full px-3 py-2 rounded-xl border border-[#DFD8CC] bg-[#FAF8F4] focus:bg-white text-xs font-medium text-[#1E2522] focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
                                />
                              </div>
                            </div>

                            <div className="pt-2.5 border-t border-[#F1EDE5] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                              <div className="flex items-center gap-3 flex-wrap text-xs tabular-nums">
                                <span className="text-[#6B726E]">
                                  Final Quote:{' '}
                                  <strong className="text-[#1E2522]">
                                    {formatCurrency(finalQuote.grandTotal, currency)}
                                  </strong>
                                </span>
                                <span className="text-[#D8D0C2]">·</span>
                                <span className="text-[#6B726E]">
                                  Advance:{' '}
                                  <strong className="text-[#17593A]">
                                    {formatCurrency(savedAdvanceAmt, currency)}
                                  </strong>
                                </span>
                                <span className="text-[#D8D0C2]">·</span>
                                <span className="text-[#6B726E]">
                                  Balance Payable:{' '}
                                  <strong className="text-[#1E2522]">
                                    {formatCurrency(balanceDueAfterAdvance, currency)}
                                  </strong>
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={handleSavePreConversionAdvance}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                                  hasUnsavedAdvanceChanges
                                    ? 'bg-[#143D2B] hover:bg-black text-white shadow-2xs'
                                    : 'bg-[#FAF8F4] hover:bg-black text-[#1E2522] hover:text-white border border-[#EAE5DC]'
                                }`}
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>{hasUnsavedAdvanceChanges ? 'Save Advance Amount' : 'Advance Saved'}</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })()}

                  {/* REVISED QUOTATIONS LIST */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#4B524E]">
                        All Revised Quotations History ({sortedSummaryRevs.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          handleCreateNewRevision();
                          handleSelectSection('quotations');
                        }}
                        className="text-[11px] font-bold text-[#17593A] hover:text-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>New Revision</span>
                      </button>
                    </div>

                    {sortedSummaryRevs.length === 0 ? (
                      <div className="p-3.5 rounded-xl bg-white border border-dashed border-[#D8D0C2] text-xs text-[#6B726E] flex items-center justify-between gap-2 flex-wrap">
                        <span>
                          Base draft {finalQuote.revisionCode} ({formatCurrency(finalQuote.grandTotal, currency)}) is active. Create or edit revisions in Step 05.
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectSection('quotations')}
                          className="px-3 py-1 rounded-full bg-black text-white text-[11px] font-bold cursor-pointer"
                        >
                          Open Quotations
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {sortedSummaryRevs.map((rev, idx) => {
                          const isFinal =
                            approvedFinalRev?.id === rev.id ||
                            (!approvedFinalRev && finalTargetRev?.id === rev.id);
                          const isApproved = rev.status === 'Approved';
                          return (
                            <div
                              key={rev.id}
                              className={`p-3.5 rounded-2xl border bg-white space-y-2 ${
                                isFinal ? 'border-[#143D2B] ring-1 ring-[#CBE4D4]' : 'border-[#EAE5DC]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-extrabold text-[#143D2B]">
                                    {rev.revisionCode}
                                  </span>
                                  <span className="text-[11px] font-bold text-[#6B726E]">
                                    V{rev.versionNumber || idx + 1}
                                  </span>
                                  {isFinal && (
                                    <span className="px-2 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] text-[10px] font-extrabold">
                                      {isApproved ? 'Final Approved' : 'Latest'}
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    isApproved
                                      ? 'bg-black text-white'
                                      : rev.status === 'Superseded'
                                      ? 'bg-[#F7F3EC] text-[#6B726E]'
                                      : 'bg-[#E9F2FC] text-[#184B8C]'
                                  }`}
                                >
                                  {rev.status}
                                </span>
                              </div>

                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-lg font-extrabold text-[#1E2522] tabular-nums">
                                  {formatCurrency(rev.grandTotal, currency)}
                                </span>
                                <span className="text-[11px] text-[#6B726E] tabular-nums">
                                  {rev.createdDate} · {(rev.items || []).length} items
                                </span>
                              </div>

                              <p className="text-[11px] text-[#6B726E] line-clamp-2">
                                {rev.changeDescription || rev.notes || 'Landscape quotation revision.'}
                              </p>

                              <div className="pt-2 border-t border-[#F1EDE5] flex items-center justify-between gap-2 flex-wrap text-[11px]">
                                <div className="flex items-center gap-1.5">
                                  <EditActionButton
                                    size="sm"
                                    onClick={() => setEditingRevision({ ...rev })}
                                    title={`Edit ${rev.revisionCode}`}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedRevisionId(rev.id);
                                      handleSelectSection('quotations');
                                    }}
                                    className="px-2.5 py-1 rounded-full bg-[#FAF8F4] hover:bg-black text-[#1E2522] hover:text-white border border-[#EAE5DC] font-bold transition-colors cursor-pointer"
                                  >
                                    Edit BOQ
                                  </button>
                                  <PdfActionButton
                                    size="sm"
                                    onClick={() => downloadRevisionPdf(rev)}
                                    title={`Download ${rev.revisionCode} PDF`}
                                  />
                                </div>
                                {!isApproved && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkRevisionApproved(rev)}
                                    className="text-[#17593A] hover:text-black font-extrabold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>Approve as Final</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* STEP 06 SUMMARY: FOLLOW-UPS */}
                <div className="p-4 sm:p-5 rounded-[22px] bg-[#FAF8F4] border border-[#EAE5DC] space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap pb-2.5 border-b border-[#EAE5DC]">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#FCF3E1] text-[#6B4E1B] text-[10px] font-mono font-extrabold">
                        STEP 06
                      </span>
                      <h3 className="text-sm font-extrabold text-[#1E2522]">
                        Follow-ups Summary ({followUpLogsList.length} logs)
                      </h3>
                      {completedStepIds.includes('follow_ups') && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#17593A]" />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('follow_ups')}
                      className="px-2.5 py-1 rounded-full bg-white hover:bg-black text-[#1E2522] hover:text-white border border-[#EAE5DC] text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit / Log Follow-ups</span>
                    </button>
                  </div>

                  {followUpLogsList.length === 0 ? (
                    <p className="text-xs text-[#6B726E] bg-white border border-dashed border-[#D8D0C2] rounded-xl p-3 text-center">
                      No follow-up communications logged yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {followUpLogsList.map((fu) => (
                        <div
                          key={fu.id}
                          className="p-3 rounded-xl bg-white border border-[#EAE5DC] flex items-start justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded-full bg-[#FCF3E1] text-[#6B4E1B] text-[10px] font-bold">
                                {fu.type}
                              </span>
                              <span className="text-[11px] text-[#6B726E] tabular-nums">
                                {fu.date} {fu.time ? `· ${fu.time}` : ''}
                              </span>
                              <span className="text-[11px] font-semibold text-[#1E2522]">
                                · {fu.staffMember}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#4B524E] line-clamp-2">{fu.discussionNotes}</p>
                            {fu.nextActionDate && (
                              <span className="text-[10px] font-bold text-[#17593A] block">
                                Next: {fu.nextActionDate}
                                {fu.nextActionSummary ? ` — ${fu.nextActionSummary}` : ''}
                              </span>
                            )}
                          </div>
                          <EditActionButton
                            size="sm"
                            onClick={() => setEditingFollowUp({ ...fu })}
                            title="Edit follow-up log"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* PROJECT CONVERSION ACTION BLOCK */}
                {isAlreadyConverted ? (
                  <div className="p-6 rounded-[22px] bg-[#E2F2E8] border border-[#CBE4D4] space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black text-white text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Status: Converted to Project</span>
                      </span>
                      <span className="font-mono text-xs font-extrabold text-[#143D2B] bg-white px-3 py-1 rounded-full border border-[#CBE4D4]">
                        {currentEnquiry.convertedProjectId || linkedProjectRecord?.code}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-[#123825]">
                      Project Created &amp; Linked Successfully
                    </h3>
                    <p className="text-xs text-[#2A5C43] max-w-xl leading-relaxed">
                      Original approved quotation ({finalQuote.revisionCode}) is locked at{' '}
                      <strong className="tabular-nums">
                        {formatCurrency(finalQuote.grandTotal, currency)}
                      </strong>
                      . Enquiry records remain preserved here for full historical reference.
                    </p>
                    <button
                      type="button"
                      onClick={() => selectProject(targetProjectRecordId)}
                      className="px-5 py-2.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-extrabold transition-all shadow-2xs cursor-pointer inline-flex items-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>View Project</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-6 rounded-[22px] bg-black text-white space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#A7E3BF]" />
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#A7E3BF]">
                          Project Conversion Ready
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {preConvAdvanceAmount > 0 && (
                          <span className="font-mono text-xs font-bold bg-[#E2F2E8]/20 text-[#A7E3BF] border border-[#A7E3BF]/30 px-3 py-1 rounded-full tabular-nums">
                            Advance: {formatCurrency(preConvAdvanceAmount, currency)}
                          </span>
                        )}
                        <span className="font-mono text-xs font-bold bg-white/15 px-3 py-1 rounded-full text-[#E2F2E8]">
                          {finalQuote.revisionCode} · {formatCurrency(finalQuote.grandTotal, currency)}
                        </span>
                      </div>
                    </div>
                    <h3 className="text-xl font-extrabold text-white">
                      Transfer to Projects Execution Module
                    </h3>
                    <p className="text-xs text-[#DDF0E4] max-w-xl leading-relaxed">
                      Select the final approved quotation revision, assign an initial status (Upcoming, In Progress, or On Hold), and confirm any advance received ({formatCurrency(preConvAdvanceAmount, currency)}). Customer profile, site photos, scope, and selected products ({selectedProducts.length} items) transfer automatically.
                    </p>

                    <div className="pt-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const cleanAmt = Math.max(0, Number(preConvAdvanceAmount) || 0);
                          if (
                            cleanAmt !== Number(currentEnquiry.step4Planning?.advanceReceivedAmount || 0) ||
                            preConvPaymentMode !== (currentEnquiry.step4Planning?.paymentMode || 'UPI / QR') ||
                            (cleanAmt > 0 &&
                              preConvPaymentDate !== (currentEnquiry.step4Planning?.advancePaymentDate || '')) ||
                            preConvReference.trim() !== (currentEnquiry.step4Planning?.transactionReference || '')
                          ) {
                            updateEnquiry({
                              ...currentEnquiry,
                              step4Planning: {
                                ...currentEnquiry.step4Planning,
                                advanceReceivedAmount: cleanAmt,
                                advancePaymentDate:
                                  cleanAmt > 0
                                    ? preConvPaymentDate || new Date().toISOString().split('T')[0]
                                    : '',
                                paymentMode: preConvPaymentMode,
                                transactionReference: preConvReference.trim(),
                                isAdvanceReceived: cleanAmt > 0,
                              },
                            });
                          }
                          setShowConvertModal(true);
                        }}
                        className="px-5 py-2.5 rounded-full bg-white text-[#143D2B] text-xs font-black hover:bg-[#E9F4ED] transition-all shadow-sm cursor-pointer flex items-center gap-2"
                      >
                        <Sparkles className="w-4 h-4 text-[#143D2B]" />
                        <span>Move to Project</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#143D2B]" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

            {/* Bottom Step-by-Step Save & Navigation Footer (Visible on Every Step) */}
            <div className="bg-white rounded-[24px] border border-[#EAE5DC] p-4 sm:p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F1EDE5]">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-[#1E2522]">
                    Step {currentStepMeta.stepCode} of {orderedSteps.length}: {currentStepMeta.label}
                  </span>
                  <span className="text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] px-2.5 py-0.5 rounded-full">
                    {completedCount} Completed · {pendingCount} Pending
                  </span>
                </div>
                {currentStepSavedAt && (
                  <span className="text-[11px] font-medium text-[#6B726E]">
                    Last saved: {currentStepSavedAt}
                  </span>
                )}
              </div>

              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                {/* Step Verification / Save Note */}
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={stepNoteInput}
                    onChange={(e) => setStepNoteInput(e.target.value)}
                    placeholder={`Add save remark or verification note for Step ${currentStepMeta.stepCode} (${currentStepMeta.label})...`}
                    className="w-full py-2 px-3.5 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-xs font-medium text-[#1E2522] placeholder:text-[#8A918D] focus:outline-none focus:border-[#143D2B] focus:bg-white"
                  />
                </div>

                {/* Save & Sequential Step Actions */}
                <div className="flex items-center gap-2 flex-wrap justify-between sm:justify-end shrink-0">
                  <button
                    type="button"
                    disabled={!prevStepMeta}
                    onClick={() => prevStepMeta && handleSelectSection(prevStepMeta.id)}
                    className="px-3.5 py-2 rounded-full bg-[#FAF8F4] hover:bg-[#F7F3EC] text-[#4B524E] border border-[#E6DFD3] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>{prevStepMeta ? `Step ${prevStepMeta.stepCode}` : 'Start'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveStep(currentStepMeta.id, { markPending: !isCurrentStepCompleted ? true : undefined })}
                    className="px-4 py-2 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#1E2522] border border-[#E6DFD3] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-[#143D2B]" />
                    <span>{isCurrentStepCompleted ? 'Save Changes' : 'Save Draft (Pending)'}</span>
                  </button>

                  {!isCurrentStepCompleted ? (
                    <button
                      type="button"
                      onClick={() => handleSaveStep(currentStepMeta.id, { markComplete: true })}
                      className="px-4 py-2 rounded-full bg-[#E2F2E8] hover:bg-[#D2EAD9] text-[#143D2B] border border-[#CBE4D4] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Save &amp; Complete</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSaveStep(currentStepMeta.id, { markPending: true })}
                      className="px-3.5 py-2 rounded-full bg-[#FCF3E1] hover:bg-[#FAE8C8] text-[#7A5108] border border-[#F0D8A8] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reopen as Pending</span>
                    </button>
                  )}

                  {nextStepMeta ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleSaveStep(currentStepMeta.id, { markComplete: true, goNext: true })
                      }
                      className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <span>Save &amp; Next ({nextStepMeta.stepCode}. {nextStepMeta.label})</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : isAlreadyConverted ? (
                    <button
                      type="button"
                      onClick={() => {
                        handleSaveStep(currentStepMeta.id, { markComplete: true });
                        selectProject(targetProjectRecordId);
                      }}
                      className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#A7E3BF]" />
                      <span>Save &amp; Open Project</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        handleSaveStep(currentStepMeta.id, { markComplete: true });
                        setShowConvertModal(true);
                      }}
                      className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#A7E3BF]" />
                      <span>Save &amp; Move to Project</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </main>
        </div>

        {/* PERSISTENT RIGHT INSPECTOR REMOVED IN FAVOR OF TOP 2-TIER HORIZONTAL NAVIGATION BAR */}

      {/* MODALS */}
      {showCompareModal && (
        <CompareQuotationModal
          isOpen={showCompareModal}
          onClose={() => setShowCompareModal(false)}
          revisions={revisions}
          currency={currency}
          enquiryCode={enquiryCode}
          clientName={client.clientName}
        />
      )}

      {showSendModal && activeRev && (
        <SendQuotationModal
          isOpen={showSendModal}
          onClose={() => setShowSendModal(false)}
          revision={activeRev}
          clientName={client.clientName}
          clientPhone={client.phone}
          clientEmail={client.email || ''}
          enquiryCode={enquiryCode}
          currency={currency}
        />
      )}

      {showConvertModal && (
        <ConvertEnquiryModal
          isOpen={showConvertModal}
          onClose={() => setShowConvertModal(false)}
          enquiry={currentEnquiry}
          currency={currency}
          onConvert={(enquiryId, config) => {
            convertEnquiryToProject(enquiryId, config);
            setShowConvertModal(false);
          }}
        />
      )}

      {/* DYNAMIC EDIT ENQUIRY MODAL */}
      {showEditEnquiryModal && (
        <AdaptiveModalShell
          isOpen={showEditEnquiryModal}
          onClose={() => setShowEditEnquiryModal(false)}
          title={`Edit Enquiry #${enquiryCode}`}
          subtitle="Update customer details, stage, budget & landscape specifications"
          icon={<Edit3 className="w-5 h-5" />}
          popupWidth="max-w-2xl"
          sidePanel={
            <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2.5 text-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
                Enquiry Live Summary
              </span>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6661]">Client</span>
                <span className="font-bold text-[#1E2522]">{editClientName || '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6661]">Pipeline Stage</span>
                <span className="font-bold text-[#143D2B]">{editStageBadge}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6661]">Zone</span>
                <span className="font-bold text-[#1E2522]">{editLocationType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6661]">Lawn Area</span>
                <span className="font-bold text-[#1E2522] tabular-nums">{editLawnArea.toLocaleString()} sq ft</span>
              </div>
              <div className="pt-2.5 border-t border-[#EAE5DC] flex items-center justify-between">
                <span className="font-extrabold text-[#1E2522]">Estimated Budget</span>
                <span className="text-base font-extrabold text-[#143D2B] tabular-nums">
                  {formatCurrency(Number(editBudget || 0), currency)}
                </span>
              </div>
            </div>
          }
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Changes sync across Pipeline & Project Detail</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditEnquiryModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#4B524E] hover:bg-[#FAF8F4] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="edit-enquiry-detail-form"
                  className="px-5 py-2 rounded-xl bg-[#161918] hover:bg-[#2A2F2D] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </>
          }
        >
          <form id="edit-enquiry-detail-form" onSubmit={handleSaveEditEnquiry} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Client Name *
                </label>
                <input
                  type="text"
                  required
                  value={editClientName}
                  onChange={(e) => setEditClientName(e.target.value)}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Contact Phone *
                </label>
                <input
                  type="text"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full text-xs tabular-nums font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  City / Town
                </label>
                <input
                  type="text"
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Site Zone
                </label>
                <select
                  value={editLocationType}
                  onChange={(e) => setEditLocationType(e.target.value as any)}
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white cursor-pointer"
                >
                  <option value="Inside Madurai">Local Area</option>
                  <option value="Outside Madurai">Outstation</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Enquiry Stage
                </label>
                <select
                  value={editStageBadge}
                  onChange={(e) => setEditStageBadge(e.target.value as any)}
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white cursor-pointer"
                >
                  <option value="Site Visit">Site Visit</option>
                  <option value="Quotation">Quotation</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="New Enquiry">New Enquiry</option>
                  <option value="On Hold">On Hold</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Site Location Address
                </label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Estimated Budget (₹)
                </label>
                <input
                  type="number"
                  value={editBudget}
                  onChange={(e) => setEditBudget(Number(e.target.value))}
                  className="w-full text-xs tabular-nums font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Lawn Area (sq ft)
                </label>
                <input
                  type="number"
                  value={editLawnArea}
                  onChange={(e) => setEditLawnArea(Number(e.target.value))}
                  className="w-full text-xs tabular-nums font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Preferred Turf Grass Variety
                </label>
                <select
                  value={editTurfVariety}
                  onChange={(e) => setEditTurfVariety(e.target.value)}
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white cursor-pointer"
                >
                  <option value="Bermuda Selection 1 Natural Sod">Bermuda Selection 1 Natural Sod (₹28/sq ft)</option>
                  <option value="Mexican Carpet Grass (Passiflora)">Mexican Carpet Grass (Passiflora) (₹32/sq ft)</option>
                  <option value="Nilgiri Mountain Lawn Turf">Nilgiri Mountain Lawn Turf (₹35/sq ft)</option>
                  <option value="Pearl Turf Premium Soft Leaf">Pearl Turf Premium Soft Leaf (₹38/sq ft)</option>
                  <option value="Artificial Turf 35mm UV Treated">Artificial Turf 35mm UV Treated (₹45/sq ft)</option>
                  <option value="Artificial Turf 40mm High Density">Artificial Turf 40mm High Density (₹55/sq ft)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Scope & Vision Notes
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full text-xs font-medium p-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* DYNAMIC DELETE CONFIRMATION MODAL */}
      {showDeleteConfirmModal && (
        <AdaptiveModalShell
          isOpen={showDeleteConfirmModal}
          onClose={() => setShowDeleteConfirmModal(false)}
          title={`Delete Enquiry #${enquiryCode}?`}
          subtitle="Permanent removal confirmation"
          icon={<Trash2 className="w-5 h-5" />}
          popupWidth="max-w-md"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">This action cannot be undone</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirmModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#4B524E] hover:bg-[#FAF8F4] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteEnquiry}
                  className="px-5 py-2 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Yes, Delete Enquiry</span>
                </button>
              </div>
            </>
          }
        >
          <div className="p-4 rounded-2xl bg-[#FAE8EC]/60 border border-[#F5CCD6] space-y-2">
            <p className="text-xs text-[#7D263A] leading-relaxed font-medium">
              Are you sure you want to permanently delete <strong>{client.clientName}</strong>'s enquiry?
              All logged visits, draft quotations, and conversation history will be permanently removed.
            </p>
          </div>
        </AdaptiveModalShell>
      )}

      {/* EDIT SPECIFICATIONS MODAL */}
      {showEditSpecsModal && (
        <AdaptiveModalShell
          isOpen={showEditSpecsModal}
          onClose={() => setShowEditSpecsModal(false)}
          title="Edit Landscape Requirements & Specs"
          subtitle={`Update site dimensions, soil assessment, and turf preference for ${enquiryCode}`}
          icon={<Compass className="w-5 h-5 text-[#143D2B]" />}
          popupWidth="max-w-2xl"
        >
          <form onSubmit={handleSaveSpecs} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Total Plot Area (sq ft)</label>
                <input
                  type="number"
                  min={0}
                  value={specPlotArea}
                  onChange={(e) => setSpecPlotArea(Number(e.target.value))}
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Proposed Lawn Area (sq ft)</label>
                <input
                  type="number"
                  min={0}
                  value={specLawnArea}
                  onChange={(e) => setSpecLawnArea(Number(e.target.value))}
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Soil Texture / Type</label>
                <input
                  type="text"
                  value={specSoilType}
                  onChange={(e) => setSpecSoilType(e.target.value)}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Sunlight Exposure</label>
                <input
                  type="text"
                  value={specSunlight}
                  onChange={(e) => setSpecSunlight(e.target.value)}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Slope / Grading</label>
                <input
                  type="text"
                  value={specSlope}
                  onChange={(e) => setSpecSlope(e.target.value)}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Water Source</label>
                <input
                  type="text"
                  value={specWaterSource}
                  onChange={(e) => setSpecWaterSource(e.target.value)}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Preferred Turf Variety</label>
                <input
                  type="text"
                  value={specTurfVariety}
                  onChange={(e) => setSpecTurfVariety(e.target.value)}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Turf Rate ({currency}/sq ft)</label>
                <input
                  type="number"
                  min={0}
                  value={specTurfRate}
                  onChange={(e) => setSpecTurfRate(Number(e.target.value))}
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setShowEditSpecsModal(false)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Specs</span>
              </button>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* EDIT SITE VISIT MODAL */}
      {editingVisit && (
        <AdaptiveModalShell
          isOpen={Boolean(editingVisit)}
          onClose={() => setEditingVisit(null)}
          title={`Edit Site Visit #${editingVisit.visitNumber}`}
          subtitle="Modify date, surveyor, travel charges, and collection details"
          icon={<Car className="w-5 h-5 text-[#7A3B1E]" />}
          popupWidth="max-w-xl"
        >
          <form onSubmit={handleSaveEditedVisit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Visit Date</label>
                <input
                  type="date"
                  required
                  value={editingVisit.visitDate}
                  onChange={(e) => setEditingVisit({ ...editingVisit, visitDate: e.target.value })}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Staff / Surveyor</label>
                <input
                  type="text"
                  required
                  value={editingVisit.staffMember}
                  onChange={(e) => setEditingVisit({ ...editingVisit, staffMember: e.target.value })}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Billing Type</label>
                <select
                  value={editingVisit.visitChargeType}
                  onChange={(e) =>
                    setEditingVisit({ ...editingVisit, visitChargeType: e.target.value as 'Free / Waived' | 'Chargeable' })
                  }
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                >
                  <option value="Free / Waived">Free / Waived (₹0)</option>
                  <option value="Chargeable">Chargeable</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Payment Method</label>
                <select
                  value={editingVisit.paymentMethod || 'UPI / GPay'}
                  onChange={(e) =>
                    setEditingVisit({
                      ...editingVisit,
                      paymentMethod: e.target.value as SiteVisitRecord['paymentMethod'],
                    })
                  }
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                >
                  <option value="UPI / GPay">UPI / GPay</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Waived">Waived</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Distance (Km)</label>
                <input
                  type="number"
                  min={0}
                  value={editingVisit.chargeableDistanceKm}
                  onChange={(e) =>
                    setEditingVisit({ ...editingVisit, chargeableDistanceKm: Number(e.target.value) || 0 })
                  }
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Rate / Km ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={editingVisit.ratePerKm}
                  onChange={(e) => setEditingVisit({ ...editingVisit, ratePerKm: Number(e.target.value) || 0 })}
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Other Charges ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={editingVisit.otherVisitCharges}
                  onChange={(e) =>
                    setEditingVisit({ ...editingVisit, otherVisitCharges: Number(e.target.value) || 0 })
                  }
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Amount Collected ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={editingVisit.amountCollected}
                  onChange={(e) =>
                    setEditingVisit({ ...editingVisit, amountCollected: Number(e.target.value) || 0 })
                  }
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Visit Notes</label>
                <textarea
                  rows={2}
                  value={editingVisit.notes || ''}
                  onChange={(e) => setEditingVisit({ ...editingVisit, notes: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setEditingVisit(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Visit</span>
              </button>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* DELETE SITE VISIT CONFIRMATION MODAL */}
      {deleteConfirmVisit && (
        <AdaptiveModalShell
          isOpen={Boolean(deleteConfirmVisit)}
          onClose={() => setDeleteConfirmVisit(null)}
          title={`Delete Site Visit #${deleteConfirmVisit.visitNumber}?`}
          subtitle={`${deleteConfirmVisit.visitDate} · ${deleteConfirmVisit.staffMember}`}
          icon={<Trash2 className="w-5 h-5 text-[#7D263A]" />}
          popupWidth="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-xs text-[#4B524E] leading-relaxed">
              This will permanently remove site visit log #{deleteConfirmVisit.visitNumber} from {enquiryCode}.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setDeleteConfirmVisit(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteSiteVisit}
                className="px-5 py-2 rounded-full bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Visit</span>
              </button>
            </div>
          </div>
        </AdaptiveModalShell>
      )}

      {/* EDIT SITE PHOTO MODAL */}
      {editingPhoto && (
        <AdaptiveModalShell
          isOpen={Boolean(editingPhoto)}
          onClose={() => setEditingPhoto(null)}
          title="Edit Site Survey Photo"
          subtitle="Update photo title, inspection category, date, and caption"
          icon={<Camera className="w-5 h-5 text-[#42307D]" />}
          popupWidth="max-w-lg"
        >
          <form onSubmit={handleSaveEditedPhoto} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-[#4B524E] block mb-1">Photo Title *</label>
              <input
                type="text"
                required
                value={editingPhoto.title}
                onChange={(e) => setEditingPhoto({ ...editingPhoto, title: e.target.value })}
                className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Category</label>
                <select
                  value={editingPhoto.category}
                  onChange={(e) =>
                    setEditingPhoto({ ...editingPhoto, category: e.target.value as SitePhoto['category'] })
                  }
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                >
                  <option value="Site Boundary">Site Boundary</option>
                  <option value="Soil Condition">Soil Condition</option>
                  <option value="Slope & Topography">Slope & Topography</option>
                  <option value="Water Connection">Water Connection</option>
                  <option value="Obstacles">Obstacles</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Date Taken</label>
                <input
                  type="date"
                  value={editingPhoto.dateTaken}
                  onChange={(e) => setEditingPhoto({ ...editingPhoto, dateTaken: e.target.value })}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-[#4B524E] block mb-1">Caption / Observation Notes</label>
              <textarea
                rows={3}
                value={editingPhoto.caption}
                onChange={(e) => setEditingPhoto({ ...editingPhoto, caption: e.target.value })}
                className="w-full text-xs p-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Photo</span>
              </button>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* DELETE SITE PHOTO CONFIRMATION MODAL */}
      {deleteConfirmPhoto && (
        <AdaptiveModalShell
          isOpen={Boolean(deleteConfirmPhoto)}
          onClose={() => setDeleteConfirmPhoto(null)}
          title="Delete Site Photo?"
          subtitle={deleteConfirmPhoto.title}
          icon={<Trash2 className="w-5 h-5 text-[#7D263A]" />}
          popupWidth="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-xs text-[#4B524E] leading-relaxed">
              Are you sure you want to remove <strong>{deleteConfirmPhoto.title}</strong> from site survey photos?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setDeleteConfirmPhoto(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeletePhoto}
                className="px-5 py-2 rounded-full bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Photo</span>
              </button>
            </div>
          </div>
        </AdaptiveModalShell>
      )}

      {/* EDIT PRODUCT SELECTION MODAL */}
      {editingProduct && (
        <AdaptiveModalShell
          isOpen={Boolean(editingProduct)}
          onClose={() => setEditingProduct(null)}
          title="Edit Material / Plant Selection"
          subtitle="Modify quantity, rate, category, and customer preference"
          icon={<Layers className="w-5 h-5 text-[#7A3B1E]" />}
          popupWidth="max-w-xl"
        >
          <form onSubmit={handleSaveEditedProduct} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Category</label>
                <select
                  value={editingProduct.category}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      category: e.target.value as ProductSelectionItem['category'],
                    })
                  }
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                >
                  <option value="Plants">Plants</option>
                  <option value="Lawn & Turf">Lawn & Turf</option>
                  <option value="Pots & Planters">Pots & Planters</option>
                  <option value="Soil & Fertilizers">Soil & Fertilizers</option>
                  <option value="Hardscape Elements">Hardscape Elements</option>
                  <option value="Brochure Items">Brochure Items</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Customer Preference</label>
                <select
                  value={editingProduct.customerPreference}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      customerPreference: e.target.value as ProductSelectionItem['customerPreference'],
                    })
                  }
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                >
                  <option value="Must Have">Must Have</option>
                  <option value="Preferred">Preferred</option>
                  <option value="Optional">Optional</option>
                  <option value="Alternative">Alternative</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Quantity</label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.quantity}
                  onChange={(e) => setEditingProduct({ ...editingProduct, quantity: Number(e.target.value) || 0 })}
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Unit</label>
                <input
                  type="text"
                  value={editingProduct.unit}
                  onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-xs font-bold text-[#4B524E]">Unit Rate ({currency})</label>
                  <button
                    type="button"
                    onClick={() =>
                      openCalculator({
                        layout: 'pricing',
                        buyingPrice: Number(editingProduct.estimatedRate) || 0,
                        itemName: editingProduct.name,
                        unit: editingProduct.unit,
                        onApplyPrice: (price) => {
                          setEditingProduct((prev) => (prev ? { ...prev, estimatedRate: price } : null));
                        },
                      })
                    }
                    className="text-xs font-bold text-[#17593A] hover:text-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>Open Calculator</span>
                  </button>
                </div>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.estimatedRate}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, estimatedRate: Number(e.target.value) || 0 })
                  }
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Item</span>
              </button>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* DELETE PRODUCT CONFIRMATION MODAL */}
      {deleteConfirmProduct && (
        <AdaptiveModalShell
          isOpen={Boolean(deleteConfirmProduct)}
          onClose={() => setDeleteConfirmProduct(null)}
          title="Delete Selected Material?"
          subtitle={deleteConfirmProduct.name}
          icon={<Trash2 className="w-5 h-5 text-[#7D263A]" />}
          popupWidth="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-xs text-[#4B524E] leading-relaxed">
              Remove <strong>{deleteConfirmProduct.name}</strong> from this enquiry&apos;s material selection?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setDeleteConfirmProduct(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                className="px-5 py-2 rounded-full bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Item</span>
              </button>
            </div>
          </div>
        </AdaptiveModalShell>
      )}

      {/* EDIT QUOTATION REVISION MODAL */}
      {editingRevision && (
        <AdaptiveModalShell
          isOpen={Boolean(editingRevision)}
          onClose={() => setEditingRevision(null)}
          title={`Edit Quotation ${editingRevision.revisionCode}`}
          subtitle="Update revision summary, status, tax, discount, and quoted total"
          icon={<Receipt className="w-5 h-5 text-[#1B4D7E]" />}
          popupWidth="max-w-xl"
        >
          <form onSubmit={handleSaveEditedRevision} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Revision Code *</label>
                <input
                  type="text"
                  required
                  value={editingRevision.revisionCode}
                  onChange={(e) => setEditingRevision({ ...editingRevision, revisionCode: e.target.value })}
                  className="w-full text-xs font-mono font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Status</label>
                <select
                  value={editingRevision.status}
                  onChange={(e) =>
                    setEditingRevision({
                      ...editingRevision,
                      status: e.target.value as QuotationRevision['status'],
                    })
                  }
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                >
                  <option value="Draft">Draft</option>
                  <option value="Sent">Sent</option>
                  <option value="In Review">In Review</option>
                  <option value="Approved">Approved</option>
                  <option value="Superseded">Superseded</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Grand Total ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={editingRevision.grandTotal}
                  onChange={(e) =>
                    setEditingRevision({ ...editingRevision, grandTotal: Number(e.target.value) || 0 })
                  }
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Discount ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={editingRevision.discountAmount}
                  onChange={(e) =>
                    setEditingRevision({ ...editingRevision, discountAmount: Number(e.target.value) || 0 })
                  }
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Change Summary</label>
                <textarea
                  rows={2}
                  value={editingRevision.changeDescription || ''}
                  onChange={(e) => setEditingRevision({ ...editingRevision, changeDescription: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setEditingRevision(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Revision</span>
              </button>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* DELETE REVISION CONFIRMATION MODAL */}
      {deleteConfirmRevision && (
        <AdaptiveModalShell
          isOpen={Boolean(deleteConfirmRevision)}
          onClose={() => setDeleteConfirmRevision(null)}
          title="Delete Quotation Revision?"
          subtitle={deleteConfirmRevision.revisionCode}
          icon={<Trash2 className="w-5 h-5 text-[#7D263A]" />}
          popupWidth="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-xs text-[#4B524E] leading-relaxed">
              Permanently remove revision <strong>{deleteConfirmRevision.revisionCode}</strong> ({formatCurrency(deleteConfirmRevision.grandTotal, currency)})?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setDeleteConfirmRevision(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteRevision}
                className="px-5 py-2 rounded-full bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Revision</span>
              </button>
            </div>
          </div>
        </AdaptiveModalShell>
      )}

      {/* EDIT FOLLOW-UP MODAL */}
      {editingFollowUp && (
        <AdaptiveModalShell
          isOpen={Boolean(editingFollowUp)}
          onClose={() => setEditingFollowUp(null)}
          title="Edit Follow-up Communication"
          subtitle={`${editingFollowUp.date} · ${editingFollowUp.type}`}
          icon={<Clock className="w-5 h-5 text-[#6B4E1B]" />}
          popupWidth="max-w-xl"
        >
          <form onSubmit={handleSaveEditedFollowUp} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Channel</label>
                <select
                  value={editingFollowUp.type}
                  onChange={(e) =>
                    setEditingFollowUp({ ...editingFollowUp, type: e.target.value as FollowUpRecord['type'] })
                  }
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                >
                  <option value="Phone Call">Phone Call</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Site Meeting">Site Meeting</option>
                  <option value="Office Visit">Office Visit</option>
                  <option value="Email">Email</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Status</label>
                <select
                  value={editingFollowUp.status}
                  onChange={(e) =>
                    setEditingFollowUp({ ...editingFollowUp, status: e.target.value as FollowUpRecord['status'] })
                  }
                  className="w-full text-xs font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                >
                  <option value="Pending">Pending</option>
                  <option value="Completed">Completed</option>
                  <option value="Followed Up">Followed Up</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Staff Member</label>
                <input
                  type="text"
                  value={editingFollowUp.staffMember}
                  onChange={(e) => setEditingFollowUp({ ...editingFollowUp, staffMember: e.target.value })}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Next Action Date</label>
                <input
                  type="date"
                  value={editingFollowUp.nextActionDate || ''}
                  onChange={(e) => setEditingFollowUp({ ...editingFollowUp, nextActionDate: e.target.value })}
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Discussion Summary *</label>
                <textarea
                  rows={3}
                  required
                  value={editingFollowUp.discussionNotes}
                  onChange={(e) => setEditingFollowUp({ ...editingFollowUp, discussionNotes: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setEditingFollowUp(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Follow-up</span>
              </button>
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* DELETE FOLLOW-UP CONFIRMATION MODAL */}
      {deleteConfirmFollowUp && (
        <AdaptiveModalShell
          isOpen={Boolean(deleteConfirmFollowUp)}
          onClose={() => setDeleteConfirmFollowUp(null)}
          title="Delete Follow-up Log?"
          subtitle={`${deleteConfirmFollowUp.type} · ${deleteConfirmFollowUp.date}`}
          icon={<Trash2 className="w-5 h-5 text-[#7D263A]" />}
          popupWidth="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-xs text-[#4B524E] leading-relaxed">
              Permanently remove this follow-up record from customer interaction history?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setDeleteConfirmFollowUp(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] hover:bg-[#F7F3EC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteFollowUp}
                className="px-5 py-2 rounded-full bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Log</span>
              </button>
            </div>
          </div>
        </AdaptiveModalShell>
      )}

      {/* GOOGLE MAPS LOCATION ATTACHMENT & SHARE MODAL */}
      <SiteLocationMapModal
        isOpen={showSiteMapModal}
        onClose={() => setShowSiteMapModal(false)}
        project={currentEnquiry}
        companyResources={companyResources}
        resourceAssignments={resourceAssignments}
        initialFocusTab={siteMapModalTab}
        onSaveAttachment={handleSaveSiteLocationAttachment}
        onRemoveAttachment={handleRemoveSiteLocationAttachment}
        onRecordShare={handleRecordSiteLocationShare}
      />

      {/* FLOATING TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-black text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-fade-in border border-[#245C42]">
          <CheckCircle2 className={`w-4 h-4 ${toastMessage.type === 'error' ? 'text-[#FCA5A5]' : toastMessage.type === 'info' ? 'text-[#93C5FD]' : 'text-[#A7E3BF]'}`} />
          <span>{toastMessage.text}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-[#DDF0E4] hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
};
