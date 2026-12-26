import { useLayoutEffect, useRef } from 'react';
import BreakfastSheet from './BreakfastSheet.jsx';
import DaySheet from './DaySheet.jsx';
import DishSheet from './DishSheet.jsx';
import NotCookingSheet from './NotCookingSheet.jsx';

const KINDS = {
  breakfast: BreakfastSheet,
  day: DaySheet,
  dish: DishSheet,
  notCooking: NotCookingSheet,
};

// The panel that slides over a screen. `sheet` is null, or { type, ...what that sheet needs }.
export default function Sheet({ sheet, close }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const d = dialog.current;
    if (sheet && !d.open) {
      d.showModal();
      d.scrollTop = 0;
    }
    if (!sheet && d.open) d.close();
  }, [sheet]);
  const { type, ...details } = sheet ?? {},
    Content = KINDS[type];
  return (
    <dialog id="sheet" ref={dialog} onClose={close}>
      {Content && <Content {...details} close={close} />}
    </dialog>
  );
}
