import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { LandscapingProject, ProjectStage, QuotationRevision } from '../../types/landscaping';

// Modular Sections
import { ProjectOverviewSection } from './ProjectOverviewSection';
import { ProjectCustomerSiteSection } from './ProjectCustomerSiteSection';
import { ProjectQuotationsSection } from './ProjectQuotationsSection';
import { ProjectWagesMusterRollSection } from './ProjectWagesMusterRollSection';
import { ProjectMaterialsStockSection } from './ProjectMaterialsStockSection';
import { ProjectExpensesLedgerSection } from './ProjectExpensesLedgerSection';
import { ProjectBillingPaymentsSection } from './ProjectBillingPaymentsSection';

// Established Step Components
import { Step4Planning } from '../steps/Step4Planning';
import { Step6ExtraWorkPayments } from '../steps/Step6ExtraWorkPayments';
import { Step7CompletionSettlement } from '../steps/Step7CompletionSettlement';
import { SiteVisitsCalendarView } from './SiteVisitsCalendarView';
import { ResourceAllocationView } from '../views/ResourceAllocationView';
import { ConstructionPhasePhotos } from './ConstructionPhasePhotos';
import { SiteNotesFeed } from './SiteNotesFeed';
import { ProjectGanttTimeline } from './ProjectGanttTimeline';
import { VendorPriceComparison } from './VendorPriceComparison';
import { ProjectDocumentsSection } from './ProjectDocumentsSection';
import { ProjectQuickNotesSection } from './ProjectQuickNotesSection';

// Modals
import {
  AddDailyLogModal,
  AddProjectExpenseModal,
  RecordProjectPaymentModal,
  UploadProjectPhotoModal,
  AddProjectExtraWorkModal,
  CompleteProjectModal,
} from './ProjectHeaderActionModals';
import { PrintableQuotationModal } from '../modals/PrintableQuotationModal';
import { PrintableSettlementModal } from '../modals/PrintableSettlementModal';
import { ProjectSummaryPdfModal } from '../modals/ProjectSummaryPdfModal';
import { ProjectPrintSummarySheet } from './ProjectPrintSummarySheet';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import {
  PdfActionButton,
  EditActionButton,
  DeleteActionButton,
} from '../common/ActionIconButtons';
import { normalizeExecutionStatus, getProjectProgressPercent } from '../projects/ProjectList';

// Icons
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  User,
  ShieldCheck,
  Coins,
  Car,
  Package,
  Receipt,
  Camera,
  NotebookPen,
  Timer,
  Scale,
  Sparkles,
  CreditCard,
  Award,
  Plus,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  FileSpreadsheet,
  Download,
  Check,
  Menu,
  X,
  Home,
  Bell,
  FolderKanban,
  Users,
  BarChart3,
  HelpCircle,
  Settings,
  LogOut,
  ChevronDown,
  Layers,
  Sprout,
  LayoutGrid,
  Activity,
  Calendar,
  Landmark,
  MapPin,
  FolderOpen,
  Edit3,
  Pencil,
  Trash2,
  FileText,
  Clock,
  Save,
  ListChecks,
  RotateCcw,
  LayoutList,
  StickyNote,
  Printer,
} from 'lucide-react';

export type ProjectDetailsMenuSection =
  | 'overview'
  | 'customer_site'
  | 'quotations'
  | 'advance_planning'
  | 'site_logs_wages'
  | 'site_visits'
  | 'staff_allocation'
  | 'materials_stock'
  | 'expenses'
  | 'gallery_photos'
  | 'daily_notes'
  | 'quick_notes'
  | 'project_documents'
  | 'gantt_timeline'
  | 'vendor_quotes'
  | 'extra_work'
  | 'billing_payments'
  | 'handover_settlement';

