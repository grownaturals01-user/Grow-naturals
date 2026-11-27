import React, { useState } from 'react';
import { LandscapingProject, DailyOperationLog, DailyExpenseItem, DailyMaterialUsed } from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { calculateDailyLogTotal, formatCurrency } from '../../utils/calculations';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import {
  User,
  Plus,
  Trash2,
  Coffee,
  Utensils,
  Fuel,
  Truck,
  Wrench,
  CheckCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Sun,
  CloudRain,
  X,
  Pencil,
  Camera,
  Image as ImageIcon,
  CheckCircle2,
  Check,
  Eye,
  Upload
} from 'lucide-react';

interface Step5DailyOperationsProps {
  project: LandscapingProject;
}

export const Step5DailyOperations: React.FC<Step5DailyOperationsProps> = ({ project }) => {
  const {
    addDailyOperationLog,
    updateDailyOperationLog,
    deleteDailyOperationLog,
    updateMilestoneStatus,
    addProjectDocument,
    setSelectedStep,
    currency,
  } = useProjects();
  const [expandedLogId, setExpandedLogId] = useState<string | null>(project.step5DailyOperations[0]?.id || null);
  const [showAddForm, setShowAddForm] = useState(false);

  // New day log form state
  const today = new Date().toISOString().split('T')[0];
  const [logDate, setLogDate] = useState(today);
  const [weather, setWeather] = useState<DailyOperationLog['weather']>('Sunny & Clear');
  const [skilledCount, setSkilledCount] = useState(2);
  const [skilledWage, setSkilledWage] = useState(950);
  const [unskilledCount, setUnskilledCount] = useState(4);
  const [unskilledWage, setUnskilledWage] = useState(650);
  const [contractTeam, setContractTeam] = useState('');
  const [contractAmt, setContractAmt] = useState(0);

  const [supervisorSalary, setSupervisorSalary] = useState(project.step4Planning.supervisorSalaryDailyRate || 1200);

  // Daily expenses
  const [teaSnacks, setTeaSnacks] = useState(300);
  const [foodMeals, setFoodMeals] = useState(650);
  const [fuelDiesel, setFuelDiesel] = useState(0);
  const [localTempo, setLocalTempo] = useState(0);
  const [toolsConsumables, setToolsConsumables] = useState(0);
  const [miscExp, setMiscExp] = useState(0);
  const [miscDesc, setMiscDesc] = useState('');

  // Material used
  const [materialName, setMaterialName] = useState('');
  const [materialQty, setMaterialQty] = useState(1);
  const [materialUnit, setMaterialUnit] = useState('Lot');
  const [materialVal, setMaterialVal] = useState(0);

  const [workSummary, setWorkSummary] = useState('');
  const [task1, setTask1] = useState('');
  const [task2, setTask2] = useState('');

  // Photos & Milestones state
  const [logPhotos, setLogPhotos] = useState<string[]>([]);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [milestoneUpdates, setMilestoneUpdates] = useState<Record<string, {
    status: 'Pending' | 'In Progress' | 'Completed';
    progressPercent: number;
    remarksNote: string;
  }>>({});

  // Cumulative metrics
  let totalLabourIncurred = 0;
  let totalSupervisorIncurred = 0;
  let totalDailyExpensesIncurred = 0;
  let totalMaterialsIncurred = 0;

  project.step5DailyOperations.forEach(log => {
    const calc = calculateDailyLogTotal(log);
    totalLabourIncurred += calc.labourCost;
    totalSupervisorIncurred += calc.supervisorCost;
    totalDailyExpensesIncurred += calc.expensesCost;
    totalMaterialsIncurred += calc.materialsCost;
  });

  const totalOperationsBurn = totalLabourIncurred + totalSupervisorIncurred + totalDailyExpensesIncurred + totalMaterialsIncurred;

  const [editingLogId, setEditingLogId] = useState<string | null>(null);

  const handleOpenAddForm = () => {
    setEditingLogId(null);
    setLogDate(new Date().toISOString().split('T')[0]);
    setWeather('Sunny & Clear');
    setSkilledCount(2);
    setSkilledWage(950);
    setUnskilledCount(4);
    setUnskilledWage(650);
    setContractTeam('');
    setContractAmt(0);
    setSupervisorSalary(project.step4Planning.supervisorSalaryDailyRate || 1200);
    setTeaSnacks(300);
    setFoodMeals(650);
    setFuelDiesel(0);
    setLocalTempo(0);
    setToolsConsumables(0);
    setMiscExp(0);
    setMiscDesc('');
    setMaterialName('');
    setMaterialQty(1);
    setMaterialUnit('Lot');
    setMaterialVal(0);
    setWorkSummary('');
    setTask1('');
    setTask2('');
    setLogPhotos([]);

    // Initialize scheduled milestones from project planning
    const initMilestones: Record<string, { status: any; progressPercent: number; remarksNote: string }> = {};
    (project.step4Planning.milestones || []).forEach(m => {
      initMilestones[m.id] = {
        status: m.status,
        progressPercent: m.progressPercent || 0,
        remarksNote: m.notes || '',
      };
    });
    setMilestoneUpdates(initMilestones);
    setShowAddForm(true);
  };

  const handleStartEditLog = (log: DailyOperationLog) => {
    setEditingLogId(log.id);
    setLogDate(log.date);
    setWeather(log.weather);
    setSkilledCount(log.workers.skilledWorkersCount);
    setSkilledWage(log.workers.skilledDailyWageRate);
    setUnskilledCount(log.workers.unskilledWorkersCount);
    setUnskilledWage(log.workers.unskilledDailyWageRate);
    setContractTeam(log.workers.contractLabourTeamName || '');
    setContractAmt(log.workers.contractLabourAmount || 0);
    setSupervisorSalary(log.supervisorSalaryAllocation || 0);

    const tea = log.expenses.find(e => e.category === 'Tea & Snacks')?.amount || 0;
    const food = log.expenses.find(e => e.category === 'Food & Meals')?.amount || 0;
    const fuel = log.expenses.find(e => e.category === 'Fuel & Diesel')?.amount || 0;
    const tempo = log.expenses.find(e => e.category === 'Local Tempo / Transport')?.amount || 0;
    const tools = log.expenses.find(e => e.category === 'Consumables & Tools')?.amount || 0;
    const misc = log.expenses.find(e => e.category === 'Miscellaneous');
    setTeaSnacks(tea);
    setFoodMeals(food);
    setFuelDiesel(fuel);
    setLocalTempo(tempo);
    setToolsConsumables(tools);
    setMiscExp(misc ? misc.amount : 0);
    setMiscDesc(misc ? misc.description : '');

    const mat = log.materialsUsed[0];
    if (mat) {
      setMaterialName(mat.materialName);
      setMaterialQty(mat.quantityUsed);
      setMaterialUnit(mat.unit);
      setMaterialVal(mat.approxValue);
    } else {
      setMaterialName('');
      setMaterialQty(1);
      setMaterialUnit('Lot');
      setMaterialVal(0);
    }

    setWorkSummary(log.workSummary);
    setTask1(log.completedTasks[0] || '');
    setTask2(log.completedTasks[1] || '');
    setLogPhotos(log.photoUrls || []);

    const initialMilestones: Record<string, { status: any; progressPercent: number; remarksNote: string }> = {};
    (project.step4Planning.milestones || []).forEach(m => {
      const match = (log.milestoneUpdates || []).find(u => u.milestoneId === m.id);
      if (match) {
        initialMilestones[m.id] = {
          status: match.status,
          progressPercent: match.progressPercent,
          remarksNote: match.remarksNote || '',
        };
      } else {
        initialMilestones[m.id] = {
          status: m.status,
          progressPercent: m.progressPercent || 0,
          remarksNote: m.notes || '',
        };
      }
    });
    setMilestoneUpdates(initialMilestones);
    setShowAddForm(true);
  };

  const handleCreateLog = (e: React.FormEvent) => {
    e.preventDefault();

    const expenses: DailyExpenseItem[] = [];
    if (teaSnacks > 0) {
      expenses.push({ id: `exp-tea-${Date.now()}`, category: 'Tea & Snacks', description: 'Daily chai, tea, biscuits & water', amount: Number(teaSnacks) });
    }
    if (foodMeals > 0) {
      expenses.push({ id: `exp-food-${Date.now()}`, category: 'Food & Meals', description: 'Crew lunch meals', amount: Number(foodMeals) });
    }
    if (fuelDiesel > 0) {
      expenses.push({ id: `exp-fuel-${Date.now()}`, category: 'Fuel & Diesel', description: 'Machinery & generator fuel', amount: Number(fuelDiesel) });
    }
    if (localTempo > 0) {
      expenses.push({ id: `exp-tempo-${Date.now()}`, category: 'Local Tempo / Transport', description: 'Local site transport / tempo trip', amount: Number(localTempo) });
    }
    if (toolsConsumables > 0) {
      expenses.push({ id: `exp-tools-${Date.now()}`, category: 'Consumables & Tools', description: 'Blades, strings, adhesives, small tools', amount: Number(toolsConsumables) });
    }
    if (miscExp > 0) {
      expenses.push({ id: `exp-misc-${Date.now()}`, category: 'Miscellaneous', description: miscDesc.trim() || 'Site incidentals', amount: Number(miscExp) });
    }

    const materialsUsed: DailyMaterialUsed[] = [];
    if (materialName.trim()) {
      materialsUsed.push({
        id: `mat-${Date.now()}`,
        materialName: materialName.trim(),
        quantityUsed: Number(materialQty) || 1,
        unit: materialUnit.trim() || 'Units',
        approxValue: Number(materialVal) || 0,
      });
    }

    const completedTasks: string[] = [];
    if (task1.trim()) completedTasks.push(task1.trim());
    if (task2.trim()) completedTasks.push(task2.trim());

    // Prepare milestone updates list
    const updatesList = (project.step4Planning.milestones || []).map(m => {
      const state = milestoneUpdates[m.id] || {
        status: m.status,
        progressPercent: m.progressPercent || 0,
        remarksNote: m.notes || '',
      };
      return {
        milestoneId: m.id,
        milestoneTitle: m.title,
        status: state.status,
        progressPercent: state.progressPercent,
        remarksNote: state.remarksNote,
      };
    });

    // Sync updates to project schedule milestones
    updatesList.forEach(u => {
      updateMilestoneStatus(project.id, u.milestoneId, {
        status: u.status,
        progressPercent: u.progressPercent,
        notes: u.remarksNote,
      });
    });

    // Also register newly uploaded photos to project documents repository as Site Photos
    logPhotos.forEach((photoUrl, pIdx) => {
      addProjectDocument(project.id, {
        title: `Daily Site Photo - ${logDate} (#${pIdx + 1})`,
        category: 'Site Photo',
        type: 'file',
        fileName: `DailyLog_${logDate}_${pIdx + 1}.jpg`,
        fileSize: '1.2 MB',
        mimeType: 'image/jpeg',
        url: photoUrl,
        phase: 'During',
        timestamp: `${logDate} 17:30`,
        notes: workSummary || 'Captured during daily site operations',
        uploadedBy: project.step4Planning.supervisorName || 'Site Supervisor',
      });
    });

    if (editingLogId) {
      updateDailyOperationLog(project.id, editingLogId, {
        id: editingLogId,
        date: logDate,
        weather,
        workers: {
          skilledWorkersCount: Number(skilledCount) || 0,
          skilledDailyWageRate: Number(skilledWage) || 0,
          unskilledWorkersCount: Number(unskilledCount) || 0,
          unskilledDailyWageRate: Number(unskilledWage) || 0,
          contractLabourTeamName: contractTeam.trim(),
          contractLabourAmount: Number(contractAmt) || 0,
        },
        supervisorSalaryAllocation: Number(supervisorSalary) || 0,
        expenses,
        materialsUsed,
        workSummary: workSummary.trim() || 'Daily site activity executed as scheduled.',
        completedTasks,
        photoUrls: logPhotos,
        milestoneUpdates: updatesList,
      });
      setEditingLogId(null);
    } else {
      addDailyOperationLog(project.id, {
        date: logDate,
        weather,
        workers: {
          skilledWorkersCount: Number(skilledCount) || 0,
          skilledDailyWageRate: Number(skilledWage) || 0,
          unskilledWorkersCount: Number(unskilledCount) || 0,
          unskilledDailyWageRate: Number(unskilledWage) || 0,
          contractLabourTeamName: contractTeam.trim(),
          contractLabourAmount: Number(contractAmt) || 0,
        },
        supervisorSalaryAllocation: Number(supervisorSalary) || 0,
        expenses,
        materialsUsed,
        workSummary: workSummary.trim() || 'Daily site activity executed as scheduled.',
        completedTasks,
        photoUrls: logPhotos,
        milestoneUpdates: updatesList,
      });
    }

    setShowAddForm(false);
    // Reset fields
    setMaterialName('');
    setWorkSummary('');
    setTask1('');
    setTask2('');
    setLogPhotos([]);
  };

  const handleNextStep = () => {
    setSelectedStep('extra_work');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-neutral-200 rounded-xl p-5">
        <div>
          <div className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
            Step 5 of 7 · On-Site Operations
          </div>
          <h2 className="text-xl font-bold text-neutral-900 mt-1">Daily Project Operations, Wages & Expenses</h2>
          <p className="text-xs text-neutral-500 mt-1">
            Log worker attendance, supervisor salary share, materials used, transport, food, chai/tea, and petty cash.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenAddForm}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Log Daily Site Operations</span>
          </button>
          <button
            onClick={handleNextStep}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
          >
            <span>Extra Work & Payments</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Real-time Operation Cost Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-white border border-neutral-200 rounded-xl p-4">
        <div>
          <span className="text-[11px] font-medium text-neutral-500">Total Worker Wages</span>
          <div className="text-base font-bold text-neutral-900 tabular-nums mt-0.5">
            {formatCurrency(totalLabourIncurred, currency)}
          </div>
        </div>
        <div>
          <span className="text-[11px] font-medium text-neutral-500">Supervisor Salary Share</span>
          <div className="text-base font-bold text-neutral-900 tabular-nums mt-0.5">
            {formatCurrency(totalSupervisorIncurred, currency)}
          </div>
        </div>
        <div>
          <span className="text-[11px] font-medium text-neutral-500">Tea, Food & Site Exp.</span>
          <div className="text-base font-bold text-neutral-900 tabular-nums mt-0.5">
            {formatCurrency(totalDailyExpensesIncurred, currency)}
          </div>
        </div>
        <div>
          <span className="text-[11px] font-medium text-neutral-500">Materials Consumed</span>
          <div className="text-base font-bold text-neutral-900 tabular-nums mt-0.5">
            {formatCurrency(totalMaterialsIncurred, currency)}
          </div>
        </div>
        <div className="bg-emerald-50/70 p-2 rounded-lg border border-emerald-100 flex flex-col justify-center">
          <span className="text-[11px] font-semibold text-emerald-900">Total Operations Burn</span>
          <div className="text-lg font-bold text-emerald-950 tabular-nums">
            {formatCurrency(totalOperationsBurn, currency)}
          </div>
        </div>
      </div>

      {/* Log Today Form Multi-Layout Adaptive Modal/Drawer */}
      {showAddForm && (
        <AdaptiveModalShell
          isOpen={showAddForm}
          onClose={() => {
            setShowAddForm(false);
            setEditingLogId(null);
          }}
          title={editingLogId ? 'Edit Daily Site Operations' : 'Daily Site Operations'}
          subtitle={editingLogId ? 'Update crew muster, expenses, and materials used' : 'Record crew muster, expenses, and materials used today'}
          icon={<User className="w-5 h-5 text-[#166534]" />}
          defaultMode="sidebar"
          defaultSize="extend"
          footer={
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingLogId(null);
                }}
                className="px-4 py-2.5 rounded-full font-bold text-xs text-[#5C6661] hover:text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] transition-all text-center cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="daily-ops-form"
                className="px-6 py-2.5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-all shadow-sm text-center cursor-pointer"
              >
                {editingLogId ? 'Update Day Log' : 'Save Day Log'}
              </button>
            </div>
          }
        >
          <form id="daily-ops-form" onSubmit={handleCreateLog} className="space-y-5">

          {/* Section 1: Date & Weather */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Log Date</label>
              <input
                type="date"
                value={logDate}
                onChange={e => setLogDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#EAE5DC] rounded-xl bg-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Weather on Site</label>
              <select
                value={weather}
                onChange={e => setWeather(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-[#EAE5DC] rounded-xl bg-[#FAF8F4] font-semibold text-[#1E2522]"
              >
                <option value="Sunny & Clear">Sunny & Clear</option>
                <option value="Mild / Overcast">Mild / Overcast</option>
                <option value="Hot & Dry">Hot & Dry</option>
                <option value="Intermittent Rain">Intermittent Rain</option>
                <option value="Heavy Rain">Heavy Rain (Disrupted work)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Supervisor Daily Salary Share ({currency})</label>
              <input
                type="number"
                value={supervisorSalary}
                onChange={e => setSupervisorSalary(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg tabular-nums"
                placeholder="1200"
              />
            </div>
          </div>

          {/* Section 2: Workers & Daily Wages */}
          <div className="border border-neutral-200 rounded-lg p-4 bg-neutral-50/50 space-y-3">
            <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wide">
              Daily Workers & Wages Attendance
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Skilled Workers Count</label>
                <input
                  type="number"
                  min="0"
                  value={skilledCount}
                  onChange={e => setSkilledCount(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Skilled Wage Rate ({currency}/day)</label>
                <input
                  type="number"
                  value={skilledWage}
                  onChange={e => setSkilledWage(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Unskilled / Helpers Count</label>
                <input
                  type="number"
                  min="0"
                  value={unskilledCount}
                  onChange={e => setUnskilledCount(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Helper Wage Rate ({currency}/day)</label>
                <input
                  type="number"
                  value={unskilledWage}
                  onChange={e => setUnskilledWage(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-neutral-200">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Contract Labour Team Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Specialized Turf Laying Gang"
                  value={contractTeam}
                  onChange={e => setContractTeam(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Contract Labour Payment ({currency})</label>
                <input
                  type="number"
                  value={contractAmt}
                  onChange={e => setContractAmt(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Daily Site Expenses (Tea, Food, Fuel, Tempo) */}
          <div className="border border-neutral-200 rounded-lg p-4 bg-neutral-50/50 space-y-3">
            <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wide">
              Daily Operational Site Expenses
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1 flex items-center gap-1">
                  <Coffee className="w-3.5 h-3.5 text-amber-700" />
                  <span>Tea & Chai ({currency})</span>
                </label>
                <input
                  type="number"
                  value={teaSnacks}
                  onChange={e => setTeaSnacks(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1 flex items-center gap-1">
                  <Utensils className="w-3.5 h-3.5 text-orange-700" />
                  <span>Food & Lunch ({currency})</span>
                </label>
                <input
                  type="number"
                  value={foodMeals}
                  onChange={e => setFoodMeals(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1 flex items-center gap-1">
                  <Fuel className="w-3.5 h-3.5 text-red-700" />
                  <span>Fuel & Diesel ({currency})</span>
                </label>
                <input
                  type="number"
                  value={fuelDiesel}
                  onChange={e => setFuelDiesel(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1 flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-blue-700" />
                  <span>Tempo / Transport ({currency})</span>
                </label>
                <input
                  type="number"
                  value={localTempo}
                  onChange={e => setLocalTempo(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-neutral-200">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1 flex items-center gap-1">
                  <Wrench className="w-3.5 h-3.5 text-neutral-700" />
                  <span>Consumables & Tools ({currency})</span>
                </label>
                <input
                  type="number"
                  value={toolsConsumables}
                  onChange={e => setToolsConsumables(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Miscellaneous Petty Cash ({currency})</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={miscExp}
                    onChange={e => setMiscExp(Number(e.target.value))}
                    className="w-24 px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
                  />
                  <input
                    type="text"
                    placeholder="Description of misc expense"
                    value={miscDesc}
                    onChange={e => setMiscDesc(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Materials Received / Used today */}
          <div className="border border-neutral-200 rounded-lg p-4 bg-neutral-50/50 space-y-3">
            <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wide">
              Materials Used / Received on Site Today (Optional)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                placeholder="Material Name (e.g. Tipper Truck Red Soil)"
                value={materialName}
                onChange={e => setMaterialName(e.target.value)}
                className="sm:col-span-6 px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
              />
              <input
                type="number"
                placeholder="Qty"
                value={materialQty}
                onChange={e => setMaterialQty(Number(e.target.value))}
                className="sm:col-span-2 px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
              />
              <input
                type="text"
                placeholder="Unit"
                value={materialUnit}
                onChange={e => setMaterialUnit(e.target.value)}
                className="sm:col-span-2 px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
              />
              <input
                type="number"
                placeholder="Value"
                value={materialVal}
                onChange={e => setMaterialVal(Number(e.target.value))}
                className="sm:col-span-2 px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white tabular-nums"
              />
            </div>
          </div>

          {/* Section 5: Summary notes */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Work Accomplished Summary</label>
              <textarea
                rows={2}
                value={workSummary}
                onChange={e => setWorkSummary(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg resize-none"
                placeholder="Detailed summary of work completed by the crew today..."
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Completed Task 1 (e.g. Lawn sub-base grading)"
                value={task1}
                onChange={e => setTask1(e.target.value)}
                className="px-3 py-1.5 text-xs border border-neutral-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="Completed Task 2 (e.g. Areca palm planting)"
                value={task2}
                onChange={e => setTask2(e.target.value)}
                className="px-3 py-1.5 text-xs border border-neutral-300 rounded-lg"
              />
            </div>
          </div>

          {/* Section 6: Daily Progress Summary & Milestones Supervisor Checklist */}
          <div className="border border-neutral-200 rounded-xl p-4 bg-white space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wide flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>Daily Progress Summary & Milestones Checklist</span>
                </h4>
                <p className="text-[11px] text-neutral-500">
                  Tick milestone status (Completed / In Progress / Pending), adjust % progress, and record supervisor remarks note.
                </p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                Site Supervisor
              </span>
            </div>

            {(project.step4Planning.milestones || []).length === 0 ? (
              <div className="p-3 bg-neutral-50 rounded-xl border border-dashed border-neutral-200 text-center text-[11px] text-neutral-400">
                No scheduled milestones configured in Step 4 Advance Planning.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {project.step4Planning.milestones.map(m => {
                  const state = milestoneUpdates[m.id] || {
                    status: m.status,
                    progressPercent: m.progressPercent || 0,
                    remarksNote: m.notes || '',
                  };

                  const updateField = (field: 'status' | 'progressPercent' | 'remarksNote', val: any) => {
                    setMilestoneUpdates(prev => ({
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
                          ? 'bg-emerald-50/70 border-emerald-300'
                          : state.status === 'In Progress'
                          ? 'bg-amber-50/70 border-amber-300'
                          : 'bg-white border-neutral-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-neutral-900 text-xs">{m.title}</span>
                          {m.phase && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-100 text-neutral-600 font-medium">
                              {m.phase}
                            </span>
                          )}
                        </div>

                        {/* Status Ticks: Pending / In Progress / Completed */}
                        <div className="flex items-center gap-1.5">
                          {(['Pending', 'In Progress', 'Completed'] as const).map(st => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateField('status', st)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                state.status === st
                                  ? st === 'Completed'
                                    ? 'bg-emerald-700 text-white shadow-2xs'
                                    : st === 'In Progress'
                                    ? 'bg-amber-600 text-white shadow-2xs'
                                    : 'bg-neutral-700 text-white shadow-2xs'
                                  : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
                              }`}
                            >
                              {state.status === st && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              <span>{st}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Percentage Slider & Remarks Note Input */}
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
                            className="w-full accent-emerald-800 h-1.5 cursor-pointer"
                          />
                          <span className="font-mono font-bold text-xs text-neutral-800 w-10 text-right tabular-nums">
                            {state.progressPercent}%
                          </span>
                        </div>

                        <div className="sm:col-span-8">
                          <input
                            type="text"
                            placeholder="Supervisor remarks note (e.g. grading completed, inspection passed)"
                            value={state.remarksNote}
                            onChange={e => updateField('remarksNote', e.target.value)}
                            className="w-full px-2.5 py-1 text-[11px] border border-neutral-300 rounded-lg bg-white placeholder:text-neutral-400"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 7: Daily Site Operation Photos */}
          <div className="border border-neutral-200 rounded-xl p-4 bg-white space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wide flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-[#0d4777]" />
                  <span>Daily Site Operation Photos</span>
                </h4>
                <p className="text-[11px] text-neutral-500">
                  Capture or upload daily site progress photos directly from mobile camera or file gallery.
                </p>
              </div>

              <label className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-xl transition-all shadow-xs active:scale-95">
                <Camera className="w-3.5 h-3.5" />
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
                          setLogPhotos(prev => [...prev, ev.target!.result as string]);
                        }
                      };
                      reader.readAsDataURL(file);
                    });
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            {logPhotos.length === 0 ? (
              <div className="p-4 bg-neutral-50 rounded-xl border border-dashed border-neutral-300 text-center text-xs text-neutral-400">
                <ImageIcon className="w-6 h-6 mx-auto mb-1 text-neutral-300" />
                <span>No photos attached yet. Tap "+ Add Photos" or capture with mobile camera.</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {logPhotos.map((url, idx) => (
                  <div key={idx} className="relative group rounded-xl overflow-hidden border border-neutral-200 bg-black aspect-video shadow-2xs">
                    <img src={url} alt={`Site photo ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setLogPhotos(prev => prev.filter((_, i) => i !== idx))}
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

          </form>
        </AdaptiveModalShell>
      )}

      {/* Chronological Day Logs Register */}
      <div className="space-y-3">
        {project.step5DailyOperations.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
            <User className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-neutral-900">No Daily Operations Logged Yet</h4>
            <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
              Click &quot;Log Daily Site Operations&quot; above to record worker attendance, daily wages, supervisor salary, chai/tea, and materials.
            </p>
            <button
              onClick={handleOpenAddForm}
              className="mt-4 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-800 rounded-lg cursor-pointer"
            >
              Log First Day Entry
            </button>
          </div>
        ) : (
          project.step5DailyOperations.map(log => {
            const isExpanded = expandedLogId === log.id;
            const calc = calculateDailyLogTotal(log);

            return (
              <div
                key={log.id}
                className="bg-white border border-neutral-200 rounded-xl overflow-hidden transition-shadow hover:shadow-xs"
              >
                {/* Header row */}
                <div
                  onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-neutral-50/60"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold text-xs">
                      {log.date.split('-')[2]}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-neutral-900">{log.date}</span>
                        <span aria-hidden="true" className="text-neutral-300">·</span>
                        <span className="text-xs text-neutral-600 flex items-center gap-1">
                          {log.weather.includes('Rain') ? <CloudRain className="w-3 h-3 text-blue-500" /> : <Sun className="w-3 h-3 text-amber-500" />}
                          {log.weather}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5 line-clamp-1">{log.workSummary}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs font-semibold text-neutral-500">Day Total Burn</div>
                      <div className="text-sm font-bold text-neutral-900 tabular-nums">
                        {formatCurrency(calc.dayTotal, currency)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <EditActionButton
                        onClick={e => {
                          e.stopPropagation();
                          handleStartEditLog(log);
                        }}
                        title="Edit log"
                      />
                      <DeleteActionButton
                        onClick={e => {
                          e.stopPropagation();
                          deleteDailyOperationLog(project.id, log.id);
                        }}
                        title="Delete log"
                      />
                    </div>

                    <div className="text-neutral-400">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-neutral-100 p-5 bg-neutral-50/50 space-y-4 text-xs">
                    {/* Worker Attendance */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-3.5 rounded-lg border border-neutral-200">
                      <div>
                        <span className="text-neutral-500 font-medium block">Worker Attendance & Wages:</span>
                        <div className="mt-1 font-semibold text-neutral-900">
                          {log.workers.skilledWorkersCount} Skilled ({formatCurrency(log.workers.skilledDailyWageRate, currency)}/day) = {formatCurrency(log.workers.skilledWorkersCount * log.workers.skilledDailyWageRate, currency)}
                        </div>
                        <div className="text-neutral-700">
                          {log.workers.unskilledWorkersCount} Helpers ({formatCurrency(log.workers.unskilledDailyWageRate, currency)}/day) = {formatCurrency(log.workers.unskilledWorkersCount * log.workers.unskilledDailyWageRate, currency)}
                        </div>
                        {log.workers.contractLabourAmount > 0 && (
                          <div className="text-neutral-700">
                            Contract: {log.workers.contractLabourTeamName} = {formatCurrency(log.workers.contractLabourAmount, currency)}
                          </div>
                        )}
                      </div>

                      <div>
                        <span className="text-neutral-500 font-medium block">Supervisor Allocation:</span>
                        <div className="mt-1 font-semibold text-neutral-900">
                          {formatCurrency(log.supervisorSalaryAllocation, currency)}
                        </div>
                        <span className="text-[11px] text-neutral-500">
                          Lead: {project.step4Planning.supervisorName || 'Site Supervisor'}
                        </span>
                      </div>

                      <div>
                        <span className="text-neutral-500 font-medium block">Materials Consumed:</span>
                        {log.materialsUsed.length === 0 ? (
                          <div className="mt-1 text-neutral-500">None logged for this day</div>
                        ) : (
                          log.materialsUsed.map((m, i) => (
                            <div key={i} className="mt-1 text-neutral-900 font-medium">
                              {m.materialName} ({m.quantityUsed} {m.unit}) · {formatCurrency(m.approxValue, currency)}
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Expenses breakdown */}
                    {log.expenses.length > 0 && (
                      <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
                        <span className="text-neutral-500 font-medium block mb-2">Daily Site Expenses Breakdown:</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {log.expenses.map(exp => (
                            <div key={exp.id} className="flex items-center justify-between p-2 rounded bg-neutral-50 border border-neutral-100">
                              <div>
                                <span className="font-semibold text-neutral-800">{exp.category}</span>
                                <div className="text-[11px] text-neutral-500">{exp.description}</div>
                              </div>
                              <span className="font-bold text-neutral-900 tabular-nums">
                                {formatCurrency(exp.amount, currency)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tasks completed */}
                    {log.completedTasks.length > 0 && (
                      <div>
                        <span className="text-neutral-500 font-medium block mb-1">Key Completed Milestones:</span>
                        <div className="flex flex-wrap gap-2">
                          {log.completedTasks.map((task, idx) => (
                            <span key={idx} className="bg-white border border-neutral-200 text-neutral-800 px-2.5 py-1 rounded text-xs flex items-center gap-1 font-medium">
                              <CheckCircle className="w-3 h-3 text-emerald-600" />
                              {task}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Milestone Progress Updates & Supervisor Remarks */}
                    {(log.milestoneUpdates || []).length > 0 && (
                      <div className="bg-white p-3.5 rounded-lg border border-neutral-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-neutral-700 font-bold block flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            <span>Daily Milestone Progress & Remarks:</span>
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Supervisor Checklist
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {log.milestoneUpdates?.map((mu, mIdx) => (
                            <div
                              key={mIdx}
                              className="p-2.5 rounded-lg bg-neutral-50/80 border border-neutral-200 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="font-bold text-neutral-800 text-xs truncate">
                                  {mu.milestoneTitle}
                                </span>
                                <span
                                  className={`px-2 py-0.2 rounded-full font-bold text-[10px] shrink-0 ${
                                    mu.status === 'Completed'
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      : mu.status === 'In Progress'
                                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                      : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                                  }`}
                                >
                                  {mu.status} · {mu.progressPercent}%
                                </span>
                              </div>

                              <div className="w-full bg-neutral-200 h-1.5 rounded-full overflow-hidden">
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

                              {mu.remarksNote && (
                                <p className="text-[11px] text-neutral-600 italic">
                                  &quot;{mu.remarksNote}&quot;
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Attached Daily Photos */}
                    {(log.photoUrls || []).length > 0 && (
                      <div className="bg-white p-3.5 rounded-lg border border-neutral-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-neutral-700 font-bold block flex items-center gap-1.5">
                            <Camera className="w-3.5 h-3.5 text-[#0d4777]" />
                            <span>Attached Site Photos ({(log.photoUrls || []).length})</span>
                          </span>
                          <span className="text-[11px] text-neutral-400">Tap photo to enlarge</span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {log.photoUrls?.map((pUrl, pIdx) => (
                            <div
                              key={pIdx}
                              onClick={() => setPreviewPhoto(pUrl)}
                              className="group relative rounded-xl overflow-hidden border border-neutral-200 bg-black aspect-video cursor-pointer shadow-2xs hover:shadow-md transition-all"
                            >
                              <img
                                src={pUrl}
                                alt={`Site Photo ${pIdx + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="px-2 py-1 rounded bg-white/90 text-neutral-900 text-[10px] font-bold flex items-center gap-1 shadow-xs">
                                  <Eye className="w-3 h-3" />
                                  <span>Enlarge</span>
                                </span>
                              </div>
                              <span className="absolute bottom-1 left-1 px-1.5 py-0.2 rounded bg-black/60 text-white text-[9px] font-mono">
                                Photo #{pIdx + 1}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Photo Lightbox / Preview Modal */}
      {previewPhoto && (
        <AdaptiveModalShell
          isOpen={true}
          onClose={() => setPreviewPhoto(null)}
          title="Daily Site Operation Photo"
          subtitle={`Logged on site for ${project.title}`}
          icon={<Camera className="w-5 h-5 text-emerald-800" />}
          defaultMode="popup"
          extendPopupWidth="max-w-4xl"
          extendSidebarWidth="w-full sm:w-[600px]"
          bodyClassName="p-3 sm:p-4 bg-black/95 flex items-center justify-center min-h-[300px]"
          footer={
            <div className="flex justify-end w-full">
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="py-2 px-5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-colors cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          }
        >
          <img
            src={previewPhoto}
            alt="Daily Site Photo"
            className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
          />
        </AdaptiveModalShell>
      )}
    </div>
  );
};
