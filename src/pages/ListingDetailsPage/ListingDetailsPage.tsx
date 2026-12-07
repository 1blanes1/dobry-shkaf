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

import { Link, useNavigate, useParams } from 'react-router-dom';

import {
  deleteListing,
  getListingById,
} from '../../entities/listing/api.ts';

import { getListingCategoryLabel, getListingConditionLabel} from '../../entities/listing/constants.ts';
import type { ListingStatus } from '../../entities/listing/types.ts';
import { startExchange } from '../../entities/exchange/api.ts';
import { startChat } from '../../entities/chat/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { ComplaintButton } from '../../features/complaints/ComplaintButton.tsx';
import { getErrorMessage } from '../../shared/api/http.ts';

import './ListingDetailsPage.css';


const exchangeTypeLabels: Record<string, string> = {
  free: 'Бесплатно',
  points: 'За эко-баллы',
  barter: 'Прямой обмен',
};

// Что видит владелец, пока объявление не опубликовано
const ownerStatusNotes: Partial<Record<ListingStatus, { severity: 'info' | 'warning' | 'success' | 'error'; text: string }>> = {
  draft: { severity: 'info', text: 'Это черновик — его видите только вы.' },
  pending: { severity: 'info', text: 'Объявление на проверке у модератора. После одобрения оно появится в каталоге.' },
  rejected: { severity: 'warning', text: 'Объявление отклонено модератором. Исправьте его и сохраните — оно снова уйдёт на проверку.' },
  blocked: { severity: 'error', text: 'Объявление заблокировано модератором.' },
  completed: { severity: 'success', text: 'Вещь отдана — обмен завершён.' },
};

