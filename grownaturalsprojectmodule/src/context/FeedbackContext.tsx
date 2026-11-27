import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, ShieldAlert } from 'lucide-react';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'primary';
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

interface FeedbackContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
  confirmAction: (options: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackContextValue | undefined>(undefined);

export const FeedbackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const confirmRef = useRef<PendingConfirm | null>(null);
  confirmRef.current = pendingConfirm;

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const confirmAction = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      if (confirmRef.current) {
        confirmRef.current.resolve(false);
      }
      setPendingConfirm({ ...options, resolve });
    });
  }, []);

  const handleCloseConfirm = useCallback((result: boolean) => {
    setPendingConfirm((current) => {
      if (current) {
        current.resolve(result);
      }
      return null;
    });
  }, []);

  useEffect(() => {
    if (!pendingConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseConfirm(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingConfirm, handleCloseConfirm]);

  return (
    <FeedbackContext.Provider value={{ showToast, confirmAction }}>
      {children}

      {/* Floating Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="no-print fixed bottom-20 sm:bottom-6 right-4 z-[95] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
        >
          {toasts.map((toast) => {
            const toneClasses =
              toast.tone === 'error'
                ? 'bg-[#7D263A] text-white border-[#9B3B4E]'
                : toast.tone === 'warning'
                ? 'bg-[#7A5108] text-white border-[#B45309]'
                : toast.tone === 'info'
                ? 'bg-[#184B8C] text-white border-[#2361A4]'
                : 'bg-[#143D2B] text-white border-[#1D5B3F]';

            return (
              <div
                key={toast.id}
                className={`pointer-events-auto flex items-center justify-between gap-2.5 px-4 py-3 rounded-2xl border shadow-xl text-xs font-bold animate-fade-in ${toneClasses}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {toast.tone === 'error' ? (
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                  ) : toast.tone === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  ) : toast.tone === 'info' ? (
                    <Info className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#A7E3BF]" />
                  )}
                  <span className="leading-snug">{toast.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-full hover:bg-white/15 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* In-App Confirmation Modal (replaces blocked browser alert/confirm dialogs) */}
      {pendingConfirm && (
        <div
          className="no-print fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in"
          onClick={() => handleCloseConfirm(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="in-app-confirm-title"
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl border border-[#EAE5DC] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 space-y-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    pendingConfirm.tone === 'danger'
                      ? 'bg-[#FAE8EC] text-[#7D263A] border border-[#F2D1D9]'
                      : pendingConfirm.tone === 'warning'
                      ? 'bg-[#FEF5DE] text-[#7A5108] border border-[#F2D896]'
                      : 'bg-[#E2F2E8] text-[#143D2B] border border-[#CBE4D4]'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="in-app-confirm-title"
                    className="text-base font-extrabold text-[#1E2522]"
                  >
                    {pendingConfirm.title}
                  </h3>
                  <p className="text-xs text-[#5C6661] mt-1 leading-relaxed">
                    {pendingConfirm.message}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#FAF8F4] border-t border-[#EAE5DC] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleCloseConfirm(false)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#4B524E] bg-white hover:bg-[#EFE9DF] border border-[#E6DFD3] transition-colors cursor-pointer"
              >
                {pendingConfirm.cancelLabel || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => handleCloseConfirm(true)}
                className={`px-4 py-2 rounded-full text-xs font-bold text-white transition-colors cursor-pointer ${
                  pendingConfirm.tone === 'danger'
                    ? 'bg-[#9F1239] hover:bg-[#881337]'
                    : pendingConfirm.tone === 'warning'
                    ? 'bg-[#B45309] hover:bg-[#92400E]'
                    : 'bg-[#143D2B] hover:bg-[#0F2F21]'
                }`}
              >
                {pendingConfirm.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
};

export const useFeedback = (): FeedbackContextValue => {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error('useFeedback must be used within a FeedbackProvider');
  }
  return ctx;
};
