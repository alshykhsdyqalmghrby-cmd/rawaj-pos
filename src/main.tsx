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
