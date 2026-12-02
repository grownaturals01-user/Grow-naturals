import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  Calendar,
  Plus,
  ArrowUpRight,
  ExternalLink,
  Sparkles,
  Package,
  X,
  Pencil,
  Trash2,
  Building2,
  Store,
  Warehouse,
  Trees,
  Check,
  Receipt,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatRupee, formatDateDisplay } from '../../utils/formatters';
import { requestAiExpenseCategorization } from '../../utils/expenseCategorizer';
import {
  PASTEL_KPI_THEMES,
  KPI_STRIP_WRAPPER,
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  DELETE_CIRCLE_BTN,
} from '../../utils/cardTheme';
import {
  LabourAttendanceRecord,
  EmployeeProfile,
  WorkLocationProject,
  STORAGE_LABOUR_KEY,
  STORAGE_DYNAMIC_EMPLOYEES_KEY,
  STORAGE_DYNAMIC_PROJECTS_KEY,
  INITIAL_LABOUR_RECORDS,
  INITIAL_EMPLOYEES,
  INITIAL_PROJECTS,
  getTodayDateStr,
} from '../../types/labour';

export interface MaterialUsageRecord {
  id: string;
  itemName: string;
  category: 'Fertilizer & Soil' | 'Irrigation Parts' | 'Sapling Bags & Trays' | 'Plant Nutrition' | 'Hardware & Tools';
  quantity: number;
  unit: string;
  zone: string;
  cost: number;
  time: string;
  date: string;
}

export interface PettyCashRecord {
  id: string;
  voucherNo: string;
  paidTo: string;
  purpose: string;
  category: 'Fuel & Diesel' | 'Worker Tea & Snacks' | 'Minor Hardware' | 'Delivery & Toll' | 'Misc Supplies';
  amount: number;
  time: string;
  date: string;
}

const STORAGE_MATERIALS_KEY = 'grow_naturals_daily_ops_materials_v2';
const STORAGE_PETTY_CASH_KEY = 'grow_naturals_daily_ops_petty_cash_v2';

const DEFAULT_MATERIALS: MaterialUsageRecord[] = [
  { id: 'mat-1', itemName: 'Organic Vermicompost', category: 'Fertilizer & Soil', quantity: 60, unit: 'kg', zone: 'Potting Shed B', cost: 1800, time: '07:30 AM', date: getTodayDateStr() },
  { id: 'mat-2', itemName: 'Coco Peat Compressed Bricks', category: 'Fertilizer & Soil', quantity: 20, unit: 'blocks', zone: 'Germination Trays', cost: 1200, time: '08:45 AM', date: getTodayDateStr() },
  { id: 'mat-3', itemName: 'Drip Micro-Tubes & Emitters', category: 'Irrigation Parts', quantity: 15, unit: 'pcs', zone: 'Polyhouse 2 Repair', cost: 650, time: '10:15 AM', date: getTodayDateStr() },
  { id: 'mat-4', itemName: 'Organic Neem Oil Bio-Spray', category: 'Plant Nutrition', quantity: 2, unit: 'liters', zone: 'Mother Plant Block', cost: 750, time: '11:00 AM', date: getTodayDateStr() },
  { id: 'mat-5', itemName: 'Poly Seedling Nursery Bags', category: 'Sapling Bags & Trays', quantity: 250, unit: 'bags', zone: 'Potting Bed 2', cost: 450, time: '01:30 PM', date: getTodayDateStr() },
];

const DEFAULT_PETTY_CASH: PettyCashRecord[] = [
  { id: 'pc-1', voucherNo: 'PC-2026-081', paidTo: 'Highway Fuels Pump', purpose: 'Tractor diesel refill & oil check', category: 'Fuel & Diesel', amount: 1200, time: '07:15 AM', date: getTodayDateStr() },
  { id: 'pc-2', voucherNo: 'PC-2026-082', paidTo: 'Murugan Tea Stall', purpose: 'Morning tea & biscuits for site hands', category: 'Worker Tea & Snacks', amount: 450, time: '10:00 AM', date: getTodayDateStr() },
  { id: 'pc-3', voucherNo: 'PC-2026-083', paidTo: 'City Hardware Mart', purpose: 'Binding wire, cable ties & hose clamps', category: 'Minor Hardware', amount: 300, time: '01:45 PM', date: getTodayDateStr() },
];

