import React, { useState } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { BRAND_LOGO_PATH, BRAND_LOGO_ALT } from '../../utils/brandLogo';
import {
  Layers,
  FileText,
  CalendarDays,
  Plus,
  BarChart3,
  Users,
  Wallet,
  Landmark,
  Smartphone,
  Search,
  FolderKanban,
  X,
  ChevronRight,
  Sparkles,
  PhoneCall,
} from 'lucide-react';

interface IPhoneBottomTabBarProps {
  onOpenNewProject: () => void;
  onOpenSearch: () => void;
  onOpenIOSInstallGuide: () => void;
}

export const IPhoneBottomTabBar: React.FC<IPhoneBottomTabBarProps> = ({
  onOpenNewProject,
  onOpenSearch,
  onOpenIOSInstallGuide,
}) => {
  const {
    currentView,
    setCurrentView,
    projects,
    activeProject,
    resourceConflicts,
    mobilePlatform,
    setMobilePlatform,
  } = useProjects();

  const [isMoreSheetOpen, setIsMoreSheetOpen] = useState(false);

  const activeProjectsCount = projects.filter(p => p.isConvertedToProject && p.recordType !== 'enquiry').length;
  const enquiriesCount = projects.filter(
    p =>
      p.recordType !== 'project' &&
      (!p.isConvertedToProject ||
        p.recordType === 'enquiry' ||
        (p.isConvertedToProject && Boolean(p.convertedToProjectRecordId)))
  ).length;

  const handleSelectView = (view: typeof currentView) => {
    setCurrentView(view);
    setIsMoreSheetOpen(false);
  };

  const isMoreActive =
    currentView === 'pnl-matrix' ||
    currentView === 'resource-allocation' ||
    currentView === 'expenses' ||
    currentView === 'call-logs';

  return (
    <>
      {/* iOS Floating Bottom Tab Bar */}
      <nav
        aria-label="iPhone Tab Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-xl border-t border-[#EAE5DC] pb-safe pt-1 sm:hidden shadow-[0_-8px_24px_rgba(20,61,43,0.08)] select-none"
      >
        <div className="grid grid-cols-5 items-center justify-around h-14 px-1 max-w-lg mx-auto">
          {/* Tab 1: Project Works */}
          <button
            type="button"
            onClick={() => handleSelectView('dashboard')}
            className={`flex flex-col items-center justify-center py-1 transition-all ios-active-scale relative cursor-pointer ${
              currentView === 'dashboard'
                ? 'text-[#143D2B]'
                : 'text-[#5C6661] hover:text-[#1E2522]'
            }`}
          >
            <div className="relative">
              <Layers className={`w-5 h-5 ${currentView === 'dashboard' ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
              {activeProjectsCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-[#185437] text-white text-[9px] font-bold flex items-center justify-center shadow-2xs">
                  {activeProjectsCount}
                </span>
              )}
            </div>
            <span className={`text-[10px] tracking-tight mt-0.5 ${currentView === 'dashboard' ? 'font-extrabold text-[#143D2B]' : 'font-medium'}`}>
              Projects
            </span>
          </button>

          {/* Tab 2: Enquiries Flow */}
          <button
            type="button"
            onClick={() => handleSelectView('enquiries')}
            className={`flex flex-col items-center justify-center py-1 transition-all ios-active-scale relative cursor-pointer ${
              currentView === 'enquiries'
                ? 'text-[#6B4E1B]'
                : 'text-[#5C6661] hover:text-[#1E2522]'
            }`}
          >
            <div className="relative">
              <FileText className={`w-5 h-5 ${currentView === 'enquiries' ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
              {enquiriesCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-[#6B4E1B] text-white text-[9px] font-bold flex items-center justify-center shadow-2xs">
                  {enquiriesCount}
                </span>
              )}
            </div>
            <span className={`text-[10px] tracking-tight mt-0.5 ${currentView === 'enquiries' ? 'font-extrabold text-[#6B4E1B]' : 'font-medium'}`}>
              Enquiries
            </span>
          </button>

          {/* Tab 3: Quick Add (+) - Elevated Center iPhone Action */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenNewProject}
              title="Quick Add Project or Enquiry"
              className="w-12 h-12 -mt-4 rounded-full bg-black hover:bg-[#1E1E1E] text-[#A7E3BF] flex items-center justify-center shadow-lg border-2 border-white transition-all ios-active-scale cursor-pointer"
            >
              <Plus className="w-6 h-6 stroke-[2.75]" />
            </button>
          </div>

          {/* Tab 4: Daily Ledger */}
          <button
            type="button"
            onClick={() => handleSelectView('daily-ledger')}
            className={`flex flex-col items-center justify-center py-1 transition-all ios-active-scale relative cursor-pointer ${
              currentView === 'daily-ledger'
                ? 'text-[#184B8C]'
                : 'text-[#5C6661] hover:text-[#1E2522]'
            }`}
          >
            <div className="relative">
              <CalendarDays className={`w-5 h-5 ${currentView === 'daily-ledger' ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
            </div>
            <span className={`text-[10px] tracking-tight mt-0.5 ${currentView === 'daily-ledger' ? 'font-extrabold text-[#184B8C]' : 'font-medium'}`}>
              Ledger
            </span>
          </button>

          {/* Tab 5: More Modules */}
          <button
            type="button"
            onClick={() => setIsMoreSheetOpen(true)}
            className={`flex flex-col items-center justify-center py-1 transition-all ios-active-scale relative cursor-pointer ${
              isMoreActive
                ? 'text-[#143D2B]'
                : 'text-[#5C6661] hover:text-[#1E2522]'
            }`}
          >
            <div className="relative">
              <BarChart3 className={`w-5 h-5 ${isMoreActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
              {resourceConflicts.length > 0 && (
                <span className="absolute -top-1.5 -right-2 w-2 h-2 rounded-full bg-[#7D263A]" />
              )}
            </div>
            <span className={`text-[10px] tracking-tight mt-0.5 ${isMoreActive ? 'font-extrabold text-[#143D2B]' : 'font-medium'}`}>
              More
            </span>
          </button>
        </div>
      </nav>

      {/* iOS "More Modules" Bottom Sheet Drawer */}
      {isMoreSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:hidden animate-fade-in">
          {/* Backdrop */}
          <div
            onClick={() => setIsMoreSheetOpen(false)}
            className="fixed inset-0 bg-[#0f172a]/60 backdrop-blur-md transition-opacity"
            aria-hidden="true"
          />

          {/* Sheet */}
          <div className="relative w-full bg-[#FAF8F4] rounded-t-[32px] border-t border-[#EAE5DC] shadow-2xl z-10 p-5 pb-safe max-h-[85dvh] overflow-y-auto animate-slide-up">
            {/* iOS Handle */}
            <div className="w-12 h-1.5 bg-[#EAE5DC] rounded-full mx-auto mb-4" />

            <div className="flex items-center justify-between pb-3 border-b border-[#EAE5DC]">
              <div className="space-y-1">
                <div className="bg-white rounded-xl px-2.5 py-1 border border-[#EAE5DC] inline-flex items-center">
                  <img
                    src={BRAND_LOGO_PATH}
                    alt={BRAND_LOGO_ALT}
                    className="h-7 w-auto object-contain"
                  />
                </div>
                <p className="text-[11px] text-[#6B726E] pl-0.5">Field Modules & iPhone Tools</p>
              </div>
              <button
                type="button"
                onClick={() => setIsMoreSheetOpen(false)}
                className="w-8 h-8 rounded-full bg-white border border-[#EAE5DC] text-[#5C6661] hover:text-[#1E2522] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {/* iPhone vs Android UI Style Switcher Card */}
              <div className="p-3 rounded-2xl bg-black text-white flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white/10 text-[#A7E3BF] flex items-center justify-center font-bold text-xs">
                    📱
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#A7E3BF] tracking-wider block">UI Theme</span>
                    <p className="text-xs font-bold text-white">
                      {mobilePlatform === 'ios' ? '🍏 iPhone (Cupertino)' : '🤖 Android (M3)'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center p-0.5 rounded-full bg-black/20 border border-white/15 text-xs">
                  <button
                    type="button"
                    onClick={() => setMobilePlatform('ios')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      mobilePlatform === 'ios'
                        ? 'bg-white text-[#143D2B] shadow-2xs'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    🍏 iPhone
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobilePlatform('android');
                      setIsMoreSheetOpen(false);
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      mobilePlatform === 'android'
                        ? 'bg-[#DDF0E4] text-[#143D2B] shadow-2xs'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    🤖 Android
                  </button>
                </div>
              </div>

              {/* Active Project Detail Jump */}
              {activeProject && (
                <button
                  type="button"
                  onClick={() => handleSelectView('project-detail')}
                  className="w-full p-3 rounded-2xl bg-white border border-[#EAE5DC] flex items-center justify-between shadow-2xs ios-active-scale cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#E2F2E8] text-[#185437] flex items-center justify-center">
                      <FolderKanban className="w-4 h-4" />
                    </div>
                    <div className="text-left min-w-0">
                      <span className="text-[10px] uppercase font-bold text-[#185437] tracking-wider block">Active Site</span>
                      <p className="text-xs font-bold text-[#1E2522] truncate">{activeProject.title}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#6B726E]" />
                </button>
              )}

              {/* P&L Financial Analytics */}
              <button
                type="button"
                onClick={() => handleSelectView('pnl-matrix')}
                className={`w-full p-3 rounded-2xl border flex items-center justify-between transition-all ios-active-scale cursor-pointer ${
                  currentView === 'pnl-matrix'
                    ? 'bg-black text-white border-black'
                    : 'bg-white border-[#EAE5DC] text-[#1E2522]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${currentView === 'pnl-matrix' ? 'bg-white/15 text-[#A7E3BF]' : 'bg-[#FAF8F4] text-[#5C6661]'}`}>
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold">P&L Financial Analytics</p>
                    <p className={`text-[10px] ${currentView === 'pnl-matrix' ? 'text-white/75' : 'text-[#6B726E]'}`}>
                      Site margins & revenue variance
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </button>

              {/* Resource Allocation */}
              <button
                type="button"
                onClick={() => handleSelectView('resource-allocation')}
                className={`w-full p-3 rounded-2xl border flex items-center justify-between transition-all ios-active-scale cursor-pointer ${
                  currentView === 'resource-allocation'
                    ? 'bg-black text-white border-black'
                    : 'bg-white border-[#EAE5DC] text-[#1E2522]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${currentView === 'resource-allocation' ? 'bg-white/15 text-[#A7E3BF]' : 'bg-[#FAF8F4] text-[#5C6661]'}`}>
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold">Member Allocation</p>
                      {resourceConflicts.length > 0 && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-[#FAE8EC] text-[#7D263A]">
                          {resourceConflicts.length} Conflict
                        </span>
                      )}
                    </div>
                    <p className={`text-[10px] ${currentView === 'resource-allocation' ? 'text-white/75' : 'text-[#6B726E]'}`}>
                      Crew schedules & machinery
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </button>

              {/* Site & Petty Expenses */}
              <button
                type="button"
                onClick={() => handleSelectView('expenses')}
                className={`w-full p-3 rounded-2xl border flex items-center justify-between transition-all ios-active-scale cursor-pointer ${
                  currentView === 'expenses'
                    ? 'bg-black text-white border-black'
                    : 'bg-white border-[#EAE5DC] text-[#1E2522]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${currentView === 'expenses' ? 'bg-white/15 text-[#A7E3BF]' : 'bg-[#FAF8F4] text-[#5C6661]'}`}>
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold">Site & Petty Expenses</p>
                    <p className={`text-[10px] ${currentView === 'expenses' ? 'text-white/75' : 'text-[#6B726E]'}`}>
                      Fuel, tea/food, transport & receipts
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </button>

              {/* Call Logs */}
              <button
                type="button"
                onClick={() => handleSelectView('call-logs')}
                className={`w-full p-3 rounded-2xl border flex items-center justify-between transition-all ios-active-scale cursor-pointer ${
                  currentView === 'call-logs'
                    ? 'bg-black text-white border-black'
                    : 'bg-white border-[#EAE5DC] text-[#1E2522]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${currentView === 'call-logs' ? 'bg-white/15 text-[#A7E3BF]' : 'bg-[#FAF8F4] text-[#5C6661]'}`}>
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold">Call Logs</p>
                    <p className={`text-[10px] ${currentView === 'call-logs' ? 'text-white/75' : 'text-[#6B726E]'}`}>
                      Saved client, vendor & site calls
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </button>

              {/* iPhone App Utilities Section */}
              <div className="pt-2 border-t border-[#EAE5DC] space-y-2">
                {/* Search */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMoreSheetOpen(false);
                    onOpenSearch();
                  }}
                  className="w-full p-3 rounded-2xl bg-white border border-[#EAE5DC] flex items-center justify-between text-[#1E2522] ios-active-scale cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8] flex items-center justify-center">
                      <Search className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold">Search Workspace</p>
                      <p className="text-[10px] text-[#6B726E]">Quick find any project or log</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#6B726E]" />
                </button>

                {/* iPhone Add to Home Screen trigger */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMoreSheetOpen(false);
                    onOpenIOSInstallGuide();
                  }}
                  className="w-full p-3 rounded-2xl bg-black text-white flex items-center justify-between shadow-xs ios-active-scale cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/15 text-[#A7E3BF] flex items-center justify-center">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold">Install on iPhone</p>
                      <p className="text-[10px] text-white/75">Add to Home Screen for native app feel</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#DDF0E4] text-[#143D2B]">
                    Setup
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
