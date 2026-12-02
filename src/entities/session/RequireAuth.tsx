import type { PropsWithChildren } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from './AuthProvider.tsx';

interface RequireAuthProps {
  adminOnly?: boolean;
}

/** Страница только для вошедших. Гостя отправляем на вход и потом возвращаем обратно. */
export function RequireAuth({
  adminOnly = false,
  children,
}: PropsWithChildren<RequireAuthProps>) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <p>Загружаем...</p>;
  }

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    return (
      <section>
        <h1>Нет доступа</h1>
        <p>Эта страница доступна только администратору.</p>
      </section>
    );
  }

  return children;
}
