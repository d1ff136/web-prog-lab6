export const SESSION_EXPIRED_MESSAGE = 'Сеанс завершено. Увійдіть знову.';
export const FORBIDDEN_MESSAGE = 'Для цієї операції бракує прав.';
const PAGE_EXPIRED_MESSAGE = 'Сторінка застаріла. Оновіть її й повторіть дію.';

export class ApiError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

function csrfToken() {
  return document.querySelector('meta[name="csrf-token"]')?.content ?? '';
}

function messageFor(status, data) {
  if (status === 401) return SESSION_EXPIRED_MESSAGE;
  if (status === 403) return FORBIDDEN_MESSAGE;
  if (status === 419) return PAGE_EXPIRED_MESSAGE;
  return data?.message ?? `Сервер повернув статус ${status}.`;
}

export async function requestJson(url, signal) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    throw new ApiError(messageFor(response.status, data), response.status, data?.errors ?? null);
  }

  return response.json();
}

/** POST, PATCH або DELETE. Для 204 повертає null, для 422 кладе помилки полів у error.errors. */
export async function sendJson(method, url, body) {
  let response;

  try {
    response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'X-CSRF-TOKEN': csrfToken(),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Не вдалося з’єднатися із сервером. Перевірте мережу й повторіть спробу.');
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = response.status === 422 ? (data?.message ?? messageFor(422, data)) : messageFor(response.status, data);
    throw new ApiError(message, response.status, data?.errors ?? null);
  }

  return data;
}