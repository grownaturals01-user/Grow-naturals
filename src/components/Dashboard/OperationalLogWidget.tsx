import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Plus,
  Search,
  Filter,
  Trash2,
  Clock,
  MapPin,
  User,
  Wrench,
  Leaf,
  Check,
  Send,
  Sparkles,
  Calendar,
  X
} from 'lucide-react';
import { formatDateDisplay } from '../../utils/formatters';
import {
  SECTION_CARD,
  SUB_CARD,
  HEADER_ICON_BOX,
  DARK_CTA_PILL,
  PASTEL_KPI_THEMES,
  DELETE_CIRCLE_BTN,
  MINT_PILL_BTN,
} from '../../utils/cardTheme';

export type LogSeverity = 'observation' | 'warning' | 'issue' | 'maintenance' | 'plant_health';

export interface OperationalLogItem {
  id: string;
  supervisorName: string;
  supervisorRole: string;
  zone: string;
  severity: LogSeverity;
  note: string;
  time: string;
  date: string;
  resolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
}

const STORAGE_KEY = 'grow_naturals_operational_logs_v1';

const DEFAULT_LOGS: OperationalLogItem[] = [
  {
    id: 'log-1',
    supervisorName: 'Ramesh Kumar',
    supervisorRole: 'Site Supervisor',
    zone: 'Polyhouse 2',
    severity: 'issue',
    note: 'Minor leak observed on drip line lateral connector near row 4. Pressure dropped by 0.5 bar. Repaired using spare micro-coupling from store.',
    time: '08:30 AM',
    date: new Date().toISOString().split('T')[0],
    resolved: true,
    resolvedAt: '09:15 AM',
    resolvedBy: 'Ramesh Kumar',
  },
  {
    id: 'log-2',
    supervisorName: 'Murugan P.',
    supervisorRole: 'Plant Specialist',
    zone: 'Mother Plant Nursery (Block A)',
    severity: 'plant_health',
    note: 'First flush of mango and guava grafting saplings showing healthy root shoot development (92% take rate). Recommended bio-neem spray scheduled for tomorrow morning.',
    time: '10:15 AM',
    date: new Date().toISOString().split('T')[0],
    resolved: false,
  },
  {
    id: 'log-3',
    supervisorName: 'Anand V.',
    supervisorRole: 'Machine Operator',
    zone: 'Compost & Tractor Yard',
    severity: 'maintenance',
    note: 'Tractor hydraulic arm linkage greased and oil filter cleaned. 15L diesel refilled from petty cash voucher #PC-2026-081. Ready for morning soil tilling.',
    time: '11:45 AM',
    date: new Date().toISOString().split('T')[0],
    resolved: true,
    resolvedAt: '12:00 PM',
    resolvedBy: 'Anand V.',
  },
  {
    id: 'log-4',
    supervisorName: 'Karthik S.',
    supervisorRole: 'Watering Tech',
    zone: 'Shaded Ornamental Bed',
    severity: 'warning',
    note: 'Afternoon ambient temperature reached 34°C. Sprinklers run for an extra 20 minutes to prevent leaf scorching on tender fern saplings.',
    time: '01:30 PM',
    date: new Date().toISOString().split('T')[0],
    resolved: false,
  },
  {
    id: 'log-5',
    supervisorName: 'Ramesh Kumar',
    supervisorRole: 'Site Supervisor',
    zone: 'Main Gate & Loading Dock',
    severity: 'observation',
    note: 'Customer nursery truck arrived on time (TN-45-B-8921). 450 saplings loaded and invoice #INV-492 dispatched. Gate register updated.',
    time: '03:15 PM',
    date: new Date().toISOString().split('T')[0],
    resolved: true,
    resolvedAt: '03:25 PM',
    resolvedBy: 'Ramesh Kumar',
  },
];

