import React, { useState, useMemo, useEffect } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { useFeedback } from '../../context/FeedbackContext';
import { calculateDailyLogTotal, formatCurrency } from '../../utils/calculations';
import { DateRangePicker, DateRange, DateRangePreset } from '../common/DateRangePicker';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import {
  User,
  Coffee,
  Utensils,
  Fuel,
  Truck,
  Wrench,
  Search,
  ArrowLeft,
  Filter,
  Calendar,
  CalendarDays,
  Download,
  Plus,
  Coins,
  TrendingUp,
  Package,
  PackageCheck,
  Zap,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sun,
  CloudRain,
  SlidersHorizontal,
  X,
  FileSpreadsheet,
  CheckCircle2,
  Trash2,
  Eye,
  Building2,
  Sparkles,
  MapPin,
  Clock,
  ExternalLink,
  Printer,
  Camera,
  Image as ImageIcon,
  Upload,
  Check,
  AlertCircle
} from 'lucide-react';
import { DailyOperationLog, DailyExpenseItem, DailyMaterialUsed, ProjectMilestone } from '../../types/landscaping';

type ViewMode = 'cards' | 'table';
type CategoryFilter = 'all' | 'wages' | 'supervisor' | 'tea' | 'food' | 'fuel' | 'tempo' | 'materials';

