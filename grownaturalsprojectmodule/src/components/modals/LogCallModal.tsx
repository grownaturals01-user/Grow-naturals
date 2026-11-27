import React, { useState, useEffect, useMemo } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import {
  CallContactType,
  CallDirection,
  CallLogRecord,
  CallOutcome,
} from '../../types/landscaping';
import {
  PhoneOutgoing,
  PhoneIncoming,
  PhoneMissed,
  PhoneCall,
  Calendar,
  Clock,
  User,
  Link2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface LogCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingLog?: CallLogRecord | null;
  initialLinkedRecordId?: string;
  presetReminderMode?: boolean;
  followUpFromLog?: CallLogRecord | null;
  onSaved?: (logId: string) => void;
}

const CONTACT_TYPES: CallContactType[] = [
  'Client',
  'Enquiry Lead',
  'Vendor / Nursery',
  'Site Crew',
  'Architect',
  'Other',
];

const CALL_OUTCOMES: CallOutcome[] = [
  'Connected',
  'Follow-up Needed',
  'Callback Requested',
  'Quotation Discussed',
  'Order Confirmed',
  'No Answer',
  'Voicemail',
];

const addDaysOffset = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export const LogCallModal: React.FC<LogCallModalProps> = ({
  isOpen,
  onClose,
  editingLog = null,
  initialLinkedRecordId = '',
  presetReminderMode = false,
  followUpFromLog = null,
  onSaved,
}) => {
  const { projects, addCallLog, updateCallLog } = useProjects();

  const todayStr = new Date().toISOString().split('T')[0];
  const currentTimeStr = new Date().toTimeString().slice(0, 5);

  const [direction, setDirection] = useState<CallDirection>('Outgoing');
  const [contactType, setContactType] = useState<CallContactType>('Enquiry Lead');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [callDate, setCallDate] = useState(todayStr);
  const [callTime, setCallTime] = useState(currentTimeStr);
  const [durationMinutes, setDurationMinutes] = useState<string>('5');
  const [outcome, setOutcome] = useState<CallOutcome>('Connected');
  const [staffMember, setStaffMember] = useState('S. Vignesh');
  const [linkedRecordId, setLinkedRecordId] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [summary, setSummary] = useState('');
  const [syncToFollowUp, setSyncToFollowUp] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const linkableRecords = useMemo(() => {
    return projects.map(p => ({
      id: p.id,
      code: p.isConvertedToProject ? p.convertedProjectId || p.code : p.code,
      title: p.title,
      clientName: p.step1Enquiry?.clientName || '',
      phone: p.step1Enquiry?.phone || '',
      isProject: Boolean(p.isConvertedToProject && p.recordType !== 'enquiry'),
    }));
  }, [projects]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');

    if (editingLog) {
      setDirection(editingLog.direction);
      setContactType(editingLog.contactType);
      setContactName(editingLog.contactName);
      setPhone(editingLog.phone);
      setCallDate(editingLog.callDate);
      setCallTime(editingLog.callTime || '10:00');
      setDurationMinutes(String(editingLog.durationMinutes ?? 0));
      setOutcome(editingLog.outcome);
      setStaffMember(editingLog.staffMember || 'S. Vignesh');
      setLinkedRecordId(editingLog.linkedRecordId || '');
      setNextFollowUpDate(editingLog.nextFollowUpDate || '');
      setSummary(editingLog.summary || '');
      setSyncToFollowUp(false);
    } else {
      setDirection('Outgoing');
      setCallDate(new Date().toISOString().split('T')[0]);
      setCallTime(new Date().toTimeString().slice(0, 5));
      setDurationMinutes(presetReminderMode ? '0' : '5');
      setOutcome(presetReminderMode ? 'Callback Requested' : 'Connected');
      setStaffMember(followUpFromLog?.staffMember || 'S. Vignesh');
      setNextFollowUpDate(presetReminderMode ? addDaysOffset(1) : '');
      setSummary(
        followUpFromLog
          ? `Follow-up call regarding: ${followUpFromLog.summary}`
          : ''
      );
      setSyncToFollowUp(true);

      if (followUpFromLog) {
        setLinkedRecordId(followUpFromLog.linkedRecordId || '');
        setContactName(followUpFromLog.contactName);
        setPhone(followUpFromLog.phone);
        setContactType(followUpFromLog.contactType);
        return;
      }

      if (initialLinkedRecordId) {
        const match = linkableRecords.find(r => r.id === initialLinkedRecordId);
        if (match) {
          setLinkedRecordId(match.id);
          setContactName(match.clientName);
          setPhone(match.phone);
          setContactType(match.isProject ? 'Client' : 'Enquiry Lead');
          return;
        }
      }
      setLinkedRecordId('');
      setContactName('');
      setPhone('');
      setContactType('Enquiry Lead');
    }
  }, [isOpen, editingLog, initialLinkedRecordId, presetReminderMode, followUpFromLog, linkableRecords]);

  const handleLinkedChange = (newId: string) => {
    setLinkedRecordId(newId);
    const match = linkableRecords.find(r => r.id === newId);
    if (match) {
      if (match.clientName) setContactName(match.clientName);
      if (match.phone) setPhone(match.phone);
      setContactType(match.isProject ? 'Client' : 'Enquiry Lead');
    }
  };

  const handleDirectionChange = (nextDir: CallDirection) => {
    setDirection(nextDir);
    if (nextDir === 'Missed') {
      setDurationMinutes('0');
      if (outcome === 'Connected') {
        setOutcome('Callback Requested');
      }
    } else if (durationMinutes === '0') {
      setDurationMinutes('4');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim()) {
      setErrorMsg('Please enter the contact or client name.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('Please enter a phone number.');
      return;
    }

    const linked = linkableRecords.find(r => r.id === linkedRecordId);
    const parsedDuration =
      direction === 'Missed' || outcome === 'No Answer'
        ? 0
        : Math.max(0, Number(durationMinutes) || 0);

    const payload = {
      callDate: callDate || todayStr,
      callTime: callTime || '10:00',
      direction,
      contactType,
      contactName: contactName.trim(),
      phone: phone.trim(),
      durationMinutes: parsedDuration,
      outcome,
      summary: summary.trim() || `${direction} call with ${contactName.trim()}`,
      linkedRecordId: linked?.id || undefined,
      linkedRecordCode: linked?.code || undefined,
      linkedRecordTitle: linked?.title || undefined,
      staffMember: staffMember.trim() || 'S. Vignesh',
      nextFollowUpDate: nextFollowUpDate || undefined,
      followUpCompleted:
        !nextFollowUpDate &&
        outcome !== 'Callback Requested' &&
        outcome !== 'Follow-up Needed',
    };

    if (editingLog) {
      updateCallLog(editingLog.id, payload);
      onSaved?.(editingLog.id);
    } else {
      const id = addCallLog(payload, {
        syncToLinkedFollowUp: Boolean(linked && syncToFollowUp),
      });
      onSaved?.(id);
    }
    onClose();
  };

  const footerContent = (
    <div className="flex items-center justify-between gap-3 w-full">
      <button
        type="button"
        onClick={onClose}
        className="px-4 py-2 rounded-lg text-xs font-semibold text-[#5C5344] bg-[#FCF9F3] hover:bg-[#F3ECE0] border border-[#E7DEC9] transition-colors cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="submit"
        form="log-call-form"
        className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-black hover:bg-[#1E1E1E] transition-colors flex items-center gap-1.5 cursor-pointer"
      >
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>
          {editingLog
            ? 'Update Call Log'
            : presetReminderMode
            ? 'Save Reminder Call'
            : 'Save Call Log'}
        </span>
      </button>
    </div>
  );

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={
        editingLog
          ? 'Edit Call Log'
          : presetReminderMode
          ? 'Schedule Reminder Call'
          : followUpFromLog
          ? `Log Follow-up: ${followUpFromLog.contactName}`
          : 'Save Phone Call Log'
      }
      subtitle="Record incoming, outgoing or missed calls for clients, enquiries, vendors & crew"
      icon={<PhoneCall className="w-4 h-4 text-[#143D2B]" />}
      footer={footerContent}
      defaultMode="single"
      popupWidth="max-w-2xl"
      hideHeaderControls
    >
      <form id="log-call-form" onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#FDF2F4] border border-[#F2D1D9] text-[#9F1239] text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Direction Segmented Control */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B6252] mb-1.5">
            Call Direction
          </label>
          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#FCF9F3] border border-[#E7DEC9]">
            {(
              [
                { value: 'Outgoing', label: 'Outgoing', icon: PhoneOutgoing },
                { value: 'Incoming', label: 'Incoming', icon: PhoneIncoming },
                { value: 'Missed', label: 'Missed', icon: PhoneMissed },
              ] as const
            ).map(item => {
              const Icon = item.icon;
              const active = direction === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => handleDirectionChange(item.value)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? item.value === 'Missed'
                        ? 'bg-[#9F1239] text-white'
                        : 'bg-black text-white'
                      : 'text-[#5C5344] hover:text-[#221F18] hover:bg-white/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Link to Enquiry or Active Project */}
        <div>
          <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6B6252] mb-1.5">
            <Link2 className="w-3.5 h-3.5 text-[#17593A]" />
            <span>Link to Enquiry or Project (Optional)</span>
          </label>
          <select
            value={linkedRecordId}
            onChange={e => handleLinkedChange(e.target.value)}
            className="w-full px-3 py-2 text-xs font-semibold bg-[#FCF9F3] border border-[#E7DEC9] rounded-xl text-[#221F18] focus:outline-none focus:ring-2 focus:ring-[#143D2B]/20"
          >
            <option value="">General / Unlinked Call</option>
            {linkableRecords.map(rec => (
              <option key={rec.id} value={rec.id}>
                [{rec.code}] {rec.title}
                {rec.clientName ? ` — ${rec.clientName}` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Contact Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#5C5344] mb-1">
              Contact Name <span className="text-[#B91C1C]">*</span>
            </label>
            <div className="relative">
              <User className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#8B7F6A]" />
              <input
                type="text"
                value={contactName}
                onChange={e => setContactName(e.target.value)}
                placeholder="e.g. R. Karthikeyan"
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E7DEC9] rounded-xl text-[#221F18] focus:outline-none focus:ring-2 focus:ring-[#143D2B]/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#5C5344] mb-1">
              Phone Number <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+91 98421 00000"
              className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-[#E7DEC9] rounded-xl text-[#221F18] focus:outline-none focus:ring-2 focus:ring-[#143D2B]/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#5C5344] mb-1">
              Contact Category
            </label>
            <select
              value={contactType}
              onChange={e => setContactType(e.target.value as CallContactType)}
              className="w-full px-3 py-2 text-xs font-semibold bg-white border border-[#E7DEC9] rounded-xl text-[#221F18]"
            >
              {CONTACT_TYPES.map(ct => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date, Time, Duration & Staff */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#5C5344] mb-1">
              Call Date
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8B7F6A] pointer-events-none" />
              <input
                type="date"
                value={callDate}
                onChange={e => setCallDate(e.target.value)}
                className="w-full pl-8 pr-2 py-2 text-xs font-mono tabular-nums bg-white border border-[#E7DEC9] rounded-xl text-[#221F18]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#5C5344] mb-1">
              Time
            </label>
            <div className="relative">
              <Clock className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8B7F6A] pointer-events-none" />
              <input
                type="time"
                value={callTime}
                onChange={e => setCallTime(e.target.value)}
                className="w-full pl-8 pr-2 py-2 text-xs font-mono tabular-nums bg-white border border-[#E7DEC9] rounded-xl text-[#221F18]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#5C5344] mb-1">
              Duration (mins)
            </label>
            <input
              type="number"
              min="0"
              max="300"
              disabled={direction === 'Missed'}
              value={durationMinutes}
              onChange={e => setDurationMinutes(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-[#E7DEC9] rounded-xl text-[#221F18] disabled:bg-[#FCF9F3] disabled:text-[#8B7F6A]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#5C5344] mb-1">
              Logged By
            </label>
            <input
              type="text"
              value={staffMember}
              onChange={e => setStaffMember(e.target.value)}
              placeholder="Staff name"
              className="w-full px-3 py-2 text-xs bg-white border border-[#E7DEC9] rounded-xl text-[#221F18]"
            />
          </div>
        </div>

        {/* Outcome & Next Callback */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#5C5344] mb-1">
              Call Outcome
            </label>
            <select
              value={outcome}
              onChange={e => setOutcome(e.target.value as CallOutcome)}
              className="w-full px-3 py-2 text-xs font-semibold bg-white border border-[#E7DEC9] rounded-xl text-[#221F18]"
            >
              {CALL_OUTCOMES.map(out => (
                <option key={out} value={out}>
                  {out}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-[#5C5344]">
                Next Callback / Follow-up
              </label>
              <div className="flex items-center gap-1">
                {[
                  { label: 'Tomorrow', days: 1 },
                  { label: '+3d', days: 3 },
                  { label: '+1w', days: 7 },
                ].map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setNextFollowUpDate(addDaysOffset(preset.days))}
                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FCF9F3] hover:bg-[#EFE8DA] text-[#5C5344] border border-[#E7DEC9] cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="date"
              value={nextFollowUpDate}
              onChange={e => setNextFollowUpDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-[#E7DEC9] rounded-xl text-[#221F18]"
            />
          </div>
        </div>

        {/* Discussion Summary */}
        <div>
          <label className="block text-[11px] font-bold text-[#5C5344] mb-1">
            Discussion Notes & Action Summary
          </label>
          <textarea
            rows={3}
            value={summary}
            onChange={e => setSummary(e.target.value)}
            placeholder="Summarize key points discussed, pricing feedback, plant delivery timing, or follow-up action..."
            className="w-full p-3 text-xs bg-white border border-[#E7DEC9] rounded-xl text-[#221F18] focus:outline-none focus:ring-2 focus:ring-[#143D2B]/20"
          />
        </div>

        {/* Sync Option for Linked Enquiry/Project */}
        {!editingLog && linkedRecordId && (
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FCF9F3] border border-[#E7DEC9] cursor-pointer">
            <input
              type="checkbox"
              checked={syncToFollowUp}
              onChange={e => setSyncToFollowUp(e.target.checked)}
              className="w-4 h-4 rounded accent-[#143D2B]"
            />
            <span className="text-xs font-medium text-[#221F18]">
              Also append this call to the linked Enquiry / Project Follow-up History
            </span>
          </label>
        )}
      </form>
    </AdaptiveModalShell>
  );
};
