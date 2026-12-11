
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

import {
  GridViewRounded,
  SearchRounded,
  LocationOnOutlined,
  SchoolOutlined,
  MapOutlined,
  SpaOutlined,
  NotificationsNoneOutlined,
} from '@mui/icons-material';

import {
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material';

import { useAuth } from '../../features/auth/model/useAuth.ts';
import { LoginModal } from '../../features/auth/ui/LoginModal/LoginModal.tsx';

import './AppHeader.css';

export function AppHeader() {
  const { user, isLoading } = useAuth();

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const [menuAnchorEl, setMenuAnchorEl] =
    useState<HTMLElement | null>(null);

  const isMenuOpen = Boolean(menuAnchorEl);

  const handleOpenMenu = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    setMenuAnchorEl(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setMenuAnchorEl(null);
  };

  const fullName = user
    ? `${user.firstName} ${user.lastName}`.trim()
    : '';

  const displayName = user
    ? `${user.firstName}${user.lastName ? ` ${user.lastName.charAt(0)}.` : ''}`.trim() ||
      'Пользователь'
    : '';

  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() ||
      'П'
    : '';

  return (
    <>
      <header className="app-header">
        {/* Логотип */}
        <Link
          to="/"
          className="app-header__logo"
          aria-label="Добрый Шкаф — главная"
        >
          <span className="app-header__logo-hook">
            <svg
              width="12"
              height="14"
              viewBox="0 0 12 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M6 1.5V3M6 3C3.9 3 3.5 5.7 5.1 6.8C6.5 7.7 8.5 7.8 8.5 10"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M3 10H9"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>

          <span className="app-header__logo-first">
            Добрый
          </span>

          <span className="app-header__logo-second">
            шкаф
          </span>
        </Link>

        {/* Поиск, меню и город */}
        <div className="app-header__tools">
          <button
            type="button"
            className="app-header__menu-button"
            aria-label="Открыть меню"
            aria-expanded={isMenuOpen}
            onClick={handleOpenMenu}
          >
            <GridViewRounded />
          </button>

          <Menu
            anchorEl={menuAnchorEl}
            open={isMenuOpen}
            onClose={handleCloseMenu}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'left',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'left',
            }}
          >
            <MenuItem
              component={Link}
              to="/"
              onClick={handleCloseMenu}
            >
              Главная
            </MenuItem>

            <MenuItem
              component={Link}
              to="/points"
              onClick={handleCloseMenu}
            >
              Пункты приёма
            </MenuItem>

            <MenuItem
              component={Link}
              to="/listings"
              onClick={handleCloseMenu}
            >
              Обмен вещами
            </MenuItem>

            {user && (
              <MenuItem
                component={Link}
                to="/profile"
                onClick={handleCloseMenu}
              >
                Личный кабинет
              </MenuItem>
            )}
          </Menu>

          <NavLink
            to="/listings"
            className="app-header__search"
          >
            <SearchRounded />

            <span>Найти товары</span>
          </NavLink>

          <NavLink
            to="/points"
            className="app-header__location"
          >
            <LocationOnOutlined />

            <span>Екатеринбург</span>
          </NavLink>
        </div>

        {/* Иконки и пользователь */}
        <nav
          className="app-header__actions"
          aria-label="Дополнительная навигация"
        >
          <IconButton
            className="app-header__icon-button"
            disabled
            aria-label="Обучение"
            title="Раздел пока не реализован"
          >
            <SchoolOutlined />
          </IconButton>

          <NavLink
            to="/points"
            className="app-header__icon-link"
            aria-label="Карта пунктов приёма"
            title="Карта пунктов приёма"
          >
            <MapOutlined />
          </NavLink>

          <span
            className="app-header__icon-link"
            role="img"
            aria-label="Эко-трекер"
            title="Эко-трекер появится позже"
          >
            <SpaOutlined />
          </span>

          <IconButton
            className="app-header__icon-button"
            disabled
            aria-label="Уведомления"
            title="Уведомления пока недоступны"
          >
            <NotificationsNoneOutlined />
          </IconButton>

          {user ? (
            <NavLink
              to="/profile"
              className="app-header__account"
              aria-label={`Личный кабинет: ${fullName}`}
              title="Открыть личный кабинет"
            >
              {user.avatar ? (
                <img
                  className="app-header__avatar"
                  src={user.avatar}
                  alt=""
                />
              ) : (
                <span className="app-header__avatar app-header__avatar--initials">
                  {initials}
                </span>
              )}

              <span className="app-header__account-info">
                <span className="app-header__account-name">
                  {displayName}
                </span>

                <span className="app-header__account-caption">
                  Личный кабинет
                </span>
              </span>
            </NavLink>
          ) : (
            <button
              type="button"
              className="app-header__login-button"
              disabled={isLoading}
              onClick={() => setIsLoginModalOpen(true)}
            >
              {isLoading ? 'Входим...' : 'Войти'}
            </button>
          )}
        </nav>
      </header>

      <LoginModal
        open={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />
    </>
  );
}
