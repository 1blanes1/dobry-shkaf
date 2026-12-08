import { useState } from 'react';
import { Alert, Button, Chip } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';

import {
  cancelExchange,
  confirmExchange,
  getMyExchanges,
  type Exchange,
} from '../../entities/exchange/api.ts';
import { getMyListings } from '../../entities/listing/api.ts';
import type { ListingStatus } from '../../entities/listing/types.ts';
import { getMyEco, getMyPoints } from '../../entities/session/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { ME_QUERY_KEY } from '../../entities/session/queryKeys.ts';
import { getErrorMessage } from '../../shared/api/http.ts';

import './ProfilePage.css';

const levelNames = ['', 'Новичок', 'Эко-помощник', 'Эко-хранитель', 'Эко-герой'];

const roleNames: Record<string, string> = {
  user: 'Участник',
  volunteer: 'Волонтёр',
  organizer: 'Организатор',
  admin: 'Администратор',
};

const reasonNames: Record<string, string> = {
  intake: 'Сдал вещи в пункт',
  issue: 'Выдача в пункте',
  exchange: 'Обмен',
  admin: 'Начислено администратором',
};

const statusChips: Record<
  ListingStatus,
  { label: string; color: 'default' | 'success' | 'warning' | 'error' | 'info' }
> = {
  draft: { label: 'Черновик', color: 'default' },
  pending: { label: 'На проверке', color: 'info' },
  active: { label: 'Опубликовано', color: 'success' },
  completed: { label: 'Отдано', color: 'default' },
  rejected: { label: 'Отклонено', color: 'warning' },
  blocked: { label: 'Заблокировано', color: 'error' },
  archived: { label: 'Удалено', color: 'default' },
};

const LISTING_FILTERS: { key: string; label: string; statuses: ListingStatus[] | null }[] = [
  { key: 'all', label: 'Все', statuses: null },
  { key: 'draft', label: 'Черновики', statuses: ['draft'] },
  { key: 'pending', label: 'На проверке', statuses: ['pending'] },
  { key: 'rejected', label: 'Отклонённые', statuses: ['rejected', 'blocked'] },
  { key: 'active', label: 'Опубликованные', statuses: ['active'] },
  { key: 'completed', label: 'Отданные', statuses: ['completed'] },
];

function formatNumber(value: number, digits = 1) {
  return value.toLocaleString('ru-RU', { maximumFractionDigits: digits });
}

function ExchangeRow({ exchange, userId }: { exchange: Exchange; userId: number }) {
  const queryClient = useQueryClient();
  const iAmGiver = exchange.giver_id === userId;
  const partner = iAmGiver ? exchange.receiver_name : exchange.giver_name;
  const iConfirmed = iAmGiver ? exchange.confirmed_by_giver : exchange.confirmed_by_receiver;
  const partnerConfirmed = iAmGiver ? exchange.confirmed_by_receiver : exchange.confirmed_by_giver;

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['my-exchanges'] }),
      queryClient.invalidateQueries({ queryKey: ['my-listings'] }),
      queryClient.invalidateQueries({ queryKey: ['my-points'] }),
      queryClient.invalidateQueries({ queryKey: ['my-eco'] }),
      queryClient.invalidateQueries({ queryKey: ['listings'] }),
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
    ]);

  const confirmMutation = useMutation({
    mutationFn: () => confirmExchange(exchange.id),
    onSuccess: refresh,
  });
  const cancelMutation = useMutation({
    mutationFn: () => cancelExchange(exchange.id),
    onSuccess: refresh,
  });
  const error = confirmMutation.error ?? cancelMutation.error;
  const busy = confirmMutation.isPending || cancelMutation.isPending;

  let statusText = 'Ждём подтверждения от обоих';
  if (exchange.status === 'completed') statusText = 'Обмен завершён';
  else if (exchange.status === 'cancelled') statusText = 'Обмен отменён';
  else if (iConfirmed) statusText = `Вы подтвердили, ждём: ${partner}`;
  else if (partnerConfirmed) statusText = `${partner} уже подтвердил(а) — осталось вам`;

  return (
    <li className={`profile-exchange profile-exchange--${exchange.status}`}>
      <div className="profile-exchange__main">
        <Link to={`/listings/${exchange.listing_id}`} className="profile-exchange__title">
          {exchange.listing_title}
        </Link>
        <span className="profile-exchange__meta">
          {iAmGiver ? `Вы отдаёте → ${partner}` : `Вы получаете от ${partner}`}
          {exchange.price_points ? ` · ${exchange.price_points} баллов` : ''}
        </span>
        <span className="profile-exchange__status">{statusText}</span>
        {error && <Alert severity="error" sx={{ mt: 1 }}>{getErrorMessage(error)}</Alert>}
      </div>

      {exchange.status === 'in_progress' && (
        <div className="profile-exchange__actions">
          {!iConfirmed && (
            <Button
              variant="contained"
              size="small"
              disabled={busy}
              onClick={() => confirmMutation.mutate()}
            >
              {iAmGiver ? 'Я передал вещь' : 'Я получил вещь'}
            </Button>
          )}
          <Button size="small" color="inherit" disabled={busy} onClick={() => cancelMutation.mutate()}>
            Отменить
          </Button>
        </div>
      )}
    </li>
  );
}

