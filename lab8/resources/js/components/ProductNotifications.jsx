import { useEffect, useRef, useState } from 'react';
import echo from '../echo.js';

const CHANNEL = 'products';
const EVENT = '.product.created';

/** Дозволено лише сторінки каталогу свого застосунку. */
function safePath(raw) {
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/catalog/')) {
      return null;
    }
    return url.pathname;
  } catch {
    return null;
  }
}

export default function ProductNotifications() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!echo) {
      return undefined;
    }

    const channel = echo.channel(CHANNEL);

    const handleCreated = (event) => {
      const href = safePath(event?.url);
      if (!href || event?.id == null) {
        return;
      }

      setItems((prev) =>
        prev.some((item) => item.id === event.id)
          ? prev
          : [{ id: event.id, title: String(event.title ?? ''), href }, ...prev],
      );
    };

    channel.listen(EVENT, handleCreated);

    return () => {
      channel.stopListening(EVENT, handleCreated);
      echo.leave(CHANNEL);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [open]);

  return (
    <div className="notification-menu" ref={rootRef}>
      <button
        type="button"
        className="notification-menu__trigger"
        aria-expanded={open}
        aria-controls="product-notifications-panel"
        aria-label={`Сповіщення, отримано: ${items.length}`}
        onClick={() => setOpen((value) => !value)}
      >
        <svg className="notification-menu__icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </svg>
        {items.length > 0 && <span className="notification-menu__badge">{items.length}</span>}
      </button>

      {open && (
        <div className="notification-menu__panel" id="product-notifications-panel">
          <div className="notification-menu__header">
            <div>
              <p className="notification-menu__eyebrow">Останні події</p>
              <h2 className="notification-menu__title">Сповіщення</h2>
            </div>
          </div>
          <ul className="notification-menu__list" aria-live="polite">
            {items.length === 0 ? (
              <li className="notification-menu__empty">Нових сповіщень немає.</li>
            ) : (
              items.map((item) => (
                <li key={item.id} className="notification-menu__item notification-menu__item--unread">
                  <span className="notification-menu__dot" aria-hidden="true"></span>
                  <div>
                    <strong>Новий товар</strong>
                    <p>
                      <a className="notification-menu__link" href={item.href}>
                        {item.title}
                      </a>
                    </p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}