export class ApiError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function requestJson(url, signal) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Сервер повернув статус ${response.status}.`);
  }

  return response.json();
}

/** POST, PATCH або DELETE. Для 204 повертає null, для 422 кладе помилки полів у error.errors. */
export async function sendJson(method, url, body) {
  let response;

  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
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
    throw new ApiError(data?.message ?? `Сервер повернув статус ${response.status}.`, response.status, data?.errors ?? null);
  }

  return data;
}