export function ListingDetailsPage() {
  const { id } = useParams<{ id: string }>();

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const exchangeMutation = useMutation({
    mutationFn: () => startExchange(id!),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['my-exchanges'] }),
  });

  const chatMutation = useMutation({
    mutationFn: () => startChat(id!),
    onSuccess: async (chat) => {
      await queryClient.invalidateQueries({ queryKey: ['chats'] });
      navigate(`/chats/${chat.id}`);
    },
  });

  const {
    data: listing,
    isPending,
    isError,
  } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => getListingById(id!),
    enabled: Boolean(id),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteListing,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['listings'],
      });

      await queryClient.invalidateQueries({
        queryKey: ['my-listings'],
      });

      queryClient.removeQueries({
        queryKey: ['listing', id],
      });

      navigate('/listings');
    },
  });

  if (isPending) {
    return (
      <section>
        <p>Загружаем объявление...</p>
      </section>
    );
  }

  if (isError || !listing) {
    return (
      <section>
        <h1>Объявление не найдено</h1>
        <p>Не удалось загрузить информацию об этом объявлении.</p>
        <Link to="/listings">Вернуться к объявлениям</Link>
      </section>
    );
  }

  const isOwner = Boolean(user) && listing.userId === String(user?.id);
  const statusNote = isOwner && listing.status ? ownerStatusNotes[listing.status] : undefined;
  const canTake = !isOwner && listing.status === 'active';

  const images = listing.images ?? [];

  const activeImage = images[selectedImageIndex] ?? images[0];

  const createdDate = new Date(listing.createdAt).toLocaleDateString(
    'ru-RU',
  );

  return (
    <section className="listing-details">
      <Link to="/listings" className="listing-details__back">
        ← Назад к объявлениям
      </Link>

      <h1>{listing.title}</h1>

      {statusNote && (
        <Alert severity={statusNote.severity} sx={{ mb: 2 }}>
          {statusNote.text}
          {listing.rejectionReason && (
            <>
              <br />
              Причина: {listing.rejectionReason}
            </>
          )}
        </Alert>
      )}

      {isOwner && listing.status !== 'completed' && (
        <div className="listing-details__actions">
          <Button
            component={Link}
            to={`/listings/${listing.id}/edit`}
            variant="contained"
            disabled={listing.status === 'blocked'}
          >
            Редактировать
          </Button>

          <Button
            variant="outlined"
            color="error"
            onClick={() => setIsDeleteDialogOpen(true)}
          >
            Удалить объявление
          </Button>
        </div>
      )}

      {canTake && (
        <div className="listing-details__take">
          {listing.ownerName && (
            <p className="listing-details__owner">
              Отдаёт: <strong>{listing.ownerName}</strong>
            </p>
          )}

          {exchangeMutation.isSuccess ? (
            <Alert severity="success">
              Заявка отправлена владельцу. Договоритесь о передаче, а после
              встречи подтвердите её в <Link to="/profile">профиле</Link> —
              обмен завершится, когда подтвердите вы оба.
            </Alert>
          ) : user ? (
            <div className="listing-details__buttons">
              <Button
                variant="contained"
                size="large"
                disabled={exchangeMutation.isPending}
                onClick={() => exchangeMutation.mutate()}
              >
                {exchangeMutation.isPending
                  ? 'Отправляем...'
                  : listing.exchangeType === 'points'
                    ? `Хочу забрать за ${listing.pointsCost} баллов`
                    : 'Хочу забрать'}
              </Button>
              <Button
                variant="outlined"
                size="large"
                disabled={chatMutation.isPending}
                onClick={() => chatMutation.mutate()}
              >
                Написать владельцу
              </Button>
            </div>
          ) : (
            <Button
              component={Link}
              to={`/login?next=${encodeURIComponent(`/listings/${listing.id}`)}`}
              variant="contained"
              size="large"
            >
              Войдите, чтобы забрать вещь
            </Button>
          )}

          {exchangeMutation.isSuccess && (
            <Button
              variant="outlined"
              sx={{ mt: 2 }}
              disabled={chatMutation.isPending}
              onClick={() => chatMutation.mutate()}
            >
              Написать владельцу
            </Button>
          )}

          {(exchangeMutation.error ?? chatMutation.error) && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {getErrorMessage(exchangeMutation.error ?? chatMutation.error)}
            </Alert>
          )}

          {listing.exchangeType === 'points' && !exchangeMutation.isSuccess && (
            <p className="listing-details__hint">
              Баллы спишутся, когда вы оба подтвердите передачу вещи в профиле.
            </p>
          )}

          {user && !isOwner && <ComplaintButton listingId={listing.id} />}
        </div>
      )}

      {/* Галерея фотографий */}
      <div className="listing-gallery">
        {activeImage ? (
          <>
            <div className="listing-gallery__main">
              <img
                src={activeImage}
                alt={`Фотография вещи: ${listing.title}`}
              />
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
                    <img
                      src={image}
                      alt=""
                    />
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="listing-gallery__empty">
            <p>Фотографии пока не добавлены.</p>
          </div>
        )}
      </div>

      <p>{listing.description}</p>

      {listing.category && (
        <div className="listing-details__section">
          <h2>Категория</h2>
          <p>{getListingCategoryLabel(listing.category)}</p>
        </div>
      )}

      {listing.subcategory && (
        <div className="listing-details__section">
          <h2>Подкатегория</h2>
          <p>{listing.subcategory}</p>
        </div>
      )}

      {listing.size && (
        <div className="listing-details__section">
          <h2>Размер</h2>
          <p>{listing.size}</p>
        </div>
      )}

      <div className="listing-details__section">
        <h2>Формат передачи</h2>
        <p>
          {exchangeTypeLabels[listing.exchangeType ?? 'free']}
        </p>
      </div>

      {listing.exchangeType === 'points' && (
        <div className="listing-details__section">
          <h2>Стоимость в эко-баллах</h2>
          <p>{listing.pointsCost} эко-баллов</p>
        </div>
      )}

      <div className="listing-details__section">
        <h2>Состояние вещи</h2>
        <p>{getListingConditionLabel(listing.condition)}</p>
      </div>

      {listing.city && (
        <div className="listing-details__section">
          <h2>Город</h2>
          <p>{listing.city}</p>
        </div>
      )}

      <div className="listing-details__section">
        <h2>Дата публикации</h2>
        <p>{createdDate}</p>
      </div>

      <Dialog
        open={isDeleteDialogOpen}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setIsDeleteDialogOpen(false);
          }
        }}
      >
        <DialogTitle>
          Удалить объявление?
        </DialogTitle>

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
            {deleteMutation.isPending
              ? 'Удаляем...'
              : 'Удалить'}
          </Button>
        </DialogActions>
      </Dialog>
    </section>
  );
}
