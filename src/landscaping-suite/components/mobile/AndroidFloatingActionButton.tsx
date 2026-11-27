import React, { useState, useEffect } from 'react';
import { useProjects } from '../../context/ProjectContext';
import {
  Plus,
  Layers,
  CalendarDays,
  FileText,
  Search,
} from 'lucide-react';

interface AndroidFloatingActionButtonProps {
  onOpenNewProject: () => void;
  onOpenSearch: () => void;
}

export const AndroidFloatingActionButton: React.FC<AndroidFloatingActionButtonProps> = ({
  onOpenNewProject,
  onOpenSearch,
}) => {
  const { currentView, setCurrentView } = useProjects();
  const [isOpen, setIsOpen] = useState(false);
  const [footerClearancePx, setFooterClearancePx] = useState(0);

  useEffect(() => {
    const updateFooterClearance = () => {
      const footer = document.querySelector('footer');
      if (!footer) {
        setFooterClearancePx(0);
        return;
      }
      const rect = footer.getBoundingClientRect();
      if (rect.height > 0 && rect.top < window.innerHeight) {
        const visibleHeight = Math.min(rect.height, window.innerHeight - rect.top);
        setFooterClearancePx(Math.max(24, Math.ceil(visibleHeight) + 16));
      } else {
        setFooterClearancePx(0);
      }
    };

    const rafId = requestAnimationFrame(updateFooterClearance);
    window.addEventListener('scroll', updateFooterClearance, { passive: true });
    window.addEventListener('resize', updateFooterClearance, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateFooterClearance);
      observer.observe(document.body);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateFooterClearance);
      window.removeEventListener('resize', updateFooterClearance);
      observer?.disconnect();
    };
  }, [currentView]);

  return (
    <>
      {/* Backdrop scrim when Speed Dial is open */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-2xs transition-opacity duration-200"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Floating Speed Dial Container */}
      <div
        style={footerClearancePx > 0 ? { bottom: `${footerClearancePx}px` } : undefined}
        className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-30 flex flex-col items-end gap-2 select-none pointer-events-none transition-[bottom] duration-150 ease-out"
      >
        {/* Speed Dial Menu Actions (Stacked Above FAB) */}
        {isOpen && (
          <div className="flex flex-col items-end gap-2 mb-1 pointer-events-auto animate-fade-in">
            {/* Action 1: New Project / Lead */}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-neutral-900/90 text-white text-xs font-bold shadow-md">
                New Project / Lead
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenNewProject();
                }}
                className="w-11 h-11 rounded-2xl bg-emerald-800 text-white flex items-center justify-center shadow-lg hover:bg-emerald-900 transition-all active:scale-90 cursor-pointer"
                title="Create New Project or Enquiry"
              >
                <Layers className="w-5 h-5 text-emerald-200" />
              </button>
            </div>

            {/* Action 2: Go to Daily Ledger to Record Day Log */}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-neutral-900/90 text-white text-xs font-bold shadow-md">
                Record Daily Site Log
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setCurrentView('daily-ledger');
                }}
                className="w-11 h-11 rounded-2xl bg-sky-800 text-white flex items-center justify-center shadow-lg hover:bg-sky-900 transition-all active:scale-90 cursor-pointer"
                title="Go to Daily Ledger & Record Entry"
              >
                <CalendarDays className="w-5 h-5 text-sky-200" />
              </button>
            </div>

            {/* Action 3: New Client Enquiry */}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-neutral-900/90 text-white text-xs font-bold shadow-md">
                New Enquiry Flow
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setCurrentView('enquiries');
                }}
                className="w-11 h-11 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-lg hover:bg-amber-700 transition-all active:scale-90 cursor-pointer"
                title="Enquiries Pipeline"
              >
                <FileText className="w-5 h-5 text-amber-200" />
              </button>
            </div>

            {/* Action 4: Global Search */}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-neutral-900/90 text-white text-xs font-bold shadow-md">
                Search All Records
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenSearch();
                }}
                className="w-11 h-11 rounded-2xl bg-white border border-[#EAE5DC] text-[#1E2522] flex items-center justify-center shadow-lg hover:bg-[#FAF8F4] transition-all active:scale-90 cursor-pointer"
                title="Global Search"
              >
                <Search className="w-4 h-4 text-[#5C6661]" />
              </button>
            </div>
          </div>
        )}

        {/* Primary Material 3 FAB Button */}
        <button
          type="button"
          onClick={() => setIsOpen(prev => !prev)}
          title={isOpen ? 'Close Actions' : 'Quick Actions'}
          className={`pointer-events-auto w-10 h-10 rounded-xl flex items-center justify-center shadow-[0_4px_14px_rgba(20,61,43,0.28)] transition-all duration-300 active:scale-95 cursor-pointer ${
            isOpen
              ? 'bg-[#1E2522] text-white rotate-45'
              : 'bg-black text-[#A7E3BF] hover:bg-[#1E1E1E] hover:shadow-[0_6px_18px_rgba(20,61,43,0.36)]'
          }`}
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>
      </div>
    </>
  );
};
