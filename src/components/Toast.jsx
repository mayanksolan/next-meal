import { undo } from '../state/save.js';
import { useToast } from '../state/hooks.js';

export default function Toast() {
  const t = useToast();
  return (
    <div id="toast" role="status" className={t ? 'on' : ''}>
      {t && <p>{t.text}</p>}
      {t?.undoable && <button className="link" onClick={undo}>Undo</button>}
    </div>
  );
}