export const DailyOperationsSummaryWidget: React.FC = () => {
  const { setActiveTab, accounts, addTransaction } = useFinance();

  // Selected operational date (default today)
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateStr());
  const isToday = selectedDate === getTodayDateStr();

  // Active drawer section: 'none' | 'quick_attendance' | 'materials' | 'petty_cash'
  const [activeExpandedDetail, setActiveExpandedDetail] = useState<'none' | 'quick_attendance' | 'materials' | 'petty_cash'>('none');

  // Load dynamic employees and projects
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

  // Load shared labour records from persistent storage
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

  // Consumables & Petty Cash
  const [materialList, setMaterialList] = useState<MaterialUsageRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_MATERIALS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_MATERIALS;
  });

  const [pettyCashList, setPettyCashList] = useState<PettyCashRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PETTY_CASH_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_PETTY_CASH;
  });

  // Modals for Quick Add & Edit in Drawers
  const [showAddAttendanceModal, setShowAddAttendanceModal] = useState(false);
  const [showAddMaterialModal, setShowAddMaterialModal] = useState(false);
  const [showAddPettyCashModal, setShowAddPettyCashModal] = useState(false);

  const [editingAttendance, setEditingAttendance] = useState<LabourAttendanceRecord | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<MaterialUsageRecord | null>(null);
  const [editingPettyCash, setEditingPettyCash] = useState<PettyCashRecord | null>(null);

  // Form Fields - Add Attendance
  const [addEmpId, setAddEmpId] = useState(employees[0]?.id || '');
  const [addProjectId, setAddProjectId] = useState(projects[0]?.name || '');
  const [addShift, setAddShift] = useState<'Morning Shift' | 'Full Day Shift'>('Full Day Shift');
  const [addWage, setAddWage] = useState(employees[0]?.defaultRate?.toString() || '500');

  // Form Fields - Material
  const [matName, setMatName] = useState('');
  const [matCat, setMatCat] = useState<MaterialUsageRecord['category']>('Fertilizer & Soil');
  const [matQty, setMatQty] = useState('');
  const [matUnit, setMatUnit] = useState('kg');
  const [matCost, setMatCost] = useState('');
  const [matZone, setMatZone] = useState('Potting Shed B');
  const [isAiMatchingMat, setIsAiMatchingMat] = useState(false);
  const [matAiHint, setMatAiHint] = useState('');
  const matTouchedCatRef = useRef(false);

  // Form Fields - Petty Cash
  const [pcPaidTo, setPcPaidTo] = useState('');
  const [pcPurpose, setPcPurpose] = useState('');
  const [pcCategory, setPcCategory] = useState<PettyCashRecord['category']>('Worker Tea & Snacks');
  const [pcAmount, setPcAmount] = useState('');

  // Storage listener to keep in sync across tabs and pages
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_LABOUR_KEY && e.newValue) {
        try {
          setRecords(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
      if (e.key === STORAGE_DYNAMIC_EMPLOYEES_KEY && e.newValue) {
        try {
          setEmployees(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
      if (e.key === STORAGE_DYNAMIC_PROJECTS_KEY && e.newValue) {
        try {
          setProjects(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Save changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LABOUR_KEY, JSON.stringify(records));
      localStorage.setItem(STORAGE_MATERIALS_KEY, JSON.stringify(materialList));
      localStorage.setItem(STORAGE_PETTY_CASH_KEY, JSON.stringify(pettyCashList));
    } catch {
      // ignore
    }
  }, [records, materialList, pettyCashList]);

  // Daily records filtered by selected date
  const dayRecords = useMemo(() => {
    return records.filter((r) => r.attendanceDate === selectedDate);
  }, [records, selectedDate]);

  const dayMaterials = useMemo(() => {
    return materialList.filter((m) => m.date === selectedDate || !m.date);
  }, [materialList, selectedDate]);

  const dayPettyCash = useMemo(() => {
    return pettyCashList.filter((p) => p.date === selectedDate || !p.date);
  }, [pettyCashList, selectedDate]);

  // Metrics
  const metrics = useMemo(() => {
    const totalStaff = dayRecords.length > 0 ? dayRecords.length : employees.length;
    const presentCount = dayRecords.filter((r) => r.present).length;
    const absentCount = dayRecords.length > 0 ? dayRecords.filter((r) => !r.present).length : totalStaff - presentCount;

    const totalWagesEarned = dayRecords.reduce((sum, r) => sum + (r.present ? r.salaryAmount : 0), 0);
    const totalSalaryPaid = dayRecords.reduce((sum, r) => sum + (r.advanceAmount + r.paidAmount), 0);
    const pendingBalance = dayRecords.reduce((sum, r) => sum + (r.present ? r.balanceSalary : 0), 0);

    const morningCount = dayRecords.filter((r) => r.present && r.shiftType === 'Morning Shift').length;
    const fullDayCount = dayRecords.filter((r) => r.present && r.shiftType === 'Full Day Shift').length;

    const totalMaterialCost = dayMaterials.reduce((sum, m) => sum + m.cost, 0);
    const totalPettyCash = dayPettyCash.reduce((sum, p) => sum + p.amount, 0);
    const totalDailyOutlay = totalWagesEarned + totalMaterialCost + totalPettyCash;

    return {
      totalStaff,
      presentCount,
      absentCount,
      totalWagesEarned,
      totalSalaryPaid,
      pendingBalance,
      morningCount,
      fullDayCount,
      totalMaterialCost,
      totalPettyCash,
      totalDailyOutlay,
    };
  }, [dayRecords, dayMaterials, dayPettyCash, employees]);

  // Quick toggle presence
  const handleTogglePresent = (id: string) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const newPresent = !r.present;
        const defaultRate = employees.find((e) => e.name === r.employeeName)?.defaultRate || 500;
        const salary = newPresent ? (r.salaryAmount > 0 ? r.salaryAmount : defaultRate) : 0;
        const balance = Math.max(0, salary - r.advanceAmount - r.paidAmount);
        return {
          ...r,
          present: newPresent,
          salaryAmount: salary,
          balanceSalary: balance,
          paymentStatus: balance === 0 ? 'Paid' : (r.advanceAmount + r.paidAmount) > 0 ? 'Partial' : 'Pending',
        };
      })
    );
  };

  // Populate today's roster from staff directory if date is empty
  const handlePopulateDayRoster = () => {
    const existingNames = new Set(dayRecords.map((r) => r.employeeName));
    const newEntries: LabourAttendanceRecord[] = employees
      .filter((emp) => !existingNames.has(emp.name))
      .map((emp) => ({
        id: `lab-${Date.now()}-${emp.id}`,
        employeeName: emp.name,
        workerCategory: emp.category,
        projectName: emp.defaultProject,
        attendanceDate: selectedDate,
        present: true,
        shiftType: 'Full Day Shift',
        paymentType: 'Full Day Salary',
        salaryAmount: emp.defaultRate,
        advanceAmount: 0,
        paidAmount: 0,
        balanceSalary: emp.defaultRate,
        paymentStatus: 'Pending',
        paymentMethod: 'Cash',
        paymentHistory: [],
      }));

    setRecords((prev) => [...newEntries, ...prev]);
  };

  // Delete attendance worker
  const handleDeleteAttendance = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  // Quick Add Worker Submit
  const handleAddWorkerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((x) => x.id === addEmpId);
    if (!emp) return;

    const rateNum = parseFloat(addWage) || emp.defaultRate || 500;
    const newEntry: LabourAttendanceRecord = {
      id: `lab-${Date.now()}`,
      employeeName: emp.name,
      workerCategory: emp.category,
      projectName: addProjectId || emp.defaultProject,
      attendanceDate: selectedDate,
      present: true,
      shiftType: addShift,
      paymentType: 'Full Day Salary',
      salaryAmount: rateNum,
      advanceAmount: 0,
      paidAmount: 0,
      balanceSalary: rateNum,
      paymentStatus: 'Pending',
      paymentMethod: 'Cash',
      paymentHistory: [],
    };

    setRecords((prev) => [newEntry, ...prev]);
    setShowAddAttendanceModal(false);
  };

  const runAiMatchMaterial = async (nameText: string, signal?: AbortSignal, forceApply = false) => {
    const trimmed = nameText.trim();
    if (trimmed.length < 3) return;
    setIsAiMatchingMat(true);
    try {
      const materialOptions: MaterialUsageRecord['category'][] = [
        'Fertilizer & Soil',
        'Irrigation Parts',
        'Sapling Bags & Trays',
        'Plant Nutrition',
        'Hardware & Tools',
      ];
      const suggestion = await requestAiExpenseCategorization({
        description: trimmed,
        amount: parseFloat(matCost) || 0,
        availableCategories: [
          {
            name: 'Operations',
            subcategories: ['Material Costs', 'Site Tools', 'Daily Wages', 'Petty Cash', 'Logistics'],
          },
        ],
        availableProjects: projects.map((p) => ({
          name: p.name,
          type: p.type,
          location: p.location,
        })),
        availableMaterialCategories: materialOptions,
        signal,
      });

      if (signal?.aborted) return;

      if (
        (forceApply || !matTouchedCatRef.current) &&
        suggestion.suggestedMaterialCategory &&
        materialOptions.includes(suggestion.suggestedMaterialCategory as MaterialUsageRecord['category'])
      ) {
        setMatCat(suggestion.suggestedMaterialCategory as MaterialUsageRecord['category']);
      }
      if ((forceApply || !matTouchedCatRef.current) && suggestion.suggestedProject) {
        setMatZone(suggestion.suggestedProject);
      }

      const parts = [
        suggestion.suggestedMaterialCategory,
        suggestion.suggestedProject,
      ].filter(Boolean);
      setMatAiHint(parts.length > 0 ? `AI matched: ${parts.join(' · ')}` : '');
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setMatAiHint('');
      }
    } finally {
      if (!signal?.aborted) {
        setIsAiMatchingMat(false);
      }
    }
  };

  useEffect(() => {
    if (!showAddMaterialModal) {
      matTouchedCatRef.current = false;
      setMatAiHint('');
      setIsAiMatchingMat(false);
      return;
    }
    const trimmed = matName.trim();
    if (trimmed.length < 4 || matTouchedCatRef.current) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      runAiMatchMaterial(trimmed, controller.signal, false);
    }, 700);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [matName, showAddMaterialModal]);

  // Material Add & CRUD Handlers
  const handleAddMaterialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matName.trim()) return;
    const costNum = parseFloat(matCost) || 0;

    const newMat: MaterialUsageRecord = {
      id: `mat-${Date.now()}`,
      itemName: matName.trim(),
      category: matCat,
      quantity: parseFloat(matQty) || 1,
      unit: matUnit,
      zone: matZone.trim() || 'Nursery Yard',
      cost: costNum,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: selectedDate,
    };

    setMaterialList((prev) => [newMat, ...prev]);

    // Record into Finance ledger
    if (costNum > 0) {
      try {
        const cashAcc = accounts.find((a) => a.accountType === 'cash') || accounts[0];
        const matchedProject = projects.find(
          (p) => p.name.toLowerCase() === newMat.zone.toLowerCase()
        );
        addTransaction({
          date: selectedDate,
          type: 'expense',
          amount: costNum,
          accountId: cashAcc?.id || 'cash-drawer',
          category: 'Operations',
          subcategory: 'Material Costs',
          description: `Material Used: ${newMat.itemName} (${newMat.quantity} ${newMat.unit})`,
          paidTo: 'Site Supplier',
          paymentMethod: 'cash',
          expenseNature: 'business',
          materialCategory: newMat.category,
          projectName: matchedProject?.name,
        });
      } catch {
        // ignore
      }
    }

    setMatName('');
    setMatQty('');
    setMatCost('');
    setMatAiHint('');
    matTouchedCatRef.current = false;
    setShowAddMaterialModal(false);
  };

  const handleDeleteMaterial = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setMaterialList((prev) => prev.filter((m) => m.id !== id));
  };

  // Petty Cash Add & CRUD Handlers
  const handleAddPettyCashSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pcPaidTo.trim() || !pcPurpose.trim()) return;
    const amountNum = parseFloat(pcAmount) || 0;

    const newPc: PettyCashRecord = {
      id: `pc-${Date.now()}`,
      voucherNo: `PC-${Date.now().toString().slice(-4)}`,
      paidTo: pcPaidTo.trim(),
      purpose: pcPurpose.trim(),
      category: pcCategory,
      amount: amountNum,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: selectedDate,
    };

    setPettyCashList((prev) => [newPc, ...prev]);

    // Record into Finance ledger
    if (amountNum > 0) {
      try {
        const cashAcc = accounts.find((a) => a.accountType === 'cash') || accounts[0];
        addTransaction({
          date: selectedDate,
          type: 'expense',
          amount: amountNum,
          accountId: cashAcc?.id || 'cash-drawer',
          category: 'Operations',
          subcategory: 'Petty Cash',
          description: `Petty Cash: ${newPc.purpose} (Paid to ${newPc.paidTo})`,
          paidTo: newPc.paidTo,
          paymentMethod: 'cash',
          expenseNature: 'business',
        });
      } catch {
        // ignore
      }
    }

    setPcPaidTo('');
    setPcPurpose('');
    setPcAmount('');
    setShowAddPettyCashModal(false);
  };

  const handleDeletePettyCash = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPettyCashList((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-5 font-sans transition-all">
      {/* 1. Sleek Minimal Header */}
      <div className={`${SECTION_CARD} !space-y-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">Daily Operations Summary</h2>
              <span className={`hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${PASTEL_KPI_THEMES.mint.pill} items-center gap-1`}>
                <Sparkles className="w-3 h-3" />
                <span>{isToday ? 'Today' : formatDateDisplay(selectedDate)}</span>
              </span>
            </div>
            <p className="text-xs text-[#6b655e]">
              Labour attendance, payroll commitments, consumables &amp; daily petty cash
            </p>
          </div>
        </div>

        {/* Date Selector & Primary Action Button to Open Separate Dedicated Page */}
        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <div className="flex items-center gap-1.5 bg-[#faf7f2] px-3 py-1.5 rounded-full border border-[#ebe4d8]">
            <Calendar className="w-3.5 h-3.5 text-[#6b655e]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs font-bold text-[#1e1e24] bg-transparent outline-none cursor-pointer"
            />
          </div>

          {/* DEDICATED BUTTON TO OPEN SEPARATE LABOUR ATTENDANCE PAGE */}
          <button
            type="button"
            onClick={() => setActiveTab('labour-attendance')}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5 cursor-pointer`}
            title="Open Labour Attendance Management Page"
          >
            <span>Labour Management Page</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#fbf3e1]" />
          </button>
        </div>
      </div>

      {/* 2. Six Soft Pastel Overview Cards inside Layer 1 White Container */}
      <div className={KPI_STRIP_WRAPPER}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Card 1: Staff Attendance (cream) */}
          <div
            onClick={() => setActiveExpandedDetail(activeExpandedDetail === 'quick_attendance' ? 'none' : 'quick_attendance')}
            className={`cursor-pointer ${PASTEL_KPI_THEMES.cream.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
          >
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.cream.iconCircle} flex items-center justify-center`}>
                <UserCheck className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.cream.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.cream.title}`}>Staff Attendance</div>
              <div className={`text-2xl font-extrabold tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.cream.value}`}>
                {metrics.presentCount}{' '}
                <span className="text-xs font-semibold opacity-70">/ {metrics.totalStaff}</span>
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.cream.sub}`}>
                {metrics.morningCount} Morning · {metrics.fullDayCount} Full Day
              </div>
            </div>
          </div>

          {/* Card 2: Total Daily Wages (mint) */}
          <div
            onClick={() => setActiveTab('labour-attendance')}
            className={`cursor-pointer ${PASTEL_KPI_THEMES.mint.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
          >
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.mint.iconCircle} flex items-center justify-center`}>
                <Briefcase className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.mint.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.mint.title}`}>Total Daily Wages</div>
              <div className={`text-2xl font-extrabold tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.mint.value}`}>
                {formatRupee(metrics.totalWagesEarned)}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.mint.sub}`}>
                {formatRupee(metrics.totalSalaryPaid)} disbursed
              </div>
            </div>
          </div>

          {/* Card 3: Pending Salary Balance (rose) */}
          <div
            onClick={() => setActiveTab('labour-attendance')}
            className={`cursor-pointer ${PASTEL_KPI_THEMES.rose.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
          >
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.rose.iconCircle} flex items-center justify-center`}>
                <AlertCircle className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.rose.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.rose.title}`}>Pending Salary Due</div>
              <div className={`text-2xl font-extrabold tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.rose.value}`}>
                {formatRupee(metrics.pendingBalance)}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.rose.sub}`}>
                unpaid wage balance
              </div>
            </div>
          </div>

          {/* Card 4: Materials Consumed (sky) */}
          <div
            onClick={() => setActiveExpandedDetail(activeExpandedDetail === 'materials' ? 'none' : 'materials')}
            className={`cursor-pointer ${PASTEL_KPI_THEMES.sky.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
          >
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.sky.iconCircle} flex items-center justify-center`}>
                <Package className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.sky.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.sky.title}`}>Material Usage</div>
              <div className={`text-2xl font-extrabold tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.sky.value}`}>
                {formatRupee(metrics.totalMaterialCost)}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.sky.sub}`}>
                {dayMaterials.length} items logged
              </div>
            </div>
          </div>

          {/* Card 5: Petty Cash Spent (lavender) */}
          <div
            onClick={() => setActiveExpandedDetail(activeExpandedDetail === 'petty_cash' ? 'none' : 'petty_cash')}
            className={`cursor-pointer ${PASTEL_KPI_THEMES.lavender.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
          >
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.lavender.iconCircle} flex items-center justify-center`}>
                <Coins className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.lavender.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.lavender.title}`}>Petty Cash Spent</div>
              <div className={`text-2xl font-extrabold tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.lavender.value}`}>
                {formatRupee(metrics.totalPettyCash)}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.lavender.sub}`}>
                {dayPettyCash.length} vouchers issued
              </div>
            </div>
          </div>

          {/* Card 6: Total Operational Outlay (peach) */}
          <div
            onClick={() => setActiveTab('labour-attendance')}
            className={`cursor-pointer ${PASTEL_KPI_THEMES.peach.card} p-4 rounded-[20px] flex flex-col justify-between gap-2.5 transition-colors`}
          >
            <div className="flex items-center justify-between">
              <div className={`w-8 h-8 rounded-full ${PASTEL_KPI_THEMES.peach.iconCircle} flex items-center justify-center`}>
                <Building2 className="w-4 h-4" />
              </div>
              <ArrowUpRight className={`w-3.5 h-3.5 ${PASTEL_KPI_THEMES.peach.arrow}`} />
            </div>
            <div>
              <div className={`text-xs font-bold ${PASTEL_KPI_THEMES.peach.title}`}>Daily Outlay Total</div>
              <div className={`text-2xl font-extrabold tabular-nums mt-0.5 ${PASTEL_KPI_THEMES.peach.value}`}>
                {formatRupee(metrics.totalDailyOutlay)}
              </div>
              <div className={`text-[11px] mt-0.5 truncate ${PASTEL_KPI_THEMES.peach.sub}`}>
                wages, soil &amp; site cash
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Quick Drawer: Attendance Roster Preview */}
      {activeExpandedDetail === 'quick_attendance' && (
        <div className={`${SECTION_CARD} animate-in fade-in duration-150`}>
          <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-2.5 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#1d5235]" />
              <span className="text-xs font-extrabold text-[#1e1e24]">
                Staff Attendance Snapshot ({metrics.presentCount} Present / {metrics.totalStaff} Total)
              </span>
            </div>
            <div className="flex items-center gap-2">
              {dayRecords.length === 0 && (
                <button
                  type="button"
                  onClick={handlePopulateDayRoster}
                  className="px-3 py-1 text-xs font-bold bg-[#e9f7ee] hover:bg-[#ddf3e5] border border-[#bee2cc] text-[#1d5235] rounded-full flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Load Staff Roster ({employees.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAddAttendanceModal(true)}
                className="px-3 py-1 text-xs font-bold bg-[#111115] hover:bg-black text-white rounded-full flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Mark Worker</span>
              </button>
              <button
                onClick={() => setActiveTab('labour-attendance')}
                className="px-3 py-1 text-xs font-bold bg-[#fbf3e1] hover:bg-[#f9edd3] border border-[#f0e0be] text-[#5e481b] rounded-full flex items-center gap-1"
              >
                <span>Full Muster Page</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
              <button
                onClick={() => setActiveExpandedDetail('none')}
                className="text-[#6b655e] hover:text-[#1e1e24] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {dayRecords.length === 0 ? (
            <div className="py-8 text-center text-[#6b655e] space-y-2">
              <Users className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-xs font-medium">No attendance records logged for {formatDateDisplay(selectedDate)} yet.</p>
              <button
                onClick={handlePopulateDayRoster}
                className={`${DARK_CTA_PILL} inline-flex items-center gap-1.5`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Populate Today&apos;s Muster from Staff Directory ({employees.length} Workers)</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {dayRecords.map((worker) => (
                <div
                  key={worker.id}
                  onClick={() => handleTogglePresent(worker.id)}
                  className={`${SUB_CARD} !p-3 flex items-center justify-between cursor-pointer ${
                    !worker.present ? 'opacity-60' : ''
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-xs font-extrabold text-[#1e1e24] truncate flex items-center gap-1.5">
                      <span>{worker.employeeName}</span>
                      <span className={`${PASTEL_KPI_THEMES.cream.pill} text-[9px] px-1.5 py-0.5 rounded-full font-bold`}>
                        {worker.workerCategory || 'Field'}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#6b655e] truncate">
                      {worker.shiftType} · {worker.projectName}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-extrabold text-[#1e1e24] tabular-nums">{formatRupee(worker.salaryAmount)}</div>
                      <span className={`text-[9px] font-bold ${worker.present ? 'text-[#1d5235]' : 'text-[#6b655e]'}`}>
                        {worker.present ? 'Present' : 'Absent'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteAttendance(worker.id, e)}
                      title="Delete entry"
                      className={DELETE_CIRCLE_BTN}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Quick Drawer: Consumables with Add, Edit, Delete */}
      {activeExpandedDetail === 'materials' && (
        <div className={`${SECTION_CARD} animate-in fade-in duration-150`}>
          <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-2.5 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-[#1d4d7a]" />
              <span className="text-xs font-extrabold text-[#1e1e24]">
                Consumables Depleted ({dayMaterials.length} items · {formatRupee(metrics.totalMaterialCost)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddMaterialModal(true)}
                className={`${DARK_CTA_PILL} !py-1 !px-3 flex items-center gap-1`}
              >
                <Plus className="w-3 h-3" />
                <span>Log Material</span>
              </button>
              <button
                onClick={() => setActiveExpandedDetail('none')}
                className="text-[#6b655e] hover:text-[#1e1e24] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {dayMaterials.map((m) => (
              <div
                key={m.id}
                className={`${SUB_CARD} !p-3 flex items-center justify-between`}
              >
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-extrabold text-[#1e1e24] truncate">{m.itemName}</div>
                  <div className="text-[10px] text-[#6b655e] truncate">
                    {m.quantity} {m.unit} · {m.zone}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-xs font-extrabold text-[#1d4870] tabular-nums">{formatRupee(m.cost)}</div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteMaterial(m.id, e)}
                    className={DELETE_CIRCLE_BTN}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Quick Drawer: Petty Cash with Add, Edit, Delete */}
      {activeExpandedDetail === 'petty_cash' && (
        <div className={`${SECTION_CARD} animate-in fade-in duration-150`}>
          <div className="flex items-center justify-between border-b border-[#ebe4d8] pb-2.5 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#482a82]" />
              <span className="text-xs font-extrabold text-[#1e1e24]">
                Petty Cash Vouchers ({dayPettyCash.length} vouchers · {formatRupee(metrics.totalPettyCash)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddPettyCashModal(true)}
                className={`${DARK_CTA_PILL} !py-1 !px-3 flex items-center gap-1`}
              >
                <Plus className="w-3 h-3" />
                <span>Issue Voucher</span>
              </button>
              <button
                onClick={() => setActiveExpandedDetail('none')}
                className="text-[#6b655e] hover:text-[#1e1e24] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {dayPettyCash.map((p) => (
              <div
                key={p.id}
                className={`${SUB_CARD} !p-3 flex items-center justify-between`}
              >
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-extrabold text-[#1e1e24] truncate">{p.purpose}</div>
                  <div className="text-[10px] text-[#6b655e] truncate">
                    {p.voucherNo} · {p.paidTo}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-xs font-extrabold text-[#881d38] tabular-nums">- {formatRupee(p.amount)}</div>
                  <button
                    type="button"
                    onClick={(e) => handleDeletePettyCash(p.id, e)}
                    className={DELETE_CIRCLE_BTN}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= MODALS ================= */}

      {/* Modal 1: Quick Add Worker to Today's Muster */}
      {showAddAttendanceModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddWorkerSubmit}
            className="bg-white rounded-3xl p-5 max-w-sm w-full space-y-3 shadow-xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-800" />
                <span className="text-xs font-bold text-[#262422]">Add Worker to Daily Muster</span>
              </div>
              <button type="button" onClick={() => setShowAddAttendanceModal(false)}>
                <X className="w-4 h-4 text-stone-400" />
              </button>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Worker / Employee</label>
              <select
                value={addEmpId}
                onChange={(e) => {
                  setAddEmpId(e.target.value);
                  const matched = employees.find((emp) => emp.id === e.target.value);
                  if (matched) {
                    setAddWage(matched.defaultRate.toString());
                    setAddProjectId(matched.defaultProject);
                  }
                }}
                className="w-full text-xs p-2 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none font-bold"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} [{emp.category}]
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-stone-500 uppercase">Workplace / Project</label>
              <select
                value={addProjectId}
                onChange={(e) => setAddProjectId(e.target.value)}
                className="w-full text-xs p-2 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Shift</label>
                <select
                  value={addShift}
                  onChange={(e) => setAddShift(e.target.value as any)}
                  className="w-full p-2 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
                >
                  <option value="Morning Shift">Morning</option>
                  <option value="Full Day Shift">Full Day</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Wage (₹)</label>
                <input
                  type="number"
                  value={addWage}
                  onChange={(e) => setAddWage(e.target.value)}
                  className="w-full p-2 mt-1 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-black text-[#262422]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowAddAttendanceModal(false)}
                className="px-3 py-1.5 text-xs text-stone-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-[#111115] hover:bg-black text-white font-bold rounded-full transition-colors"
              >
                Add to Muster
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Log Material Usage */}
      {showAddMaterialModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddMaterialSubmit}
            className="bg-white rounded-3xl p-5 max-w-sm w-full space-y-3 shadow-xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-2">
              <span className="text-xs font-bold text-[#262422]">Log Consumable / Material</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isAiMatchingMat || matName.trim().length < 3}
                  onClick={() => {
                    matTouchedCatRef.current = false;
                    runAiMatchMaterial(matName, undefined, true);
                  }}
                  className="px-2.5 py-1 rounded-full bg-[#111115] hover:bg-black text-white text-[10px] font-bold flex items-center gap-1 disabled:opacity-40 whitespace-nowrap"
                >
                  {isAiMatchingMat ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  <span>AI Match</span>
                </button>
                <button type="button" onClick={() => setShowAddMaterialModal(false)}>
                  <X className="w-4 h-4 text-stone-400" />
                </button>
              </div>
            </div>
            <input
              type="text"
              required
              value={matName}
              onChange={(e) => setMatName(e.target.value)}
              placeholder="Material Name (e.g. Vermicompost, Drip Pipes for Villa)"
              className="w-full text-xs p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
            />
            {matAiHint && (
              <div className="text-[10px] font-semibold text-[#5e481b] bg-[#fbf3e1] border border-[#f0e0be] px-2.5 py-1 rounded-full flex items-center gap-1">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>{matAiHint}</span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Category</label>
                <select
                  value={matCat}
                  onChange={(e) => {
                    matTouchedCatRef.current = true;
                    setMatCat(e.target.value as any);
                  }}
                  className="w-full p-2 mt-0.5 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs"
                >
                  <option value="Fertilizer & Soil">Fertilizer & Soil</option>
                  <option value="Irrigation Parts">Irrigation Parts</option>
                  <option value="Sapling Bags & Trays">Sapling Bags & Trays</option>
                  <option value="Plant Nutrition">Plant Nutrition</option>
                  <option value="Hardware & Tools">Hardware & Tools</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-stone-500 uppercase">Zone / Project</label>
                <input
                  type="text"
                  list="gn-material-zones"
                  value={matZone}
                  onChange={(e) => {
                    matTouchedCatRef.current = true;
                    setMatZone(e.target.value);
                  }}
                  placeholder="Zone or Project"
                  className="w-full p-2 mt-0.5 bg-[#faf7f2] border border-[#ece5db] rounded-xl text-xs"
                />
                <datalist id="gn-material-zones">
                  <option value="Potting Shed B" />
                  <option value="Germination Trays" />
                  <option value="Polyhouse 2 Repair" />
                  <option value="Mother Plant Block" />
                  {projects.map((p) => (
                    <option key={p.id} value={p.name} />
                  ))}
                </datalist>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <input
                type="number"
                value={matQty}
                onChange={(e) => setMatQty(e.target.value)}
                placeholder="Qty"
                className="p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl"
              />
              <input
                type="text"
                value={matUnit}
                onChange={(e) => setMatUnit(e.target.value)}
                placeholder="kg / pcs"
                className="p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl"
              />
              <input
                type="number"
                required
                value={matCost}
                onChange={(e) => setMatCost(e.target.value)}
                placeholder="Cost (₹)"
                className="p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowAddMaterialModal(false)}
                className="px-3 py-1.5 text-xs text-stone-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs bg-blue-900 text-white font-bold rounded-xl"
              >
                Record Material
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: Issue Petty Cash Voucher */}
      {showAddPettyCashModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddPettyCashSubmit}
            className="bg-white rounded-3xl p-5 max-w-sm w-full space-y-3 shadow-xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-[#f4efe8] pb-2">
              <span className="text-xs font-bold text-[#262422]">Issue Petty Cash Voucher</span>
              <button type="button" onClick={() => setShowAddPettyCashModal(false)}>
                <X className="w-4 h-4 text-stone-400" />
              </button>
            </div>
            <input
              type="text"
              required
              value={pcPaidTo}
              onChange={(e) => setPcPaidTo(e.target.value)}
              placeholder="Paid To / Vendor Name"
              className="w-full text-xs p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
            />
            <input
              type="text"
              required
              value={pcPurpose}
              onChange={(e) => setPcPurpose(e.target.value)}
              placeholder="Expense Purpose (e.g. Tractor Diesel, Worker Tea)"
              className="w-full text-xs p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl outline-none"
            />
            <div className="grid grid-cols-2 gap-2 text-xs">
              <select
                value={pcCategory}
                onChange={(e) => setPcCategory(e.target.value as any)}
                className="p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl"
              >
                <option value="Fuel & Diesel">Fuel & Diesel</option>
                <option value="Worker Tea & Snacks">Tea & Snacks</option>
                <option value="Minor Hardware">Minor Hardware</option>
                <option value="Delivery & Toll">Delivery & Toll</option>
                <option value="Misc Supplies">Misc Supplies</option>
              </select>
              <input
                type="number"
                required
                value={pcAmount}
                onChange={(e) => setPcAmount(e.target.value)}
                placeholder="Amount (₹)"
                className="p-2 bg-[#faf7f2] border border-[#ece5db] rounded-xl font-black text-rose-700"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#f4efe8]">
              <button
                type="button"
                onClick={() => setShowAddPettyCashModal(false)}
                className="px-3 py-1.5 text-xs text-stone-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs bg-purple-900 text-white font-bold rounded-xl"
              >
                Disburse Cash
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
