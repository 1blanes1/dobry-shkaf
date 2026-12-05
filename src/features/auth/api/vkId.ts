
import * as VKID from '@vkid/sdk';

const APP_ID = Number(import.meta.env.VITE_VKID_APP_ID);

const REDIRECT_URL =
  import.meta.env.VITE_VKID_REDIRECT_URL || 'http://localhost';

let isInitialized = false;

export interface VkUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  avatar: string | null;
}

export interface VkAuthSession {
  user: VkUser;
  accessToken: string;
}

export function initializeVkId() {
  if (isInitialized) {
    return;
  }

  if (!Number.isInteger(APP_ID) || APP_ID <= 0) {
    throw new Error('Не указан корректный VK ID APP_ID.');
  }

  VKID.Config.init({
    app: APP_ID,
    redirectUrl: REDIRECT_URL,
    scope: 'email',
    mode: VKID.ConfigAuthMode.Redirect,
  });

  isInitialized = true;
}

export async function startVkLogin(): Promise<void> {
  initializeVkId();

  await VKID.Auth.login({
    lang: VKID.Languages.RUS,
  });
}

export async function completeVkLogin(
  code: string,
  deviceId: string,
): Promise<VkAuthSession> {
  initializeVkId();

  // Обмениваем временный код авторизации на токены.
  const tokens = await VKID.Auth.exchangeCode(
    code,
    deviceId,
  );

  // Получаем профиль пользователя.
  const response = await VKID.Auth.userInfo(
    tokens.access_token,
  );

  const vkUser = response.user;

  return {
    accessToken: tokens.access_token,

    user: {
      id: vkUser.user_id ?? String(tokens.user_id),
      firstName: vkUser.first_name ?? '',
      lastName: vkUser.last_name ?? '',
      email: vkUser.email ?? null,
      avatar: vkUser.avatar ?? null,
    },
  };
}

export async function logoutVk(
  accessToken: string,
): Promise<void> {
  await VKID.Auth.logout(accessToken);
}
