import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  shortDesc?: string;
  badge?: string | number | null;
  badgeColor?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

interface HeaderDropdownSelectProps<T extends string = string> {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  value: T;
  onChange: (value: T) => void;
  options: DropdownOption<T>[];
  className?: string;
  menuWidth?: string;
  align?: 'left' | 'right';
  badgeLabel?: string;
  placeholder?: string;
}

export function HeaderDropdownSelect<T extends string = string>({
  label,
  icon: Icon,
  value,
  onChange,
  options,
  className = '',
  menuWidth = 'w-[280px] sm:w-[320px]',
  align = 'left',
  badgeLabel,
  placeholder = 'Select option',
}: HeaderDropdownSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(opt => opt.value === value);

  // Close dropdown on outside click or escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const SelectedIcon = selectedOption?.icon || Icon;

  return (
    <div className={`relative inline-block ${className}`} ref={containerRef}>
      {/* Trigger Button - Designed identically to Header "Project" Dropdown */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={`flex items-center gap-2 sm:gap-2.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 border shadow-xs cursor-pointer select-none ios-active-scale ${
          isOpen
            ? 'bg-black text-white border-black shadow-md ring-2 ring-black/10'
            : 'bg-white hover:bg-[#FAF8F4] text-[#1E2522] border-[#EAE5DC] hover:border-[#D8D0C5]'
        }`}
      >
        {SelectedIcon && (
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              isOpen
                ? 'bg-[#1D543C] text-[#A7E3BF]'
                : 'bg-[#E2F2E8] text-[#185437]'
            }`}
          >
            <SelectedIcon className="w-3.5 h-3.5" />
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="font-extrabold tracking-tight shrink-0">{label}:</span>
          <span
            className={`inline-flex items-center gap-1 text-[11px] sm:text-xs px-2 py-0.5 rounded-full font-bold border transition-colors truncate max-w-[140px] sm:max-w-[180px] ${
              isOpen
                ? 'bg-[#1D543C] text-white border-[#2E6F51]'
                : 'bg-[#FAF8F4] text-[#1E2522] border-[#EAE5DC]'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#A7E3BF]' : 'text-[#6B726E]'
          }`}
        />
      </button>

      {/* Floating Dropdown Menu Panel */}
      {isOpen && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } mt-2 ${menuWidth} max-w-[92vw] bg-white rounded-[24px] border border-[#EAE5DC] shadow-2xl p-3 sm:p-3.5 z-50 animate-fade-in max-h-[380px] overflow-y-auto overscroll-contain`}
        >
          {/* Dropdown Header */}
          <div className="flex items-center justify-between pb-2.5 px-1.5 border-b border-[#F1EDE5]">
            <div className="flex items-center gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold text-[#6B726E] uppercase tracking-wider">
                {label}
              </span>
              {badgeLabel && (
                <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-[#E2F2E8] text-[#185437]">
                  {badgeLabel}
                </span>
              )}
            </div>
            <span className="text-[10px] text-[#6B726E] font-medium">
              {options.length} Options
            </span>
          </div>

          {/* Options List */}
          <div className="py-1.5 space-y-1">
            {options.map(opt => {
              const isSelected = opt.value === value;
              const ItemIcon = opt.icon || Icon;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left p-2 sm:p-2.5 rounded-2xl flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#E2F2E8]/70 border border-[#CBE4D4] text-[#143D2B] shadow-2xs'
                      : 'hover:bg-[#FAF8F4] border border-transparent text-[#1E2522]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {ItemIcon && (
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-black text-white'
                            : 'bg-[#FAF8F4] text-[#5C6661] border border-[#EAE5DC]'
                        }`}
                      >
                        <ItemIcon className="w-3.5 h-3.5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-bold text-[#1E2522] truncate">
                          {opt.label}
                        </span>
                        {isSelected && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-black text-white shrink-0">
                            Selected
                          </span>
                        )}
                      </div>
                      {opt.shortDesc && (
                        <p className="text-[10px] text-neutral-500 truncate mt-0.5">
                          {opt.shortDesc}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {opt.badge !== undefined && opt.badge !== null && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          opt.badgeColor || 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && (
                      <Check className="w-4 h-4 text-emerald-700 stroke-[2.5]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
