import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string;
  badgeColor?: string;
  description?: string;
}

interface CustomDropdownProps {
  label?: string;
  value: string;
  options: (DropdownOption | string)[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  align?: 'left' | 'right';
  icon?: React.ReactNode;
  width?: string;
  widthClass?: string;
}

export const CustomDropdown: React.FC<CustomDropdownProps> = ({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select...',
  className = '',
  buttonClassName = '',
  menuClassName = '',
  align = 'left',
  icon,
  width = 'w-full',
  widthClass,
}) => {
  const effectiveWidth = widthClass || width || 'w-full';
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Normalize options
  const normalizedOptions: DropdownOption[] = options.map((opt) => {
    if (typeof opt === 'string') {
      return { value: opt, label: opt };
    }
    return opt;
  });

  const selectedOption = normalizedOptions.find((o) => o.value === value);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <div ref={dropdownRef} className={`relative ${effectiveWidth} ${className}`}>
      {label && (
        <span className="text-[10px] font-bold text-[#78716c] uppercase block mb-1">
          {label}
        </span>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 bg-white hover:bg-[#fdfbf8] border border-[#ebe4d8] rounded-xl text-xs font-bold text-[#111115] transition-all shadow-2xs active:scale-[0.99] focus:outline-none focus:ring-1 focus:ring-[#111115] ${
          isOpen ? 'border-[#111115] ring-1 ring-[#111115]' : ''
        } ${buttonClassName}`}
      >
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          {icon && <span className="shrink-0">{icon}</span>}
          {selectedOption?.icon && <span className="shrink-0">{selectedOption.icon}</span>}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#6b655e] shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#111115]' : ''
          }`}
        />
      </button>

      {/* Popup Menu (Quick Add Section Style) */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[1px]"
            onClick={() => setIsOpen(false)}
          />
          <div
            className={`absolute ${
              align === 'right' ? 'right-0' : 'left-0'
            } mt-1.5 min-w-full sm:min-w-[200px] w-full max-w-[calc(100vw-2rem)] max-h-64 overflow-y-auto bg-white rounded-[20px] shadow-xl border border-[#ebe4d8] p-1.5 z-50 space-y-1 animate-in fade-in zoom-in-95 duration-150 ${menuClassName}`}
          >
            {normalizedOptions.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? 'bg-[#111115] text-white shadow-xs'
                      : 'text-[#111115] hover:bg-[#fbf3e1] hover:text-[#5e481b]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                    <div className="truncate">
                      <div className="truncate">{opt.label}</div>
                      {opt.description && (
                        <div
                          className={`text-[10px] font-normal truncate ${
                            isSelected ? 'text-stone-300' : 'text-[#78716c]'
                          }`}
                        >
                          {opt.description}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-1">
                    {opt.badge && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md font-extrabold ${
                          opt.badgeColor ||
                          (isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-stone-100 text-stone-700')
                        }`}
                      >
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
