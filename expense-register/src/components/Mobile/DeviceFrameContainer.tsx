import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { AndroidAppView } from './AndroidAppView';
import { IPhoneAppView } from './IPhoneAppView';
import { 
  Monitor, 
  Smartphone, 
  Apple, 
  Maximize2, 
  Minimize2, 
  RotateCw, 
  X,
  Sparkles,
  Download
} from 'lucide-react';

export const DeviceFrameContainer: React.FC = () => {
  const { appDeviceMode, setAppDeviceMode, setIsInstallModalOpen } = useFinance();
  const [scale, setScale] = useState<number>(1);
  const [isFullDeviceView, setIsFullDeviceView] = useState<boolean>(false);

  if (appDeviceMode === 'desktop') return null;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-between overflow-y-auto animate-fadeIn select-none">
      {/* Top Floating Control Bar - Responsive & Adaptive */}
      <header className="w-full max-w-6xl px-3 sm:px-4 py-2 sm:py-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/90 backdrop-blur-lg text-white z-50 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
            {appDeviceMode === 'android' ? (
              <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
            ) : (
              <Apple className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-bold text-xs sm:text-sm tracking-tight">
                {appDeviceMode === 'android' ? 'Google Pixel • Android' : 'Apple iPhone • iOS'}
              </span>
              <span className="px-1.5 py-0.2 rounded-full text-[9px] sm:text-[10px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-0.5">
                <Sparkles className="w-2.5 h-2.5" /> Interactive
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden md:block">
              {appDeviceMode === 'android'
                ? 'Material You Dynamic Theme, FAB & Native Navigation'
                : 'Cupertino Frosted Glass, Dynamic Island & Apple Wallet UX'}
            </p>
          </div>
        </div>

        {/* Device Switcher Pills (Responsive) */}
        <div className="flex items-center gap-1 bg-slate-800/80 p-0.5 sm:p-1 rounded-xl border border-white/10">
          <button
            onClick={() => setAppDeviceMode('desktop')}
            className="flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition"
            title="Return to Desktop Dashboard"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Web</span>
          </button>
          
          <button
            onClick={() => setAppDeviceMode('android')}
            className={`flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-semibold transition ${
              appDeviceMode === 'android'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-200" />
            <span>Android</span>
          </button>

          <button
            onClick={() => setAppDeviceMode('iphone')}
            className={`flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-semibold transition ${
              appDeviceMode === 'iphone'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Apple className="w-3.5 h-3.5 text-indigo-200" />
            <span>iPhone</span>
          </button>
        </div>

        {/* Quick Actions (Responsive) */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={() => setIsInstallModalOpen(true)}
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install App</span>
          </button>

          <button
            onClick={() => setScale(s => (s === 1 ? 0.85 : s === 0.85 ? 1 : 1))}
            className="p-1.5 sm:p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition hidden md:flex items-center justify-center"
            title="Toggle zoom scale"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsFullDeviceView(!isFullDeviceView)}
            className="p-1.5 sm:p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition hidden sm:flex items-center justify-center"
            title="Toggle full screen phone view"
          >
            {isFullDeviceView ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setAppDeviceMode('desktop')}
            className="p-1.5 sm:p-2 rounded-xl text-slate-400 hover:text-white hover:bg-red-500/20 hover:text-red-300 transition"
            title="Close mobile preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Simulator Viewport */}
      <main className="flex-1 w-full min-h-0 flex items-center justify-center p-2 sm:p-4 overflow-y-auto relative">
        {/* Subtle background glow */}
        <div className={`absolute w-[min(400px,80vw)] h-[min(400px,80vw)] rounded-full blur-[120px] pointer-events-none opacity-20 ${
          appDeviceMode === 'android' ? 'bg-emerald-500' : 'bg-indigo-500'
        }`} />

        {/* Physical Device Enclosure (Responsive height and frame on smaller screens) */}
        {appDeviceMode === 'android' ? (
          /* Android / Pixel Chassis */
          <div 
            style={{ transform: `scale(${scale})`, transformOrigin: 'center center' }}
            className={`relative transition-all duration-300 shadow-2xl max-w-full ${
              isFullDeviceView 
                ? 'w-full h-full max-w-[440px] rounded-none sm:rounded-[40px] p-0 sm:p-2 bg-stone-900 border-none sm:border-2 sm:border-stone-700' 
                : 'rounded-[36px] sm:rounded-[46px] p-2 sm:p-3 bg-gradient-to-b from-stone-700 via-stone-800 to-stone-900 border-2 sm:border-4 border-stone-600/80 ring-1 ring-white/20'
            }`}
          >
            {/* Screen Inner */}
            <div className="w-[min(360px,calc(100vw-32px))] sm:w-[390px] h-[min(680px,calc(100dvh-132px))] sm:h-[min(780px,calc(100dvh-120px))] rounded-[30px] sm:rounded-[38px] overflow-hidden bg-stone-950 relative shadow-inner">
              <AndroidAppView onExitPreview={() => setAppDeviceMode('desktop')} />
            </div>
          </div>
        ) : (
          /* iPhone / Cupertino Chassis */
          <div 
            style={{ transform: `scale(${scale})`, transformOrigin: 'center center' }}
            className={`relative transition-all duration-300 shadow-2xl max-w-full ${
              isFullDeviceView
                ? 'w-full h-full max-w-[440px] rounded-none sm:rounded-[44px] p-0 sm:p-2 bg-slate-900 border-none sm:border-2 sm:border-slate-700'
                : 'rounded-[40px] sm:rounded-[52px] p-2 sm:p-3 bg-gradient-to-b from-slate-600 via-slate-800 to-slate-900 border-2 sm:border-4 border-slate-500/80 ring-1 ring-white/25'
            }`}
          >
            {/* Screen Inner */}
            <div className="w-[min(360px,calc(100vw-32px))] sm:w-[390px] h-[min(680px,calc(100dvh-132px))] sm:h-[min(780px,calc(100dvh-120px))] rounded-[34px] sm:rounded-[44px] overflow-hidden bg-black relative shadow-inner">
              <IPhoneAppView onExitPreview={() => setAppDeviceMode('desktop')} />
            </div>
          </div>
        )}
      </main>

      {/* Bottom Hint Banner */}
      <footer className="w-full text-center py-2 px-3 text-[11px] text-slate-400 bg-slate-900/60 border-t border-white/5 shrink-0">
        💡 <strong className="text-slate-200">Tip:</strong> All transactions, loans, accounts &amp; vault are live. Tap bottom tabs to switch screens, or open any full page anytime!
      </footer>
    </div>
  );
};
