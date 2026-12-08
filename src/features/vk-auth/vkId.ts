/**
 * Вход через VK ID (OAuth 2.1 + PKCE), на основе модуля из ветки фронтенда.
 *
 * VK ID возвращает пользователя на REDIRECT_URL с ?code=…&device_id=…; SDK обменивает код
 * на access token, а наш сервер (POST /auth/vk) проверяет токен в VK и выдаёт свой токен.
 * REDIRECT_URL должен быть добавлен в настройки приложения VK ID («Доверенный Redirect URL»).
 */
import * as VKID from '@vkid/sdk';

const APP_ID = Number(import.meta.env.VITE_VKID_APP_ID);
const NEXT_KEY = 'dobry-shkaf-vk-next';

let initialized = false;

export const isVkConfigured = Number.isInteger(APP_ID) && APP_ID > 0;

function redirectUrl() {
  return import.meta.env.VITE_VKID_REDIRECT_URL?.trim() || window.location.origin;
}

function init() {
  if (initialized) return;
  if (!isVkConfigured) throw new Error('Вход через VK не настроен: не задан VITE_VKID_APP_ID');
  VKID.Config.init({
    app: APP_ID,
    redirectUrl: redirectUrl(),
    scope: 'email',
    mode: VKID.ConfigAuthMode.Redirect,
  });
  initialized = true;
}

/** Уводит на страницу VK ID; после входа вернёмся на REDIRECT_URL, а затем — на next */
export async function startVkLogin(next: string) {
  init();
  try {
    sessionStorage.setItem(NEXT_KEY, next);
  } catch {
    // без sessionStorage просто вернёмся на главную
  }
  await VKID.Auth.login({ lang: VKID.Languages.RUS });
}

export function readVkCallback(): { code: string; deviceId: string } | { error: string } | null {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const deviceId = params.get('device_id');
  const error = params.get('error');
  if (error) return { error: params.get('error_description') || 'Вход через ВКонтакте отменён' };
  if (code && deviceId) return { code, deviceId };
  return null;
}

export function clearVkCallback() {
  const url = new URL(window.location.href);
  for (const key of ['code', 'device_id', 'state', 'type', 'expires_in', 'ext_id', 'error', 'error_description', 'error_uri']) {
    url.searchParams.delete(key);
  }
  window.history.replaceState(window.history.state, document.title, url.pathname + url.search + url.hash);
}

export function takeVkNext(): string {
  try {
    const next = sessionStorage.getItem(NEXT_KEY);
    sessionStorage.removeItem(NEXT_KEY);
    return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
  } catch {
    return '/';
  }
}

/** Обменивает код VK ID на access token (code_verifier SDK хранит сам) */
export async function exchangeVkCode(code: string, deviceId: string): Promise<string> {
  init();
  const tokens = await VKID.Auth.exchangeCode(code, deviceId);
  return tokens.access_token;
}
