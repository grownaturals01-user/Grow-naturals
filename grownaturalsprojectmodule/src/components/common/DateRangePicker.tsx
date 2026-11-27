import React, { useState, useRef, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  RotateCcw,
  Check,
  CalendarDays
} from 'lucide-react';

export interface DateRange {
  startDate: string; // 'YYYY-MM-DD' or ''
  endDate: string;   // 'YYYY-MM-DD' or ''
}

export type DateRangePreset =
  | 'all'
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'last30'
  | 'last6Months'
  | 'thisMonth'
  | 'lastMonth'
  | 'quarter'
  | 'month'
  | 'custom';

interface DateRangePickerProps {
  dateRange: DateRange;
  onChange: (range: DateRange, preset?: DateRangePreset) => void;
  className?: string;
  minDate?: string;
  maxDate?: string;
  totalMatchingCount?: number;
  variant?: 'default' | 'warm';
  defaultTab?: 'presets' | 'months' | 'custom';
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  dateRange,
  onChange,
  className = '',
  minDate,
  maxDate,
  totalMatchingCount,
  variant = 'default',
  defaultTab = 'presets',
}) => {
  const getReferenceDate = () => {
    const now = new Date();
    return now.getFullYear() >= 2026 ? now : new Date(2026, 10, 14);
  };

  const refDate = getReferenceDate();

  const [isOpen, setIsOpen] = useState(false);
  const [activePreset, setActivePreset] = useState<DateRangePreset>('all');
  const [activeTab, setActiveTab] = useState<'presets' | 'months' | 'custom'>(defaultTab);
  const [pickerYear, setPickerYear] = useState<number>(refDate.getFullYear());
  const [tempStart, setTempStart] = useState(dateRange.startDate);
  const [tempEnd, setTempEnd] = useState(dateRange.endDate);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync internal inputs when prop changes externally
  useEffect(() => {
    setTempStart(dateRange.startDate);
    setTempEnd(dateRange.endDate);
    if (!dateRange.startDate && !dateRange.endDate) {
      setActivePreset('all');
    } else if (dateRange.startDate) {
      const yr = Number(dateRange.startDate.slice(0, 4));
      if (!isNaN(yr) && yr > 2000) {
        setPickerYear(yr);
      }
    }
  }, [dateRange.startDate, dateRange.endDate]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const formatDateYMD = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const thisMonthName = refDate.toLocaleDateString('en-US', { month: 'short' });
  const lastMonthName = new Date(refDate.getFullYear(), refDate.getMonth() - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
  });

  const applyPreset = (preset: DateRangePreset) => {
    setActivePreset(preset);
    const ref = getReferenceDate();

    if (preset === 'all') {
      onChange({ startDate: '', endDate: '' }, 'all');
      setTempStart('');
      setTempEnd('');
      setIsOpen(false);
      return;
    }

    if (preset === 'today') {
      const todayStr = formatDateYMD(ref);
      onChange({ startDate: todayStr, endDate: todayStr }, 'today');
      setTempStart(todayStr);
      setTempEnd(todayStr);
      setIsOpen(false);
      return;
    }

    if (preset === 'yesterday') {
      const y = new Date(ref);
      y.setDate(y.getDate() - 1);
      const yStr = formatDateYMD(y);
      onChange({ startDate: yStr, endDate: yStr }, 'yesterday');
      setTempStart(yStr);
      setTempEnd(yStr);
      setIsOpen(false);
      return;
    }

    if (preset === 'last7') {
      const start = new Date(ref);
      start.setDate(start.getDate() - 6);
      const sStr = formatDateYMD(start);
      const eStr = formatDateYMD(ref);
      onChange({ startDate: sStr, endDate: eStr }, 'last7');
      setTempStart(sStr);
      setTempEnd(eStr);
      setIsOpen(false);
      return;
    }

    if (preset === 'last30') {
      const start = new Date(ref);
      start.setDate(start.getDate() - 29);
      const sStr = formatDateYMD(start);
      const eStr = formatDateYMD(ref);
      onChange({ startDate: sStr, endDate: eStr }, 'last30');
      setTempStart(sStr);
      setTempEnd(eStr);
      setIsOpen(false);
      return;
    }

    if (preset === 'last6Months') {
      const start = new Date(ref.getFullYear(), ref.getMonth() - 5, 1);
      const end = new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
      const sStr = formatDateYMD(start);
      const eStr = formatDateYMD(end);
      onChange({ startDate: sStr, endDate: eStr }, 'last6Months');
      setTempStart(sStr);
      setTempEnd(eStr);
      setIsOpen(false);
      return;
    }

    if (preset === 'thisMonth') {
      const start = new Date(ref.getFullYear(), ref.getMonth(), 1);
      const end = new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
      const sStr = formatDateYMD(start);
      const eStr = formatDateYMD(end);
      onChange({ startDate: sStr, endDate: eStr }, 'thisMonth');
      setTempStart(sStr);
      setTempEnd(eStr);
      setIsOpen(false);
      return;
    }

    if (preset === 'lastMonth') {
      const start = new Date(ref.getFullYear(), ref.getMonth() - 1, 1);
      const end = new Date(ref.getFullYear(), ref.getMonth(), 0);
      const sStr = formatDateYMD(start);
      const eStr = formatDateYMD(end);
      onChange({ startDate: sStr, endDate: eStr }, 'lastMonth');
      setTempStart(sStr);
      setTempEnd(eStr);
      setIsOpen(false);
      return;
    }
  };

  const applySpecificMonth = (year: number, monthIndex: number) => {
    const start = new Date(year, monthIndex, 1);
    const end = new Date(year, monthIndex + 1, 0);
    const sStr = formatDateYMD(start);
    const eStr = formatDateYMD(end);
    setActivePreset('month');
    setTempStart(sStr);
    setTempEnd(eStr);
    onChange({ startDate: sStr, endDate: eStr }, 'month');
    setIsOpen(false);
  };

  const applyQuarter = (year: number, quarter: 1 | 2 | 3 | 4) => {
    const startMonth = (quarter - 1) * 3;
    const start = new Date(year, startMonth, 1);
    const end = new Date(year, startMonth + 3, 0);
    const sStr = formatDateYMD(start);
    const eStr = formatDateYMD(end);
    setActivePreset('quarter');
    setTempStart(sStr);
    setTempEnd(eStr);
    onChange({ startDate: sStr, endDate: eStr }, 'quarter');
    setIsOpen(false);
  };

  const handleApplyCustom = () => {
    setActivePreset('custom');
    onChange({ startDate: tempStart, endDate: tempEnd }, 'custom');
    setIsOpen(false);
  };

  const handleReset = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setActivePreset('all');
    setTempStart('');
    setTempEnd('');
    onChange({ startDate: '', endDate: '' }, 'all');
    setIsOpen(false);
  };

  // Human-readable summary label
  const formatDisplayDate = (dStr: string) => {
    if (!dStr) return '';
    try {
      const [y, m, d] = dStr.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dStr;
    }
  };

  const detectPeriodBadge = (): { label: string; isQuarterOrMonth: boolean } | null => {
    const { startDate, endDate } = dateRange;
    if (!startDate || !endDate) return null;
    const [sy, sm, sd] = startDate.split('-').map(Number);
    const [ey, em, ed] = endDate.split('-').map(Number);
    if (!sy || !sm || !sd || !ey || !em || !ed) return null;

    const lastDayOfEndMonth = new Date(ey, em, 0).getDate();
    if (sy === ey && sd === 1 && ed === lastDayOfEndMonth) {
      if (sm === em) {
        return { label: `${FULL_MONTH_NAMES[sm - 1]} ${sy}`, isQuarterOrMonth: true };
      }
      if (sm === 1 && em === 3) return { label: `Q1 ${sy} (Jan – Mar)`, isQuarterOrMonth: true };
      if (sm === 4 && em === 6) return { label: `Q2 ${sy} (Apr – Jun)`, isQuarterOrMonth: true };
      if (sm === 7 && em === 9) return { label: `Q3 ${sy} (Jul – Sep)`, isQuarterOrMonth: true };
      if (sm === 10 && em === 12) return { label: `Q4 ${sy} (Oct – Dec)`, isQuarterOrMonth: true };
      if (sm === 1 && em === 12) return { label: `Full Year ${sy}`, isQuarterOrMonth: true };
    }
    return null;
  };

  const getRangeLabel = () => {
    if (!dateRange.startDate && !dateRange.endDate) {
      return 'All Dates Recorded';
    }
    const detected = detectPeriodBadge();
    if (detected) return detected.label;

    if (dateRange.startDate && dateRange.endDate) {
      if (dateRange.startDate === dateRange.endDate) {
        return formatDisplayDate(dateRange.startDate);
      }
      return `${formatDisplayDate(dateRange.startDate)} – ${formatDisplayDate(dateRange.endDate)}`;
    }
    if (dateRange.startDate) {
      return `From ${formatDisplayDate(dateRange.startDate)}`;
    }
    return `Up to ${formatDisplayDate(dateRange.endDate)}`;
  };

  const isFiltering = Boolean(dateRange.startDate || dateRange.endDate);

  // Compute number of days in range
  const calculateDays = () => {
    if (!dateRange.startDate || !dateRange.endDate) return null;
    const s = new Date(dateRange.startDate).getTime();
    const e = new Date(dateRange.endDate).getTime();
    if (isNaN(s) || isNaN(e) || e < s) return null;
    const days = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
    return `${days} ${days === 1 ? 'day' : 'days'}`;
  };

  const daysLabel = calculateDays();

  const isMonthSelected = (year: number, monthIndex: number) => {
    const start = formatDateYMD(new Date(year, monthIndex, 1));
    const end = formatDateYMD(new Date(year, monthIndex + 1, 0));
    return dateRange.startDate === start && dateRange.endDate === end;
  };

  const isQuarterSelected = (year: number, quarter: 1 | 2 | 3 | 4) => {
    const sm = (quarter - 1) * 3;
    const start = formatDateYMD(new Date(year, sm, 1));
    const end = formatDateYMD(new Date(year, sm + 3, 0));
    return dateRange.startDate === start && dateRange.endDate === end;
  };

  const isWarm = variant === 'warm';

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer ${
          isOpen
            ? isWarm
              ? 'bg-black text-white border-black shadow-sm'
              : 'bg-[#111827] text-white border-[#111827] ring-2 ring-blue-500/50 shadow-sm'
            : isFiltering
            ? isWarm
              ? 'bg-black text-white border-black shadow-2xs'
              : 'bg-neutral-900 text-white border-neutral-900 shadow-2xs'
            : isWarm
            ? 'bg-white hover:bg-[#FCF9F3] border-[#E7DEC9] text-[#1E1A16] shadow-2xs'
            : 'bg-white hover:bg-neutral-50 border-neutral-200/90 text-neutral-800 shadow-2xs'
        }`}
      >
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
            isOpen || isFiltering
              ? 'bg-white/20 text-white'
              : isWarm
              ? 'bg-[#FCF9F3] text-[#5A4735] border border-[#E7DEC9]'
              : 'bg-neutral-100 text-neutral-700'
          }`}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
        </div>

        <div className="text-left flex flex-col justify-center">
          <span
            className={`text-[9px] uppercase tracking-wider block leading-none font-bold ${
              isOpen || isFiltering ? 'text-neutral-300' : isWarm ? 'text-[#8B6F52]' : 'text-neutral-400'
            }`}
          >
            Timeframe
          </span>
          <span className="font-bold text-xs truncate max-w-[190px] sm:max-w-[240px] leading-tight mt-0.5">
            {getRangeLabel()}
          </span>
        </div>

        {daysLabel && (
          <span
            className={`hidden sm:inline-block text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
              isOpen || isFiltering
                ? 'bg-white/20 text-white'
                : isWarm
                ? 'bg-[#FCF9F3] text-[#5A4735]'
                : 'bg-neutral-100 text-neutral-700'
            }`}
          >
            {daysLabel}
          </span>
        )}

        {isFiltering ? (
          <span
            role="button"
            tabIndex={0}
            onClick={handleReset}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
                handleReset(e as any);
              }
            }}
            className="w-5 h-5 rounded-full hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors ml-1 cursor-pointer"
            title="Clear date filter"
          >
            <X className="w-3 h-3" />
          </span>
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${
              isOpen ? 'rotate-180 text-white' : isWarm ? 'text-[#8B6F52]' : 'text-neutral-400'
            }`}
          />
        )}
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute top-full mt-2.5 left-0 sm:right-auto z-40 w-[320px] sm:w-[390px] bg-white rounded-[24px] p-4 shadow-[0_20px_50px_rgba(34,31,24,0.14)] border border-[#E7DEC9]">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#EFE7DA]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-[#FCF9F3] text-[#6B4E1B] border border-[#E7DEC9] flex items-center justify-center font-bold">
                <CalendarDays className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-extrabold text-[#1E1A16]">Select Period or Date Range</span>
            </div>
            {isFiltering && (
              <button
                type="button"
                onClick={handleReset}
                className="text-[11px] font-bold text-[#A93226] hover:underline flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Section Switcher Tabs: Presets | Months & Quarters | Custom */}
          <div className="grid grid-cols-3 gap-1 bg-[#FCF9F3] p-1 rounded-full border border-[#EFE7DA] mt-3">
            {[
              { id: 'presets', label: 'Presets' },
              { id: 'months', label: 'Months / Qtr' },
              { id: 'custom', label: 'Custom' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as 'presets' | 'months' | 'custom')}
                className={`py-1 px-2 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-black text-white'
                    : 'text-[#5A4735] hover:text-[#1E1A16]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'presets' && (
            <div className="pt-3 space-y-3">
              <div>
                <span className="text-[10px] font-bold text-[#8B6F52] uppercase tracking-wider block mb-2">
                  Quick Presets
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyPreset('all')}
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold text-left transition-all flex items-center justify-between cursor-pointer ${
                      activePreset === 'all' && !isFiltering
                        ? 'bg-black text-white shadow-2xs'
                        : 'bg-[#FCF9F3] hover:bg-[#F5EFE3] text-[#1E1A16] border border-[#E7DEC9]'
                    }`}
                  >
                    <span>All Dates</span>
                    {!isFiltering && <Check className="w-3 h-3" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => applyPreset('last6Months')}
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold text-left transition-all flex items-center justify-between cursor-pointer ${
                      activePreset === 'last6Months'
                        ? 'bg-black text-white shadow-2xs'
                        : 'bg-[#FCF9F3] hover:bg-[#F5EFE3] text-[#1E1A16] border border-[#E7DEC9]'
                    }`}
                  >
                    <span>Last 6 Months</span>
                    {activePreset === 'last6Months' && <Check className="w-3 h-3" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => applyPreset('thisMonth')}
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold text-left transition-all flex items-center justify-between cursor-pointer ${
                      activePreset === 'thisMonth'
                        ? 'bg-black text-white shadow-2xs'
                        : 'bg-[#FCF9F3] hover:bg-[#F5EFE3] text-[#1E1A16] border border-[#E7DEC9]'
                    }`}
                  >
                    <span>This Month ({thisMonthName})</span>
                    {activePreset === 'thisMonth' && <Check className="w-3 h-3" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => applyPreset('lastMonth')}
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold text-left transition-all flex items-center justify-between cursor-pointer ${
                      activePreset === 'lastMonth'
                        ? 'bg-black text-white shadow-2xs'
                        : 'bg-[#FCF9F3] hover:bg-[#F5EFE3] text-[#1E1A16] border border-[#E7DEC9]'
                    }`}
                  >
                    <span>Last Month ({lastMonthName})</span>
                    {activePreset === 'lastMonth' && <Check className="w-3 h-3" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => applyPreset('last30')}
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold text-left transition-all flex items-center justify-between cursor-pointer ${
                      activePreset === 'last30'
                        ? 'bg-black text-white shadow-2xs'
                        : 'bg-[#FCF9F3] hover:bg-[#F5EFE3] text-[#1E1A16] border border-[#E7DEC9]'
                    }`}
                  >
                    <span>Last 30 Days</span>
                    {activePreset === 'last30' && <Check className="w-3 h-3" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => applyPreset('last7')}
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-semibold text-left transition-all flex items-center justify-between cursor-pointer ${
                      activePreset === 'last7'
                        ? 'bg-black text-white shadow-2xs'
                        : 'bg-[#FCF9F3] hover:bg-[#F5EFE3] text-[#1E1A16] border border-[#E7DEC9]'
                    }`}
                  >
                    <span>Last 7 Days</span>
                    {activePreset === 'last7' && <Check className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-[#EFE7DA]">
                <span className="text-[10px] font-bold text-[#8B6F52] uppercase tracking-wider block mb-2">
                  Quarters ({pickerYear})
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {([1, 2, 3, 4] as const).map(q => {
                    const selected = isQuarterSelected(pickerYear, q);
                    return (
                      <button
                        key={q}
                        type="button"
                        onClick={() => applyQuarter(pickerYear, q)}
                        className={`py-1.5 px-2 rounded-xl text-xs font-bold text-center transition-all cursor-pointer ${
                          selected
                            ? 'bg-black text-white'
                            : 'bg-[#FCF9F3] hover:bg-[#F5EFE3] text-[#5A4735] border border-[#E7DEC9]'
                        }`}
                      >
                        Q{q}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'months' && (
            <div className="pt-3 space-y-3">
              {/* Year Switcher */}
              <div className="flex items-center justify-between bg-[#FCF9F3] px-3 py-1.5 rounded-xl border border-[#E7DEC9]">
                <button
                  type="button"
                  onClick={() => setPickerYear(y => y - 1)}
                  className="p-1 text-[#5A4735] hover:text-[#1E1A16] rounded-lg hover:bg-white cursor-pointer"
                  aria-label="Previous year"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-extrabold text-[#1E1A16] tabular-nums">{pickerYear}</span>
                <button
                  type="button"
                  onClick={() => setPickerYear(y => y + 1)}
                  className="p-1 text-[#5A4735] hover:text-[#1E1A16] rounded-lg hover:bg-white cursor-pointer"
                  aria-label="Next year"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Quarters Row */}
              <div>
                <span className="text-[10px] font-bold text-[#8B6F52] uppercase tracking-wider block mb-1.5">
                  By Quarter
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {([
                    { q: 1 as const, sub: 'Jan–Mar' },
                    { q: 2 as const, sub: 'Apr–Jun' },
                    { q: 3 as const, sub: 'Jul–Sep' },
                    { q: 4 as const, sub: 'Oct–Dec' },
                  ]).map(({ q, sub }) => {
                    const selected = isQuarterSelected(pickerYear, q);
                    return (
                      <button
                        key={q}
                        type="button"
                        onClick={() => applyQuarter(pickerYear, q)}
                        className={`py-1.5 px-2 rounded-xl text-center transition-all cursor-pointer border ${
                          selected
                            ? 'bg-black text-white border-black'
                            : 'bg-[#FCF9F3] hover:bg-[#F5EFE3] text-[#1E1A16] border-[#E7DEC9]'
                        }`}
                      >
                        <div className="text-xs font-extrabold">Q{q}</div>
                        <div className={`text-[10px] ${selected ? 'text-neutral-300' : 'text-[#8B6F52]'}`}>
                          {sub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Months Grid */}
              <div>
                <span className="text-[10px] font-bold text-[#8B6F52] uppercase tracking-wider block mb-1.5">
                  By Specific Month
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {MONTH_NAMES.map((mName, idx) => {
                    const selected = isMonthSelected(pickerYear, idx);
                    return (
                      <button
                        key={mName}
                        type="button"
                        onClick={() => applySpecificMonth(pickerYear, idx)}
                        className={`py-2 px-2 rounded-xl text-xs font-bold text-center transition-all cursor-pointer border ${
                          selected
                            ? 'bg-black text-white border-black'
                            : 'bg-white hover:bg-[#FCF9F3] text-[#2A241E] border-[#E7DEC9]'
                        }`}
                      >
                        {mName}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'custom' && (
            <div className="pt-3 space-y-3">
              <span className="text-[10px] font-bold text-[#8B6F52] uppercase tracking-wider block">
                Custom Date Range
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-[#5A4735] block mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={tempStart}
                    min={minDate}
                    max={maxDate}
                    onChange={e => {
                      setTempStart(e.target.value);
                      setActivePreset('custom');
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E7DEC9] rounded-xl bg-[#FCF9F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#221F18]/15 focus:border-black"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#5A4735] block mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={tempEnd}
                    min={tempStart || minDate}
                    max={maxDate}
                    onChange={e => {
                      setTempEnd(e.target.value);
                      setActivePreset('custom');
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E7DEC9] rounded-xl bg-[#FCF9F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#221F18]/15 focus:border-black"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-[#8B6F52] font-medium">
                  {totalMatchingCount !== undefined && `${totalMatchingCount} records in scope`}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#5A4735] hover:text-[#1E1A16] rounded-full transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyCustom}
                    disabled={!tempStart && !tempEnd}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-black hover:bg-[#1E1E1E] disabled:opacity-50 rounded-full shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Apply</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