export const OperationalLogWidget: React.FC = () => {
  const [logs, setLogs] = useState<OperationalLogItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_LOGS;
  });

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
    } catch {
      // ignore
    }
  }, [logs]);

  // Quick Composer State
  const [quickNote, setQuickNote] = useState('');
  const [quickSeverity, setQuickSeverity] = useState<LogSeverity>('observation');
  const [quickSupervisor, setQuickSupervisor] = useState('Ramesh Kumar (Site Supervisor)');
  const [quickZone, setQuickZone] = useState('Polyhouse 1');
  const [showDetailedComposer, setShowDetailedComposer] = useState(false);

  // Filters & Search
  const [filterSeverity, setFilterSeverity] = useState<'all' | LogSeverity | 'unresolved'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Metrics
  const metrics = useMemo(() => {
    const todayLogs = logs.filter((l) => !l.date || l.date === selectedDate);
    const total = todayLogs.length;
    const unresolvedIssues = todayLogs.filter((l) => !l.resolved && (l.severity === 'issue' || l.severity === 'warning')).length;
    const resolved = todayLogs.filter((l) => l.resolved).length;
    const observations = todayLogs.filter((l) => l.severity === 'observation').length;
    const plantHealth = todayLogs.filter((l) => l.severity === 'plant_health').length;
    const maintenance = todayLogs.filter((l) => l.severity === 'maintenance').length;

    return {
      total,
      unresolvedIssues,
      resolved,
      observations,
      plantHealth,
      maintenance,
    };
  }, [logs, selectedDate]);

  // Handle Submit
  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNote.trim()) return;

    // Parse supervisor name & role
    const parts = quickSupervisor.split('(');
    const name = parts[0]?.trim() || 'Site Supervisor';
    const role = parts[1]?.replace(')', '').trim() || 'Supervisor';

    const newLog: OperationalLogItem = {
      id: `log-${Date.now()}`,
      supervisorName: name,
      supervisorRole: role,
      zone: quickZone.trim() || 'General Nursery Bed',
      severity: quickSeverity,
      note: quickNote.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: selectedDate,
      resolved: quickSeverity === 'observation',
    };

    setLogs((prev) => [newLog, ...prev]);
    setQuickNote('');
    setShowDetailedComposer(false);
  };

  // Toggle Resolve
  const toggleResolve = (id: string) => {
    setLogs((prev) =>
      prev.map((l) => {
        if (l.id === id) {
          const nextResolved = !l.resolved;
          return {
            ...l,
            resolved: nextResolved,
            resolvedAt: nextResolved ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
            resolvedBy: nextResolved ? 'Site Supervisor' : undefined,
          };
        }
        return l;
      })
    );
  };

  // Delete Log
  const handleDeleteLog = (id: string) => {
    setLogs((prev) => prev.filter((l) => l.id !== id));
  };

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    return logs
      .filter((l) => !l.date || l.date === selectedDate)
      .filter((l) => {
        if (filterSeverity === 'unresolved') return !l.resolved;
        if (filterSeverity !== 'all' && l.severity !== filterSeverity) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchNote = l.note.toLowerCase().includes(q);
          const matchName = l.supervisorName.toLowerCase().includes(q);
          const matchZone = l.zone.toLowerCase().includes(q);
          return matchNote || matchName || matchZone;
        }

        return true;
      });
  }, [logs, selectedDate, filterSeverity, searchQuery]);

  // Severity visual styling helpers
  const getSeverityBadge = (severity: LogSeverity) => {
    switch (severity) {
      case 'issue':
        return {
          pill: 'bg-rose-100 text-rose-900 border-rose-200',
          dot: 'bg-rose-600',
          label: 'Issue / Incident',
          icon: <AlertCircle className="w-3.5 h-3.5 text-rose-700" />,
        };
      case 'warning':
        return {
          pill: 'bg-amber-100 text-amber-950 border-amber-200',
          dot: 'bg-amber-600',
          label: 'Caution / Warning',
          icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />,
        };
      case 'maintenance':
        return {
          pill: 'bg-indigo-100 text-indigo-950 border-indigo-200',
          dot: 'bg-indigo-600',
          label: 'Maintenance',
          icon: <Wrench className="w-3.5 h-3.5 text-indigo-700" />,
        };
      case 'plant_health':
        return {
          pill: 'bg-emerald-100 text-emerald-950 border-emerald-200',
          dot: 'bg-emerald-600',
          label: 'Plant Health',
          icon: <Leaf className="w-3.5 h-3.5 text-emerald-700" />,
        };
      case 'observation':
      default:
        return {
          pill: 'bg-stone-100 text-[#3c2a1d] border-stone-200',
          dot: 'bg-stone-500',
          label: 'Observation',
          icon: <FileText className="w-3.5 h-3.5 text-stone-600" />,
        };
    }
  };

  return (
    <div className={`${SECTION_CARD} font-sans transition-all`}>
      {/* 1. Header with Title, Count Badges & Date Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={HEADER_ICON_BOX}>
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-extrabold text-[#1e1e24]">Site Operational Log</h2>
              {metrics.unresolvedIssues > 0 && (
                <span className={`${PASTEL_KPI_THEMES.rose.pill} px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#9b2c43] animate-pulse" />
                  <span>{metrics.unresolvedIssues} Open Issue{metrics.unresolvedIssues > 1 ? 's' : ''}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[#6b655e]">
              Daily supervisor observations, site incidents, and equipment remarks · {isToday ? 'Today' : formatDateDisplay(selectedDate)}
            </p>
          </div>
        </div>

        {/* Date Selector & New Entry Toggle */}
        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <div className="flex items-center gap-1.5 bg-[#faf7f2] px-3 py-1.5 rounded-full border border-[#ebe4d8]">
            <Calendar className="w-3.5 h-3.5 text-[#6b655e]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs font-bold text-[#1e1e24] bg-transparent outline-none cursor-pointer"
            />
          </div>

          <button
            onClick={() => setShowDetailedComposer(!showDetailedComposer)}
            className={`${DARK_CTA_PILL} flex items-center gap-1.5`}
          >
            <Plus className="w-3.5 h-3.5 text-[#c3e6cf]" />
            <span>{showDetailedComposer ? 'Close Composer' : 'Jot Log Entry'}</span>
          </button>
        </div>
      </div>

      {/* 2. Quick Inline Log Composer */}
      <form
        onSubmit={handleAddLog}
        className="bg-[#fdfbf8] p-3.5 sm:p-4 rounded-[20px] border border-[#ebe4d8] space-y-3"
      >
        <div className="flex items-center gap-2">
          <span className="text-base">✍️</span>
          <input
            type="text"
            required
            value={quickNote}
            onChange={(e) => setQuickNote(e.target.value)}
            placeholder="Jot down a quick site observation, water leak, pest sign, or machinery remark..."
            className="flex-1 text-xs font-medium bg-[#faf7f2] focus:bg-white border border-[#ece5db] focus:border-[#1e1e24] px-3.5 py-2 rounded-xl outline-none text-[#262422] transition-colors"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 shadow-2xs active:scale-95"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Post Log</span>
          </button>
        </div>

        {/* Detailed Options Row (Always visible or expanded) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          {/* Severity Picker */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-[10px] font-bold text-[#78716c] uppercase shrink-0 mr-1">Tag:</span>
            {[
              { id: 'observation', label: 'Observation', emoji: '🟢' },
              { id: 'warning', label: 'Caution', emoji: '🟡' },
              { id: 'issue', label: 'Issue', emoji: '🔴' },
              { id: 'plant_health', label: 'Plant Health', emoji: '🌿' },
              { id: 'maintenance', label: 'Maintenance', emoji: '⚙️' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setQuickSeverity(t.id as LogSeverity)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all shrink-0 flex items-center gap-1 ${
                  quickSeverity === t.id
                    ? 'bg-[#111115] text-white font-bold shadow-2xs'
                    : 'bg-[#faf7f2] text-[#5e5851] hover:bg-[#f2ece2] border border-[#ebe4d8]'
                }`}
              >
                <span>{t.emoji}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {/* Supervisor & Zone Inputs */}
          <div className="flex items-center gap-2">
            <select
              value={quickSupervisor}
              onChange={(e) => setQuickSupervisor(e.target.value)}
              className="px-2 py-1 text-[11px] font-bold bg-[#faf7f2] border border-[#ece5db] rounded-lg text-[#262422] outline-none cursor-pointer"
            >
              <option value="Ramesh Kumar (Site Supervisor)">Ramesh Kumar (Supervisor)</option>
              <option value="Murugan P. (Plant Specialist)">Murugan P. (Plant Specialist)</option>
              <option value="Anand V. (Machine Operator)">Anand V. (Machine Operator)</option>
              <option value="Karthik S. (Watering Tech)">Karthik S. (Watering Tech)</option>
            </select>

            <input
              type="text"
              value={quickZone}
              onChange={(e) => setQuickZone(e.target.value)}
              placeholder="Zone / Polyhouse"
              className="w-28 sm:w-36 px-2 py-1 text-[11px] font-medium bg-[#faf7f2] border border-[#ece5db] rounded-lg text-[#262422] outline-none"
            />
          </div>
        </div>
      </form>

      {/* 3. Minimal Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setFilterSeverity('all')}
            className={`px-3 py-1.5 rounded-full font-bold transition-all shrink-0 ${
              filterSeverity === 'all'
                ? 'bg-[#111115] text-white shadow-2xs'
                : 'bg-[#faf7f2] text-[#6b655e] hover:text-[#1e1e24] border border-[#ebe4d8]'
            }`}
          >
            All Logs ({metrics.total})
          </button>
          <button
            onClick={() => setFilterSeverity('unresolved')}
            className={`px-3 py-1.5 rounded-full font-bold transition-all shrink-0 ${
              filterSeverity === 'unresolved'
                ? PASTEL_KPI_THEMES.rose.pill
                : 'bg-[#faf7f2] text-[#6b655e] hover:text-[#1e1e24] border border-[#ebe4d8]'
            }`}
          >
            Open Issues ({metrics.unresolvedIssues})
          </button>
          <button
            onClick={() => setFilterSeverity('plant_health')}
            className={`px-3 py-1.5 rounded-full font-bold transition-all shrink-0 ${
              filterSeverity === 'plant_health'
                ? PASTEL_KPI_THEMES.mint.pill
                : 'bg-[#faf7f2] text-[#6b655e] hover:text-[#1e1e24] border border-[#ebe4d8]'
            }`}
          >
            Plant Health ({metrics.plantHealth})
          </button>
          <button
            onClick={() => setFilterSeverity('maintenance')}
            className={`px-3 py-1.5 rounded-full font-bold transition-all shrink-0 ${
              filterSeverity === 'maintenance'
                ? PASTEL_KPI_THEMES.lavender.pill
                : 'bg-[#faf7f2] text-[#6b655e] hover:text-[#1e1e24] border border-[#ebe4d8]'
            }`}
          >
            Maintenance ({metrics.maintenance})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative sm:w-56">
          <Search className="w-3.5 h-3.5 text-[#6b655e] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search observations..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#faf7f2] border border-[#ebe4d8] rounded-full text-[#1e1e24] outline-none focus:bg-white"
          />
        </div>
      </div>

      {/* 4. The Operational Log Feed */}
      <div className="space-y-2.5">
        {filteredLogs.length > 0 ? (
          filteredLogs.map((log) => {
            const badge = getSeverityBadge(log.severity);

            return (
              <div
                key={log.id}
                className={`${SUB_CARD} space-y-2 ${
                  !log.resolved && log.severity === 'issue'
                    ? '!border-[#f6cad3]'
                    : !log.resolved && log.severity === 'warning'
                    ? '!border-[#f0e0be]'
                    : ''
                }`}
              >
                {/* Top Row: Author, Zone, Severity & Timestamp */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    {/* Initials Pill */}
                    <div className="w-6 h-6 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center text-[10px] font-black shrink-0">
                      {log.supervisorName.slice(0, 2).toUpperCase()}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-[#262422]">{log.supervisorName}</span>
                      <span className="text-[10px] text-[#78716c]">({log.supervisorRole})</span>
                      <span>•</span>
                      <span className="text-[10px] font-semibold text-stone-500 flex items-center gap-0.5">
                        <MapPin className="w-2.5 h-2.5 text-stone-400" />
                        <span>{log.zone}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Severity Badge */}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border flex items-center gap-1 ${badge.pill}`}
                    >
                      {badge.icon}
                      <span>{badge.label}</span>
                    </span>

                    {/* Time */}
                    <span className="text-[10px] font-semibold text-[#8e8e93] flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      <span>{log.time}</span>
                    </span>
                  </div>
                </div>

                {/* Middle Row: Note Text */}
                <div className="text-xs text-[#262422] leading-relaxed font-normal pl-8">
                  {log.note}
                </div>

                {/* Bottom Row: Resolution Status & Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-[#ebe4d8] pl-8 text-[11px]">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleResolve(log.id)}
                      className={
                        log.resolved
                          ? MINT_PILL_BTN + ' flex items-center gap-1'
                          : 'px-3 py-1 rounded-full font-bold text-[11px] flex items-center gap-1 bg-white border border-[#ebe4d8] hover:bg-[#faf7f2] text-[#4b4640]'
                      }
                    >
                      <Check className="w-3 h-3" />
                      <span>{log.resolved ? `Resolved (${log.resolvedAt || 'Verified'})` : 'Mark Resolved'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteLog(log.id)}
                    className={DELETE_CIRCLE_BTN}
                    title="Remove log entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className={`${SUB_CARD} p-6 text-center space-y-2`}>
            <p className="text-xs text-[#78716c]">No operational logs recorded for {selectedDate}.</p>
            <button
              onClick={() => {
                setLogs(DEFAULT_LOGS);
                setFilterSeverity('all');
                setSearchQuery('');
              }}
              className="text-xs font-bold text-amber-900 hover:underline inline-flex items-center gap-1"
            >
              <span>Reset sample supervisor nursery logs</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
