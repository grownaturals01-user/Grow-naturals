import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Building,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  FileText,
  Filter,
  Flag,
  Layers,
  LayoutGrid,
  MapPin,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Table as TableIcon,
  Trash2,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import {
  DailyActivityCategory,
  DailyActivityItem,
  DailyActivityPriority,
  DailyActivityStatus,
  LandscapingProject,
} from '../../types/landscaping';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { DeleteActionButton, EditActionButton } from '../common/ActionIconButtons';
import { BlockToggleButton, CollapsibleBody } from '../common/CollapsibleBlock';
import { formatCurrency } from '../../utils/calculations';

const CUSTOM_ACTIVITIES_STORAGE_KEY = 'terraflow_daily_activities_v2';
const ACTIVITY_OVERRIDES_STORAGE_KEY = 'terraflow_daily_activity_overrides_v2';

type ActivityOverride = Partial<
  Pick<
    DailyActivityItem,
    'projectId' | 'projectCode' | 'projectName' | 'category' | 'title' | 'details' | 'assignedPerson' | 'scheduledDate' | 'time' | 'priority' | 'status' | 'carriedForwardFrom'
  >
> & {
  hidden?: boolean;
};

const getLocalTodayStr = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const addDaysToDateStr = (dateStr: string, days: number): string => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
};

const formatShortDate = (dateStr: string): string => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || 'Scheduled';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

const parseTimeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 9999;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return 9999;
  let hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  const period = match[3]?.toUpperCase();
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
};

const CATEGORY_META: Record<
  DailyActivityCategory,
  { label: string; shortLabel: string; badgeClass: string; icon: React.FC<{ className?: string }> }
> = {
  site_visit: {
    label: 'Site Visit',
    shortLabel: 'Site Visit',
    badgeClass: 'bg-[#DFECFA] text-[#184B8C] border-[#C6DCF7]',
    icon: MapPin,
  },
  assigned_task: {
    label: 'Assigned Task',
    shortLabel: 'Task',
    badgeClass: 'bg-[#E9F4ED] text-[#17593A] border-[#CBE4D4]',
    icon: Layers,
  },
  labour_attendance: {
    label: 'Labour Attendance',
    shortLabel: 'Labour',
    badgeClass: 'bg-[#EFEBFB] text-[#4E2F8E] border-[#DDD4F5]',
    icon: Users,
  },
  material_delivery: {
    label: 'Material Delivery',
    shortLabel: 'Delivery',
    badgeClass: 'bg-[#FCF3E1] text-[#7A5108] border-[#F3E5C8]',
    icon: Truck,
  },
  purchase: {
    label: 'Purchase',
    shortLabel: 'Purchase',
    badgeClass: 'bg-[#FCEAE1] text-[#7A3B1E] border-[#F5D8C6]',
    icon: Package,
  },
  customer_payment: {
    label: 'Customer Payment',
    shortLabel: 'Payment',
    badgeClass: 'bg-[#DDF0E4] text-[#164A31] border-[#BDE2CA]',
    icon: Coins,
  },
  follow_up: {
    label: 'Follow-up',
    shortLabel: 'Follow-up',
    badgeClass: 'bg-[#E6F4F9] text-[#1F617D] border-[#C9E6F0]',
    icon: Phone,
  },
  supervisor_update: {
    label: 'Supervisor Update',
    shortLabel: 'Update',
    badgeClass: 'bg-[#F4F3F0] text-[#3B423D] border-[#E2DFD7]',
    icon: FileText,
  },
  project_deadline: {
    label: 'Project Deadline',
    shortLabel: 'Deadline',
    badgeClass: 'bg-[#FAE8EC] text-[#7D263A] border-[#F2D1D9]',
    icon: Flag,
  },
};

const PRIORITY_BADGE_CLASS: Record<DailyActivityPriority, string> = {
  High: 'bg-[#FAE8EC] text-[#7D263A] border-[#F2D1D9]',
  Medium: 'bg-[#FCF3E1] text-[#7A5108] border-[#F3E5C8]',
  Low: 'bg-[#E9F2FC] text-[#1B4D7E] border-[#D6E6F9]',
};

const STATUS_BADGE_CLASS: Record<DailyActivityStatus, string> = {
  Pending: 'bg-[#F7F3EC] text-[#5E4B3C] border-[#E6DFD3]',
  'In Progress': 'bg-[#DFECFA] text-[#184B8C] border-[#C6DCF7]',
  Completed: 'bg-[#E2F2E8] text-[#165738] border-[#CBE4D4]',
  Overdue: 'bg-[#FAE8EC] text-[#991B1B] border-[#F0BFC9]',
};

const buildInitialCustomActivities = (
  projects: LandscapingProject[],
  todayStr: string
): DailyActivityItem[] => {
  const yesterdayStr = addDaysToDateStr(todayStr, -1);
  const twoDaysAgoStr = addDaysToDateStr(todayStr, -2);
  const converted = projects.filter((p) => p.isConvertedToProject && p.recordType !== 'enquiry');
  const enquiries = projects.filter((p) => !p.isConvertedToProject);

  const p1 = converted[0] || projects[0];
  const p2 = converted[1] || p1;
  const p3 = converted[2] || p1;
  const p4 = converted[4] || converted[3] || p1;
  const enq1 = enquiries[0] || p1;

  if (!p1) return [];

  const getProjCode = (p: LandscapingProject) => p.convertedProjectId || p.enquiryId || p.code;

  return [
    {
      id: 'act-seed-1',
      projectId: p1.id,
      projectCode: getProjCode(p1),
      projectName: p1.title,
      category: 'labour_attendance',
      title: 'Morning Labour Muster & Crew Briefing',
      details: 'Verify 4 skilled + 6 unskilled crew attendance and safety gear check-in',
      assignedPerson: p1.step4Planning?.supervisorName || 'Karthik Raja',
      scheduledDate: todayStr,
      time: '08:30 AM',
      priority: 'High',
      status: 'Completed',
      sourceType: 'manual',
      sourceStep: 'daily_operations',
    },
    {
      id: 'act-seed-2',
      projectId: p2.id,
      projectCode: getProjCode(p2),
      projectName: p2.title,
      category: 'material_delivery',
      title: 'Receive Living Wall Frames & Drip Kit',
      details: 'Inspect 120 sq.ft vertical green wall modules and micro-drip timer delivery',
      assignedPerson: p2.step4Planning?.supervisorName || 'M. Saravanan',
      scheduledDate: yesterdayStr,
      time: '10:00 AM',
      priority: 'High',
      status: 'Overdue',
      carriedForwardFrom: yesterdayStr,
      sourceType: 'manual',
      sourceStep: 'advance_planning',
    },
    {
      id: 'act-seed-3',
      projectId: enq1.id,
      projectCode: getProjCode(enq1),
      projectName: enq1.title,
      category: 'site_visit',
      title: 'Site Soil Slope & Borewell TDS Check',
      details: 'On-site laser measurement & client design walkthrough at property courtyard',
      assignedPerson: enq1.step4Planning?.supervisorName || 'Karthik Raja',
      scheduledDate: todayStr,
      time: '11:00 AM',
      priority: 'High',
      status: 'In Progress',
      sourceType: 'manual',
      sourceStep: 'site_visit',
    },
    {
      id: 'act-seed-4',
      projectId: p1.id,
      projectCode: getProjCode(p1),
      projectName: p1.title,
      category: 'purchase',
      title: 'Purchase Organic Vermicompost & Planter Pots',
      details: 'Procure 25 bags vermicompost + 18 ceramic planters from nursery supplier',
      assignedPerson: 'V. Durairaj',
      scheduledDate: todayStr,
      time: '12:30 PM',
      priority: 'Medium',
      status: 'Pending',
      sourceType: 'manual',
      sourceStep: 'daily_operations',
    },
    {
      id: 'act-seed-5',
      projectId: p3.id,
      projectCode: getProjCode(p3),
      projectName: p3.title,
      category: 'follow_up',
      title: 'Civil Slab Inspection Clearance Call',
      details: 'Confirm structural waterproofing approval with client to resume terrace setup',
      assignedPerson: p3.step4Planning?.supervisorName || 'Karthik Raja',
      scheduledDate: twoDaysAgoStr,
      time: '02:00 PM',
      priority: 'High',
      status: 'Overdue',
      carriedForwardFrom: twoDaysAgoStr,
      sourceType: 'manual',
      sourceStep: 'site_notes',
    },
    {
      id: 'act-seed-6',
      projectId: p4.id,
      projectCode: getProjCode(p4),
      projectName: p4.title,
      category: 'customer_payment',
      title: 'Collect Milestone Stage Part Payment',
      details: 'Follow up with accounts for scheduled 40% turfing & irrigation payment tranche',
      assignedPerson: 'Arvind / Accounts',
      scheduledDate: todayStr,
      time: '03:30 PM',
      priority: 'Medium',
      status: 'Pending',
      sourceType: 'manual',
      sourceStep: 'extra_work',
    },
    {
      id: 'act-seed-7',
      projectId: p1.id,
      projectCode: getProjCode(p1),
      projectName: p1.title,
      category: 'supervisor_update',
      title: 'Submit Evening Turf Compaction & Photo Log',
      details: 'Upload before/during site photos and daily petty cash summary',
      assignedPerson: p1.step4Planning?.supervisorName || 'Karthik Raja',
      scheduledDate: todayStr,
      time: '05:30 PM',
      priority: 'Low',
      status: 'Pending',
      sourceType: 'manual',
      sourceStep: 'phase_photos',
    },
  ];
};

