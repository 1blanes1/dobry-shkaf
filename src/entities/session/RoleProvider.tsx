import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { useAuth } from './AuthProvider.tsx';
import { availableRoles, type ViewRole } from './roles.ts';

interface RoleContextValue {
  /** Режим, в котором сейчас работает пользователь */
  role: ViewRole;
  /** Режимы, доступные пользователю */
  roles: ViewRole[];
  setRole: (role: ViewRole) => void;
}

const RoleContext = createContext<RoleContextValue | null>(null);

const storageKey = (userId: number) => `dobry-shkaf-role-${userId}`;

function readStored(userId: number): ViewRole | null {
  try {
    return localStorage.getItem(storageKey(userId)) as ViewRole | null;
  } catch {
    return null;
  }
}

/** Выбранный режим запоминается для каждого пользователя в браузере */
export function RoleProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const roles = useMemo(() => availableRoles(user), [user]);
  // Счётчик, чтобы перечитать выбор после переключения
  const [version, setVersion] = useState(0);

  const role = useMemo<ViewRole>(() => {
    void version;
    const stored = user ? readStored(user.id) : null;
    return stored && roles.includes(stored) ? stored : 'user';
  }, [user, roles, version]);

  const setRole = useCallback(
    (next: ViewRole) => {
      if (!user || !roles.includes(next)) return;
      try {
        localStorage.setItem(storageKey(user.id), next);
      } catch {
        // без localStorage режим сбросится при перезагрузке — не страшно
      }
      setVersion((current) => current + 1);
    },
    [user, roles],
  );

  const value = useMemo(() => ({ role, roles, setRole }), [role, roles, setRole]);
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRole(): RoleContextValue {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error('useRole нужно вызывать внутри RoleProvider');
  }
  return context;
}
