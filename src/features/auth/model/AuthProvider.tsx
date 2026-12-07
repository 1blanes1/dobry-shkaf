import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import { AuthContext } from './authContext.ts';

import {
  completeVkLogin,
  logoutVk,
} from '../api/vkId.ts';

import type { AuthUserUpdates } from './authContext.ts';

import type { VkAuthSession } from '../api/vkId.ts';

import { getOrCreateUserProfile } from '../../../entities/user/api.ts';

interface AuthProviderProps {
  children: ReactNode;
}

const AUTH_STORAGE_KEY = 'dobry-shkaf:vk-user-id';

function hasVkCallback(): boolean {
  const params = new URLSearchParams(window.location.search);

  return params.has('code') || params.has('error');
}

// Получаем сохранённый ID пользователя.
function getStoredUserId(): string | null {
  try {
    return window.sessionStorage.getItem(AUTH_STORAGE_KEY);
  } catch {
    return null;
  }
}

// Сохраняем только ID, без access token.
function storeUserId(userId: string): void {
  try {
    window.sessionStorage.setItem(AUTH_STORAGE_KEY, userId);
  } catch (storageError) {
    console.error(
      'Не удалось сохранить состояние авторизации:',
      storageError,
    );
  }
}

// Удаляем сохранённый ID при выходе.
function clearStoredUserId(): void {
  try {
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
  } catch (storageError) {
    console.error(
      'Не удалось очистить состояние авторизации:',
      storageError,
    );
  }
}

function clearVkCallbackParams() {
  const url = new URL(window.location.href);

  const callbackParams = [
    'code',
    'device_id',
    'state',
    'type',
    'expires_in',
    'error',
    'error_description',
    'error_uri',
  ];

  callbackParams.forEach((param) => {
    url.searchParams.delete(param);
  });

  const nextUrl =
    url.pathname + url.search + url.hash;

  window.history.replaceState(
    window.history.state,
    document.title,
    nextUrl,
  );
}

// Восстанавливаем пользователя из локальной базы.
async function restoreSession(
  userId: string,
): Promise<VkAuthSession> {
  const savedProfile = await getOrCreateUserProfile({
    id: userId,
    firstName: '',
    lastName: '',
    email: null,
    avatar: null,
  });

  return {
    // Access token не сохраняем и не восстанавливаем.
    accessToken: '',

    user: {
      id: savedProfile.vkId || userId,
      firstName: savedProfile.firstName,
      lastName: savedProfile.lastName,
      email: savedProfile.email || null,
      avatar: savedProfile.avatar,
    },
  };
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [session, setSession] =
    useState<VkAuthSession | null>(null);

  // При запуске проверяем VK callback и наличие сохранённого ID.
  const [isLoading, setIsLoading] = useState(
    () =>
      hasVkCallback() ||
      Boolean(getStoredUserId()),
  );

  const [error, setError] = useState<string | null>(
    null,
  );

  const callbackProcessed = useRef(false);

  useEffect(() => {
    if (callbackProcessed.current) {
      return;
    }

    const url = new URL(window.location.href);

    const code = url.searchParams.get('code');
    const deviceId = url.searchParams.get('device_id');

    const vkError = url.searchParams.get('error');
    const vkErrorDescription =
      url.searchParams.get('error_description');

    const hasCallback =
      Boolean(code) || Boolean(vkError);

    // Сценарий 1. Возвращение после авторизации VK ID.
    if (hasCallback) {
      callbackProcessed.current = true;

      clearVkCallbackParams();

      const processVkCallback = async () => {
        await Promise.resolve();

        try {
          if (vkError) {
            throw new Error(
              vkErrorDescription ||
                'Авторизация через ВКонтакте была отменена.',
            );
          }

          if (!code || !deviceId) {
            throw new Error(
              'VK ID не вернул необходимые данные авторизации.',
            );
          }

          const vkSession = await completeVkLogin(
            code,
            deviceId,
          );

          // Сохраняем ID сразу после успешного обмена кода.
          storeUserId(vkSession.user.id);

          let sessionWithProfile = vkSession;

          try {
            // Загружаем сохранённый профиль.
            const savedProfile = await getOrCreateUserProfile({
              id: vkSession.user.id,
              firstName: vkSession.user.firstName,
              lastName: vkSession.user.lastName,
              email: vkSession.user.email,
              avatar: vkSession.user.avatar,
            });

            sessionWithProfile = {
              ...vkSession,

              user: {
                ...vkSession.user,
                id: savedProfile.vkId || vkSession.user.id,
                firstName: savedProfile.firstName,
                lastName: savedProfile.lastName,
                email: savedProfile.email || null,
                avatar:
                  savedProfile.avatar ??
                  vkSession.user.avatar,
              },
            };
          } catch (profileError) {
            console.error(
              'Не удалось загрузить сохранённый профиль:',
              profileError,
            );
          }

          setSession(sessionWithProfile);
          setError(null);
        } catch (authError) {
          console.error(
            'VK ID callback error:',
            authError,
          );

          setError(
            authError instanceof Error
              ? authError.message
              : 'Не удалось выполнить авторизацию.',
          );
        } finally {
          setIsLoading(false);
        }
      };

      void processVkCallback();

      return;
    }

    // Сценарий 2. Обычный запуск или перезагрузка приложения.
    const storedUserId = getStoredUserId();

    if (!storedUserId) {
      return;
    }

    callbackProcessed.current = true;

    const restoreSavedSession = async () => {
      try {
        const restoredSession = await restoreSession(
          storedUserId,
        );

        setSession(restoredSession);
        setError(null);
      } catch (restoreError) {
        console.error(
          'Не удалось восстановить авторизацию:',
          restoreError,
        );

        setError(
          'Не удалось восстановить сессию пользователя. Проверьте подключение к серверу.',
        );
      } finally {
        setIsLoading(false);
      }
    };

    void restoreSavedSession();
  }, []);

  const updateUser = useCallback(
    (updates: AuthUserUpdates) => {
      setSession((currentSession) => {
        if (!currentSession) {
          return currentSession;
        }

        return {
          ...currentSession,
          user: {
            ...currentSession.user,
            ...updates,
          },
        };
      });
    },
    [],
  );

  const logout = useCallback(async () => {
    const accessToken = session?.accessToken;

    // Завершаем локальную сессию.
    setSession(null);
    setError(null);

    clearStoredUserId();

    // При восстановленной сессии access token отсутствует.
    if (!accessToken) {
      return;
    }

    try {
      await logoutVk(accessToken);
    } catch (logoutError) {
      console.error(
        'VK ID logout error:',
        logoutError,
      );
    }
  }, [session]);

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        isLoading,
        error,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}