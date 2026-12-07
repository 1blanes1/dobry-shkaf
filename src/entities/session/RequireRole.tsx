import type { PropsWithChildren } from 'react';
import { Button } from '@mui/material';

import { RequireAuth } from './RequireAuth.tsx';
import { useRole } from './RoleProvider.tsx';
import { ROLE_LABELS, type ViewRole } from './roles.ts';

/**
 * Раздел для конкретной роли. Если роль у пользователя есть, но выбран другой
 * режим, предлагаем переключиться; если роли нет — показываем отказ.
 */
export function RequireRole({ role, children }: PropsWithChildren<{ role: ViewRole }>) {
  return (
    <RequireAuth>
      <RoleGate role={role}>{children}</RoleGate>
    </RequireAuth>
  );
}

function RoleGate({ role, children }: PropsWithChildren<{ role: ViewRole }>) {
  const { role: current, roles, setRole } = useRole();

  if (!roles.includes(role)) {
    return (
      <section className="role-denied">
        <h1>Нет доступа</h1>
        <p>Этот раздел доступен только роли «{ROLE_LABELS[role]}». Роли выдаёт администратор.</p>
      </section>
    );
  }

  if (current !== role) {
    return (
      <section className="role-denied">
        <h1>Раздел режима «{ROLE_LABELS[role]}»</h1>
        <p>Сейчас вы в режиме «{ROLE_LABELS[current]}».</p>
        <Button variant="contained" onClick={() => setRole(role)}>
          Перейти в режим «{ROLE_LABELS[role]}»
        </Button>
      </section>
    );
  }

  return children;
}
