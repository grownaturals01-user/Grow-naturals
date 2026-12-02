export type PastelCardTone = 'cream' | 'sky' | 'lavender' | 'peach' | 'mint' | 'rose';

export interface PastelKpiTheme {
  card: string;
  iconCircle: string;
  arrow: string;
  title: string;
  value: string;
  sub: string;
  pill: string;
  divider: string;
}

export const PASTEL_KPI_THEMES: Record<PastelCardTone, PastelKpiTheme> = {
  cream: {
    card: 'bg-[#fbf3e1] hover:bg-[#f9edd3] border border-[#f0e0be]',
    iconCircle: 'bg-white border border-[#f0e0be] text-[#6b5122] shadow-2xs',
    arrow: 'text-[#9a7432]',
    title: 'text-[#5e481b]',
    value: 'text-[#1e1e24]',
    sub: 'text-[#7c6131]',
    pill: 'bg-[#fbf3e1] text-[#5e481b] border border-[#f0e0be]',
    divider: 'border-[#f0e0be]/80',
  },
  sky: {
    card: 'bg-[#eef5fc] hover:bg-[#e3effa] border border-[#d0e2f4]',
    iconCircle: 'bg-white border border-[#d0e2f4] text-[#1d4d7a] shadow-2xs',
    arrow: 'text-[#43729e]',
    title: 'text-[#1d4870]',
    value: 'text-[#142538]',
    sub: 'text-[#35628c]',
    pill: 'bg-[#eef5fc] text-[#1d4870] border border-[#d0e2f4]',
    divider: 'border-[#d0e2f4]/80',
  },
  lavender: {
    card: 'bg-[#f2edfc] hover:bg-[#eae2fa] border border-[#ddd3f5]',
    iconCircle: 'bg-white border border-[#ddd3f5] text-[#482a82] shadow-2xs',
    arrow: 'text-[#6646a8]',
    title: 'text-[#482a82]',
    value: 'text-[#291352]',
    sub: 'text-[#5e4399]',
    pill: 'bg-[#f2edfc] text-[#482a82] border border-[#ddd3f5]',
    divider: 'border-[#ddd3f5]/80',
  },
  peach: {
    card: 'bg-[#fdf0e8] hover:bg-[#fbe6d9] border border-[#f2d6c4]',
    iconCircle: 'bg-white border border-[#f2d6c4] text-[#8a3a18] shadow-2xs',
    arrow: 'text-[#a85734]',
    title: 'text-[#6e2d18]',
    value: 'text-[#2a120a]',
    sub: 'text-[#8a472e]',
    pill: 'bg-[#fdf0e8] text-[#6e2d18] border border-[#f2d6c4]',
    divider: 'border-[#f2d6c4]/80',
  },
  mint: {
    card: 'bg-[#e9f7ee] hover:bg-[#ddf3e5] border border-[#c3e6cf]',
    iconCircle: 'bg-white border border-[#c3e6cf] text-[#1d5235] shadow-2xs',
    arrow: 'text-[#377853]',
    title: 'text-[#1d5235]',
    value: 'text-[#122b1d]',
    sub: 'text-[#286342]',
    pill: 'bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]',
    divider: 'border-[#c3e6cf]/80',
  },
  rose: {
    card: 'bg-[#fdecef] hover:bg-[#fbe0e5] border border-[#f6cad3]',
    iconCircle: 'bg-white border border-[#f6cad3] text-[#9b2c43] shadow-2xs',
    arrow: 'text-[#b44b63]',
    title: 'text-[#881d38]',
    value: 'text-[#3b0c18]',
    sub: 'text-[#9b3d54]',
    pill: 'bg-[#fdecef] text-[#881d38] border border-[#f6cad3]',
    divider: 'border-[#f6cad3]/80',
  },
};

export const PASTEL_TONE_SEQUENCE: PastelCardTone[] = [
  'cream',
  'sky',
  'lavender',
  'peach',
  'mint',
  'rose',
];

export const KPI_STRIP_WRAPPER =
  'bg-white rounded-[26px] border border-[#ebe4d8] p-3.5 sm:p-4 shadow-2xs';

export const SECTION_CARD =
  'bg-white rounded-[26px] border border-[#ebe4d8] p-4 sm:p-6 space-y-4 shadow-2xs';

export const SUB_CARD =
  'rounded-[20px] bg-[#fdfbf8] hover:bg-white border border-[#ebe4d8] hover:border-[#d8cebe] p-4 transition-colors shadow-2xs';

export const HEADER_ICON_BOX =
  'w-10 h-10 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] flex items-center justify-center shrink-0';

export const DARK_CTA_PILL =
  'bg-[#111115] hover:bg-black text-white rounded-full px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap';

export const MINT_PILL_BTN =
  'bg-[#e9f7ee] hover:bg-[#daf0e2] border border-[#bee2cc] text-[#1d5235] rounded-full px-3 py-1 text-[11px] font-bold whitespace-nowrap transition-colors';

export const NEUTRAL_PILL_BTN =
  'bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] text-[#4b4640] rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors';

export const EDIT_CIRCLE_BTN =
  'w-7 h-7 rounded-full bg-[#fbf3e1] hover:bg-[#f5e6c5] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center transition-colors';

export const DELETE_CIRCLE_BTN =
  'w-7 h-7 rounded-full bg-[#fdecef] hover:bg-[#f9d8de] border border-[#f6cad3] text-[#9b2c43] flex items-center justify-center transition-colors';
