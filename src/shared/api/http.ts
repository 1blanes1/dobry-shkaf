import axios, { isAxiosError } from 'axios';

const TOKEN_KEY = 'dobry-shkaf-token';

export const API_URL: string =
  import.meta.env.VITE_API_URL?.trim() || 'http://localhost:8000/api/v1';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // localStorage недоступен (приватный режим) — живём без сохранения сессии
  }
}

export const http = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Каждый запрос — с токеном, если пользователь вошёл
http.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

/** Текст ошибки для пользователя: сервер отдаёт {"message": "..."} */
export function getErrorMessage(
  error: unknown,
  fallback = 'Что-то пошло не так. Попробуйте ещё раз.',
): string {
  if (isAxiosError(error)) {
    const message = (error.response?.data as { message?: unknown } | undefined)
      ?.message;

    if (typeof message === 'string' && message) {
      return message;
    }

    if (!error.response) {
      return 'Сервер недоступен. Проверьте подключение.';
    }
  }

  return fallback;
}