interface DailyActivitiesDashboardCardProps {
  className?: string;
}

export const DailyActivitiesDashboardCard: React.FC<DailyActivitiesDashboardCardProps> = ({
  className = '',
}) => {
  const {
    projects,
    expenses,
    resourceAssignments,
    companyResources,
    currency,
    selectProject,
    viewEnquiry,
    updateMilestoneStatus,
    updateSiteVisitAppointment,
    updateProject,
  } = useProjects();

  const todayStr = getLocalTodayStr();
  const [isOpen, setIsOpen] = useState(true);

  // Persistent custom activities with automatic carry-forward for unfinished tasks from prior dates
  const [customActivities, setCustomActivities] = useState<DailyActivityItem[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_ACTIVITIES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((item: DailyActivityItem) => {
            if (item.status !== 'Completed' && item.scheduledDate < todayStr) {
              return {
                ...item,
                carriedForwardFrom: item.carriedForwardFrom || item.scheduledDate,
                scheduledDate: todayStr,
                status: 'Overdue' as DailyActivityStatus,
              };
            }
            return item;
          });
        }
      }
    } catch {
      // ignore storage errors
    }
    return buildInitialCustomActivities(projects, todayStr);
  });

  // Persistent overrides for auto-synced project activities
  const [activityOverrides, setActivityOverrides] = useState<Record<string, ActivityOverride>>(() => {
    try {
      const saved = localStorage.getItem(ACTIVITY_OVERRIDES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_ACTIVITIES_STORAGE_KEY, JSON.stringify(customActivities));
    } catch {
      // ignore storage errors
    }
  }, [customActivities]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVITY_OVERRIDES_STORAGE_KEY, JSON.stringify(activityOverrides));
    } catch {
      // ignore storage errors
    }
  }, [activityOverrides]);

  // Automatic day-rollover carry-forward effect
  useEffect(() => {
    setCustomActivities((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (item.status !== 'Completed' && item.scheduledDate < todayStr) {
          changed = true;
          return {
            ...item,
            carriedForwardFrom: item.carriedForwardFrom || item.scheduledDate,
            scheduledDate: todayStr,
            status: 'Overdue' as DailyActivityStatus,
          };
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, [todayStr]);

  // Quick Filters State
  const [statusFilter, setStatusFilter] = useState<'all' | DailyActivityStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DailyActivityCategory>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | DailyActivityPriority>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [scopeFilter, setScopeFilter] = useState<'today_and_overdue' | 'all'>('today_and_overdue');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const ACTIVITIES_PER_PAGE = 8;

  // Add / Edit Modal State
  const [showAddEditModal, setShowAddEditModal] = useState(false);
  const [editingActivity, setEditingActivity] = useState<DailyActivityItem | null>(null);
  const [formProjectId, setFormProjectId] = useState<string>('');
  const [formCategory, setFormCategory] = useState<DailyActivityCategory>('assigned_task');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formDetails, setFormDetails] = useState<string>('');
  const [formAssignee, setFormAssignee] = useState<string>('');
  const [formDate, setFormDate] = useState<string>(todayStr);
  const [formTime, setFormTime] = useState<string>('10:00 AM');
  const [formPriority, setFormPriority] = useState<DailyActivityPriority>('Medium');
  const [formStatus, setFormStatus] = useState<DailyActivityStatus>('Pending');

  // Reschedule Modal State
  const [rescheduleTarget, setRescheduleTarget] = useState<DailyActivityItem | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>(todayStr);
  const [rescheduleTime, setRescheduleTime] = useState<string>('10:00 AM');
  const [rescheduleNote, setRescheduleNote] = useState<string>('');

  // Delete / Dismiss Modal State
  const [deleteTarget, setDeleteTarget] = useState<DailyActivityItem | null>(null);

  // Build auto-synced multi-project activities across all 9 required operational streams
  const autoSyncedActivities = useMemo<DailyActivityItem[]>(() => {
    const items: DailyActivityItem[] = [];
    const weekAheadStr = addDaysToDateStr(todayStr, 7);
    const threeDaysAgoStr = addDaysToDateStr(todayStr, -3);

    const normalizeOverdueItem = (item: DailyActivityItem): DailyActivityItem => {
      if (item.status !== 'Completed' && item.scheduledDate < todayStr) {
        return {
          ...item,
          carriedForwardFrom: item.carriedForwardFrom || item.scheduledDate,
          scheduledDate: todayStr,
          status: 'Overdue',
        };
      }
      return item;
    };

    projects.forEach((p) => {
      const pCode = p.convertedProjectId || p.enquiryId || p.code;
      const supervisor = p.step4Planning?.supervisorName?.trim() || 'Site Supervisor';

      // 1. Project Deadlines (from step4Planning.milestones)
      (p.step4Planning?.milestones || []).forEach((m) => {
        const dueDate = m.targetEndDate || m.estimatedCompletionDate || '';
        const isRelevant =
          m.status !== 'Completed'
            ? !dueDate || dueDate <= weekAheadStr
            : dueDate >= threeDaysAgoStr;
        if (!isRelevant) return;

        const baseStatus: DailyActivityStatus =
          m.status === 'Completed'
            ? 'Completed'
            : m.status === 'Delayed'
            ? 'Overdue'
            : m.status === 'In Progress'
            ? 'In Progress'
            : 'Pending';

        const priority: DailyActivityPriority =
          m.priority === 'Critical Path' || m.priority === 'High' || m.status === 'Delayed'
            ? 'High'
            : 'Medium';

        items.push(
          normalizeOverdueItem({
            id: `sync-ms-${p.id}-${m.id}`,
            projectId: p.id,
            projectCode: pCode,
            projectName: p.title,
            category: 'project_deadline',
            title: `Milestone: ${m.title}`,
            details: `${m.progressPercent || 0}% complete${m.notes ? ` · ${m.notes}` : ''}`,
            assignedPerson: m.assignee || supervisor,
            scheduledDate: dueDate || todayStr,
            time: '05:00 PM',
            priority,
            status: baseStatus,
            isAutoSynced: true,
            sourceType: 'milestone',
            sourceId: m.id,
            sourceStep: 'advance_planning',
          })
        );
      });

      // 2. Site Visits (from siteVisitAppointments & pending siteVisits)
      (p.siteVisitAppointments || []).forEach((appt) => {
        const isRelevant = appt.status !== 'Completed' || appt.date >= threeDaysAgoStr;
        if (!isRelevant) return;
        const status: DailyActivityStatus =
          appt.status === 'Completed' ? 'Completed' : 'Pending';

        items.push(
          normalizeOverdueItem({
            id: `sync-appt-${p.id}-${appt.id}`,
            projectId: p.id,
            projectCode: pCode,
            projectName: p.title,
            category: 'site_visit',
            title: appt.title || appt.type,
            details: `${appt.type}${appt.location ? ` · ${appt.location}` : ''}`,
            assignedPerson: appt.assignedTo || supervisor,
            scheduledDate: appt.date || todayStr,
            time: appt.time || '10:30 AM',
            priority: 'High',
            status,
            isAutoSynced: true,
            sourceType: 'appointment',
            sourceId: appt.id,
            sourceStep: 'calendar',
          })
        );
      });

      // 3. Material Deliveries (from procurementPlan)
      (p.step4Planning?.procurementPlan || []).forEach((proc) => {
        const status: DailyActivityStatus =
          proc.status === 'Delivered'
            ? 'Completed'
            : proc.status === 'Ordered' || proc.status === 'Allocated'
            ? 'In Progress'
            : 'Pending';

        if (status === 'Completed' && p.updatedAt < threeDaysAgoStr) return;

        items.push(
          normalizeOverdueItem({
            id: `sync-proc-${p.id}-${proc.id}`,
            projectId: p.id,
            projectCode: pCode,
            projectName: p.title,
            category: 'material_delivery',
            title: `Delivery: ${proc.name}`,
            details: `${proc.quantity} ${proc.unit} · ${proc.source}`,
            assignedPerson: supervisor,
            scheduledDate: p.updatedAt && p.updatedAt >= threeDaysAgoStr ? p.updatedAt : todayStr,
            time: '09:30 AM',
            priority: proc.status === 'Pending' ? 'High' : 'Medium',
            status,
            isAutoSynced: true,
            sourceType: 'procurement',
            sourceId: proc.id,
            sourceStep: 'advance_planning',
          })
        );
      });

      // 4. Follow-ups (from followUpLogs)
      (p.followUpLogs || []).forEach((fu) => {
        const fuDate = fu.nextActionDate || fu.date || todayStr;
        const isDone = fu.status === 'Completed' || fu.status === 'Followed Up';
        if (isDone && fuDate < threeDaysAgoStr) return;

        items.push(
          normalizeOverdueItem({
            id: `sync-fu-${p.id}-${fu.id}`,
            projectId: p.id,
            projectCode: pCode,
            projectName: p.title,
            category: 'follow_up',
            title: `${fu.type} Follow-up`,
            details: fu.nextActionSummary || fu.discussionNotes,
            assignedPerson: fu.staffMember || supervisor,
            scheduledDate: fuDate,
            time: fu.time || '04:00 PM',
            priority: isDone ? 'Low' : 'High',
            status: isDone ? 'Completed' : 'Pending',
            isAutoSynced: true,
            sourceType: 'followup',
            sourceId: fu.id,
            sourceStep: 'enquiry',
          })
        );
      });

      // 5. Supervisor Updates & Site Alerts (from siteNotes, most recent 1-2 per active project)
      (p.siteNotes || []).slice(0, 2).forEach((note) => {
        const isMaterialNote = note.category === 'Material Delivery';
        const isAlert = note.isBudgetExceededAlert || note.alertSeverity === 'critical' || note.alertSeverity === 'warning';
        const status: DailyActivityStatus = note.resolved ? 'Completed' : isAlert ? 'In Progress' : 'Completed';

        items.push({
          id: `sync-note-${p.id}-${note.id}`,
          projectId: p.id,
          projectCode: pCode,
          projectName: p.title,
          category: isMaterialNote ? 'material_delivery' : 'supervisor_update',
          title: `${note.category} Update`,
          details: note.content,
          assignedPerson: note.authorName || supervisor,
          scheduledDate: todayStr,
          time: note.timestamp.split(',')[0]?.trim() || '11:30 AM',
          priority: isAlert ? 'High' : 'Medium',
          status,
          isAutoSynced: true,
          sourceType: 'site_note',
          sourceId: note.id,
          sourceStep: 'site_notes',
        });
      });

      // 6. Labour Attendance & Daily Log (recent daily operations)
      const latestLog = (p.step5DailyOperations || [])[0];
      if (latestLog && latestLog.date >= threeDaysAgoStr) {
        const totalCrew =
          (latestLog.workers?.skilledWorkersCount || 0) +
          (latestLog.workers?.unskilledWorkersCount || 0);
        items.push({
          id: `sync-log-${p.id}-${latestLog.id}`,
          projectId: p.id,
          projectCode: pCode,
          projectName: p.title,
          category: 'labour_attendance',
          title: `Labour Attendance (${totalCrew} Crew)`,
          details: `${latestLog.workers?.skilledWorkersCount || 0} Skilled, ${latestLog.workers?.unskilledWorkersCount || 0} Unskilled · ${latestLog.workSummary}`,
          assignedPerson: supervisor,
          scheduledDate: latestLog.date,
          time: '08:30 AM',
          priority: 'Medium',
          status: 'Completed',
          isAutoSynced: true,
          sourceType: 'daily_log',
          sourceId: latestLog.id,
          sourceStep: 'daily_operations',
        });
      }

      // 7. Customer Payments (pending advance or recent part payment)
      const advTarget = Number(p.step4Planning?.advanceTargetAmount) || 0;
      const advReceived = Number(p.step4Planning?.advanceReceivedAmount) || 0;
      if (p.isConvertedToProject && advTarget > advReceived) {
        items.push({
          id: `sync-adv-due-${p.id}`,
          projectId: p.id,
          projectCode: pCode,
          projectName: p.title,
          category: 'customer_payment',
          title: 'Pending Advance Collection',
          details: `Balance advance ${formatCurrency(advTarget - advReceived, currency)} due from ${p.step1Enquiry?.clientName || 'Client'}`,
          assignedPerson: supervisor,
          scheduledDate: todayStr,
          time: '03:00 PM',
          priority: 'High',
          status: 'Pending',
          isAutoSynced: true,
          sourceType: 'payment',
          sourceId: `adv-${p.id}`,
          sourceStep: 'advance_planning',
        });
      }
      (p.step6ExtraWork?.partPayments || []).forEach((pp) => {
        if (pp.date < threeDaysAgoStr) return;
        items.push({
          id: `sync-pay-${p.id}-${pp.id}`,
          projectId: p.id,
          projectCode: pCode,
          projectName: p.title,
          category: 'customer_payment',
          title: `Payment: ${pp.milestoneTitle}`,
          details: `${formatCurrency(pp.amount, currency)} via ${pp.paymentMode}${pp.receiptNumber ? ` · ${pp.receiptNumber}` : ''}`,
          assignedPerson: p.step1Enquiry?.clientName || 'Accounts',
          scheduledDate: pp.date,
          time: '04:15 PM',
          priority: 'Medium',
          status: 'Completed',
          isAutoSynced: true,
          sourceType: 'payment',
          sourceId: pp.id,
          sourceStep: 'extra_work',
        });
      });
    });

    // 8. Purchases (from Expenses ledger linked to projects)
    expenses.forEach((exp) => {
      if (!exp.projectId) return;
      const proj = projects.find((p) => p.id === exp.projectId);
      if (!proj) return;
      const isPending = exp.status === 'Pending Approval';
      if (!isPending && exp.date < threeDaysAgoStr) return;

      items.push(
        normalizeOverdueItem({
          id: `sync-exp-${exp.id}`,
          projectId: proj.id,
          projectCode: proj.convertedProjectId || proj.code,
          projectName: proj.title,
          category: 'purchase',
          title: `Purchase: ${exp.title}`,
          details: `${formatCurrency(exp.amount, currency)} · ${exp.payeeName} (${exp.paymentMode})`,
          assignedPerson: exp.recordedBy || 'Site Supervisor',
          scheduledDate: exp.date || todayStr,
          time: '01:00 PM',
          priority: isPending ? 'High' : 'Low',
          status: isPending ? 'Pending' : 'Completed',
          isAutoSynced: true,
          sourceType: 'expense',
          sourceId: exp.id,
          sourceStep: 'daily_operations',
        })
      );
    });

    // 9. Assigned Crew Tasks (from resourceAssignments overlapping today or recent)
    resourceAssignments.forEach((asg) => {
      const overlapsToday = asg.startDate <= todayStr && asg.endDate >= todayStr;
      const isUnfinishedPast = asg.status !== 'Completed' && asg.endDate < todayStr && asg.endDate >= threeDaysAgoStr;
      if (!overlapsToday && !isUnfinishedPast) return;

      const status: DailyActivityStatus =
        asg.status === 'Completed'
          ? 'Completed'
          : isUnfinishedPast
          ? 'Overdue'
          : 'In Progress';

      items.push({
        id: `sync-asg-${asg.id}`,
        projectId: asg.projectId,
        projectCode: asg.projectCode,
        projectName: asg.projectTitle,
        category: 'assigned_task',
        title: asg.taskRole,
        details: `${asg.shift}${asg.notes ? ` · ${asg.notes}` : ''}`,
        assignedPerson: asg.resourceName,
        scheduledDate: isUnfinishedPast ? todayStr : todayStr,
        time: asg.shift.includes('Afternoon') ? '01:00 PM' : '09:00 AM',
        priority: asg.status === 'Conflict_Detected' ? 'High' : 'Medium',
        status,
        carriedForwardFrom: isUnfinishedPast ? asg.endDate : undefined,
        isAutoSynced: true,
        sourceType: 'assignment',
        sourceId: asg.id,
        sourceStep: 'resources',
      });
    });

    return items;
  }, [projects, expenses, resourceAssignments, currency, todayStr]);

  // Merge custom activities + auto-synced activities with overrides applied
  const allActivities = useMemo<DailyActivityItem[]>(() => {
    const mergedSynced = autoSyncedActivities
      .map((item) => {
        const ov = activityOverrides[item.id];
        if (ov?.hidden) return null;
        if (!ov) return item;
        const updated: DailyActivityItem = {
          ...item,
          ...ov,
        };
        if (updated.status !== 'Completed' && updated.scheduledDate < todayStr) {
          updated.carriedForwardFrom = updated.carriedForwardFrom || updated.scheduledDate;
          updated.scheduledDate = todayStr;
          updated.status = 'Overdue';
        }
        return updated;
      })
      .filter((x): x is DailyActivityItem => Boolean(x));

    const combined = [...customActivities, ...mergedSynced];

    // Sort: Overdue first, then In Progress, Pending, Completed; within same status by time ascending
    const statusOrder: Record<DailyActivityStatus, number> = {
      Overdue: 0,
      'In Progress': 1,
      Pending: 2,
      Completed: 3,
    };
    const priorityOrder: Record<DailyActivityPriority, number> = {
      High: 0,
      Medium: 1,
      Low: 2,
    };

    return combined.sort((a, b) => {
      const sDiff = statusOrder[a.status] - statusOrder[b.status];
      if (sDiff !== 0) return sDiff;
      const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (pDiff !== 0) return pDiff;
      return parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time);
    });
  }, [customActivities, autoSyncedActivities, activityOverrides, todayStr]);

  // Stats across all today/carried-forward + active activities
  const stats = useMemo(() => {
    const total = allActivities.length;
    const overdue = allActivities.filter((a) => a.status === 'Overdue').length;
    const pending = allActivities.filter((a) => a.status === 'Pending').length;
    const inProgress = allActivities.filter((a) => a.status === 'In Progress').length;
    const completed = allActivities.filter((a) => a.status === 'Completed').length;
    const carriedForward = allActivities.filter(
      (a) => Boolean(a.carriedForwardFrom) && a.status !== 'Completed'
    ).length;
    return { total, overdue, pending, inProgress, completed, carriedForward };
  }, [allActivities]);

  // Projects list for dropdown filter & Add Activity selector
  const projectOptions = useMemo(() => {
    const map = new Map<string, { id: string; code: string; title: string; count: number }>();
    projects.forEach((p) => {
      if (p.isConvertedToProject || allActivities.some((a) => a.projectId === p.id)) {
        map.set(p.id, {
          id: p.id,
          code: p.convertedProjectId || p.enquiryId || p.code,
          title: p.title,
          count: allActivities.filter((a) => a.projectId === p.id).length,
        });
      }
    });
    return Array.from(map.values());
  }, [projects, allActivities]);

  // Known team members & supervisors for autocomplete
  const teamMemberSuggestions = useMemo(() => {
    const set = new Set<string>(['Karthik Raja', 'M. Saravanan', 'V. Durairaj', 'Ramesh Kumar']);
    companyResources.forEach((r) => {
      if (r.name) set.add(r.name);
    });
    projects.forEach((p) => {
      if (p.step4Planning?.supervisorName) set.add(p.step4Planning.supervisorName);
    });
    return Array.from(set).sort();
  }, [companyResources, projects]);

  // Filtered list
  const filteredActivities = useMemo(() => {
    return allActivities.filter((act) => {
      if (scopeFilter === 'today_and_overdue') {
        const isTodayOrCarried =
          act.scheduledDate <= todayStr || Boolean(act.carriedForwardFrom) || act.status === 'Overdue';
        if (!isTodayOrCarried) return false;
      }
      if (statusFilter !== 'all' && act.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && act.category !== categoryFilter) return false;
      if (projectFilter !== 'all' && act.projectId !== projectFilter) return false;
      if (priorityFilter !== 'all' && act.priority !== priorityFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const hit =
          act.projectName.toLowerCase().includes(q) ||
          act.projectCode.toLowerCase().includes(q) ||
          act.title.toLowerCase().includes(q) ||
          act.details.toLowerCase().includes(q) ||
          act.assignedPerson.toLowerCase().includes(q) ||
          CATEGORY_META[act.category].label.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    allActivities,
    scopeFilter,
    todayStr,
    statusFilter,
    categoryFilter,
    projectFilter,
    priorityFilter,
    searchTerm,
  ]);

  const hasActiveFilter =
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    projectFilter !== 'all' ||
    priorityFilter !== 'all' ||
    Boolean(searchTerm.trim());

  const resetFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setProjectFilter('all');
    setPriorityFilter('all');
    setSearchTerm('');
    setCurrentPage(1);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, categoryFilter, projectFilter, priorityFilter, searchTerm, scopeFilter, viewMode]);

  const totalPages = Math.max(1, Math.ceil(filteredActivities.length / ACTIVITIES_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pageStartIndex = (safeCurrentPage - 1) * ACTIVITIES_PER_PAGE;
  const paginatedActivities = useMemo(
    () => filteredActivities.slice(pageStartIndex, pageStartIndex + ACTIVITIES_PER_PAGE),
    [filteredActivities, pageStartIndex]
  );

  // Navigate directly to linked project or enquiry
  const handleOpenLinkedProject = (act: DailyActivityItem) => {
    const target = projects.find((p) => p.id === act.projectId);
    if (!target) return;
    if (!target.isConvertedToProject && target.recordType === 'enquiry') {
      viewEnquiry(target.id);
    } else if (!target.isConvertedToProject) {
      viewEnquiry(target.id);
    } else {
      selectProject(target.id, act.sourceStep);
    }
  };

  // Sync changes back to underlying ProjectContext record when applicable
  const syncStatusToProjectSource = (act: DailyActivityItem, nextStatus: DailyActivityStatus, nextDate?: string, nextTime?: string) => {
    if (!act.isAutoSynced || !act.sourceId) return;
    const proj = projects.find((p) => p.id === act.projectId);
    if (!proj) return;

    if (act.sourceType === 'milestone') {
      const ms = proj.step4Planning?.milestones?.find((m) => m.id === act.sourceId);
      if (ms) {
        if (nextDate) {
          updateProject({
            ...proj,
            step4Planning: {
              ...proj.step4Planning,
              milestones: proj.step4Planning.milestones.map((m) =>
                m.id === act.sourceId
                  ? {
                      ...m,
                      targetEndDate: nextDate,
                      status:
                        nextStatus === 'Completed'
                          ? 'Completed'
                          : nextStatus === 'In Progress'
                          ? 'In Progress'
                          : 'Pending',
                    }
                  : m
              ),
            },
          });
        } else {
          updateMilestoneStatus(proj.id, act.sourceId, {
            status:
              nextStatus === 'Completed'
                ? 'Completed'
                : nextStatus === 'In Progress'
                ? 'In Progress'
                : 'Pending',
            progressPercent: nextStatus === 'Completed' ? 100 : ms.progressPercent,
          });
        }
      }
    } else if (act.sourceType === 'appointment') {
      updateSiteVisitAppointment(proj.id, act.sourceId, {
        status: nextStatus === 'Completed' ? 'Completed' : nextDate ? 'Rescheduled' : 'Scheduled',
        ...(nextDate ? { date: nextDate } : {}),
        ...(nextTime ? { time: nextTime } : {}),
      });
    } else if (act.sourceType === 'followup') {
      updateProject({
        ...proj,
        followUpLogs: (proj.followUpLogs || []).map((f) =>
          f.id === act.sourceId
            ? {
                ...f,
                status: nextStatus === 'Completed' ? 'Completed' : 'Pending',
                ...(nextDate ? { nextActionDate: nextDate } : {}),
                ...(nextTime ? { time: nextTime } : {}),
              }
            : f
        ),
      });
    }
  };

  // Toggle Complete / Change Status
  const handleStatusChange = (act: DailyActivityItem, nextStatus: DailyActivityStatus) => {
    if (act.isAutoSynced) {
      setActivityOverrides((prev) => ({
        ...prev,
        [act.id]: {
          ...prev[act.id],
          status: nextStatus,
        },
      }));
      syncStatusToProjectSource(act, nextStatus);
    } else {
      setCustomActivities((prev) =>
        prev.map((item) => (item.id === act.id ? { ...item, status: nextStatus } : item))
      );
    }
  };

  const handleToggleComplete = (act: DailyActivityItem) => {
    const nextStatus: DailyActivityStatus =
      act.status === 'Completed'
        ? act.carriedForwardFrom || act.scheduledDate < todayStr
          ? 'Overdue'
          : 'Pending'
        : 'Completed';
    handleStatusChange(act, nextStatus);
  };

  // Open Add Activity Modal
  const openAddModal = () => {
    const defaultProj =
      (projectFilter !== 'all' ? projects.find((p) => p.id === projectFilter) : undefined) ||
      projects.find((p) => p.isConvertedToProject) ||
      projects[0];
    setEditingActivity(null);
    setFormProjectId(defaultProj?.id || '');
    setFormCategory('assigned_task');
    setFormTitle('');
    setFormDetails('');
    setFormAssignee(defaultProj?.step4Planning?.supervisorName || 'Karthik Raja');
    setFormDate(todayStr);
    setFormTime('10:00 AM');
    setFormPriority('Medium');
    setFormStatus('Pending');
    setShowAddEditModal(true);
  };

  // Open Edit Activity Modal
  const openEditModal = (act: DailyActivityItem) => {
    setEditingActivity(act);
    setFormProjectId(act.projectId);
    setFormCategory(act.category);
    setFormTitle(act.title);
    setFormDetails(act.details);
    setFormAssignee(act.assignedPerson);
    setFormDate(act.scheduledDate);
    setFormTime(act.time);
    setFormPriority(act.priority);
    setFormStatus(act.status);
    setShowAddEditModal(true);
  };

  // Save Add / Edit Activity
  const handleSaveAddEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const proj = projects.find((p) => p.id === formProjectId) || projects[0];
    const pCode = proj ? proj.convertedProjectId || proj.enquiryId || proj.code : 'GEN';
    const pName = proj ? proj.title : 'General Operations';

    const effectiveStatus: DailyActivityStatus =
      formStatus !== 'Completed' && formDate < todayStr ? 'Overdue' : formStatus;

    if (editingActivity) {
      if (editingActivity.isAutoSynced) {
        setActivityOverrides((prev) => ({
          ...prev,
          [editingActivity.id]: {
            ...prev[editingActivity.id],
            projectId: proj?.id || editingActivity.projectId,
            projectCode: pCode,
            projectName: pName,
            category: formCategory,
            title: formTitle.trim(),
            details: formDetails.trim(),
            assignedPerson: formAssignee.trim() || 'Site Supervisor',
            scheduledDate: formDate,
            time: formTime.trim() || '10:00 AM',
            priority: formPriority,
            status: effectiveStatus,
          },
        }));
        syncStatusToProjectSource(editingActivity, effectiveStatus, formDate, formTime.trim());
      } else {
        setCustomActivities((prev) =>
          prev.map((item) =>
            item.id === editingActivity.id
              ? {
                  ...item,
                  projectId: proj?.id || item.projectId,
                  projectCode: pCode,
                  projectName: pName,
                  category: formCategory,
                  title: formTitle.trim(),
                  details: formDetails.trim(),
                  assignedPerson: formAssignee.trim() || 'Site Supervisor',
                  scheduledDate: formDate,
                  time: formTime.trim() || '10:00 AM',
                  priority: formPriority,
                  status: effectiveStatus,
                  carriedForwardFrom: formDate >= todayStr ? undefined : item.carriedForwardFrom,
                }
              : item
          )
        );
      }
    } else {
      const newActivity: DailyActivityItem = {
        id: `act-${Date.now()}`,
        projectId: proj?.id || 'general',
        projectCode: pCode,
        projectName: pName,
        category: formCategory,
        title: formTitle.trim(),
        details: formDetails.trim(),
        assignedPerson: formAssignee.trim() || 'Site Supervisor',
        scheduledDate: formDate < todayStr && effectiveStatus !== 'Completed' ? todayStr : formDate,
        time: formTime.trim() || '10:00 AM',
        priority: formPriority,
        status: effectiveStatus,
        carriedForwardFrom: formDate < todayStr && effectiveStatus !== 'Completed' ? formDate : undefined,
        sourceType: 'manual',
        sourceStep:
          formCategory === 'site_visit'
            ? 'site_visit'
            : formCategory === 'customer_payment'
            ? 'extra_work'
            : formCategory === 'project_deadline'
            ? 'advance_planning'
            : 'daily_operations',
      };
      setCustomActivities((prev) => [newActivity, ...prev]);
    }

    setShowAddEditModal(false);
    setEditingActivity(null);
  };

  // Open Reschedule Modal
  const openRescheduleModal = (act: DailyActivityItem) => {
    setRescheduleTarget(act);
    setRescheduleDate(act.scheduledDate >= todayStr ? act.scheduledDate : addDaysToDateStr(todayStr, 1));
    setRescheduleTime(act.time || '10:00 AM');
    setRescheduleNote('');
  };

  const handleConfirmReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleDate) return;

    const nextStatus: DailyActivityStatus =
      rescheduleTarget.status === 'Completed'
        ? 'Completed'
        : rescheduleDate < todayStr
        ? 'Overdue'
        : 'Pending';

    const nextDetails = rescheduleNote.trim()
      ? `${rescheduleTarget.details ? `${rescheduleTarget.details} · ` : ''}Rescheduled: ${rescheduleNote.trim()}`
      : rescheduleTarget.details;

    if (rescheduleTarget.isAutoSynced) {
      setActivityOverrides((prev) => ({
        ...prev,
        [rescheduleTarget.id]: {
          ...prev[rescheduleTarget.id],
          scheduledDate: rescheduleDate,
          time: rescheduleTime.trim() || rescheduleTarget.time,
          status: nextStatus,
          details: nextDetails,
          carriedForwardFrom: undefined,
        },
      }));
      syncStatusToProjectSource(
        rescheduleTarget,
        nextStatus,
        rescheduleDate,
        rescheduleTime.trim() || rescheduleTarget.time
      );
    } else {
      setCustomActivities((prev) =>
        prev.map((item) =>
          item.id === rescheduleTarget.id
            ? {
                ...item,
                scheduledDate: rescheduleDate,
                time: rescheduleTime.trim() || item.time,
                status: nextStatus,
                details: nextDetails,
                carriedForwardFrom: undefined,
              }
            : item
        )
      );
    }

    setRescheduleTarget(null);
  };

  // Delete / Dismiss Activity
  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.isAutoSynced) {
      setActivityOverrides((prev) => ({
        ...prev,
        [deleteTarget.id]: {
          ...prev[deleteTarget.id],
          hidden: true,
        },
      }));
    } else {
      setCustomActivities((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    }
    setDeleteTarget(null);
  };

  return (
    <div
      className={`bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex flex-col ${className}`}
    >
      {/* Header Row */}
      <div
        onClick={() => setIsOpen(prev => !prev)}
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none ${
          isOpen ? 'pb-3.5 border-b border-[#F1EDE5]' : ''
        }`}
        title={isOpen ? "Collapse Today's Activities" : "Expand Today's Activities"}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#DFECFA] text-[#1B4D7E] flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-[#1E2522] leading-tight truncate">
              Today&apos;s Activities ({stats.total})
            </h3>
            <p className="text-[11px] text-[#6B726E] mt-0.5 tabular-nums truncate">
              {stats.pending + stats.inProgress} active
              {stats.overdue > 0 ? (
                <span className="text-[#991B1B] font-semibold"> · {stats.overdue} overdue</span>
              ) : null}
              {stats.carriedForward > 0 ? ` · ${stats.carriedForward} carried forward` : ''}
              {` · ${stats.completed} done`}
            </p>
          </div>
        </div>

        <div
          onClick={e => e.stopPropagation()}
          className="flex items-center gap-2 flex-wrap shrink-0 self-start sm:self-center"
        >
          <div className="inline-flex items-center bg-[#F7F3EC] p-0.5 rounded-full border border-[#EFE9DF] text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setScopeFilter('today_and_overdue')}
              className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                scopeFilter === 'today_and_overdue'
                  ? 'bg-black text-white shadow-2xs'
                  : 'text-[#6B726E] hover:text-[#1E2522]'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('all')}
              className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                scopeFilter === 'all'
                  ? 'bg-black text-white shadow-2xs'
                  : 'text-[#6B726E] hover:text-[#1E2522]'
              }`}
            >
              All ({allActivities.length})
            </button>
          </div>

          {/* Grid / List View Toggle */}
          <div className="inline-flex items-center bg-[#F7F3EC] p-0.5 rounded-full border border-[#EFE9DF]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              title="Grid view"
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                viewMode === 'grid'
                  ? 'bg-black text-white shadow-2xs'
                  : 'text-[#4B524E] hover:text-black'
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              <span className="hidden sm:inline">Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="List view"
              title="List view"
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                viewMode === 'table'
                  ? 'bg-black text-white shadow-2xs'
                  : 'text-[#4B524E] hover:text-black'
              }`}
            >
              <TableIcon className="w-3 h-3" />
              <span className="hidden sm:inline">List</span>
            </button>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Activity</span>
          </button>

          <BlockToggleButton
            isOpen={isOpen}
            onToggle={() => setIsOpen(prev => !prev)}
            title="Today's Activities"
          />
        </div>
      </div>

      <CollapsibleBody isOpen={isOpen} className="pt-4 space-y-4">
      {/* Automatic Overdue & Carry-Forward Alert Strip */}
      {stats.overdue > 0 && (
        <div className="rounded-2xl bg-[#FDF2F4] border border-[#F4CCD5] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#7D263A] font-semibold">
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
            <span>
              <strong>{stats.overdue} overdue</strong> activit{stats.overdue === 1 ? 'y' : 'ies'} highlighted
              {stats.carriedForward > 0
                ? ` · ${stats.carriedForward} unfinished task${stats.carriedForward === 1 ? '' : 's'} automatically carried forward to today`
                : ''}
              . Complete or reschedule to clear.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'Overdue' ? 'all' : 'Overdue')}
            className="px-3 py-1 rounded-full bg-white border border-[#F0BFC9] text-[#991B1B] font-bold text-[11px] hover:bg-[#FAE8EC] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            {statusFilter === 'Overdue' ? 'Show All Tasks' : 'View Overdue Only'}
          </button>
        </div>
      )}

      {/* Quick Filters Bar */}
      <div className="space-y-2.5 bg-[#FAF8F4] border border-[#EFEAE0] rounded-2xl p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Status Quick Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All', count: stats.total },
                { id: 'Overdue', label: 'Overdue', count: stats.overdue },
                { id: 'Pending', label: 'Pending', count: stats.pending },
                { id: 'In Progress', label: 'In Progress', count: stats.inProgress },
                { id: 'Completed', label: 'Completed', count: stats.completed },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              const isOverdueTab = tab.id === 'Overdue' && tab.count > 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
                    active
                      ? isOverdueTab
                        ? 'bg-[#991B1B] text-white border-[#991B1B]'
                        : 'bg-black text-white border-black'
                      : isOverdueTab
                      ? 'bg-[#FAE8EC] text-[#991B1B] border-[#F0BFC9] hover:bg-[#F6D7DF]'
                      : 'bg-white text-[#4B524E] border-[#E6DFD3] hover:bg-[#F7F3EC]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums leading-none ${
                      active ? 'bg-white/20 text-white' : 'bg-[#F3EFE7] text-[#3B423D]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-2.5 py-1 rounded-full text-[11px] font-bold text-[#991B1B] hover:bg-[#FAE8EC] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <X className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Project, Type, Priority & Search */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6B726E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search task, project, person..."
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-[#E6DFD3] rounded-xl focus:outline-none focus:border-[#143D2B] text-[#1E2522] placeholder:text-[#8A918D]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B726E] hover:text-[#1E2522] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="relative flex items-center">
            <Building className="w-3.5 h-3.5 text-[#6B726E] absolute left-3 pointer-events-none" />
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              aria-label="Filter by project"
              className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold bg-white border border-[#E6DFD3] rounded-xl focus:outline-none focus:border-[#143D2B] text-[#1E2522] cursor-pointer"
            >
              <option value="all">All Projects ({projectOptions.length})</option>
              {projectOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.title} ({p.count})
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex items-center">
            <Filter className="w-3.5 h-3.5 text-[#6B726E] absolute left-3 pointer-events-none" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | DailyActivityCategory)}
              aria-label="Filter by activity type"
              className="w-full pl-8 pr-3 py-1.5 text-xs font-semibold bg-white border border-[#E6DFD3] rounded-xl focus:outline-none focus:border-[#143D2B] text-[#1E2522] cursor-pointer"
            >
              <option value="all">All Activity Types</option>
              {(Object.keys(CATEGORY_META) as DailyActivityCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | DailyActivityPriority)}
              aria-label="Filter by priority"
              className="w-full px-3 py-1.5 text-xs font-semibold bg-white border border-[#E6DFD3] rounded-xl focus:outline-none focus:border-[#143D2B] text-[#1E2522] cursor-pointer"
            >
              <option value="all">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>
        </div>
      </div>

      {/* Activities Grid View (Default, matching card screenshot) or Table List View */}
      {filteredActivities.length === 0 ? (
        <div className="p-8 text-center text-xs text-[#6B726E] bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2">
          <p className="font-semibold text-[#1E2522]">No matching daily activities found.</p>
          <p>Try clearing your filters or click &ldquo;+ Add Activity&rdquo; to schedule a new task.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {paginatedActivities.map((act) => {
            const catMeta = CATEGORY_META[act.category];
            const CatIcon = catMeta.icon;
            const isOverdue = act.status === 'Overdue';
            const isCompleted = act.status === 'Completed';

            return (
              <div
                key={act.id}
                onClick={() => handleOpenLinkedProject(act)}
                className={`group rounded-[22px] p-4 border shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isOverdue
                    ? 'bg-[#FFF9FA] border-[#F0BFC9] hover:border-[#E29BAE]'
                    : isCompleted
                    ? 'bg-[#FAFDFB] border-[#D8EBD9] hover:border-[#BBDDC5]'
                    : 'bg-white border-[#EAE5DC] hover:border-[#D6CFC2]'
                }`}
              >
                <div className="space-y-2.5 min-w-0">
                  {/* Top Row: Project Code + Category & Compact Status Select */}
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="font-mono font-bold text-[#5C6661] shrink-0">
                        {act.projectCode}
                      </span>
                      <span aria-hidden="true" className="text-[#C5BEB2]">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#4B524E] truncate">
                        <CatIcon className="w-3 h-3 shrink-0" />
                        <span className="truncate">{catMeta.shortLabel}</span>
                      </span>
                    </div>

                    <div
                      className="relative inline-flex items-center shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        value={act.status}
                        onChange={(e) =>
                          handleStatusChange(act, e.target.value as DailyActivityStatus)
                        }
                        aria-label={`Change status for ${act.title}`}
                        className={`appearance-none bg-none pl-2.5 pr-5 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap cursor-pointer focus:outline-none ${STATUS_BADGE_CLASS[act.status]}`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Overdue">Overdue</option>
                      </select>
                      <ChevronDown
                        className="w-2.5 h-2.5 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-80"
                        strokeWidth={2.5}
                      />
                    </div>
                  </div>

                  {/* Title & Schedule Line */}
                  <div className="min-w-0">
                    <h4
                      className={`text-sm font-bold transition-colors line-clamp-1 leading-snug ${
                        isCompleted
                          ? 'text-[#4B524E] line-through opacity-75'
                          : isOverdue
                          ? 'text-[#7D1827] group-hover:text-[#991B1B]'
                          : 'text-[#1E2522] group-hover:text-black'
                      }`}
                    >
                      {act.title}
                    </h4>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#6B726E] mt-0.5 truncate">
                      <span className="font-medium text-[#4B524E] truncate">
                        {act.projectName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`shrink-0 tabular-nums font-medium ${isOverdue ? 'text-[#991B1B]' : ''}`}>
                        {act.scheduledDate === todayStr ? 'Today' : formatShortDate(act.scheduledDate)} {act.time}
                      </span>
                    </div>
                  </div>

                  {/* Compact Details & Assignee Line */}
                  <div className="bg-white px-3 py-2 rounded-xl border border-[#EFE9DF] space-y-1">
                    {act.details && (
                      <p className="text-[11px] text-[#4B524E] line-clamp-1 leading-snug">
                        {act.details}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B726E]">
                      <span className="flex items-center gap-1 min-w-0 truncate">
                        <User className="w-3 h-3 text-[#8A918D] shrink-0" />
                        <span className="truncate">{act.assignedPerson}</span>
                      </span>
                      <span
                        className={`shrink-0 font-bold text-[10px] ${
                          act.priority === 'High'
                            ? 'text-[#991B1B]'
                            : act.priority === 'Medium'
                            ? 'text-[#8C5B0A]'
                            : 'text-[#1B4D7E]'
                        }`}
                      >
                        {act.priority}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Simplified Footer Actions */}
                <div className="pt-2.5 border-t border-[#F1EDE5] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleComplete(act);
                    }}
                    className={`text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer hover:underline ${
                      isCompleted ? 'text-[#185437]' : 'text-[#143D2B]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isCompleted ? 'Done' : 'Complete'}</span>
                  </button>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => openRescheduleModal(act)}
                      title="Reschedule task"
                      aria-label="Reschedule task"
                      className="w-6 h-6 text-[#42307D] bg-[#EFEBFB] hover:bg-[#E4DDF8] border border-[#DFD8F7] rounded-full transition-colors flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Clock className="w-3 h-3" />
                    </button>

                    <EditActionButton
                      size="sm"
                      onClick={() => openEditModal(act)}
                      title="Edit activity"
                    />

                    <DeleteActionButton
                      size="sm"
                      onClick={() => setDeleteTarget(act)}
                      title={act.isAutoSynced ? 'Hide from today dashboard' : 'Delete activity'}
                    />

                    <button
                      type="button"
                      onClick={() => handleOpenLinkedProject(act)}
                      title="Open project"
                      aria-label="Open project"
                      className="w-6 h-6 rounded-full bg-[#F7F3EC] hover:bg-[#EAE5DC] text-[#1E2522] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto no-scrollbar border border-[#EFEAE0] rounded-2xl">
          <table className="w-full min-w-[920px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F4] border-b border-[#EFEAE0] text-[11px] font-bold uppercase tracking-wider text-[#6B726E]">
                <th className="py-2.5 px-3 min-w-[185px]">Project Name</th>
                <th className="py-2.5 px-3 min-w-[260px]">Task Details</th>
                <th className="py-2.5 px-3 min-w-[140px]">Assigned Person</th>
                <th className="py-2.5 px-3 min-w-[110px]">Time</th>
                <th className="py-2.5 px-3 min-w-[95px]">Priority</th>
                <th className="py-2.5 px-3 min-w-[130px]">Status</th>
                <th className="py-2.5 px-3 min-w-[145px] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFE7]">
              {paginatedActivities.map((act) => {
                const catMeta = CATEGORY_META[act.category];
                const CatIcon = catMeta.icon;
                const isOverdue = act.status === 'Overdue';
                const isCompleted = act.status === 'Completed';

                return (
                  <tr
                    key={act.id}
                    className={`transition-colors ${
                      isOverdue
                        ? 'bg-[#FFF5F6] hover:bg-[#FCEBEF] border-l-4 border-l-[#DC2626]'
                        : isCompleted
                        ? 'bg-[#F8FCF9] hover:bg-[#EFF8F2]'
                        : 'bg-white hover:bg-[#FAF8F4]'
                    }`}
                  >
                    {/* Project Name (Linked) */}
                    <td className="py-3 px-3 align-top">
                      <button
                        type="button"
                        onClick={() => handleOpenLinkedProject(act)}
                        className="text-left group cursor-pointer space-y-1 max-w-[210px]"
                        title={`Open ${act.projectName}`}
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[10px] font-extrabold text-[#17593A] bg-[#E9F4ED] px-1.5 py-0.5 rounded border border-[#CBE4D4]">
                            {act.projectCode}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold ${catMeta.badgeClass}`}
                          >
                            <CatIcon className="w-2.5 h-2.5" />
                            <span>{catMeta.shortLabel}</span>
                          </span>
                        </div>
                        <div className="font-bold text-[#1E2522] group-hover:text-black group-hover:underline flex items-center gap-1 leading-snug">
                          <span className="truncate">{act.projectName}</span>
                          <ArrowUpRight className="w-3 h-3 shrink-0 opacity-60 group-hover:opacity-100" />
                        </div>
                      </button>
                    </td>

                    {/* Task Details */}
                    <td className="py-3 px-3 align-top">
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleComplete(act)}
                          title={isCompleted ? 'Reopen task' : 'Mark completed'}
                          className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            isCompleted
                              ? 'bg-[#228B54] text-white'
                              : isOverdue
                              ? 'border-2 border-[#DC2626] bg-white hover:bg-[#FAE8EC]'
                              : 'border-2 border-[#CFC7BA] bg-white hover:border-[#143D2B]'
                          }`}
                        >
                          {isCompleted && <Check className="w-3 h-3" strokeWidth={3} />}
                        </button>

                        <div className="min-w-0 space-y-0.5">
                          <div
                            className={`font-bold text-xs leading-snug ${
                              isCompleted
                                ? 'text-[#4B524E] line-through opacity-75'
                                : isOverdue
                                ? 'text-[#7D1827]'
                                : 'text-[#1E2522]'
                            }`}
                          >
                            {act.title}
                          </div>
                          {act.details && (
                            <p className="text-[11px] text-[#6B726E] leading-snug line-clamp-2">
                              {act.details}
                            </p>
                          )}
                          {act.carriedForwardFrom && !isCompleted && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FCF3E1] text-[#7A5108] border border-[#F3E5C8] text-[10px] font-bold mt-0.5">
                              <RotateCcw className="w-2.5 h-2.5" />
                              <span>Carried from {formatShortDate(act.carriedForwardFrom)}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Assigned Person */}
                    <td className="py-3 px-3 align-top">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#EFE9DF] text-[#3B423D] font-bold text-[10px] flex items-center justify-center shrink-0">
                          {act.assignedPerson
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((part) => part[0]?.toUpperCase())
                            .join('') || 'ST'}
                        </span>
                        <span className="font-semibold text-[#2D3330] truncate max-w-[130px]">
                          {act.assignedPerson}
                        </span>
                      </div>
                    </td>

                    {/* Time */}
                    <td className="py-3 px-3 align-top whitespace-nowrap">
                      <div
                        className={`font-bold tabular-nums flex items-center gap-1 ${
                          isOverdue ? 'text-[#991B1B]' : 'text-[#1E2522]'
                        }`}
                      >
                        <Clock className="w-3 h-3 opacity-70" />
                        <span>{act.time}</span>
                      </div>
                      <div className="text-[10px] font-medium text-[#6B726E] tabular-nums mt-0.5">
                        {act.scheduledDate === todayStr
                          ? 'Today'
                          : formatShortDate(act.scheduledDate)}
                      </div>
                    </td>

                    {/* Priority */}
                    <td className="py-3 px-3 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${PRIORITY_BADGE_CLASS[act.priority]}`}
                      >
                        {act.priority}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3 align-top whitespace-nowrap">
                      <select
                        value={act.status}
                        onChange={(e) =>
                          handleStatusChange(act, e.target.value as DailyActivityStatus)
                        }
                        aria-label={`Change status for ${act.title}`}
                        className={`pl-3 pr-7 py-1 rounded-full text-[11px] font-bold border cursor-pointer focus:outline-none bg-[length:12px_12px] bg-[position:right_0.55rem_center] ${STATUS_BADGE_CLASS[act.status]}`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Overdue">Overdue</option>
                      </select>
                    </td>

                    {/* Actions: Complete, Reschedule, Edit, Delete */}
                    <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleComplete(act)}
                          title={isCompleted ? 'Mark as Pending' : 'Complete Task'}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                            isCompleted
                              ? 'bg-[#E2F2E8] text-[#165738] hover:bg-[#D1EBD9]'
                              : 'bg-[#EEF7F1] text-[#17593A] hover:bg-[#DCF0E2]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => openRescheduleModal(act)}
                          title="Reschedule task"
                          className="w-7 h-7 rounded-full bg-[#DFECFA] hover:bg-[#CCE0F6] text-[#184B8C] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                        </button>

                        <EditActionButton
                          size="sm"
                          onClick={() => openEditModal(act)}
                          title="Edit activity"
                        />

                        <DeleteActionButton
                          size="sm"
                          onClick={() => setDeleteTarget(act)}
                          title={act.isAutoSynced ? 'Hide from today dashboard' : 'Delete activity'}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Carousel Pagination & Footer Summary */}
      <div className="flex items-center justify-between flex-wrap gap-3 pt-2 border-t border-[#F1EDE5] text-[11px] text-[#6B726E]">
        <span className="tabular-nums">
          {filteredActivities.length === 0 ? (
            <>Showing <strong className="text-[#1E2522]">0</strong> activities</>
          ) : (
            <>
              Showing{' '}
              <strong className="text-[#1E2522]">
                {pageStartIndex + 1}–{Math.min(pageStartIndex + ACTIVITIES_PER_PAGE, filteredActivities.length)}
              </strong>{' '}
              of <strong className="text-[#1E2522]">{filteredActivities.length}</strong> activities
            </>
          )}
        </span>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              aria-label="Previous activities page"
              className="w-7 h-7 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-0.5 rounded-full border border-[#EFE9DF]">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                const isActivePage = pageNum === safeCurrentPage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    aria-label={`Page ${pageNum}`}
                    aria-current={isActivePage ? 'page' : undefined}
                    className={`min-w-[24px] h-6 px-2 rounded-full text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                      isActivePage
                        ? 'bg-black text-white shadow-2xs'
                        : 'text-[#4B524E] hover:text-black hover:bg-white/70'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next activities page"
              className="w-7 h-7 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
      </CollapsibleBody>

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT DAILY ACTIVITY                                          */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={showAddEditModal}
        onClose={() => {
          setShowAddEditModal(false);
          setEditingActivity(null);
        }}
        title={editingActivity ? 'Edit Daily Activity' : 'Add Daily Activity'}
        subtitle="Link site visits, tasks, deliveries, payments, follow-ups or deadlines to a project"
        icon={<Calendar className="w-5 h-5 text-[#1B4D7E]" />}
        defaultMode="popup"
        popupWidth="max-w-xl"
      >
        <form onSubmit={handleSaveAddEdit} className="p-5 space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Linked Project *</label>
              <select
                required
                value={formProjectId}
                onChange={(e) => setFormProjectId(e.target.value)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-semibold"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.convertedProjectId || p.enquiryId || p.code} · {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Activity Type *</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as DailyActivityCategory)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-semibold"
              >
                {(Object.keys(CATEGORY_META) as DailyActivityCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#4B524E] mb-1">Task Title *</label>
            <input
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g. Inspect Bermuda turf delivery & irrigation pressure"
              className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-semibold"
            />
          </div>

          <div>
            <label className="block font-bold text-[#4B524E] mb-1">Task Details</label>
            <textarea
              rows={2}
              value={formDetails}
              onChange={(e) => setFormDetails(e.target.value)}
              placeholder="Include quantities, supplier/client notes, or site instructions..."
              className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Assigned Person *</label>
              <input
                type="text"
                required
                list="daily-activity-assignees"
                value={formAssignee}
                onChange={(e) => setFormAssignee(e.target.value)}
                placeholder="e.g. Karthik Raja"
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
              <datalist id="daily-activity-assignees">
                {teamMemberSuggestions.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Scheduled Date</label>
              <input
                type="date"
                required
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Time Slot</label>
              <input
                type="text"
                value={formTime}
                onChange={(e) => setFormTime(e.target.value)}
                placeholder="e.g. 10:30 AM"
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Priority</label>
              <select
                value={formPriority}
                onChange={(e) => setFormPriority(e.target.value as DailyActivityPriority)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-bold"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-[#4B524E] mb-1">Status</label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as DailyActivityStatus)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-bold"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => {
                setShowAddEditModal(false);
                setEditingActivity(null);
              }}
              className="px-4 py-2 font-bold text-[#4B524E] hover:bg-[#F7F3EC] rounded-full cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold bg-black hover:bg-[#1E1E1E] text-white rounded-full cursor-pointer"
            >
              {editingActivity ? 'Save Changes' : 'Add Activity'}
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* ========================================================================= */}
      {/* MODAL: RESCHEDULE ACTIVITY                                                */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Activity"
        subtitle={
          rescheduleTarget
            ? `${rescheduleTarget.projectCode} · ${rescheduleTarget.title}`
            : ''
        }
        icon={<Clock className="w-5 h-5 text-[#184B8C]" />}
        defaultMode="popup"
        popupWidth="max-w-md"
      >
        <form onSubmit={handleConfirmReschedule} className="p-5 space-y-3.5 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Today', date: todayStr },
              { label: 'Tomorrow', date: addDaysToDateStr(todayStr, 1) },
              { label: '+2 Days', date: addDaysToDateStr(todayStr, 2) },
              { label: 'Next Week', date: addDaysToDateStr(todayStr, 7) },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setRescheduleDate(preset.date)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
                  rescheduleDate === preset.date
                    ? 'bg-black text-white border-black'
                    : 'bg-[#F7F3EC] text-[#3B423D] border-[#E6DFD3] hover:bg-[#EFE9DF]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#4B524E] mb-1">New Date *</label>
              <input
                type="date"
                required
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522] font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-[#4B524E] mb-1">New Time *</label>
              <input
                type="text"
                required
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                placeholder="e.g. 02:30 PM"
                className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#4B524E] mb-1">Reason / Note (Optional)</label>
            <input
              type="text"
              value={rescheduleNote}
              onChange={(e) => setRescheduleNote(e.target.value)}
              placeholder="e.g. Moved due to afternoon rain / client request"
              className="w-full px-3 py-2 border border-[#EAE5DC] bg-[#FAF8F4] rounded-xl text-[#1E2522]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="px-4 py-2 font-bold text-[#4B524E] hover:bg-[#F7F3EC] rounded-full cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-bold bg-black hover:bg-[#1E1E1E] text-white rounded-full cursor-pointer"
            >
              Save New Schedule
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* ========================================================================= */}
      {/* MODAL: DELETE / HIDE ACTIVITY CONFIRMATION                                */}
      {/* ========================================================================= */}
      <AdaptiveModalShell
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={deleteTarget?.isAutoSynced ? 'Dismiss Activity from Dashboard' : 'Delete Activity Task'}
        subtitle={
          deleteTarget?.isAutoSynced
            ? 'This hides the synced item from Today’s Activities without deleting project history'
            : 'Confirm task removal'
        }
        icon={<Trash2 className="w-5 h-5 text-[#7D263A]" />}
        defaultMode="popup"
        popupWidth="max-w-md"
      >
        <div className="p-5 space-y-4 text-xs">
          <p className="text-[#4B524E]">
            {deleteTarget?.isAutoSynced ? 'Hide' : 'Delete'} activity{' '}
            <strong className="text-[#1E2522]">{deleteTarget?.title}</strong>?
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EDE5]">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 font-bold text-[#4B524E] hover:bg-[#F7F3EC] rounded-full cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="px-4 py-2 font-bold bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded-full cursor-pointer"
            >
              {deleteTarget?.isAutoSynced ? 'Hide Activity' : 'Delete Task'}
            </button>
          </div>
        </div>
      </AdaptiveModalShell>
    </div>
  );
};
