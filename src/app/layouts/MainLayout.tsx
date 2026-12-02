import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { useAuth } from '../../entities/session/AuthProvider.tsx';
import './MainLayout.css';

const navigationItems = [
  { to: '/', label: 'Главная', end: true },
  { to: '/points', label: 'Пункты приёма' },
  { to: '/listings', label: 'Обмен вещами' },
];

function navLinkClass({ isActive }: { isActive: boolean }) {
  return isActive
    ? 'app-navigation__link app-navigation__link--active'
    : 'app-navigation__link';
}

export function MainLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate('/');
  };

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
              className={navLinkClass}
            >
              {item.label}
            </NavLink>
          ))}

          {user && (
            <NavLink to="/chats" className={navLinkClass}>
              Сообщения
            </NavLink>
          )}

          {user && (user.memberships.length > 0 || user.role === 'admin') && (
            <NavLink to="/my-point" className={navLinkClass}>
              Мой пункт
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/moderation" className={navLinkClass}>
              Модерация
            </NavLink>
          )}
        </nav>

        <div className="app-account">
          {user ? (
            <>
              <NavLink to="/profile" className="app-account__profile">
                <span className="app-account__avatar">
                  {user.first_name.slice(0, 1).toUpperCase()}
                </span>
                <span className="app-account__name">{user.first_name}</span>
                <span className="app-account__points" title="Эко-баллы">
                  {user.points_balance} б.
                </span>
              </NavLink>

              <button
                type="button"
                className="app-account__logout"
                onClick={handleSignOut}
              >
                Выйти
              </button>
            </>
          ) : (
            <NavLink to="/login" className="app-account__login">
              Войти
            </NavLink>
          )}
        </div>
      </header>

      <main className="app-content">
        <Outlet />
      </main>

      <footer className="app-footer">
        Добрый Шкаф — вещи получают вторую жизнь
      </footer>
    </div>
  );
}
