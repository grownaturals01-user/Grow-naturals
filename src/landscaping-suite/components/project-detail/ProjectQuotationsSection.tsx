import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LandscapingProject,
  QuotationLineItem,
  QuotationRevision,
} from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { useCalculator } from '../../context/CalculatorContext';
import { calculateQuotationSummary, formatCurrency } from '../../utils/calculations';
import { CompareQuotationModal } from '../enquiries/CompareQuotationModal';
import { SendQuotationModal } from '../enquiries/SendQuotationModal';
import { PdfQuotationService } from '../../services/pdfQuotationService';
import { BlockToggleButton, CollapsibleBody } from '../common/CollapsibleBlock';
import {
  PdfActionButton,
  EditActionButton,
  DeleteActionButton,
} from '../common/ActionIconButtons';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import {
  buildWorkspaceProductCatalog,
  findCatalogProduct,
} from '../../utils/productCatalog';
import {
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Layers,
  Loader2,
  Lock,
  Plus,
  Receipt,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

const WhatsAppLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
    <path d="M9 9.5c0-.5.5-1 1-1h.5c.3 0 .6.2.7.5l.6 1.5c.1.3 0 .6-.2.8l-.6.6a5.5 5.5 0 0 0 2.5 2.5l.6-.6c.2-.2.5-.3.8-.2l1.5.6c.3.1.5.4.5.7v.5c0 .5-.5 1-1 1A6.8 6.8 0 0 1 9 9.5Z" />
  </svg>
);

interface ProjectQuotationsSectionProps {
  project: LandscapingProject;
  initialRevisionId?: string;
  onPrintRevision?: (revision: QuotationRevision) => void;
}

export interface ResolvedProjectQuotations {
  revisions: QuotationRevision[];
  approvedRevision: QuotationRevision | null;
  latestRevision: QuotationRevision | null;
}

const CATEGORY_LABELS: Record<QuotationLineItem['category'], string> = {
  plants: 'Plants & Flora',
  pots: 'Pots & Planters',
  materials: 'Materials & Soil',
  labour: 'Labour & Crew',
  transport: 'Transport & Ops',
};

const computeCategoryTotalsFromItems = (
  items: QuotationLineItem[],
  taxPercent = 0,
  discountAmount = 0
) => {
  const summary = calculateQuotationSummary(items, taxPercent, discountAmount);
  return {
    plantsAmount: summary.plantsTotal,
    potsAmount: summary.potsTotal,
    soilFertilizersAmount: summary.materialsTotal,
    labourInstallationAmount: summary.labourTotal,
    transportOtherAmount: summary.transportTotal,
    subtotal: summary.subtotal,
    taxAmount: summary.taxAmount,
    discountAmount: summary.discountAmount,
    grandTotal: summary.totalQuotation,
  };
};

export function resolveProjectQuotations(
  project: LandscapingProject,
  allProjects: LandscapingProject[] = []
): ResolvedProjectQuotations {
  const linkedSourceEnquiry = allProjects.find(
    (p) =>
      p.id !== project.id &&
      ((project.convertedFromEnquiryRecordId && p.id === project.convertedFromEnquiryRecordId) ||
        (project.convertedFromEnquiryId &&
          (p.enquiryId === project.convertedFromEnquiryId || p.code === project.convertedFromEnquiryId)))
  );

  const hasExplicitEmptyProjectRevisions =
    Array.isArray(project.quotationRevisions) && project.quotationRevisions.length === 0;

  if (hasExplicitEmptyProjectRevisions) {
    return { revisions: [], approvedRevision: null, latestRevision: null };
  }

  const rawRevisions: QuotationRevision[] =
    project.quotationRevisions && project.quotationRevisions.length > 0
      ? project.quotationRevisions
      : linkedSourceEnquiry?.quotationRevisions && linkedSourceEnquiry.quotationRevisions.length > 0
      ? linkedSourceEnquiry.quotationRevisions
      : [];

  let revisions: QuotationRevision[] = [...rawRevisions].sort(
    (a, b) => (a.versionNumber || 0) - (b.versionNumber || 0)
  );

  // If no explicit revision history exists (e.g., direct project records), synthesize from locked/step3 quotation
  if (revisions.length === 0) {
    const locked = project.lockedApprovedQuotation;
    const step3 = project.step3Quotation;
    const items = (locked?.items && locked.items.length > 0 ? locked.items : step3?.items) || [];
    const computed = computeCategoryTotalsFromItems(
      items,
      locked?.taxPercent ?? step3?.taxPercent ?? 0,
      locked?.discountAmount ?? step3?.discountAmount ?? 0
    );

    const isApproved =
      Boolean(locked) ||
      step3?.status === 'Approved' ||
      project.isConvertedToProject ||
      project.completedStages?.includes('quotation');

    const synthesized: QuotationRevision = locked
      ? {
          ...locked,
          plantsAmount: locked.plantsAmount || computed.plantsAmount,
          potsAmount: locked.potsAmount || computed.potsAmount,
          soilFertilizersAmount: locked.soilFertilizersAmount || computed.soilFertilizersAmount,
          labourInstallationAmount:
            locked.labourInstallationAmount || computed.labourInstallationAmount,
          transportOtherAmount: locked.transportOtherAmount || computed.transportOtherAmount,
          subtotal: locked.subtotal || computed.subtotal || locked.grandTotal,
          grandTotal: locked.grandTotal || computed.grandTotal,
          items,
        }
      : {
          id: `rev-synth-${project.id}`,
          revisionCode: step3?.quotationNumber || `${project.code}-QT-V1`,
          versionNumber: project.step1Enquiry?.revisionCount || 1,
          createdDate: step3?.createdDate || project.createdAt,
          status: isApproved
            ? 'Approved'
            : step3?.status === 'Rejected'
            ? 'Rejected'
            : step3?.status === 'Sent' || step3?.status === 'In Review'
            ? 'Sent'
            : 'Draft',
          isLocked: isApproved,
          approvedDate: isApproved ? step3?.approvedDate || project.convertedDate || step3?.createdDate : undefined,
          approvedByName: isApproved ? step3?.approvedByName || project.step1Enquiry?.clientName : undefined,
          approvalReferencePo: step3?.approvalReferencePo,
          plantsAmount: computed.plantsAmount,
          potsAmount: computed.potsAmount,
          soilFertilizersAmount: computed.soilFertilizersAmount,
          labourInstallationAmount: computed.labourInstallationAmount,
          transportOtherAmount: computed.transportOtherAmount,
          subtotal: computed.subtotal || project.originalContractValue || 0,
          taxPercent: step3?.taxPercent || 0,
          taxAmount: computed.taxAmount,
          discountAmount: computed.discountAmount,
          grandTotal:
            computed.grandTotal ||
            project.originalContractValue ||
            project.step1Enquiry?.estimatedBudget ||
            0,
          notes: step3?.clientNotes || 'Confirmed project quotation scope',
          changeDescription: 'Approved project BoQ quotation',
          items,
        };

    revisions = [synthesized];
  } else {
    // Normalize missing category subtotals if items exist
    revisions = revisions.map((rev) => {
      const items = rev.items || [];
      if (
        items.length > 0 &&
        rev.plantsAmount +
          rev.potsAmount +
          rev.soilFertilizersAmount +
          rev.labourInstallationAmount +
          rev.transportOtherAmount ===
          0
      ) {
        const computed = computeCategoryTotalsFromItems(items, rev.taxPercent, rev.discountAmount);
        return {
          ...rev,
          plantsAmount: computed.plantsAmount,
          potsAmount: computed.potsAmount,
          soilFertilizersAmount: computed.soilFertilizersAmount,
          labourInstallationAmount: computed.labourInstallationAmount,
          transportOtherAmount: computed.transportOtherAmount,
          subtotal: rev.subtotal || computed.subtotal,
          taxAmount: rev.taxAmount ?? computed.taxAmount,
          grandTotal: rev.grandTotal || computed.grandTotal,
        };
      }
      return rev;
    });
  }

  const approvedRevision =
    (project.lockedApprovedQuotation &&
      revisions.find((r) => r.id === project.lockedApprovedQuotation?.id)) ||
    (project.originalApprovedQuotationRevisionId &&
      revisions.find((r) => r.id === project.originalApprovedQuotationRevisionId)) ||
    revisions.find((r) => r.status === 'Approved') ||
    project.lockedApprovedQuotation ||
    null;

  const latestRevision = revisions[revisions.length - 1] || null;

  return { revisions, approvedRevision, latestRevision };
}

