import React, { useState, useEffect } from 'react';
import { ShieldCheck, Lock, Delete, X, AlertCircle, KeyRound } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

export const PrivatePinModal: React.FC = () => {
  const {
    isPrivatePinModalOpen,
    setIsPrivatePinModalOpen,
    unlockPrivateVault,
    vaultPin,
  } = useFinance();

  const [enteredPin, setEnteredPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (isPrivatePinModalOpen) {
      setEnteredPin('');
      setErrorMsg('');
      setShake(false);
    }
  }, [isPrivatePinModalOpen]);

  // Handle keyboard inputs
  useEffect(() => {
    if (!isPrivatePinModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        setIsPrivatePinModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPrivatePinModalOpen, enteredPin]);

  if (!isPrivatePinModalOpen) return null;

  const handleDigit = (digit: string) => {
    if (enteredPin.length < 4) {
      const nextPin = enteredPin + digit;
      setEnteredPin(nextPin);
      setErrorMsg('');

      if (nextPin.length === 4) {
        verifyPin(nextPin);
      }
    }
  };

  const handleBackspace = () => {
    setEnteredPin((prev) => prev.slice(0, -1));
    setErrorMsg('');
  };

  const handleClear = () => {
    setEnteredPin('');
    setErrorMsg('');
  };

  const verifyPin = (pinToTest: string) => {
    const success = unlockPrivateVault(pinToTest);
    if (success) {
      setIsPrivatePinModalOpen(false);
    } else {
      setErrorMsg('Incorrect PIN. Please try again.');
      setShake(true);
      setTimeout(() => {
        setShake(false);
        setEnteredPin('');
      }, 500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`bg-white border border-[#ebe4d8] w-full max-w-sm rounded-[26px] shadow-2xl p-6 sm:p-8 flex flex-col items-center relative text-center transition-all ${
          shake ? 'animate-bounce' : ''
        }`}
      >
        <button
          onClick={() => setIsPrivatePinModalOpen(false)}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] flex items-center justify-center text-[#6b655e] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Lock Icon */}
        <div className="w-16 h-16 rounded-2xl bg-[#fbf3e1] border border-[#f0e0be] text-[#5e481b] flex items-center justify-center shadow-2xs mb-4">
          <Lock className="w-7 h-7" />
        </div>

        <h3 className="text-xl font-extrabold text-[#111115] font-serif">Private Vault</h3>
        <p className="text-xs text-[#6b655e] mt-1 mb-6">
          Enter 4-digit security PIN to access discreet personal finances
        </p>

        {/* PIN Digit Indicators */}
        <div className="flex items-center justify-center gap-4 mb-6">
          {[0, 1, 2, 3].map((idx) => {
            const isFilled = enteredPin.length > idx;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full transition-all duration-200 ${
                  isFilled
                    ? 'bg-[#111115] scale-110 ring-4 ring-[#fbf3e1]'
                    : 'bg-[#e8e1d5] scale-95'
                }`}
              />
            );
          })}
        </div>

        {errorMsg ? (
          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 mb-4 animate-shake">
            <AlertCircle className="w-4 h-4" />
            <span>{errorMsg}</span>
          </div>
        ) : (
          <div className="text-[11px] text-[#a8a29e] mb-4 flex items-center gap-1">
            <KeyRound className="w-3.5 h-3.5 text-amber-600" />
            <span>Default PIN: <strong className="text-[#3c2a1d]">{vaultPin}</strong></span>
          </div>
        )}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[260px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              onClick={() => handleDigit(num)}
              className="h-14 rounded-2xl bg-[#fdfbf8] hover:bg-[#fbf3e1] active:scale-95 border border-[#ebe4d8] font-bold text-lg text-[#111115] shadow-2xs transition-all flex items-center justify-center"
            >
              {num}
            </button>
          ))}
          <button
            onClick={handleClear}
            className="h-14 rounded-2xl bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] active:scale-95 text-xs font-bold text-[#6b655e] transition-all flex items-center justify-center"
          >
            Clear
          </button>
          <button
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-[#fdfbf8] hover:bg-[#fbf3e1] active:scale-95 border border-[#ebe4d8] font-bold text-lg text-[#111115] shadow-2xs transition-all flex items-center justify-center"
          >
            0
          </button>
          <button
            onClick={handleBackspace}
            className="h-14 rounded-2xl bg-[#faf7f2] hover:bg-[#f2ece1] border border-[#ebe4d8] active:scale-95 text-[#6b655e] transition-all flex items-center justify-center"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-[#ebe4d8] w-full flex items-center justify-center gap-2 text-[11px] text-[#6b655e]">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Auto-locks after 60 seconds of inactivity</span>
        </div>
      </div>
    </div>
  );
};
