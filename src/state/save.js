// Saving a change, and the message that follows it.
import { tr } from '../logic/lang.js';
import * as store from './store.js';
import { tiny } from './tiny.js';

export const toast = tiny(null);
let timer;
export function showToast(text, undoable = false) {
  toast.set({ text, undoable });
  clearTimeout(timer);
  timer = setTimeout(() => toast.set(null), 6000);
}
export function save(next, message) {
  if (!store.set(next))
    showToast(
      tr(
        'This phone could not save that. Its storage may be full.',
        'यह फ़ोन इसे सेव नहीं कर पाया। शायद जगह भर गई है।',
      ),
    );
  else if (message) showToast(message, true);
}
export function undo() {
  store.undo();
  toast.set(null);
}
