import React from 'react';
import { CheckCircle2, FileText, X } from 'lucide-react';

export interface BrochureUploadedNotice {
  title: string;
  detail: string;
}

interface BrochureUploadToastProps {
  notice: BrochureUploadedNotice | null;
  onClose: () => void;
}

export const BrochureUploadToast: React.FC<BrochureUploadToastProps> = ({
  notice,
  onClose,
}) => {
  if (!notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 right-4 z-[90] w-[calc(100vw-2rem)] max-w-sm bg-white border border-emerald-200 rounded-2xl shadow-xl p-3.5 flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-200"
    >
      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
        <CheckCircle2 className="w-5 h-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-extrabold text-[#142a1e] flex items-center gap-1.5">
          <span>{notice.title}</span>
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-1.5 py-0.5 tabular-nums">
            100%
          </span>
        </div>
        {notice.detail && (
          <div className="text-[11px] font-medium text-[#57534e] mt-0.5 truncate flex items-center gap-1">
            <FileText className="w-3 h-3 text-[#78716c] shrink-0" />
            <span className="truncate">{notice.detail}</span>
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close notification"
        className="p-1 rounded-full text-[#6b655e] hover:text-[#111115] hover:bg-[#faf7f2] shrink-0 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

interface BrochureUploadProgressBarProps {
  percent: number | null;
  label?: string | null;
  compact?: boolean;
}

export const BrochureUploadProgressBar: React.FC<BrochureUploadProgressBarProps> = ({
  percent,
  label,
  compact = false,
}) => {
  if (percent === null) return null;
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  const isComplete = clamped >= 100;

  return (
    <div
      className={`w-full rounded-[20px] border transition-colors ${
        compact ? 'p-2.5' : 'p-3.5'
      } ${
        isComplete
          ? 'bg-[#e9f7ee] border-[#c5e8d1]'
          : 'bg-[#fdfbf8] border-[#f0e0be]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
        <span
          className={`font-bold truncate ${
            isComplete ? 'text-[#165e3b]' : 'text-[#5e481b]'
          }`}
        >
          {label || (isComplete ? 'Brochure upload complete' : 'Uploading brochure...')}
        </span>
        <span
          className={`font-extrabold tabular-nums shrink-0 ${
            isComplete ? 'text-[#165e3b]' : 'text-[#111115]'
          }`}
        >
          {clamped}%
        </span>
      </div>
      <div className="w-full h-2.5 rounded-full bg-white/90 border border-[#ebe4d8] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-200 ${
            isComplete ? 'bg-emerald-600' : 'bg-[#111115]'
          }`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};
