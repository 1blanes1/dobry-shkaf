
import { Link, NavLink } from 'react-router-dom';

import {
  ArrowBackRounded,
  PersonOutlineRounded,
  ShoppingBagOutlined,
  EmojiEventsOutlined,
  SwapHorizRounded,
  FavoriteBorderRounded,
  ChatBubbleOutlineRounded,
} from '@mui/icons-material';

import type { UserProfile } from '../../entities/user/types.ts';

import './ProfileSidebar.css';

type ProfileSection = 'data' | 'listings' | 'favorites';

interface ProfileSidebarProps {
  profile: UserProfile;
  activeSection: ProfileSection;
  onLogout: () => Promise<void>;
}

export function ProfileSidebar({
  profile,
  activeSection,
  onLogout,
}: ProfileSidebarProps) {
  const fullName =
    `${profile.firstName} ${profile.lastName}`.trim() ||
    'Пользователь';

  const displayName = profile.lastName
    ? `${profile.firstName} ${profile.lastName.charAt(0)}.`
    : fullName;

  const initials =
    `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`
      .toUpperCase() || 'П';

  return (
    <aside className="profile-sidebar">
      <div className="profile-sidebar__top">
        <Link to="/" className="profile-back-link">
          <ArrowBackRounded />
          <span>Вернуться</span>
        </Link>

        <h1 className="profile-sidebar__title">
          Личный кабинет
        </h1>
      </div>

      <div className="profile-summary">
        {profile.avatar ? (
          <img
            className="profile-summary__avatar"
            src={profile.avatar}
            alt={`Аватар пользователя ${fullName}`}
          />
        ) : (
          <div className="profile-summary__avatar profile-summary__avatar--initials">
            {initials}
          </div>
        )}

        <p className="profile-summary__name">
          {displayName}
        </p>
      </div>

      <nav
        className="profile-sidebar__menu"
        aria-label="Разделы личного кабинета"
      >
        <div className="profile-sidebar__links">
          <NavLink
            to="/profile"
            end
            className={() =>
              activeSection === 'data'
                ? 'profile-menu-item profile-menu-item--active'
                : 'profile-menu-item'
            }
          >
            <PersonOutlineRounded />
            <span>Мои данные</span>
          </NavLink>

          <NavLink
            to="/profile/listings"
            className={() =>
              activeSection === 'listings'
                ? 'profile-menu-item profile-menu-item--active'
                : 'profile-menu-item'
            }
          >
            <ShoppingBagOutlined />
            <span>Мои объявления</span>
          </NavLink>

          <button
            type="button"
            className="profile-menu-item"
            disabled
          >
            <EmojiEventsOutlined />
            <span>Достижения</span>
          </button>

          <button
            type="button"
            className="profile-menu-item"
            disabled
          >
            <SwapHorizRounded />
            <span>История обмена</span>
          </button>

          <NavLink
            to="/profile/favorites"
            className={() =>
              activeSection === 'favorites'
                ? 'profile-menu-item profile-menu-item--active'
                : 'profile-menu-item'
            }
          >
            <FavoriteBorderRounded />
            <span>Избранное</span>
          </NavLink>

          <button
            type="button"
            className="profile-menu-item"
            disabled
          >
            <ChatBubbleOutlineRounded />
            <span>Чаты</span>
          </button>
        </div>

        <button
          type="button"
          className="profile-menu-item profile-menu-item--logout"
          onClick={() => void onLogout()}
        >
          <span>Выйти</span>
        </button>
      </nav>
    </aside>
  );
}