interface RevisionDiffSummary {
  amountDelta: number;
  addedItems: QuotationLineItem[];
  removedItems: QuotationLineItem[];
  changedItems: Array<{
    name: string;
    prevTotal: number;
    currTotal: number;
    prevQty: number;
    currQty: number;
  }>;
}

function computeRevisionDiff(
  prevRev: QuotationRevision | undefined,
  currRev: QuotationRevision | undefined
): RevisionDiffSummary | null {
  if (!prevRev || !currRev || prevRev.id === currRev.id) return null;

  const prevMap = new Map<string, QuotationLineItem>();
  (prevRev.items || []).forEach((item) => {
    prevMap.set(item.name.trim().toLowerCase(), item);
  });

  const currMap = new Map<string, QuotationLineItem>();
  (currRev.items || []).forEach((item) => {
    currMap.set(item.name.trim().toLowerCase(), item);
  });

  const addedItems: QuotationLineItem[] = [];
  const changedItems: RevisionDiffSummary['changedItems'] = [];
  const removedItems: QuotationLineItem[] = [];

  (currRev.items || []).forEach((item) => {
    const key = item.name.trim().toLowerCase();
    const prev = prevMap.get(key);
    if (!prev) {
      addedItems.push(item);
    } else if (prev.total !== item.total || prev.quantity !== item.quantity) {
      changedItems.push({
        name: item.name,
        prevTotal: prev.total,
        currTotal: item.total,
        prevQty: prev.quantity,
        currQty: item.quantity,
      });
    }
  });

  (prevRev.items || []).forEach((item) => {
    const key = item.name.trim().toLowerCase();
    if (!currMap.has(key)) {
      removedItems.push(item);
    }
  });

  return {
    amountDelta: currRev.grandTotal - prevRev.grandTotal,
    addedItems,
    removedItems,
    changedItems,
  };
}

