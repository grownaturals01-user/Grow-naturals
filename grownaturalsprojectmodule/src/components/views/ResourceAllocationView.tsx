import React, { useState, useMemo } from 'react';
import { useProjects } from '../../context/ProjectContext';
import {
  CompanyResource,
  ResourceAssignment,
} from '../../types/landscaping';
import { formatCurrency } from '../../utils/calculations';
import { AssignResourceModal } from '../resources/AssignResourceModal';
import { AddResourceModal } from '../resources/AddResourceModal';
import { ConflictResolutionDrawer } from '../resources/ConflictResolutionDrawer';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import {
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Layers,
  User,
  ArrowRight,
  DollarSign,
  Users,
  Info,
  CalendarDays,
} from 'lucide-react';

interface ResourceAllocationViewProps {
  initialProjectId?: string;
}

// Helper to safely get dates in range without timezone offset shifts
function getDatesInRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const curr = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  while (curr <= end) {
    const y = curr.getFullYear();
    const m = String(curr.getMonth() + 1).padStart(2, '0');
    const d = String(curr.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${d}`);
    curr.setDate(curr.getDate() + 1);
  }
  return dates;
}

export const ResourceAllocationView: React.FC<ResourceAllocationViewProps> = ({
  initialProjectId,
}) => {
  const {
    projects,
    companyResources,
    resourceAssignments,
    resourceConflicts,
    currency,
  } = useProjects();

  // Active converted projects
  const activeProjects = useMemo(
    () => projects.filter(p => p.isConvertedToProject && p.recordType !== 'enquiry'),
    [projects]
  );

  // View Controls
  const [viewMode, setViewMode] = useState<'matrix' | 'roster' | 'agenda'>('matrix');
  const [matrixRangeDays, setMatrixRangeDays] = useState<7 | 14>(7);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterProjectId, setFilterProjectId] = useState<string>(initialProjectId || 'all');
  const [filterConflictOnly, setFilterConflictOnly] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Availability Filter State: 'all' | 'available_only' for a selected date
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available_only'>('all');
  const [selectedFilterDate, setSelectedFilterDate] = useState<string>('2026-10-23');

  // Date Navigation (defaults to starting on 2026-10-22 to encompass sample data dates)
  const [baseDate, setBaseDate] = useState<Date>(() => {
    return new Date('2026-10-22T00:00:00');
  });

  // Modals state
  const [showAssignModal, setShowAssignModal] = useState<boolean>(false);
  const [showAddResourceModal, setShowAddResourceModal] = useState<boolean>(false);
  const [showConflictDrawer, setShowConflictDrawer] = useState<boolean>(false);
  const [activeAssignmentToEdit, setActiveAssignmentToEdit] = useState<ResourceAssignment | null>(null);
  const [prefilledDate, setPrefilledDate] = useState<string | undefined>(undefined);
  const [prefilledResourceId, setPrefilledResourceId] = useState<string | undefined>(undefined);

  // =========================================================================
  // MULTI-TASK VALIDATION LAYER:
  // Detects if a team member is assigned to multiple project tasks on the same date
  // =========================================================================
  const multiTaskValidationMap = useMemo(() => {
    const map = new Map<string, ResourceAssignment[]>();
    resourceAssignments.forEach(asg => {
      const dates = getDatesInRange(asg.startDate, asg.endDate);
      dates.forEach(dateStr => {
        const key = `${asg.resourceId}_${dateStr}`;
        if (!map.has(key)) {
          map.set(key, []);
        }
        map.get(key)!.push(asg);
      });
    });
    return map;
  }, [resourceAssignments]);

  // Aggregate multi-task collision metrics across the company
  const multiTaskCollisionSummary = useMemo(() => {
    let collisionDaysCount = 0;
    const conflictedMemberIds = new Set<string>();

    multiTaskValidationMap.forEach((assignments, key) => {
      if (assignments.length > 1) {
        collisionDaysCount++;
        const [memberId] = key.split('_');
        if (memberId) conflictedMemberIds.add(memberId);
      }
    });

    return {
      collisionDaysCount,
      conflictedMembersCount: conflictedMemberIds.size,
      conflictedMemberIds,
    };
  }, [multiTaskValidationMap]);

  // Formatted display for selected filter date
  const selectedDateFormatted = useMemo(() => {
    const d = new Date(`${selectedFilterDate}T00:00:00`);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }, [selectedFilterDate]);

  // Check if a member is completely free / available on a given date
  const isMemberAvailableOnDate = (memberId: string, dateStr: string): boolean => {
    const tasks = multiTaskValidationMap.get(`${memberId}_${dateStr}`) || [];
    return tasks.length === 0;
  };

  // Counts of available vs booked members on selectedFilterDate
  const availableMembersOnSelectedDate = useMemo(() => {
    return companyResources.filter(res => isMemberAvailableOnDate(res.id, selectedFilterDate));
  }, [companyResources, multiTaskValidationMap, selectedFilterDate]);

  const bookedMembersOnSelectedDate = useMemo(() => {
    return companyResources.filter(res => !isMemberAvailableOnDate(res.id, selectedFilterDate));
  }, [companyResources, multiTaskValidationMap, selectedFilterDate]);

  // Team Member Categories for quick filtering
  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    companyResources.forEach(r => {
      if (r.category) cats.add(r.category);
    });
    return Array.from(cats);
  }, [companyResources]);

  // Generate Date Columns for Timeline Matrix
  const dateColumns = useMemo(() => {
    const dates: Array<{ dateStr: string; dayName: string; formatted: string; isToday: boolean }> = [];
    const todayStr = '2026-10-22'; // Application reference date

    for (let i = 0; i < matrixRangeDays; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const formatted = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      dates.push({
        dateStr,
        dayName,
        formatted,
        isToday: dateStr === todayStr,
      });
    }
    return dates;
  }, [baseDate, matrixRangeDays]);

  const handlePrevDates = () => {
    const next = new Date(baseDate);
    next.setDate(baseDate.getDate() - matrixRangeDays);
    setBaseDate(next);
  };

  const handleNextDates = () => {
    const next = new Date(baseDate);
    next.setDate(baseDate.getDate() + matrixRangeDays);
    setBaseDate(next);
  };

  const handleGoToToday = () => {
    setBaseDate(new Date('2026-10-22T00:00:00'));
    setSelectedFilterDate('2026-10-22');
  };

  // Filtered Company Team Resources (Applying Search, Category, Conflict, and Availability Filter)
  const filteredResources = useMemo(() => {
    return companyResources.filter(res => {
      // 1. Availability filter for selected date
      if (availabilityFilter === 'available_only') {
        const isFree = isMemberAvailableOnDate(res.id, selectedFilterDate);
        if (!isFree) return false;
      }

      // 2. Category filter
      if (filterCategory !== 'all' && res.category !== filterCategory) return false;

      // 3. Search query
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const match =
          res.name.toLowerCase().includes(q) ||
          res.roleOrModel.toLowerCase().includes(q) ||
          res.category.toLowerCase().includes(q) ||
          (res.specsOrSkills && res.specsOrSkills.some(s => s.toLowerCase().includes(q)));
        if (!match) return false;
      }

      // 4. Conflict-only filter
      if (filterConflictOnly) {
        const isConflicted =
          resourceConflicts.some(c => c.resourceId === res.id) ||
          multiTaskCollisionSummary.conflictedMemberIds.has(res.id);
        if (!isConflicted) return false;
      }

      return true;
    });
  }, [
    companyResources,
    availabilityFilter,
    selectedFilterDate,
    filterCategory,
    searchTerm,
    filterConflictOnly,
    resourceConflicts,
    multiTaskCollisionSummary.conflictedMemberIds,
    multiTaskValidationMap,
  ]);

  // Filtered Assignments for Agenda List
  const filteredAssignments = useMemo(() => {
    return resourceAssignments.filter(asg => {
      if (filterProjectId !== 'all' && asg.projectId !== filterProjectId) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const match =
          asg.resourceName.toLowerCase().includes(q) ||
          asg.projectCode.toLowerCase().includes(q) ||
          asg.projectTitle.toLowerCase().includes(q) ||
          asg.taskRole.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (filterConflictOnly && asg.status !== 'Conflict_Detected') {
        const inConflict = resourceConflicts.some(c =>
          c.assignments.some(a => a.id === asg.id)
        );
        const hasDateCollision = getDatesInRange(asg.startDate, asg.endDate).some(d => {
          const tasks = multiTaskValidationMap.get(`${asg.resourceId}_${d}`) || [];
          return tasks.length > 1;
        });
        if (!inConflict && !hasDateCollision) return false;
      }
      return true;
    });
  }, [
    resourceAssignments,
    filterProjectId,
    searchTerm,
    filterConflictOnly,
    resourceConflicts,
    multiTaskValidationMap,
  ]);

  // Total metrics
  const totalTeamMembers = companyResources.length;
  const activeAssignmentsCount = resourceAssignments.length;
  const totalDailyCommittedCost = resourceAssignments.reduce(
    (sum, a) => sum + (a.dailyCost || 0),
    0
  );

  const handleCellClick = (res: CompanyResource, dateStr: string) => {
    setPrefilledResourceId(res.id);
    setPrefilledDate(dateStr);
    setActiveAssignmentToEdit(null);
    setShowAssignModal(true);
  };

  const handleEditAssignment = (asg: ResourceAssignment, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveAssignmentToEdit(asg);
    setPrefilledResourceId(asg.resourceId);
    setPrefilledDate(asg.startDate);
    setShowAssignModal(true);
  };

  return (
    <div className="w-full space-y-5">
      {/* 1. Header & Summary Bar */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] border border-[#D3E9DB] px-2.5 py-1 rounded-full">
            <Layers className="w-3.5 h-3.5 text-[#143D2B]" />
            <span>Team Member Allocation & Scheduling</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E2522] tracking-tight mt-2">
            Team Member Allocation & Conflict Prevention
          </h1>
          <p className="text-xs text-[#6B726E] mt-1">
            Assign site supervisors, landscape architects, irrigation leads, and specialist craftsmen across active projects with instant double-booking prevention.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {multiTaskCollisionSummary.collisionDaysCount > 0 && (
            <button
              onClick={() => setShowConflictDrawer(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#7A5108] bg-[#FDF0CC] hover:bg-[#FAE5B0] border border-[#F3E5C8] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Resolve multi-task double-booking conflicts"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#8C5B0A]" />
              <span>
                Resolve {multiTaskCollisionSummary.collisionDaysCount} Conflict
                {multiTaskCollisionSummary.collisionDaysCount > 1 ? 's' : ''}
              </span>
            </button>
          )}

          {/* Add Team Member Button */}
          <button
            onClick={() => setShowAddResourceModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#5E4B3C] bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#E6DFD3] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Add new team member to company roster"
          >
            <User className="w-3.5 h-3.5 text-[#5E4B3C]" />
            <span>+ Add Team Member</span>
          </button>

          <button
            onClick={() => {
              setActiveAssignmentToEdit(null);
              setPrefilledDate(selectedFilterDate);
              setPrefilledResourceId(undefined);
              setShowAssignModal(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Create new member assignment"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Assign Member</span>
          </button>
        </div>
      </div>

      {/* 2. Validation Layer Alert Strip (When Multiple Tasks On Same Date Detected) */}
      {multiTaskCollisionSummary.collisionDaysCount > 0 ? (
        <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[22px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-white/90 text-[#8C5B0A] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-[#1E1A14] text-sm">
                  Multi-Task Assignment Alert: {multiTaskCollisionSummary.conflictedMembersCount} Team Member
                  {multiTaskCollisionSummary.conflictedMembersCount > 1 ? 's' : ''} Double-Booked On Same Date
                </span>
                <span className="bg-white/80 text-[#7A5108] font-bold px-2.5 py-0.5 rounded-full text-[10px] border border-[#F3E5C8]">
                  {multiTaskCollisionSummary.collisionDaysCount} Conflicting Date Shifts
                </span>
              </div>
              <p className="text-[#5E4A2C] text-[11px] mt-0.5">
                Validation layer identified overlapping site task responsibilities scheduled on identical dates. Hover over any flagged cell in the matrix below to inspect collision details and reallocate tasks.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <button
              onClick={() => setShowConflictDrawer(true)}
              className="px-4 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Review & 1-Click Resolve</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-[#E2F2E8] border border-[#CBE4D4] rounded-[20px] p-3.5 px-4 flex items-center justify-between text-xs text-[#164A31] flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-white/90 text-[#185437] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-[#123825]">Schedule Validation Passed:</span> All team members have single-task daily assignments across active job sites.
            </div>
          </div>
          <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/80 text-[#17593A] border border-[#CBE4D4] tabular-nums">
            {activeAssignmentsCount} Verified Single-Task Shifts
          </span>
        </div>
      )}

      {/* 3. KPI Roster & Deployment Snapshot Cards */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-4 sm:p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Warm Butter Cream - Team Members */}
          <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[20px] p-4 text-[#2A1E11] flex flex-col justify-between transition-colors">
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-3">
              <User className="w-4 h-4 text-[#6B4E1B]" strokeWidth={2} />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#5E4A2C] block truncate">
                Team Members
              </span>
              <div className="text-xl sm:text-[24px] font-extrabold text-[#1E1A14] tabular-nums tracking-tight leading-tight truncate">
                {totalTeamMembers}
              </div>
              <div className="text-[11px] font-medium text-[#7A6647] truncate pt-0.5">
                +{availableMembersOnSelectedDate.length} available on {selectedDateFormatted}
              </div>
            </div>
          </div>

          {/* Card 2: Soft Sky Blue - Active Deployments */}
          <div className="bg-[#E9F2FC] border border-[#D6E6F9] rounded-[20px] p-4 text-[#0F2942] flex flex-col justify-between transition-colors">
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-3">
              <Clock className="w-4 h-4 text-[#1B4D7E]" strokeWidth={2} />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#2E5072] block truncate">
                Active Deployments
              </span>
              <div className="text-xl sm:text-[24px] font-extrabold text-[#102438] tabular-nums tracking-tight leading-tight truncate">
                {activeAssignmentsCount}
              </div>
              <div className="text-[11px] font-medium text-[#46688A] truncate pt-0.5">
                +{activeProjects.length} project sites committed
              </div>
            </div>
          </div>

          {/* Card 3: Soft Lavender - Committed Wages */}
          <div className="bg-[#EFEBFB] border border-[#DFD8F7] rounded-[20px] p-4 text-[#28184C] flex flex-col justify-between transition-colors">
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-3">
              <DollarSign className="w-4 h-4 text-[#42307D]" strokeWidth={2} />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#4E3E78] block truncate">
                Committed Wages
              </span>
              <div className="text-xl sm:text-[24px] font-extrabold text-[#1E143B] tabular-nums tracking-tight leading-tight truncate">
                {formatCurrency(totalDailyCommittedCost, currency)}
              </div>
              <div className="text-[11px] font-medium text-[#6B5A96] truncate pt-0.5">
                +daily crew wage commitments
              </div>
            </div>
          </div>

          {/* Card 4: Soft Mint / Melon Peach - Validation Status */}
          <div
            className={`${
              multiTaskCollisionSummary.collisionDaysCount > 0
                ? 'bg-[#FCECE2] border border-[#F5D8C6] text-[#3D1D12]'
                : 'bg-[#E2F2E8] border border-[#CBE4D4] text-[#164A31]'
            } rounded-[20px] p-4 flex flex-col justify-between transition-colors`}
          >
            <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-3">
              <AlertTriangle
                className={`w-4 h-4 ${
                  multiTaskCollisionSummary.collisionDaysCount > 0 ? 'text-[#7A3B1E]' : 'text-[#185437]'
                }`}
                strokeWidth={2}
              />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span
                className={`text-xs font-semibold block truncate ${
                  multiTaskCollisionSummary.collisionDaysCount > 0 ? 'text-[#6E3E28]' : 'text-[#2A5C43]'
                }`}
              >
                Validation Status
              </span>
              <div
                className={`text-xl sm:text-[24px] font-extrabold tabular-nums tracking-tight leading-tight truncate ${
                  multiTaskCollisionSummary.collisionDaysCount > 0 ? 'text-[#2B150C]' : 'text-[#123825]'
                }`}
              >
                {multiTaskCollisionSummary.collisionDaysCount > 0
                  ? `${multiTaskCollisionSummary.collisionDaysCount} Overlaps`
                  : '100% Conflict-Free'}
              </div>
              <div
                className={`text-[11px] font-medium truncate pt-0.5 ${
                  multiTaskCollisionSummary.collisionDaysCount > 0 ? 'text-[#8A563E]' : 'text-[#3B6E54]'
                }`}
              >
                +{multiTaskCollisionSummary.collisionDaysCount > 0 ? 'Multiple tasks same date' : 'Zero multi-task overlaps'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Filter & View Switcher Bar (Including Availability Toggle & Date Selector) */}
      <div className="bg-white border border-[#EAE5DC] rounded-[24px] p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3 text-xs">
        {/* Row 1: Search, Category, Project, Conflict, View Mode */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap flex-1">
            {/* Search */}
            <div className="relative min-w-[200px] flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-[#6B726E] absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search team member by name, role, or skill..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-[#FAF8F4] hover:bg-white focus:bg-white border border-[#EAE5DC] rounded-full focus:outline-none focus:ring-2 focus:ring-[#143D2B]/15 text-xs text-[#1E2522] placeholder-[#6B726E]"
              />
            </div>

            {/* Category Filter styled like Header */}
            <HeaderStyleDropdown
              label="Role"
              icon={<Users className="w-3.5 h-3.5" />}
              title="Filter by Role"
              value={filterCategory}
              onChange={val => setFilterCategory(val)}
              options={[
                { value: 'all', label: 'All Roles', badge: companyResources.length },
                ...availableCategories.map(cat => ({
                  value: cat,
                  label: cat,
                })),
              ]}
              size="sm"
            />

            {/* Project Filter styled like Header */}
            <HeaderStyleDropdown
              label="Project"
              icon={<Layers className="w-3.5 h-3.5" />}
              title="Filter by Project"
              value={filterProjectId}
              onChange={val => setFilterProjectId(val)}
              options={[
                { value: 'all', label: 'All Projects', badge: activeProjects.length },
                ...activeProjects.map(p => ({
                  value: p.id,
                  label: `${p.code} · ${p.title}`,
                })),
              ]}
              size="sm"
            />

            {/* Collision Filter Toggle */}
            <button
              onClick={() => setFilterConflictOnly(!filterConflictOnly)}
              className={`px-3.5 py-1.5 rounded-full border flex items-center gap-1.5 font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filterConflictOnly
                  ? 'bg-[#FDF0CC] text-[#7A5108] border-[#F3E5C8]'
                  : 'bg-[#FAF8F4] text-[#4B524E] border-[#EAE5DC] hover:bg-[#F7F3EC]'
              }`}
            >
              <AlertTriangle className={`w-3.5 h-3.5 ${filterConflictOnly ? 'text-[#8C5B0A]' : 'text-[#6B726E]'}`} />
              <span>Collisions Only ({multiTaskCollisionSummary.conflictedMembersCount})</span>
            </button>
          </div>

          {/* Right View Mode Selector */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <div className="bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] flex items-center text-xs font-bold gap-0.5">
              <button
                onClick={() => setViewMode('matrix')}
                className={`px-3.5 py-1.5 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'matrix'
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#3B423D] hover:text-black hover:bg-white/60'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Timeline Matrix</span>
              </button>
              <button
                onClick={() => setViewMode('roster')}
                className={`px-3.5 py-1.5 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'roster'
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#3B423D] hover:text-black hover:bg-white/60'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Team Roster</span>
              </button>
              <button
                onClick={() => setViewMode('agenda')}
                className={`px-3.5 py-1.5 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'agenda'
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#3B423D] hover:text-black hover:bg-white/60'
                }`}
              >
                <span>Shift Agenda</span>
              </button>
            </div>
          </div>
        </div>

        {/* =========================================================================
         * Row 2: TOGGLE: 'All Team Members' VS 'Available Members Only' FOR SELECTED DATE
         * ========================================================================= */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#F1EDE5]">
          {/* Segmented Availability Filter Toggle */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[11px] font-bold text-[#6B726E] uppercase tracking-wider flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-[#4B524E]" />
              <span>Roster View:</span>
            </span>

            <div className="bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] flex items-center text-xs font-bold gap-0.5">
              <button
                type="button"
                onClick={() => setAvailabilityFilter('all')}
                className={`px-3.5 py-1 rounded-full transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  availabilityFilter === 'all'
                    ? 'bg-white text-[#1E2522] shadow-2xs border border-[#E6DFD3]'
                    : 'text-[#4B524E] hover:text-black'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-[#6B726E]" />
                <span>All Team Members ({companyResources.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAvailabilityFilter('available_only')}
                className={`px-3.5 py-1 rounded-full transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  availabilityFilter === 'available_only'
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#4B524E] hover:text-black'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 ${availabilityFilter === 'available_only' ? 'text-[#A7E3BF]' : 'text-[#17593A]'}`} />
                <span>Available Members Only ({availableMembersOnSelectedDate.length})</span>
              </button>
            </div>
          </div>

          {/* Selected Date Picker for Availability Calculation */}
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <span className="text-[11px] font-semibold text-[#6B726E]">Selected Date:</span>
            <div className="flex items-center gap-1.5 bg-[#FAF8F4] hover:bg-white border border-[#EAE5DC] focus-within:border-[#143D2B] px-3 py-1.5 rounded-full transition-colors">
              <CalendarDays className="w-3.5 h-3.5 text-[#143D2B] shrink-0" />
              <input
                type="date"
                value={selectedFilterDate}
                onChange={e => {
                  setSelectedFilterDate(e.target.value);
                  const picked = new Date(`${e.target.value}T00:00:00`);
                  if (!isNaN(picked.getTime())) {
                    setBaseDate(picked);
                  }
                }}
                className="bg-transparent text-xs font-mono font-bold text-[#1E2522] focus:outline-none cursor-pointer"
                title="Select date to check team availability"
              />
              <span className="text-[11px] text-[#17593A] font-semibold pl-1.5 border-l border-[#EAE5DC]">
                {selectedDateFormatted}
              </span>
            </div>

            {/* Quick availability status badge */}
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#D3E9DB] tabular-nums">
              {availableMembersOnSelectedDate.length} Idle / {bookedMembersOnSelectedDate.length} Booked
            </span>
          </div>
        </div>
      </div>

      {/* Active Filter Notice Strip When 'Available Members Only' is Active */}
      {availabilityFilter === 'available_only' && (
        <div className="bg-[#E9F4ED] border border-[#D3E9DB] rounded-[18px] px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#143D2B]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#17593A] shrink-0" />
            <span>
              Showing <strong>{filteredResources.length} available team members</strong> with zero shift commitments on <strong>{selectedDateFormatted}</strong> ({selectedFilterDate}).
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveAssignmentToEdit(null);
                setPrefilledDate(selectedFilterDate);
                setPrefilledResourceId(filteredResources[0]?.id);
                setShowAssignModal(true);
              }}
              className="text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] px-3 py-1 rounded-full transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Assign on {selectedDateFormatted}</span>
            </button>
            <button
              type="button"
              onClick={() => setAvailabilityFilter('all')}
              className="text-xs font-bold text-[#17593A] hover:underline px-1 cursor-pointer"
            >
              Reset to All Members
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
       * VIEW 1: INTERACTIVE TIMELINE MATRIX GRID (Main View)
       * ========================================================================= */}
      {viewMode === 'matrix' && (
        <div className="bg-white border border-[#EAE5DC] rounded-[26px] shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden flex flex-col">
          {/* Timeline Range & Navigation Strip */}
          <div className="bg-[#FAF8F4] px-5 py-3 border-b border-[#EAE5DC] flex items-center justify-between flex-wrap gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#1E2522]">Schedule Window:</span>
              <span className="font-mono text-[#17593A] font-bold bg-[#E9F4ED] border border-[#D3E9DB] px-2.5 py-0.5 rounded-full">
                {dateColumns[0]?.formatted} — {dateColumns[dateColumns.length - 1]?.formatted}
              </span>
              <span className="text-[#6B726E]">
                ({filteredResources.length} {availabilityFilter === 'available_only' ? 'available' : 'total'} team members)
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Range Toggle */}
              <div className="bg-[#F7F3EC] border border-[#EFE9DF] p-0.5 rounded-full flex items-center text-[11px] font-bold">
                <button
                  onClick={() => setMatrixRangeDays(7)}
                  className={`px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                    matrixRangeDays === 7 ? 'bg-black text-white' : 'text-[#4B524E] hover:text-black'
                  }`}
                >
                  7 Days
                </button>
                <button
                  onClick={() => setMatrixRangeDays(14)}
                  className={`px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                    matrixRangeDays === 14 ? 'bg-black text-white' : 'text-[#4B524E] hover:text-black'
                  }`}
                >
                  14 Days
                </button>
              </div>

              <div className="h-4 w-px bg-[#EAE5DC]" />

              <button
                onClick={handlePrevDates}
                className="p-1.5 hover:bg-[#F7F3EC] rounded-full text-[#4B524E] transition-colors cursor-pointer"
                title="Previous dates"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleGoToToday}
                className="px-3 py-1 text-[11px] font-bold bg-[#F7F3EC] border border-[#E6DFD3] hover:bg-[#EFE9DF] rounded-full text-[#5E4B3C] transition-colors cursor-pointer"
              >
                Today
              </button>
              <button
                onClick={handleNextDates}
                className="p-1.5 hover:bg-[#F7F3EC] rounded-full text-[#4B524E] transition-colors cursor-pointer"
                title="Next dates"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Matrix Scrollable Container */}
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full border-collapse text-left text-xs min-w-[850px]">
              {/* Table Column Headers with Clickable Date Selection */}
              <thead>
                <tr className="bg-[#FAF8F4] border-b border-[#EAE5DC] text-[#4B524E]">
                  <th className="py-3 px-4 font-bold w-64 sticky left-0 bg-[#FAF8F4] z-20 border-r border-[#EAE5DC]">
                    Team Member & Role
                  </th>
                  {dateColumns.map(col => {
                    const isSelected = col.dateStr === selectedFilterDate;

                    return (
                      <th
                        key={col.dateStr}
                        onClick={() => setSelectedFilterDate(col.dateStr)}
                        className={`py-2.5 px-2.5 text-center font-semibold border-r border-[#EAE5DC] last:border-r-0 cursor-pointer transition-colors group select-none ${
                          isSelected
                            ? 'bg-[#E9F4ED] text-[#143D2B] font-extrabold ring-2 ring-[#143D2B] ring-inset'
                            : col.isToday
                            ? 'bg-[#F7F3EC] text-[#143D2B] font-bold hover:bg-[#EFE9DF]'
                            : 'hover:bg-[#F7F3EC]'
                        }`}
                        title={`Click to filter availability for ${col.formatted}`}
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-[10px] text-[#6B726E] uppercase tracking-wider">{col.dayName}</span>
                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#143D2B] inline-block" />
                          )}
                        </div>
                        <div className="font-mono text-xs tabular-nums">{col.formatted}</div>
                        {isSelected && (
                          <div className="text-[9px] font-bold text-[#17593A] tracking-tight mt-0.5">
                            Filter Date
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {filteredResources.length === 0 ? (
                  <tr>
                    <td colSpan={dateColumns.length + 1} className="py-12 text-center text-[#6B726E]">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Users className="w-8 h-8 text-[#D6CFC3]" />
                        <p className="text-sm font-bold text-[#1E2522]">
                          {availabilityFilter === 'available_only'
                            ? `No team members are available on ${selectedDateFormatted}.`
                            : 'No team members match the selected filter.'}
                        </p>
                        {availabilityFilter === 'available_only' && (
                          <p className="text-xs text-[#6B726E] max-w-sm mx-auto">
                            All {companyResources.length} roster members have assigned shifts on this date.
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => setAvailabilityFilter('all')}
                          className="mt-1 text-xs font-bold text-[#143D2B] hover:underline cursor-pointer"
                        >
                          View all team members instead
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredResources.map((res, rowIndex) => {
                    const hasAnyCollision = dateColumns.some(col => {
                      const tasks = multiTaskValidationMap.get(`${res.id}_${col.dateStr}`) || [];
                      return tasks.length > 1;
                    });

                    return (
                      <tr
                        key={res.id}
                        className={`border-b border-[#F1EDE5] transition-colors ${
                          hasAnyCollision ? 'bg-[#FCF3E1]/40 hover:bg-[#FCF3E1]/70' : 'hover:bg-[#FAF8F4]'
                        }`}
                      >
                        {/* Member Info Cell (Sticky Left) */}
                        <td className="py-3 px-4 sticky left-0 bg-white z-10 border-r border-[#EAE5DC]">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-[#1E2522] truncate">{res.name}</span>
                                {hasAnyCollision && (
                                  <span
                                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#FDF0CC] text-[#7A5108] border border-[#F3E5C8]"
                                    title={`Validation Warning: ${res.name} is assigned to multiple project tasks on the same date.`}
                                  >
                                    <AlertTriangle className="w-2.5 h-2.5 text-[#8C5B0A] shrink-0" />
                                    <span>Double-Booked</span>
                                  </span>
                                )}
                                {availabilityFilter === 'available_only' && (
                                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#E9F4ED] text-[#17593A] border border-[#D3E9DB]">
                                    <CheckCircle2 className="w-2.5 h-2.5 text-[#17593A] shrink-0" />
                                    <span>Free on {selectedDateFormatted.split(',')[0]}</span>
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#6B726E] truncate">{res.roleOrModel}</div>
                              <div className="text-[10px] text-[#6B726E] font-mono tabular-nums">
                                {formatCurrency(res.dailyRate, currency)}/day · {res.category}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Date Day Cells */}
                        {dateColumns.map(col => {
                          const allTasksForMemberOnDate =
                            multiTaskValidationMap.get(`${res.id}_${col.dateStr}`) || [];
                          const hasMultiTaskCollision = allTasksForMemberOnDate.length > 1;

                          const visibleAssignments = allTasksForMemberOnDate.filter(
                            asg => filterProjectId === 'all' || asg.projectId === filterProjectId
                          );

                          const isFilterDateColumn = col.dateStr === selectedFilterDate;

                          const collisionTooltipText = hasMultiTaskCollision
                            ? `⚠️ MULTI-TASK VALIDATION WARNING: ${res.name} has ${allTasksForMemberOnDate.length} tasks scheduled on ${col.dateStr}:\n${allTasksForMemberOnDate.map((t, i) => `${i + 1}. [${t.projectCode}] ${t.projectTitle}: ${t.taskRole} (${t.shift})`).join('\n')}`
                            : '';

                          return (
                            <td
                              key={col.dateStr}
                              onClick={() => handleCellClick(res, col.dateStr)}
                              className={`p-1.5 border-r border-[#F1EDE5] last:border-r-0 align-top transition-colors cursor-pointer group hover:bg-[#F7F3EC] min-w-[125px] relative ${
                                isFilterDateColumn
                                  ? 'bg-[#E9F4ED]/50 ring-1 ring-[#143D2B]/25 ring-inset'
                                  : col.isToday
                                  ? 'bg-[#FAF8F4]'
                                  : ''
                              } ${
                                hasMultiTaskCollision
                                  ? 'bg-[#FCF3E1]/70 border-l-2 border-l-[#D97706]'
                                  : ''
                              }`}
                              title={collisionTooltipText || `Click to schedule on ${col.formatted}`}
                            >
                              {hasMultiTaskCollision && (
                                <div className="relative group/val-tooltip mb-1.5">
                                  <div
                                    className="flex items-center justify-between gap-1 px-2 py-0.5 rounded-full bg-[#FDF0CC] text-[#7A5108] font-bold border border-[#F3E5C8] hover:bg-[#FAE5B0] transition-colors"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setShowConflictDrawer(true);
                                    }}
                                  >
                                    <div className="flex items-center gap-1 min-w-0">
                                      <AlertTriangle className="w-3 h-3 text-[#8C5B0A] shrink-0" />
                                      <span className="truncate text-[10px] tracking-tight">
                                        Multi-Task Alert
                                      </span>
                                    </div>
                                    <span className="px-1.5 py-0.2 rounded-full bg-[#7A5108] text-white text-[9px] font-mono shrink-0">
                                      {allTasksForMemberOnDate.length} Tasks
                                    </span>
                                  </div>

                                  {/* Rich Interactive Tooltip on Hover */}
                                  <div
                                    className={`absolute z-50 ${
                                      rowIndex < 2 ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
                                    } left-0 w-72 sm:w-80 p-3 bg-neutral-900 text-white rounded-xl shadow-2xl border border-amber-400/50 text-left pointer-events-auto hidden group-hover/val-tooltip:block animate-in fade-in zoom-in-95 duration-150`}
                                    onClick={e => e.stopPropagation()}
                                  >
                                    {/* Tooltip Header */}
                                    <div className="flex items-start gap-2.5 pb-2 border-b border-neutral-700">
                                      <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                                      </div>
                                      <div>
                                        <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                                          <span>Multi-Task Scheduling Collision</span>
                                          <span className="px-1.5 py-0.2 rounded bg-amber-900 text-amber-100 text-[9px] font-mono font-bold">
                                            {allTasksForMemberOnDate.length} Overlaps
                                          </span>
                                        </div>
                                        <div className="text-[11px] text-neutral-300 mt-0.5">
                                          <strong className="text-white">{res.name}</strong> is assigned to{' '}
                                          <strong className="text-amber-200">{allTasksForMemberOnDate.length} tasks</strong> on{' '}
                                          <strong className="text-white">{col.formatted}</strong> ({col.dateStr}).
                                        </div>
                                      </div>
                                    </div>

                                    {/* Task List in Tooltip */}
                                    <div className="py-2 space-y-1.5">
                                      <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                                        Overlapping Project Tasks:
                                      </div>
                                      {allTasksForMemberOnDate.map((task, tIdx) => (
                                        <div
                                          key={task.id || tIdx}
                                          className="p-2 rounded-lg bg-neutral-800/90 border border-neutral-700 text-[11px] space-y-0.5"
                                        >
                                          <div className="flex items-center justify-between text-neutral-200 font-semibold">
                                            <span className="text-emerald-400 font-mono font-bold">
                                              {task.projectCode}
                                            </span>
                                            <span className="text-neutral-400 text-[10px] font-mono">
                                              {task.shift}
                                            </span>
                                          </div>
                                          <div className="text-neutral-300 font-medium truncate">
                                            {task.projectTitle}
                                          </div>
                                          <div className="text-amber-200 text-[10px]">
                                            Task: {task.taskRole}
                                          </div>
                                        </div>
                                      ))}
                                    </div>

                                    {/* Tooltip Footer / Quick Action */}
                                    <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-[10px]">
                                      <span className="text-neutral-400 italic">
                                        Site conflict requires reassignment
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setShowConflictDrawer(true)}
                                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold transition-colors shadow-2xs"
                                      >
                                        Resolve Conflict
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Task Assignment Cards */}
                              {visibleAssignments.length > 0 ? (
                                <div className="space-y-1">
                                  {visibleAssignments.map(asg => {
                                    return (
                                      <div
                                        key={asg.id}
                                        onClick={e => handleEditAssignment(asg, e)}
                                        className={`p-2 rounded-xl border text-[11px] transition-colors ${
                                          hasMultiTaskCollision
                                            ? 'bg-[#FCF3E1] border-[#F3E5C8] text-[#7A5108] font-semibold'
                                            : 'bg-[#E9F4ED] border-[#D3E9DB] text-[#143D2B]'
                                        }`}
                                        title={
                                          hasMultiTaskCollision
                                            ? `⚠️ ${res.name} has ${allTasksForMemberOnDate.length} tasks assigned on ${col.dateStr}!`
                                            : `${asg.projectCode} · ${asg.taskRole}`
                                        }
                                      >
                                        <div className="flex items-center justify-between gap-1">
                                          <span className="font-bold truncate text-[10px] text-[#143D2B]">
                                            {asg.projectCode}
                                          </span>
                                          {hasMultiTaskCollision && (
                                            <span title={`Multi-task collision: ${allTasksForMemberOnDate.length} tasks on ${col.dateStr}`}>
                                              <AlertTriangle className="w-3 h-3 text-[#8C5B0A] shrink-0" />
                                            </span>
                                          )}
                                        </div>
                                        <div className="truncate text-[10px] text-[#3B423D] font-medium">
                                          {asg.taskRole}
                                        </div>
                                        {asg.shift !== 'Full Day' && (
                                          <div className="text-[9px] text-[#6B726E] italic mt-0.5">
                                            {asg.shift.split(' ')[0]}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="h-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <span className="w-6 h-6 rounded-full bg-[#DDF0E4] text-[#164A31] flex items-center justify-center text-xs font-bold">
                                    +
                                  </span>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
       * VIEW 2: TEAM ROSTER CARDS
       * ========================================================================= */}
      {viewMode === 'roster' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredResources.length === 0 ? (
            <div className="col-span-full p-12 bg-white rounded-[26px] border border-[#EAE5DC] text-center text-[#6B726E]">
              <Users className="w-8 h-8 text-[#D6CFC3] mx-auto mb-2" />
              <p className="font-bold text-[#1E2522]">
                {availabilityFilter === 'available_only'
                  ? `No team members are available on ${selectedDateFormatted}.`
                  : 'No team members match the search filters.'}
              </p>
              <button
                type="button"
                onClick={() => setAvailabilityFilter('all')}
                className="mt-2 text-xs font-bold text-[#143D2B] hover:underline cursor-pointer"
              >
                Reset availability filter to view all roster members
              </button>
            </div>
          ) : (
            filteredResources.map(res => {
              const activeBookings = resourceAssignments.filter(a => a.resourceId === res.id);
              const isFreeOnSelectedDate = isMemberAvailableOnDate(res.id, selectedFilterDate);

              const conflictedDatesForMember = dateColumns
                .filter(col => {
                  const tasks = multiTaskValidationMap.get(`${res.id}_${col.dateStr}`) || [];
                  return tasks.length > 1;
                })
                .map(col => col.formatted);

              const hasCollisions = conflictedDatesForMember.length > 0;

              return (
                <div
                  key={res.id}
                  className={`bg-white border rounded-[24px] p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] transition-all flex flex-col justify-between space-y-3 ${
                    hasCollisions
                      ? 'border-[#F3E5C8] ring-1 ring-[#F3E5C8]'
                      : isFreeOnSelectedDate && availabilityFilter === 'available_only'
                      ? 'border-[#CBE4D4] ring-1 ring-[#CBE4D4]'
                      : 'border-[#EAE5DC]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F7F3EC] text-[#5E4B3C] border border-[#EFE9DF]">
                        {res.category}
                      </span>
                      <span className="text-xs font-mono font-bold text-[#17593A] tabular-nums">
                        {formatCurrency(res.dailyRate, currency)}/day
                      </span>
                    </div>

                    <div>
                      <h3 className="font-bold text-[#1E2522] text-sm flex items-center gap-1.5 flex-wrap">
                        <User className="w-4 h-4 text-[#143D2B] shrink-0" />
                        <span>{res.name}</span>
                        {hasCollisions && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FDF0CC] text-[#7A5108] border border-[#F3E5C8]"
                            title={`Assigned to multiple project tasks on: ${conflictedDatesForMember.join(', ')}`}
                          >
                            <AlertTriangle className="w-3 h-3 text-[#8C5B0A]" />
                            <span>Multi-Task Alert</span>
                          </span>
                        )}
                        {isFreeOnSelectedDate && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E9F4ED] text-[#17593A] border border-[#D3E9DB]">
                            <CheckCircle2 className="w-3 h-3 text-[#17593A]" />
                            <span>Free on {selectedDateFormatted}</span>
                          </span>
                        )}
                      </h3>
                      <div className="text-xs text-[#6B726E] mt-0.5">{res.roleOrModel}</div>
                      {res.phoneOrPlate && (
                        <div className="text-[11px] text-[#6B726E] font-mono mt-0.5">
                          Tel: {res.phoneOrPlate}
                        </div>
                      )}
                    </div>

                    {res.specsOrSkills && res.specsOrSkills.length > 0 && (
                      <div className="flex items-center gap-1 flex-wrap pt-1">
                        {res.specsOrSkills.map((spec, i) => (
                          <span key={i} className="text-[10px] bg-[#FAF8F4] border border-[#EAE5DC] text-[#4B524E] px-2 py-0.5 rounded-full font-medium">
                            {spec}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Active Bookings Summary */}
                    <div className="pt-2.5 border-t border-[#F1EDE5] space-y-1.5">
                      <span className="text-[10px] font-bold text-[#6B726E] uppercase tracking-wider block">
                        Scheduled Bookings ({activeBookings.length}):
                      </span>
                      {activeBookings.length === 0 ? (
                        <span className="text-[11px] text-[#17593A] font-semibold">
                          ✓ Idle / 100% Available for project assignment
                        </span>
                      ) : (
                        <div className="space-y-1.5">
                          {activeBookings.slice(0, 3).map(b => {
                            const hasOverlap = getDatesInRange(b.startDate, b.endDate).some(d => {
                              const tasks = multiTaskValidationMap.get(`${b.resourceId}_${d}`) || [];
                              return tasks.length > 1;
                            });

                            return (
                              <div
                                key={b.id}
                                className={`text-[11px] p-2 rounded-xl border flex items-center justify-between ${
                                  hasOverlap
                                    ? 'bg-[#FCF3E1] border-[#F3E5C8] text-[#7A5108] font-medium'
                                    : 'bg-[#FAF8F4] border-[#EAE5DC]'
                                }`}
                                title={
                                  hasOverlap
                                    ? `Validation Warning: ${res.name} has multiple tasks scheduled on dates overlapping ${b.startDate}!`
                                    : `${b.projectCode} · ${b.taskRole}`
                                }
                              >
                                <div className="flex items-center gap-1 truncate mr-2">
                                  {hasOverlap && (
                                    <AlertTriangle className="w-3 h-3 text-[#8C5B0A] shrink-0" />
                                  )}
                                  <span className="font-semibold text-[#1E2522] truncate">
                                    {b.projectCode} · {b.taskRole}
                                  </span>
                                </div>
                                <span className="font-mono text-[10px] text-[#6B726E] shrink-0">
                                  {b.startDate}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPrefilledResourceId(res.id);
                      setPrefilledDate(selectedFilterDate);
                      setActiveAssignmentToEdit(null);
                      setShowAssignModal(true);
                    }}
                    className="w-full py-2 text-xs font-bold text-[#164A31] bg-[#DDF0E4] hover:bg-[#CDE7D7] rounded-full transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Assign on {selectedDateFormatted}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* =========================================================================
       * VIEW 3: SHIFT AGENDA LIST VIEW
       * ========================================================================= */}
      {viewMode === 'agenda' && (
        <div className="bg-white border border-[#EAE5DC] rounded-[26px] shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
          <div className="p-4 sm:px-5 border-b border-[#EAE5DC] bg-[#FAF8F4] flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#1E2522]">
              Active Member Shift Deployments ({filteredAssignments.length})
            </h3>
            <span className="text-xs text-[#6B726E]">
              Sorted by date
            </span>
          </div>

          <div className="divide-y divide-[#F1EDE5]">
            {filteredAssignments.length === 0 ? (
              <div className="p-12 text-center text-[#6B726E] text-xs">
                No shift assignments match the active search/filters.
              </div>
            ) : (
              filteredAssignments.map(asg => {
                const conflictingDates = getDatesInRange(asg.startDate, asg.endDate).filter(d => {
                  const tasks = multiTaskValidationMap.get(`${asg.resourceId}_${d}`) || [];
                  return tasks.length > 1;
                });
                const isMultiTaskConflict = conflictingDates.length > 0;

                return (
                  <div
                    key={asg.id}
                    className={`p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors hover:bg-[#FAF8F4] ${
                      isMultiTaskConflict ? 'bg-[#FCF3E1]/40 border-l-4 border-l-[#D97706]' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#1E2522] text-sm">
                          {asg.resourceName}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] border border-[#D3E9DB] px-2.5 py-0.5 rounded-full">
                          {asg.projectCode} · {asg.projectTitle}
                        </span>
                        {isMultiTaskConflict && (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7A5108] bg-[#FDF0CC] border border-[#F3E5C8] px-2.5 py-0.5 rounded-full cursor-help"
                            title={`Validation Warning: ${asg.resourceName} is assigned to multiple project tasks on dates: ${conflictingDates.join(', ')}`}
                          >
                            <AlertTriangle className="w-3 h-3 text-[#8C5B0A]" />
                            Multi-Task Alert ({conflictingDates.length} overlapping dates)
                          </span>
                        )}
                      </div>
                      <div className="text-[#4B524E] font-medium">
                        Task: <span className="text-[#1E2522] font-semibold">{asg.taskRole}</span>
                      </div>
                      <div className="text-[11px] text-[#6B726E]">
                        Client: {asg.clientName} {asg.notes && `· Notes: "${asg.notes}"`}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-auto shrink-0">
                      <div className="text-right">
                        <div className="font-mono font-bold text-[#1E2522] tabular-nums">
                          {asg.startDate} {asg.endDate !== asg.startDate && `to ${asg.endDate}`}
                        </div>
                        <div className="text-[11px] text-[#6B726E] font-medium tabular-nums">
                          {asg.shift} · {formatCurrency(asg.dailyCost, currency)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={e => handleEditAssignment(asg, e)}
                        className="px-3.5 py-1.5 text-xs font-bold text-[#5E4B3C] bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#E6DFD3] rounded-full transition-colors cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Modals & Conflict Resolution Drawer */}
      <AssignResourceModal
        isOpen={showAssignModal}
        onClose={() => {
          setShowAssignModal(false);
          setActiveAssignmentToEdit(null);
        }}
        defaultDate={prefilledDate || selectedFilterDate}
        defaultResourceId={prefilledResourceId}
        existingAssignment={activeAssignmentToEdit}
      />

      <AddResourceModal
        isOpen={showAddResourceModal}
        onClose={() => setShowAddResourceModal(false)}
      />

      <ConflictResolutionDrawer
        isOpen={showConflictDrawer}
        onClose={() => setShowConflictDrawer(false)}
      />
    </div>
  );
};
