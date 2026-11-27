import React, { useMemo, useState } from 'react';
import {
  LandscapingProject,
  QuickNote,
  QuickNoteColorTone,
  QuickNoteTag,
} from '../../types/landscaping';
import { useProjects } from '../../context/ProjectContext';
import {
  StickyNote,
  Pin,
  Plus,
  Search,
  Check,
  X,
  Pencil,
  Trash2,
  Clock,
  User,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface ProjectQuickNotesSectionProps {
  project: LandscapingProject;
  compact?: boolean;
  onOpenFullSection?: () => void;
  onNavigateToFormalNotes?: () => void;
}

const QUICK_NOTE_TAGS: QuickNoteTag[] = [
  'Field Observation',
  'Client Mention',
  'Crew Note',
  'Weather / Access',
  'Follow-up',
];

const COLOR_TONES: Array<{
  id: QuickNoteColorTone;
  label: string;
  dot: string;
  cardBg: string;
  cardBorder: string;
}> = [
  {
    id: 'sand',
    label: 'Warm Sand',
    dot: 'bg-[#E5DEC9]',
    cardBg: 'bg-[#FAF8F4]',
    cardBorder: 'border-[#EAE5DC]',
  },
  {
    id: 'amber',
    label: 'Sunlit Amber',
    dot: 'bg-[#F5D08A]',
    cardBg: 'bg-[#FCF3E1]/85',
    cardBorder: 'border-[#F0D8A8]',
  },
  {
    id: 'mint',
    label: 'Garden Mint',
    dot: 'bg-[#A8DFBE]',
    cardBg: 'bg-[#E9F4ED]/85',
    cardBorder: 'border-[#CBE4D4]',
  },
  {
    id: 'sky',
    label: 'Sky Blue',
    dot: 'bg-[#A6CBF5]',
    cardBg: 'bg-[#E9F2FC]/85',
    cardBorder: 'border-[#D0E2F7]',
  },
  {
    id: 'lavender',
    label: 'Soft Lavender',
    dot: 'bg-[#CBBBF2]',
    cardBg: 'bg-[#EFEBFB]/85',
    cardBorder: 'border-[#DFD8F7]',
  },
];

const QUICK_PROMPTS = [
  'Client prefers morning site work after 9:00 AM',
  'North fence strip drains slowly — keep an eye after rain',
  'Extra shade near pergola wall; suggest ferns instead of sun turf',
  'Gate key left with security guard at main entrance',
];

const formatNoteTimestamp = (iso: string): string => {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

const getToneClasses = (tone?: QuickNoteColorTone) => {
  return COLOR_TONES.find((t) => t.id === tone) || COLOR_TONES[0];
};

export const ProjectQuickNotesSection: React.FC<ProjectQuickNotesSectionProps> = ({
  project,
  compact = false,
  onOpenFullSection,
  onNavigateToFormalNotes,
}) => {
  const { addQuickNote, updateQuickNote, deleteQuickNote, togglePinQuickNote } =
    useProjects();

  const quickNotes = project.quickNotes || [];

  // Compose state
  const [draftContent, setDraftContent] = useState('');
  const [draftTag, setDraftTag] = useState<QuickNoteTag>('Field Observation');
  const [draftTone, setDraftTone] = useState<QuickNoteColorTone>('sand');
  const [draftAuthor, setDraftAuthor] = useState(
    project.step4Planning?.supervisorName?.trim() || 'Site Lead'
  );
  const [justSaved, setJustSaved] = useState(false);

  // Filter & Search state
  const [activeFilter, setActiveFilter] = useState<'all' | 'pinned' | QuickNoteTag>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Inline Edit & Delete Confirm state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editTag, setEditTag] = useState<QuickNoteTag>('Field Observation');
  const [editTone, setEditTone] = useState<QuickNoteColorTone>('sand');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const pinnedCount = useMemo(
    () => quickNotes.filter((n) => n.isPinned).length,
    [quickNotes]
  );

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = quickNotes.filter((note) => {
      if (activeFilter === 'pinned' && !note.isPinned) return false;
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'pinned' &&
        note.tag !== activeFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${note.content} ${note.tag} ${note.authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
        return a.isPinned ? -1 : 1;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [quickNotes, activeFilter, searchQuery]);

  const displayedNotes = compact ? filteredNotes.slice(0, 4) : filteredNotes;

  const handleJotSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draftContent.trim();
    if (!trimmed) return;

    addQuickNote(project.id, {
      content: trimmed,
      tag: draftTag,
      authorName: draftAuthor.trim() || project.step4Planning?.supervisorName || 'Site Lead',
      colorTone: draftTone,
      isPinned: false,
    });

    setDraftContent('');
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  const handleStartEdit = (note: QuickNote) => {
    setEditingNoteId(note.id);
    setEditContent(note.content);
    setEditTag(note.tag);
    setEditTone(note.colorTone || 'sand');
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = (noteId: string) => {
    const trimmed = editContent.trim();
    if (!trimmed) return;
    updateQuickNote(project.id, noteId, {
      content: trimmed,
      tag: editTag,
      colorTone: editTone,
    });
    setEditingNoteId(null);
  };

  const handleConfirmDelete = (noteId: string) => {
    deleteQuickNote(project.id, noteId);
    setConfirmDeleteId(null);
    if (editingNoteId === noteId) {
      setEditingNoteId(null);
    }
  };

  return (
    <div className="bg-white rounded-[26px] border border-[#EAE5DC] p-5 sm:p-6 shadow-[0_2px_14px_rgba(0,0,0,0.02)] space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#FCF3E1] text-[#8C5B0A] border border-[#F0D8A8] flex items-center justify-center shrink-0">
            <StickyNote className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E2522] tracking-tight">
                Quick Notes
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF8F4] border border-[#EAE5DC] text-[#4B524E] tabular-nums">
                {quickNotes.length} {quickNotes.length === 1 ? 'note' : 'notes'}
              </span>
              {pinnedCount > 0 && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FCF3E1] border border-[#F0D8A8] text-[#7A5108] inline-flex items-center gap-1 tabular-nums">
                  <Pin className="w-3 h-3" />
                  <span>{pinnedCount} pinned</span>
                </span>
              )}
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F4F3F0] text-[#5C6661]">
                Informal Scratchpad · Off-Ledger
              </span>
            </div>
            <p className="text-xs text-[#6B726E] mt-0.5">
              Jot informal site observations, client remarks, or crew reminders that don&apos;t belong in the formal ledger.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {!compact && onNavigateToFormalNotes && (
            <button
              type="button"
              onClick={onNavigateToFormalNotes}
              className="px-3.5 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#EFE9DF] text-[#1E2522] border border-[#EAE5DC] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Formal Daily Notes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          {compact && onOpenFullSection && (
            <button
              type="button"
              onClick={onOpenFullSection}
              className="px-4 py-1.5 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Open Full Pad</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Fast Informal Jot Composer */}
      <form
        onSubmit={handleJotSubmit}
        className="rounded-2xl border border-[#EAE5DC] bg-[#FAF8F4] p-3.5 sm:p-4 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          {/* Tag Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {QUICK_NOTE_TAGS.map((tag) => {
              const isSelected = draftTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setDraftTag(tag)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap ${
                    isSelected
                      ? 'bg-black text-white border-black shadow-2xs'
                      : 'bg-white text-[#4B524E] border-[#E6DFD3] hover:text-black hover:bg-[#F7F3EC]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          {/* Color Tone Dots */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-semibold text-[#6B726E] mr-0.5">Tone:</span>
            {COLOR_TONES.map((tone) => {
              const isSelected = draftTone === tone.id;
              return (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => setDraftTone(tone.id)}
                  title={tone.label}
                  aria-label={`Note color: ${tone.label}`}
                  className={`w-5 h-5 rounded-full ${tone.dot} border transition-transform cursor-pointer flex items-center justify-center ${
                    isSelected
                      ? 'border-black ring-2 ring-black/20 scale-110'
                      : 'border-[#D5CEC2] hover:scale-105'
                  }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5 text-black stroke-[3]" />}
                </button>
              );
            })}
          </div>
        </div>

        <textarea
          value={draftContent}
          onChange={(e) => setDraftContent(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              handleJotSubmit();
            }
          }}
          rows={compact ? 2 : 3}
          placeholder="Jot a quick site update, client preference, gate code, or field observation... (Ctrl/Cmd + Enter to save)"
          className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#1E2522] placeholder:text-[#8A918D] focus:outline-none focus:border-black resize-y"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 bg-white border border-[#E6DFD3] rounded-full px-3 py-1">
              <User className="w-3 h-3 text-[#6B726E]" />
              <input
                type="text"
                value={draftAuthor}
                onChange={(e) => setDraftAuthor(e.target.value)}
                placeholder="Site Lead name"
                className="text-xs font-semibold text-[#1E2522] bg-transparent focus:outline-none w-36"
              />
            </div>

            {justSaved && (
              <span className="text-xs font-bold text-[#143D2B] bg-[#DDF0E4] px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                <Check className="w-3 h-3" />
                <span>Saved to Quick Notes</span>
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={!draftContent.trim()}
            className="px-4 py-2 rounded-full bg-black hover:bg-[#1E1E1E] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Jot Note</span>
          </button>
        </div>
      </form>

      {/* Filter & Search Bar */}
      {quickNotes.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeFilter === 'all'
                  ? 'bg-black text-white'
                  : 'bg-[#F7F3EC] text-[#4B524E] hover:bg-[#EFE9DF] hover:text-black'
              }`}
            >
              All ({quickNotes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('pinned')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                activeFilter === 'pinned'
                  ? 'bg-black text-white'
                  : 'bg-[#F7F3EC] text-[#4B524E] hover:bg-[#EFE9DF] hover:text-black'
              }`}
            >
              <Pin className="w-3 h-3" />
              <span>Pinned ({pinnedCount})</span>
            </button>
            {!compact &&
              QUICK_NOTE_TAGS.map((tag) => {
                const count = quickNotes.filter((n) => n.tag === tag).length;
                if (count === 0) return null;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setActiveFilter(tag)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      activeFilter === tag
                        ? 'bg-black text-white'
                        : 'bg-[#F7F3EC] text-[#4B524E] hover:bg-[#EFE9DF] hover:text-black'
                    }`}
                  >
                    {tag} ({count})
                  </button>
                );
              })}
          </div>

          {!compact && (
            <div className="relative w-full md:w-64 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#8A918D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search quick notes..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F4] text-xs font-medium text-[#1E2522] placeholder:text-[#8A918D] focus:outline-none focus:border-black focus:bg-white"
              />
            </div>
          )}
        </div>
      )}

      {/* Notes Grid / Empty State */}
      {quickNotes.length === 0 ? (
        <div className="p-5 sm:p-6 rounded-2xl border border-dashed border-[#DFD8CC] bg-[#FAF8F4]/70 space-y-3 text-center">
          <div className="space-y-1">
            <p className="text-xs font-bold text-[#1E2522]">
              No informal quick notes jotted yet for {project.title}
            </p>
            <p className="text-[11px] text-[#6B726E]">
              Use this space for quick reminders, site access notes, or casual client preferences. Try a quick starter:
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setDraftContent(prompt)}
                className="px-3 py-1.5 rounded-full bg-white hover:bg-[#F7F3EC] border border-[#E6DFD3] text-[11px] font-semibold text-[#4B524E] hover:text-black transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3 text-[#8C5B0A]" />
                <span>{prompt}</span>
              </button>
            ))}
          </div>
        </div>
      ) : displayedNotes.length === 0 ? (
        <div className="p-6 text-center rounded-2xl border border-dashed border-[#DFD8CC] bg-[#FAF8F4]">
          <p className="text-xs text-[#6B726E]">
            No quick notes match your current filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {displayedNotes.map((note) => {
            const toneStyle = getToneClasses(note.colorTone);
            const isEditing = editingNoteId === note.id;
            const isDeleting = confirmDeleteId === note.id;

            return (
              <div
                key={note.id}
                className={`rounded-2xl border ${toneStyle.cardBorder} ${toneStyle.cardBg} p-4 flex flex-col justify-between gap-3 transition-all`}
              >
                {isEditing ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <select
                        value={editTag}
                        onChange={(e) => setEditTag(e.target.value as QuickNoteTag)}
                        className="px-2.5 py-1 rounded-full bg-white border border-[#E6DFD3] text-[11px] font-bold text-[#1E2522] focus:outline-none focus:border-black"
                      >
                        {QUICK_NOTE_TAGS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-1">
                        {COLOR_TONES.map((tone) => (
                          <button
                            key={tone.id}
                            type="button"
                            onClick={() => setEditTone(tone.id)}
                            title={tone.label}
                            className={`w-4 h-4 rounded-full ${tone.dot} border cursor-pointer ${
                              editTone === tone.id ? 'border-black scale-110' : 'border-[#D5CEC2]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={3}
                      className="w-full rounded-xl border border-[#DFD8CC] bg-white px-3 py-2 text-xs font-medium text-[#1E2522] focus:outline-none focus:border-black"
                    />

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNoteId(null)}
                        className="px-3 py-1 rounded-full bg-white border border-[#E6DFD3] text-xs font-bold text-[#4B524E] hover:text-black cursor-pointer inline-flex items-center gap-1"
                      >
                        <X className="w-3 h-3" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(note.id)}
                        disabled={!editContent.trim()}
                        className="px-3.5 py-1 rounded-full bg-black hover:bg-[#1E1E1E] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1 disabled:opacity-40"
                      >
                        <Check className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      {/* Card Top Row */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-white/90 border border-black/10 text-[10px] font-extrabold text-[#1E2522]">
                            {note.tag}
                          </span>
                          {note.isPinned && (
                            <span className="px-2 py-0.5 rounded-full bg-black text-white text-[10px] font-bold inline-flex items-center gap-1">
                              <Pin className="w-2.5 h-2.5" />
                              <span>Pinned</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => togglePinQuickNote(project.id, note.id)}
                            title={note.isPinned ? 'Unpin note' : 'Pin note to top'}
                            className={`p-1.5 rounded-full border transition-colors cursor-pointer ${
                              note.isPinned
                                ? 'bg-black text-white border-black'
                                : 'bg-white/80 text-[#5C6661] border-black/10 hover:text-black hover:bg-white'
                            }`}
                          >
                            <Pin className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEdit(note)}
                            title="Edit note"
                            className="p-1.5 rounded-full bg-white/80 text-[#5C6661] border border-black/10 hover:text-black hover:bg-white transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteId(isDeleting ? null : note.id)
                            }
                            title="Delete note"
                            className="p-1.5 rounded-full bg-white/80 text-[#5C6661] border border-black/10 hover:text-rose-700 hover:bg-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Note Body */}
                      <p className="text-xs sm:text-sm font-medium text-[#1E2522] whitespace-pre-wrap leading-relaxed">
                        {note.content}
                      </p>
                    </div>

                    {/* Footer / Delete Confirmation */}
                    {isDeleting ? (
                      <div className="pt-2 border-t border-black/10 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-rose-700">
                          Remove this quick note?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded-full bg-white border border-[#E6DFD3] text-[11px] font-bold text-[#4B524E] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(note.id)}
                            className="px-2.5 py-1 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-black/5 flex items-center justify-between text-[11px] text-[#5C6661] gap-2">
                        <span className="font-semibold text-[#3B423D] truncate">
                          {note.authorName || 'Site Lead'}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                          <Clock className="w-3 h-3" />
                          <span>
                            {formatNoteTimestamp(note.updatedAt || note.createdAt)}
                            {note.updatedAt ? ' (edited)' : ''}
                          </span>
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Compact Footer Expand Link */}
      {compact && filteredNotes.length > 4 && onOpenFullSection && (
        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onOpenFullSection}
            className="text-xs font-bold text-[#143D2B] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>View all {filteredNotes.length} quick notes</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
