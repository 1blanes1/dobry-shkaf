
import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Alert, Button } from '@mui/material';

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

import {
  getOrCreateUserProfile,
  updateUserProfile,
} from '../../entities/user/api.ts';

import type {
  UserProfile,
  UpdateUserProfileDto,
} from '../../entities/user/types.ts';

import { useAuth } from '../../features/auth/model/useAuth.ts';

import './ProfilePage.css';

type ProfileFormData = UpdateUserProfileDto;

interface ProfileFormProps {
  profile: UserProfile;
  onLogout: () => Promise<void>;
  updateAuthUser: (updates: {
    firstName: string;
    lastName: string;
    email: string | null;
  }) => void;
}

function ProfileForm({
  profile,
  onLogout,
  updateAuthUser,
}: ProfileFormProps) {
  const queryClient = useQueryClient();

  const initialForm: ProfileFormData = {
    firstName: profile.firstName,
    lastName: profile.lastName,
    birthDate: profile.birthDate,
    gender: profile.gender,
    phone: profile.phone,
    email: profile.email,
  };

  const [form, setForm] = useState<ProfileFormData>(
    () => initialForm,
  );

  const updateMutation = useMutation({
    mutationFn: (data: UpdateUserProfileDto) =>
      updateUserProfile(profile.id, data),

    onSuccess: async (updatedProfile) => {
      queryClient.setQueryData(
        ['user-profile', profile.id],
        updatedProfile,
      );

      updateAuthUser({
        firstName: updatedProfile.firstName,
        lastName: updatedProfile.lastName,
        email: updatedProfile.email || null,
      });
    },
  });

  const isDirty =
    JSON.stringify(form) !== JSON.stringify(initialForm);

  const handleInputChange =
    (
      field: keyof ProfileFormData,
    ) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      updateMutation.reset();

      setForm((current) => ({
        ...current,
        [field]: event.target.value,
      }));
    };

  const handleSubmit = (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    updateMutation.mutate(form);
  };

  const initials =
    `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`
      .toUpperCase() || 'П';

  const fullName =
    `${profile.firstName} ${profile.lastName}`.trim() ||
    'Пользователь';

  return (
    <>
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
              onClick={() => void onLogout()}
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
                required
                maxLength={100}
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
                required
                maxLength={100}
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
                max={new Date().toISOString().slice(0, 10)}
              />
            </label>

            {/* ID */}
            <label className="profile-field">
              <span className="profile-field__label">
                ID
              </span>

              <input
                type="text"
                value={profile.vkId}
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
                    onChange={() => {
                      updateMutation.reset();

                      setForm((current) => ({
                        ...current,
                        gender: 'female',
                      }));
                    }}
                  />

                  <span>Женский</span>
                </label>

                <label className="profile-gender__option">
                  <input
                    type="radio"
                    name="gender"
                    value="male"
                    checked={form.gender === 'male'}
                    onChange={() => {
                      updateMutation.reset();

                      setForm((current) => ({
                        ...current,
                        gender: 'male',
                      }));
                    }}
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
                maxLength={30}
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
                maxLength={254}
              />
            </label>

            {updateMutation.isError && (
              <Alert severity="error">
                Не удалось сохранить изменения. Попробуйте ещё раз.
              </Alert>
            )}

            {updateMutation.isSuccess && (
              <Alert severity="success">
                Данные успешно сохранены.
              </Alert>
            )}

            <button
              type="submit"
              className="profile-save-button"
              disabled={!isDirty || updateMutation.isPending}
            >
              {updateMutation.isPending
                ? 'Сохранение...'
                : 'Сохранить'}
            </button>

            <p className="profile-form__note">
              Изменения сохраняются в тестовую базу проекта.
            </p>
          </form>
        </div>
      </section>
    </>
  );
}

export function ProfilePage() {
  const { user, logout, updateUser } = useAuth();

  const profileQuery = useQuery({
    queryKey: ['user-profile', user?.id],
    enabled: Boolean(user),
    retry: false,

    queryFn: () => {
      if (!user) {
        throw new Error('Пользователь не авторизован.');
      }

      return getOrCreateUserProfile({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        avatar: user.avatar,
      });
    },
  });

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (profileQuery.isPending) {
    return (
      <div className="profile-state" role="status">
        Загружаем данные пользователя...
      </div>
    );
  }

  if (profileQuery.isError) {
    return (
      <div className="profile-state">
        <Alert severity="error">
          Не удалось загрузить данные пользователя.
          {' '}
          {profileQuery.error instanceof Error
            ? profileQuery.error.message
            : ''}
        </Alert>

        <Button
          variant="contained"
          onClick={() => void profileQuery.refetch()}
        >
          Попробовать снова
        </Button>
      </div>
    );
  }

  return (
    <ProfileForm
      key={profileQuery.data.id}
      profile={profileQuery.data}
      onLogout={logout}
      updateAuthUser={updateUser}
    />
  );
}
