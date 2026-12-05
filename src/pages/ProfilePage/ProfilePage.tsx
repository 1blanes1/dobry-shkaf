
import { useState } from 'react';
import type { ChangeEvent } from 'react';

import { Link, Navigate } from 'react-router-dom';

import {
  ArrowBackRounded,
  PersonOutlineRounded,
  ShoppingBagOutlined,
  EmojiEventsOutlined,
  SwapHorizRounded,
  FavoriteBorderRounded,
  ChatBubbleOutlineRounded,
  LogoutRounded,
} from '@mui/icons-material';

import { useAuth } from '../../features/auth/model/useAuth.ts';

import './ProfilePage.css';

type ProfileGender = 'female' | 'male' | '';

interface ProfileFormData {
  firstName: string;
  lastName: string;
  birthDate: string;
  gender: ProfileGender;
  phone: string;
  email: string;
}

export function ProfilePage() {
  const { user, logout } = useAuth();

  const [form, setForm] = useState<ProfileFormData>(() => ({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    birthDate: '',
    gender: '',
    phone: '',
    email: user?.email ?? '',
  }));

  if (!user) {
    return <Navigate to="/" replace />;
  }

  const initials =
    `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`
      .toUpperCase() || 'П';

  const fullName =
    `${user.firstName} ${user.lastName}`.trim() || 'Пользователь';

  const handleInputChange =
    (
      field: Exclude<keyof ProfileFormData, 'gender'>,
    ) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      setForm((current) => ({
        ...current,
        [field]: event.target.value,
      }));
    };

  const handleSubmit = (event: ChangeEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <section className="profile-page">
      {/* Боковая панель */}
      <aside className="profile-sidebar">
        <div className="profile-sidebar__top">
          <Link to="/" className="profile-back-link">
            <ArrowBackRounded fontSize="small" />
            <span>Вернуться</span>
          </Link>

          <h1 className="profile-sidebar__title">
            Личный кабинет
          </h1>
        </div>

        {/* Информация о пользователе */}
        <div className="profile-summary">
          {user.avatar ? (
            <img
              className="profile-summary__avatar"
              src={user.avatar}
              alt={`Аватар пользователя ${fullName}`}
            />
          ) : (
            <div className="profile-summary__avatar profile-summary__avatar--initials">
              {initials}
            </div>
          )}

          <p className="profile-summary__name">
            {fullName}
          </p>
        </div>

        {/* Навигация личного кабинета */}
        <nav
          className="profile-sidebar__menu"
          aria-label="Разделы личного кабинета"
        >
          <div
            className="profile-menu-item profile-menu-item--active"
            aria-current="page"
          >
            <PersonOutlineRounded />
            <span>Мои данные</span>
          </div>

          <button
            type="button"
            className="profile-menu-item"
            disabled
          >
            <ShoppingBagOutlined />
            <span>Мои объявления</span>
          </button>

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

          <button
            type="button"
            className="profile-menu-item"
            disabled
          >
            <FavoriteBorderRounded />
            <span>Избранные</span>
          </button>

          <button
            type="button"
            className="profile-menu-item"
            disabled
          >
            <ChatBubbleOutlineRounded />
            <span>Чаты</span>
          </button>

          <button
            type="button"
            className="profile-menu-item profile-menu-item--logout"
            onClick={() => void logout()}
          >
            <LogoutRounded />
            <span>Выйти</span>
          </button>
        </nav>
      </aside>

      {/* Основное содержимое */}
      <div className="profile-content">
        <h2 className="profile-content__title">
          Мои данные
        </h2>

        <form
          className="profile-form"
          onSubmit={handleSubmit}
        >
          {/* Имя */}
          <label className="profile-field">
            <span className="profile-field__label">
              Имя
            </span>

            <input
              type="text"
              value={form.firstName}
              onChange={handleInputChange('firstName')}
            />
          </label>

          {/* Фамилия */}
          <label className="profile-field">
            <span className="profile-field__label">
              Фамилия
            </span>

            <input
              type="text"
              value={form.lastName}
              onChange={handleInputChange('lastName')}
            />
          </label>

          {/* Дата рождения */}
          <label className="profile-field">
            <span className="profile-field__label">
              Дата рождения
            </span>

            <input
              type="date"
              value={form.birthDate}
              onChange={handleInputChange('birthDate')}
            />
          </label>

          {/* ID */}
          <label className="profile-field">
            <span className="profile-field__label">
              ID
            </span>

            <input
              type="text"
              value={user.id}
              readOnly
              className="profile-field__readonly"
            />
          </label>

          {/* Пол */}
          <fieldset className="profile-field profile-field--gender">
            <legend className="profile-field__label">
              Пол
            </legend>

            <div className="profile-gender">
              <label className="profile-gender__option">
                <input
                  type="radio"
                  name="gender"
                  value="female"
                  checked={form.gender === 'female'}
                  onChange={() =>
                    setForm((current) => ({
                      ...current,
                      gender: 'female',
                    }))
                  }
                />

                <span>Женский</span>
              </label>

              <label className="profile-gender__option">
                <input
                  type="radio"
                  name="gender"
                  value="male"
                  checked={form.gender === 'male'}
                  onChange={() =>
                    setForm((current) => ({
                      ...current,
                      gender: 'male',
                    }))
                  }
                />

                <span>Мужской</span>
              </label>
            </div>
          </fieldset>

          {/* Телефон */}
          <label className="profile-field">
            <span className="profile-field__label">
              Номер телефона
            </span>

            <input
              type="tel"
              placeholder="Введите номер телефона"
              value={form.phone}
              onChange={handleInputChange('phone')}
            />
          </label>

          {/* Email */}
          <label className="profile-field">
            <span className="profile-field__label">
              E-mail
            </span>

            <input
              type="email"
              placeholder="Введите электронную почту"
              value={form.email}
              onChange={handleInputChange('email')}
            />
          </label>

          <button
            type="submit"
            className="profile-save-button"
            disabled
          >
            Сохранить
          </button>

          <p className="profile-form__note">
            Сохранение изменений станет доступно после
            подключения API пользователей.
          </p>
        </form>
      </div>
    </section>
  );
}
