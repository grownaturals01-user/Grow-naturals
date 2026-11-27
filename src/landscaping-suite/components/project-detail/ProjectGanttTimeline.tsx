import React, { useState, useMemo, useRef } from 'react';
import { LandscapingProject, ProjectMilestone } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  Filter,
  User,
  Flag,
  Trash2,
  Edit2,
  Pencil,
  Check,
  X,
  Layers,
  ArrowRight,
  TrendingUp,
  Sliders,
  AlertTriangle,
  Sparkles,
  Timer,
  CalendarClock,
  ChevronRight,
  Milestone as MilestoneIcon,
  Search,
  CheckCircle,
} from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import {
  EditActionButton,
  DeleteActionButton,
  EDIT_PILL_BUTTON_BASE,
  DELETE_PILL_BUTTON_BASE,
} from '../common/ActionIconButtons';

interface ProjectGanttTimelineProps {
  project: LandscapingProject;
  onClose?: () => void;
  isModalView?: boolean;
}

type ZoomLevel = 'days' | 'weeks' | 'months';
type ViewDisplayMode = 'matrix' | 'table';

const LANDSCAPE_PHASES = [
  'Site Clearing & Earthwork Grading',
  'Sub-base Compaction & Soil Enrichment',
  'Civil Masonry & Hardscape Paving',
  'Underground Drainage & Irrigation Hydraulics',
  'Specimen Trees & Shrub Planting',
  'Lawn Turf Sod Laying & Rolling',
  'Landscape Lighting & Water Automation',
  'Final Client Walkthrough & Handover',
];

