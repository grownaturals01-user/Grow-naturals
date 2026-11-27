import React, { useState } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { ResourceConflict } from '../../types/landscaping';
import { formatCurrency } from '../../utils/calculations';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { DELETE_PILL_BUTTON_BASE } from '../common/ActionIconButtons';
import {
  ShieldAlert,
  CheckCircle2,
  Calendar,
  User,
  Trash2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

interface ConflictResolutionDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ConflictResolutionDrawer: React.FC<ConflictResolutionDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    resourceConflicts,
    companyResources,
    resolveConflictReassign,
    resolveConflictReschedule,
    deleteResourceAssignment,
    currency,
  } = useProjects();

  const [resolvedNotice, setResolvedNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const showFeedback = (msg: string) => {
    setResolvedNotice(msg);
    setTimeout(() => setResolvedNotice(null), 3000);
  };

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Schedule Conflicts"
      subtitle="Resolve double-booked team members across project dates"
      icon={<ShieldAlert className="w-5 h-5 text-rose-700" />}
      badge={
        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300">
          {resourceConflicts.length} Active
        </span>
      }
      defaultMode="sidebar"
      extendPopupWidth="max-w-4xl lg:max-w-5xl"
      extendSidebarWidth="w-full sm:w-[800px] lg:w-[920px] max-w-[96vw]"
      footer={
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 w-full">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full font-semibold text-xs text-[#5C6661] hover:text-[#1E2522] bg-white border border-[#EAE5DC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] shadow-xs cursor-pointer active:scale-95 text-center"
          >
            Done
          </button>
        </div>
      }
    >
      {/* Feedback Banner */}
      {resolvedNotice && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-2.5 text-xs text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{resolvedNotice}</span>
        </div>
      )}

      {/* Body */}
      <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          {resourceConflicts.length === 0 ? (
            <div className="p-10 text-center space-y-3 bg-emerald-50/50 rounded-2xl border border-emerald-100">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-neutral-900">
                All Schedules Are Conflict-Free!
              </h4>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                No team members have overlapping assignments across active projects.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-4 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-xl"
              >
                Close Resolver
              </button>
            </div>
          ) : (
            resourceConflicts.map((conflict, idx) => {
              const res = companyResources.find(r => r.id === conflict.resourceId);
              // Find alternative team members
              const alternatives = companyResources.filter(
                r => r.id !== conflict.resourceId
              );

              return (
                <div
                  key={conflict.resourceId + idx}
                  className="bg-white border-2 border-rose-200 rounded-2xl p-4 shadow-2xs space-y-3"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-neutral-100">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-rose-100 text-rose-800 flex items-center justify-center">
                        <User className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-bold text-neutral-900 text-sm">
                        {conflict.resourceName}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">
                        Collision: {conflict.conflictingDates.join(', ')}
                      </span>
                    </div>

                    <span className="text-[11px] text-neutral-500 font-mono">
                      Daily Cost: {formatCurrency(res?.dailyRate || 0, currency)}
                    </span>
                  </div>

                  <p className="text-neutral-600 text-xs">
                    This team member is scheduled concurrently on multiple active projects:
                  </p>

                  {/* Overlapping Assignments Matrix */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {conflict.assignments.map(asg => (
                      <div
                        key={asg.id}
                        className="p-3 rounded-xl border border-neutral-200 bg-neutral-50/70 space-y-1.5 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-800">
                            <span className="text-emerald-800 font-bold font-mono">
                              {asg.projectCode}
                            </span>
                            <span className="text-neutral-500">{asg.shift}</span>
                          </div>
                          <div className="font-bold text-neutral-900 line-clamp-1">
                            {asg.projectTitle}
                          </div>
                          <div className="text-[11px] text-neutral-600 line-clamp-1">
                            Task: {asg.taskRole}
                          </div>
                          <div className="text-[10px] text-neutral-500 font-mono mt-1">
                            Dates: {asg.startDate} {asg.startDate !== asg.endDate ? `to ${asg.endDate}` : ''}
                          </div>
                        </div>

                        {/* Quick Resolution Controls for this specific assignment */}
                        <div className="pt-2 border-t border-neutral-200 flex items-center justify-between gap-1 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              // Reschedule by 1 day
                              const nextDay = new Date(new Date(asg.endDate).getTime() + 86400000)
                                .toISOString()
                                .split('T')[0];
                              resolveConflictReschedule(asg.id, nextDay, nextDay);
                              showFeedback(`Rescheduled ${asg.projectCode} to ${nextDay}!`);
                            }}
                            className="text-[10px] font-semibold text-neutral-700 bg-white hover:bg-neutral-100 border border-neutral-300 px-2 py-1 rounded-lg transition-colors flex items-center gap-1"
                            title="Push date forward by 1 day"
                          >
                            <Calendar className="w-3 h-3 text-neutral-500" />
                            <span>Postpone +1 Day</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              deleteResourceAssignment(asg.id);
                              showFeedback(`Removed assignment from ${asg.projectCode}`);
                            }}
                            className={`px-2.5 py-1 text-[10px] ${DELETE_PILL_BUTTON_BASE}`}
                            title="Remove this conflicting assignment"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Cancel Shift</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 1-Click Smart Reassign to Alternative Team Member */}
                  {alternatives.length > 0 && (
                    <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-neutral-800 text-[11px] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          <span>1-Click Reassign to Available Colleague:</span>
                        </span>
                        <span className="text-[10px] text-neutral-400">
                          Transfer second booking ({conflict.assignments[1]?.projectCode})
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {alternatives.slice(0, 3).map(alt => (
                          <button
                            key={alt.id}
                            type="button"
                            onClick={() => {
                              const targetAssignment = conflict.assignments[1];
                              if (targetAssignment) {
                                resolveConflictReassign(
                                  targetAssignment.id,
                                  alt.id
                                );
                                showFeedback(
                                  `Reassigned ${targetAssignment.projectCode} shift to ${alt.name}!`
                                );
                              }
                            }}
                            className="text-[11px] font-semibold text-emerald-950 bg-white hover:bg-emerald-50 border border-emerald-300 px-3 py-1.5 rounded-xl shadow-2xs transition-colors flex items-center gap-1.5"
                          >
                            <RefreshCw className="w-3 h-3 text-emerald-700" />
                            <span>Reassign to {alt.name}</span>
                            <span className="text-[10px] text-neutral-500 font-mono">
                              ({formatCurrency(alt.dailyRate, currency)}/day)
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
    </AdaptiveModalShell>
  );
};

