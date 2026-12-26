// The screen is kept in the address, so the phone's back button works.
export const route = () => globalThis.location?.hash.slice(1) || 'today';
export const go = (screen) => {
  if (globalThis.location) location.hash = '#' + screen;
};
// Settings and Family open from Today or Dishes, and go back to the one they came from.
let last = 'today';
globalThis.addEventListener?.('hashchange', (e) => {
  const old = new URL(e.oldURL).hash.slice(1) || 'today';
  if (['today', 'dishes'].includes(old)) last = old;
});
export const cameFrom = () => last;
export function subscribe(f) {
  addEventListener('hashchange', f);
  return () => removeEventListener('hashchange', f);
}
