import "./utils/installPrompt";
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { initStorage } from './utils/storage';
import './index.css';

// Load big tenant data (IndexedDB) into memory first so the rest of the app
// can keep reading synchronously.
initStorage()
  .catch((e) => console.warn('initStorage failed, using localStorage only:', e))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>,
    );
  });

// Register the app-shell service worker when running as a real hosted web
// page (http/https) - this is what lets Chrome/Edge on Android offer a real
// "Install app" prompt and keeps the UI loading instantly offline. Skipped
// inside the Electron desktop build and the Capacitor native shell (neither
// needs it - Electron already has the files locally, and Capacitor serves
// from capacitor:///file://, where "install" has no meaning).
if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('SW registration failed:', e));
    // Ask the browser to keep this app's data (sales, products...) even when the phone is low on space.
    // Installed apps usually get it straight away; a plain browser tab may be refused, which is harmless.
    try { (navigator as any).storage?.persist?.().catch(() => {}); } catch { /* not supported */ }
  });
}
