
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { useState } from 'react';

import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import {
  deleteListing,
  getListingById,
} from '../../entities/listing/api.ts';

import { getPointById } from '../../entities/collection-point/api.ts';

import {
  getListingCategoryLabel,
  getListingConditionLabel,
} from '../../entities/listing/constants.ts';

import type { ListingExchangeType } from '../../entities/listing/types.ts';

import { useListingFavorites } from '../../entities/listing/model/useListingFavorites.ts';

import { useAuth } from '../../features/auth/model/useAuth.ts';

import './ListingDetailsPage.css';

const exchangeTypeLabels: Record<ListingExchangeType, string> = {
  free: 'Даром',
  points: 'За эко-баллы',
  barter: 'Обмен',
};

export function ListingDetailsPage() {

  const location = useLocation();

  const { id } = useParams<{ id: string }>();
  const { user, isLoading: isAuthLoading } = useAuth();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    isFavorite: checkIsFavorite,
    toggleFavorite,
  } = useListingFavorites();

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [messageDraft, setMessageDraft] = useState('Здравствуйте!');

  const {
    data: listing,
    isPending,
    isError,
  } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => getListingById(id!),
    enabled: Boolean(id),
  });

  const {
    data: collectionPoint,
    isPending: isPointPending,
    isError: isPointError,
  } = useQuery({
    queryKey: ['collection-point', listing?.collectionPointId],
    queryFn: () => getPointById(listing!.collectionPointId!),
    enabled: Boolean(listing?.collectionPointId),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteListing,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['listings'],
      });

      queryClient.removeQueries({
        queryKey: ['listing', id],
      });

      navigate('/listings');
    },
  });

  if (isPending) {
    return (
      <section className="listing-details">
        <p>Загружаем объявление...</p>
      </section>
    );
  }

  if (isError || !listing) {
    return (
      <section className="listing-details">
        <h1>Объявление не найдено</h1>
        <p>Не удалось загрузить информацию об этом объявлении.</p>
        <Link to="/listings">Вернуться к объявлениям</Link>
      </section>
    );
  }

  const isOwner = Boolean(user && listing.userId === user.id);

  if (listing.status === 'draft' && isAuthLoading) {
    return (
      <section className="listing-details">
        <p>Проверяем доступ...</p>
      </section>
    );
  }

  if (listing.status === 'draft' && !isOwner) {
    return (
      <section className="listing-details">
        <h1>Объявление недоступно</h1>
        <p>Этот черновик может просматривать только его владелец.</p>
        <Link to="/listings">Вернуться к объявлениям</Link>
      </section>
    );
  }

  const isFavorite = checkIsFavorite(listing.id);

  const images = listing.images ?? [];
  const activeImage = images[selectedImageIndex] ?? images[0];

  const exchangeType = listing.exchangeType ?? 'free';

  const exchangeLabel =
    exchangeType === 'points' && listing.pointsCost !== undefined
      ? `${listing.pointsCost} эко-баллов`
      : exchangeTypeLabels[exchangeType];

  const displayTitle = listing.size
    ? `${listing.title}, ${listing.size}`
    : listing.title;

  // Поддерживаем старые тестовые записи со значением condition: "new"
  const rawCondition = listing.condition as string;

  const conditionLabel =
    rawCondition === 'new'
      ? 'Новое'
      : listing.condition
        ? getListingConditionLabel(listing.condition)
        : 'Не указано';

  const createdAt = new Date(listing.createdAt);

  const createdDate = Number.isNaN(createdAt.getTime())
    ? ''
    : createdAt.toLocaleDateString('ru-RU');

  return (
    <section className="listing-details">
      {/* Хлебные крошки */}
      <nav
        className="listing-details__breadcrumbs"
        aria-label="Хлебные крошки"
      >
        <Link to="/">Главная</Link>

        <span aria-hidden="true">›</span>

        <Link to="/listings">Лента</Link>

        <span aria-hidden="true">›</span>

        <span>{getListingCategoryLabel(listing.category)}</span>

        <span aria-hidden="true">›</span>

        <span
          className="listing-details__breadcrumbs-current"
          aria-current="page"
        >
          {displayTitle}
        </span>
      </nav>

      {/* Основная область: галерея и информация */}
      <div className="listing-details__main">
        {/* Галерея фотографий */}
        <div className="listing-gallery">
          <div className="listing-gallery__main">
            {activeImage ? (
              <img
                src={activeImage}
                alt={`Фотография вещи: ${listing.title}`}
              />
            ) : (
              <div className="listing-gallery__empty">
                <span>Фотографии пока не добавлены</span>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="listing-gallery__thumbnails">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  className={
                    selectedImageIndex === index
                      ? 'listing-gallery__thumbnail listing-gallery__thumbnail--active'
                      : 'listing-gallery__thumbnail'
                  }
                  onClick={() => setSelectedImageIndex(index)}
                  aria-label={`Показать фотографию ${index + 1}`}
                  aria-pressed={selectedImageIndex === index}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Информация об объявлении */}
        <aside className="listing-details__sidebar">
          {/* Название и избранное */}
          <div className="listing-details__title-row">
            <h1>{displayTitle}</h1>

            <button
              type="button"
              className={`listing-details__favorite ${
                isFavorite
                  ? 'listing-details__favorite--active'
                  : ''
              }`}
              onClick={() => toggleFavorite(listing.id)}
              aria-label={
                isFavorite
                  ? 'Убрать из избранного'
                  : 'Добавить в избранное'
              }
              aria-pressed={isFavorite}
            >
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill={isFavorite ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
              </svg>
            </button>
          </div>

          {/* Формат передачи */}
          <div className="listing-details__price">
            {exchangeLabel}
          </div>

          {/* Характеристики */}
          <div className="listing-details__facts">
            <div className="listing-details__fact">
              <span>Категория</span>
              <strong>
                {getListingCategoryLabel(listing.category)}
              </strong>
            </div>

            {listing.subcategory && (
              <div className="listing-details__fact">
                <span>Подкатегория</span>
                <strong>{listing.subcategory}</strong>
              </div>
            )}

            {listing.size && (
              <div className="listing-details__fact">
                <span>Размер</span>
                <strong>{listing.size}</strong>
              </div>
            )}

            <div className="listing-details__fact">
              <span>Состояние</span>
              <strong>{conditionLabel}</strong>
            </div>

            {exchangeType === 'points' &&
              listing.pointsCost !== undefined && (
                <div className="listing-details__fact">
                  <span>Стоимость</span>
                  <strong>{listing.pointsCost} эко-баллов</strong>
                </div>
              )}

            {createdDate && (
              <div className="listing-details__fact">
                <span>Дата публикации</span>
                <strong>{createdDate}</strong>
              </div>
            )}
          </div>

          {/* Действия владельца */}
          {isOwner && (
            <div className="listing-details__actions">
              <Button
                component={Link}
                to={`/listings/${listing.id}/edit`}
                state={{ backgroundLocation: location }}
                variant="outlined"
                className="listing-details__edit-button"
              >
                Редактировать
              </Button>

              <Button
                variant="contained"
                color="error"
                className="listing-details__delete-button"
                onClick={() => setIsDeleteDialogOpen(true)}
              >
                Удалить
              </Button>
            </div>
          )}

          {/* Автор объявления */}
          <div className="listing-details__author">
            <div className="listing-details__author-avatar">
              У
            </div>

            <div className="listing-details__author-info">
              <strong>
                {isOwner ? 'Вы' : 'Участник'}
              </strong>
            </div>

            <Link
              to={`/listings?userId=${encodeURIComponent(listing.userId)}`}
              className="listing-details__author-listings"
            >
              Все объявления →
            </Link>
          </div>
          {/* Быстрое сообщение продавцу */}
          <section className="listing-details__contact">
            <h2>Спросите у продавца</h2>

            <div className="listing-details__message-field">
              <input
                type="text"
                value={messageDraft}
                onChange={(event) => setMessageDraft(event.target.value)}
                placeholder="Введите сообщение..."
                aria-label="Текст сообщения продавцу"
              />

              <button
                type="button"
                disabled
                aria-label="Отправить сообщение"
                title="Отправка станет доступна после подключения чата"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M5 12H19M12 5L19 12L12 19"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            <p className="listing-details__contact-hint">
              Отправка сообщений станет доступна после подключения чата.
            </p>
          </section>
        </aside>
      </div>

      {/* Пункт приёма */}
      <section className="listing-details__location">
        <h2>Пункт приёма</h2>

        {!listing.collectionPointId ? (
          <div className="listing-details__location-content">
            <p>Пункт приёма для этого объявления не указан.</p>
            <p>{listing.city}</p>
          </div>
        ) : isPointPending ? (
          <div className="listing-details__location-content">
            <p>Загружаем информацию о пункте приёма...</p>
          </div>
        ) : isPointError || !collectionPoint ? (
          <div className="listing-details__location-content">
            <p>Не удалось загрузить информацию о пункте приёма.</p>
          </div>
        ) : (
          <div className="listing-details__location-content">
            <div>
              <strong>{collectionPoint.name}</strong>

              <p>{collectionPoint.address}</p>

              {collectionPoint.workingHours && (
                <p>
                  График работы: {collectionPoint.workingHours}
                </p>
              )}
            </div>

            <Link
              to={`/points?pointId=${encodeURIComponent(collectionPoint.id)}`}
            >
              Показать на карте →
            </Link>
          </div>
        )}
      </section>

      {/* Описание */}
      <section className="listing-details__description">
        <h2>Описание</h2>

        <p>{listing.description}</p>
      </section>

      {/* Диалог подтверждения удаления */}
      <Dialog
        open={isDeleteDialogOpen}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setIsDeleteDialogOpen(false);
          }
        }}
      >
        <DialogTitle>Удалить объявление?</DialogTitle>

        <DialogContent>
          <p>
            Объявление «{listing.title}» будет удалено.
            Это действие нельзя отменить.
          </p>

          {deleteMutation.isError && (
            <Alert severity="error">
              Не удалось удалить объявление. Попробуйте ещё раз.
            </Alert>
          )}
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => setIsDeleteDialogOpen(false)}
            disabled={deleteMutation.isPending}
          >
            Отмена
          </Button>

          <Button
            color="error"
            variant="contained"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(listing.id)}
          >
            {deleteMutation.isPending ? 'Удаляем...' : 'Удалить'}
          </Button>
        </DialogActions>
      </Dialog>
    </section>
  );
}
