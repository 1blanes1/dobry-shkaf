import { useState, type FormEvent, type ReactNode } from 'react';
import { Divider, ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import SpaOutlinedIcon from '@mui/icons-material/SpaOutlined';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import MoveToInboxOutlinedIcon from '@mui/icons-material/MoveToInboxOutlined';
import OutboxOutlinedIcon from '@mui/icons-material/OutboxOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import WarehouseOutlinedIcon from '@mui/icons-material/WarehouseOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import ReportGmailerrorredOutlinedIcon from '@mui/icons-material/ReportGmailerrorredOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { useRole } from '../../entities/session/RoleProvider.tsx';
import { ROLE_HOME, ROLE_LABELS, type ViewRole } from '../../entities/session/roles.ts';
import { NotificationBell } from '../../features/notifications/NotificationBell.tsx';
import { VkCallbackHandler } from '../../features/vk-auth/VkCallbackHandler.tsx';
import './MainLayout.css';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

// Навигация режимов — как в макете Figma (шапки волонтёра, организатора, администратора)
const ROLE_NAV: Record<Exclude<ViewRole, 'user'>, NavItem[]> = {
  volunteer: [
    { to: '/volunteer/shifts', label: 'Календарь смен', icon: <CalendarMonthOutlinedIcon /> },
    { to: '/volunteer/intake', label: 'Приём товаров', icon: <MoveToInboxOutlinedIcon /> },
    { to: '/volunteer/issue', label: 'Выдача товаров', icon: <OutboxOutlinedIcon /> },
    { to: '/volunteer/chat', label: 'Чат волонтёров', icon: <ForumOutlinedIcon /> },
  ],
  organizer: [
    { to: '/organizer/points', label: 'Пункты', icon: <StorefrontOutlinedIcon /> },
    { to: '/organizer/warehouse', label: 'Склад', icon: <WarehouseOutlinedIcon /> },
    { to: '/organizer/shifts', label: 'Смены', icon: <EventNoteOutlinedIcon /> },
    { to: '/organizer/chat', label: 'Чат команды', icon: <ForumOutlinedIcon /> },
    { to: '/organizer/reports', label: 'Отчёты', icon: <AssessmentOutlinedIcon /> },
  ],
  admin: [
    { to: '/admin/points', label: 'Пункты', icon: <StorefrontOutlinedIcon /> },
    { to: '/admin/listings', label: 'Объявления', icon: <ArticleOutlinedIcon /> },
    { to: '/admin/users', label: 'Пользователи', icon: <PeopleOutlineRoundedIcon /> },
    { to: '/admin/role-requests', label: 'Заявки на роль', icon: <HowToRegOutlinedIcon /> },
    { to: '/admin/complaints', label: 'Жалобы и отзывы', icon: <ReportGmailerrorredOutlinedIcon /> },
    { to: '/admin/analytics', label: 'Аналитика', icon: <InsightsOutlinedIcon /> },
    { to: '/admin/integrations', label: 'Интеграции', icon: <HubOutlinedIcon /> },
  ],
};

function pillClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'header-pill header-pill--active' : 'header-pill';
}

function iconClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'header-icon header-icon--active' : 'header-icon';
}