export const ProjectGanttTimeline: React.FC<ProjectGanttTimelineProps> = ({
  project,
  onClose,
  isModalView = false,
}) => {
  const { updateProjectStep } = useProjects();
  const milestones = project.step4Planning.milestones || [];

  // Active view preferences
  const [viewDisplayMode, setViewDisplayMode] = useState<ViewDisplayMode>('matrix');
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>('days');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [phaseFilter, setPhaseFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMilestone, setSelectedMilestone] = useState<ProjectMilestone | null>(null);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [deleteConfirmMilestoneId, setDeleteConfirmMilestoneId] = useState<string | null>(null);

  // Form State for Add / Edit
  const [formTitle, setFormTitle] = useState('');
  const [formPhase, setFormPhase] = useState(LANDSCAPE_PHASES[0]);
  const [formStartDate, setFormStartDate] = useState('');
  const [formEstimatedDate, setFormEstimatedDate] = useState('');
  const [formProgress, setFormProgress] = useState(0);
  const [formStatus, setFormStatus] = useState<ProjectMilestone['status']>('Pending');
  const [formPriority, setFormPriority] = useState<ProjectMilestone['priority']>('Normal');
  const [formAssignee, setFormAssignee] = useState(project.step4Planning.supervisorName || 'Site Supervisor');
  const [formNotes, setFormNotes] = useState('');

  // Horizontal Scroll Container Ref
  const timelineScrollRef = useRef<HTMLDivElement | null>(null);

  // Reference Today Date (defaulting to current date or 2026 environment baseline)
  const todayStr = useMemo(() => {
    const d = new Date();
    // Use ISO YYYY-MM-DD
    return d.toISOString().split('T')[0];
  }, []);
  const todayTime = useMemo(() => new Date(todayStr).getTime(), [todayStr]);

  // =========================================================================
  // PROGRESS VS ESTIMATED COMPLETION DATE VARIANCE ENGINE
  // =========================================================================
  const milestoneMetrics = useMemo(() => {
    return milestones.map(m => {
      const estimatedDate = m.estimatedCompletionDate || m.targetEndDate;
      const startTime = new Date(m.startDate).getTime();
      const estimatedTime = new Date(estimatedDate).getTime();
      const msPerDay = 1000 * 60 * 60 * 24;

      const durationDays = Math.max(1, Math.round((estimatedTime - startTime) / msPerDay) + 1);
      const daysToEstimated = Math.ceil((estimatedTime - todayTime) / msPerDay);
      const isPastEstimatedDate = todayTime > estimatedTime;

      // Expected progress based on elapsed calendar time
      let expectedProgress = 0;
      if (todayTime < startTime) {
        expectedProgress = 0;
      } else if (todayTime >= estimatedTime) {
        expectedProgress = 100;
      } else {
        const elapsed = todayTime - startTime;
        const total = estimatedTime - startTime;
        expectedProgress = total > 0 ? Math.min(100, Math.max(0, Math.round((elapsed / total) * 100))) : 50;
      }

      // Progress Variance (Actual vs Expected)
      const actualProgress = m.progressPercent || 0;
      const progressVariance = actualProgress - expectedProgress;

      // Health / Pacing Status
      let pacingStatus: 'Completed' | 'Overdue' | 'Behind' | 'Ahead' | 'On Track' = 'On Track';
      let statusColor = 'text-emerald-800 bg-emerald-50 border-emerald-200';

      if (m.status === 'Completed' || actualProgress === 100) {
        pacingStatus = 'Completed';
        statusColor = 'text-emerald-800 bg-emerald-50 border-emerald-200';
      } else if (isPastEstimatedDate) {
        pacingStatus = 'Overdue';
        statusColor = 'text-rose-800 bg-rose-50 border-rose-300';
      } else if (progressVariance <= -15) {
        pacingStatus = 'Behind';
        statusColor = 'text-amber-800 bg-amber-50 border-amber-300';
      } else if (progressVariance >= 15) {
        pacingStatus = 'Ahead';
        statusColor = 'text-teal-800 bg-teal-50 border-teal-200';
      } else {
        pacingStatus = 'On Track';
        statusColor = 'text-emerald-800 bg-emerald-50 border-emerald-200';
      }

      return {
        milestone: m,
        estimatedDate,
        startTime,
        estimatedTime,
        durationDays,
        daysToEstimated,
        isPastEstimatedDate,
        expectedProgress,
        actualProgress,
        progressVariance,
        pacingStatus,
        statusColor,
      };
    });
  }, [milestones, todayTime]);

  // Overall Schedule Health Statistics
  const scheduleStats = useMemo(() => {
    const total = milestones.length;
    if (total === 0) {
      return {
        total: 0,
        completed: 0,
        inProgress: 0,
        pending: 0,
        overdue: 0,
        behind: 0,
        onTrack: 0,
        overallActualProgress: 0,
        overallExpectedProgress: 0,
        overallVariance: 0,
        estimatedProjectCompletionDate: '',
        daysLeftForProject: 0,
        isProjectOverdue: false,
      };
    }

    let completed = 0;
    let inProgress = 0;
    let pending = 0;
    let overdue = 0;
    let behind = 0;
    let onTrack = 0;
    let actualSum = 0;
    let expectedSum = 0;
    let maxEstimatedTime = -Infinity;
    let latestTargetDate = '';

    milestoneMetrics.forEach(metric => {
      actualSum += metric.actualProgress;
      expectedSum += metric.expectedProgress;

      if (metric.estimatedTime > maxEstimatedTime) {
        maxEstimatedTime = metric.estimatedTime;
        latestTargetDate = metric.estimatedDate;
      }

      if (metric.pacingStatus === 'Completed') completed++;
      else if (metric.pacingStatus === 'Overdue') overdue++;
      else if (metric.pacingStatus === 'Behind') behind++;
      else onTrack++;

      if (metric.milestone.status === 'In Progress') inProgress++;
      else if (metric.milestone.status === 'Pending') pending++;
    });

    const overallActualProgress = Math.round(actualSum / total);
    const overallExpectedProgress = Math.round(expectedSum / total);
    const overallVariance = overallActualProgress - overallExpectedProgress;
    const msPerDay = 1000 * 60 * 60 * 24;
    const daysLeftForProject = Math.ceil((maxEstimatedTime - todayTime) / msPerDay);
    const isProjectOverdue = todayTime > maxEstimatedTime && overallActualProgress < 100;

    return {
      total,
      completed,
      inProgress,
      pending,
      overdue,
      behind,
      onTrack,
      overallActualProgress,
      overallExpectedProgress,
      overallVariance,
      estimatedProjectCompletionDate: latestTargetDate,
      daysLeftForProject,
      isProjectOverdue,
    };
  }, [milestones, milestoneMetrics, todayTime]);

  // Calculate timeline boundary dates for the Gantt calendar matrix
  const { startDate, endDate, totalDays, dateList } = useMemo(() => {
    if (milestones.length === 0) {
      const baseStart = new Date(todayStr);
      baseStart.setDate(baseStart.getDate() - 3);
      const baseEnd = new Date(todayStr);
      baseEnd.setDate(baseEnd.getDate() + 27);
      const diff = 30;
      const list: Date[] = [];
      for (let i = 0; i <= diff; i++) {
        const d = new Date(baseStart);
        d.setDate(d.getDate() + i);
        list.push(d);
      }
      return {
        startDate: baseStart,
        endDate: baseEnd,
        totalDays: diff,
        dateList: list,
      };
    }

    let minTime = Infinity;
    let maxTime = -Infinity;

    milestones.forEach(m => {
      const s = new Date(m.startDate).getTime();
      const e = new Date(m.estimatedCompletionDate || m.targetEndDate).getTime();
      if (!isNaN(s) && s < minTime) minTime = s;
      if (!isNaN(e) && e > maxTime) maxTime = e;
    });

    // Add today to the boundary range to always display today marker
    if (todayTime < minTime) minTime = todayTime;
    if (todayTime > maxTime) maxTime = todayTime;

    // Pad 3 days before min and 5 days after max for visual breathing room
    const sDate = new Date(minTime);
    sDate.setDate(sDate.getDate() - 3);

    const eDate = new Date(maxTime);
    eDate.setDate(eDate.getDate() + 5);

    const diffDays = Math.max(14, Math.ceil((eDate.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24)));

    const dList: Date[] = [];
    for (let i = 0; i <= diffDays; i++) {
      const d = new Date(sDate);
      d.setDate(d.getDate() + i);
      dList.push(d);
    }

    return {
      startDate: sDate,
      endDate: eDate,
      totalDays: diffDays,
      dateList: dList,
    };
  }, [milestones, todayStr, todayTime]);

  // Filtered milestones based on UI controls
  const filteredMilestoneMetrics = useMemo(() => {
    return milestoneMetrics.filter(({ milestone: m, pacingStatus }) => {
      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'overdue'
          ? pacingStatus === 'Overdue'
          : statusFilter === 'behind'
          ? pacingStatus === 'Behind' || pacingStatus === 'Overdue'
          : statusFilter === 'completed'
          ? pacingStatus === 'Completed'
          : statusFilter === 'in_progress'
          ? m.status === 'In Progress'
          : m.status === statusFilter;

      const matchesPhase = phaseFilter === 'all' || m.phase === phaseFilter;

      const matchesSearch =
        m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (m.assignee && m.assignee.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (m.phase && m.phase.toLowerCase().includes(searchTerm.toLowerCase()));

      return matchesStatus && matchesPhase && matchesSearch;
    });
  }, [milestoneMetrics, statusFilter, phaseFilter, searchTerm]);

  // Column width based on zoom level
  const colWidth = zoomLevel === 'days' ? 38 : zoomLevel === 'weeks' ? 76 : 130;
  const gridWidth = dateList.length * colWidth;

  // Calculate Bar Position and Width for the Gantt chart
  const calculateBarMetrics = (start: string, end: string) => {
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    const base = startDate.getTime();
    const msPerDay = 1000 * 60 * 60 * 24;

    const offsetDays = Math.max(0, (s - base) / msPerDay);
    const durationDays = Math.max(1, (e - s) / msPerDay + 1);

    const left = offsetDays * colWidth;
    const width = Math.max(colWidth * 0.95, durationDays * colWidth);

    return { left, width, durationDays: Math.round(durationDays) };
  };

  // Calculate Today Marker Position
  const todayOffsetDays = (todayTime - startDate.getTime()) / (1000 * 60 * 60 * 24);
  const todayLeft = todayOffsetDays * colWidth;

  // Jump to today in matrix view
  const scrollToToday = () => {
    if (timelineScrollRef.current && todayLeft > 0) {
      timelineScrollRef.current.scrollTo({
        left: Math.max(0, todayLeft - 200),
        behavior: 'smooth',
      });
    }
  };

  // 1-Click Landscape Milestones Auto-Generator
  const handleGenerateStandardTemplate = () => {
    const baseDate = new Date(project.convertedDate || todayStr);
    const addDays = (d: Date, days: number) => {
      const copy = new Date(d);
      copy.setDate(copy.getDate() + days);
      return copy.toISOString().split('T')[0];
    };

    const templateMilestones: ProjectMilestone[] = [
      {
        id: `m-std-1-${Date.now()}`,
        title: 'Site Clearing, Debris Removal & Earthwork Grading',
        phase: 'Site Clearing & Earthwork Grading',
        startDate: addDays(baseDate, 0),
        targetEndDate: addDays(baseDate, 2),
        estimatedCompletionDate: addDays(baseDate, 2),
        progressPercent: 100,
        status: 'Completed',
        assignee: project.step4Planning.supervisorName || 'Site Supervisor',
        priority: 'Normal',
        notes: 'Excavation of top 4 inches of rocky sub-base and grade slopes.',
      },
      {
        id: `m-std-2-${Date.now()}`,
        title: 'Red Soil Loam Spreading & Microbial Enrichment (pH 6.5)',
        phase: 'Sub-base Compaction & Soil Enrichment',
        startDate: addDays(baseDate, 3),
        targetEndDate: addDays(baseDate, 5),
        estimatedCompletionDate: addDays(baseDate, 5),
        progressPercent: 100,
        status: 'Completed',
        assignee: project.step4Planning.supervisorName || 'Site Supervisor',
        priority: 'Normal',
        notes: 'Spread sieved red soil with vermicompost and river sand.',
      },
      {
        id: `m-std-3-${Date.now()}`,
        title: 'Kadappa Stone Paving & Natural Stepping Pathway',
        phase: 'Civil Masonry & Hardscape Paving',
        startDate: addDays(baseDate, 6),
        targetEndDate: addDays(baseDate, 9),
        estimatedCompletionDate: addDays(baseDate, 9),
        progressPercent: 75,
        status: 'In Progress',
        assignee: 'Stone Mason Lead',
        priority: 'High',
        notes: 'Set stepping stones on 1:4 cement bed with non-slip joint finish.',
      },
      {
        id: `m-std-4-${Date.now()}`,
        title: 'Dual-Zone Pop-up Sprinkler & Drip Irrigation Piping',
        phase: 'Underground Drainage & Irrigation Hydraulics',
        startDate: addDays(baseDate, 10),
        targetEndDate: addDays(baseDate, 12),
        estimatedCompletionDate: addDays(baseDate, 12),
        progressPercent: 40,
        status: 'In Progress',
        assignee: 'Irrigation Plumber',
        priority: 'Critical Path',
        notes: 'Trench 32mm HDPE line, test 2.8 bar hydraulic pressure.',
      },
      {
        id: `m-std-5-${Date.now()}`,
        title: 'Specimen Trees, Frangipani Canopy & Hedge Bordering',
        phase: 'Specimen Trees & Shrub Planting',
        startDate: addDays(baseDate, 13),
        targetEndDate: addDays(baseDate, 15),
        estimatedCompletionDate: addDays(baseDate, 15),
        progressPercent: 0,
        status: 'Pending',
        assignee: 'Agronomy Crew',
        priority: 'Normal',
        notes: 'Plant 8-ft specimen trees with bamboo stakes and neem cake.',
      },
      {
        id: `m-std-6-${Date.now()}`,
        title: 'Bermuda Grass Turf Sod Laying & Roller Compaction',
        phase: 'Lawn Turf Sod Laying & Rolling',
        startDate: addDays(baseDate, 16),
        targetEndDate: addDays(baseDate, 18),
        estimatedCompletionDate: addDays(baseDate, 18),
        progressPercent: 0,
        status: 'Pending',
        assignee: 'Turf Master Crew',
        priority: 'High',
        notes: 'Laying 1,800 sq ft fresh Bermuda sod with root stimulants.',
      },
      {
        id: `m-std-7-${Date.now()}`,
        title: 'Smart Lighting, Pump Automation & Client Handover',
        phase: 'Final Client Walkthrough & Handover',
        startDate: addDays(baseDate, 19),
        targetEndDate: addDays(baseDate, 21),
        estimatedCompletionDate: addDays(baseDate, 21),
        progressPercent: 0,
        status: 'Pending',
        assignee: project.step4Planning.supervisorName || 'Project Lead',
        priority: 'Critical Path',
        notes: 'Final client inspection walkthrough, warranty issuance, handover sign-off.',
      },
    ];

    updateProjectStep(project.id, 'step4Planning', {
      ...project.step4Planning,
      milestones: templateMilestones,
    });
  };

  // Add Milestone Submission
  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const newMilestone: ProjectMilestone = {
      id: `m-${Date.now()}`,
      title: formTitle.trim(),
      phase: formPhase,
      startDate: formStartDate || todayStr,
      targetEndDate: formEstimatedDate || todayStr,
      estimatedCompletionDate: formEstimatedDate || todayStr,
      progressPercent: Number(formProgress) || 0,
      status: formStatus,
      priority: formPriority,
      assignee: formAssignee.trim() || 'Site Supervisor',
      notes: formNotes.trim(),
    };

    const updated = [...milestones, newMilestone];
    updateProjectStep(project.id, 'step4Planning', {
      ...project.step4Planning,
      milestones: updated,
    });

    setShowAddModal(false);
    resetForm();
  };

  // Update Milestone Submission
  const handleUpdateMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMilestone) return;

    const updatedList = milestones.map(m => {
      if (m.id === selectedMilestone.id) {
        return {
          ...m,
          title: formTitle.trim(),
          phase: formPhase,
          startDate: formStartDate,
          targetEndDate: formEstimatedDate,
          estimatedCompletionDate: formEstimatedDate,
          progressPercent: Number(formProgress),
          status: formStatus,
          priority: formPriority,
          assignee: formAssignee.trim(),
          notes: formNotes.trim(),
        };
      }
      return m;
    });

    updateProjectStep(project.id, 'step4Planning', {
      ...project.step4Planning,
      milestones: updatedList,
    });

    setShowEditModal(false);
    setSelectedMilestone(null);
    resetForm();
  };

  // Delete Milestone
  const handleDeleteMilestone = (id: string) => {
    setDeleteConfirmMilestoneId(id);
  };

  const confirmDeleteMilestone = () => {
    if (!deleteConfirmMilestoneId) return;
    const updated = milestones.filter(m => m.id !== deleteConfirmMilestoneId);
    updateProjectStep(project.id, 'step4Planning', {
      ...project.step4Planning,
      milestones: updated,
    });
    if (selectedMilestone?.id === deleteConfirmMilestoneId) setSelectedMilestone(null);
    setDeleteConfirmMilestoneId(null);
  };

  // Quick Inline Progress Adjustment
  const handleInlineProgressChange = (m: ProjectMilestone, delta: number) => {
    const current = m.progressPercent || 0;
    const next = Math.max(0, Math.min(100, current + delta));
    const nextStatus: ProjectMilestone['status'] =
      next === 100 ? 'Completed' : next > 0 ? 'In Progress' : 'Pending';

    const updated = milestones.map(item => {
      if (item.id === m.id) {
        return {
          ...item,
          progressPercent: next,
          status: nextStatus,
        };
      }
      return item;
    });

    updateProjectStep(project.id, 'step4Planning', {
      ...project.step4Planning,
      milestones: updated,
    });
  };

  // Open Edit Modal with selected milestone
  const openEditModal = (m: ProjectMilestone) => {
    setSelectedMilestone(m);
    setFormTitle(m.title);
    setFormPhase(m.phase || LANDSCAPE_PHASES[0]);
    setFormStartDate(m.startDate);
    setFormEstimatedDate(m.estimatedCompletionDate || m.targetEndDate);
    setFormProgress(m.progressPercent);
    setFormStatus(m.status);
    setFormPriority(m.priority || 'Normal');
    setFormAssignee(m.assignee || project.step4Planning.supervisorName || 'Site Supervisor');
    setFormNotes(m.notes || '');
    setShowEditModal(true);
  };

  // Reset form
  const resetForm = () => {
    setFormTitle('');
    setFormPhase(LANDSCAPE_PHASES[0]);
    setFormStartDate(todayStr);
    const defaultEnd = new Date();
    defaultEnd.setDate(defaultEnd.getDate() + 5);
    setFormEstimatedDate(defaultEnd.toISOString().split('T')[0]);
    setFormProgress(0);
    setFormStatus('Pending');
    setFormPriority('Normal');
    setFormAssignee(project.step4Planning.supervisorName || 'Site Supervisor');
    setFormNotes('');
  };

  return (
    <div className={`space-y-4 ${isModalView ? '' : 'bg-white border border-neutral-200/90 rounded-2xl p-4 sm:p-6 shadow-2xs'}`}>
      {/* 1. Header & High-Level Progress vs Estimated Completion Dates Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-neutral-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-8 h-8 rounded-xl bg-emerald-800 text-white flex items-center justify-center font-bold shadow-2xs">
              <CalendarClock className="w-4 h-4 text-emerald-100" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-neutral-900">
                  Milestones Progress & Estimated Completion Tracker
                </h3>
                {scheduleStats.total > 0 && (
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold border flex items-center gap-1 ${
                      scheduleStats.overdue > 0
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : scheduleStats.behind > 0
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    }`}
                  >
                    {scheduleStats.overdue > 0 ? (
                      <>
                        <AlertTriangle className="w-3 h-3 text-rose-600" />
                        <span>{scheduleStats.overdue} Milestone Overdue</span>
                      </>
                    ) : scheduleStats.behind > 0 ? (
                      <>
                        <Clock className="w-3 h-3 text-amber-600" />
                        <span>{scheduleStats.behind} Behind Schedule</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>On Target for Completion</span>
                      </>
                    )}
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-500 mt-0.5">
                Monitor actual milestone completion percentage against target estimated handover dates and scheduled velocity.
              </p>
            </div>
          </div>
        </div>

        {/* View Mode & Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Switch Matrix vs Table View */}
          <div className="flex items-center bg-neutral-100 p-0.5 rounded-xl border border-neutral-200 text-xs">
            <button
              type="button"
              onClick={() => setViewDisplayMode('matrix')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                viewDisplayMode === 'matrix'
                  ? 'bg-white text-neutral-900 shadow-2xs font-bold'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Gantt Matrix
            </button>
            <button
              type="button"
              onClick={() => setViewDisplayMode('table')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                viewDisplayMode === 'table'
                  ? 'bg-white text-neutral-900 shadow-2xs font-bold'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Estimated Dates Ledger
            </button>
          </div>

          {/* Zoom Switcher (Active in Matrix view) */}
          {viewDisplayMode === 'matrix' && (
            <div className="hidden sm:flex items-center bg-neutral-100 p-0.5 rounded-xl border border-neutral-200 text-xs">
              <button
                type="button"
                onClick={() => setZoomLevel('days')}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all ${
                  zoomLevel === 'days'
                    ? 'bg-white text-neutral-900 shadow-2xs font-bold'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Days
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel('weeks')}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-all ${
                  zoomLevel === 'weeks'
                    ? 'bg-white text-neutral-900 shadow-2xs font-bold'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Weeks
              </button>
            </div>
          )}

          {/* Jump to Today Button */}
          {viewDisplayMode === 'matrix' && todayLeft > 0 && (
            <button
              type="button"
              onClick={scrollToToday}
              className="px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors shadow-2xs flex items-center gap-1"
              title="Center timeline on today's date"
            >
              <Timer className="w-3.5 h-3.5" />
              <span>Today</span>
            </button>
          )}

          {/* Add Milestone CTA */}
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Milestone</span>
          </button>

          {isModalView && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Project Handover & Pacing Variance Metrics Dashboard */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        {/* Estimated Project Handover Card */}
        <div className="bg-neutral-50/80 border border-neutral-200 rounded-xl p-3.5 space-y-1">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block">
            Estimated Handover
          </span>
          <div className="text-sm sm:text-base font-extrabold text-neutral-900 font-mono truncate">
            {scheduleStats.estimatedProjectCompletionDate || 'Not Set'}
          </div>
          <div className="text-[11px]">
            {scheduleStats.estimatedProjectCompletionDate ? (
              scheduleStats.daysLeftForProject < 0 ? (
                <span className="text-rose-600 font-bold">
                  Overdue by {Math.abs(scheduleStats.daysLeftForProject)} days
                </span>
              ) : scheduleStats.daysLeftForProject === 0 ? (
                <span className="text-amber-700 font-bold">Due Today!</span>
              ) : (
                <span className="text-emerald-700 font-medium">
                  {scheduleStats.daysLeftForProject} calendar days left
                </span>
              )
            ) : (
              <span className="text-neutral-400">Add milestones to estimate</span>
            )}
          </div>
        </div>

        {/* Overall Completion Progress Meter */}
        <div className="bg-neutral-50/80 border border-neutral-200 rounded-xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
            <span>Overall Progress</span>
            <span className="text-emerald-800 font-bold tabular-nums">
              {scheduleStats.overallActualProgress}%
            </span>
          </div>
          <div className="w-full bg-neutral-200 rounded-full h-2 overflow-hidden mt-1">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-300"
              style={{ width: `${scheduleStats.overallActualProgress}%` }}
            />
          </div>
          <div className="text-[10px] text-neutral-500 flex items-center justify-between">
            <span>Pace: {scheduleStats.overallExpectedProgress}% expected</span>
            <span
              className={`font-semibold tabular-nums ${
                scheduleStats.overallVariance >= 0 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {scheduleStats.overallVariance >= 0
                ? `+${scheduleStats.overallVariance}% Ahead`
                : `${scheduleStats.overallVariance}% Lag`}
            </span>
          </div>
        </div>

        {/* Completed Milestones */}
        <div className="bg-neutral-50/80 border border-neutral-200 rounded-xl p-3.5 space-y-1">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block">
            Milestones Delivered
          </span>
          <div className="text-lg sm:text-xl font-extrabold text-neutral-900 font-mono">
            {scheduleStats.completed} <span className="text-xs font-normal text-neutral-500">of {scheduleStats.total}</span>
          </div>
          <div className="text-[11px] text-emerald-700 font-medium">
            {scheduleStats.total > 0
              ? `${Math.round((scheduleStats.completed / scheduleStats.total) * 100)}% milestones done`
              : '0 milestones'}
          </div>
        </div>

        {/* At Risk / Behind Schedule */}
        <div className="bg-neutral-50/80 border border-neutral-200 rounded-xl p-3.5 space-y-1">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block">
            Schedule Alerts
          </span>
          <div className="text-lg sm:text-xl font-extrabold font-mono">
            <span className={scheduleStats.overdue > 0 ? 'text-rose-700' : scheduleStats.behind > 0 ? 'text-amber-700' : 'text-neutral-900'}>
              {scheduleStats.overdue + scheduleStats.behind}
            </span>
            <span className="text-xs font-normal text-neutral-500 ml-1">flagged</span>
          </div>
          <div className="text-[11px]">
            {scheduleStats.overdue > 0 ? (
              <span className="text-rose-600 font-semibold">{scheduleStats.overdue} missed estimated date</span>
            ) : scheduleStats.behind > 0 ? (
              <span className="text-amber-700 font-semibold">{scheduleStats.behind} lagging behind pace</span>
            ) : (
              <span className="text-emerald-700 font-medium">100% on target</span>
            )}
          </div>
        </div>

        {/* In Progress & Total Scheduled Days */}
        <div className="col-span-2 sm:col-span-4 lg:col-span-1 bg-neutral-50/80 border border-neutral-200 rounded-xl p-3.5 space-y-1">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block">
            Execution Window
          </span>
          <div className="text-lg sm:text-xl font-extrabold text-neutral-900 font-mono">
            {totalDays} <span className="text-xs font-normal text-neutral-500">total days</span>
          </div>
          <div className="text-[11px] text-neutral-500 truncate">
            {scheduleStats.inProgress} active work fronts
          </div>
        </div>
      </div>

      {/* 3. Toolbar: Filter by Status, Phase & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs bg-neutral-50/60 p-2.5 rounded-xl border border-neutral-200">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {[
            { id: 'all', label: `All (${milestones.length})` },
            { id: 'in_progress', label: `In Progress (${scheduleStats.inProgress})` },
            { id: 'behind', label: `Behind / Overdue (${scheduleStats.behind + scheduleStats.overdue})` },
            { id: 'completed', label: `Completed (${scheduleStats.completed})` },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                statusFilter === tab.id
                  ? 'bg-neutral-900 text-white shadow-2xs font-bold'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* Phase Filter Dropdown styled like Header */}
          <HeaderStyleDropdown
            label="Phase"
            icon={<Layers className="w-3.5 h-3.5" />}
            title="Filter by Phase"
            value={phaseFilter}
            onChange={val => setPhaseFilter(val)}
            options={[
              { value: 'all', label: 'All Project Phases' },
              ...LANDSCAPE_PHASES.map(phase => ({ value: phase, label: phase })),
            ]}
            size="sm"
          />

          {/* Search box */}
          <div className="relative min-w-[140px] sm:min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Search milestone..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1 text-xs border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>
        </div>
      </div>

      {/* 4. Main Body: Empty State OR Matrix View OR Table View */}
      {milestones.length === 0 ? (
        /* Empty State with 1-click standard template generator */
        <div className="p-8 sm:p-12 border-2 border-dashed border-neutral-200 rounded-2xl text-center bg-white space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto shadow-2xs">
            <MilestoneIcon className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h4 className="text-base font-bold text-neutral-900">
              No Milestones or Timeline Scheduled Yet
            </h4>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Track project progress versus estimated completion dates. You can auto-generate a comprehensive sequence of standard landscaping milestones or add custom milestone deliverables.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleGenerateStandardTemplate}
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-xl shadow-xs flex items-center gap-2 transition-all hover:scale-[1.02]"
            >
              <Sparkles className="w-4 h-4 text-emerald-300" />
              <span>Generate Standard Landscape Milestones</span>
            </button>

            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowAddModal(true);
              }}
              className="px-4 py-2 text-xs font-semibold text-neutral-700 bg-white border border-neutral-300 hover:bg-neutral-50 rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4 text-neutral-500" />
              <span>Add Custom Milestone</span>
            </button>
          </div>
        </div>
      ) : viewDisplayMode === 'matrix' ? (
        /* =========================================================================
         * VIEW 1: INTERACTIVE GANTT TIMELINE MATRIX
         * ========================================================================= */
        <div className="border border-neutral-200/90 rounded-2xl overflow-hidden bg-white shadow-2xs flex flex-col">
          <div className="flex divide-x divide-neutral-200 min-h-[420px]">
            {/* Left Column: Tasks List & Progress Versus Estimated Target */}
            <div className="w-72 sm:w-84 shrink-0 flex flex-col bg-neutral-50/50">
              {/* Table header */}
              <div className="h-14 px-3.5 border-b border-neutral-200 flex items-center justify-between font-bold text-xs text-neutral-700 bg-neutral-100/70">
                <span>Milestone Deliverable</span>
                <span className="text-right">Progress / Pace</span>
              </div>

              {/* Task Items */}
              <div className="divide-y divide-neutral-100 overflow-y-auto max-h-[550px]">
                {filteredMilestoneMetrics.map(({ milestone: m, pacingStatus, actualProgress, expectedProgress, daysToEstimated, estimatedDate }) => (
                  <div
                    key={m.id}
                    onClick={() => setSelectedMilestone(m)}
                    className={`h-20 px-3.5 py-2 flex flex-col justify-between cursor-pointer transition-colors group ${
                      selectedMilestone?.id === m.id
                        ? 'bg-emerald-50/80 border-l-4 border-emerald-800 shadow-2xs'
                        : 'hover:bg-neutral-100/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              pacingStatus === 'Completed'
                                ? 'bg-emerald-600'
                                : pacingStatus === 'Overdue'
                                ? 'bg-rose-600'
                                : pacingStatus === 'Behind'
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                          />
                          <h4
                            className={`text-xs font-bold truncate ${
                              actualProgress === 100 ? 'line-through text-neutral-400' : 'text-neutral-900'
                            }`}
                            title={m.title}
                          >
                            {m.title}
                          </h4>
                        </div>
                        <div className="text-[10px] text-neutral-500 truncate mt-0.5 pl-3.5">
                          {m.phase}
                        </div>
                      </div>

                      {/* Health / Pacing Badge */}
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 border ${
                          pacingStatus === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : pacingStatus === 'Overdue'
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : pacingStatus === 'Behind'
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {pacingStatus === 'Overdue'
                          ? `Overdue (${Math.abs(daysToEstimated)}d)`
                          : pacingStatus}
                      </span>
                    </div>

                    {/* Progress Bar & Estimated Completion Date */}
                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-mono text-neutral-600">
                          Est: <strong>{estimatedDate.slice(5)}</strong>
                          {daysToEstimated > 0 && actualProgress < 100 && (
                            <span className="text-neutral-400 font-sans ml-1">({daysToEstimated}d left)</span>
                          )}
                        </span>
                        <span className="font-bold text-neutral-800 tabular-nums">
                          {actualProgress}% <span className="text-neutral-400 font-normal">/ {expectedProgress}% exp</span>
                        </span>
                      </div>

                      <div className="w-full bg-neutral-200/90 rounded-full h-1.5 overflow-hidden relative">
                        {/* Expected Pace ghost indicator */}
                        <div
                          className="absolute top-0 bottom-0 bg-neutral-400/40"
                          style={{ width: `${expectedProgress}%` }}
                        />
                        {/* Actual Progress Fill */}
                        <div
                          className={`h-full rounded-full transition-all duration-300 relative z-10 ${
                            actualProgress === 100
                              ? 'bg-emerald-600'
                              : pacingStatus === 'Overdue'
                              ? 'bg-rose-600'
                              : pacingStatus === 'Behind'
                              ? 'bg-amber-500'
                              : 'bg-emerald-700'
                          }`}
                          style={{ width: `${actualProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Horizontal Gantt Matrix Grid */}
            <div ref={timelineScrollRef} className="flex-1 overflow-x-auto relative bg-white">
              <div style={{ width: `${Math.max(gridWidth, 750)}px` }} className="relative select-none min-h-[420px]">
                {/* Timeline Header Row (Days & Months) */}
                <div className="h-14 border-b border-neutral-200 bg-neutral-50/90 flex flex-col justify-between sticky top-0 z-20">
                  <div className="flex border-b border-neutral-200/60 px-3 py-1 text-[11px] font-bold text-neutral-600 justify-between items-center">
                    <span>Timeline Schedule Matrix · {startDate.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })} – {endDate.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span>
                    <span className="text-[10px] text-neutral-400 font-normal">
                      Solid: Actual Progress · Flag: Estimated Completion Date
                    </span>
                  </div>

                  {/* Day Columns Headers */}
                  <div className="flex h-7 divide-x divide-neutral-100 text-[10px]">
                    {dateList.map((d, i) => {
                      const dateStr = d.toISOString().split('T')[0];
                      const isToday = dateStr === todayStr;
                      const isWeekend = d.getDay() === 0 || d.getDay() === 6;

                      return (
                        <div
                          key={i}
                          style={{ width: `${colWidth}px` }}
                          className={`shrink-0 flex flex-col items-center justify-center font-mono ${
                            isToday
                              ? 'bg-emerald-800 text-white font-bold'
                              : isWeekend
                              ? 'bg-neutral-100/70 text-neutral-400'
                              : 'text-neutral-600'
                          }`}
                          title={d.toDateString()}
                        >
                          <span className="leading-none">{d.getDate()}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Vertical Grid Columns Background */}
                <div className="absolute top-14 bottom-0 left-0 right-0 flex divide-x divide-neutral-100 pointer-events-none z-0">
                  {dateList.map((d, i) => {
                    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                    return (
                      <div
                        key={i}
                        style={{ width: `${colWidth}px` }}
                        className={`shrink-0 h-full ${isWeekend ? 'bg-neutral-50/50' : ''}`}
                      />
                    );
                  })}
                </div>

                {/* Today's Vertical Marker Line */}
                {todayLeft >= 0 && (
                  <div
                    style={{ left: `${todayLeft}px` }}
                    className="absolute top-0 bottom-0 z-25 pointer-events-none flex flex-col items-center"
                  >
                    <div className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-800 text-white shadow-xs uppercase tracking-wider">
                      Today
                    </div>
                    <div className="w-0.5 flex-1 bg-emerald-600/90 shadow-xs border-r border-dashed border-emerald-700" />
                  </div>
                )}

                {/* Gantt Milestone Bars */}
                <div className="divide-y divide-neutral-100 relative z-10">
                  {filteredMilestoneMetrics.map(({ milestone: m, estimatedDate, pacingStatus, actualProgress, expectedProgress, daysToEstimated }) => {
                    const { left, width, durationDays } = calculateBarMetrics(m.startDate, estimatedDate);

                    return (
                      <div
                        key={m.id}
                        className="h-20 relative flex items-center group cursor-pointer"
                        onClick={() => openEditModal(m)}
                      >
                        {/* Gantt Bar Container */}
                        <div
                          style={{ left: `${left}px`, width: `${width}px` }}
                          className={`absolute h-9 rounded-xl shadow-2xs border overflow-visible transition-all duration-150 group-hover:ring-2 group-hover:ring-emerald-700/50 ${
                            pacingStatus === 'Completed'
                              ? 'bg-emerald-50 border-emerald-600'
                              : pacingStatus === 'Overdue'
                              ? 'bg-rose-50 border-rose-500'
                              : pacingStatus === 'Behind'
                              ? 'bg-amber-50 border-amber-400'
                              : 'bg-emerald-50/80 border-emerald-500'
                          }`}
                        >
                          {/* Inner Progress Fill Bar */}
                          <div
                            style={{ width: `${actualProgress}%` }}
                            className={`h-full rounded-l-xl transition-all duration-300 ${
                              actualProgress === 100
                                ? 'bg-emerald-600 rounded-r-xl'
                                : pacingStatus === 'Overdue'
                                ? 'bg-rose-600'
                                : pacingStatus === 'Behind'
                                ? 'bg-amber-500'
                                : 'bg-emerald-700'
                            }`}
                          />

                          {/* Expected Pace Notch Line (Tick Marker) */}
                          {expectedProgress > 0 && expectedProgress < 100 && actualProgress < 100 && (
                            <div
                              style={{ left: `${expectedProgress}%` }}
                              className="absolute top-0 bottom-0 w-0.5 bg-neutral-900 z-15 pointer-events-none"
                              title={`Scheduled pace should be ${expectedProgress}% by today`}
                            />
                          )}

                          {/* Estimated Completion Date Flag Marker (Pinned on right edge) */}
                          <div
                            className="absolute -right-2 -top-2 w-5 h-5 rounded-full bg-white border-2 border-emerald-800 text-emerald-900 shadow-2xs flex items-center justify-center text-[10px] font-bold z-20"
                            title={`Estimated Completion Date: ${estimatedDate}`}
                          >
                            <Flag className="w-2.5 h-2.5 text-emerald-800" />
                          </div>

                          {/* Bar Content Text */}
                          <div className="absolute inset-0 px-2.5 flex items-center justify-between text-[11px] font-bold pointer-events-none z-15">
                            <span
                              className={`truncate mr-2 ${
                                actualProgress > 45 ? 'text-white' : 'text-neutral-900'
                              }`}
                            >
                              {m.title}
                            </span>
                            <span
                              className={`text-[10px] tabular-nums font-mono shrink-0 ${
                                actualProgress > 80 ? 'text-white' : 'text-neutral-700'
                              }`}
                            >
                              {actualProgress}% · {durationDays}d
                            </span>
                          </div>
                        </div>

                        {/* Interactive Hover Tooltip */}
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-14 left-4 z-30 pointer-events-none bg-neutral-900 text-white p-3 rounded-xl text-xs shadow-xl min-w-[240px] space-y-1">
                          <div className="font-bold flex items-center justify-between gap-2">
                            <span>{m.title}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300">
                              {pacingStatus}
                            </span>
                          </div>
                          <div className="text-[11px] text-neutral-300">
                            Phase: {m.phase || 'General'}
                          </div>
                          <div className="text-[11px] text-neutral-300 flex items-center justify-between pt-1 border-t border-neutral-800">
                            <span>Start: {m.startDate}</span>
                            <span className="font-bold text-emerald-400">Est: {estimatedDate}</span>
                          </div>
                          <div className="text-[11px] flex items-center justify-between">
                            <span>Actual: <strong>{actualProgress}%</strong></span>
                            <span>Scheduled: <strong>{expectedProgress}%</strong></span>
                          </div>
                          <div className="text-[11px] pt-1 border-t border-neutral-800">
                            {daysToEstimated < 0 ? (
                              <span className="text-rose-400 font-bold">
                                ⚠️ Missed Estimated Completion Date by {Math.abs(daysToEstimated)} days
                              </span>
                            ) : daysToEstimated === 0 ? (
                              <span className="text-amber-400 font-bold">⚠️ Due Today!</span>
                            ) : (
                              <span className="text-emerald-400">
                                ✓ {daysToEstimated} days remaining until target date
                              </span>
                            )}
                          </div>
                          {m.assignee && (
                            <div className="text-[10px] text-neutral-400">Lead: {m.assignee}</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* =========================================================================
         * VIEW 2: PROGRESS VS ESTIMATED DATES TABLE LEDGER
         * ========================================================================= */
        <div className="border border-neutral-200/90 rounded-2xl overflow-hidden bg-white shadow-2xs">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-600 font-semibold border-b border-neutral-200">
                <tr>
                  <th className="py-3 px-3.5">Milestone & Landscape Phase</th>
                  <th className="py-3 px-3">Lead Assignee</th>
                  <th className="py-3 px-3">Start Date</th>
                  <th className="py-3 px-3">Estimated Completion Date</th>
                  <th className="py-3 px-3 min-w-[160px]">Progress vs Estimated Pace</th>
                  <th className="py-3 px-3 text-center">Schedule Status</th>
                  <th className="py-3 px-3 text-right">Quick Progress</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredMilestoneMetrics.map(({ milestone: m, estimatedDate, pacingStatus, actualProgress, expectedProgress, daysToEstimated, progressVariance, statusColor }) => (
                  <tr
                    key={m.id}
                    className="hover:bg-neutral-50/70 transition-colors"
                  >
                    {/* Title & Phase */}
                    <td className="py-3 px-3.5">
                      <div className="font-bold text-neutral-900 text-xs flex items-center gap-1.5">
                        <Flag className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                        <span>{m.title}</span>
                      </div>
                      <div className="text-[11px] text-neutral-500 pl-5">
                        {m.phase}
                      </div>
                    </td>

                    {/* Assignee */}
                    <td className="py-3 px-3 text-neutral-700">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-neutral-400" />
                        <span>{m.assignee || 'Site Supervisor'}</span>
                      </div>
                    </td>

                    {/* Start Date */}
                    <td className="py-3 px-3 font-mono text-neutral-600 whitespace-nowrap">
                      {m.startDate}
                    </td>

                    {/* Estimated Completion Date with Relative Countdown */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-neutral-900 flex items-center gap-1.5">
                        <span>{estimatedDate}</span>
                      </div>
                      <div className="text-[10px] mt-0.5">
                        {actualProgress === 100 ? (
                          <span className="text-emerald-700 font-medium">✓ Completed</span>
                        ) : daysToEstimated < 0 ? (
                          <span className="text-rose-700 font-bold">
                            Overdue by {Math.abs(daysToEstimated)}d
                          </span>
                        ) : daysToEstimated === 0 ? (
                          <span className="text-amber-700 font-bold">Due Today</span>
                        ) : (
                          <span className="text-emerald-700 font-medium">
                            {daysToEstimated}d left
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Progress vs Estimated Pace Comparison Bar */}
                    <td className="py-3 px-3">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-neutral-900 tabular-nums">
                            {actualProgress}%
                          </span>
                          <span className="text-[10px] text-neutral-500 tabular-nums">
                            {expectedProgress}% expected
                          </span>
                        </div>
                        {/* Comparative Visual Bar */}
                        <div className="w-full bg-neutral-200/90 rounded-full h-2 overflow-hidden relative">
                          {/* Ghost Expected Marker */}
                          <div
                            className="absolute top-0 bottom-0 bg-neutral-400/40"
                            style={{ width: `${expectedProgress}%` }}
                          />
                          {/* Actual Progress */}
                          <div
                            className={`h-full rounded-full transition-all duration-300 relative z-10 ${
                              actualProgress === 100
                                ? 'bg-emerald-600'
                                : pacingStatus === 'Overdue'
                                ? 'bg-rose-600'
                                : pacingStatus === 'Behind'
                                ? 'bg-amber-500'
                                : 'bg-emerald-700'
                            }`}
                            style={{ width: `${actualProgress}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Schedule Status Badge */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusColor}`}
                      >
                        {pacingStatus === 'Completed' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                        ) : pacingStatus === 'Overdue' ? (
                          <AlertTriangle className="w-3 h-3 text-rose-600" />
                        ) : pacingStatus === 'Behind' ? (
                          <Clock className="w-3 h-3 text-amber-600" />
                        ) : (
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                        )}
                        <span>{pacingStatus}</span>
                      </span>
                    </td>

                    {/* Quick Inline Progress +10% / Complete */}
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleInlineProgressChange(m, 10)}
                          disabled={actualProgress >= 100}
                          className="px-2 py-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 rounded-lg transition-colors border border-emerald-200"
                          title="Increase progress by +10%"
                        >
                          +10%
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInlineProgressChange(m, 100 - actualProgress)}
                          disabled={actualProgress === 100}
                          className="px-2 py-1 text-[11px] font-bold text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 rounded-lg transition-colors"
                          title="Mark milestone 100% complete"
                        >
                          Complete
                        </button>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <EditActionButton
                          onClick={() => openEditModal(m)}
                          title="Edit Milestone"
                        />
                        <DeleteActionButton
                          onClick={() => handleDeleteMilestone(m.id)}
                          title="Delete Milestone"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Selected Milestone Floating Drawer / Quick Action Bar */}
      {selectedMilestone && viewDisplayMode === 'matrix' && (
        <div className="bg-emerald-50/80 border border-emerald-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-neutral-900">{selectedMilestone.title}</span>
              <span className="text-xs font-mono font-semibold text-emerald-900 bg-emerald-100/90 px-2 py-0.5 rounded-md border border-emerald-200">
                Est: {selectedMilestone.estimatedCompletionDate || selectedMilestone.targetEndDate}
              </span>
              <span className="text-xs font-semibold text-neutral-600">
                Progress: <strong>{selectedMilestone.progressPercent}%</strong>
              </span>
            </div>
            {selectedMilestone.notes && (
              <p className="text-xs text-neutral-600 mt-1 max-w-xl">{selectedMilestone.notes}</p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleInlineProgressChange(selectedMilestone, 10)}
              disabled={selectedMilestone.progressPercent >= 100}
              className="px-2.5 py-1.5 text-xs font-bold text-emerald-900 bg-white hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-colors shadow-2xs"
            >
              +10% Progress
            </button>
            <EditActionButton
              size="lg"
              onClick={() => openEditModal(selectedMilestone)}
              title="Edit Milestone"
            />
            <DeleteActionButton
              size="lg"
              onClick={() => handleDeleteMilestone(selectedMilestone.id)}
              title="Delete Milestone"
            />
          </div>
        </div>
      )}

      {/* 6. Add / Edit Milestone Centered Popup Modal */}
      {(showAddModal || showEditModal) && (
        <AdaptiveModalShell
          isOpen={showAddModal || showEditModal}
          onClose={() => {
            setShowAddModal(false);
            setShowEditModal(false);
          }}
          title={showAddModal ? 'Add Milestone' : 'Edit Milestone'}
          subtitle={`Estimated completion dates & deliverables for ${project.code}`}
          icon={<CalendarClock className="w-5 h-5 text-[#713f12]" />}
          defaultMode="popup"
          popupWidth="max-w-2xl"
          footer={
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setShowEditModal(false);
                }}
                className="px-4 py-2.5 rounded-full font-bold text-xs text-[#5C6661] hover:text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] transition-all text-center cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="milestone-form"
                className="px-6 py-2.5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{showAddModal ? 'Save Milestone' : 'Update Milestone'}</span>
              </button>
            </div>
          }
        >
          <form id="milestone-form" onSubmit={showAddModal ? handleAddMilestone : handleUpdateMilestone} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700 block">Milestone Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Bermuda Grass Sod Laying & Roller Compaction"
                value={formTitle}
                onChange={e => setFormTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#EAE5DC] rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-[#143D2B]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700 block">Landscape Phase</label>
                <select
                  value={formPhase}
                  onChange={e => setFormPhase(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] font-semibold text-[#1E2522]"
                >
                  {LANDSCAPE_PHASES.map(p => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700 block">Execution Status</label>
                <select
                  value={formStatus}
                  onChange={e => setFormStatus(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] font-semibold text-[#1E2522]"
                >
                  <option value="Pending">Pending (Not Started)</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Delayed">Delayed / At Risk</option>
                </select>
              </div>
            </div>

              {/* Start Date & Estimated Completion Date */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700 block">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={formStartDate}
                    onChange={e => setFormStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700 block flex items-center justify-between">
                    <span>Estimated Completion *</span>
                    <span className="text-[10px] text-emerald-800 font-semibold">Target Deadline</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formEstimatedDate}
                    onChange={e => setFormEstimatedDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-emerald-300 rounded-lg font-mono focus:ring-1 focus:ring-emerald-700"
                  />
                </div>
              </div>

              {/* Quick Date Presets */}
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                <span className="font-medium">Estimated Date Presets:</span>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date(formStartDate || todayStr);
                    d.setDate(d.getDate() + 3);
                    setFormEstimatedDate(d.toISOString().split('T')[0]);
                  }}
                  className="px-2 py-0.5 rounded bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-medium"
                >
                  +3 Days
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date(formStartDate || todayStr);
                    d.setDate(d.getDate() + 7);
                    setFormEstimatedDate(d.toISOString().split('T')[0]);
                  }}
                  className="px-2 py-0.5 rounded bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-medium"
                >
                  +1 Week
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date(formStartDate || todayStr);
                    d.setDate(d.getDate() + 14);
                    setFormEstimatedDate(d.toISOString().split('T')[0]);
                  }}
                  className="px-2 py-0.5 rounded bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-medium"
                >
                  +2 Weeks
                </button>
              </div>

              {/* Progress Slider */}
              <div className="space-y-1.5 bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                <div className="flex justify-between items-center text-xs font-bold text-neutral-700">
                  <span>Actual Progress Completed:</span>
                  <span className="text-emerald-800 font-bold tabular-nums text-sm">{formProgress}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={formProgress}
                  onChange={e => {
                    const val = Number(e.target.value);
                    setFormProgress(val);
                    if (val === 100) setFormStatus('Completed');
                    else if (val > 0 && formStatus === 'Pending') setFormStatus('In Progress');
                  }}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>

              {/* Assignee & Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700 block">Lead Assignee / Crew</label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Kumar / Site Supervisor"
                    value={formAssignee}
                    onChange={e => setFormAssignee(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700 block">Priority Weight</label>
                  <select
                    value={formPriority}
                    onChange={e => setFormPriority(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="Normal">Normal Pace</option>
                    <option value="High">High Priority</option>
                    <option value="Critical Path">Critical Path Milestone</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-700 block">Scope Notes & Constraints</label>
                <textarea
                  rows={2}
                  placeholder="Water pressure checks, weather constraints, or client approvals required..."
                  value={formNotes}
                  onChange={e => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg"
                />
              </div>

          </form>
        </AdaptiveModalShell>
      )}

      {/* Delete Milestone Confirmation Modal */}
      {deleteConfirmMilestoneId && (
        <AdaptiveModalShell
          isOpen={!!deleteConfirmMilestoneId}
          onClose={() => setDeleteConfirmMilestoneId(null)}
          title="Delete Milestone"
          subtitle="Are you sure you want to remove this milestone from the project schedule?"
          icon={<Trash2 className="w-5 h-5 text-rose-700" />}
          defaultMode="popup"
          popupWidth="max-w-md"
        >
          <div className="space-y-4 text-xs text-neutral-600">
            <p>
              This will permanently remove{' '}
              <strong>
                {milestones.find(m => m.id === deleteConfirmMilestoneId)?.title || 'this milestone'}
              </strong>{' '}
              from the Gantt timeline.
            </p>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setDeleteConfirmMilestoneId(null)}
                className="px-4 py-2 rounded-full font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteMilestone}
                className="px-5 py-2 rounded-full font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </AdaptiveModalShell>
      )}
      </div>
    );
  };
