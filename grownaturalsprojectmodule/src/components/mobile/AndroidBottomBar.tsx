import React from 'react';
import { useProjects } from '../../context/ProjectContext';
import {
  Layers,
  FileText,
  CalendarDays,
  BarChart3,
  Menu,
} from 'lucide-react';

interface AndroidBottomBarProps {
  onOpenDrawer: () => void;
}

export const AndroidBottomBar: React.FC<AndroidBottomBarProps> = ({ onOpenDrawer }) => {
  const {
    currentView,
    setCurrentView,
    projects,
    resourceConflicts,
  } = useProjects();

  const activeProjectsCount = projects.filter(p => p.isConvertedToProject && p.recordType !== 'enquiry').length;
  const enquiriesCount = projects.filter(
    p =>
      p.recordType !== 'project' &&
      (!p.isConvertedToProject ||
        p.recordType === 'enquiry' ||
        (p.isConvertedToProject && Boolean(p.convertedToProjectRecordId)))
  ).length;
  const totalDailyLogsCount = projects.reduce((acc, p) => acc + (p.step5DailyOperations || []).length, 0);

  const isFinancesActive =
    currentView === 'pnl-matrix' ||
    currentView === 'resource-allocation' ||
    currentView === 'expenses';

  return (
    <nav
      aria-label="Android Material 3 Navigation Bar"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-md border-t border-[#EAE5DC] pb-safe pt-1 sm:hidden shadow-[0_-6px_20px_rgba(20,61,43,0.06)] select-none"
    >
      <div className="grid grid-cols-5 items-center justify-around h-16 px-1 max-w-md mx-auto">
        {/* Tab 1: Sites */}
        <button
          type="button"
          onClick={() => setCurrentView('dashboard')}
          className="flex flex-col items-center justify-center py-1 transition-all active:scale-95 group cursor-pointer"
        >
          <div
            className={`w-14 h-8 rounded-full flex items-center justify-center transition-all duration-200 relative ${
              currentView === 'dashboard'
                ? 'bg-black text-white shadow-2xs'
                : 'text-[#5C6661] group-hover:text-[#1E2522]'
            }`}
          >
            <Layers className={`w-5 h-5 ${currentView === 'dashboard' ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
            {activeProjectsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#185437] text-white text-[9px] font-bold flex items-center justify-center border-2 border-[#FAF8F4]">
                {activeProjectsCount}
              </span>
            )}
          </div>
          <span
            className={`text-[10px] tracking-tight mt-1 transition-colors ${
              currentView === 'dashboard' ? 'font-black text-neutral-900' : 'font-semibold text-neutral-500'
            }`}
          >
            Execution
          </span>
        </button>

        {/* Tab 2: Enquiries */}
        <button
          type="button"
          onClick={() => setCurrentView('enquiries')}
          className="flex flex-col items-center justify-center py-1 transition-all active:scale-95 group cursor-pointer"
        >
          <div
            className={`w-14 h-8 rounded-full flex items-center justify-center transition-all duration-200 relative ${
              currentView === 'enquiries'
                ? 'bg-black text-white shadow-2xs'
                : 'text-[#5C6661] group-hover:text-[#1E2522]'
            }`}
          >
            <FileText className={`w-5 h-5 ${currentView === 'enquiries' ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
            {enquiriesCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#6B4E1B] text-white text-[9px] font-bold flex items-center justify-center border-2 border-[#FAF8F4]">
                {enquiriesCount}
              </span>
            )}
          </div>
          <span
            className={`text-[10px] tracking-tight mt-1 transition-colors ${
              currentView === 'enquiries' ? 'font-black text-neutral-900' : 'font-semibold text-neutral-500'
            }`}
          >
            Enquiries
          </span>
        </button>

        {/* Tab 3: Daily Ledger */}
        <button
          type="button"
          onClick={() => setCurrentView('daily-ledger')}
          className="flex flex-col items-center justify-center py-1 transition-all active:scale-95 group cursor-pointer"
        >
          <div
            className={`w-14 h-8 rounded-full flex items-center justify-center transition-all duration-200 relative ${
              currentView === 'daily-ledger'
                ? 'bg-black text-white shadow-2xs'
                : 'text-[#5C6661] group-hover:text-[#1E2522]'
            }`}
          >
            <CalendarDays className={`w-5 h-5 ${currentView === 'daily-ledger' ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
            {totalDailyLogsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#184B8C] text-white text-[9px] font-bold flex items-center justify-center border-2 border-[#FAF8F4]">
                {totalDailyLogsCount}
              </span>
            )}
          </div>
          <span
            className={`text-[10px] tracking-tight mt-1 transition-colors ${
              currentView === 'daily-ledger' ? 'font-black text-neutral-900' : 'font-semibold text-neutral-500'
            }`}
          >
            Ledger
          </span>
        </button>

        {/* Tab 4: Financials */}
        <button
          type="button"
          onClick={() => setCurrentView('pnl-matrix')}
          className="flex flex-col items-center justify-center py-1 transition-all active:scale-95 group cursor-pointer"
        >
          <div
            className={`w-14 h-8 rounded-full flex items-center justify-center transition-all duration-200 relative ${
              isFinancesActive
                ? 'bg-black text-white shadow-2xs'
                : 'text-[#5C6661] group-hover:text-[#1E2522]'
            }`}
          >
            <BarChart3 className={`w-5 h-5 ${isFinancesActive ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
            {resourceConflicts.length > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#7D263A] ring-2 ring-[#FAF8F4]" />
            )}
          </div>
          <span
            className={`text-[10px] tracking-tight mt-1 transition-colors ${
              isFinancesActive ? 'font-black text-neutral-900' : 'font-semibold text-neutral-500'
            }`}
          >
            P&L Analytics
          </span>
        </button>

        {/* Tab 5: Android Menu Drawer */}
        <button
          type="button"
          onClick={onOpenDrawer}
          className="flex flex-col items-center justify-center py-1 transition-all active:scale-95 group cursor-pointer"
        >
          <div className="w-14 h-8 rounded-full flex items-center justify-center text-neutral-600 group-hover:text-neutral-900 group-hover:bg-neutral-200/50 transition-all">
            <Menu className="w-5 h-5 stroke-[2]" />
          </div>
          <span className="text-[10px] tracking-tight mt-1 font-semibold text-neutral-500 group-hover:text-neutral-900">
            More
          </span>
        </button>
      </div>
    </nav>
  );
};
