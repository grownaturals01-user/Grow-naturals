import React, { useState, useEffect } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  Columns2,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';

export type ModalPresentationMode = 'multi-layout' | 'single' | 'popup' | 'sidebar';
export type ModalViewSize = 'extend';

export interface AdaptiveModalShellProps {
  isOpen?: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  headerExtras?: React.ReactNode;
  sidePanel?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  defaultMode?: ModalPresentationMode;
  defaultExpanded?: boolean;
  defaultSize?: any; // Kept for backwards compatibility
  popupWidth?: string;
  sidebarWidth?: string;
  minimalPopupWidth?: string;
  extendPopupWidth?: string;
  minimalSidebarWidth?: string;
  extendSidebarWidth?: string;
  className?: string;
  bodyClassName?: string;
  hideHeaderControls?: boolean;
}

const MODAL_LAYOUT_STORAGE_KEY = 'terraflow_modal_layout_v2';

export const AdaptiveModalShell: React.FC<AdaptiveModalShellProps> = ({
  isOpen = true,
  onClose,
  title,
  subtitle,
  icon,
  badge,
  headerExtras,
  sidePanel,
  footer,
  children,
  defaultMode = 'multi-layout',
  defaultExpanded = false,
  defaultSize: _defaultSize,
  popupWidth,
  sidebarWidth,
  minimalPopupWidth: _minimalPopupWidth,
  extendPopupWidth = 'max-w-3xl',
  minimalSidebarWidth: _minimalSidebarWidth,
  extendSidebarWidth = 'w-full lg:w-[82vw] xl:w-[1140px] max-w-[96vw]',
  className = '',
  bodyClassName = '',
  hideHeaderControls = false,
}) => {
  const [isMultiLayout, setIsMultiLayout] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(MODAL_LAYOUT_STORAGE_KEY);
      if (saved === 'multi-layout') return true;
      if (saved === 'single') return false;
    } catch {
      // ignore storage errors
    }
    return defaultMode !== 'single';
  });

  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);

  const handleToggleLayout = () => {
    setIsMultiLayout((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MODAL_LAYOUT_STORAGE_KEY, next ? 'multi-layout' : 'single');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Keyboard Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const effectiveSingleWidth = popupWidth || extendPopupWidth;
  const effectiveDrawerWidth = sidePanel
    ? 'w-full lg:w-[84vw] xl:w-[1180px] max-w-[96vw]'
    : sidebarWidth || extendSidebarWidth;

  return (
    <ModalPortal>
      {isMultiLayout ? (
        /* ============================================================== */
        /* 1. RIGHT SLIDE-OVER MULTI-LAYOUT DRAWER (Matches Screenshot)   */
        /* ============================================================== */
        <div className="fixed inset-0 z-[9999] flex justify-end overflow-hidden animate-fade-in">
          {/* Blurred backdrop showing underlying page on the left */}
          <div
            onClick={onClose}
            className="fixed inset-0 bg-[#0f172a]/35 backdrop-blur-sm transition-opacity"
            aria-hidden="true"
          />

          {/* Slide-over panel */}
          <div
            className={`relative h-full bg-white z-10 flex flex-col border-l border-[#EAE5DC] shadow-2xl transition-all duration-300 overflow-hidden pb-safe sm:pb-0 ${
              isExpanded
                ? 'w-full max-w-full rounded-none'
                : `${effectiveDrawerWidth} sm:rounded-l-[24px] animate-slide-in-right`
            } ${className}`}
          >
            {/* Header matching reference screenshot */}
            <div className="px-5 sm:px-7 py-4 border-b border-[#EAE5DC] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              {/* Left: Circular dark icon + Title & Subtitle */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {icon && (
                  <div className="w-10 h-10 rounded-full bg-[#161918] text-white [&>svg]:!text-white flex items-center justify-center shrink-0 shadow-2xs">
                    {icon}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#1E2522] truncate">
                      {title}
                    </h2>
                    {badge}
                  </div>
                  {subtitle && (
                    <p className="text-xs text-[#6B726E] font-medium truncate mt-0.5">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Multi-Layout | Expand Segmented Control + Close Button */}
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0 flex-wrap sm:flex-nowrap">
                {headerExtras}

                {!hideHeaderControls && (
                  <div className="inline-flex items-center gap-1 bg-white border border-[#EAE5DC] p-1 rounded-xl shadow-2xs">
                    <button
                      type="button"
                      onClick={handleToggleLayout}
                      title="Switch between Multi-Layout drawer and centered popup"
                      className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-[#161918] text-white"
                    >
                      <Columns2 className="w-3.5 h-3.5" />
                      <span>Multi-Layout</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsExpanded((prev) => !prev)}
                      title={isExpanded ? 'Restore standard drawer width' : 'Expand to full screen'}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isExpanded
                          ? 'bg-[#E9F4ED] text-[#143D2B]'
                          : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-[#FAF8F4]'
                      }`}
                    >
                      {isExpanded ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="w-9 h-9 rounded-full bg-white border border-[#EAE5DC] shadow-2xs text-[#5C6661] hover:text-[#1E2522] hover:bg-[#FAF8F4] flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body: Split 2-Pane when sidePanel is present, else generous multi-layout canvas */}
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
              {/* Left Primary Pane */}
              <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-white">
                <div
                  className={`flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-5 sm:py-6 ${bodyClassName}`}
                >
                  {children}
                </div>

                {footer && (
                  <div className="px-5 sm:px-7 py-4 bg-white border-t border-[#EAE5DC] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
                    {footer}
                  </div>
                )}
              </div>

              {/* Right Contextual Summary Side Pane */}
              {sidePanel && (
                <aside className="w-full lg:w-[330px] xl:w-[370px] shrink-0 bg-[#FAF8F4] border-t lg:border-t-0 lg:border-l border-[#EAE5DC] overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4">
                  {sidePanel}
                </aside>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ============================================================== */
        /* 2. CENTERED POPUP MODAL (When Multi-Layout is toggled off)     */
        /* ============================================================== */
        <div
          className={`fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto animate-fade-in ${
            isExpanded ? 'p-0' : 'p-3.5 sm:p-6 md:p-8'
          }`}
        >
          <div
            onClick={onClose}
            className="fixed inset-0 bg-[#0f172a]/55 backdrop-blur-md transition-opacity"
            aria-hidden="true"
          />

          <div
            className={`relative w-full mx-auto bg-white z-10 animate-scale-in overflow-hidden border border-[#EAE5DC] flex flex-col shadow-2xl transition-all duration-300 pb-safe sm:pb-0 ${
              isExpanded
                ? 'max-w-full h-full max-h-full rounded-none'
                : `${effectiveSingleWidth} rounded-2xl sm:rounded-[26px] max-h-[94dvh] sm:max-h-[92vh]`
            } ${className}`}
          >
            {/* Header */}
            <div className="px-5 sm:px-7 py-4 border-b border-[#EAE5DC] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {icon && (
                  <div className="w-10 h-10 rounded-full bg-[#161918] text-white [&>svg]:!text-white flex items-center justify-center shrink-0 shadow-2xs">
                    {icon}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#1E2522] truncate">
                      {title}
                    </h2>
                    {badge}
                  </div>
                  {subtitle && (
                    <p className="text-xs text-[#6B726E] font-medium truncate mt-0.5">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0 flex-wrap sm:flex-nowrap">
                {headerExtras}

                {!hideHeaderControls && (
                  <div className="inline-flex items-center gap-1 bg-white border border-[#EAE5DC] p-1 rounded-xl shadow-2xs">
                    <button
                      type="button"
                      onClick={handleToggleLayout}
                      title="Switch to Multi-Layout right drawer"
                      className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 text-[#4B524E] hover:text-[#1E2522] hover:bg-[#FAF8F4]"
                    >
                      <Columns2 className="w-3.5 h-3.5" />
                      <span>Multi-Layout</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsExpanded((prev) => !prev)}
                      title={isExpanded ? 'Restore standard popup size' : 'Expand to full screen'}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isExpanded
                          ? 'bg-[#161918] text-white'
                          : 'text-[#4B524E] hover:text-[#1E2522] hover:bg-[#FAF8F4]'
                      }`}
                    >
                      {isExpanded ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="w-9 h-9 rounded-full bg-white border border-[#EAE5DC] shadow-2xs text-[#5C6661] hover:text-[#1E2522] hover:bg-[#FAF8F4] flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div
              className={`flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-5 sm:py-6 space-y-5 ${bodyClassName}`}
            >
              {children}
              {sidePanel && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] space-y-3">
                  {sidePanel}
                </div>
              )}
            </div>

            {footer && (
              <div className="px-5 sm:px-7 py-4 bg-white border-t border-[#EAE5DC] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0">
                {footer}
              </div>
            )}
          </div>
        </div>
      )}
    </ModalPortal>
  );
};
