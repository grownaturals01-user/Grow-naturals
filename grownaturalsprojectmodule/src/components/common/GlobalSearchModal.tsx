import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { AdaptiveModalShell } from './AdaptiveModalShell';
import { calculateProjectFinancials, formatCurrency } from '../../utils/calculations';
import {
  Search,
  Layers,
  FileText,
  CalendarDays,
  X,
  ArrowRight,
  User,
  MapPin,
  Clock,
  Sparkles,
  ExternalLink,
  Filter,
  CheckCircle2,
  HardHat,
  PhoneCall,
  Wallet,
  FolderOpen,
  Scale,
  NotebookPen,
} from 'lucide-react';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type SearchFilterCategory = 'all' | 'projects' | 'enquiries' | 'ledger' | 'expenses' | 'docs' | 'quotes' | 'notes' | 'calls';

interface SearchResultItem {
  id: string;
  type: 'project' | 'enquiry' | 'ledger' | 'expenses' | 'docs' | 'quotes' | 'notes' | 'calls';
  code: string;
  title: string;
  subtitle: string;
  meta: string;
  date?: string;
  amount?: number;
  projectId?: string;
  badge: {
    label: string;
    color: string;
  };
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    projects,
    expenses,
    callLogs,
    selectProject,
    viewEnquiry,
    setCurrentView,
    currency,
  } = useProjects();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchFilterCategory>('all');
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus search input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 100);
    } else {
      setQuery('');
      setCategory('all');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Aggregate searchable items
  const allSearchableItems = useMemo<SearchResultItem[]>(() => {
    const items: SearchResultItem[] = [];

    projects.forEach(project => {
      const isConfirmed = project.isConvertedToProject && project.recordType !== 'enquiry';
      const clientName = project.step1Enquiry?.clientName || 'Private Client';
      const city = project.step1Enquiry?.city || project.step1Enquiry?.siteAddress || 'Bengaluru';
      const fin = calculateProjectFinancials(project);

      // 1. Project Works (Confirmed Projects)
      if (isConfirmed) {
        items.push({
          id: project.id,
          type: 'project',
          code: project.convertedProjectId || project.code,
          title: project.title,
          subtitle: `Client: ${clientName} · ${city}`,
          meta: `Stage: ${project.currentStage.replace(/_/g, ' ')} · Type: ${project.step1Enquiry?.clientType || 'Residential'}`,
          amount: fin.totalContractValue,
          date: project.step1Enquiry?.targetStartDate || project.convertedDate || project.createdAt,
          badge: {
            label: 'Project Works',
            color: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          },
        });
      } else {
        // 2. Enquiries Flow (Unconfirmed Leads / Pipeline)
        items.push({
          id: project.id,
          type: 'enquiry',
          code: project.code,
          title: project.title,
          subtitle: `Client: ${clientName} · ${project.step1Enquiry?.phone || project.step1Enquiry?.email || ''}`,
          meta: `Status: ${project.step1Enquiry?.enquiryStatus || 'New Enquiry'} · Type: ${project.step1Enquiry?.clientType || 'Residential'}`,
          amount: project.step1Enquiry?.estimatedBudget || fin.totalContractValue,
          date: project.step1Enquiry?.enquiryDate || project.createdAt,
          badge: {
            label: 'Enquiry Lead',
            color: 'bg-[#FCF3E1] text-[#6B4E1B] border-[#F3E5C8]',
          },
        });
      }

      // 3. Daily Ledger Entries from project.step5DailyOperations
      if (project.step5DailyOperations && project.step5DailyOperations.length > 0) {
        project.step5DailyOperations.forEach((log, logIdx) => {
          const logId = log.id || `LOG-${project.code}-${logIdx + 1}`;
          const workerCount = (log.workers?.skilledWorkersCount || 0) + (log.workers?.unskilledWorkersCount || 0);
          const totalWageCost =
            ((log.workers?.skilledWorkersCount || 0) * (log.workers?.skilledDailyWageRate || 0)) +
            ((log.workers?.unskilledWorkersCount || 0) * (log.workers?.unskilledDailyWageRate || 0)) +
            (log.workers?.contractLabourAmount || 0);
          const totalExpenseCost = (log.expenses || []).reduce((acc, exp) => acc + (exp.amount || 0), 0);
          const totalMaterialCost = (log.materialsUsed || []).reduce((acc, mat) => acc + (mat.approxValue || 0), 0);
          const totalLogCost = totalWageCost + totalExpenseCost + totalMaterialCost + (log.supervisorSalaryAllocation || 0);

          items.push({
            id: `${project.id}_${logId}`,
            type: 'ledger',
            code: logId,
            title: `Daily Log: ${log.date} - ${project.title}`,
            subtitle: `Workers: ${workerCount} on-site · Summary: ${log.workSummary ? log.workSummary.slice(0, 45) + '...' : 'Operations logged'}`,
            meta: `Project: ${project.code} · Weather: ${log.weather} · Tasks: ${(log.completedTasks || []).slice(0, 2).join(', ') || 'Site activity'}`,
            date: log.date,
            amount: totalLogCost,
            projectId: project.id,
            badge: {
              label: 'Daily Ledger',
              color: 'bg-sky-100 text-sky-800 border-sky-300',
            },
          });
        });
      }

      // 4. Project Documents
      (project.documents || []).forEach((doc) => {
        items.push({
          id: `${project.id}_doc_${doc.id}`,
          type: 'docs',
          code: project.convertedProjectId || project.code,
          title: doc.title || doc.fileName || 'Project Document',
          subtitle: `${project.title} · ${doc.category}${doc.fileName ? ` · ${doc.fileName}` : ''}`,
          meta: doc.notes || `Uploaded by ${doc.uploadedBy || 'Team'}`,
          date: doc.uploadedAt?.split('T')[0],
          projectId: project.id,
          badge: {
            label: 'Document',
            color: 'bg-blue-100 text-blue-800 border-blue-200',
          },
        });
      });

      // 5. Vendor Quotes & Comparisons
      (project.vendorComparisons || []).forEach((mat) => {
        const vendorNames = (mat.quotes || []).map((q) => q.vendorName).filter(Boolean).join(', ');
        const lowestQuote = (mat.quotes || []).reduce(
          (min, q) => (min === 0 || q.unitPrice < min ? q.unitPrice : min),
          0
        );
        items.push({
          id: `${project.id}_vq_${mat.id}`,
          type: 'quotes',
          code: project.convertedProjectId || project.code,
          title: `Vendor Quote: ${mat.materialName} (${mat.requiredQuantity} ${mat.unit})`,
          subtitle: `${project.title}${vendorNames ? ` · Vendors: ${vendorNames}` : ''}`,
          meta: `${mat.category} · ${(mat.quotes || []).length} supplier quotes`,
          amount: lowestQuote > 0 ? lowestQuote * mat.requiredQuantity : undefined,
          projectId: project.id,
          badge: {
            label: 'Vendor Quote',
            color: 'bg-neutral-100 text-neutral-800 border-neutral-300',
          },
        });
      });

      // 6. Site Notes & Quick Notes
      (project.siteNotes || []).forEach((note) => {
        items.push({
          id: `${project.id}_sn_${note.id}`,
          type: 'notes',
          code: project.convertedProjectId || project.code,
          title: `${note.category} · ${project.title}`,
          subtitle: note.content.slice(0, 90),
          meta: `Daily Site Note · ${note.role} · By ${note.authorName}`,
          date: note.timestamp?.split('T')[0],
          projectId: project.id,
          badge: {
            label: 'Site Note',
            color: 'bg-cyan-100 text-cyan-800 border-cyan-200',
          },
        });
      });

      (project.quickNotes || []).forEach((qn) => {
        items.push({
          id: `${project.id}_qn_${qn.id}`,
          type: 'notes',
          code: project.convertedProjectId || project.code,
          title: `${qn.tag} · ${project.title}`,
          subtitle: qn.content.slice(0, 90),
          meta: `Quick Note · By ${qn.authorName}${qn.isPinned ? ' · Pinned' : ''}`,
          date: qn.createdAt?.split('T')[0],
          projectId: project.id,
          badge: {
            label: 'Quick Note',
            color: 'bg-amber-100 text-amber-800 border-amber-200',
          },
        });
      });
    });

    // 7. Company Expenses Register
    (expenses || []).forEach((exp) => {
      items.push({
        id: `exp_${exp.id}`,
        type: 'expenses',
        code: exp.billInvoiceNo || exp.voucherNo || 'EXP',
        title: exp.title,
        subtitle: `${exp.category}${exp.payeeName ? ` · Payee: ${exp.payeeName}` : ''}${exp.projectName ? ` · ${exp.projectName}` : ''}`,
        meta: `${exp.paymentMode} · Status: ${exp.status}`,
        date: exp.date,
        amount: exp.amount,
        projectId: exp.projectId,
        badge: {
          label: 'Expense',
          color: 'bg-rose-100 text-rose-800 border-rose-200',
        },
      });
    });

    // 8. Saved Call Logs
    callLogs.forEach(log => {
      items.push({
        id: log.id,
        type: 'calls',
        code: log.linkedRecordCode || log.direction.toUpperCase(),
        title: `${log.direction} Call: ${log.contactName} (${log.phone})`,
        subtitle: log.summary,
        meta: `${log.contactType} · Outcome: ${log.outcome} · By ${log.staffMember}`,
        date: log.callDate,
        badge: {
          label: 'Call Log',
          color: 'bg-[#E8F3EC] text-[#143D2B] border-[#CBE2D3]',
        },
      });
    });

    return items;
  }, [projects, expenses, callLogs]);

  // Filter items by category & search query
  const filteredResults = useMemo(() => {
    let result = allSearchableItems;

    // Filter by Category
    if (category === 'projects') {
      result = result.filter(item => item.type === 'project');
    } else if (category === 'enquiries') {
      result = result.filter(item => item.type === 'enquiry');
    } else if (category !== 'all') {
      result = result.filter(item => item.type === category);
    }

    // Filter by Search Query
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      result = result.filter(item => {
        return (
          item.code.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.meta.toLowerCase().includes(q) ||
          (item.date && item.date.toLowerCase().includes(q))
        );
      });
    }

    return result;
  }, [allSearchableItems, category, query]);

  // Count tallies for filter chips
  const counts = useMemo(() => {
    const q = query.toLowerCase().trim();
    const matches = (item: SearchResultItem) => {
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q)
      );
    };

    return {
      all: allSearchableItems.filter(matches).length,
      projects: allSearchableItems.filter(i => i.type === 'project' && matches(i)).length,
      enquiries: allSearchableItems.filter(i => i.type === 'enquiry' && matches(i)).length,
      ledger: allSearchableItems.filter(i => i.type === 'ledger' && matches(i)).length,
      expenses: allSearchableItems.filter(i => i.type === 'expenses' && matches(i)).length,
      docs: allSearchableItems.filter(i => i.type === 'docs' && matches(i)).length,
      quotes: allSearchableItems.filter(i => i.type === 'quotes' && matches(i)).length,
      notes: allSearchableItems.filter(i => i.type === 'notes' && matches(i)).length,
      calls: allSearchableItems.filter(i => i.type === 'calls' && matches(i)).length,
    };
  }, [allSearchableItems, query]);

  // Handle Item Selection / Navigation
  const handleSelectItem = (item: SearchResultItem) => {
    onClose();

    if (item.type === 'project') {
      selectProject(item.id);
    } else if (item.type === 'enquiry') {
      viewEnquiry(item.id);
    } else if (item.type === 'ledger') {
      if (item.projectId) {
        selectProject(item.projectId, 'daily_operations');
      } else {
        setCurrentView('daily-ledger');
      }
    } else if (item.type === 'expenses') {
      setCurrentView('expenses');
    } else if (item.type === 'docs') {
      if (item.projectId) selectProject(item.projectId, 'docs');
    } else if (item.type === 'quotes') {
      if (item.projectId) selectProject(item.projectId, 'vendor_quotes');
    } else if (item.type === 'notes') {
      if (item.projectId) selectProject(item.projectId, 'site_notes');
    } else if (item.type === 'calls') {
      setCurrentView('call-logs');
    }
  };

  // Keyboard navigation up / down / enter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev < filteredResults.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : filteredResults.length - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredResults[selectedIndex]) {
          handleSelectItem(filteredResults[selectedIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredResults, selectedIndex]);

  if (!isOpen) return null;

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Global Spotlight Search"
      subtitle="Instantly search projects, enquiries, expenses, documents, vendor quotes, notes & ledger logs"
      icon={<Search className="w-5 h-5 text-[#143D2B]" />}
      badge={
        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8]">
          {filteredResults.length} Found
        </span>
      }
      defaultMode="popup"
      extendPopupWidth="max-w-5xl lg:max-w-6xl"
      extendSidebarWidth="w-full sm:w-[800px] lg:w-[940px] max-w-[96vw]"
      bodyClassName="flex flex-col flex-1"
      footer={
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 w-full text-xs text-[#6B726E]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="flex items-center gap-1 font-mono text-[11px] bg-white px-2 py-0.5 rounded-md border border-[#EAE5DC]">
              <kbd>↑</kbd> <kbd>↓</kbd> Navigate
            </span>
            <span className="flex items-center gap-1 font-mono text-[11px] bg-white px-2 py-0.5 rounded-md border border-[#EAE5DC]">
              <kbd>↵</kbd> Select
            </span>
            <span className="flex items-center gap-1 font-mono text-[11px] bg-white px-2 py-0.5 rounded-md border border-[#EAE5DC]">
              <kbd>ESC</kbd> Close
            </span>
          </div>

          <div className="text-[11px] font-medium text-[#5C6661]">
            Showing <strong className="text-[#1E2522]">{filteredResults.length}</strong> items across workspace
          </div>
        </div>
      }
    >
      <div className="p-4 sm:p-5 border-b border-[#EAE5DC] bg-white space-y-3 shrink-0">
        {/* Prominent Search Bar */}
        <div className="relative flex items-center">
          <Search className="w-5 h-5 text-[#6B726E] absolute left-3.5 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search by project ID, client, expense, document, vendor quote, note, or phone..."
            className="w-full pl-11 pr-10 py-3 text-sm font-semibold text-[#1E2522] bg-[#FAF8F4] border border-[#EAE5DC] rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#143D2B]/20 focus:border-[#143D2B] transition-all placeholder:text-[#6B726E]/70 placeholder:font-normal"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="absolute right-3.5 w-6 h-6 rounded-full bg-[#EFE9DF] hover:bg-[#E5DDD0] text-[#5C6661] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter Pills & Themed Sort */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setSelectedIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                category === 'all'
                  ? 'bg-black text-white shadow-xs'
                  : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
              }`}
            >
              <span>All Items</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                category === 'all' ? 'bg-white/20 text-white' : 'bg-[#EFE9DF] text-[#5C6661]'
              }`}>
                {counts.all}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCategory('projects');
                setSelectedIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                category === 'projects'
                  ? 'bg-black text-white shadow-xs'
                  : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Projects</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                category === 'projects' ? 'bg-white/20 text-white' : 'bg-[#EFE9DF] text-[#5C6661]'
              }`}>
                {counts.projects}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCategory('enquiries');
                setSelectedIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                category === 'enquiries'
                  ? 'bg-[#6B4E1B] text-white shadow-xs'
                  : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Enquiries</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                category === 'enquiries' ? 'bg-white/20 text-white' : 'bg-[#EFE9DF] text-[#5C6661]'
              }`}>
                {counts.enquiries}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCategory('ledger');
                setSelectedIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                category === 'ledger'
                  ? 'bg-[#184B8C] text-white shadow-xs'
                  : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Ledger Logs</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                category === 'ledger' ? 'bg-white/20 text-white' : 'bg-[#EFE9DF] text-[#5C6661]'
              }`}>
                {counts.ledger}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCategory('expenses');
                setSelectedIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                category === 'expenses'
                  ? 'bg-rose-800 text-white shadow-xs'
                  : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Expenses</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                category === 'expenses' ? 'bg-white/20 text-white' : 'bg-[#EFE9DF] text-[#5C6661]'
              }`}>
                {counts.expenses}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCategory('docs');
                setSelectedIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                category === 'docs'
                  ? 'bg-[#184B8C] text-white shadow-xs'
                  : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Docs</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                category === 'docs' ? 'bg-white/20 text-white' : 'bg-[#EFE9DF] text-[#5C6661]'
              }`}>
                {counts.docs}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCategory('quotes');
                setSelectedIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                category === 'quotes'
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Vendor Quotes</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                category === 'quotes' ? 'bg-white/20 text-white' : 'bg-[#EFE9DF] text-[#5C6661]'
              }`}>
                {counts.quotes}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCategory('notes');
                setSelectedIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                category === 'notes'
                  ? 'bg-amber-800 text-white shadow-xs'
                  : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
              }`}
            >
              <NotebookPen className="w-3.5 h-3.5" />
              <span>Notes</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                category === 'notes' ? 'bg-white/20 text-white' : 'bg-[#EFE9DF] text-[#5C6661]'
              }`}>
                {counts.notes}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCategory('calls');
                setSelectedIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                category === 'calls'
                  ? 'bg-black text-white shadow-xs'
                  : 'bg-[#FAF8F4] text-[#5C6661] hover:bg-[#F7F3EC] border border-[#EAE5DC]'
              }`}
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Call Logs</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                category === 'calls' ? 'bg-white/20 text-white' : 'bg-[#EFE9DF] text-[#5C6661]'
              }`}>
                {counts.calls}
              </span>
            </button>
          </div>

          <span className="text-[11px] text-[#6B726E] hidden sm:inline">
            Press <kbd className="font-mono bg-[#FAF8F4] px-1 py-0.5 rounded border border-[#EAE5DC]">↵</kbd> to jump
          </span>
        </div>
      </div>

      {/* Results List */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-2.5">
        {filteredResults.length === 0 ? (
          <div className="p-8 sm:p-12 text-center space-y-3 bg-[#FAF8F4] rounded-2xl border border-[#EAE5DC] my-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F7F3EC] text-[#6B726E] flex items-center justify-center mx-auto shadow-2xs">
              <Search className="w-6 h-6" />
            </div>
            <h4 className="text-sm sm:text-base font-bold text-[#1E2522]">
              No results found for "{query}"
            </h4>
            <p className="text-xs text-[#6B726E] max-w-sm mx-auto">
              Try searching with a project code (e.g., PRJ-001), client name, phone number, or date.
            </p>
          </div>
        ) : (
          filteredResults.map((item, index) => {
            const isSelected = index === selectedIndex;
            return (
              <div
                key={item.id}
                onClick={() => handleSelectItem(item)}
                onMouseEnter={() => setSelectedIndex(index)}
                className={`p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#FAF8F4] border-[#143D2B] shadow-sm ring-1 ring-[#143D2B]/10 translate-x-1'
                    : 'bg-white border-[#EAE5DC] hover:border-[#D8D0C5] hover:bg-[#FAF8F4]/60'
                }`}
              >
                {/* Left: Type Icon + Details */}
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs mt-0.5 ${
                      item.type === 'project'
                        ? 'bg-[#E2F2E8] text-[#185437]'
                        : item.type === 'enquiry'
                        ? 'bg-[#FCF3E1] text-[#6B4E1B]'
                        : item.type === 'expenses'
                        ? 'bg-rose-50 text-rose-700'
                        : item.type === 'docs'
                        ? 'bg-blue-50 text-blue-700'
                        : item.type === 'quotes'
                        ? 'bg-neutral-100 text-neutral-700'
                        : item.type === 'notes'
                        ? 'bg-amber-50 text-amber-800'
                        : item.type === 'calls'
                        ? 'bg-[#E8F3EC] text-[#143D2B]'
                        : 'bg-[#E9F2FC] text-[#184B8C]'
                    }`}
                  >
                    {item.type === 'project' && <Layers className="w-5 h-5" />}
                    {item.type === 'enquiry' && <FileText className="w-5 h-5" />}
                    {item.type === 'ledger' && <CalendarDays className="w-5 h-5" />}
                    {item.type === 'expenses' && <Wallet className="w-5 h-5" />}
                    {item.type === 'docs' && <FolderOpen className="w-5 h-5" />}
                    {item.type === 'quotes' && <Scale className="w-5 h-5" />}
                    {item.type === 'notes' && <NotebookPen className="w-5 h-5" />}
                    {item.type === 'calls' && <PhoneCall className="w-5 h-5" />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-[#1E2522] px-2 py-0.5 rounded-md bg-white border border-[#EAE5DC]">
                        {item.code}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${item.badge.color}`}>
                        {item.badge.label}
                      </span>
                      {item.date && (
                        <span className="text-[11px] text-[#6B726E] flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          <span>{item.date}</span>
                        </span>
                      )}
                    </div>

                    <h4 className="text-xs sm:text-sm font-bold text-[#1E2522] mt-1 truncate">
                      {item.title}
                    </h4>

                    <p className="text-[11px] text-[#5C6661] mt-0.5 truncate">
                      {item.subtitle}
                    </p>

                    <p className="text-[11px] text-[#6B726E] mt-0.5 truncate">
                      {item.meta}
                    </p>
                  </div>
                </div>

                {/* Right: Amount (if any) and Action Badge */}
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F1EDE5]">
                  {item.amount !== undefined && item.amount > 0 && (
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] text-[#6B726E] block uppercase font-bold">
                        {item.type === 'ledger'
                          ? 'Log Cost'
                          : item.type === 'expenses'
                          ? 'Expense'
                          : item.type === 'quotes'
                          ? 'Best Quote'
                          : 'Contract'}
                      </span>
                      <span className="text-xs sm:text-sm font-mono font-bold text-[#1E2522] tabular-nums">
                        {formatCurrency(item.amount, currency)}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      handleSelectItem(item);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-black text-white shadow-xs'
                        : 'bg-white text-[#1E2522] border border-[#EAE5DC] hover:bg-[#F7F3EC]'
                    }`}
                  >
                    <span>Jump</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </AdaptiveModalShell>
  );
};
