import React from 'react';
import { useProjects } from '../../context/ProjectContext';
import { BRAND_LOGO_PATH, BRAND_LOGO_ALT } from '../../utils/brandLogo';
import {
  Layers,
  FileText,
  CalendarDays,
  BarChart3,
  Users,
  Wallet,
  Landmark,
  X,
  Smartphone,
  Search,
  Plus,
  CheckCircle2,
  HardHat,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  FolderKanban,
  Download,
  SlidersHorizontal,
  Building2,
  PhoneCall,
} from 'lucide-react';

interface AndroidNavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNewProject: () => void;
  onOpenSearch: () => void;
  onOpenInstallGuide: () => void;
}

export const AndroidNavigationDrawer: React.FC<AndroidNavigationDrawerProps> = ({
  isOpen,
  onClose,
  onOpenNewProject,
  onOpenSearch,
  onOpenInstallGuide,
}) => {
  const {
    currentView,
    setCurrentView,
    projects,
    activeProjectId,
    selectProject,
    resourceConflicts,
    mobilePlatform,
    setMobilePlatform,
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

  const handleSelect = (view: typeof currentView) => {
    setCurrentView(view);
    onClose();
  };

  const navSections = [
    {
      title: 'Operations',
      items: [
        {
          id: 'enquiries' as const,
          label: 'Customer Enquiries',
          subtext: 'Leads, site visits & confirmed quotes',
          icon: FileText,
          badge: enquiriesCount,
          badgeColor: 'bg-amber-600 text-white',
        },
        {
          id: 'dashboard' as const,
          label: 'Project Execution',
          subtext: 'Active landscape execution works',
          icon: Layers,
          badge: activeProjectsCount,
          badgeColor: 'bg-emerald-700 text-white',
        },
        {
          id: 'daily-ledger' as const,
          label: 'Daily Ledger',
          subtext: 'Daily muster, machinery & site expenses',
          icon: CalendarDays,
          badge: totalDailyLogsCount > 0 ? `${totalDailyLogsCount}` : null,
          badgeColor: 'bg-sky-700 text-white',
        },
      ],
    },
    {
      title: 'Management & Financials',
      items: [
        {
          id: 'pnl-matrix' as const,
          label: 'P&L Financial Analytics',
          subtext: 'Gross margins, job-cost variances & burn',
          icon: BarChart3,
          badge: null,
          badgeColor: '',
        },
        {
          id: 'resource-allocation' as const,
          label: 'Member Allocation',
          subtext: 'Workforce allocation & conflict manager',
          icon: Users,
          badge: resourceConflicts.length > 0 ? `${resourceConflicts.length} Alert` : null,
          badgeColor: 'bg-[#FAE8EC] border border-[#F2D1D9] text-[#7D263A]',
        },
        {
          id: 'expenses' as const,
          label: 'Site & Petty Expenses',
          subtext: 'Fuel, tea/food, transport & receipts',
          icon: Wallet,
          badge: null,
          badgeColor: '',
        },
        {
          id: 'call-logs' as const,
          label: 'Call Logs',
          subtext: 'Saved client, vendor & crew phone calls',
          icon: PhoneCall,
          badge: null,
          badgeColor: '',
        },
      ],
    },
  ];

  return (
    <>
      {/* Scrim / Backdrop */}
      <div
        className={`fixed inset-0 z-50 bg-black/50 backdrop-blur-xs transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Material 3 Modal Navigation Drawer Surface */}
      <aside
        aria-label="Android Navigation Drawer"
        className={`fixed top-0 bottom-0 left-0 z-50 w-[84vw] max-w-[340px] bg-[#FAF8F4] text-[#1E2522] shadow-2xl flex flex-col transition-transform duration-300 ease-out border-r border-[#EAE5DC] ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Material 3 Drawer Header Banner */}
        <div className="p-5 bg-black text-white space-y-3 relative overflow-hidden">
          {/* Subtle Ambient Decorative Glow */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#A7E3BF]/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1.5 min-w-0">
              <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-sm inline-flex items-center">
                <img
                  src={BRAND_LOGO_PATH}
                  alt={BRAND_LOGO_ALT}
                  className="h-8 w-auto object-contain"
                />
              </div>
              <span className="text-[11px] font-semibold text-[#A7E3BF] flex items-center gap-1.5 pl-0.5">
                <span>Android Field Suite</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#A7E3BF]" />
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Drawer"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Active Project Indicator Pill */}
          {activeProjectId && (
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
              <div className="truncate pr-2">
                <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider">
                  Current Site
                </span>
                <span className="font-semibold text-neutral-200 truncate block text-xs">
                  {projects.find(p => p.id === activeProjectId)?.title || 'All Sites'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  handleSelect('dashboard');
                }}
                className="px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold shrink-0 transition-colors"
              >
                Switch
              </button>
            </div>
          )}
        </div>

        {/* Material 3 Drawer Scrollable Item List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-5 scrollbar-thin">
          {/* Quick Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenNewProject();
              }}
              className="py-2.5 px-3 rounded-full bg-black text-white hover:bg-[#1E1E1E] transition-all font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#A7E3BF]" />
              <span>New Job</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSearch();
              }}
              className="py-2.5 px-3 rounded-full bg-white border border-[#EAE5DC] text-[#1E2522] hover:bg-[#F7F3EC] transition-all font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#5C6661]" />
              <span>Search</span>
            </button>
          </div>

          {/* Nav Sections */}
          {navSections.map(section => (
            <div key={section.title} className="space-y-1">
              <span className="px-3 text-[11px] font-bold text-[#6B726E] uppercase tracking-wider block">
                {section.title}
              </span>

              <div className="space-y-1 pt-1">
                {section.items.map(item => {
                  const Icon = item.icon;
                  const isActive = currentView === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-2xl text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#E2F2E8] text-[#143D2B] font-bold border border-[#CBE4D4] shadow-2xs'
                          : 'text-[#5C6661] hover:bg-white hover:text-[#1E2522] border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                            isActive
                              ? 'bg-black text-[#A7E3BF] shadow-2xs'
                              : 'bg-white text-[#5C6661] border border-[#EAE5DC]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 truncate">
                          <span className="text-xs font-bold block truncate">
                            {item.label}
                          </span>
                          <span className="text-[10px] text-neutral-500 font-medium truncate block">
                            {item.subtext}
                          </span>
                        </div>
                      </div>

                      {item.badge && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${item.badgeColor}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Material 3 Drawer Bottom Preferences & Install */}
        <div className="p-3.5 bg-white border-t border-[#EAE5DC] space-y-2.5">
          {/* Android App Install Action */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInstallGuide();
            }}
            className="w-full p-2.5 rounded-2xl bg-[#E2F2E8] border border-[#CBE4D4] text-[#143D2B] flex items-center justify-between text-xs font-bold hover:bg-[#DDF0E4] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Download className="w-4 h-4 text-[#185437]" />
              <span>Install Android App (APK / PWA)</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-[#185437]" />
          </button>

          {/* Platform UI Switcher (Android M3 vs iPhone) */}
          <div className="flex items-center justify-between p-2 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC] text-xs">
            <span className="text-[11px] font-semibold text-[#5C6661] flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-[#6B726E]" />
              <span>UI Style:</span>
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setMobilePlatform('ios');
                  onClose();
                }}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  mobilePlatform === 'ios'
                    ? 'bg-black text-[#A7E3BF] shadow-2xs'
                    : 'text-[#5C6661] hover:text-[#1E2522]'
                }`}
              >
                <span>🍏</span>
                <span>iPhone</span>
              </button>
              <button
                type="button"
                onClick={() => setMobilePlatform('android')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  mobilePlatform === 'android'
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#5C6661] hover:text-[#1E2522]'
                }`}
              >
                <span>🤖</span>
                <span>Android</span>
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
