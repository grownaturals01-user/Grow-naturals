import React from 'react';
import { Pencil, Trash2, Camera, FileText } from 'lucide-react';

export type ActionButtonSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<ActionButtonSize, { button: string; icon: string }> = {
  xs: { button: 'w-5 h-5', icon: 'w-2.5 h-2.5' },
  sm: { button: 'w-6 h-6', icon: 'w-3 h-3' },
  md: { button: 'w-7 h-7', icon: 'w-3.5 h-3.5' },
  lg: { button: 'w-8 h-8', icon: 'w-3.5 h-3.5' },
};

export const PHOTO_ICON_BUTTON_BASE =
  'inline-flex items-center justify-center rounded-full bg-[#ECE6FA] hover:bg-[#DFD6F7] text-[#4E2F8E] border border-[#DFD8F7] transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed';

export const PDF_ICON_BUTTON_BASE =
  'inline-flex items-center justify-center rounded-full bg-[#F4F3F0] hover:bg-[#EAE7E1] text-[#333835] border border-[#E6DFD3] transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed';

export const EDIT_ICON_BUTTON_BASE =
  'inline-flex items-center justify-center rounded-full bg-[#FCF3E1] hover:bg-[#F7E8C9] text-[#7A5108] border border-[#F3E5C8] transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed';

export const DELETE_ICON_BUTTON_BASE =
  'inline-flex items-center justify-center rounded-full bg-[#FAE8EC] hover:bg-[#F5D6DD] text-[#7D263A] border border-[#F2D1D9] transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed';

export const EDIT_PILL_BUTTON_BASE =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FCF3E1] hover:bg-[#F7E8C9] text-[#7A5108] border border-[#F3E5C8] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed';

export const DELETE_PILL_BUTTON_BASE =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FAE8EC] hover:bg-[#F5D6DD] text-[#7D263A] border border-[#F2D1D9] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed';

interface ActionIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: ActionButtonSize;
  iconClassName?: string;
}

export const PhotoActionButton: React.FC<ActionIconButtonProps> = ({
  size = 'md',
  className = '',
  iconClassName = '',
  type = 'button',
  title = 'Photos',
  'aria-label': ariaLabel,
  ...props
}) => {
  const dims = SIZE_CLASSES[size];
  return (
    <button
      type={type}
      title={title}
      aria-label={ariaLabel || title}
      className={`${PHOTO_ICON_BUTTON_BASE} ${dims.button} ${className}`.trim()}
      {...props}
    >
      <Camera className={`${dims.icon} ${iconClassName}`.trim()} />
    </button>
  );
};

export const PdfActionButton: React.FC<ActionIconButtonProps> = ({
  size = 'md',
  className = '',
  iconClassName = '',
  type = 'button',
  title = 'PDF Summary',
  'aria-label': ariaLabel,
  ...props
}) => {
  const dims = SIZE_CLASSES[size];
  return (
    <button
      type={type}
      title={title}
      aria-label={ariaLabel || title}
      className={`${PDF_ICON_BUTTON_BASE} ${dims.button} ${className}`.trim()}
      {...props}
    >
      <FileText className={`${dims.icon} ${iconClassName}`.trim()} />
    </button>
  );
};

export const EditActionButton: React.FC<ActionIconButtonProps> = ({
  size = 'md',
  className = '',
  iconClassName = '',
  type = 'button',
  title = 'Edit',
  'aria-label': ariaLabel,
  ...props
}) => {
  const dims = SIZE_CLASSES[size];
  return (
    <button
      type={type}
      title={title}
      aria-label={ariaLabel || title}
      className={`${EDIT_ICON_BUTTON_BASE} ${dims.button} ${className}`.trim()}
      {...props}
    >
      <Pencil className={`${dims.icon} ${iconClassName}`.trim()} />
    </button>
  );
};

export const DeleteActionButton: React.FC<ActionIconButtonProps> = ({
  size = 'md',
  className = '',
  iconClassName = '',
  type = 'button',
  title = 'Delete',
  'aria-label': ariaLabel,
  ...props
}) => {
  const dims = SIZE_CLASSES[size];
  return (
    <button
      type={type}
      title={title}
      aria-label={ariaLabel || title}
      className={`${DELETE_ICON_BUTTON_BASE} ${dims.button} ${className}`.trim()}
      {...props}
    >
      <Trash2 className={`${dims.icon} ${iconClassName}`.trim()} />
    </button>
  );
};
