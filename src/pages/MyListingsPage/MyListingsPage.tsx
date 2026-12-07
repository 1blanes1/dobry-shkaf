import { useQuery } from '@tanstack/react-query';
import { Alert, Button } from '@mui/material';
import { Link, Navigate, useSearchParams } from 'react-router-dom';

import { getMyListings } from '../../entities/listing/api.ts';
import type { Listing } from '../../entities/listing/types.ts';

import {
  getOrCreateUserProfile,
} from '../../entities/user/api.ts';

import { useAuth } from '../../features/auth/model/useAuth.ts';

import { ProfileSidebar } from '../../widgets/ProfileSidebar/ProfileSidebar.tsx';

import './MyListingsPage.css';

type ListingsTab = 'drafts' | 'active' | 'completed';

const tabs: { value: ListingsTab; label: string }[] = [
  { value: 'drafts', label: 'Черновики' },
  { value: 'active', label: 'Опубликованные' },
  { value: 'completed', label: 'Завершённые' },
];

function getActiveTab(value: string | null): ListingsTab {
  if (value === 'active' || value === 'completed') {
    return value;
  }

  return 'drafts';
}

function getExchangeLabel(listing: Listing): string {
  const exchangeType = listing.exchangeType ?? 'free';

  if (exchangeType === 'points') {
    return listing.pointsCost !== undefined
      ? `${listing.pointsCost} эко-баллов`
      : 'За эко-баллы';
  }

  if (exchangeType === 'barter') {
    return 'Обмен';
  }

  return 'Бесплатно';
}

function getListingsForTab(
  listings: Listing[],
  tab: ListingsTab,
): Listing[] {
  if (tab === 'drafts') {
    return listings.filter((listing) => listing.status === 'draft');
  }

  if (tab === 'active') {
    return listings.filter(
      (listing) =>
        listing.status === 'active' ||
        listing.status === 'reserved',
    );
  }

  return listings.filter(
    (listing) => listing.status === 'completed',
  );
}

interface MyListingCardProps {
  listing: Listing;
}

function MyListingCard({ listing }: MyListingCardProps) {
  const image = listing.images?.[0];

  return (
    <article className="my-listing-card">
      <Link
        to={`/listings/${listing.id}`}
        className="my-listing-card__link"
      >
        <div className="my-listing-card__image-wrapper">
          {image ? (
            <img
              src={image}
              alt={listing.title || 'Фотография объявления'}
              className="my-listing-card__image"
            />
          ) : (
            <div className="my-listing-card__image-placeholder">
              Фото отсутствует
            </div>
          )}
        </div>

        <div className="my-listing-card__content">
          <h3 className="my-listing-card__title">
            {listing.title || 'Без названия'}
            {listing.size && `, ${listing.size}`}
          </h3>

          <p className="my-listing-card__city">
            {listing.city || 'Город не указан'}
          </p>

          <span className="my-listing-card__exchange">
            {getExchangeLabel(listing)}
          </span>
        </div>
      </Link>

      <div className="my-listing-card__actions">
        <Button
          component={Link}
          to={`/listings/${listing.id}/edit`}
          variant="outlined"
          size="small"
        >
          Редактировать
        </Button>

        {listing.status !== 'draft' && (
          <Button
            component={Link}
            to={`/listings/${listing.id}`}
            variant="text"
            size="small"
          >
            Просмотреть
          </Button>
        )}
      </div>
    </article>
  );
}

export function MyListingsPage() {

  const {
    user,
    isLoading: isAuthLoading,
    logout,
  } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = getActiveTab(searchParams.get('tab'));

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

  const listingsQuery = useQuery({
    queryKey: ['my-listings', user?.id],
    enabled: Boolean(user),
    queryFn: () => {
      if (!user) {
        throw new Error('Пользователь не авторизован.');
      }

      return getMyListings(user.id);
    },
  });

  if (isAuthLoading) {
    return (
      <div className="my-listings-state" role="status">
        Восстанавливаем авторизацию...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (profileQuery.isPending || listingsQuery.isPending) {
    return (
      <div className="my-listings-state" role="status">
        Загружаем ваши объявления...
      </div>
    );
  }

  if (profileQuery.isError || listingsQuery.isError) {
    return (
      <div className="my-listings-state">
        <Alert severity="error">
          Не удалось загрузить личный кабинет.
        </Alert>
      </div>
    );
  }

  const profile = profileQuery.data;
  const listings = listingsQuery.data ?? [];

  const visibleListings = getListingsForTab(
    listings,
    activeTab,
  );

  const handleTabChange = (tab: ListingsTab) => {
    setSearchParams({ tab });
  };

  return (
    <section className="my-listings-page">
      <ProfileSidebar
        profile={profile}
        activeSection="listings"
        onLogout={logout}
      />

      <main className="my-listings-content">
        <div className="my-listings-header">
          <h1 className="my-listings-title">
            Мои объявления
          </h1>

          <Button
            component={Link}
            to="/listings/create"
            variant="contained"
            className="my-listings-create-button"
          >
            Сдать вещь
          </Button>
        </div>

        <div
          className="my-listings-tabs"
          role="tablist"
          aria-label="Категории моих объявлений"
        >
          {tabs.map((tab) => {
            const count = getListingsForTab(
              listings,
              tab.value,
            ).length;

            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.value}
                className={
                  activeTab === tab.value
                    ? 'my-listings-tab my-listings-tab--active'
                    : 'my-listings-tab'
                }
                onClick={() => handleTabChange(tab.value)}
              >
                {tab.label}
                <span className="my-listings-tab__count">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {visibleListings.length === 0 ? (
          <div className="my-listings-empty">
            <h2>
              {activeTab === 'drafts'
                ? 'У вас пока нет черновиков'
                : activeTab === 'active'
                  ? 'У вас пока нет опубликованных объявлений'
                  : 'Завершённых объявлений пока нет'}
            </h2>

            <p>
              {activeTab === 'drafts'
                ? 'Сохранённые черновики появятся здесь.'
                : activeTab === 'active'
                  ? 'Когда вы опубликуете объявление, оно появится здесь.'
                  : 'Здесь будут отображаться завершённые объявления.'}
            </p>

            {activeTab !== 'completed' && (
              <Button
                component={Link}
                to="/listings/create"
                variant="contained"
              >
                Создать объявление
              </Button>
            )}
          </div>
        ) : (
          <div className="my-listings-grid">
            {visibleListings.map((listing) => (
              <MyListingCard
                key={listing.id}
                listing={listing}
              />
            ))}
          </div>
        )}
      </main>
    </section>
  );
}
