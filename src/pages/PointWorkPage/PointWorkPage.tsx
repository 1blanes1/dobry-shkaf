import { useState } from 'react';
import { Alert, MenuItem, Tab, Tabs, TextField } from '@mui/material';
import { useQuery } from '@tanstack/react-query';

import { getPoints } from '../../entities/collection-point/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import type { TeamRole } from '../../entities/session/types.ts';
import { IntakeTab } from './IntakeTab.tsx';
import { ShiftsTab } from './ShiftsTab.tsx';
import { TeamTab } from './TeamTab.tsx';

import './PointWorkPage.css';

interface WorkPoint {
  id: number;
  name: string;
  role: TeamRole | 'admin';
}

const roleNames: Record<WorkPoint['role'], string> = {
  volunteer: 'волонтёр',
  organizer: 'организатор',
  admin: 'администратор',
};

type TabKey = 'intake' | 'shifts' | 'team';

/** Кабинет пункта: приём вещей, график смен и команда. Для команды пункта и администратора. */
export function PointWorkPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [tab, setTab] = useState<TabKey>('intake');

  // Администратор работает с любым пунктом
  const allPoints = useQuery({ queryKey: ['collection-points'], queryFn: getPoints, enabled: isAdmin });

  if (!user) {
    return null;
  }

  const memberPoints: WorkPoint[] = user.memberships.map((membership) => ({
    id: membership.point_id,
    name: membership.point_name,
    role: membership.role,
  }));
  const points: WorkPoint[] = isAdmin
    ? (allPoints.data ?? []).map((point) => ({ id: Number(point.id), name: point.name, role: 'admin' as const }))
    : memberPoints;

  const current = points.find((point) => point.id === selectedId) ?? points[0];
  const canManage = current?.role === 'organizer' || current?.role === 'admin';

  if (!isAdmin && points.length === 0) {
    return (
      <section className="work-page">
        <h1>Кабинет пункта</h1>
        <Alert severity="info">
          Вы пока не состоите в команде ни одного пункта. Организатор пункта может добавить вас —
          назовите ему свой ID из профиля: <strong>{user.id}</strong>.
        </Alert>
      </section>
    );
  }

  return (
    <section className="work-page">
      <header className="work-page__header">
        <div>
          <h1>Кабинет пункта</h1>
          {current && <p className="work-page__role">Вы — {roleNames[current.role]}</p>}
        </div>

        {points.length > 1 && (
          <TextField
            select
            size="small"
            label="Пункт"
            value={current?.id ?? ''}
            onChange={(event) => setSelectedId(Number(event.target.value))}
            sx={{ minWidth: 240 }}
          >
            {points.map((point) => (
              <MenuItem key={point.id} value={point.id}>
                {point.name}
              </MenuItem>
            ))}
          </TextField>
        )}
        {points.length === 1 && current && <strong className="work-page__point">{current.name}</strong>}
      </header>

      {allPoints.isPending && isAdmin && <p>Загружаем пункты...</p>}

      {current && (
        <>
          <Tabs value={tab} onChange={(_, value: TabKey) => setTab(value)} className="work-page__tabs">
            <Tab value="intake" label="Приём вещей" />
            <Tab value="shifts" label="График смен" />
            {canManage && <Tab value="team" label="Команда" />}
          </Tabs>

          <div className="work-page__panel">
            {tab === 'intake' && <IntakeTab key={current.id} pointId={current.id} />}
            {tab === 'shifts' && <ShiftsTab key={current.id} pointId={current.id} canManage={canManage} />}
            {tab === 'team' && canManage && (
              <TeamTab key={current.id} pointId={current.id} isAdmin={isAdmin} currentUserId={user.id} />
            )}
          </div>
        </>
      )}
    </section>
  );
}
