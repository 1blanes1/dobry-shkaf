import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type PropsWithChildren,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getToken, setToken } from '../../shared/api/http.ts';
import { getMe } from './api.ts';
import { ME_QUERY_KEY } from './queryKeys.ts';
import type { AuthResult, User } from './types.ts';

interface AuthContextValue {
  user: User | null;
  /** true, пока проверяем сохранённый токен */
  isLoading: boolean;
  signIn: (result: AuthResult) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: async () => {
      if (!getToken()) {
        return null;
      }

      try {
        return await getMe();
      } catch {
        // Токен устарел или отозван — выходим
        setToken(null);
        return null;
      }
    },
    staleTime: 60_000,
  });

  const signIn = useCallback(
    (result: AuthResult) => {
      setToken(result.token);
      queryClient.setQueryData(ME_QUERY_KEY, result.user);
    },
    [queryClient],
  );

  const signOut = useCallback(() => {
    setToken(null);
    // Сначала обнуляем пользователя — подписчики (шапка, страницы) сразу перерисуются.
    // queryClient.clear() здесь нельзя: он отцепляет запрос «me» от уже смонтированных компонентов,
    // и интерфейс оставался «залогиненным» до перезагрузки страницы.
    queryClient.setQueryData(ME_QUERY_KEY, null);
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_QUERY_KEY[0] });
  }, [queryClient]);

  const value = useMemo(
    () => ({ user: user ?? null, isLoading, signIn, signOut }),
    [user, isLoading, signIn, signOut],
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth нужно вызывать внутри AuthProvider');
  }

  return context;
}
