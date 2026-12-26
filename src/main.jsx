import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import Crash from './components/Crash.jsx';
import config from './firebase.js';
import { open } from './state/family.js';
import { load } from './state/store.js';
import './app.css';

load();
if (config) open(() => import('./state/cloud.js').then((m) => m.connect(config)));
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Crash>
      <App />
    </Crash>
  </StrictMode>,
);

// The offline copy is only for the built app. While developing it would show old files.
if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) navigator.serviceWorker.register('sw.js').catch(() => {});
  else
    navigator.serviceWorker
      .getRegistrations()
      .then((all) => all.forEach((r) => r.unregister()))
      .catch(() => {});
}
