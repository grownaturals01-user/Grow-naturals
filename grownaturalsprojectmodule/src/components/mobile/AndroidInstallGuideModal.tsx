import React from 'react';
import { AdaptiveModalShell } from '../common/AdaptiveModalShell';
import {
  Download,
  Smartphone,
  CheckCircle2,
  HardHat,
  Camera,
  WifiOff,
  Sparkles,
  Layers,
  ArrowRight,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

interface AndroidInstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstall: () => Promise<boolean>;
}

export const AndroidInstallGuideModal: React.FC<AndroidInstallGuideModalProps> = ({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  onInstall,
}) => {
  if (!isOpen) return null;

  return (
    <AdaptiveModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Install Grow Naturals for Android"
      subtitle="Run as a standalone native-grade app on Android"
      icon={<Smartphone className="w-5 h-5 text-[#143D2B]" />}
      defaultMode="popup"
      extendPopupWidth="max-w-xl"
      bodyClassName="p-4 sm:p-6 space-y-5 text-[#1E2522]"
      footer={
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-5 rounded-full font-bold text-xs text-[#5C6661] hover:text-[#1E2522] bg-[#FAF8F4] hover:bg-[#F7F3EC] border border-[#EAE5DC] transition-all text-center cursor-pointer"
          >
            Close
          </button>

          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={async () => {
                await onInstall();
                onClose();
              }}
              className="py-2.5 px-5 rounded-full font-bold text-xs text-white bg-black hover:bg-[#1E1E1E] transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-95 text-center"
            >
              <Download className="w-4 h-4 text-[#A7E3BF]" />
              <span>1-Tap Install on Android</span>
            </button>
          )}
        </div>
      }
    >
      {/* Installed Banner */}
      {isInstalled ? (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-emerald-950">Grow Naturals is Installed!</h4>
            <p className="text-xs text-emerald-800 mt-0.5">
              Running in standalone Android App mode with full offline caching and native performance.
            </p>
          </div>
        </div>
      ) : (
        /* Direct 1-Tap Trigger (if supported by Chrome on Android) */
        isInstallable && (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50 to-white border border-emerald-200 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
                Instant Android Installation
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-200/60 text-emerald-900">
                Google Chrome Verified
              </span>
            </div>
            <p className="text-xs text-neutral-600 font-medium">
              Your Android device supports 1-tap installation directly onto your app drawer and home screen.
            </p>
            <button
              type="button"
              onClick={async () => {
                await onInstall();
                onClose();
              }}
              className="w-full py-3 px-4 rounded-xl font-bold text-xs text-white bg-emerald-800 hover:bg-emerald-900 transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <Download className="w-4 h-4 text-emerald-300" />
              <span>Install Grow Naturals Android App Now</span>
            </button>
          </div>
        )
      )}

      {/* Step-by-Step Android Chrome Instructions */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-2">
          <span>Manual Android Chrome Setup (3 Simple Steps)</span>
        </h4>

        <div className="space-y-2.5">
          {/* Step 1 */}
          <div className="flex items-start gap-3 p-3 rounded-2xl bg-white border border-[#EAE5DC] shadow-2xs">
            <div className="w-7 h-7 rounded-full bg-black text-[#A7E3BF] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
              1
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E2522]">
                Tap the Three-Dot Menu (⋮)
              </div>
              <p className="text-[11px] text-[#5C6661] mt-0.5">
                In Google Chrome, tap the menu button in the top-right or bottom navigation bar.
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex items-start gap-3 p-3 rounded-2xl bg-white border border-[#EAE5DC] shadow-2xs">
            <div className="w-7 h-7 rounded-full bg-black text-[#A7E3BF] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
              2
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E2522]">
                Tap &quot;Install app&quot; or &quot;Add to Home screen&quot;
              </div>
              <p className="text-[11px] text-[#5C6661] mt-0.5">
                Select the option with the download/phone icon in the Chrome menu list.
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex items-start gap-3 p-3 rounded-2xl bg-white border border-[#EAE5DC] shadow-2xs">
            <div className="w-7 h-7 rounded-full bg-black text-[#A7E3BF] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
              3
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E2522]">
                Tap &quot;Install&quot; on the Android Prompt
              </div>
              <p className="text-[11px] text-[#5C6661] mt-0.5">
                Grow Naturals will be added to your Android Home Screen and App Drawer like an APK.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Android Native Features Grid */}
      <div className="pt-2 border-t border-[#F1EDE5]">
        <span className="text-[10px] font-bold text-[#6B726E] uppercase tracking-wider block mb-2">
          Why Install on Android?
        </span>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC] flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-[#185437] shrink-0" />
            <span className="font-semibold text-[#1E2522] text-[11px]">Full Offline Support</span>
          </div>

          <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC] flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#184B8C] shrink-0" />
            <span className="font-semibold text-[#1E2522] text-[11px]">Fullscreen (No URL Bar)</span>
          </div>

          <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC] flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#6B4E1B] shrink-0" />
            <span className="font-semibold text-[#1E2522] text-[11px]">Direct Camera Photo Logs</span>
          </div>

          <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAE5DC] flex items-center gap-2">
            <HardHat className="w-4 h-4 text-[#143D2B] shrink-0" />
            <span className="font-semibold text-[#1E2522] text-[11px]">One-Thumb Field Ergonomics</span>
          </div>
        </div>
      </div>
    </AdaptiveModalShell>
  );
};