export const ProjectDetailView: React.FC = () => {
  const {
    activeProject,
    projects,
    selectProject,
    setCurrentView,
    updateProject,
    deleteProject,
    currency,
    requestedDetailStep,
    clearRequestedDetailStep,
  } = useProjects();

  // Active Menu Section & Step-by-Step Pipeline State
  const [activeMenuSection, setActiveMenuSection] = useState<ProjectDetailsMenuSection>('overview');
  const [step3SubTab, setStep3SubTab] = useState<'all' | 'quotations' | 'planning'>('all');
  const [stepFilter, setStepFilter] = useState<'all' | 'field' | 'completed' | 'pending'>('all');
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

  // Header Action Modals
  const [showDailyLogModal, setShowDailyLogModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [showExtraWorkModal, setShowExtraWorkModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showEditProjectModal, setShowEditProjectModal] = useState(false);
  const [showDeleteProjectModal, setShowDeleteProjectModal] = useState(false);
  const [showQuickActionsMenu, setShowQuickActionsMenu] = useState(false);
  const quickActionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showQuickActionsMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (quickActionsRef.current && !quickActionsRef.current.contains(e.target as Node)) {
        setShowQuickActionsMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowQuickActionsMenu(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showQuickActionsMenu]);

  // Edit Project Form State
  const [editTitle, setEditTitle] = useState('');
  const [editExecStatus, setEditExecStatus] = useState<'Pending' | 'Upcoming' | 'In Progress' | 'On Hold' | 'Completed'>('In Progress');
  const [editClientName, setEditClientName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editClientType, setEditClientType] = useState('');
  const [editLocationType, setEditLocationType] = useState<'Inside Madurai' | 'Outside Madurai'>('Inside Madurai');
  const [editOutstationCharge, setEditOutstationCharge] = useState(0);
  const [editSupervisorName, setEditSupervisorName] = useState('');
  const [editBudget, setEditBudget] = useState(0);

  // Print & PDF Modals
  const [showPrintQuote, setShowPrintQuote] = useState(false);
  const [printQuoteRevision, setPrintQuoteRevision] = useState<QuotationRevision | null>(null);
  const [initialQuoteRevisionId, setInitialQuoteRevisionId] = useState<string | undefined>(undefined);
  const [showPrintSettlement, setShowPrintSettlement] = useState(false);
  const [showSummaryPdfModal, setShowSummaryPdfModal] = useState(false);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  if (!activeProject) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-neutral-200 rounded-3xl p-10 shadow-sm space-y-3">
          <h3 className="text-lg font-black text-neutral-900">No Project Selected</h3>
          <p className="text-xs text-neutral-500">Please return to the projects dashboard to select a landscaping site.</p>
          <button
            onClick={() => setCurrentView('dashboard')}
            className="px-4 py-2 text-xs font-bold text-white bg-neutral-900 hover:bg-black rounded-xl transition-colors cursor-pointer"
          >
            Return to Projects
          </button>
        </div>
      </div>
    );
  }

  const fin = calculateProjectFinancials(activeProject);
  const client = activeProject.step1Enquiry;
  const projectCode = activeProject.convertedProjectId || activeProject.code || 'PRJ-0024';

  // Calculate Progress & Status
  const progressPercent = getProjectProgressPercent(activeProject);
  const currentExecStatus = normalizeExecutionStatus(activeProject);

  // Financial Overview: Total Budgeted vs. Actual Site Expenses & Project Health
  const totalBudgetedAmount =
    fin.totalContractValue || Number(activeProject.step1Enquiry?.estimatedBudget) || 0;
  const actualSiteExpenses = fin.totalExpenses || 0;
  const remainingBudgetVariance = totalBudgetedAmount - actualSiteExpenses;
  const expenseSpendPercent =
    totalBudgetedAmount > 0 ? Math.round((actualSiteExpenses / totalBudgetedAmount) * 100) : 0;
  const projectHealthScore =
    totalBudgetedAmount > 0 ? Math.max(0, Math.min(100, 100 - expenseSpendPercent)) : 100;
  const isOverBudgetHealth = totalBudgetedAmount > 0 && actualSiteExpenses > totalBudgetedAmount;
  const isWatchlistHealth = !isOverBudgetHealth && expenseSpendPercent >= 80;
  const healthMeta = isOverBudgetHealth
    ? {
        label: 'Over Budget',
        badgeClass: 'bg-[#FAE8EC] text-[#7D263A] border-[#F2D1D9]',
        barClass: 'bg-[#B91C1C]',
        dotClass: 'bg-[#E11D48]',
        fillPercent: 100,
        subtitle: `Exceeded by ${formatCurrency(Math.abs(remainingBudgetVariance), currency)}`,
      }
    : isWatchlistHealth
    ? {
        label: 'Monitor Spend',
        badgeClass: 'bg-[#FEF5DE] text-[#7A5108] border-[#F2D896]',
        barClass: 'bg-gradient-to-r from-[#D97706] to-[#F59E0B]',
        dotClass: 'bg-[#D97706]',
        fillPercent: Math.max(12, projectHealthScore),
        subtitle: `${projectHealthScore}% budget headroom left`,
      }
    : {
        label: 'Healthy',
        badgeClass: 'bg-[#E2F2E8] text-[#143D2B] border-[#B7DEC4]',
        barClass: 'bg-gradient-to-r from-[#1B6B42] via-[#2D8A5B] to-[#74C69D]',
        dotClass: 'bg-[#22C55E]',
        fillPercent: Math.max(15, projectHealthScore),
        subtitle: `${projectHealthScore}% budget headroom remaining`,
      };

  const handleOpenEditProject = () => {
    setEditTitle(activeProject.title || '');
    const normalized = normalizeExecutionStatus(activeProject);
    setEditExecStatus(
      normalized === 'Closed & Settled'
        ? 'Completed'
        : (normalized as 'Pending' | 'Upcoming' | 'In Progress' | 'On Hold' | 'Completed') || 'In Progress'
    );
    setEditClientName(client.clientName || '');
    setEditPhone(client.phone || '');
    setEditCity(client.city || '');
    setEditClientType(client.clientType || 'Residential Garden');
    setEditLocationType(client.locationType || 'Inside Madurai');
    setEditOutstationCharge(Number(client.outstationLogisticsCharge || 0));
    setEditSupervisorName(activeProject.step4Planning?.supervisorName || '');
    setEditBudget(Number(fin.totalContractValue || client.estimatedBudget || 0));
    setShowEditProjectModal(true);
  };

  const handleSaveEditProject = (e: React.FormEvent) => {
    e.preventDefault();
    const logisticsCharge = editLocationType === 'Outside Madurai' ? Math.max(0, Number(editOutstationCharge) || 0) : 0;
    const chargeableDistance = activeProject.step2SiteVisit?.isFreeVisit ? 0 : logisticsCharge;
    const updatedOriginalContract = Math.max(
      0,
      Number(editBudget) - (fin.approvedExtraWorkTotal || 0) - chargeableDistance
    );
    const isCompleted = editExecStatus === 'Completed';

    updateProject({
      ...activeProject,
      title: editTitle.trim() || activeProject.title,
      executionStatus: editExecStatus,
      currentStage: isCompleted ? 'settlement' : activeProject.currentStage,
      originalContractValue: updatedOriginalContract,
      step1Enquiry: {
        ...activeProject.step1Enquiry,
        clientName: editClientName.trim() || activeProject.step1Enquiry.clientName,
        phone: editPhone.trim() || activeProject.step1Enquiry.phone,
        city: editCity.trim() || activeProject.step1Enquiry.city,
        clientType: editClientType.trim() || activeProject.step1Enquiry.clientType,
        locationType: editLocationType,
        outstationLogisticsCharge: logisticsCharge,
        estimatedBudget: Number(editBudget) || activeProject.step1Enquiry.estimatedBudget,
      },
      step4Planning: {
        ...activeProject.step4Planning,
        supervisorName: editSupervisorName.trim(),
      },
      step7Settlement: {
        ...activeProject.step7Settlement,
        isCompleted,
      },
      updatedAt: new Date().toISOString().split('T')[0],
    });
    setShowEditProjectModal(false);
    showToast('Project details updated successfully.');
  };

  const handleConfirmDeleteProject = () => {
    deleteProject(activeProject.id);
    setShowDeleteProjectModal(false);
    setCurrentView('dashboard');
  };

  const orderedSteps: Array<{
    stepNumber: number;
    stepCode: string;
    id: ProjectDetailsMenuSection;
    label: string;
    phase: 'Workspace' | 'Execution' | 'Settlement';
    stageKey?: ProjectStage;
    extraStageKeys?: ProjectStage[];
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    iconBg: string;
    iconColor: string;
  }> = [
    { stepNumber: 1, stepCode: '01', id: 'overview', label: 'Overview', phase: 'Workspace', icon: LayoutGrid, iconBg: 'bg-[#E5F2EA]', iconColor: 'text-[#143D2B]' },
    { stepNumber: 2, stepCode: '02', id: 'customer_site', label: 'Customer & Site', phase: 'Workspace', stageKey: 'site_visit', icon: User, iconBg: 'bg-[#E5F2EA]', iconColor: 'text-[#2D6A4F]' },
    { stepNumber: 3, stepCode: '03', id: 'quotations', label: 'Quotations & Plan', phase: 'Workspace', stageKey: 'quotation', extraStageKeys: ['advance_planning'], icon: FileText, iconBg: 'bg-[#E9F4ED]', iconColor: 'text-[#17593A]' },
    { stepNumber: 4, stepCode: '04', id: 'site_logs_wages', label: 'Site Logs & Wages', phase: 'Workspace', icon: Coins, iconBg: 'bg-[#FCEAEA]', iconColor: 'text-[#9B3B3B]' },
    { stepNumber: 5, stepCode: '05', id: 'site_visits', label: 'Site Visits', phase: 'Execution', stageKey: 'calendar', icon: Car, iconBg: 'bg-[#E8EEFA]', iconColor: 'text-[#315599]' },
    { stepNumber: 6, stepCode: '06', id: 'staff_allocation', label: 'Staff & Allocation', phase: 'Execution', stageKey: 'resources', icon: Users, iconBg: 'bg-[#E5F2EA]', iconColor: 'text-[#1D5B3F]' },
    { stepNumber: 7, stepCode: '07', id: 'materials_stock', label: 'Materials & Stock', phase: 'Execution', icon: Package, iconBg: 'bg-[#FCF1D6]', iconColor: 'text-[#8C5B0A]' },
    { stepNumber: 8, stepCode: '08', id: 'expenses', label: 'Expenses', phase: 'Execution', icon: Receipt, iconBg: 'bg-[#FCEAEA]', iconColor: 'text-[#9B3B3B]' },
    { stepNumber: 9, stepCode: '09', id: 'gallery_photos', label: 'Site Gallery', phase: 'Execution', stageKey: 'phase_photos', icon: Camera, iconBg: 'bg-[#EFEBFB]', iconColor: 'text-[#523A96]' },
    { stepNumber: 10, stepCode: '10', id: 'daily_notes', label: 'Daily Notes', phase: 'Execution', stageKey: 'site_notes', icon: NotebookPen, iconBg: 'bg-[#E6F4F9]', iconColor: 'text-[#1F617D]' },
    { stepNumber: 11, stepCode: '11', id: 'quick_notes', label: 'Quick Notes', phase: 'Execution', icon: StickyNote, iconBg: 'bg-[#FCF3E1]', iconColor: 'text-[#8C5B0A]' },
    { stepNumber: 12, stepCode: '12', id: 'project_documents', label: 'Project Documents', phase: 'Execution', stageKey: 'docs', icon: FolderOpen, iconBg: 'bg-[#E9F2FC]', iconColor: 'text-[#184B8C]' },
    { stepNumber: 13, stepCode: '13', id: 'gantt_timeline', label: 'Gantt Timeline', phase: 'Settlement', stageKey: 'gantt', icon: Timer, iconBg: 'bg-[#E8EEFA]', iconColor: 'text-[#315599]' },
    { stepNumber: 14, stepCode: '14', id: 'vendor_quotes', label: 'Vendor Quotes', phase: 'Settlement', stageKey: 'vendor_quotes', icon: Scale, iconBg: 'bg-[#F2F1EE]', iconColor: 'text-[#4B524E]' },
    { stepNumber: 15, stepCode: '15', id: 'extra_work', label: 'Extra Work', phase: 'Settlement', stageKey: 'extra_work', icon: Sparkles, iconBg: 'bg-[#FCF1D6]', iconColor: 'text-[#8C5B0A]' },
    { stepNumber: 16, stepCode: '16', id: 'billing_payments', label: 'Payment Ledger', phase: 'Settlement', icon: CreditCard, iconBg: 'bg-[#E9F2FC]', iconColor: 'text-[#184B8C]' },
    { stepNumber: 17, stepCode: '17', id: 'handover_settlement', label: 'Handover & PnL', phase: 'Settlement', stageKey: 'settlement', icon: Award, iconBg: 'bg-[#E5F2EA]', iconColor: 'text-[#143D2B]' },
  ];

  // Resolve completed vs pending steps (persisted explicitly on project or derived cleanly from existing stage data)
  const completedStepIds = useMemo<ProjectDetailsMenuSection[]>(() => {
    if (Array.isArray(activeProject.completedDetailSteps)) {
      const normalized = new Set<ProjectDetailsMenuSection>();
      activeProject.completedDetailSteps.forEach((step) => {
        if (step === 'daily_operations') return;
        if (step === 'advance_planning') {
          normalized.add('quotations');
        } else {
          normalized.add(step as ProjectDetailsMenuSection);
        }
      });
      return Array.from(normalized);
    }
    const derived = new Set<ProjectDetailsMenuSection>();
    const stages = activeProject.completedStages || [];
    if (activeProject.isConvertedToProject || stages.length > 0) derived.add('overview');
    if (stages.includes('enquiry') || stages.includes('site_visit')) derived.add('customer_site');
    if (
      stages.includes('quotation') ||
      stages.includes('advance_planning') ||
      activeProject.step3Quotation?.status === 'Approved' ||
      activeProject.step4Planning?.isAdvanceReceived
    ) {
      derived.add('quotations');
    }
    if (activeProject.siteVisitAppointments?.some((v) => v.status === 'Completed')) derived.add('site_visits');
    if (activeProject.documents?.some((d) => d.category === 'Site Photo' || d.mimeType?.startsWith('image/'))) derived.add('gallery_photos');
    if ((activeProject.quickNotes?.length || 0) > 0) derived.add('quick_notes');
    if ((activeProject.documents?.length || 0) > 0) derived.add('project_documents');
    if (stages.includes('extra_work')) derived.add('extra_work');
    if (stages.includes('settlement') || activeProject.step7Settlement?.isCompleted) derived.add('handover_settlement');
    return Array.from(derived);
  }, [activeProject]);

  const completedStepsList = orderedSteps.filter((s) => completedStepIds.includes(s.id));
  const pendingStepsList = orderedSteps.filter((s) => !completedStepIds.includes(s.id));
  const completedCount = completedStepsList.length;
  const pendingCount = pendingStepsList.length;
  const stepCompletionPercent = Math.round((completedCount / orderedSteps.length) * 100);

  const FIELD_CORE_STEPS: ProjectDetailsMenuSection[] = [
    'site_logs_wages',
    'expenses',
    'gallery_photos',
    'daily_notes',
  ];

  const visibleSteps =
    stepFilter === 'field'
      ? orderedSteps.filter((s) => FIELD_CORE_STEPS.includes(s.id))
      : stepFilter === 'completed'
      ? completedStepsList
      : stepFilter === 'pending'
      ? pendingStepsList
      : orderedSteps;

  const normalizedActiveSection: ProjectDetailsMenuSection =
    activeMenuSection === 'advance_planning' ? 'quotations' : activeMenuSection;
  const currentStepIndex = Math.max(
    0,
    orderedSteps.findIndex((s) => s.id === normalizedActiveSection)
  );
  const currentStepMeta = orderedSteps[currentStepIndex] || orderedSteps[0];
  const prevStepMeta = currentStepIndex > 0 ? orderedSteps[currentStepIndex - 1] : null;
  const nextStepMeta = currentStepIndex < orderedSteps.length - 1 ? orderedSteps[currentStepIndex + 1] : null;
  const isCurrentStepCompleted = completedStepIds.includes(currentStepMeta.id);
  const currentStepSavedAt = activeProject.stepSavedAt?.[currentStepMeta.id];

  useEffect(() => {
    if (!requestedDetailStep) return;
    const stageToSectionMap: Record<ProjectStage, ProjectDetailsMenuSection> = {
      enquiry: 'customer_site',
      site_visit: 'customer_site',
      quotation: 'quotations',
      advance_planning: 'quotations',
      daily_operations: 'site_logs_wages',
      calendar: 'site_visits',
      resources: 'staff_allocation',
      phase_photos: 'gallery_photos',
      site_notes: 'daily_notes',
      gantt: 'gantt_timeline',
      vendor_quotes: 'vendor_quotes',
      docs: 'project_documents',
      extra_work: 'extra_work',
      settlement: 'handover_settlement',
    };
    const mappedSection = stageToSectionMap[requestedDetailStep] || 'overview';
    setActiveMenuSection(mappedSection);
    if (requestedDetailStep === 'advance_planning') {
      setStep3SubTab('planning');
    } else if (requestedDetailStep === 'quotation') {
      setStep3SubTab('quotations');
    }
    clearRequestedDetailStep();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [requestedDetailStep, activeProject.id]);

  useEffect(() => {
    setStepNoteInput(activeProject.stepCheckNotes?.[normalizedActiveSection] || '');
    const activeBtn = stepButtonRefs.current[normalizedActiveSection];
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [normalizedActiveSection, activeProject.id]);

  const handleSelectSection = (sectionId: ProjectDetailsMenuSection) => {
    if (sectionId === 'advance_planning') {
      setActiveMenuSection('quotations');
      setStep3SubTab('planning');
    } else {
      setActiveMenuSection(sectionId);
      if (sectionId === 'quotations') {
        setStep3SubTab('all');
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveStep = (
    stepId: ProjectDetailsMenuSection,
    options: { markComplete?: boolean; markPending?: boolean; goNext?: boolean; note?: string } = {}
  ) => {
    const resolvedStepId = stepId === 'advance_planning' ? 'quotations' : stepId;
    const stepMeta = orderedSteps.find((s) => s.id === resolvedStepId) || currentStepMeta;
    const nextCompletedSet = new Set<ProjectDetailsMenuSection>(completedStepIds);

    if (options.markComplete) {
      nextCompletedSet.add(resolvedStepId);
    } else if (options.markPending) {
      nextCompletedSet.delete(resolvedStepId);
    }

    const nextStagesSet = new Set<ProjectStage>(activeProject.completedStages || []);
    const stageKeysToSync: ProjectStage[] = [
      ...(stepMeta.stageKey ? [stepMeta.stageKey] : []),
      ...(stepMeta.extraStageKeys || []),
    ];
    stageKeysToSync.forEach((sk) => {
      if (options.markComplete) {
        nextStagesSet.add(sk);
      } else if (options.markPending) {
        nextStagesSet.delete(sk);
      }
    });

    const nowLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    const trimmedNote = (options.note !== undefined ? options.note : stepNoteInput).trim();
    const nextNotes = { ...(activeProject.stepCheckNotes || {}) };
    if (trimmedNote) {
      nextNotes[resolvedStepId] = trimmedNote;
    } else {
      delete nextNotes[resolvedStepId];
    }

    const idx = orderedSteps.findIndex((s) => s.id === resolvedStepId);
    const nextStep = idx >= 0 && idx < orderedSteps.length - 1 ? orderedSteps[idx + 1] : null;

    updateProject({
      ...activeProject,
      completedDetailSteps: Array.from(nextCompletedSet),
      stepSavedAt: {
        ...(activeProject.stepSavedAt || {}),
        [resolvedStepId]: nowLabel,
      },
      stepCheckNotes: nextNotes,
      completedStages: Array.from(nextStagesSet),
      currentStage:
        options.goNext && nextStep?.stageKey
          ? nextStep.stageKey
          : stepMeta.stageKey || activeProject.currentStage,
      updatedAt: new Date().toISOString().split('T')[0],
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

  return (
    <div className="w-full max-w-[1440px] mx-auto pb-20 print:max-w-none print:pb-0 flex flex-col gap-4 sm:gap-5 print:gap-0 animate-fade-in relative">
      {/* =========================================================================
          1. STEP-BY-STEP PIPELINE NAVIGATOR (COMPLETED vs PENDING TRACKER)
         ========================================================================= */}
      <aside className="w-full no-print">
        <div className="bg-white rounded-[24px] border border-[#EAE5DC] p-3.5 sm:px-5 sm:py-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
          {/* Tier 1: Step-by-Step Progress Summary, Completed/Pending Filters & Prev/Next Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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

            {/* Right: Filter Switcher (All / Completed / Pending) + Steps Overview Toggle + Step Prev/Next */}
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
                  onClick={() => setStepFilter('field')}
                  title="Show the 4 core daily site supervisor tools"
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    stepFilter === 'field'
                      ? 'bg-[#143D2B] text-white shadow-2xs'
                      : 'text-[#143D2B] hover:bg-white/60'
                  }`}
                >
                  Field Mode (4)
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
                          activeMenuSection === s.id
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
                          activeMenuSection === s.id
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
                  : `All ${orderedSteps.length} steps are completed!`}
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
                        {/* Step Number / Completion Badge */}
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
      <div className="flex-1 min-w-0 space-y-4 sm:space-y-5 w-full no-print">
        {/* TOP PROJECT WORKSPACE HEADER CARD */}
        <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-5">
          {/* Top Breadcrumb & Action Strip */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[#F1EDE5]">
            {/* Breadcrumb Navigation */}
            <div className="flex items-center gap-2 flex-wrap text-xs font-bold">
              <button
                type="button"
                onClick={() => setCurrentView('dashboard')}
                className="text-[#5E4B3C] hover:text-[#1E2522] flex items-center gap-1.5 cursor-pointer transition-colors bg-[#F7F3EC] hover:bg-[#EFE9DF] px-3 py-1.5 rounded-full border border-[#E6DFD3] whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Projects</span>
              </button>
              <span className="font-mono text-[#17593A] font-extrabold bg-[#E9F4ED] px-2.5 py-1 rounded-full border border-[#D3E9DB] text-xs whitespace-nowrap shrink-0">
                {projectCode}
              </span>
              <span className="text-xs font-semibold text-[#17593A] bg-[#E9F4ED] px-3 py-1 rounded-full whitespace-nowrap shrink-0">
                Active Project Workspace
              </span>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1D6B45] px-1 whitespace-nowrap shrink-0">
                <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                <span>Live</span>
              </span>
            </div>

            {/* Simplified Core Action Bar */}
            <div className="flex items-center gap-2 flex-wrap">
              <div ref={quickActionsRef} className="relative">
                <button
                  type="button"
                  onClick={() => setShowQuickActionsMenu((prev) => !prev)}
                  aria-expanded={showQuickActionsMenu}
                  className="px-3.5 py-1.5 bg-[#DDF0E4] hover:bg-[#CDE7D7] text-[#164A31] text-xs font-bold rounded-full flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Quick Add</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showQuickActionsMenu ? 'rotate-180' : ''}`} />
                </button>

                {showQuickActionsMenu && (
                  <div className="absolute right-0 sm:left-0 sm:right-auto mt-2 w-52 bg-white border border-[#EAE5DC] rounded-2xl shadow-lg p-1.5 z-30 space-y-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setShowQuickActionsMenu(false);
                        setShowDailyLogModal(true);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left font-semibold text-[#1E2522] hover:bg-[#E2F2E8]/70 hover:text-[#164A31] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <NotebookPen className="w-3.5 h-3.5 text-[#185437]" />
                      <span>Add Daily Log</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowQuickActionsMenu(false);
                        setShowExpenseModal(true);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left font-semibold text-[#1E2522] hover:bg-[#FCF3E1] hover:text-[#6B4E1B] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5 text-[#7A5108]" />
                      <span>Add Expense</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowQuickActionsMenu(false);
                        setShowPaymentModal(true);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left font-semibold text-[#1E2522] hover:bg-[#E9F2FC] hover:text-[#184B8C] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-[#184B8C]" />
                      <span>Record Payment</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowQuickActionsMenu(false);
                        setShowPhotoModal(true);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left font-semibold text-[#1E2522] hover:bg-[#EFEBFB] hover:text-[#42307D] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#523A96]" />
                      <span>Upload Site Photos</span>
                    </button>

                    <div className="my-1 border-t border-[#F1EDE5]" />

                    <button
                      type="button"
                      onClick={() => {
                        setShowQuickActionsMenu(false);
                        handleSelectSection('project_documents');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left font-semibold text-[#4B524E] hover:bg-[#FAF8F4] hover:text-[#1E2522] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <FolderOpen className="w-3.5 h-3.5 text-[#184B8C]" />
                        <span>Documents</span>
                      </span>
                      <span className="text-[11px] font-bold text-[#184B8C] tabular-nums">
                        {activeProject.documents?.length || 0}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowQuickActionsMenu(false);
                        handleSelectSection('quick_notes');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left font-semibold text-[#4B524E] hover:bg-[#FAF8F4] hover:text-[#1E2522] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <StickyNote className="w-3.5 h-3.5 text-[#8C5B0A]" />
                        <span>Quick Notes</span>
                      </span>
                      <span className="text-[11px] font-bold text-[#8C5B0A] tabular-nums">
                        {activeProject.quickNotes?.length || 0}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowQuickActionsMenu(false);
                        handleSelectSection('gallery_photos');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left font-semibold text-[#4B524E] hover:bg-[#FAF8F4] hover:text-[#1E2522] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Camera className="w-3.5 h-3.5 text-[#523A96]" />
                        <span>Site Photos</span>
                      </span>
                      <span className="text-[11px] font-bold text-[#523A96] tabular-nums">
                        {(activeProject.documents || []).filter(
                          (d) =>
                            d.category === 'Site Photo' ||
                            d.mimeType?.startsWith('image/') ||
                            d.url?.startsWith('data:image/')
                        ).length}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                title="Print Site Assessment & Current P&L Summary"
                className="px-3.5 py-1.5 bg-[#FAF8F4] hover:bg-[#F1EDE5] text-[#1E2522] border border-[#E6DFD3] text-xs font-bold rounded-full flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5 text-[#143D2B]" />
                <span>Print</span>
              </button>

              <PdfActionButton
                size="lg"
                onClick={() => setShowSummaryPdfModal(true)}
                title="PDF Summary"
              />

              <EditActionButton
                size="lg"
                onClick={handleOpenEditProject}
                title="Edit Project"
              />

              <DeleteActionButton
                size="lg"
                onClick={() => setShowDeleteProjectModal(true)}
                title="Delete Project"
              />

              <button
                type="button"
                onClick={() => setShowCompleteModal(true)}
                className="px-4 py-1.5 bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold rounded-full flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Complete</span>
              </button>
            </div>
          </div>

          {/* Project Title & Client Location Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E2522] tracking-tight">
                  {activeProject.title}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    currentExecStatus === 'In Progress'
                      ? 'bg-[#E9F4ED] text-[#17593A]'
                      : currentExecStatus === 'Completed'
                      ? 'bg-[#DDF0E4] text-[#143D2B]'
                      : 'bg-[#FDF1D6] text-[#7A5412]'
                  }`}
                >
                  {currentExecStatus}
                </span>
              </div>
              <p className="text-xs text-[#6B726E] mt-1.5 flex items-center gap-2 flex-wrap">
                <span className="font-medium text-[#4B524E]">
                  {client.clientType || 'Residential Garden'} · {client.city || 'Madurai'}
                </span>
                <span>
                  Supervisor: <strong className="text-[#1E2522] font-bold">{activeProject.step4Planning?.supervisorName || 'Unassigned'}</strong>
                </span>
                <span>
                  Target Completion: <strong className="text-[#1E2522] font-bold tabular-nums">{activeProject.step4Planning?.milestones?.slice(-1)[0]?.targetEndDate || activeProject.step1Enquiry?.targetStartDate || 'Not set'}</strong>
                </span>
              </p>
            </div>
          </div>

          {/* =========================================================================
              FINANCIAL OVERVIEW: TOTAL BUDGETED VS. ACTUAL SITE EXPENSES & HEALTH
             ========================================================================= */}
          <section
            aria-label="Financial Overview"
            className="rounded-[22px] bg-[#FAF8F4] border border-[#EAE5DC] p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#DDF0E2] border border-[#CBE4D3] text-[#163B24] flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-extrabold text-[#1E2522] tracking-tight">
                    Financial Overview
                  </h2>
                  <p className="text-[11px] text-[#6B726E]">
                    Aggregated total budgeted vs. actual site expenses &amp; live cost health
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${healthMeta.badgeClass}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${healthMeta.dotClass}`} aria-hidden="true" />
                  <span>Project Health: {healthMeta.label}</span>
                </span>
                <span className="text-[11px] font-mono font-bold text-[#4B524E] bg-white px-2.5 py-1 rounded-full border border-[#EAE5DC] tabular-nums">
                  {expenseSpendPercent}% Spent
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="bg-white rounded-2xl border border-[#EAE5DC] px-3.5 py-2.5">
                <span className="text-[11px] font-semibold text-[#6B726E] block">
                  Total Budgeted
                </span>
                <div className="text-base sm:text-lg font-extrabold text-[#1E2522] tabular-nums mt-0.5">
                  {formatCurrency(totalBudgetedAmount, currency)}
                </div>
                <span className="text-[10px] text-[#6B726E] tabular-nums">
                  Quote + {formatCurrency(fin.approvedExtraWorkTotal, currency)} extras
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-[#EAE5DC] px-3.5 py-2.5">
                <span className="text-[11px] font-semibold text-[#6B726E] block">
                  Actual Site Expenses
                </span>
                <div className="text-base sm:text-lg font-extrabold text-[#7A3B1E] tabular-nums mt-0.5">
                  {formatCurrency(actualSiteExpenses, currency)}
                </div>
                <span className="text-[10px] text-[#6B726E] truncate block tabular-nums">
                  Labour {formatCurrency(fin.expenseBreakdown.totalLabourCost, currency)} · Materials{' '}
                  {formatCurrency(fin.expenseBreakdown.materialsUsedTotal, currency)}
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-[#EAE5DC] px-3.5 py-2.5">
                <span className="text-[11px] font-semibold text-[#6B726E] block">
                  Budget Variance
                </span>
                <div
                  className={`text-base sm:text-lg font-extrabold tabular-nums mt-0.5 ${
                    remainingBudgetVariance >= 0 ? 'text-[#165B38]' : 'text-[#9F1239]'
                  }`}
                >
                  {remainingBudgetVariance >= 0 ? '' : '- '}
                  {formatCurrency(Math.abs(remainingBudgetVariance), currency)}
                </div>
                <span className="text-[10px] text-[#6B726E] block">
                  {remainingBudgetVariance >= 0 ? 'Remaining budget capacity' : 'Over allocated budget'}
                </span>
              </div>
            </div>

            {/* Project Health Progress Bar */}
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                <span className="text-[#1E2522] flex items-center gap-1.5">
                  <ShieldCheck
                    className={`w-3.5 h-3.5 ${
                      isOverBudgetHealth
                        ? 'text-[#B91C1C]'
                        : isWatchlistHealth
                        ? 'text-[#B45309]'
                        : 'text-[#165B38]'
                    }`}
                  />
                  <span>Project Health</span>
                  <span className="font-medium text-[#6B726E]">· {healthMeta.subtitle}</span>
                </span>
                <span className="font-mono tabular-nums text-[#1E2522]">
                  {isOverBudgetHealth ? '0% Headroom' : `${projectHealthScore}% Health`}
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Project Health"
                aria-valuenow={isOverBudgetHealth ? 0 : projectHealthScore}
                aria-valuemin={0}
                aria-valuemax={100}
                className="w-full h-2.5 rounded-full bg-[#EAE5DC] overflow-hidden"
              >
                <div
                  style={{ width: `${healthMeta.fillPercent}%` }}
                  className={`h-full rounded-full ${healthMeta.barClass}`}
                />
              </div>
            </div>
          </section>

          {/* =========================================================================
              6 PASTEL KPI METRIC CARDS (PROJECT PAGE DESIGN)
             ========================================================================= */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 pt-1">
            {/* Card 1: Soft Mint - Project Value */}
            <div className="bg-[#DDF0E2] border border-[#CBE4D3] rounded-[22px] p-3.5 sm:p-4 text-[#163B24] flex items-center gap-3 transition-all hover:shadow-xs">
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
                <Landmark className="w-4 h-4 text-[#1B4D2E]" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#2E573D] block truncate">
                  Project Value
                </span>
                <div className="text-lg sm:text-xl font-extrabold text-[#112B1B] tabular-nums tracking-tight leading-tight truncate mt-0.5">
                  {formatCurrency(fin.totalContractValue, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#1E6B3B] truncate pt-0.5">
                  Approved BoQ Contract
                </div>
              </div>
            </div>

            {/* Card 2: Soft Sky Blue - Received */}
            <div className="bg-[#DFECFA] border border-[#CCE0F6] rounded-[22px] p-3.5 sm:p-4 text-[#0F2942] flex items-center gap-3 transition-all hover:shadow-xs">
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
                <DollarSign className="w-4 h-4 text-[#1B4D7E]" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#2E5072] block truncate">
                  Received
                </span>
                <div className="text-lg sm:text-xl font-extrabold text-[#0B1E30] tabular-nums tracking-tight leading-tight truncate mt-0.5">
                  {formatCurrency(fin.totalCollected, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#2E5072] truncate pt-0.5 tabular-nums">
                  +{fin.collectionProgressPercent}% Client Paid
                </div>
              </div>
            </div>

            {/* Card 3: Soft Peach - Expenses */}
            <div className="bg-[#FCEAE1] border border-[#F5D8C9] rounded-[22px] p-3.5 sm:p-4 text-[#3D1D12] flex items-center gap-3 transition-all hover:shadow-xs">
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4 text-[#7A3B1E]" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#6E3E28] block truncate">
                  Expenses
                </span>
                <div className="text-lg sm:text-xl font-extrabold text-[#2B150C] tabular-nums tracking-tight leading-tight truncate mt-0.5">
                  {formatCurrency(fin.totalExpenses, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#6E3E28] truncate pt-0.5">
                  Wages, Materials &amp; Ops
                </div>
              </div>
            </div>

            {/* Card 4: Butter Cream - Balance Due */}
            <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[22px] p-3.5 sm:p-4 text-[#2A1E11] flex items-center gap-3 transition-all hover:shadow-xs">
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4 text-[#6B4E1B]" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#5E4A2C] block truncate">
                  Balance Due
                </span>
                <div className="text-lg sm:text-xl font-extrabold text-[#1E1A14] tabular-nums tracking-tight leading-tight truncate mt-0.5">
                  {formatCurrency(fin.outstandingReceivable, currency)}
                </div>
                <div className="text-[11px] font-medium text-[#7A6647] truncate pt-0.5">
                  Pending Balance
                </div>
              </div>
            </div>

            {/* Card 5: Soft Lavender - Project Progress */}
            <div className="bg-[#EAE4FA] border border-[#DDD4F5] rounded-[22px] p-3.5 sm:p-4 text-[#28184C] flex items-center gap-3 transition-all hover:shadow-xs">
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4 text-[#4E3596]" strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#4B397A] truncate">
                    Progress
                  </span>
                  <span className="tabular-nums font-extrabold text-[#1B0F33] text-sm">
                    {progressPercent}%
                  </span>
                </div>
                <div className="w-full bg-white/80 rounded-full h-1.5 overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
                    className="h-full bg-[#4E3596] rounded-full transition-all duration-300"
                  />
                </div>
                <div className="text-[11px] font-medium text-[#4B397A] truncate">
                  Milestone Pacing
                </div>
              </div>
            </div>

            {/* Card 6: Soft Sage Cream (>=0) / Soft Rose (<0) - Projected Margin */}
            <div
              className={`rounded-[22px] p-3.5 sm:p-4 border flex items-center gap-3 transition-all hover:shadow-xs ${
                fin.projectedProfit >= 0
                  ? 'bg-[#ECF4E2] border-[#D8E7C8] text-[#163B24]'
                  : 'bg-[#FAE8EC] border-[#F2D1D9] text-[#3F1221]'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
                <Award
                  className={`w-4 h-4 ${
                    fin.projectedProfit >= 0 ? 'text-[#255939]' : 'text-[#7D263A]'
                  }`}
                  strokeWidth={2}
                />
              </div>
              <div className="min-w-0">
                <span
                  className={`text-xs font-semibold block truncate ${
                    fin.projectedProfit >= 0 ? 'text-[#3A5E47]' : 'text-[#6E2D3D]'
                  }`}
                >
                  Projected Margin
                </span>
                <div
                  className={`text-lg sm:text-xl font-extrabold tabular-nums tracking-tight leading-tight truncate mt-0.5 ${
                    fin.projectedProfit >= 0 ? 'text-[#112B1B]' : 'text-[#2B0D15]'
                  }`}
                >
                  {formatCurrency(fin.projectedProfit, currency)}
                </div>
                <div
                  className={`text-[11px] font-medium truncate pt-0.5 tabular-nums ${
                    fin.projectedProfit >= 0 ? 'text-[#1E6B3B]' : 'text-[#874354]'
                  }`}
                >
                  {fin.projectedMarginPercent >= 0 ? `+${fin.projectedMarginPercent}` : fin.projectedMarginPercent}% Net Operating PnL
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

          <div key={activeMenuSection} className="animate-page-enter">
            {/* SECTION 1: OVERVIEW */}
            {activeMenuSection === 'overview' && (
            <ProjectOverviewSection
              project={activeProject}
              onNavigateSection={(sec) => {
                setInitialQuoteRevisionId(undefined);
                handleSelectSection(sec as ProjectDetailsMenuSection);
              }}
              onOpenQuotationRevision={(revId) => {
                setInitialQuoteRevisionId(revId);
                handleSelectSection('quotations');
              }}
              onOpenDailyLogModal={() => setShowDailyLogModal(true)}
              onOpenExpenseModal={() => setShowExpenseModal(true)}
              onOpenPaymentModal={() => setShowPaymentModal(true)}
              onOpenPhotoModal={() => setShowPhotoModal(true)}
            />
          )}

          {/* SECTION 2: CUSTOMER & SITE */}
          {activeMenuSection === 'customer_site' && (
            <ProjectCustomerSiteSection project={activeProject} />
          )}

          {/* SECTION 3: UNIFIED QUOTATIONS, ADVANCE PAYMENT & PLANNING */}
          {(activeMenuSection === 'quotations' || activeMenuSection === 'advance_planning') && (
            <div className="space-y-5">
              {/* Sub-view Switcher within Step 03 */}
              <div className="bg-white rounded-[22px] border border-[#EAE5DC] px-4 py-3 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1E2522]">
                    Quotations, Advance &amp; Mobilization Plan
                  </h2>
                  <p className="text-xs text-[#6B726E]">
                    Manage customer quote revisions, advance payment sign-off, supervisor assignment, and material plan in one step
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] shrink-0 self-start sm:self-auto">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'quotations', label: 'Quotations & Revisions' },
                      { id: 'planning', label: 'Advance & Plan' },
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

              {(step3SubTab === 'all' || step3SubTab === 'quotations') && (
                <ProjectQuotationsSection
                  project={activeProject}
                  initialRevisionId={initialQuoteRevisionId}
                  onPrintRevision={(rev) => {
                    setPrintQuoteRevision(rev);
                    setShowPrintQuote(true);
                  }}
                />
              )}

              {(step3SubTab === 'all' || step3SubTab === 'planning') && (
                <div className="bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-7 shadow-[0_4px_24px_rgba(0,0,0,0.02)] space-y-4">
                  <div className="border-b border-[#F0EBE3] pb-3">
                    <h2 className="text-xl sm:text-2xl font-black text-[#1E293B] tracking-tight">
                      Advance Payment &amp; Mobilization Planning
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Quotation approval sign-off, advance received, supervisor assignment &amp; material plan
                    </p>
                  </div>
                  <Step4Planning project={activeProject} />
                </div>
              )}
            </div>
          )}

          {/* SECTION 4: SITE LOGS & WAGES */}
          {activeMenuSection === 'site_logs_wages' && (
            <ProjectWagesMusterRollSection
              project={activeProject}
              onOpenDailyLogModal={() => setShowDailyLogModal(true)}
            />
          )}

          {/* SECTION 6: SITE VISITS */}
          {activeMenuSection === 'site_visits' && (
            <div className="space-y-4">
              <div className="bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
                <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                  Section 06
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-[#1E293B] tracking-tight">
                  Site Visits & Surveyor Walkthroughs
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Pre-construction survey appointments, travel allowance records & agronomist inspections
                </p>
              </div>
              <SiteVisitsCalendarView project={activeProject} />
            </div>
          )}

          {/* SECTION 7: STAFF & ALLOCATION */}
          {activeMenuSection === 'staff_allocation' && (
            <div className="space-y-4">
              <div className="bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
                <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                  Section 07
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-[#1E293B] tracking-tight">
                  Staff & Resource Allocation
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Supervisors, horticulturists, masons, sod layers & machinery conflict prevention
                </p>
              </div>
              <ResourceAllocationView initialProjectId={activeProject.id} />
            </div>
          )}

          {/* SECTION 8: MATERIALS & STOCK */}
          {activeMenuSection === 'materials_stock' && (
            <ProjectMaterialsStockSection project={activeProject} />
          )}

          {/* SECTION 9: EXPENSES */}
          {activeMenuSection === 'expenses' && (
            <ProjectExpensesLedgerSection
              project={activeProject}
              onOpenExpenseModal={() => setShowExpenseModal(true)}
            />
          )}

          {/* SECTION 10: GALLERY & PHOTOS */}
          {activeMenuSection === 'gallery_photos' && (
            <ConstructionPhasePhotos
              project={activeProject}
              onOpenUploadModal={() => setShowPhotoModal(true)}
            />
          )}

          {/* SECTION 11: DAILY NOTES */}
          {activeMenuSection === 'daily_notes' && (
            <div className="bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.02)] space-y-4">
              <div className="border-b border-[#F0EBE3] pb-3">
                <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                  Step 10 of 17
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-[#1E293B] tracking-tight">
                  Daily Supervisor Site Notes & Issues
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Field observations, weather conditions, customer remarks & budget alerts
                </p>
              </div>
              <SiteNotesFeed project={activeProject} />
            </div>
          )}

          {/* SECTION 11B: QUICK NOTES (INFORMAL SCRATCHPAD) */}
          {activeMenuSection === 'quick_notes' && (
            <ProjectQuickNotesSection
              project={activeProject}
              onNavigateToFormalNotes={() => handleSelectSection('daily_notes')}
            />
          )}

          {/* SECTION 11C: PROJECT DOCUMENTS & VERSION CONTROL */}
          {activeMenuSection === 'project_documents' && (
            <ProjectDocumentsSection project={activeProject} />
          )}

          {/* SECTION 12: GANTT TIMELINE */}
          {activeMenuSection === 'gantt_timeline' && (
            <div className="bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.02)] space-y-4">
              <div className="border-b border-[#F0EBE3] pb-3">
                <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                  Step 13 of 17
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-[#1E293B] tracking-tight">
                  Project Gantt Timeline & Delivery Schedule
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Excavation, grading, planting, turfing, and illumination milestones against target dates
                </p>
              </div>
              <ProjectGanttTimeline project={activeProject} />
            </div>
          )}

          {/* SECTION 13: VENDOR QUOTES */}
          {activeMenuSection === 'vendor_quotes' && (
            <div className="bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.02)] space-y-4">
              <div className="border-b border-[#F0EBE3] pb-3">
                <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                  Step 14 of 17
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-[#1E293B] tracking-tight">
                  Vendor Quotes & Supplier Price Comparisons
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Compare rates from nurseries, sod farms, stone quarries and fertilizer merchants
                </p>
              </div>
              <VendorPriceComparison project={activeProject} />
            </div>
          )}

          {/* SECTION 14: EXTRA WORK */}
          {activeMenuSection === 'extra_work' && (
            <div className="bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-7 shadow-[0_4px_24px_rgba(0,0,0,0.02)] space-y-4">
              <div className="border-b border-[#F0EBE3] pb-3 flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                    Step 15 of 17
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-[#1E293B] tracking-tight">
                    Extra Work & Customer Scope Variations
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Additional client change requests, variation BoQs & approved extra work charges
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowExtraWorkModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Add Extra Work</span>
                </button>
              </div>
              <Step6ExtraWorkPayments project={activeProject} />
            </div>
          )}

          {/* SECTION 15: BILLING & PAYMENTS */}
          {activeMenuSection === 'billing_payments' && (
            <ProjectBillingPaymentsSection
              project={activeProject}
              onOpenPaymentModal={() => setShowPaymentModal(true)}
            />
          )}

          {/* SECTION 16: HANDOVER & SETTLEMENT */}
          {activeMenuSection === 'handover_settlement' && (
            <div className="bg-white rounded-[26px] sm:rounded-[30px] border border-[#F0EBE3] p-5 sm:p-7 shadow-[0_4px_24px_rgba(0,0,0,0.02)] space-y-4">
              <div className="border-b border-[#F0EBE3] pb-3 flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                    Step 17 of 17
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-[#1E293B] tracking-tight">
                    Final Handover, Warranty & PnL Settlement
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Customer walkthrough sign-off, worker wage clearance & final profit and loss statement
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCompleteModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Complete & Handover</span>
                </button>
              </div>
              <Step7CompletionSettlement
                project={activeProject}
                onOpenSettlementModal={() => setShowPrintSettlement(true)}
              />
            </div>
          )}
          </div>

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
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      handleSaveStep(currentStepMeta.id, { markComplete: true });
                      setShowCompleteModal(true);
                    }}
                    className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save &amp; Finish Project</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* =========================================================================
          4. HEADER ACTION MODALS
         ========================================================================= */}
      <AddDailyLogModal
        isOpen={showDailyLogModal}
        onClose={() => setShowDailyLogModal(false)}
        project={activeProject}
        onSuccess={showToast}
      />

      <AddProjectExpenseModal
        isOpen={showExpenseModal}
        onClose={() => setShowExpenseModal(false)}
        project={activeProject}
        onSuccess={showToast}
      />

      <RecordProjectPaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        project={activeProject}
        onSuccess={showToast}
      />

      <UploadProjectPhotoModal
        isOpen={showPhotoModal}
        onClose={() => setShowPhotoModal(false)}
        project={activeProject}
        onSuccess={showToast}
      />

      <AddProjectExtraWorkModal
        isOpen={showExtraWorkModal}
        onClose={() => setShowExtraWorkModal(false)}
        project={activeProject}
        onSuccess={showToast}
      />

      <CompleteProjectModal
        isOpen={showCompleteModal}
        onClose={() => setShowCompleteModal(false)}
        project={activeProject}
        onSuccess={showToast}
      />

      {/* PRINT & PDF EXPORT MODALS */}
      {showPrintQuote && (
        <PrintableQuotationModal
          project={
            printQuoteRevision
              ? {
                  ...activeProject,
                  step3Quotation: {
                    ...activeProject.step3Quotation,
                    quotationNumber: printQuoteRevision.revisionCode,
                    createdDate: printQuoteRevision.createdDate,
                    items: printQuoteRevision.items,
                    taxPercent: printQuoteRevision.taxPercent,
                    discountAmount: printQuoteRevision.discountAmount,
                    status:
                      printQuoteRevision.status === 'Approved'
                        ? 'Approved'
                        : printQuoteRevision.status === 'Rejected'
                        ? 'Rejected'
                        : 'Sent',
                    approvedDate: printQuoteRevision.approvedDate,
                    approvedByName: printQuoteRevision.approvedByName,
                    approvalReferencePo: printQuoteRevision.approvalReferencePo,
                    clientNotes:
                      printQuoteRevision.notes || activeProject.step3Quotation.clientNotes,
                  },
                }
              : activeProject
          }
          onClose={() => {
            setShowPrintQuote(false);
            setPrintQuoteRevision(null);
          }}
        />
      )}

      {showPrintSettlement && (
        <PrintableSettlementModal
          project={activeProject}
          onClose={() => setShowPrintSettlement(false)}
        />
      )}

      {showSummaryPdfModal && (
        <ProjectSummaryPdfModal
          onClose={() => setShowSummaryPdfModal(false)}
          project={activeProject}
        />
      )}

      {/* EDIT PROJECT MODAL */}
      {showEditProjectModal && (
        <AdaptiveModalShell
          isOpen={showEditProjectModal}
          onClose={() => setShowEditProjectModal(false)}
          title={`Edit Project ${projectCode}`}
          subtitle="Update execution status, client details, supervisor, and location logistics"
          icon={<Edit3 className="w-5 h-5 text-[#7A5108]" />}
          defaultMode="popup"
          popupWidth="max-w-2xl"
          footer={
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
              <button
                type="button"
                onClick={() => setShowEditProjectModal(false)}
                className="px-4 py-2.5 rounded-full font-bold text-xs text-[#5C6661] hover:text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] transition-all text-center cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-project-detail-form"
                className="px-6 py-2.5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-all shadow-sm text-center cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
            </div>
          }
        >
          <form id="edit-project-detail-form" onSubmit={handleSaveEditProject} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="font-bold text-[#4B524E] block mb-1">Project Title *</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-semibold focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>
              <div>
                <label className="font-bold text-[#4B524E] block mb-1">Execution Status</label>
                <select
                  value={editExecStatus}
                  onChange={(e) => setEditExecStatus(e.target.value as 'Pending' | 'Upcoming' | 'In Progress' | 'On Hold' | 'Completed')}
                  className="w-full py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-bold"
                >
                  <option value="In Progress">In Progress</option>
                  <option value="Pending">Pending</option>
                  <option value="Upcoming">Upcoming</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-[#4B524E] block mb-1">Assigned Supervisor</label>
                <input
                  type="text"
                  value={editSupervisorName}
                  onChange={(e) => setEditSupervisorName(e.target.value)}
                  placeholder="Supervisor name"
                  className="w-full py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-semibold focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>
              <div>
                <label className="font-bold text-[#4B524E] block mb-1">Client Name *</label>
                <input
                  type="text"
                  required
                  value={editClientName}
                  onChange={(e) => setEditClientName(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-semibold focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>
              <div>
                <label className="font-bold text-[#4B524E] block mb-1">Client Phone *</label>
                <input
                  type="text"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-semibold tabular-nums focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>
              <div>
                <label className="font-bold text-[#4B524E] block mb-1">City</label>
                <input
                  type="text"
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-semibold focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>
              <div>
                <label className="font-bold text-[#4B524E] block mb-1">Property / Client Type</label>
                <input
                  type="text"
                  value={editClientType}
                  onChange={(e) => setEditClientType(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-semibold focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>
              <div>
                <label className="font-bold text-[#4B524E] block mb-1">Site Location Zone</label>
                <select
                  value={editLocationType}
                  onChange={(e) => setEditLocationType(e.target.value as 'Inside Madurai' | 'Outside Madurai')}
                  className="w-full py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-bold"
                >
                  <option value="Inside Madurai">Inside Madurai</option>
                  <option value="Outside Madurai">Outside Madurai</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-[#4B524E] block mb-1">Total Contract Budget ({currency})</label>
                <input
                  type="number"
                  min={0}
                  value={editBudget}
                  onChange={(e) => setEditBudget(Number(e.target.value) || 0)}
                  className="w-full py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] font-bold tabular-nums focus:outline-none focus:border-[#143D2B] focus:bg-white"
                />
              </div>
              {editLocationType === 'Outside Madurai' && (
                <div className="sm:col-span-2">
                  <label className="font-bold text-[#7A5108] block mb-1">Outstation Logistics Charge ({currency})</label>
                  <input
                    type="number"
                    min={0}
                    value={editOutstationCharge}
                    onChange={(e) => setEditOutstationCharge(Number(e.target.value) || 0)}
                    className="w-full py-2 px-3 rounded-xl border border-[#F3E5C8] bg-[#FCF3E1]/50 text-[#1E2522] font-bold tabular-nums focus:outline-none focus:border-[#143D2B]"
                  />
                </div>
              )}
            </div>
          </form>
        </AdaptiveModalShell>
      )}

      {/* DELETE PROJECT CONFIRMATION MODAL */}
      {showDeleteProjectModal && (
        <AdaptiveModalShell
          isOpen={showDeleteProjectModal}
          onClose={() => setShowDeleteProjectModal(false)}
          title={`Delete Project ${projectCode}?`}
          subtitle="This action permanently removes the project workspace"
          icon={<Trash2 className="w-5 h-5 text-[#7D263A]" />}
          defaultMode="popup"
          popupWidth="max-w-md"
        >
          <div className="space-y-4 text-xs text-[#4B524E]">
            <p className="leading-relaxed">
              Are you sure you want to permanently delete <strong>{activeProject.title}</strong> ({client.clientName})?
              All daily logs, payment records, documents, and milestones for this project will be removed.
            </p>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
              <button
                type="button"
                onClick={() => setShowDeleteProjectModal(false)}
                className="px-4 py-2 rounded-full font-bold text-[#4B524E] hover:bg-[#F7F3EC] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteProject}
                className="px-5 py-2 rounded-full bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Project</span>
              </button>
            </div>
          </div>
        </AdaptiveModalShell>
      )}

      {/* PRINT-ONLY SUMMARY SHEET (Site Assessment & Current P&L) */}
      {!showSummaryPdfModal && !showPrintQuote && !showPrintSettlement && (
        <ProjectPrintSummarySheet project={activeProject} currency={currency} />
      )}

      {/* FLOATING TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="no-print fixed bottom-6 right-6 z-50 bg-neutral-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-fade-in border border-neutral-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-neutral-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
};
