import React, { useState } from 'react';
import {
  X,
  Smartphone,
  Download,
  Share2,
  PlusSquare,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

export const InstallAppModal: React.FC = () => {
  const { isInstallModalOpen, setIsInstallModalOpen } = useFinance();
  const [activeTab, setActiveTab] = useState<'android' | 'iphone'>('android');
  const [isInstalling, setIsInstalling] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  if (!isInstallModalOpen) return null;

  const handleInstallClick = () => {
    setIsInstalling(true);
    setTimeout(() => {
      setIsInstalling(false);
      setIsInstalled(true);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white border border-[#ebe4d8] rounded-[26px] max-w-md w-full overflow-hidden shadow-2xl relative">
        {/* Header */}
        <div className="bg-[#fdfbf8] border-b border-[#ebe4d8] p-5 relative">
          <button
            onClick={() => setIsInstallModalOpen(false)}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#faf7f2] hover:bg-[#f2ece2] border border-[#ebe4d8] flex items-center justify-center text-[#5e5851] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#e9f7ee] border border-[#bee2cc] flex items-center justify-center text-[#1d5235]">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#6b5122]">
                  Mobile App
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#e9f7ee] text-[#1d5235] border border-[#bee2cc]">
                  Fast &amp; Offline
                </span>
              </div>
              <h3 className="text-base font-extrabold text-[#1e1e24]">Install Grow Naturals App</h3>
            </div>
          </div>
        </div>

        {/* OS Selector Tabs */}
        <div className="p-3.5 bg-[#faf7f2] border-b border-[#ebe4d8] flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('android')}
            className={`flex-1 py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'android'
                ? 'bg-[#111115] text-white'
                : 'bg-white border border-[#ebe4d8] text-[#5e5851] hover:bg-[#fdfbf8]'
            }`}
          >
            <span>🤖</span>
            <span>Android (Chrome / APK)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('iphone')}
            className={`flex-1 py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'iphone'
                ? 'bg-[#111115] text-white'
                : 'bg-white border border-[#ebe4d8] text-[#5e5851] hover:bg-[#fdfbf8]'
            }`}
          >
            <span>🍎</span>
            <span>iPhone (iOS Safari)</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4">
          {activeTab === 'android' ? (
            <div className="space-y-4">
              <div className="p-4 bg-[#e9f7ee] border border-[#c3e6cf] rounded-[20px] text-xs space-y-1.5">
                <div className="font-bold text-[#122b1d] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#1d5235]" />
                  <span>Android Native Experience</span>
                </div>
                <p className="text-[11px] text-[#286342] leading-relaxed">
                  Install Grow Naturals on your Android home screen as a standalone application. Enjoy instant 2-second expense logging, offline balances, and Material You styling.
                </p>
              </div>

              <div className="space-y-2 text-xs text-[#1e1e24]">
                <div className="flex items-start gap-3 p-3 bg-[#fdfbf8] rounded-[18px] border border-[#ebe4d8]">
                  <span className="w-5 h-5 rounded-full bg-[#111115] text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div>
                    <span className="font-bold block">One-Click Install</span>
                    <span className="text-[11px] text-[#6b655e]">
                      Tap the button below or tap Chrome menu (⋮) &gt; &quot;Install app&quot;
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-[#fdfbf8] rounded-[18px] border border-[#ebe4d8]">
                  <span className="w-5 h-5 rounded-full bg-[#111115] text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div>
                    <span className="font-bold block">Launches in Fullscreen</span>
                    <span className="text-[11px] text-[#6b655e]">
                      No browser URL bar, floating expense FAB button, and live bank tracking.
                    </span>
                  </div>
                </div>
              </div>

              {isInstalled ? (
                <div className="w-full py-2.5 bg-[#e9f7ee] border border-[#bee2cc] text-[#1d5235] rounded-full text-xs font-bold flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Grow Naturals is Ready on Home Screen!</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  disabled={isInstalling}
                  className="w-full py-2.5 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>{isInstalling ? 'Configuring App...' : 'Install Grow Naturals on Android'}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 bg-[#eef5fc] border border-[#d0e2f4] rounded-[20px] text-xs space-y-1.5">
                <div className="font-bold text-[#142538] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#1d4d7a]" />
                  <span>Apple iPhone (iOS Safari)</span>
                </div>
                <p className="text-[11px] text-[#35628c] leading-relaxed">
                  Add Grow Naturals to your iPhone Home Screen. Experience the Cupertino Dynamic Island, frosted-glass Tab Bar, and Face ID protected Vault.
                </p>
              </div>

              <div className="space-y-2 text-xs text-[#1e1e24]">
                <div className="flex items-start gap-3 p-3 bg-[#fdfbf8] rounded-[18px] border border-[#ebe4d8]">
                  <div className="w-7 h-7 rounded-full bg-[#eef5fc] border border-[#d0e2f4] text-[#1d4d7a] flex items-center justify-center shrink-0">
                    <Share2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-bold block">Step 1: Tap Share Icon</span>
                    <span className="text-[11px] text-[#6b655e]">
                      At the bottom of your Safari screen, tap the Share button (⎋).
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-[#fdfbf8] rounded-[18px] border border-[#ebe4d8]">
                  <div className="w-7 h-7 rounded-full bg-[#fbf3e1] border border-[#f0e0be] text-[#6b5122] flex items-center justify-center shrink-0">
                    <PlusSquare className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-bold block">Step 2: Add to Home Screen</span>
                    <span className="text-[11px] text-[#6b655e]">
                      Scroll down in the action sheet and tap <strong>&quot;Add to Home Screen&quot; (⊞)</strong>.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-[#fdfbf8] rounded-[18px] border border-[#ebe4d8]">
                  <div className="w-7 h-7 rounded-full bg-[#e9f7ee] border border-[#c3e6cf] text-[#1d5235] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-bold block">Step 3: Launch Like a Native App</span>
                    <span className="text-[11px] text-[#6b655e]">
                      Tap <strong>&quot;Add&quot;</strong> in the top-right corner. Grow Naturals will now open like any App Store app!
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsInstallModalOpen(false)}
                className="w-full py-2.5 bg-[#111115] hover:bg-black text-white rounded-full text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Got It, Thanks!</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Guarantee */}
        <div className="p-3 bg-[#fdfbf8] border-t border-[#ebe4d8] flex items-center justify-center gap-2 text-[10px] text-[#6b655e] font-bold">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1d5235]" />
          <span>Local storage encryption • 100% private financial data</span>
        </div>
      </div>
    </div>
  );
};
