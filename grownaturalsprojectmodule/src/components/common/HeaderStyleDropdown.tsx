import React, { useState, useRef, useEffect, ReactNode } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface DropdownOption<T = string> {
  value: T;
  label: string;
  badge?: string | number | null;
  badgeColor?: string;
  icon?: ReactNode;
  description?: string;
}

export interface HeaderStyleDropdownProps<T = string> {
  value: T;
  onChange: (value: T) => void;
  options: DropdownOption<T>[];
  label?: string;
  icon?: ReactNode;
  title?: string;
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  align?: 'left' | 'right';
  size?: 'sm' | 'md';
  disabled?: boolean;
}

export function HeaderStyleDropdown<T = string>({
  value,
  onChange,
  options,
  label,
  icon,
  title,
  placeholder = 'Select option...',
  className = '',
  buttonClassName = '',
  menuClassName = '',
  align = 'left',
  size = 'md',
  disabled = false,
}: HeaderStyleDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(opt => opt.value === value);

  // Close on outside click and Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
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
  }, [isOpen]);

  const handleSelect = (val: T) => {
    onChange(val);
    setIsOpen(false);
  };

  const isSmall = size === 'sm';

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      {/* Trigger Button: Minimal rounded-full pill matching screenshot */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(prev => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={`flex items-center gap-2 rounded-full font-bold transition-all duration-200 border shadow-2xs select-none cursor-pointer ${
          isSmall ? 'px-3 py-1.5 text-xs' : 'px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm'
        } ${
          isOpen
            ? 'bg-[#111827] text-white border-[#111827] shadow-sm ring-2 ring-blue-500/25'
            : 'bg-white hover:bg-neutral-50 text-neutral-800 border-neutral-200/90 hover:border-neutral-300'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${buttonClassName}`}
      >
        {/* Left Icon */}
        {icon && (
          <div
            className={`flex items-center justify-center shrink-0 transition-colors ${
              isSmall ? 'w-4 h-4' : 'w-4 h-4'
            } ${isOpen ? 'text-white' : 'text-neutral-600'}`}
          >
            {icon}
          </div>
        )}

        {/* Center Label & Selected Value */}
        <div className="flex items-center gap-1.5 min-w-0">
          {label && (
            <span
              className={`font-bold tracking-tight truncate ${
                isOpen ? 'text-white' : 'text-neutral-900'
              }`}
            >
              {label}:
            </span>
          )}

          <span className="truncate font-bold">
            {selectedOption ? selectedOption.label : placeholder}
          </span>

          {selectedOption?.badge !== undefined && selectedOption.badge !== null && (
            <span
              className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                isOpen
                  ? 'bg-white/20 text-white'
                  : selectedOption.badgeColor || 'bg-neutral-100 text-neutral-800'
              }`}
            >
              {selectedOption.badge}
            </span>
          )}
        </div>

        {/* Rotating Chevron Down Icon */}
        <ChevronDown
          className={`shrink-0 transition-transform duration-200 ${
            isSmall ? 'w-3.5 h-3.5' : 'w-4 h-4'
          } ${
            isOpen ? 'rotate-180 text-white' : 'text-neutral-500'
          }`}
        />
      </button>

      {/* Dropdown Menu Panel: Minimal White Rounded Card matching screenshot */}
      {isOpen && (
        <div
          role="listbox"
          className={`absolute mt-2 min-w-[210px] w-max max-w-[92vw] sm:max-w-[340px] bg-white rounded-[24px] border border-neutral-200/80 shadow-[0_16px_40px_rgba(0,0,0,0.12)] p-2.5 z-50 animate-fade-in ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${menuClassName}`}
        >
          {title && (
            <div className="pb-1.5 px-3 pt-1 border-b border-neutral-100 mb-1 flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                {title}
              </span>
              <span className="text-[10px] font-bold text-neutral-400">
                {options.length}
              </span>
            </div>
          )}

          {/* Options List with clean bold typography and vibrant icons */}
          <div className="space-y-0.5 max-h-[300px] overflow-y-auto overscroll-contain">
            {options.map(option => {
              const isSelected = option.value === value;
              return (
                <button
                  key={String(option.value)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(option.value)}
                  className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-neutral-100 text-neutral-950 font-extrabold'
                      : 'hover:bg-neutral-50 text-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {option.icon && (
                      <div className="shrink-0 text-neutral-600">
                        {option.icon}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="truncate">
                          {option.label}
                        </span>
                        {option.badge !== undefined && option.badge !== null && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                              option.badgeColor || 'bg-neutral-100 text-neutral-700'
                            }`}
                          >
                            {option.badge}
                          </span>
                        )}
                      </div>
                      {option.description && (
                        <p className="text-[10px] text-neutral-400 truncate mt-0.5 font-normal">
                          {option.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <Check className="w-4 h-4 text-neutral-900 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
