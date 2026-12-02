import React, { useState, useEffect } from 'react';
import { X, Maximize2, Minimize2, Columns, LayoutGrid, Sliders } from 'lucide-react';

export type DrawerWidth = 'wide' | 'full';

interface RightDrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  footer?: React.ReactNode;
  defaultWidth?: DrawerWidth;
}

export const RightDrawerModal: React.FC<RightDrawerModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  children,
  sidebar,
  footer,
  defaultWidth = 'wide',
}) => {
  const [width, setWidth] = useState<DrawerWidth>(defaultWidth);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Responsive easy adjustable widths for Multi-Layout popups
  const widthClasses = {
    wide: 'w-full sm:w-[680px] lg:w-[960px] xl:w-[1080px]',
    full: 'w-full lg:w-[1380px] xl:w-[96vw]',
  }[width];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs transition-opacity duration-300">
      {/* Backdrop click area */}
      <div className="absolute inset-0 cursor-pointer" onClick={onClose} aria-label="Close modal backdrop" />

      {/* Slide-over Right Drawer Container */}
      <div
        className={`relative z-10 h-full flex flex-col bg-[#faf7f2] shadow-2xl border-l border-[#ebe4d8] transition-all duration-300 ease-out transform translate-x-0 ${widthClasses}`}
      >
        {/* Header Bar */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#ebe4d8] bg-white flex items-center justify-between gap-3 sm:gap-4 shrink-0">
          <div className="flex items-center gap-3 truncate">
            {icon && (
              <div className="w-10 h-10 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0">
                {icon}
              </div>
            )}
            <div className="truncate">
              <h2 className="text-base font-extrabold text-[#1e1e24] truncate">{title}</h2>
              {subtitle && <p className="text-xs text-[#6b655e] truncate mt-0.5">{subtitle}</p>}
            </div>
          </div>

          {/* Width Adjusters & Close Action */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Easy Adjustable Width Controls: Multi-Layout / Fullscreen */}
            <div className="hidden sm:flex items-center gap-1 bg-[#faf7f2] p-1 rounded-full border border-[#ebe4d8]">
              <button
                type="button"
                onClick={() => setWidth('wide')}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors flex items-center gap-1.5 ${
                  width === 'wide'
                    ? 'bg-[#111115] text-white'
                    : 'text-[#6b655e] hover:text-[#1e1e24]'
                }`}
                title="Multi-Layout with Fixed Sidebar (Default)"
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Multi-Layout</span>
              </button>
              <button
                type="button"
                onClick={() => setWidth(width === 'full' ? 'wide' : 'full')}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors flex items-center gap-1.5 ${
                  width === 'full'
                    ? 'bg-[#111115] text-white'
                    : 'text-[#6b655e] hover:text-[#1e1e24]'
                }`}
                title={width === 'full' ? 'Switch to Multi-Layout' : 'Expand to Fullscreen'}
              >
                {width === 'full' ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span>{width === 'full' ? 'Collapse' : 'Expand'}</span>
              </button>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#faf7f2] border border-[#ebe4d8] flex items-center justify-center text-[#5e5851] hover:text-[#1e1e24] hover:bg-[#f2ece2] transition-colors"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Multi-Layout Content Body: Form (Left) & Fixed Contextual Sidebar (Right) */}
        <div className="flex-1 overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row">
          {/* Main Primary Form Content */}
          <div className="p-4 sm:p-6 lg:flex-1 lg:overflow-y-auto space-y-5">
            {children}
          </div>

          {/* Fixed Right-Side Contextual Sidebar in Multi-Layout */}
          {sidebar && (
            <div className="w-full lg:w-80 xl:w-96 bg-[#fdfbf8] border-t lg:border-t-0 lg:border-l border-[#ebe4d8] p-4 sm:p-5 shrink-0 flex flex-col justify-between space-y-4 lg:overflow-y-auto">
              {sidebar}
            </div>
          )}
        </div>

        {/* Bottom Footer Actions (if provided) */}
        {footer && (
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[#ebe4d8] bg-white shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