function Logo() {
  return (
    <NavLink to="/" className="header-logo" aria-label="Добрый шкаф — на главную">
      <span>Добрый</span>
      <span>шкаф</span>
    </NavLink>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function AccountMenu() {
  const { user, signOut } = useAuth();
  const { role, roles, setRole } = useRole();
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  if (!user) {
    return (
      <NavLink to="/login" className="header-login">
        Войти
      </NavLink>
    );
  }

  const close = () => setAnchor(null);

  const switchRole = (next: ViewRole) => {
    close();
    setRole(next);
    navigate(ROLE_HOME[next]);
  };

  return (
    <>
      <button
        type="button"
        className="header-account"
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-haspopup="menu"
        aria-label="Меню аккаунта"
      >
        <span className={`header-avatar header-avatar--${role}`}>{initials(user.first_name) || 'Я'}</span>
        <span className="header-account__text">
          <span className="header-account__name">{user.first_name}</span>
          <span className="header-account__meta">
            {role === 'user' ? `${user.points_balance} баллов` : ROLE_LABELS[role]}
          </span>
        </span>
      </button>

      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: 'header-menu' } }}
      >
        <div className="header-menu__title">
          <strong>{user.first_name}</strong>
          <span>ID {user.id} · {user.phone ?? 'вход через VK'}</span>
        </div>
        <Divider />
        <div className="header-menu__label">Режим работы</div>
        {roles.map((item) => (
          <MenuItem key={item} selected={item === role} onClick={() => switchRole(item)}>
            <ListItemIcon>{item === role ? <CheckRoundedIcon fontSize="small" /> : null}</ListItemIcon>
            <ListItemText>{ROLE_LABELS[item]}</ListItemText>
          </MenuItem>
        ))}
        {roles.length === 1 && (
          <div className="header-menu__hint">Роли волонтёра и организатора выдаёт администратор по заявке.</div>
        )}
        <MenuItem
          onClick={() => {
            close();
            navigate('/role-request');
          }}
        >
          {roles.length === 1 ? 'Стать волонтёром' : 'Заявка на роль'}
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            close();
            navigate('/profile');
          }}
        >
          Профиль
        </MenuItem>
        <MenuItem
          onClick={() => {
            close();
            navigate('/favorites');
          }}
        >
          Избранное
        </MenuItem>
        <MenuItem
          onClick={() => {
            close();
            navigate('/');
            signOut();
          }}
        >
          Выйти
        </MenuItem>
      </Menu>
    </>
  );
}

function UserHeaderCenter() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/listings?q=${encodeURIComponent(value)}` : '/listings');
  };

  return (
    <div className="header-center header-center--user">
      <NavLink to="/listings" className="header-catalog" aria-label="Каталог вещей" title="Каталог вещей">
        <GridViewRoundedIcon />
      </NavLink>
      <form className="header-search" onSubmit={handleSearch} role="search">
        <SearchRoundedIcon fontSize="small" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Найти товары"
          aria-label="Найти товары"
        />
      </form>
      <span className="header-city">
        <PlaceOutlinedIcon fontSize="small" />
        Екатеринбург
      </span>
    </div>
  );
}

export function MainLayout() {
  const { user } = useAuth();
  const { role } = useRole();
  const nav = role === 'user' ? null : ROLE_NAV[role];

  return (
    <div className="app-layout">
      <header className="app-header">
        <Logo />

        {nav ? (
          <nav className="header-center header-nav" aria-label={`Разделы: ${ROLE_LABELS[role]}`}>
            {nav.map((item) => (
              <NavLink key={item.to} to={item.to} className={pillClass}>
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        ) : (
          <UserHeaderCenter />
        )}

        <div className="header-right">
          {role === 'user' && (
            <>
              <NavLink to="/points" className={iconClass} title="Пункты приёма" aria-label="Пункты приёма">
                <MapOutlinedIcon />
              </NavLink>
              {user && (
                <NavLink to="/profile" className={iconClass} title="Экотрекер" aria-label="Экотрекер">
                  <SpaOutlinedIcon />
                </NavLink>
              )}
              {user && (
                <NavLink to="/favorites" className={iconClass} title="Избранное" aria-label="Избранное">
                  <FavoriteBorderRoundedIcon />
                </NavLink>
              )}
              {user && (
                <NavLink to="/chats" className={iconClass} title="Сообщения" aria-label="Сообщения">
                  <ChatBubbleOutlineRoundedIcon />
                </NavLink>
              )}
            </>
          )}
          {user && <NotificationBell />}
          <AccountMenu />
        </div>
      </header>

      <main className="app-content">
        <VkCallbackHandler />
        <Outlet />
      </main>

      <footer className="app-footer">Добрый Шкаф — вещи получают вторую жизнь</footer>
    </div>
  );
}
