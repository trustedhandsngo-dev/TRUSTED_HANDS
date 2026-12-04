import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cx } from '@/utils/cx';

const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

/**
 * Built on the native dialog element, which traps focus, closes on Escape and makes the rest of the
 * page inert. `side` turns it into a drawer.
 */
export function Modal({ open, onClose, title, description, children, footer, size = 'md', side, dismissible = true }) {
  const ref = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return undefined;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      if (dialog.open) dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => { event.preventDefault(); if (dismissible) onClose(); }}
      onMouseDown={(event) => { if (dismissible && event.target === ref.current) onClose(); }}
      className={cx(
        'max-h-none w-full border-0 bg-white p-0 text-ink shadow-lift backdrop:bg-ink/55',
        side
          ? cx('m-0 h-dvh max-w-[100vw]', side === 'left' ? 'mr-auto sm:max-w-sm' : cx('ml-auto', size === 'lg' || size === 'xl' ? 'sm:max-w-2xl' : 'sm:max-w-lg'))
          : cx('m-auto max-h-[calc(100dvh-1.5rem)] max-w-[calc(100vw-1.5rem)] rounded-brand', widths[size]),
      )}
    >
      <div className={cx('flex flex-col', side ? 'h-dvh' : 'max-h-[calc(100dvh-1.5rem)]')}>
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg">{title}</h2>
            {description && <p id={descriptionId} className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} className="-mt-1 -mr-2 grid size-10 shrink-0 place-items-center rounded-brand text-muted hover:bg-tint hover:text-ink" aria-label="Close">
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
      </div>
    </dialog>
  );
}
