import React from 'react';
import { useProjects } from '../../context/ProjectContext';
import { BRAND_LOGO_PATH, BRAND_LOGO_ALT } from '../../utils/brandLogo';
import {
  FileText,
  Layers,
  CalendarDays,
  BarChart3,
  Users,
  Wallet,
  PhoneCall,
  Plus,
  Search,
  ArrowUpRight,
  FolderOpen,
  MapPin,
} from 'lucide-react';

interface FooterProps {
  onOpenNewProject: () => void;
  onOpenNewEnquiry: () => void;
  onOpenSearch: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenNewProject,
  onOpenNewEnquiry,
  onOpenSearch,
}) => {
  const {
    currentView,
    setCurrentView,
    projects,
    activeProject,
    selectProject,
    callLogs,
    resourceConflicts,
  } = useProjects();

  const activeProjects = projects.filter(
    p => p.isConvertedToProject && p.recordType !== 'enquiry'
  );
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
  const pendingCallbacksCount = callLogs.filter(
    c =>
      !c.followUpCompleted &&
      (Boolean(c.nextFollowUpDate) ||
        c.outcome === 'Callback Requested' ||
        c.outcome === 'Follow-up Needed' ||
        c.direction === 'Missed')
  ).length;

  const navigateTo = (view: typeof currentView) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pageLinks: Array<{
    id: typeof currentView;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | null;
    pastelClass: string;
    activeClass: string;
    iconClass: string;
    badgeClass: string;
  }> = [
    {
      id: 'dashboard',
      label: 'Projects',
      description: 'Active sites & directory',
      icon: Layers,
      badge: activeProjects.length > 0 ? activeProjects.length : null,
      pastelClass: 'bg-[#E6F6EC] hover:bg-[#D7F0E0] text-[#14472D] border-[#BCE3CB]',
      activeClass: 'bg-[#165B38] text-white border-[#165B38] shadow-xs',
      iconClass: 'text-[#1B6B42]',
      badgeClass: 'bg-white/90 text-[#14472D] border-[#BCE3CB]',
    },
    {
      id: 'enquiries',
      label: 'Enquiries',
      description: 'Leads & site surveys',
      icon: FileText,
      badge: enquiriesCount > 0 ? enquiriesCount : null,
      pastelClass: 'bg-[#FEF5DE] hover:bg-[#FCECC5] text-[#6B4A0D] border-[#F4DDA3]',
      activeClass: 'bg-[#8A5D0F] text-white border-[#8A5D0F] shadow-xs',
      iconClass: 'text-[#9A6B13]',
      badgeClass: 'bg-white/90 text-[#6B4A0D] border-[#F4DDA3]',
    },
    {
      id: 'daily-ledger',
      label: 'Daily Ledger',
      description: 'Muster rolls & daily ops',
      icon: CalendarDays,
      pastelClass: 'bg-[#E8F2FD] hover:bg-[#D8EAFC] text-[#174372] border-[#C2DCFA]',
      activeClass: 'bg-[#1A4D82] text-white border-[#1A4D82] shadow-xs',
      iconClass: 'text-[#2361A4]',
      badgeClass: 'bg-white/90 text-[#174372] border-[#C2DCFA]',
    },
    {
      id: 'pnl-matrix',
      label: 'P&L Matrix',
      description: 'Margins & analytics',
      icon: BarChart3,
      pastelClass: 'bg-[#F2ECFE] hover:bg-[#E7DCFD] text-[#4C2A85] border-[#D6C4FA]',
      activeClass: 'bg-[#563096] text-white border-[#563096] shadow-xs',
      iconClass: 'text-[#6A3FB3]',
      badgeClass: 'bg-white/90 text-[#4C2A85] border-[#D6C4FA]',
    },
    {
      id: 'resource-allocation',
      label: 'Allocation',
      description: 'Crew & machinery',
      icon: Users,
      badge: resourceConflicts.length > 0 ? resourceConflicts.length : null,
      pastelClass: 'bg-[#FDEEE7] hover:bg-[#FBE0D4] text-[#7D3618] border-[#F7CBB8]',
      activeClass: 'bg-[#8F3E1C] text-white border-[#8F3E1C] shadow-xs',
      iconClass: 'text-[#AC4D24]',
      badgeClass: 'bg-white/90 text-[#7D3618] border-[#F7CBB8]',
    },
    {
      id: 'expenses',
      label: 'Expenses',
      description: 'Site & petty cash flow',
      icon: Wallet,
      pastelClass: 'bg-[#FCECF1] hover:bg-[#F9DCE6] text-[#7D1E42] border-[#F3C2D3]',
      activeClass: 'bg-[#8C224A] text-white border-[#8C224A] shadow-xs',
      iconClass: 'text-[#AA2B5B]',
      badgeClass: 'bg-white/90 text-[#7D1E42] border-[#F3C2D3]',
    },
    {
      id: 'call-logs',
      label: 'Call Logs',
      description: 'Client calls & reminders',
      icon: PhoneCall,
      badge: pendingCallbacksCount > 0 ? pendingCallbacksCount : null,
      pastelClass: 'bg-[#E5F7F6] hover:bg-[#D3F1EF] text-[#114F4E] border-[#B6E4E1]',
      activeClass: 'bg-[#145D5B] text-white border-[#145D5B] shadow-xs',
      iconClass: 'text-[#186F6D]',
      badgeClass: 'bg-white/90 text-[#114F4E] border-[#B6E4E1]',
    },
  ];

  const sitePastelPalettes = [
    {
      card: 'bg-[#EBF4FD] hover:bg-[#DFEEFC] text-[#174372] border-[#C5DFFA]',
      pin: 'text-[#2361A4]',
    },
    {
      card: 'bg-[#F2ECFE] hover:bg-[#E7DDFD] text-[#4C2A85] border-[#D7C5FA]',
      pin: 'text-[#6A3FB3]',
    },
    {
      card: 'bg-[#E6F6EC] hover:bg-[#D8F0E1] text-[#14472D] border-[#BCE3CB]',
      pin: 'text-[#1B6B42]',
    },
  ];

  const isNavActive = (id: typeof currentView) =>
    currentView === id ||
    (id === 'enquiries' && currentView === 'enquiry-detail') ||
    (id === 'dashboard' && currentView === 'project-detail');

  return (
    <footer className="hidden lg:block no-print mt-auto relative overflow-hidden bg-gradient-to-br from-[#F3FAF5] via-[#FFF9EE] to-[#F3F6FE] border-t border-[#E6DFCE]">
      {/* Subtle Top Pastel Spectrum Ribbon */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-[linear-gradient(90deg,#9EE0B8_0%,#FAD78B_35%,#A9D1FA_68%,#F3B1C8_100%)]"
      />

      <div className="w-full max-w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Brand & Workspace Context */}
          <div className="md:col-span-4 rounded-2xl bg-white/80 backdrop-blur-xs border border-[#DCEAD9] p-4 sm:p-5 space-y-3 shadow-[0_6px_22px_rgba(20,61,43,0.04)]">
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="inline-flex items-center gap-2.5 cursor-pointer group"
            >
              <img
                src={BRAND_LOGO_PATH}
                alt={BRAND_LOGO_ALT}
                className="h-7 w-auto object-contain rounded transition-opacity group-hover:opacity-85"
              />
            </button>
            <p className="text-xs text-[#4F5B55] leading-relaxed max-w-sm">
              End-to-end landscaping site execution, BOQ quotations, crew scheduling, expense ledgers, and client call tracking.
            </p>

            <div className="flex items-center gap-2 flex-wrap pt-1">
              <button
                type="button"
                onClick={onOpenSearch}
                className="px-3 py-1.5 rounded-full bg-[#E8F2FD] hover:bg-[#D8EAFC] border border-[#C2DCFA] text-xs font-bold text-[#174372] inline-flex items-center gap-1.5 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(23,67,114,0.08)] active:translate-y-0 active:scale-[0.98] cursor-pointer group"
              >
                <Search className="w-3.5 h-3.5 text-[#2361A4] transition-transform duration-200 group-hover:scale-110" />
                <span>Quick Search</span>
                <span className="text-[10px] font-mono text-[#1A4D82] bg-white/90 px-1.5 py-0.2 rounded border border-[#C2DCFA]">
                  ⌘K
                </span>
              </button>
            </div>
          </div>

          {/* Page Navigation Links */}
          <div className="md:col-span-5 space-y-2.5">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#5A5448] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#9EE0B8]" aria-hidden="true" />
              <span>Navigate Pages</span>
            </h4>
            <nav aria-label="Footer Page Navigation" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {pageLinks.map(link => {
                const Icon = link.icon;
                const active = isNavActive(link.id);
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => navigateTo(link.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`text-left px-3 py-2 rounded-2xl border transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_6px_14px_rgba(30,37,34,0.08)] active:translate-y-0 active:scale-[0.98] cursor-pointer flex items-center justify-between gap-2 group ${
                      active ? link.activeClass : link.pastelClass
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-rotate-6 ${
                          active ? 'text-white' : link.iconClass
                        }`}
                      />
                      <span className="text-xs font-bold truncate transition-transform duration-200 ease-out group-hover:translate-x-0.5">
                        {link.label}
                      </span>
                    </div>
                    {link.badge ? (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border tabular-nums shrink-0 leading-none transition-transform duration-200 ease-out group-hover:scale-105 ${
                          active
                            ? 'bg-white/20 text-white border-white/25'
                            : link.badgeClass
                        }`}
                      >
                        {link.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quick Create & Recent Work Sites */}
          <div className="md:col-span-3 space-y-2.5">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#5A5448] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#F3B1C8]" aria-hidden="true" />
              <span>Quick Actions &amp; Sites</span>
            </h4>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={onOpenNewProject}
                className="px-3.5 py-1.5 rounded-full bg-[#D8F3E2] hover:bg-[#C3ECD3] text-[#12472C] border border-[#A9DEC0] text-xs font-bold inline-flex items-center gap-1.5 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(18,71,44,0.09)] active:translate-y-0 active:scale-[0.98] cursor-pointer shadow-2xs group"
              >
                <Plus className="w-3.5 h-3.5 text-[#16653D] transition-transform duration-200 group-hover:rotate-90" />
                <span>New Project</span>
              </button>
              <button
                type="button"
                onClick={onOpenNewEnquiry}
                className="px-3.5 py-1.5 rounded-full bg-[#FDF0D5] hover:bg-[#FAE3B6] text-[#6A450A] border border-[#F2D296] text-xs font-bold inline-flex items-center gap-1.5 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(106,69,10,0.09)] active:translate-y-0 active:scale-[0.98] cursor-pointer group"
              >
                <Plus className="w-3.5 h-3.5 text-[#9A6510] transition-transform duration-200 group-hover:rotate-90" />
                <span>New Enquiry</span>
              </button>
            </div>

            {activeProjects.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {activeProjects.slice(0, 3).map((proj, idx) => {
                  const isSelected = currentView === 'project-detail' && activeProject?.id === proj.id;
                  const palette = sitePastelPalettes[idx % sitePastelPalettes.length];
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => {
                        selectProject(proj.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-full text-left px-3 py-1.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(30,37,34,0.06)] active:translate-y-0 active:scale-[0.99] cursor-pointer group ${
                        isSelected
                          ? 'bg-[#143D2B] text-white border-[#143D2B]'
                          : palette.card
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0 truncate">
                        <MapPin className={`w-3 h-3 shrink-0 transition-transform duration-200 group-hover:scale-110 ${isSelected ? 'text-white/80' : palette.pin}`} />
                        <span className="font-mono text-[10px] font-bold opacity-85 shrink-0">
                          {proj.convertedProjectId || proj.code}
                        </span>
                        <span className="font-semibold truncate">{proj.title}</span>
                      </span>
                      <ArrowUpRight className="w-3 h-3 shrink-0 opacity-75 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Copyright & Active Context Strip */}
        <div className="pt-4 border-t border-[#E6DFCE] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-[#5A5448]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="w-2 h-2 rounded-full bg-[#9EE0B8]" />
              <span className="w-2 h-2 rounded-full bg-[#FAD78B]" />
              <span className="w-2 h-2 rounded-full bg-[#A9D1FA]" />
              <span className="w-2 h-2 rounded-full bg-[#F3B1C8]" />
            </span>
            <span className="font-bold text-[#1E2522]">Grow Naturals</span>
            <span>·</span>
            <span>TerraFlow Landscaping Management Suite</span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {activeProject && (
              <button
                type="button"
                onClick={() => {
                  selectProject(activeProject.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EBF4FD] hover:bg-[#DFEEFC] border border-[#C5DFFA] font-semibold text-[#174372] transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3 h-3 text-[#2361A4]" />
                <span>
                  Active Workspace: {activeProject.convertedProjectId || activeProject.code}
                </span>
              </button>
            )}
            <span className="font-medium">© {new Date().getFullYear()} Grow Naturals</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
