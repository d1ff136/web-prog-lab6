import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Модальне вікно на елементі dialog.
 * children — основний вміст, footer — кнопки дій, busy — блокує закриття.
 * restoreFocusRef — куди повернути фокус, якщо елемент-ініціатор зник.
 */
export default function Modal({ title, onClose, busy = false, restoreFocusRef = null, children, footer = null }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;

    dialog.showModal();
    dialog.querySelector('[data-autofocus]')?.focus();

    return () => {
      dialog.close();

      if (opener && opener.isConnected) {
        opener.focus();
      } else {
        restoreFocusRef?.current?.focus();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleCancel(event) {
    // Escape: керуємо закриттям самі, щоб заблокувати його під час запиту
    event.preventDefault();

    if (!busy) {
      onClose();
    }
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl border-0 bg-admin-surface p-0 text-admin-ink shadow-xl backdrop:bg-black/50"
    >
      <div className="flex max-h-[calc(100vh-2rem)] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-admin-line p-4">
          <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
          <button
            type="button"
            aria-label="Закрити"
            disabled={busy}
            onClick={onClose}
            className="rounded-lg px-2 text-2xl leading-none text-admin-muted hover:bg-admin-line disabled:opacity-40"
          >
            ×
          </button>
        </header>

        <div className="overflow-y-auto p-4">{children}</div>

        {footer && (
          <footer className="flex flex-wrap justify-end gap-2 border-t border-admin-line p-4">{footer}</footer>
        )}
      </div>
    </dialog>,
    document.getElementById('modal-root'),
  );
}