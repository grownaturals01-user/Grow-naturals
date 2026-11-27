import React, { useState } from 'react';
import {
  LandscapingProject,
  DailyOperationLog,
  DailyWorkerRoleEntry,
} from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import { formatCurrency } from '../../utils/calculations';
import {
  Users,
  Coins,
  Calendar,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Receipt,
  User,
  Edit2,
  Trash2,
  X,
} from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';

interface ProjectWagesMusterRollSectionProps {
  project: LandscapingProject;
  onOpenDailyLogModal: () => void;
}

export const ProjectWagesMusterRollSection: React.FC<ProjectWagesMusterRollSectionProps> = ({
  project,
  onOpenDailyLogModal,
}) => {
  const { updateProject, updateDailyOperationLog, deleteDailyOperationLog, currency } = useProjects();
  const logs = project.step5DailyOperations || [];

  // Edit Muster Roll State
  const [editingLog, setEditingLog] = useState<DailyOperationLog | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editWeather, setEditWeather] = useState<DailyOperationLog['weather']>('Sunny & Clear');
  const [editSkilledCount, setEditSkilledCount] = useState(4);
  const [editSkilledRate, setEditSkilledRate] = useState(950);
  const [editUnskilledCount, setEditUnskilledCount] = useState(6);
  const [editUnskilledRate, setEditUnskilledRate] = useState(650);
  const [editSupervisorSalary, setEditSupervisorSalary] = useState(1500);
  const [editCustomRoles, setEditCustomRoles] = useState<DailyWorkerRoleEntry[]>([]);
  const [editWorkSummary, setEditWorkSummary] = useState('');

  // Delete Confirmation State
  const [deleteLogId, setDeleteLogId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Calculate total wages disbursed across all days
  const totalSkilledWages = logs.reduce(
    (sum, l) => sum + (l.workers?.skilledWorkersCount || 0) * (l.workers?.skilledDailyWageRate ?? 950),
    0
  );

  const totalUnskilledWages = logs.reduce(
    (sum, l) => sum + (l.workers?.unskilledWorkersCount || 0) * (l.workers?.unskilledDailyWageRate ?? 650),
    0
  );

  const totalCustomRolesWages = logs.reduce(
    (sum, l) =>
      sum +
      (l.workers?.customRoles || []).reduce(
        (rSum, r) => rSum + (Number(r.count) || 0) * (Number(r.dailyRate) || 0),
        0
      ),
    0
  );

  const totalContractLabour = logs.reduce(
    (sum, l) => sum + (l.workers?.contractLabourAmount || 0),
    0
  );

  const totalSupervisorSalaries = logs.reduce(
    (sum, l) => sum + (l.supervisorSalaryAllocation || 0),
    0
  );

  const grandTotalWages =
    totalSkilledWages +
    totalUnskilledWages +
    totalCustomRolesWages +
    totalContractLabour +
    totalSupervisorSalaries;

  const totalSkilledShifts = logs.reduce((sum, l) => sum + (l.workers?.skilledWorkersCount || 0), 0);
  const totalUnskilledShifts = logs.reduce((sum, l) => sum + (l.workers?.unskilledWorkersCount || 0), 0);
  const totalCustomShifts = logs.reduce(
    (sum, l) =>
      sum + (l.workers?.customRoles || []).reduce((rSum, r) => rSum + (Number(r.count) || 0), 0),
    0
  );
  const totalShiftsCount = totalSkilledShifts + totalUnskilledShifts + totalCustomShifts;

  const handleOpenEdit = (log: DailyOperationLog) => {
    setEditingLog(log);
    setEditDate(log.date);
    setEditWeather(log.weather || 'Sunny & Clear');
    setEditSkilledCount(log.workers?.skilledWorkersCount || 0);
    setEditSkilledRate(log.workers?.skilledDailyWageRate ?? 950);
    setEditUnskilledCount(log.workers?.unskilledWorkersCount || 0);
    setEditUnskilledRate(log.workers?.unskilledDailyWageRate ?? 650);
    setEditSupervisorSalary(log.supervisorSalaryAllocation ?? 1500);
    setEditCustomRoles((log.workers?.customRoles || []).map((r) => ({ ...r })));
    setEditWorkSummary(log.workSummary || '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLog) return;

    const cleanedCustomRoles: DailyWorkerRoleEntry[] = editCustomRoles
      .filter((r) => r.roleName.trim() || Number(r.dailyRate) > 0)
      .map((r) => ({
        ...r,
        roleName: r.roleName.trim() || 'Other Staff Salary',
        count: Math.max(0, Number(r.count) || 0),
        dailyRate: Math.max(0, Number(r.dailyRate) || 0),
      }));

    const updatedLog: DailyOperationLog = {
      ...editingLog,
      date: editDate,
      weather: editWeather,
      supervisorSalaryAllocation: Number(editSupervisorSalary) || 0,
      workSummary: editWorkSummary.trim() || editingLog.workSummary,
      workers: {
        ...editingLog.workers,
        skilledWorkersCount: Number(editSkilledCount) || 0,
        skilledDailyWageRate: Number(editSkilledRate) || 0,
        unskilledWorkersCount: Number(editUnskilledCount) || 0,
        unskilledDailyWageRate: Number(editUnskilledRate) || 0,
        customRoles: cleanedCustomRoles,
      },
    };

    updateDailyOperationLog(project.id, editingLog.id, updatedLog);
    setEditingLog(null);
    showToast('Muster roll and wage entry updated successfully');
  };

  const handleDelete = (logId: string) => {
    deleteDailyOperationLog(project.id, logId);
    setDeleteLogId(null);
    showToast('Muster roll entry deleted');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toast */}
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-neutral-200/90 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold text-neutral-400 uppercase tracking-wider block">
            Section 05
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
            Site Logs & Wages (Muster Roll)
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Attendance shifts, skilled vs helper muster roll, daily rates and wage disbursement records · Dynamic with edit & delete
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenDailyLogModal}
          className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Record Daily Muster Roll</span>
        </button>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Total Wage Payout
          </span>
          <div className="text-2xl font-black font-mono text-neutral-900">
            {formatCurrency(grandTotalWages, currency)}
          </div>
          <span className="text-[10px] text-neutral-500">Across {logs.length} logged work days</span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Total Shifts Worked
          </span>
          <div className="text-2xl font-black font-mono text-emerald-800">
            {totalShiftsCount} Shifts
          </div>
          <span className="text-[10px] text-neutral-500">
            {totalSkilledShifts} skilled + {totalUnskilledShifts} helpers{totalCustomShifts > 0 ? ` + ${totalCustomShifts} other` : ''}
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Skilled Wage Rate
          </span>
          <div className="text-2xl font-black font-mono text-neutral-900">
            {formatCurrency(950, currency)}/day
          </div>
          <span className="text-[10px] text-neutral-500">Masons, operators, sod layers</span>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Helper Wage Rate
          </span>
          <div className="text-2xl font-black font-mono text-neutral-900">
            {formatCurrency(650, currency)}/day
          </div>
          <span className="text-[10px] text-neutral-500">Digging, soil handling, watering</span>
        </div>
      </div>

      {/* Muster Roll Table */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-neutral-200/90 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-emerald-800" />
            <h3 className="text-base font-extrabold text-neutral-900">Daily Muster Roll & Wage Ledger</h3>
          </div>
          <span className="text-xs font-mono font-bold text-neutral-500">{logs.length} Logged Dates</span>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Date & Weather</th>
                <th className="py-3 px-4">Skilled Crew</th>
                <th className="py-3 px-4">Helpers / Unskilled</th>
                <th className="py-3 px-4">Supervisor &amp; Other Staff</th>
                <th className="py-3 px-4">Total Day Wage</th>
                <th className="py-3 px-4">Key Completed Work</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-neutral-400">
                    No muster roll logs recorded. Click "Record Daily Muster Roll" to add one.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const skilledCost = (log.workers?.skilledWorkersCount || 0) * (log.workers?.skilledDailyWageRate ?? 950);
                  const unskilledCost = (log.workers?.unskilledWorkersCount || 0) * (log.workers?.unskilledDailyWageRate ?? 650);
                  const customRoles = log.workers?.customRoles || [];
                  const customCost = customRoles.reduce(
                    (sum, r) => sum + (Number(r.count) || 0) * (Number(r.dailyRate) || 0),
                    0
                  );
                  const totalDayWage =
                    skilledCost +
                    unskilledCost +
                    customCost +
                    (log.workers?.contractLabourAmount || 0) +
                    (log.supervisorSalaryAllocation || 0);

                  return (
                    <tr key={log.id} className="hover:bg-neutral-50/80 transition-colors group">
                      <td className="py-3.5 px-4 font-mono font-bold text-neutral-900">
                        <div>{log.date}</div>
                        <span className="text-[10px] font-normal text-neutral-400">{log.weather}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-neutral-900">
                          {log.workers?.skilledWorkersCount || 0} Masons @ {formatCurrency(log.workers?.skilledDailyWageRate ?? 950, currency)}
                        </div>
                        <span className="text-[10px] text-neutral-500 font-mono">
                          = {formatCurrency(skilledCost, currency)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-neutral-900">
                          {log.workers?.unskilledWorkersCount || 0} Helpers @ {formatCurrency(log.workers?.unskilledDailyWageRate ?? 650, currency)}
                        </div>
                        <span className="text-[10px] text-neutral-500 font-mono">
                          = {formatCurrency(unskilledCost, currency)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-mono text-neutral-800 font-semibold">
                          Supervisor: {formatCurrency(log.supervisorSalaryAllocation || 0, currency)}
                        </div>
                        {customRoles.map((role) => (
                          <div key={role.id} className="text-[10px] text-emerald-800 font-semibold mt-0.5">
                            {role.count} × {role.roleName} @ {formatCurrency(role.dailyRate, currency)}
                          </div>
                        ))}
                      </td>

                      <td className="py-3.5 px-4 font-mono font-black text-neutral-900 text-sm">
                        {formatCurrency(totalDayWage, currency)}
                      </td>

                      <td className="py-3.5 px-4 text-neutral-700 max-w-[280px]">
                        <div className="truncate font-semibold">{log.completedTasks?.join(', ') || log.workSummary}</div>
                        <span className="text-[10px] text-neutral-400 block truncate">{log.workSummary}</span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <EditActionButton
                            onClick={() => handleOpenEdit(log)}
                            title="Edit muster roll entry"
                          />
                          <DeleteActionButton
                            onClick={() => setDeleteLogId(log.id)}
                            title="Delete entry"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT MUSTER ROLL MODAL */}
      <AdaptiveModalShell
        isOpen={Boolean(editingLog)}
        onClose={() => setEditingLog(null)}
        title="Edit Daily Muster Roll & Wage Entry"
        subtitle="Adjust worker count, daily rates, and completed work"
      >
        <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Date *</label>
              <input
                type="date"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Weather</label>
              <select
                value={editWeather}
                onChange={(e) => setEditWeather(e.target.value as any)}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
              >
                <option value="Sunny & Clear">Sunny & Clear</option>
                <option value="Mild / Overcast">Mild / Overcast</option>
                <option value="Hot & Dry">Hot & Dry</option>
                <option value="Intermittent Rain">Intermittent Rain</option>
                <option value="Heavy Rain">Heavy Rain</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Skilled Workers (Masons)</label>
              <input
                type="number"
                min="0"
                value={editSkilledCount}
                onChange={(e) => setEditSkilledCount(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Skilled Wage Rate ({currency}/day)</label>
              <input
                type="number"
                min="0"
                value={editSkilledRate}
                onChange={(e) => setEditSkilledRate(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Helpers / Unskilled Workers</label>
              <input
                type="number"
                min="0"
                value={editUnskilledCount}
                onChange={(e) => setEditUnskilledCount(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700">Helper Wage Rate ({currency}/day)</label>
              <input
                type="number"
                min="0"
                value={editUnskilledRate}
                onChange={(e) => setEditUnskilledRate(Number(e.target.value))}
                className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Supervisor Salary Allocation ({currency})</label>
            <input
              type="number"
              min="0"
              value={editSupervisorSalary}
              onChange={(e) => setEditSupervisorSalary(Number(e.target.value))}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-mono"
            />
          </div>

          <div className="space-y-2 p-3 rounded-xl bg-neutral-50 border border-neutral-200">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-neutral-800">
                Other Crew &amp; Staff Salaries (Driver Salary, etc.)
              </label>
              <button
                type="button"
                onClick={() =>
                  setEditCustomRoles((prev) => [
                    ...prev,
                    {
                      id: `role-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      roleName: 'Driver Salary',
                      count: 1,
                      dailyRate: 800,
                    },
                  ])
                }
                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-800 text-emerald-900 hover:text-white border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add Role</span>
              </button>
            </div>
            {editCustomRoles.length === 0 ? (
              <p className="text-[11px] text-neutral-500">
                No additional staff roles logged for this day.
              </p>
            ) : (
              <div className="space-y-2">
                {editCustomRoles.map((role) => (
                  <div key={role.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Role (e.g. Driver Salary)"
                      value={role.roleName}
                      onChange={(e) =>
                        setEditCustomRoles((prev) =>
                          prev.map((r) => (r.id === role.id ? { ...r, roleName: e.target.value } : r))
                        )
                      }
                      className="col-span-6 text-xs py-1.5 px-2.5 rounded-lg border border-neutral-300 bg-white font-semibold"
                    />
                    <input
                      type="number"
                      min="0"
                      value={role.count}
                      onChange={(e) =>
                        setEditCustomRoles((prev) =>
                          prev.map((r) =>
                            r.id === role.id ? { ...r, count: Number(e.target.value) } : r
                          )
                        )
                      }
                      className="col-span-2 text-xs py-1.5 px-2 rounded-lg border border-neutral-300 bg-white font-mono text-right"
                      title="Count"
                    />
                    <input
                      type="number"
                      min="0"
                      value={role.dailyRate}
                      onChange={(e) =>
                        setEditCustomRoles((prev) =>
                          prev.map((r) =>
                            r.id === role.id ? { ...r, dailyRate: Number(e.target.value) } : r
                          )
                        )
                      }
                      className="col-span-3 text-xs py-1.5 px-2 rounded-lg border border-neutral-300 bg-white font-mono text-right"
                      title="Rate"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditCustomRoles((prev) => prev.filter((r) => r.id !== role.id))
                      }
                      className="col-span-1 h-7 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                      title="Remove role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-neutral-700">Work Summary</label>
            <textarea
              rows={2}
              value={editWorkSummary}
              onChange={(e) => setEditWorkSummary(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-300 bg-white text-neutral-900"
            />
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingLog(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-neutral-900 hover:bg-black text-white cursor-pointer"
            >
              Save Muster Roll
            </button>
          </div>
        </form>
      </AdaptiveModalShell>

      {/* CONFIRM DELETE MODAL */}
      <AdaptiveModalShell
        isOpen={Boolean(deleteLogId)}
        onClose={() => setDeleteLogId(null)}
        title="Delete Muster Roll Entry"
        subtitle="Are you sure you want to delete this muster roll record?"
      >
        <div className="p-6 space-y-4">
          <p className="text-xs text-neutral-600">
            This will permanently remove this daily attendance shift and wage record from the project's ledger.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setDeleteLogId(null)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => deleteLogId && handleDelete(deleteLogId)}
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
