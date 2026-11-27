import React, { useState, useMemo, useEffect } from 'react';
import { LandscapingProject, ActivityHistoryItem, ProjectMilestone, ProjectDocument } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { normalizeExecutionStatus, getProjectProgressPercent } from '../projects/ProjectList';
import {
  Calendar,
  User,
  Clock,
  CheckCircle2,
  TrendingUp,
  Receipt,
  Coins,
  ChevronRight,
  Sparkles,
  Layers,
  Plus,
  Compass,
  ArrowRight,
  Check,
  Edit2,
  Trash2,
  UserX,
  Phone,
  ArrowLeftRight,
  ArrowDownLeft,
  Users,
  Package,
  Wallet,
  Truck,
  Coffee,
  FileText,
  Eye,
  ShieldCheck,
  FolderOpen,
  Paperclip,
  Image as ImageIcon,
  Download,
  Pencil,
} from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import {
  EditActionButton,
  DeleteActionButton,
  DELETE_PILL_BUTTON_BASE,
} from '../common/ActionIconButtons';
import { BlockToggleButton, CollapsibleBody } from '../common/CollapsibleBlock';
import { resolveProjectQuotations } from './ProjectQuotationsSection';
import { ProjectQuickNotesSection } from './ProjectQuickNotesSection';
import { ConstructionPhasePhotos } from './ConstructionPhasePhotos';

interface ProjectOverviewSectionProps {
  project: LandscapingProject;
  onNavigateSection: (sectionId: string) => void;
  onOpenQuotationRevision?: (revisionId: string) => void;
  onOpenDailyLogModal: () => void;
  onOpenExpenseModal: () => void;
  onOpenPaymentModal: () => void;
  onOpenPhotoModal: () => void;
}

export interface ActivityTaskItem {
  id: string;
  name: string;
  status: 'In progress' | 'Pending' | 'Completed';
  category: string;
}