export const DailyLedgerView: React.FC = () => {
  const {
    projects,
    setCurrentView,
    selectProject,
    currency,
    addDailyOperationLog,
    updateDailyOperationLog,
    deleteDailyOperationLog,
    updateMilestoneStatus,
    addProjectDocument,
  } = useProjects();
  const { confirmAction, showToast } = useFeedback();

  // Filters state
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');

  // Date Range state
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: '',
    endDate: '',
  });

  // Formatted Timeframe label for summary cards
  const getTimeframeDisplayLabel = () => {
    if (dateRange.startDate && dateRange.endDate) {
      if (dateRange.startDate === dateRange.endDate) return dateRange.startDate;
      return `${dateRange.startDate} to ${dateRange.endDate}`;
    }
    if (dateRange.startDate) return `From ${dateRange.startDate}`;
    if (dateRange.endDate) return `Until ${dateRange.endDate}`;
    return 'All Recorded Dates';
  };

  // Modal inspection & creation state
  const [inspectingEntry, setInspectingEntry] = useState<{
    projectId: string;
    projectCode: string;
    projectTitle: string;
    log: DailyOperationLog;
  } | null>(null);

  const [exportSuccessMessage, setExportSuccessMessage] = useState<string | null>(null);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  const [showAddLogModal, setShowAddLogModal] = useState(false);
  const [newLogProjectId, setNewLogProjectId] = useState(projects[0]?.id || '');
  const [newLogDate, setNewLogDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newLogWeather, setNewLogWeather] = useState<DailyOperationLog['weather']>('Sunny & Clear');
  const [newLogSkilledCount, setNewLogSkilledCount] = useState(2);
  const [newLogSkilledWage, setNewLogSkilledWage] = useState(950);
  const [newLogUnskilledCount, setNewLogUnskilledCount] = useState(4);
  const [newLogUnskilledWage, setNewLogUnskilledWage] = useState(650);
  const [newLogContractTeam, setNewLogContractTeam] = useState('');
  const [newLogContractAmt, setNewLogContractAmt] = useState(0);
  const [newLogSupervisorSalary, setNewLogSupervisorSalary] = useState(1200);
  const [newLogTeaSnacks, setNewLogTeaSnacks] = useState(300);
  const [newLogFoodMeals, setNewLogFoodMeals] = useState(650);
  const [newLogFuelDiesel, setNewLogFuelDiesel] = useState(0);
  const [newLogLocalTempo, setNewLogLocalTempo] = useState(0);
  const [newLogConsumables, setNewLogConsumables] = useState(0);
  const [newLogMiscExp, setNewLogMiscExp] = useState(0);
  const [newLogMaterialName, setNewLogMaterialName] = useState('');
  const [newLogMaterialQty, setNewLogMaterialQty] = useState(1);
  const [newLogMaterialUnit, setNewLogMaterialUnit] = useState('Nos');
  const [newLogMaterialVal, setNewLogMaterialVal] = useState(0);
  const [newLogSummary, setNewLogSummary] = useState('');
  const [newLogTask1, setNewLogTask1] = useState('');
  const [newLogTask2, setNewLogTask2] = useState('');
  const [newLogPhotos, setNewLogPhotos] = useState<string[]>([]);
  const [selectedMilestoneUpdates, setSelectedMilestoneUpdates] = useState<Record<string, {
    status: 'Pending' | 'In Progress' | 'Completed';
    progressPercent: number;
    remarksNote: string;
  }>>({});

  // Quick Actions Fast Entry State
  const [quickEntryMode, setQuickEntryMode] = useState<'material' | 'petty-cash'>('material');
  const [quickSiteId, setQuickSiteId] = useState(projects[0]?.id || '');
  const [quickMatName, setQuickMatName] = useState('');
  const [quickMatQty, setQuickMatQty] = useState('1');
  const [quickMatUnit, setQuickMatUnit] = useState('Bags');
  const [quickMatVal, setQuickMatVal] = useState('');
  const [quickPcCategory, setQuickPcCategory] = useState<DailyExpenseItem['category']>('Tea & Snacks');
  const [quickPcDesc, setQuickPcDesc] = useState('');
  const [quickPcAmount, setQuickPcAmount] = useState('');

  // Sync quick site id when project filter changes
  useEffect(() => {
    if (selectedProjectId && selectedProjectId !== 'all') {
      setQuickSiteId(selectedProjectId);
    }
  }, [selectedProjectId]);

  // Collect all daily logs across projects
  const allLogs = useMemo(() => {
    const list: Array<{
      projectId: string;
      projectCode: string;
      projectTitle: string;
      clientName: string;
      siteAddress: string;
      log: DailyOperationLog;
    }> = [];

    projects.forEach(p => {
      (p.step5DailyOperations || []).forEach(log => {
        list.push({
          projectId: p.id,
          projectCode: p.code,
          projectTitle: p.title,
          clientName: p.step1Enquiry?.clientName || 'Private Client',
          siteAddress: p.step1Enquiry?.siteAddress || '',
          log,
        });
      });
    });

    // Sort by date descending
    list.sort((a, b) => new Date(b.log.date).getTime() - new Date(a.log.date).getTime());
    return list;
  }, [projects]);

  // Compute overall min and max dates available in dataset for the picker bounds
  const { datasetMinDate, datasetMaxDate } = useMemo(() => {
    if (allLogs.length === 0) return { datasetMinDate: undefined, datasetMaxDate: undefined };
    const dates = allLogs.map(l => l.log.date).filter(Boolean);
    dates.sort();
    return {
      datasetMinDate: dates[0],
      datasetMaxDate: dates[dates.length - 1],
    };
  }, [allLogs]);

  // Filter logs by project, date range, search query, and category
  const filteredLogs = useMemo(() => {
    return allLogs.filter(entry => {
      // 1. Project filter
      if (selectedProjectId !== 'all' && entry.projectId !== selectedProjectId) {
        return false;
      }

      // 2. Date Range filter
      if (dateRange.startDate && entry.log.date < dateRange.startDate) {
        return false;
      }
      if (dateRange.endDate && entry.log.date > dateRange.endDate) {
        return false;
      }

      // 3. Search query filter
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchTitle = entry.projectTitle.toLowerCase().includes(query);
        const matchCode = entry.projectCode.toLowerCase().includes(query);
        const matchSummary = (entry.log.workSummary || '').toLowerCase().includes(query);
        const matchDate = entry.log.date.includes(query);
        const matchTasks = (entry.log.completedTasks || []).some(t => t.toLowerCase().includes(query));
        const matchClient = entry.clientName.toLowerCase().includes(query);
        if (!matchTitle && !matchCode && !matchSummary && !matchDate && !matchTasks && !matchClient) {
          return false;
        }
      }

      // 4. Category filter
      if (selectedCategory !== 'all') {
        const calc = calculateDailyLogTotal(entry.log);
        if (selectedCategory === 'wages' && calc.labourCost <= 0) return false;
        if (selectedCategory === 'supervisor' && calc.supervisorCost <= 0) return false;
        if (selectedCategory === 'materials' && calc.materialsCost <= 0) return false;

        const hasCategoryExp = (catName: string) =>
          (entry.log.expenses || []).some((e: any) => e.category === catName && Number(e.amount) > 0);

        if (selectedCategory === 'tea' && !hasCategoryExp('Tea & Snacks')) return false;
        if (selectedCategory === 'food' && !hasCategoryExp('Food & Meals')) return false;
        if (selectedCategory === 'fuel' && !hasCategoryExp('Fuel & Diesel')) return false;
        if (selectedCategory === 'tempo' && !hasCategoryExp('Local Tempo / Transport')) return false;
      }

      return true;
    });
  }, [allLogs, selectedProjectId, dateRange, searchTerm, selectedCategory]);

  // Aggregate Metrics over the filtered logs
  const metrics = useMemo(() => {
    let totalWages = 0;
    let totalSupervisor = 0;
    let totalTea = 0;
    let totalFood = 0;
    let totalFuel = 0;
    let totalTempo = 0;
    let totalConsumables = 0;
    let totalMisc = 0;
    let totalMaterials = 0;
    let totalSkilledDays = 0;
    let totalUnskilledDays = 0;

    filteredLogs.forEach(entry => {
      const calc = calculateDailyLogTotal(entry.log);
      totalWages += calc.labourCost;
      totalSupervisor += calc.supervisorCost;
      totalMaterials += calc.materialsCost;

      totalSkilledDays += Number(entry.log.workers?.skilledWorkersCount || 0);
      totalUnskilledDays += Number(entry.log.workers?.unskilledWorkersCount || 0);

      (entry.log.expenses || []).forEach((exp: any) => {
        const amt = Number(exp.amount) || 0;
        switch (exp.category) {
          case 'Tea & Snacks':
            totalTea += amt;
            break;
          case 'Food & Meals':
            totalFood += amt;
            break;
          case 'Fuel & Diesel':
            totalFuel += amt;
            break;
          case 'Local Tempo / Transport':
            totalTempo += amt;
            break;
          case 'Consumables & Tools':
            totalConsumables += amt;
            break;
          default:
            totalMisc += amt;
            break;
        }
      });
    });

    const grandTotal =
      totalWages +
      totalSupervisor +
      totalTea +
      totalFood +
      totalFuel +
      totalTempo +
      totalConsumables +
      totalMisc +
      totalMaterials;

    const totalPettyCash = totalTea + totalFood + totalFuel + totalTempo + totalConsumables + totalMisc;
    const totalCrewShifts = totalSkilledDays + totalUnskilledDays;

    return {
      totalWages,
      totalSupervisor,
      totalTea,
      totalFood,
      totalFuel,
      totalTempo,
      totalConsumables,
      totalMisc,
      totalMaterials,
      totalPettyCash,
      grandTotal,
      totalSkilledDays,
      totalUnskilledDays,
      totalCrewShifts,
    };
  }, [filteredLogs]);

  // Daily Summary: Automatically calculates Materials & Petty Cash expenditures from current filtered entries
  const dailySummary = useMemo(() => {
    let materialsTotal = 0;
    let pettyCashTotal = 0;
    let materialsCount = 0;
    let pettyCashCount = 0;

    const materialsList: Array<{ name: string; qty: string; amount: number; site: string }> = [];
    const pettyCashCategoryMap: Record<string, { count: number; amount: number }> = {
      'Tea & Snacks': { count: 0, amount: 0 },
      'Food & Meals': { count: 0, amount: 0 },
      'Fuel & Diesel': { count: 0, amount: 0 },
      'Local Tempo / Transport': { count: 0, amount: 0 },
      'Consumables & Tools': { count: 0, amount: 0 },
      'Miscellaneous': { count: 0, amount: 0 },
    };

    filteredLogs.forEach(entry => {
      // Materials
      (entry.log.materialsUsed || []).forEach(m => {
        const amt = Number(m.approxValue) || 0;
        materialsTotal += amt;
        materialsCount += 1;
        materialsList.push({
          name: m.materialName,
          qty: `${m.quantityUsed} ${m.unit}`,
          amount: amt,
          site: entry.projectCode,
        });
      });

      // Petty Cash
      (entry.log.expenses || []).forEach(e => {
        const amt = Number(e.amount) || 0;
        pettyCashTotal += amt;
        pettyCashCount += 1;
        if (!pettyCashCategoryMap[e.category]) {
          pettyCashCategoryMap[e.category] = { count: 0, amount: 0 };
        }
        pettyCashCategoryMap[e.category].count += 1;
        pettyCashCategoryMap[e.category].amount += amt;
      });
    });

    const totalExpenditure = materialsTotal + pettyCashTotal;

    return {
      materialsTotal,
      materialsCount,
      materialsList,
      pettyCashTotal,
      pettyCashCount,
      pettyCashCategoryMap,
      totalExpenditure,
    };
  }, [filteredLogs]);

    // CSV Export for Accounting Records
  const handleExportCsv = () => {
    if (filteredLogs.length === 0) return;

    const headers = [
      'Record Date',
      'Site Code',
      'Project Title',
      'Client Name',
      'Site Address',
      'Weather Condition',
      'Skilled Workers Count',
      'Skilled Wage Rate (Per Day)',
      'Unskilled Workers Count',
      'Unskilled Wage Rate (Per Day)',
      'Contract Labor Team',
      'Contract Labor Amount',
      'Total Labor Wages Cost',
      'Supervisor Salary Allocation',
      'Tea & Snacks (Petty Cash)',
      'Food & Meals (Petty Cash)',
      'Fuel & Diesel (Machinery)',
      'Tempo & Freight (Logistics)',
      'Consumables & Hardware Tools',
      'Miscellaneous Expenses',
      'Total Site Petty Cash Expenses',
      'Direct Materials Used Name',
      'Direct Materials Quantity',
      'Direct Materials Unit',
      'Direct Materials Total Value',
      'Grand Day Total Cost',
      'Work Summary & Site Log Notes',
      'Completed Milestones / Tasks',
      'Export Timestamp',
    ];

    const escapeCsv = (str: any) => `"${String(str ?? '').replace(/"/g, '""')}"`;
    const exportTime = new Date().toISOString();

    const rows = filteredLogs.map(entry => {
      const calc = calculateDailyLogTotal(entry.log);
      const tea = (entry.log.expenses || []).find((e: any) => e.category === 'Tea & Snacks')?.amount || 0;
      const food = (entry.log.expenses || []).find((e: any) => e.category === 'Food & Meals')?.amount || 0;
      const fuel = (entry.log.expenses || []).find((e: any) => e.category === 'Fuel & Diesel')?.amount || 0;
      const tempo = (entry.log.expenses || []).find((e: any) => e.category === 'Local Tempo / Transport')?.amount || 0;
      const consumables = (entry.log.expenses || []).find((e: any) => e.category === 'Consumables & Tools')?.amount || 0;
      const misc = (entry.log.expenses || []).filter((e: any) => !['Tea & Snacks', 'Food & Meals', 'Fuel & Diesel', 'Local Tempo / Transport', 'Consumables & Tools'].includes(e.category)).reduce((sum: number, e: any) => sum + Number(e.amount || 0), 0);

      const matNames = (entry.log.materialsUsed || []).map((m: any) => m.materialName).join('; ');
      const matQty = (entry.log.materialsUsed || []).map((m: any) => `${m.quantityUsed} ${m.unit}`).join('; ');
      const matUnit = (entry.log.materialsUsed || []).map((m: any) => m.unit).join('; ');

      return [
        escapeCsv(entry.log.date),
        escapeCsv(entry.projectCode),
        escapeCsv(entry.projectTitle),
        escapeCsv(entry.clientName),
        escapeCsv(entry.siteAddress),
        escapeCsv(entry.log.weather),
        escapeCsv(entry.log.workers?.skilledWorkersCount || 0),
        escapeCsv(entry.log.workers?.skilledDailyWageRate || 0),
        escapeCsv(entry.log.workers?.unskilledWorkersCount || 0),
        escapeCsv(entry.log.workers?.unskilledDailyWageRate || 0),
        escapeCsv(entry.log.workers?.contractLabourTeamName || ''),
        escapeCsv(entry.log.workers?.contractLabourAmount || 0),
        escapeCsv(calc.labourCost),
        escapeCsv(calc.supervisorCost),
        escapeCsv(tea),
        escapeCsv(food),
        escapeCsv(fuel),
        escapeCsv(tempo),
        escapeCsv(consumables),
        escapeCsv(misc),
        escapeCsv(calc.expensesCost),
        escapeCsv(matNames || 'None'),
        escapeCsv(matQty || '0'),
        escapeCsv(matUnit || 'N/A'),
        escapeCsv(calc.materialsCost),
        escapeCsv(calc.dayTotal),
        escapeCsv(entry.log.workSummary || ''),
        escapeCsv((entry.log.completedTasks || []).join('; ')),
        escapeCsv(exportTime),
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TerraFlow_Daily_Ledger_Accounting_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    setExportSuccessMessage(`Successfully downloaded accounting CSV ledger (${filteredLogs.length} entries included)!`);
    setTimeout(() => setExportSuccessMessage(null), 4500);
  };

  // Submit new day log
  const handleCreateNewLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogProjectId) return;

    const expenses: DailyExpenseItem[] = [];
    if (newLogTeaSnacks > 0) {
      expenses.push({ id: `exp-${Date.now()}-1`, category: 'Tea & Snacks', description: 'Tea & refreshments for crew', amount: Number(newLogTeaSnacks) });
    }
    if (newLogFoodMeals > 0) {
      expenses.push({ id: `exp-${Date.now()}-2`, category: 'Food & Meals', description: 'Meals / Lunch thali', amount: Number(newLogFoodMeals) });
    }
    if (newLogFuelDiesel > 0) {
      expenses.push({ id: `exp-${Date.now()}-3`, category: 'Fuel & Diesel', description: 'Machine & tractor diesel', amount: Number(newLogFuelDiesel) });
    }
    if (newLogLocalTempo > 0) {
      expenses.push({ id: `exp-${Date.now()}-4`, category: 'Local Tempo / Transport', description: 'Local site carting / tempo', amount: Number(newLogLocalTempo) });
    }
    if (newLogConsumables > 0) {
      expenses.push({ id: `exp-${Date.now()}-5`, category: 'Consumables & Tools', description: 'Hardware / tools', amount: Number(newLogConsumables) });
    }
    if (newLogMiscExp > 0) {
      expenses.push({ id: `exp-${Date.now()}-6`, category: 'Miscellaneous', description: 'Incidental site expense', amount: Number(newLogMiscExp) });
    }

    const materialsUsed: DailyMaterialUsed[] = [];
    if (newLogMaterialName.trim()) {
      materialsUsed.push({
        id: `mat-${Date.now()}`,
        materialName: newLogMaterialName.trim(),
        quantityUsed: Number(newLogMaterialQty),
        unit: newLogMaterialUnit,
        approxValue: Number(newLogMaterialVal),
      });
    }

    const completedTasks: string[] = [];
    if (newLogTask1.trim()) completedTasks.push(newLogTask1.trim());
    if (newLogTask2.trim()) completedTasks.push(newLogTask2.trim());

    // Prepare milestone updates list
    const milestoneUpdatesList: Array<{
      milestoneId: string;
      milestoneTitle: string;
      status: 'Pending' | 'In Progress' | 'Completed';
      progressPercent: number;
      remarksNote?: string;
    }> = [];

    const selectedProj = projects.find(p => p.id === newLogProjectId);
    const projMilestones = selectedProj?.step4Planning.milestones || [];

    Object.entries(selectedMilestoneUpdates).forEach(([mId, updateData]) => {
      const milestoneObj = projMilestones.find(m => m.id === mId);
      if (milestoneObj) {
        milestoneUpdatesList.push({
          milestoneId: mId,
          milestoneTitle: milestoneObj.title,
          status: updateData.status,
          progressPercent: updateData.progressPercent,
          remarksNote: updateData.remarksNote.trim() || undefined,
        });

        // Update project milestone schedule directly in project
        updateMilestoneStatus(newLogProjectId, mId, {
          status: updateData.status,
          progressPercent: updateData.progressPercent,
          notes: updateData.remarksNote.trim() || undefined,
        });
      }
    });

    addDailyOperationLog(newLogProjectId, {
      date: newLogDate,
      weather: newLogWeather,
      workers: {
        skilledWorkersCount: Number(newLogSkilledCount),
        skilledDailyWageRate: Number(newLogSkilledWage),
        unskilledWorkersCount: Number(newLogUnskilledCount),
        unskilledDailyWageRate: Number(newLogUnskilledWage),
        contractLabourTeamName: newLogContractTeam.trim(),
        contractLabourAmount: Number(newLogContractAmt),
      },
      supervisorSalaryAllocation: Number(newLogSupervisorSalary),
      expenses,
      materialsUsed,
      workSummary: newLogSummary.trim() || 'Daily landscaping operations recorded.',
      completedTasks,
      photoUrls: newLogPhotos,
      milestoneUpdates: milestoneUpdatesList.length > 0 ? milestoneUpdatesList : undefined,
    });

    // Also register uploaded photos into project documents as Site Photos
    if (newLogPhotos.length > 0 && selectedProj) {
      newLogPhotos.forEach((photoUrl, pIdx) => {
        addProjectDocument(newLogProjectId, {
          title: `Daily Site Photo - ${newLogDate} (#${pIdx + 1})`,
          category: 'Site Photo',
          type: 'file',
          fileName: `DailyLog_${newLogDate}_${pIdx + 1}.jpg`,
          fileSize: '1.2 MB',
          mimeType: 'image/jpeg',
          url: photoUrl,
          uploadedBy: selectedProj.step4Planning.supervisorName || 'Site Supervisor',
          notes: `Captured during daily site operations on ${newLogDate}. Summary: ${newLogSummary.slice(0, 50)}`,
          phase: 'During',
          timestamp: `${newLogDate} Daily Log`,
        });
      });
    }

    setShowAddLogModal(false);
    // Reset form fields
    setNewLogSummary('');
    setNewLogTask1('');
    setNewLogTask2('');
    setNewLogMaterialName('');
    setNewLogPhotos([]);
    setSelectedMilestoneUpdates({});
  };

  // Quick Action: Instant Material Submission
  const handleQuickSubmitMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickMatName.trim()) return;
    const targetProject = projects.find(p => p.id === quickSiteId) || projects[0];
    if (!targetProject) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const newMaterial: DailyMaterialUsed = {
      id: `mat-${Date.now()}`,
      materialName: quickMatName.trim(),
      quantityUsed: Number(quickMatQty) || 1,
      unit: quickMatUnit,
      approxValue: Number(quickMatVal) || 0,
    };

    const existingLog = (targetProject.step5DailyOperations || []).find(l => l.date === todayStr);
    if (existingLog) {
      const updatedMaterials = [...(existingLog.materialsUsed || []), newMaterial];
      updateDailyOperationLog(targetProject.id, existingLog.id, {
        ...existingLog,
        materialsUsed: updatedMaterials,
      });
    } else {
      addDailyOperationLog(targetProject.id, {
        date: todayStr,
        weather: 'Sunny & Clear',
        workers: {
          skilledWorkersCount: 0,
          skilledDailyWageRate: 0,
          unskilledWorkersCount: 0,
          unskilledDailyWageRate: 0,
          contractLabourTeamName: '',
          contractLabourAmount: 0,
        },
        supervisorSalaryAllocation: 0,
        expenses: [],
        materialsUsed: [newMaterial],
        completedTasks: [],
        workSummary: `Material consumption logged: ${quickMatName.trim()} (${quickMatQty} ${quickMatUnit}).`,
      });
    }

    setExportSuccessMessage(`✓ Quick Logged: ${quickMatName.trim()} (${quickMatQty} ${quickMatUnit}${quickMatVal ? ` · ${formatCurrency(Number(quickMatVal), currency)}` : ''}) to ${targetProject.code} (${targetProject.title})`);
    setTimeout(() => setExportSuccessMessage(null), 4500);

    setQuickMatName('');
    setQuickMatQty('1');
    setQuickMatVal('');
  };

  // Quick Action: Instant Petty Cash Voucher Submission
  const handleQuickSubmitPettyCash = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPcDesc.trim()) return;
    const targetProject = projects.find(p => p.id === quickSiteId) || projects[0];
    if (!targetProject) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const newExpense: DailyExpenseItem = {
      id: `exp-${Date.now()}`,
      category: quickPcCategory,
      description: quickPcDesc.trim(),
      amount: Number(quickPcAmount) || 0,
    };

    const existingLog = (targetProject.step5DailyOperations || []).find(l => l.date === todayStr);
    if (existingLog) {
      const updatedExpenses = [...(existingLog.expenses || []), newExpense];
      updateDailyOperationLog(targetProject.id, existingLog.id, {
        ...existingLog,
        expenses: updatedExpenses,
      });
    } else {
      addDailyOperationLog(targetProject.id, {
        date: todayStr,
        weather: 'Sunny & Clear',
        workers: {
          skilledWorkersCount: 0,
          skilledDailyWageRate: 0,
          unskilledWorkersCount: 0,
          unskilledDailyWageRate: 0,
          contractLabourTeamName: '',
          contractLabourAmount: 0,
        },
        supervisorSalaryAllocation: 0,
        expenses: [newExpense],
        materialsUsed: [],
        completedTasks: [],
        workSummary: `Petty cash voucher logged: ${quickPcCategory} - ${quickPcDesc.trim()}.`,
      });
    }

    setExportSuccessMessage(`✓ Quick Logged Voucher: ${quickPcDesc.trim()} (${formatCurrency(Number(quickPcAmount) || 0, currency)}) to ${targetProject.code} (${targetProject.title})`);
    setTimeout(() => setExportSuccessMessage(null), 4500);

    setQuickPcDesc('');
    setQuickPcAmount('');
  };

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* 1. Header Card */}
      <div className="bg-white border border-[#EAE5DC] rounded-[26px] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <button
              onClick={() => setCurrentView('dashboard')}
              className="text-xs text-[#5E4B3C] hover:text-[#1E2522] bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#E6DFD3] px-3 py-1 rounded-full flex items-center gap-1.5 font-bold mb-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Job Sites Dashboard</span>
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8] text-[#6B4E1B] flex items-center justify-center font-bold shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1E2522]">
                  Daily Project Operations & Expense Register
                </h1>
                <p className="text-xs text-[#6B726E] font-medium mt-0.5">
                  Live multi-site ledger of daily worker attendance, wages, supervisor shares, materials, and petty cash.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredLogs.length === 0}
              className="flex items-center gap-1.5 py-2 px-4 text-xs font-bold text-[#164A31] bg-[#DDF0E4] hover:bg-[#CDE7D7] rounded-full transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              title="Download filtered expense and wage data as CSV spreadsheet for accounting records"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#185437]" />
              <span>Export to CSV</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:flex items-center gap-1.5 py-2 px-4 text-xs font-bold text-[#5E4B3C] bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#E6DFD3] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Print daily ledger sheet"
            >
              <Printer className="w-3.5 h-3.5 text-[#5E4B3C]" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddLogModal(true)}
              className="flex items-center gap-1.5 py-2 px-4 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-[#A7E3BF]" />
              <span>Record Day Entry</span>
            </button>
          </div>
        </div>

        {/* Export Success Notification Banner */}
        {exportSuccessMessage && (
          <div className="mt-4 p-3 bg-[#E2F2E8] border border-[#CBE4D4] rounded-2xl flex items-center justify-between text-xs text-[#143D2B] animate-fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#185437] shrink-0" />
              <span className="font-semibold">{exportSuccessMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setExportSuccessMessage(null)}
              className="text-[#185437] hover:text-black text-xs font-bold ml-2 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Highlighted Status Metrics Strip */}
        <div className="mt-4 pt-3.5 border-t border-[#F1EDE5] flex items-center justify-between gap-4 flex-wrap text-xs text-[#4B524E]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-[#1E2522]">Summary Scope:</span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F7F3EC] border border-[#E6DFD3] font-semibold text-[#3B423D] tabular-nums">
              {filteredLogs.length} of {allLogs.length} Logs Displayed
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#E9F2FC] border border-[#D6E6F9] font-semibold text-[#1B4D7E]">
              {selectedProjectId === 'all' ? 'All Active Sites' : projects.find(p => p.id === selectedProjectId)?.title}
            </span>
            {selectedCategory !== 'all' && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FCF3E1] border border-[#F3E5C8] font-bold text-[#7A5108] flex items-center gap-1">
                <span>Filter: {selectedCategory.toUpperCase()}</span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="hover:text-[#7D263A] cursor-pointer"
                >
                  <X className="w-3 h-3 inline" />
                </button>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="text-[#6B726E]">
              Combined Burn:{' '}
              <strong className="text-[#1E2522] font-extrabold tabular-nums">{formatCurrency(metrics.grandTotal, currency)}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Comprehensive Filter Toolbar + Date Range Picker */}
      <div className="bg-white border border-[#EAE5DC] rounded-[24px] p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Left Controls: Custom Date Range Picker (matching Daily Project Operations) & Site Selector */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <DateRangePicker
              dateRange={dateRange}
              minDate={datasetMinDate}
              maxDate={datasetMaxDate}
              totalMatchingCount={filteredLogs.length}
              onChange={(newRange) => {
                setDateRange(newRange);
              }}
            />

            {/* Project Site Selector Styled Like Header */}
            <div className="shrink-0">
              <HeaderStyleDropdown
                label="Site"
                icon={<Building2 className="w-3.5 h-3.5" />}
                title="Select Landscaping Site"
                value={selectedProjectId}
                onChange={val => setSelectedProjectId(val)}
                options={[
                  { value: 'all', label: 'All Project Sites', badge: projects.length, description: 'Aggregated view of all job sites' },
                  ...projects.map(p => ({
                    value: p.id,
                    label: `${p.code} · ${p.title}`,
                    description: p.step1Enquiry?.clientName ? `Client: ${p.step1Enquiry.clientName}` : undefined,
                  })),
                ]}
                size="sm"
              />
            </div>

            {/* Clear All Filters Button */}
            {(dateRange.startDate || dateRange.endDate || selectedProjectId !== 'all' || selectedCategory !== 'all' || searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setDateRange({ startDate: '', endDate: '' });
                  setSelectedProjectId('all');
                  setSelectedCategory('all');
                  setSearchTerm('');
                }}
                className="px-3 py-2 text-xs font-bold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-2xl transition-colors flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset All</span>
              </button>
            )}
          </div>

          {/* Right Controls: Inset Search & View Toggle */}
          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            {/* Inset Search */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#6B726E] absolute left-3.5 top-2.5" />
              <input
                type="text"
                placeholder="Search notes, tasks, site..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white rounded-full focus:outline-none focus:border-[#143D2B] transition-all text-[#1E2522] placeholder:text-[#8A918D]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-2.5 text-[#6B726E] hover:text-[#1E2522] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* View Mode Switcher Pills */}
            <div className="p-1 bg-[#F7F3EC] border border-[#EFE9DF] rounded-full flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`py-1.5 px-3 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'cards'
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#3B423D] hover:text-black'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Day Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`py-1.5 px-3 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'table'
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#3B423D] hover:text-black'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Audit Table</span>
              </button>
            </div>

            {/* Direct Export to CSV Toolbar Button */}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredLogs.length === 0}
              className="py-2 px-3.5 text-xs font-bold text-[#164A31] bg-[#DDF0E4] hover:bg-[#CDE7D7] rounded-full transition-colors flex items-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              title="Download accounting CSV report"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#185437]" />
              <span className="hidden sm:inline">Export to CSV</span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="pt-2.5 border-t border-[#F1EDE5] flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
          <span className="text-[11px] font-bold text-[#6B726E] shrink-0">Show Category:</span>
          {[
            { id: 'all', label: 'All Operations' },
            { id: 'wages', label: 'Labor Muster Only' },
            { id: 'supervisor', label: 'Supervisor Only' },
            { id: 'materials', label: 'Materials Consumed' },
            { id: 'tea', label: 'Tea & Snacks' },
            { id: 'food', label: 'Meals & Food' },
            { id: 'fuel', label: 'Fuel / Diesel' },
            { id: 'tempo', label: 'Tempo & Freight' },
          ].map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id as CategoryFilter)}
              className={`px-3 py-1 rounded-full font-bold text-xs transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-black text-white shadow-2xs'
                  : 'bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#4B524E]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2.5 DAILY SUMMARY CARD: EXPENDITURE FOR MATERIALS & PETTY CASH           */}
      {/* ========================================================================= */}
      <div className="bg-white border border-[#EAE5DC] rounded-[26px] p-4 sm:p-5 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4 animate-fade-in">
        {/* Header Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F1EDE5]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8] text-[#6B4E1B] flex items-center justify-center font-bold shrink-0">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E]">
                  Daily Summary
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F7F3EC] border border-[#E6DFD3] text-[#3B423D]">
                  {getTimeframeDisplayLabel()}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E9F2FC] text-[#1B4D7E] border border-[#D6E6F9] tabular-nums">
                  {filteredLogs.length} {filteredLogs.length === 1 ? 'Log' : 'Logs'} in Scope
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#1E2522] tracking-tight mt-0.5">
                Daily Operational Expenditure Breakdown
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto text-xs text-[#17593A] font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#22C55E]"></span>
            <span>Live reconciled from current entries</span>
          </div>
        </div>

        {/* 3 Metric Tiles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Card 1: Warm Butter Cream - Total Daily Expenditure */}
          <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[22px] p-4 sm:p-5 text-[#1E1A14] flex flex-col justify-between transition-all">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4 text-[#6B4E1B]" strokeWidth={2.2} />
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/85 text-[#5E4A2C] border border-[#EFE2C6] tabular-nums">
                  {dailySummary.materialsCount + dailySummary.pettyCashCount} entries
                </span>
              </div>
              <span className="text-xs font-semibold text-[#5E4A2C] tracking-tight block">
                Total Daily Expenditure
              </span>
              <div className="text-xl sm:text-2xl font-extrabold text-[#1E1A14] tracking-tight leading-tight mt-1 truncate tabular-nums">
                {formatCurrency(dailySummary.totalExpenditure, currency)}
              </div>
              <div className="text-[11px] font-medium text-[#7A6647] mt-1">
                Materials usage & on-site petty cash vouchers
              </div>
            </div>
            <div className="pt-2.5 mt-3 border-t border-[#EFE2C6] flex items-center justify-between text-[11px] font-bold text-[#5E4A2C] tabular-nums">
              <span>{dailySummary.materialsCount + dailySummary.pettyCashCount} total items/vouchers</span>
              <span className="px-2 py-0.5 rounded-full bg-white/80">100% Reconciled</span>
            </div>
          </div>

          {/* Card 2: Soft Sky Blue - Materials Expenditure */}
          <div className="bg-[#E9F2FC] border border-[#D6E6F9] rounded-[22px] p-4 sm:p-5 text-[#102438] flex flex-col justify-between transition-all">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4 text-[#1B4D7E]" strokeWidth={2.2} />
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/85 text-[#1B4D7E] border border-[#D6E6F9] tabular-nums">
                  {dailySummary.materialsCount} {dailySummary.materialsCount === 1 ? 'item' : 'items'}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#2E5072] tracking-tight block">
                Materials Expenditure
              </span>
              <div className="text-xl sm:text-2xl font-extrabold text-[#102438] tracking-tight leading-tight mt-1 truncate tabular-nums">
                {formatCurrency(dailySummary.materialsTotal, currency)}
              </div>
              <div className="text-[11px] font-medium text-[#46688A] mt-1 truncate">
                Direct site materials, compost, turf & hardware
              </div>
            </div>
            <div className="pt-2.5 mt-3 border-t border-[#D6E6F9] flex items-center justify-between text-[11px] font-semibold text-[#2E5072]">
              <span className="truncate max-w-[200px]">
                {dailySummary.materialsList.length > 0
                  ? `Recent: ${dailySummary.materialsList.slice(0, 2).map(m => m.name).join(', ')}`
                  : 'No materials in range'}
              </span>
              <span className="font-bold shrink-0 ml-1 px-2 py-0.5 rounded-full bg-white/80 tabular-nums">
                {dailySummary.totalExpenditure > 0
                  ? `${Math.round((dailySummary.materialsTotal / dailySummary.totalExpenditure) * 100)}%`
                  : '0%'}
              </span>
            </div>
          </div>

          {/* Card 3: Soft Melon Peach - Petty Cash Expenditure */}
          <div className="bg-[#FCECE2] border border-[#F5D8C6] rounded-[22px] p-4 sm:p-5 text-[#2B150C] flex flex-col justify-between transition-all">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                  <Coins className="w-4 h-4 text-[#7A3B1E]" strokeWidth={2.2} />
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/85 text-[#7A3B1E] border border-[#F5D8C6] tabular-nums">
                  {dailySummary.pettyCashCount} {dailySummary.pettyCashCount === 1 ? 'voucher' : 'vouchers'}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#6E3E28] tracking-tight block">
                Petty Cash Expenditure
              </span>
              <div className="text-xl sm:text-2xl font-extrabold text-[#2B150C] tracking-tight leading-tight mt-1 truncate tabular-nums">
                {formatCurrency(dailySummary.pettyCashTotal, currency)}
              </div>
              <div className="text-[11px] font-medium text-[#8A563E] mt-1 truncate">
                Chai & snacks, fuel diesel, tempo & incidentals
              </div>
            </div>
            <div className="pt-2.5 mt-3 border-t border-[#F5D8C6] flex items-center justify-between text-[11px] font-semibold text-[#6E3E28]">
              <span className="truncate max-w-[200px]">
                {metrics.totalTea > 0 && `Tea: ${formatCurrency(metrics.totalTea, currency)} `}
                {metrics.totalFuel > 0 && `· Fuel: ${formatCurrency(metrics.totalFuel, currency)} `}
                {metrics.totalTempo > 0 && `· Tempo: ${formatCurrency(metrics.totalTempo, currency)}`}
                {dailySummary.pettyCashCount === 0 && 'No vouchers in range'}
              </span>
              <span className="font-bold shrink-0 ml-1 px-2 py-0.5 rounded-full bg-white/80 tabular-nums">
                {dailySummary.totalExpenditure > 0
                  ? `${Math.round((dailySummary.pettyCashTotal / dailySummary.totalExpenditure) * 100)}%`
                  : '0%'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Quick Actions Row: Instant Toggle Between Material Entry and Petty Cash Entry */}
      <div className="bg-white border border-[#EAE5DC] rounded-[24px] p-4 sm:p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FCF3E1] border border-[#F3E5C8] text-[#6B4E1B] flex items-center justify-center font-bold shrink-0">
              <Zap className="w-4 h-4 fill-[#6B4E1B]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B726E]">
                  Quick Actions
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#D3E9DB]">
                  Fast Data Logging
                </span>
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-[#1E2522] tracking-tight">
                {quickEntryMode === 'material' ? 'Instant Material Consumption Entry' : 'Instant Petty Cash Voucher Entry'}
              </h3>
            </div>
          </div>

          {/* Toggle Buttons: Material Entry vs Petty Cash Entry */}
          <div className="flex items-center p-1 bg-[#F7F3EC] border border-[#EFE9DF] rounded-full gap-1 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                setQuickEntryMode('material');
                setSelectedCategory('materials');
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                quickEntryMode === 'material'
                  ? 'bg-black text-white shadow-2xs'
                  : 'text-[#3B423D] hover:text-black'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Material Entry</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setQuickEntryMode('petty-cash');
                setSelectedCategory('all');
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                quickEntryMode === 'petty-cash'
                  ? 'bg-[#7A5108] text-white shadow-2xs'
                  : 'text-[#3B423D] hover:text-black'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Petty Cash Entry</span>
            </button>
          </div>
        </div>

        {/* Fast Logging Input Bar: Material Mode */}
        {quickEntryMode === 'material' && (
          <form onSubmit={handleQuickSubmitMaterial} className="pt-2.5 border-t border-[#F1EDE5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
            {/* Site */}
            <div className="lg:col-span-3">
              <label className="text-[10px] font-bold text-[#6B726E] uppercase block mb-1">
                Project Site
              </label>
              <select
                value={quickSiteId}
                onChange={e => setQuickSiteId(e.target.value)}
                className="w-full text-xs py-2 px-2.5 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl font-medium focus:bg-white focus:outline-none focus:border-[#143D2B]"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Material Name */}
            <div className="lg:col-span-3">
              <label className="text-[10px] font-bold text-[#6B726E] uppercase block mb-1">
                Material Item Name
              </label>
              <input
                type="text"
                placeholder="e.g. Red Mexican Turf, Vermicompost"
                value={quickMatName}
                onChange={e => setQuickMatName(e.target.value)}
                className="w-full text-xs py-2 px-2.5 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl font-medium focus:bg-white focus:outline-none focus:border-[#143D2B]"
                required
              />
            </div>

            {/* Quantity & Unit */}
            <div className="lg:col-span-2">
              <label className="text-[10px] font-bold text-[#6B726E] uppercase block mb-1">
                Qty & Unit
              </label>
              <div className="flex gap-1">
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  placeholder="Qty"
                  value={quickMatQty}
                  onChange={e => setQuickMatQty(e.target.value)}
                  className="w-20 text-xs py-2 px-2 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl font-medium focus:bg-white focus:outline-none focus:border-[#143D2B]"
                  required
                />
                <select
                  value={quickMatUnit}
                  onChange={e => setQuickMatUnit(e.target.value)}
                  className="flex-1 text-xs py-2 px-1.5 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl font-medium focus:bg-white focus:outline-none"
                >
                  <option value="Bags">Bags</option>
                  <option value="Kg">Kg</option>
                  <option value="Sq.Ft">Sq.Ft</option>
                  <option value="Nos">Nos</option>
                  <option value="Tons">Tons</option>
                  <option value="Trips">Trips</option>
                  <option value="Meters">Meters</option>
                </select>
              </div>
            </div>

            {/* Approx Cost */}
            <div className="lg:col-span-2">
              <label className="text-[10px] font-bold text-[#6B726E] uppercase block mb-1">
                Approx Cost ({currency})
              </label>
              <input
                type="number"
                min="0"
                placeholder="0.00"
                value={quickMatVal}
                onChange={e => setQuickMatVal(e.target.value)}
                className="w-full text-xs py-2 px-2.5 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl font-medium focus:bg-white focus:outline-none focus:border-[#143D2B]"
              />
            </div>

            {/* Submit Button */}
            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full py-2 px-3 bg-black hover:bg-[#1E1E1E] text-white rounded-full text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#A7E3BF]" />
                <span>Save Material</span>
              </button>
            </div>
          </form>
        )}

        {/* Fast Logging Input Bar: Petty Cash Mode */}
        {quickEntryMode === 'petty-cash' && (
          <form onSubmit={handleQuickSubmitPettyCash} className="pt-2.5 border-t border-[#F1EDE5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
            {/* Site */}
            <div className="lg:col-span-3">
              <label className="text-[10px] font-bold text-[#6B726E] uppercase block mb-1">
                Project Site
              </label>
              <select
                value={quickSiteId}
                onChange={e => setQuickSiteId(e.target.value)}
                className="w-full text-xs py-2 px-2.5 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl font-medium focus:bg-white focus:outline-none focus:border-[#143D2B]"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Category */}
            <div className="lg:col-span-2">
              <label className="text-[10px] font-bold text-[#6B726E] uppercase block mb-1">
                Voucher Category
              </label>
              <select
                value={quickPcCategory}
                onChange={e => setQuickPcCategory(e.target.value as DailyExpenseItem['category'])}
                className="w-full text-xs py-2 px-2 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl font-medium focus:bg-white focus:outline-none"
              >
                <option value="Tea & Snacks">Tea & Snacks</option>
                <option value="Food & Meals">Food & Meals</option>
                <option value="Fuel & Diesel">Fuel & Diesel</option>
                <option value="Local Tempo / Transport">Local Tempo</option>
                <option value="Consumables & Tools">Consumables / Tools</option>
                <option value="Miscellaneous">Miscellaneous</option>
              </select>
            </div>

            {/* Description */}
            <div className="lg:col-span-3">
              <label className="text-[10px] font-bold text-[#6B726E] uppercase block mb-1">
                Voucher Description
              </label>
              <input
                type="text"
                placeholder="e.g. Chai for 8 laborers, Diesel 10L"
                value={quickPcDesc}
                onChange={e => setQuickPcDesc(e.target.value)}
                className="w-full text-xs py-2 px-2.5 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl font-medium focus:bg-white focus:outline-none focus:border-[#143D2B]"
                required
              />
            </div>

            {/* Amount */}
            <div className="lg:col-span-2">
              <label className="text-[10px] font-bold text-[#6B726E] uppercase block mb-1">
                Amount ({currency})
              </label>
              <input
                type="number"
                min="1"
                placeholder="0.00"
                value={quickPcAmount}
                onChange={e => setQuickPcAmount(e.target.value)}
                className="w-full text-xs py-2 px-2.5 bg-[#FAF8F4] border border-[#EAE5DC] rounded-xl font-medium focus:bg-white focus:outline-none focus:border-[#143D2B]"
                required
              />
            </div>

            {/* Submit Button */}
            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full py-2 px-3 bg-black hover:bg-[#1E1E1E] text-white rounded-full text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#A7E3BF]" />
                <span>Save Voucher</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 4. Main Ledger Body: View Mode (Day Cards OR Audit Table) */}
      {filteredLogs.length === 0 ? (
        <div className="bg-white border border-[#EAE5DC] rounded-[26px] p-12 text-center shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
          <div className="w-12 h-12 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8] text-[#6B4E1B] flex items-center justify-center mx-auto mb-3">
            <User className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[#1E2522]">No Operations Recorded in this Timeframe</h3>
          <p className="text-xs text-[#6B726E] max-w-md mx-auto mt-1">
            Try adjusting your date range picker, selecting &quot;All Dates&quot;, or clearing search filters to view recorded site entries.
          </p>
          <div className="flex items-center justify-center gap-3 mt-4">
            <button
              type="button"
              onClick={() => {
                setDateRange({ startDate: '', endDate: '' });
                setSelectedProjectId('all');
                setSelectedCategory('all');
                setSearchTerm('');
              }}
              className="px-4 py-2 text-xs font-bold text-[#5E4B3C] bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#E6DFD3] rounded-full transition-colors cursor-pointer"
            >
              Clear All Filters
            </button>
            <button
              type="button"
              onClick={() => setShowAddLogModal(true)}
              className="px-4 py-2 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-colors cursor-pointer"
            >
              + Record Day Entry Now
            </button>
          </div>
        </div>
      ) : viewMode === 'cards' ? (
        /* ======================== DAY CARDS VIEW ======================== */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLogs.map((entry, idx) => {
            const calc = calculateDailyLogTotal(entry.log);
            const tea = (entry.log.expenses || []).find((e: any) => e.category === 'Tea & Snacks')?.amount || 0;
            const food = (entry.log.expenses || []).find((e: any) => e.category === 'Food & Meals')?.amount || 0;
            const fuel = (entry.log.expenses || []).find((e: any) => e.category === 'Fuel & Diesel')?.amount || 0;
            const tempo = (entry.log.expenses || []).find((e: any) => e.category === 'Local Tempo / Transport')?.amount || 0;

            const isRain = entry.log.weather?.includes('Rain');

            return (
              <div
                key={`${entry.projectId}-${entry.log.id || idx}`}
                className="bg-white border border-[#EAE5DC] rounded-[24px] overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:shadow-md transition-all flex flex-col justify-between"
              >
                {/* Card Header Ribbon */}
                <div className="p-4 bg-[#FAF8F4] border-b border-[#F1EDE5] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8] text-[#6B4E1B] flex flex-col items-center justify-center font-bold text-xs leading-none shrink-0">
                      <span className="text-[10px] uppercase font-normal">
                        {new Date(entry.log.date).toLocaleString('default', { month: 'short' })}
                      </span>
                      <span className="text-sm font-extrabold tabular-nums">{entry.log.date.split('-')[2]}</span>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#1E2522] tabular-nums">{entry.log.date}</span>
                        <span className="text-[#C8C0B4]">·</span>
                        <span className="text-[11px] font-semibold text-[#4B524E] flex items-center gap-1">
                          {isRain ? (
                            <CloudRain className="w-3 h-3 text-[#1B4D7E]" />
                          ) : (
                            <Sun className="w-3 h-3 text-[#7A5108]" />
                          )}
                          <span>{entry.log.weather}</span>
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#17593A] font-extrabold mt-0.5">
                        {entry.projectCode}
                      </div>
                    </div>
                  </div>

                  {/* Day Total Pill */}
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-[#6B726E] block uppercase tracking-wider">
                      Day Total
                    </span>
                    <span className="text-sm font-extrabold text-[#143D2B] tabular-nums">
                      {formatCurrency(calc.dayTotal, currency)}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-3 flex-1">
                  {/* Site Title */}
                  <div>
                    <h4 className="text-sm font-bold text-[#1E2522] line-clamp-1">
                      {entry.projectTitle}
                    </h4>
                    <p className="text-[11px] text-[#6B726E] line-clamp-1 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-[#8A918D]" />
                      <span>{entry.clientName} · {entry.siteAddress || 'Site Location'}</span>
                    </p>
                  </div>

                  {/* Labor & Crew Muster Row */}
                  <div className="bg-[#FAF8F4] rounded-2xl p-2.5 border border-[#EAE5DC] grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-neutral-400 font-bold block uppercase">
                        Workforce Muster
                      </span>
                      <div className="font-bold text-neutral-800 flex items-center gap-1 mt-0.5">
                        <User className="w-3.5 h-3.5 text-[#0d4777]" />
                        <span>
                          {entry.log.workers?.skilledWorkersCount || 0} Skilled +{' '}
                          {entry.log.workers?.unskilledWorkersCount || 0} Helper
                        </span>
                      </div>
                      <span className="text-[10px] text-neutral-500 font-mono font-medium">
                        Wage: {formatCurrency(calc.labourCost, currency)}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-neutral-400 font-bold block uppercase">
                        Supervisor Share
                      </span>
                      <div className="font-bold text-[#3e1470] flex items-center gap-1 mt-0.5">
                        <User className="w-3.5 h-3.5 text-[#3e1470]" />
                        <span>{formatCurrency(calc.supervisorCost, currency)}</span>
                      </div>
                      <span className="text-[10px] text-neutral-500 font-medium">
                        Allocated Lead
                      </span>
                    </div>
                  </div>

                  {/* Petty Cash & Expenses Chips */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                      Petty Expenses & Logistics
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {tea > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8] text-[10px] font-bold flex items-center gap-1 tabular-nums">
                          <Coffee className="w-3 h-3" />
                          <span>Chai {formatCurrency(tea, currency)}</span>
                        </span>
                      )}
                      {food > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FCECE2] text-[#7A3B1E] border border-[#F5D8C6] text-[10px] font-bold flex items-center gap-1 tabular-nums">
                          <Utensils className="w-3 h-3" />
                          <span>Meals {formatCurrency(food, currency)}</span>
                        </span>
                      )}
                      {fuel > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FAE8EC] text-[#7D263A] border border-[#F2D1D9] text-[10px] font-bold flex items-center gap-1 tabular-nums">
                          <Fuel className="w-3 h-3" />
                          <span>Diesel {formatCurrency(fuel, currency)}</span>
                        </span>
                      )}
                      {tempo > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#EFEBFB] text-[#42307D] border border-[#DFD8F7] text-[10px] font-bold flex items-center gap-1 tabular-nums">
                          <Truck className="w-3 h-3" />
                          <span>Tempo {formatCurrency(tempo, currency)}</span>
                        </span>
                      )}
                      {calc.materialsCost > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#E2F2E8] text-[#185437] border border-[#CBE4D4] text-[10px] font-bold flex items-center gap-1 tabular-nums">
                          <PackageCheck className="w-3 h-3" />
                          <span>Materials {formatCurrency(calc.materialsCost, currency)}</span>
                        </span>
                      )}
                      {tea === 0 && food === 0 && fuel === 0 && tempo === 0 && calc.materialsCost === 0 && (
                        <span className="text-[11px] text-[#8A918D] italic">No extra site expenses</span>
                      )}
                    </div>
                  </div>

                  {/* Tasks / Work Summary */}
                  {entry.log.workSummary && (
                    <div className="text-[11px] text-[#4B524E] line-clamp-2 bg-[#FAF8F4] border border-[#F1EDE5] p-2.5 rounded-xl">
                      <strong className="text-[#1E2522]">Summary: </strong>
                      {entry.log.workSummary}
                    </div>
                  )}

                  {/* Completed Tasks Pills */}
                  {(entry.log.completedTasks || []).length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap pt-1">
                      {entry.log.completedTasks.slice(0, 3).map((task, tIdx) => (
                        <span
                          key={tIdx}
                          className="px-2 py-0.5 rounded-full bg-[#F7F3EC] text-[#3B423D] text-[10px] font-medium"
                        >
                          ✓ {task}
                        </span>
                      ))}
                      {entry.log.completedTasks.length > 3 && (
                        <span className="text-[10px] text-[#6B726E] font-semibold">
                          +{entry.log.completedTasks.length - 3} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Daily Progress & Milestone Updates */}
                  {(entry.log.milestoneUpdates || []).length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] font-bold text-[#6B726E] uppercase tracking-wider block">
                        Milestone Progress & Remarks
                      </span>
                      <div className="space-y-1.5">
                        {entry.log.milestoneUpdates?.map((mu, mIdx) => (
                          <div
                            key={mIdx}
                            className="p-2 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC] text-[11px]"
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className="font-bold text-[#1E2522] truncate">{mu.milestoneTitle}</span>
                              <span
                                className={`px-2 py-0.5 rounded-full font-bold text-[10px] shrink-0 tabular-nums ${
                                  mu.status === 'Completed'
                                    ? 'bg-[#DDF0E4] text-[#164A31]'
                                    : mu.status === 'In Progress'
                                    ? 'bg-[#FDF0CC] text-[#7A5108]'
                                    : 'bg-[#F7F3EC] text-[#5E4B3C]'
                                }`}
                              >
                                {mu.status} · {mu.progressPercent}%
                              </span>
                            </div>
                            <div className="w-full bg-[#EAE5DC] h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all duration-300 ${
                                  mu.status === 'Completed' ? 'bg-[#143D2B]' : 'bg-[#6AB584]'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(0, mu.progressPercent))}%` }}
                              />
                            </div>
                            {mu.remarksNote && (
                              <p className="text-[10px] text-[#6B726E] italic mt-1 line-clamp-1">
                                &quot;{mu.remarksNote}&quot;
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Attached Daily Site Photos Strip */}
                  {(entry.log.photoUrls || []).length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-[#6B726E] uppercase tracking-wider flex items-center gap-1">
                          <Camera className="w-3 h-3 text-[#143D2B]" />
                          <span>Site Photos</span>
                        </span>
                        <span className="font-mono font-bold text-[#6B726E] tabular-nums">
                          {(entry.log.photoUrls || []).length} {(entry.log.photoUrls || []).length === 1 ? 'photo' : 'photos'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                        {entry.log.photoUrls?.map((pUrl, pIdx) => (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => setPreviewPhotoUrl(pUrl)}
                            className="relative shrink-0 w-16 h-16 rounded-xl overflow-hidden border border-[#EAE5DC] hover:opacity-90 transition-opacity bg-[#FAF8F4] group cursor-pointer"
                          >
                            <img src={pUrl} alt={`Site photo ${pIdx + 1}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye className="w-4 h-4 text-white drop-shadow" />
                            </div>
                            <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/60 text-[9px] text-white font-mono">
                              #{pIdx + 1}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Action Footer */}
                <div className="p-3 bg-[#FAF8F4] border-t border-[#F1EDE5] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectingEntry(entry)}
                    className="py-1.5 px-3 rounded-full text-xs font-bold text-[#5E4B3C] hover:text-[#1E2522] bg-white border border-[#E6DFD3] hover:bg-[#EFE9DF] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Audit Details</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectProject(entry.projectId, 'daily_operations')}
                    className="py-1.5 px-3 rounded-full text-xs font-bold text-[#164A31] bg-[#DDF0E4] hover:bg-[#CDE7D7] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <span>Open Project</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ======================== STRUCTURED AUDIT TABLE VIEW ======================== */
        <div className="bg-white border border-[#EAE5DC] rounded-[26px] overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[980px] text-left text-xs">
              <thead className="bg-[#FAF8F4] text-[#6B726E] font-bold border-b border-[#EAE5DC]">
                <tr>
                  <th className="py-3 px-4">Date & Weather</th>
                  <th className="py-3 px-4">Site & Code</th>
                  <th className="py-3 px-4">Worker Attendance & Wage</th>
                  <th className="py-3 px-4">Supervisor</th>
                  <th className="py-3 px-4">Tea / Snacks</th>
                  <th className="py-3 px-4">Meals</th>
                  <th className="py-3 px-4">Fuel & Tempo</th>
                  <th className="py-3 px-4">Materials</th>
                  <th className="py-3 px-4 text-right">Day Total ({currency})</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE5]">
                {filteredLogs.map((entry, idx) => {
                  const calc = calculateDailyLogTotal(entry.log);
                  const tea = (entry.log.expenses || []).find((e: any) => e.category === 'Tea & Snacks')?.amount || 0;
                  const food = (entry.log.expenses || []).find((e: any) => e.category === 'Food & Meals')?.amount || 0;
                  const fuelTempo = (entry.log.expenses || []).reduce((sum: number, e: any) => {
                    if (e.category === 'Fuel & Diesel' || e.category === 'Local Tempo / Transport') {
                      return sum + Number(e.amount);
                    }
                    return sum;
                  }, 0);

                  return (
                    <tr
                      key={`${entry.projectId}-${entry.log.id || idx}`}
                      className="hover:bg-[#FAF8F4] transition-colors cursor-pointer"
                      onClick={() => setInspectingEntry(entry)}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-[#1E2522] tabular-nums">{entry.log.date}</div>
                        <div className="text-[10px] text-[#6B726E] font-medium">{entry.log.weather}</div>
                      </td>

                      <td className="py-3 px-4 max-w-[200px]">
                        <div className="font-bold text-[#1E2522] truncate">{entry.projectTitle}</div>
                        <div className="text-[11px] font-mono text-[#17593A] font-semibold">{entry.projectCode}</div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-[#1E2522] tabular-nums">
                          {formatCurrency(calc.labourCost, currency)}
                        </div>
                        <div className="text-[10px] text-[#6B726E] tabular-nums">
                          {entry.log.workers?.skilledWorkersCount || 0}S + {entry.log.workers?.unskilledWorkersCount || 0}H
                        </div>
                      </td>

                      <td className="py-3 px-4 tabular-nums font-semibold text-[#42307D]">
                        {formatCurrency(calc.supervisorCost, currency)}
                      </td>

                      <td className="py-3 px-4 tabular-nums text-[#1E2522]">
                        {tea > 0 ? (
                          <span className="font-semibold text-[#6B4E1B]">{formatCurrency(tea, currency)}</span>
                        ) : (
                          '—'
                        )}
                      </td>

                      <td className="py-3 px-4 tabular-nums text-[#1E2522]">
                        {food > 0 ? (
                          <span className="font-semibold text-[#7A3B1E]">{formatCurrency(food, currency)}</span>
                        ) : (
                          '—'
                        )}
                      </td>

                      <td className="py-3 px-4 tabular-nums text-[#1E2522]">
                        {fuelTempo > 0 ? (
                          <span className="font-semibold text-[#7D263A]">{formatCurrency(fuelTempo, currency)}</span>
                        ) : (
                          '—'
                        )}
                      </td>

                      <td className="py-3 px-4 tabular-nums text-[#1E2522]">
                        {calc.materialsCost > 0 ? (
                          <span className="font-semibold text-[#185437]">{formatCurrency(calc.materialsCost, currency)}</span>
                        ) : (
                          '—'
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-extrabold text-[#143D2B] tabular-nums text-sm">
                        {formatCurrency(calc.dayTotal, currency)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5" onClick={e => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setInspectingEntry(entry)}
                            className="p-1.5 text-[#5E4B3C] hover:text-[#1E2522] rounded-lg hover:bg-[#F7F3EC] cursor-pointer"
                            title="Inspect Entry"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => selectProject(entry.projectId, 'daily_operations')}
                            className="p-1.5 text-[#17593A] hover:text-black rounded-lg hover:bg-[#E9F4ED] cursor-pointer"
                            title="Open Project Daily Operations"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================== 5. AUDIT INSPECTION MODAL (FULL PAGE PORTAL) ======================== */}
      {inspectingEntry && (
        <AdaptiveModalShell
          isOpen={true}
          onClose={() => setInspectingEntry(null)}
          title={inspectingEntry.projectTitle}
          subtitle={`Log Date: ${inspectingEntry.log.date} · Weather: ${inspectingEntry.log.weather}`}
          icon={<CalendarDays className="w-5 h-5 text-[#6B4E1B]" />}
          badge={
            <span className="text-xs font-mono font-extrabold px-2.5 py-0.5 rounded-full bg-[#E9F4ED] text-[#17593A] border border-[#D3E9DB]">
              {inspectingEntry.projectCode}
            </span>
          }
          defaultMode="popup"
          extendPopupWidth="max-w-5xl lg:max-w-6xl xl:max-w-7xl"
          extendSidebarWidth="w-full sm:w-[840px] lg:w-[980px] max-w-[96vw]"
          bodyClassName="p-4 sm:p-6 space-y-5"
          footer={
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirmAction({
                    title: 'Delete Daily Log Entry?',
                    message: 'This daily site attendance and expense entry will be removed permanently.',
                    confirmLabel: 'Delete Entry',
                    tone: 'danger',
                  });
                  if (ok) {
                    deleteDailyOperationLog(inspectingEntry.projectId, inspectingEntry.log.id);
                    setInspectingEntry(null);
                    showToast('Daily log entry deleted.', 'info');
                  }
                }}
                className="py-2.5 px-4 rounded-full font-bold text-xs text-[#7D263A] bg-[#FAE8EC] hover:bg-[#F5D6DD] border border-[#F2D1D9] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Entry</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInspectingEntry(null)}
                  className="py-2.5 px-5 rounded-full font-bold text-xs text-[#5E4B3C] hover:text-[#1E2522] bg-[#F7F3EC] border border-[#E6DFD3] transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const pid = inspectingEntry.projectId;
                    setInspectingEntry(null);
                    selectProject(pid, 'daily_operations');
                  }}
                  className="py-2.5 px-5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Go to Project Operations</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#A7E3BF]" />
                </button>
              </div>
            </div>
          }
        >
                {/* Total Cost Highlight Banner */}
                {(() => {
                  const calc = calculateDailyLogTotal(inspectingEntry.log);
                  return (
                    <div className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-2xl p-4 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-bold text-[#6B4E1B] uppercase tracking-wider block">
                          Total Incurred Cost on this Date
                        </span>
                        <div className="text-2xl font-extrabold text-[#1E1A14] tabular-nums">
                          {formatCurrency(calc.dayTotal, currency)}
                        </div>
                      </div>
                      <div className="text-right text-xs text-[#5E4A2C] font-semibold space-y-0.5 tabular-nums">
                        <div>Wages: {formatCurrency(calc.labourCost, currency)}</div>
                        <div>Supervisor: {formatCurrency(calc.supervisorCost, currency)}</div>
                        <div>Expenses: {formatCurrency(calc.expensesCost, currency)}</div>
                        <div>Materials: {formatCurrency(calc.materialsCost, currency)}</div>
                      </div>
                    </div>
                  );
                })()}

                {/* Crew & Labor Muster Details */}
                <div className="bg-[#FAF8F4] rounded-2xl p-4 border border-[#EAE5DC] space-y-2">
                  <h3 className="text-xs font-bold text-[#1E2522] uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-4 h-4 text-[#143D2B]" />
                    <span>Crew Attendance & Wage Rates</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1">
                    <div className="bg-white p-2.5 rounded-xl border border-[#EAE5DC]">
                      <span className="text-[10px] text-[#6B726E] font-bold block uppercase">
                        Skilled Masons / Carpenters
                      </span>
                      <span className="font-extrabold text-[#1E2522] text-sm tabular-nums">
                        {inspectingEntry.log.workers?.skilledWorkersCount || 0} Workers
                      </span>
                      <span className="text-[11px] text-[#6B726E] block tabular-nums">
                        @ {formatCurrency(inspectingEntry.log.workers?.skilledDailyWageRate || 0, currency)}/day
                      </span>
                    </div>

                    <div className="bg-white p-2.5 rounded-xl border border-[#EAE5DC]">
                      <span className="text-[10px] text-[#6B726E] font-bold block uppercase">
                        Unskilled Helpers / Diggers
                      </span>
                      <span className="font-extrabold text-[#1E2522] text-sm tabular-nums">
                        {inspectingEntry.log.workers?.unskilledWorkersCount || 0} Workers
                      </span>
                      <span className="text-[11px] text-[#6B726E] block tabular-nums">
                        @ {formatCurrency(inspectingEntry.log.workers?.unskilledDailyWageRate || 0, currency)}/day
                      </span>
                    </div>

                    <div className="bg-white p-2.5 rounded-xl border border-[#EAE5DC] col-span-2 sm:col-span-1">
                      <span className="text-[10px] text-[#6B726E] font-bold block uppercase">
                        Contract Team
                      </span>
                      <span className="font-bold text-[#1E2522] text-xs truncate block">
                        {inspectingEntry.log.workers?.contractLabourTeamName || 'None'}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-[#143D2B] block tabular-nums">
                        {formatCurrency(inspectingEntry.log.workers?.contractLabourAmount || 0, currency)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Itemized Petty Cash & Site Expenses */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-[#1E2522] uppercase tracking-wider flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-[#7A3B1E]" />
                    <span>Itemized Daily Site Expenses</span>
                  </h3>
                  {(inspectingEntry.log.expenses || []).length === 0 ? (
                    <p className="text-xs text-[#8A918D] italic">No extra petty cash logged on this day.</p>
                  ) : (
                    <div className="divide-y divide-[#F1EDE5] border border-[#EAE5DC] rounded-2xl overflow-hidden">
                      {inspectingEntry.log.expenses.map((exp: any, eIdx: number) => (
                        <div key={exp.id || eIdx} className="p-3 bg-white flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold text-[#1E2522] block">{exp.category}</span>
                            <span className="text-[11px] text-[#6B726E]">{exp.description}</span>
                          </div>
                          <span className="font-bold text-[#1E2522] text-sm tabular-nums">
                            {formatCurrency(exp.amount, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Materials Used on Site */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-[#1E2522] uppercase tracking-wider flex items-center gap-1.5">
                    <PackageCheck className="w-4 h-4 text-[#185437]" />
                    <span>Direct Materials Consumed on Site</span>
                  </h3>
                  {(inspectingEntry.log.materialsUsed || []).length === 0 ? (
                    <p className="text-xs text-[#8A918D] italic">No direct materials charged to this day.</p>
                  ) : (
                    <div className="divide-y divide-[#F1EDE5] border border-[#EAE5DC] rounded-2xl overflow-hidden">
                      {inspectingEntry.log.materialsUsed.map((mat: any, mIdx: number) => (
                        <div key={mat.id || mIdx} className="p-3 bg-white flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold text-[#1E2522] block">{mat.materialName}</span>
                            <span className="text-[11px] text-[#6B726E] font-mono">
                              Quantity: {mat.quantityUsed} {mat.unit}
                            </span>
                          </div>
                          <span className="font-bold text-[#1E2522] text-sm tabular-nums">
                            {formatCurrency(mat.approxValue, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Work Summary & Completed Tasks */}
                <div className="bg-[#FAF8F4] rounded-2xl p-4 border border-[#EAE5DC] space-y-2">
                  <span className="text-[10px] font-bold text-[#6B726E] uppercase tracking-wider block">
                    Work Description & Deliverables
                  </span>
                  <p className="text-xs text-[#3B423D] leading-relaxed font-medium">
                    {inspectingEntry.log.workSummary || 'No descriptive notes recorded.'}
                  </p>

                  {(inspectingEntry.log.completedTasks || []).length > 0 && (
                    <div className="pt-2 flex items-center gap-1.5 flex-wrap">
                      {inspectingEntry.log.completedTasks.map((task, tIdx) => (
                        <span
                          key={tIdx}
                          className="px-2.5 py-1 rounded-full bg-white border border-[#EAE5DC] text-[#1E2522] text-xs font-semibold"
                        >
                          ✓ {task}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Milestone Progress Updates & Supervisor Remarks */}
                {(inspectingEntry.log.milestoneUpdates || []).length > 0 && (
                  <div className="bg-[#FAF8F4] rounded-2xl p-4 border border-[#EAE5DC] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                        <span>Daily Progress Summary & Milestones</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Supervisor Verified
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {inspectingEntry.log.milestoneUpdates?.map((mu, mIdx) => (
                        <div
                          key={mIdx}
                          className="p-3 bg-white rounded-xl border border-neutral-200 space-y-2 text-xs"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                            <span className="font-bold text-neutral-900 text-sm">{mu.milestoneTitle}</span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-bold text-xs inline-flex items-center gap-1 w-fit ${
                                mu.status === 'Completed'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : mu.status === 'In Progress'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : 'bg-neutral-100 text-neutral-700 border border-neutral-300'
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              <span>{mu.status}</span>
                              <span className="font-mono">({mu.progressPercent}%)</span>
                            </span>
                          </div>

                          <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                mu.status === 'Completed'
                                  ? 'bg-emerald-600'
                                  : mu.status === 'In Progress'
                                  ? 'bg-amber-500'
                                  : 'bg-neutral-400'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(0, mu.progressPercent))}%` }}
                            />
                          </div>

                          {mu.remarksNote ? (
                            <div className="text-[11px] text-neutral-600 bg-neutral-50 p-2 rounded-lg border border-neutral-150">
                              <span className="font-semibold text-neutral-700">Supervisor Remarks: </span>
                              <span>{mu.remarksNote}</span>
                            </div>
                          ) : (
                            <span className="text-[11px] text-neutral-400 italic">No special remarks noted.</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Attached Daily Site Photos Gallery */}
                {(inspectingEntry.log.photoUrls || []).length > 0 && (
                  <div className="bg-[#FAF8F4] rounded-2xl p-4 border border-[#EAE5DC] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1E2522] uppercase tracking-wider flex items-center gap-1.5">
                        <Camera className="w-4 h-4 text-[#143D2B]" />
                        <span>Daily Site Operation Photos ({(inspectingEntry.log.photoUrls || []).length})</span>
                      </span>
                      <span className="text-[11px] text-[#6B726E] font-medium">
                        Tap any photo to view full size
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {inspectingEntry.log.photoUrls?.map((pUrl, pIdx) => (
                        <div
                          key={pIdx}
                          onClick={() => setPreviewPhotoUrl(pUrl)}
                          className="group relative rounded-xl overflow-hidden border border-[#EAE5DC] bg-white aspect-video cursor-pointer hover:shadow-md transition-all"
                        >
                          <img
                            src={pUrl}
                            alt={`Site Photo ${pIdx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="px-2 py-1 rounded-full bg-white/95 text-[#1E2522] text-[10px] font-bold flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              <span>Enlarge</span>
                            </span>
                          </div>
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-mono">
                            Photo #{pIdx + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
        </AdaptiveModalShell>
      )}


      {/* ======================== 6. RECORD NEW DAY ENTRY MODAL (FULL PAGE PORTAL) ======================== */}
      {showAddLogModal && (
        <AdaptiveModalShell
          isOpen={true}
          onClose={() => setShowAddLogModal(false)}
          title="Record Daily Site Operations"
          subtitle="Log crew muster, supervisor salary allocation, petty expenses, and materials"
          icon={<Plus className="w-5 h-5 text-[#143D2B]" />}
          badge={
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8]">
              Daily Operations
            </span>
          }
          defaultMode="popup"
          extendPopupWidth="max-w-5xl lg:max-w-6xl xl:max-w-7xl"
          extendSidebarWidth="w-full sm:w-[840px] lg:w-[980px] max-w-[96vw]"
          bodyClassName="p-4 sm:p-6"
        >
          <form onSubmit={handleCreateNewLog} className="space-y-4 text-xs">
                {/* Site Selection */}
                <div>
                  <label className="text-xs font-bold text-[#3B423D] block mb-1">
                    Select Landscaping Project Site *
                  </label>
                  <select
                    value={newLogProjectId}
                    onChange={e => setNewLogProjectId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B] font-medium"
                  >
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.title} ({p.step1Enquiry?.clientName})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date & Weather Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#3B423D] block mb-1">Log Date *</label>
                    <input
                      type="date"
                      value={newLogDate}
                      required
                      onChange={e => setNewLogDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B] font-medium"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#3B423D] block mb-1">Weather on Site</label>
                    <select
                      value={newLogWeather}
                      onChange={e => setNewLogWeather(e.target.value as any)}
                      className="w-full px-3 py-2 text-xs border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] focus:bg-white focus:outline-none focus:border-[#143D2B] font-medium"
                    >
                      <option value="Sunny & Clear">Sunny & Clear</option>
                      <option value="Mild / Overcast">Mild / Overcast</option>
                      <option value="Hot & Dry">Hot & Dry</option>
                      <option value="Intermittent Rain">Intermittent Rain</option>
                      <option value="Heavy Rain">Heavy Rain (Disrupted work)</option>
                    </select>
                  </div>
                </div>

                {/* Workers Muster Roll */}
                <div className="p-4 bg-[#FAF8F4] rounded-2xl border border-[#EAE5DC] space-y-3">
                  <span className="text-xs font-bold text-[#1E2522] block uppercase tracking-wider">
                    Workforce Attendance & Rates
                  </span>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-[#6B726E] block mb-1">
                        Skilled Masons
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newLogSkilledCount}
                        onChange={e => setNewLogSkilledCount(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#6B726E] block mb-1">
                        Skilled Rate ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newLogSkilledWage}
                        onChange={e => setNewLogSkilledWage(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#6B726E] block mb-1">
                        Unskilled Helpers
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newLogUnskilledCount}
                        onChange={e => setNewLogUnskilledCount(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#6B726E] block mb-1">
                        Helper Rate ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newLogUnskilledWage}
                        onChange={e => setNewLogUnskilledWage(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-[10px] font-bold text-[#6B726E] block mb-1">
                        Supervisor Day Salary Share ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newLogSupervisorSalary}
                        onChange={e => setNewLogSupervisorSalary(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#6B726E] block mb-1">
                        Contract Labor Team Lump-Sum ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newLogContractAmt}
                        onChange={e => setNewLogContractAmt(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                        placeholder="0"
                      />
                    </div>
                  </div>
                </div>

                {/* Petty Cash & Daily Expenses */}
                <div className="p-4 bg-[#FAF8F4] rounded-2xl border border-[#EAE5DC] space-y-3">
                  <span className="text-xs font-bold text-[#1E2522] block uppercase tracking-wider">
                    Petty Cash & Site Disbursements ({currency})
                  </span>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-[#6B4E1B] block mb-1">
                        Tea & Snacks
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newLogTeaSnacks}
                        onChange={e => setNewLogTeaSnacks(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#7A3B1E] block mb-1">
                        Food Meals
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newLogFoodMeals}
                        onChange={e => setNewLogFoodMeals(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#7D263A] block mb-1">
                        Fuel / Diesel
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newLogFuelDiesel}
                        onChange={e => setNewLogFuelDiesel(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#42307D] block mb-1">
                        Tempo Transport
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newLogLocalTempo}
                        onChange={e => setNewLogLocalTempo(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Direct Material Used */}
                <div>
                  <label className="text-xs font-bold text-[#3B423D] block mb-1">
                    Direct Material Consumed Today (Optional)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      placeholder="Material name (e.g. Red Soil, Grass sods)"
                      value={newLogMaterialName}
                      onChange={e => setNewLogMaterialName(e.target.value)}
                      className="sm:col-span-2 px-3 py-1.5 text-xs border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white rounded-xl"
                    />
                    <input
                      type="number"
                      placeholder="Qty"
                      value={newLogMaterialQty}
                      onChange={e => setNewLogMaterialQty(Number(e.target.value))}
                      className="px-2.5 py-1.5 text-xs border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white rounded-xl"
                    />
                    <input
                      type="number"
                      placeholder={`Val (${currency})`}
                      value={newLogMaterialVal}
                      onChange={e => setNewLogMaterialVal(Number(e.target.value))}
                      className="px-2.5 py-1.5 text-xs border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white rounded-xl"
                    />
                  </div>
                </div>

                {/* Work Summary & Tasks */}
                <div>
                  <label className="text-xs font-bold text-[#3B423D] block mb-1">
                    Daily Progress Summary & Milestones *
                  </label>
                  <textarea
                    rows={2}
                    required
                    placeholder="e.g. Sub-grade excavation completed. 200 sq.ft lawn levelling accomplished..."
                    value={newLogSummary}
                    onChange={e => setNewLogSummary(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white rounded-xl focus:outline-none focus:border-[#143D2B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Completed Task 1 (e.g. Tree pit digging)"
                    value={newLogTask1}
                    onChange={e => setNewLogTask1(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="Completed Task 2 (e.g. Mainline trenching)"
                    value={newLogTask2}
                    onChange={e => setNewLogTask2(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-[#EAE5DC] bg-[#FAF8F4] focus:bg-white rounded-xl"
                  />
                </div>

                {/* Daily Progress Summary & Scheduled Milestones Tick Section */}
                <div className="p-4 bg-[#FAF8F4] rounded-2xl border border-[#EAE5DC] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[#1E2522] block uppercase tracking-wider">
                        Scheduled Milestones Progress & Remarks
                      </span>
                      <p className="text-[11px] text-[#6B726E]">
                        Tick status (Completed / In Progress / Pending), adjust % and record supervisor remarks.
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#DDF0E4] text-[#164A31] border border-[#CBE4D4]">
                      Supervisor Checklist
                    </span>
                  </div>

                  {(() => {
                    const currentProj = projects.find(p => p.id === newLogProjectId);
                    const milestones = currentProj?.step4Planning?.milestones || [];

                    if (milestones.length === 0) {
                      return (
                        <div className="p-3 bg-white rounded-xl border border-dashed border-[#DFD8CC] text-center text-[11px] text-[#8A918D]">
                          No scheduled milestones configured in Step 4 Planning for this site yet.
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                        {milestones.map(m => {
                          const state = selectedMilestoneUpdates[m.id] || {
                            status: m.status,
                            progressPercent: m.progressPercent || 0,
                            remarksNote: m.notes || '',
                          };

                          const updateField = (field: 'status' | 'progressPercent' | 'remarksNote', val: any) => {
                            setSelectedMilestoneUpdates(prev => ({
                              ...prev,
                              [m.id]: {
                                ...(prev[m.id] || {
                                  status: m.status,
                                  progressPercent: m.progressPercent || 0,
                                  remarksNote: m.notes || '',
                                }),
                                [field]: val,
                                ...(field === 'status' && val === 'Completed' ? { progressPercent: 100 } : {}),
                                ...(field === 'status' && val === 'Pending' && state.progressPercent === 100 ? { progressPercent: 0 } : {}),
                              },
                            }));
                          };

                          return (
                            <div
                              key={m.id}
                              className={`p-3 rounded-xl border transition-all ${
                                state.status === 'Completed'
                                  ? 'bg-[#E2F2E8]/60 border-[#CBE4D4]'
                                  : state.status === 'In Progress'
                                  ? 'bg-[#FCF3E1]/70 border-[#F3E5C8]'
                                  : 'bg-white border-[#EAE5DC]'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-[#1E2522] text-xs">{m.title}</span>
                                  {m.phase && (
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F7F3EC] text-[#5E4B3C] font-semibold">
                                      {m.phase}
                                    </span>
                                  )}
                                </div>

                                {/* Status Radio / Ticks: Completed / In Progress / Pending */}
                                <div className="flex items-center gap-1.5">
                                  {(['Pending', 'In Progress', 'Completed'] as const).map(st => (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() => updateField('status', st)}
                                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                        state.status === st
                                          ? st === 'Completed'
                                            ? 'bg-black text-white'
                                            : st === 'In Progress'
                                            ? 'bg-[#7A5108] text-white'
                                            : 'bg-[#4B524E] text-white'
                                          : 'bg-white text-[#5E4B3C] border border-[#EAE5DC] hover:bg-[#FAF8F4]'
                                      }`}
                                    >
                                      {state.status === st && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                      <span>{st}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Percentage Slider & Direct Number Input */}
                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                                <div className="sm:col-span-4 flex items-center gap-2">
                                  <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="5"
                                    value={state.progressPercent}
                                    onChange={e => {
                                      const p = Number(e.target.value);
                                      updateField('progressPercent', p);
                                      if (p === 100) updateField('status', 'Completed');
                                      else if (p > 0 && state.status === 'Pending') updateField('status', 'In Progress');
                                    }}
                                    className="w-full accent-[#143D2B] h-1.5"
                                  />
                                  <span className="font-mono font-bold text-xs text-[#1E2522] w-10 text-right tabular-nums">
                                    {state.progressPercent}%
                                  </span>
                                </div>

                                {/* Remarks Note Input */}
                                <div className="sm:col-span-8">
                                  <input
                                    type="text"
                                    placeholder="Supervisor remarks note (e.g. 80% trenching finished, inspection done)"
                                    value={state.remarksNote}
                                    onChange={e => updateField('remarksNote', e.target.value)}
                                    className="w-full px-2.5 py-1 text-[11px] border border-[#EAE5DC] rounded-lg bg-white placeholder:text-[#8A918D]"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* Daily Site Photo Upload Section */}
                <div className="p-4 bg-[#FAF8F4] rounded-2xl border border-[#EAE5DC] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[#1E2522] block uppercase tracking-wider">
                        Daily Site Operation Photos
                      </span>
                      <p className="text-[11px] text-[#6B726E]">
                        Upload daily site photos or capture on mobile to attach to this ledger log.
                      </p>
                    </div>
                    <label className="cursor-pointer flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full transition-colors">
                      <Camera className="w-3.5 h-3.5 text-[#A7E3BF]" />
                      <span>+ Add Photos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={e => {
                          const files = Array.from(e.target.files || []);
                          files.forEach(file => {
                            const reader = new FileReader();
                            reader.onload = ev => {
                              if (ev.target?.result) {
                                setNewLogPhotos(prev => [...prev, ev.target!.result as string]);
                              }
                            };
                            reader.readAsDataURL(file);
                          });
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {newLogPhotos.length === 0 ? (
                    <div className="p-4 bg-white rounded-xl border border-dashed border-[#DFD8CC] text-center text-xs text-[#8A918D]">
                      <ImageIcon className="w-6 h-6 mx-auto mb-1 text-[#B8B1A6]" />
                      <span>No photos attached yet. Tap "+ Add Photos" or take pictures with mobile camera.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                      {newLogPhotos.map((url, idx) => (
                        <div key={idx} className="relative group rounded-xl overflow-hidden border border-[#EAE5DC] bg-black aspect-video">
                          <img src={url} alt={`Site photo ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setNewLogPhotos(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1.5 right-1.5 p-1 bg-black/70 hover:bg-rose-600 text-white rounded-full transition-colors cursor-pointer"
                            title="Remove photo"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.2 rounded bg-black/60 text-white text-[9px] font-mono">
                            Photo #{idx + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Form Action Buttons */}
                <div className="pt-4 border-t border-[#F1EDE5] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAddLogModal(false)}
                    className="py-2.5 px-5 rounded-full font-bold text-xs text-[#5E4B3C] hover:text-[#1E2522] bg-[#F7F3EC] border border-[#E6DFD3] transition-colors text-center cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-center"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#A7E3BF]" />
                    <span>Save Daily Log</span>
                  </button>
                </div>
              </form>
        </AdaptiveModalShell>
      )}

      {/* Photo Lightbox / Preview Modal */}
      {previewPhotoUrl && (
        <AdaptiveModalShell
          isOpen={true}
          onClose={() => setPreviewPhotoUrl(null)}
          title="Site Operation Photo"
          subtitle="Captured on site inspection"
          icon={<Camera className="w-5 h-5 text-[#143D2B]" />}
          defaultMode="popup"
          extendPopupWidth="max-w-4xl"
          extendSidebarWidth="w-full sm:w-[600px]"
          bodyClassName="p-3 sm:p-4 bg-black/95 flex items-center justify-center min-h-[300px]"
          footer={
            <div className="flex justify-end w-full">
              <button
                type="button"
                onClick={() => setPreviewPhotoUrl(null)}
                className="py-2 px-5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-colors cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          }
        >
          <img
            src={previewPhotoUrl}
            alt="Site operation inspection"
            className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
          />
        </AdaptiveModalShell>
      )}
    </div>
  );
};
