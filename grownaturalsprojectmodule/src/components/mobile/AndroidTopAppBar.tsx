import React from 'react';
import { useProjects } from '../../context/ProjectContext';
import { BRAND_LOGO_PATH, BRAND_LOGO_ALT } from '../../utils/brandLogo';
import {
  Menu,
  Search,
  Bell,
  Smartphone,
  Download,
  HardHat,
  ArrowLeft,
  Layers,
  Sparkles
} from 'lucide-react';

interface AndroidTopAppBarProps {
  onOpenDrawer: () => void;
  onOpenSearch: () => void;
  onOpenInstallGuide: () => void;
  onOpenNewProject: () => void;
}

export const AndroidTopAppBar: React.FC<AndroidTopAppBarProps> = ({
  onOpenDrawer,
  onOpenSearch,
  onOpenInstallGuide,
  onOpenNewProject,
}) => {
  const {
    currentView,
    setCurrentView,
    activeProject,
    managerAlerts,
    selectProject,
    mobilePlatform,
    setMobilePlatform,
  } = useProjects();

  const getTitle = () => {
    switch (currentView) {
      case 'dashboard':
        return 'Project Execution';
      case 'enquiries':
        return 'Customer Enquiries';
      case 'enquiry-detail':
        return 'Customer Enquiries';
      case 'daily-ledger':
        return 'Daily Ledger';
      case 'pnl-matrix':
        return 'P&L Financial Analytics';
      case 'resource-allocation':
        return 'Member Allocation';
      case 'expenses':
        return 'Site & Petty Expenses';
      case 'project-detail':
        return activeProject?.title || 'Project Detail';
      default:
        return 'Grow Naturals';
    }
  };

  const isDetailView = currentView === 'project-detail' || currentView === 'enquiry-detail';

  return (
    <header
      role="banner"
      aria-label="Android Top App Bar"
      className="sticky top-0 z-30 bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#EAE5DC] px-3 sm:px-6 py-2.5 shadow-[0_2px_12px_rgba(20,61,43,0.04)] select-none"
    >
      <div className="flex items-center justify-between gap-3 w-full">
        {/* Left: Navigation Icon (Drawer Trigger or Back Button) */}
        <div className="flex items-center gap-2.5 min-w-0">
          {isDetailView ? (
            <button
              type="button"
              onClick={() => setCurrentView(currentView === 'enquiry-detail' ? 'enquiries' : 'dashboard')}
              aria-label={currentView === 'enquiry-detail' ? 'Back to Enquiries' : 'Back to Job Sites'}
              className="w-10 h-10 rounded-full flex items-center justify-center text-neutral-800 hover:bg-neutral-200/50 active:scale-95 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.25]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Open Navigation Drawer"
              className="w-10 h-10 rounded-full flex items-center justify-center text-neutral-800 hover:bg-neutral-200/50 active:scale-95 transition-all cursor-pointer"
            >
              <Menu className="w-5 h-5 stroke-[2.25]" />
            </button>
          )}

          <div className="min-w-0 flex items-center gap-2">
            {!isDetailView ? (
              <div className="flex items-center gap-2 min-w-0">
                <div className="bg-white rounded-lg px-1.5 py-0.5 border border-[#EAE5DC] shrink-0">
                  <img
                    src={BRAND_LOGO_PATH}
                    alt={BRAND_LOGO_ALT}
                    className="h-6 w-auto object-contain"
                  />
                </div>
                <span className="text-xs font-extrabold text-[#1E2522] truncate hidden xs:inline">
                  {getTitle()}
                </span>
              </div>
            ) : (
              <div className="min-w-0 truncate">
                <h1 className="text-base sm:text-lg font-extrabold text-neutral-900 tracking-tight truncate leading-tight">
                  {getTitle()}
                </h1>
                <span className="text-[10px] font-semibold text-emerald-800 flex items-center gap-1 leading-none">
                  <span>Grow Naturals</span>
                  <span className="w-1 h-1 rounded-full bg-emerald-600" />
                  <span className="text-neutral-500 font-medium">Field Suite</span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Global Search Button */}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search Projects and Ledger"
            title="Search (Cmd+K)"
            className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-700 hover:text-neutral-900 hover:bg-neutral-200/50 active:scale-95 transition-all cursor-pointer"
          >
            <Search className="w-4 h-4 stroke-[2.25]" />
          </button>

          {/* Android APK / PWA Install Button */}
          <button
            type="button"
            onClick={onOpenInstallGuide}
            aria-label="Install Android App"
            title="Install TerraFlow Android App"
            className="flex items-center gap-1 py-1.5 px-3 rounded-full bg-[#E2F2E8] hover:bg-[#DDF0E4] text-[#143D2B] font-bold text-xs transition-all cursor-pointer active:scale-95 border border-[#CBE4D4]"
          >
            <Download className="w-3.5 h-3.5 text-[#185437]" />
            <span className="text-[11px] font-extrabold hidden xs:inline">Android App</span>
          </button>

          {/* Manager Alerts Notification Bell */}
          {managerAlerts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (managerAlerts[0]) {
                  selectProject(managerAlerts[0].projectId);
                }
              }}
              aria-label={`${managerAlerts.length} Budget Alerts`}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#7D263A] hover:bg-[#FAE8EC] relative active:scale-95 transition-all cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#7D263A] text-white text-[9px] font-bold flex items-center justify-center shadow-xs">
                {managerAlerts.length}
              </span>
            </button>
          )}

          {/* Platform Switcher Pill (Always visible so users can switch to iPhone anytime) */}
          <div className="flex items-center p-0.5 rounded-full bg-[#F7F3EC] border border-[#EAE5DC] text-[10px] shadow-2xs">
            <button
              type="button"
              onClick={() => setMobilePlatform('ios')}
              title="Switch to iPhone Native iOS View"
              className={`px-2.5 py-0.5 rounded-full font-bold transition-all flex items-center gap-0.5 cursor-pointer ${
                mobilePlatform === 'ios' ? 'bg-black text-[#A7E3BF] shadow-2xs' : 'text-[#5C6661] hover:text-[#1E2522]'
              }`}
            >
              <span>🍏</span>
              <span>iPhone</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePlatform('android')}
              title="Switch to Android Material 3 View"
              className={`px-2.5 py-0.5 rounded-full font-bold transition-all flex items-center gap-0.5 cursor-pointer ${
                mobilePlatform === 'android' ? 'bg-black text-white shadow-2xs' : 'text-[#5C6661] hover:text-[#1E2522]'
              }`}
            >
              <span>🤖</span>
              <span>Android</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