export const ProjectOverviewSection: React.FC<ProjectOverviewSectionProps> = ({
  project,
  onNavigateSection,
  onOpenQuotationRevision,
  onOpenDailyLogModal,
  onOpenExpenseModal,
  onOpenPaymentModal,
  onOpenPhotoModal,
}) => {
  const { projects, updateProject, updateProjectDocument, deleteProjectDocument, currency } = useProjects();
  const fin = calculateProjectFinancials(project);

  // Sub-tabs: Summary | Financials | Activities
  const [activeTab, setActiveTab] = useState<'summary' | 'financials' | 'activities'>('summary');
  const [txFilter, setTxFilter] = useState<'all' | 'received' | 'expenses'>('all');
  const [quotationsBlockOpen, setQuotationsBlockOpen] = useState(true);

  const DOCUMENT_CATEGORIES: ProjectDocument['category'][] = [
    'Site Plan',
    'Contract',
    'Permit',
    'Site Photo',
    'Soil/Water Report',
    'Irrigation Scheme',
    'Invoice / Receipt',
    'Uncategorized',
    'Other',
  ];

  // Document Edit & Delete State
  const [editingDoc, setEditingDoc] = useState<ProjectDocument | null>(null);
  const [editDocTitle, setEditDocTitle] = useState('');
  const [editDocCategory, setEditDocCategory] = useState<ProjectDocument['category']>('Site Plan');
  const [editDocUploadedBy, setEditDocUploadedBy] = useState('');
  const [editDocTagsInput, setEditDocTagsInput] = useState('');
  const [editDocNotes, setEditDocNotes] = useState('');
  const [editDocUrl, setEditDocUrl] = useState('');
  const [deleteConfirmDoc, setDeleteConfirmDoc] = useState<ProjectDocument | null>(null);

  const handleOpenEditDoc = (doc: ProjectDocument, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingDoc(doc);
    setEditDocTitle(doc.title || '');
    setEditDocCategory(doc.category || 'Site Plan');
    setEditDocUploadedBy(doc.uploadedBy || '');
    setEditDocTagsInput((doc.tags || []).join(', '));
    setEditDocNotes(doc.notes || '');
    setEditDocUrl(doc.url || '');
  };

  const handleSaveEditDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc || !editDocTitle.trim()) return;
    const parsedTags = editDocTagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const updates: Partial<ProjectDocument> = {
      title: editDocTitle.trim(),
      category: editDocCategory,
      uploadedBy: editDocUploadedBy.trim() || editingDoc.uploadedBy || 'Landscape Architect',
      tags: parsedTags.length > 0 ? parsedTags : ['Uncategorized'],
      notes: editDocNotes.trim(),
    };
    if (editingDoc.type === 'link' && editDocUrl.trim()) {
      updates.url = editDocUrl.trim();
    }
    updateProjectDocument(project.id, editingDoc.id, updates);
    setEditingDoc(null);
  };

  const handleConfirmDeleteDoc = () => {
    if (!deleteConfirmDoc) return;
    deleteProjectDocument(project.id, deleteConfirmDoc.id);
    setDeleteConfirmDoc(null);
  };

  const { revisions: quotationRevisions, approvedRevision } = useMemo(
    () => resolveProjectQuotations(project, projects),
    [project, projects]
  );

  // =========================================================================
  // 1. DYNAMIC CURRENT ACTIVITIES STATE (Persisted per project)
  // =========================================================================
  const buildDefaultActivities = (proj: LandscapingProject): ActivityTaskItem[] => {
    const ms = proj.step4Planning?.milestones || [];
    if (ms.length > 0) {
      return ms.slice(0, 5).map((m) => ({
        id: `act-${m.id}`,
        name: m.title,
        category: m.phase || 'Site Operations',
        status:
          m.status === 'Completed'
            ? 'Completed'
            : m.status === 'In Progress'
            ? 'In progress'
            : 'Pending',
      }));
    }
    return [];
  };

  const [activities, setActivities] = useState<ActivityTaskItem[]>(() => {
    try {
      const saved = localStorage.getItem(`terraflow_project_activities_${project.id}`);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return buildDefaultActivities(project);
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`terraflow_project_activities_${project.id}`);
      if (saved) {
        setActivities(JSON.parse(saved));
      } else {
        setActivities(buildDefaultActivities(project));
      }
    } catch {
      setActivities(buildDefaultActivities(project));
    }
  }, [project.id]);

  const updateActivities = (updater: (prev: ActivityTaskItem[]) => ActivityTaskItem[]) => {
    setActivities((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(`terraflow_project_activities_${project.id}`, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Activity Edit & Add Modals State
  const [editingActivity, setEditingActivity] = useState<ActivityTaskItem | null>(null);
  const [showAddActivityModal, setShowAddActivityModal] = useState(false);
  const [activityFormName, setActivityFormName] = useState('');
  const [activityFormCategory, setActivityFormCategory] = useState('Turf & Sod Laying');
  const [activityFormStatus, setActivityFormStatus] = useState<ActivityTaskItem['status']>('Pending');

  // Activity Delete Confirmation State
  const [deleteActivityId, setDeleteActivityId] = useState<string | null>(null);

  // Cycle status
  const handleCycleActivityStatus = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    updateActivities((prev) =>
      prev.map((act) => {
        if (act.id !== id) return act;
        const nextMap: Record<ActivityTaskItem['status'], ActivityTaskItem['status']> = {
          'Pending': 'In progress',
          'In progress': 'Completed',
          'Completed': 'Pending',
        };
        return { ...act, status: nextMap[act.status] };
      })
    );
  };

  const handleOpenEditActivity = (act: ActivityTaskItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingActivity(act);
    setActivityFormName(act.name);
    setActivityFormCategory(act.category);
    setActivityFormStatus(act.status);
  };

  const handleSaveEditActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingActivity || !activityFormName.trim()) return;
    updateActivities((prev) =>
      prev.map((act) =>
        act.id === editingActivity.id
          ? {
              ...act,
              name: activityFormName.trim(),
              category: activityFormCategory.trim() || 'Site Operations',
              status: activityFormStatus,
            }
          : act
      )
    );
    setEditingActivity(null);
  };

  const handleCreateActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityFormName.trim()) return;
    const newAct: ActivityTaskItem = {
      id: `act-${Date.now()}`,
      name: activityFormName.trim(),
      category: activityFormCategory.trim() || 'Site Operations',
      status: activityFormStatus,
    };
    updateActivities((prev) => [...prev, newAct]);
    setActivityFormName('');
    setShowAddActivityModal(false);
  };

  const handleDeleteActivity = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    updateActivities((prev) => prev.filter((a) => a.id !== id));
    setDeleteActivityId(null);
  };

  // =========================================================================
  // 2. DYNAMIC PROJECT METADATA (OVERVIEW EDIT MODAL)
  // =========================================================================
  const client = project.step1Enquiry;
  const milestones = project.step4Planning?.milestones || [];
  const completedMilestones = milestones.filter((m) => m.status === 'Completed' || (m.progressPercent || 0) === 100);

  // Computed Progress
  const computedProgress = getProjectProgressPercent(project);
  const [customProgress, setCustomProgress] = useState<number>(computedProgress);
  useEffect(() => {
    setCustomProgress(getProjectProgressPercent(project));
  }, [project.id, computedProgress]);
  const progressPercent = customProgress;

  // Project Supervisor
  const supervisorName = project.step4Planning?.supervisorName;
  const isSupervisorAssigned = Boolean(supervisorName && supervisorName.trim() !== '' && supervisorName.toLowerCase() !== 'not assigned');

  // Dates
  const startDate = project.step1Enquiry?.targetStartDate || project.convertedDate || 'Not set';
  const expectedCompletion = milestones.length > 0 && milestones[milestones.length - 1]?.targetEndDate
    ? milestones[milestones.length - 1].targetEndDate
    : 'Not set';

  const lawnArea = client?.turfRequirement?.lawnAreaSqFt || project.step2SiteVisit?.measurements?.lawnAreaSqFt || 0;
  const turfVariety = client?.turfRequirement?.varietyName || 'Standard Landscape Turf';

  // Overview Edit Modal State
  const [showEditOverviewModal, setShowEditOverviewModal] = useState(false);
  const [formTitle, setFormTitle] = useState(project.title);
  const [formStatus, setFormStatus] = useState<string>(normalizeExecutionStatus(project));
  const [formStartDate, setFormStartDate] = useState(startDate);
  const [formExpectedCompletion, setFormExpectedCompletion] = useState(expectedCompletion);
  const [formSupervisorName, setFormSupervisorName] = useState(supervisorName || '');
  const [formSupervisorPhone, setFormSupervisorPhone] = useState(project.step4Planning?.supervisorPhone || '');
  const [formProgressInput, setFormProgressInput] = useState<number>(progressPercent);
  const [formClientType, setFormClientType] = useState(client.clientType || 'Residential Garden');
  const [formCity, setFormCity] = useState(client.city || '');
  const [formDescription, setFormDescription] = useState(client.notes || '');

  useEffect(() => {
    setFormTitle(project.title);
    setFormStatus(normalizeExecutionStatus(project));
    setFormStartDate(project.step1Enquiry?.targetStartDate || project.convertedDate || '');
    setFormExpectedCompletion(
      milestones.length > 0 && milestones[milestones.length - 1]?.targetEndDate
        ? milestones[milestones.length - 1].targetEndDate
        : ''
    );
    setFormSupervisorName(project.step4Planning?.supervisorName || '');
    setFormSupervisorPhone(project.step4Planning?.supervisorPhone || '');
    setFormProgressInput(getProjectProgressPercent(project));
    setFormClientType(client.clientType || 'Residential Garden');
    setFormCity(client.city || '');
    setFormDescription(client.notes || '');
  }, [project.id]);

  const handleSaveOverview = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomProgress(Number(formProgressInput));

    const updatedMilestones = [...milestones];
    if (formExpectedCompletion && updatedMilestones.length > 0) {
      const lastIdx = updatedMilestones.length - 1;
      updatedMilestones[lastIdx] = {
        ...updatedMilestones[lastIdx],
        targetEndDate: formExpectedCompletion,
        estimatedCompletionDate: formExpectedCompletion,
      };
    }

    const updated: LandscapingProject = {
      ...project,
      title: formTitle.trim(),
      executionStatus: formStatus as LandscapingProject['executionStatus'],
      currentStage: formStatus === 'Completed' ? 'settlement' : project.currentStage,
      step1Enquiry: {
        ...project.step1Enquiry,
        clientType: formClientType,
        city: formCity,
        targetStartDate: formStartDate,
        notes: formDescription,
      },
      step4Planning: {
        ...project.step4Planning,
        supervisorName: formSupervisorName.trim(),
        supervisorPhone: formSupervisorPhone.trim(),
        milestones: updatedMilestones,
      },
      updatedAt: new Date().toISOString().split('T')[0],
    };

    updateProject(updated);
    setShowEditOverviewModal(false);
  };

  // Quick Supervisor Assign / Unassign
  const handleToggleSupervisorAssignment = () => {
    const nextSupervisor = isSupervisorAssigned ? '' : 'Site Supervisor';
    const nextPhone = isSupervisorAssigned ? '' : (project.step4Planning?.supervisorPhone || '');
    const updated: LandscapingProject = {
      ...project,
      step4Planning: {
        ...project.step4Planning,
        supervisorName: nextSupervisor,
        supervisorPhone: nextPhone,
      },
      updatedAt: new Date().toISOString().split('T')[0],
    };
    updateProject(updated);
  };

  // =========================================================================
  // 3. DYNAMIC UPCOMING MILESTONE STATE (Persisted to project.step4Planning.milestones)
  // =========================================================================
  const upcomingMilestoneFromData = milestones.find((m) => m.status !== 'Completed' && (m.progressPercent || 0) < 100) || milestones[0] || null;
  const [milestoneTitle, setMilestoneTitle] = useState(upcomingMilestoneFromData?.title || '');
  const [milestoneDate, setMilestoneDate] = useState(upcomingMilestoneFromData?.targetEndDate || new Date().toISOString().split('T')[0]);
  const [milestoneAssignee, setMilestoneAssignee] = useState(upcomingMilestoneFromData?.assignee || supervisorName || '');
  const [milestoneProgress, setMilestoneProgress] = useState(upcomingMilestoneFromData?.progressPercent || 0);
  const [milestoneNotes, setMilestoneNotes] = useState(upcomingMilestoneFromData?.notes || '');

  useEffect(() => {
    setMilestoneTitle(upcomingMilestoneFromData?.title || '');
    setMilestoneDate(upcomingMilestoneFromData?.targetEndDate || new Date().toISOString().split('T')[0]);
    setMilestoneAssignee(upcomingMilestoneFromData?.assignee || supervisorName || '');
    setMilestoneProgress(upcomingMilestoneFromData?.progressPercent || 0);
    setMilestoneNotes(upcomingMilestoneFromData?.notes || '');
  }, [project.id, upcomingMilestoneFromData?.id]);

  // Milestone Edit & Delete Confirmation Modal
  const [showEditMilestoneModal, setShowEditMilestoneModal] = useState(false);
  const [showDeleteMilestoneModal, setShowDeleteMilestoneModal] = useState(false);

  const handleSaveMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneTitle.trim()) return;
    let nextMilestones: ProjectMilestone[];
    if (upcomingMilestoneFromData) {
      nextMilestones = milestones.map((m) =>
        m.id === upcomingMilestoneFromData.id
          ? {
              ...m,
              title: milestoneTitle.trim(),
              targetEndDate: milestoneDate,
              estimatedCompletionDate: milestoneDate,
              assignee: milestoneAssignee.trim(),
              progressPercent: Number(milestoneProgress) || 0,
              status: Number(milestoneProgress) >= 100 ? 'Completed' : Number(milestoneProgress) > 0 ? 'In Progress' : 'Pending',
              notes: milestoneNotes.trim(),
            }
          : m
      );
    } else {
      const created: ProjectMilestone = {
        id: `ms-${Date.now()}`,
        title: milestoneTitle.trim(),
        startDate: new Date().toISOString().split('T')[0],
        targetEndDate: milestoneDate || new Date().toISOString().split('T')[0],
        estimatedCompletionDate: milestoneDate || new Date().toISOString().split('T')[0],
        progressPercent: Number(milestoneProgress) || 0,
        status: Number(milestoneProgress) >= 100 ? 'Completed' : Number(milestoneProgress) > 0 ? 'In Progress' : 'Pending',
        assignee: milestoneAssignee.trim() || supervisorName || 'Site Supervisor',
        notes: milestoneNotes.trim(),
      };
      nextMilestones = [...milestones, created];
    }

    updateProject({
      ...project,
      step4Planning: {
        ...project.step4Planning,
        milestones: nextMilestones,
      },
      updatedAt: new Date().toISOString().split('T')[0],
    });
    setShowEditMilestoneModal(false);
  };

  const handleConfirmDeleteUpcomingMilestone = () => {
    if (!upcomingMilestoneFromData) {
      setShowDeleteMilestoneModal(false);
      return;
    }
    const nextMilestones = milestones.filter((m) => m.id !== upcomingMilestoneFromData.id);
    updateProject({
      ...project,
      step4Planning: {
        ...project.step4Planning,
        milestones: nextMilestones,
      },
      updatedAt: new Date().toISOString().split('T')[0],
    });
    setShowDeleteMilestoneModal(false);
  };

  // =========================================================================
  // 4. DYNAMIC ACTIVITIES AUDIT LOGS (Derived & Persisted on project.activityLogs)
  // =========================================================================
  const auditLogs = useMemo(() => {
    return (project.activityLogs || []).map((a) => ({
      id: a.id,
      date: a.timestamp?.split('T')[0] || '',
      title: a.title,
      user: a.performedBy || 'Operations Team',
      detail: a.description,
      category: a.type.replace(/_/g, ' '),
      raw: a,
    }));
  }, [project.activityLogs]);

  const [showAddAuditModal, setShowAddAuditModal] = useState(false);
  const [editingAuditLog, setEditingAuditLog] = useState<ActivityHistoryItem | null>(null);
  const [deleteAuditLogId, setDeleteAuditLogId] = useState<string | null>(null);
  const [newAuditTitle, setNewAuditTitle] = useState('');
  const [newAuditDetail, setNewAuditDetail] = useState('');
  const [newAuditCategory, setNewAuditCategory] = useState<ActivityHistoryItem['type']>('status_changed');

  const handleAddAuditLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAuditTitle.trim()) return;
    const newEntry: ActivityHistoryItem = {
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: newAuditCategory,
      title: newAuditTitle.trim(),
      description: newAuditDetail.trim() || 'Recorded site activity event.',
      performedBy: supervisorName || 'Site Lead',
    };
    updateProject({
      ...project,
      activityLogs: [newEntry, ...(project.activityLogs || [])],
      updatedAt: new Date().toISOString().split('T')[0],
    });
    setNewAuditTitle('');
    setNewAuditDetail('');
    setShowAddAuditModal(false);
  };

  const handleOpenEditAuditLog = (item: ActivityHistoryItem) => {
    setEditingAuditLog(item);
    setNewAuditTitle(item.title);
    setNewAuditDetail(item.description);
    setNewAuditCategory(item.type);
  };

  const handleSaveEditAuditLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAuditLog || !newAuditTitle.trim()) return;
    const updatedLogs = (project.activityLogs || []).map((a) =>
      a.id === editingAuditLog.id
        ? {
            ...a,
            title: newAuditTitle.trim(),
            description: newAuditDetail.trim() || a.description,
            type: newAuditCategory,
          }
        : a
    );
    updateProject({
      ...project,
      activityLogs: updatedLogs,
      updatedAt: new Date().toISOString().split('T')[0],
    });
    setEditingAuditLog(null);
    setNewAuditTitle('');
    setNewAuditDetail('');
  };

  const handleConfirmDeleteAuditLog = () => {
    if (!deleteAuditLogId) return;
    updateProject({
      ...project,
      activityLogs: (project.activityLogs || []).filter((a) => a.id !== deleteAuditLogId),
      updatedAt: new Date().toISOString().split('T')[0],
    });
    setDeleteAuditLogId(null);
  };

  // =========================================================================
  // 5. PAYMENT TRANSACTIONS LEDGER ITEMS (DERIVED FROM PROJECT DATA)
  // =========================================================================
  const paymentTransactions = useMemo(() => {
    const list: Array<{
      id: string;
      type: 'received' | 'expense';
      title: string;
      subtitle: string;
      amount: number;
      icon: 'inflow' | 'labour' | 'materials' | 'salary' | 'transport' | 'food' | 'misc';
    }> = [];

    if (fin.advanceReceived > 0) {
      list.push({
        id: 'tx-advance',
        type: 'received',
        title: 'Client advance',
        subtitle: `Advance payment · ${project.step4Planning?.advancePaymentDate || project.convertedDate || 'Mobilization'}`,
        amount: fin.advanceReceived,
        icon: 'inflow',
      });
    }

    (project.step6ExtraWork?.partPayments || []).forEach((p) => {
      if ((Number(p.amount) || 0) > 0) {
        list.push({
          id: `tx-part-${p.id}`,
          type: 'received',
          title: p.milestoneTitle || 'Milestone payment',
          subtitle: `${p.paymentMode || 'Bank Transfer'} · ${p.date}`,
          amount: Number(p.amount) || 0,
          icon: 'inflow',
        });
      }
    });

    if (fin.settlementPaymentReceived > 0) {
      list.push({
        id: 'tx-settlement',
        type: 'received',
        title: 'Final settlement payment',
        subtitle: `Handover settlement · ${project.step7Settlement?.settlementPaymentDate || 'Completed'}`,
        amount: fin.settlementPaymentReceived,
        icon: 'inflow',
      });
    }

    const eb = fin.expenseBreakdown;
    if (eb.totalLabourCost > 0) {
      list.push({
        id: 'tx-labour',
        type: 'expense',
        title: 'Labour wages',
        subtitle: 'Wages · Daily workers',
        amount: eb.totalLabourCost,
        icon: 'labour',
      });
    }

    if (eb.materialsUsedTotal > 0) {
      list.push({
        id: 'tx-materials',
        type: 'expense',
        title: 'Sod, soil and irrigation materials',
        subtitle: 'Materials · Purchased',
        amount: eb.materialsUsedTotal,
        icon: 'materials',
      });
    }

    if (eb.supervisorSalaryTotal > 0) {
      list.push({
        id: 'tx-salary',
        type: 'expense',
        title: 'Supervisor salary',
        subtitle: `Salary · ${supervisorName || 'Site Supervisor'}`,
        amount: eb.supervisorSalaryTotal,
        icon: 'salary',
      });
    }

    const transportSum = eb.transportExpensesTotal + eb.fuelTotal + eb.distanceExpenses;
    if (transportSum > 0) {
      list.push({
        id: 'tx-transport',
        type: 'expense',
        title: 'Transport & fuel',
        subtitle: 'Transport · Material delivery',
        amount: transportSum,
        icon: 'transport',
      });
    }

    const foodSum = eb.foodMealsTotal + eb.teaSnacksTotal;
    if (foodSum > 0) {
      list.push({
        id: 'tx-food',
        type: 'expense',
        title: 'Food and tea',
        subtitle: 'Site food · Daily',
        amount: foodSum,
        icon: 'food',
      });
    }

    const miscSum = eb.consumablesTotal + eb.miscExpensesTotal + eb.extraWorkCost;
    if (miscSum > 0) {
      list.push({
        id: 'tx-misc',
        type: 'expense',
        title: 'Tools, consumables & site ops',
        subtitle: 'Consumables · Site expenses',
        amount: miscSum,
        icon: 'misc',
      });
    }

    return list;
  }, [fin, project, supervisorName]);

  const filteredTransactions = useMemo(() => {
    if (txFilter === 'received') return paymentTransactions.filter((t) => t.type === 'received');
    if (txFilter === 'expenses') return paymentTransactions.filter((t) => t.type === 'expense');
    return paymentTransactions;
  }, [paymentTransactions, txFilter]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* =======================================================================
          1. TOP SUB-TABS: Summary | Financials | Activities
         ======================================================================= */}
      <div className="bg-white rounded-[20px] border border-[#EAE5DC] px-3 py-2 shadow-[0_2px_10px_rgba(0,0,0,0.015)] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'summary'
                ? 'bg-[#DDF0E4] text-[#143D2B]'
                : 'text-[#4B524E] hover:text-black hover:bg-[#F7F3EC]'
            }`}
          >
            Summary
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('financials')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'financials'
                ? 'bg-[#DDF0E4] text-[#143D2B]'
                : 'text-[#4B524E] hover:text-black hover:bg-[#F7F3EC]'
            }`}
          >
            Financials
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('activities')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'activities'
                ? 'bg-[#DDF0E4] text-[#143D2B]'
                : 'text-[#4B524E] hover:text-black hover:bg-[#F7F3EC]'
            }`}
          >
            <span>Activities</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-[#E5F2EA] text-[#1D5B3F] tabular-nums font-bold leading-none">
              {activities.length + auditLogs.length}
            </span>
          </button>
        </div>

        {/* Quick Shortcut Buttons */}
        <div className="flex items-center gap-1.5 text-xs flex-wrap">
          <button
            type="button"
            onClick={onOpenDailyLogModal}
            className="px-3.5 py-1.5 rounded-full bg-[#F4F3F0] hover:bg-[#EAE7E1] text-[#2D3330] font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3 h-3" />
            <span>Log Day</span>
          </button>
          <button
            type="button"
            onClick={onOpenExpenseModal}
            className="px-3.5 py-1.5 rounded-full bg-[#FDF0CC] hover:bg-[#FAE5B0] text-[#7A5108] font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3 h-3" />
            <span>Expense</span>
          </button>
          <button
            type="button"
            onClick={onOpenPaymentModal}
            className="px-3.5 py-1.5 rounded-full bg-[#DCEBFC] hover:bg-[#C8E0FA] text-[#184B8C] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Payment</span>
          </button>
          <button
            type="button"
            onClick={() => setShowEditOverviewModal(true)}
            className="px-4 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Edit all Project Overview parameters"
          >
            <span>Edit Overview</span>
          </button>
        </div>
      </div>

      {/* =======================================================================
          2. TAB 1: SUMMARY (DETAILED OVERVIEW PAGE)
         ======================================================================= */}
      {activeTab === 'summary' && (
        <div className="space-y-5">
          {/* Main Hero Card: Project Progress & Key Metadata */}
          <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="font-mono font-bold text-[#17593A] bg-[#E9F4ED] px-2.5 py-0.5 rounded-lg">
                    {project.convertedProjectId || project.code || 'PRJ-0024'}
                  </span>
                  <span className="font-semibold text-[#4B524E]">
                    {client.clientType || 'Residential Garden'}
                  </span>
                  <span className="text-[#9AA09C]">·</span>
                  <span className="text-[#6B726E] font-medium">
                    {client.city || 'Madurai'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E2522] tracking-tight">
                    {project.title}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      formStatus === 'Completed'
                        ? 'bg-[#DDF0E4] text-[#143D2B]'
                        : formStatus === 'On Hold'
                        ? 'bg-[#FDF0CC] text-[#7A5108]'
                        : 'bg-[#DCEBFC] text-[#184B8C]'
                    }`}
                  >
                    {formStatus}
                  </span>
                </div>

                <div className="flex items-center gap-4 flex-wrap text-xs text-[#4B524E]">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#FCF3E1] text-[#8C5B0A] flex items-center justify-center shrink-0">
                      <User className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      Customer: <strong className="text-[#1E2522] font-bold">{client.clientName}</strong>
                      {client.companyName ? ` · ${client.companyName}` : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#EFEBFB] text-[#523A96] flex items-center justify-center shrink-0">
                      <Phone className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      Phone No.: <strong className="text-[#1E2522] font-bold tabular-nums">{client.phone || 'Not provided'}</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Project Completion Soft Mint Widget */}
              <div className="bg-[#E9F4ED] border border-[#D4E9DC] rounded-2xl p-4 sm:px-5 min-w-[260px] space-y-2.5 shrink-0">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#3B6E54]">
                    Project Completion
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowEditOverviewModal(true)}
                    className="text-2xl font-extrabold tabular-nums text-[#143D2B] hover:opacity-80 transition-opacity cursor-pointer"
                    title="Adjust completion %"
                  >
                    {progressPercent}%
                  </button>
                </div>

                <div className="w-full bg-[#CBE4D4] rounded-full h-2 overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
                    className="h-full bg-[#2B8A5B] rounded-full transition-all duration-500"
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#3B6E54]">
                  <span>{completedMilestones.length} of {milestones.length || 5} stages delivered</span>
                  <span className="font-semibold text-[#143D2B]">{formStatus}</span>
                </div>
              </div>
            </div>

            {/* Project Parameters 4-Column Soft Pastel Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* Parameter 1: Start Date */}
              <div className="p-3.5 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8] space-y-1 relative group">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#7A6647] uppercase tracking-wider block">
                    Start Date
                  </span>
                  <EditActionButton
                    size="xs"
                    onClick={() => setShowEditOverviewModal(true)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Edit start date"
                  />
                </div>
                <div className="text-base font-extrabold text-[#1E1A14] tabular-nums">
                  {startDate}
                </div>
                <span className="text-[11px] text-[#7A6647] block">Mobilization commenced</span>
              </div>

              {/* Parameter 2: Expected Completion */}
              <div className="p-3.5 rounded-2xl bg-[#E9F2FC] border border-[#D6E6F9] space-y-1 relative group">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#46688A] uppercase tracking-wider block">
                    Expected Completion
                  </span>
                  <EditActionButton
                    size="xs"
                    onClick={() => setShowEditOverviewModal(true)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Edit expected completion"
                  />
                </div>
                <div className="text-base font-extrabold text-[#102438] tabular-nums">
                  {expectedCompletion}
                </div>
                <span className="text-[11px] text-[#46688A] block">Target handover schedule</span>
              </div>

              {/* Parameter 3: Project Supervisor */}
              <div className="p-3.5 rounded-2xl bg-[#EFEBFB] border border-[#DFD8F7] space-y-1 relative group">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#6B5A96] uppercase tracking-wider block">
                    Project Supervisor
                  </span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <EditActionButton
                      size="xs"
                      onClick={() => setShowEditOverviewModal(true)}
                      title="Edit supervisor"
                    />
                    <button
                      type="button"
                      onClick={handleToggleSupervisorAssignment}
                      title={isSupervisorAssigned ? 'Unassign supervisor' : 'Assign supervisor'}
                      className="p-0.5 rounded text-[#6B5A96] hover:text-rose-600 cursor-pointer"
                    >
                      {isSupervisorAssigned ? <UserX className="w-3 h-3" /> : <User className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
                <div className="text-base font-extrabold truncate">
                  <span className={isSupervisorAssigned ? 'text-[#1E143B]' : 'text-[#6B5A96] italic'}>
                    {isSupervisorAssigned ? supervisorName : 'Not assigned'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#6B5A96] truncate">
                    {isSupervisorAssigned ? 'Senior Site Agronomist' : 'Pending lead'}
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleSupervisorAssignment}
                    className="text-[11px] font-bold text-[#4E2F8E] hover:underline cursor-pointer shrink-0 ml-2"
                  >
                    {isSupervisorAssigned ? 'Change' : 'Assign Now'}
                  </button>
                </div>
              </div>

              {/* Parameter 4: Plot & Lawn Area */}
              <div className="p-3.5 rounded-2xl bg-[#E4F3EA] border border-[#CFE8D9] space-y-1 relative group">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#3B6E54] uppercase tracking-wider block">
                    Plot & Lawn Area
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('customer_site')}
                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-[#3B6E54] hover:text-[#123825] transition-opacity cursor-pointer"
                    title="View survey dimensions"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="text-base font-extrabold text-[#123825] tabular-nums">
                  {lawnArea.toLocaleString()} sq ft
                </div>
                <span className="text-[11px] text-[#3B6E54] block">{turfVariety.split(' ')[0]} Natural Turf</span>
              </div>
            </div>
          </div>

          {/* ===================================================================
              2-Column Section: Current Activities + Upcoming Milestone & Financial Summary
             =================================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: Current Activities Card */}
            <div className="lg:col-span-7 bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#F1EDE5]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#E9F4ED] text-[#17593A] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[#1E2522]">
                      Current Activities
                    </h3>
                    <p className="text-xs text-[#6B726E]">
                      On-site task execution and operation queue
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActivityFormName('');
                    setActivityFormCategory('Turf & Sod Laying');
                    setActivityFormStatus('Pending');
                    setShowAddActivityModal(true);
                  }}
                  className="px-4 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Task</span>
                </button>
              </div>

              {/* Interactive Activities List */}
              <div className="space-y-2.5">
                {activities.length === 0 ? (
                  <div className="p-8 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2">
                    <p className="text-xs text-[#6B726E]">No current activities. Add a task to start tracking.</p>
                    <button
                      type="button"
                      onClick={() => setShowAddActivityModal(true)}
                      className="px-4 py-1.5 bg-black text-white rounded-full text-xs font-bold cursor-pointer"
                    >
                      Add First Activity
                    </button>
                  </div>
                ) : (
                  activities.map((act) => {
                    const isInProgress = act.status === 'In progress';
                    const isCompleted = act.status === 'Completed';

                    return (
                      <div
                        key={act.id}
                        onClick={() => handleCycleActivityStatus(act.id)}
                        className="px-4 py-3 rounded-2xl border border-[#EFEAE0] hover:border-[#DED7CA] bg-[#FAF8F4] hover:bg-[#F5F2EB] transition-all flex items-center justify-between gap-3 cursor-pointer group"
                        title="Click to cycle status: Pending -> In progress -> Completed"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => handleCycleActivityStatus(act.id, e)}
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs transition-colors cursor-pointer ${
                              isCompleted
                                ? 'bg-[#DDF0E4] text-[#165738]'
                                : isInProgress
                                ? 'bg-[#DCEBFC] text-[#184B8C]'
                                : 'bg-[#FDF0CC] text-[#7A5108]'
                            }`}
                          >
                            {isCompleted ? <Check className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          </button>

                          <div className="min-w-0">
                            <span
                              className={`text-sm font-bold block truncate ${
                                isCompleted ? 'text-[#4B524E]' : 'text-[#1E2522]'
                              }`}
                            >
                              {act.name}
                            </span>
                            <span className="text-[11px] text-[#6B726E] block truncate">
                              {act.category} · Click to cycle status
                            </span>
                          </div>
                        </div>

                        {/* Status Badge + Action Buttons */}
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap ${
                              isInProgress
                                ? 'bg-[#DCEBFC] text-[#184B8C]'
                                : isCompleted
                                ? 'bg-[#DDF0E4] text-[#165738]'
                                : 'bg-[#FDF0CC] text-[#7A5108]'
                            }`}
                          >
                            {act.status}
                          </span>

                          <EditActionButton
                            onClick={(e) => handleOpenEditActivity(act, e)}
                            title="Edit activity"
                          />

                          <DeleteActionButton
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteActivityId(act.id);
                            }}
                            title="Delete activity"
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="pt-2 flex items-center justify-between text-xs text-[#6B726E] border-t border-[#F1EDE5]">
                <span>Total: {activities.length} activity items</span>
                <button
                  type="button"
                  onClick={() => onNavigateSection('site_logs_wages')}
                  className="font-bold text-[#143D2B] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Site Logs &amp; Wages</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* RIGHT: Upcoming Milestone Card (Soft Lavender) + Financial Summary Card */}
            <div className="lg:col-span-5 space-y-4">
              {upcomingMilestoneFromData ? (
                <div className="bg-[#F2EEFC] border border-[#E2DAF7] rounded-[24px] p-5 text-[#1F1B2E] space-y-3.5 relative group">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A429D]">
                      Upcoming Milestone
                    </span>

                    <div className="flex items-center gap-1.5">
                      <EditActionButton
                        size="sm"
                        onClick={() => setShowEditMilestoneModal(true)}
                        title="Edit milestone"
                      />

                      <DeleteActionButton
                        size="sm"
                        onClick={() => setShowDeleteMilestoneModal(true)}
                        title="Delete milestone"
                      />

                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/90 text-[#523A96] border border-[#DFD6F7]">
                        {upcomingMilestoneFromData.priority || 'Active Priority'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-lg font-extrabold text-[#1E1A2E] tracking-tight">
                      {upcomingMilestoneFromData.title}
                    </h4>
                    <p className="text-xs text-[#595173]">
                      {upcomingMilestoneFromData.notes || `Target: ${upcomingMilestoneFromData.targetEndDate} · ${upcomingMilestoneFromData.assignee || 'Assigned to supervisor'}`}
                    </p>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1.5 pt-0.5">
                    <div className="flex items-center justify-between text-xs text-[#3C3357] font-semibold">
                      <span>Milestone Readiness</span>
                      <span className="tabular-nums text-[#1E1A2E] font-bold">{upcomingMilestoneFromData.progressPercent || 0}%</span>
                    </div>
                    <div className="w-full bg-[#DFD7F5] rounded-full h-2 overflow-hidden">
                      <div
                        style={{ width: `${upcomingMilestoneFromData.progressPercent || 0}%` }}
                        className="bg-[#7E5BC7] h-full rounded-full transition-all duration-300"
                      />
                    </div>
                  </div>

                  <div className="pt-2.5 flex items-center justify-between border-t border-[#E3DCF6] text-xs">
                    <span className="text-[#595173] font-medium">
                      Supervisor: {upcomingMilestoneFromData.assignee || (isSupervisorAssigned ? supervisorName : 'Not assigned')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateSection('gantt_timeline')}
                      className="font-bold text-[#4E2F8E] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>View Gantt</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-[24px] bg-[#FAF8F4] border border-[#EAE5DC] text-center space-y-3">
                  <p className="text-xs text-[#6B726E]">No upcoming milestones scheduled yet.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setMilestoneTitle('');
                      setMilestoneDate(new Date().toISOString().split('T')[0]);
                      setMilestoneAssignee(supervisorName || '');
                      setMilestoneProgress(0);
                      setMilestoneNotes('');
                      setShowEditMilestoneModal(true);
                    }}
                    className="px-4 py-1.5 rounded-full bg-black text-white text-xs font-bold cursor-pointer"
                  >
                    + Add Milestone
                  </button>
                </div>
              )}

              {/* Quick Financial Snapshot Card */}
              <div className="bg-white rounded-[24px] border border-[#EAE5DC] p-5 shadow-[0_2px_10px_rgba(0,0,0,0.015)] space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#F1EDE5]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E]">
                    Financial Summary
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('billing_payments')}
                    className="text-xs font-bold text-[#143D2B] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Payment Ledger</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-[#F6F4EF]">
                    <span className="text-[#6B726E] font-medium">Project Value</span>
                    <span className="tabular-nums font-bold text-[#1E2522] text-sm">
                      {formatCurrency(fin.totalContractValue, currency)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-[#F6F4EF]">
                    <span className="text-[#6B726E] font-medium">Received Inflow</span>
                    <span className="tabular-nums font-bold text-[#165738] text-sm">
                      {formatCurrency(fin.totalCollected, currency)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <span className="text-[#6B726E] font-medium">Daily Site Expenses</span>
                    <span className="tabular-nums font-bold text-[#1E2522] text-sm">
                      {formatCurrency(fin.totalExpenses, currency)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[#143D2B] bg-[#E9F4ED] px-3.5 py-2.5 rounded-xl">
                    <span className="font-bold">Outstanding Balance Due</span>
                    <span className="tabular-nums font-extrabold text-sm">
                      {formatCurrency(fin.outstandingReceivable, currency)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ===================================================================
              2B. APPROVED QUOTATION & REVISIONS SUMMARY SECTION
             =================================================================== */}
          <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)]">
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
              onClick={() => setQuotationsBlockOpen((prev) => !prev)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#E9F4ED] text-[#143D2B] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[#1E2522]">
                    Quotations & Approved Quote
                  </h3>
                  <p className="text-xs text-[#6B726E] truncate">
                    {quotationRevisions.length} quotation revision{quotationRevisions.length !== 1 ? 's' : ''} ·{' '}
                    {approvedRevision
                      ? `Approved: ${approvedRevision.revisionCode}`
                      : 'Pending client approval'}
                  </p>
                </div>
              </div>

              <div
                className="flex items-center gap-2 shrink-0 flex-wrap"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onNavigateSection('quotations')}
                  className="px-3.5 py-1.5 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#143D2B] border border-[#EAE5DC] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Open Quotation Explorer</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <BlockToggleButton
                  isOpen={quotationsBlockOpen}
                  onToggle={() => setQuotationsBlockOpen((prev) => !prev)}
                  title="Quotations & Approved Quote"
                />
              </div>
            </div>

            <CollapsibleBody isOpen={quotationsBlockOpen}>
              <div className="mt-4 pt-4 border-t border-[#F1EDE5] grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Left: Approved Quotation Highlight */}
                <div className="lg:col-span-5 p-4 rounded-2xl bg-[#E9F4ED] border border-[#CBE4D4] flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#143D2B]">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Approved Quotation</span>
                      </span>
                      {approvedRevision && (
                        <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-black text-white">
                          {approvedRevision.revisionCode}
                        </span>
                      )}
                    </div>

                    {approvedRevision ? (
                      <>
                        <div className="text-2xl font-extrabold text-[#123825] tabular-nums pt-1">
                          {formatCurrency(
                            project.originalContractValue ?? approvedRevision.grandTotal,
                            currency
                          )}
                        </div>
                        <p className="text-xs text-[#2A5C43]">
                          Approved by{' '}
                          <strong className="font-bold">
                            {approvedRevision.approvedByName || client.clientName}
                          </strong>
                          {approvedRevision.approvedDate ? ` on ${approvedRevision.approvedDate}` : ''}
                        </p>
                        <p className="text-[11px] text-[#3B6E54] line-clamp-2">
                          {approvedRevision.changeDescription ||
                            approvedRevision.notes ||
                            `${(approvedRevision.items || []).length} BOQ line items locked for execution`}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-[#4B524E] pt-1">
                        No formally locked quotation yet. Review the revisions list to inspect line items.
                      </p>
                    )}
                  </div>

                  {approvedRevision && (
                    <div className="pt-2 border-t border-[#CBE4D4] flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#2A5C43] tabular-nums">
                        {(approvedRevision.items || []).length} BOQ items
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenQuotationRevision
                            ? onOpenQuotationRevision(approvedRevision.id)
                            : onNavigateSection('quotations')
                        }
                        className="font-bold text-[#143D2B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect Approved BOQ</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Right: Quotations & Revisions Quick List */}
                <div className="lg:col-span-7 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#4B524E] px-1">
                    <span>Quotation Revisions ({quotationRevisions.length})</span>
                    <span className="text-[11px] font-medium text-[#6B726E]">
                      Click any revision to view full BOQ & diff
                    </span>
                  </div>

                  <div className="divide-y divide-[#F1EDE5] border border-[#EAE5DC] rounded-2xl overflow-hidden bg-[#FAF8F4]/50">
                    {quotationRevisions.map((rev, idx) => {
                      const isApp = rev.status === 'Approved' || rev.id === approvedRevision?.id;
                      return (
                        <button
                          key={rev.id}
                          type="button"
                          onClick={() =>
                            onOpenQuotationRevision
                              ? onOpenQuotationRevision(rev.id)
                              : onNavigateSection('quotations')
                          }
                          className="w-full text-left px-4 py-3 hover:bg-[#E9F4ED]/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-extrabold text-[#143D2B]">
                                {rev.revisionCode}
                              </span>
                              <span className="text-[11px] font-semibold text-[#6B726E]">
                                V{rev.versionNumber || idx + 1} · {rev.createdDate}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  isApp
                                    ? 'bg-[#DDF0E4] text-[#143D2B]'
                                    : rev.status === 'Superseded'
                                    ? 'bg-[#F4F3F0] text-[#5C6661]'
                                    : 'bg-[#E9F2FC] text-[#184B8C]'
                                }`}
                              >
                                {isApp ? 'Approved' : rev.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#6B726E] truncate mt-0.5">
                              {rev.changeDescription || rev.notes || `${(rev.items || []).length} BOQ items`}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-sm font-extrabold text-[#1E2522] tabular-nums">
                              {formatCurrency(rev.grandTotal, currency)}
                            </span>
                            <span className="text-xs font-bold text-[#143D2B] inline-flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">View</span>
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </CollapsibleBody>
          </div>

          {/* ===================================================================
              2C. PROJECT DOCUMENTS (SITE PHOTOS, PDF PLANS & CONTRACTS)
             =================================================================== */}
          <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#E9F2FC] text-[#184B8C] flex items-center justify-center shrink-0">
                  <FolderOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[#1E2522] flex items-center gap-2 flex-wrap">
                    <span>Project Documents</span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[#4B524E] tabular-nums">
                      {(project.documents || []).length} attached
                    </span>
                  </h3>
                  <p className="text-xs text-[#6B726E] truncate">
                    Site photos, PDF landscape plans, signed contracts &amp; municipal permits
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigateSection('project_documents')}
                  className="px-4 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>Attach / Manage Documents</span>
                </button>
              </div>
            </div>

            {(() => {
              const docs = project.documents || [];
              const sitePhotosCount = docs.filter(
                d => d.category === 'Site Photo' || d.mimeType?.startsWith('image/')
              ).length;
              const plansCount = docs.filter(
                d => d.category === 'Site Plan' || d.category === 'Irrigation Scheme'
              ).length;
              const contractsCount = docs.filter(
                d => d.category === 'Contract' || d.category === 'Permit'
              ).length;

              return (
                <>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => onNavigateSection('project_documents')}
                      className="text-left p-3 rounded-2xl bg-[#EFEBFB]/70 border border-[#DFD8F7] hover:border-[#C5B9EE] transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] font-bold text-[#523A96]">Site Photos</div>
                      <div className="text-lg font-extrabold text-[#1E143B] tabular-nums mt-0.5">
                        {sitePhotosCount}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateSection('project_documents')}
                      className="text-left p-3 rounded-2xl bg-[#E9F2FC]/80 border border-[#D6E6F9] hover:border-[#B5D2F4] transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] font-bold text-[#184B8C]">PDF &amp; Site Plans</div>
                      <div className="text-lg font-extrabold text-[#102438] tabular-nums mt-0.5">
                        {plansCount}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateSection('project_documents')}
                      className="text-left p-3 rounded-2xl bg-[#E9F4ED] border border-[#CBE4D4] hover:border-[#A7D3B8] transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] font-bold text-[#17593A]">Contracts &amp; Permits</div>
                      <div className="text-lg font-extrabold text-[#123825] tabular-nums mt-0.5">
                        {contractsCount}
                      </div>
                    </button>
                  </div>

                  {docs.length === 0 ? (
                    <div className="p-6 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2">
                      <p className="text-xs text-[#6B726E]">
                        No site photos, PDF plans, or contracts attached to this project yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('project_documents')}
                        className="px-4 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Attach First Document</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {docs.slice(0, 4).map((doc) => {
                          const isImg =
                            doc.mimeType?.startsWith('image/') ||
                            doc.url?.startsWith('data:image/') ||
                            /\.(jpg|jpeg|png|webp|svg)$/i.test(doc.fileName || '');
                          return (
                            <div
                              key={doc.id}
                              onClick={() => onNavigateSection('project_documents')}
                              className="p-3 rounded-2xl border border-[#EAE5DC] hover:border-[#D6CFC2] bg-[#FAF8F4] hover:bg-white transition-all flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-white border border-[#EAE5DC] flex items-center justify-center shrink-0 overflow-hidden text-[#1E2522]">
                                  {isImg && doc.url ? (
                                    <img src={doc.url} alt={doc.title} className="w-full h-full object-cover" />
                                  ) : doc.category === 'Site Photo' ? (
                                    <ImageIcon className="w-4 h-4 text-violet-700" />
                                  ) : (
                                    <FileText className="w-4 h-4 text-[#184B8C]" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-[#1E2522] truncate">{doc.title}</div>
                                  <div className="text-[11px] text-[#6B726E] truncate flex items-center gap-1.5">
                                    <span className="font-semibold text-[#143D2B]">{doc.category}</span>
                                    <span>·</span>
                                    <span>{doc.fileSize || doc.uploadedAt}</span>
                                  </div>
                                </div>
                              </div>
                              <div
                                className="flex items-center gap-1.5 shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <a
                                  href={doc.url}
                                  download={doc.type === 'file' ? (doc.fileName || doc.title) : undefined}
                                  target={doc.type === 'link' ? '_blank' : undefined}
                                  rel="noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="w-6 h-6 rounded-full bg-white border border-[#EAE5DC] text-[#4B524E] hover:text-black inline-flex items-center justify-center shrink-0 transition-colors"
                                  title={doc.type === 'file' ? 'Download file' : 'Open link'}
                                >
                                  <Download className="w-3 h-3" />
                                </a>
                                <EditActionButton
                                  size="sm"
                                  onClick={(e) => handleOpenEditDoc(doc, e)}
                                  title="Edit document"
                                />
                                <DeleteActionButton
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteConfirmDoc(doc);
                                  }}
                                  title="Delete document"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {docs.length > 4 && (
                        <div className="pt-1 flex items-center justify-between text-xs text-[#6B726E]">
                          <span>Showing 4 of {docs.length} attached documents</span>
                          <button
                            type="button"
                            onClick={() => onNavigateSection('project_documents')}
                            className="font-bold text-[#143D2B] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <span>View All Documents</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </>
              );
            })()}
          </div>

          {/* ===================================================================
              2D. QUICK NOTES (INFORMAL SITE UPDATES & FIELD SCRATCHPAD)
             =================================================================== */}
          <ProjectQuickNotesSection
            project={project}
            compact
            onOpenFullSection={() => onNavigateSection('quick_notes')}
          />

          {/* ===================================================================
              2E. SITE PHOTO CAROUSEL & GROUPED GALLERY
             =================================================================== */}
          <ConstructionPhasePhotos
            project={project}
            compact
            onOpenFullGallery={() => onNavigateSection('gallery_photos')}
            onOpenUploadModal={onOpenPhotoModal}
          />

          {/* ===================================================================
              3. PAYMENT TRANSACTIONS SECTION
             =================================================================== */}
          <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EEF2F7] text-[#3B4B5E] flex items-center justify-center shrink-0">
                  <ArrowLeftRight className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#1E2522]">
                    Payment Transactions
                  </h3>
                  <p className="text-xs text-[#6B726E]">
                    Advance, part payments and site expenses · {project.convertedProjectId || project.code}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => onNavigateSection('billing_payments')}
                  className="px-3.5 py-1.5 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#143D2B] border border-[#EAE5DC] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Payment Ledger</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onOpenPaymentModal}
                  className="px-3.5 py-1.5 rounded-full bg-[#DDF0E4] hover:bg-[#CDE7D7] text-[#143D2B] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Payment</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenExpenseModal}
                  className="px-3.5 py-1.5 rounded-full bg-[#FDF0CC] hover:bg-[#FAE5B0] text-[#7A5108] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Expense</span>
                </button>
              </div>
            </div>

            {/* 3-Column Cash Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="bg-[#DDF0E4] rounded-2xl p-4 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2A5C43] block">
                  Received
                </span>
                <div className="text-xl font-extrabold text-[#143D2B] tabular-nums">
                  {formatCurrency(fin.totalCollected, currency)}
                </div>
              </div>

              <div className="bg-[#FCECE2] rounded-2xl p-4 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A3B1E] block">
                  Spent
                </span>
                <div className="text-xl font-extrabold text-[#2B150C] tabular-nums">
                  {formatCurrency(fin.totalExpenses, currency)}
                </div>
              </div>

              <div className="bg-[#EFEBFB] rounded-2xl p-4 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#4E3E78] block">
                  Net Cash Position
                </span>
                <div className="text-xl font-extrabold text-[#1E143B] tabular-nums">
                  {formatCurrency(fin.realizedProfit, currency)}
                </div>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5">
              {([
                { id: 'all', label: 'All' },
                { id: 'received', label: 'Received' },
                { id: 'expenses', label: 'Expenses' },
              ] as const).map((tab) => {
                const isActive = txFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTxFilter(tab.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-black text-white'
                        : 'bg-[#F7F3EC] text-[#4B524E] hover:bg-[#EFE9DF] hover:text-[#1E2522]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Transaction Rows */}
            <div className="space-y-2.5">
              {filteredTransactions.length === 0 ? (
                <div className="p-8 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2">
                  <p className="text-xs text-[#6B726E]">
                    No {txFilter === 'all' ? 'payment or expense' : txFilter} entries recorded yet.
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenPaymentModal}
                      className="px-3.5 py-1.5 rounded-full bg-[#DDF0E4] text-[#143D2B] text-xs font-bold cursor-pointer"
                    >
                      + Add Payment
                    </button>
                    <button
                      type="button"
                      onClick={onOpenExpenseModal}
                      className="px-3.5 py-1.5 rounded-full bg-[#FDF0CC] text-[#7A5108] text-xs font-bold cursor-pointer"
                    >
                      + Add Expense
                    </button>
                  </div>
                </div>
              ) : (
                filteredTransactions.map((tx) => {
                  const isReceived = tx.type === 'received';
                  const renderTxIcon = () => {
                    switch (tx.icon) {
                      case 'inflow':
                        return <ArrowDownLeft className="w-4 h-4" />;
                      case 'labour':
                        return <Users className="w-4 h-4" />;
                      case 'materials':
                        return <Package className="w-4 h-4" />;
                      case 'salary':
                        return <Wallet className="w-4 h-4" />;
                      case 'transport':
                        return <Truck className="w-4 h-4" />;
                      case 'food':
                        return <Coffee className="w-4 h-4" />;
                      default:
                        return <Receipt className="w-4 h-4" />;
                    }
                  };

                  return (
                    <div
                      key={tx.id}
                      onClick={() => onNavigateSection(isReceived ? 'billing_payments' : 'expenses')}
                      className="px-4 py-3 rounded-2xl border border-[#EFEAE0] hover:border-[#DED7CA] bg-[#FAF8F4] hover:bg-[#F5F2EB] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                            isReceived
                              ? 'bg-[#E2F2E8] text-[#165738]'
                              : 'bg-[#FBF3E4] text-[#7A5108]'
                          }`}
                        >
                          {renderTxIcon()}
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-bold text-[#1E2522] block truncate">
                            {tx.title}
                          </span>
                          <span className="text-[11px] text-[#6B726E] block truncate">
                            {tx.subtitle}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isReceived
                              ? 'bg-[#E2F2E8] text-[#165738]'
                              : 'bg-[#FCECE2] text-[#9A421E]'
                          }`}
                        >
                          {isReceived ? 'Received' : 'Expense'}
                        </span>
                        <span
                          className={`text-sm font-extrabold tabular-nums min-w-[96px] text-right ${
                            isReceived ? 'text-[#165738]' : 'text-[#8C3718]'
                          }`}
                        >
                          {isReceived ? '+ ' : '- '}
                          {formatCurrency(tx.amount, currency)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          3. TAB 2: FINANCIALS BREAKDOWN
         ======================================================================= */}
      {activeTab === 'financials' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-2xs space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-400 block">
                Contract Value
              </span>
              <div className="text-2xl font-black font-mono text-neutral-900">
                {formatCurrency(fin.totalContractValue, currency)}
              </div>
              <span className="text-[11px] text-neutral-500">Agreed client BoQ</span>
            </div>

            <div className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-2xs space-y-1 bg-emerald-50/20">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 block">
                Total Received
              </span>
              <div className="text-2xl font-black font-mono text-emerald-800">
                {formatCurrency(fin.totalCollected, currency)}
              </div>
              <span className="text-[11px] text-emerald-700 font-medium">
                {fin.collectionProgressPercent}% advance & part payments
              </span>
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-2xs space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-400 block">
                Total Site Expenses
              </span>
              <div className="text-2xl font-black font-mono text-neutral-900">
                {formatCurrency(fin.totalExpenses, currency)}
              </div>
              <span className="text-[11px] text-neutral-500">Wages, materials & fuel</span>
            </div>

            <div className="bg-white rounded-2xl border border-blue-200 p-5 shadow-2xs space-y-1 bg-blue-50/20">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 block">
                Balance Due
              </span>
              <div className="text-2xl font-black font-mono text-blue-900">
                {formatCurrency(fin.outstandingReceivable, currency)}
              </div>
              <span className="text-[11px] text-blue-700 font-medium">Remaining to collect</span>
            </div>
          </div>

          {/* Realized Profit Banner */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-400 block">
                Realized Cash Profit & Margin
              </span>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-2xl sm:text-3xl font-black font-mono text-emerald-800">
                  {formatCurrency(fin.realizedProfit, currency)}
                </span>
                <span className="text-sm font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  +{fin.realizedMarginPercent}% Net Margin
                </span>
              </div>
              <p className="text-xs text-neutral-500 mt-1">
                Calculated as Cash Received ({formatCurrency(fin.totalCollected, currency)}) minus Total Expenses ({formatCurrency(fin.totalExpenses, currency)}).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateSection('expenses')}
                className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold transition-colors cursor-pointer"
              >
                Inspect Expenses
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('billing_payments')}
                className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Manage Payments
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          4. TAB 3: ACTIVITIES & AUDIT HISTORY
         ======================================================================= */}
      {activeTab === 'activities' && (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-neutral-200/90 p-5 sm:p-7 shadow-2xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <div>
              <h3 className="text-base font-extrabold text-neutral-900">
                Chronological Activity Trail
              </h3>
              <p className="text-xs text-neutral-500">
                Full milestone logging and project transaction history · Dynamic with add & delete
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setNewAuditTitle('');
                setNewAuditDetail('');
                setNewAuditCategory('status_changed');
                setShowAddAuditModal(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Event</span>
            </button>
          </div>

          <div className="space-y-3">
            {auditLogs.length === 0 ? (
              <div className="p-8 text-center bg-neutral-50 rounded-2xl border border-dashed border-neutral-200 text-xs text-neutral-500">
                No activity trail events logged for this project yet. Click "Record Event" to add one.
              </div>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-neutral-50/70 border border-neutral-200/70 hover:bg-white transition-all flex items-start justify-between gap-3 group"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-neutral-200 text-neutral-700 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                      <Clock className="w-4 h-4 text-neutral-600" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-neutral-900 text-xs">{log.title}</span>
                        <span className="text-[10px] px-2 py-0.2 rounded-md bg-neutral-100 text-neutral-700 border border-neutral-200 font-bold capitalize">
                          {log.category}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600">{log.detail}</p>
                      <div className="flex items-center gap-2 pt-1 text-[11px] text-neutral-400 font-medium">
                        <span>Logged by: {log.user}</span>
                        <span>·</span>
                        <span className="font-mono">{log.date || 'Today'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <EditActionButton
                      onClick={() => handleOpenEditAuditLog(log.raw)}
                      title="Edit event log"
                    />
                    <DeleteActionButton
                      onClick={() => setDeleteAuditLogId(log.id)}
                      title="Delete event log"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL 1: ADD ACTIVITY TASK MODAL
         ======================================================================= */}
      <AdaptiveModalShell
        isOpen={showAddActivityModal}
        onClose={() => setShowAddActivityModal(false)}
        title="Add Current Activity"
        subtitle="Create an on-site operational task item"
      >
        <form onSubmit={handleCreateActivity} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Task Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Lawn installation, Planter placement"
              value={activityFormName}
              onChange={(e) => setActivityFormName(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Category</label>
              <input
                type="text"
                placeholder="e.g. Turf & Grading, Hardscape"
                value={activityFormCategory}
                onChange={(e) => setActivityFormCategory(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Status</label>
              <select
                value={activityFormStatus}
                onChange={(e) => setActivityFormStatus(e.target.value as any)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              >
                <option value="Pending">Pending</option>
                <option value="In progress">In progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddActivityModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-black text-white cursor-pointer"
            >
              Save Activity
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* =======================================================================
          MODAL 2: EDIT ACTIVITY TASK MODAL
         ======================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(editingActivity)}
        onClose={() => setEditingActivity(null)}
        title="Edit Activity Task"
        subtitle="Update task name, category, or progress status"
      >
        <form onSubmit={handleSaveEditActivity} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Task Name *</label>
            <input
              type="text"
              required
              value={activityFormName}
              onChange={(e) => setActivityFormName(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Category</label>
              <input
                type="text"
                value={activityFormCategory}
                onChange={(e) => setActivityFormCategory(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Status</label>
              <select
                value={activityFormStatus}
                onChange={(e) => setActivityFormStatus(e.target.value as any)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              >
                <option value="Pending">Pending</option>
                <option value="In progress">In progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (editingActivity) handleDeleteActivity(editingActivity.id);
                setEditingActivity(null);
              }}
              className={`px-3.5 py-2 text-xs ${DELETE_PILL_BUTTON_BASE}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Task</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingActivity(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-black text-white cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* =======================================================================
          MODAL 3: CONFIRM DELETE ACTIVITY
         ======================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(deleteActivityId)}
        onClose={() => setDeleteActivityId(null)}
        title="Delete Activity Item"
        subtitle="Are you sure you want to remove this activity?"
      >
        <div className="p-6 space-y-4">
          <p className="text-xs text-neutral-600">
            This activity item will be permanently removed from the current site operations queue.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setDeleteActivityId(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => deleteActivityId && handleDeleteActivity(deleteActivityId)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </AdaptiveModalShell>

      {/* =======================================================================
          MODAL 4: EDIT PROJECT OVERVIEW MODAL
         ======================================================================= */}
      <AdaptiveModalShell
        isOpen={showEditOverviewModal}
        onClose={() => setShowEditOverviewModal(false)}
        title="Edit Project Overview Details"
        subtitle="Update project title, completion progress, dates, and supervisor"
      >
        <form onSubmit={handleSaveOverview} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Project Title *</label>
            <input
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Status</label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              >
                <option value="Upcoming">Upcoming</option>
                <option value="In Progress">In Progress</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Completion %</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formProgressInput}
                  onChange={(e) => setFormProgressInput(Number(e.target.value))}
                  className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
                />
                <span className="text-xs font-bold text-neutral-500">%</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Start Date</label>
              <input
                type="date"
                value={formStartDate.includes('-') ? formStartDate : ''}
                onChange={(e) => setFormStartDate(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Expected Completion</label>
              <input
                type="date"
                value={formExpectedCompletion.includes('-') ? formExpectedCompletion : ''}
                onChange={(e) => setFormExpectedCompletion(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Project Supervisor</label>
              <input
                type="text"
                placeholder="Leave blank for 'Not assigned'"
                value={formSupervisorName}
                onChange={(e) => setFormSupervisorName(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Supervisor Phone</label>
              <input
                type="text"
                placeholder="+91 94433 21980"
                value={formSupervisorPhone}
                onChange={(e) => setFormSupervisorPhone(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Project Description & Scope</label>
            <textarea
              rows={2}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowEditOverviewModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-black text-white cursor-pointer"
            >
              Save Project Overview
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* =======================================================================
          MODAL 5: EDIT UPCOMING MILESTONE MODAL
         ======================================================================= */}
      <AdaptiveModalShell
        isOpen={showEditMilestoneModal}
        onClose={() => setShowEditMilestoneModal(false)}
        title="Edit Upcoming Milestone"
        subtitle="Update milestone name, target date, and readiness"
      >
        <form onSubmit={handleSaveMilestone} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Milestone Title *</label>
            <input
              type="text"
              required
              value={milestoneTitle}
              onChange={(e) => setMilestoneTitle(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Target Date</label>
              <input
                type="date"
                value={milestoneDate}
                onChange={(e) => setMilestoneDate(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Readiness %</label>
              <input
                type="number"
                min="0"
                max="100"
                value={milestoneProgress}
                onChange={(e) => setMilestoneProgress(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Assigned To</label>
            <input
              type="text"
              value={milestoneAssignee}
              onChange={(e) => setMilestoneAssignee(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Milestone Notes</label>
            <input
              type="text"
              value={milestoneNotes}
              onChange={(e) => setMilestoneNotes(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowEditMilestoneModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-black text-white cursor-pointer"
            >
              Save Milestone
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* =======================================================================
          MODAL 6: ADD AUDIT LOG EVENT MODAL
         ======================================================================= */}
      <AdaptiveModalShell
        isOpen={showAddAuditModal}
        onClose={() => setShowAddAuditModal(false)}
        title="Record Activity Event"
        subtitle="Log an event or operational transaction"
      >
        <form onSubmit={handleAddAuditLog} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Event Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Tree delivery received, Pressure test passed"
              value={newAuditTitle}
              onChange={(e) => setNewAuditTitle(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Category</label>
            <select
              value={newAuditCategory}
              onChange={(e) => setNewAuditCategory(e.target.value as ActivityHistoryItem['type'])}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            >
              <option value="status_changed">Site Operations / Status</option>
              <option value="visit_completed">Site Visit / Inspection</option>
              <option value="payment_collected">Payment / Commercial</option>
              <option value="follow_up">Client Coordination</option>
              <option value="quote_revised">Scope / Quote Change</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Event Details</label>
            <textarea
              rows={2}
              placeholder="Brief operational details..."
              value={newAuditDetail}
              onChange={(e) => setNewAuditDetail(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddAuditModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-black text-white cursor-pointer"
            >
              Log Event
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* =======================================================================
          MODAL 7: EDIT AUDIT LOG EVENT MODAL
         ======================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(editingAuditLog)}
        onClose={() => setEditingAuditLog(null)}
        title="Edit Activity Event"
        subtitle="Update event title, category, or description"
      >
        <form onSubmit={handleSaveEditAuditLog} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Event Title *</label>
            <input
              type="text"
              required
              value={newAuditTitle}
              onChange={(e) => setNewAuditTitle(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Category</label>
            <select
              value={newAuditCategory}
              onChange={(e) => setNewAuditCategory(e.target.value as ActivityHistoryItem['type'])}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            >
              <option value="status_changed">Site Operations / Status</option>
              <option value="visit_completed">Site Visit / Inspection</option>
              <option value="payment_collected">Payment / Commercial</option>
              <option value="follow_up">Client Coordination</option>
              <option value="quote_revised">Scope / Quote Change</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Event Details</label>
            <textarea
              rows={2}
              value={newAuditDetail}
              onChange={(e) => setNewAuditDetail(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingAuditLog(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-black hover:bg-[#1E1E1E] text-white cursor-pointer"
            >
              Save Event
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* =======================================================================
          MODAL 8: CONFIRM DELETE AUDIT LOG & UPCOMING MILESTONE
         ======================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(deleteAuditLogId)}
        onClose={() => setDeleteAuditLogId(null)}
        title="Delete Activity Event"
        subtitle="Are you sure you want to remove this entry from the activity trail?"
      >
        <div className="p-6 space-y-4">
          <p className="text-xs text-neutral-600">
            This activity trail entry will be permanently removed from the project record.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setDeleteAuditLogId(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteAuditLog}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </AdaptiveModalShell>

      <AdaptiveModalShell
        isOpen={showDeleteMilestoneModal}
        onClose={() => setShowDeleteMilestoneModal(false)}
        title="Delete Upcoming Milestone"
        subtitle="Remove this milestone from the project schedule?"
      >
        <div className="p-6 space-y-4">
          <p className="text-xs text-neutral-600">
            Are you sure you want to delete <strong>{upcomingMilestoneFromData?.title}</strong> from project milestones?
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setShowDeleteMilestoneModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteUpcomingMilestone}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </AdaptiveModalShell>

      {/* =======================================================================
          MODAL 9: EDIT PROJECT DOCUMENT MODAL
         ======================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(editingDoc)}
        onClose={() => setEditingDoc(null)}
        title="Edit Project Document"
        subtitle="Update document title, category, author, tags, or notes"
        icon={<Pencil className="w-4 h-4 text-[#7A5108]" />}
      >
        <form onSubmit={handleSaveEditDoc} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Document Title *</label>
            <input
              type="text"
              required
              value={editDocTitle}
              onChange={(e) => setEditDocTitle(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Category</label>
              <select
                value={editDocCategory}
                onChange={(e) => setEditDocCategory(e.target.value as ProjectDocument['category'])}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              >
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Uploaded By</label>
              <input
                type="text"
                value={editDocUploadedBy}
                onChange={(e) => setEditDocUploadedBy(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>
          </div>

          {editingDoc?.type === 'link' && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Resource URL</label>
              <input
                type="url"
                value={editDocUrl}
                onChange={(e) => setEditDocUrl(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Tags (comma separated)</label>
            <input
              type="text"
              placeholder="e.g. Master Plan, Permit, Signed"
              value={editDocTagsInput}
              onChange={(e) => setEditDocTagsInput(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Notes</label>
            <textarea
              rows={2}
              value={editDocNotes}
              onChange={(e) => setEditDocNotes(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                if (editingDoc) {
                  const target = editingDoc;
                  setEditingDoc(null);
                  setDeleteConfirmDoc(target);
                }
              }}
              className={`px-3.5 py-2 text-xs ${DELETE_PILL_BUTTON_BASE}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Document</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-black text-white cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* =======================================================================
          MODAL 10: CONFIRM DELETE PROJECT DOCUMENT
         ======================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(deleteConfirmDoc)}
        onClose={() => setDeleteConfirmDoc(null)}
        title="Delete Project Document"
        subtitle="Are you sure you want to remove this document?"
      >
        <div className="p-6 space-y-4">
          <p className="text-xs text-neutral-600">
            This will permanently remove <strong>&ldquo;{deleteConfirmDoc?.title}&rdquo;</strong> from the project documents list.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setDeleteConfirmDoc(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteDoc}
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
