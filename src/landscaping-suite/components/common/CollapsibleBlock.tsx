import React from 'react';
import { ChevronDown } from 'lucide-react';

interface BlockToggleButtonProps {
  isOpen: boolean;
  onToggle: () => void;
  title?: string;
}

export const BlockToggleButton: React.FC<BlockToggleButtonProps> = ({
  isOpen,
  onToggle,
  title = 'section',
}) => {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-expanded={isOpen}
      title={isOpen ? `Collapse ${title}` : `Expand ${title}`}
      className="px-2.5 py-1.5 rounded-full bg-[#F7F3EC] hover:bg-[#EAE3D7] border border-[#E6DFD3] text-[11px] font-bold text-[#3B423D] hover:text-black inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
    >
      <span>{isOpen ? 'Hide' : 'Show'}</span>
      <ChevronDown
        className={`w-3.5 h-3.5 transition-transform duration-300 ease-out ${
          isOpen ? 'rotate-180' : 'rotate-0'
        }`}
      />
    </button>
  );
};

interface CollapsibleBodyProps {
  isOpen: boolean;
  children: React.ReactNode;
  className?: string;
}

export const CollapsibleBody: React.FC<CollapsibleBodyProps> = ({
  isOpen,
  children,
  className,
}) => {
  return (
    <div
      className={`grid grid-cols-1 w-full min-w-0 transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
      }`}
      aria-hidden={!isOpen}
    >
      <div className={isOpen ? 'overflow-visible min-h-0 w-full min-w-0' : 'overflow-hidden min-h-0 w-full min-w-0'}>
        {className ? <div className={`w-full min-w-0 ${className}`}>{children}</div> : children}
      </div>
    </div>
  );
};
