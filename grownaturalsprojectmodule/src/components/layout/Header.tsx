import React, { useState, useRef, useEffect } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { GlobalSearchModal } from '../common/GlobalSearchModal';
import { LogCallModal } from '../modals/LogCallModal';
import { BRAND_LOGO_PATH, BRAND_LOGO_ALT } from '../../utils/brandLogo';
import {
  Plus,
  Bell,
  Menu,
  X,
  Layers,
  FileText,
  CalendarDays,
  BarChart3,
  Users,
  ChevronDown,
  Check,
  FolderKanban,
  ChevronRight,
  Search,
  Smartphone,
  Download,
  Wallet,
  Building2,
  PhoneCall,
  Calculator,
  Upload,
} from 'lucide-react';
import { useCalculator } from '../../context/CalculatorContext';
import { useFeedback } from '../../context/FeedbackContext';

interface HeaderProps {
  onOpenNewProject: () => void;
  onOpenNewEnquiry?: () => void;
  onOpenIOSInstallGuide?: () => void;
  onOpenAndroidInstallGuide?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenNewProject,
  onOpenNewEnquiry,
  onOpenIOSInstallGuide,
  onOpenAndroidInstallGuide,
}) => {
  const {
    currentView,
    setCurrentView,
    managerAlerts,
    selectProject,
    projects,
    activeProjectId,
    activeProject,
    resourceConflicts,
    mobilePlatform,
    setMobilePlatform,
    callLogs,
    exportWorkspaceBackup,
    importWorkspaceBackup,
  } = useProjects();
  const { isOpen: isCalculatorOpen, toggleOpen: toggleCalculator } = useCalculator();
  const { showToast, confirmAction } = useFeedback();

  const [isSiteDropdownOpen, setIsSiteDropdownOpen] = useState(false);
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [isDeviceMenuOpen, setIsDeviceMenuOpen] = useState(false);
  const [siteSearchQuery, setSiteSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isLogCallOpen, setIsLogCallOpen] = useState(false);

  const siteDropdownRef = useRef<HTMLDivElement>(null);
  const quickCreateRef = useRef<HTMLDivElement>(null);
  const deviceMenuRef = useRef<HTMLDivElement>(null);
  const backupFileInputRef = useRef<HTMLInputElement>(null);

  const handleExportWorkspaceBackup = () => {
    try {
      const json = exportWorkspaceBackup();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `terraflow-workspace-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setIsDeviceMenuOpen(false);
      setIsSidebarOpen(false);
      showToast('Workspace JSON backup downloaded.', 'success');
    } catch {
      showToast('Unable to export workspace backup.', 'error');
    }
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const ok = await confirmAction({
        title: 'Restore Workspace Backup?',
        message: 'Restoring from a backup file will replace current local projects, expenses, and resource schedules with the backup contents.',
        confirmLabel: 'Restore Backup',
        cancelLabel: 'Cancel',
        tone: 'warning',
      });
      if (!ok) return;
      const res = importWorkspaceBackup(raw);
      if (res.success) {
        setIsDeviceMenuOpen(false);
        setIsSidebarOpen(false);
        showToast(`Restored ${res.projectCount ?? 0} project/enquiry records from backup.`, 'success');
      } else {
        showToast(res.error || 'Invalid backup file.', 'error');
      }
    } catch {
      showToast('Could not read the selected backup file.', 'error');
    }
  };

  const activeProjectRecords = projects.filter(
    p => p.isConvertedToProject && p.recordType !== 'enquiry'
  );
  const activeProjectsCount = activeProjectRecords.length;
  const enquiriesCount = projects.filter(
    p =>
      p.recordType !== 'project' &&
      (!p.isConvertedToProject ||
        p.recordType === 'enquiry' ||
        p.enquiryStageBadge === 'Converted' ||
        p.step1Enquiry?.enquiryStatus === 'Converted to Project' ||
        p.step1Enquiry?.enquiryStatus === 'Client Confirmed' ||
        p.enquiryStageBadge === 'Confirmed')
  ).length;
  const totalDailyLogsCount = activeProjectRecords.reduce(
    (acc, p) => acc + (p.step5DailyOperations || []).length,
    0
  );
  const pendingCallbacksCount = callLogs.filter(
    c =>
      !c.followUpCompleted &&
      (Boolean(c.nextFollowUpDate) ||
        c.outcome === 'Callback Requested' ||
        c.outcome === 'Follow-up Needed' ||
        c.direction === 'Missed')
  ).length;

  // Filter active project sites for the Site Dropdown
  const filteredSites = activeProjectRecords.filter(p => {
    if (!siteSearchQuery.trim()) return true;
    const q = siteSearchQuery.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      (p.convertedProjectId || p.code).toLowerCase().includes(q) ||
      (p.step1Enquiry?.clientName || '').toLowerCase().includes(q) ||
      (p.step1Enquiry?.city || '').toLowerCase().includes(q)
    );
  });

  // Close dropdowns on outside click or escape key, and listen for Cmd+K search shortcut
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (siteDropdownRef.current && !siteDropdownRef.current.contains(target)) {
        setIsSiteDropdownOpen(false);
      }
      if (quickCreateRef.current && !quickCreateRef.current.contains(target)) {
        setIsQuickCreateOpen(false);
      }
      if (deviceMenuRef.current && !deviceMenuRef.current.contains(target)) {
        setIsDeviceMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen(prev => !prev);
      } else if (event.key === 'Escape') {
        setIsSiteDropdownOpen(false);
        setIsQuickCreateOpen(false);
        setIsDeviceMenuOpen(false);
        setIsSidebarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleNavClick = (view: typeof currentView) => {
    setCurrentView(view);
    setIsSiteDropdownOpen(false);
    setIsQuickCreateOpen(false);
    setIsDeviceMenuOpen(false);
    setIsSidebarOpen(false);
  };

  const navItems = [
    {
      id: 'enquiries',
      label: 'Enquiries',
      fullLabel: 'Customer Enquiries',
      icon: FileText,
      count: enquiriesCount > 0 ? enquiriesCount : null,
      isAlert: false,
    },
    {
      id: 'dashboard',
      label: 'Projects',
      fullLabel: 'Projects',
      icon: Layers,
      count: activeProjectsCount > 0 ? activeProjectsCount : null,
      isAlert: false,
    },
    {
      id: 'daily-ledger',
      label: 'Daily Ledger',
      fullLabel: 'Daily Ledger',
      icon: CalendarDays,
      count: totalDailyLogsCount > 0 ? totalDailyLogsCount : null,
      isAlert: false,
    },
    {
      id: 'pnl-matrix',
      label: 'P&L Matrix',
      fullLabel: 'P&L Financial Analytics',
      icon: BarChart3,
      count: null,
      isAlert: false,
    },
    {
      id: 'resource-allocation',
      label: 'Allocation',
      fullLabel: 'Member Allocation',
      icon: Users,
      count: resourceConflicts.length > 0 ? resourceConflicts.length : null,
      isAlert: resourceConflicts.length > 0,
    },
    {
      id: 'expenses',
      label: 'Expenses',
      fullLabel: 'Site & Petty Expenses',
      icon: Wallet,
      count: null,
      isAlert: false,
    },
    {
      id: 'call-logs',
      label: 'Call Logs',
      fullLabel: 'Call Logs',
      icon: PhoneCall,
      count: pendingCallbacksCount > 0 ? pendingCallbacksCount : null,
      isAlert: false,
    },
  ] as const;

  const activeNavItem =
    navItems.find(
      item =>
        currentView === item.id ||
        (item.id === 'enquiries' && currentView === 'enquiry-detail') ||
        (item.id === 'dashboard' && currentView === 'project-detail')
    ) || navItems[1];

  return (
    <>
      <header className="no-print sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E7DEC9] pt-safe transition-colors">
        <div className="w-full max-w-full mx-auto h-14 sm:h-16 px-2.5 min-[380px]:px-3 sm:px-5 lg:px-6 xl:px-8 flex items-center justify-between gap-1.5 min-[380px]:gap-2 sm:gap-3 lg:gap-4 min-w-0">
          {/* Zone 1: Menu Trigger (Mobile/Tablet) + Brand Mark */}
          <div className="flex items-center gap-1.5 min-[380px]:gap-2 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsSiteDropdownOpen(false);
                setIsQuickCreateOpen(false);
                setIsDeviceMenuOpen(false);
                setIsSidebarOpen(prev => !prev);
              }}
              aria-expanded={isSidebarOpen}
              aria-controls="left-navigation-sidebar"
              aria-label={isSidebarOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
              className={`lg:hidden w-8 h-8 min-[380px]:w-9 min-[380px]:h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                isSidebarOpen
                  ? 'bg-black text-white border-black'
                  : 'bg-[#FCF9F3] hover:bg-[#F5EFE2] text-[#221F18] border-[#E7DEC9]'
              }`}
            >
              {isSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              aria-label="Grow Naturals Home"
              className="flex items-center text-left group cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143D2B] rounded-lg"
            >
              <img
                src={BRAND_LOGO_PATH}
                alt={BRAND_LOGO_ALT}
                className="h-6 min-[380px]:h-7 sm:h-8 w-auto max-w-[92px] min-[380px]:max-w-[120px] sm:max-w-none object-contain rounded transition-opacity group-hover:opacity-90"
              />
            </button>

            {/* Tablet-only clean text breadcrumb (hidden on mobile/small phones & desktop where full nav shows) */}
            <div className="hidden md:flex lg:hidden items-center gap-2.5 pl-1 min-w-0">
              <span className="w-px h-4 bg-[#E7DEC9] shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#5C5344] truncate max-w-[140px]">
                {activeNavItem.fullLabel}
              </span>
            </div>
          </div>

          {/* Zone 2: Desktop Primary Navigation (Pill buttons matching all workspace pages) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex flex-1 items-center justify-start xl:justify-center gap-1 xl:gap-1.5 min-w-0 overflow-x-auto no-scrollbar touch-pan-x py-1"
          >
            {navItems.map(item => {
              const isActive =
                currentView === item.id ||
                (item.id === 'enquiries' && currentView === 'enquiry-detail') ||
                (item.id === 'dashboard' && currentView === 'project-detail');

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id as typeof currentView)}
                  className={`h-9 inline-flex items-center gap-1.5 px-3 xl:px-3.5 rounded-full text-[12px] xl:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 ${
                    isActive
                      ? 'bg-black text-white shadow-2xs'
                      : 'text-[#4B524E] hover:text-black hover:bg-[#F7F3EC]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.count !== null && (
                    <span
                      className={`hidden xl:inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono tabular-nums leading-none ${
                        item.isAlert
                          ? isActive
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-[#FAE8EC] text-[#B91C1C]'
                          : isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-[#F3EFE7] text-[#4B524E]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Active Site Switcher & Workspace Utilities */}
          <div className="flex items-center justify-end gap-1 min-[380px]:gap-1.5 sm:gap-2 min-w-0 lg:shrink-0">
            {/* Active Site Switcher (Mobile & Tablet only; hidden on desktop view) */}
            <div className="relative min-w-0 lg:hidden" ref={siteDropdownRef}>
              <button
                type="button"
                onClick={() => {
                  setIsSiteDropdownOpen(prev => !prev);
                  setIsQuickCreateOpen(false);
                  setIsDeviceMenuOpen(false);
                }}
                aria-expanded={isSiteDropdownOpen}
                aria-haspopup="true"
                title={activeProject ? `Active Site: ${activeProject.title}` : 'Select Active Site'}
                className={`h-8 min-[380px]:h-9 min-w-0 max-w-full overflow-hidden flex lg:hidden items-center gap-1 min-[380px]:gap-1.5 px-2.5 sm:px-3.5 rounded-full text-[11px] min-[380px]:text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap sm:shrink-0 ${
                  isSiteDropdownOpen
                    ? 'bg-black text-white border-black'
                    : 'bg-[#FCF9F3] hover:bg-[#F5EFE2] text-[#221F18] border-[#E7DEC9]'
                }`}
              >
                <Building2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSiteDropdownOpen ? 'text-[#A7E3BF]' : 'text-[#17593A]'
                  }`}
                />
                <span className="truncate max-w-[68px] min-[380px]:max-w-[96px] sm:max-w-[125px] md:max-w-[150px] lg:max-w-[115px] xl:max-w-[175px]">
                  {activeProject ? activeProject.title : 'Select Site'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-70 shrink-0 transition-transform ${
                    isSiteDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Site Selector Dropdown Panel (Responsive mobile inset -> desktop right-aligned) */}
              {isSiteDropdownOpen && (
                <div className="fixed inset-x-3 top-[60px] sm:inset-x-auto sm:top-full sm:absolute sm:right-0 sm:mt-2 sm:w-[360px] max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl border border-[#E7DEC9] shadow-[0_20px_45px_rgba(34,31,24,0.12)] p-3 z-50 animate-fade-in">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#EFE8DA] px-1">
                    <span className="text-[11px] font-bold text-[#6B6252] uppercase tracking-wider">
                      Job Sites
                    </span>
                    <span className="text-[11px] font-semibold text-[#17593A] font-mono tabular-nums">
                      {activeProjectsCount} active
                    </span>
                  </div>

                  {/* Search */}
                  <div className="mt-2.5 mb-2 relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6252]" />
                    <input
                      type="text"
                      value={siteSearchQuery}
                      onChange={e => setSiteSearchQuery(e.target.value)}
                      placeholder="Search sites by name, code, city..."
                      className="w-full pl-9 pr-3 py-2 text-xs bg-[#FCF9F3] border border-[#E7DEC9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#143D2B]/20 focus:bg-white transition-colors text-[#221F18]"
                    />
                  </div>

                  {/* Site List */}
                  <div className="space-y-1 max-h-[46vh] overflow-y-auto py-1">
                    {filteredSites.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#6B6252]">
                        No matching sites found.
                      </div>
                    ) : (
                      filteredSites.map(proj => {
                        const isSelected = proj.id === activeProjectId;
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => {
                              selectProject(proj.id);
                              setIsSiteDropdownOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#E8F3EC] text-[#143D2B] font-semibold'
                                : 'hover:bg-[#FCF9F3] text-[#221F18] font-medium'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Building2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isSelected ? 'text-[#143D2B]' : 'text-[#6B6252]'
                                }`}
                              />
                              <div className="min-w-0">
                                <span className="text-xs font-semibold block truncate">
                                  {proj.title}
                                </span>
                                <span className="text-[11px] text-[#6B6252] font-normal block truncate">
                                  {proj.convertedProjectId || proj.code} · {proj.step1Enquiry?.city || 'Site'}
                                </span>
                              </div>
                            </div>

                            {isSelected && <Check className="w-3.5 h-3.5 text-[#143D2B] shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="mt-2.5 pt-2.5 border-t border-[#EFE8DA]">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSiteDropdownOpen(false);
                        onOpenNewProject();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#143D2B] bg-[#E8F3EC] hover:bg-[#D7EBDF] rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create New Site</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              title="Search Workspace (⌘K)"
              aria-label="Search Workspace"
              className="h-8 w-8 min-[380px]:h-9 min-[380px]:w-9 rounded-full bg-[#E9F2FC] hover:bg-[#DCEBFA] text-[#1B4D7E] border border-[#D6E6F9] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Calculator Sidebar Widget Trigger */}
            <button
              type="button"
              onClick={toggleCalculator}
              aria-pressed={isCalculatorOpen}
              title="Open Product Pricing & Site Calculator"
              aria-label="Calculator"
              className={`h-8 w-8 min-[380px]:h-9 min-[380px]:w-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                isCalculatorOpen
                  ? 'bg-black text-[#A7E3BF] border-black'
                  : 'bg-[#E2F2E8] hover:bg-[#D5ECDF] text-[#185437] border-[#CBE4D4]'
              }`}
            >
              <Calculator className="w-4 h-4" />
            </button>

            {/* Mobile Preview & App Install Menu (Desktop/Tablet utility popover) */}
            <div className="relative hidden sm:block shrink-0" ref={deviceMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setIsDeviceMenuOpen(prev => !prev);
                  setIsSiteDropdownOpen(false);
                  setIsQuickCreateOpen(false);
                }}
                aria-expanded={isDeviceMenuOpen}
                aria-haspopup="true"
                title="App Layout & Install Options"
                aria-label="App Layout & Install Options"
                className={`h-9 w-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isDeviceMenuOpen
                    ? 'bg-black text-white border-black'
                    : 'bg-[#FCF9F3] hover:bg-[#F5EFE2] text-[#3E372B] border-[#E7DEC9]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>

              {isDeviceMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-[236px] max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl border border-[#E7DEC9] shadow-[0_20px_45px_rgba(34,31,24,0.12)] p-2.5 z-50 animate-fade-in space-y-2">
                  <div className="px-1.5 pt-0.5 pb-1 border-b border-[#EFE8DA]">
                    <span className="text-[11px] font-bold text-[#6B6252] uppercase tracking-wider">
                      Mobile View Mode
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#FCF9F3] border border-[#E7DEC9]">
                    <button
                      type="button"
                      onClick={() => setMobilePlatform('ios')}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        mobilePlatform === 'ios'
                          ? 'bg-white text-[#221F18] shadow-2xs border border-[#E7DEC9]'
                          : 'text-[#6B6252] hover:text-[#221F18]'
                      }`}
                    >
                      iPhone
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobilePlatform('android')}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        mobilePlatform === 'android'
                          ? 'bg-black text-white shadow-2xs'
                          : 'text-[#6B6252] hover:text-[#221F18]'
                      }`}
                    >
                      Android
                    </button>
                  </div>

                  {(mobilePlatform === 'android'
                    ? onOpenAndroidInstallGuide || onOpenIOSInstallGuide
                    : onOpenIOSInstallGuide) && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeviceMenuOpen(false);
                        if (mobilePlatform === 'android') {
                          (onOpenAndroidInstallGuide || onOpenIOSInstallGuide)?.();
                        } else {
                          onOpenIOSInstallGuide?.();
                        }
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold text-[#143D2B] bg-[#E8F3EC] hover:bg-[#D7EBDF] transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Install {mobilePlatform === 'android' ? 'Android' : 'iOS'} App</span>
                    </button>
                  )}

                  <div className="pt-1.5 mt-1.5 border-t border-[#EFE8DA] space-y-1.5">
                    <span className="px-1 text-[10px] font-bold text-[#6B6252] uppercase tracking-wider block">
                      Workspace Backup
                    </span>
                    <button
                      type="button"
                      onClick={handleExportWorkspaceBackup}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold text-[#221F18] bg-[#FCF9F3] hover:bg-[#F5EFE2] border border-[#E7DEC9] transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#143D2B]" />
                      <span>Export Backup (.json)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => backupFileInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold text-[#221F18] bg-[#FCF9F3] hover:bg-[#F5EFE2] border border-[#E7DEC9] transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#1B4D7E]" />
                      <span>Restore Backup (.json)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Budget Alert Bell */}
            {managerAlerts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (managerAlerts[0]) {
                    selectProject(managerAlerts[0].projectId);
                  }
                }}
                className="relative h-8 w-8 min-[380px]:h-9 min-[380px]:w-9 rounded-full bg-[#FDF2F4] border border-[#F2D1D9] text-[#9F1239] hover:bg-[#FCE7EB] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title={`${managerAlerts.length} Budget Alert${managerAlerts.length > 1 ? 's' : ''}`}
                aria-label={`${managerAlerts.length} Budget Alerts`}
              >
                <Bell className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {managerAlerts.length}
                </span>
              </button>
            )}

            {/* Primary CTA: Quick New (+ New) */}
            <div className="relative hidden sm:block shrink-0" ref={quickCreateRef}>
              <button
                type="button"
                onClick={() => {
                  setIsQuickCreateOpen(prev => !prev);
                  setIsSiteDropdownOpen(false);
                  setIsDeviceMenuOpen(false);
                }}
                aria-expanded={isQuickCreateOpen}
                aria-haspopup="true"
                className={`h-9 flex items-center gap-1.5 px-3 xl:px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 active:bg-black ${
                  isQuickCreateOpen
                    ? 'bg-black text-white ring-2 ring-black/25'
                    : 'bg-black hover:bg-[#1E1E1E] text-white'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-80 transition-transform ${
                    isQuickCreateOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isQuickCreateOpen && (
                <div className="absolute right-0 top-full mt-2 w-[228px] max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl border border-[#E7DEC9] shadow-[0_20px_45px_rgba(34,31,24,0.12)] p-2 z-50 animate-fade-in space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsQuickCreateOpen(false);
                      onOpenNewProject();
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#FCF9F3] flex items-center gap-2.5 text-xs font-semibold text-[#221F18] transition-colors cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#E8F3EC] text-[#143D2B] flex items-center justify-center shrink-0">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                    <span>New Project</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsQuickCreateOpen(false);
                      setCurrentView('enquiries');
                      if (onOpenNewEnquiry) {
                        onOpenNewEnquiry();
                      } else {
                        onOpenNewProject();
                      }
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#FCF9F3] flex items-center gap-2.5 text-xs font-semibold text-[#221F18] transition-colors cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#FCF3E1] text-[#6B4E1B] flex items-center justify-center shrink-0">
                      <FileText className="w-3.5 h-3.5" />
                    </span>
                    <span>New Client Enquiry</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsQuickCreateOpen(false);
                      setCurrentView('daily-ledger');
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#FCF9F3] flex items-center gap-2.5 text-xs font-semibold text-[#221F18] transition-colors cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#E9F2FC] text-[#1B4D7E] flex items-center justify-center shrink-0">
                      <CalendarDays className="w-3.5 h-3.5" />
                    </span>
                    <span>Record Daily Log</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsQuickCreateOpen(false);
                      setCurrentView('expenses');
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#FCF9F3] flex items-center gap-2.5 text-xs font-semibold text-[#221F18] transition-colors cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#FDF2F4] text-[#9F1239] flex items-center justify-center shrink-0">
                      <Wallet className="w-3.5 h-3.5" />
                    </span>
                    <span>Log Expense</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsQuickCreateOpen(false);
                      setIsLogCallOpen(true);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[#FCF9F3] flex items-center gap-2.5 text-xs font-semibold text-[#221F18] transition-colors cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#E8F3EC] text-[#143D2B] flex items-center justify-center shrink-0">
                      <PhoneCall className="w-3.5 h-3.5" />
                    </span>
                    <span>Save Call Log</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Global Spotlight Search Modal */}
        <GlobalSearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
        />

        {/* Quick Save Call Log Modal */}
        <LogCallModal
          isOpen={isLogCallOpen}
          onClose={() => setIsLogCallOpen(false)}
        />

        {/* Hidden Workspace Backup File Input */}
        <input
          ref={backupFileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleBackupFileSelected}
          className="hidden"
          aria-hidden="true"
        />
      </header>

      {/* Responsive Mobile & Tablet Navigation Drawer (< lg) */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 flex justify-start lg:hidden">
          {/* Backdrop Overlay */}
          <div
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 bg-[#221F18]/30 backdrop-blur-[2px] transition-opacity"
          />

          {/* Fixed Left Drawer */}
          <aside
            id="left-navigation-sidebar"
            aria-label="Workspace Navigation Sidebar"
            className="relative z-10 w-[84vw] max-w-[300px] h-full bg-white border-r border-[#E7DEC9] shadow-[16px_0_48px_rgba(34,31,24,0.12)] flex flex-col animate-fade-in"
          >
            {/* Sidebar Header */}
            <div className="px-4 py-3 border-b border-[#EFE8DA] flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleNavClick('dashboard')}
                className="flex items-center min-w-0 cursor-pointer"
              >
                <img
                  src={BRAND_LOGO_PATH}
                  alt={BRAND_LOGO_ALT}
                  className="h-7 w-auto object-contain"
                />
              </button>

              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                aria-label="Close Menu"
                className="w-9 h-9 rounded-lg hover:bg-[#FCF9F3] text-[#4B4437] hover:text-[#221F18] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Menu */}
            <nav aria-label="Core Workspaces" className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map(item => {
                const isActive =
                  currentView === item.id ||
                  (item.id === 'enquiries' && currentView === 'enquiry-detail') ||
                  (item.id === 'dashboard' && currentView === 'project-detail');
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id as typeof currentView)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2.5 ${
                      isActive
                        ? 'bg-black text-white'
                        : 'text-[#3E372B] hover:bg-[#FCF9F3] hover:text-black'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#A7E3BF]' : 'text-[#6B6252]'
                        }`}
                      />
                      <span className="truncate">{item.fullLabel}</span>
                    </span>

                    {item.count !== null && (
                      <span
                        className={`text-[11px] font-mono tabular-nums shrink-0 ${
                          isActive
                            ? 'text-white/80'
                            : item.isAlert
                            ? 'text-[#B91C1C] font-bold'
                            : 'text-[#8B7F6A]'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}

              {activeProject && (
                <div className="pt-3 mt-3 border-t border-[#EFE8DA]">
                  <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8B7F6A]">
                    Active Project
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNavClick('project-detail')}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      currentView === 'project-detail'
                        ? 'bg-[#E8F3EC] text-[#143D2B]'
                        : 'text-[#3E372B] hover:bg-[#FCF9F3]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <FolderKanban className="w-4 h-4 text-[#17593A] shrink-0" />
                      <span className="truncate">{activeProject.title}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#6B6252] shrink-0" />
                  </button>
                </div>
              )}

              {/* Mobile Platform & Install Controls inside Drawer */}
              <div className="pt-3 mt-3 border-t border-[#EFE8DA] space-y-2">
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#8B7F6A]">
                  Mobile App Mode
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#FCF9F3] border border-[#E7DEC9]">
                  <button
                    type="button"
                    onClick={() => setMobilePlatform('ios')}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      mobilePlatform === 'ios'
                        ? 'bg-white text-[#221F18] shadow-2xs border border-[#E7DEC9]'
                        : 'text-[#6B6252]'
                    }`}
                  >
                    iPhone
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobilePlatform('android')}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      mobilePlatform === 'android'
                        ? 'bg-black text-white shadow-2xs'
                        : 'text-[#6B6252]'
                    }`}
                  >
                    Android
                  </button>
                </div>

                {(mobilePlatform === 'android'
                  ? onOpenAndroidInstallGuide || onOpenIOSInstallGuide
                  : onOpenIOSInstallGuide) && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsSidebarOpen(false);
                      if (mobilePlatform === 'android') {
                        (onOpenAndroidInstallGuide || onOpenIOSInstallGuide)?.();
                      } else {
                        onOpenIOSInstallGuide?.();
                      }
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold text-[#3E372B] bg-[#FCF9F3] hover:bg-[#F5EFE2] border border-[#E7DEC9] transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#17593A]" />
                    <span>Install {mobilePlatform === 'android' ? 'Android' : 'iOS'} App</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsSidebarOpen(false);
                    toggleCalculator();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold text-white bg-black hover:bg-[#1E1E1E] transition-colors cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5 text-[#A7E3BF]" />
                  <span>Pricing &amp; GST Calculator</span>
                </button>

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={handleExportWorkspaceBackup}
                    className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg text-[11px] font-semibold text-[#221F18] bg-[#FCF9F3] hover:bg-[#F5EFE2] border border-[#E7DEC9] transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#143D2B]" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => backupFileInputRef.current?.click()}
                    className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg text-[11px] font-semibold text-[#221F18] bg-[#FCF9F3] hover:bg-[#F5EFE2] border border-[#E7DEC9] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#1B4D7E]" />
                    <span>Restore JSON</span>
                  </button>
                </div>
              </div>
            </nav>

            {/* Footer CTA */}
            <div className="p-3 border-t border-[#EFE8DA] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsSidebarOpen(false);
                  onOpenNewProject();
                }}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-semibold text-white bg-black hover:bg-[#1E1E1E] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Project / Enquiry</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
