// The screen is kept in the address, so the phone's back button works.
export const route = () => globalThis.location?.hash.slice(1) || 'today';
export const go = (screen) => { if (globalThis.location) location.hash = '#' + screen; };
export function subscribe(f) { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }
