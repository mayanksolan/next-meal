import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { load } from './state/store.js';
import './app.css';

load();
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);

// The offline copy is only for the built app. While developing it would show old files.
if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) navigator.serviceWorker.register('sw.js').catch(() => {});
  else navigator.serviceWorker.getRegistrations().then((all) => all.forEach((r) => r.unregister())).catch(() => {});
}
