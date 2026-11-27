import React, { useState, useMemo } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { CallContactType, CallDirection, CallLogRecord } from '../../types/landscaping';
import { LogCallModal } from '../modals/LogCallModal';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import { EditActionButton, DeleteActionButton } from '../common/ActionIconButtons';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import {
  PhoneCall,
  PhoneOutgoing,
  PhoneIncoming,
  PhoneMissed,
  Plus,
  Search,
  Download,
  Clock,
  CheckCircle2,
  Trash2,
  ExternalLink,
  ArrowLeft,
  Phone,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  TrendingUp,
  X,
  BellRing,
  CalendarClock,
} from 'lucide-react';

type OutcomeFilter = 'all' | 'pending-callback' | 'connected' | 'missed' | 'commercial';
type DateWindowFilter = 'all' | 'today' | '7d' | '30d';
type ChartGranularity = 'monthly' | 'weekly';
type ReminderTab = 'all-due' | 'overdue' | 'today' | 'upcoming' | 'completed';

const CALENDAR_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];

const formatDuration = (minutes: number): string => {
  if (!minutes || minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
};

const formatReadableDate = (isoDate: string): string => {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

const formatLongDayHeader = (isoDate: string): string => {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
};

const formatHourLabel = (hour24: number): { num: string; period: string } => {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return { num: String(h12), period };
};

const parseHour24 = (timeStr?: string): number => {
  if (!timeStr) return 10;
  const match = timeStr.match(/(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
  if (!match) return 10;
  let hour = parseInt(match[1], 10);
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  if (hour < 8) return 8;
  if (hour > 19) return 19;
  return hour;
};

const shiftIsoDate = (isoDate: string, deltaDays: number): string => {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  parsed.setDate(parsed.getDate() + deltaDays);
  return parsed.toISOString().split('T')[0];
};

const escapeCsv = (val: string | number | undefined): string => {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

const needsCallbackCheck = (log: CallLogRecord): boolean =>
  !log.followUpCompleted &&
  (Boolean(log.nextFollowUpDate) ||
    log.outcome === 'Callback Requested' ||
    log.outcome === 'Follow-up Needed' ||
    log.direction === 'Missed');

export const CallLogsView: React.FC = () => {
  const {
    callLogs,
    updateCallLog,
    deleteCallLog,
    toggleCallFollowUpComplete,
    setCurrentView,
    selectProject,
    viewEnquiry,
    projects,
  } = useProjects();

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const initialCalendarDate = useMemo(() => {
    const hasToday = callLogs.some(
      l => l.callDate === todayStr || l.nextFollowUpDate === todayStr
    );
    if (hasToday || callLogs.length === 0) return todayStr;
    const sorted = [...callLogs].sort((a, b) => b.callDate.localeCompare(a.callDate));
    return sorted[0]?.callDate || todayStr;
  }, [callLogs, todayStr]);

  const [searchQuery, setSearchQuery] = useState('');
  const [directionFilter, setDirectionFilter] = useState<'all' | CallDirection>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<OutcomeFilter>('all');
  const [dateWindow, setDateWindow] = useState<DateWindowFilter>('all');
  const [chartGranularity, setChartGranularity] = useState<ChartGranularity>('monthly');
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(initialCalendarDate);
  const [reminderTab, setReminderTab] = useState<ReminderTab>('all-due');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<CallLogRecord | null>(null);
  const [presetReminderMode, setPresetReminderMode] = useState(false);
  const [followUpFromLog, setFollowUpFromLog] = useState<CallLogRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CallLogRecord | null>(null);

  const stats = useMemo(() => {
    let outgoing = 0;
    let incoming = 0;
    let missed = 0;
    let pendingCallbacks = 0;
    let clearedCallbacks = 0;
    let totalCallbacks = 0;
    let connectedCount = 0;
    let totalMinutes = 0;

    callLogs.forEach(log => {
      if (log.direction === 'Outgoing') outgoing++;
      else if (log.direction === 'Incoming') incoming++;
      else if (log.direction === 'Missed') missed++;

      if (
        log.outcome === 'Connected' ||
        log.outcome === 'Order Confirmed' ||
        log.outcome === 'Quotation Discussed'
      ) {
        connectedCount++;
      }

      totalMinutes += Number(log.durationMinutes) || 0;

      const hasCallbackFlag =
        Boolean(log.nextFollowUpDate) ||
        log.outcome === 'Callback Requested' ||
        log.outcome === 'Follow-up Needed' ||
        log.direction === 'Missed';

      if (hasCallbackFlag) {
        totalCallbacks++;
        if (log.followUpCompleted) {
          clearedCallbacks++;
        } else {
          pendingCallbacks++;
        }
      }
    });

    const total = callLogs.length;
    const connectedRate = total > 0 ? Math.round((connectedCount / total) * 100) : 0;
    const callbackClearedRate =
      totalCallbacks > 0 ? Math.round((clearedCallbacks / totalCallbacks) * 100) : 100;
    const incomingShareRate = total > 0 ? Math.round((incoming / total) * 100) : 0;

    return {
      total,
      outgoing,
      incoming,
      missed,
      pendingCallbacks,
      totalMinutes,
      connectedRate,
      callbackClearedRate,
      incomingShareRate,
    };
  }, [callLogs]);

  const filteredLogs = useMemo(() => {
    const now = new Date();
    const cutoff7 = new Date(now);
    cutoff7.setDate(cutoff7.getDate() - 7);
    const cutoff30 = new Date(now);
    cutoff30.setDate(cutoff30.getDate() - 30);

    return callLogs
      .filter(log => {
        if (directionFilter !== 'all' && log.direction !== directionFilter) {
          return false;
        }

        if (outcomeFilter === 'pending-callback') {
          if (!needsCallbackCheck(log)) return false;
        } else if (outcomeFilter === 'connected') {
          if (log.outcome !== 'Connected' && log.outcome !== 'Order Confirmed') return false;
        } else if (outcomeFilter === 'missed') {
          if (log.direction !== 'Missed' && log.outcome !== 'No Answer') return false;
        } else if (outcomeFilter === 'commercial') {
          if (log.outcome !== 'Quotation Discussed' && log.outcome !== 'Order Confirmed') {
            return false;
          }
        }

        if (dateWindow !== 'all' && log.callDate) {
          if (dateWindow === 'today' && log.callDate !== todayStr) return false;
          if (dateWindow === '7d' && new Date(log.callDate) < cutoff7) return false;
          if (dateWindow === '30d' && new Date(log.callDate) < cutoff30) return false;
        }

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const haystack = [
            log.contactName,
            log.phone,
            log.summary,
            log.staffMember,
            log.linkedRecordCode,
            log.linkedRecordTitle,
            log.contactType,
            log.outcome,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => `${b.callDate} ${b.callTime}`.localeCompare(`${a.callDate} ${a.callTime}`));
  }, [callLogs, directionFilter, outcomeFilter, dateWindow, searchQuery, todayStr]);

  const callVolumeData = useMemo(() => {
    const referenceDate = new Date(`${selectedCalendarDate || todayStr}T00:00:00`);
    const anchor = Number.isNaN(referenceDate.getTime()) ? new Date() : referenceDate;

    if (chartGranularity === 'weekly') {
      const days: Array<{ label: string; calls: number; isHighlight: boolean }> = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(anchor);
        d.setDate(d.getDate() - i);
        const iso = d.toISOString().split('T')[0];
        const count = callLogs.filter(l => l.callDate === iso).length;
        days.push({
          label: d.toLocaleDateString('en-US', { weekday: 'short' }),
          calls: count,
          isHighlight: iso === selectedCalendarDate || count > 0,
        });
      }
      return days;
    }

    const buckets: Array<{ label: string; calls: number; isHighlight: boolean }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(anchor);
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().split('T')[0];
      const count = callLogs.filter(l => l.callDate === iso).length;
      buckets.push({
        label: String(d.getDate()),
        calls: count,
        isHighlight: i <= 6 && count > 0,
      });
    }
    return buckets;
  }, [callLogs, chartGranularity, selectedCalendarDate, todayStr]);

  const talkActivityData = useMemo(() => {
    const referenceDate = new Date(`${selectedCalendarDate || todayStr}T00:00:00`);
    const anchor = Number.isNaN(referenceDate.getTime()) ? new Date() : referenceDate;
    const points: Array<{ day: string; minutes: number }> = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(anchor);
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().split('T')[0];
      const mins = callLogs
        .filter(l => l.callDate === iso)
        .reduce((acc, l) => acc + (Number(l.durationMinutes) || 0), 0);
      points.push({
        day: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
        minutes: mins,
      });
    }
    return points;
  }, [callLogs, selectedCalendarDate, todayStr]);

  const categoryBreakdownData = useMemo(() => {
    const palette: Array<{
      key: CallContactType | 'OtherGroup';
      label: string;
      color: string;
      match: CallContactType[];
    }> = [
      { key: 'Client', label: 'Clients', color: '#4B8E67', match: ['Client'] },
      { key: 'Enquiry Lead', label: 'Enquiries', color: '#8A70C7', match: ['Enquiry Lead'] },
      {
        key: 'Vendor / Nursery',
        label: 'Vendors',
        color: '#E08B63',
        match: ['Vendor / Nursery'],
      },
      {
        key: 'OtherGroup',
        label: 'Crew & Others',
        color: '#6BA2DB',
        match: ['Site Crew', 'Architect', 'Other'],
      },
    ];

    const computed = palette.map(bucket => ({
      name: bucket.label,
      value: callLogs.filter(l => bucket.match.includes(l.contactType)).length,
      color: bucket.color,
    }));

    const hasValues = computed.some(item => item.value > 0);
    if (!hasValues) {
      return computed.map(item => ({ ...item, value: 1, isPlaceholder: true }));
    }
    return computed.map(item => ({ ...item, isPlaceholder: false }));
  }, [callLogs]);

  const calendarEventsByHour = useMemo(() => {
    const map = new Map<
      number,
      Array<{
        id: string;
        log: CallLogRecord;
        kind: 'call' | 'callback';
        title: string;
        subtitle: string;
        timeRange: string;
        tone: 'mint' | 'peach' | 'sky';
      }>
    >();

    const pushToHour = (
      hour: number,
      item: {
        id: string;
        log: CallLogRecord;
        kind: 'call' | 'callback';
        title: string;
        subtitle: string;
        timeRange: string;
        tone: 'mint' | 'peach' | 'sky';
      }
    ) => {
      const existing = map.get(hour) || [];
      existing.push(item);
      map.set(hour, existing);
    };

    callLogs.forEach(log => {
      if (log.callDate === selectedCalendarDate) {
        const hour = parseHour24(log.callTime);
        const tone =
          log.direction === 'Missed'
            ? 'peach'
            : log.direction === 'Incoming'
            ? 'sky'
            : 'mint';
        pushToHour(hour, {
          id: `call-${log.id}`,
          log,
          kind: 'call',
          title: log.contactName,
          subtitle: log.linkedRecordCode
            ? `${log.linkedRecordCode} · ${log.outcome}`
            : `${log.contactType} · ${log.outcome}`,
          timeRange: `${log.callTime} (${formatDuration(log.durationMinutes)})`,
          tone,
        });
      }

      if (log.nextFollowUpDate === selectedCalendarDate && !log.followUpCompleted) {
        const hour = log.callDate === selectedCalendarDate ? 17 : 11;
        pushToHour(hour, {
          id: `cb-${log.id}`,
          log,
          kind: 'callback',
          title: `Callback: ${log.contactName}`,
          subtitle: log.summary || 'Scheduled follow-up call',
          timeRange: log.phone,
          tone: 'peach',
        });
      }
    });

    return map;
  }, [callLogs, selectedCalendarDate]);

  const totalDayEvents = useMemo(() => {
    let count = 0;
    calendarEventsByHour.forEach(list => {
      count += list.length;
    });
    return count;
  }, [calendarEventsByHour]);

  const handleOpenRecord = (linkedId?: string) => {
    if (!linkedId) return;
    const match = projects.find(p => p.id === linkedId);
    if (!match) return;
    if (match.recordType === 'enquiry' || !match.isConvertedToProject) {
      viewEnquiry(match.id);
    } else {
      selectProject(match.id);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Time',
      'Direction',
      'Contact Name',
      'Phone',
      'Category',
      'Linked Code',
      'Linked Project / Enquiry',
      'Outcome',
      'Duration (min)',
      'Staff Member',
      'Next Callback',
      'Callback Status',
      'Notes',
    ];
    const rows = filteredLogs.map(log => [
      escapeCsv(log.callDate),
      escapeCsv(log.callTime),
      escapeCsv(log.direction),
      escapeCsv(log.contactName),
      escapeCsv(log.phone),
      escapeCsv(log.contactType),
      escapeCsv(log.linkedRecordCode || ''),
      escapeCsv(log.linkedRecordTitle || ''),
      escapeCsv(log.outcome),
      escapeCsv(log.durationMinutes),
      escapeCsv(log.staffMember),
      escapeCsv(log.nextFollowUpDate || ''),
      escapeCsv(log.followUpCompleted ? 'Done' : 'Pending'),
      escapeCsv(log.summary),
    ]);
    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `GrowNaturals-Call-Logs-${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getRowIconBadge = (log: CallLogRecord) => {
    if (log.direction === 'Missed') {
      return (
        <span className="w-8 h-8 rounded-full bg-[#FAE8EC] text-[#7D263A] flex items-center justify-center shrink-0">
          <PhoneMissed className="w-3.5 h-3.5" />
        </span>
      );
    }
    if (log.direction === 'Incoming') {
      return (
        <span className="w-8 h-8 rounded-full bg-[#DFECFA] text-[#184B8C] flex items-center justify-center shrink-0">
          <PhoneIncoming className="w-3.5 h-3.5" />
        </span>
      );
    }
    return (
      <span className="w-8 h-8 rounded-full bg-[#E2F2E8] text-[#165738] flex items-center justify-center shrink-0">
        <PhoneOutgoing className="w-3.5 h-3.5" />
      </span>
    );
  };

  const getStatusPill = (log: CallLogRecord) => {
    const isOverdue =
      !log.followUpCompleted &&
      Boolean(log.nextFollowUpDate) &&
      log.nextFollowUpDate! < todayStr;
    const isCallbackPending = needsCallbackCheck(log);

    if (log.direction === 'Missed' || log.outcome === 'No Answer') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FAE8EC] text-[#7D263A] border border-[#F2D1D9]">
          Missed
        </span>
      );
    }
    if (isCallbackPending) {
      return (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
            isOverdue
              ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]'
              : 'bg-[#FEF4E2] text-[#B36B00] border-[#FAE2B8]'
          }`}
        >
          {isOverdue ? 'Overdue' : 'Callback Due'}
        </span>
      );
    }
    if (log.outcome === 'Quotation Discussed') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EFEBFB] text-[#42307D] border border-[#DFD8F7]">
          Quoted
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E2F2E8] text-[#165738] border border-[#CBE4D4]">
        {log.outcome === 'Order Confirmed' ? 'Confirmed' : 'Connected'}
      </span>
    );
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    directionFilter !== 'all' ||
    outcomeFilter !== 'all' ||
    dateWindow !== 'all';

  const latestActiveCallDate = useMemo(() => {
    if (callLogs.length === 0) return todayStr;
    const sorted = [...callLogs].sort((a, b) => b.callDate.localeCompare(a.callDate));
    return sorted[0]?.callDate || todayStr;
  }, [callLogs, todayStr]);

  const reminderBuckets = useMemo(() => {
    const overdue: CallLogRecord[] = [];
    const dueToday: CallLogRecord[] = [];
    const upcoming: CallLogRecord[] = [];
    const completed: CallLogRecord[] = [];

    callLogs.forEach(log => {
      const isReminderEntry =
        Boolean(log.nextFollowUpDate) ||
        log.outcome === 'Callback Requested' ||
        log.outcome === 'Follow-up Needed' ||
        log.direction === 'Missed';

      if (!isReminderEntry) return;

      if (log.followUpCompleted) {
        completed.push(log);
        return;
      }

      const targetDate = log.nextFollowUpDate || log.callDate;
      if (targetDate && targetDate < todayStr) {
        overdue.push(log);
      } else if (!log.nextFollowUpDate || targetDate === todayStr) {
        dueToday.push(log);
      } else {
        upcoming.push(log);
      }
    });

    const sortByReminderDate = (a: CallLogRecord, b: CallLogRecord) =>
      (a.nextFollowUpDate || a.callDate).localeCompare(b.nextFollowUpDate || b.callDate);

    overdue.sort(sortByReminderDate);
    dueToday.sort(sortByReminderDate);
    upcoming.sort(sortByReminderDate);
    completed.sort((a, b) =>
      (b.nextFollowUpDate || b.callDate).localeCompare(a.nextFollowUpDate || a.callDate)
    );

    const allDue = [...overdue, ...dueToday, ...upcoming];

    return {
      allDue,
      overdue,
      dueToday,
      upcoming,
      completed,
    };
  }, [callLogs, todayStr]);

  const visibleReminders = useMemo(() => {
    if (reminderTab === 'overdue') return reminderBuckets.overdue;
    if (reminderTab === 'today') return reminderBuckets.dueToday;
    if (reminderTab === 'upcoming') return reminderBuckets.upcoming;
    if (reminderTab === 'completed') return reminderBuckets.completed;
    return reminderBuckets.allDue;
  }, [reminderTab, reminderBuckets]);

  const handleSnoozeReminder = (log: CallLogRecord, addDays: number) => {
    const base = log.nextFollowUpDate && log.nextFollowUpDate >= todayStr
      ? log.nextFollowUpDate
      : todayStr;
    const nextDate = shiftIsoDate(base, addDays);
    updateCallLog(log.id, {
      nextFollowUpDate: nextDate,
      followUpCompleted: false,
    });
  };

  const getReminderDueBadge = (log: CallLogRecord) => {
    if (log.followUpCompleted) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E2F2E8] text-[#165738] border border-[#CBE4D4]">
          <CheckCircle2 className="w-3 h-3" />
          <span>Completed</span>
        </span>
      );
    }
    const targetDate = log.nextFollowUpDate || '';
    if (targetDate && targetDate < todayStr) {
      const diffDays = Math.max(
        1,
        Math.round(
          (new Date(`${todayStr}T00:00:00`).getTime() -
            new Date(`${targetDate}T00:00:00`).getTime()) /
            (1000 * 60 * 60 * 24)
        )
      );
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FAE8EC] text-[#7D263A] border border-[#F2D1D9] tabular-nums">
          Overdue · {diffDays}d ago
        </span>
      );
    }
    if (!targetDate || targetDate === todayStr) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF4E2] text-[#B36B00] border border-[#FAE2B8]">
          Due Today
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#DFECFA] text-[#184B8C] border border-[#CCE0F6] tabular-nums">
        {formatReadableDate(targetDate)}
      </span>
    );
  };

  return (
    <div className="w-full space-y-6 font-sans antialiased text-[#1E2522] pb-20">
      {/* MAIN CONTAINER (MATCHES PROJECT PAGE WARM CARD DESIGN SYSTEM) */}
      <div className="bg-white rounded-[26px] border border-[#EAE5DC] shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px]">
        {/* LEFT MAIN WORKSPACE COLUMN */}
        <div className="p-5 sm:p-6 lg:p-7 space-y-6 min-w-0">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F1EDE5]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentView('dashboard')}
                aria-label="Back to Projects"
                className="w-9 h-9 rounded-xl bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#EAE5DC] text-[#143D2B] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="w-9 h-9 rounded-xl bg-[#DCF0E2] text-[#143D2B] flex items-center justify-center shrink-0">
                <PhoneCall className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold text-[#1E2522]">
                  Call Logs & Phone Register
                </h1>
                <p className="text-xs text-[#6B726E] mt-0.5">
                  Save and track customer, enquiry, nursery vendor, and site crew phone conversations
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredLogs.length === 0}
                className="px-3.5 py-2 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] text-[#3B423D] border border-[#E6DFD3] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingLog(null);
                  setIsModalOpen(true);
                }}
                className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save Call Log</span>
              </button>
            </div>
          </div>

          {/* ROW 1: 4 SIGNATURE PROJECT-STYLE PASTEL KPI CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Card 1: Soft Mint - Total Saved Calls */}
            <button
              type="button"
              onClick={() => {
                setDirectionFilter('all');
                setOutcomeFilter('all');
              }}
              className={`text-left bg-[#DDF0E2] border rounded-[22px] p-4 text-[#163B24] flex items-center gap-3.5 transition-all cursor-pointer hover:shadow-xs ${
                directionFilter === 'all' && outcomeFilter === 'all'
                  ? 'border-[#163B24]/40 ring-1 ring-[#163B24]/15'
                  : 'border-[#CBE4D3]'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
                <PhoneCall className="w-4.5 h-4.5 text-[#1B4D2E]" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#2E573D] block truncate">
                  Saved Calls
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-extrabold text-[#112B1B] tabular-nums leading-none">
                    {stats.total}
                  </span>
                  <span className="text-[11px] font-bold text-[#1E6B3B] tabular-nums truncate">
                    {stats.connectedRate}% conn.
                  </span>
                </div>
              </div>
            </button>

            {/* Card 2: Soft Lavender - Outgoing Calls */}
            <button
              type="button"
              onClick={() => {
                setOutcomeFilter('all');
                setDirectionFilter(prev => (prev === 'Outgoing' ? 'all' : 'Outgoing'));
              }}
              className={`text-left bg-[#EAE4FA] border rounded-[22px] p-4 text-[#28184C] flex items-center gap-3.5 transition-all cursor-pointer hover:shadow-xs ${
                directionFilter === 'Outgoing'
                  ? 'border-[#28184C]/40 ring-1 ring-[#28184C]/15'
                  : 'border-[#DDD4F5]'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
                <PhoneOutgoing className="w-4.5 h-4.5 text-[#4E3596]" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#4B397A] block truncate">
                  Outgoing Calls
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-extrabold text-[#1B0F33] tabular-nums leading-none">
                    {stats.outgoing}
                  </span>
                  <span className="text-[11px] font-bold text-[#4B397A] tabular-nums truncate">
                    {formatDuration(stats.totalMinutes)}
                  </span>
                </div>
              </div>
            </button>

            {/* Card 3: Soft Peach - Callbacks Pending */}
            <button
              type="button"
              onClick={() => {
                setDirectionFilter('all');
                setOutcomeFilter(prev =>
                  prev === 'pending-callback' ? 'all' : 'pending-callback'
                );
              }}
              className={`text-left bg-[#FCEAE1] border rounded-[22px] p-4 text-[#3D1D12] flex items-center gap-3.5 transition-all cursor-pointer hover:shadow-xs ${
                outcomeFilter === 'pending-callback'
                  ? 'border-[#3D1D12]/40 ring-1 ring-[#3D1D12]/15'
                  : 'border-[#F5D8C9]'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
                <Clock className="w-4.5 h-4.5 text-[#7A3B1E]" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#6E3E28] block truncate">
                  Callbacks Pending
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-extrabold text-[#2B150C] tabular-nums leading-none">
                    {stats.pendingCallbacks}
                  </span>
                  <span className="text-[11px] font-bold text-[#6E3E28] tabular-nums truncate">
                    {stats.callbackClearedRate}% cleared
                  </span>
                </div>
              </div>
            </button>

            {/* Card 4: Soft Sky Blue - Incoming & Vendors */}
            <button
              type="button"
              onClick={() => {
                setOutcomeFilter('all');
                setDirectionFilter(prev => (prev === 'Incoming' ? 'all' : 'Incoming'));
              }}
              className={`text-left bg-[#DFECFA] border rounded-[22px] p-4 text-[#0F2942] flex items-center gap-3.5 transition-all cursor-pointer hover:shadow-xs ${
                directionFilter === 'Incoming'
                  ? 'border-[#0F2942]/40 ring-1 ring-[#0F2942]/15'
                  : 'border-[#CCE0F6]'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shrink-0">
                <PhoneIncoming className="w-4.5 h-4.5 text-[#1B4D7E]" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#2E5072] block truncate">
                  Incoming Calls
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-extrabold text-[#0B1E30] tabular-nums leading-none">
                    {stats.incoming}
                  </span>
                  <span className="text-[11px] font-bold text-[#2E5072] tabular-nums truncate">
                    {stats.incomingShareRate}% share
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* ROW 1.5: DEDICATED REMINDER CALL LOG SECTION */}
          <div className="rounded-[22px] border border-[#EAE5DC] bg-[#FAF8F4]/70 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#EFEAE0]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FCEAE1] text-[#7A3B1E] flex items-center justify-center shrink-0">
                  <BellRing className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-extrabold text-[#1E2522]">
                      Reminder Call Log
                    </h2>
                    {reminderBuckets.allDue.length > 0 ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF4E2] text-[#B36B00] border border-[#FAE2B8] tabular-nums">
                        {reminderBuckets.allDue.length} pending
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E2F2E8] text-[#165738] border border-[#CBE4D4]">
                        All clear
                      </span>
                    )}
                    {reminderBuckets.overdue.length > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FAE8EC] text-[#7D263A] border border-[#F2D1D9] tabular-nums">
                        {reminderBuckets.overdue.length} overdue
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B726E] mt-0.5">
                    Scheduled callbacks, missed call follow-ups & client reminders — call, snooze, or mark done
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex items-center gap-1 bg-white p-1 rounded-full border border-[#EAE5DC] overflow-x-auto no-scrollbar max-w-full">
                  {([
                    { id: 'all-due', label: 'All Due', count: reminderBuckets.allDue.length },
                    { id: 'overdue', label: 'Overdue', count: reminderBuckets.overdue.length },
                    { id: 'today', label: 'Today', count: reminderBuckets.dueToday.length },
                    { id: 'upcoming', label: 'Upcoming', count: reminderBuckets.upcoming.length },
                    { id: 'completed', label: 'Done', count: reminderBuckets.completed.length },
                  ] as const).map(tab => {
                    const active = reminderTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setReminderTab(tab.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-black text-white'
                            : 'text-[#4B524E] hover:text-black hover:bg-[#FAF8F4]'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                            active ? 'bg-white/20 text-white' : 'bg-[#F7F3EC] text-[#4B524E]'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingLog(null);
                    setFollowUpFromLog(null);
                    setPresetReminderMode(true);
                    setIsModalOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Reminder</span>
                </button>
              </div>
            </div>

            {visibleReminders.length === 0 ? (
              <div className="p-6 text-center bg-white rounded-2xl border border-dashed border-[#DFD8CC] space-y-2">
                <CalendarClock className="w-5 h-5 text-[#143D2B] mx-auto opacity-75" />
                <p className="text-xs font-semibold text-[#6B726E]">
                  {reminderTab === 'completed'
                    ? 'No completed callback reminders yet.'
                    : reminderTab === 'overdue'
                    ? 'Great job — zero overdue reminder calls!'
                    : reminderTab === 'today'
                    ? 'No callback reminders scheduled for today.'
                    : 'No pending reminder calls in this queue.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {visibleReminders.map(rem => (
                  <div
                    key={`rem-${rem.id}`}
                    className="bg-white border border-[#EAE5DC] hover:border-[#D6CFC2] rounded-[18px] p-3.5 flex flex-col justify-between gap-3 transition-all hover:shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {getRowIconBadge(rem)}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs sm:text-[13px] font-extrabold text-[#1E2522] truncate">
                              {rem.contactName}
                            </span>
                            <span className="text-[10px] font-semibold text-[#5E4B3C] bg-[#F7F3EC] px-2 py-0.5 rounded-full">
                              {rem.contactType}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <a
                              href={`tel:${rem.phone.replace(/\s+/g, '')}`}
                              className="text-[11px] font-mono font-semibold text-[#17593A] hover:underline inline-flex items-center gap-1 tabular-nums"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{rem.phone}</span>
                            </a>
                            <span className="text-[11px] text-[#6B726E]">
                              · {rem.staffMember}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">{getReminderDueBadge(rem)}</div>
                    </div>

                    {rem.summary && (
                      <p className="text-xs text-[#4B524E] leading-relaxed line-clamp-2 bg-[#FAF8F4] px-3 py-2 rounded-xl border border-[#F1EDE5]">
                        {rem.summary}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                      <div className="min-w-0">
                        {rem.linkedRecordId ? (
                          <button
                            type="button"
                            onClick={() => handleOpenRecord(rem.linkedRecordId)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] hover:bg-[#DCF0E2] px-2.5 py-1 rounded-full cursor-pointer max-w-[200px]"
                          >
                            <span className="font-mono shrink-0">{rem.linkedRecordCode}</span>
                            <span className="truncate">{rem.linkedRecordTitle}</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#8A918D]">
                            Logged {formatReadableDate(rem.callDate)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <a
                          href={`tel:${rem.phone.replace(/\s+/g, '')}`}
                          className="px-2.5 py-1 rounded-full bg-[#F7F3EC] hover:bg-[#EFE9DF] border border-[#EAE5DC] text-[11px] font-bold text-[#143D2B] inline-flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" />
                          <span>Call</span>
                        </a>

                        {!rem.followUpCompleted && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLog(null);
                                setPresetReminderMode(false);
                                setFollowUpFromLog(rem);
                                setIsModalOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-[11px] font-bold cursor-pointer"
                            >
                              Log Call
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSnoozeReminder(rem, 1)}
                              title="Reschedule reminder +1 day"
                              className="px-2 py-1 rounded-full bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] text-[10px] font-bold text-[#4B524E] cursor-pointer"
                            >
                              +1d
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSnoozeReminder(rem, 3)}
                              title="Reschedule reminder +3 days"
                              className="px-2 py-1 rounded-full bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] text-[10px] font-bold text-[#4B524E] cursor-pointer"
                            >
                              +3d
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleCallFollowUpComplete(rem.id)}
                          className={`px-2.5 py-1 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                            rem.followUpCompleted
                              ? 'bg-[#FAF8F4] border-[#EAE5DC] text-[#4B524E] hover:text-[#1E2522]'
                              : 'bg-[#E2F2E8] border-[#CBE4D4] text-[#165738] hover:bg-[#D4ECDD]'
                          }`}
                        >
                          {rem.followUpCompleted ? (
                            <>
                              <RotateCcw className="w-3 h-3" />
                              <span>Reopen</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Done</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ROW 2: FILTER BAR & RECENT CALL LOGS REGISTER */}
          <div className="space-y-4">
            {/* Search & Pill Filter Strip */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Warm Sand Direction Tabs matching Project page */}
              <div className="inline-flex items-center gap-1 bg-[#F7F3EC] p-1 rounded-full border border-[#EFE9DF] self-start overflow-x-auto no-scrollbar max-w-full">
                {(['all', 'Outgoing', 'Incoming', 'Missed'] as const).map(dir => {
                  const isActive = directionFilter === dir;
                  const count =
                    dir === 'all'
                      ? stats.total
                      : dir === 'Outgoing'
                      ? stats.outgoing
                      : dir === 'Incoming'
                      ? stats.incoming
                      : stats.missed;
                  return (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => setDirectionFilter(dir)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-black text-white'
                          : 'text-[#4B524E] hover:text-black hover:bg-white/70'
                      }`}
                    >
                      <span>{dir === 'all' ? 'All Calls' : dir}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                          isActive ? 'bg-white/20 text-white' : 'bg-white text-[#4B524E]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search & Selects */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-64 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-[#6B726E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search contact, phone, ENQ/PRJ..."
                    className="w-full pl-9 pr-8 py-2 text-xs bg-[#FAF8F4] border border-[#EAE5DC] rounded-full focus:outline-none focus:border-[#143D2B] text-[#1E2522] placeholder:text-[#8A918D]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B726E] hover:text-[#1E2522] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  value={outcomeFilter}
                  onChange={e => setOutcomeFilter(e.target.value as OutcomeFilter)}
                  className="px-3.5 py-2 text-xs font-semibold bg-[#FAF8F4] border border-[#EAE5DC] rounded-full text-[#1E2522] focus:outline-none focus:border-[#143D2B]"
                >
                  <option value="all">All Outcomes</option>
                  <option value="pending-callback">Callbacks Pending</option>
                  <option value="connected">Connected / Confirmed</option>
                  <option value="commercial">Quotation / Order</option>
                  <option value="missed">Missed / No Answer</option>
                </select>

                <select
                  value={dateWindow}
                  onChange={e => setDateWindow(e.target.value as DateWindowFilter)}
                  className="px-3.5 py-2 text-xs font-semibold bg-[#FAF8F4] border border-[#EAE5DC] rounded-full text-[#1E2522] focus:outline-none focus:border-[#143D2B]"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setDirectionFilter('all');
                      setOutcomeFilter('all');
                      setDateWindow('all');
                    }}
                    className="px-3 py-2 rounded-full text-xs font-bold text-[#143D2B] bg-[#E9F4ED] hover:bg-[#DCF0E2] cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Empty State */}
            {filteredLogs.length === 0 ? (
              <div className="p-10 text-center bg-[#FAF8F4] rounded-2xl border border-dashed border-[#DFD8CC] space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-white border border-[#EAE5DC] text-[#143D2B] flex items-center justify-center mx-auto">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#1E2522]">
                    {callLogs.length === 0 ? 'No call logs saved yet' : 'No matching call logs'}
                  </h3>
                  <p className="text-xs text-[#6B726E] max-w-md mx-auto">
                    {callLogs.length === 0
                      ? 'Keep track of every customer enquiry, quotation discussion, nursery order, and site check-in here.'
                      : 'No call logs match your current filters.'}
                  </p>
                </div>
                <div className="pt-1 flex items-center justify-center gap-2">
                  {callLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setDirectionFilter('all');
                        setOutcomeFilter('all');
                        setDateWindow('all');
                      }}
                      className="px-4 py-1.5 rounded-full bg-white border border-[#EAE5DC] text-[#3B423D] text-xs font-bold cursor-pointer"
                    >
                      Reset Call Filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLog(null);
                      setIsModalOpen(true);
                    }}
                    className="px-4 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save First Call</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Desktop Ledger Table (matching ProjectList All Transactions Table) */}
                <div className="hidden md:block overflow-x-auto no-scrollbar border border-[#EFEAE0] rounded-2xl">
                  <table className="w-full min-w-[720px] text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F4] border-b border-[#EFEAE0] text-[11px] font-bold uppercase tracking-wider text-[#6B726E]">
                        <th className="py-3 px-4">Date & Time</th>
                        <th className="py-3 px-4">Contact & Notes</th>
                        <th className="py-3 px-4">Project / Enquiry</th>
                        <th className="py-3 px-4">Staff / Callback</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EFE7]">
                      {filteredLogs.map(log => {
                        const showFollowUpToggle =
                          needsCallbackCheck(log) || Boolean(log.followUpCompleted);

                        return (
                          <tr
                            key={log.id}
                            className="hover:bg-[#FAF8F4] transition-colors align-middle"
                          >
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="font-mono font-semibold text-[#1E2522] tabular-nums">
                                {formatReadableDate(log.callDate)}
                              </div>
                              <div className="text-[11px] text-[#6B726E] font-mono tabular-nums mt-0.5">
                                {log.callTime} · {formatDuration(log.durationMinutes)}
                              </div>
                            </td>

                            <td className="py-3 px-4 min-w-[220px] max-w-[300px]">
                              <div className="flex items-center gap-2.5">
                                {getRowIconBadge(log)}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-[#1E2522] truncate">
                                      {log.contactName}
                                    </span>
                                    <span className="text-[10px] font-semibold text-[#5E4B3C] bg-[#F7F3EC] px-2 py-0.5 rounded-full shrink-0">
                                      {log.contactType}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <a
                                      href={`tel:${log.phone.replace(/\s+/g, '')}`}
                                      className="text-[11px] font-mono tabular-nums font-semibold text-[#17593A] hover:underline inline-flex items-center gap-1 shrink-0"
                                    >
                                      <Phone className="w-2.5 h-2.5" />
                                      <span>{log.phone}</span>
                                    </a>
                                    {log.summary && (
                                      <span
                                        title={log.summary}
                                        className="text-[11px] text-[#6B726E] truncate"
                                      >
                                        · {log.summary}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3 px-4 min-w-[160px]">
                              {log.linkedRecordId ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenRecord(log.linkedRecordId)}
                                  className="inline-flex items-center gap-1.5 text-left group cursor-pointer max-w-[200px]"
                                >
                                  <span className="font-mono text-[11px] font-bold text-[#17593A] bg-[#E9F4ED] px-2 py-0.5 rounded-md whitespace-nowrap">
                                    {log.linkedRecordCode}
                                  </span>
                                  <span className="text-[#4B524E] group-hover:text-black truncate font-medium">
                                    {log.linkedRecordTitle}
                                  </span>
                                  <ExternalLink className="w-3 h-3 text-[#17593A] shrink-0 opacity-70" />
                                </button>
                              ) : (
                                <span className="text-[11px] font-semibold text-[#5E4B3C] bg-[#F7F3EC] px-2.5 py-0.5 rounded-md whitespace-nowrap">
                                  General Call
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="font-semibold text-[#1E2522]">{log.staffMember}</div>
                              {log.nextFollowUpDate ? (
                                <div
                                  className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                                    log.followUpCompleted
                                      ? 'text-[#165738] line-through'
                                      : log.nextFollowUpDate < todayStr
                                      ? 'text-[#991B1B] font-bold'
                                      : 'text-[#B36B00]'
                                  }`}
                                >
                                  Next: {formatReadableDate(log.nextFollowUpDate)}
                                </div>
                              ) : (
                                <div className="text-[11px] text-[#8A918D] mt-0.5">No callback</div>
                              )}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              {getStatusPill(log)}
                            </td>

                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {showFollowUpToggle && (
                                  <button
                                    type="button"
                                    onClick={() => toggleCallFollowUpComplete(log.id)}
                                    title={
                                      log.followUpCompleted
                                        ? 'Reopen callback'
                                        : 'Mark callback done'
                                    }
                                    className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer ${
                                      log.followUpCompleted
                                        ? 'bg-[#FAF8F4] border-[#EAE5DC] text-[#6B726E] hover:text-[#1E2522]'
                                        : 'bg-[#E2F2E8] border-[#CBE4D4] text-[#165738] hover:bg-[#D4ECDD]'
                                    }`}
                                  >
                                    {log.followUpCompleted ? (
                                      <RotateCcw className="w-3.5 h-3.5" />
                                    ) : (
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                )}
                                <EditActionButton
                                  size="sm"
                                  onClick={() => {
                                    setEditingLog(log);
                                    setIsModalOpen(true);
                                  }}
                                  title="Edit call log"
                                />
                                <DeleteActionButton
                                  size="sm"
                                  onClick={() => setDeleteTarget(log)}
                                  title="Delete call log"
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Responsive Card List (matching ProjectList Petty Cash & Project Cards) */}
                <div className="md:hidden space-y-3">
                  {filteredLogs.map(log => (
                    <div
                      key={log.id}
                      className="bg-[#FAF8F4] border border-[#EAE5DC] p-4 rounded-[18px] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {getRowIconBadge(log)}
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[#1E2522] truncate">
                              {log.contactName}
                            </h3>
                            <div className="text-[11px] text-[#6B726E]">
                              {log.direction} · {log.contactType}
                            </div>
                          </div>
                        </div>
                        {getStatusPill(log)}
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <a
                          href={`tel:${log.phone.replace(/\s+/g, '')}`}
                          className="font-mono tabular-nums font-semibold text-[#17593A] inline-flex items-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{log.phone}</span>
                        </a>
                        <span className="text-[11px] text-[#6B726E] tabular-nums">
                          {formatReadableDate(log.callDate)} · {log.callTime}
                        </span>
                      </div>

                      {log.linkedRecordId && (
                        <button
                          type="button"
                          onClick={() => handleOpenRecord(log.linkedRecordId)}
                          className="text-[11px] font-bold text-[#17593A] bg-white border border-[#EAE5DC] px-2.5 py-1 rounded-full inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>
                            {log.linkedRecordCode} · {log.linkedRecordTitle}
                          </span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}

                      {log.summary && (
                        <p className="text-xs text-[#4B524E] leading-relaxed">{log.summary}</p>
                      )}

                      <div className="pt-2 border-t border-[#EAE5DC] flex items-center justify-between gap-2">
                        <div className="text-[11px] text-[#6B726E]">
                          <span>By {log.staffMember}</span>
                          {log.nextFollowUpDate && (
                            <span className="ml-2 text-[#B36B00] font-semibold">
                              · Next: {formatReadableDate(log.nextFollowUpDate)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleCallFollowUpComplete(log.id)}
                            className="px-2.5 py-1 rounded-full bg-white border border-[#EAE5DC] text-[11px] font-bold text-[#143D2B] cursor-pointer"
                          >
                            {log.followUpCompleted ? 'Reopen' : 'Done'}
                          </button>
                          <EditActionButton
                            size="sm"
                            onClick={() => {
                              setEditingLog(log);
                              setIsModalOpen(true);
                            }}
                            title="Edit call log"
                          />
                          <DeleteActionButton
                            size="sm"
                            onClick={() => setDeleteTarget(log)}
                            title="Delete call log"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Table Footer matching ProjectList */}
                <div className="pt-1 flex items-center justify-between text-[11px] text-[#6B726E] flex-wrap gap-2">
                  <span>
                    Showing <strong className="text-[#1E2522] tabular-nums">{filteredLogs.length}</strong> of{' '}
                    <strong className="text-[#1E2522] tabular-nums">{callLogs.length}</strong> saved calls
                  </span>
                  <span className="font-bold text-[#1E2522]">Grow Naturals Suite</span>
                </div>
              </>
            )}
          </div>

          {/* ROW 3: CALL OVERVIEW ANALYTICS (3 Project-Styled Chart Cards) */}
          <div className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B726E]">
              Call Activity Overview
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Chart 1: Monthly / Weekly Call Volume */}
              <div className="rounded-[22px] border border-[#EAE5DC] bg-[#FAF8F4]/60 p-4 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
                      {chartGranularity === 'monthly' ? 'Monthly Volume' : 'Weekly Volume'}
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-xl font-extrabold text-[#1E2522] tabular-nums">
                        {stats.total}
                      </span>
                      <TrendingUp className="w-3.5 h-3.5 text-[#17593A]" />
                    </div>
                  </div>

                  <div className="inline-flex rounded-full bg-[#F7F3EC] border border-[#EFE9DF] p-0.5 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setChartGranularity('monthly')}
                      className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                        chartGranularity === 'monthly'
                          ? 'bg-black text-white'
                          : 'text-[#4B524E] hover:text-black'
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartGranularity('weekly')}
                      className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                        chartGranularity === 'weekly'
                          ? 'bg-black text-white'
                          : 'text-[#4B524E] hover:text-black'
                      }`}
                    >
                      Weekly
                    </button>
                  </div>
                </div>

                <div className="h-[146px] w-full mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={callVolumeData}
                      margin={{ top: 8, right: 4, left: -26, bottom: 0 }}
                    >
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: '#6B726E' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 10, fill: '#8A918D' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#F1EDE5' }}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #EAE5DC',
                          fontSize: '11px',
                          boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
                        }}
                      />
                      <Bar dataKey="calls" name="Calls" radius={[4, 4, 0, 0]} maxBarSize={14}>
                        {callVolumeData.map((entry, idx) => (
                          <Cell
                            key={`bar-${idx}`}
                            fill={entry.isHighlight ? '#143D2B' : '#E2DDD3'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 2: Weekly Talk Time */}
              <div className="rounded-[22px] border border-[#EAE5DC] bg-[#FAF8F4]/60 p-4 flex flex-col justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
                    Total Talk Time
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xl font-extrabold text-[#1E2522] tabular-nums">
                      {formatDuration(stats.totalMinutes)}
                    </span>
                    <TrendingUp className="w-3.5 h-3.5 text-[#17593A]" />
                  </div>
                </div>

                <div className="h-[146px] w-full mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={talkActivityData}
                      margin={{ top: 10, right: 8, left: -24, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="callTalkGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2F855A" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#2F855A" stopOpacity={0.04} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECE7DD" />
                      <XAxis
                        dataKey="day"
                        tick={{ fontSize: 10, fill: '#6B726E' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 10, fill: '#8A918D' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value) => [`${Number(value ?? 0)} min`, 'Talk Time']}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #EAE5DC',
                          fontSize: '11px',
                          boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="minutes"
                        stroke="#17593A"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#callTalkGradient)"
                        dot={{ r: 3, fill: '#143D2B', strokeWidth: 0 }}
                        activeDot={{ r: 5, fill: '#143D2B' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 3: Contact Breakdown Donut */}
              <div className="rounded-[22px] border border-[#EAE5DC] bg-[#FAF8F4]/60 p-4 flex flex-col justify-between">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B726E] block">
                      Contact Breakdown
                    </span>
                    <div className="text-xl font-extrabold text-[#1E2522] tabular-nums mt-0.5">
                      {stats.pendingCallbacks} pending
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#7D263A] tabular-nums">
                    {stats.missed} missed
                  </span>
                </div>

                <div className="h-[110px] w-full mt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdownData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={30}
                        outerRadius={46}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {categoryBreakdownData.map((entry, idx) => (
                          <Cell key={`slice-${idx}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name, item) =>
                          item?.payload?.isPlaceholder
                            ? [0, String(name ?? '')]
                            : [Number(val ?? 0), String(name ?? '')]
                        }
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #EAE5DC',
                          fontSize: '11px',
                          boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2">
                  {categoryBreakdownData.map(item => (
                    <div key={item.name} className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-[#4B524E] truncate">{item.name}</span>
                      </div>
                      <span className="font-bold text-[#1E2522] tabular-nums ml-1">
                        {item.isPlaceholder ? 0 : item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR: DAILY CALL & CALLBACK CALENDAR TIMELINE */}
        <aside className="border-t xl:border-t-0 xl:border-l border-[#EAE5DC] bg-[#FAF8F4]/40 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            {/* Calendar Header */}
            <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#EFEAE0]">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B726E]">
                  <CalendarIcon className="w-3.5 h-3.5 text-[#143D2B]" />
                  <span>Call Schedule</span>
                </div>
                <h2 className="text-base font-extrabold text-[#1E2522] mt-1">
                  {formatLongDayHeader(selectedCalendarDate)}
                </h2>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCalendarDate(prev => shiftIsoDate(prev, -1))}
                  aria-label="Previous day"
                  className="w-7 h-7 rounded-full border border-[#EAE5DC] bg-white hover:bg-[#F7F3EC] text-[#3B423D] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCalendarDate(todayStr)}
                  className={`px-2.5 h-7 rounded-full border text-[10px] font-bold cursor-pointer ${
                    selectedCalendarDate === todayStr
                      ? 'bg-black border-black text-white'
                      : 'bg-white border-[#EAE5DC] text-[#3B423D] hover:bg-[#F7F3EC]'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCalendarDate(prev => shiftIsoDate(prev, 1))}
                  aria-label="Next day"
                  className="w-7 h-7 rounded-full border border-[#EAE5DC] bg-white hover:bg-[#F7F3EC] text-[#3B423D] flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {totalDayEvents === 0 && (
              <div className="mt-3 p-3 rounded-2xl bg-white border border-[#EAE5DC] flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#6B726E]">No calls on this day</span>
                {callLogs.length > 0 && latestActiveCallDate !== selectedCalendarDate ? (
                  <button
                    type="button"
                    onClick={() => setSelectedCalendarDate(latestActiveCallDate)}
                    className="text-[11px] font-bold text-[#143D2B] hover:underline cursor-pointer shrink-0"
                  >
                    Latest ({formatReadableDate(latestActiveCallDate)})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLog(null);
                      setIsModalOpen(true);
                    }}
                    className="text-[11px] font-bold text-[#143D2B] hover:underline cursor-pointer shrink-0"
                  >
                    + Save Call
                  </button>
                )}
              </div>
            )}

            {/* Hourly Time Rail */}
            <div className="mt-4 divide-y divide-[#EFEAE0]">
              {CALENDAR_HOURS.map(hour24 => {
                const { num, period } = formatHourLabel(hour24);
                const events = calendarEventsByHour.get(hour24) || [];

                return (
                  <div
                    key={hour24}
                    className="flex items-start gap-3 py-2.5 min-h-[46px]"
                  >
                    <div className="w-8 shrink-0 text-right leading-tight pt-0.5">
                      <div className="text-[11px] font-bold text-[#4B524E] tabular-nums">
                        {num}
                      </div>
                      <div className="text-[9px] font-bold uppercase text-[#8A918D]">
                        {period}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      {events.map(ev => {
                        const toneClasses =
                          ev.tone === 'peach'
                            ? 'bg-[#FCEAE1] border-l-[3px] border-[#B45309] text-[#3D1D12]'
                            : ev.tone === 'sky'
                            ? 'bg-[#DFECFA] border-l-[3px] border-[#1B4D7E] text-[#0F2942]'
                            : 'bg-[#DDF0E2] border-l-[3px] border-[#143D2B] text-[#163B24]';

                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              setEditingLog(ev.log);
                              setIsModalOpen(true);
                            }}
                            className={`w-full text-left rounded-xl px-2.5 py-2 transition-opacity hover:opacity-90 cursor-pointer ${toneClasses}`}
                          >
                            <div className="text-[11px] font-bold truncate">{ev.title}</div>
                            <div className="text-[10px] opacity-80 mt-0.5 truncate">
                              {ev.timeRange}
                            </div>
                            <div className="text-[10px] opacity-75 truncate mt-0.5">
                              {ev.subtitle}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[#EFEAE0]">
            <button
              type="button"
              onClick={() => {
                setEditingLog(null);
                setIsModalOpen(true);
              }}
              className="w-full py-2.5 px-4 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save New Call Log</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Save / Edit Call Log Modal */}
      <LogCallModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingLog(null);
          setPresetReminderMode(false);
          setFollowUpFromLog(null);
        }}
        editingLog={editingLog}
        presetReminderMode={presetReminderMode}
        followUpFromLog={followUpFromLog}
        onSaved={() => {
          if (followUpFromLog && !followUpFromLog.followUpCompleted) {
            toggleCallFollowUpComplete(followUpFromLog.id);
          }
        }}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <AdaptiveModalShell
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          title="Delete Call Log?"
          subtitle={`${deleteTarget.contactName} (${deleteTarget.phone}) · ${deleteTarget.callDate}`}
          icon={<Trash2 className="w-4 h-4 text-[#7D263A]" />}
          defaultMode="single"
          popupWidth="max-w-md"
          hideHeaderControls
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#3B423D] bg-[#F7F3EC] border border-[#EAE5DC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCallLog(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-full text-xs font-bold text-white bg-[#9F1239] hover:bg-[#881337] cursor-pointer"
              >
                Delete Log
              </button>
            </div>
          }
        >
          <p className="text-xs text-[#4B524E] leading-relaxed">
            Are you sure you want to permanently remove this saved call record? This action cannot be undone.
          </p>
        </AdaptiveModalShell>
      )}
    </div>
  );
};
