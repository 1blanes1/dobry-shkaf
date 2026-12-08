import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Chip, MenuItem, TextField } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getPointById, getPoints } from '../../entities/collection-point/api.ts';
import {
  addTeamMember,
  decideRoleRequest,
  getAdminRoleRequests,
  getAdminUsers,
  grantPoints,
  type RoleRequest,
  removePoint,
  setUserAdmin,
  type AdminUser,
} from '../../entities/point-work/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { ROLE_LABELS } from '../../entities/session/roles.ts';
import type { TeamRole } from '../../entities/session/types.ts';
import { PointForm } from '../../features/point-work/PointForm.tsx';
import { TeamManager } from '../../features/point-work/TeamManager.tsx';
import { ModerationPage } from '../ModerationPage/ModerationPage.tsx';
import { getErrorMessage } from '../../shared/api/http.ts';
import { Link } from 'react-router-dom';

import {
  decideComplaint,
  getAnalytics,
  getComplaints,
  getIntegrations,
  type Complaint,
  type ComplaintDecisionDto,
  type ComplaintStatus,
  type Integration,
} from '../../entities/admin/api.ts';
import { chatSocketUrl } from '../../entities/chat/api.ts';
import { RoleHero } from '../../shared/ui/RoleHero.tsx';

import '../../features/point-work/point-work.css';
import './AdminPages.css';

// --- Пункты -------------------------------------------------------------------

export function AdminPointsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const points = useQuery({ queryKey: ['collection-points'], queryFn: getPoints });
  const detail = useQuery({
    queryKey: ['collection-point', selectedId],
    queryFn: () => getPointById(selectedId!),
    enabled: Boolean(selectedId),
  });

  const remove = useMutation({
    mutationFn: (id: number) => removePoint(id),
    onSuccess: async () => {
      setSelectedId(null);
      await queryClient.invalidateQueries({ queryKey: ['collection-points'] });
    },
  });

  return (
    <section>
      <RoleHero
        badge="Администратор"
        title="Пункты на карте"
        text="Добавляйте пункты, редактируйте их и назначайте организаторов."
        stats={[{ label: 'Пунктов на карте', value: points.data?.length ?? '—' }]}
        action={
          <Button
            variant="contained"
            sx={{ background: '#ffffff', color: '#00695c', '&:hover': { background: '#f2ffc5' } }}
            onClick={() => {
              setCreating(true);
              setSelectedId(null);
            }}
          >
            + Добавить пункт
          </Button>
        }
      />

      {creating && (
        <div style={{ marginBottom: 20 }}>
          <PointForm
            onSaved={(id) => {
              setCreating(false);
              setSelectedId(String(id));
            }}
            onCancel={() => setCreating(false)}
          />
        </div>
      )}

      {points.isError && <Alert severity="error">{getErrorMessage(points.error)}</Alert>}
      <div className="point-list">
        {points.data?.map((point) => (
          <article key={point.id} className={point.id === selectedId ? 'point-tile point-tile--selected' : 'point-tile'}>
            <h3>{point.name}</h3>
            <span className="panel-muted" style={{ margin: 0 }}>
              {point.city ? `${point.city}, ` : ''}
              {point.address}
            </span>
            <div className="point-tile__actions">
              <Button size="small" variant="outlined" onClick={() => { setSelectedId(point.id); setCreating(false); }}>
                Изменить и команда
              </Button>
              <Button
                size="small"
                color="error"
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(`Убрать пункт «${point.name}» с карты?`)) remove.mutate(Number(point.id));
                }}
              >
                Убрать с карты
              </Button>
            </div>
          </article>
        ))}
      </div>
      {remove.isError && <Alert severity="error" sx={{ mt: 2 }}>{getErrorMessage(remove.error)}</Alert>}

      {selectedId && detail.data && user && (
        <div className="panels" style={{ marginTop: 20 }}>
          <PointForm key={detail.data.id} point={detail.data} onSaved={() => detail.refetch()} onCancel={() => setSelectedId(null)} />
          <TeamManager key={`team-${selectedId}`} pointId={Number(selectedId)} isAdmin currentUserId={user.id} />
        </div>
      )}
    </section>
  );
}

// --- Пользователи и роли ------------------------------------------------------

