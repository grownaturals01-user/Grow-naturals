import React, { useMemo } from 'react';
import { LandscapingProject } from '../../types/landscaping';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { normalizeExecutionStatus } from '../projects/ProjectList';
import {
  Wallet,
  CalendarClock,
  ArrowUpRight,
  Coins,
  Plus,
  Zap,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';

interface ProjectQuickActionCardsProps {
  projects: LandscapingProject[];
  currency: string;
  onSelectProject: (projectId: string) => void;
  onNavigateView: (
    view: 'pnl-matrix' | 'expenses' | 'resource-allocation' | 'daily-ledger'
  ) => void;
  onOpenPaymentLedger: () => void;
  onOpenNewProject: () => void;
  onOpenLogExpense: () => void;
}

interface DeadlineEntry {
  projectId: string;
  projectCode: string;
  projectTitle: string;
  label: string;
  dateStr: string;
  daysLeft: number;
}

function parseIsoDateLocal(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const d = new Date(year, month, day);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const fallback = new Date(trimmed);
  if (Number.isNaN(fallback.getTime())) return null;
  return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
}

export const ProjectQuickActionCards: React.FC<ProjectQuickActionCardsProps> = ({
  projects,
  currency,
  onSelectProject,
  onNavigateView,
  onOpenPaymentLedger,
  onOpenNewProject,
  onOpenLogExpense,
}) => {
  const analytics = useMemo(() => {
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const ongoingProjects = projects.filter((p) => {
      const status = normalizeExecutionStatus(p);
      return status !== 'Completed' && status !== 'Closed & Settled';
    });

    const scopeProjects = ongoingProjects.length > 0 ? ongoingProjects : projects;

    // 1. Dynamic Remaining Budget across active sites
    let totalBudget = 0;
    let totalSpent = 0;
    let tightestBudgetProject: {
      id: string;
      code: string;
      title: string;
      remaining: number;
      burnPct: number;
    } | null = null;

    // 3. Dynamic Receivables across active sites
    let totalReceivable = 0;
    let totalCollected = 0;
    let topReceivableProject: {
      id: string;
      code: string;
      title: string;
      due: number;
    } | null = null;

    // 4. Sites needing today's daily log
    let sitesMissingTodayLogCount = 0;
    let firstSiteNeedingLog: LandscapingProject | null = null;

    // 2. Dynamic Upcoming Deadlines from milestones & target completion dates
    const deadlines: DeadlineEntry[] = [];

    for (const proj of scopeProjects) {
      const code = proj.convertedProjectId || proj.code;
      const fin = calculateProjectFinancials(proj);
      const contractBudget =
        fin.totalContractValue || Number(proj.step1Enquiry?.estimatedBudget) || 0;
      const spent = fin.totalExpenses || 0;
      const remaining = contractBudget - spent;
      const burnPct = contractBudget > 0 ? Math.round((spent / contractBudget) * 100) : 0;

      totalBudget += contractBudget;
      totalSpent += spent;

      if (!tightestBudgetProject || burnPct > tightestBudgetProject.burnPct) {
        tightestBudgetProject = {
          id: proj.id,
          code,
          title: proj.title,
          remaining,
          burnPct,
        };
      }

      const collected = fin.totalCollected || 0;
      const due = Math.max(0, contractBudget - collected);
      totalCollected += collected;
      totalReceivable += due;

      if (due > 0 && (!topReceivableProject || due > topReceivableProject.due)) {
        topReceivableProject = {
          id: proj.id,
          code,
          title: proj.title,
          due,
        };
      }

      const hasLogToday = (proj.step5DailyOperations || []).some(
        (log) => log.date === todayStr
      );
      if (!hasLogToday && normalizeExecutionStatus(proj) === 'In Progress') {
        sitesMissingTodayLogCount += 1;
        if (!firstSiteNeedingLog) {
          firstSiteNeedingLog = proj;
        }
      }

      const milestones = proj.step4Planning?.milestones || [];
      let addedMilestone = false;
      milestones.forEach((m) => {
        if (m.status === 'Completed' || (m.progressPercent || 0) >= 100) return;
        const parsed = parseIsoDateLocal(m.targetEndDate);
        if (!parsed) return;
        const daysLeft = Math.round(
          (parsed.getTime() - todayMidnight.getTime()) / 86400000
        );
        addedMilestone = true;
        deadlines.push({
          projectId: proj.id,
          projectCode: code,
          projectTitle: proj.title,
          label: m.title || m.phase || 'Milestone Target',
          dateStr: m.targetEndDate,
          daysLeft,
        });
      });

      if (!addedMilestone) {
        const fallbackDate =
          proj.step1Enquiry?.expectedCompletion || proj.step1Enquiry?.targetStartDate;
        const parsed = parseIsoDateLocal(fallbackDate);
        if (parsed && fallbackDate) {
          const daysLeft = Math.round(
            (parsed.getTime() - todayMidnight.getTime()) / 86400000
          );
          deadlines.push({
            projectId: proj.id,
            projectCode: code,
            projectTitle: proj.title,
            label: 'Target Site Completion',
            dateStr: fallbackDate,
            daysLeft,
          });
        }
      }
    }

    deadlines.sort((a, b) => a.daysLeft - b.daysLeft);

    const overdueCount = deadlines.filter((d) => d.daysLeft < 0).length;
    const dueWithin14DaysCount = deadlines.filter(
      (d) => d.daysLeft >= 0 && d.daysLeft <= 14
    ).length;
    const nearestDeadline = deadlines[0] || null;

    const remainingBudget = totalBudget - totalSpent;
    const budgetRemainingPercent =
      totalBudget > 0 ? Math.max(0, Math.round((remainingBudget / totalBudget) * 100)) : 100;
    const budgetBurnPercent =
      totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0;

    const collectionPercent =
      totalBudget > 0 ? Math.min(100, Math.round((totalCollected / totalBudget) * 100)) : 0;

    return {
      activeCount: ongoingProjects.length,
      totalBudget,
      totalSpent,
      remainingBudget,
      budgetRemainingPercent,
      budgetBurnPercent,
      tightestBudgetProject,
      deadlinesCount: deadlines.length,
      overdueCount,
      dueWithin14DaysCount,
      nearestDeadline,
      totalReceivable,
      collectionPercent,
      topReceivableProject,
      sitesMissingTodayLogCount,
      firstSiteNeedingLog,
    };
  }, [projects]);

  const formatCountdown = (daysLeft: number) => {
    if (daysLeft < 0) return `${Math.abs(daysLeft)}d overdue`;
    if (daysLeft === 0) return 'Due today';
    if (daysLeft === 1) return 'Due tomorrow';
    return `In ${daysLeft}d`;
  };

  const isOverBudget = analytics.remainingBudget < 0;

  return (
    <section aria-label="Quick Actions" className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap px-0.5">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-[#DCF0E2] border border-[#CBE4D3] text-[#143D2B] flex items-center justify-center shrink-0">
            <Zap className="w-3.5 h-3.5" />
          </span>
          <h2 className="text-sm font-extrabold text-[#1E2522] tracking-tight">
            Quick Actions
          </h2>
          <span className="text-[11px] font-medium text-[#6B726E] hidden sm:inline">
            Live budget headroom, upcoming site deadlines &amp; one-click workflows
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* Card 1: Dynamic Remaining Budget */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (analytics.tightestBudgetProject) {
              onSelectProject(analytics.tightestBudgetProject.id);
            } else {
              onNavigateView('pnl-matrix');
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (analytics.tightestBudgetProject) {
                onSelectProject(analytics.tightestBudgetProject.id);
              } else {
                onNavigateView('pnl-matrix');
              }
            }
          }}
          className={`group rounded-[24px] border p-4 sm:p-5 flex flex-col justify-between gap-3.5 cursor-pointer transition-all duration-200 ease-out hover:scale-[1.02] hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143D2B] ${
            isOverBudget
              ? 'bg-[#FCECF1] border-[#F3C2D3] text-[#5C142E] hover:shadow-[0_14px_30px_-8px_rgba(125,30,66,0.18),0_6px_14px_-4px_rgba(125,30,66,0.08)]'
              : 'bg-[#E6F6EC] border-[#BCE3CB] text-[#14472D] hover:shadow-[0_14px_30px_-8px_rgba(20,71,45,0.16),0_6px_14px_-4px_rgba(20,71,45,0.08)]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/90 flex items-center justify-center shrink-0 shadow-2xs">
                {isOverBudget ? (
                  <AlertTriangle className="w-4 h-4 text-[#AA2B5B]" />
                ) : (
                  <Wallet className="w-4 h-4 text-[#165B38]" />
                )}
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-80 block truncate">
                  Remaining Budget
                </span>
                <div className="text-xl font-extrabold tabular-nums tracking-tight leading-tight">
                  {formatCurrency(analytics.remainingBudget, currency)}
                </div>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 border ${
                isOverBudget
                  ? 'bg-white/90 text-[#8C224A] border-[#F3C2D3]'
                  : 'bg-white/90 text-[#14472D] border-[#BCE3CB]'
              }`}
            >
              {isOverBudget ? 'Over Budget' : `${analytics.budgetRemainingPercent}% left`}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-1.5 rounded-full bg-white/75 overflow-hidden">
              <div
                style={{ width: `${analytics.budgetBurnPercent}%` }}
                className={`h-full rounded-full ${
                  isOverBudget || analytics.budgetBurnPercent >= 85
                    ? 'bg-[#B91C1C]'
                    : 'bg-[#165B38]'
                }`}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium opacity-85 tabular-nums">
              <span>Spent: {formatCurrency(analytics.totalSpent, currency)}</span>
              <span>Cap: {formatCurrency(analytics.totalBudget, currency)}</span>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="pt-2 border-t border-black/10 flex items-center justify-between gap-2"
          >
            <button
              type="button"
              onClick={onOpenLogExpense}
              className="px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-[11px] font-bold text-[#14472D] inline-flex items-center gap-1 shadow-2xs cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Log Expense</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('pnl-matrix')}
              className="text-[11px] font-bold inline-flex items-center gap-1 opacity-85 hover:opacity-100 cursor-pointer"
            >
              <span>P&amp;L Matrix</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Card 2: Dynamic Upcoming Deadlines */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (analytics.nearestDeadline) {
              onSelectProject(analytics.nearestDeadline.projectId);
            } else {
              onNavigateView('resource-allocation');
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (analytics.nearestDeadline) {
                onSelectProject(analytics.nearestDeadline.projectId);
              } else {
                onNavigateView('resource-allocation');
              }
            }
          }}
          className={`group rounded-[24px] border p-4 sm:p-5 flex flex-col justify-between gap-3.5 cursor-pointer transition-all duration-200 ease-out hover:scale-[1.02] hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D7E] ${
            analytics.overdueCount > 0
              ? 'bg-[#FDEEE7] border-[#F7CBB8] text-[#6E2D12] hover:shadow-[0_14px_30px_-8px_rgba(143,62,28,0.18),0_6px_14px_-4px_rgba(143,62,28,0.08)]'
              : 'bg-[#E8F2FD] border-[#C2DCFA] text-[#174372] hover:shadow-[0_14px_30px_-8px_rgba(23,67,114,0.16),0_6px_14px_-4px_rgba(23,67,114,0.08)]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/90 flex items-center justify-center shrink-0 shadow-2xs">
                <CalendarClock
                  className={`w-4 h-4 ${
                    analytics.overdueCount > 0 ? 'text-[#AC4D24]' : 'text-[#1B4D7E]'
                  }`}
                />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-80 block truncate">
                  Upcoming Deadlines
                </span>
                <div className="text-xl font-extrabold tabular-nums tracking-tight leading-tight">
                  {analytics.dueWithin14DaysCount + analytics.overdueCount}{' '}
                  <span className="text-xs font-bold opacity-80">
                    {analytics.dueWithin14DaysCount + analytics.overdueCount === 1
                      ? 'due soon'
                      : 'due soon'}
                  </span>
                </div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 bg-white/90 border border-black/10">
              {analytics.overdueCount > 0
                ? `${analytics.overdueCount} overdue`
                : `${analytics.deadlinesCount} total`}
            </span>
          </div>

          <div className="rounded-xl bg-white/75 border border-white px-2.5 py-2 text-[11px]">
            {analytics.nearestDeadline ? (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold truncate">
                    {analytics.nearestDeadline.projectCode} ·{' '}
                    {analytics.nearestDeadline.projectTitle}
                  </div>
                  <div className="opacity-75 truncate">
                    {analytics.nearestDeadline.label} ({analytics.nearestDeadline.dateStr})
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap shrink-0 ${
                    analytics.nearestDeadline.daysLeft < 0
                      ? 'bg-[#FCECF1] text-[#8C224A]'
                      : analytics.nearestDeadline.daysLeft <= 3
                      ? 'bg-[#FEF5DE] text-[#8A5D0F]'
                      : 'bg-[#E8F2FD] text-[#174372]'
                  }`}
                >
                  {formatCountdown(analytics.nearestDeadline.daysLeft)}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 font-semibold opacity-80">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>No urgent milestones scheduled</span>
              </div>
            )}
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="pt-2 border-t border-black/10 flex items-center justify-between gap-2"
          >
            <button
              type="button"
              onClick={() =>
                analytics.nearestDeadline
                  ? onSelectProject(analytics.nearestDeadline.projectId)
                  : onNavigateView('resource-allocation')
              }
              className="px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs cursor-pointer"
            >
              <span>Inspect Site</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('resource-allocation')}
              className="text-[11px] font-bold inline-flex items-center gap-1 opacity-85 hover:opacity-100 cursor-pointer"
            >
              <span>Schedule</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Card 3: Pending Collections Quick Action */}
        <div
          role="button"
          tabIndex={0}
          onClick={onOpenPaymentLedger}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenPaymentLedger();
            }
          }}
          className="group rounded-[24px] border bg-[#EFEBFB] border-[#DFD8F7] text-[#28184C] p-4 sm:p-5 flex flex-col justify-between gap-3.5 cursor-pointer transition-all duration-200 ease-out hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-8px_rgba(78,53,150,0.16),0_6px_14px_-4px_rgba(78,53,150,0.08)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E3596]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/90 flex items-center justify-center shrink-0 shadow-2xs">
                <Coins className="w-4 h-4 text-[#4E3596]" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-80 block truncate">
                  Pending Receivables
                </span>
                <div className="text-xl font-extrabold tabular-nums tracking-tight leading-tight">
                  {formatCurrency(analytics.totalReceivable, currency)}
                </div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 bg-white/90 text-[#4E3596] border border-[#DFD8F7]">
              {analytics.collectionPercent}% collected
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-1.5 rounded-full bg-white/75 overflow-hidden">
              <div
                style={{ width: `${analytics.collectionPercent}%` }}
                className="h-full rounded-full bg-[#4E3596]"
              />
            </div>
            <div className="text-[11px] font-medium opacity-85 truncate">
              {analytics.topReceivableProject
                ? `Top due: ${analytics.topReceivableProject.code} (${formatCurrency(
                    analytics.topReceivableProject.due,
                    currency
                  )})`
                : 'All active site invoices settled'}
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="pt-2 border-t border-black/10 flex items-center justify-between gap-2"
          >
            <button
              type="button"
              onClick={onOpenPaymentLedger}
              className="px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-[11px] font-bold text-[#4E3596] inline-flex items-center gap-1 shadow-2xs cursor-pointer"
            >
              <span>Payment Ledger</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
            {analytics.topReceivableProject && (
              <button
                type="button"
                onClick={() => onSelectProject(analytics.topReceivableProject!.id)}
                className="text-[11px] font-bold inline-flex items-center gap-1 opacity-85 hover:opacity-100 cursor-pointer"
              >
                <span>Open Site</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Card 4: Daily Site Log & Project Launch */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigateView('daily-ledger')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigateView('daily-ledger');
            }
          }}
          className="group rounded-[24px] border bg-[#FEF5DE] border-[#F4DDA3] text-[#5E4109] p-4 sm:p-5 flex flex-col justify-between gap-3.5 cursor-pointer transition-all duration-200 ease-out hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-8px_rgba(138,93,15,0.16),0_6px_14px_-4px_rgba(138,93,15,0.08)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8A5D0F]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/90 flex items-center justify-center shrink-0 shadow-2xs">
                <ClipboardList className="w-4 h-4 text-[#8A5D0F]" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-80 block truncate">
                  Daily Site Muster
                </span>
                <div className="text-xl font-extrabold tabular-nums tracking-tight leading-tight">
                  {analytics.sitesMissingTodayLogCount}{' '}
                  <span className="text-xs font-bold opacity-80">
                    {analytics.sitesMissingTodayLogCount === 1 ? 'site pending' : 'sites pending'}
                  </span>
                </div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 bg-white/90 text-[#8A5D0F] border border-[#F4DDA3]">
              {analytics.activeCount} active
            </span>
          </div>

          <div className="rounded-xl bg-white/75 border border-white px-2.5 py-2 text-[11px]">
            {analytics.firstSiteNeedingLog ? (
              <div className="truncate font-semibold">
                Next log:{' '}
                <span className="font-bold">
                  {analytics.firstSiteNeedingLog.convertedProjectId ||
                    analytics.firstSiteNeedingLog.code}
                </span>{' '}
                · {analytics.firstSiteNeedingLog.title}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#165B38] shrink-0" />
                <span>All active sites logged today</span>
              </div>
            )}
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="pt-2 border-t border-black/10 flex items-center justify-between gap-2"
          >
            <button
              type="button"
              onClick={() => onNavigateView('daily-ledger')}
              className="px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-[11px] font-bold text-[#6B4A0D] inline-flex items-center gap-1 shadow-2xs cursor-pointer"
            >
              <span>Daily Ledger</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={onOpenNewProject}
              className="px-2.5 py-1 rounded-full bg-[#6B4A0D] hover:bg-[#523808] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>New Site</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
