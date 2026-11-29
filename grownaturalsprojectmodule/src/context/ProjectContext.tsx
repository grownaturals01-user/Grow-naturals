import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  LandscapingProject,
  ProjectStage,
  Currency,
  DailyOperationLog,
  ExtraWorkItem,
  PartPayment,
  QuotationData,
  ProjectDocument,
  SiteNote,
  QuickNote,
  MaterialComparison,
  VendorQuoteItem,
  SiteVisitAppointment,
  CompanyResource,
  ResourceAssignment,
  ResourceConflict,
  ResourceType,
  ExpenseRecord,
  ExpensesSubView,
  TurfGrassVariety,
  TurfRequirementConfig,
  MaterialChangeRecord,
  QuotationLineItem,
  QuotationRevision,
  ActivityHistoryItem,
  CallLogRecord,
  FollowUpRecord,
} from '../types/landscaping';
import {
  INITIAL_LANDSCAPING_PROJECTS,
  INITIAL_COMPANY_RESOURCES,
  INITIAL_RESOURCE_ASSIGNMENTS,
  DEMO_LANDSCAPING_PROJECTS,
  DEMO_COMPANY_RESOURCES,
  DEMO_RESOURCE_ASSIGNMENTS,
} from '../data/mockLandscapingData';
import { INITIAL_CALL_LOGS } from '../data/mockCallLogs';
import { SAMPLE_VILLA_PROJECT_PRJ0024 } from '../data/sampleVillaProject';
import { calculateProjectFinancials } from '../utils/calculations';

export type AppView =
  | 'dashboard'
  | 'enquiries'
  | 'enquiry-detail'
  | 'project-detail'
  | 'daily-ledger'
  | 'pnl-matrix'
  | 'resource-allocation'
  | 'expenses'
  | 'call-logs';

interface ProjectContextType {
  projects: LandscapingProject[];
  activeProjectId: string | null;
  activeProject: LandscapingProject | null;
  activeEnquiryId: string | null;
  setActiveEnquiryId: (id: string | null) => void;
  activeEnquirySection: string | null;
  setActiveEnquirySection: (section: string | null) => void;
  viewEnquiry: (id: string, section?: string) => void;
  currentView: AppView;
  mobilePlatform: 'android' | 'ios';
  setMobilePlatform: (platform: 'android' | 'ios') => void;
  selectedStep: ProjectStage;
  requestedDetailStep: ProjectStage | null;
  clearRequestedDetailStep: () => void;
  currency: Currency;
  searchQuery: string;
  stageFilter: string;
  setSearchQuery: (q: string) => void;
  setStageFilter: (stage: string) => void;
  setCurrency: (c: Currency) => void;
  setCurrentView: (view: AppView) => void;
  expensesSubView: ExpensesSubView;
  setExpensesSubView: (subView: ExpensesSubView) => void;
  expenses: ExpenseRecord[];
  addExpense: (expense: Omit<ExpenseRecord, 'id' | 'createdAt'>) => string;
  updateExpense: (id: string, updates: Partial<ExpenseRecord>) => void;
  deleteExpense: (id: string) => void;
  callLogs: CallLogRecord[];
  addCallLog: (
    log: Omit<CallLogRecord, 'id' | 'createdAt' | 'updatedAt'>,
    options?: { syncToLinkedFollowUp?: boolean }
  ) => string;
  updateCallLog: (id: string, updates: Partial<CallLogRecord>) => void;
  deleteCallLog: (id: string) => void;
  toggleCallFollowUpComplete: (id: string) => void;
  selectProject: (id: string, step?: ProjectStage) => void;
  setSelectedStep: (step: ProjectStage) => void;
  createNewProject: (projectData: Partial<LandscapingProject>) => string;
  updateProject: (project: LandscapingProject) => void;
  deleteProject: (id: string) => void;
  updateProjectStep: <K extends keyof LandscapingProject>(
    projectId: string,
    stepKey: K,
    stepData: LandscapingProject[K]
  ) => void;
  addDailyOperationLog: (projectId: string, log: Omit<DailyOperationLog, 'id'>) => void;
  updateDailyOperationLog: (projectId: string, logId: string, updatedLog: DailyOperationLog) => void;
  deleteDailyOperationLog: (projectId: string, logId: string) => void;
  updateMilestoneStatus: (projectId: string, milestoneId: string, updates: { status: 'Pending' | 'In Progress' | 'Completed'; progressPercent: number; notes?: string }) => void;
  addExtraWorkItem: (projectId: string, item: Omit<ExtraWorkItem, 'id'>) => void;
  updateExtraWorkItem: (projectId: string, itemId: string, updates: Partial<ExtraWorkItem>) => void;
  deleteExtraWorkItem: (projectId: string, itemId: string) => void;
  updateExtraWorkStatus: (projectId: string, itemId: string, status: ExtraWorkItem['status']) => void;
  addPartPayment: (projectId: string, payment: Omit<PartPayment, 'id'>) => void;
  updatePartPayment: (projectId: string, paymentId: string, updates: Partial<PartPayment>) => void;
  deletePartPayment: (projectId: string, paymentId: string) => void;
  recordAdvancePayment: (
    projectId: string,
    payment: { amount: number; date: string; mode: any; reference: string; receiptNo: string }
  ) => void;
  recordFinalSettlement: (
    projectId: string,
    settlement: { amount: number; date: string; mode: string; ref: string; signedBy: string }
  ) => void;
  updateQuotationStatus: (
    projectId: string,
    status: QuotationData['status'],
    approvedBy?: string,
    poRef?: string
  ) => void;
  updateEnquiryStatus: (projectId: string, status: any) => void;
  recordMaterialChange: (
    projectId: string,
    changeDescription: string,
    updatedItems: any[],
    changedBy?: string
  ) => void;
  applyTurfGrassVarietyChange: (
    projectId: string,
    turfVariety: TurfGrassVariety,
    lawnAreaSqFt: number,
    options?: {
      includeSoilPrep?: boolean;
      soilPrepRate?: number;
      includeLayingLabor?: boolean;
      layingLaborRate?: number;
      notes?: string;
    }
  ) => void;
  approveAndConvertToProject: (projectId: string, approvedByName?: string, poRef?: string) => void;
  convertEnquiryToProject: (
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
  ) => string;
  updateEnquiry: (updatedEnquiry: LandscapingProject) => void;
  markEnquiryClientConfirmed: (projectId: string, approvedByName?: string, poRef?: string) => void;
  markEnquiryClientRejected: (projectId: string, reason?: string) => void;
  markEnquiryNoResponse: (projectId: string, note?: string) => void;
  reopenEnquiry: (projectId: string) => void;
  addProjectDocument: (projectId: string, document: Omit<ProjectDocument, 'id' | 'uploadedAt'>) => void;
  addProjectDocuments: (projectId: string, documents: Array<Omit<ProjectDocument, 'id' | 'uploadedAt'>>) => void;
  deleteProjectDocument: (projectId: string, documentId: string) => void;
  updateProjectDocument: (projectId: string, documentId: string, updates: Partial<ProjectDocument>) => void;
  addSiteNote: (projectId: string, note: Omit<SiteNote, 'id' | 'timestamp'>) => void;
  updateSiteNote: (projectId: string, noteId: string, updates: Partial<SiteNote>) => void;
  deleteSiteNote: (projectId: string, noteId: string) => void;
  addQuickNote: (projectId: string, note: Omit<QuickNote, 'id' | 'createdAt'>) => void;
  updateQuickNote: (projectId: string, noteId: string, updates: Partial<QuickNote>) => void;
  deleteQuickNote: (projectId: string, noteId: string) => void;
  togglePinQuickNote: (projectId: string, noteId: string) => void;
  addMaterialComparison: (projectId: string, material: Omit<MaterialComparison, 'id'>) => void;
  updateMaterialComparison: (projectId: string, materialId: string, updates: Partial<MaterialComparison>) => void;
  deleteMaterialComparison: (projectId: string, materialId: string) => void;
  addVendorQuote: (projectId: string, materialId: string, quote: Omit<VendorQuoteItem, 'id'>) => void;
  updateVendorQuote: (projectId: string, materialId: string, quoteId: string, updates: Partial<VendorQuoteItem>) => void;
  deleteVendorQuote: (projectId: string, materialId: string, quoteId: string) => void;
  awardVendorQuote: (projectId: string, materialId: string, quoteId: string) => void;
  addSiteVisitAppointment: (projectId: string, appt: Omit<SiteVisitAppointment, 'id'>) => void;
  updateSiteVisitAppointment: (projectId: string, apptId: string, updates: Partial<SiteVisitAppointment>) => void;
  deleteSiteVisitAppointment: (projectId: string, apptId: string) => void;
  applyAiQuickQuoteToProject: (projectId: string, items: any[], discountAmount?: number) => void;
  managerAlerts: Array<{ id: string; projectId: string; projectCode: string; projectTitle: string; message: string; severity: 'warning' | 'critical'; timestamp: string }>;
  dismissManagerAlert: (id: string) => void;
  resetToDemoData: () => void;
  clearAllData: () => void;
  seedDemoData: () => void;
  exportWorkspaceBackup: () => string;
  importWorkspaceBackup: (rawJson: string) => { success: boolean; error?: string; projectCount?: number };

  // Resource Allocation & Conflict Prevention
  companyResources: CompanyResource[];
  resourceAssignments: ResourceAssignment[];
  resourceConflicts: ResourceConflict[];
  addResourceAssignment: (assignment: Omit<ResourceAssignment, 'id'>, allowConflictOverride?: boolean) => { success: boolean; conflict?: ResourceConflict; assignmentId?: string };
  updateResourceAssignment: (id: string, updates: Partial<ResourceAssignment>, allowConflictOverride?: boolean) => { success: boolean; conflict?: ResourceConflict };
  deleteResourceAssignment: (id: string) => void;
  addCompanyResource: (resource: Omit<CompanyResource, 'id'>) => void;
  updateCompanyResource: (id: string, updates: Partial<CompanyResource>) => void;
  deleteCompanyResource: (id: string) => void;
  checkResourceConflicts: (resourceId: string, startDate: string, endDate: string, shift: string, currentAssignmentId?: string) => ResourceAssignment[];
  resolveConflictReassign: (assignmentId: string, newResourceId: string) => void;
  resolveConflictReschedule: (assignmentId: string, newStartDate: string, newEndDate: string) => void;
}

const STORAGE_KEY = 'terraflow_landscaping_projects_v2';
const CURRENCY_KEY = 'terraflow_currency_v2';

function safeLocalStorageSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e: any) {
    if (
      e?.name === 'QuotaExceededError' ||
      e?.code === 22 ||
      e?.code === 1014 ||
      (typeof e?.message === 'string' && e.message.toLowerCase().includes('quota'))
    ) {
      window.dispatchEvent(new CustomEvent('terraflow-storage-full'));
    }
    console.warn('Could not save to localStorage:', e);
    return false;
  }
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // One-time purge of legacy demo/dump data from user's browser localStorage
  try {
    const PURGE_FLAG = 'terraflow_purge_demo_data_v3';
    if (!localStorage.getItem(PURGE_FLAG)) {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('terraflow_expenses_v1');
      localStorage.removeItem('terraflow_call_logs_v1');
      localStorage.removeItem('terraflow_company_resources_v2');
      localStorage.removeItem('terraflow_resource_assignments_v2');
      localStorage.setItem(PURGE_FLAG, 'true');
    }
  } catch {}

  const isDemoProject = (p: LandscapingProject) => {
    if (!p || !p.id) return false;
    return (
      p.id === 'proj-mwc7gwo9' ||
      p.id.startsWith('proj-prj-') ||
      p.id.startsWith('enq-') ||
      p.id.startsWith('proj-green-haven') ||
      p.id.startsWith('proj-azure-palms') ||
      p.id.startsWith('proj-skyline-penthouse') ||
      p.id.startsWith('proj-silver-oak') ||
      p.id.startsWith('proj-palm-grove') ||
      p.id.startsWith('proj-rejected-enq') ||
      p.id.startsWith('proj-no-response-enq') ||
      p.id.startsWith('proj-villa-landscaping-0024')
    );
  };

  const [projects, setProjects] = useState<LandscapingProject[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const nonDemo = parsed.filter(p => !isDemoProject(p));
          return nonDemo;
        }
      }
    } catch {
      // fallback
    }
    return INITIAL_LANDSCAPING_PROJECTS;
  });

  const [currency, setCurrencyState] = useState<Currency>(() => {
    try {
      localStorage.setItem(CURRENCY_KEY, '₹');
    } catch {}
    return '₹';
  });

  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const [activeEnquiryId, setActiveEnquiryId] = useState<string | null>(null);

  const [activeEnquirySection, setActiveEnquirySection] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<AppView>('dashboard');

  const viewEnquiry = (id: string, section?: string) => {
    setActiveEnquiryId(id);
    setActiveEnquirySection(section || 'customer');
    setCurrentView('enquiry-detail');
  };
  const [mobilePlatform, setMobilePlatformState] = useState<'android' | 'ios'>(() => {
    try {
      const saved = localStorage.getItem('terraflow_mobile_platform');
      if (saved === 'ios' || saved === 'android') return saved;
      if (typeof window !== 'undefined' && window.navigator) {
        const ua = window.navigator.userAgent.toLowerCase();
        if (/iphone|ipad|ipod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
          return 'ios';
        }
      }
    } catch {}
    // Default to 'ios' as requested for iPhone mobile application experience
    return 'ios';
  });

  const setMobilePlatform = (platform: 'android' | 'ios') => {
    setMobilePlatformState(platform);
    try {
      localStorage.setItem('terraflow_mobile_platform', platform);
    } catch {}
  };
  const [selectedStep, setSelectedStepState] = useState<ProjectStage>('daily_operations');
  const [requestedDetailStep, setRequestedDetailStep] = useState<ProjectStage | null>(null);
  const clearRequestedDetailStep = () => setRequestedDetailStep(null);
  const setSelectedStep = (step: ProjectStage) => {
    setSelectedStepState(step);
    setRequestedDetailStep(step);
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('all');

  const [expensesSubView, setExpensesSubView] = useState<ExpensesSubView>('all');
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(() => {
    try {
      const saved = localStorage.getItem('terraflow_expenses_v1');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    safeLocalStorageSet('terraflow_expenses_v1', JSON.stringify(expenses));
    syncLinkedExpensesIntoProjects(expenses);
  }, [expenses]);

  const syncLinkedExpensesIntoProjects = (nextExpenses: ExpenseRecord[]) => {
    const grouped = new Map<string, NonNullable<LandscapingProject['linkedCompanyExpenses']>>();
    nextExpenses.forEach((exp) => {
      if (!exp.projectId) return;
      const list = grouped.get(exp.projectId) || [];
      list.push({
        id: exp.id,
        date: exp.date,
        category: exp.category,
        title: exp.title,
        amount: Number(exp.amount) || 0,
        status: exp.status,
        payeeName: exp.payeeName,
        paymentMode: exp.paymentMode,
      });
      grouped.set(exp.projectId, list);
    });

    setProjects((prev) =>
      prev.map((p) => {
        const nextLinked = grouped.get(p.id) || [];
        const prevSerialized = JSON.stringify(p.linkedCompanyExpenses || []);
        const nextSerialized = JSON.stringify(nextLinked);
        if (prevSerialized === nextSerialized) return p;
        return { ...p, linkedCompanyExpenses: nextLinked };
      })
    );
  };

  const addExpense = (expenseData: Omit<ExpenseRecord, 'id' | 'createdAt'>): string => {
    const newId = `exp-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const newRecord: ExpenseRecord = {
      ...expenseData,
      id: newId,
      createdAt: new Date().toISOString(),
    };
    const nextExpenses = [newRecord, ...expenses];
    setExpenses(nextExpenses);
    syncLinkedExpensesIntoProjects(nextExpenses);
    return newId;
  };

  const updateExpense = (id: string, updates: Partial<ExpenseRecord>) => {
    const nextExpenses = expenses.map(exp => exp.id === id ? { ...exp, ...updates } : exp);
    setExpenses(nextExpenses);
    syncLinkedExpensesIntoProjects(nextExpenses);
  };

  const deleteExpense = (id: string) => {
    const nextExpenses = expenses.filter(exp => exp.id !== id);
    setExpenses(nextExpenses);
    syncLinkedExpensesIntoProjects(nextExpenses);
  };

  // Call Logs state with localStorage + Express disk API persistence
  const [callLogs, setCallLogs] = useState<CallLogRecord[]>(() => {
    try {
      const saved = localStorage.getItem('terraflow_call_logs_v1');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(l => !l.id?.startsWith('call-100'));
        }
      }
    } catch {}
    return INITIAL_CALL_LOGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('terraflow_call_logs_v1', JSON.stringify(callLogs));
    } catch {}
  }, [callLogs]);

  // Hydrate from server-persisted call logs on mount if available
  useEffect(() => {
    let cancelled = false;
    fetch('/api/call-logs')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (cancelled || !data || !Array.isArray(data.logs)) return;
        setCallLogs(prev => {
          const map = new Map<string, CallLogRecord>();
          data.logs.forEach((l: CallLogRecord) => map.set(l.id, l));
          prev.forEach(l => {
            if (!map.has(l.id)) map.set(l.id, l);
          });
          return Array.from(map.values()).sort((a, b) =>
            `${b.callDate} ${b.callTime}`.localeCompare(`${a.callDate} ${a.callTime}`)
          );
        });
      })
      .catch(() => {
        // Offline / client-only fallback already loaded from localStorage
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const addCallLog = (
    logData: Omit<CallLogRecord, 'id' | 'createdAt' | 'updatedAt'>,
    options?: { syncToLinkedFollowUp?: boolean }
  ): string => {
    const newId = `call-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const newRecord: CallLogRecord = {
      ...logData,
      id: newId,
      followUpCompleted: logData.followUpCompleted ?? (!logData.nextFollowUpDate && logData.outcome !== 'Callback Requested' && logData.outcome !== 'Follow-up Needed'),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setCallLogs(prev => [newRecord, ...prev]);

    fetch('/api/call-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRecord),
    }).catch(() => {});

    // Optionally sync into the linked enquiry's followUpLogs & activityLogs
    if (options?.syncToLinkedFollowUp && logData.linkedRecordId) {
      const fuRecord: FollowUpRecord = {
        id: `fu-call-${Date.now()}`,
        date: logData.callDate,
        time: logData.callTime,
        type: 'Phone Call',
        staffMember: logData.staffMember || 'Account Lead',
        discussionNotes: `[${logData.direction} · ${logData.outcome}] ${logData.summary || `Call with ${logData.contactName} (${logData.phone})`}`,
        nextActionDate: logData.nextFollowUpDate || undefined,
        status: logData.nextFollowUpDate ? 'Pending' : 'Completed',
      };
      const actRecord: ActivityHistoryItem = {
        id: `act-call-${Date.now()}`,
        timestamp: nowIso,
        type: 'follow_up',
        title: `${logData.direction} Call Saved (${logData.outcome})`,
        description: logData.summary || `Called ${logData.contactName} (${logData.phone})`,
        performedBy: logData.staffMember || 'Account Lead',
      };

      setProjects(prev =>
        prev.map(p =>
          p.id === logData.linkedRecordId
            ? {
                ...p,
                followUpLogs: [fuRecord, ...(p.followUpLogs || [])],
                activityLogs: [actRecord, ...(p.activityLogs || [])],
                step1Enquiry: {
                  ...p.step1Enquiry,
                  followUpCount: (p.step1Enquiry?.followUpCount || 0) + 1,
                  lastFollowUpNote: logData.summary || p.step1Enquiry?.lastFollowUpNote,
                },
              }
            : p
        )
      );
    }

    return newId;
  };

  const updateCallLog = (id: string, updates: Partial<CallLogRecord>) => {
    const updatedAt = new Date().toISOString();
    setCallLogs(prev =>
      prev.map(log => (log.id === id ? { ...log, ...updates, updatedAt } : log))
    );
    fetch(`/api/call-logs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...updates, updatedAt }),
    }).catch(() => {});
  };

  const deleteCallLog = (id: string) => {
    setCallLogs(prev => prev.filter(log => log.id !== id));
    fetch(`/api/call-logs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => {});
  };

  const toggleCallFollowUpComplete = (id: string) => {
    const target = callLogs.find(c => c.id === id);
    if (!target) return;
    updateCallLog(id, { followUpCompleted: !target.followUpCompleted });
  };

  const [companyResources, setCompanyResources] = useState<CompanyResource[]>(() => {
    try {
      const saved = localStorage.getItem('terraflow_company_resources_v2');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return INITIAL_COMPANY_RESOURCES;
  });

  const [resourceAssignments, setResourceAssignments] = useState<ResourceAssignment[]>(() => {
    try {
      const saved = localStorage.getItem('terraflow_resource_assignments_v2');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return INITIAL_RESOURCE_ASSIGNMENTS;
  });

  useEffect(() => {
    safeLocalStorageSet('terraflow_company_resources_v2', JSON.stringify(companyResources));
  }, [companyResources]);

  useEffect(() => {
    safeLocalStorageSet('terraflow_resource_assignments_v2', JSON.stringify(resourceAssignments));
  }, [resourceAssignments]);

  useEffect(() => {
    safeLocalStorageSet(STORAGE_KEY, JSON.stringify(projects));
  }, [projects]);

  // Hydrate workspace state from server only when localStorage had no saved workspace yet
  useEffect(() => {
    let cancelled = false;
    const hasLocalProjects = localStorage.getItem(STORAGE_KEY) !== null;
    if (hasLocalProjects) return;

    fetch('/api/workspace-state')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (cancelled || !data?.state) return;
        const st = data.state;
        if (Array.isArray(st.projects)) {
          const nonDemo = st.projects.filter((p: any) => !isDemoProject(p));
          setProjects(nonDemo);
        }
        if (Array.isArray(st.expenses)) setExpenses(st.expenses);
        if (Array.isArray(st.companyResources)) setCompanyResources(st.companyResources);
        if (Array.isArray(st.resourceAssignments)) setResourceAssignments(st.resourceAssignments);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced sync to server workspace-state for cross-session persistence
  useEffect(() => {
    const timer = setTimeout(() => {
      fetch('/api/workspace-state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projects,
          expenses,
          companyResources,
          resourceAssignments,
        }),
      }).catch(() => {});
    }, 1200);
    return () => clearTimeout(timer);
  }, [projects, expenses, companyResources, resourceAssignments]);

  const setCurrency = (c: Currency) => {
    setCurrencyState(c);
    safeLocalStorageSet(CURRENCY_KEY, c);
  };

  const activeProject =
    projects.find(p => p.id === activeProjectId) ||
    projects.find(p => p.isConvertedToProject && p.recordType !== 'enquiry') ||
    null;

  const selectProject = (id: string, step?: ProjectStage) => {
    const proj = projects.find(p => p.id === id);
    if (proj) {
      if ((proj.recordType === 'enquiry' || !proj.isConvertedToProject) && !step) {
        setActiveEnquiryId(id);
        setCurrentView('enquiry-detail');
        return;
      }
      setActiveProjectId(id);
      if (step) {
        setSelectedStepState(step);
        setRequestedDetailStep(step);
      } else {
        setSelectedStepState(proj.currentStage);
        setRequestedDetailStep(null);
      }
      setCurrentView('project-detail');
    }
  };

  const updateProject = (updated: LandscapingProject) => {
    setProjects(prev => prev.map(p => (p.id === updated.id ? { ...updated, updatedAt: new Date().toISOString().split('T')[0] } : p)));
  };

  const createNewProject = (projectData: Partial<LandscapingProject>): string => {
    const newId = `proj-${Date.now().toString(36)}`;
    const randomCodeNum = Math.floor(100 + Math.random() * 900);
    const code = `LP-${new Date().getFullYear()}-${randomCodeNum}`;
    const today = new Date().toISOString().split('T')[0];

    const turfReq = projectData.step1Enquiry?.turfRequirement;
    const initialQuotationItems: QuotationLineItem[] = projectData.step3Quotation?.items ? [...projectData.step3Quotation.items] : [];

    if (turfReq && initialQuotationItems.length === 0) {
      const turfArea = Math.max(1, turfReq.lawnAreaSqFt || 1000);
      initialQuotationItems.push({
        id: `turf-init-${Date.now()}`,
        category: 'plants',
        name: turfReq.varietyName,
        spec: 'Acclimatized fresh turf sod rolls',
        quantity: turfArea,
        unit: 'Sq.Ft',
        unitPrice: turfReq.pricePerSqFt,
        total: turfArea * turfReq.pricePerSqFt,
      });

      if (turfReq.includeSoilPrep) {
        initialQuotationItems.push({
          id: `soil-init-${Date.now()}`,
          category: 'materials',
          name: 'Screened Red Topsoil & Subgrade Preparation',
          spec: 'Agricultural red soil, vermicompost & rotavating for lawn bed',
          quantity: turfArea,
          unit: 'Sq.Ft',
          unitPrice: turfReq.soilPrepRatePerSqFt || 8,
          total: turfArea * (turfReq.soilPrepRatePerSqFt || 8),
        });
      }

      if (turfReq.includeLayingLabor) {
        initialQuotationItems.push({
          id: `labor-init-${Date.now()}`,
          category: 'labour',
          name: 'Specialist Turf Laying, Levelling & Water-Rolling Crew',
          spec: 'Stitched sod laying, joint sand filling & compaction rolling',
          quantity: turfArea,
          unit: 'Sq.Ft',
          unitPrice: turfReq.layingLaborRatePerSqFt || 6,
          total: turfArea * (turfReq.layingLaborRatePerSqFt || 6),
        });
      }
    }

    const isDirectProject =
      projectData.recordType === 'project' || Boolean(projectData.isConvertedToProject);

    const existingPrjCodes = new Set(
      projects
        .filter(p => p.isConvertedToProject && p.recordType !== 'enquiry')
        .map(p => (p.convertedProjectId || p.code || '').toUpperCase())
    );
    let prjCode = projectData.convertedProjectId || `PRJ-${String(projects.filter(p => p.isConvertedToProject && p.recordType !== 'enquiry').length + 101)}`;
    if (existingPrjCodes.has(prjCode.toUpperCase())) {
      prjCode = `PRJ-${randomCodeNum}`;
    }

    const existingEnqCodes = new Set(
      projects
        .filter(p => p.recordType !== 'project')
        .map(p => (p.enquiryId || p.code || '').toUpperCase())
    );
    let enqCode = projectData.enquiryId || `ENQ-${String(projects.filter(p => p.recordType !== 'project').length + 101)}`;
    if (existingEnqCodes.has(enqCode.toUpperCase())) {
      enqCode = `ENQ-${randomCodeNum}`;
    }

    const baseBudget = Number(projectData.step1Enquiry?.estimatedBudget) || 300000;
    const initialStatus = projectData.executionStatus || (isDirectProject ? 'Upcoming' : undefined);

    const newProject: LandscapingProject = {
      id: newId,
      recordType: isDirectProject ? 'project' : 'enquiry',
      code: isDirectProject ? prjCode : code,
      convertedProjectId: isDirectProject ? prjCode : undefined,
      enquiryId: isDirectProject ? undefined : enqCode,
      enquiryStageBadge: isDirectProject ? 'Confirmed' : 'New Enquiry',
      enquirySubtitle: isDirectProject ? `Direct Project · ${initialStatus}` : 'New enquiry registered',
      executionStatus: initialStatus,
      title: projectData.title || (isDirectProject ? 'New Landscaping Project' : 'New Landscaping Enquiry'),
      currentStage: isDirectProject ? (projectData.currentStage || 'advance_planning') : 'enquiry',
      completedStages: isDirectProject ? ['enquiry', 'site_visit', 'quotation'] : [],
      isConvertedToProject: isDirectProject,
      convertedDate: isDirectProject ? today : undefined,
      originalContractValue: isDirectProject ? (projectData.originalContractValue ?? baseBudget) : undefined,
      createdAt: today,
      updatedAt: today,
      currency,
      step1Enquiry: projectData.step1Enquiry || {
        clientName: '',
        phone: '',
        email: '',
        clientType: 'Residential Villa',
        siteAddress: '',
        city: '',
        landmark: '',
        pincode: '',
        enquiryDate: today,
        targetStartDate: today,
        estimatedBudget: 300000,
        enquiryStatus: isDirectProject ? 'Client Confirmed' : 'New Enquiry',
        revisionCount: 0,
        materialChangeHistory: [],
        projectRequirements: [],
        notes: '',
      },
      step2SiteVisit: projectData.step2SiteVisit || {
        visitDate: today,
        assessedBy: 'Senior Surveyor',
        distanceFromHubKm: 15,
        ratePerKm: 25,
        isFreeVisit: true,
        distanceChargeTotal: 0,
        measurements: {
          totalPlotAreaSqFt: 2000,
          lawnAreaSqFt: turfReq ? turfReq.lawnAreaSqFt : 1000,
          hardscapeAreaSqFt: 300,
          plantingBedAreaSqFt: 400,
          slopeGrading: 'Flat',
          soilType: 'Red Loam Soil',
          sunlightExposure: 'Full Direct Sun (6+ hrs)',
          waterSource: 'Municipal Supply',
          waterTdsPpm: 320,
          siteAccessibility: 'Direct Truck Access',
        },
        photos: [],
        requiredMachinery: [],
        initialMaterialNotes: '',
      },
      step3Quotation: projectData.step3Quotation || {
        quotationNumber: `TF-QUO-${new Date().getFullYear()}-${randomCodeNum}`,
        createdDate: today,
        validUntilDate: new Date(Date.now() + 20 * 86400000).toISOString().split('T')[0],
        items: initialQuotationItems,
        taxPercent: 12,
        discountAmount: 0,
        status: isDirectProject ? 'Approved' : 'Draft',
        clientNotes: '',
        termsConditions: [
          '50% mobilization advance upon quotation approval.',
          '40% upon completion of irrigation, planting and turf sod.',
          '10% upon final client handover and review.',
        ],
      },
      step4Planning: projectData.step4Planning || {
        advanceRequiredPercent: 50,
        advanceTargetAmount: isDirectProject ? Math.round(baseBudget * 0.5) : 0,
        advanceReceivedAmount: 0,
        advancePaymentDate: '',
        paymentMode: 'Bank Transfer',
        transactionReference: '',
        advanceReceiptNumber: '',
        isAdvanceReceived: false,
        supervisorName: 'Raghavan K.',
        supervisorPhone: '+91 94441 55210',
        supervisorSalaryDailyRate: 1200,
        assignedEngineers: [],
        procurementPlan: [],
        milestones: [],
      },
      step5DailyOperations: [],
      step6ExtraWork: {
        extraWorks: [],
        partPayments: [],
      },
      step7Settlement: {
        isCompleted: false,
        warrantyPeriodMonths: 3,
        warrantyTerms: '30 days lawn replacement warranty; 90 days drip emitter warranty.',
        finalSettlementPaymentReceived: 0,
        isFullySettled: false,
        workerSettlementCleared: false,
        vendorSettlementCleared: false,
        completionCertificateNumber: `CERT-${new Date().getFullYear()}-${randomCodeNum}`,
      },
    };

    setProjects(prev => [newProject, ...prev]);
    if (isDirectProject) {
      setActiveProjectId(newId);
      setSelectedStep(newProject.currentStage);
      setCurrentView('project-detail');
    } else {
      setActiveEnquiryId(newId);
      setCurrentView('enquiry-detail');
    }
    return newId;
  };

  const deleteProject = (id: string) => {
    setProjects(prev => {
      const next = prev
        .filter(p => p.id !== id)
        .map(p => {
          if (p.convertedToProjectRecordId === id) {
            return {
              ...p,
              isConvertedToProject: false,
              convertedToProjectRecordId: undefined,
              convertedProjectId: undefined,
              enquiryStageBadge: 'Quotation' as const,
              enquirySubtitle: 'Linked project deleted · Ready to re-convert',
              step1Enquiry: {
                ...p.step1Enquiry,
                enquiryStatus: 'Client Confirmed' as const,
              },
              updatedAt: new Date().toISOString().split('T')[0],
            };
          }
          return p;
        });

      if (activeProjectId === id) {
        const nextProj = next.find(p => p.isConvertedToProject && p.recordType !== 'enquiry');
        setActiveProjectId(nextProj?.id || null);
      }
      if (activeEnquiryId === id) {
        const nextEnq = next.find(
          p => p.recordType !== 'project' && (!p.isConvertedToProject || p.recordType === 'enquiry')
        );
        setActiveEnquiryId(nextEnq?.id || null);
      }
      return next;
    });
  };

  const updateProjectStep = <K extends keyof LandscapingProject>(
    projectId: string,
    stepKey: K,
    stepData: LandscapingProject[K]
  ) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const updated = {
          ...p,
          [stepKey]: stepData,
          updatedAt: new Date().toISOString().split('T')[0],
        };
        return updated;
      })
    );
  };

  const addDailyOperationLog = (projectId: string, log: Omit<DailyOperationLog, 'id'>) => {
    const newLog: DailyOperationLog = {
      ...log,
      id: `log-${Date.now().toString(36)}`,
    };
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const logs = [newLog, ...(p.step5DailyOperations || [])];
        return {
          ...p,
          step5DailyOperations: logs,
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updateDailyOperationLog = (projectId: string, logId: string, updatedLog: DailyOperationLog) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const logs = (p.step5DailyOperations || []).map(l => (l.id === logId ? updatedLog : l));
        return {
          ...p,
          step5DailyOperations: logs,
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const deleteDailyOperationLog = (projectId: string, logId: string) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          step5DailyOperations: (p.step5DailyOperations || []).filter(l => l.id !== logId),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updateMilestoneStatus = (
    projectId: string,
    milestoneId: string,
    updates: { status: 'Pending' | 'In Progress' | 'Completed'; progressPercent: number; notes?: string }
  ) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const currentMilestones = p.step4Planning.milestones || [];
        const updatedMilestones = currentMilestones.map(m => {
          if (m.id === milestoneId) {
            return {
              ...m,
              status: updates.status,
              progressPercent: updates.progressPercent,
              notes: updates.notes !== undefined ? updates.notes : m.notes,
            };
          }
          return m;
        });

        return {
          ...p,
          step4Planning: {
            ...p.step4Planning,
            milestones: updatedMilestones,
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const addExtraWorkItem = (projectId: string, item: Omit<ExtraWorkItem, 'id'>) => {
    const newItem: ExtraWorkItem = {
      ...item,
      id: `ew-${Date.now().toString(36)}`,
    };
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const step6 = p.step6ExtraWork || { extraWorks: [], partPayments: [] };
        return {
          ...p,
          step6ExtraWork: {
            ...step6,
            extraWorks: [...step6.extraWorks, newItem],
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updateExtraWorkStatus = (projectId: string, itemId: string, status: ExtraWorkItem['status']) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const step6 = p.step6ExtraWork || { extraWorks: [], partPayments: [] };
        const updatedItems = step6.extraWorks.map(ew => {
          if (ew.id === itemId) {
            return {
              ...ew,
              status,
              approvedDate: status === 'Client Approved' ? new Date().toISOString().split('T')[0] : ew.approvedDate,
            };
          }
          return ew;
        });
        return {
          ...p,
          step6ExtraWork: {
            ...step6,
            extraWorks: updatedItems,
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updateExtraWorkItem = (projectId: string, itemId: string, updates: Partial<ExtraWorkItem>) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const step6 = p.step6ExtraWork || { extraWorks: [], partPayments: [] };
        const updatedItems = step6.extraWorks.map(ew => (ew.id === itemId ? { ...ew, ...updates } : ew));
        return {
          ...p,
          step6ExtraWork: {
            ...step6,
            extraWorks: updatedItems,
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const deleteExtraWorkItem = (projectId: string, itemId: string) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const step6 = p.step6ExtraWork || { extraWorks: [], partPayments: [] };
        return {
          ...p,
          step6ExtraWork: {
            ...step6,
            extraWorks: step6.extraWorks.filter(ew => ew.id !== itemId),
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const addPartPayment = (projectId: string, payment: Omit<PartPayment, 'id'>) => {
    const newPayment: PartPayment = {
      ...payment,
      id: `pp-${Date.now().toString(36)}`,
    };
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const step6 = p.step6ExtraWork || { extraWorks: [], partPayments: [] };
        return {
          ...p,
          step6ExtraWork: {
            ...step6,
            partPayments: [...step6.partPayments, newPayment],
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updatePartPayment = (projectId: string, paymentId: string, updates: Partial<PartPayment>) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const step6 = p.step6ExtraWork || { extraWorks: [], partPayments: [] };
        const updatedPayments = step6.partPayments.map(pp => (pp.id === paymentId ? { ...pp, ...updates } : pp));
        return {
          ...p,
          step6ExtraWork: {
            ...step6,
            partPayments: updatedPayments,
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const deletePartPayment = (projectId: string, paymentId: string) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const step6 = p.step6ExtraWork || { extraWorks: [], partPayments: [] };
        return {
          ...p,
          step6ExtraWork: {
            ...step6,
            partPayments: step6.partPayments.filter(pp => pp.id !== paymentId),
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const recordAdvancePayment = (
    projectId: string,
    payment: { amount: number; date: string; mode: any; reference: string; receiptNo: string }
  ) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const step4 = p.step4Planning;
        return {
          ...p,
          step4Planning: {
            ...step4,
            advanceReceivedAmount: payment.amount,
            advancePaymentDate: payment.date,
            paymentMode: payment.mode,
            transactionReference: payment.reference,
            advanceReceiptNumber: payment.receiptNo,
            isAdvanceReceived: payment.amount > 0,
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const recordFinalSettlement = (
    projectId: string,
    settlement: { amount: number; date: string; mode: string; ref: string; signedBy: string }
  ) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const step7 = p.step7Settlement;
        return {
          ...p,
          currentStage: 'settlement',
          completedStages: Array.from(new Set([...p.completedStages, 'settlement'])),
          step7Settlement: {
            ...step7,
            isCompleted: true,
            completionDate: settlement.date,
            handoverSignedBy: settlement.signedBy,
            finalSettlementPaymentReceived: settlement.amount,
            settlementPaymentDate: settlement.date,
            settlementPaymentMode: settlement.mode,
            settlementRef: settlement.ref,
            isFullySettled: true,
            workerSettlementCleared: true,
            vendorSettlementCleared: true,
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updateQuotationStatus = (
    projectId: string,
    status: QuotationData['status'],
    approvedBy?: string,
    poRef?: string
  ) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const step3 = p.step3Quotation;
        const isApproved = status === 'Approved';
        return {
          ...p,
          step3Quotation: {
            ...step3,
            status,
            approvedDate: isApproved ? new Date().toISOString().split('T')[0] : step3.approvedDate,
            approvedByName: approvedBy || step3.approvedByName,
            approvalReferencePo: poRef || step3.approvalReferencePo,
          },
          completedStages: isApproved
            ? Array.from(new Set([...p.completedStages, 'quotation']))
            : p.completedStages,
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updateEnquiryStatus = (projectId: string, status: any) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          step1Enquiry: {
            ...p.step1Enquiry,
            enquiryStatus: status,
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const recordMaterialChange = (
    projectId: string,
    changeDescription: string,
    updatedItems: any[],
    changedBy: string = 'Landscape Architect'
  ) => {
    const today = new Date().toISOString().split('T')[0];
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;

        // Calculate previous and new totals
        const prevTotal = p.step3Quotation.items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
        const newTotal = updatedItems.reduce((sum, item) => sum + (Number(item.total) || (Number(item.quantity) * Number(item.unitPrice)) || 0), 0);

        const newRevisionRecord = {
          id: `rev-${Date.now()}`,
          date: today,
          changedBy,
          description: changeDescription,
          previousQuotationTotal: prevTotal,
          newQuotationTotal: newTotal,
        };

        const existingHistory = p.step1Enquiry.materialChangeHistory || [];
        const nextRevisionCount = (p.step1Enquiry.revisionCount || 0) + 1;

        return {
          ...p,
          currentStage: p.isConvertedToProject ? p.currentStage : 'quotation',
          step1Enquiry: {
            ...p.step1Enquiry,
            enquiryStatus: 'Materials Revised',
            revisionCount: nextRevisionCount,
            materialChangeHistory: [newRevisionRecord, ...existingHistory],
          },
          step3Quotation: {
            ...p.step3Quotation,
            items: updatedItems,
            status: p.step3Quotation.status === 'Approved' ? 'In Review' : p.step3Quotation.status,
          },
          updatedAt: today,
        };
      })
    );
  };

  const applyTurfGrassVarietyChange = (
    projectId: string,
    turfVariety: TurfGrassVariety,
    lawnAreaSqFt: number,
    options?: {
      includeSoilPrep?: boolean;
      soilPrepRate?: number;
      includeLayingLabor?: boolean;
      layingLaborRate?: number;
      notes?: string;
    }
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const safeArea = Math.max(1, Number(lawnAreaSqFt) || 1000);

    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;

        const currentItems = [...p.step3Quotation.items];

        // Match existing lawn turf sod item
        const existingTurfIdx = currentItems.findIndex(
          i =>
            (i.category === 'plants' || i.category === 'materials') &&
            (i.name.toLowerCase().includes('turf') ||
              i.name.toLowerCase().includes('grass') ||
              i.name.toLowerCase().includes('lawn sod') ||
              i.name.toLowerCase().includes('bermuda') ||
              i.name.toLowerCase().includes('zoysia') ||
              i.name.toLowerCase().includes('korean'))
        );

        const turfLineItem: QuotationLineItem = {
          id: existingTurfIdx >= 0 ? currentItems[existingTurfIdx].id : `turf-${Date.now()}`,
          category: 'plants',
          name: turfVariety.name,
          spec: turfVariety.spec || 'Acclimatized fresh turf sod rolls',
          quantity: safeArea,
          unit: 'Sq.Ft',
          unitPrice: turfVariety.pricePerSqFt,
          total: safeArea * turfVariety.pricePerSqFt,
        };

        let updatedItems: QuotationLineItem[] = [];
        if (existingTurfIdx >= 0) {
          updatedItems = currentItems.map((item, idx) => (idx === existingTurfIdx ? turfLineItem : item));
        } else {
          updatedItems = [turfLineItem, ...currentItems];
        }

        // Optional Soil Preparation line item
        if (options?.includeSoilPrep) {
          const prepRate = Number(options.soilPrepRate) || 8;
          const soilPrepIdx = updatedItems.findIndex(
            i =>
              i.name.toLowerCase().includes('soil grading') ||
              i.name.toLowerCase().includes('red topsoil') ||
              i.name.toLowerCase().includes('soil preparation')
          );
          const soilItem: QuotationLineItem = {
            id: soilPrepIdx >= 0 ? updatedItems[soilPrepIdx].id : `soil-prep-${Date.now()}`,
            category: 'materials',
            name: 'Screened Red Topsoil & Subgrade Preparation',
            spec: 'Agricultural red soil, vermicompost & rotavating for lawn bed',
            quantity: safeArea,
            unit: 'Sq.Ft',
            unitPrice: prepRate,
            total: safeArea * prepRate,
          };
          if (soilPrepIdx >= 0) {
            updatedItems = updatedItems.map((item, idx) => (idx === soilPrepIdx ? soilItem : item));
          } else {
            updatedItems.push(soilItem);
          }
        }

        // Optional Turf Laying Labor line item
        if (options?.includeLayingLabor) {
          const laborRate = Number(options.layingLaborRate) || 6;
          const laborIdx = updatedItems.findIndex(
            i =>
              i.name.toLowerCase().includes('turf laying') ||
              i.name.toLowerCase().includes('lawn installation')
          );
          const laborItem: QuotationLineItem = {
            id: laborIdx >= 0 ? updatedItems[laborIdx].id : `turf-labor-${Date.now()}`,
            category: 'labour',
            name: 'Specialist Turf Laying, Levelling & Water-Rolling Crew',
            spec: 'Stitched sod laying, joint sand filling & compaction rolling',
            quantity: safeArea,
            unit: 'Sq.Ft',
            unitPrice: laborRate,
            total: safeArea * laborRate,
          };
          if (laborIdx >= 0) {
            updatedItems = updatedItems.map((item, idx) => (idx === laborIdx ? laborItem : item));
          } else {
            updatedItems.push(laborItem);
          }
        }

        const prevTotal = p.step3Quotation.items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
        const newTotal = updatedItems.reduce((sum, item) => sum + (Number(item.total) || 0), 0);

        const newRevisionRecord: MaterialChangeRecord = {
          id: `rev-${Date.now()}`,
          date: today,
          changedBy: 'Landscape Architect',
          description: `Updated turf variety to ${turfVariety.name} (${safeArea.toLocaleString()} sq.ft @ ${p.currency || '₹'}${turfVariety.pricePerSqFt}/sq.ft)`,
          previousQuotationTotal: prevTotal,
          newQuotationTotal: newTotal,
        };

        const lawnReqString = `Lawn Turf: ${safeArea.toLocaleString()} sq.ft ${turfVariety.name} (${p.currency || '₹'}${turfVariety.pricePerSqFt}/sq.ft)`;
        const existingReqs = (p.step1Enquiry.projectRequirements || []).filter(
          r => !r.toLowerCase().includes('lawn') && !r.toLowerCase().includes('turf')
        );
        const updatedReqs = [lawnReqString, ...existingReqs];

        const turfConfig: TurfRequirementConfig = {
          varietyId: turfVariety.id,
          varietyName: turfVariety.name,
          lawnAreaSqFt: safeArea,
          pricePerSqFt: turfVariety.pricePerSqFt,
          includeSoilPrep: !!options?.includeSoilPrep,
          soilPrepRatePerSqFt: options?.soilPrepRate || 8,
          includeLayingLabor: !!options?.includeLayingLabor,
          layingLaborRatePerSqFt: options?.layingLaborRate || 6,
          notes: options?.notes || '',
          updatedAt: today,
        };

        return {
          ...p,
          step1Enquiry: {
            ...p.step1Enquiry,
            projectRequirements: updatedReqs,
            turfRequirement: turfConfig,
            revisionCount: (p.step1Enquiry.revisionCount || 0) + 1,
            materialChangeHistory: [newRevisionRecord, ...(p.step1Enquiry.materialChangeHistory || [])],
            enquiryStatus: p.isConvertedToProject ? p.step1Enquiry.enquiryStatus : 'Materials Revised',
          },
          step2SiteVisit: {
            ...p.step2SiteVisit,
            measurements: {
              ...p.step2SiteVisit.measurements,
              lawnAreaSqFt: safeArea,
            },
          },
          step3Quotation: {
            ...p.step3Quotation,
            items: updatedItems,
            status: p.step3Quotation.status === 'Approved' ? 'In Review' : p.step3Quotation.status,
          },
          updatedAt: today,
        };
      })
    );
  };

  const approveAndConvertToProject = (projectId: string, approvedByName?: string, poRef?: string) => {
    const today = new Date().toISOString().split('T')[0];
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const approver = approvedByName || p.step1Enquiry.clientName;
        const po = poRef || `PO-${today.replace(/-/g, '')}`;

        return {
          ...p,
          isConvertedToProject: true,
          convertedDate: today,
          currentStage: 'advance_planning',
          completedStages: Array.from(new Set([...p.completedStages, 'enquiry', 'site_visit', 'quotation'])),
          step1Enquiry: {
            ...p.step1Enquiry,
            enquiryStatus: 'Client Confirmed',
          },
          step3Quotation: {
            ...p.step3Quotation,
            status: 'Approved',
            approvedDate: today,
            approvedByName: approver,
            approvalReferencePo: po,
          },
          updatedAt: today,
        };
      })
    );

    setActiveProjectId(projectId);
    setSelectedStep('advance_planning');
    setCurrentView('project-detail'); // Direct to Active Project Works Pipeline
  };

  const convertEnquiryToProject = (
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
  ): string => {
    const today = new Date().toISOString().split('T')[0];
    const sourceEnquiry = projects.find(p => p.id === enquiryId);
    if (!sourceEnquiry) return enquiryId;

    // Duplicate prevention: if this enquiry was already converted, open the existing linked Project
    const existingLinkedProject = projects.find(
      p =>
        p.id !== sourceEnquiry.id &&
        (p.id === sourceEnquiry.convertedToProjectRecordId ||
          p.convertedFromEnquiryRecordId === sourceEnquiry.id)
    );
    if (existingLinkedProject) {
      setActiveProjectId(existingLinkedProject.id);
      setSelectedStep(existingLinkedProject.currentStage || 'advance_planning');
      setCurrentView('project-detail');
      return existingLinkedProject.id;
    }
    if (sourceEnquiry.isConvertedToProject && sourceEnquiry.recordType === 'project') {
      setActiveProjectId(sourceEnquiry.id);
      setSelectedStep(sourceEnquiry.currentStage || 'advance_planning');
      setCurrentView('project-detail');
      return sourceEnquiry.id;
    }

    // Ensure unique Project ID across existing projects
    const existingCodes = new Set(
      projects
        .filter(p => p.isConvertedToProject && p.recordType !== 'enquiry')
        .map(p => (p.convertedProjectId || p.code || '').toUpperCase())
    );
    let uniqueProjectCode = (config.projectId || `PRJ-${(sourceEnquiry.enquiryId || sourceEnquiry.code || '001').replace(/^ENQ-/i, '')}`).trim();
    if (existingCodes.has(uniqueProjectCode.toUpperCase())) {
      let suffix = 1;
      while (existingCodes.has(`${uniqueProjectCode}-${suffix}`.toUpperCase())) {
        suffix++;
      }
      uniqueProjectCode = `${uniqueProjectCode}-${suffix}`;
    }

    const newProjectRecordId = `proj-conv-${Date.now().toString(36)}`;
    const enquiryCode = sourceEnquiry.enquiryId || sourceEnquiry.code || 'ENQ-001';
    const approver = sourceEnquiry.step1Enquiry.clientName || 'Client';
    const po = `PO-${today.replace(/-/g, '')}`;

    // Resolve chosen approved quotation revision (fallback to step3Quotation if no revisions exist)
    const revisionsList = sourceEnquiry.quotationRevisions || [];
    const chosenRev =
      revisionsList.find(r => config.approvedRevisionId && r.id === config.approvedRevisionId) ||
      revisionsList.find(r => r.revisionCode === config.approvedRevisionCode) ||
      revisionsList.find(r => r.status === 'Approved') ||
      revisionsList[revisionsList.length - 1];

    const step3SummaryTotal = sourceEnquiry.step3Quotation.items.reduce(
      (s, i) => s + (Number(i.total) || Number(i.quantity) * Number(i.unitPrice) || 0),
      0
    );
    const approvedGrandTotal =
      chosenRev?.grandTotal || step3SummaryTotal || sourceEnquiry.step1Enquiry.estimatedBudget || 0;

    const lockedRevision: QuotationRevision = chosenRev
      ? {
          ...chosenRev,
          status: 'Approved',
          isLocked: true,
          approvedDate: chosenRev.approvedDate || today,
          approvedByName: chosenRev.approvedByName || approver,
        }
      : {
          id: `rev-locked-${Date.now()}`,
          revisionCode: config.approvedRevisionCode || sourceEnquiry.step3Quotation.quotationNumber || 'QTN-FINAL',
          versionNumber: 1,
          createdDate: today,
          grandTotal: approvedGrandTotal,
          status: 'Approved',
          plantsAmount: 0,
          potsAmount: 0,
          soilFertilizersAmount: 0,
          labourInstallationAmount: 0,
          transportOtherAmount: 0,
          subtotal: approvedGrandTotal,
          taxPercent: sourceEnquiry.step3Quotation.taxPercent || 0,
          taxAmount: 0,
          discountAmount: sourceEnquiry.step3Quotation.discountAmount || 0,
          isLocked: true,
          approvedDate: today,
          approvedByName: approver,
          items: sourceEnquiry.step3Quotation.items || [],
          changeDescription: 'Final approved quotation locked upon conversion to Project',
        };

    const updatedRevisions: QuotationRevision[] =
      revisionsList.length > 0
        ? revisionsList.map(r => {
            if (r.id === lockedRevision.id) {
              return { ...r, status: 'Approved' as const, isLocked: true, approvedDate: today, approvedByName: approver };
            }
            if (r.status === 'Approved') {
              return { ...r, status: 'Superseded' as const, isLocked: true };
            }
            return { ...r, isLocked: true };
          })
        : [lockedRevision];

    // Extra conditions & project agreements
    const extraConditionsList = [
      ...(sourceEnquiry.approvedExtraConditions || []),
      ...(config.extraConditions
        ? config.extraConditions
            .split('\n')
            .map(s => s.trim())
            .filter(Boolean)
        : []),
    ];

    // 1. Transfer Site Photos -> Project Gallery (documents with category: 'Site Photo')
    const existingDocTitles = new Set((sourceEnquiry.documents || []).map(d => d.title));
    const fallbackSvgThumb = (label: string) =>
      `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e5f2ea"/><stop offset="100%" stop-color="#d2e6d9"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/><text x="50%" y="46%" dominant-baseline="middle" text-anchor="middle" fill="#143d2b" font-family="sans-serif" font-size="24" font-weight="bold">${label}</text><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#3b6e54" font-family="sans-serif" font-size="16">Transferred from ${enquiryCode}</text></svg>`
      )}`;

    const transferredPhotoDocs: ProjectDocument[] = (sourceEnquiry.step2SiteVisit?.photos || [])
      .filter(ph => !existingDocTitles.has(ph.title))
      .map((ph, idx) => ({
        id: `doc-photo-${Date.now()}-${idx}`,
        title: ph.title || `Pre-Work Site Photo #${idx + 1}`,
        category: 'Site Photo' as const,
        type: 'file' as const,
        phase: 'Before' as const,
        fileName: `${(ph.title || 'site-photo').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`,
        fileSize: '1.2 MB',
        mimeType: 'image/jpeg',
        url: fallbackSvgThumb(ph.title || 'Site Survey Photo'),
        uploadedBy: sourceEnquiry.step2SiteVisit?.assessedBy || 'Survey Team',
        uploadedAt: ph.dateTaken || today,
        notes: ph.caption || `Category: ${ph.category} · Captured during pre-sales site survey`,
      }));

    // 2. Transfer Selected Products -> Material Planning (procurementPlan)
    const transferredProcurement =
      sourceEnquiry.step4Planning?.procurementPlan && sourceEnquiry.step4Planning.procurementPlan.length > 0
        ? sourceEnquiry.step4Planning.procurementPlan
        : (sourceEnquiry.productSelections || []).map((prod, idx) => ({
            id: `proc-${Date.now()}-${idx}`,
            name: prod.name,
            quantity: prod.quantity,
            unit: prod.unit,
            source: prod.category === 'Plants' || prod.category === 'Lawn & Turf' ? ('Nursery Stock' as const) : ('External Vendor Purchase' as const),
            estimatedCost: (Number(prod.estimatedRate) || 0) * (Number(prod.quantity) || 1),
            status: 'Ordered' as const,
            supplierNotes: `${prod.category} · ${prod.customerPreference}${prod.notes ? ` · ${prod.notes}` : ''}`,
          }));

    // 3. Transfer Site Visits -> Site Visit Appointments
    const transferredAppointments =
      sourceEnquiry.siteVisitAppointments && sourceEnquiry.siteVisitAppointments.length > 0
        ? sourceEnquiry.siteVisitAppointments
        : (sourceEnquiry.siteVisits || []).map((sv, idx) => ({
            id: `appt-${Date.now()}-${idx}`,
            title: `Pre-Conversion Site Visit #${sv.visitNumber} (${enquiryCode})`,
            date: sv.visitDate || today,
            time: '10:30 AM',
            type: 'Initial Site Survey' as const,
            assignedTo: sv.staffMember || 'Karthik Raja',
            assignedRole: 'Senior Site Agronomist',
            status: 'Completed' as const,
            location: `${sourceEnquiry.step1Enquiry.siteAddress}, ${sourceEnquiry.step1Enquiry.city}`,
            contactPerson: approver,
            contactPhone: sourceEnquiry.step1Enquiry.phone || '',
            notes: sv.notes || `Transferred from ${enquiryCode} Visit #${sv.visitNumber}`,
            findingsSummary: sv.findingsSummary,
          }));

    // 4. Transfer Requirements & Extra Conditions -> Site Notes & Initial Milestones
    const handoverNotes: SiteNote[] = [
      ...(sourceEnquiry.siteNotes || []),
      {
        id: `note-conv-${Date.now()}`,
        timestamp: today,
        authorName: 'Operations Lead',
        role: 'Project Manager',
        category: 'Daily Progress',
        phase: 'Before',
        content: [
          `Project Scope & Approved Conditions (${enquiryCode} → ${uniqueProjectCode})`,
          sourceEnquiry.step1Enquiry.projectRequirements?.length
            ? `Requirements: ${sourceEnquiry.step1Enquiry.projectRequirements.join('; ')}`
            : '',
          extraConditionsList.length > 0
            ? `Approved Extra Conditions: ${extraConditionsList.join(' | ')}`
            : '',
          config.notes ? `Handover Notes: ${config.notes}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      },
    ];

    const initialMilestones =
      sourceEnquiry.step4Planning?.milestones && sourceEnquiry.step4Planning.milestones.length > 0
        ? sourceEnquiry.step4Planning.milestones
        : [
            {
              id: `ms-1-${Date.now()}`,
              title: 'Site Clearing, Levelling & Soil Preparation',
              startDate: sourceEnquiry.step1Enquiry.targetStartDate || today,
              targetEndDate: sourceEnquiry.step1Enquiry.expectedCompletion || today,
              assignee: sourceEnquiry.step4Planning?.supervisorName || 'Mobilization Crew',
              progressPercent: config.startingStatus === 'In Progress' ? 20 : 0,
              status: config.startingStatus === 'In Progress' ? ('In Progress' as const) : ('Pending' as const),
              notes: `Scoped from ${enquiryCode}`,
            },
          ];

    const normalizedStartStatus: LandscapingProject['executionStatus'] =
      config.startingStatus === 'In Progress'
        ? 'In Progress'
        : config.startingStatus === 'On Hold'
        ? 'On Hold'
        : 'Upcoming';

    const receivedAdvance = Math.max(
      0,
      Number(
        config.advanceReceivedAmount !== undefined
          ? config.advanceReceivedAmount
          : sourceEnquiry.step4Planning?.advanceReceivedAmount || 0
      ) || 0
    );
    const resolvedPaymentMode: 'Bank Transfer' | 'UPI / QR' | 'Cheque' | 'Cash' | 'Card' =
      config.advancePaymentMode ||
      sourceEnquiry.step4Planning?.paymentMode ||
      'UPI / QR';
    const resolvedPaymentDate =
      receivedAdvance > 0
        ? config.advancePaymentDate ||
          sourceEnquiry.step4Planning?.advancePaymentDate ||
          today
        : sourceEnquiry.step4Planning?.advancePaymentDate || '';
    const resolvedReference =
      config.advanceReference !== undefined
        ? config.advanceReference
        : sourceEnquiry.step4Planning?.transactionReference || '';
    const resolvedReceiptNo =
      receivedAdvance > 0
        ? sourceEnquiry.step4Planning?.advanceReceiptNumber ||
          `ADV-${uniqueProjectCode.replace(/^PRJ-/i, '')}`
        : sourceEnquiry.step4Planning?.advanceReceiptNumber || '';

    const conversionActivity: ActivityHistoryItem = {
      id: `act-conv-${Date.now()}`,
      timestamp: `${today} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      type: 'converted_to_project',
      title: `Moved to Projects (${uniqueProjectCode})`,
      description: `Enquiry ${enquiryCode} finalized with ${lockedRevision.revisionCode} (${approvedGrandTotal}). Status: ${normalizedStartStatus}. Expected advance: ${config.advanceAmount}.${receivedAdvance > 0 ? ` Advance received before conversion: ${receivedAdvance} (${resolvedPaymentMode}).` : ''} ${config.notes || ''}`.trim(),
      performedBy: 'Operations Lead',
      amount: approvedGrandTotal,
    };

    const resolvedQuotationItems =
      lockedRevision.items && lockedRevision.items.length > 0
        ? lockedRevision.items
        : sourceEnquiry.step3Quotation.items;

    const newProjectRecord: LandscapingProject = {
      ...sourceEnquiry,
      id: newProjectRecordId,
      recordType: 'project',
      code: uniqueProjectCode,
      executionStatus: normalizedStartStatus,
      convertedProjectId: uniqueProjectCode,
      convertedFromEnquiryId: enquiryCode,
      convertedFromEnquiryRecordId: sourceEnquiry.id,
      isConvertedToProject: true,
      convertedDate: today,
      currentStage: normalizedStartStatus === 'In Progress' ? 'daily_operations' : 'advance_planning',
      completedStages: Array.from(new Set([...(sourceEnquiry.completedStages || []), 'enquiry', 'site_visit', 'quotation'])),
      originalContractValue: approvedGrandTotal,
      originalApprovedQuotationRevisionId: lockedRevision.id,
      lockedApprovedQuotation: lockedRevision,
      approvedExtraConditions: extraConditionsList,
      originalEnquirySnapshot: {
        enquiryId: enquiryCode,
        enquiryRecordId: sourceEnquiry.id,
        clientName: approver,
        convertedDate: today,
        approvedRevisionCode: lockedRevision.revisionCode,
        approvedGrandTotal,
      },
      quotationRevisions: updatedRevisions,
      customerFieldProducts: sourceEnquiry.customerFieldProducts || [],
      extraProductBills: sourceEnquiry.extraProductBills || [],
      documents: [...(sourceEnquiry.documents || []), ...transferredPhotoDocs],
      siteNotes: handoverNotes,
      siteVisitAppointments: transferredAppointments,
      step1Enquiry: {
        ...sourceEnquiry.step1Enquiry,
        enquiryStatus: 'Client Confirmed',
        enquiryStage: 'Confirmed',
      },
      enquiryStageBadge: 'Confirmed',
      enquirySubtitle: `From ${enquiryCode} · ${normalizedStartStatus}`,
      step3Quotation: {
        ...sourceEnquiry.step3Quotation,
        quotationNumber: lockedRevision.revisionCode,
        items: resolvedQuotationItems,
        status: 'Approved',
        approvedDate: today,
        approvedByName: approver,
        approvalReferencePo: po,
        termsConditions:
          extraConditionsList.length > 0
            ? [
                ...(sourceEnquiry.step3Quotation.termsConditions || []),
                ...extraConditionsList.map(c => `Approved Extra Condition: ${c}`),
              ]
            : sourceEnquiry.step3Quotation.termsConditions,
      },
      step4Planning: {
        ...sourceEnquiry.step4Planning,
        advanceTargetAmount: Number(config.advanceAmount) || 0,
        advanceRequiredPercent:
          approvedGrandTotal > 0 ? Math.round(((Number(config.advanceAmount) || 0) / approvedGrandTotal) * 100) : 50,
        advanceReceivedAmount: receivedAdvance,
        advancePaymentDate: resolvedPaymentDate,
        paymentMode: resolvedPaymentMode,
        transactionReference: resolvedReference,
        advanceReceiptNumber: resolvedReceiptNo,
        isAdvanceReceived: receivedAdvance > 0,
        procurementPlan: transferredProcurement,
        milestones: initialMilestones,
      },
      activityLogs: [conversionActivity, ...(sourceEnquiry.activityLogs || [])],
      createdAt: today,
      updatedAt: today,
    };

    setProjects(prev => [
      newProjectRecord,
      ...prev.map(p => {
        if (p.id !== enquiryId) return p;
        return {
          ...p,
          recordType: 'enquiry' as const,
          isConvertedToProject: true,
          convertedProjectId: uniqueProjectCode,
          convertedToProjectRecordId: newProjectRecordId,
          convertedDate: today,
          enquiryStageBadge: 'Converted' as const,
          enquirySubtitle: `Converted to Project ${uniqueProjectCode}`,
          originalContractValue: approvedGrandTotal,
          originalApprovedQuotationRevisionId: lockedRevision.id,
          lockedApprovedQuotation: lockedRevision,
          approvedExtraConditions: extraConditionsList,
          quotationRevisions: updatedRevisions,
          step1Enquiry: {
            ...p.step1Enquiry,
            enquiryStatus: 'Converted to Project' as const,
            enquiryStage: 'Confirmed' as const,
          },
          step3Quotation: {
            ...p.step3Quotation,
            status: 'Approved' as const,
            approvedDate: today,
            approvedByName: approver,
            approvalReferencePo: po,
          },
          step4Planning: {
            ...p.step4Planning,
            advanceTargetAmount: Number(config.advanceAmount) || 0,
            advanceRequiredPercent:
              approvedGrandTotal > 0 ? Math.round(((Number(config.advanceAmount) || 0) / approvedGrandTotal) * 100) : 50,
            advanceReceivedAmount: receivedAdvance,
            advancePaymentDate: resolvedPaymentDate,
            paymentMode: resolvedPaymentMode,
            transactionReference: resolvedReference,
            advanceReceiptNumber: resolvedReceiptNo,
            isAdvanceReceived: receivedAdvance > 0,
          },
          activityLogs: [conversionActivity, ...(p.activityLogs || [])],
          updatedAt: today,
        };
      }),
    ]);

    setActiveProjectId(newProjectRecordId);
    setSelectedStep(newProjectRecord.currentStage);
    setCurrentView('project-detail');
    return newProjectRecordId;
  };

  const updateEnquiry = (updatedEnquiry: LandscapingProject) => {
    setProjects(prev => prev.map(p => (p.id === updatedEnquiry.id ? { ...updatedEnquiry, updatedAt: new Date().toISOString().split('T')[0] } : p)));
  };

  const markEnquiryClientConfirmed = (projectId: string, approvedByName?: string, poRef?: string) => {
    approveAndConvertToProject(projectId, approvedByName, poRef);
  };

  const markEnquiryClientRejected = (projectId: string, reason?: string) => {
    const today = new Date().toISOString().split('T')[0];
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          isConvertedToProject: false, // Explicitly stays in enquiries
          step1Enquiry: {
            ...p.step1Enquiry,
            enquiryStatus: 'Client Rejected',
            rejectionReason: reason || 'Client declined quotation or opted out',
            rejectionDate: today,
          },
          step3Quotation: {
            ...p.step3Quotation,
            status: 'Rejected',
          },
          updatedAt: today,
        };
      })
    );
  };

  const markEnquiryNoResponse = (projectId: string, note?: string) => {
    const today = new Date().toISOString().split('T')[0];
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const currentCount = p.step1Enquiry.followUpCount || 0;
        return {
          ...p,
          isConvertedToProject: false, // Explicitly stays in enquiries
          step1Enquiry: {
            ...p.step1Enquiry,
            enquiryStatus: 'No Response',
            noResponseDate: today,
            followUpCount: currentCount + 1,
            lastFollowUpNote: note || `Follow-up attempt #${currentCount + 1} logged on ${today}`,
          },
          updatedAt: today,
        };
      })
    );
  };

  const reopenEnquiry = (projectId: string) => {
    const today = new Date().toISOString().split('T')[0];
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const hasQuote = p.step3Quotation.items && p.step3Quotation.items.length > 0;
        return {
          ...p,
          isConvertedToProject: false,
          currentStage: hasQuote ? 'quotation' : 'enquiry',
          step1Enquiry: {
            ...p.step1Enquiry,
            enquiryStatus: hasQuote ? 'Quotation Drafted' : 'New Enquiry',
            rejectionReason: undefined,
            rejectionDate: undefined,
          },
          step3Quotation: {
            ...p.step3Quotation,
            status: hasQuote ? 'In Review' : 'Draft',
          },
          updatedAt: today,
        };
      })
    );
  };

  const addProjectDocument = (
    projectId: string,
    document: Omit<ProjectDocument, 'id' | 'uploadedAt'>
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const newDoc: ProjectDocument = {
      ...document,
      tags: document.tags && document.tags.length > 0 ? document.tags : ['Uncategorized'],
      id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      uploadedAt: today,
    };

    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const existingDocs = p.documents || [];
        return {
          ...p,
          documents: [newDoc, ...existingDocs],
          updatedAt: today,
        };
      })
    );
  };

  const addProjectDocuments = (
    projectId: string,
    docs: Array<Omit<ProjectDocument, 'id' | 'uploadedAt'>>
  ) => {
    if (!docs || docs.length === 0) return;
    const today = new Date().toISOString().split('T')[0];
    const newDocs: ProjectDocument[] = docs.map((doc, idx) => ({
      ...doc,
      tags: doc.tags && doc.tags.length > 0 ? doc.tags : ['Uncategorized'],
      id: `doc-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`,
      uploadedAt: today,
    }));

    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        const existingDocs = p.documents || [];
        return {
          ...p,
          documents: [...newDocs, ...existingDocs],
          updatedAt: today,
        };
      })
    );
  };

  const deleteProjectDocument = (projectId: string, documentId: string) => {
    const today = new Date().toISOString().split('T')[0];
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          documents: (p.documents || []).filter(d => d.id !== documentId),
          updatedAt: today,
        };
      })
    );
  };

  const updateProjectDocument = (
    projectId: string,
    documentId: string,
    updates: Partial<ProjectDocument>
  ) => {
    const today = new Date().toISOString().split('T')[0];
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          documents: (p.documents || []).map(d => (d.id === documentId ? { ...d, ...updates } : d)),
          updatedAt: today,
        };
      })
    );
  };

  const [managerAlerts, setManagerAlerts] = useState<
    Array<{ id: string; projectId: string; projectCode: string; projectTitle: string; message: string; severity: 'warning' | 'critical'; timestamp: string }>
  >([]);

  const dismissManagerAlert = (id: string) => {
    setManagerAlerts(prev => prev.filter(a => a.id !== id));
  };

  const addSiteNote = (projectId: string, note: Omit<SiteNote, 'id' | 'timestamp'>) => {
    const newNote: SiteNote = {
      ...note,
      id: `note-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', ' + new Date().toLocaleDateString([], { month: 'short', day: 'numeric' }),
    };

    setProjects(prev => {
      return prev.map(p => {
        if (p.id !== projectId) return p;
        const updatedNotes = [newNote, ...(p.siteNotes || [])];
        const fin = calculateProjectFinancials(p);
        
        const totalExp = fin.totalExpenses + (note.costImpactAmount || 0);
        const isOverBudget = fin.totalContractValue > 0 && totalExp > fin.totalContractValue;
        const isWarning = fin.totalContractValue > 0 && totalExp >= fin.totalContractValue * 0.85;

        if (note.isBudgetExceededAlert || isOverBudget || isWarning) {
          const alertId = `alert-${Date.now()}`;
          const severity: 'warning' | 'critical' = isOverBudget ? 'critical' : 'warning';
          const alertMsg = isOverBudget
            ? `Critical: Site expenses (${p.currency}${totalExp.toLocaleString('en-IN')}) exceed contract value (${p.currency}${fin.totalContractValue.toLocaleString('en-IN')})! Note: "${note.content.substring(0, 60)}..."`
            : `Warning: Expenses reached 85%+ threshold (${p.currency}${totalExp.toLocaleString('en-IN')})! Note: "${note.content.substring(0, 60)}..."`;
          
          setManagerAlerts(curr => [
            {
              id: alertId,
              projectId: p.id,
              projectCode: p.code,
              projectTitle: p.title,
              message: alertMsg,
              severity,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
            ...curr,
          ]);
        }

        return {
          ...p,
          siteNotes: updatedNotes,
          updatedAt: new Date().toISOString().split('T')[0],
        };
      });
    });
  };

  const updateSiteNote = (projectId: string, noteId: string, updates: Partial<SiteNote>) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          siteNotes: (p.siteNotes || []).map(n => (n.id === noteId ? { ...n, ...updates } : n)),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const deleteSiteNote = (projectId: string, noteId: string) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          siteNotes: (p.siteNotes || []).filter(n => n.id !== noteId),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const addQuickNote = (projectId: string, note: Omit<QuickNote, 'id' | 'createdAt'>) => {
    const nowIso = new Date().toISOString();
    const newQuickNote: QuickNote = {
      ...note,
      id: `qnote-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: nowIso,
    };
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          quickNotes: [newQuickNote, ...(p.quickNotes || [])],
          updatedAt: nowIso.split('T')[0],
        };
      })
    );
  };

  const updateQuickNote = (projectId: string, noteId: string, updates: Partial<QuickNote>) => {
    const nowIso = new Date().toISOString();
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          quickNotes: (p.quickNotes || []).map(n =>
            n.id === noteId ? { ...n, ...updates, updatedAt: nowIso } : n
          ),
          updatedAt: nowIso.split('T')[0],
        };
      })
    );
  };

  const deleteQuickNote = (projectId: string, noteId: string) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          quickNotes: (p.quickNotes || []).filter(n => n.id !== noteId),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const togglePinQuickNote = (projectId: string, noteId: string) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          quickNotes: (p.quickNotes || []).map(n =>
            n.id === noteId ? { ...n, isPinned: !n.isPinned } : n
          ),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const addMaterialComparison = (projectId: string, material: Omit<MaterialComparison, 'id'>) => {
    const newMaterial: MaterialComparison = {
      ...material,
      id: `mat-comp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    };
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          vendorComparisons: [...(p.vendorComparisons || []), newMaterial],
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updateMaterialComparison = (
    projectId: string,
    materialId: string,
    updates: Partial<MaterialComparison>
  ) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          vendorComparisons: (p.vendorComparisons || []).map(m =>
            m.id === materialId ? { ...m, ...updates } : m
          ),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const deleteMaterialComparison = (projectId: string, materialId: string) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          vendorComparisons: (p.vendorComparisons || []).filter(m => m.id !== materialId),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const addVendorQuote = (projectId: string, materialId: string, quote: Omit<VendorQuoteItem, 'id'>) => {
    const newQuote: VendorQuoteItem = {
      ...quote,
      id: `quote-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    };
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          vendorComparisons: (p.vendorComparisons || []).map(m => {
            if (m.id !== materialId) return m;
            return {
              ...m,
              quotes: [...m.quotes, newQuote],
            };
          }),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updateVendorQuote = (
    projectId: string,
    materialId: string,
    quoteId: string,
    updates: Partial<VendorQuoteItem>
  ) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          vendorComparisons: (p.vendorComparisons || []).map(m => {
            if (m.id !== materialId) return m;
            return {
              ...m,
              quotes: m.quotes.map(q => (q.id === quoteId ? { ...q, ...updates } : q)),
            };
          }),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const deleteVendorQuote = (projectId: string, materialId: string, quoteId: string) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          vendorComparisons: (p.vendorComparisons || []).map(m => {
            if (m.id !== materialId) return m;
            return {
              ...m,
              selectedQuoteId: m.selectedQuoteId === quoteId ? undefined : m.selectedQuoteId,
              quotes: m.quotes.filter(q => q.id !== quoteId),
            };
          }),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const awardVendorQuote = (projectId: string, materialId: string, quoteId: string) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          vendorComparisons: (p.vendorComparisons || []).map(m => {
            if (m.id !== materialId) return m;
            return {
              ...m,
              selectedQuoteId: quoteId,
              quotes: m.quotes.map(q => ({
                ...q,
                isAwarded: q.id === quoteId,
              })),
            };
          }),
        };
      })
    );
  };

  const addSiteVisitAppointment = (projectId: string, appt: Omit<SiteVisitAppointment, 'id'>) => {
    const newAppt: SiteVisitAppointment = {
      ...appt,
      id: `appt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    };
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          siteVisitAppointments: [...(p.siteVisitAppointments || []), newAppt],
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updateSiteVisitAppointment = (projectId: string, apptId: string, updates: Partial<SiteVisitAppointment>) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          siteVisitAppointments: (p.siteVisitAppointments || []).map(a =>
            a.id === apptId ? { ...a, ...updates } : a
          ),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const deleteSiteVisitAppointment = (projectId: string, apptId: string) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          siteVisitAppointments: (p.siteVisitAppointments || []).filter(a => a.id !== apptId),
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const applyAiQuickQuoteToProject = (projectId: string, items: any[], discountAmount: number = 0) => {
    setProjects(prev =>
      prev.map(p => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          step3Quotation: {
            ...p.step3Quotation,
            items: items.map(item => ({
              id: item.id || `item-ai-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
              category: item.category || 'materials',
              name: item.name,
              spec: item.spec || '',
              quantity: Number(item.quantity) || 1,
              unit: item.unit || 'sq.ft',
              unitPrice: Number(item.unitPrice) || 0,
              total: (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
            })),
            discountAmount: discountAmount || p.step3Quotation.discountAmount || 0,
          },
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  // =========================================================================
  // Resource Allocation & Conflict Prevention Engine
  // =========================================================================

  const resourceConflicts = useMemo(() => {
    const conflicts: ResourceConflict[] = [];
    const conflictMap = new Map<
      string,
      {
        resourceName: string;
        resourceType: ResourceType;
        assignments: ResourceAssignment[];
        dates: Set<string>;
      }
    >();

    for (let i = 0; i < resourceAssignments.length; i++) {
      for (let j = i + 1; j < resourceAssignments.length; j++) {
        const a = resourceAssignments[i];
        const b = resourceAssignments[j];
        if (a.resourceId === b.resourceId && a.projectId !== b.projectId) {
          // Date overlap check
          const hasDateOverlap = !(a.endDate < b.startDate || a.startDate > b.endDate);
          if (hasDateOverlap) {
            // Shift overlap check
            const shiftOverlap =
              a.shift === 'Full Day' ||
              b.shift === 'Full Day' ||
              a.shift === b.shift;

            if (shiftOverlap) {
              if (!conflictMap.has(a.resourceId)) {
                conflictMap.set(a.resourceId, {
                  resourceName: a.resourceName,
                  resourceType: a.resourceType,
                  assignments: [],
                  dates: new Set(),
                });
              }
              const entry = conflictMap.get(a.resourceId)!;
              entry.dates.add(a.startDate === b.startDate ? a.startDate : `${a.startDate} to ${a.endDate}`);
              entry.dates.add(b.startDate === b.startDate ? b.startDate : `${b.startDate} to ${b.endDate}`);
              if (!entry.assignments.some(x => x.id === a.id)) entry.assignments.push(a);
              if (!entry.assignments.some(x => x.id === b.id)) entry.assignments.push(b);
            }
          }
        }
      }
    }

    conflictMap.forEach((entry, resourceId) => {
      conflicts.push({
        resourceId,
        resourceName: entry.resourceName,
        resourceType: entry.resourceType,
        conflictingDates: Array.from(entry.dates),
        assignments: entry.assignments,
        severity: 'critical',
        reason: `${entry.resourceName} is double-booked across ${entry.assignments.map(a => a.projectCode).join(' and ')} on overlapping dates.`,
      });
    });

    return conflicts;
  }, [resourceAssignments]);

  const checkResourceConflicts = (
    resourceId: string,
    startDate: string,
    endDate: string,
    shift: string,
    currentAssignmentId?: string
  ): ResourceAssignment[] => {
    return resourceAssignments.filter(a => {
      if (a.id === currentAssignmentId) return false;
      if (a.resourceId !== resourceId) return false;
      const dateOverlap = !(endDate < a.startDate || startDate > a.endDate);
      if (!dateOverlap) return false;
      const shiftOverlap = shift === 'Full Day' || a.shift === 'Full Day' || shift === a.shift;
      return shiftOverlap;
    });
  };

  const addResourceAssignment = (
    assignment: Omit<ResourceAssignment, 'id'>,
    allowConflictOverride = false
  ) => {
    const conflicts = checkResourceConflicts(
      assignment.resourceId,
      assignment.startDate,
      assignment.endDate,
      assignment.shift
    );

    if (conflicts.length > 0 && !allowConflictOverride) {
      return {
        success: false,
        conflict: {
          resourceId: assignment.resourceId,
          resourceName: assignment.resourceName,
          resourceType: assignment.resourceType,
          conflictingDates: [assignment.startDate],
          assignments: conflicts,
          severity: 'critical' as const,
          reason: `${assignment.resourceName} is already assigned on ${conflicts.map(c => c.projectCode).join(', ')} for this schedule.`,
        },
      };
    }

    const newId = `asg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newAssignment: ResourceAssignment = {
      ...assignment,
      id: newId,
      status: conflicts.length > 0 ? 'Conflict_Detected' : 'Confirmed',
    };

    setResourceAssignments(prev => [newAssignment, ...prev]);
    return { success: true, assignmentId: newId };
  };

  const updateResourceAssignment = (
    id: string,
    updates: Partial<ResourceAssignment>,
    allowConflictOverride = false
  ) => {
    const existing = resourceAssignments.find(a => a.id === id);
    if (!existing) return { success: false };

    const resourceId = updates.resourceId || existing.resourceId;
    const startDate = updates.startDate || existing.startDate;
    const endDate = updates.endDate || existing.endDate;
    const shift = updates.shift || existing.shift;

    const conflicts = checkResourceConflicts(resourceId, startDate, endDate, shift, id);
    if (conflicts.length > 0 && !allowConflictOverride) {
      return {
        success: false,
        conflict: {
          resourceId,
          resourceName: updates.resourceName || existing.resourceName,
          resourceType: updates.resourceType || existing.resourceType,
          conflictingDates: [startDate],
          assignments: conflicts,
          severity: 'critical' as const,
          reason: `Schedule conflict with ${conflicts.map(c => c.projectCode).join(', ')}.`,
        },
      };
    }

    setResourceAssignments(prev =>
      prev.map(a =>
        a.id === id
          ? {
              ...a,
              ...updates,
              status: conflicts.length > 0 ? 'Conflict_Detected' : 'Confirmed',
            }
          : a
      )
    );
    return { success: true };
  };

  const deleteResourceAssignment = (id: string) => {
    setResourceAssignments(prev => prev.filter(a => a.id !== id));
  };

  const addCompanyResource = (resource: Omit<CompanyResource, 'id'>) => {
    const newId = `res-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`;
    setCompanyResources(prev => [...prev, { ...resource, id: newId }]);
  };

  const updateCompanyResource = (id: string, updates: Partial<CompanyResource>) => {
    setCompanyResources(prev =>
      prev.map(r => (r.id === id ? { ...r, ...updates } : r))
    );
  };

  const deleteCompanyResource = (id: string) => {
    setCompanyResources(prev => prev.filter(r => r.id !== id));
    setResourceAssignments(prev => prev.filter(a => a.resourceId !== id));
  };

  const resolveConflictReassign = (assignmentId: string, newResourceId: string) => {
    const newRes = companyResources.find(r => r.id === newResourceId);
    if (!newRes) return;
    setResourceAssignments(prev =>
      prev.map(a =>
        a.id === assignmentId
          ? {
              ...a,
              resourceId: newRes.id,
              resourceName: newRes.name,
              resourceType: newRes.type,
              dailyCost: newRes.dailyRate,
              status: 'Confirmed',
            }
          : a
      )
    );
  };

  const resolveConflictReschedule = (assignmentId: string, newStartDate: string, newEndDate: string) => {
    setResourceAssignments(prev =>
      prev.map(a =>
        a.id === assignmentId
          ? {
              ...a,
              startDate: newStartDate,
              endDate: newEndDate,
              status: 'Confirmed',
            }
          : a
      )
    );
  };

  const clearAllData = () => {
    setProjects([]);
    setExpenses([]);
    setCompanyResources([]);
    setResourceAssignments([]);
    setCallLogs([]);
    setActiveProjectId(null);
    setRequestedDetailStep(null);
    setSelectedStepState('enquiry');
    safeLocalStorageSet(STORAGE_KEY, JSON.stringify([]));
    safeLocalStorageSet('terraflow_expenses_v1', JSON.stringify([]));
    safeLocalStorageSet('terraflow_company_resources_v2', JSON.stringify([]));
    safeLocalStorageSet('terraflow_resource_assignments_v2', JSON.stringify([]));
    safeLocalStorageSet('terraflow_call_logs_v1', JSON.stringify([]));
  };

  const seedDemoData = () => {
    setProjects(DEMO_LANDSCAPING_PROJECTS);
    setCompanyResources(DEMO_COMPANY_RESOURCES);
    setResourceAssignments(DEMO_RESOURCE_ASSIGNMENTS);
    setCallLogs(INITIAL_CALL_LOGS);
    setActiveProjectId(DEMO_LANDSCAPING_PROJECTS[0]?.id || null);
    setRequestedDetailStep(null);
    setSelectedStepState('daily_operations');
    safeLocalStorageSet(STORAGE_KEY, JSON.stringify(DEMO_LANDSCAPING_PROJECTS));
    safeLocalStorageSet('terraflow_company_resources_v2', JSON.stringify(DEMO_COMPANY_RESOURCES));
    safeLocalStorageSet('terraflow_resource_assignments_v2', JSON.stringify(DEMO_RESOURCE_ASSIGNMENTS));
    safeLocalStorageSet('terraflow_call_logs_v1', JSON.stringify(INITIAL_CALL_LOGS));
  };

  const resetToDemoData = () => {
    seedDemoData();
  };

  const exportWorkspaceBackup = () => {
    const payload = {
      app: 'TerraFlow Landscaping Suite',
      version: 2,
      exportedAt: new Date().toISOString(),
      projects,
      expenses,
      companyResources,
      resourceAssignments,
      callLogs,
    };
    return JSON.stringify(payload, null, 2);
  };

  const importWorkspaceBackup = (
    rawJson: string
  ): { success: boolean; error?: string; projectCount?: number } => {
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.projects)) {
        return { success: false, error: 'Invalid backup file: missing projects list.' };
      }

      const nextProjects: LandscapingProject[] = parsed.projects;
      const nextExpenses: ExpenseRecord[] = Array.isArray(parsed.expenses) ? parsed.expenses : [];
      const nextResources: CompanyResource[] = Array.isArray(parsed.companyResources)
        ? parsed.companyResources
        : companyResources;
      const nextAssignments: ResourceAssignment[] = Array.isArray(parsed.resourceAssignments)
        ? parsed.resourceAssignments
        : resourceAssignments;
      const nextCallLogs: CallLogRecord[] = Array.isArray(parsed.callLogs) ? parsed.callLogs : callLogs;

      setProjects(nextProjects);
      setExpenses(nextExpenses);
      setCompanyResources(nextResources);
      setResourceAssignments(nextAssignments);
      setCallLogs(nextCallLogs);

      const firstProj = nextProjects.find(p => p.isConvertedToProject && p.recordType !== 'enquiry');
      setActiveProjectId(firstProj?.id || nextProjects[0]?.id || null);

      safeLocalStorageSet(STORAGE_KEY, JSON.stringify(nextProjects));
      safeLocalStorageSet('terraflow_expenses_v1', JSON.stringify(nextExpenses));
      safeLocalStorageSet('terraflow_company_resources_v2', JSON.stringify(nextResources));
      safeLocalStorageSet('terraflow_resource_assignments_v2', JSON.stringify(nextAssignments));
      safeLocalStorageSet('terraflow_call_logs_v1', JSON.stringify(nextCallLogs));

      return { success: true, projectCount: nextProjects.length };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not parse backup JSON.' };
    }
  };

  return (
    <ProjectContext.Provider
      value={{
        projects,
        activeProjectId,
        activeProject,
        activeEnquiryId,
        setActiveEnquiryId,
        activeEnquirySection,
        setActiveEnquirySection,
        viewEnquiry,
        currentView,
        mobilePlatform,
        setMobilePlatform,
        selectedStep,
        requestedDetailStep,
        clearRequestedDetailStep,
        currency,
        searchQuery,
        stageFilter,
        setSearchQuery,
        setStageFilter,
        setCurrency,
        setCurrentView,
        selectProject,
        setSelectedStep,
        createNewProject,
        updateProject,
        deleteProject,
        updateProjectStep,
        addDailyOperationLog,
        updateDailyOperationLog,
        deleteDailyOperationLog,
        updateMilestoneStatus,
        addExtraWorkItem,
        updateExtraWorkItem,
        deleteExtraWorkItem,
        updateExtraWorkStatus,
        addPartPayment,
        updatePartPayment,
        deletePartPayment,
        recordAdvancePayment,
        recordFinalSettlement,
        updateQuotationStatus,
        updateEnquiryStatus,
        applyTurfGrassVarietyChange,
        recordMaterialChange,
        approveAndConvertToProject,
        convertEnquiryToProject,
        updateEnquiry,
        markEnquiryClientConfirmed,
        markEnquiryClientRejected,
        markEnquiryNoResponse,
        reopenEnquiry,
        addProjectDocument,
        addProjectDocuments,
        deleteProjectDocument,
        updateProjectDocument,
        addSiteNote,
        updateSiteNote,
        deleteSiteNote,
        addQuickNote,
        updateQuickNote,
        deleteQuickNote,
        togglePinQuickNote,
        addMaterialComparison,
        updateMaterialComparison,
        deleteMaterialComparison,
        addVendorQuote,
        updateVendorQuote,
        deleteVendorQuote,
        awardVendorQuote,
        addSiteVisitAppointment,
        updateSiteVisitAppointment,
        deleteSiteVisitAppointment,
        applyAiQuickQuoteToProject,
        managerAlerts,
        dismissManagerAlert,
        resetToDemoData,
        clearAllData,
        seedDemoData,
        exportWorkspaceBackup,
        importWorkspaceBackup,

        // Resource Allocation & Conflict Prevention
        companyResources,
        resourceAssignments,
        resourceConflicts,
        addResourceAssignment,
        updateResourceAssignment,
        deleteResourceAssignment,
        addCompanyResource,
        updateCompanyResource,
        deleteCompanyResource,
        checkResourceConflicts,
        resolveConflictReassign,
        resolveConflictReschedule,

        // Expenses Flow
        expenses,
        expensesSubView,
        setExpensesSubView,
        addExpense,
        updateExpense,
        deleteExpense,

        // Call Logs
        callLogs,
        addCallLog,
        updateCallLog,
        deleteCallLog,
        toggleCallFollowUpComplete,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProjects = () => {
  const context = useContext(ProjectContext);
  if (!context) throw new Error('useProjects must be used within a ProjectProvider');
  return context;
};
