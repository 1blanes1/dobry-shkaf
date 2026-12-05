import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

import { LoginModal } from '../../features/auth/ui/LoginModal/LoginModal.tsx';

import { useAuth } from '../../features/auth/model/useAuth.ts';

import './MainLayout.css';

const navigationItems = [
  { to: '/', label: 'Главная', end: true },
  { to: '/points', label: 'Пункты приёма' },
  { to: '/listings', label: 'Обмен вещами' },
];

export function MainLayout() {
  
  const {
    user,
    isLoading,
    error,
    logout,
  } = useAuth();

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  return (
    <div className="app-layout">
      <header className="app-header">
        <NavLink to="/" className="app-logo">
          <span className="app-logo__icon">ДШ</span>
          <span>Добрый Шкаф</span>
        </NavLink>

        <nav className="app-navigation" aria-label="Основная навигация">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive
                  ? 'app-navigation__link app-navigation__link--active'
                  : 'app-navigation__link'
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {user ? (
          <div className="app-user">
            <NavLink
              to="/profile"
              className="app-user-profile"
              aria-label="Открыть личный кабинет"
            >
              {user.avatar ? (
                <img
                  className="app-user-profile__avatar"
                  src={user.avatar}
                  alt=""
                />
              ) : (
                <span className="app-user-profile__initials">
                  {`${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()}
                </span>
              )}

              <span className="app-user__name">
                {user.firstName} {user.lastName}
              </span>
            </NavLink>

            <button
              type="button"
              className="app-login-button app-login-button--logout"
              onClick={() => void logout()}
            >
              Выйти
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="app-login-button"
            disabled={isLoading}
            onClick={() => setIsLoginModalOpen(true)}
          >
            {isLoading ? 'Входим...' : 'Войти'}
          </button>
        )}
      </header>

      <main className="app-content">
        {error && (
          <div className="app-auth-error" role="alert">
            {error}
          </div>
        )}

        <Outlet />
      </main>

      <footer className="app-footer">
        Добрый Шкаф — вещи получают вторую жизнь
      </footer>

      <LoginModal
        open={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />
    </div>
  );
}
