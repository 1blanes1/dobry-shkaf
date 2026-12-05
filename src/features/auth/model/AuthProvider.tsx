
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

import type { VkAuthSession } from '../api/vkId.ts';

interface AuthProviderProps {
  children: ReactNode;
}

function hasVkCallback(): boolean {
  const params = new URLSearchParams(window.location.search);

  return params.has('code') || params.has('error');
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

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [session, setSession] =
    useState<VkAuthSession | null>(null);

  const [isLoading, setIsLoading] = useState(
    hasVkCallback,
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

    if (!hasCallback) {
      return;
    }

    callbackProcessed.current = true;

    // Убираем одноразовые параметры из адресной строки.
    clearVkCallbackParams();

    const processVkCallback = async () => {
      // Даём React завершить первоначальный рендер.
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

        const result = await completeVkLogin(
          code,
          deviceId,
        );

        setSession(result);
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
  }, []);

  const logout = useCallback(async () => {
    const accessToken = session?.accessToken;

    // Завершаем локальную сессию независимо от ответа VK.
    setSession(null);
    setError(null);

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
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
