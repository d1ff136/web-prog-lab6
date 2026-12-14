import { SESSION_EXPIRED_MESSAGE } from './api.js';

export default function RequestMessage({ status, message }) {
  if (status === 'loading') {
    return <p className="rounded-lg bg-admin-surface p-4 text-sm text-admin-muted">Завантаження…</p>;
  }

  if (status === 'error') {
    return (
      <p role="alert" className="rounded-lg border border-admin-danger bg-white p-4 text-sm text-admin-danger">
        {message || 'Не вдалося завантажити дані.'}
        {message === SESSION_EXPIRED_MESSAGE && (
          <>
            {' '}
            <a href="/login" className="font-semibold underline">Перейти до входу</a>
          </>
        )}
      </p>
    );
  }

  return <p className="rounded-lg bg-admin-surface p-4 text-sm text-admin-muted">{message || 'Даних немає.'}</p>;
}