export function ProfilePage() {
  const { user } = useAuth();

  const points = useQuery({ queryKey: ['my-points'], queryFn: getMyPoints });
  const eco = useQuery({ queryKey: ['my-eco'], queryFn: getMyEco });
  const exchanges = useQuery({ queryKey: ['my-exchanges'], queryFn: getMyExchanges });
  const listings = useQuery({ queryKey: ['my-listings'], queryFn: getMyListings });
  const [listingFilter, setListingFilter] = useState('all');

  if (!user) {
    return null;
  }

  const openExchanges = (exchanges.data ?? []).filter((item) => item.status === 'in_progress');
  const pastExchanges = (exchanges.data ?? []).filter((item) => item.status !== 'in_progress');

  return (
    <section className="profile-page">
      <header className="profile-hero">
        <div className="profile-hero__avatar">{user.first_name.slice(0, 1).toUpperCase()}</div>
        <div>
          <h1>{user.first_name}</h1>
          <p className="profile-hero__meta">
            {roleNames[user.role]} · {user.phone ?? 'вход через VK'} · ваш ID для пункта приёма: <strong>{user.id}</strong>
          </p>
        </div>
      </header>

      <div className="profile-stats">
        <div className="profile-stat profile-stat--accent">
          <span className="profile-stat__value">{points.data?.balance ?? user.points_balance}</span>
          <span className="profile-stat__label">эко-баллов</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat__value">{formatNumber(eco.data?.textile_kg ?? 0)} кг</span>
          <span className="profile-stat__label">вещей получили вторую жизнь</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat__value">{formatNumber(eco.data?.co2_kg ?? 0)} кг</span>
          <span className="profile-stat__label">меньше выбросов CO₂</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat__value">{formatNumber(eco.data?.water_l ?? 0, 0)} л</span>
          <span className="profile-stat__label">сэкономлено воды</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat__value">{levelNames[eco.data?.level ?? 1]}</span>
          <span className="profile-stat__label">уровень {eco.data?.level ?? 1} из 4</span>
        </div>
      </div>

      <div className="profile-columns">
        <div className="profile-block">
          <h2>Обмены</h2>
          {exchanges.isPending && <p>Загружаем...</p>}
          {exchanges.isError && <Alert severity="error">{getErrorMessage(exchanges.error)}</Alert>}
          {exchanges.data && exchanges.data.length === 0 && (
            <p className="profile-empty">
              Пока нет обменов. Найдите вещь в <Link to="/listings">каталоге</Link> и нажмите «Хочу забрать».
            </p>
          )}
          {openExchanges.length > 0 && (
            <ul className="profile-list">
              {openExchanges.map((exchange) => (
                <ExchangeRow key={exchange.id} exchange={exchange} userId={user.id} />
              ))}
            </ul>
          )}
          {pastExchanges.length > 0 && (
            <>
              <h3>История</h3>
              <ul className="profile-list">
                {pastExchanges.map((exchange) => (
                  <ExchangeRow key={exchange.id} exchange={exchange} userId={user.id} />
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="profile-block">
          <div className="profile-block__heading">
            <h2>Мои объявления</h2>
            <Button component={Link} to="/listings/create" variant="outlined" size="small">
              Создать
            </Button>
          </div>
          {listings.isPending && <p>Загружаем...</p>}
          {listings.isError && <Alert severity="error">{getErrorMessage(listings.error)}</Alert>}
          {listings.data && listings.data.length === 0 && (
            <p className="profile-empty">Вы ещё не создавали объявлений.</p>
          )}
          {listings.data && listings.data.length > 0 && (
            <>
              <div className="profile-filters">
                {LISTING_FILTERS.map((filter) => {
                  const count = listings.data.filter(
                    (listing) => !filter.statuses || filter.statuses.includes(listing.status ?? 'pending'),
                  ).length;
                  if (filter.statuses && count === 0) return null;
                  return (
                    <Chip
                      key={filter.key}
                      size="small"
                      label={`${filter.label} ${count}`}
                      onClick={() => setListingFilter(filter.key)}
                      color={listingFilter === filter.key ? 'primary' : 'default'}
                      variant={listingFilter === filter.key ? 'filled' : 'outlined'}
                    />
                  );
                })}
              </div>
              <ul className="profile-list">
                {listings.data
                  .filter((listing) => {
                    const filter = LISTING_FILTERS.find((item) => item.key === listingFilter);
                    return !filter?.statuses || filter.statuses.includes(listing.status ?? 'pending');
                  })
                  .map((listing) => {
                    const chip = statusChips[listing.status ?? 'pending'];
                    const editable = ['draft', 'pending', 'rejected', 'active'].includes(listing.status ?? '');
                    return (
                      <li key={listing.id} className="profile-listing">
                        <div className="profile-listing__main">
                          <Link to={`/listings/${listing.id}`}>{listing.title}</Link>
                          {listing.rejectionReason && (
                            <span className="profile-listing__reason">Причина: {listing.rejectionReason}</span>
                          )}
                        </div>
                        <div className="profile-listing__side">
                          <Chip size="small" label={chip.label} color={chip.color} />
                          {editable && (
                            <Link to={`/listings/${listing.id}/edit`} className="profile-listing__edit">
                              {listing.status === 'draft' ? 'Дописать' : listing.status === 'rejected' ? 'Исправить' : 'Изменить'}
                            </Link>
                          )}
                        </div>
                      </li>
                    );
                  })}
              </ul>
            </>
          )}

          <h2 className="profile-block__spaced">История баллов</h2>
          {points.data && points.data.history.length === 0 && (
            <p className="profile-empty">Баллы начисляются за сдачу вещей в пункт и за вещи, отданные за баллы.</p>
          )}
          {points.data && points.data.history.length > 0 && (
            <ul className="profile-list">
              {points.data.history.map((operation, index) => (
                <li key={`${operation.created_at}-${index}`} className="profile-points">
                  <span>{reasonNames[operation.reason] ?? operation.reason}</span>
                  <span className={operation.amount > 0 ? 'profile-points__plus' : 'profile-points__minus'}>
                    {operation.amount > 0 ? '+' : ''}
                    {operation.amount}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
