import { useState, type FormEvent } from 'react';
import { Alert, Button, Chip, MenuItem, TextField } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getPointById, getPoints } from '../../entities/collection-point/api.ts';
import {
  addTeamMember,
  getAdminUsers,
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
import { ComingSoon } from '../../shared/ui/ComingSoon.tsx';
import { RoleHero } from '../../shared/ui/RoleHero.tsx';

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

  return (
    <article className="admin-user">
      <div className="admin-user__main">
        <strong>{person.first_name}</strong>
        <span className="panel-muted" style={{ margin: 0 }}>ID {person.id} · {person.phone}</span>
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

      {(addToTeam.error ?? toggleAdmin.error) && (
        <Alert severity="error" sx={{ gridColumn: '1 / -1' }}>{getErrorMessage(addToTeam.error ?? toggleAdmin.error)}</Alert>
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
        text="Назначайте волонтёров и организаторов пунктов и выдавайте права администратора. Снять роль в пункте можно в разделе «Пункты» → команда."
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

export function AdminComplaintsPage() {
  return (
    <ComingSoon
      badge="Администратор"
      title="Жалобы и отзывы"
      text="Разбор жалоб на объявления и пользователей, проверка спорных отзывов."
      items={['очередь обращений с фильтрами', 'карточка жалобы и решение', 'проверка отзывов']}
    />
  );
}

export function AdminAnalyticsPage() {
  return (
    <ComingSoon
      badge="Администратор"
      title="Аналитика платформы"
      text="Сводка по пунктам, объявлениям, обменам и экоэффекту."
      items={['число пунктов, объявлений и обменов', 'экоэффект платформы: кг, CO₂, вода', 'лидеры среди пунктов']}
    />
  );
}

export function AdminIntegrationsPage() {
  return (
    <ComingSoon
      badge="Администратор"
      title="Внешние интеграции"
      text="Подключения к внешним сервисам: карты, уведомления, вход через VK."
      items={['список подключений и их статус', 'карточка интеграции с настройками']}
    />
  );
}