export const ProjectQuotationsSection: React.FC<ProjectQuotationsSectionProps> = ({
  project,
  initialRevisionId,
  onPrintRevision,
}) => {
  const { projects, updateProject, currency } = useProjects();
  const { openCalculator } = useCalculator();

  const { revisions, approvedRevision, latestRevision } = useMemo(
    () => resolveProjectQuotations(project, projects),
    [project, projects]
  );

  const [selectedRevisionId, setSelectedRevisionId] = useState<string>(() => {
    return initialRevisionId || approvedRevision?.id || latestRevision?.id || '';
  });

  const [showCompareModal, setShowCompareModal] = useState(false);
  const [downloadingRevId, setDownloadingRevId] = useState<string | null>(null);
  const [whatsappRevision, setWhatsappRevision] = useState<QuotationRevision | null>(null);
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  // Collapsible blocks matching Project window toggle behavior
  const [approvedOpen, setApprovedOpen] = useState(true);
  const [listOpen, setListOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);

  // Revision Edit & Delete Modal State
  const [editingRevision, setEditingRevision] = useState<QuotationRevision | null>(null);
  const [deleteConfirmRevision, setDeleteConfirmRevision] = useState<QuotationRevision | null>(null);

  // BOQ Line-Item Inline Add / Edit State inside Revision Inspector
  const [boqInsertAfterIdx, setBoqInsertAfterIdx] = useState<number | null>(null);
  const [boqItemName, setBoqItemName] = useState('');
  const [boqItemSpec, setBoqItemSpec] = useState('');
  const [boqItemSize, setBoqItemSize] = useState('');
  const [boqItemColor, setBoqItemColor] = useState('');
  const [boqItemVariety, setBoqItemVariety] = useState('');
  const [boqItemCategory, setBoqItemCategory] = useState<QuotationLineItem['category']>('plants');
  const [boqItemQty, setBoqItemQty] = useState<number>(1);
  const [boqItemUnit, setBoqItemUnit] = useState('Nos');
  const [boqItemRate, setBoqItemRate] = useState<number>(0);
  const [editBoqDraft, setEditBoqDraft] = useState<QuotationLineItem | null>(null);
  const boqItemInputRef = useRef<HTMLInputElement | null>(null);

  const workspaceCatalog = useMemo(
    () => buildWorkspaceProductCatalog(projects, project),
    [projects, project]
  );

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  useEffect(() => {
    if (initialRevisionId && revisions.some((r) => r.id === initialRevisionId)) {
      setSelectedRevisionId(initialRevisionId);
      setInspectorOpen(true);
      return;
    }
    if (!revisions.some((r) => r.id === selectedRevisionId)) {
      setSelectedRevisionId(approvedRevision?.id || latestRevision?.id || '');
    }
  }, [project.id, initialRevisionId, revisions, approvedRevision?.id, latestRevision?.id]);

  // Reset inline edit/add draft when switching revisions
  useEffect(() => {
    setEditBoqDraft(null);
    setBoqInsertAfterIdx(null);
  }, [selectedRevisionId, project.id]);

  const activeRevision =
    revisions.find((r) => r.id === selectedRevisionId) ||
    approvedRevision ||
    latestRevision ||
    null;

  const activeRevIndex = activeRevision
    ? revisions.findIndex((r) => r.id === activeRevision.id)
    : -1;
  const previousRevision = activeRevIndex > 0 ? revisions[activeRevIndex - 1] : undefined;
  const revisionDiff = useMemo(
    () => computeRevisionDiff(previousRevision, activeRevision || undefined),
    [previousRevision, activeRevision]
  );

  const projectCode = project.convertedProjectId || project.code || 'PRJ';
  const clientName = project.step1Enquiry?.clientName || 'Client';

  const handleSelectRevision = (revId: string, scrollToInspector = false) => {
    setSelectedRevisionId(revId);
    setInspectorOpen(true);
    if (scrollToInspector) {
      setTimeout(() => {
        inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  const handleViewRevision = (rev: QuotationRevision) => {
    setSelectedRevisionId(rev.id);
    setInspectorOpen(true);
    if (onPrintRevision) {
      onPrintRevision(rev);
    } else {
      setTimeout(() => {
        inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  const handleDownloadRevisionPdf = async (rev: QuotationRevision) => {
    try {
      setDownloadingRevId(rev.id);
      const projectForPdf: LandscapingProject = {
        ...project,
        step3Quotation: {
          ...project.step3Quotation,
          quotationNumber: rev.revisionCode,
          createdDate: rev.createdDate,
          items: rev.items || project.step3Quotation?.items || [],
          taxPercent: rev.taxPercent ?? project.step3Quotation?.taxPercent ?? 0,
          discountAmount: rev.discountAmount ?? project.step3Quotation?.discountAmount ?? 0,
          status:
            rev.status === 'Approved'
              ? 'Approved'
              : rev.status === 'Rejected'
              ? 'Rejected'
              : 'Sent',
          clientNotes: rev.notes || project.step3Quotation?.clientNotes || '',
        },
      };
      await PdfQuotationService.downloadQuotationPdf(
        projectForPdf,
        undefined,
        `Quotation_${projectCode}_${rev.revisionCode}.pdf`
      );
      showToast(`Downloaded ${rev.revisionCode}.pdf`);
    } catch {
      showToast('Could not download quotation PDF. Please try again.');
    } finally {
      setDownloadingRevId(null);
    }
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

  const persistRevisionsUpdate = (
    nextRevisions: QuotationRevision[],
    opts?: { updatedRevision?: QuotationRevision; deletedRevisionId?: string }
  ) => {
    const updatedRev = opts?.updatedRevision;
    const deletedId = opts?.deletedRevisionId;

    const approvedInList = nextRevisions.find((r) => r.status === 'Approved') || null;
    let nextLocked = project.lockedApprovedQuotation;
    let nextOrigApprovedId = project.originalApprovedQuotationRevisionId;
    let nextContractValue = project.originalContractValue;

    if (deletedId) {
      if (nextLocked?.id === deletedId) {
        nextLocked = approvedInList || undefined;
      }
      if (nextOrigApprovedId === deletedId) {
        nextOrigApprovedId = approvedInList?.id;
      }
      if (approvedInList) {
        nextContractValue = approvedInList.grandTotal;
      }
    } else if (updatedRev) {
      if (updatedRev.status === 'Approved' || nextLocked?.id === updatedRev.id) {
        nextLocked = updatedRev;
        nextContractValue = updatedRev.grandTotal;
      }
    }

    const syncTarget =
      (updatedRev &&
        (updatedRev.status === 'Approved' ||
          updatedRev.id === activeRevision?.id ||
          !approvedInList))
        ? updatedRev
        : approvedInList || nextRevisions[nextRevisions.length - 1] || null;

    updateProject({
      ...project,
      quotationRevisions: nextRevisions,
      lockedApprovedQuotation: nextLocked,
      originalApprovedQuotationRevisionId: nextOrigApprovedId,
      originalContractValue: nextContractValue,
      step3Quotation: syncTarget
        ? {
            ...project.step3Quotation,
            quotationNumber: syncTarget.revisionCode,
            items: syncTarget.items || [],
            taxPercent: syncTarget.taxPercent,
            discountAmount: syncTarget.discountAmount,
            status:
              syncTarget.status === 'Approved'
                ? 'Approved'
                : syncTarget.status === 'Rejected'
                ? 'Rejected'
                : syncTarget.status === 'Draft'
                ? 'Draft'
                : 'Sent',
          }
        : {
            ...project.step3Quotation,
            items: [],
          },
    });
  };

  const persistRevisionBoqUpdate = (
    targetRev: QuotationRevision,
    nextItems: QuotationLineItem[],
    opts?: { taxPercent?: number; discountAmount?: number }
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

    persistRevisionsUpdate(nextRevisions, { updatedRevision: updatedRev });
  };

  const handleCreateNewRevision = () => {
    const nextVer = revisions.length + 1;
    const baseCode =
      revisions[0]?.revisionCode?.split(' / ')[0] ||
      project.step3Quotation?.quotationNumber?.split(' / ')[0] ||
      `QT-${projectCode.replace(/[^A-Z0-9-]/gi, '')}`;
    const newRevCode = `${baseCode} / V${nextVer}`;

    const seedItems: QuotationLineItem[] = (activeRevision?.items || project.step3Quotation?.items || []).map(
      (it, idx) => ({ ...it, id: `qi-${Date.now()}-${idx}` })
    );

    const baseDraft: QuotationRevision = {
      id: `rev-${Date.now()}`,
      revisionCode: newRevCode,
      versionNumber: nextVer,
      createdDate: new Date().toISOString().split('T')[0],
      status: 'Draft',
      isLocked: false,
      items: seedItems,
      taxPercent: activeRevision?.taxPercent ?? project.step3Quotation?.taxPercent ?? 18,
      discountAmount: activeRevision?.discountAmount ?? project.step3Quotation?.discountAmount ?? 0,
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
    const nextRevisions = [...revisions, newRev];
    persistRevisionsUpdate(nextRevisions, { updatedRevision: newRev });
    setSelectedRevisionId(newRev.id);
    setInspectorOpen(true);
    showToast(`Created ${newRevCode}.`);
  };

  const handleSaveEditedRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRevision) return;
    const cleanedRev: QuotationRevision = {
      ...editingRevision,
      revisionCode: editingRevision.revisionCode.trim() || `${projectCode}-QT`,
      isLocked: editingRevision.status === 'Approved',
    };
    const nextRevisions = revisions.map((r) => {
      if (r.id === cleanedRev.id) return cleanedRev;
      if (cleanedRev.status === 'Approved' && r.status === 'Approved') {
        return { ...r, status: 'Superseded' as const, isLocked: true };
      }
      return r;
    });
    persistRevisionsUpdate(nextRevisions, { updatedRevision: cleanedRev });
    setEditingRevision(null);
    showToast(`Updated ${cleanedRev.revisionCode}.`);
  };

  const handleConfirmDeleteRevision = () => {
    if (!deleteConfirmRevision) return;
    const deletedId = deleteConfirmRevision.id;
    const deletedCode = deleteConfirmRevision.revisionCode;
    const remaining = revisions.filter((r) => r.id !== deletedId);
    persistRevisionsUpdate(remaining, { deletedRevisionId: deletedId });
    if (selectedRevisionId === deletedId) {
      setSelectedRevisionId(remaining[0]?.id || '');
    }
    setDeleteConfirmRevision(null);
    showToast(`Deleted ${deletedCode}.`);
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
    setInspectorOpen(true);
    setTimeout(() => {
      boqItemInputRef.current?.focus();
    }, 30);
  };

  const handleSaveBoqInlineItem = (targetRev: QuotationRevision, keepAddingNext: boolean) => {
    if (!boqItemName.trim()) {
      boqItemInputRef.current?.focus();
      showToast('Enter a product or item name first.');
      return;
    }

    const qty = Math.max(0, Number(boqItemQty) || 1);
    const unitPrice = Math.max(0, Number(boqItemRate) || 0);
    const newItem: QuotationLineItem = {
      id: `qi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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

    persistRevisionBoqUpdate(targetRev, nextItems);
    showToast(`Added "${newItem.name}" to ${targetRev.revisionCode}.`);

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
    if (!editBoqDraft || !editBoqDraft.name.trim()) return;
    const qty = Math.max(0, Number(editBoqDraft.quantity) || 0);
    const rate = Math.max(0, Number(editBoqDraft.unitPrice) || 0);
    const updatedItem: QuotationLineItem = {
      ...editBoqDraft,
      name: editBoqDraft.name.trim(),
      spec: (editBoqDraft.spec || '').trim(),
      size: editBoqDraft.size?.trim() || undefined,
      color: editBoqDraft.color?.trim() || undefined,
      variety: editBoqDraft.variety?.trim() || undefined,
      unit: (editBoqDraft.unit || 'Nos').trim(),
      quantity: qty,
      unitPrice: rate,
      total: qty * rate,
    };
    const nextItems = (targetRev.items || []).map((it) =>
      it.id === updatedItem.id ? updatedItem : it
    );
    persistRevisionBoqUpdate(targetRev, nextItems);
    setEditBoqDraft(null);
    showToast(`Updated "${updatedItem.name}".`);
  };

  const handleDeleteBoqRow = (targetRev: QuotationRevision, itemToDelete: QuotationLineItem) => {
    const nextItems = (targetRev.items || []).filter((it) => it.id !== itemToDelete.id);
    persistRevisionBoqUpdate(targetRev, nextItems);
    if (editBoqDraft?.id === itemToDelete.id) {
      setEditBoqDraft(null);
    }
    showToast(`Removed "${itemToDelete.name}".`);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* =========================================================================
          SECTION HEADER
         ========================================================================= */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-[#6B726E] block">
            Commercial Quotations · {projectCode}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E2522] tracking-tight mt-0.5">
            Quotations, Approved Quote & Revision History
          </h2>
          <p className="text-xs text-[#6B726E] mt-1">
            Review the locked client-approved quotation, browse every revision version, and inspect line-item BOQ changes
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {revisions.length > 1 && (
            <button
              type="button"
              onClick={() => setShowCompareModal(true)}
              className="px-4 py-2 rounded-full bg-[#EFEBFB] hover:bg-[#DFD8F7] text-[#42307D] border border-[#DFD8F7] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Compare All ({revisions.length})</span>
            </button>
          )}
          {approvedRevision && onPrintRevision && (
            <PdfActionButton
              size="lg"
              onClick={() => onPrintRevision(approvedRevision)}
              title="Approved Quote PDF"
            />
          )}
        </div>
      </div>

      {/* =========================================================================
          1. APPROVED QUOTATION SPOTLIGHT
         ========================================================================= */}
      <div className="bg-white rounded-[26px] border border-[#CBE4D4] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div
          className="flex items-center justify-between gap-3 cursor-pointer"
          onClick={() => setApprovedOpen((prev) => !prev)}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E2F2E8] text-[#143D2B] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
                  Approved Quotation
                </h3>
                {approvedRevision ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-black text-white">
                    <Lock className="w-3 h-3" />
                    <span>{approvedRevision.revisionCode} · Locked Contract</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FCF3E1] text-[#7A5108] border border-[#F3E5C8]">
                    <Clock className="w-3 h-3" />
                    <span>Pending Approval</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B726E] mt-0.5 truncate">
                {approvedRevision
                  ? `Approved by ${approvedRevision.approvedByName || clientName} on ${approvedRevision.approvedDate || project.convertedDate || 'Conversion'}${approvedRevision.approvalReferencePo ? ` · Ref ${approvedRevision.approvalReferencePo}` : ''}`
                  : 'No quotation has been formally locked as approved yet.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
            {approvedRevision && (
              <div className="text-right hidden sm:block">
                <span className="text-[11px] font-semibold text-[#3B6E54] block">
                  Approved Value
                </span>
                <span className="text-xl font-extrabold text-[#143D2B] tabular-nums">
                  {formatCurrency(
                    project.originalContractValue ?? approvedRevision.grandTotal,
                    currency
                  )}
                </span>
              </div>
            )}
            <BlockToggleButton
              isOpen={approvedOpen}
              onToggle={() => setApprovedOpen((prev) => !prev)}
              title="Approved Quotation"
            />
          </div>
        </div>

        <CollapsibleBody isOpen={approvedOpen}>
          {approvedRevision ? (
            <div className="mt-5 pt-5 border-t border-[#EAE5DC] space-y-4">
              {/* Key Contract Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#E9F4ED] border border-[#D3E9DB]">
                  <span className="text-[11px] font-semibold text-[#3B6E54] block">
                    Approved Grand Total
                  </span>
                  <span className="text-lg font-extrabold text-[#143D2B] tabular-nums mt-0.5 block">
                    {formatCurrency(
                      project.originalContractValue ?? approvedRevision.grandTotal,
                      currency
                    )}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC]">
                  <span className="text-[11px] font-semibold text-[#6B726E] block">
                    Revision & Reference
                  </span>
                  <span className="text-sm font-extrabold text-[#1E2522] font-mono mt-1 block truncate">
                    {approvedRevision.revisionCode} (V{approvedRevision.versionNumber})
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC]">
                  <span className="text-[11px] font-semibold text-[#6B726E] block">
                    Subtotal / Tax / Discount
                  </span>
                  <span className="text-sm font-extrabold text-[#1E2522] tabular-nums mt-1 block truncate">
                    {formatCurrency(approvedRevision.subtotal, currency)}
                    {approvedRevision.taxAmount > 0
                      ? ` + ${formatCurrency(approvedRevision.taxAmount, currency)} GST`
                      : ''}
                    {approvedRevision.discountAmount > 0
                      ? ` - ${formatCurrency(approvedRevision.discountAmount, currency)}`
                      : ''}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC]">
                  <span className="text-[11px] font-semibold text-[#6B726E] block">
                    BOQ Scope & Line Items
                  </span>
                  <span className="text-sm font-extrabold text-[#1E2522] tabular-nums mt-1 block">
                    {(approvedRevision.items || []).length} Line Items
                  </span>
                </div>
              </div>

              {/* Approved Notes & Terms */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#FAF8F4] border border-[#EAE5DC] rounded-2xl p-4">
                <div className="space-y-1 min-w-0">
                  <span className="text-xs font-bold text-[#1E2522] block">
                    Approval Summary & Terms
                  </span>
                  <p className="text-xs text-[#4B524E] leading-relaxed">
                    {approvedRevision.changeDescription ||
                      approvedRevision.notes ||
                      project.step3Quotation?.clientNotes ||
                      'Client approved full scope of work and payment schedule.'}
                  </p>
                  {(project.step3Quotation?.termsConditions || []).length > 0 && (
                    <div className="flex items-center gap-x-3 gap-y-1 flex-wrap pt-1 text-[11px] text-[#6B726E]">
                      {project.step3Quotation.termsConditions!.slice(0, 3).map((tc, i) => (
                        <span key={i} className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-[#17593A] shrink-0" />
                          <span>{tc}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleSelectRevision(approvedRevision.id)}
                    className="px-4 py-2 rounded-full bg-white hover:bg-[#E9F4ED] text-[#143D2B] border border-[#CBE4D4] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Approved BOQ</span>
                  </button>
                  {onPrintRevision && (
                    <PdfActionButton
                      size="lg"
                      onClick={() => onPrintRevision(approvedRevision)}
                      title="Print / PDF"
                    />
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 p-5 rounded-2xl bg-[#FAF8F4] border border-dashed border-[#DFD8CC] text-xs text-[#6B726E]">
              No approved quotation is locked for this project yet. Select any revision below to review its BOQ details.
            </div>
          )}
        </CollapsibleBody>
      </div>

      {/* =========================================================================
          2. LIST OF ALL QUOTATIONS & REVISIONS
         ========================================================================= */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div
          className="flex items-center justify-between gap-3 cursor-pointer"
          onClick={() => setListOpen((prev) => !prev)}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FCF3E1] text-[#7A5108] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
                List of Quotations & Revisions ({revisions.length})
              </h3>
              <p className="text-xs text-[#6B726E]">
                Click any quotation revision row to inspect its line items and compare changes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={handleCreateNewRevision}
              className="px-3.5 py-1.5 rounded-full bg-[#E9F4ED] hover:bg-[#DDF0E4] text-[#17593A] border border-[#CBE4D4] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Revision</span>
            </button>
            {revisions.length > 1 && (
              <button
                type="button"
                onClick={() => setShowCompareModal(true)}
                className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#1E2522] border border-[#E6DFD3] text-xs font-bold items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Scale className="w-3.5 h-3.5 text-[#42307D]" />
                <span>Side-by-Side Matrix</span>
              </button>
            )}
            <BlockToggleButton
              isOpen={listOpen}
              onToggle={() => setListOpen((prev) => !prev)}
              title="List of Quotations"
            />
          </div>
        </div>

        <CollapsibleBody isOpen={listOpen}>
          <div className="mt-5 pt-4 border-t border-[#F1EDE5] overflow-x-auto no-scrollbar">
            {revisions.length === 0 ? (
              <div className="p-6 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2.5">
                <p className="text-xs text-[#6B726E]">
                  No quotation revisions recorded for this project yet.
                </p>
                <button
                  type="button"
                  onClick={handleCreateNewRevision}
                  className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create First Quotation Revision</span>
                </button>
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#EAE5DC] text-[11px] font-bold text-[#6B726E]">
                    <th className="py-2.5 px-3">Quotation / Version</th>
                    <th className="py-2.5 px-3">Created Date</th>
                    <th className="py-2.5 px-3">Revision Notes &amp; Changes</th>
                    <th className="py-2.5 px-3 text-right">Items</th>
                    <th className="py-2.5 px-3 text-right">Quote Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Options</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDE5] text-xs">
                  {revisions.map((rev, idx) => {
                    const isSelected = rev.id === activeRevision?.id;
                    const isApproved = rev.status === 'Approved' || rev.id === approvedRevision?.id;
                    const prev = idx > 0 ? revisions[idx - 1] : null;
                    const delta = prev ? rev.grandTotal - prev.grandTotal : 0;

                    return (
                      <tr
                        key={rev.id}
                        onClick={() => handleSelectRevision(rev.id, true)}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#E9F4ED]/65'
                            : 'hover:bg-[#FAF8F4]'
                        }`}
                      >
                        <td className="py-3.5 px-3 align-middle">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-extrabold text-[#143D2B]">
                              {rev.revisionCode}
                            </span>
                            <span className="text-[11px] font-bold text-[#6B726E]">
                              · V{rev.versionNumber || idx + 1}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-middle tabular-nums text-[#4B524E]">
                          <div>{rev.createdDate}</div>
                          {isApproved && rev.approvedDate && (
                            <div className="text-[11px] text-[#17593A] font-semibold">
                              Approved {rev.approvedDate}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-3 align-middle max-w-xs">
                          <div className="text-[#1E2522] font-semibold line-clamp-1">
                            {rev.changeDescription || rev.notes || 'Standard landscaping proposal'}
                          </div>
                          {rev.notes && rev.changeDescription && rev.notes !== rev.changeDescription && (
                            <div className="text-[11px] text-[#6B726E] line-clamp-1">
                              {rev.notes}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-3 align-middle text-right tabular-nums font-semibold text-[#4B524E]">
                          {(rev.items || []).length}
                        </td>

                        <td className="py-3.5 px-3 align-middle text-right tabular-nums">
                          <div className="font-extrabold text-[#1E2522] text-sm">
                            {formatCurrency(rev.grandTotal, currency)}
                          </div>
                          {prev && delta !== 0 && (
                            <div
                              className={`text-[11px] font-bold ${
                                delta < 0 ? 'text-[#17593A]' : 'text-[#9A5B13]'
                              }`}
                            >
                              {delta > 0 ? '+' : ''}
                              {formatCurrency(delta, currency)} vs V{prev.versionNumber || idx}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-3 align-middle">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                              isApproved
                                ? 'bg-[#DDF0E4] text-[#143D2B] border border-[#CBE4D4]'
                                : rev.status === 'Superseded'
                                ? 'bg-[#F4F3F0] text-[#5C6661] border border-[#E6DFD3]'
                                : rev.status === 'Rejected'
                                ? 'bg-[#FAE8EC] text-[#7D263A] border border-[#F2D1D9]'
                                : 'bg-[#E9F2FC] text-[#184B8C] border border-[#D6E6F9]'
                            }`}
                          >
                            {isApproved && <CheckCircle2 className="w-3 h-3" />}
                            <span>{isApproved ? 'Approved' : rev.status}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-3 align-middle text-right">
                          <div
                            className="inline-flex items-center justify-end gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => handleViewRevision(rev)}
                              title="Preview / View Quotation"
                              aria-label={`View ${rev.revisionCode}`}
                              className={`w-7 h-7 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                                isSelected
                                  ? 'bg-black text-white hover:bg-[#1E1E1E]'
                                  : 'bg-[#F7F3EC] hover:bg-[#E9F4ED] text-[#143D2B] border border-[#E6DFD3]'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadRevisionPdf(rev)}
                              disabled={downloadingRevId === rev.id}
                              title="Download Quotation PDF"
                              aria-label={`Download ${rev.revisionCode} PDF`}
                              className="w-7 h-7 rounded-full bg-[#E9F2FC] hover:bg-[#D6E6F9] text-[#184B8C] border border-[#D6E6F9] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                            >
                              {downloadingRevId === rev.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setWhatsappRevision(rev)}
                              title="Send Quotation via WhatsApp"
                              aria-label={`Send ${rev.revisionCode} on WhatsApp`}
                              className="w-7 h-7 rounded-full bg-[#E7F8EE] hover:bg-[#D1F2DF] text-[#128C7E] border border-[#BFEAD2] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <WhatsAppLogoIcon className="w-3.5 h-3.5" />
                            </button>
                            <EditActionButton
                              size="md"
                              onClick={() => setEditingRevision({ ...rev })}
                              title="Edit quotation revision"
                            />
                            <DeleteActionButton
                              size="md"
                              onClick={() => setDeleteConfirmRevision(rev)}
                              title="Delete quotation revision"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </CollapsibleBody>
      </div>

      {/* =========================================================================
          3. SELECTED REVISION INSPECTOR (EASY 1-CLICK VIEWING)
         ========================================================================= */}
      {activeRevision && (
        <div
          ref={inspectorRef}
          className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
        >
          <div
            className="flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer"
            onClick={() => setInspectorOpen((prev) => !prev)}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#E9F2FC] text-[#184B8C] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
                    Revision Inspector · {activeRevision.revisionCode}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      activeRevision.status === 'Approved' ||
                      activeRevision.id === approvedRevision?.id
                        ? 'bg-black text-white'
                        : activeRevision.status === 'Superseded'
                        ? 'bg-[#F4F3F0] text-[#5C6661]'
                        : 'bg-[#E9F2FC] text-[#184B8C]'
                    }`}
                  >
                    V{activeRevision.versionNumber || activeRevIndex + 1} ·{' '}
                    {activeRevision.status === 'Approved' ||
                    activeRevision.id === approvedRevision?.id
                      ? 'Approved'
                      : activeRevision.status}
                  </span>
                </div>
                <p className="text-xs text-[#6B726E] mt-0.5 truncate">
                  {activeRevision.changeDescription ||
                    activeRevision.notes ||
                    'Complete itemized BoQ breakdown'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() =>
                  handleOpenBoqAddAfter(
                    (activeRevision.items || []).length - 1,
                    (activeRevision.items || [])[(activeRevision.items || []).length - 1]
                  )
                }
                className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </button>
              <EditActionButton
                size="lg"
                onClick={() => setEditingRevision({ ...activeRevision })}
                title="Edit quotation revision"
              />
              <DeleteActionButton
                size="lg"
                onClick={() => setDeleteConfirmRevision(activeRevision)}
                title="Delete quotation revision"
              />
              {onPrintRevision && (
                <PdfActionButton
                  size="lg"
                  onClick={() => onPrintRevision(activeRevision)}
                  title="Print / PDF"
                />
              )}
              <BlockToggleButton
                isOpen={inspectorOpen}
                onToggle={() => setInspectorOpen((prev) => !prev)}
                title="Revision Details"
              />
            </div>
          </div>

          <CollapsibleBody isOpen={inspectorOpen}>
            <div className="mt-5 pt-5 border-t border-[#F1EDE5] space-y-5">
              {/* Quick 1-Click Revision Switcher Bar */}
              {revisions.length > 1 && (
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5 p-1 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl overflow-x-auto max-w-full">
                    {revisions.map((rev, idx) => {
                      const isCurrent = rev.id === activeRevision.id;
                      const isApp = rev.status === 'Approved' || rev.id === approvedRevision?.id;
                      return (
                        <button
                          key={rev.id}
                          type="button"
                          onClick={() => handleSelectRevision(rev.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                            isCurrent
                              ? 'bg-black text-white shadow-2xs'
                              : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-white'
                          }`}
                        >
                          <span>V{rev.versionNumber || idx + 1}</span>
                          <span className="opacity-70">·</span>
                          <span className="tabular-nums">
                            {formatCurrency(rev.grandTotal, currency)}
                          </span>
                          {isApp && (
                            <CheckCircle2
                              className={`w-3.5 h-3.5 ${
                                isCurrent ? 'text-[#A7E3BF]' : 'text-[#17593A]'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {approvedRevision && activeRevision.id !== approvedRevision.id && (
                    <button
                      type="button"
                      onClick={() => handleSelectRevision(approvedRevision.id)}
                      className="text-xs font-bold text-[#143D2B] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Jump to Approved ({approvedRevision.revisionCode})</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Automatic Change Comparison vs Previous Revision */}
              {revisionDiff && (
                <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#1E2522]">
                      <Sparkles className="w-4 h-4 text-[#7A5108]" />
                      <span>
                        Changes from V{previousRevision?.versionNumber || activeRevIndex} to V
                        {activeRevision.versionNumber || activeRevIndex + 1}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-extrabold tabular-nums ${
                        revisionDiff.amountDelta < 0
                          ? 'text-[#17593A]'
                          : revisionDiff.amountDelta > 0
                          ? 'text-[#9A5B13]'
                          : 'text-[#6B726E]'
                      }`}
                    >
                      {revisionDiff.amountDelta === 0
                        ? 'No total price change'
                        : `${revisionDiff.amountDelta > 0 ? '+' : ''}${formatCurrency(
                            revisionDiff.amountDelta,
                            currency
                          )} Net Difference`}
                    </span>
                  </div>

                  {(revisionDiff.addedItems.length > 0 ||
                    revisionDiff.removedItems.length > 0 ||
                    revisionDiff.changedItems.length > 0) ? (
                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#4B524E]">
                      {revisionDiff.addedItems.map((it) => (
                        <span key={`add-${it.id}`}>
                          <strong className="text-[#17593A]">Added:</strong> {it.name} (
                          {formatCurrency(it.total, currency)})
                        </span>
                      ))}
                      {revisionDiff.changedItems.map((it, idx) => (
                        <span key={`chg-${idx}`}>
                          <strong className="text-[#184B8C]">Updated:</strong> {it.name} (
                          {formatCurrency(it.prevTotal, currency)} →{' '}
                          {formatCurrency(it.currTotal, currency)})
                        </span>
                      ))}
                      {revisionDiff.removedItems.map((it) => (
                        <span key={`rem-${it.id}`}>
                          <strong className="text-[#7D263A]">Removed:</strong> {it.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#6B726E]">
                      {activeRevision.changeDescription ||
                        'Pricing & terms refined in this revision.'}
                    </p>
                  )}
                </div>
              )}

              {/* Category Cost Breakdown Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'Plants & Flora', value: activeRevision.plantsAmount },
                  { label: 'Pots & Planters', value: activeRevision.potsAmount },
                  { label: 'Materials & Soil', value: activeRevision.soilFertilizersAmount },
                  { label: 'Labour & Crew', value: activeRevision.labourInstallationAmount },
                  { label: 'Transport & Ops', value: activeRevision.transportOtherAmount },
                ].map((cat) => (
                  <div
                    key={cat.label}
                    className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC]"
                  >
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
              <datalist id="proj-boq-size-presets">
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
              <datalist id="proj-boq-color-presets">
                <option value="Natural Green" />
                <option value="Variegated Green" />
                <option value="Terracotta" />
                <option value="Matte Black" />
                <option value="Stone Grey" />
                <option value="Ivory White" />
                <option value="River Brown" />
                <option value="Red Laterite" />
              </datalist>
              <datalist id="proj-boq-variety-presets">
                <option value="Bermuda Selection 1" />
                <option value="Mexican Grass" />
                <option value="Korean Carpet" />
                <option value="Areca Golden Cane" />
                <option value="Foxtail Palm" />
                <option value="Ficus Panda" />
                <option value="FRP Planter" />
                <option value="Ceramic Glazed" />
              </datalist>

              <datalist id="proj-boq-product-catalog">
                {workspaceCatalog.map((prod) => (
                  <option key={prod.id} value={prod.name} />
                ))}
              </datalist>

              {/* Complete BOQ Line Items Table (Dynamic Edit, Delete, Size/Color/Variety) */}
              {(() => {
                const activeItems = activeRevision.items || [];
                const liveSummary = calculateQuotationSummary(
                  activeItems,
                  activeRevision.taxPercent || 0,
                  activeRevision.discountAmount || 0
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
                        list="proj-boq-product-catalog"
                        value={boqItemName}
                        onChange={(e) => applyCatalogMatchToBoqAdd(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveBoqInlineItem(activeRevision, true);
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
                          list="proj-boq-size-presets"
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
                          list="proj-boq-color-presets"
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
                          list="proj-boq-variety-presets"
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
                          title="Calculate unit rate"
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
                          onClick={() => handleSaveBoqInlineItem(activeRevision, true)}
                          title="Save & add next product"
                          className="h-7 px-2.5 rounded-lg bg-black hover:bg-[#1E1E1E] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Next</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveBoqInlineItem(activeRevision, false)}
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
                            <th className="py-2.5 px-3 text-right">Unit Rate</th>
                            <th className="py-2.5 px-3 text-right">Line Total</th>
                            <th className="py-2.5 px-3 text-right whitespace-nowrap">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1EDE5] text-xs">
                          {activeItems.length === 0 && boqInsertAfterIdx === null ? (
                            <tr>
                              <td colSpan={8} className="py-8 text-center text-[#6B726E] space-y-2.5">
                                <p>Summary-level quotation revision (no separate line items recorded).</p>
                                <button
                                  type="button"
                                  onClick={() => handleOpenBoqAddAfter(-1)}
                                  className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add First Product</span>
                                </button>
                              </td>
                            </tr>
                          ) : (
                            <>
                              {boqInsertAfterIdx === -1 && renderInlineBoqAddRow()}
                              {activeItems.map((item, idx) => {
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
                                            list="proj-boq-product-catalog"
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
                                              list="proj-boq-size-presets"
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
                                              list="proj-boq-color-presets"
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
                                              list="proj-boq-variety-presets"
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
                                              title="Calculate unit rate"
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
                                              onClick={() => handleSaveEditBoqRow(activeRevision)}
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
                                        <td className="py-3 px-3 text-[#4B524E] font-medium whitespace-nowrap">
                                          {CATEGORY_LABELS[item.category] || item.category}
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
                                                    const nextItems = activeItems.map((it) =>
                                                      it.id === item.id
                                                        ? {
                                                            ...it,
                                                            unitPrice: price,
                                                            total: (Number(it.quantity) || 0) * price,
                                                          }
                                                        : it
                                                    );
                                                    persistRevisionBoqUpdate(activeRevision, nextItems);
                                                    showToast(
                                                      `Updated "${item.name}" rate to ${formatCurrency(price, currency)}`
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
                                              onClick={() => handleDeleteBoqRow(activeRevision, item)}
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
                                    activeItems.length - 1,
                                    activeItems[activeItems.length - 1]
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
                                    {formatCurrency(
                                      activeItems.length > 0
                                        ? liveSummary.subtotal
                                        : activeRevision.subtotal || activeRevision.grandTotal,
                                      currency
                                    )}
                                  </strong>
                                </span>
                                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6B726E]">
                                  <span>GST %</span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={activeRevision.taxPercent || 0}
                                    onChange={(e) =>
                                      persistRevisionBoqUpdate(activeRevision, activeItems, {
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
                                    value={activeRevision.discountAmount || 0}
                                    onChange={(e) =>
                                      persistRevisionBoqUpdate(activeRevision, activeItems, {
                                        discountAmount: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="w-20 text-xs text-right font-bold tabular-nums py-1 px-2 rounded-lg bg-white border border-[#EAE5DC] text-[#1E2522]"
                                  />
                                </label>
                              </div>
                            </td>
                          </tr>
                          <tr className="border-t border-[#DFD8CC] bg-[#E9F4ED]/60">
                            <td colSpan={6} className="py-3 px-3 text-right font-extrabold text-[#143D2B]">
                              Quotation Grand Total ({activeRevision.revisionCode})
                            </td>
                            <td className="py-3 px-3 text-right tabular-nums font-extrabold text-base text-[#143D2B] whitespace-nowrap">
                              {formatCurrency(
                                activeItems.length > 0 ? liveSummary.totalQuotation : activeRevision.grandTotal,
                                currency
                              )}
                            </td>
                            <td className="py-3 px-3 text-right text-[11px] font-semibold text-[#17593A] whitespace-nowrap">
                              {activeItems.length} item(s)
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                );
              })()}
            </div>
          </CollapsibleBody>
        </div>
      )}

      {/* Side-by-Side Comparison Matrix Modal */}
      <CompareQuotationModal
        isOpen={showCompareModal}
        onClose={() => setShowCompareModal(false)}
        revisions={revisions}
        currency={currency}
        enquiryCode={projectCode}
        clientName={clientName}
      />

      {/* Edit Quotation Revision Modal */}
      {editingRevision && (
        <AdaptiveModalShell
          isOpen={Boolean(editingRevision)}
          onClose={() => setEditingRevision(null)}
          title={`Edit Quotation ${editingRevision.revisionCode}`}
          subtitle="Update revision code, status, tax, discount, grand total, and notes"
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
                  onChange={(e) =>
                    setEditingRevision({ ...editingRevision, revisionCode: e.target.value })
                  }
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
                <label className="text-xs font-bold text-[#4B524E] block mb-1">Created Date</label>
                <input
                  type="date"
                  value={editingRevision.createdDate || ''}
                  onChange={(e) =>
                    setEditingRevision({ ...editingRevision, createdDate: e.target.value })
                  }
                  className="w-full text-xs font-semibold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Grand Total ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingRevision.grandTotal}
                  onChange={(e) =>
                    setEditingRevision({
                      ...editingRevision,
                      grandTotal: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">GST / Tax (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editingRevision.taxPercent || 0}
                  onChange={(e) => {
                    const nextTax = Math.max(0, Number(e.target.value) || 0);
                    if ((editingRevision.items || []).length > 0) {
                      setEditingRevision(
                        recalculateRevisionFromItems(
                          editingRevision,
                          editingRevision.items,
                          nextTax,
                          editingRevision.discountAmount || 0
                        )
                      );
                    } else {
                      setEditingRevision({ ...editingRevision, taxPercent: nextTax });
                    }
                  }}
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Discount ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingRevision.discountAmount || 0}
                  onChange={(e) => {
                    const nextDisc = Math.max(0, Number(e.target.value) || 0);
                    if ((editingRevision.items || []).length > 0) {
                      setEditingRevision(
                        recalculateRevisionFromItems(
                          editingRevision,
                          editingRevision.items,
                          editingRevision.taxPercent || 0,
                          nextDisc
                        )
                      );
                    } else {
                      setEditingRevision({ ...editingRevision, discountAmount: nextDisc });
                    }
                  }}
                  className="w-full text-xs font-bold tabular-nums py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#4B524E] block mb-1">
                  Change Summary &amp; Revision Notes
                </label>
                <textarea
                  rows={2}
                  value={editingRevision.changeDescription || ''}
                  onChange={(e) =>
                    setEditingRevision({ ...editingRevision, changeDescription: e.target.value })
                  }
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

      {/* Delete Quotation Revision Confirmation Modal */}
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
              Permanently remove revision <strong>{deleteConfirmRevision.revisionCode}</strong> (
              {formatCurrency(deleteConfirmRevision.grandTotal, currency)}) from this project?
              {deleteConfirmRevision.status === 'Approved' && (
                <span className="block mt-1.5 font-semibold text-[#7D263A]">
                  Note: This revision is currently marked as Approved.
                </span>
              )}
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
                onClick={handleConfirmDeleteRevision}
                className="px-5 py-2 rounded-full bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Revision</span>
              </button>
            </div>
          </div>
        </AdaptiveModalShell>
      )}

      {/* WhatsApp / Customer Share Modal */}
      {whatsappRevision && (
        <SendQuotationModal
          isOpen={Boolean(whatsappRevision)}
          onClose={() => setWhatsappRevision(null)}
          revision={whatsappRevision}
          clientName={clientName}
          clientPhone={project.step1Enquiry?.phone || ''}
          clientEmail={project.step1Enquiry?.email || ''}
          enquiryCode={projectCode}
          currency={currency}
        />
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-black text-white px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 text-xs font-bold animate-fade-in border border-[#245C42]">
          <CheckCircle2 className="w-4 h-4 text-[#A7E3BF] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
