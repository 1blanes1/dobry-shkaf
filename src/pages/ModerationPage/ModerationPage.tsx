import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';

import {
  decideListing,
  getModerationQueue,
  type ModerationDecision,
} from '../../entities/listing/api.ts';
import {
  getListingCategoryLabel,
  getListingConditionLabel,
} from '../../entities/listing/constants.ts';
import type { Listing } from '../../entities/listing/types.ts';
import { getErrorMessage } from '../../shared/api/http.ts';

import './ModerationPage.css';

interface PendingDecision {
  listing: Listing;
  decision: Exclude<ModerationDecision, 'approve'>;
}

export function ModerationPage() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<PendingDecision | null>(null);
  const [reason, setReason] = useState('');

  const queue = useQuery({
    queryKey: ['moderation-queue'],
    queryFn: getModerationQueue,
  });

  const mutation = useMutation({
    mutationFn: (args: { id: string; decision: ModerationDecision; reason?: string }) =>
      decideListing(args.id, args.decision, args.reason),
    onSuccess: async () => {
      setPending(null);
      setReason('');
      await queryClient.invalidateQueries({ queryKey: ['moderation-queue'] });
      await queryClient.invalidateQueries({ queryKey: ['listings'] });
    },
  });

  const openReasonDialog = (listing: Listing, decision: PendingDecision['decision']) => {
    mutation.reset();
    setReason('');
    setPending({ listing, decision });
  };

  return (
    <section className="moderation-page">
      <h1>Модерация</h1>
      <p className="moderation-page__subtitle">
        Новые и изменённые объявления. Одобренные сразу появляются в каталоге.
      </p>

      {queue.isPending && <p>Загружаем очередь...</p>}
      {queue.isError && <Alert severity="error">{getErrorMessage(queue.error)}</Alert>}
      {queue.data && queue.data.length === 0 && (
        <Alert severity="success">Очередь пуста — все объявления проверены.</Alert>
      )}

      {mutation.isError && !pending && (
        <Alert severity="error" sx={{ mb: 2 }}>{getErrorMessage(mutation.error)}</Alert>
      )}

      <div className="moderation-list">
        {queue.data?.map((listing) => (
          <article key={listing.id} className="moderation-card">
            {listing.images?.[0] ? (
              <img className="moderation-card__image" src={listing.images[0]} alt="" />
            ) : (
              <div className="moderation-card__image moderation-card__image--empty">Нет фото</div>
            )}

            <div className="moderation-card__body">
              <Link to={`/listings/${listing.id}`} className="moderation-card__title">
                {listing.title}
              </Link>
              <p className="moderation-card__meta">
                {[
                  listing.category && getListingCategoryLabel(listing.category),
                  listing.subcategory,
                  listing.size && `размер ${listing.size}`,
                  getListingConditionLabel(listing.condition),
                  listing.city,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <p className="moderation-card__description">{listing.description || 'Без описания'}</p>
              <p className="moderation-card__meta">
                Автор: {listing.ownerName} ·{' '}
                {new Date(listing.createdAt).toLocaleString('ru-RU')}
              </p>
            </div>

            <div className="moderation-card__actions">
              <Button
                variant="contained"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ id: listing.id, decision: 'approve' })}
              >
                Одобрить
              </Button>
              <Button
                variant="outlined"
                disabled={mutation.isPending}
                onClick={() => openReasonDialog(listing, 'reject')}
              >
                Отклонить
              </Button>
              <Button
                color="error"
                disabled={mutation.isPending}
                onClick={() => openReasonDialog(listing, 'block')}
              >
                Заблокировать
              </Button>
            </div>
          </article>
        ))}
      </div>

      <Dialog open={Boolean(pending)} onClose={() => !mutation.isPending && setPending(null)} fullWidth maxWidth="sm">
        <DialogTitle>
          {pending?.decision === 'block' ? 'Заблокировать' : 'Отклонить'} «{pending?.listing.title}»
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            label="Причина — её увидит автор"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            fullWidth
            multiline
            minRows={2}
            sx={{ mt: 1 }}
          />
          {mutation.isError && (
            <Alert severity="error" sx={{ mt: 2 }}>{getErrorMessage(mutation.error)}</Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPending(null)} disabled={mutation.isPending}>
            Отмена
          </Button>
          <Button
            variant="contained"
            color={pending?.decision === 'block' ? 'error' : 'primary'}
            disabled={mutation.isPending || !reason.trim()}
            onClick={() =>
              pending &&
              mutation.mutate({ id: pending.listing.id, decision: pending.decision, reason: reason.trim() })
            }
          >
            Подтвердить
          </Button>
        </DialogActions>
      </Dialog>
    </section>
  );
}
