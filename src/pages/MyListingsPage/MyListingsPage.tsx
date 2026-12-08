import { useState } from 'react';

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';

import {
  Link,
  Navigate,
  useSearchParams,
} from 'react-router-dom';

import {
  deleteListing,
  getMyListings,
  updateListing,
} from '../../entities/listing/api.ts';

import type {
  Listing,
  ListingStatus,
} from '../../entities/listing/types.ts';

import {
  getOrCreateUserProfile,
} from '../../entities/user/api.ts';

import { useAuth } from '../../features/auth/model/useAuth.ts';

import { listingSchema } from '../CreateListingPage/listingSchema.ts';

import { ProfileSidebar } from '../../widgets/ProfileSidebar/ProfileSidebar.tsx';

import './MyListingsPage.css';

type ListingsTab = 'drafts' | 'active' | 'completed';

interface UpdateStatusVariables {
  id: string;
  status: ListingStatus;
}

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

function getStatusLabel(listing: Listing): string {
  if (listing.status === 'draft') {
    return 'Черновик';
  }

  if (listing.status === 'completed') {
    return 'Завершено';
  }

  if (listing.status === 'reserved') {
    return 'Зарезервировано';
  }

  return 'Опубликовано';
}

function getListingsForTab(
  listings: Listing[],
  tab: ListingsTab,
): Listing[] {
  if (tab === 'drafts') {
    return listings.filter(
      (listing) => listing.status === 'draft',
    );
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
  onStatusChange: (
    id: string,
    status: ListingStatus,
  ) => void;
  onDeleteRequest: (listing: Listing) => void;
  isBusy: boolean;
  publicationError?: string[];
}

function MyListingCard({
  listing,
  onStatusChange,
  onDeleteRequest,
  isBusy,
  publicationError,
}: MyListingCardProps) {
  const image = listing.images?.[0];

  const isDraft = listing.status === 'draft';
  const isCompleted = listing.status === 'completed';
  const isPublished =
    listing.status === 'active' ||
    listing.status === 'reserved';

  const statusClass =
    listing.status === 'draft'
      ? 'my-listing-card__status--draft'
      : listing.status === 'completed'
        ? 'my-listing-card__status--completed'
        : listing.status === 'reserved'
          ? 'my-listing-card__status--reserved'
          : 'my-listing-card__status--active';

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

          <span
            className={`my-listing-card__status ${statusClass}`}
          >
            {getStatusLabel(listing)}
          </span>
        </div>
      </Link>

      <div className="my-listing-card__actions">
        {isDraft && (
          <Button
            variant="contained"
            size="small"
            disabled={isBusy}
            onClick={() =>
              onStatusChange(listing.id, 'active')
            }
          >
            Опубликовать
          </Button>
        )}

        {!isCompleted && (
          <Button
            component={Link}
            to={`/listings/${listing.id}/edit`}
            variant="outlined"
            size="small"
            disabled={isBusy}
          >
            Редактировать
          </Button>
        )}

        {isPublished && (
          <>
            <Button
              variant="outlined"
              color="success"
              size="small"
              disabled={isBusy}
              onClick={() =>
                onStatusChange(listing.id, 'completed')
              }
            >
              Завершить
            </Button>

            <Button
              variant="text"
              size="small"
              disabled={isBusy}
              title="Объявление переместится в черновики"
              onClick={() =>
                onStatusChange(listing.id, 'draft')
              }
            >
              Скрыть
            </Button>
          </>
        )}

        {isCompleted && (
          <Button
            variant="contained"
            size="small"
            disabled={isBusy}
            onClick={() =>
              onStatusChange(listing.id, 'active')
            }
          >
            Опубликовать снова
          </Button>
        )}

        <Button
          variant="text"
          color="error"
          size="small"
          disabled={isBusy}
          onClick={() => onDeleteRequest(listing)}
        >
          Удалить
        </Button>
      </div>

      {publicationError && (
        <Alert
          severity="warning"
          sx={{ mt: 1 }}
        >
          Не удалось опубликовать объявление. Исправь следующие ошибки:
          {' '}
          {publicationError.join('; ')}.
        </Alert>
      )}
      
    </article>
  );
}

