
import { useState } from 'react';
import type { MouseEvent } from 'react';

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
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material';

import {
  LocationOnOutlined,
  MoreVertRounded,
  ShoppingBagOutlined,
} from '@mui/icons-material';

import {
  Link,
  Navigate,
  useLocation,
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

import '../../shared/styles/account-page-container.css';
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
      ? `${listing.pointsCost} баллов`
      : 'За баллы';
  }

  if (exchangeType === 'barter') {
    return 'Обмен';
  }

  return 'Даром';
}

function getExchangeClass(listing: Listing): string {
  const exchangeType = listing.exchangeType ?? 'free';

  if (exchangeType === 'points') {
    return 'my-listing-card__exchange-badge--points';
  }

  if (exchangeType === 'barter') {
    return 'my-listing-card__exchange-badge--barter';
  }

  return 'my-listing-card__exchange-badge--free';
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
  const location = useLocation();
  const [menuAnchor, setMenuAnchor] =
    useState<HTMLElement | null>(null);

  const image = listing.images?.[0];

  const isDraft = listing.status === 'draft';
  const isCompleted = listing.status === 'completed';
  const isPublished =
    listing.status === 'active' ||
    listing.status === 'reserved';

  const handleMenuOpen = (
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    setMenuAnchor(event.currentTarget);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  const handleHide = () => {
    handleMenuClose();
    onStatusChange(listing.id, 'draft');
  };

  const handleDelete = () => {
    handleMenuClose();
    onDeleteRequest(listing);
  };

  return (
    <article className="my-listing-card">
      {/* Фотография и формат передачи */}
      <div className="my-listing-card__image-wrapper">
        <Link
          to={`/listings/${listing.id}`}
          className="my-listing-card__image-link"
          aria-label={`Открыть объявление: ${listing.title || 'Без названия'}`}
        >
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
        </Link>

        <span
          className={`my-listing-card__exchange-badge ${getExchangeClass(listing)}`}
        >
          {getExchangeLabel(listing)}
        </span>

        {/* Дополнительные действия */}
        <IconButton
          className="my-listing-card__menu-button"
          aria-label="Дополнительные действия с объявлением"
          aria-haspopup="true"
          aria-expanded={Boolean(menuAnchor)}
          onClick={handleMenuOpen}
          disabled={isBusy}
        >
          <MoreVertRounded />
        </IconButton>

        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={handleMenuClose}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'right',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'right',
          }}
        >
          {isPublished && (
            <MenuItem onClick={handleHide}>
              Скрыть
            </MenuItem>
          )}

          <MenuItem
            onClick={handleDelete}
            sx={{ color: 'error.main' }}
          >
            Удалить
          </MenuItem>
        </Menu>
      </div>

      {/* Название и город */}
      <Link
        to={`/listings/${listing.id}`}
        className="my-listing-card__content-link"
      >
        <div className="my-listing-card__content">
          <h3 className="my-listing-card__title">
            {listing.title || 'Без названия'}
            {listing.size && `, ${listing.size}`}
          </h3>

          <div className="my-listing-card__city-row">
            <LocationOnOutlined />

            <span className="my-listing-card__city">
              {listing.city || 'Город не указан'}
            </span>
          </div>

          {listing.status === 'reserved' && (
            <span className="my-listing-card__reserved">
              Зарезервировано
            </span>
          )}
        </div>
      </Link>

      <div className="my-listing-card__divider" />

      {/* Основные действия */}
      <div className="my-listing-card__actions">
        {!isCompleted && (
          <Button
            component={Link}
            to={`/listings/${listing.id}/edit`}
            state={{ backgroundLocation: location }}
            variant="text"
            className="my-listing-card__action-button my-listing-card__edit-button"
            disabled={isBusy}
          >
            Редактировать
          </Button>
        )}

        {isDraft && (
          <Button
            variant="contained"
            className="my-listing-card__action-button my-listing-card__primary-button"
            disabled={isBusy}
            onClick={() =>
              onStatusChange(listing.id, 'active')
            }
          >
            Опубликовать
          </Button>
        )}

        {isPublished && (
          <Button
            variant="contained"
            className="my-listing-card__action-button my-listing-card__primary-button"
            disabled={isBusy}
            onClick={() =>
              onStatusChange(listing.id, 'completed')
            }
          >
            Завершить
          </Button>
        )}

        {isCompleted && (
          <Button
            variant="contained"
            className="my-listing-card__action-button my-listing-card__primary-button my-listing-card__primary-button--wide"
            disabled={isBusy}
            onClick={() =>
              onStatusChange(listing.id, 'active')
            }
          >
            Опубликовать снова
          </Button>
        )}
      </div>

      {/* Ошибки проверки перед публикацией */}
      {publicationError && (
        <Alert
          severity="warning"
          className="my-listing-card__publication-error"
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
    <section className="my-listings-page account-page-container">
      <ProfileSidebar
        profile={profile}
        activeSection="listings"
        onLogout={logout}
      />

      <main className="my-listings-content">
        <h1 className="my-listings-title">
          Мои объявления
        </h1>

        <div className="my-listings-toolbar">
          <div
            className="my-listings-tabs"
            role="tablist"
            aria-label="Категории моих объявлений"
          >
            {tabs.map((tab) => (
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
              </button>
            ))}
          </div>

          <Button
            component={Link}
            to="/listings/create"
            variant="contained"
            startIcon={<ShoppingBagOutlined />}
            className="my-listings-create-button"
          >
            Сдать вещи
          </Button>
        </div>

        {mutationError && (
          <Alert severity="error">
            {mutationError instanceof Error
              ? mutationError.message
              : 'Не удалось выполнить действие. Попробуйте ещё раз.'}
          </Alert>
        )}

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
                className="my-listings-empty__button"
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
