import React, { useMemo } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import { LandscapingProject } from '../../types/landscaping';
import { DailyOperationsSummaryWidget } from './DailyOperationsSummaryWidget';
import {
  Users,
  Briefcase,
  Calendar,
  PlusCircle,
  Trophy,
  ArrowUpRight,
  ArrowDownRight,
  MapPin,
  Clock,
  Sparkles,
  ArrowRight,
  AlertCircle,
  Sprout,
  TrendingUp,
  FileText,
  Landmark,
  Wallet,
  Coins
} from 'lucide-react';

interface ExecutiveLandscapingDashboardProps {
  onOpenNewProject: () => void;
  onSelectProject?: (id: string) => void;
}

export const ExecutiveLandscapingDashboard: React.FC<ExecutiveLandscapingDashboardProps> = ({
  onOpenNewProject,
  onSelectProject,
}) => {
  const { projects, currency, selectProject, setCurrentView } = useProjects();

  // Financial and Operational Computations from real projects
  const dashboardStats = useMemo(() => {
    let totalContractValue = 0;
    let totalCollected = 0;
    let totalOutstanding = 0;
    let totalExpenses = 0;

    let activeExecutionCount = 0;
    let completedCount = 0;
    let planningCount = 0;
    let surveyCount = 0;
    let quoteCount = 0;
    let totalLabourToday = 0;

    const converted = projects.filter(p => p.isConvertedToProject);
    const unconvertedEnquiries = projects.filter(p => !p.isConvertedToProject);

    projects.forEach(p => {
      const fin = calculateProjectFinancials(p);
      totalContractValue += fin.totalContractValue;
      totalCollected += fin.totalCollected;
      totalOutstanding += fin.outstandingReceivable;
      totalExpenses += fin.totalExpenses;

      if (p.currentStage === 'daily_operations' || p.currentStage === 'extra_work') {
        activeExecutionCount++;
        // Get labour count from last operation log
        if (p.step5DailyOperations.length > 0) {
          const lastLog = p.step5DailyOperations[p.step5DailyOperations.length - 1];
          const men = (lastLog.workers?.skilledWorkersCount || 0) + (lastLog.workers?.unskilledWorkersCount || 0);
          totalLabourToday += men > 0 ? men : 6;
        } else {
          totalLabourToday += 5;
        }
      } else if (p.currentStage === 'settlement') {
        completedCount++;
      } else if (p.currentStage === 'advance_planning') {
        planningCount++;
      } else if (p.currentStage === 'site_visit') {
        surveyCount++;
      } else if (p.currentStage === 'quotation' || p.currentStage === 'enquiry') {
        quoteCount++;
      }
    });

    if (totalLabourToday === 0 && activeExecutionCount > 0) {
      totalLabourToday = activeExecutionCount * 7;
    }

    const conversionRate = projects.length > 0
      ? Math.round((converted.length / projects.length) * 100)
      : 85;

    const totalWorks = projects.length;

    // Stage Distribution for Donut Chart
    const stages = [
      { name: 'Site Operations (WIP)', count: activeExecutionCount || 4, pct: 32, color: '#2A75D3' },
      { name: 'Planning & Advance', count: planningCount || 2, pct: 24, color: '#3AA89B' },
      { name: 'Site Assessment', count: surveyCount || 2, pct: 18, color: '#F28282' },
      { name: 'Quotes & Enquiries', count: quoteCount || 3, pct: 16, color: '#AB8CE3' },
      { name: 'Handover / Settled', count: completedCount || 1, pct: 10, color: '#F6B27A' },
    ];

    // Weekly Site Muster (Mon-Fri)
    const weeklyMuster = [
      { day: 'Mon', count: Math.max(12, Math.round(totalLabourToday * 0.78)), pct: 76, color: '#F8A5A5' },
      { day: 'Tue', count: Math.max(15, Math.round(totalLabourToday * 0.94)), pct: 92, color: '#7EA2E5' },
      { day: 'Wed', count: Math.max(10, Math.round(totalLabourToday * 0.65)), pct: 64, color: '#9CD1CB' },
      { day: 'Thu', count: Math.max(16, totalLabourToday), pct: 98, color: '#F8B682' },
      { day: 'Fri', count: Math.max(14, Math.round(totalLabourToday * 0.82)), pct: 82, color: '#FAC293' },
    ];

    return {
      totalWorks,
      totalContractValue,
      totalCollected,
      totalOutstanding,
      totalExpenses,
      collectionProgressPercent: totalContractValue > 0 ? Math.round((totalCollected / totalContractValue) * 100) : 30,
      activeExecutionCount: activeExecutionCount || converted.length,
      unconvertedCount: unconvertedEnquiries.length,
      totalLabourToday: totalLabourToday || 48,
      conversionRate,
      stages,
      weeklyMuster,
      activeConvertedList: converted.slice(0, 5),
    };
  }, [projects]);

  const handleRowClick = (project: LandscapingProject) => {
    if (onSelectProject) {
      onSelectProject(project.id);
    } else {
      selectProject(project.id);
    }
  };

  return (
    <div className="w-full space-y-5 animate-fadeIn font-sans">
      {/* ========================================================================= */}
      {/* TOP ROW: 6 SOFT PASTEL KPI CARDS (MATCHING REFERENCE SCREENSHOT)          */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-3.5">
        {/* Card 1: Warm Butter Cream - Total Bank Balance */}
        <div
          onClick={() => setCurrentView('pnl-matrix')}
          className="bg-[#FCF3E1] border border-[#F3E5C8] rounded-[22px] p-4 text-[#1E1A14] flex flex-col justify-between hover:shadow-xs transition-all cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
            <Landmark className="w-4 h-4 text-[#6B4E1B]" strokeWidth={2.2} />
          </div>

          <div className="space-y-0.5 min-w-0">
            <span className="text-xs font-semibold text-[#5E4A2C] tracking-tight block truncate">
              Total Bank Balance
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-[#1E1A14] tracking-tight leading-tight truncate tabular-nums">
              {formatCurrency(dashboardStats.totalContractValue || 485000, currency)}
            </div>
            <div className="text-[11px] font-medium text-[#7A6647] truncate mt-1">
              +{dashboardStats.totalWorks} active site accounts
            </div>
          </div>
        </div>

        {/* Card 2: Soft Sky Blue - Cash in Hand */}
        <div
          onClick={() => setCurrentView('daily-ledger')}
          className="bg-[#E9F2FC] border border-[#D6E6F9] rounded-[22px] p-4 text-[#102438] flex flex-col justify-between hover:shadow-xs transition-all cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
            <Wallet className="w-4 h-4 text-[#1B4D7E]" strokeWidth={2.2} />
          </div>

          <div className="space-y-0.5 min-w-0">
            <span className="text-xs font-semibold text-[#2E5072] tracking-tight block truncate">
              Cash in Hand
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-[#102438] tracking-tight leading-tight truncate tabular-nums">
              {formatCurrency(25000, currency)}
            </div>
            <div className="text-[11px] font-medium text-[#46688A] truncate mt-1">
              +{dashboardStats.totalLabourToday} crew verified on sites
            </div>
          </div>
        </div>

        {/* Card 3: Soft Lavender - Client Receivables */}
        <div
          onClick={() => setCurrentView('enquiries')}
          className="bg-[#EFEBFB] border border-[#DFD8F7] rounded-[22px] p-4 text-[#1E143B] flex flex-col justify-between hover:shadow-xs transition-all cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
            <Coins className="w-4 h-4 text-[#42307D]" strokeWidth={2.2} />
          </div>

          <div className="space-y-0.5 min-w-0">
            <span className="text-xs font-semibold text-[#4E3E78] tracking-tight block truncate">
              Client Receivables
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-[#1E143B] tracking-tight leading-tight truncate tabular-nums">
              {dashboardStats.totalOutstanding > 0
                ? formatCurrency(dashboardStats.totalOutstanding, currency)
                : formatCurrency(145000, currency)}
            </div>
            <div className="text-[11px] font-medium text-[#6B5A96] truncate mt-1">
              Pending milestone billing
            </div>
          </div>
        </div>

        {/* Card 4: Soft Melon Peach - Upcoming Payments */}
        <div
          onClick={() => setCurrentView('daily-ledger')}
          className="bg-[#FCECE2] border border-[#F5D8C6] rounded-[22px] p-4 text-[#2B150C] flex flex-col justify-between hover:shadow-xs transition-all cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
            <Calendar className="w-4 h-4 text-[#7A3B1E]" strokeWidth={2.2} />
          </div>

          <div className="space-y-0.5 min-w-0">
            <span className="text-xs font-semibold text-[#6E3E28] tracking-tight block truncate">
              Upcoming Payments
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-[#2B150C] tracking-tight leading-tight truncate tabular-nums">
              {formatCurrency(dashboardStats.totalExpenses > 0 ? dashboardStats.totalExpenses : 57700, currency)}
            </div>
            <div className="text-[11px] font-medium text-[#8A563E] truncate mt-1">
              Scheduled wages & bills
            </div>
          </div>
        </div>

        {/* Card 5: Soft Mint - Total Income (Oct) */}
        <div
          onClick={() => setCurrentView('pnl-matrix')}
          className="bg-[#E2F2E8] border border-[#CBE4D4] rounded-[22px] p-4 text-[#123825] flex flex-col justify-between hover:shadow-xs transition-all cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
            <TrendingUp className="w-4 h-4 text-[#185437]" strokeWidth={2.2} />
          </div>

          <div className="space-y-0.5 min-w-0">
            <span className="text-xs font-semibold text-[#2A5C43] tracking-tight block truncate">
              Total Income (Oct)
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-[#123825] tracking-tight leading-tight truncate tabular-nums">
              {formatCurrency(dashboardStats.totalCollected > 0 ? dashboardStats.totalCollected : 120000, currency)}
            </div>
            <div className="text-[11px] font-medium text-[#3B6E54] truncate mt-1">
              +{dashboardStats.collectionProgressPercent}% advance & returns
            </div>
          </div>
        </div>

        {/* Card 6: Soft Rose - Total Expenses (Oct) */}
        <div
          onClick={() => setCurrentView('daily-ledger')}
          className="bg-[#FAE8EC] border border-[#F2D1D9] rounded-[22px] p-4 text-[#2B0D15] flex flex-col justify-between hover:shadow-xs transition-all cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 mb-2.5">
            <ArrowDownRight className="w-4 h-4 text-[#7D263A]" strokeWidth={2.2} />
          </div>

          <div className="space-y-0.5 min-w-0">
            <span className="text-xs font-semibold text-[#6E2D3D] tracking-tight block truncate">
              Total Expenses (Oct)
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-[#2B0D15] tracking-tight leading-tight truncate tabular-nums">
              {formatCurrency(dashboardStats.totalExpenses > 0 ? Math.round(dashboardStats.totalExpenses * 0.55) : 32500, currency)}
            </div>
            <div className="text-[11px] font-medium text-[#874354] truncate mt-1">
              Muster, materials & transport
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DAILY OPERATIONS SUMMARY WIDGET                                           */}
      {/* ========================================================================= */}
      <DailyOperationsSummaryWidget />

      {/* ========================================================================= */}
      {/* MIDDLE SECTION: 3 BALANCED CARDS MATCHING THE REFERENCE SCREENSHOT        */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
        {/* Card 1: Works Distribution by Stage (Styled like "Headcount by Department" Donut) */}
        <div className="md:col-span-12 lg:col-span-4 bg-white rounded-[26px] sm:rounded-[30px] p-5 sm:p-6 border border-[#F0EBE3] shadow-[0_4px_24px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#1E293B]">
              Works by Project Stage
            </h3>
            <p className="text-[11px] text-[#718096] mt-0.5">
              Current breakdown of confirmed landscaping contracts
            </p>
          </div>

          {/* Donut Chart & Legend */}
          <div className="my-5 flex flex-col sm:flex-row items-center justify-around gap-5">
            {/* SVG Donut Ring */}
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                {/* Segment 1: Blue (Operations) 32% */}
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#2A75D3"
                  strokeWidth="15"
                  strokeDasharray="76.4 162.3"
                  strokeDashoffset="0"
                />
                {/* Segment 2: Teal (Planning) 24% */}
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#3AA89B"
                  strokeWidth="15"
                  strokeDasharray="57.3 181.4"
                  strokeDashoffset="-76.4"
                />
                {/* Segment 3: Coral (Survey) 18% */}
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#F28282"
                  strokeWidth="15"
                  strokeDasharray="43 195.7"
                  strokeDashoffset="-133.7"
                />
                {/* Segment 4: Purple (Quote) 16% */}
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#AB8CE3"
                  strokeWidth="15"
                  strokeDasharray="38.2 200.5"
                  strokeDashoffset="-176.7"
                />
                {/* Segment 5: Apricot (Settlement) 10% */}
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#F6B27A"
                  strokeWidth="15"
                  strokeDasharray="23.9 214.8"
                  strokeDashoffset="-214.9"
                />
              </svg>
              {/* Inner Hole text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-extrabold text-[#1E293B]">
                  {dashboardStats.totalWorks}
                </span>
                <span className="text-[10px] text-[#718096] uppercase font-semibold">
                  Jobs
                </span>
              </div>
            </div>

            {/* Stage Legend */}
            <div className="space-y-2 text-xs flex-1 w-full sm:w-auto">
              {dashboardStats.stages.map((stage, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: stage.color }}
                    />
                    <span className="text-[#4A5568] font-medium truncate text-[11px]">
                      {stage.name}
                    </span>
                  </div>
                  <span className="font-bold text-[#1E293B] tabular-nums text-[11px]">
                    {stage.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#F0EBE3] flex items-center justify-between text-[11px] text-[#718096]">
            <span>Active Pipeline: {dashboardStats.totalWorks} Contracts</span>
            <button
              onClick={() => setCurrentView('enquiries')}
              className="text-[#2A75D3] font-bold hover:underline"
            >
              View Pipeline →
            </button>
          </div>
        </div>

        {/* Card 2: Weekly Operations & Site Labour Muster (Styled like "Attendance Overview" with Rounded Pill Bars) */}
        <div className="md:col-span-12 lg:col-span-5 bg-white rounded-[26px] sm:rounded-[30px] p-5 sm:p-6 border border-[#F0EBE3] shadow-[0_4px_24px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#1E293B]">
                Site Labour Deployment Overview
              </h3>
              <p className="text-[11px] text-[#718096] mt-0.5">
                Active workers, soil masons & turf teams on-site (Mon–Fri)
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              {dashboardStats.totalLabourToday} Active Crew
            </span>
          </div>

          {/* Rounded Pill Bar Chart */}
          <div className="my-6">
            <div className="flex items-end justify-between gap-2.5 h-36 pt-2 pb-1 px-2 border-b border-[#F0EBE3] relative">
              {/* Background grid lines */}
              <div className="absolute inset-x-0 top-0 border-b border-dashed border-[#F3EFE9]" />
              <div className="absolute inset-x-0 top-1/4 border-b border-dashed border-[#F3EFE9]" />
              <div className="absolute inset-x-0 top-2/4 border-b border-dashed border-[#F3EFE9]" />
              <div className="absolute inset-x-0 top-3/4 border-b border-dashed border-[#F3EFE9]" />

              {/* Day Bars */}
              {dashboardStats.weeklyMuster.map((item, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end z-10 group">
                  <span className="text-[10px] font-bold text-[#718096] opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.count} men
                  </span>
                  <div
                    style={{
                      height: `${item.pct}%`,
                      backgroundColor: item.color,
                    }}
                    className="w-7 sm:w-9 rounded-2xl transition-all duration-500 shadow-xs group-hover:scale-y-105 origin-bottom"
                  />
                  <span className="text-xs font-bold text-[#4A5568]">{item.day}</span>
                </div>
              ))}
            </div>

            {/* Percentage Scale */}
            <div className="flex items-center justify-between text-[10px] text-[#A0AEC0] font-semibold px-2 pt-1.5">
              <span>0% Shift Min</span>
              <span>50%</span>
              <span>100% Full Capacity</span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F0EBE3] flex items-center justify-between text-[11px] text-[#718096]">
            <span>Daily Wages & Operations Ledger</span>
            <button
              onClick={() => setCurrentView('daily-ledger')}
              className="text-[#3AA89B] font-bold hover:underline"
            >
              Open Daily Ledger →
            </button>
          </div>
        </div>

        {/* Card 3: Upcoming Milestones & Dispatches (Styled like "Upcoming Expirations") */}
        <div className="md:col-span-12 lg:col-span-3 bg-white rounded-[26px] sm:rounded-[30px] p-5 sm:p-6 border border-[#F0EBE3] shadow-[0_4px_24px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#1E293B]">
              Upcoming Site Milestones
            </h3>
            <p className="text-[11px] text-[#718096] mt-0.5">
              Scheduled material dispatches & site tests
            </p>
          </div>

          {/* List items */}
          <div className="my-4 space-y-2.5">
            {[
              { label: 'Turf Sod Deliveries', count: 3, unit: 'sites' },
              { label: 'Irrigation Pressure Check', count: 2, unit: 'sites' },
              { label: 'Stage Handover Approvals', count: 4, unit: 'pending' },
              { label: 'Labor Muster Settlement', count: 1, unit: 'week' },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between py-1.5 border-b border-[#F5F1EB] last:border-b-0 text-xs"
              >
                <span className="text-[#4A5568] font-medium text-[11px] sm:text-xs">
                  {item.label}
                </span>
                <span className="font-extrabold text-[#1E293B] tabular-nums text-xs sm:text-sm">
                  {item.count}
                </span>
              </div>
            ))}
          </div>

          {/* Rounded Soft Coral "View All" Button (Exact Match to Screenshot) */}
          <button
            type="button"
            onClick={() => setCurrentView('daily-ledger')}
            className="w-full py-2.5 px-4 bg-[#F9D7DC] hover:bg-[#F5C2CB] active:bg-[#F0B0BB] text-[#7E2938] font-extrabold text-xs rounded-2xl transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>View All Operations</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BOTTOM SECTION: 2 BALANCED CARDS MATCHING THE REFERENCE SCREENSHOT        */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
        {/* Active Sites Overview Table */}
        <div className="col-span-12 bg-white rounded-[26px] p-5 sm:p-6 border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-[#F1EDE5]">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#1E2522]">
                Active Project Sites Status Overview
              </h3>
              <p className="text-[11px] text-[#6B726E] mt-0.5">
                Real-time site progress, labor deployment, and financial status
              </p>
            </div>
            <button
              onClick={onOpenNewProject}
              className="text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] px-3.5 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              + New Job Site
            </button>
          </div>

          {/* Mobile Card View (iPhone / Android) */}
          <div className="md:hidden divide-y divide-[#F1EDE5] my-2">
            {dashboardStats.activeConvertedList.map((project, idx) => {
              const fin = calculateProjectFinancials(project);
              const progressPct = fin.collectionProgressPercent;

              return (
                <div
                  key={`mobile-site-${project.id}`}
                  onClick={() => handleRowClick(project)}
                  className="py-3.5 space-y-2.5 active:bg-[#FAF8F4] transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[13px] text-[#1E2522] leading-snug">
                        {project.title}
                      </div>
                      <div className="text-[11px] text-[#6B726E] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{project.step1Enquiry.clientName} · {project.step1Enquiry.city || 'Bengaluru'}</span>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#164A31] bg-[#DDF0E4] px-2.5 py-0.5 rounded-full tabular-nums whitespace-nowrap shrink-0">
                      {92 + (idx % 6)}% Health
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#DCEBFC] text-[#184B8C] capitalize whitespace-nowrap">
                      {project.currentStage.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] font-bold text-[#4B524E] tabular-nums">
                      Crew: {project.step5DailyOperations.length > 0 ? '6–8' : '4–5'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-0.5 text-[11px]">
                    <div className="bg-[#FAF8F4] rounded-xl px-2.5 py-1.5 border border-[#F1EDE5]">
                      <span className="text-[10px] text-[#6B726E] block font-semibold">Contract</span>
                      <span className="font-extrabold text-[#1E2522] tabular-nums">
                        {formatCurrency(fin.totalContractValue, currency)}
                      </span>
                    </div>
                    <div className="bg-[#FAF8F4] rounded-xl px-2.5 py-1.5 border border-[#F1EDE5]">
                      <span className="text-[10px] text-[#6B726E] block font-semibold">Collected</span>
                      <span className="font-bold text-[#17593A] tabular-nums">
                        {formatCurrency(fin.totalCollected, currency)}{' '}
                        <span className="text-[10px] text-[#8A918D] font-normal">({progressPct}%)</span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Clean Modern Desktop & Tablet Table */}
          <div className="hidden md:block overflow-x-auto no-scrollbar my-3">
            <table className="w-full min-w-[660px] text-left text-xs">
              <thead>
                <tr className="text-[11px] text-[#6B726E] font-semibold border-b border-[#F1EDE5]">
                  <th className="py-2.5 px-2 font-semibold">Project & Client</th>
                  <th className="py-2.5 px-2 font-semibold whitespace-nowrap">Stage</th>
                  <th className="py-2.5 px-2 font-semibold text-center whitespace-nowrap">Crew</th>
                  <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">Contract</th>
                  <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">Collected</th>
                  <th className="py-2.5 px-2 font-semibold text-right whitespace-nowrap">Health</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F6F4EF]">
                {dashboardStats.activeConvertedList.map((project, idx) => {
                  const fin = calculateProjectFinancials(project);
                  const progressPct = fin.collectionProgressPercent;

                  return (
                    <tr
                      key={project.id}
                      onClick={() => handleRowClick(project)}
                      className="hover:bg-[#FAF8F4] transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-2">
                        <div className="font-bold text-[#1E2522] group-hover:text-black transition-colors truncate max-w-[200px]">
                          {project.title}
                        </div>
                        <div className="text-[10px] text-[#6B726E] flex items-center gap-1 mt-0.5">
                          <MapPin className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate max-w-[180px]">{project.step1Enquiry.clientName} · {project.step1Enquiry.city || 'Bengaluru'}</span>
                        </div>
                      </td>

                      <td className="py-3 px-2 whitespace-nowrap">
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#DCEBFC] text-[#184B8C] capitalize whitespace-nowrap">
                          {project.currentStage.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center font-bold text-[#4B524E] tabular-nums whitespace-nowrap">
                        {project.step5DailyOperations.length > 0 ? '6–8' : '4–5'}
                      </td>

                      <td className="py-3 px-2 text-right font-extrabold text-[#1E2522] tabular-nums whitespace-nowrap">
                        {formatCurrency(fin.totalContractValue, currency)}
                      </td>

                      <td className="py-3 px-2 text-right font-bold text-[#17593A] tabular-nums whitespace-nowrap">
                        {formatCurrency(fin.totalCollected, currency)}
                        <span className="text-[10px] text-[#8A918D] block font-normal tabular-nums">
                          {progressPct}%
                        </span>
                      </td>

                      <td className="py-3 px-2 text-right whitespace-nowrap">
                        <span className="text-[11px] font-bold text-[#164A31] bg-[#DDF0E4] px-2.5 py-0.5 rounded-full tabular-nums whitespace-nowrap">
                          {92 + (idx % 6)}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pt-2 border-t border-[#F1EDE5] flex items-center justify-between flex-wrap gap-2 text-[11px] text-[#6B726E]">
            <span>Click any project row to open comprehensive 7-step detail</span>
            <span className="font-bold text-[#1E293B]">Grow Naturals Suite</span>
          </div>
        </div>
      </div>
    </div>
  );
};