export function MyListingsPage() {
  const queryClient = useQueryClient();

  const {
    user,
    isLoading: isAuthLoading,
    logout,
  } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();

  const [listingToDelete, setListingToDelete] =
    useState<Listing | null>(null);

  const [publicationErrors, setPublicationErrors] =
    useState<Record<string, string[]>>({});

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

  const invalidateListingQueries = async (listingId: string) => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ['my-listings', user?.id],
      }),

      queryClient.invalidateQueries({
        queryKey: ['listings'],
      }),

      queryClient.invalidateQueries({
        queryKey: ['listing', listingId],
      }),
    ]);
  };

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: UpdateStatusVariables) =>
      updateListing(id, { status }),

    onSuccess: async (_updatedListing, variables) => {
      await invalidateListingQueries(variables.id);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (listingId: string) =>
      deleteListing(listingId),

    onSuccess: async (_deletedListing, listingId) => {
      await invalidateListingQueries(listingId);
      setListingToDelete(null);
    },
  });

  const handleStatusChange = (
    id: string,
    status: ListingStatus,
  ) => {
    statusMutation.reset();
    deleteMutation.reset();

    // Перед публикацией проверяем обязательные поля.
    if (status === 'active') {
      const listing = listingsQuery.data?.find(
        (item) => item.id === id,
      );

      if (!listing) {
        return;
      }

      const validation = listingSchema.safeParse({
        title: listing.title ?? '',
        description: listing.description ?? '',
        category: listing.category ?? '',
        subcategory: listing.subcategory ?? '',
        size: listing.size ?? '',
        condition: listing.condition ?? '',
        city: listing.city ?? '',
        collectionPointId: listing.collectionPointId ?? '',
        exchangeType: listing.exchangeType ?? 'free',
        pointsCost: listing.pointsCost?.toString() ?? '',
      });

      if (!validation.success) {
        const errors = [
          ...new Set(
            validation.error.issues.map(
              (issue) => issue.message,
            ),
          ),
        ];

        setPublicationErrors((current) => ({
          ...current,
          [id]: errors,
        }));

        return;
      }
    }

    // Убираем предыдущие ошибки после успешной проверки.
    setPublicationErrors((current) => {
      const updated = { ...current };
      delete updated[id];
      return updated;
    });

    statusMutation.mutate({
      id,
      status,
    });
  };

  const handleDeleteRequest = (listing: Listing) => {
    statusMutation.reset();
    deleteMutation.reset();

    setListingToDelete(listing);
  };

  const handleDeleteConfirm = () => {
    if (!listingToDelete) {
      return;
    }

    deleteMutation.mutate(listingToDelete.id);
  };

  const handleTabChange = (tab: ListingsTab) => {
    setSearchParams({ tab });
  };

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

  const isBusy =
    statusMutation.isPending || deleteMutation.isPending;

  const mutationError =
    statusMutation.error ?? deleteMutation.error;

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

        {mutationError && (
          <Alert severity="error">
            {mutationError instanceof Error
              ? mutationError.message
              : 'Не удалось выполнить действие. Попробуйте ещё раз.'}
          </Alert>
        )}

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
                onStatusChange={handleStatusChange}
                onDeleteRequest={handleDeleteRequest}
                isBusy={isBusy}
                publicationError={publicationErrors[listing.id]}
              />
            ))}
          </div>
        )}
      </main>

      <Dialog
        open={Boolean(listingToDelete)}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setListingToDelete(null);
          }
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>
          Удалить объявление?
        </DialogTitle>

        <DialogContent>
          <DialogContentText>
            Вы действительно хотите удалить объявление
            {' '}
            «{listingToDelete?.title || 'Без названия'}»?
            {' '}
            Это действие нельзя отменить.
          </DialogContentText>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => setListingToDelete(null)}
            disabled={deleteMutation.isPending}
          >
            Отмена
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDeleteConfirm}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending
              ? 'Удаление...'
              : 'Удалить'}
          </Button>
        </DialogActions>
      </Dialog>
    </section>
  );
}
