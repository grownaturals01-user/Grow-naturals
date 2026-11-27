import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  (window as any).gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };

  const originalConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    originalConsoleError(...args);
    const message = args
      .map((arg) => (typeof arg === 'string' ? arg : arg instanceof Error ? arg.message : ''))
      .join(' ');
    if (message.includes('OverQuotaMapError')) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    } else if (message.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent('terraflow-storage-full'));
    }
  };
}

console.log("🌱 [main.tsx] Mount starting...");
const rootElement = document.getElementById('root');
if (rootElement) {
  try {
    createRoot(rootElement).render(<App />);
    console.log("🌱 [main.tsx] App rendered to root.");
  } catch (err: any) {
    console.error("❌ [main.tsx] Error rendering App:", err);
    rootElement.innerHTML = `<div style="padding:40px;color:#991B1B;background:#FEE2E2;border-radius:12px;margin:20px;font-family:sans-serif;">
      <h3 style="margin-top:0;">Failed to render Grow Naturals Project Suite</h3>
      <pre style="white-space:pre-wrap;">${err?.stack || err?.message || String(err)}</pre>
    </div>`;
  }
} else {
  console.error("❌ [main.tsx] Element #root not found!");
}