function UserRow({ person, currentUserId }: { person: AdminUser; currentUserId: number }) {
  const queryClient = useQueryClient();
  const points = useQuery({ queryKey: ['collection-points'], queryFn: getPoints });
  const [pointId, setPointId] = useState('');
  const [teamRole, setTeamRole] = useState<TeamRole>('volunteer');

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin-users'] });
  const toggleAdmin = useMutation({ mutationFn: () => setUserAdmin(person.id, !person.is_admin), onSuccess: refresh });
  const addToTeam = useMutation({
    mutationFn: () => addTeamMember(Number(pointId), person.id, teamRole),
    onSuccess: () => {
      setPointId('');
      refresh();
      queryClient.invalidateQueries({ queryKey: ['team'] });
    },
  });

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    if (pointId) addToTeam.mutate();
  };

  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const grant = useMutation({
    mutationFn: () => grantPoints(person.id, Number(amount), reason.trim()),
    onSuccess: () => {
      setAmount('');
      setReason('');
      refresh();
    },
  });
  const amountValid = Number.isInteger(Number(amount)) && Number(amount) !== 0;

  return (
    <article className="admin-user">
      <div className="admin-user__main">
        <strong>{person.first_name}</strong>
        <span className="panel-muted" style={{ margin: 0 }}>
          ID {person.id} · {person.phone ?? (person.vk_id ? `VK ${person.vk_id}` : 'без телефона')} ·{' '}
          <strong>{person.points_balance} баллов</strong>
        </span>
        <div className="admin-user__chips">
          <Chip size="small" label={ROLE_LABELS[person.role]} color={person.role === 'user' ? 'default' : 'success'} />
          {person.memberships.map((membership) => (
            <Chip
              key={membership.point_id}
              size="small"
              variant="outlined"
              label={`${membership.role === 'organizer' ? 'Организатор' : 'Волонтёр'} · ${membership.point_name}`}
            />
          ))}
        </div>
      </div>

      <form className="admin-user__team" onSubmit={handleAdd}>
        <TextField select size="small" label="Пункт" value={pointId} onChange={(e) => setPointId(e.target.value)} sx={{ minWidth: 170 }}>
          {(points.data ?? []).map((point) => (
            <MenuItem key={point.id} value={point.id}>{point.name}</MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Роль" value={teamRole} onChange={(e) => setTeamRole(e.target.value as TeamRole)} sx={{ minWidth: 150 }}>
          <MenuItem value="volunteer">Волонтёр</MenuItem>
          <MenuItem value="organizer">Организатор</MenuItem>
        </TextField>
        <Button type="submit" size="small" variant="outlined" disabled={!pointId || addToTeam.isPending}>
          Назначить
        </Button>
      </form>

      <Button
        size="small"
        variant={person.is_admin ? 'outlined' : 'contained'}
        color={person.is_admin ? 'error' : 'primary'}
        disabled={toggleAdmin.isPending || person.id === currentUserId}
        onClick={() => toggleAdmin.mutate()}
        title={person.id === currentUserId ? 'Нельзя снять права с самого себя' : undefined}
      >
        {person.is_admin ? 'Снять админа' : 'Сделать админом'}
      </Button>

      <form
        className="admin-user__points"
        onSubmit={(event) => {
          event.preventDefault();
          if (amountValid) grant.mutate();
        }}
      >
        <TextField
          size="small"
          type="number"
          label="Баллы (+/−)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          sx={{ width: 130 }}
        />
        <TextField
          size="small"
          label="За что (увидит участник)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          sx={{ flex: 1, minWidth: 200 }}
        />
        <Button type="submit" size="small" variant="contained" color="success" disabled={!amountValid || grant.isPending}>
          {Number(amount) < 0 ? 'Списать' : 'Начислить'}
        </Button>
        {grant.isSuccess && <span className="work-found">✓ Баланс: {grant.data.balance}</span>}
      </form>

      {(addToTeam.error ?? toggleAdmin.error ?? grant.error) && (
        <Alert severity="error" sx={{ gridColumn: '1 / -1' }}>
          {getErrorMessage(addToTeam.error ?? toggleAdmin.error ?? grant.error)}
        </Alert>
      )}
    </article>
  );
}

export function AdminUsersPage() {
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const users = useQuery({ queryKey: ['admin-users', query], queryFn: () => getAdminUsers(query) });

  return (
    <section>
      <RoleHero
        badge="Администратор"
        title="Пользователи и роли"
        text="Назначайте волонтёров и организаторов, выдавайте права администратора и начисляйте эко-баллы. Снять роль в пункте можно в разделе «Пункты» → команда."
        stats={[{ label: 'Найдено', value: users.data?.length ?? '—' }]}
      />
      <form
        className="admin-search"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(input.trim());
        }}
      >
        <TextField size="small" label="Имя, телефон или ID" value={input} onChange={(e) => setInput(e.target.value)} sx={{ minWidth: 280 }} />
        <Button type="submit" variant="contained">Найти</Button>
      </form>
      {users.isError && <Alert severity="error">{getErrorMessage(users.error)}</Alert>}
      <div className="admin-users">
        {user && users.data?.map((person) => <UserRow key={person.id} person={person} currentUserId={user.id} />)}
      </div>
    </section>
  );
}

