import React, { useState, useMemo, useEffect } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { LandscapingProject } from '../../types/landscaping';
import { formatCurrency, calculateProjectFinancials } from '../../utils/calculations';
import { EnquiryDetailModal } from '../enquiries/EnquiryDetailModal';
import { ConvertEnquiryModal } from '../enquiries/ConvertEnquiryModal';
import { ProjectSummaryPdfModal } from '../modals/ProjectSummaryPdfModal';
import { HeaderStyleDropdown } from '../common/HeaderStyleDropdown';
import { DateRangePicker, DateRange } from '../common/DateRangePicker';
import { PdfActionButton, EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import { BlockToggleButton, CollapsibleBody } from '../common/CollapsibleBlock';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import {
  Plus,
  Search,
  User,
  MapPin,
  Clock,
  Compass,
  FileText,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Phone,
  Coins,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowUpRight,
  Filter,
  Check,
  Tag,
  Building,
  SlidersHorizontal,
  X,
  ArrowUpDown,
  LayoutGrid,
  Table as TableIcon,
  TrendingUp,
  Landmark,
  Wallet,
  ArrowDownRight,
  Pencil,
  Trash2,
  ExternalLink,
} from 'lucide-react';

interface EnquiriesPipelineViewProps {
  onOpenNewEnquiry: () => void;
}

type EnquiryFilterTab = 'all' | 'site_visit' | 'quotation' | 'confirmed' | 'chargeable' | 'waived';

export const EnquiriesPipelineView: React.FC<EnquiriesPipelineViewProps> = ({ onOpenNewEnquiry }) => {
  const {
    projects,
    updateEnquiry,
    deleteProject,
    convertEnquiryToProject,
    selectProject,
    currency,
    setCurrentView,
    viewEnquiry,
  } = useProjects();

  const [activeFilterTab, setActiveFilterTab] = useState<EnquiryFilterTab>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [enquiriesPage, setEnquiriesPage] = useState(1);
  const [selectedEnquiryForModal, setSelectedEnquiryForModal] = useState<LandscapingProject | null>(null);
  const [enquiryModalInitialEdit, setEnquiryModalInitialEdit] = useState(false);
  const [convertingEnquiry, setConvertingEnquiry] = useState<LandscapingProject | null>(null);
  const [summaryPdfEnquiry, setSummaryPdfEnquiry] = useState<LandscapingProject | null>(null);
  const [deleteConfirmEnquiry, setDeleteConfirmEnquiry] = useState<LandscapingProject | null>(null);

  // Section Toggle States
  const [openBlocks, setOpenBlocks] = useState({
    statusOverview: true,
    directory: true,
    enquiriesList: true,
  });
  const toggleBlock = (key: keyof typeof openBlocks) =>
    setOpenBlocks(prev => ({ ...prev, [key]: !prev[key] }));

  // Filters
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'this_week' | 'this_month' | 'last_30_days' | 'custom'>('all');
  const [customDateRange, setCustomDateRange] = useState<DateRange>({
    startDate: '',
    endDate: '',
  });
  const [sortBy, setSortBy] = useState<'recent' | 'budget_desc' | 'name_asc'>('recent');

  // Enquiries dataset: excludes created Project records, keeps full Enquiry history including Converted to Project
  const allEnquiries = useMemo(() => {
    return projects.filter(
      p =>
        p.recordType !== 'project' &&
        (!p.isConvertedToProject ||
          p.recordType === 'enquiry' ||
          p.enquiryStageBadge === 'Converted' ||
          p.step1Enquiry?.enquiryStatus === 'Converted to Project' ||
          p.step1Enquiry?.enquiryStatus === 'Client Confirmed' ||
          p.enquiryStageBadge === 'Confirmed')
    );
  }, [projects]);

  // Compute dynamic metrics from live enquiries
  const counts = useMemo(() => {
    let siteVisitsPending = 0;
    let quotationsPending = 0;
    let confirmedProjects = 0;
    let followUpsDue = 0;
    let chargeableVisits = 0;
    let waivedVisits = 0;
    let totalBudget = 0;

    allEnquiries.forEach(enq => {
      const badge = enq.enquiryStageBadge;
      const status = enq.step1Enquiry?.enquiryStatus;
      const visitFee =
        enq.siteVisits?.reduce((s, v) => s + (v.totalCharge || 0), 0) ||
        (!enq.step2SiteVisit?.isFreeVisit ? enq.step2SiteVisit?.distanceChargeTotal || 0 : 0);

      totalBudget += Number(enq.step1Enquiry?.estimatedBudget) || 0;

      if (
        badge === 'Confirmed' ||
        badge === 'Converted' ||
        status === 'Client Confirmed' ||
        status === 'Converted to Project' ||
        enq.isConvertedToProject
      ) {
        confirmedProjects++;
      } else if (
        badge === 'Quotation' ||
        status === 'Quotation Drafted' ||
        status === 'Materials Revised' ||
        enq.currentStage === 'quotation'
      ) {
        quotationsPending++;
      } else if (
        badge === 'Site Visit' ||
        status === 'Site Visit Scheduled' ||
        enq.currentStage === 'site_visit'
      ) {
        siteVisitsPending++;
      }

      if (
        status === 'No Response' ||
        (enq.step1Enquiry?.followUpCount || 0) > 0 ||
        (!enq.isConvertedToProject && enq.followUpLogs && enq.followUpLogs.length > 0)
      ) {
        followUpsDue++;
      }

      if (visitFee > 0) {
        chargeableVisits++;
      } else {
        waivedVisits++;
      }
    });

    const total = allEnquiries.length;
    const conversionRate = total > 0 ? Math.round((confirmedProjects / total) * 100) : 0;

    return {
      total,
      siteVisitsPending,
      quotationsPending,
      confirmedProjects,
      followUpsDue,
      conversionRate,
      chargeableVisits,
      waivedVisits,
      totalBudget,
    };
  }, [allEnquiries]);

  // Helper: real readiness score based on enquiry progress
  const getEnquiryReadinessPct = (enq: LandscapingProject) => {
    if (isEnquiryConverted(enq)) return 100;
    let score = 20;
    if (enq.step1Enquiry?.siteAddress && enq.step1Enquiry?.phone) score += 10;
    if (enq.step2SiteVisit?.visitDate || (enq.siteVisits && enq.siteVisits.length > 0)) score += 25;
    if ((enq.step2SiteVisit?.photos?.length || 0) > 0) score += 15;
    if ((enq.step3Quotation?.items?.length || 0) > 0 || (enq.quotationRevisions?.length || 0) > 0) score += 20;
    if (enq.step1Enquiry?.enquiryStatus === 'Client Confirmed' || enq.enquiryStageBadge === 'Confirmed') score += 10;
    return Math.min(100, score);
  };

  // Distinct clients list
  const distinctClients = useMemo(() => {
    const set = new Set<string>();
    allEnquiries.forEach(e => {
      if (e.step1Enquiry?.clientName) {
        set.add(e.step1Enquiry.clientName.trim());
      }
    });
    return Array.from(set).sort();
  }, [allEnquiries]);

  // Filtered dataset
  const filteredList = useMemo(() => {
    const list = allEnquiries.filter(enq => {
      // 1. Search filter
      const query = searchTerm.toLowerCase().trim();
      if (query) {
        const titleMatch = enq.title?.toLowerCase().includes(query);
        const codeMatch = (enq.enquiryId || enq.code || '').toLowerCase().includes(query);
        const clientMatch = enq.step1Enquiry?.clientName?.toLowerCase().includes(query);
        const cityMatch = (enq.step1Enquiry?.city || '').toLowerCase().includes(query);
        const phoneMatch = (enq.step1Enquiry?.phone || '').includes(query);
        if (!titleMatch && !codeMatch && !clientMatch && !cityMatch && !phoneMatch) {
          return false;
        }
      }

      // 2. Tab filter
      if (activeFilterTab === 'site_visit') {
        if (
          enq.enquiryStageBadge !== 'Site Visit' &&
          enq.step1Enquiry?.enquiryStatus !== 'Site Visit Scheduled' &&
          enq.currentStage !== 'site_visit'
        ) {
          return false;
        }
      } else if (activeFilterTab === 'quotation') {
        if (
          enq.enquiryStageBadge !== 'Quotation' &&
          enq.step1Enquiry?.enquiryStatus !== 'Quotation Drafted' &&
          enq.step1Enquiry?.enquiryStatus !== 'Materials Revised' &&
          enq.currentStage !== 'quotation'
        ) {
          return false;
        }
      } else if (activeFilterTab === 'confirmed') {
        if (
          enq.enquiryStageBadge !== 'Confirmed' &&
          enq.step1Enquiry?.enquiryStatus !== 'Client Confirmed' &&
          !enq.isConvertedToProject
        ) {
          return false;
        }
      } else if (activeFilterTab === 'chargeable' || activeFilterTab === 'waived') {
        const visitFee =
          enq.siteVisits?.reduce((s, v) => s + (v.totalCharge || 0), 0) ||
          (!enq.step2SiteVisit?.isFreeVisit ? enq.step2SiteVisit?.distanceChargeTotal || 0 : 0);
        if (activeFilterTab === 'chargeable' && visitFee <= 0) return false;
        if (activeFilterTab === 'waived' && visitFee > 0) return false;
      }

      // 3. Client Filter
      if (clientFilter !== 'all' && enq.step1Enquiry?.clientName !== clientFilter) {
        return false;
      }

      // 4. Date Preset Filter
      if (datePreset !== 'all') {
        const dStr = enq.step1Enquiry?.enquiryDate || enq.createdAt || '';
        if (dStr) {
          const enqDate = new Date(dStr);
          const now = new Date();
          if (datePreset === 'today') {
            if (dStr !== now.toISOString().split('T')[0]) return false;
          } else if (datePreset === 'this_week') {
            const diffDays = Math.abs((now.getTime() - enqDate.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays > 7) return false;
          } else if (datePreset === 'this_month') {
            if (enqDate.getMonth() !== now.getMonth() || enqDate.getFullYear() !== now.getFullYear()) return false;
          }
        }
      }

      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'budget_desc') {
        return (b.step1Enquiry?.estimatedBudget || 0) - (a.step1Enquiry?.estimatedBudget || 0);
      }
      if (sortBy === 'name_asc') {
        return (a.title || '').localeCompare(b.title || '');
      }
      return (b.step1Enquiry?.enquiryDate || '').localeCompare(a.step1Enquiry?.enquiryDate || '');
    });
  }, [allEnquiries, searchTerm, activeFilterTab, clientFilter, datePreset, sortBy]);

  const ENQUIRIES_PER_PAGE = 8;

  useEffect(() => {
    setEnquiriesPage(1);
  }, [searchTerm, activeFilterTab, clientFilter, datePreset, sortBy, viewMode]);

  const totalEnquiryPages = Math.max(1, Math.ceil(filteredList.length / ENQUIRIES_PER_PAGE));
  const safeEnquiryPage = Math.min(enquiriesPage, totalEnquiryPages);
  const enquiryPageStartIndex = (safeEnquiryPage - 1) * ENQUIRIES_PER_PAGE;

  const paginatedEnquiries = useMemo(
    () => filteredList.slice(enquiryPageStartIndex, enquiryPageStartIndex + ENQUIRIES_PER_PAGE),
    [filteredList, enquiryPageStartIndex]
  );

  const hasActiveFilters = Boolean(searchTerm.trim() || clientFilter !== 'all' || activeFilterTab !== 'all' || datePreset !== 'all');

  const clearAllFilters = () => {
    setSearchTerm('');
    setActiveFilterTab('all');
    setClientFilter('all');
    setDatePreset('all');
    setCustomDateRange({ startDate: '', endDate: '' });
  };

  // Stage badge color helper
  const getEnquiryBadgeStyle = (enq: LandscapingProject) => {
    const badge = enq.enquiryStageBadge;
    const status = enq.step1Enquiry?.enquiryStatus;
    if (
      badge === 'Converted' ||
      status === 'Converted to Project' ||
      (enq.isConvertedToProject && (enq.convertedToProjectRecordId || enq.convertedProjectId))
    ) {
      return { label: 'Converted to Project', bg: 'bg-[#DDF5EA] text-[#185437] border-[#BBE8D3]' };
    }
    if (badge === 'Confirmed' || status === 'Client Confirmed' || enq.isConvertedToProject) {
      return { label: 'Client Confirmed', bg: 'bg-[#DDF5EA] text-[#185437] border-[#BBE8D3]' };
    }
    if (badge === 'Quotation' || status === 'Quotation Drafted' || status === 'Materials Revised') {
      return { label: 'Quotation Ready', bg: 'bg-[#EFEBFB] text-[#42307D] border-[#DFD8F7]' };
    }
    if (badge === 'Site Visit' || status === 'Site Visit Scheduled') {
      return { label: 'Site Visit Scheduled', bg: 'bg-[#E9F2FC] text-[#184B8C] border-[#D6E6F9]' };
    }
    return { label: 'New Enquiry', bg: 'bg-[#FCF3E1] text-[#6B4E1B] border-[#F3E5C8]' };
  };

  const isEnquiryConverted = (enq: LandscapingProject) =>
    Boolean(
      enq.isConvertedToProject &&
        (enq.convertedToProjectRecordId ||
          enq.enquiryStageBadge === 'Converted' ||
          enq.step1Enquiry?.enquiryStatus === 'Converted to Project')
    );

  const openLinkedProject = (enq: LandscapingProject) => {
    const linked = projects.find(
      p =>
        p.id !== enq.id &&
        (p.id === enq.convertedToProjectRecordId || p.convertedFromEnquiryRecordId === enq.id)
    );
    selectProject(linked?.id || enq.convertedToProjectRecordId || enq.id);
  };

  const liveModalEnquiry = useMemo(() => {
    if (!selectedEnquiryForModal) return null;
    return allEnquiries.find(e => e.id === selectedEnquiryForModal.id) || selectedEnquiryForModal;
  }, [allEnquiries, selectedEnquiryForModal]);

  const openEditEnquiryModal = (enq: LandscapingProject) => {
    setEnquiryModalInitialEdit(true);
    setSelectedEnquiryForModal(enq);
  };

  const handleQuickStageUpdate = (enq: LandscapingProject, nextStage: string) => {
    const nextStatus =
      nextStage === 'Confirmed'
        ? 'Client Confirmed'
        : nextStage === 'Quotation'
        ? 'Quotation Sent'
        : nextStage === 'Site Visit'
        ? 'Site Visit Scheduled'
        : nextStage === 'On Hold'
        ? 'On Hold'
        : 'New Lead';
    updateEnquiry({
      ...enq,
      enquiryStageBadge: nextStage as LandscapingProject['enquiryStageBadge'],
      step1Enquiry: {
        ...enq.step1Enquiry,
        enquiryStatus: nextStatus as LandscapingProject['step1Enquiry']['enquiryStatus'],
      },
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'status_changed',
          title: `Stage Changed to ${nextStage}`,
          description: `Updated stage from ${enq.enquiryStageBadge || 'Site Visit'} to ${nextStage}.`,
          performedBy: 'Account Lead',
        },
        ...(enq.activityLogs || []),
      ],
    });
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto space-y-5 animate-fadeIn font-sans pb-16">
      {/* ========================================================================= */}
      {/* TOP PAGE HEADING                                                          */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-[24px] border border-[#EAE5DC] px-5 py-4 sm:px-6 sm:py-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#E2F2E8] border border-[#CBE4D4] text-[#185437] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1E2522] truncate">
              Customer Enquiries
            </h1>
            <p className="text-xs text-[#6B726E] font-medium mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              <span>{counts.total} Enquiries</span>
              <span aria-hidden="true">·</span>
              <span>{counts.siteVisitsPending} Site Visits Pending</span>
              <span aria-hidden="true">·</span>
              <span>{counts.quotationsPending} Quotations Drafted</span>
              <span aria-hidden="true">·</span>
              <span>{formatCurrency(counts.totalBudget, currency)} Est. Pipeline</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={onOpenNewEnquiry}
            className="px-4 py-2 bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold rounded-full flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#A7E3BF]" />
            <span>New Enquiry</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ROW 1: 6 SIGNATURE SOFT PASTEL KPI CARDS                                  */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-4 sm:p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {/* Card 1: Butter Cream - Total Enquiries -> Enquiry Detail */}
          <div
            onClick={() => {
              if (allEnquiries[0]) {
                viewEnquiry(allEnquiries[0].id, 'customer');
              } else {
                onOpenNewEnquiry();
              }
            }}
            className="group bg-[#FCF3E1] border border-[#F3E5C8] rounded-[20px] p-4 text-[#2A1E11] flex flex-col justify-between transition-all hover:bg-[#FAF0DA] hover:shadow-xs cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-[#6B4E1B]" strokeWidth={2} />
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#7A6647] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#5E4A2C] block truncate">
                Total Enquiries
              </span>
              <div className="text-xl sm:text-[22px] font-extrabold text-[#1E1A14] tabular-nums tracking-tight leading-tight truncate">
                {counts.total}
              </div>
              <div className="text-[11px] font-medium text-[#7A6647] truncate pt-0.5">
                Client intake requests
              </div>
            </div>
          </div>

          {/* Card 2: Sky Blue - Site Visits Pending -> Site Visit Page */}
          <div
            onClick={() => {
              const siteVisitTarget =
                allEnquiries.find(
                  e =>
                    e.enquiryStageBadge === 'Site Visit' ||
                    e.step1Enquiry?.enquiryStatus === 'Site Visit Scheduled' ||
                    e.currentStage === 'site_visit'
                ) || allEnquiries[0];
              if (siteVisitTarget) {
                viewEnquiry(siteVisitTarget.id, 'site_visits');
              } else {
                onOpenNewEnquiry();
              }
            }}
            className="group bg-[#E9F2FC] border border-[#D6E6F9] rounded-[20px] p-4 text-[#0F2942] flex flex-col justify-between transition-all hover:bg-[#E1EEFB] hover:shadow-xs cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4 text-[#1B4D7E]" strokeWidth={2} />
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#46688A] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#2E5072] block truncate">
                Site Visits Pending
              </span>
              <div className="text-xl sm:text-[22px] font-extrabold text-[#102438] tabular-nums tracking-tight leading-tight truncate">
                {counts.siteVisitsPending}
              </div>
              <div className="text-[11px] font-medium text-[#46688A] truncate pt-0.5">
                Measurements & survey
              </div>
            </div>
          </div>

          {/* Card 3: Soft Lavender - Quotations Drafted -> Quotations Page */}
          <div
            onClick={() => {
              const quotationTarget =
                allEnquiries.find(
                  e =>
                    e.enquiryStageBadge === 'Quotation' ||
                    e.step1Enquiry?.enquiryStatus === 'Quotation Drafted' ||
                    e.step1Enquiry?.enquiryStatus === 'Materials Revised' ||
                    e.currentStage === 'quotation'
                ) || allEnquiries[0];
              if (quotationTarget) {
                viewEnquiry(quotationTarget.id, 'quotations');
              } else {
                onOpenNewEnquiry();
              }
            }}
            className="group bg-[#EFEBFB] border border-[#DFD8F7] rounded-[20px] p-4 text-[#28184C] flex flex-col justify-between transition-all hover:bg-[#EAE4FA] hover:shadow-xs cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                <Coins className="w-4 h-4 text-[#42307D]" strokeWidth={2} />
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#6B5A96] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#4E3E78] block truncate">
                Quotations Drafted
              </span>
              <div className="text-xl sm:text-[22px] font-extrabold text-[#1E143B] tabular-nums tracking-tight leading-tight truncate">
                {counts.quotationsPending}
              </div>
              <div className="text-[11px] font-medium text-[#6B5A96] truncate pt-0.5">
                Awaiting approval
              </div>
            </div>
          </div>

          {/* Card 4: Melon Peach - Follow-ups Due -> Call Logs Page */}
          <div
            onClick={() => setCurrentView('call-logs')}
            className="group bg-[#FCECE2] border border-[#F5D8C6] rounded-[20px] p-4 text-[#3D1D12] flex flex-col justify-between transition-all hover:bg-[#FAE5D8] hover:shadow-xs cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-[#7A3B1E]" strokeWidth={2} />
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#8A563E] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#6E3E28] block truncate">
                Follow-ups Due
              </span>
              <div className="text-xl sm:text-[22px] font-extrabold text-[#2B150C] tabular-nums tracking-tight leading-tight truncate">
                {counts.followUpsDue}
              </div>
              <div className="text-[11px] font-medium text-[#8A563E] truncate pt-0.5">
                Pending callbacks & reviews
              </div>
            </div>
          </div>

          {/* Card 5: Soft Mint - Client Confirmed -> Active Projects Page */}
          <div
            onClick={() => setCurrentView('dashboard')}
            className="group bg-[#E2F2E8] border border-[#CBE4D4] rounded-[20px] p-4 text-[#164A31] flex flex-col justify-between transition-all hover:bg-[#D9EDE0] hover:shadow-xs cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4 text-[#185437]" strokeWidth={2} />
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#3B6E54] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#2A5C43] block truncate">
                Client Confirmed
              </span>
              <div className="text-xl sm:text-[22px] font-extrabold text-[#123825] tabular-nums tracking-tight leading-tight truncate">
                {counts.confirmedProjects}
              </div>
              <div className="text-[11px] font-medium text-[#3B6E54] truncate pt-0.5">
                Ready for mobilization
              </div>
            </div>
          </div>

          {/* Card 6: Soft Rose - Conversion Rate -> P&L Financial Analytics Page */}
          <div
            onClick={() => setCurrentView('pnl-matrix')}
            className="group bg-[#FAE8EC] border border-[#F2D1D9] rounded-[20px] p-4 text-[#3F1221] flex flex-col justify-between transition-all hover:bg-[#F7DFE5] hover:shadow-xs cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4 text-[#7D263A]" strokeWidth={2} />
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#874354] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-semibold text-[#6E2D3D] block truncate">
                Conversion Rate
              </span>
              <div className="text-xl sm:text-[22px] font-extrabold text-[#2B0D15] tabular-nums tracking-tight leading-tight truncate">
                {counts.conversionRate}%
              </div>
              <div className="text-[11px] font-medium text-[#874354] truncate pt-0.5">
                {counts.confirmedProjects} of {counts.total} leads converted
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ROW 4: ACTIVE ENQUIRIES STATUS OVERVIEW TABLE                             */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-[26px] p-5 sm:p-6 border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex flex-col justify-between">
        <div
          onClick={() => toggleBlock('statusOverview')}
          className={`flex items-center justify-between gap-3 flex-wrap cursor-pointer select-none ${
            openBlocks.statusOverview ? 'pb-3 border-b border-[#F1EDE5]' : ''
          }`}
          title={openBlocks.statusOverview ? 'Collapse Active Enquiries Status Overview' : 'Expand Active Enquiries Status Overview'}
        >
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#1E2522]">
              Active Customer Enquiries Status Overview
            </h3>
            <p className="text-xs text-[#6B726E] mt-0.5">
              Real-time customer intake progress, survey appointments, and quotation status
            </p>
          </div>
          <div onClick={e => e.stopPropagation()} className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenNewEnquiry}
              className="text-xs font-bold text-[#143D2B] bg-[#DDF0E4] hover:bg-[#CDE7D7] px-3.5 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              + New Enquiry
            </button>
            <BlockToggleButton
              isOpen={openBlocks.statusOverview}
              onToggle={() => toggleBlock('statusOverview')}
              title="Active Customer Enquiries Status Overview"
            />
          </div>
        </div>

        <CollapsibleBody isOpen={openBlocks.statusOverview}>
        {/* Mobile & Small Screen Cards (iPhone / Android) */}
        <div className="md:hidden divide-y divide-[#F1EDE5] my-2">
          {allEnquiries.slice(0, 5).map((enq) => {
            const badge = getEnquiryBadgeStyle(enq);
            const budget = enq.step1Enquiry?.estimatedBudget || 0;
            const visitFee =
              enq.siteVisits?.reduce((s, v) => s + (v.totalCharge || 0), 0) ||
              (!enq.step2SiteVisit?.isFreeVisit ? enq.step2SiteVisit?.distanceChargeTotal || 0 : 0);
            const readinessPct = getEnquiryReadinessPct(enq);

            return (
              <div
                key={`mobile-status-${enq.id}`}
                onClick={() => viewEnquiry(enq.id)}
                className="py-3.5 space-y-2.5 active:bg-[#FAF8F4] transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold text-[13px] text-[#1E2522] leading-snug">
                      {enq.title}
                    </div>
                    <div className="text-[11px] text-[#6B726E] flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#8A918D] shrink-0" />
                        <span>{enq.step1Enquiry?.clientName || 'Client'} · {enq.step1Enquiry?.city || 'Madurai'}</span>
                      </span>
                      {enq.step1Enquiry?.phone && (
                        <span className="inline-flex items-center gap-1 text-[#374151] font-medium tabular-nums">
                          <Phone className="w-3 h-3 text-[#8A918D] shrink-0" />
                          <span>{enq.step1Enquiry.phone}</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                    <EditActionButton
                      onClick={() => openEditEnquiryModal(enq)}
                      title="Edit enquiry"
                    />
                    <DeleteActionButton
                      onClick={() => setDeleteConfirmEnquiry(enq)}
                      title="Delete enquiry"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap" onClick={e => e.stopPropagation()}>
                  <select
                    value={enq.enquiryStageBadge || 'Site Visit'}
                    onChange={e => handleQuickStageUpdate(enq, e.target.value)}
                    className={`text-[11px] font-bold pl-3 pr-7 py-1 rounded-full border cursor-pointer focus:outline-none bg-[length:12px_12px] bg-[position:right_0.55rem_center] ${badge.bg}`}
                    title="Change enquiry stage"
                  >
                    <option value="New Enquiry">New Lead</option>
                    <option value="Site Visit">Site Visit</option>
                    <option value="Quotation">Quotation</option>
                    <option value="Confirmed">Client Confirmed</option>
                    <option value="On Hold">On Hold</option>
                  </select>

                  <span className="text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] px-2.5 py-0.5 rounded-full border border-[#D3E9DB] tabular-nums">
                    {readinessPct}% Ready
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <div className="bg-[#FAF8F4] rounded-xl px-2.5 py-1.5 border border-[#F1EDE5]">
                    <span className="text-[10px] text-[#6B726E] block font-semibold">Est. Budget</span>
                    <span className="font-extrabold text-[#1E2522] tabular-nums font-mono">
                      {formatCurrency(budget, currency)}
                    </span>
                  </div>
                  <div className="bg-[#FAF8F4] rounded-xl px-2.5 py-1.5 border border-[#F1EDE5]">
                    <span className="text-[10px] text-[#6B726E] block font-semibold">Survey Travel</span>
                    <span className="font-bold text-[#1E2522] tabular-nums">
                      {visitFee > 0 ? `${formatCurrency(visitFee, currency)} Chargeable` : '₹0 (Waived)'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tablet & Desktop Table View */}
        <div className="hidden md:block overflow-x-auto no-scrollbar my-3">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="text-[11px] text-[#6B726E] font-bold uppercase tracking-wider border-b border-[#EAE5DC]">
                <th className="py-2.5 px-2.5">Enquiry & Client</th>
                <th className="py-2.5 px-2.5">Stage</th>
                <th className="py-2.5 px-2.5">Customer</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Est. Budget</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Survey Travel</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Readiness</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EDE5]">
              {allEnquiries.slice(0, 5).map((enq) => {
                const badge = getEnquiryBadgeStyle(enq);
                const budget = enq.step1Enquiry?.estimatedBudget || 0;
                const visitFee =
                  enq.siteVisits?.reduce((s, v) => s + (v.totalCharge || 0), 0) ||
                  (!enq.step2SiteVisit?.isFreeVisit ? enq.step2SiteVisit?.distanceChargeTotal || 0 : 0);
                const readinessPct = getEnquiryReadinessPct(enq);

                return (
                  <tr
                    key={enq.id}
                    onClick={() => viewEnquiry(enq.id)}
                    className="hover:bg-[#FAF8F4] transition-colors cursor-pointer group"
                  >
                    <td className="py-3 px-2.5">
                      <div className="font-bold text-[#1E2522] group-hover:text-black transition-colors truncate max-w-[200px]">
                        {enq.title}
                      </div>
                      <div className="text-[10px] text-[#6B726E] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate max-w-[180px]">{enq.step1Enquiry?.clientName} · {enq.step1Enquiry?.city || 'Madurai'}</span>
                      </div>
                    </td>

                    <td className="py-3 px-2.5 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                      <select
                        value={enq.enquiryStageBadge || 'Site Visit'}
                        onChange={e => handleQuickStageUpdate(enq, e.target.value)}
                        className={`text-[11px] font-bold pl-3 pr-7 py-1 rounded-full border cursor-pointer focus:outline-none bg-[length:12px_12px] bg-[position:right_0.55rem_center] ${badge.bg}`}
                        title="Change enquiry stage"
                      >
                        <option value="New Enquiry">New Lead</option>
                        <option value="Site Visit">Site Visit</option>
                        <option value="Quotation">Quotation</option>
                        <option value="Confirmed">Client Confirmed</option>
                        <option value="On Hold">On Hold</option>
                      </select>
                    </td>

                    <td className="py-3 px-2.5 whitespace-nowrap">
                      <div className="font-semibold text-[#1E2522]">
                        {enq.step1Enquiry?.clientName || 'Client'}
                      </div>
                      {enq.step1Enquiry?.phone && (
                        <div className="text-[11px] text-[#6B726E] flex items-center gap-1 mt-0.5 tabular-nums">
                          <Phone className="w-3 h-3 text-[#8A918D] shrink-0" />
                          <span>{enq.step1Enquiry.phone}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-2.5 text-right font-extrabold text-[#1E2522] tabular-nums font-mono whitespace-nowrap">
                      {formatCurrency(budget, currency)}
                    </td>

                    <td className="py-3 px-2.5 text-right font-bold tabular-nums whitespace-nowrap">
                      {visitFee > 0 ? (
                        <span className="text-[#6B4E1B] bg-[#FCF3E1] px-2.5 py-0.5 rounded-full border border-[#F3E5C8] text-[10px]">
                          {formatCurrency(visitFee, currency)} Chargeable
                        </span>
                      ) : (
                        <span className="text-[#17593A] bg-[#E9F4ED] px-2.5 py-0.5 rounded-full border border-[#D3E9DB] text-[10px]">
                          ₹0 (Waived)
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-2.5 text-right whitespace-nowrap">
                      <span className="text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] px-2.5 py-0.5 rounded-full border border-[#D3E9DB] tabular-nums">
                        {readinessPct}%
                      </span>
                    </td>

                    <td className="py-3 px-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <EditActionButton
                          onClick={e => {
                            e.stopPropagation();
                            openEditEnquiryModal(enq);
                          }}
                          title="Edit enquiry"
                        />
                        <DeleteActionButton
                          onClick={e => {
                            e.stopPropagation();
                            setDeleteConfirmEnquiry(enq);
                          }}
                          title="Delete enquiry"
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="pt-2 border-t border-[#F1EDE5] flex items-center justify-between flex-wrap gap-2 text-[11px] text-[#6B726E]">
          <span>Click any enquiry row to open survey measurements & quotation revisions</span>
          <span className="font-bold text-[#1E2522]">Grow Naturals Pipeline</span>
        </div>
        </CollapsibleBody>
      </div>

      {/* ========================================================================= */}
      {/* ROW 5: CUSTOMER ENQUIRIES WORKS DIRECTORY                                 */}
      {/* ========================================================================= */}
      <div className="bg-white border border-[#EAE5DC] rounded-[26px] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div
          onClick={() => toggleBlock('directory')}
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-pointer select-none ${
            openBlocks.directory ? 'pb-3 border-b border-[#F1EDE5]' : ''
          }`}
          title={openBlocks.directory ? 'Collapse Enquiries Works Directory' : 'Expand Enquiries Works Directory'}
        >
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#1E2522] flex items-center gap-2">
              <Search className="w-4 h-4 text-[#143D2B]" />
              <span>Customer Enquiries Works Directory (Pipeline)</span>
            </h3>
            <p className="text-xs text-[#6B726E] mt-0.5">
              Customer intake pipeline · Site visits, optional customer travel charges, photo surveys, multiple quotation revisions & project approval.
            </p>
          </div>

          <div onClick={e => e.stopPropagation()} className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-bold text-[#17593A] bg-[#E9F4ED] px-3 py-1 rounded-full border border-[#D3E9DB] font-mono tabular-nums">
              Showing {filteredList.length} of {allEnquiries.length} enquiries
            </span>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="text-xs font-bold text-[#7D263A] hover:bg-[#F5D8DF] bg-[#FAE8EC] px-3 py-1 rounded-full border border-[#F2D1D9] transition-colors flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
            <BlockToggleButton
              isOpen={openBlocks.directory}
              onToggle={() => toggleBlock('directory')}
              title="Customer Enquiries Works Directory"
            />
          </div>
        </div>

        <CollapsibleBody isOpen={openBlocks.directory} className="pt-4 space-y-4">
        {/* Search Bar & Status Tabs */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B726E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter by client name (e.g. Sundaram, Dr. Arvind), property type, or site location..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm bg-[#FAF8F4] focus:bg-white border border-[#EAE5DC] rounded-full focus:outline-none focus:ring-2 focus:ring-[#143D2B]/15 focus:border-[#143D2B] transition-all text-[#1E2522] placeholder:text-[#8E9490]"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B726E] hover:text-[#1E2522] p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Tabs matching Screenshot */}
          <div className="inline-flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0 self-start sm:self-auto bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF]">
            {[
              { key: 'all', label: `All (${counts.total})` },
              { key: 'site_visit', label: `Site Visits (${counts.siteVisitsPending})` },
              { key: 'quotation', label: `Quotations (${counts.quotationsPending})` },
              { key: 'confirmed', label: `Confirmed (${counts.confirmedProjects})` },
              { key: 'chargeable', label: `Chargeable (${counts.chargeableVisits})` },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveFilterTab(tab.key as any)}
                className={`px-3 py-1.5 text-xs font-bold rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  activeFilterTab === tab.key
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-[#4B524E] hover:text-black hover:bg-white/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sort By Dropdown */}
          <div className="shrink-0">
            <HeaderStyleDropdown
              label="Sort"
              icon={<ArrowUpDown className="w-3.5 h-3.5" />}
              title="Sort Enquiries"
              value={sortBy}
              onChange={val => setSortBy(val as any)}
              options={[
                { value: 'recent', label: 'Recent Activity' },
                { value: 'budget_desc', label: 'Highest Budget' },
                { value: 'name_asc', label: 'Client Name (A-Z)' },
              ]}
              size="sm"
            />
          </div>

          {/* View Toggle */}
          <div className="shrink-0 bg-[#F7F3EC] border border-[#EFE9DF] p-1 rounded-full flex items-center">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                viewMode === 'cards' ? 'bg-black text-white shadow-2xs' : 'text-[#4B524E] hover:text-black'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                viewMode === 'table' ? 'bg-black text-white shadow-2xs' : 'text-[#4B524E] hover:text-black'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Table</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#F1EDE5] text-xs">
          <div className="flex items-center gap-1.5 text-[#5E4B3C] font-bold shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <div className="shrink-0 flex items-center gap-1">
            <HeaderStyleDropdown
              label="Client"
              icon={<User className="w-3.5 h-3.5" />}
              title="Filter by Client"
              value={clientFilter}
              onChange={val => setClientFilter(val)}
              options={[
                { value: 'all', label: 'All Clients', badge: distinctClients.length },
                ...distinctClients.map(c => ({ value: c, label: c })),
              ]}
              size="sm"
            />
            {clientFilter !== 'all' && (
              <button
                onClick={() => setClientFilter('all')}
                className="p-1 rounded-full bg-[#F7F3EC] border border-[#E6DFD3] text-[#6B726E] hover:text-[#1E2522] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="shrink-0 flex items-center gap-1">
            <HeaderStyleDropdown
              label="Date"
              icon={<Calendar className="w-3.5 h-3.5" />}
              title="Filter by Timeline"
              value={datePreset}
              onChange={val => setDatePreset(val as any)}
              options={[
                { value: 'all', label: 'All Time' },
                { value: 'today', label: 'Today' },
                { value: 'this_week', label: 'This Week' },
                { value: 'this_month', label: 'This Month' },
              ]}
              size="sm"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-auto px-3 py-1.5 rounded-full bg-[#FAE8EC] hover:bg-[#F5D8DF] border border-[#F2D1D9] text-[#7D263A] font-bold text-xs flex items-center gap-1 transition-all cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Clear All Filters</span>
            </button>
          )}
        </div>
        </CollapsibleBody>
      </div>

      {/* Cards Grid / Table Block matching screenshot style */}
      <div className="bg-white border border-[#EAE5DC] rounded-[26px] p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div
          onClick={() => toggleBlock('enquiriesList')}
          className={`flex items-center justify-between gap-3 flex-wrap cursor-pointer select-none ${
            openBlocks.enquiriesList ? 'pb-3.5 border-b border-[#F1EDE5]' : ''
          }`}
          title={openBlocks.enquiriesList ? 'Collapse Customer Enquiries List' : 'Expand Customer Enquiries List'}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E9F4ED] text-[#143D2B] flex items-center justify-center shrink-0">
              <LayoutGrid className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#1E2522]">
                Customer Enquiries Pipeline List ({filteredList.length})
              </h3>
              <p className="text-[11px] text-[#6B726E] mt-0.5">
                {viewMode === 'cards' ? 'Card grid view' : 'Table view'} of filtered customer enquiries
              </p>
            </div>
          </div>
          <div onClick={e => e.stopPropagation()} className="flex items-center gap-2 shrink-0">
            <BlockToggleButton
              isOpen={openBlocks.enquiriesList}
              onToggle={() => toggleBlock('enquiriesList')}
              title="Customer Enquiries Pipeline List"
            />
          </div>
        </div>

        <CollapsibleBody isOpen={openBlocks.enquiriesList} className="pt-4">
      {filteredList.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-[#EAE5DC] rounded-[24px] p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FCF3E1] border border-[#F3E5C8] text-[#6B4E1B] flex items-center justify-center mx-auto">
            <Filter className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#1E2522]">
              {allEnquiries.length === 0 ? 'No Customer Enquiries Yet' : 'No Enquiries Match Your Filters'}
            </h4>
            <p className="text-xs text-[#6B726E] max-w-md mx-auto mt-1">
              {allEnquiries.length === 0
                ? 'Create a new customer enquiry to begin scheduling site visits and drafting quotations.'
                : 'Try adjusting your search or resetting active filters to view all enquiries.'}
            </p>
          </div>
          {allEnquiries.length === 0 ? (
            <button
              type="button"
              onClick={onOpenNewEnquiry}
              className="px-4 py-2 bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold rounded-full transition-all shadow-2xs cursor-pointer inline-flex items-center gap-1.5 mx-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Enquiry</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-4 py-2 bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold rounded-full transition-all shadow-2xs cursor-pointer inline-flex items-center gap-1.5 mx-auto"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear All Filters</span>
            </button>
          )}
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {paginatedEnquiries.map(enq => {
            const badge = getEnquiryBadgeStyle(enq);
            const budget = enq.step1Enquiry?.estimatedBudget || 450000;
            const quoteTotal = enq.step3Quotation?.items?.reduce((acc, i) => acc + (i.total || 0), 0) || budget;
            const isConverted = isEnquiryConverted(enq);
            const isConfirmed = badge.label === 'Client Confirmed' || isConverted;
            const progressPct = isConverted
              ? 100
              : isConfirmed
              ? 90
              : enq.step3Quotation?.items?.length
              ? 72
              : enq.step2SiteVisit?.visitDate
              ? 45
              : 25;
            const revisionsCount = enq.quotationRevisions?.length || (enq.step3Quotation?.items?.length ? 1 : 0);
            const visitFee =
              enq.siteVisits?.reduce((s, v) => s + (v.totalCharge || 0), 0) ||
              (!enq.step2SiteVisit?.isFreeVisit ? enq.step2SiteVisit?.distanceChargeTotal || 0 : 0);
            const secondaryRef =
              isConverted && enq.convertedProjectId
                ? enq.convertedProjectId
                : visitFee > 0
                ? `Visit ${formatCurrency(visitFee, currency)}`
                : '';

            return (
              <div
                key={enq.id}
                onClick={() => viewEnquiry(enq.id)}
                className="group bg-white border border-[#EAE5DC] hover:border-[#D6CFC2] rounded-[22px] p-4 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5 min-w-0">
                  {/* Top Row: Enquiry Code + Reference & Stage Badge */}
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="font-mono font-bold text-[#5C6661] shrink-0">
                        {enq.enquiryId || enq.code}
                      </span>
                      {secondaryRef && (
                        <>
                          <span aria-hidden="true" className="text-[#C5BEB2]">·</span>
                          <span className="font-semibold text-[#17593A] truncate">
                            {secondaryRef}
                          </span>
                        </>
                      )}
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap shrink-0 ${badge.bg}`}>
                      {badge.label}
                    </span>
                  </div>

                  {/* Title & Client / City */}
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#1E2522] group-hover:text-black transition-colors line-clamp-1 leading-snug">
                      {enq.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#6B726E] mt-0.5 truncate">
                      <span className="font-medium text-[#4B524E] truncate">
                        {enq.step1Enquiry?.clientName || 'Client'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#8A918D] shrink-0" />
                        <span className="truncate">{enq.step1Enquiry?.city || 'Madurai'}</span>
                      </span>
                    </div>
                  </div>

                  {/* Compact Budget, Quote & Surveyor Summary */}
                  <div className="bg-[#FAF8F4] px-3 py-2.5 rounded-xl border border-[#EFE9DF] space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#6B726E]">Est. Budget</span>
                      <span className="font-bold text-[#1E2522] tabular-nums">
                        {formatCurrency(budget, currency)}
                      </span>
                    </div>

                    <div className="w-full bg-[#EAE5DC] rounded-full h-1.5 overflow-hidden">
                      <div
                        style={{ width: `${progressPct}%` }}
                        className="bg-gradient-to-r from-[#8FD3C7] via-[#B4D8E7] to-[#E8A8D8] h-full rounded-full transition-all"
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-[#185437] font-semibold truncate">
                        Quote: {formatCurrency(quoteTotal, currency)} ({progressPct}%)
                      </span>
                      <span className="text-[#6B726E] shrink-0">
                        {enq.step1Enquiry?.clientType || 'Residential'}
                      </span>
                    </div>

                    <div className="pt-1.5 border-t border-[#EFE9DF] flex items-center justify-between gap-2 text-[11px] text-[#6B726E]">
                      <span className="flex items-center gap-1 min-w-0 truncate font-medium text-[#4B524E]">
                        <User className="w-3 h-3 text-[#8A918D] shrink-0" />
                        <span className="truncate">{enq.step2SiteVisit?.assessedBy || 'Karthik Raja'}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {revisionsCount > 0 ? `${revisionsCount} ${revisionsCount === 1 ? 'quote' : 'quotes'} · ` : ''}
                        {enq.step1Enquiry?.enquiryDate || 'Recent'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Simplified Footer Actions */}
                <div className="pt-2.5 border-t border-[#F1EDE5] flex items-center justify-between gap-2">
                  <div onClick={e => e.stopPropagation()} className="min-w-0">
                    {isConverted ? (
                      <button
                        type="button"
                        onClick={() => openLinkedProject(enq)}
                        className="px-2.5 py-1 text-[11px] font-bold text-[#185437] bg-[#DDF5EA] hover:bg-[#CBEEDB] border border-[#BBE8D3] rounded-full transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span>View Project</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConvertingEnquiry(enq)}
                        className="px-2.5 py-1 text-[11px] font-bold text-[#185437] bg-[#E9F7EE] hover:bg-[#DDF5EA] border border-[#CBE4D4] rounded-full transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Move to Projects
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                    <PdfActionButton
                      size="sm"
                      onClick={() => setSummaryPdfEnquiry(enq)}
                      title="Download PDF Summary"
                      className="!bg-[#EFEBFB] hover:!bg-[#E4DDF8] !text-[#42307D] !border-[#DFD8F7]"
                    />
                    <EditActionButton
                      size="sm"
                      onClick={() => openEditEnquiryModal(enq)}
                      title="Edit enquiry"
                    />
                    <DeleteActionButton
                      size="sm"
                      onClick={() => setDeleteConfirmEnquiry(enq)}
                      title="Delete enquiry"
                    />
                    <button
                      type="button"
                      onClick={() => viewEnquiry(enq.id)}
                      title="Open enquiry"
                      aria-label="Open enquiry"
                      className="w-6 h-6 rounded-full bg-[#F7F3EC] hover:bg-[#EAE5DC] text-[#1E2522] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white border border-[#EAE5DC] rounded-[26px] shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[700px] text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F4] border-b border-[#EAE5DC] text-[11px] font-bold uppercase tracking-wider text-[#6B726E]">
                  <th className="py-3.5 px-4 sm:px-6 w-[35%]">ENQUIRY / CLIENT</th>
                  <th className="py-3.5 px-4 sm:px-5 w-[20%]">STAGE</th>
                  <th className="py-3.5 px-4 sm:px-5 w-[25%] whitespace-nowrap">BUDGET & QUOTE</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right w-[20%] whitespace-nowrap">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE5] text-xs text-[#1E2522]">
                {paginatedEnquiries.map(enq => {
                  const badge = getEnquiryBadgeStyle(enq);
                  const budget = enq.step1Enquiry?.estimatedBudget || 450000;

                  return (
                    <tr
                      key={enq.id}
                      onClick={() => viewEnquiry(enq.id)}
                      className="hover:bg-[#FAF8F4] transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="font-extrabold text-sm text-[#1E2522] group-hover:text-black">
                          {enq.title}
                        </div>
                        <div className="text-[11px] text-[#6B726E] mt-0.5">
                          <span className="font-mono font-bold text-[#17593A] bg-[#E9F4ED] px-1.5 py-0.5 rounded-full border border-[#D3E9DB]">
                            {enq.enquiryId || enq.code}
                          </span>{' '}
                          · {enq.step1Enquiry?.clientName} · {enq.step1Enquiry?.city || 'Madurai'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <select
                          value={enq.enquiryStageBadge || 'Site Visit'}
                          onChange={e => handleQuickStageUpdate(enq, e.target.value)}
                          className={`pl-3 pr-7 py-1 rounded-full text-[11px] font-bold border cursor-pointer focus:outline-none bg-[length:12px_12px] bg-[position:right_0.55rem_center] ${badge.bg}`}
                          title="Change enquiry stage"
                        >
                          <option value="New Enquiry">New Lead</option>
                          <option value="Site Visit">Site Visit</option>
                          <option value="Quotation">Quotation</option>
                          <option value="Confirmed">Client Confirmed</option>
                          <option value="On Hold">On Hold</option>
                        </select>
                      </td>

                      <td className="py-3.5 px-4 sm:px-5 font-mono tabular-nums whitespace-nowrap">
                        <span className="font-extrabold text-[#1E2522]">{formatCurrency(budget, currency)}</span>
                      </td>

                      <td className="py-3.5 px-4 sm:px-6 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isEnquiryConverted(enq) ? (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                openLinkedProject(enq);
                              }}
                              className="px-3 py-1 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] rounded-full cursor-pointer whitespace-nowrap"
                            >
                              View Project
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                setConvertingEnquiry(enq);
                              }}
                              className="px-3 py-1 text-xs font-bold text-[#164A31] bg-[#DDF0E4] hover:bg-[#CDE7D7] rounded-full cursor-pointer whitespace-nowrap"
                            >
                              Move to Projects
                            </button>
                          )}
                          <PdfActionButton
                            onClick={e => {
                              e.stopPropagation();
                              setSummaryPdfEnquiry(enq);
                            }}
                            title="Download PDF Summary"
                          />
                          <EditActionButton
                            onClick={e => {
                              e.stopPropagation();
                              openEditEnquiryModal(enq);
                            }}
                            title="Edit enquiry"
                          />
                          <DeleteActionButton
                            onClick={e => {
                              e.stopPropagation();
                              setDeleteConfirmEnquiry(enq);
                            }}
                            title="Delete enquiry"
                          />
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              viewEnquiry(enq.id);
                            }}
                            className="px-3 py-1 text-xs font-bold text-[#3B423D] bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#E6DFD3] rounded-full cursor-pointer flex items-center gap-1"
                          >
                            <span>Open</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Carousel Pagination & Footer Summary */}
      {filteredList.length > 0 && (
        <div className="flex items-center justify-between flex-wrap gap-3 pt-4 mt-4 border-t border-[#F1EDE5] text-[11px] text-[#6B726E]">
          <span className="tabular-nums">
            Showing{' '}
            <strong className="text-[#1E2522]">
              {enquiryPageStartIndex + 1}–{Math.min(enquiryPageStartIndex + ENQUIRIES_PER_PAGE, filteredList.length)}
            </strong>{' '}
            of <strong className="text-[#1E2522]">{filteredList.length}</strong> enquiries
          </span>

          {totalEnquiryPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeEnquiryPage <= 1}
                onClick={() => setEnquiriesPage(p => Math.max(1, p - 1))}
                aria-label="Previous enquiries page"
                className="w-7 h-7 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-0.5 rounded-full border border-[#EFE9DF]">
                {Array.from({ length: totalEnquiryPages }, (_, idx) => idx + 1).map(pageNum => {
                  const isActivePage = pageNum === safeEnquiryPage;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setEnquiriesPage(pageNum)}
                      aria-label={`Page ${pageNum}`}
                      aria-current={isActivePage ? 'page' : undefined}
                      className={`min-w-[24px] h-6 px-2 rounded-full text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                        isActivePage
                          ? 'bg-black text-white shadow-2xs'
                          : 'text-[#4B524E] hover:text-black hover:bg-white/70'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={safeEnquiryPage >= totalEnquiryPages}
                onClick={() => setEnquiriesPage(p => Math.min(totalEnquiryPages, p + 1))}
                aria-label="Next enquiries page"
                className="w-7 h-7 rounded-full border border-[#E6DFD3] bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
        </CollapsibleBody>
      </div>

      {/* Convert Enquiry Modal */}
      {convertingEnquiry && (
        <ConvertEnquiryModal
          isOpen={true}
          enquiry={convertingEnquiry}
          onClose={() => setConvertingEnquiry(null)}
          onConvert={(enquiryId, config) => {
            convertEnquiryToProject(enquiryId, config);
            setConvertingEnquiry(null);
            setCurrentView('project-detail');
          }}
        />
      )}

      {/* Enquiry Detail / Quick Edit Modal */}
      {liveModalEnquiry && (
        <EnquiryDetailModal
          isOpen={true}
          enquiry={liveModalEnquiry}
          initialEditMode={enquiryModalInitialEdit}
          onClose={() => {
            setSelectedEnquiryForModal(null);
            setEnquiryModalInitialEdit(false);
          }}
          onUpdateEnquiry={updateEnquiry}
          onConvertToProject={(enquiryId, config) => {
            convertEnquiryToProject(enquiryId, config);
            setSelectedEnquiryForModal(null);
            setEnquiryModalInitialEdit(false);
            setCurrentView('project-detail');
          }}
        />
      )}

      {/* Delete Enquiry Confirmation Modal */}
      {deleteConfirmEnquiry && (
        <AdaptiveModalShell
          isOpen={Boolean(deleteConfirmEnquiry)}
          onClose={() => setDeleteConfirmEnquiry(null)}
          title="Delete Customer Enquiry?"
          subtitle={`${deleteConfirmEnquiry.enquiryId || deleteConfirmEnquiry.code} · ${deleteConfirmEnquiry.title}`}
          icon={<X className="w-5 h-5" />}
          popupWidth="max-w-md"
          footer={
            <>
              <span className="text-xs text-[#6B726E]">Permanent removal</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmEnquiry(null)}
                  className="px-4 py-2 text-xs font-bold text-[#3B423D] bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#E6DFD3] rounded-xl cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteProject(deleteConfirmEnquiry.id);
                    setDeleteConfirmEnquiry(null);
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#991B1B] hover:bg-[#7F1D1D] rounded-xl cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Delete Enquiry</span>
                </button>
              </div>
            </>
          }
        >
          <div className="p-4 rounded-2xl bg-[#FAE8EC]/60 border border-[#F5CCD6] text-xs text-[#7D263A] leading-relaxed">
            Are you sure you want to permanently delete{' '}
            <strong className="text-[#1E2522]">
              {deleteConfirmEnquiry.enquiryId || deleteConfirmEnquiry.code} · {deleteConfirmEnquiry.title}
            </strong>
            ? This action cannot be undone.
          </div>
        </AdaptiveModalShell>
      )}

      {/* Enquiry PDF Summary Modal */}
      {summaryPdfEnquiry && (
        <ProjectSummaryPdfModal
          project={summaryPdfEnquiry}
          allProjects={allEnquiries}
          currency={currency}
          onClose={() => setSummaryPdfEnquiry(null)}
        />
      )}
    </div>
  );
};
