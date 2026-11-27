import React, { useState, useRef, useEffect } from 'react';
import {
  LandscapingProject,
  DailyOperationLog,
  DailyWorkerRoleEntry,
  PartPayment,
  ExtraWorkItem,
  SitePhoto,
} from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { compressImageFile } from '../../utils/imageUpload';
import {
  X,
  Check,
  Calendar,
  Users,
  Receipt,
  Coins,
  Camera,
  Sparkles,
  Award,
  AlertTriangle,
  Upload,
  RefreshCw,
  Trash2,
  Plus,
  Image as ImageIcon,
  Copy,
} from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';

/* =========================================================================
   1. ADD DAILY LOG MODAL
   ========================================================================= */
interface AddDailyLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: LandscapingProject;
  onSuccess: (msg: string) => void;
}

export const AddDailyLogModal: React.FC<AddDailyLogModalProps> = ({
  isOpen,
  onClose,
  project,
  onSuccess,
}) => {
  const { addDailyOperationLog } = useProjects();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [weather, setWeather] = useState<DailyOperationLog['weather']>('Sunny & Clear');
  const [skilledCount, setSkilledCount] = useState(3);
  const [skilledRate, setSkilledRate] = useState(950);
  const [unskilledCount, setUnskilledCount] = useState(6);
  const [unskilledRate, setUnskilledRate] = useState(650);
  const [supervisorSalary, setSupervisorSalary] = useState(1500);
  const [teaSnacks, setTeaSnacks] = useState(800);
  const [customRoles, setCustomRoles] = useState<DailyWorkerRoleEntry[]>([]);
  const [workSummary, setWorkSummary] = useState('');
  const [tasksDone, setTasksDone] = useState('');
  const [copiedPrevNotice, setCopiedPrevNotice] = useState(false);

  if (!isOpen) return null;

  const previousLog = [...(project.step5DailyOperations || [])].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  )[0];

  const handleCopyPreviousCrew = () => {
    if (!previousLog) return;
    setSkilledCount(previousLog.workers?.skilledWorkersCount ?? 0);
    setSkilledRate(previousLog.workers?.skilledDailyWageRate ?? 950);
    setUnskilledCount(previousLog.workers?.unskilledWorkersCount ?? 0);
    setUnskilledRate(previousLog.workers?.unskilledDailyWageRate ?? 650);
    setSupervisorSalary(previousLog.supervisorSalaryAllocation ?? 0);
    const prevTea = (previousLog.expenses || [])
      .filter((ex) => ex.category === 'Tea & Snacks')
      .reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);
    setTeaSnacks(prevTea);
    setCustomRoles(
      (previousLog.workers?.customRoles || []).map((r, idx) => ({
        ...r,
        id: `role-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      }))
    );
    setCopiedPrevNotice(true);
    setTimeout(() => setCopiedPrevNotice(false), 2500);
  };

  const handleAddCustomRole = (presetName = '', defaultRate = 800) => {
    setCustomRoles((prev) => [
      ...prev,
      {
        id: `role-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        roleName: presetName,
        count: 1,
        dailyRate: defaultRate,
      },
    ]);
  };

  const handleUpdateCustomRole = (
    id: string,
    patch: Partial<DailyWorkerRoleEntry>
  ) => {
    setCustomRoles((prev) =>
      prev.map((role) => (role.id === id ? { ...role, ...patch } : role))
    );
  };

  const handleRemoveCustomRole = (id: string) => {
    setCustomRoles((prev) => prev.filter((role) => role.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tasksArray = tasksDone
      ? tasksDone.split(',').map((t) => t.trim()).filter(Boolean)
      : ['Site tasks executed'];

    const normalizedCustomRoles: DailyWorkerRoleEntry[] = customRoles
      .filter((r) => r.roleName.trim() || Number(r.dailyRate) > 0)
      .map((r) => ({
        ...r,
        roleName: r.roleName.trim() || 'Other Staff Salary',
        count: Math.max(0, Number(r.count) || 0),
        dailyRate: Math.max(0, Number(r.dailyRate) || 0),
      }));

    const teaAmount = Math.max(0, Number(teaSnacks) || 0);

    addDailyOperationLog(project.id, {
      date,
      weather,
      workers: {
        skilledWorkersCount: Number(skilledCount) || 0,
        skilledDailyWageRate: Number(skilledRate) || 0,
        unskilledWorkersCount: Number(unskilledCount) || 0,
        unskilledDailyWageRate: Number(unskilledRate) || 0,
        contractLabourTeamName: '',
        contractLabourAmount: 0,
        customRoles: normalizedCustomRoles,
      },
      supervisorSalaryAllocation: Number(supervisorSalary) || 0,
      expenses:
        teaAmount > 0
          ? [
              {
                id: `exp-${Date.now()}-1`,
                category: 'Tea & Snacks',
                description: 'Tea refreshments for crew',
                amount: teaAmount,
              },
            ]
          : [],
      materialsUsed: [],
      workSummary: workSummary.trim() || 'Daily landscaping operations carried out as per plan.',
      completedTasks: tasksArray,
    });

    setCustomRoles([]);
    setWorkSummary('');
    setTasksDone('');
    onSuccess('Daily operation log and worker attendance recorded successfully.');
    onClose();
  };

  const skilledCost = Number(skilledCount || 0) * Number(skilledRate || 0);
  const unskilledCost = Number(unskilledCount || 0) * Number(unskilledRate || 0);
  const customRolesCount = customRoles.reduce((sum, r) => sum + (Number(r.count) || 0), 0);
  const customRolesCost = customRoles.reduce(
    (sum, r) => sum + (Number(r.count) || 0) * (Number(r.dailyRate) || 0),
    0
  );
  const totalCrew = Number(skilledCount || 0) + Number(unskilledCount || 0) + customRolesCount;
  const teaCost = Math.max(0, Number(teaSnacks) || 0);
  const estimatedDayPayroll =
    skilledCost + unskilledCost + customRolesCost + Number(supervisorSalary || 0) + teaCost;

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Record Daily Log & Attendance"
      subtitle={`Log shifts, wages, and site progress for ${project.title}`}
      icon={<Calendar className="w-5 h-5" />}
      popupWidth="max-w-2xl"
      sidePanel={
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
              Daily Crew & Payroll Estimate
            </span>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Date & Weather</span>
              <span className="font-bold text-[#1E2522]">{date} · {weather}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Total Crew On Site</span>
              <span className="font-bold text-[#1E2522] tabular-nums">{totalCrew} workers</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Skilled Wages ({skilledCount})</span>
              <span className="font-bold text-[#1E2522] tabular-nums">₹{skilledCost.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Helper Wages ({unskilledCount})</span>
              <span className="font-bold text-[#1E2522] tabular-nums">₹{unskilledCost.toLocaleString('en-IN')}</span>
            </div>
            {customRoles.map((role) => {
              const roleAmt = (Number(role.count) || 0) * (Number(role.dailyRate) || 0);
              return (
                <div key={role.id} className="flex items-center justify-between text-xs gap-2">
                  <span className="text-[#5C6661] truncate">
                    {role.roleName.trim() || 'Other Role'} ({role.count || 0})
                  </span>
                  <span className="font-bold text-[#1E2522] tabular-nums shrink-0">
                    ₹{roleAmt.toLocaleString('en-IN')}
                  </span>
                </div>
              );
            })}
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Supervisor & Tea Refreshments</span>
              <span className="font-bold text-[#1E2522] tabular-nums">
                ₹{(Number(supervisorSalary || 0) + teaCost).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="pt-2.5 border-t border-[#EAE5DC] flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#1E2522]">Estimated Day Outflow</span>
              <span className="text-base font-extrabold text-[#143D2B] tabular-nums">
                ₹{estimatedDayPayroll.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      }
      footer={
        <>
          <span className="text-xs text-[#6B726E]">Attendance & muster wages update automatically</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-[#4B524E] hover:bg-[#FAF8F4] font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-daily-log-form"
              className="px-5 py-2 rounded-xl bg-[#161918] hover:bg-[#2A2F2D] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>Save Daily Log</span>
            </button>
          </div>
        </>
      }
    >
      <form id="add-daily-log-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="font-bold text-neutral-700 block mb-1">Date *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
            />
          </div>
          <div>
            <label className="font-bold text-neutral-700 block mb-1">Weather *</label>
            <select
              value={weather}
              onChange={(e) => setWeather(e.target.value as any)}
              className="w-full font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 cursor-pointer"
            >
              <option value="Sunny & Clear">Sunny & Clear</option>
              <option value="Mild / Overcast">Mild / Overcast</option>
              <option value="Hot & Dry">Hot & Dry</option>
              <option value="Intermittent Rain">Intermittent Rain</option>
              <option value="Heavy Rain">Heavy Rain</option>
            </select>
          </div>
        </div>

        <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-neutral-900">Worker Attendance & Wage Muster</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {previousLog && (
                <button
                  type="button"
                  onClick={handleCopyPreviousCrew}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#FCF9F3] text-[#1E2522] border border-neutral-300 font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  title={`Copy crew & wage rates from ${previousLog.date}`}
                >
                  <Copy className="w-3 h-3 text-[#143D2B]" />
                  <span>
                    {copiedPrevNotice ? `Copied (${previousLog.date})` : "Copy Previous Day's Crew & Wages"}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleAddCustomRole('', 800)}
                className="px-2.5 py-1 rounded-lg bg-[#E9F4ED] hover:bg-[#143D2B] text-[#143D2B] hover:text-white border border-[#CBE4D4] font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Other Role / Salary</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-neutral-600 block mb-1">Skilled Masons / Layers</label>
              <div className="flex gap-2">
                <div className="w-20">
                  <input
                    type="number"
                    min="0"
                    value={skilledCount}
                    onChange={(e) => setSkilledCount(Number(e.target.value))}
                    className="w-full font-mono font-bold py-1.5 px-2.5 rounded-lg border border-neutral-300 bg-white"
                    title="Worker count"
                  />
                  <span className="text-[10px] text-neutral-400 block mt-0.5">Count</span>
                </div>
                <div className="flex-1">
                  <input
                    type="number"
                    min="0"
                    value={skilledRate}
                    onChange={(e) => setSkilledRate(Number(e.target.value))}
                    className="w-full font-mono font-bold py-1.5 px-2.5 rounded-lg border border-neutral-300 bg-white"
                    title="Rate per day"
                  />
                  <span className="text-[10px] text-neutral-400 block mt-0.5">Rate / day (₹)</span>
                </div>
              </div>
            </div>

            <div>
              <label className="font-medium text-neutral-600 block mb-1">Helpers / Diggers</label>
              <div className="flex gap-2">
                <div className="w-20">
                  <input
                    type="number"
                    min="0"
                    value={unskilledCount}
                    onChange={(e) => setUnskilledCount(Number(e.target.value))}
                    className="w-full font-mono font-bold py-1.5 px-2.5 rounded-lg border border-neutral-300 bg-white"
                    title="Worker count"
                  />
                  <span className="text-[10px] text-neutral-400 block mt-0.5">Count</span>
                </div>
                <div className="flex-1">
                  <input
                    type="number"
                    min="0"
                    value={unskilledRate}
                    onChange={(e) => setUnskilledRate(Number(e.target.value))}
                    className="w-full font-mono font-bold py-1.5 px-2.5 rounded-lg border border-neutral-300 bg-white"
                    title="Rate per day"
                  />
                  <span className="text-[10px] text-neutral-400 block mt-0.5">Rate / day (₹)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-neutral-600 block mb-1">Supervisor Daily Allocation (₹)</label>
              <input
                type="number"
                min="0"
                value={supervisorSalary}
                onChange={(e) => setSupervisorSalary(Number(e.target.value))}
                className="w-full font-mono font-bold py-1.5 px-2.5 rounded-lg border border-neutral-300 bg-white"
              />
            </div>
            <div>
              <label className="font-medium text-neutral-600 block mb-1">Tea &amp; Refreshments (₹)</label>
              <input
                type="number"
                min="0"
                value={teaSnacks}
                onChange={(e) => setTeaSnacks(Number(e.target.value))}
                className="w-full font-mono font-bold py-1.5 px-2.5 rounded-lg border border-neutral-300 bg-white"
              />
            </div>
          </div>

          {/* Dynamic Other Crew & Salaries (Driver Salary, Operator, Electrician, Watchman, etc.) */}
          <div className="pt-2.5 border-t border-neutral-200/80 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-neutral-700">
                Other Crew &amp; Staff Salaries (Driver Salary, Operator, etc.)
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { label: '+ Driver Salary', name: 'Driver Salary', rate: 800 },
                  { label: '+ Machine Operator', name: 'JCB / Tractor Operator', rate: 1200 },
                  { label: '+ Electrician / Plumber', name: 'Electrician / Plumber', rate: 1000 },
                  { label: '+ Watchman', name: 'Site Watchman', rate: 600 },
                ].map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleAddCustomRole(preset.name, preset.rate)}
                    className="px-2 py-0.5 rounded-md bg-white hover:bg-[#E9F4ED] text-neutral-700 hover:text-[#143D2B] border border-neutral-200 hover:border-[#CBE4D4] text-[10px] font-bold transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <datalist id="daily-log-custom-role-presets">
              <option value="Driver Salary" />
              <option value="Tempo / Truck Driver" />
              <option value="JCB / Tractor Operator" />
              <option value="Plumber" />
              <option value="Electrician" />
              <option value="Site Watchman" />
              <option value="Watering Gardener" />
              <option value="Contract Labour" />
            </datalist>

            {customRoles.length === 0 ? (
              <p className="text-[11px] text-neutral-500">
                No other roles added yet. Use quick buttons above or click <strong>+ Add Other Role / Salary</strong> to add Driver Salary or extra staff.
              </p>
            ) : (
              <div className="space-y-2">
                {customRoles.map((role) => {
                  const rowTotal = (Number(role.count) || 0) * (Number(role.dailyRate) || 0);
                  return (
                    <div
                      key={role.id}
                      className="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded-xl border border-neutral-200"
                    >
                      <div className="col-span-12 sm:col-span-5">
                        <input
                          type="text"
                          list="daily-log-custom-role-presets"
                          placeholder="Role / Salary (e.g. Driver Salary)"
                          value={role.roleName}
                          onChange={(e) =>
                            handleUpdateCustomRole(role.id, { roleName: e.target.value })
                          }
                          className="w-full font-bold text-xs py-1.5 px-2.5 rounded-lg border border-neutral-300 bg-neutral-50/70 focus:bg-white focus:outline-none focus:border-[#143D2B]"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="number"
                          min="0"
                          placeholder="Count"
                          title="Count / Shifts"
                          value={role.count}
                          onChange={(e) =>
                            handleUpdateCustomRole(role.id, { count: Number(e.target.value) })
                          }
                          className="w-full font-mono font-bold text-xs py-1.5 px-2 rounded-lg border border-neutral-300 bg-white text-right"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-3">
                        <input
                          type="number"
                          min="0"
                          placeholder="Salary (₹)"
                          title="Daily Salary / Rate (₹)"
                          value={role.dailyRate}
                          onChange={(e) =>
                            handleUpdateCustomRole(role.id, { dailyRate: Number(e.target.value) })
                          }
                          className="w-full font-mono font-bold text-xs py-1.5 px-2 rounded-lg border border-neutral-300 bg-white text-right"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-1.5">
                        <span className="font-mono font-extrabold text-[11px] text-[#143D2B] tabular-nums">
                          ₹{rowTotal.toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomRole(role.id)}
                          title="Remove role"
                          className="w-6 h-6 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="font-bold text-neutral-700 block mb-1">Completed Tasks (comma-separated)</label>
          <input
            type="text"
            placeholder="e.g. Lawn rolling, Pop-up sprinkler testing, Edging"
            value={tasksDone}
            onChange={(e) => setTasksDone(e.target.value)}
            className="w-full font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
          />
        </div>

        <div>
          <label className="font-bold text-neutral-700 block mb-1">Daily Work Summary *</label>
          <textarea
            rows={3}
            required
            placeholder="Describe what was achieved on site today..."
            value={workSummary}
            onChange={(e) => setWorkSummary(e.target.value)}
            className="w-full font-medium py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
          />
        </div>
      </form>
    </AdaptiveModalShell>
  );
};

/* =========================================================================
   2. ADD EXPENSE MODAL
   ========================================================================= */
interface AddProjectExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: LandscapingProject;
  onSuccess: (msg: string) => void;
}

export const AddProjectExpenseModal: React.FC<AddProjectExpenseModalProps> = ({
  isOpen,
  onClose,
  project,
  onSuccess,
}) => {
  const { updateProject } = useProjects();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<string>('Local Tempo / Transport');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<number>(2500);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newExp = {
      id: `exp-${Date.now()}`,
      category: category as any,
      description: description.trim() || 'Site operational expense',
      amount: Number(amount) || 0,
    };

    // Attach to the most recent daily log or create one
    const logs = [...(project.step5DailyOperations || [])];
    if (logs.length > 0) {
      logs[0] = {
        ...logs[0],
        expenses: [newExp, ...(logs[0].expenses || [])],
      };
    }

    updateProject({
      ...project,
      step5DailyOperations: logs,
    });

    onSuccess(`Expense of ₹${Number(amount).toLocaleString()} added successfully.`);
    onClose();
  };

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Record Site Expense"
      subtitle={`Add operational disbursement voucher · ${project.title}`}
      icon={<Receipt className="w-5 h-5" />}
      popupWidth="max-w-xl"
      sidePanel={
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
              Voucher Preview
            </span>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Date</span>
              <span className="font-bold text-[#1E2522]">{date}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Category</span>
              <span className="font-bold text-[#1E2522]">{category}</span>
            </div>
            <div className="pt-2.5 border-t border-[#EAE5DC] flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#1E2522]">Voucher Amount</span>
              <span className="text-lg font-extrabold text-[#8C2D19] tabular-nums">
                ₹{Number(amount || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      }
      footer={
        <>
          <span className="text-xs text-[#6B726E]">Logged to project site expenses ledger</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-[#4B524E] hover:bg-[#FAF8F4] font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-project-expense-form"
              className="px-5 py-2 rounded-xl bg-[#161918] hover:bg-[#2A2F2D] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>Record Expense</span>
            </button>
          </div>
        </>
      }
    >
      <form id="add-project-expense-form" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div>
          <label className="font-bold text-neutral-700 block mb-1">Expense Date *</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
          />
        </div>

        <div>
          <label className="font-bold text-neutral-700 block mb-1">Expense Category *</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50 cursor-pointer"
          >
            <option value="Local Tempo / Transport">Local Tempo / Transport</option>
            <option value="Food & Meals">Food & Meals</option>
            <option value="Tea & Snacks">Tea & Snacks</option>
            <option value="Fuel & Diesel">Fuel & Diesel</option>
            <option value="Consumables & Tools">Consumables & Tools</option>
            <option value="Miscellaneous">Miscellaneous</option>
          </select>
        </div>

        <div>
          <label className="font-bold text-neutral-700 block mb-1">Amount (₹) *</label>
          <input
            type="number"
            required
            min="1"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="w-full font-mono text-sm font-black py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
          />
        </div>

        <div>
          <label className="font-bold text-neutral-700 block mb-1">Voucher Description *</label>
          <input
            type="text"
            required
            placeholder="e.g. Lorry transport for 4 truckloads of red soil"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full font-medium py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
          />
        </div>
      </form>
    </AdaptiveModalShell>
  );
};

/* =========================================================================
   3. RECORD PAYMENT MODAL (LOG PAYMENT TO LEDGER)
   ========================================================================= */
interface RecordProjectPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: LandscapingProject;
  onSuccess: (msg: string) => void;
}

export const RecordProjectPaymentModal: React.FC<RecordProjectPaymentModalProps> = ({
  isOpen,
  onClose,
  project,
  onSuccess,
}) => {
  const { addPartPayment, recordAdvancePayment, recordFinalSettlement, currency } = useProjects();
  const fin = calculateProjectFinancials(project);
  const hasExistingAdvance = Number(project.step4Planning?.advanceReceivedAmount || 0) > 0;
  const hasExistingSettlement =
    Number(project.step7Settlement?.finalSettlementPaymentReceived || 0) > 0;

  const [paymentType, setPaymentType] = useState<'advance' | 'partial' | 'settlement'>(
    hasExistingAdvance ? 'partial' : 'advance'
  );
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [milestoneTitle, setMilestoneTitle] = useState(
    hasExistingAdvance ? 'Milestone Partial Payment' : 'Project Mobilization Advance'
  );
  const [amount, setAmount] = useState(
    fin.outstandingReceivable > 0 ? Math.min(fin.outstandingReceivable, 100000) : 50000
  );
  const [paymentMode, setPaymentMode] = useState<PartPayment['paymentMode']>('UPI / QR');
  const [referenceNo, setReferenceNo] = useState(`TXN-${Date.now().toString().slice(-6)}`);
  const [receiptNumber, setReceiptNumber] = useState(
    `REC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleTypeSelect = (nextType: 'advance' | 'partial' | 'settlement') => {
    setPaymentType(nextType);
    if (nextType === 'advance') {
      setMilestoneTitle('Project Mobilization Advance');
      const expectedAdv = Number(project.step4Planning?.advanceTargetAmount || 0);
      if (!hasExistingAdvance && expectedAdv > 0) {
        setAmount(expectedAdv);
      }
    } else if (nextType === 'settlement') {
      setMilestoneTitle('Final Handover Settlement');
      if (fin.outstandingReceivable > 0) {
        setAmount(fin.outstandingReceivable);
      }
    } else {
      setMilestoneTitle('Milestone Partial Payment');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (numericAmount <= 0) return;
    const receipt =
      receiptNumber.trim() ||
      `REC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const ref = referenceNo.trim() || `REF-${Date.now().toString().slice(-6)}`;

    if (paymentType === 'advance' && !hasExistingAdvance) {
      recordAdvancePayment(project.id, {
        amount: numericAmount,
        date,
        mode: paymentMode,
        reference: ref,
        receiptNo: receipt,
      });
    } else if (paymentType === 'settlement' && !hasExistingSettlement) {
      recordFinalSettlement(project.id, {
        amount: numericAmount,
        date,
        mode: paymentMode,
        ref,
        signedBy: project.step1Enquiry?.clientName || 'Client',
      });
    } else {
      const normalizedTitle =
        paymentType === 'advance' && !milestoneTitle.toLowerCase().includes('advance')
          ? `Advance Payment — ${milestoneTitle.trim() || 'Installment'}`
          : milestoneTitle.trim() || 'Milestone Partial Payment';

      addPartPayment(project.id, {
        milestoneTitle: normalizedTitle,
        date,
        amount: numericAmount,
        paymentMode,
        referenceNo: ref,
        receiptNumber: receipt,
        notes: notes.trim() || `${paymentMode} payment logged on ${date}.`,
      });
    }

    onSuccess(
      `Payment of ${formatCurrency(numericAmount, currency)} (${paymentMode}) logged to Payment Ledger.`
    );
    onClose();
  };

  const numericAmount = Number(amount || 0);
  const projectedBalance = Math.max(0, fin.outstandingReceivable - numericAmount);

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Log Client Payment"
      subtitle="Record advance, partial installment, or final settlement into Payment Ledger"
      icon={<Coins className="w-5 h-5" />}
      popupWidth="max-w-2xl"
      sidePanel={
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
              Real-Time Contract Position
            </span>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Contract Value</span>
              <span className="font-bold text-[#1E2522] tabular-nums">
                {formatCurrency(fin.totalContractValue, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">Already Received</span>
              <span className="font-bold text-[#165738] tabular-nums">
                {formatCurrency(fin.totalCollected, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5C6661]">This Entry</span>
              <span className="font-bold text-[#165738] tabular-nums">
                + {formatCurrency(numericAmount, currency)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-[#EAE5DC] flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#1E2522]">Balance After Payment</span>
              <span className="text-base font-extrabold text-[#143D2B] tabular-nums">
                {formatCurrency(projectedBalance, currency)}
              </span>
            </div>
          </div>
          {fin.outstandingReceivable > 0 && (
            <button
              type="button"
              onClick={() => setAmount(fin.outstandingReceivable)}
              className="w-full py-2.5 px-3 rounded-xl bg-white border border-[#EAE5DC] hover:border-[#143D2B]/40 text-xs font-bold text-[#143D2B] cursor-pointer transition-colors"
            >
              Auto-fill Full Balance Due ({formatCurrency(fin.outstandingReceivable, currency)})
            </button>
          )}
        </div>
      }
      footer={
        <>
          <span className="text-xs text-[#6B726E]">Updates Payment Ledger & Billing immediately</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-[#4B524E] hover:bg-[#FAF8F4] font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="record-project-payment-form"
              className="px-5 py-2 rounded-xl bg-[#161918] hover:bg-[#2A2F2D] text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>Save to Payment Ledger</span>
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        {/* Live Project Financial Summary Strip */}
        <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase text-[#6B726E] block">
              Contract Value
            </span>
            <span className="font-extrabold text-[#1E2522] tabular-nums">
              {formatCurrency(fin.totalContractValue, currency)}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-[#2A5C43] block">
              Received
            </span>
            <span className="font-extrabold text-[#165738] tabular-nums">
              {formatCurrency(fin.totalCollected, currency)}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-[#7D263A] block">
              Balance Due
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-extrabold text-[#8C2D19] tabular-nums">
                {formatCurrency(fin.outstandingReceivable, currency)}
              </span>
              {fin.outstandingReceivable > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(fin.outstandingReceivable)}
                  className="text-[10px] font-bold text-[#143D2B] bg-[#E2F2E8] px-1.5 py-0.5 rounded-md hover:bg-[#CBE4D4] cursor-pointer"
                >
                  Fill Due
                </button>
              )}
            </div>
          </div>
        </div>

        <form id="record-project-payment-form" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {/* Payment Type Selector */}
          <div className="space-y-1.5">
            <label className="font-bold text-[#1E2522] block">Payment Type *</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'advance', label: 'Advance Payment' },
                  { id: 'partial', label: 'Partial Payment' },
                  { id: 'settlement', label: 'Final Settlement' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleTypeSelect(opt.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    paymentType === opt.id
                      ? 'bg-black text-white border-black'
                      : 'bg-[#FAF8F4] text-[#4B524E] border-[#EAE5DC] hover:border-[#143D2B]/40'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Payment Date *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>

            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Payment Method *</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as any)}
                className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] cursor-pointer"
              >
                <option value="UPI / QR">UPI / GPay / QR</option>
                <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
                <option value="Card">Card</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Amount ({currency}) *</label>
              <input
                type="number"
                required
                min="1"
                value={amount || ''}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full font-mono text-sm font-black py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>

            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Receipt Voucher #</label>
              <input
                type="text"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                className="w-full font-mono font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Milestone / Description *</label>
              <input
                type="text"
                required
                value={milestoneTitle}
                onChange={(e) => setMilestoneTitle(e.target.value)}
                className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>

            <div>
              <label className="font-bold text-[#1E2522] block mb-1">Transaction Ref / UTR *</label>
              <input
                type="text"
                required
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                className="w-full font-mono font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-[#1E2522] block mb-1">Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Received via HDFC NEFT, phase 2 turf milestone"
              className="w-full font-medium py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
            />
          </div>
        </form>
      </div>
    </AdaptiveModalShell>
  );
};

/* =========================================================================
   4. UPLOAD PHOTO MODAL
   ========================================================================= */
interface UploadProjectPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: LandscapingProject;
  onSuccess: (msg: string) => void;
}

interface QueuedSitePhoto {
  id: string;
  name: string;
  sizeLabel: string;
  mimeType: string;
  dataUrl: string;
  caption: string;
}

export const UploadProjectPhotoModal: React.FC<UploadProjectPhotoModalProps> = ({
  isOpen,
  onClose,
  project,
  onSuccess,
}) => {
  const { addProjectDocument } = useProjects();
  const [caption, setCaption] = useState('');
  const [phase, setPhase] = useState<'Before' | 'During' | 'After'>('During');
  const [taskPhase, setTaskPhase] = useState('Turf & Sod Laying');
  const [photoDate, setPhotoDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [queuedPhotos, setQueuedPhotos] = useState<QueuedSitePhoto[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Camera viewfinder state inside modal
  const [isLiveCameraOpen, setIsLiveCameraOpen] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraCaptureInputRef = useRef<HTMLInputElement | null>(null);
  const filePickerInputRef = useRef<HTMLInputElement | null>(null);

  const stopLiveCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsLiveCameraOpen(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopLiveCamera();
    }
    return () => {
      stopLiveCamera();
    };
  }, [isOpen]);

  const startLiveCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    stopLiveCamera();
    setErrorMsg(null);
    setIsLiveCameraOpen(true);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Live camera is not supported in this browser. Use Take Photo or Upload Image below.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err: unknown) {
      stopLiveCamera();
      setErrorMsg(
        err instanceof Error
          ? `${err.message} You can still capture via Device Camera or Upload Image.`
          : 'Camera permission unavailable. Use Device Camera or Upload Image.'
      );
    }
  };

  const handleCaptureCameraFrame = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    const timestamp = Date.now();
    setQueuedPhotos((prev) => [
      ...prev,
      {
        id: `cam-${timestamp}-${Math.random().toString(36).slice(2, 6)}`,
        name: `SiteCamera_${phase}_${timestamp}.jpg`,
        sizeLabel: `${Math.max(0.1, (dataUrl.length * 0.75) / (1024 * 1024)).toFixed(1)} MB`,
        mimeType: 'image/jpeg',
        dataUrl,
        caption: caption.trim(),
      },
    ]);
    stopLiveCamera();
  };

  const handleIncomingFiles = async (fileList: FileList | null) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    try {
      setErrorMsg(null);
      setIsProcessing(true);
      const processed: QueuedSitePhoto[] = [];
      for (const file of incoming) {
        const compressedUrl = await compressImageFile(file);
        processed.push({
          id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          sizeLabel: `${Math.max(0.1, file.size / (1024 * 1024)).toFixed(1)} MB`,
          mimeType: file.type || 'image/jpeg',
          dataUrl: compressedUrl,
          caption: caption.trim(),
        });
      }
      setQueuedPhotos((prev) => [...prev, ...processed]);
    } catch {
      setErrorMsg('Could not process one or more image files. Please try JPG or PNG images.');
    } finally {
      setIsProcessing(false);
      if (cameraCaptureInputRef.current) cameraCaptureInputRef.current.value = '';
      if (filePickerInputRef.current) filePickerInputRef.current.value = '';
    }
  };

  if (!isOpen) return null;

  const taskPhaseOptions = [
    'Site Survey & Clearing',
    'Excavation & Grading',
    'Soil & Manure Prep',
    'Irrigation & Drainage',
    'Hardscaping & Stone',
    'Turf & Sod Laying',
    'Planting & Flora',
    'Lighting & Water Features',
    'Final Handover',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (queuedPhotos.length === 0) {
      setErrorMsg('Please capture a photo with the camera or select at least one image.');
      return;
    }

    try {
      setErrorMsg(null);
      setIsProcessing(true);
      const dateStamp = photoDate || new Date().toISOString().split('T')[0];
      const formattedDate = new Date(`${dateStamp}T12:00:00`).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      queuedPhotos.forEach((item, i) => {
        const baseName = item.name.replace(/\.[^/.]+$/, '');
        const individualCaption = item.caption.trim();
        const fallbackGlobal = caption.trim()
          ? queuedPhotos.length > 1
            ? `${caption.trim()} (#${i + 1})`
            : caption.trim()
          : '';
        const resolvedTitle = individualCaption || fallbackGlobal || `${taskPhase}: ${baseName}`;

        addProjectDocument(project.id, {
          title: resolvedTitle,
          category: 'Site Photo',
          type: 'file',
          fileName: item.name,
          fileSize: item.sizeLabel,
          mimeType: item.mimeType,
          url: item.dataUrl,
          uploadedBy: project.step4Planning?.supervisorName || 'Site Lead',
          notes:
            notes.trim() ||
            `Site photograph recorded for ${taskPhase} (${phase} phase).`,
          phase,
          taskPhase,
          photoDate: dateStamp,
          timestamp: `${formattedDate} ${timeStr}`,
        });
      });

      onSuccess(
        `${queuedPhotos.length} site photo${queuedPhotos.length > 1 ? 's' : ''} saved under ${taskPhase}.`
      );
      setCaption('');
      setNotes('');
      setQueuedPhotos([]);
      stopLiveCamera();
      onClose();
    } catch {
      setErrorMsg('Could not save the selected site photos. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={() => {
        stopLiveCamera();
        onClose();
      }}
      title="Capture or Upload Site Photos"
      subtitle={`Add progress photos via camera or device · ${project.title}`}
      icon={<Camera className="w-5 h-5" />}
      popupWidth="max-w-lg"
      footer={
        <>
          <span className="text-xs text-[#6B726E]">
            Compressed automatically &amp; synced to Site Gallery
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopLiveCamera();
                onClose();
              }}
              disabled={isProcessing}
              className="px-4 py-2 rounded-full text-[#4B524E] hover:bg-[#FAF8F4] font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="upload-project-photo-form"
              disabled={isProcessing || queuedPhotos.length === 0}
              className="px-5 py-2 rounded-full bg-black hover:bg-[#1E1E1E] disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>
                {isProcessing
                  ? 'Saving...'
                  : `Save ${queuedPhotos.length > 1 ? `${queuedPhotos.length} Photos` : 'Photo'}`}
              </span>
            </button>
          </div>
        </>
      }
    >
      <form id="upload-project-photo-form" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Camera & Upload Input Triggers */}
        <div className="space-y-2.5">
          <label className="font-bold text-[#1E2522] block">
            Camera &amp; Image Input *
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => (isLiveCameraOpen ? stopLiveCamera() : startLiveCamera())}
              className={`py-2.5 px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                isLiveCameraOpen
                  ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                  : 'bg-[#143D2B] border-[#143D2B] text-white hover:bg-[#1B4D36]'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>{isLiveCameraOpen ? 'Close Camera' : 'Live Camera'}</span>
            </button>

            <button
              type="button"
              onClick={() => cameraCaptureInputRef.current?.click()}
              disabled={isProcessing}
              className="py-2.5 px-3 rounded-xl font-bold text-xs border border-[#EAE5DC] bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-4 h-4 text-[#523A96]" />
              <span>Device Camera</span>
            </button>

            <button
              type="button"
              onClick={() => filePickerInputRef.current?.click()}
              disabled={isProcessing}
              className="py-2.5 px-3 rounded-xl font-bold text-xs border border-[#EAE5DC] bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Choose Files</span>
            </button>
          </div>

          <input
            ref={cameraCaptureInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => handleIncomingFiles(e.target.files)}
            className="hidden"
          />
          <input
            ref={filePickerInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => handleIncomingFiles(e.target.files)}
            className="hidden"
          />

          {/* Live Camera Viewfinder */}
          {isLiveCameraOpen && (
            <div className="rounded-2xl bg-[#111513] p-3 space-y-2.5 border border-[#2A312E]">
              <div className="relative aspect-video bg-black rounded-xl overflow-hidden flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = cameraFacing === 'environment' ? 'user' : 'environment';
                    setCameraFacing(next);
                    startLiveCamera(next);
                  }}
                  className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Flip Camera</span>
                </button>
                <button
                  type="button"
                  onClick={handleCaptureCameraFrame}
                  className="px-4 py-1.5 rounded-full bg-white hover:bg-neutral-200 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Snap Photo</span>
                </button>
              </div>
            </div>
          )}

          {/* Queued Photo Previews with Per-Image Descriptive Captions */}
          {queuedPhotos.length > 0 ? (
            <div className="space-y-2 pt-1">
              {queuedPhotos.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 p-2 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4]"
                >
                  <div className="relative w-16 h-12 rounded-lg overflow-hidden border border-[#EAE5DC] bg-[#F1EDE5] shrink-0">
                    <img
                      src={item.dataUrl}
                      alt={item.caption || item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      value={item.caption}
                      onChange={(e) =>
                        setQueuedPhotos((prev) =>
                          prev.map((p) =>
                            p.id === item.id ? { ...p, caption: e.target.value } : p
                          )
                        )
                      }
                      placeholder={`Add descriptive caption for photo #${idx + 1}...`}
                      className="w-full py-1.5 px-2.5 rounded-lg border border-[#E6DFD3] bg-white text-xs font-medium text-[#1E2522] focus:outline-none focus:border-black"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setQueuedPhotos((prev) => prev.filter((p) => p.id !== item.id))
                    }
                    aria-label={`Remove ${item.name}`}
                    className="w-7 h-7 rounded-full bg-white border border-[#EAE5DC] hover:bg-rose-600 hover:text-white hover:border-rose-600 text-[#5C6661] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            !isLiveCameraOpen && (
              <div className="p-3 rounded-xl border border-dashed border-[#DFD8CC] bg-[#FAF8F4] text-center text-[11px] text-[#6B726E] flex items-center justify-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#8C9490]" />
                <span>Capture a live camera snapshot or upload existing site images.</span>
              </div>
            )
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="font-bold text-[#1E2522] block mb-1">Site Photo Date *</label>
            <input
              type="date"
              required
              value={photoDate}
              onChange={(e) => setPhotoDate(e.target.value)}
              className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522]"
            />
          </div>

          <div>
            <label className="font-bold text-[#1E2522] block mb-1">Construction Stage *</label>
            <select
              value={phase}
              onChange={(e) => setPhase(e.target.value as 'Before' | 'During' | 'After')}
              className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] cursor-pointer"
            >
              <option value="Before">Before (Site Survey)</option>
              <option value="During">During (Execution)</option>
              <option value="After">After (Handover)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="font-bold text-[#1E2522] block mb-1">Task Phase *</label>
          <select
            value={taskPhase}
            onChange={(e) => setTaskPhase(e.target.value)}
            className="w-full font-bold py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] cursor-pointer"
          >
            {taskPhaseOptions.map((tp) => (
              <option key={tp} value={tp}>
                {tp}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-bold text-[#1E2522] block mb-1">
            Photo Title / Caption
          </label>
          <input
            type="text"
            placeholder="e.g. Lawn turf sod rolling across front garden"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="w-full font-medium py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-black focus:bg-white"
          />
        </div>

        <div>
          <label className="font-bold text-[#1E2522] block mb-1">
            Field Observation Notes (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="Any soil condition, alignment, or progress notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full font-medium py-2 px-3 rounded-xl border border-[#EAE5DC] bg-[#FAF8F4] text-[#1E2522] focus:outline-none focus:border-black focus:bg-white"
          />
        </div>
      </form>
    </AdaptiveModalShell>
  );
};

/* =========================================================================
   5. ADD EXTRA WORK MODAL
   ========================================================================= */
interface AddProjectExtraWorkModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: LandscapingProject;
  onSuccess: (msg: string) => void;
}

export const AddProjectExtraWorkModal: React.FC<AddProjectExtraWorkModalProps> = ({
  isOpen,
  onClose,
  project,
  onSuccess,
}) => {
  const { addExtraWorkItem } = useProjects();
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('lot');
  const [rate, setRate] = useState(15000);
  const [clientApproved, setClientApproved] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalAmount = Number(quantity) * Number(rate);

    addExtraWorkItem(project.id, {
      title: description.trim() || 'Additional Scope Variation',
      category: 'Hardscaping',
      description: description.trim() || 'Client requested variation scope',
      requestedDate: new Date().toISOString().split('T')[0],
      quotedToClient: totalAmount,
      estimatedInternalCost: Math.round(totalAmount * 0.75),
      status: clientApproved ? 'Client Approved' : 'Requested',
      approvedDate: clientApproved ? new Date().toISOString().split('T')[0] : undefined,
    });

    onSuccess(`Extra work of ₹${totalAmount.toLocaleString()} logged successfully.`);
    onClose();
  };

  const extraWorkTotal = Number(quantity || 0) * Number(rate || 0);

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Add Extra Work / Variation"
      subtitle={`Record scope changes requested by customer · ${project.title}`}
      icon={<Sparkles className="w-5 h-5" />}
      popupWidth="max-w-xl"
      sidePanel={
        <div className="p-4 rounded-2xl bg-white border border-[#EAE5DC] space-y-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
            Variation Impact
          </span>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#5C6661]">Quantity</span>
            <span className="font-bold text-[#1E2522] tabular-nums">{quantity} {unit}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#5C6661]">Approval Status</span>
            <span className="font-bold text-[#143D2B]">
              {clientApproved ? 'Client Approved' : 'Requested'}
            </span>
          </div>
          <div className="pt-2.5 border-t border-[#EAE5DC] flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#1E2522]">Quoted Total</span>
            <span className="text-lg font-extrabold text-[#143D2B] tabular-nums">
              ₹{extraWorkTotal.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      }
      footer={
        <>
          <span className="text-xs text-[#6B726E]">Added to Extra Work & Contract Revisions</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-[#4B524E] hover:bg-[#FAF8F4] font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-extra-work-form"
              className="px-5 py-2 rounded-xl bg-[#161918] hover:bg-[#2A2F2D] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>Add Variation</span>
            </button>
          </div>
        </>
      }
    >
      <form id="add-extra-work-form" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div>
          <label className="font-bold text-neutral-700 block mb-1">Extra Work Description *</label>
          <input
            type="text"
            required
            placeholder="e.g. Additional Kadappa stone pathway to gazebo"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="font-bold text-neutral-700 block mb-1">Qty</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full font-mono font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
            />
          </div>
          <div>
            <label className="font-bold text-neutral-700 block mb-1">Unit</label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
            />
          </div>
          <div>
            <label className="font-bold text-neutral-700 block mb-1">Rate (₹)</label>
            <input
              type="number"
              min="0"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full font-mono font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="clientApproved"
            checked={clientApproved}
            onChange={(e) => setClientApproved(e.target.checked)}
            className="rounded text-emerald-800"
          />
          <label htmlFor="clientApproved" className="font-bold text-neutral-800 cursor-pointer">
            Client has confirmed and approved extra charge
          </label>
        </div>
      </form>
    </AdaptiveModalShell>
  );
};

/* =========================================================================
   6. COMPLETE PROJECT MODAL
   ========================================================================= */
interface CompleteProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: LandscapingProject;
  onSuccess: (msg: string) => void;
}

export const CompleteProjectModal: React.FC<CompleteProjectModalProps> = ({
  isOpen,
  onClose,
  project,
  onSuccess,
}) => {
  const { updateProject, setSelectedStep } = useProjects();
  const [warrantyMonths, setWarrantyMonths] = useState(6);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('Excellent lawn turfing and landscaping execution. Client is completely satisfied.');

  if (!isOpen) return null;

  const handleConfirm = () => {
    const today = new Date().toISOString().split('T')[0];
    const certNum = `CERT-${today.replace(/-/g, '')}-${project.code.replace(/\D/g, '') || '0024'}`;

    updateProject({
      ...project,
      currentStage: 'settlement',
      completedStages: [
        'enquiry',
        'site_visit',
        'quotation',
        'advance_planning',
        'daily_operations',
        'calendar',
        'resources',
        'phase_photos',
        'site_notes',
        'gantt',
        'vendor_quotes',
        'docs',
        'extra_work',
        'settlement',
      ],
      step7Settlement: {
        isCompleted: true,
        completionDate: today,
        handoverSignedBy: project.step1Enquiry.clientName,
        warrantyPeriodMonths: Number(warrantyMonths),
        warrantyTerms: 'Comprehensive horticultural warranty with bi-weekly lawn inspections and free replacements.',
        finalSettlementPaymentReceived: project.step7Settlement?.finalSettlementPaymentReceived || 0,
        isFullySettled: true,
        workerSettlementCleared: true,
        vendorSettlementCleared: true,
        completionCertificateNumber: certNum,
        clientRating: rating,
        clientFeedback: feedback,
      },
    });

    onSuccess(`Project ${project.title} marked as Completed. Transitioned to Handover & Settlement.`);
    setSelectedStep('settlement');
    onClose();
  };

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Complete & Handover Project"
      subtitle="Sign off site execution & generate settlement certificate"
      icon={<Award className="w-5 h-5" />}
      popupWidth="max-w-lg"
      footer={
        <>
          <span className="text-xs text-[#6B726E]">Generates handover certificate & warranty terms</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-[#4B524E] hover:bg-[#FAF8F4] font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="px-5 py-2 rounded-xl bg-[#161918] hover:bg-[#2A2F2D] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Award className="w-4 h-4" />
              <span>Confirm Completion</span>
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-3.5 text-xs">
        <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-emerald-950 space-y-1">
          <span className="font-bold block">Final Site Walkthrough Inspection</span>
          <p className="text-[11px] text-emerald-800">
            All landscaping milestones for <strong>{project.title}</strong> will be marked completed. Handover warranty and final settlement statement will be issued.
          </p>
        </div>

        <div>
          <label className="font-bold text-neutral-700 block mb-1">Warranty Period (Months)</label>
          <input
            type="number"
            value={warrantyMonths}
            onChange={(e) => setWarrantyMonths(Number(e.target.value))}
            className="w-full font-mono font-bold py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
          />
        </div>

        <div>
          <label className="font-bold text-neutral-700 block mb-1">Client Satisfaction Rating (1 to 5 Stars)</label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`flex-1 py-1.5 rounded-lg font-bold border cursor-pointer ${
                  rating >= star
                    ? 'bg-amber-100 border-amber-300 text-amber-900'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-400'
                }`}
              >
                ★ {star}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="font-bold text-neutral-700 block mb-1">Client Handover Feedback</label>
          <textarea
            rows={2}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="w-full font-medium py-2 px-3 rounded-xl border border-neutral-200 bg-neutral-50"
          />
        </div>
      </div>
    </AdaptiveModalShell>
  );
};
