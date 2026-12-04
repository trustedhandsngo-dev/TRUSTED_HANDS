import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { cx } from '@/utils/cx';

/** A button that reveals a panel. Closes on Escape, outside clicks and navigation. */
export function Dropdown({ label, trigger, children, className, onOpen }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const id = useId();
  const { key } = useLocation();
  const [seen, setSeen] = useState(key);
  if (seen !== key) { setSeen(key); setOpen(false); }

  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => { if (!ref.current?.contains(event.target)) setOpen(false); };
    const escape = (event) => { if (event.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} aria-controls={id} className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-brand px-2 hover:bg-tint"
        onClick={() => { if (!open) onOpen?.(); setOpen((v) => !v); }}>{trigger}</button>
      {open && <div id={id} className={cx('absolute right-0 z-40 mt-1 w-72 max-w-[calc(100vw-1.5rem)] rounded-brand border border-line bg-white p-1.5 shadow-lift', className)}>{children}</div>}
    </div>
  );
}