// --- Объявления и разделы следующего этапа ------------------------------------

export function AdminListingsPage() {
  return <ModerationPage />;
}

// --- Жалобы ------------------------------------------------------------------

const COMPLAINT_TABS: { value: ComplaintStatus; label: string }[] = [
  { value: 'open', label: 'Новые' },
  { value: 'resolved', label: 'Приняты меры' },
  { value: 'rejected', label: 'Отклонены' },
];

function ComplaintCard({ complaint }: { complaint: Complaint }) {
  const queryClient = useQueryClient();
  const [comment, setComment] = useState('');
  const decision = useMutation({
    mutationFn: (data: ComplaintDecisionDto) => decideComplaint(complaint.id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-complaints'] }),
  });
  const decide = (data: ComplaintDecisionDto) => decision.mutate({ ...data, comment: comment.trim() });

  return (
    <div className="panel complaint">
      <div className="complaint__head">
        <Link to={`/listings/${complaint.listing_id}`} target="_blank">
          {complaint.listing_title}
        </Link>
        <Chip size="small" label={LISTING_STATUS_LABELS[complaint.listing_status] ?? complaint.listing_status} />
      </div>
      <p className="complaint__text">«{complaint.text}»</p>
      <p className="panel-muted">
        {complaint.author_name} (ID {complaint.author_id}) ·{' '}
        {new Date(complaint.created_at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}
      </p>
      {complaint.status === 'open' ? (
        <>
          <TextField
            fullWidth
            size="small"
            label="Ответ автору жалобы (обязателен при блокировке)"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <div className="complaint__actions">
            <Button
              variant="contained"
              color="error"
              disabled={!comment.trim() || decision.isPending}
              onClick={() => decide({ decision: 'resolve', block_listing: true })}
            >
              Заблокировать объявление
            </Button>
            <Button variant="outlined" disabled={decision.isPending} onClick={() => decide({ decision: 'resolve' })}>
              Меры приняты
            </Button>
            <Button color="inherit" disabled={decision.isPending} onClick={() => decide({ decision: 'reject' })}>
              Отклонить
            </Button>
          </div>
          {decision.isError && <Alert severity="error" sx={{ mt: 1 }}>{getErrorMessage(decision.error)}</Alert>}
        </>
      ) : (
        complaint.resolution && <p className="panel-muted">Ответ: {complaint.resolution}</p>
      )}
    </div>
  );
}

const LISTING_STATUS_LABELS: Record<string, string> = {
  draft: 'черновик',
  pending: 'на проверке',
  active: 'опубликовано',
  rejected: 'отклонено',
  blocked: 'заблокировано',
  completed: 'отдано',
  archived: 'удалено владельцем',
};

export function AdminComplaintsPage() {
  const [status, setStatus] = useState<ComplaintStatus>('open');
  const complaints = useQuery({ queryKey: ['admin-complaints', status], queryFn: () => getComplaints(status) });
  const openCount = useQuery({ queryKey: ['admin-complaints', 'open'], queryFn: () => getComplaints('open') });

  return (
    <section>
      <RoleHero
        badge="Администратор"
        title="Жалобы и отзывы"
        text="Жалобы участников на объявления. Автор жалобы получит уведомление о решении."
        stats={[{ label: 'Новых жалоб', value: openCount.data?.length ?? '—' }]}
      />
      <div className="admin-search">
        {COMPLAINT_TABS.map((tab) => (
          <Chip
            key={tab.value}
            label={tab.label}
            onClick={() => setStatus(tab.value)}
            color={status === tab.value ? 'primary' : 'default'}
            variant={status === tab.value ? 'filled' : 'outlined'}
          />
        ))}
      </div>
      {complaints.isError && <Alert severity="error">{getErrorMessage(complaints.error)}</Alert>}
      {complaints.isSuccess && complaints.data.length === 0 && <p className="panel-muted">Жалоб нет.</p>}
      <div className="admin-users">
        {(complaints.data ?? []).map((complaint) => (
          <ComplaintCard key={complaint.id} complaint={complaint} />
        ))}
      </div>
    </section>
  );
}

// --- Аналитика ---------------------------------------------------------------

const num = (value: number) => value.toLocaleString('ru-RU', { maximumFractionDigits: 1 });

export function AdminAnalyticsPage() {
  const analytics = useQuery({ queryKey: ['admin-analytics'], queryFn: getAnalytics });
  const data = analytics.data;
  const listingsTotal = data ? Object.values(data.listings_by_status).reduce((sum, value) => sum + value, 0) : 0;

  return (
    <section>
      <RoleHero
        badge="Администратор"
        title="Аналитика платформы"
        text="Сводка по участникам, пунктам, объявлениям, обменам и экоэффекту."
        stats={
          data
            ? [
                { label: 'Участников', value: num(data.users) },
                { label: 'Пунктов', value: num(data.points) },
                { label: 'Объявлений', value: num(listingsTotal) },
                { label: 'Обменов завершено', value: num(data.exchanges_completed) },
              ]
            : undefined
        }
      />
      {analytics.isError && <Alert severity="error">{getErrorMessage(analytics.error)}</Alert>}
      {data && (
        <div className="report">
          <div className="panel">
            <h2>Экоэффект</h2>
            <div className="stat-cards">
              <div className="stat-card">
                <span className="stat-card__value">{num(data.eco_mass_kg)}</span>
                <span className="stat-card__label">кг текстиля сохранено</span>
              </div>
              <div className="stat-card">
                <span className="stat-card__value">{num(data.eco_co2_kg)}</span>
                <span className="stat-card__label">кг CO₂ не выброшено</span>
              </div>
              <div className="stat-card">
                <span className="stat-card__value">{num(data.eco_water_l)}</span>
                <span className="stat-card__label">литров воды сбережено</span>
              </div>
            </div>
          </div>
          <div className="panels">
            <div className="panel">
              <h2>Объявления</h2>
              <ul className="admin-bars">
                {Object.entries(data.listings_by_status).map(([key, value]) => (
                  <li key={key}>
                    <span>{LISTING_STATUS_LABELS[key] ?? key}</span>
                    <span className="admin-bars__track">
                      <span style={{ width: `${listingsTotal ? (value / listingsTotal) * 100 : 0}%` }} />
                    </span>
                    <strong>{value}</strong>
                  </li>
                ))}
              </ul>
              <p className="panel-muted" style={{ marginTop: 12 }}>
                Обменов в процессе: {data.exchanges_in_progress} · открытых жалоб: {data.complaints_open}
              </p>
            </div>
            <div className="panel">
              <h2>Пункты-лидеры по приёму</h2>
              <p className="panel-muted">
                Всего приёмов: {num(data.intakes)}, принято {num(data.intake_kg)} кг
              </p>
              <ol className="admin-top">
                {data.top_points.map((point) => (
                  <li key={point.point_id}>
                    <Link to={`/points/${point.point_id}`}>{point.name}</Link>
                    <span className="panel-muted">
                      {point.intakes} приёмов · {num(point.intake_kg)} кг
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// --- Интеграции --------------------------------------------------------------

const STATUS_LABELS: Record<Integration['status'], string> = { ok: 'работает', warning: 'внимание', error: 'ошибка' };

/** Проверки, которые видны только из браузера: ключ карт и WebSocket */
function useBrowserChecks(): Integration[] {
  const [socket, setSocket] = useState<Integration>({
    key: 'websocket',
    name: 'WebSocket (чаты)',
    status: 'warning',
    detail: 'Проверяем подключение...',
  });

  useEffect(() => {
    const url = chatSocketUrl();
    if (!url) return;
    const ws = new WebSocket(url);
    const timer = window.setTimeout(() => {
      setSocket((current) => ({ ...current, status: 'error', detail: 'Нет ответа за 5 секунд' }));
      ws.close();
    }, 5000);
    ws.onopen = () => ws.send(JSON.stringify({ type: 'ping' }));
    ws.onmessage = () => {
      window.clearTimeout(timer);
      setSocket((current) => ({ ...current, status: 'ok', detail: 'Подключение установлено, сервер отвечает' }));
      ws.close();
    };
    ws.onerror = () => {
      window.clearTimeout(timer);
      setSocket((current) => ({ ...current, status: 'error', detail: 'Не удалось подключиться' }));
    };
    return () => {
      window.clearTimeout(timer);
      ws.close();
    };
  }, []);

  const mapsKey = import.meta.env.VITE_YANDEX_MAPS_API_KEY?.trim();
  return [
    {
      key: 'yandex-maps',
      name: 'Яндекс Карты',
      status: mapsKey ? 'ok' : 'warning',
      detail: mapsKey
        ? 'Ключ задан — карта пунктов работает. Адреса ищутся через OpenStreetMap, если геокодер ключа недоступен.'
        : 'Ключ VITE_YANDEX_MAPS_API_KEY не задан — карта не отображается',
    },
    socket,
  ];
}

export function AdminIntegrationsPage() {
  const integrations = useQuery({ queryKey: ['admin-integrations'], queryFn: getIntegrations });
  const browser = useBrowserChecks();
  const all = [...(integrations.data ?? []), ...browser];
  const okCount = all.filter((item) => item.status === 'ok').length;

  return (
    <section>
      <RoleHero
        badge="Администратор"
        title="Внешние интеграции"
        text="Состояние сервисов, на которых работает платформа."
        stats={[{ label: 'Работают', value: `${okCount} из ${all.length}` }]}
        action={
          <Button variant="contained" color="inherit" onClick={() => integrations.refetch()} sx={{ color: '#00695c' }}>
            Проверить снова
          </Button>
        }
      />
      {integrations.isError && <Alert severity="error">{getErrorMessage(integrations.error)}</Alert>}
      <div className="admin-users">
        {all.map((item) => (
          <div key={item.key} className="panel integration">
            <span className={`integration__dot integration__dot--${item.status}`} />
            <div className="admin-user__main">
              <strong>{item.name}</strong>
              <span className="panel-muted" style={{ margin: 0 }}>
                {item.detail}
              </span>
            </div>
            <Chip
              size="small"
              label={STATUS_LABELS[item.status]}
              color={item.status === 'ok' ? 'success' : item.status === 'warning' ? 'warning' : 'error'}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

// --- Заявки на роль -------------------------------------------------------------

const REQUEST_TABS: { value: RoleRequest['status']; label: string }[] = [
  { value: 'pending', label: 'Новые' },
  { value: 'approved', label: 'Одобренные' },
  { value: 'rejected', label: 'Отклонённые' },
];

function RoleRequestCard({ request }: { request: RoleRequest }) {
  const queryClient = useQueryClient();
  const [comment, setComment] = useState('');
  const decision = useMutation({
    mutationFn: (value: 'approve' | 'reject') => decideRoleRequest(request.id, value, comment.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-role-requests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  return (
    <div className="panel complaint">
      <div className="complaint__head">
        <span>
          {request.user_name} (ID {request.user_id}) → {request.role === 'organizer' ? 'Организатор' : 'Волонтёр'}
        </span>
        <Chip size="small" label={request.point_name} />
      </div>
      {request.message && <p className="complaint__text">«{request.message}»</p>}
      <p className="panel-muted">{new Date(request.created_at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</p>
      {request.status === 'pending' ? (
        <>
          <TextField
            fullWidth
            size="small"
            label="Комментарий участнику (необязательно)"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <div className="complaint__actions">
            <Button variant="contained" disabled={decision.isPending} onClick={() => decision.mutate('approve')}>
              Одобрить и выдать роль
            </Button>
            <Button color="inherit" disabled={decision.isPending} onClick={() => decision.mutate('reject')}>
              Отклонить
            </Button>
          </div>
          {decision.isError && <Alert severity="error" sx={{ mt: 1 }}>{getErrorMessage(decision.error)}</Alert>}
        </>
      ) : (
        request.comment && <p className="panel-muted">Ответ: {request.comment}</p>
      )}
    </div>
  );
}

export function AdminRoleRequestsPage() {
  const [status, setStatus] = useState<RoleRequest['status']>('pending');
  const requests = useQuery({ queryKey: ['admin-role-requests', status], queryFn: () => getAdminRoleRequests(status) });
  const pending = useQuery({ queryKey: ['admin-role-requests', 'pending'], queryFn: () => getAdminRoleRequests('pending') });

  return (
    <section>
      <RoleHero
        badge="Администратор"
        title="Заявки на роль"
        text="Участники просят стать волонтёрами или организаторами пунктов. После одобрения роль выдаётся сразу."
        stats={[{ label: 'Новых заявок', value: pending.data?.length ?? '—' }]}
      />
      <div className="admin-search">
        {REQUEST_TABS.map((tab) => (
          <Chip
            key={tab.value}
            label={tab.label}
            onClick={() => setStatus(tab.value)}
            color={status === tab.value ? 'primary' : 'default'}
            variant={status === tab.value ? 'filled' : 'outlined'}
          />
        ))}
      </div>
      {requests.isError && <Alert severity="error">{getErrorMessage(requests.error)}</Alert>}
      {requests.isSuccess && requests.data.length === 0 && <p className="panel-muted">Заявок нет.</p>}
      <div className="admin-users">
        {(requests.data ?? []).map((request) => (
          <RoleRequestCard key={request.id} request={request} />
        ))}
      </div>
    </section>
  );
}
