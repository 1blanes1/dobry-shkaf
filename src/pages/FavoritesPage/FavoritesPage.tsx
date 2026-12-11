
import { useQuery } from '@tanstack/react-query';

import { Alert, Button } from '@mui/material';

import {
  Link,
  Navigate,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';

import { getListings } from '../../entities/listing/api.ts';
import type { Listing } from '../../entities/listing/types.ts';

import { getPoints } from '../../entities/collection-point/api.ts';
import type { CollectionPoint } from '../../entities/collection-point/types.ts';

import { useListingFavorites } from '../../entities/listing/model/useListingFavorites.ts';
import { usePointFavorites } from '../../entities/collection-point/model/usePointFavorites.ts';

import { getOrCreateUserProfile } from '../../entities/user/api.ts';

import { useAuth } from '../../features/auth/model/useAuth.ts';

import { ProfileSidebar } from '../../widgets/ProfileSidebar/ProfileSidebar.tsx';
import { ListingList } from '../../widgets/ListingList/ListingList.tsx';
import { PointList } from '../../widgets/PointList/PointList.tsx';

import '../../shared/styles/account-page-container.css';
import './FavoritesPage.css';

type FavoritesTab = 'listings' | 'points';

const tabs: { value: FavoritesTab; label: string }[] = [
  { value: 'listings', label: 'Объявления' },
  { value: 'points', label: 'Пункты приёма' },
];

function getActiveTab(value: string | null): FavoritesTab {
  return value === 'points' ? 'points' : 'listings';
}

function getFavoriteListings(
  listings: Listing[],
  favoriteIds: string[],
): Listing[] {
  return listings.filter(
    (listing) =>
      favoriteIds.includes(listing.id) &&
      (listing.status === 'active' ||
        listing.status === 'reserved'),
  );
}

function getFavoritePoints(
  points: CollectionPoint[],
  favoriteIds: string[],
): CollectionPoint[] {
  return points.filter(
    (point) => favoriteIds.includes(point.id),
  );
}

export function FavoritesPage() {
  const navigate = useNavigate();

  const {
    user,
    isLoading: isAuthLoading,
    logout,
  } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = getActiveTab(searchParams.get('tab'));

  const { favoriteIds: favoriteListingIds } =
    useListingFavorites();

  const { favoritePointIds } = usePointFavorites();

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
    queryKey: ['listings'],
    queryFn: getListings,
    enabled: Boolean(user),
  });

  const pointsQuery = useQuery({
    queryKey: ['collection-points'],
    queryFn: getPoints,
    enabled: Boolean(user),
  });

  const handleTabChange = (tab: FavoritesTab) => {
    setSearchParams({ tab });
  };

  const handlePointSelect = (pointId: string) => {
    navigate(
      `/points?pointId=${encodeURIComponent(pointId)}`,
    );
  };

  if (isAuthLoading) {
    return (
      <div className="favorites-state" role="status">
        Восстанавливаем авторизацию...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (profileQuery.isPending) {
    return (
      <div className="favorites-state" role="status">
        Загружаем личный кабинет...
      </div>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <div className="favorites-state">
        <Alert severity="error">
          Не удалось загрузить личный кабинет.
        </Alert>
      </div>
    );
  }

  const favoriteListings = getFavoriteListings(
    listingsQuery.data ?? [],
    favoriteListingIds,
  );

  const favoritePoints = getFavoritePoints(
    pointsQuery.data ?? [],
    favoritePointIds,
  );

  return (
    <section className="favorites-page account-page-container">
      <ProfileSidebar
        profile={profileQuery.data}
        activeSection="favorites"
        onLogout={logout}
      />

      <main className="favorites-content">
        <h1 className="favorites-title">
          Избранное
        </h1>

        <div
          className="favorites-tabs"
          role="tablist"
          aria-label="Тип избранного"
        >
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.value}
              className={
                activeTab === tab.value
                  ? 'favorites-tab favorites-tab--active'
                  : 'favorites-tab'
              }
              onClick={() => handleTabChange(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'listings' && (
          <>
            {listingsQuery.isPending && (
              <div className="favorites-state" role="status">
                Загружаем избранные объявления...
              </div>
            )}

            {listingsQuery.isError && (
              <Alert severity="error">
                Не удалось загрузить объявления.
              </Alert>
            )}

            {!listingsQuery.isPending &&
              !listingsQuery.isError &&
              favoriteListings.length === 0 && (
                <div className="favorites-empty">
                  <h2>Здесь пока пусто</h2>

                  <p>
                    Добавляйте понравившиеся объявления
                    в избранное, чтобы вернуться к ним позже.
                  </p>

                  <Button
                    component={Link}
                    to="/listings"
                    variant="contained"
                    className="favorites-empty__button"
                  >
                    Перейти к объявлениям
                  </Button>
                </div>
              )}

            {!listingsQuery.isPending &&
              !listingsQuery.isError &&
              favoriteListings.length > 0 && (
                <ListingList listings={favoriteListings} />
              )}
          </>
        )}

        {activeTab === 'points' && (
          <>
            {pointsQuery.isPending && (
              <div className="favorites-state" role="status">
                Загружаем избранные пункты приёма...
              </div>
            )}

            {pointsQuery.isError && (
              <Alert severity="error">
                Не удалось загрузить пункты приёма.
              </Alert>
            )}

            {!pointsQuery.isPending &&
              !pointsQuery.isError &&
              favoritePoints.length === 0 && (
                <div className="favorites-empty">
                  <h2>Здесь пока пусто</h2>

                  <p>
                    Добавляйте понравившиеся пункты приёма
                    в избранное, чтобы быстро находить их на карте.
                  </p>

                  <Button
                    component={Link}
                    to="/points"
                    variant="contained"
                    className="favorites-empty__button"
                  >
                    Перейти к пунктам приёма
                  </Button>
                </div>
              )}

            {!pointsQuery.isPending &&
              !pointsQuery.isError &&
              favoritePoints.length > 0 && (
                <PointList
                  points={favoritePoints}
                  onPointSelect={handlePointSelect}
                />
              )}
          </>
        )}
      </main>
    </section>
  );
}
