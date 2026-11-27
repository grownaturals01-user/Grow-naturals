import React from 'react';
import { Share, PlusSquare, Smartphone, Check } from 'lucide-react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';

interface IPhoneInstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstalled?: boolean;
}

export const IPhoneInstallGuideModal: React.FC<IPhoneInstallGuideModalProps> = ({
  isOpen,
  onClose,
  isInstalled = false,
}) => {
  if (!isOpen) return null;

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Grow Naturals on iPhone"
      subtitle="Install as a full-screen home screen app"
      icon={<Smartphone className="w-5 h-5" />}
      badge={
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E2F2E8] text-[#185437] border border-[#CBE4D4]">
          iOS App
        </span>
      }
      extendPopupWidth="max-w-lg"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-full bg-black text-white font-bold text-xs hover:bg-[#1E1E1E] transition-all text-center cursor-pointer shadow-xs ios-active-scale whitespace-nowrap shrink-0"
        >
          {isInstalled ? 'Done' : 'Got it, let me add it'}
        </button>
      }
    >
      <div className="space-y-4 text-xs">
        {isInstalled ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2 text-center">
            <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-xs">
              <Check className="w-5 h-5" />
            </div>
            <p className="font-bold text-sm">Grow Naturals is already installed on your iPhone!</p>
            <p className="text-[11px] text-emerald-700">
              You are currently running in standalone iOS app mode with offline storage enabled.
            </p>
          </div>
        ) : (
          <>
            {/* Feature Highlights */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC] shadow-2xs">
                <span className="font-extrabold text-[13px] text-[#1E2522] block">Full Screen</span>
                <span className="text-[10px] text-[#6B726E]">No Safari bars</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC] shadow-2xs">
                <span className="font-extrabold text-[13px] text-[#1E2522] block">Offline Cache</span>
                <span className="text-[10px] text-[#6B726E]">Works on site</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC] shadow-2xs">
                <span className="font-extrabold text-[13px] text-[#1E2522] block">1-Tap Launch</span>
                <span className="text-[10px] text-[#6B726E]">Direct Home icon</span>
              </div>
            </div>

            {/* Step-by-Step iOS Guide */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold text-[#6B726E] uppercase tracking-wider block">
                3 Easy Steps in Safari:
              </span>

              {/* Step 1 */}
              <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] flex items-center gap-3.5 shadow-2xs">
                <div className="w-9 h-9 rounded-xl bg-[#E9F2FC] text-[#184B8C] border border-[#D6E6F9] flex items-center justify-center shrink-0 font-extrabold text-sm">
                  1
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[#1E2522] text-xs">
                    Tap the <span className="text-[#184B8C] font-extrabold">Share button</span>
                  </p>
                  <p className="text-[11px] text-[#5C6661]">
                    Located in the bottom Safari toolbar (box with up-arrow)
                  </p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-[#E9F2FC] text-[#184B8C] flex items-center justify-center shrink-0">
                  <Share className="w-4 h-4" />
                </div>
              </div>

              {/* Step 2 */}
              <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] flex items-center gap-3.5 shadow-2xs">
                <div className="w-9 h-9 rounded-xl bg-[#FCF3E1] text-[#6B4E1B] border border-[#F3E5C8] flex items-center justify-center shrink-0 font-extrabold text-sm">
                  2
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[#1E2522] text-xs">
                    Select <span className="text-[#6B4E1B] font-extrabold">&quot;Add to Home Screen&quot;</span>
                  </p>
                  <p className="text-[11px] text-[#5C6661]">
                    Scroll down slightly in the share menu to find the plus icon
                  </p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-[#FCF3E1] text-[#6B4E1B] flex items-center justify-center shrink-0">
                  <PlusSquare className="w-4 h-4" />
                </div>
              </div>

              {/* Step 3 */}
              <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#EAE5DC] flex items-center gap-3.5 shadow-2xs">
                <div className="w-9 h-9 rounded-xl bg-[#E2F2E8] text-[#185437] border border-[#CBE4D4] flex items-center justify-center shrink-0 font-extrabold text-sm">
                  3
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[#1E2522] text-xs">
                    Tap <span className="text-[#185437] font-extrabold">&quot;Add&quot;</span> in the top right
                  </p>
                  <p className="text-[11px] text-[#5C6661]">
                    The Grow Naturals icon will now appear on your iPhone screen
                  </p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-[#E2F2E8] text-[#185437] flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4" />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AdaptiveModalShell>
  );
};
