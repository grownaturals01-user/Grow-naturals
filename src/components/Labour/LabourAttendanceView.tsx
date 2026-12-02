import React, { useState, useMemo, useEffect, useRef } from 'react';
import { CustomSelect } from '../Common/CustomSelect';
import {
  Users,
  UserCheck,
  UserX,
  Sun,
  Clock,
  Briefcase,
  Coins,
  CheckCircle2,
  AlertCircle,
  Clock3,
  Calendar,
  Filter,
  Search,
  Plus,
  Pencil,
  Trash2,
  FileSpreadsheet,
  FileText,
  ArrowUpDown,
  ArrowUpRight,
  Building2,
  Store,
  Warehouse,
  Trees,
  Layers,
  X,
  Check,
  AlertTriangle,
  History,
  MapPin,
  Smartphone,
  Landmark,
  ChevronLeft,
  ChevronRight,
  Phone,
  Tag,
  FolderPlus,
  UserPlus,
  Copy,
  ChevronDown,
  ChevronUp,
  Timer,
  FileCheck2,
  Download,
  Zap,
  RotateCcw,
  Calculator,
  SlidersHorizontal,
  TrendingUp,
  MoreHorizontal,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import {
  DARK_CTA_PILL,
  DELETE_CIRCLE_BTN,
  EDIT_CIRCLE_BTN,
  HEADER_ICON_BOX,
  KPI_STRIP_WRAPPER,
  MINT_PILL_BTN,
  NEUTRAL_PILL_BTN,
  PASTEL_KPI_THEMES,
  SECTION_CARD,
} from '../../utils/cardTheme';
import {
  exportLabourToExcel,
  exportLabourToPdf,
  exportSupervisorDailyPdfReport,
  exportDailyAttendanceCsv,
  DailyAttendanceCsvRow,
  LabourExportRecord,
} from '../../utils/labourExportUtils';
import {
  WorkerCategory,
  ProjectType,
  ShiftType,
  PaymentType,
  PaymentStatus,
  PaymentMethod,
  EmployeeProfile,
  WorkLocationProject,
  PaymentLog,
  LabourAttendanceRecord,
  STORAGE_DYNAMIC_EMPLOYEES_KEY,
  STORAGE_DYNAMIC_PROJECTS_KEY,
  STORAGE_LABOUR_KEY,
  INITIAL_EMPLOYEES,
  INITIAL_PROJECTS,
  INITIAL_LABOUR_RECORDS,
  getTodayDateStr,
  getPastDateStr,
} from '../../types/labour';

export const LabourAttendanceView: React.FC = () => {
  const { accounts, addTransaction, setActiveTab } = useFinance();

  // Active view tab inside Labour management page
  const [activeTab, setLocalActiveTab] = useState<
    'attendance' | 'workers' | 'projects_dir' | 'projects_pl' | 'payments_log'
  >('attendance');

  // 1. Dynamic Employees State
  const [employees, setEmployees] = useState<EmployeeProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DYNAMIC_EMPLOYEES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_EMPLOYEES;
  });

  // 2. Dynamic Projects State
  const [projects, setProjects] = useState<WorkLocationProject[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DYNAMIC_PROJECTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_PROJECTS;
  });

  // 3. Dynamic Attendance Records State
  const [records, setRecords] = useState<LabourAttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LABOUR_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_LABOUR_RECORDS;
  });

  // Persist all three dynamic stores
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DYNAMIC_EMPLOYEES_KEY, JSON.stringify(employees));
      localStorage.setItem(STORAGE_DYNAMIC_PROJECTS_KEY, JSON.stringify(projects));
      localStorage.setItem(STORAGE_LABOUR_KEY, JSON.stringify(records));
    } catch {
      // ignore
    }
  }, [employees, projects, records]);

  // Filters State
  const [dateFilterPreset, setDateFilterPreset] = useState<'today' | 'yesterday' | 'week' | 'month' | 'all' | 'custom'>('today');
  const [customStartDate, setCustomStartDate] = useState(getPastDateStr(7));
  const [customEndDate, setCustomEndDate] = useState(getTodayDateStr());
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'ALL' | WorkerCategory>('ALL');
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState('ALL');
  const [selectedProjectFilter, setSelectedProjectFilter] = useState('ALL');
  const [selectedShiftFilter, setSelectedShiftFilter] = useState<'ALL' | ShiftType>('ALL');
  const [selectedPaymentTypeFilter, setSelectedPaymentTypeFilter] = useState<'ALL' | PaymentType>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Daily Shift Summary State
  const [shiftSummaryDate, setShiftSummaryDate] = useState<string>(getTodayDateStr());
  const [isShiftSummaryExpanded, setIsShiftSummaryExpanded] = useState(true);
  const [copiedShiftSummary, setCopiedShiftSummary] = useState(false);

  // Daily Wage Calculator & Rate Overrides State
  const [wageCalcDate, setWageCalcDate] = useState<string>(getTodayDateStr());
  const [isWageCalcExpanded, setIsWageCalcExpanded] = useState(true);
  const [wageCalcSearch, setWageCalcSearch] = useState('');
  const [wageCalcStatusFilter, setWageCalcStatusFilter] = useState<
    'ALL' | 'Present' | 'Half-Day' | 'Absent' | 'Overridden'
  >('ALL');
  const [weeklyProjectionDays, setWeeklyProjectionDays] = useState<6 | 7>(7);

  // Table Sorting & Pagination
  const [sortField, setSortField] = useState<'attendanceDate' | 'employeeName' | 'projectName' | 'salaryAmount' | 'balanceSalary'>('attendanceDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [showAddAttendanceModal, setShowAddAttendanceModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentTargetRecord, setPaymentTargetRecord] = useState<LabourAttendanceRecord | null>(null);
  const [showEditAttendanceModal, setShowEditAttendanceModal] = useState(false);
  const [editingAttendanceRecord, setEditingAttendanceRecord] = useState<LabourAttendanceRecord | null>(null);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<LabourAttendanceRecord | null>(null);

  // Supervisor Daily PDF Report Modal State
  const [showSupervisorPdfModal, setShowSupervisorPdfModal] = useState(false);
  const [supPdfDate, setSupPdfDate] = useState(getTodayDateStr());
  const [supPdfProject, setSupPdfProject] = useState('ALL');
  const [supPdfSupervisorName, setSupPdfSupervisorName] = useState('');
  const [supPdfRemarks, setSupPdfRemarks] = useState('');
  const [supPdfIncludeShifts, setSupPdfIncludeShifts] = useState(true);
  const [supPdfIncludeProjects, setSupPdfIncludeProjects] = useState(true);
  const [supPdfIncludeAbsent, setSupPdfIncludeAbsent] = useState(true);
  const [supPdfIncludeSignoff, setSupPdfIncludeSignoff] = useState(true);
  const [supPdfDownloaded, setSupPdfDownloaded] = useState(false);

  // Quick Actions Menu State
  const [showQuickActionsMenu, setShowQuickActionsMenu] = useState(false);
  const [showMoreHeaderMenu, setShowMoreHeaderMenu] = useState(false);
  const [showResetTodayModal, setShowResetTodayModal] = useState(false);
  const [quickActionNotice, setQuickActionNotice] = useState<{
    type: 'success' | 'info' | 'warning';
    message: string;
  } | null>(null);
  const quickActionsRef = useRef<HTMLDivElement>(null);
  const moreHeaderMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showQuickActionsMenu && !showMoreHeaderMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (quickActionsRef.current && !quickActionsRef.current.contains(e.target as Node)) {
        setShowQuickActionsMenu(false);
      }
      if (moreHeaderMenuRef.current && !moreHeaderMenuRef.current.contains(e.target as Node)) {
        setShowMoreHeaderMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowQuickActionsMenu(false);
        setShowMoreHeaderMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showQuickActionsMenu, showMoreHeaderMenu]);

  const showQuickActionToast = (type: 'success' | 'info' | 'warning', message: string) => {
    setQuickActionNotice({ type, message });
    window.setTimeout(() => {
      setQuickActionNotice((cur) => (cur?.message === message ? null : cur));
    }, 4500);
  };

  // Modals for Dynamic Management of Employees & Projects
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeProfile | null>(null);
  const [empFormName, setEmpFormName] = useState('');
  const [empFormCategory, setEmpFormCategory] = useState<WorkerCategory>('Shop Worker');
  const [empFormRole, setEmpFormRole] = useState('');
  const [empFormRate, setEmpFormRate] = useState('500');
  const [empFormProject, setEmpFormProject] = useState('');
  const [empFormPhone, setEmpFormPhone] = useState('');

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<WorkLocationProject | null>(null);
  const [projFormName, setProjFormName] = useState('');
  const [projFormType, setProjFormType] = useState<ProjectType>('Retail Shop');
  const [projFormLocation, setProjFormLocation] = useState('');
  const [projFormSupervisor, setProjFormSupervisor] = useState('');

  // Inline Editing feedback
  const [savedInlineId, setSavedInlineId] = useState<string | null>(null);

  // Form State for Add Attendance
  const [addSelectedEmployeeId, setAddSelectedEmployeeId] = useState(employees[0]?.id || '');
  const [addSelectedProjectId, setAddSelectedProjectId] = useState(projects[0]?.name || '');
  const [addDate, setAddDate] = useState(getTodayDateStr());
  const [addShift, setAddShift] = useState<ShiftType>('Full Day Shift');
  const [addPayType, setAddPayType] = useState<PaymentType>('Full Day Salary');
  const [addSalary, setAddSalary] = useState(employees[0]?.defaultRate?.toString() || '500');
  const [addOvertimeHours, setAddOvertimeHours] = useState('0');
  const [addAdvance, setAddAdvance] = useState('0');
  const [addNotes, setAddNotes] = useState('');

  // Form State for Payment Recording
  const [payAmount, setPayAmount] = useState('');
  const [payKind, setPayKind] = useState<'Salary Settlement' | 'Advance'>('Salary Settlement');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Cash');
  const [payAccountId, setPayAccountId] = useState(accounts[0]?.id || 'cash-drawer');
  const [payNotes, setPayNotes] = useState('');

  // Form State for Edit Attendance
  const [editEmployeeName, setEditEmployeeName] = useState('');
  const [editWorkerCategory, setEditWorkerCategory] = useState<WorkerCategory>('Shop Worker');
  const [editProjectName, setEditProjectName] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editShift, setEditShift] = useState<ShiftType>('Full Day Shift');
  const [editPayType, setEditPayType] = useState<PaymentType>('Full Day Salary');
  const [editSalary, setEditSalary] = useState('');
  const [editOvertimeHours, setEditOvertimeHours] = useState('0');
  const [editAdvance, setEditAdvance] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editPresent, setEditPresent] = useState(true);

  // Date range filter helper
  const dateRangeMatches = (dateStr: string) => {
    const today = getTodayDateStr();
    const yesterday = getPastDateStr(1);

    if (dateFilterPreset === 'today') return dateStr === today;
    if (dateFilterPreset === 'yesterday') return dateStr === yesterday;
    if (dateFilterPreset === 'week') {
      const weekAgo = getPastDateStr(7);
      return dateStr >= weekAgo && dateStr <= today;
    }
    if (dateFilterPreset === 'month') {
      const monthAgo = getPastDateStr(30);
      return dateStr >= monthAgo && dateStr <= today;
    }
    if (dateFilterPreset === 'custom') {
      return dateStr >= customStartDate && dateStr <= customEndDate;
    }
    return true; // 'all'
  };

  // Filtered Records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (!dateRangeMatches(r.attendanceDate)) return false;
      if (selectedCategoryFilter !== 'ALL' && r.workerCategory !== selectedCategoryFilter) return false;
      if (selectedEmployeeFilter !== 'ALL' && r.employeeName !== selectedEmployeeFilter) return false;
      if (selectedProjectFilter !== 'ALL' && r.projectName !== selectedProjectFilter) return false;
      if (selectedShiftFilter !== 'ALL' && r.shiftType !== selectedShiftFilter) return false;
      if (selectedPaymentTypeFilter !== 'ALL' && r.paymentType !== selectedPaymentTypeFilter) return false;
      if (selectedStatusFilter !== 'ALL' && r.paymentStatus !== selectedStatusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = r.employeeName.toLowerCase().includes(q);
        const matchProj = r.projectName.toLowerCase().includes(q);
        const matchNotes = (r.notes || '').toLowerCase().includes(q);
        const matchCat = (r.workerCategory || '').toLowerCase().includes(q);
        if (!matchName && !matchProj && !matchNotes && !matchCat) return false;
      }
      return true;
    });
  }, [
    records,
    dateFilterPreset,
    customStartDate,
    customEndDate,
    selectedCategoryFilter,
    selectedEmployeeFilter,
    selectedProjectFilter,
    selectedShiftFilter,
    selectedPaymentTypeFilter,
    selectedStatusFilter,
    searchQuery,
  ]);

  // Sorted Records
  const sortedRecords = useMemo(() => {
    return [...filteredRecords].sort((a, b) => {
      let comp = 0;
      if (sortField === 'attendanceDate') {
        comp = a.attendanceDate.localeCompare(b.attendanceDate);
      } else if (sortField === 'employeeName') {
        comp = a.employeeName.localeCompare(b.employeeName);
      } else if (sortField === 'projectName') {
        comp = a.projectName.localeCompare(b.projectName);
      } else if (sortField === 'salaryAmount') {
        comp = a.salaryAmount - b.salaryAmount;
      } else if (sortField === 'balanceSalary') {
        comp = a.balanceSalary - b.balanceSalary;
      }
      return sortOrder === 'asc' ? comp : -comp;
    });
  }, [filteredRecords, sortField, sortOrder]);

  // Paginated Records
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRecords.slice(start, start + pageSize);
  }, [sortedRecords, currentPage, pageSize]);

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / pageSize));

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const uniqueEmployees = new Set(filteredRecords.map((r) => r.employeeName));
    const totalEmployees = uniqueEmployees.size || employees.length;

    const presentCount = filteredRecords.filter((r) => r.present).length;
    const absentCount = filteredRecords.filter((r) => !r.present).length;

    const morningShiftCount = filteredRecords.filter((r) => r.present && r.shiftType === 'Morning Shift').length;
    const fullDayShiftCount = filteredRecords.filter((r) => r.present && r.shiftType === 'Full Day Shift').length;

    const totalDailyWages = filteredRecords.reduce((sum, r) => sum + (r.present ? r.salaryAmount : 0), 0);
    const totalSalaryPaid = filteredRecords.reduce((sum, r) => sum + (r.advanceAmount + r.paidAmount), 0);
    const pendingSalaryBalance = filteredRecords.reduce((sum, r) => sum + (r.present ? r.balanceSalary : 0), 0);

    return {
      totalEmployees,
      presentCount,
      absentCount,
      morningShiftCount,
      fullDayShiftCount,
      totalDailyWages,
      totalSalaryPaid,
      pendingSalaryBalance,
    };
  }, [filteredRecords, employees]);

  // Helpers to resolve effective daily rate, hourly overtime rate, and worked hours
  const getEffectiveDailyRate = (
    record: LabourAttendanceRecord,
    emp?: EmployeeProfile
  ): number => {
    const defaultDailyRate = emp?.defaultRate ?? 500;
    if (typeof record.basePay === 'number' && !Number.isNaN(record.basePay)) {
      return record.basePay;
    }
    if (!record.present) return defaultDailyRate;
    const existingOtPay = record.overtimePay || 0;
    const baseTotal = Math.max(0, record.salaryAmount - existingOtPay);
    if (record.shiftType === 'Half Day') {
      return baseTotal > 0 ? baseTotal * 2 : defaultDailyRate;
    }
    return baseTotal > 0 ? baseTotal : defaultDailyRate;
  };

  const getWorkerOvertimeRate = (
    record: LabourAttendanceRecord,
    emp: EmployeeProfile | undefined,
    effectiveDailyRate: number
  ): number => {
    if (
      typeof record.overtimeRate === 'number' &&
      !Number.isNaN(record.overtimeRate) &&
      record.overtimeRate > 0
    ) {
      return record.overtimeRate;
    }
    if (
      emp &&
      typeof emp.overtimeRate === 'number' &&
      !Number.isNaN(emp.overtimeRate) &&
      emp.overtimeRate > 0
    ) {
      return emp.overtimeRate;
    }
    return Math.round(effectiveDailyRate / 8);
  };

  // Helper to resolve worked hours per attendance record (including optional overtime hours)
  const getRecordWorkedHours = (r: LabourAttendanceRecord): number => {
    if (!r.present) return 0;
    const otHrs = Math.max(0, r.overtimeHours || 0);
    if (typeof r.workedHours === 'number' && !Number.isNaN(r.workedHours) && r.workedHours >= 0) {
      return Number((r.workedHours + otHrs).toFixed(1));
    }
    if (r.checkInTime && r.checkOutTime) {
      const [inH, inM] = r.checkInTime.split(':').map(Number);
      const [outH, outM] = r.checkOutTime.split(':').map(Number);
      if (!Number.isNaN(inH) && !Number.isNaN(outH)) {
        const baseFromClock = Math.max(0, (outH * 60 + outM - (inH * 60 + inM)) / 60);
        return Number((baseFromClock + otHrs).toFixed(1));
      }
    }
    let baseHrs = 8;
    switch (r.shiftType) {
      case 'Morning Shift':
      case 'Full Day Shift':
        baseHrs = 8;
        break;
      case 'Half Day':
        baseHrs = 4;
        break;
      case 'Hourly':
        baseHrs = 9;
        break;
      default:
        baseHrs = 8;
    }
    return Number((baseHrs + otHrs).toFixed(1));
  };

  // Daily Shift Summary (automatically calculated per shift for the chosen date)
  const dailyShiftSummary = useMemo(() => {
    const shiftConfigs: Array<{
      shiftType: ShiftType;
      label: string;
      timeWindow: string;
      tone: 'peach' | 'lavender' | 'sky' | 'mint';
    }> = [
      {
        shiftType: 'Morning Shift',
        label: 'Morning Shift',
        timeWindow: '06:00 AM – 02:00 PM',
        tone: 'peach',
      },
      {
        shiftType: 'Full Day Shift',
        label: 'Full Day Shift',
        timeWindow: 'Standard 8-hr Shift',
        tone: 'lavender',
      },
      {
        shiftType: 'Half Day',
        label: 'Half Day Shift',
        timeWindow: '4-hr Half Shift',
        tone: 'sky',
      },
      {
        shiftType: 'Hourly',
        label: 'Hourly Shift',
        timeWindow: 'Custom Check-in / Out',
        tone: 'mint',
      },
    ];

    const dayRecords = records.filter((r) => r.attendanceDate === shiftSummaryDate);
    const presentRecords = dayRecords.filter((r) => r.present);
    const absentRecords = dayRecords.filter((r) => !r.present);

    const totalWorkerHours = Number(
      presentRecords.reduce((sum, r) => sum + getRecordWorkedHours(r), 0).toFixed(1)
    );
    const totalOvertimeHours = Number(
      presentRecords
        .reduce((sum, r) => sum + Math.max(0, r.overtimeHours || 0), 0)
        .toFixed(2)
    );
    const overtimeWorkerCount = presentRecords.filter(
      (r) => Math.max(0, r.overtimeHours || 0) > 0
    ).length;
    const totalOvertimePay = presentRecords.reduce(
      (sum, r) =>
        sum + (Math.max(0, r.overtimeHours || 0) > 0 ? r.overtimePay || 0 : 0),
      0
    );
    const activeProjectSet = new Set(
      presentRecords.map((r) => r.projectName || 'General Facility')
    );
    const totalLaborCost = presentRecords.reduce((sum, r) => sum + r.salaryAmount, 0);
    const totalPaidCost = presentRecords.reduce(
      (sum, r) => sum + r.advanceAmount + r.paidAmount,
      0
    );
    const totalPendingCost = presentRecords.reduce((sum, r) => sum + r.balanceSalary, 0);

    const shifts = shiftConfigs.map((cfg) => {
      const shiftRecords = dayRecords.filter((r) => r.shiftType === cfg.shiftType);
      const shiftPresent = shiftRecords.filter((r) => r.present);
      const shiftAbsent = shiftRecords.filter((r) => !r.present);

      const workerHours = Number(
        shiftPresent.reduce((sum, r) => sum + getRecordWorkedHours(r), 0).toFixed(1)
      );
      const laborCost = shiftPresent.reduce((sum, r) => sum + r.salaryAmount, 0);
      const paidCost = shiftPresent.reduce(
        (sum, r) => sum + r.advanceAmount + r.paidAmount,
        0
      );
      const pendingCost = shiftPresent.reduce((sum, r) => sum + r.balanceSalary, 0);

      const projectMap = new Map<
        string,
        {
          projectName: string;
          workerCount: number;
          hours: number;
          cost: number;
        }
      >();

      shiftPresent.forEach((r) => {
        const pName = r.projectName || 'General Facility';
        const hrs = getRecordWorkedHours(r);
        const existing = projectMap.get(pName);
        if (existing) {
          existing.workerCount += 1;
          existing.hours = Number((existing.hours + hrs).toFixed(1));
          existing.cost += r.salaryAmount;
        } else {
          projectMap.set(pName, {
            projectName: pName,
            workerCount: 1,
            hours: hrs,
            cost: r.salaryAmount,
          });
        }
      });

      const activeProjects = Array.from(projectMap.values()).sort(
        (a, b) => b.cost - a.cost || b.hours - a.hours
      );

      const costSharePct =
        totalLaborCost > 0 ? Math.round((laborCost / totalLaborCost) * 100) : 0;

      return {
        ...cfg,
        presentCount: shiftPresent.length,
        absentCount: shiftAbsent.length,
        workerHours,
        laborCost,
        paidCost,
        pendingCost,
        activeProjects,
        costSharePct,
      };
    });

    return {
      date: shiftSummaryDate,
      totalPresent: presentRecords.length,
      totalAbsent: absentRecords.length,
      totalWorkerHours,
      totalOvertimeHours,
      overtimeWorkerCount,
      totalOvertimePay,
      activeProjectsCount: activeProjectSet.size,
      activeProjectNames: Array.from(activeProjectSet),
      totalLaborCost,
      totalPaidCost,
      totalPendingCost,
      shifts,
    };
  }, [records, shiftSummaryDate]);

  const shiftSummaryDayByOffset = (deltaDays: number) => {
    const [y, m, d] = shiftSummaryDate.split('-').map(Number);
    if (!y || !m || !d) return;
    const base = new Date(y, m - 1, d + deltaDays);
    const yyyy = base.getFullYear();
    const mm = String(base.getMonth() + 1).padStart(2, '0');
    const dd = String(base.getDate()).padStart(2, '0');
    setShiftSummaryDate(`${yyyy}-${mm}-${dd}`);
  };

  const shiftWageCalcDayByOffset = (deltaDays: number) => {
    const [y, m, d] = wageCalcDate.split('-').map(Number);
    if (!y || !m || !d) return;
    const base = new Date(y, m - 1, d + deltaDays);
    const yyyy = base.getFullYear();
    const mm = String(base.getMonth() + 1).padStart(2, '0');
    const dd = String(base.getDate()).padStart(2, '0');
    setWageCalcDate(`${yyyy}-${mm}-${dd}`);
  };

  // Daily Wage Calculator & Per-Worker Rate Overrides Breakdown
  const dailyWageCalculatorData = useMemo(() => {
    const dayRecords = records.filter((r) => r.attendanceDate === wageCalcDate);

    const rows = dayRecords.map((record) => {
      const emp = employees.find(
        (e) => e.name.trim().toLowerCase() === record.employeeName.trim().toLowerCase()
      );
      const defaultDailyRate = emp?.defaultRate ?? 500;
      const statusState: 'Present' | 'Half-Day' | 'Absent' = !record.present
        ? 'Absent'
        : record.shiftType === 'Half Day'
        ? 'Half-Day'
        : 'Present';
      const statusMultiplier =
        statusState === 'Present' ? 1 : statusState === 'Half-Day' ? 0.5 : 0;

      const effectiveDailyRate = getEffectiveDailyRate(record, emp);
      const overtimeHours = record.present ? Math.max(0, record.overtimeHours || 0) : 0;
      const overtimeRate = getWorkerOvertimeRate(record, emp, effectiveDailyRate);
      const overtimePay =
        record.present && overtimeHours > 0
          ? Math.round(overtimeHours * overtimeRate)
          : 0;

      const isOverridden = effectiveDailyRate !== defaultDailyRate;
      const rateDelta = effectiveDailyRate - defaultDailyRate;
      const standardStatusWage = Math.round(defaultDailyRate * statusMultiplier);
      const baseCalculatedWage = record.present
        ? Math.round(effectiveDailyRate * statusMultiplier)
        : 0;
      const calculatedWage = baseCalculatedWage + overtimePay;
      const wageDelta = baseCalculatedWage - standardStatusWage;
      const disbursed = record.advanceAmount + record.paidAmount;
      const netDue = record.present ? Math.max(0, calculatedWage - disbursed) : 0;

      return {
        record,
        emp,
        defaultDailyRate,
        statusState,
        statusMultiplier,
        effectiveDailyRate,
        overtimeHours,
        overtimeRate,
        overtimePay,
        baseCalculatedWage,
        isOverridden,
        rateDelta,
        standardStatusWage,
        calculatedWage,
        wageDelta,
        disbursed,
        netDue,
      };
    });

    const presentCount = rows.filter((x) => x.statusState === 'Present').length;
    const halfDayCount = rows.filter((x) => x.statusState === 'Half-Day').length;
    const absentCount = rows.filter((x) => x.statusState === 'Absent').length;
    const overriddenCount = rows.filter((x) => x.isOverridden).length;
    const totalOvertimeHours = Number(
      rows.reduce((sum, x) => sum + x.overtimeHours, 0).toFixed(2)
    );
    const overtimeWorkerCount = rows.filter((x) => x.overtimeHours > 0).length;
    const totalOvertimePay = rows.reduce((sum, x) => sum + x.overtimePay, 0);
    const standardWageTotal = rows.reduce((sum, x) => sum + x.standardStatusWage, 0);
    const calculatedWageTotal = rows.reduce((sum, x) => sum + x.calculatedWage, 0);
    const netOverrideImpact = rows.reduce((sum, x) => sum + x.wageDelta, 0);
    const totalDisbursed = rows.reduce((sum, x) => sum + x.disbursed, 0);
    const totalNetPayable = rows.reduce((sum, x) => sum + x.netDue, 0);

    const visibleRows = rows.filter((item) => {
      if (wageCalcStatusFilter === 'Present' && item.statusState !== 'Present') return false;
      if (wageCalcStatusFilter === 'Half-Day' && item.statusState !== 'Half-Day') return false;
      if (wageCalcStatusFilter === 'Absent' && item.statusState !== 'Absent') return false;
      if (wageCalcStatusFilter === 'Overridden' && !item.isOverridden) return false;
      if (wageCalcSearch.trim()) {
        const q = wageCalcSearch.toLowerCase();
        const matchName = item.record.employeeName.toLowerCase().includes(q);
        const matchProj = item.record.projectName.toLowerCase().includes(q);
        const matchCat = item.record.workerCategory.toLowerCase().includes(q);
        if (!matchName && !matchProj && !matchCat) return false;
      }
      return true;
    });

    return {
      rows,
      visibleRows,
      presentCount,
      halfDayCount,
      absentCount,
      overriddenCount,
      totalOvertimeHours,
      overtimeWorkerCount,
      totalOvertimePay,
      standardWageTotal,
      calculatedWageTotal,
      netOverrideImpact,
      totalDisbursed,
      totalNetPayable,
    };
  }, [records, employees, wageCalcDate, wageCalcSearch, wageCalcStatusFilter]);

  // Projected Weekly Wage Expenditure based on current attendance & daily rates (including overrides)
  const projectedWeeklyWageStats = useMemo(() => {
    const dailyRunRate = dailyWageCalculatorData.calculatedWageTotal;
    const standardDailyRunRate = dailyWageCalculatorData.standardWageTotal;
    const projectedWeeklyTotal = dailyRunRate * weeklyProjectionDays;
    const standardWeeklyTotal = standardDailyRunRate * weeklyProjectionDays;
    const workingCount =
      dailyWageCalculatorData.presentCount + dailyWageCalculatorData.halfDayCount;

    return {
      dailyRunRate,
      standardDailyRunRate,
      projectedWeeklyTotal,
      standardWeeklyTotal,
      weeklyOverrideDelta: projectedWeeklyTotal - standardWeeklyTotal,
      workingCount,
      totalWorkersLogged: dailyWageCalculatorData.rows.length,
    };
  }, [dailyWageCalculatorData, weeklyProjectionDays]);

  const handleCopyShiftSummary = async () => {
    const lines: string[] = [
      `Daily Shift Summary — ${formatDateDisplay(dailyShiftSummary.date)}`,
      `Present: ${dailyShiftSummary.totalPresent} | Absent: ${dailyShiftSummary.totalAbsent} | Total Hours: ${dailyShiftSummary.totalWorkerHours}h | Combined Overtime: ${dailyShiftSummary.totalOvertimeHours}h | Active Projects: ${dailyShiftSummary.activeProjectsCount} | Total Labor Cost: ${formatRupee(dailyShiftSummary.totalLaborCost)}`,
      '',
    ];

    dailyShiftSummary.shifts.forEach((s) => {
      if (s.presentCount === 0 && s.absentCount === 0) return;
      lines.push(
        `• ${s.label} (${s.timeWindow}): ${s.presentCount} workers, ${s.workerHours}h, ${s.activeProjects.length} active project(s), Cost ${formatRupee(s.laborCost)}`
      );
      s.activeProjects.forEach((p) => {
        lines.push(
          `   - ${p.projectName}: ${p.workerCount}w, ${p.hours}h, ${formatRupee(p.cost)}`
        );
      });
    });

    const summaryText = lines.join('\n');
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedShiftSummary(true);
      setTimeout(() => setCopiedShiftSummary(false), 2000);
    } catch {
      // Clipboard fallback for restricted contexts
      const textarea = document.createElement('textarea');
      textarea.value = summaryText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedShiftSummary(true);
        setTimeout(() => setCopiedShiftSummary(false), 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  // Project Summary (Project P&L)
  const projectSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        projectName: string;
        employees: Set<string>;
        manDays: number;
        totalWages: number;
        totalPaid: number;
        balanceDue: number;
      }
    >();

    filteredRecords.forEach((r) => {
      const p = r.projectName || 'General Facility';
      if (!map.has(p)) {
        map.set(p, {
          projectName: p,
          employees: new Set<string>(),
          manDays: 0,
          totalWages: 0,
          totalPaid: 0,
          balanceDue: 0,
        });
      }
      const item = map.get(p)!;
      item.employees.add(r.employeeName);
      if (r.present) {
        item.manDays += 1;
        item.totalWages += r.salaryAmount;
        item.totalPaid += r.advanceAmount + r.paidAmount;
        item.balanceDue += r.balanceSalary;
      }
    });

    return Array.from(map.values()).map((v) => ({
      ...v,
      employeeCount: v.employees.size,
    }));
  }, [filteredRecords]);

  // Financial calculations
  const computeFinancials = (salary: number, advance: number, paid: number, present: boolean) => {
    if (!present) {
      return {
        salaryAmount: 0,
        advanceAmount: advance,
        paidAmount: paid,
        balanceSalary: 0,
        paymentStatus: 'Paid' as PaymentStatus,
      };
    }
    const balance = Math.max(0, salary - advance - paid);
    let status: PaymentStatus = 'Pending';
    if (balance === 0 && (advance + paid) >= salary) {
      status = 'Paid';
    } else if ((advance + paid) > 0) {
      status = 'Partial';
    }
    return {
      salaryAmount: salary,
      advanceAmount: advance,
      paidAmount: paid,
      balanceSalary: balance,
      paymentStatus: status,
    };
  };

  // Inline salary editing
  const handleInlineSalaryChange = (id: string, newSalaryStr: string) => {
    const parsed = parseFloat(newSalaryStr);
    const newSalary = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const otPay = r.present ? r.overtimePay || 0 : 0;
        const baseOnly = Math.max(0, newSalary - otPay);
        const recomputed = computeFinancials(newSalary, r.advanceAmount, r.paidAmount, r.present);
        return {
          ...r,
          ...(r.present
            ? { basePay: r.shiftType === 'Half Day' ? baseOnly * 2 : baseOnly }
            : {}),
          ...recomputed,
        };
      })
    );
    setSavedInlineId(id);
    setTimeout(() => setSavedInlineId((cur) => (cur === id ? null : cur)), 1500);
  };

  // Inline Overtime Hours editing (adds overtime pay to total daily wage calculation)
  const handleOvertimeHoursChange = (id: string, nextHoursStr: string) => {
    const parsed = parseFloat(nextHoursStr);
    const safeOtHours =
      nextHoursStr.trim() === '' || Number.isNaN(parsed)
        ? 0
        : Math.max(0, Number(parsed.toFixed(2)));
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const emp = employees.find(
          (e) => e.name.trim().toLowerCase() === r.employeeName.trim().toLowerCase()
        );
        const effectiveDailyRate = getEffectiveDailyRate(r, emp);
        const multiplier = !r.present ? 0 : r.shiftType === 'Half Day' ? 0.5 : 1;
        const otRate = getWorkerOvertimeRate(r, emp, effectiveDailyRate);
        const otPay = r.present && safeOtHours > 0 ? Math.round(safeOtHours * otRate) : 0;
        const baseStatusPay = r.present ? Math.round(effectiveDailyRate * multiplier) : 0;
        const nextSalary = baseStatusPay + otPay;
        const recomputed = computeFinancials(nextSalary, r.advanceAmount, r.paidAmount, r.present);
        return {
          ...r,
          basePay: effectiveDailyRate,
          overtimeHours: safeOtHours > 0 ? safeOtHours : undefined,
          overtimePay: otPay > 0 ? otPay : undefined,
          ...recomputed,
        };
      })
    );
    setSavedInlineId(id);
    setTimeout(() => setSavedInlineId((cur) => (cur === id ? null : cur)), 1500);
  };

  // Inline supervisor notes editing (per worker row)
  const handleInlineNotesChange = (id: string, nextNotes: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, notes: nextNotes } : r))
    );
  };

  const handleInlineNotesBlur = (id: string) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const trimmed = (r.notes || '').trim();
        return { ...r, notes: trimmed || undefined };
      })
    );
  };

  // Override specific worker's daily rate and recalculate status-based + overtime wage
  const handleOverrideWorkerDailyRate = (id: string, newRateStr: string) => {
    const parsed = parseFloat(newRateStr);
    const safeRate = Number.isNaN(parsed) ? 0 : Math.max(0, Math.round(parsed));
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const emp = employees.find(
          (e) => e.name.trim().toLowerCase() === r.employeeName.trim().toLowerCase()
        );
        const multiplier = !r.present ? 0 : r.shiftType === 'Half Day' ? 0.5 : 1;
        const otHours = r.present ? Math.max(0, r.overtimeHours || 0) : 0;
        const otRate = getWorkerOvertimeRate(r, emp, safeRate);
        const otPay = r.present && otHours > 0 ? Math.round(otHours * otRate) : 0;
        const nextSalary = Math.round(safeRate * multiplier) + otPay;
        const recomputed = computeFinancials(nextSalary, r.advanceAmount, r.paidAmount, r.present);
        return {
          ...r,
          basePay: safeRate,
          overtimePay: otPay > 0 ? otPay : undefined,
          ...recomputed,
        };
      })
    );
    setSavedInlineId(id);
    setTimeout(() => setSavedInlineId((cur) => (cur === id ? null : cur)), 1500);
  };

  // Reset a specific worker's daily rate override back to their profile defaultRate
  const handleResetWorkerDailyRate = (id: string, defaultRate: number) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const emp = employees.find(
          (e) => e.name.trim().toLowerCase() === r.employeeName.trim().toLowerCase()
        );
        const multiplier = !r.present ? 0 : r.shiftType === 'Half Day' ? 0.5 : 1;
        const otHours = r.present ? Math.max(0, r.overtimeHours || 0) : 0;
        const otRate = getWorkerOvertimeRate(r, emp, defaultRate);
        const otPay = r.present && otHours > 0 ? Math.round(otHours * otRate) : 0;
        const nextSalary = Math.round(defaultRate * multiplier) + otPay;
        const recomputed = computeFinancials(nextSalary, r.advanceAmount, r.paidAmount, r.present);
        return {
          ...r,
          basePay: defaultRate,
          overtimePay: otPay > 0 ? otPay : undefined,
          ...recomputed,
        };
      })
    );
    setSavedInlineId(id);
    setTimeout(() => setSavedInlineId((cur) => (cur === id ? null : cur)), 1500);
  };

  // Save an overridden daily rate as the worker's new permanent default rate
  const handlePromoteRateToDefault = (employeeId: string, employeeName: string, newRate: number) => {
    setEmployees((prev) =>
      prev.map((e) => (e.id === employeeId ? { ...e, defaultRate: newRate } : e))
    );
    showQuickActionToast(
      'success',
      `Updated ${employeeName}'s default daily rate to ${formatRupee(newRate)}.`
    );
  };

  // Reset all daily rate overrides for the selected calculator date
  const handleResetAllDateOverrides = () => {
    let resetCount = 0;
    setRecords((prev) =>
      prev.map((r) => {
        if (r.attendanceDate !== wageCalcDate) return r;
        const emp = employees.find(
          (e) => e.name.trim().toLowerCase() === r.employeeName.trim().toLowerCase()
        );
        const defaultRate = emp?.defaultRate ?? 500;
        if (typeof r.basePay === 'number' && r.basePay === defaultRate) return r;
        resetCount += 1;
        const multiplier = !r.present ? 0 : r.shiftType === 'Half Day' ? 0.5 : 1;
        const otHours = r.present ? Math.max(0, r.overtimeHours || 0) : 0;
        const otRate = getWorkerOvertimeRate(r, emp, defaultRate);
        const otPay = r.present && otHours > 0 ? Math.round(otHours * otRate) : 0;
        const nextSalary = Math.round(defaultRate * multiplier) + otPay;
        const recomputed = computeFinancials(nextSalary, r.advanceAmount, r.paidAmount, r.present);
        return {
          ...r,
          basePay: defaultRate,
          overtimePay: otPay > 0 ? otPay : undefined,
          ...recomputed,
        };
      })
    );
    if (resetCount > 0) {
      showQuickActionToast(
        'info',
        `Restored default daily rates for ${resetCount} worker(s) on ${formatDateDisplay(wageCalcDate, true)}.`
      );
    }
  };

  // Load missing active crew into the selected calculator date so wages can be computed/overridden
  const handleLoadCrewForWageCalcDate = () => {
    const existingNames = new Set(
      records
        .filter((r) => r.attendanceDate === wageCalcDate)
        .map((r) => r.employeeName.trim().toLowerCase())
    );
    const missing = employees.filter(
      (e) => e.status === 'Active' && !existingNames.has(e.name.trim().toLowerCase())
    );
    if (missing.length === 0) {
      showQuickActionToast('info', 'All active crew members are already listed for this date.');
      return;
    }
    const nowTs = Date.now();
    const created: LabourAttendanceRecord[] = missing.map((emp, idx) => {
      const rate = emp.defaultRate ?? 0;
      const financials = computeFinancials(rate, 0, 0, true);
      return {
        id: `lab-wc-${nowTs}-${idx}`,
        employeeName: emp.name,
        workerCategory: emp.category,
        projectName: emp.defaultProject || projects[0]?.name || 'General Facility',
        attendanceDate: wageCalcDate,
        present: true,
        shiftType: 'Full Day Shift',
        paymentType: 'Daily Wages',
        basePay: rate,
        salaryAmount: financials.salaryAmount,
        advanceAmount: 0,
        paidAmount: 0,
        balanceSalary: financials.balanceSalary,
        paymentStatus: financials.paymentStatus,
        paymentMethod: 'Cash',
        paymentHistory: [],
        notes: 'Added via Daily Wage Calculator',
      };
    });
    setRecords((prev) => [...created, ...prev]);
    showQuickActionToast(
      'success',
      `Loaded ${created.length} active worker(s) for ${formatDateDisplay(wageCalcDate, true)}.`
    );
  };

  // Single-click 3-state cycle: Present -> Half-Day -> Absent -> Present
  const handleTogglePresent = (id: string) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const emp = employees.find(
          (e) => e.name.trim().toLowerCase() === r.employeeName.trim().toLowerCase()
        );
        const fullRate = getEffectiveDailyRate(r, emp);
        const otHours = Math.max(0, r.overtimeHours || 0);
        const otRate = getWorkerOvertimeRate(r, emp, fullRate);

        // Current state 1: Present (Full/Morning/Hourly) -> Half-Day
        if (r.present && r.shiftType !== 'Half Day') {
          const otPay = otHours > 0 ? Math.round(otHours * otRate) : 0;
          const halfSalary = Math.round(fullRate / 2) + otPay;
          const recomputed = computeFinancials(halfSalary, r.advanceAmount, r.paidAmount, true);
          return {
            ...r,
            present: true,
            shiftType: 'Half Day',
            workedHours: undefined,
            basePay: fullRate,
            overtimePay: otPay > 0 ? otPay : undefined,
            ...recomputed,
          };
        }

        // Current state 2: Half-Day -> Absent
        if (r.present && r.shiftType === 'Half Day') {
          const recomputed = computeFinancials(0, r.advanceAmount, r.paidAmount, false);
          return {
            ...r,
            present: false,
            shiftType: 'Full Day Shift',
            workedHours: undefined,
            basePay: fullRate,
            overtimePay: undefined,
            ...recomputed,
          };
        }

        // Current state 3: Absent -> Present
        const otPay = otHours > 0 ? Math.round(otHours * otRate) : 0;
        const restoredSalary = fullRate + otPay;
        const nextShift: ShiftType =
          r.shiftType === 'Half Day' ? 'Full Day Shift' : r.shiftType || 'Full Day Shift';
        const recomputed = computeFinancials(restoredSalary, r.advanceAmount, r.paidAmount, true);
        return {
          ...r,
          present: true,
          shiftType: nextShift,
          workedHours: undefined,
          basePay: fullRate,
          overtimePay: otPay > 0 ? otPay : undefined,
          ...recomputed,
        };
      })
    );
  };

  // Toggle shift inline
  const handleToggleShift = (id: string) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const nextShift: ShiftType = r.shiftType === 'Morning Shift' ? 'Full Day Shift' : 'Morning Shift';
        return {
          ...r,
          shiftType: nextShift,
        };
      })
    );
  };

  // Toggle payment type inline
  const handleTogglePaymentType = (id: string) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const nextPayType: PaymentType = r.paymentType === 'Daily Wages' ? 'Full Day Salary' : 'Daily Wages';
        return {
          ...r,
          paymentType: nextPayType,
        };
      })
    );
  };

  // Record Payment
  const openPaymentModal = (record: LabourAttendanceRecord) => {
    setPaymentTargetRecord(record);
    setPayAmount(record.balanceSalary > 0 ? record.balanceSalary.toString() : '500');
    setPayKind('Salary Settlement');
    setPayMethod(record.paymentMethod || 'Cash');
    setPayNotes(`Wage settlement for ${record.employeeName} (${record.projectName})`);
    setShowPaymentModal(true);
  };

  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTargetRecord) return;
    const amountNum = parseFloat(payAmount) || 0;
    if (amountNum <= 0) return;

    const newLog: PaymentLog = {
      id: `pay-${Date.now()}`,
      date: getTodayDateStr(),
      amount: amountNum,
      paymentMethod: payMethod,
      paymentType: payKind,
      notes: payNotes.trim() || undefined,
      recordedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== paymentTargetRecord.id) return r;
        const newAdvance = payKind === 'Advance' ? r.advanceAmount + amountNum : r.advanceAmount;
        const newPaid = payKind === 'Salary Settlement' ? r.paidAmount + amountNum : r.paidAmount;
        const recomputed = computeFinancials(r.salaryAmount, newAdvance, newPaid, r.present);
        return {
          ...r,
          ...recomputed,
          paymentMethod: payMethod,
          paymentHistory: [newLog, ...(r.paymentHistory || [])],
        };
      })
    );

    // Sync to FinanceContext transaction ledger
    try {
      const selectedAcc = accounts.find((a) => a.id === payAccountId) || accounts[0];
      addTransaction({
        date: getTodayDateStr(),
        type: 'expense',
        amount: amountNum,
        accountId: selectedAcc?.id || 'cash-drawer',
        category: 'Payroll & Labour',
        subcategory: payKind === 'Advance' ? 'Labour Advance' : 'Daily Wages',
        description: `${payKind}: ${paymentTargetRecord.employeeName} (${paymentTargetRecord.workerCategory}) - ${paymentTargetRecord.projectName}`,
        paidTo: paymentTargetRecord.employeeName,
        paymentMethod: payMethod === 'GPay' ? 'gpay' : payMethod === 'Bank Transfer' ? 'debit_card' : payMethod === 'Cheque' ? 'cheque' : 'cash',
        expenseNature: 'business',
      });
    } catch {
      // ignore
    }

    setShowPaymentModal(false);
    setPaymentTargetRecord(null);
  };

  // Add Attendance Entry
  const handleAddAttendanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((e) => e.id === addSelectedEmployeeId);
    if (!emp) return;

    const baseRateNum = parseFloat(addSalary) || emp.defaultRate || 450;
    const otHoursNum = Math.max(0, parseFloat(addOvertimeHours) || 0);
    const otRate =
      typeof emp.overtimeRate === 'number' && emp.overtimeRate > 0
        ? emp.overtimeRate
        : Math.round(baseRateNum / 8);
    const otPay = otHoursNum > 0 ? Math.round(otHoursNum * otRate) : 0;
    const totalSalaryNum = baseRateNum + otPay;
    const advanceNum = parseFloat(addAdvance) || 0;
    const financials = computeFinancials(totalSalaryNum, advanceNum, 0, true);

    const initialHistory: PaymentLog[] = advanceNum > 0
      ? [
          {
            id: `pay-${Date.now()}`,
            date: addDate,
            amount: advanceNum,
            paymentMethod: 'Cash',
            paymentType: 'Advance',
            notes: 'Initial check-in advance',
            recordedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]
      : [];

    const newRec: LabourAttendanceRecord = {
      id: `lab-${Date.now()}`,
      employeeName: emp.name,
      workerCategory: emp.category,
      projectName: addSelectedProjectId || emp.defaultProject,
      attendanceDate: addDate,
      present: true,
      shiftType: addShift,
      paymentType: addPayType,
      basePay: addShift === 'Half Day' ? baseRateNum * 2 : baseRateNum,
      overtimeHours: otHoursNum > 0 ? otHoursNum : undefined,
      overtimePay: otPay > 0 ? otPay : undefined,
      salaryAmount: financials.salaryAmount,
      advanceAmount: financials.advanceAmount,
      paidAmount: 0,
      balanceSalary: financials.balanceSalary,
      paymentStatus: financials.paymentStatus,
      paymentMethod: 'Cash',
      paymentHistory: initialHistory,
      notes: addNotes.trim() || undefined,
    };

    setRecords((prev) => [newRec, ...prev]);
    setShowAddAttendanceModal(false);
    setAddNotes('');
    setAddOvertimeHours('0');
    setAddAdvance('0');
  };

  // Edit Attendance Entry
  const openEditAttendanceModal = (rec: LabourAttendanceRecord) => {
    setEditingAttendanceRecord(rec);
    setEditEmployeeName(rec.employeeName);
    setEditWorkerCategory(rec.workerCategory || 'Field & Landscape');
    setEditProjectName(rec.projectName);
    setEditDate(rec.attendanceDate);
    setEditShift(rec.shiftType);
    setEditPayType(rec.paymentType);
    const existingOtPay = rec.present ? rec.overtimePay || 0 : 0;
    const basePart = Math.max(0, rec.salaryAmount - existingOtPay);
    setEditSalary(basePart.toString());
    setEditOvertimeHours((rec.overtimeHours || 0).toString());
    setEditAdvance(rec.advanceAmount.toString());
    setEditNotes(rec.notes || '');
    setEditPresent(rec.present);
    setShowEditAttendanceModal(true);
  };

  const handleEditAttendanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAttendanceRecord) return;
    const baseSalaryNum = parseFloat(editSalary) || 0;
    const otHoursNum = Math.max(0, parseFloat(editOvertimeHours) || 0);
    const matchedEmp = employees.find(
      (emp) => emp.name.trim().toLowerCase() === editEmployeeName.trim().toLowerCase()
    );
    const fullRateRef = editShift === 'Half Day' ? baseSalaryNum * 2 : baseSalaryNum;
    const otRate = getWorkerOvertimeRate(editingAttendanceRecord, matchedEmp, fullRateRef);
    const otPay = editPresent && otHoursNum > 0 ? Math.round(otHoursNum * otRate) : 0;
    const totalSalaryNum = editPresent ? baseSalaryNum + otPay : 0;
    const advanceNum = parseFloat(editAdvance) || 0;
    const financials = computeFinancials(totalSalaryNum, advanceNum, editingAttendanceRecord.paidAmount, editPresent);

    setRecords((prev) =>
      prev.map((r) =>
        r.id === editingAttendanceRecord.id
          ? {
              ...r,
              employeeName: editEmployeeName.trim() || r.employeeName,
              workerCategory: editWorkerCategory,
              projectName: editProjectName.trim() || r.projectName,
              attendanceDate: editDate || r.attendanceDate,
              shiftType: editShift,
              paymentType: editPayType,
              present: editPresent,
              basePay: editPresent ? fullRateRef : r.basePay,
              overtimeHours: otHoursNum > 0 ? otHoursNum : undefined,
              overtimePay: otPay > 0 ? otPay : undefined,
              ...financials,
              notes: editNotes.trim() || undefined,
            }
          : r
      )
    );
    setShowEditAttendanceModal(false);
    setEditingAttendanceRecord(null);
  };

  // Delete Attendance Entry
  const promptDeleteAttendance = (rec: LabourAttendanceRecord) => {
    setRecordToDelete(rec);
    setShowDeleteConfirmModal(true);
  };

  const confirmDeleteAttendance = () => {
    if (!recordToDelete) return;
    setRecords((prev) => prev.filter((r) => r.id !== recordToDelete.id));
    setShowDeleteConfirmModal(false);
    setRecordToDelete(null);
  };

  // --- EMPLOYEE CRUD (Add / Edit / Delete) ---
  const openAddEmployeeModal = (categoryPrefill?: WorkerCategory) => {
    setEditingEmployee(null);
    setEmpFormName('');
    setEmpFormCategory(categoryPrefill || 'Shop Worker');
    setEmpFormRole(
      categoryPrefill === 'Shop Worker'
        ? 'Store Cashier & Customer Sales'
        : categoryPrefill === 'Warehouse Worker'
        ? 'Depot Loader & Dispatch Packing'
        : 'Field Specialist'
    );
    setEmpFormRate('550');
    setEmpFormProject(projects[0]?.name || 'Retail Plant Shop - MG Road');
    setEmpFormPhone('');
    setShowEmployeeModal(true);
  };

  const openEditEmployeeModal = (emp: EmployeeProfile) => {
    setEditingEmployee(emp);
    setEmpFormName(emp.name);
    setEmpFormCategory(emp.category);
    setEmpFormRole(emp.roleTitle);
    setEmpFormRate(emp.defaultRate.toString());
    setEmpFormProject(emp.defaultProject);
    setEmpFormPhone(emp.phone || '');
    setShowEmployeeModal(true);
  };

  const handleSaveEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empFormName.trim()) return;

    if (editingEmployee) {
      setEmployees((prev) =>
        prev.map((emp) =>
          emp.id === editingEmployee.id
            ? {
                ...emp,
                name: empFormName.trim(),
                category: empFormCategory,
                roleTitle: empFormRole.trim(),
                defaultRate: parseFloat(empFormRate) || 500,
                defaultProject: empFormProject,
                phone: empFormPhone.trim() || undefined,
              }
            : emp
        )
      );
    } else {
      const newEmp: EmployeeProfile = {
        id: `emp-${Date.now()}`,
        name: empFormName.trim(),
        category: empFormCategory,
        roleTitle: empFormRole.trim() || `${empFormCategory} Staff`,
        defaultRate: parseFloat(empFormRate) || 500,
        defaultProject: empFormProject || projects[0]?.name || 'Retail Plant Shop - MG Road',
        phone: empFormPhone.trim() || undefined,
        status: 'Active',
      };
      setEmployees((prev) => [newEmp, ...prev]);
    }
    setShowEmployeeModal(false);
  };

  const handleDeleteEmployee = (id: string, name: string) => {
    if (confirm(`Remove "${name}" from employees directory? Existing attendance history will be preserved.`)) {
      setEmployees((prev) => prev.filter((e) => e.id !== id));
    }
  };

  // --- PROJECT CRUD (Add / Edit / Delete) ---
  const openAddProjectModal = (typePrefill?: ProjectType) => {
    setEditingProject(null);
    setProjFormName('');
    setProjFormType(typePrefill || 'Retail Shop');
    setProjFormLocation('');
    setProjFormSupervisor(employees[0]?.name || '');
    setShowProjectModal(true);
  };

  const openEditProjectModal = (p: WorkLocationProject) => {
    setEditingProject(p);
    setProjFormName(p.name);
    setProjFormType(p.type);
    setProjFormLocation(p.location);
    setProjFormSupervisor(p.supervisor || '');
    setShowProjectModal(true);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projFormName.trim()) return;

    if (editingProject) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === editingProject.id
            ? {
                ...p,
                name: projFormName.trim(),
                type: projFormType,
                location: projFormLocation.trim(),
                supervisor: projFormSupervisor.trim() || undefined,
              }
            : p
        )
      );
    } else {
      const newProj: WorkLocationProject = {
        id: `proj-${Date.now()}`,
        name: projFormName.trim(),
        type: projFormType,
        location: projFormLocation.trim() || 'Site Area',
        supervisor: projFormSupervisor.trim() || undefined,
        active: true,
      };
      setProjects((prev) => [newProj, ...prev]);
    }
    setShowProjectModal(false);
  };

  const handleDeleteProject = (id: string, name: string) => {
    if (confirm(`Remove project/workplace "${name}"? Existing attendance history will be preserved.`)) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
    }
  };

  // Export handlers
  const handleExportExcel = () => {
    const exportData: LabourExportRecord[] = filteredRecords.map((r) => ({
      employeeName: `${r.employeeName} (${r.workerCategory || 'Field'})`,
      projectName: r.projectName,
      attendanceDate: r.attendanceDate,
      shiftType: r.shiftType,
      paymentType: r.paymentType,
      salaryAmount: r.salaryAmount,
      advanceAmount: r.advanceAmount,
      paidAmount: r.paidAmount,
      balanceSalary: r.balanceSalary,
      paymentStatus: r.paymentStatus,
      paymentMethod: r.paymentMethod,
    }));

    const label =
      dateFilterPreset === 'today'
        ? 'Today'
        : dateFilterPreset === 'yesterday'
        ? 'Yesterday'
        : dateFilterPreset === 'week'
        ? 'Past 7 Days'
        : dateFilterPreset === 'month'
        ? 'Past 30 Days'
        : dateFilterPreset === 'custom'
        ? `${customStartDate} to ${customEndDate}`
        : 'All History';

    exportLabourToExcel(exportData, label, summaryMetrics);
  };

  const handleExportPdf = () => {
    const exportData: LabourExportRecord[] = filteredRecords.map((r) => ({
      employeeName: `${r.employeeName} [${r.workerCategory || 'Field'}]`,
      workerCategory: r.workerCategory,
      projectName: r.projectName,
      attendanceDate: r.attendanceDate,
      present: r.present,
      shiftType: r.shiftType,
      checkInTime: r.checkInTime,
      checkOutTime: r.checkOutTime,
      workedHours: r.workedHours,
      paymentType: r.paymentType,
      salaryAmount: r.salaryAmount,
      advanceAmount: r.advanceAmount,
      paidAmount: r.paidAmount,
      balanceSalary: r.balanceSalary,
      paymentStatus: r.paymentStatus,
      paymentMethod: r.paymentMethod,
      notes: r.notes,
    }));

    const label =
      dateFilterPreset === 'today'
        ? 'Today'
        : dateFilterPreset === 'yesterday'
        ? 'Yesterday'
        : dateFilterPreset === 'week'
        ? 'Past 7 Days'
        : dateFilterPreset === 'month'
        ? 'Past 30 Days'
        : dateFilterPreset === 'custom'
        ? `${customStartDate} to ${customEndDate}`
        : 'All History';

    exportLabourToPdf(exportData, label, summaryMetrics);
  };

  const handleDownloadDailyCsvReport = () => {
    if (dailyWageCalculatorData.rows.length === 0) {
      showQuickActionToast(
        'warning',
        `No attendance records found for ${formatDateDisplay(wageCalcDate, true)} to download.`
      );
      return;
    }

    const csvRows: DailyAttendanceCsvRow[] = dailyWageCalculatorData.rows.map((item) => ({
      attendanceDate: item.record.attendanceDate,
      employeeName: item.record.employeeName,
      workerCategory: item.record.workerCategory || 'Field & Landscape',
      projectName: item.record.projectName,
      attendanceStatus: item.statusState,
      shiftType: item.record.shiftType,
      payFactorPct: Math.round(item.statusMultiplier * 100),
      defaultDailyRate: item.defaultDailyRate,
      appliedDailyRate: item.effectiveDailyRate,
      isOverridden: item.isOverridden,
      overtimeHours: item.overtimeHours,
      overtimePay: item.overtimePay,
      calculatedWage: item.calculatedWage,
      advanceAmount: item.record.advanceAmount,
      paidAmount: item.record.paidAmount,
      totalDisbursed: item.disbursed,
      netDue: item.netDue,
      paymentStatus: item.record.paymentStatus,
      paymentMethod: item.record.paymentMethod || 'Cash',
      notes: item.record.notes,
    }));

    exportDailyAttendanceCsv(wageCalcDate, csvRows);
    showQuickActionToast(
      'success',
      `Downloaded CSV report for ${formatDateDisplay(wageCalcDate, true)} (${csvRows.length} workers).`
    );
  };

  // Supervisor Daily PDF Report Preview & Export
  const openSupervisorPdfModal = (preferredDate?: string) => {
    const targetDate = preferredDate || shiftSummaryDate || getTodayDateStr();
    const initialProj = selectedProjectFilter !== 'ALL' ? selectedProjectFilter : 'ALL';
    const matchedProj = projects.find((p) => p.name === initialProj);
    const defaultSup =
      matchedProj?.supervisor ||
      employees.find((e) => e.category === 'Supervisor / Staff')?.name ||
      'Site Supervisor';

    setSupPdfDate(targetDate);
    setSupPdfProject(initialProj);
    setSupPdfSupervisorName(defaultSup);
    setSupPdfIncludeProjects(initialProj === 'ALL');
    setShowSupervisorPdfModal(true);
  };

  const supervisorPdfRecords = useMemo(() => {
    return records.filter((r) => {
      if (r.attendanceDate !== supPdfDate) return false;
      if (supPdfProject !== 'ALL' && r.projectName !== supPdfProject) return false;
      return true;
    });
  }, [records, supPdfDate, supPdfProject]);

  const supervisorPdfStats = useMemo(() => {
    const present = supervisorPdfRecords.filter((r) => r.present);
    const absent = supervisorPdfRecords.filter((r) => !r.present);
    const totalHours = Number(
      present.reduce((sum, r) => sum + getRecordWorkedHours(r), 0).toFixed(1)
    );
    const totalWages = present.reduce((sum, r) => sum + r.salaryAmount, 0);
    const totalDisbursed = supervisorPdfRecords.reduce(
      (sum, r) => sum + r.advanceAmount + r.paidAmount,
      0
    );
    const totalBalance = present.reduce((sum, r) => sum + r.balanceSalary, 0);
    return {
      totalCount: supervisorPdfRecords.length,
      presentCount: present.length,
      absentCount: absent.length,
      totalHours,
      totalWages,
      totalDisbursed,
      totalBalance,
    };
  }, [supervisorPdfRecords]);

  const handleGenerateSupervisorPdf = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedProj =
      supPdfProject !== 'ALL' ? projects.find((p) => p.name === supPdfProject) : undefined;

    const exportData: LabourExportRecord[] = supervisorPdfRecords.map((r) => ({
      employeeName: r.employeeName,
      workerCategory: r.workerCategory,
      projectName: r.projectName,
      attendanceDate: r.attendanceDate,
      present: r.present,
      shiftType: r.shiftType,
      checkInTime: r.checkInTime,
      checkOutTime: r.checkOutTime,
      workedHours: getRecordWorkedHours(r),
      paymentType: r.paymentType,
      salaryAmount: r.salaryAmount,
      advanceAmount: r.advanceAmount,
      paidAmount: r.paidAmount,
      balanceSalary: r.balanceSalary,
      paymentStatus: r.paymentStatus,
      paymentMethod: r.paymentMethod,
      notes: r.notes,
    }));

    exportSupervisorDailyPdfReport({
      reportDate: supPdfDate,
      projectFilter: supPdfProject,
      projectLocation: matchedProj?.location,
      supervisorName: supPdfSupervisorName,
      remarks: supPdfRemarks,
      includeShiftBreakdown: supPdfIncludeShifts,
      includeProjectBreakdown: supPdfIncludeProjects,
      includeAbsentWorkers: supPdfIncludeAbsent,
      includeSignatureBlock: supPdfIncludeSignoff,
      records: exportData,
    });

    setSupPdfDownloaded(true);
    setTimeout(() => setSupPdfDownloaded(false), 2500);
    setShowSupervisorPdfModal(false);
  };

  // --- QUICK ACTIONS HANDLERS ---
  const todayStr = getTodayDateStr();
  const yesterdayStr = getPastDateStr(1);

  const todayRecordStats = useMemo(() => {
    const todayRecs = records.filter((r) => r.attendanceDate === todayStr);
    const yesterdayRecs = records.filter((r) => r.attendanceDate === yesterdayStr);
    const todayNames = new Set(todayRecs.map((r) => r.employeeName.trim().toLowerCase()));
    const missingActiveEmployees = employees.filter(
      (e) => e.status === 'Active' && !todayNames.has(e.name.trim().toLowerCase())
    );
    const todayPresentCount = todayRecs.filter((r) => r.present).length;
    const todayPaidCount = todayRecs.filter((r) => r.advanceAmount + r.paidAmount > 0).length;
    return {
      todayCount: todayRecs.length,
      todayPresentCount,
      todayAbsentCount: todayRecs.length - todayPresentCount,
      todayPaidCount,
      yesterdayCount: yesterdayRecs.length,
      missingActiveCount: missingActiveEmployees.length,
    };
  }, [records, employees, todayStr, yesterdayStr]);

  const handleQuickMarkAllPresent = () => {
    const today = getTodayDateStr();
    const activeEmployees = employees.filter((e) => e.status === 'Active');
    const existingNames = new Set<string>();
    let updatedCount = 0;

    const updatedRecords = records.map((r) => {
      if (r.attendanceDate !== today) return r;
      existingNames.add(r.employeeName.trim().toLowerCase());
      if (r.present) return r;
      updatedCount += 1;
      const emp = employees.find(
        (e) => e.name.trim().toLowerCase() === r.employeeName.trim().toLowerCase()
      );
      const restoredSalary =
        r.salaryAmount > 0 ? r.salaryAmount : r.basePay ?? emp?.defaultRate ?? 500;
      const financials = computeFinancials(restoredSalary, r.advanceAmount, r.paidAmount, true);
      return {
        ...r,
        present: true,
        ...financials,
      };
    });

    const missingEmployees = activeEmployees.filter(
      (e) => !existingNames.has(e.name.trim().toLowerCase())
    );

    const nowTs = Date.now();
    const createdRecords: LabourAttendanceRecord[] = missingEmployees.map((emp, idx) => {
      const rate = emp.defaultRate ?? 0;
      const financials = computeFinancials(rate, 0, 0, true);
      return {
        id: `lab-qa-${nowTs}-${idx}`,
        employeeName: emp.name,
        workerCategory: emp.category,
        projectName: emp.defaultProject || projects[0]?.name || 'General Facility',
        attendanceDate: today,
        present: true,
        shiftType: 'Full Day Shift',
        paymentType: 'Daily Wages',
        basePay: rate,
        salaryAmount: financials.salaryAmount,
        advanceAmount: 0,
        paidAmount: 0,
        balanceSalary: financials.balanceSalary,
        paymentStatus: financials.paymentStatus,
        paymentMethod: 'Cash',
        paymentHistory: [],
        notes: 'Marked present via Quick Actions',
      };
    });

    setShowQuickActionsMenu(false);
    setLocalActiveTab('attendance');
    setDateFilterPreset('today');
    setShiftSummaryDate(today);
    setWageCalcDate(today);
    setCurrentPage(1);

    if (updatedCount === 0 && createdRecords.length === 0) {
      showQuickActionToast('info', 'All active workers are already marked present for today.');
      return;
    }

    setRecords([...createdRecords, ...updatedRecords]);
    showQuickActionToast(
      'success',
      `Marked ${updatedCount + createdRecords.length} worker(s) present for today (${createdRecords.length} added, ${updatedCount} updated).`
    );
  };

  const handleQuickMarkAllAbsent = () => {
    const today = getTodayDateStr();
    const todayRecs = records.filter((r) => r.attendanceDate === today);
    setShowQuickActionsMenu(false);

    if (todayRecs.length === 0) {
      showQuickActionToast('warning', 'No attendance records found for today yet.');
      return;
    }

    let updatedCount = 0;
    const nextRecords = records.map((r) => {
      if (r.attendanceDate !== today || !r.present) return r;
      updatedCount += 1;
      const financials = computeFinancials(0, r.advanceAmount, r.paidAmount, false);
      return {
        ...r,
        present: false,
        ...financials,
      };
    });

    setLocalActiveTab('attendance');
    setDateFilterPreset('today');
    setShiftSummaryDate(today);
    setWageCalcDate(today);
    setCurrentPage(1);

    if (updatedCount === 0) {
      showQuickActionToast('info', "All of today's attendance entries are already marked absent.");
      return;
    }

    setRecords(nextRecords);
    showQuickActionToast('success', `Marked ${updatedCount} worker(s) absent for today.`);
  };

  const handleQuickBulkCopyFromYesterday = () => {
    const today = getTodayDateStr();
    const yesterday = getPastDateStr(1);
    const yesterdayRecs = records.filter((r) => r.attendanceDate === yesterday);
    setShowQuickActionsMenu(false);

    if (yesterdayRecs.length === 0) {
      showQuickActionToast(
        'warning',
        `No attendance records found for yesterday (${formatDateDisplay(yesterday, true)}) to copy.`
      );
      return;
    }

    const existingTodayNames = new Set(
      records
        .filter((r) => r.attendanceDate === today)
        .map((r) => r.employeeName.trim().toLowerCase())
    );

    const toCopy = yesterdayRecs.filter(
      (r) => !existingTodayNames.has(r.employeeName.trim().toLowerCase())
    );

    setLocalActiveTab('attendance');
    setDateFilterPreset('today');
    setShiftSummaryDate(today);
    setWageCalcDate(today);
    setCurrentPage(1);

    if (toCopy.length === 0) {
      showQuickActionToast(
        'info',
        `All ${yesterdayRecs.length} worker(s) from yesterday already exist in today's muster.`
      );
      return;
    }

    const nowTs = Date.now();
    const copiedRecords: LabourAttendanceRecord[] = toCopy.map((src, idx) => {
      const emp = employees.find(
        (e) => e.name.trim().toLowerCase() === src.employeeName.trim().toLowerCase()
      );
      const baseSalary = src.present
        ? src.salaryAmount > 0
          ? src.salaryAmount
          : emp?.defaultRate ?? 500
        : 0;
      const financials = computeFinancials(baseSalary, 0, 0, src.present);
      return {
        id: `lab-copy-${nowTs}-${idx}`,
        employeeName: src.employeeName,
        workerCategory: src.workerCategory,
        projectName: src.projectName,
        attendanceDate: today,
        present: src.present,
        shiftType: src.shiftType,
        checkInTime: src.checkInTime,
        checkOutTime: src.checkOutTime,
        workedHours: src.workedHours,
        paymentType: src.paymentType,
        basePay: src.basePay ?? baseSalary,
        salaryAmount: financials.salaryAmount,
        advanceAmount: 0,
        paidAmount: 0,
        balanceSalary: financials.balanceSalary,
        paymentStatus: financials.paymentStatus,
        paymentMethod: src.paymentMethod || 'Cash',
        paymentHistory: [],
        notes: src.notes ? `${src.notes} (Copied from yesterday)` : 'Copied from yesterday',
      };
    });

    setRecords((prev) => [...copiedRecords, ...prev]);
    showQuickActionToast(
      'success',
      `Bulk copied ${copiedRecords.length} attendance record(s) from yesterday to today.`
    );
  };

  const handleQuickFillRemainingCrew = () => {
    const today = getTodayDateStr();
    const existingTodayNames = new Set(
      records
        .filter((r) => r.attendanceDate === today)
        .map((r) => r.employeeName.trim().toLowerCase())
    );
    const missingEmployees = employees.filter(
      (e) => e.status === 'Active' && !existingTodayNames.has(e.name.trim().toLowerCase())
    );

    setShowQuickActionsMenu(false);
    setLocalActiveTab('attendance');
    setDateFilterPreset('today');
    setShiftSummaryDate(today);
    setWageCalcDate(today);
    setCurrentPage(1);

    if (missingEmployees.length === 0) {
      showQuickActionToast('info', "All active workers are already included in today's muster.");
      return;
    }

    const nowTs = Date.now();
    const createdRecords: LabourAttendanceRecord[] = missingEmployees.map((emp, idx) => {
      const rate = emp.defaultRate ?? 0;
      const financials = computeFinancials(rate, 0, 0, true);
      return {
        id: `lab-crew-${nowTs}-${idx}`,
        employeeName: emp.name,
        workerCategory: emp.category,
        projectName: emp.defaultProject || projects[0]?.name || 'General Facility',
        attendanceDate: today,
        present: true,
        shiftType: 'Full Day Shift',
        paymentType: 'Daily Wages',
        basePay: rate,
        salaryAmount: financials.salaryAmount,
        advanceAmount: 0,
        paidAmount: 0,
        balanceSalary: financials.balanceSalary,
        paymentStatus: financials.paymentStatus,
        paymentMethod: 'Cash',
        paymentHistory: [],
        notes: 'Added from Active Staff Roster',
      };
    });

    setRecords((prev) => [...createdRecords, ...prev]);
    showQuickActionToast(
      'success',
      `Added ${createdRecords.length} remaining active worker(s) to today's attendance.`
    );
  };

  const handleConfirmResetToday = () => {
    const today = getTodayDateStr();
    const removedCount = records.filter((r) => r.attendanceDate === today).length;
    setRecords((prev) => prev.filter((r) => r.attendanceDate !== today));
    setShowResetTodayModal(false);
    setLocalActiveTab('attendance');
    setDateFilterPreset('today');
    setShiftSummaryDate(today);
    setWageCalcDate(today);
    setCurrentPage(1);
    showQuickActionToast(
      'success',
      `Reset today's muster — cleared ${removedCount} attendance record(s) for ${formatDateDisplay(today, true)}.`
    );
  };

  // Sorting
  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // Helper for category badge styling
  const getCategoryBadge = (cat?: WorkerCategory) => {
    switch (cat) {
      case 'Shop Worker':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'Warehouse Worker':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'Polyhouse & Nursery':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'Supervisor / Staff':
        return 'bg-purple-100 text-purple-900 border-purple-300';
      default:
        return 'bg-stone-100 text-stone-800 border-stone-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Simplified Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-5 py-4 rounded-[26px] border border-[#ebe4d8] shadow-2xs">
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#1e1e24] tracking-tight">
              Labour &amp; Staff Attendance
            </h1>
            <p className="text-xs text-[#6b655e] mt-0.5">
              Crew attendance, daily wages &amp; site payroll
            </p>
          </div>
        </div>

        {/* Focused Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowAddAttendanceModal(true)}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5 cursor-pointer`}
          >
            <Plus className="w-4 h-4" />
            <span>Mark Attendance</span>
          </button>

          {/* Quick Actions Dropdown Menu */}
          <div className="relative" ref={quickActionsRef}>
            <button
              type="button"
              onClick={() => setShowQuickActionsMenu((prev) => !prev)}
              aria-expanded={showQuickActionsMenu}
              aria-haspopup="menu"
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-all shadow-2xs cursor-pointer ${
                showQuickActionsMenu
                  ? 'bg-[#111115] text-white border-[#111115]'
                  : 'bg-[#fbf3e1] hover:bg-[#f5e7c8] text-[#5e481b] border-[#f0e0be]'
              }`}
              title="Bulk attendance actions for today"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Quick Actions</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  showQuickActionsMenu ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showQuickActionsMenu && (
              <div
                role="menu"
                className="fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:right-0 sm:w-72 bg-white rounded-[22px] shadow-xl border border-[#ebe4d8] p-2 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1 max-h-[75dvh] overflow-y-auto"
              >
                <div className="px-3 py-1.5 flex items-center justify-between border-b border-[#f4efe8] mb-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#78716c]">
                    Today&apos;s Muster Quick Actions
                  </span>
                  <span className="text-[10px] font-bold text-[#1d5235] bg-[#e9f7ee] border border-[#bee2cc] px-2 py-0.5 rounded-full tabular-nums">
                    {todayRecordStats.todayCount} logged
                  </span>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleQuickMarkAllPresent}
                  className="w-full text-left px-3 py-2 rounded-2xl hover:bg-[#e9f7ee]/70 transition-colors flex items-start gap-2.5 group"
                >
                  <div className="w-7 h-7 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0 mt-0.5">
                    <UserCheck className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#1e1e24] flex items-center justify-between gap-1">
                      <span>Mark All Present</span>
                      {(todayRecordStats.todayAbsentCount > 0 ||
                        todayRecordStats.missingActiveCount > 0) && (
                        <span className="text-[10px] font-bold text-[#1d5235] tabular-nums">
                          +{todayRecordStats.todayAbsentCount + todayRecordStats.missingActiveCount}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#6b655e] leading-snug">
                      Set today&apos;s entries present &amp; add active staff
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleQuickBulkCopyFromYesterday}
                  className="w-full text-left px-3 py-2 rounded-2xl hover:bg-[#eef5fc]/80 transition-colors flex items-start gap-2.5"
                >
                  <div className="w-7 h-7 rounded-full bg-[#eef5fc] border border-[#d0e2f4] text-[#1d4d7a] flex items-center justify-center shrink-0 mt-0.5">
                    <Copy className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#1e1e24] flex items-center justify-between gap-1">
                      <span>Bulk Copy from Yesterday</span>
                      <span className="text-[10px] font-bold text-[#1d4d7a] tabular-nums">
                        {todayRecordStats.yesterdayCount} rec
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6b655e] leading-snug">
                      Clone yesterday&apos;s shifts &amp; sites into today
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleQuickFillRemainingCrew}
                  className="w-full text-left px-3 py-2 rounded-2xl hover:bg-[#fbf3e1]/75 transition-colors flex items-start gap-2.5"
                >
                  <div className="w-7 h-7 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0 mt-0.5">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#1e1e24] flex items-center justify-between gap-1">
                      <span>Load Missing Active Crew</span>
                      {todayRecordStats.missingActiveCount > 0 && (
                        <span className="text-[10px] font-bold text-[#6b5122] tabular-nums">
                          {todayRecordStats.missingActiveCount} left
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#6b655e] leading-snug">
                      Add active workers not yet logged today
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleQuickMarkAllAbsent}
                  className="w-full text-left px-3 py-2 rounded-2xl hover:bg-[#faf7f2] transition-colors flex items-start gap-2.5"
                >
                  <div className="w-7 h-7 rounded-full bg-[#f4efe8] border border-[#e5ddd0] text-[#57534e] flex items-center justify-center shrink-0 mt-0.5">
                    <UserX className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#1e1e24] flex items-center justify-between gap-1">
                      <span>Mark All Absent (Today)</span>
                      {todayRecordStats.todayPresentCount > 0 && (
                        <span className="text-[10px] font-bold text-[#57534e] tabular-nums">
                          {todayRecordStats.todayPresentCount} active
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#6b655e] leading-snug">
                      Mark all of today&apos;s entries as absent
                    </p>
                  </div>
                </button>

                <div className="border-t border-[#f4efe8] pt-1 mt-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowQuickActionsMenu(false);
                      if (todayRecordStats.todayCount === 0) {
                        showQuickActionToast('info', "Today's attendance muster is already empty.");
                        return;
                      }
                      setShowResetTodayModal(true);
                    }}
                    className="w-full text-left px-3 py-2 rounded-2xl hover:bg-[#fdecef]/80 transition-colors flex items-start gap-2.5"
                  >
                    <div className="w-7 h-7 rounded-full bg-[#fdecef] border border-[#f6cad3] text-[#9b2c43] flex items-center justify-center shrink-0 mt-0.5">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#881d38] flex items-center justify-between gap-1">
                        <span>Reset Today</span>
                        {todayRecordStats.todayCount > 0 && (
                          <span className="text-[10px] font-bold text-[#9b2c43] tabular-nums">
                            {todayRecordStats.todayCount} rec
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#9b2c43]/80 leading-snug">
                        Clear today&apos;s entries to start fresh
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Download Daily CSV Report */}
          <button
            type="button"
            onClick={handleDownloadDailyCsvReport}
            className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5 cursor-pointer`}
            title={`Download CSV report of attendance and calculated wages for ${formatDateDisplay(
              wageCalcDate,
              true
            )}`}
          >
            <Download className="w-3.5 h-3.5 text-[#1d5235]" />
            <span>Download Report</span>
          </button>

          {/* Consolidated Secondary Actions & Exports */}
          <div className="relative" ref={moreHeaderMenuRef}>
            <button
              type="button"
              onClick={() => setShowMoreHeaderMenu((prev) => !prev)}
              aria-expanded={showMoreHeaderMenu}
              aria-haspopup="menu"
              title="More crew, site, and export options"
              aria-label="More options"
              className={`p-2 rounded-full border transition-colors cursor-pointer ${
                showMoreHeaderMenu
                  ? 'bg-[#111115] text-white border-[#111115]'
                  : 'bg-[#faf7f2] hover:bg-[#f2ece2] text-[#4b4640] border-[#ebe4d8]'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {showMoreHeaderMenu && (
              <div
                role="menu"
                className="fixed inset-x-4 mt-2 sm:inset-x-auto sm:absolute sm:right-0 sm:w-56 bg-white rounded-[20px] shadow-xl border border-[#ebe4d8] p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-0.5 max-h-[75dvh] overflow-y-auto"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreHeaderMenu(false);
                    openAddEmployeeModal();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#faf7f2] text-xs font-semibold text-[#1e1e24] flex items-center gap-2.5"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#5e481b]" />
                  <span>Add Worker</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreHeaderMenu(false);
                    openAddProjectModal();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#faf7f2] text-xs font-semibold text-[#1e1e24] flex items-center gap-2.5"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-[#5e481b]" />
                  <span>Add Project / Site</span>
                </button>

                <div className="my-1 border-t border-[#f4efe8]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreHeaderMenu(false);
                    openSupervisorPdfModal();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#e9f7ee]/70 text-xs font-semibold text-[#1d5235] flex items-center gap-2.5"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>Supervisor PDF Report</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreHeaderMenu(false);
                    handleExportExcel();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#faf7f2] text-xs font-semibold text-[#1e1e24] flex items-center gap-2.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#1d5235]" />
                  <span>Export Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreHeaderMenu(false);
                    handleExportPdf();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#faf7f2] text-xs font-semibold text-[#1e1e24] flex items-center gap-2.5"
                >
                  <FileText className="w-3.5 h-3.5 text-[#9b2c43]" />
                  <span>Export PDF Statement</span>
                </button>

                <div className="my-1 border-t border-[#f4efe8]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreHeaderMenu(false);
                    setActiveTab('dashboard');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#faf7f2] text-xs font-semibold text-[#57534e] flex items-center gap-2.5"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back to Dashboard</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Action Feedback Banner */}
      {quickActionNotice && (
        <div
          className={`px-4 py-3 rounded-[20px] border flex items-center justify-between gap-3 text-xs font-bold shadow-2xs animate-in fade-in ${
            quickActionNotice.type === 'success'
              ? 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
              : quickActionNotice.type === 'warning'
              ? 'bg-[#fbf3e1] border-[#f0e0be] text-[#5e481b]'
              : 'bg-[#eef5fc] border-[#d0e2f4] text-[#1d4d7a]'
          }`}
        >
          <div className="flex items-center gap-2">
            {quickActionNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : quickActionNotice.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{quickActionNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setQuickActionNotice(null)}
            className="p-1 rounded-full hover:bg-black/5 shrink-0"
            aria-label="Dismiss quick action notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. Eight Summary Overview Cards (Section 1) */}
      <div className={KPI_STRIP_WRAPPER}>
        <div className="grid grid-cols-2 sm:grid-cols-4 2xl:grid-cols-8 gap-3">
          {/* Card 1: Total Workers (cream) */}
          <div className={`${PASTEL_KPI_THEMES.cream.card} p-3.5 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between gap-1.5">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center shrink-0`}>
                <Users className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow} shrink-0`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title} truncate`}>Total Workers</div>
              <div className={`text-2xl font-black ${PASTEL_KPI_THEMES.cream.value} tracking-tight tabular-nums mt-0.5`}>
                {summaryMetrics.totalEmployees}
              </div>
              <div className={`text-[10px] font-medium ${PASTEL_KPI_THEMES.cream.sub} mt-1 truncate`}>
                {employees.filter((e) => e.category === 'Shop Worker').length} Shop · {employees.filter((e) => e.category === 'Warehouse Worker').length} WH
              </div>
            </div>
          </div>

          {/* Card 2: Present & Absent (mint) */}
          <div className={`${PASTEL_KPI_THEMES.mint.card} p-3.5 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between gap-1.5">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center shrink-0`}>
                <UserCheck className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow} shrink-0`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.mint.title} truncate`}>Present / Absent</div>
              <div className={`text-2xl font-black ${PASTEL_KPI_THEMES.mint.value} tracking-tight tabular-nums mt-0.5`}>
                {summaryMetrics.presentCount} <span className="text-sm font-normal opacity-70">/ {summaryMetrics.absentCount}</span>
              </div>
              <div className={`text-[10px] font-medium ${PASTEL_KPI_THEMES.mint.sub} mt-1 truncate`}>
                {summaryMetrics.presentCount} Active on Shift
              </div>
            </div>
          </div>

          {/* Card 3: Morning Shift (peach) */}
          <div className={`${PASTEL_KPI_THEMES.peach.card} p-3.5 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between gap-1.5">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.peach.iconCircle} flex items-center justify-center shrink-0`}>
                <Sun className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.peach.arrow} shrink-0`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.peach.title} truncate`}>Morning Shift</div>
              <div className={`text-2xl font-black ${PASTEL_KPI_THEMES.peach.value} tracking-tight tabular-nums mt-0.5`}>
                {summaryMetrics.morningShiftCount}
              </div>
              <div className={`text-[10px] font-medium ${PASTEL_KPI_THEMES.peach.sub} mt-1 truncate`}>
                06:00 AM - 02:00 PM
              </div>
            </div>
          </div>

          {/* Card 4: Full Day Employees (lavender) */}
          <div className={`${PASTEL_KPI_THEMES.lavender.card} p-3.5 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between gap-1.5">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.lavender.iconCircle} flex items-center justify-center shrink-0`}>
                <Clock className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow} shrink-0`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.lavender.title} truncate`}>Full Day Shift</div>
              <div className={`text-2xl font-black ${PASTEL_KPI_THEMES.lavender.value} tracking-tight tabular-nums mt-0.5`}>
                {summaryMetrics.fullDayShiftCount}
              </div>
              <div className={`text-[10px] font-medium ${PASTEL_KPI_THEMES.lavender.sub} mt-1 truncate`}>
                Standard 8-hr Shift
              </div>
            </div>
          </div>

          {/* Card 5: Total Daily Wages (cream) */}
          <div className={`${PASTEL_KPI_THEMES.cream.card} p-3.5 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between gap-1.5">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center shrink-0`}>
                <Briefcase className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow} shrink-0`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.title} truncate`}>Daily Wages</div>
              <div className={`text-xl sm:text-2xl font-black ${PASTEL_KPI_THEMES.cream.value} tracking-tight tabular-nums mt-0.5`}>
                {formatRupee(summaryMetrics.totalDailyWages)}
              </div>
              <div className={`text-[10px] font-medium ${PASTEL_KPI_THEMES.cream.sub} mt-1 truncate`}>
                Total Wages Incurred
              </div>
            </div>
          </div>

          {/* Card 6: Total Salary Paid (sky) */}
          <div className={`${PASTEL_KPI_THEMES.sky.card} p-3.5 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between gap-1.5">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center shrink-0`}>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow} shrink-0`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.sky.title} truncate`}>Salary Paid</div>
              <div className={`text-xl sm:text-2xl font-black ${PASTEL_KPI_THEMES.sky.value} tracking-tight tabular-nums mt-0.5`}>
                {formatRupee(summaryMetrics.totalSalaryPaid)}
              </div>
              <div className={`text-[10px] font-medium ${PASTEL_KPI_THEMES.sky.sub} mt-1 truncate`}>
                Settled &amp; Advances
              </div>
            </div>
          </div>

          {/* Card 7: Pending Salary Balance (rose) */}
          <div className={`${PASTEL_KPI_THEMES.rose.card} p-3.5 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}>
            <div className="flex items-center justify-between gap-1.5">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.rose.iconCircle} flex items-center justify-center shrink-0`}>
                <AlertCircle className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.rose.arrow} shrink-0`} />
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.rose.title} truncate`}>Pending Due</div>
              <div className={`text-xl sm:text-2xl font-black ${PASTEL_KPI_THEMES.rose.value} tracking-tight tabular-nums mt-0.5`}>
                {formatRupee(summaryMetrics.pendingSalaryBalance)}
              </div>
              <div className={`text-[10px] font-medium ${PASTEL_KPI_THEMES.rose.sub} mt-1 truncate`}>
                Wage Liability
              </div>
            </div>
          </div>

          {/* Card 8: Projected Weekly Wage Expenditure (mint) */}
          <div
            className={`${PASTEL_KPI_THEMES.mint.card} p-3.5 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
            title={`Projected ${weeklyProjectionDays}-day wage expenditure at ${formatRupee(
              projectedWeeklyWageStats.dailyRunRate
            )}/day (${projectedWeeklyWageStats.workingCount} working on ${formatDateDisplay(
              wageCalcDate,
              true
            )})`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center shrink-0`}>
                <TrendingUp className="w-4 h-4" />
              </div>
              <div className="inline-flex items-center rounded-full bg-white/80 border border-[#bee2cc] p-0.5">
                {([6, 7] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setWeeklyProjectionDays(days)}
                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold transition-colors ${
                      weeklyProjectionDays === days
                        ? 'bg-[#1d5235] text-white'
                        : 'text-[#286342] hover:bg-[#e9f7ee]'
                    }`}
                    title={`Project across ${days}-day workweek`}
                  >
                    {days}d
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className={`text-xs font-semibold ${PASTEL_KPI_THEMES.mint.title} truncate`}>
                Weekly Projection
              </div>
              <div className={`text-xl sm:text-2xl font-black ${PASTEL_KPI_THEMES.mint.value} tracking-tight tabular-nums mt-0.5`}>
                {formatRupee(projectedWeeklyWageStats.projectedWeeklyTotal)}
              </div>
              <div className={`text-[10px] font-medium ${PASTEL_KPI_THEMES.mint.sub} mt-1 truncate tabular-nums`}>
                {formatRupee(projectedWeeklyWageStats.dailyRunRate)}/day × {weeklyProjectionDays}d ·{' '}
                {projectedWeeklyWageStats.workingCount} working
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Navigation View Switcher (Clean Pill Tabs) */}
      <div className="flex items-center justify-between pb-1 flex-wrap gap-2">
        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-full border border-[#ebe4d8] shadow-2xs flex-wrap">
          <button
            onClick={() => setLocalActiveTab('attendance')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              activeTab === 'attendance'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#57534e] hover:text-[#1e1e24]'
            }`}
          >
            Attendance Muster ({filteredRecords.length})
          </button>
          <button
            onClick={() => setLocalActiveTab('workers')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'workers'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#57534e] hover:text-[#1e1e24]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Employees &amp; Workers ({employees.length})</span>
          </button>
          <button
            onClick={() => setLocalActiveTab('projects_dir')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'projects_dir'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#57534e] hover:text-[#1e1e24]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Projects &amp; Workplaces ({projects.length})</span>
          </button>
          <button
            onClick={() => setLocalActiveTab('projects_pl')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              activeTab === 'projects_pl'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#57534e] hover:text-[#1e1e24]'
            }`}
          >
            Project Labour P&amp;L ({projectSummary.length})
          </button>
          <button
            onClick={() => setLocalActiveTab('payments_log')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              activeTab === 'payments_log'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'text-[#57534e] hover:text-[#1e1e24]'
            }`}
          >
            Payment Settlements Audit
          </button>
        </div>

        {/* Inline Save / Export Notice */}
        {(savedInlineId || supPdfDownloaded) && (
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1d5235] bg-[#e9f7ee] border border-[#bee2cc] px-3.5 py-1.5 rounded-full animate-in fade-in">
            <Check className="w-3.5 h-3.5 text-[#1d5235]" />
            <span>
              {supPdfDownloaded
                ? 'Supervisor Daily PDF Report downloaded'
                : 'Salary saved & totals recalculated'}
            </span>
          </div>
        )}
      </div>

      {/* 4. TAB 1: Attendance Muster View with Daily Shift Summary & Multi-Filters */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          {/* Daily Shift Summary (Auto-generated quick-glance breakdown per shift) */}
          <div className={SECTION_CARD}>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0">
                  <Timer className="w-4.5 h-4.5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-extrabold text-[#1e1e24]">
                      Daily Shift Summary
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#faf7f2] border border-[#ebe4d8] text-[#5e481b]">
                      {shiftSummaryDate === getTodayDateStr()
                        ? `Today · ${formatDateDisplay(shiftSummaryDate)}`
                        : shiftSummaryDate === getPastDateStr(1)
                        ? `Yesterday · ${formatDateDisplay(shiftSummaryDate)}`
                        : formatDateDisplay(shiftSummaryDate)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235]">
                      Auto-Updated
                    </span>
                  </div>
                  <p className="text-xs text-[#6b655e] mt-0.5">
                    Quick-glance breakdown of total worker hours, active projects, and labor costs per shift
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Summary Date Navigator */}
                <div className="flex items-center gap-1 bg-[#faf7f2] p-1 rounded-full border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => shiftSummaryDayByOffset(-1)}
                    className="p-1 rounded-full hover:bg-white text-[#57534e] transition-colors"
                    title="Previous Day"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="date"
                    value={shiftSummaryDate}
                    onChange={(e) => {
                      if (e.target.value) setShiftSummaryDate(e.target.value);
                    }}
                    className="bg-transparent text-xs font-bold text-[#1e1e24] px-1 outline-none cursor-pointer"
                    aria-label="Daily Shift Summary Date"
                  />
                  <button
                    type="button"
                    onClick={() => shiftSummaryDayByOffset(1)}
                    className="p-1 rounded-full hover:bg-white text-[#57534e] transition-colors"
                    title="Next Day"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  {shiftSummaryDate !== getTodayDateStr() && (
                    <button
                      type="button"
                      onClick={() => setShiftSummaryDate(getTodayDateStr())}
                      className="px-2 py-0.5 text-[10px] font-bold bg-[#111115] text-white rounded-full"
                    >
                      Today
                    </button>
                  )}
                </div>

                {/* Copy Quick Summary */}
                <button
                  type="button"
                  onClick={handleCopyShiftSummary}
                  className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5`}
                  title="Copy daily shift breakdown to clipboard"
                >
                  {copiedShiftSummary ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1d5235]" />
                      <span className="text-[#1d5235]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#6b655e]" />
                      <span>Copy Summary</span>
                    </>
                  )}
                </button>

                {/* Export Daily Supervisor PDF */}
                <button
                  type="button"
                  onClick={() => openSupervisorPdfModal(shiftSummaryDate)}
                  className={`${MINT_PILL_BTN} flex items-center gap-1.5 py-1.5`}
                  title="Export this day's worker attendance & wages as a formatted PDF report for supervisor documentation"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>Supervisor PDF</span>
                </button>

                {/* Expand / Collapse */}
                <button
                  type="button"
                  onClick={() => setIsShiftSummaryExpanded((prev) => !prev)}
                  className="p-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-[#57534e] transition-colors"
                  title={isShiftSummaryExpanded ? 'Collapse shift summary' : 'Expand shift summary'}
                  aria-label="Toggle Daily Shift Summary"
                >
                  {isShiftSummaryExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Quick-Glance Daily Totals Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-2xl bg-[#faf7f2] border border-[#ebe4d8] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[#6b655e]">
                    Total Worker Hours
                  </div>
                  <div className="text-lg font-black text-[#1e1e24] tabular-nums mt-0.5">
                    {dailyShiftSummary.totalWorkerHours} hrs
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white border border-[#ebe4d8] text-[#5e481b] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
              </div>

              <div className="rounded-2xl bg-[#faf7f2] border border-[#ebe4d8] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[#6b655e]">
                    Active Projects
                  </div>
                  <div className="text-lg font-black text-[#1e1e24] tabular-nums mt-0.5">
                    {dailyShiftSummary.activeProjectsCount}{' '}
                    <span className="text-xs font-semibold text-[#6b655e]">
                      {dailyShiftSummary.activeProjectsCount === 1 ? 'site' : 'sites'}
                    </span>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white border border-[#ebe4d8] text-[#1d5235] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>

              <div className="rounded-2xl bg-[#faf7f2] border border-[#ebe4d8] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[#6b655e]">
                    Total Labor Cost
                  </div>
                  <div className="text-lg font-black text-[#1e1e24] tabular-nums mt-0.5">
                    {formatRupee(dailyShiftSummary.totalLaborCost)}
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white border border-[#ebe4d8] text-[#6b5122] flex items-center justify-center shrink-0">
                  <Coins className="w-4 h-4" />
                </div>
              </div>

              <div className="rounded-2xl bg-[#faf7f2] border border-[#ebe4d8] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[#6b655e]">
                    Crew On Duty
                  </div>
                  <div className="text-lg font-black text-[#1e1e24] tabular-nums mt-0.5">
                    {dailyShiftSummary.totalPresent}{' '}
                    <span className="text-xs font-semibold text-[#6b655e]">
                      Present · {dailyShiftSummary.totalAbsent} Absent
                    </span>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white border border-[#ebe4d8] text-[#1d4870] flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Combined Overtime Summary Line for Selected Day */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-[#fbf3e1]/65 border border-[#f0e0be] text-xs">
              <div className="flex items-center gap-2 flex-wrap text-[#5e481b]">
                <Clock3 className="w-3.5 h-3.5 text-[#9a6700] shrink-0" />
                <span className="font-semibold">
                  Combined Overtime ({formatDateDisplay(shiftSummaryDate)}):
                </span>
                <span className="font-black text-[#1e1e24] tabular-nums">
                  {dailyShiftSummary.totalOvertimeHours} hrs
                </span>
                <span className="text-[11px] text-[#6b655e]">
                  across {dailyShiftSummary.overtimeWorkerCount}{' '}
                  {dailyShiftSummary.overtimeWorkerCount === 1 ? 'worker' : 'workers'}
                </span>
              </div>
              {dailyShiftSummary.totalOvertimePay > 0 && (
                <span className="text-[11px] font-bold text-[#7c4a03] tabular-nums">
                  +{formatRupee(dailyShiftSummary.totalOvertimePay)} OT pay
                </span>
              )}
            </div>

            {/* Per-Shift Breakdown Cards */}
            {isShiftSummaryExpanded && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 pt-1">
                {dailyShiftSummary.shifts.map((shift) => {
                  const theme = PASTEL_KPI_THEMES[shift.tone];
                  const isFilteredToShift = selectedShiftFilter === shift.shiftType;
                  const hasWorkers = shift.presentCount > 0;

                  return (
                    <div
                      key={shift.shiftType}
                      onClick={() => {
                        setSelectedShiftFilter(isFilteredToShift ? 'ALL' : shift.shiftType);
                        setCurrentPage(1);
                      }}
                      className={`${theme.card} rounded-[20px] p-3.5 flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                        isFilteredToShift ? 'ring-2 ring-[#111115]' : ''
                      } ${!hasWorkers ? 'opacity-75' : ''}`}
                      title={
                        isFilteredToShift
                          ? 'Click to show all shifts in muster table'
                          : `Click to filter muster table to ${shift.label}`
                      }
                    >
                      {/* Shift Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-full ${theme.iconCircle} flex items-center justify-center shrink-0`}
                          >
                            {shift.shiftType === 'Morning Shift' ? (
                              <Sun className="w-4 h-4" />
                            ) : shift.shiftType === 'Hourly' ? (
                              <Timer className="w-4 h-4" />
                            ) : (
                              <Clock className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className={`text-xs font-extrabold ${theme.title} truncate`}>
                              {shift.label}
                            </div>
                            <div className={`text-[10px] font-medium ${theme.sub} truncate`}>
                              {shift.timeWindow}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                            isFilteredToShift
                              ? 'bg-[#111115] text-white'
                              : 'bg-white/80 text-[#1e1e24] border border-black/5'
                          }`}
                        >
                          {shift.presentCount} {shift.presentCount === 1 ? 'Worker' : 'Workers'}
                        </span>
                      </div>

                      {/* Core Metrics: Worker Hours | Active Projects | Labor Cost */}
                      <div className={`grid grid-cols-3 gap-1.5 pt-2 border-t ${theme.divider}`}>
                        <div className="bg-white/75 rounded-xl px-2 py-1.5">
                          <div className={`text-[9px] font-bold uppercase ${theme.sub}`}>Hours</div>
                          <div className={`text-sm font-black ${theme.value} tabular-nums`}>
                            {shift.workerHours}h
                          </div>
                        </div>
                        <div className="bg-white/75 rounded-xl px-2 py-1.5">
                          <div className={`text-[9px] font-bold uppercase ${theme.sub}`}>Projects</div>
                          <div className={`text-sm font-black ${theme.value} tabular-nums`}>
                            {shift.activeProjects.length}
                          </div>
                        </div>
                        <div className="bg-white/75 rounded-xl px-2 py-1.5">
                          <div className={`text-[9px] font-bold uppercase ${theme.sub}`}>Cost</div>
                          <div className={`text-sm font-black ${theme.value} tabular-nums truncate`}>
                            {formatRupee(shift.laborCost)}
                          </div>
                        </div>
                      </div>

                      {/* Active Projects Breakdown List */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={`font-bold uppercase tracking-wide ${theme.sub}`}>
                            Active Projects
                          </span>
                          {hasWorkers && (
                            <span className={`font-bold ${theme.sub} tabular-nums`}>
                              {shift.costSharePct}% of daily cost
                            </span>
                          )}
                        </div>

                        {shift.activeProjects.length === 0 ? (
                          <div className="bg-white/60 rounded-xl px-2.5 py-2 text-[11px] text-[#6b655e] italic">
                            No workers logged for this shift
                            {shift.absentCount > 0 ? ` (${shift.absentCount} absent)` : ''}
                          </div>
                        ) : (
                          <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                            {shift.activeProjects.map((proj) => (
                              <div
                                key={proj.projectName}
                                className="bg-white/80 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                              >
                                <span
                                  className="font-semibold text-[#1e1e24] truncate flex items-center gap-1"
                                  title={proj.projectName}
                                >
                                  <MapPin className="w-3 h-3 text-[#78716c] shrink-0" />
                                  <span className="truncate">{proj.projectName}</span>
                                </span>
                                <span className="text-[10px] font-bold text-[#4b4640] whitespace-nowrap tabular-nums shrink-0">
                                  {proj.workerCount}w · {proj.hours}h · {formatRupee(proj.cost)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Cost Settlement Footer */}
                      <div className={`flex items-center justify-between text-[10px] pt-1.5 border-t ${theme.divider}`}>
                        <span className={`font-medium ${theme.sub}`}>
                          Paid {formatRupee(shift.paidCost)} · Due {formatRupee(shift.pendingCost)}
                        </span>
                        <span className={`font-extrabold ${theme.title}`}>
                          {isFilteredToShift ? 'Filtered ✓' : 'Filter →'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Daily Wage Calculator & Rate Overrides */}
          <div className={SECTION_CARD}>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0">
                  <Calculator className="w-4.5 h-4.5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-extrabold text-[#1e1e24]">
                      Daily Wage Calculator &amp; Rate Overrides
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#faf7f2] border border-[#ebe4d8] text-[#5e481b]">
                      {wageCalcDate === getTodayDateStr()
                        ? `Today · ${formatDateDisplay(wageCalcDate)}`
                        : wageCalcDate === getPastDateStr(1)
                        ? `Yesterday · ${formatDateDisplay(wageCalcDate)}`
                        : formatDateDisplay(wageCalcDate)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#eef5fc] border border-[#d0e2f4] text-[#1d4870]">
                      Present 100% · Half-Day 50% · Absent ₹0
                    </span>
                    {dailyWageCalculatorData.overriddenCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#f2edfc] border border-[#ddd3f5] text-[#482a82]">
                        {dailyWageCalculatorData.overriddenCount} Rate{' '}
                        {dailyWageCalculatorData.overriddenCount === 1 ? 'Override' : 'Overrides'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6b655e] mt-0.5">
                    Calculates daily payroll from each worker&apos;s attendance status while allowing per-day rate overrides
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Date Navigator */}
                <div className="flex items-center gap-1 bg-[#faf7f2] p-1 rounded-full border border-[#ebe4d8]">
                  <button
                    type="button"
                    onClick={() => shiftWageCalcDayByOffset(-1)}
                    className="p-1 rounded-full hover:bg-white text-[#57534e] transition-colors"
                    title="Previous Day"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="date"
                    value={wageCalcDate}
                    onChange={(e) => {
                      if (e.target.value) setWageCalcDate(e.target.value);
                    }}
                    className="bg-transparent text-xs font-bold text-[#1e1e24] px-1 outline-none cursor-pointer"
                    aria-label="Daily Wage Calculator Date"
                  />
                  <button
                    type="button"
                    onClick={() => shiftWageCalcDayByOffset(1)}
                    className="p-1 rounded-full hover:bg-white text-[#57534e] transition-colors"
                    title="Next Day"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  {wageCalcDate !== getTodayDateStr() && (
                    <button
                      type="button"
                      onClick={() => setWageCalcDate(getTodayDateStr())}
                      className="px-2 py-0.5 text-[10px] font-bold bg-[#111115] text-white rounded-full"
                    >
                      Today
                    </button>
                  )}
                </div>

                {dailyWageCalculatorData.overriddenCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetAllDateOverrides}
                    className={`${NEUTRAL_PILL_BTN} flex items-center gap-1.5`}
                    title="Restore all workers on this date to their default daily rates"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#6b655e]" />
                    <span>Reset Overrides</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsWageCalcExpanded((prev) => !prev)}
                  className="p-1.5 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-[#57534e] transition-colors"
                  title={isWageCalcExpanded ? 'Collapse wage calculator' : 'Expand wage calculator'}
                  aria-label="Toggle Daily Wage Calculator"
                >
                  {isWageCalcExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className={`${PASTEL_KPI_THEMES.cream.card} rounded-[20px] px-3.5 py-2.5 flex items-center justify-between gap-2`}>
                <div>
                  <div className={`text-[10px] font-bold uppercase tracking-wide ${PASTEL_KPI_THEMES.cream.title}`}>
                    Status Split
                  </div>
                  <div className={`text-lg font-black ${PASTEL_KPI_THEMES.cream.value} tabular-nums mt-0.5`}>
                    {dailyWageCalculatorData.presentCount + dailyWageCalculatorData.halfDayCount}{' '}
                    <span className={`text-xs font-semibold ${PASTEL_KPI_THEMES.cream.sub}`}>
                      of {dailyWageCalculatorData.rows.length} Paid
                    </span>
                  </div>
                  <div className={`text-[10px] font-semibold ${PASTEL_KPI_THEMES.cream.sub} mt-0.5`}>
                    {dailyWageCalculatorData.presentCount} Full · {dailyWageCalculatorData.halfDayCount} Half · {dailyWageCalculatorData.absentCount} Absent
                  </div>
                </div>
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center shrink-0`}>
                  <UserCheck className="w-4 h-4" />
                </div>
              </div>

              <div className={`${PASTEL_KPI_THEMES.sky.card} rounded-[20px] px-3.5 py-2.5 flex items-center justify-between gap-2`}>
                <div>
                  <div className={`text-[10px] font-bold uppercase tracking-wide ${PASTEL_KPI_THEMES.sky.title}`}>
                    Standard Rate Total
                  </div>
                  <div className={`text-lg font-black ${PASTEL_KPI_THEMES.sky.value} tabular-nums mt-0.5`}>
                    {formatRupee(dailyWageCalculatorData.standardWageTotal)}
                  </div>
                  <div className={`text-[10px] font-semibold ${PASTEL_KPI_THEMES.sky.sub} mt-0.5`}>
                    Based on profile default rates
                  </div>
                </div>
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center shrink-0`}>
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
              </div>

              <div className={`${PASTEL_KPI_THEMES.mint.card} rounded-[20px] px-3.5 py-2.5 flex items-center justify-between gap-2`}>
                <div>
                  <div className={`text-[10px] font-bold uppercase tracking-wide ${PASTEL_KPI_THEMES.mint.title}`}>
                    Calculated Daily Wages
                  </div>
                  <div className={`text-lg font-black ${PASTEL_KPI_THEMES.mint.value} tabular-nums mt-0.5`}>
                    {formatRupee(dailyWageCalculatorData.calculatedWageTotal)}
                  </div>
                  <div className={`text-[10px] font-semibold ${PASTEL_KPI_THEMES.mint.sub} mt-0.5`}>
                    {dailyWageCalculatorData.totalOvertimePay > 0
                      ? `Includes +${formatRupee(dailyWageCalculatorData.totalOvertimePay)} OT (${dailyWageCalculatorData.totalOvertimeHours}h)`
                      : dailyWageCalculatorData.netOverrideImpact === 0
                      ? 'No rate override variance'
                      : `${dailyWageCalculatorData.netOverrideImpact > 0 ? '+' : '-'}${formatRupee(
                          Math.abs(dailyWageCalculatorData.netOverrideImpact)
                        )} override impact`}
                  </div>
                </div>
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center shrink-0`}>
                  <Coins className="w-4 h-4" />
                </div>
              </div>

              <div className={`${PASTEL_KPI_THEMES.peach.card} rounded-[20px] px-3.5 py-2.5 flex items-center justify-between gap-2`}>
                <div>
                  <div className={`text-[10px] font-bold uppercase tracking-wide ${PASTEL_KPI_THEMES.peach.title}`}>
                    Net Balance Payable
                  </div>
                  <div className={`text-lg font-black ${PASTEL_KPI_THEMES.peach.value} tabular-nums mt-0.5`}>
                    {formatRupee(dailyWageCalculatorData.totalNetPayable)}
                  </div>
                  <div className={`text-[10px] font-semibold ${PASTEL_KPI_THEMES.peach.sub} mt-0.5`}>
                    Disbursed {formatRupee(dailyWageCalculatorData.totalDisbursed)} (Adv + Paid)
                  </div>
                </div>
                <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.peach.iconCircle} flex items-center justify-center shrink-0`}>
                  <AlertCircle className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Combined Overtime Summary Line for Selected Wage Calculator Date */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-[#fbf3e1]/65 border border-[#f0e0be] text-xs">
              <div className="flex items-center gap-2 flex-wrap text-[#5e481b]">
                <Clock3 className="w-3.5 h-3.5 text-[#9a6700] shrink-0" />
                <span className="font-semibold">
                  Total Combined Overtime ({formatDateDisplay(wageCalcDate)}):
                </span>
                <span className="font-black text-[#1e1e24] tabular-nums">
                  {dailyWageCalculatorData.totalOvertimeHours} hrs
                </span>
                <span className="text-[11px] text-[#6b655e]">
                  across {dailyWageCalculatorData.overtimeWorkerCount}{' '}
                  {dailyWageCalculatorData.overtimeWorkerCount === 1 ? 'worker' : 'workers'}
                </span>
              </div>
              {dailyWageCalculatorData.totalOvertimePay > 0 && (
                <span className="text-[11px] font-bold text-[#7c4a03] tabular-nums">
                  +{formatRupee(dailyWageCalculatorData.totalOvertimePay)} added to daily wages
                </span>
              )}
            </div>

            {isWageCalcExpanded && (
              <div className="space-y-3 pt-1">
                {dailyWageCalculatorData.rows.length === 0 ? (
                  <div className="rounded-[20px] bg-[#faf7f2] border border-[#ebe4d8] p-6 text-center flex flex-col items-center gap-2.5">
                    <Calculator className="w-8 h-8 text-[#9a8f82]" />
                    <div>
                      <p className="text-xs font-extrabold text-[#1e1e24]">
                        No attendance entries logged for {formatDateDisplay(wageCalcDate, true)}
                      </p>
                      <p className="text-[11px] text-[#6b655e] mt-0.5">
                        Load your active crew to calculate status-based daily wages and customize worker rates.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLoadCrewForWageCalcDate}
                      className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>
                        Load Active Crew ({employees.filter((e) => e.status === 'Active').length})
                      </span>
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Filter & Search Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(
                          [
                            { key: 'ALL', label: `All (${dailyWageCalculatorData.rows.length})` },
                            { key: 'Present', label: `Present (${dailyWageCalculatorData.presentCount})` },
                            { key: 'Half-Day', label: `Half-Day (${dailyWageCalculatorData.halfDayCount})` },
                            { key: 'Absent', label: `Absent (${dailyWageCalculatorData.absentCount})` },
                            { key: 'Overridden', label: `Overridden (${dailyWageCalculatorData.overriddenCount})` },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => setWageCalcStatusFilter(tab.key)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                              wageCalcStatusFilter === tab.key
                                ? 'bg-[#111115] text-white'
                                : 'bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-[#57534e]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="relative w-full sm:w-56">
                        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={wageCalcSearch}
                          onChange={(e) => setWageCalcSearch(e.target.value)}
                          placeholder="Filter worker or site..."
                          className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#faf7f2] border border-[#ebe4d8] rounded-full outline-none focus:bg-white focus:border-[#c9b99f] text-[#1e1e24]"
                        />
                      </div>
                    </div>

                    {/* Interactive Wage & Rate Override Table */}
                    <div className="overflow-x-auto rounded-[20px] border border-[#ebe4d8]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#faf7f2] border-b border-[#ebe4d8] text-[10px] font-extrabold uppercase tracking-wider text-[#6b655e]">
                            <th className="py-2.5 px-3.5">Worker</th>
                            <th className="py-2.5 px-3 text-center">Attendance Status</th>
                            <th className="py-2.5 px-2.5 text-center">Factor</th>
                            <th className="py-2.5 px-3 text-right">Default Rate</th>
                            <th className="py-2.5 px-3 text-right">Daily Rate Override (₹)</th>
                            <th className="py-2.5 px-3 text-right">Overtime Hours</th>
                            <th className="py-2.5 px-3 text-right">Calculated Wage</th>
                            <th className="py-2.5 px-3 text-right">Paid / Adv</th>
                            <th className="py-2.5 px-3.5 text-right">Net Due</th>
                            <th className="py-2.5 px-3.5 min-w-[175px]">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f4efe8] bg-white">
                          {dailyWageCalculatorData.visibleRows.length === 0 ? (
                            <tr>
                              <td colSpan={10} className="py-8 text-center text-xs text-[#6b655e]">
                                No workers match the selected filter.
                              </td>
                            </tr>
                          ) : (
                            dailyWageCalculatorData.visibleRows.map((item) => {
                              const {
                                record: r,
                                emp,
                                defaultDailyRate,
                                statusState,
                                statusMultiplier,
                                effectiveDailyRate,
                                overtimeHours,
                                overtimeRate,
                                overtimePay,
                                baseCalculatedWage,
                                isOverridden,
                                rateDelta,
                                calculatedWage,
                                disbursed,
                                netDue,
                              } = item;
                              const nextStateLabel =
                                statusState === 'Present'
                                  ? 'Half-Day'
                                  : statusState === 'Half-Day'
                                  ? 'Absent'
                                  : 'Present';

                              return (
                                <tr
                                  key={`wc-${r.id}`}
                                  className={`hover:bg-[#faf7f2]/80 transition-colors ${
                                    statusState === 'Absent' ? 'bg-stone-50/60' : ''
                                  }`}
                                >
                                  {/* Worker */}
                                  <td className="py-2.5 px-3.5">
                                    <div className="flex items-center gap-2">
                                      <div className="w-7 h-7 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] text-xs font-bold flex items-center justify-center shrink-0">
                                        {r.employeeName.charAt(0)}
                                      </div>
                                      <div className="min-w-0">
                                        <div className="font-bold text-[#1e1e24] truncate">
                                          {r.employeeName}
                                        </div>
                                        <div className="text-[10px] text-[#78716c] truncate max-w-[180px]">
                                          {r.workerCategory} · {r.projectName}
                                        </div>
                                      </div>
                                    </div>
                                  </td>

                                  {/* Clickable 3-State Status Toggle */}
                                  <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => handleTogglePresent(r.id)}
                                      title={`Status: ${statusState} — Click to switch to ${nextStateLabel}`}
                                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black transition-all cursor-pointer active:scale-95 ${
                                        statusState === 'Present'
                                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 hover:bg-emerald-200'
                                          : statusState === 'Half-Day'
                                          ? 'bg-[#fbf3e1] text-[#7c4a03] border border-[#f0c775] hover:bg-[#f7e7c2]'
                                          : 'bg-[#fdecef] text-[#881d38] border border-[#f6cad3] hover:bg-[#fadce2]'
                                      }`}
                                    >
                                      {statusState === 'Present' && (
                                        <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                                      )}
                                      {statusState === 'Half-Day' && (
                                        <Clock3 className="w-3 h-3 text-[#b45309] shrink-0" />
                                      )}
                                      {statusState === 'Absent' && (
                                        <UserX className="w-3 h-3 text-[#9b2c43] shrink-0" />
                                      )}
                                      <span>{statusState}</span>
                                    </button>
                                  </td>

                                  {/* Multiplier Factor */}
                                  <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                                    <span
                                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                                        statusMultiplier === 1
                                          ? 'bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]'
                                          : statusMultiplier === 0.5
                                          ? 'bg-[#fbf3e1] text-[#6b5122] border border-[#f0e0be]'
                                          : 'bg-[#fdecef] text-[#881d38] border border-[#f6cad3]'
                                      }`}
                                    >
                                      {Math.round(statusMultiplier * 100)}%
                                    </span>
                                  </td>

                                  {/* Default Profile Rate */}
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap text-[#6b655e] font-semibold tabular-nums">
                                    {formatRupee(defaultDailyRate)}
                                  </td>

                                  {/* Per-Worker Daily Rate Override Input */}
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                    <div className="inline-flex flex-col items-end gap-1">
                                      <div className="inline-flex items-center gap-1">
                                        <div
                                          className={`inline-flex items-center rounded-xl border px-2 py-1 transition-colors ${
                                            isOverridden
                                              ? 'bg-[#f2edfc] border-[#c8b8eb]'
                                              : 'bg-[#faf7f2] border-[#ebe4d8] focus-within:bg-white focus-within:border-[#c9b99f]'
                                          }`}
                                        >
                                          <span className="text-[11px] font-bold text-[#6b655e] mr-1">
                                            ₹
                                          </span>
                                          <input
                                            type="number"
                                            min="0"
                                            step="10"
                                            value={effectiveDailyRate}
                                            onChange={(e) =>
                                              handleOverrideWorkerDailyRate(r.id, e.target.value)
                                            }
                                            aria-label={`Daily rate override for ${r.employeeName}`}
                                            className="w-16 text-right font-black text-xs bg-transparent outline-none tabular-nums text-[#1e1e24]"
                                          />
                                        </div>
                                        {isOverridden && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleResetWorkerDailyRate(r.id, defaultDailyRate)
                                            }
                                            title={`Reset ${r.employeeName}'s rate to default (${formatRupee(
                                              defaultDailyRate
                                            )})`}
                                            className="w-6 h-6 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-[#57534e] flex items-center justify-center transition-colors"
                                          >
                                            <RotateCcw className="w-3 h-3" />
                                          </button>
                                        )}
                                      </div>

                                      {isOverridden && (
                                        <div className="flex items-center gap-1.5 text-[10px]">
                                          <span className="font-bold text-[#482a82] tabular-nums">
                                            {rateDelta > 0 ? '+' : '-'}
                                            {formatRupee(Math.abs(rateDelta))} vs default
                                          </span>
                                          {emp && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handlePromoteRateToDefault(
                                                  emp.id,
                                                  emp.name,
                                                  effectiveDailyRate
                                                )
                                              }
                                              className="font-bold text-[#1d5235] underline decoration-dotted hover:text-[#122b1d]"
                                              title="Save this custom rate as the worker's permanent default rate"
                                            >
                                              Set Default
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </td>

                                  {/* Optional Overtime Hours Input */}
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                    <div className="inline-flex flex-col items-end gap-0.5">
                                      <div
                                        className={`inline-flex items-center rounded-xl border px-2 py-1 transition-colors ${
                                          !r.present
                                            ? 'bg-stone-100 border-stone-200 opacity-60'
                                            : overtimeHours > 0
                                            ? 'bg-[#fbf3e1] border-[#f0c775]'
                                            : 'bg-[#faf7f2] border-[#ebe4d8] focus-within:bg-white focus-within:border-[#c9b99f]'
                                        }`}
                                      >
                                        <input
                                          type="number"
                                          min="0"
                                          step="0.5"
                                          disabled={!r.present}
                                          value={r.present ? r.overtimeHours ?? '' : ''}
                                          placeholder="0"
                                          onChange={(e) =>
                                            handleOvertimeHoursChange(r.id, e.target.value)
                                          }
                                          aria-label={`Overtime hours for ${r.employeeName}`}
                                          className="w-12 text-right font-black text-xs bg-transparent outline-none tabular-nums text-[#1e1e24] placeholder:text-stone-400"
                                        />
                                        <span className="text-[10px] font-bold text-[#6b655e] ml-1">
                                          hr
                                        </span>
                                      </div>
                                      {r.present && overtimeHours > 0 && (
                                        <span className="text-[10px] font-bold text-[#7c4a03] tabular-nums">
                                          +{formatRupee(overtimePay)} @ {formatRupee(overtimeRate)}/h
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  {/* Calculated Status-Based Daily Wage + Overtime */}
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                    <div className="font-black text-xs text-[#1e1e24] tabular-nums">
                                      {formatRupee(calculatedWage)}
                                    </div>
                                    <div className="text-[10px] text-[#78716c] tabular-nums">
                                      {statusState === 'Absent'
                                        ? 'Absent = ₹0'
                                        : overtimePay > 0
                                        ? `${formatRupee(baseCalculatedWage)} + ${formatRupee(overtimePay)} OT`
                                        : statusState === 'Half-Day'
                                        ? `50% of ${formatRupee(effectiveDailyRate)}`
                                        : `100% of ${formatRupee(effectiveDailyRate)}`}
                                    </div>
                                  </td>

                                  {/* Disbursed */}
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap text-[#6b655e] font-semibold tabular-nums">
                                    {formatRupee(disbursed)}
                                  </td>

                                  {/* Net Due & Quick Settle */}
                                  <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center justify-end gap-1.5">
                                      <span
                                        className={`font-black text-xs tabular-nums ${
                                          netDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                                        }`}
                                      >
                                        {formatRupee(netDue)}
                                      </span>
                                      {netDue > 0 && r.present && (
                                        <button
                                          type="button"
                                          onClick={() => openPaymentModal(r)}
                                          className={MINT_PILL_BTN}
                                        >
                                          Settle
                                        </button>
                                      )}
                                    </div>
                                  </td>

                                  {/* Supervisor Notes / Task Observations */}
                                  <td className="py-2 px-3.5 min-w-[175px]">
                                    <input
                                      type="text"
                                      value={r.notes ?? ''}
                                      onChange={(e) => handleInlineNotesChange(r.id, e.target.value)}
                                      onBlur={() => handleInlineNotesBlur(r.id)}
                                      placeholder="Add task note..."
                                      aria-label={`Notes for ${r.employeeName}`}
                                      className="w-full px-2.5 py-1 text-[11px] bg-[#faf7f2]/80 hover:bg-white focus:bg-white border border-[#ebe4d8] focus:border-[#c9b99f] rounded-xl outline-none text-[#1e1e24] placeholder:text-stone-400 transition-colors"
                                    />
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                        {dailyWageCalculatorData.visibleRows.length > 0 && (
                          <tfoot>
                            <tr className="bg-[#faf7f2] border-t border-[#ebe4d8] font-extrabold text-xs text-[#1e1e24]">
                              <td colSpan={3} className="py-2.5 px-3.5">
                                Date Total ({dailyWageCalculatorData.rows.length} workers
                                {dailyWageCalculatorData.overriddenCount > 0
                                  ? ` · ${dailyWageCalculatorData.overriddenCount} rate override(s)`
                                  : ''}
                                )
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#6b655e]">
                                {formatRupee(dailyWageCalculatorData.standardWageTotal)}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#482a82]">
                                {dailyWageCalculatorData.netOverrideImpact === 0
                                  ? '—'
                                  : `${
                                      dailyWageCalculatorData.netOverrideImpact > 0 ? '+' : '-'
                                    }${formatRupee(
                                      Math.abs(dailyWageCalculatorData.netOverrideImpact)
                                    )}`}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#7c4a03]">
                                {dailyWageCalculatorData.totalOvertimeHours > 0
                                  ? `${dailyWageCalculatorData.totalOvertimeHours}h (+${formatRupee(
                                      dailyWageCalculatorData.totalOvertimePay
                                    )})`
                                  : '—'}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#1d5235]">
                                {formatRupee(dailyWageCalculatorData.calculatedWageTotal)}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#6b655e]">
                                {formatRupee(dailyWageCalculatorData.totalDisbursed)}
                              </td>
                              <td className="py-2.5 px-3.5 text-right tabular-nums text-amber-800">
                                {formatRupee(dailyWageCalculatorData.totalNetPayable)}
                              </td>
                              <td className="py-2.5 px-3.5 text-[10px] font-semibold text-[#78716c]">
                                Saved to daily report
                              </td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Filters Bar */}
          <div className={SECTION_CARD}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              {/* Date Preset Buttons */}
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[11px] font-bold text-stone-500 uppercase mr-1">Date:</span>
                {(['today', 'yesterday', 'week', 'month', 'all', 'custom'] as const).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => {
                      setDateFilterPreset(preset);
                      if (preset === 'today') {
                        const t = getTodayDateStr();
                        setShiftSummaryDate(t);
                        setWageCalcDate(t);
                      }
                      if (preset === 'yesterday') {
                        const y = getPastDateStr(1);
                        setShiftSummaryDate(y);
                        setWageCalcDate(y);
                      }
                    }}
                    className={`px-3 py-1 text-[11px] font-bold rounded-full capitalize transition-colors ${
                      dateFilterPreset === preset
                        ? 'bg-[#111115] text-white shadow-2xs'
                        : 'bg-[#faf7f2] border border-[#ebe4d8] text-[#57534e] hover:bg-[#f2ece2]'
                    }`}
                  >
                    {preset === 'week' ? 'Past 7 Days' : preset === 'month' ? 'Past 30 Days' : preset}
                  </button>
                ))}
              </div>

              {/* Custom Date Range Picker */}
              {dateFilterPreset === 'custom' && (
                <div className="flex items-center gap-1.5 text-xs bg-stone-50 px-2 py-1 rounded-xl border border-stone-200">
                  <Calendar className="w-3.5 h-3.5 text-stone-500" />
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="bg-transparent text-xs font-bold text-stone-800 outline-none cursor-pointer"
                  />
                  <span className="text-stone-400">to</span>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="bg-transparent text-xs font-bold text-stone-800 outline-none cursor-pointer"
                  />
                </div>
              )}

              {/* Search Input */}
              <div className="relative min-w-[220px] flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search workers, shop, WH..."
                  className="w-full text-xs pl-8 pr-3 py-1.5 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none focus:border-stone-400"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Dropdown Filters with Category */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-stone-100 text-xs">
              {/* Category Filter (Shop / Warehouse / Field / Nursery) */}
              <div>
                <label className="text-[10px] font-bold text-stone-500 block mb-0.5">WORKER TYPE</label>
                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value as any)}
                  className="w-full p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-bold text-stone-800 outline-none"
                >
                  <option value="ALL">All Worker Types</option>
                  <option value="Shop Worker">🛒 Shop Workers</option>
                  <option value="Warehouse Worker">📦 Warehouse Workers</option>
                  <option value="Field & Landscape">🌿 Field & Landscape</option>
                  <option value="Polyhouse & Nursery">🌱 Polyhouse & Nursery</option>
                  <option value="Supervisor / Staff">👔 Supervisor / Staff</option>
                </select>
              </div>

              {/* Employee Filter */}
              <div>
                <label className="text-[10px] font-bold text-stone-500 block mb-0.5">EMPLOYEE</label>
                <select
                  value={selectedEmployeeFilter}
                  onChange={(e) => setSelectedEmployeeFilter(e.target.value)}
                  className="w-full p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-medium text-stone-800 outline-none"
                >
                  <option value="ALL">All Employees ({employees.length})</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.name}>
                      {emp.name} ({emp.category})
                    </option>
                  ))}
                </select>
              </div>

              {/* Project / Workplace Filter */}
              <div>
                <label className="text-[10px] font-bold text-stone-500 block mb-0.5">PROJECT / SITE</label>
                <select
                  value={selectedProjectFilter}
                  onChange={(e) => setSelectedProjectFilter(e.target.value)}
                  className="w-full p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-medium text-stone-800 outline-none"
                >
                  <option value="ALL">All Workplaces ({projects.length})</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Shift Filter */}
              <div>
                <label className="text-[10px] font-bold text-stone-500 block mb-0.5">SHIFT TYPE</label>
                <select
                  value={selectedShiftFilter}
                  onChange={(e) => setSelectedShiftFilter(e.target.value as any)}
                  className="w-full p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-medium text-stone-800 outline-none"
                >
                  <option value="ALL">All Shifts</option>
                  <option value="Morning Shift">Morning Shift</option>
                  <option value="Full Day Shift">Full Day Shift</option>
                  <option value="Half Day">Half Day</option>
                  <option value="Hourly">Hourly</option>
                </select>
              </div>

              {/* Payment Type */}
              <div>
                <label className="text-[10px] font-bold text-stone-500 block mb-0.5">PAYMENT TYPE</label>
                <select
                  value={selectedPaymentTypeFilter}
                  onChange={(e) => setSelectedPaymentTypeFilter(e.target.value as any)}
                  className="w-full p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-medium text-stone-800 outline-none"
                >
                  <option value="ALL">All Types</option>
                  <option value="Daily Wages">Daily Wages</option>
                  <option value="Full Day Salary">Full Day Salary</option>
                </select>
              </div>

              {/* Payment Status */}
              <div>
                <label className="text-[10px] font-bold text-stone-500 block mb-0.5">PAYMENT STATUS</label>
                <select
                  value={selectedStatusFilter}
                  onChange={(e) => setSelectedStatusFilter(e.target.value as any)}
                  className="w-full p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs font-medium text-stone-800 outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Paid">Paid (Settled)</option>
                  <option value="Partial">Partial (Advance)</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-[24px] border border-[#ebe4d8] shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#faf7f2] border-b border-[#ebe4d8] text-[11px] font-bold text-[#6b655e] sticky top-0 z-10 select-none">
                  <tr>
                    <th className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => toggleSort('employeeName')}
                        className="flex items-center gap-1 hover:text-[#1e1e24]"
                      >
                        <span>Worker</span>
                        <ArrowUpDown className="w-3 h-3 text-stone-400" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('attendanceDate')}
                        className="flex items-center gap-1 hover:text-[#1e1e24]"
                      >
                        <span>Date &amp; Shift</span>
                        <ArrowUpDown className="w-3 h-3 text-stone-400" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Overtime</th>
                    <th className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('salaryAmount')}
                        className="flex items-center gap-1 ml-auto hover:text-[#1e1e24]"
                      >
                        <span>Wage (₹)</span>
                        <ArrowUpDown className="w-3 h-3 text-stone-400" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('balanceSalary')}
                        className="flex items-center gap-1 ml-auto hover:text-[#1e1e24]"
                      >
                        <span>Balance</span>
                        <ArrowUpDown className="w-3 h-3 text-stone-400" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3 min-w-[165px]">Notes</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f4efe8]">
                  {paginatedRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-stone-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Users className="w-8 h-8 opacity-40 text-stone-400" />
                          <span className="text-xs font-semibold">
                            No attendance records matching filter criteria.
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setDateFilterPreset('all');
                              setSelectedCategoryFilter('ALL');
                              setSelectedEmployeeFilter('ALL');
                              setSelectedProjectFilter('ALL');
                              setSelectedShiftFilter('ALL');
                              setSelectedPaymentTypeFilter('ALL');
                              setSelectedStatusFilter('ALL');
                              setSearchQuery('');
                            }}
                            className="text-xs font-bold text-amber-900 underline"
                          >
                            Reset filters
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedRecords.map((r) => {
                      const statusState: 'Present' | 'Half-Day' | 'Absent' = !r.present
                        ? 'Absent'
                        : r.shiftType === 'Half Day'
                        ? 'Half-Day'
                        : 'Present';
                      const nextStateLabel =
                        statusState === 'Present'
                          ? 'Half-Day'
                          : statusState === 'Half-Day'
                          ? 'Absent'
                          : 'Present';
                      const emp = employees.find(
                        (e) =>
                          e.name.trim().toLowerCase() === r.employeeName.trim().toLowerCase()
                      );
                      const fullRate = getEffectiveDailyRate(r, emp);
                      const otHours = r.present ? Math.max(0, r.overtimeHours || 0) : 0;
                      const otRate = getWorkerOvertimeRate(r, emp, fullRate);
                      const otPay =
                        r.present && otHours > 0
                          ? r.overtimePay ?? Math.round(otHours * otRate)
                          : 0;

                      return (
                        <tr
                          key={r.id}
                          className={`hover:bg-[#faf7f2]/80 transition-colors ${
                            !r.present ? 'opacity-65 bg-stone-50/50' : ''
                          }`}
                        >
                          {/* Worker + Category & Site */}
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] text-xs font-bold flex items-center justify-center shrink-0">
                                {r.employeeName.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-[#1e1e24] truncate">
                                  {r.employeeName}
                                </div>
                                <div className="text-[10px] text-[#78716c] truncate max-w-[190px]">
                                  {r.workerCategory || 'Field Staff'} · {r.projectName}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Date & Shift */}
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              <span className="text-[11px] font-semibold text-[#484440]">
                                {formatDateDisplay(r.attendanceDate)}
                              </span>
                              <CustomSelect
                                value={r.shiftType}
                                onChange={(val) => {
                                  const nextShift = val as ShiftType;
                                  setRecords((prev) =>
                                    prev.map((rec) => {
                                      if (rec.id !== r.id) return rec;
                                      const recEmp = employees.find(
                                        (e) =>
                                          e.name.trim().toLowerCase() ===
                                          rec.employeeName.trim().toLowerCase()
                                      );
                                      const recFullRate = getEffectiveDailyRate(rec, recEmp);
                                      const recOtHours = rec.present
                                        ? Math.max(0, rec.overtimeHours || 0)
                                        : 0;
                                      const recOtRate = getWorkerOvertimeRate(
                                        rec,
                                        recEmp,
                                        recFullRate
                                      );
                                      const recOtPay =
                                        rec.present && recOtHours > 0
                                          ? Math.round(recOtHours * recOtRate)
                                          : 0;
                                      const baseShiftSalary = !rec.present
                                        ? 0
                                        : nextShift === 'Half Day'
                                        ? Math.round(recFullRate / 2)
                                        : recFullRate;
                                      const nextSalary = rec.present
                                        ? baseShiftSalary + recOtPay
                                        : 0;
                                      const recomputed = computeFinancials(
                                        nextSalary,
                                        rec.advanceAmount,
                                        rec.paidAmount,
                                        rec.present
                                      );
                                      return {
                                        ...rec,
                                        shiftType: nextShift,
                                        basePay: recFullRate,
                                        overtimePay: recOtPay > 0 ? recOtPay : undefined,
                                        ...recomputed,
                                      };
                                    })
                                  );
                                }}
                                header="Select Shift"
                                options={[
                                  { value: 'Full Day Shift', label: 'Full Day' },
                                  { value: 'Half Day', label: 'Half Day' },
                                  { value: 'Morning Shift', label: 'Morning Shift' },
                                  { value: 'Hourly', label: 'Hourly' },
                                ]}
                                className="w-32"
                              />
                              {r.present && r.shiftType === 'Hourly' && (
                                <div className="flex items-center gap-1 text-[10px]">
                                  <input
                                    type="time"
                                    value={r.checkInTime || '09:00'}
                                    onChange={(e) => {
                                      const checkIn = e.target.value;
                                      const checkOut = r.checkOutTime || '18:00';
                                      const [inH, inM] = checkIn.split(':').map(Number);
                                      const [outH, outM] = checkOut.split(':').map(Number);
                                      const hrs = Math.max(
                                        0,
                                        Number(((outH * 60 + outM - (inH * 60 + inM)) / 60).toFixed(1))
                                      );
                                      setRecords((prev) =>
                                        prev.map((rec) =>
                                          rec.id === r.id
                                            ? {
                                                ...rec,
                                                checkInTime: checkIn,
                                                checkOutTime: checkOut,
                                                workedHours: hrs,
                                              }
                                            : rec
                                        )
                                      );
                                    }}
                                    className="px-1 py-0.5 rounded border border-[#ece5db] bg-white text-[10px] font-mono outline-none"
                                    title="Check-In Time"
                                  />
                                  <span className="text-stone-400">–</span>
                                  <input
                                    type="time"
                                    value={r.checkOutTime || '18:00'}
                                    onChange={(e) => {
                                      const checkOut = e.target.value;
                                      const checkIn = r.checkInTime || '09:00';
                                      const [inH, inM] = checkIn.split(':').map(Number);
                                      const [outH, outM] = checkOut.split(':').map(Number);
                                      const hrs = Math.max(
                                        0,
                                        Number(((outH * 60 + outM - (inH * 60 + inM)) / 60).toFixed(1))
                                      );
                                      setRecords((prev) =>
                                        prev.map((rec) =>
                                          rec.id === r.id
                                            ? {
                                                ...rec,
                                                checkInTime: checkIn,
                                                checkOutTime: checkOut,
                                                workedHours: hrs,
                                              }
                                            : rec
                                        )
                                      );
                                    }}
                                    className="px-1 py-0.5 rounded border border-[#ece5db] bg-white text-[10px] font-mono outline-none"
                                    title="Check-Out Time"
                                  />
                                  <span className="text-emerald-700 font-bold">
                                    {r.workedHours ?? 9}h
                                  </span>
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Clickable 3-State Status Toggle */}
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleTogglePresent(r.id)}
                              title={`Status: ${statusState} — Click to switch to ${nextStateLabel}`}
                              aria-label={`Attendance status ${statusState} for ${r.employeeName}. Click to switch to ${nextStateLabel}.`}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black transition-all cursor-pointer active:scale-95 ${
                                statusState === 'Present'
                                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 hover:bg-emerald-200'
                                  : statusState === 'Half-Day'
                                  ? 'bg-[#fbf3e1] text-[#7c4a03] border border-[#f0c775] hover:bg-[#f7e7c2]'
                                  : 'bg-[#fdecef] text-[#881d38] border border-[#f6cad3] hover:bg-[#fadce2]'
                              }`}
                            >
                              {statusState === 'Present' && (
                                <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                              )}
                              {statusState === 'Half-Day' && (
                                <Clock3 className="w-3 h-3 text-[#b45309] shrink-0" />
                              )}
                              {statusState === 'Absent' && (
                                <UserX className="w-3 h-3 text-[#9b2c43] shrink-0" />
                              )}
                              <span>{statusState}</span>
                            </button>
                          </td>

                          {/* Optional Overtime Hours */}
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex flex-col items-end gap-0.5">
                              <div className="inline-flex items-center justify-end gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.5"
                                  disabled={!r.present}
                                  value={r.present ? r.overtimeHours ?? '' : ''}
                                  placeholder="0"
                                  onChange={(e) => handleOvertimeHoursChange(r.id, e.target.value)}
                                  aria-label={`Overtime hours for ${r.employeeName}`}
                                  title={`Optional overtime hours (adds ${formatRupee(
                                    otRate
                                  )}/hr to daily wage)`}
                                  className="w-13 text-right font-bold text-xs px-1.5 py-1 bg-[#faf7f2] focus:bg-white border border-[#ece5db] focus:border-[#c9b99f] rounded-lg outline-none text-[#1e1e24] placeholder:text-stone-400 tabular-nums disabled:opacity-50"
                                />
                                <span className="text-[10px] text-[#78716c]">h</span>
                              </div>
                              {r.present && otHours > 0 && (
                                <span className="text-[10px] font-bold text-[#7c4a03] tabular-nums">
                                  +{formatRupee(otPay)}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Wage (₹) + Pay Type + Advance */}
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex flex-col items-end gap-0.5">
                              <div className="inline-flex items-center justify-end">
                                <span className="text-stone-400 text-xs mr-0.5 font-bold">₹</span>
                                <input
                                  type="number"
                                  disabled={!r.present}
                                  value={r.present ? r.salaryAmount : 0}
                                  onChange={(e) => handleInlineSalaryChange(r.id, e.target.value)}
                                  title="Edit salary rate directly"
                                  className="w-16 text-right font-black text-xs px-1.5 py-1 bg-[#faf7f2] focus:bg-white border border-[#ece5db] focus:border-[#c9b99f] rounded-lg outline-none text-[#1e1e24] tabular-nums disabled:opacity-50"
                                />
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-[#78716c]">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePaymentType(r.id)}
                                  className="hover:text-[#1e1e24] underline decoration-dotted"
                                  title="Click to toggle pay type"
                                >
                                  {r.paymentType === 'Daily Wages' ? 'Daily' : 'Full Salary'}
                                </button>
                                {r.advanceAmount > 0 && (
                                  <span className="tabular-nums">
                                    · Adv {formatRupee(r.advanceAmount)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Balance & Payment Status */}
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <div className="font-black text-xs tabular-nums text-[#1e1e24]">
                              <span
                                className={
                                  r.balanceSalary > 0 ? 'text-amber-700' : 'text-emerald-700'
                                }
                              >
                                {formatRupee(r.balanceSalary)}
                              </span>
                            </div>
                            <div
                              className={`text-[10px] font-bold ${
                                r.paymentStatus === 'Paid'
                                  ? 'text-emerald-700'
                                  : r.paymentStatus === 'Partial'
                                  ? 'text-sky-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {r.paymentStatus}
                            </div>
                          </td>

                          {/* Supervisor Notes */}
                          <td className="py-2.5 px-3 min-w-[165px]">
                            <input
                              type="text"
                              value={r.notes ?? ''}
                              onChange={(e) => handleInlineNotesChange(r.id, e.target.value)}
                              onBlur={() => handleInlineNotesBlur(r.id)}
                              placeholder="Add note..."
                              aria-label={`Supervisor notes for ${r.employeeName}`}
                              className="w-full px-2.5 py-1 text-[11px] bg-[#faf7f2]/80 hover:bg-white focus:bg-white border border-[#ece5db] focus:border-[#c9b99f] rounded-lg outline-none text-[#1e1e24] placeholder:text-stone-400 transition-colors"
                            />
                          </td>

                          {/* Actions */}
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {r.balanceSalary > 0 && r.present && (
                                <button
                                  type="button"
                                  onClick={() => openPaymentModal(r)}
                                  className={MINT_PILL_BTN}
                                >
                                  Settle
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditAttendanceModal(r)}
                                className={EDIT_CIRCLE_BTN}
                                title="Edit attendance"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => promptDeleteAttendance(r)}
                                className={DELETE_CIRCLE_BTN}
                                title="Delete attendance"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-2.5 bg-[#faf7f2] border-t border-[#ebe4d8] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6b655e]">
              <div className="flex items-center gap-2">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-[#ece5db] rounded-lg px-2 py-0.5 text-xs font-bold text-[#1e1e24] outline-none"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <span>
                  {sortedRecords.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
                  {Math.min(currentPage * pageSize, sortedRecords.length)} of {sortedRecords.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1 rounded-lg border border-[#ece5db] bg-white disabled:opacity-40 hover:bg-stone-50"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-bold px-2 text-[#1e1e24] tabular-nums">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1 rounded-lg border border-[#ece5db] bg-white disabled:opacity-40 hover:bg-stone-50"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. TAB 2: Dynamic Employees & Staff Directory (Shop, Warehouse & Field) */}
      {activeTab === 'workers' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4.5 rounded-[26px] border border-[#ebe4d8] shadow-2xs">
            <div>
              <h2 className="text-sm font-extrabold text-[#1e1e24]">
                Dynamic Staff Directory ({employees.length} Active Workers)
              </h2>
              <p className="text-xs text-[#6b655e]">
                Manage Shop workers, Warehouse loaders, Field landscapers &amp; nursery staff with customizable daily wage rates
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => openAddEmployeeModal('Shop Worker')}
                className="px-3.5 py-1.5 rounded-full bg-[#fbf3e1] hover:bg-[#f9edd3] text-[#5e481b] text-xs font-bold border border-[#f0e0be] flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Shop Worker</span>
              </button>
              <button
                onClick={() => openAddEmployeeModal('Warehouse Worker')}
                className="px-3.5 py-1.5 rounded-full bg-[#eef5fc] hover:bg-[#e3effa] text-[#1d4870] text-xs font-bold border border-[#d0e2f4] flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Warehouse Worker</span>
              </button>
              <button
                onClick={() => openAddEmployeeModal('Field & Landscape')}
                className={`${DARK_CTA_PILL} flex items-center gap-1`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Employee</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {employees.map((emp) => (
              <div
                key={emp.id}
                className="bg-white p-5 rounded-[22px] border border-[#ebe4d8] hover:border-[#d8cebe] shadow-2xs space-y-3 relative group transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] font-bold text-sm flex items-center justify-center shrink-0">
                      {emp.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#1e1e24]">{emp.name}</h3>
                      <span className="text-[11px] text-[#6b655e] line-clamp-1">{emp.roleTitle}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditEmployeeModal(emp)}
                      className={EDIT_CIRCLE_BTN}
                      title="Edit worker"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteEmployee(emp.id, emp.name)}
                      className={DELETE_CIRCLE_BTN}
                      title="Delete worker"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getCategoryBadge(
                      emp.category
                    )}`}
                  >
                    {emp.category === 'Shop Worker' && <Store className="w-3 h-3" />}
                    {emp.category === 'Warehouse Worker' && <Warehouse className="w-3 h-3" />}
                    {emp.category === 'Field & Landscape' && <Trees className="w-3 h-3" />}
                    <span>{emp.category}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#faf7f2] border border-[#ebe4d8] text-stone-600 truncate max-w-[180px]">
                    <MapPin className="w-2.5 h-2.5 opacity-60 shrink-0" />
                    <span className="truncate">{emp.defaultProject}</span>
                  </span>
                </div>

                <div className="pt-2 border-t border-[#ebe4d8]/70 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-stone-400 font-bold uppercase block">Default Wage Rate</span>
                    <span className="font-black text-sm text-[#1e1e24] tabular-nums">{formatRupee(emp.defaultRate)} / day</span>
                  </div>
                  {emp.phone && (
                    <div className="text-right">
                      <span className="text-[10px] text-stone-400 font-bold uppercase block">Contact</span>
                      <span className="text-[11px] font-bold text-stone-600 flex items-center gap-1">
                        <Phone className="w-2.5 h-2.5 text-stone-400" />
                        <span>{emp.phone}</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. TAB 3: Dynamic Projects & Workplaces Directory */}
      {activeTab === 'projects_dir' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4.5 rounded-[26px] border border-[#ebe4d8] shadow-2xs">
            <div>
              <h2 className="text-sm font-extrabold text-[#1e1e24]">
                Projects &amp; Workplaces Directory ({projects.length} Sites)
              </h2>
              <p className="text-xs text-[#6b655e]">
                Landscaping client sites, retail garden shops, and central distribution warehouses
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => openAddProjectModal('Retail Shop')}
                className="px-3.5 py-1.5 rounded-full bg-[#fbf3e1] hover:bg-[#f9edd3] text-[#5e481b] text-xs font-bold border border-[#f0e0be] flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Retail Shop</span>
              </button>
              <button
                onClick={() => openAddProjectModal('Warehouse')}
                className="px-3.5 py-1.5 rounded-full bg-[#eef5fc] hover:bg-[#e3effa] text-[#1d4870] text-xs font-bold border border-[#d0e2f4] flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Warehouse</span>
              </button>
              <button
                onClick={() => openAddProjectModal('Landscaping Site')}
                className={`${DARK_CTA_PILL} flex items-center gap-1`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Project Site</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((proj) => (
              <div
                key={proj.id}
                className="bg-white p-5 rounded-[22px] border border-[#ebe4d8] hover:border-[#d8cebe] shadow-2xs space-y-3 relative group transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ${
                        proj.type === 'Retail Shop'
                          ? 'bg-[#fbf3e1] border-[#f0e0be] text-[#6b5122]'
                          : proj.type === 'Warehouse'
                          ? 'bg-[#eef5fc] border-[#d0e2f4] text-[#1d4870]'
                          : 'bg-[#e9f7ee] border-[#bee2cc] text-[#1d5235]'
                      }`}
                    >
                      {proj.type === 'Retail Shop' && <Store className="w-5 h-5" />}
                      {proj.type === 'Warehouse' && <Warehouse className="w-5 h-5" />}
                      {proj.type === 'Landscaping Site' && <Trees className="w-5 h-5" />}
                      {proj.type === 'Nursery Mother Bed' && <Building2 className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#1e1e24] line-clamp-1">{proj.name}</h3>
                      <span className="text-[11px] font-bold text-[#6b655e] uppercase">{proj.type}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditProjectModal(proj)}
                      className={EDIT_CIRCLE_BTN}
                      title="Edit project"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteProject(proj.id, proj.name)}
                      className={DELETE_CIRCLE_BTN}
                      title="Delete project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-stone-600 bg-[#fdfbf8] p-2.5 rounded-2xl border border-[#ebe4d8] space-y-1">
                  <div className="flex items-center gap-1 text-[11px]">
                    <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
                    <span className="truncate">{proj.location || 'Site Location'}</span>
                  </div>
                  {proj.supervisor && (
                    <div className="text-[11px] text-stone-500">
                      Supervisor in-charge: <strong className="text-stone-800">{proj.supervisor}</strong>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#ebe4d8]/70 flex items-center justify-between text-xs">
                  <button
                    onClick={() => {
                      setSelectedProjectFilter(proj.name);
                      setLocalActiveTab('attendance');
                    }}
                    className="text-[#6b5122] font-bold hover:underline flex items-center gap-1 text-xs"
                  >
                    <span>View Muster Logs</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[10px] text-[#1d5235] font-bold bg-[#e9f7ee] border border-[#bee2cc] px-2.5 py-0.5 rounded-full">
                    Active Workplace
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. TAB 4: Project-Wise Labour Expenses (P&L Breakdown) */}
      {activeTab === 'projects_pl' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4.5 rounded-[26px] border border-[#ebe4d8] shadow-2xs">
            <div>
              <h2 className="text-sm font-extrabold text-[#1e1e24]">Project Labour Cost &amp; Profitability Breakdown</h2>
              <p className="text-xs text-[#6b655e]">
                Labour expenses calculated for each workplace with attendance man-days &amp; outstanding balances
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-[#6b655e]">Total Project Labour Cost</div>
              <div className="text-xl font-black text-[#1e1e24] tabular-nums">
                {formatRupee(projectSummary.reduce((s, p) => s + p.totalWages, 0))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projectSummary.map((proj) => {
              const paidPercent = proj.totalWages > 0 ? Math.round((proj.totalPaid / proj.totalWages) * 100) : 100;
              return (
                <div
                  key={proj.projectName}
                  className="bg-white p-5 rounded-[22px] border border-[#ebe4d8] shadow-2xs space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-[#1e1e24] line-clamp-1">{proj.projectName}</h3>
                        <span className="text-[10px] text-[#6b655e]">
                          {proj.employeeCount} Assigned Workers • {proj.manDays} Man-Days Logged
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-stone-500 font-medium">Payment Settlement</span>
                      <span className="font-bold text-stone-800 tabular-nums">{paidPercent}%</span>
                    </div>
                    <div className="w-full h-2 bg-[#faf7f2] border border-[#ebe4d8] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1d5235] rounded-full transition-all"
                        style={{ width: `${Math.min(100, paidPercent)}%` }}
                      />
                    </div>
                  </div>

                  {/* Financial Grid */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ebe4d8]/70 text-center">
                    <div className="bg-[#fdfbf8] border border-[#ebe4d8] p-2 rounded-xl">
                      <div className="text-[9px] font-bold text-[#6b655e] uppercase">Incurred Cost</div>
                      <div className="text-xs font-black text-[#1e1e24] mt-0.5 tabular-nums">{formatRupee(proj.totalWages)}</div>
                    </div>
                    <div className="bg-[#e9f7ee] border border-[#c3e6cf] p-2 rounded-xl">
                      <div className="text-[9px] font-bold text-[#1d5235] uppercase">Disbursed</div>
                      <div className="text-xs font-black text-[#122b1d] mt-0.5 tabular-nums">{formatRupee(proj.totalPaid)}</div>
                    </div>
                    <div className="bg-[#fdecef] border border-[#f6cad3] p-2 rounded-xl">
                      <div className="text-[9px] font-bold text-[#881d38] uppercase">Balance Due</div>
                      <div className="text-xs font-black text-[#3b0c18] mt-0.5 tabular-nums">{formatRupee(proj.balanceDue)}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      onClick={() => {
                        setSelectedProjectFilter(proj.projectName);
                        setLocalActiveTab('attendance');
                      }}
                      className="text-[#6b5122] font-bold hover:underline flex items-center gap-1"
                    >
                      <span>Filter Muster</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[10px] text-stone-400">P&amp;L Labour Component</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 8. TAB 5: Payment Settlement History Audit */}
      {activeTab === 'payments_log' && (
        <div className={SECTION_CARD}>
          <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#262422]">Labour Payment Settlements &amp; Advance Audit Trail</h2>
              <p className="text-xs text-stone-500">
                Complete verifiable history of advances, UPI GPay transfers, bank wires, and cash disbursements
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-stone-500">
              <History className="w-4 h-4" />
              <span>Immutable Settlement Ledger</span>
            </div>
          </div>

          <div className="divide-y divide-[#f4efe8]">
            {records
              .flatMap((r) =>
                (r.paymentHistory || []).map((p) => ({
                  ...p,
                  employeeName: r.employeeName,
                  workerCategory: r.workerCategory,
                  projectName: r.projectName,
                  recordId: r.id,
                }))
              )
              .sort((a, b) => (b.date + b.recordedAt).localeCompare(a.date + a.recordedAt))
              .map((log) => (
                <div key={log.id} className="py-3 flex items-center justify-between text-xs hover:bg-[#faf7f2] px-3 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        log.paymentMethod === 'GPay'
                          ? 'bg-sky-100 text-sky-800'
                          : log.paymentMethod === 'Bank Transfer'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {log.paymentMethod === 'GPay' ? (
                        <Smartphone className="w-4 h-4" />
                      ) : log.paymentMethod === 'Bank Transfer' ? (
                        <Landmark className="w-4 h-4" />
                      ) : (
                        <Coins className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-[#262422]">
                        {log.employeeName}{' '}
                        <span className="text-[10px] font-bold text-stone-400">({log.workerCategory || 'Field'})</span>
                        {' • '}
                        <span className="text-stone-500 font-normal">{log.projectName}</span>
                      </div>
                      <div className="text-[11px] text-stone-400">
                        {log.date} at {log.recordedAt} • {log.paymentType} via {log.paymentMethod}
                        {log.notes ? ` • ${log.notes}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-sm text-emerald-800">+ {formatRupee(log.amount)}</div>
                    <span className="text-[10px] font-bold text-stone-400 uppercase">Settled</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ================= MODALS ================= */}

      {/* Modal 1: Add Attendance Entry */}
      {showAddAttendanceModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <form
            onSubmit={handleAddAttendanceSubmit}
            className="bg-white rounded-[26px] border border-[#ebe4d8] p-4 sm:p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto space-y-4 shadow-xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center">
                  <Plus className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#262422]">Log Worker Attendance</h3>
              </div>
              <button type="button" onClick={() => setShowAddAttendanceModal(false)}>
                <X className="w-4 h-4 text-stone-400" />
              </button>
            </div>

            {/* Dynamic Employee Selection with Instant +Add Button */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-stone-500 uppercase">Worker / Employee</label>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddAttendanceModal(false);
                    openAddEmployeeModal();
                  }}
                  className="text-[11px] font-bold text-amber-900 hover:underline flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Worker</span>
                </button>
              </div>
              <select
                value={addSelectedEmployeeId}
                onChange={(e) => {
                  setAddSelectedEmployeeId(e.target.value);
                  const matched = employees.find((emp) => emp.id === e.target.value);
                  if (matched) {
                    setAddSalary(matched.defaultRate.toString());
                    setAddSelectedProjectId(matched.defaultProject);
                  }
                }}
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none font-bold"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} [{emp.category}] — ₹{emp.defaultRate}/day
                  </option>
                ))}
              </select>
            </div>

            {/* Dynamic Project Selection with Instant +Add Button */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-stone-500 uppercase">Project / Workplace</label>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddAttendanceModal(false);
                    openAddProjectModal();
                  }}
                  className="text-[11px] font-bold text-amber-900 hover:underline flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Project</span>
                </button>
              </div>
              <select
                value={addSelectedProjectId}
                onChange={(e) => setAddSelectedProjectId(e.target.value)}
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none font-medium"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name} ({p.type})
                  </option>
                ))}
              </select>
            </div>

            {/* Date & Shift */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Attendance Date</label>
                <input
                  type="date"
                  required
                  value={addDate}
                  onChange={(e) => setAddDate(e.target.value)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Shift Type</label>
                <select
                  value={addShift}
                  onChange={(e) => setAddShift(e.target.value as ShiftType)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
                >
                  <option value="Morning Shift">Morning Shift</option>
                  <option value="Full Day Shift">Full Day Shift</option>
                  <option value="Half Day">Half Day</option>
                  <option value="Hourly">Hourly</option>
                </select>
              </div>
            </div>

            {/* Pay Type, Salary, Overtime & Advance */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Pay Type</label>
                <select
                  value={addPayType}
                  onChange={(e) => setAddPayType(e.target.value as PaymentType)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl"
                >
                  <option value="Daily Wages">Daily Wages</option>
                  <option value="Full Day Salary">Full Day</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Base Wage (₹)</label>
                <input
                  type="number"
                  required
                  value={addSalary}
                  onChange={(e) => setAddSalary(e.target.value)}
                  placeholder="Rate"
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-black text-[#262422]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Overtime (hrs)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={addOvertimeHours}
                  onChange={(e) => setAddOvertimeHours(e.target.value)}
                  placeholder="0"
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold text-[#7c4a03]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Advance (₹)</label>
                <input
                  type="number"
                  value={addAdvance}
                  onChange={(e) => setAddAdvance(e.target.value)}
                  placeholder="0"
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold text-rose-700"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Work Notes</label>
              <input
                type="text"
                value={addNotes}
                onChange={(e) => setAddNotes(e.target.value)}
                placeholder="e.g. Counter sales, stock loading, garden soil prep..."
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowAddAttendanceModal(false)}
                className="px-3.5 py-2 text-xs text-stone-600 hover:text-stone-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4.5 py-2 text-xs bg-[#111115] text-white font-bold rounded-full hover:bg-black transition-colors"
              >
                Save Attendance
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Dynamic Employee Creation & Editing */}
      {showEmployeeModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEmployee}
            className="bg-white rounded-[26px] border border-[#ebe4d8] p-6 max-w-md w-full space-y-4 shadow-xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#262422]">
                  {editingEmployee ? 'Edit Staff Profile' : 'Add Dynamic Worker'}
                </h3>
              </div>
              <button type="button" onClick={() => setShowEmployeeModal(false)}>
                <X className="w-4 h-4 text-stone-400" />
              </button>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Full Name</label>
              <input
                type="text"
                required
                value={empFormName}
                onChange={(e) => setEmpFormName(e.target.value)}
                placeholder="e.g. Anand Sharma, Suresh Patel"
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Worker Category</label>
                <select
                  value={empFormCategory}
                  onChange={(e) => setEmpFormCategory(e.target.value as WorkerCategory)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
                >
                  <option value="Shop Worker">🛒 Shop Worker</option>
                  <option value="Warehouse Worker">📦 Warehouse Worker</option>
                  <option value="Field & Landscape">🌿 Field & Landscape</option>
                  <option value="Polyhouse & Nursery">🌱 Polyhouse & Nursery</option>
                  <option value="Supervisor / Staff">👔 Supervisor / Staff</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Default Daily Wage (₹)</label>
                <input
                  type="number"
                  required
                  value={empFormRate}
                  onChange={(e) => setEmpFormRate(e.target.value)}
                  placeholder="550"
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-black text-[#262422]"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Role / Job Title</label>
              <input
                type="text"
                required
                value={empFormRole}
                onChange={(e) => setEmpFormRole(e.target.value)}
                placeholder="e.g. Retail Counter Cashier, Heavy Truck Loader"
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Default Project / Workplace</label>
              <select
                value={empFormProject}
                onChange={(e) => setEmpFormProject(e.target.value)}
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name} ({p.type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Contact Phone (Optional)</label>
              <input
                type="text"
                value={empFormPhone}
                onChange={(e) => setEmpFormPhone(e.target.value)}
                placeholder="+91 98450 12345"
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowEmployeeModal(false)}
                className="px-3.5 py-2 text-xs text-stone-600 hover:text-stone-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4.5 py-2 text-xs bg-[#111115] text-white font-bold rounded-full hover:bg-black transition-colors"
              >
                {editingEmployee ? 'Save Changes' : 'Create Worker'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: Dynamic Project Creation & Editing */}
      {showProjectModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProject}
            className="bg-white rounded-[26px] border border-[#ebe4d8] p-6 max-w-md w-full space-y-4 shadow-xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center">
                  <FolderPlus className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#262422]">
                  {editingProject ? 'Edit Project / Workplace' : 'Add New Project / Site'}
                </h3>
              </div>
              <button type="button" onClick={() => setShowProjectModal(false)}>
                <X className="w-4 h-4 text-stone-400" />
              </button>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Project / Facility Name</label>
              <input
                type="text"
                required
                value={projFormName}
                onChange={(e) => setProjFormName(e.target.value)}
                placeholder="e.g. Garden Center Shop 2, West Logistics Hub"
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none font-bold"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Facility Type</label>
              <select
                value={projFormType}
                onChange={(e) => setProjFormType(e.target.value as ProjectType)}
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
              >
                <option value="Retail Shop">🛒 Retail Plant Shop</option>
                <option value="Warehouse">📦 Central Warehouse / Depot</option>
                <option value="Landscaping Site">🌿 Landscaping Client Site</option>
                <option value="Nursery Mother Bed">🌱 Nursery Mother Bed / Polyhouse</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Physical Address / Area</label>
              <input
                type="text"
                required
                value={projFormLocation}
                onChange={(e) => setProjFormLocation(e.target.value)}
                placeholder="e.g. Shop #22, Outer Ring Road"
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Supervisor In-Charge</label>
              <select
                value={projFormSupervisor}
                onChange={(e) => setProjFormSupervisor(e.target.value)}
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
              >
                <option value="">No supervisor assigned</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.name}>
                    {emp.name} ({emp.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowProjectModal(false)}
                className="px-3.5 py-2 text-xs text-stone-600 hover:text-stone-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4.5 py-2 text-xs bg-[#111115] text-white font-bold rounded-full hover:bg-black transition-colors"
              >
                {editingProject ? 'Save Changes' : 'Create Facility'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 4: Record Payment / Settle Balance */}
      {showPaymentModal && paymentTargetRecord && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRecordPaymentSubmit}
            className="bg-white rounded-[26px] border border-[#ebe4d8] p-6 max-w-sm w-full space-y-4 shadow-xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#262422]">Record Salary Payment</h3>
              </div>
              <button type="button" onClick={() => setShowPaymentModal(false)}>
                <X className="w-4 h-4 text-stone-400" />
              </button>
            </div>

            <div className="bg-[#faf7f2] p-3 rounded-2xl border border-[#ece5db] space-y-1">
              <div className="text-xs font-bold text-[#262422]">
                {paymentTargetRecord.employeeName}{' '}
                <span className="text-[10px] text-stone-500 font-normal">
                  ({paymentTargetRecord.workerCategory || 'Field'})
                </span>
              </div>
              <div className="text-[10px] text-stone-500">
                Site: {paymentTargetRecord.projectName} • Date: {paymentTargetRecord.attendanceDate}
              </div>
              <div className="flex items-center justify-between text-xs pt-1.5 border-t border-stone-200">
                <span className="text-stone-500">Pending Balance:</span>
                <span className="font-black text-amber-700">{formatRupee(paymentTargetRecord.balanceSalary)}</span>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Payment Amount (₹)</label>
              <input
                type="number"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="Amount"
                className="w-full text-base p-2.5 mt-1 bg-white border-2 border-emerald-400 rounded-xl outline-none font-black text-emerald-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Type</label>
                <select
                  value={payKind}
                  onChange={(e) => setPayKind(e.target.value as any)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
                >
                  <option value="Salary Settlement">Settlement</option>
                  <option value="Advance">Advance</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Payment Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
                >
                  <option value="Cash">Cash Drawer</option>
                  <option value="GPay">GPay / UPI</option>
                  <option value="Bank Transfer">Bank Transfer (NEFT)</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Notes / Reference</label>
              <input
                type="text"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder="Optional payment notes..."
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="px-3.5 py-2 text-xs text-stone-600 hover:text-stone-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4.5 py-2 text-xs bg-emerald-800 text-white font-bold rounded-xl hover:bg-emerald-900 transition-colors"
              >
                Record Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 5: Full Edit Attendance */}
      {showEditAttendanceModal && editingAttendanceRecord && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleEditAttendanceSubmit}
            className="bg-white rounded-[26px] border border-[#ebe4d8] p-4 sm:p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto space-y-4 shadow-xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-2.5">
              <div className="flex items-center gap-2">
                <Pencil className="w-4 h-4 text-amber-700" />
                <h3 className="text-sm font-bold text-[#262422]">Edit Attendance Muster</h3>
              </div>
              <button type="button" onClick={() => setShowEditAttendanceModal(false)}>
                <X className="w-4 h-4 text-stone-400" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Worker Name</label>
                <input
                  type="text"
                  required
                  value={editEmployeeName}
                  onChange={(e) => setEditEmployeeName(e.target.value)}
                  className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Worker Category</label>
                <select
                  value={editWorkerCategory}
                  onChange={(e) => setEditWorkerCategory(e.target.value as WorkerCategory)}
                  className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
                >
                  <option value="Shop Worker">🛒 Shop Worker</option>
                  <option value="Warehouse Worker">📦 Warehouse Worker</option>
                  <option value="Field & Landscape">🌿 Field & Landscape</option>
                  <option value="Polyhouse & Nursery">🌱 Polyhouse & Nursery</option>
                  <option value="Supervisor / Staff">👔 Supervisor / Staff</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Project / Workplace</label>
              <select
                value={editProjectName}
                onChange={(e) => setEditProjectName(e.target.value)}
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name} ({p.type})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Date</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Shift Type</label>
                <select
                  value={editShift}
                  onChange={(e) => setEditShift(e.target.value as ShiftType)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
                >
                  <option value="Morning Shift">Morning Shift</option>
                  <option value="Full Day Shift">Full Day Shift</option>
                  <option value="Half Day">Half Day</option>
                  <option value="Hourly">Hourly</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Pay Type</label>
                <select
                  value={editPayType}
                  onChange={(e) => setEditPayType(e.target.value as PaymentType)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl"
                >
                  <option value="Daily Wages">Daily Wages</option>
                  <option value="Full Day Salary">Full Day</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Base Wage (₹)</label>
                <input
                  type="number"
                  value={editSalary}
                  onChange={(e) => setEditSalary(e.target.value)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-black text-[#262422]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Overtime (hrs)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={editOvertimeHours}
                  onChange={(e) => setEditOvertimeHours(e.target.value)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold text-[#7c4a03]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Advance (₹)</label>
                <input
                  type="number"
                  value={editAdvance}
                  onChange={(e) => setEditAdvance(e.target.value)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold text-rose-700"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <label className="flex items-center gap-2 text-xs font-bold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editPresent}
                  onChange={(e) => setEditPresent(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 accent-emerald-600 cursor-pointer"
                />
                <span>Present for Duty</span>
              </label>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Notes</label>
              <input
                type="text"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full text-xs p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowEditAttendanceModal(false)}
                className="px-3.5 py-2 text-xs text-stone-600 hover:text-stone-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4.5 py-2 text-xs bg-[#111115] text-white font-bold rounded-full hover:bg-black transition-colors"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 6: Delete Confirmation Dialog */}
      {showDeleteConfirmModal && recordToDelete && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[26px] border border-[#ebe4d8] p-6 max-w-sm w-full space-y-4 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2 text-rose-700">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-bold">Confirm Deletion</h3>
            </div>

            <p className="text-xs text-stone-600">
              Are you sure you want to delete the attendance muster record for{' '}
              <strong className="text-stone-900">{recordToDelete.employeeName}</strong> on{' '}
              <span className="font-bold">{recordToDelete.attendanceDate}</span>?
            </p>

            {(recordToDelete.advanceAmount > 0 || recordToDelete.paidAmount > 0) && (
              <div className="bg-rose-50 p-3 rounded-2xl border border-rose-200 text-xs text-rose-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-700" />
                  <span>Settled Payments Warning</span>
                </div>
                <div>
                  This entry has{' '}
                  <strong>{formatRupee(recordToDelete.advanceAmount + recordToDelete.paidAmount)}</strong> in recorded
                  payments. Deleting this entry will remove it from the muster register.
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowDeleteConfirmModal(false)}
                className="px-3.5 py-2 text-xs text-stone-600 hover:text-stone-900 font-medium"
              >
                Keep Record
              </button>
              <button
                type="button"
                onClick={confirmDeleteAttendance}
                className="px-4.5 py-2 text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-colors"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 7: Daily Supervisor Attendance & Wages PDF Report */}
      {showSupervisorPdfModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleGenerateSupervisorPdf}
            className="bg-white rounded-[26px] border border-[#ebe4d8] p-6 max-w-lg w-full space-y-4 shadow-xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1e1e24]">
                    Supervisor Daily Attendance &amp; Wages PDF
                  </h3>
                  <p className="text-[11px] text-[#6b655e]">
                    Formatted A4 landscape muster report with shift totals &amp; sign-off block
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSupervisorPdfModal(false)}
                aria-label="Close Supervisor PDF dialog"
              >
                <X className="w-4 h-4 text-stone-400 hover:text-stone-700" />
              </button>
            </div>

            {/* Report Date & Site Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">
                  Muster Report Date
                </label>
                <input
                  type="date"
                  required
                  value={supPdfDate}
                  onChange={(e) => setSupPdfDate(e.target.value)}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold text-[#1e1e24]"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">
                  Site / Project Scope
                </label>
                <select
                  value={supPdfProject}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSupPdfProject(val);
                    const matched = projects.find((p) => p.name === val);
                    if (matched?.supervisor) {
                      setSupPdfSupervisorName(matched.supervisor);
                    }
                    if (val !== 'ALL') {
                      setSupPdfIncludeProjects(false);
                    } else {
                      setSupPdfIncludeProjects(true);
                    }
                  }}
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold text-[#1e1e24]"
                >
                  <option value="ALL">All Sites &amp; Facilities ({projects.length})</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live Preview Summary Strip */}
            <div className="rounded-2xl bg-[#faf7f2] border border-[#ebe4d8] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wide text-[#5e481b]">
                  Report Data Preview ({formatDateDisplay(supPdfDate, true)})
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    supervisorPdfStats.totalCount > 0
                      ? 'bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]'
                      : 'bg-amber-100 text-amber-900 border border-amber-300'
                  }`}
                >
                  {supervisorPdfStats.totalCount} Muster {supervisorPdfStats.totalCount === 1 ? 'Entry' : 'Entries'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="bg-white rounded-xl p-2 border border-[#ebe4d8]">
                  <div className="text-[9px] font-bold text-stone-400 uppercase">Present / Abs</div>
                  <div className="text-xs font-black text-[#1d5235] tabular-nums mt-0.5">
                    {supervisorPdfStats.presentCount} / {supervisorPdfStats.absentCount}
                  </div>
                </div>
                <div className="bg-white rounded-xl p-2 border border-[#ebe4d8]">
                  <div className="text-[9px] font-bold text-stone-400 uppercase">Hours</div>
                  <div className="text-xs font-black text-[#1e1e24] tabular-nums mt-0.5">
                    {supervisorPdfStats.totalHours}h
                  </div>
                </div>
                <div className="bg-white rounded-xl p-2 border border-[#ebe4d8]">
                  <div className="text-[9px] font-bold text-stone-400 uppercase">Daily Wages</div>
                  <div className="text-xs font-black text-[#1e1e24] tabular-nums mt-0.5">
                    {formatRupee(supervisorPdfStats.totalWages)}
                  </div>
                </div>
                <div className="bg-white rounded-xl p-2 border border-[#ebe4d8]">
                  <div className="text-[9px] font-bold text-stone-400 uppercase">Balance Due</div>
                  <div className="text-xs font-black text-amber-800 tabular-nums mt-0.5">
                    {formatRupee(supervisorPdfStats.totalBalance)}
                  </div>
                </div>
              </div>
            </div>

            {/* Supervisor Attribution & Site Notes */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">
                  Supervisor Name (For Sign-Off Block)
                </label>
                <input
                  type="text"
                  value={supPdfSupervisorName}
                  onChange={(e) => setSupPdfSupervisorName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">
                  Supervisor Observations / Handover Remarks (Optional)
                </label>
                <textarea
                  rows={2}
                  value={supPdfRemarks}
                  onChange={(e) => setSupPdfRemarks(e.target.value)}
                  placeholder="e.g. Turf laying completed in Sector B; material delivery verified; overtime approved for dispatch crew."
                  className="w-full p-2.5 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none resize-none"
                />
              </div>
            </div>

            {/* Report Sections Toggles */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-stone-500 uppercase">
                Included Documentation Sections
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="flex items-center gap-2 p-2 rounded-xl bg-[#faf7f2] border border-[#ebe4d8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={supPdfIncludeShifts}
                    onChange={(e) => setSupPdfIncludeShifts(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#1d5235]"
                  />
                  <span className="font-semibold text-[#262422]">Shift-Wise Hours &amp; Cost</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-xl bg-[#faf7f2] border border-[#ebe4d8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={supPdfIncludeProjects}
                    onChange={(e) => setSupPdfIncludeProjects(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#1d5235]"
                  />
                  <span className="font-semibold text-[#262422]">Project-Wise Summary</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-xl bg-[#faf7f2] border border-[#ebe4d8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={supPdfIncludeAbsent}
                    onChange={(e) => setSupPdfIncludeAbsent(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#1d5235]"
                  />
                  <span className="font-semibold text-[#262422]">Include Absent Workers</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-xl bg-[#faf7f2] border border-[#ebe4d8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={supPdfIncludeSignoff}
                    onChange={(e) => setSupPdfIncludeSignoff(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#1d5235]"
                  />
                  <span className="font-semibold text-[#262422]">Supervisor Sign-Off Block</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowSupervisorPdfModal(false)}
                className="px-3.5 py-2 text-xs text-stone-600 hover:text-stone-900 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`${DARK_CTA_PILL} flex items-center gap-1.5 px-5 py-2.5`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Supervisor PDF</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 8: Reset Today Confirmation */}
      {showResetTodayModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowResetTodayModal(false)}
        >
          <div
            className="bg-white rounded-[26px] border border-[#ebe4d8] shadow-xl w-full max-w-md p-5 space-y-4 animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#fdecef] border border-[#f6cad3] text-[#9b2c43] flex items-center justify-center shrink-0">
                  <RotateCcw className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1e1e24]">
                    Reset Today&apos;s Attendance?
                  </h3>
                  <p className="text-[11px] text-[#6b655e]">
                    {formatDateDisplay(todayStr, true)} · {todayRecordStats.todayCount} muster record(s)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetTodayModal(false)}
                aria-label="Close Reset Today confirmation"
              >
                <X className="w-4 h-4 text-stone-400 hover:text-stone-700" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#faf7f2] border border-[#ebe4d8] text-xs text-[#4b4640] space-y-1.5">
              <p>
                This will remove all <strong className="text-[#1e1e24]">{todayRecordStats.todayCount}</strong> attendance{' '}
                {todayRecordStats.todayCount === 1 ? 'entry' : 'entries'} logged for today ({todayRecordStats.todayPresentCount} present, {todayRecordStats.todayAbsentCount} absent) so you can re-mark or bulk copy from yesterday.
              </p>
              {todayRecordStats.todayPaidCount > 0 && (
                <p className="text-[#9b2c43] font-semibold">
                  Note: {todayRecordStats.todayPaidCount} of today&apos;s entries currently have recorded advances or wage settlements.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowResetTodayModal(false)}
                className={NEUTRAL_PILL_BTN}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResetToday}
                className="px-4 py-2 rounded-full bg-[#9b2c43] hover:bg-[#881d38] text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Today ({todayRecordStats.todayCount})</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
