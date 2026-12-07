import { useState } from 'react';
import { Alert } from '@mui/material';
import { useQuery } from '@tanstack/react-query';

import { getPointById } from '../../entities/collection-point/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { PointForm } from '../../features/point-work/PointForm.tsx';
import { ShiftCalendar } from '../../features/point-work/shifts.tsx';
import { TeamManager } from '../../features/point-work/TeamManager.tsx';
import { ComingSoon } from '../../shared/ui/ComingSoon.tsx';
import { RoleHero } from '../../shared/ui/RoleHero.tsx';

function useOrganizerPoints() {
  const { user } = useAuth();
  return (user?.memberships ?? [])
    .filter((membership) => membership.role === 'organizer')
    .map((membership) => ({ id: membership.point_id, name: membership.point_name }));
}

export function OrganizerPointsPage() {
  const { user } = useAuth();
  const points = useOrganizerPoints();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const current = points.find((point) => point.id === selectedId) ?? points[0];
  const detail = useQuery({
    queryKey: ['collection-point', String(current?.id)],
    queryFn: () => getPointById(String(current!.id)),
    enabled: Boolean(current),
  });

  return (
    <section>
      <RoleHero
        badge="Организатор"
        title="Мои пункты"
        text="Информация о пункте на карте и команда: волонтёры получают права на приём вещей сразу после добавления."
        stats={[{ label: 'Пунктов', value: points.length }]}
      />

      {points.length > 1 && (
        <div className="point-list" style={{ marginBottom: 20 }}>
          {points.map((point) => (
            <button
              key={point.id}
              type="button"
              className={point.id === current?.id ? 'point-tile point-tile--selected' : 'point-tile'}
              onClick={() => setSelectedId(point.id)}
              style={{ cursor: 'pointer', textAlign: 'left', font: 'inherit' }}
            >
              <h3>{point.name}</h3>
            </button>
          ))}
        </div>
      )}

      {detail.isError && <Alert severity="error">Не удалось загрузить пункт.</Alert>}
      {current && detail.data && user && (
        <div className="panels">
          <PointForm key={detail.data.id} point={detail.data} onSaved={() => detail.refetch()} />
          <TeamManager key={`team-${current.id}`} pointId={current.id} isAdmin={false} currentUserId={user.id} />
        </div>
      )}
    </section>
  );
}

export function OrganizerShiftsPage() {
  const points = useOrganizerPoints();
  return (
    <section>
      <RoleHero
        badge="Организатор"
        title="Волонтёрские смены"
        text="Создавайте смены, следите за записью и отметками присутствия команды."
        stats={[{ label: 'Пунктов', value: points.length }]}
      />
      <ShiftCalendar points={points} canManage />
    </section>
  );
}

export function OrganizerWarehousePage() {
  return (
    <ComingSoon
      badge="Организатор"
      title="Учёт вещей и склад"
      text="Остатки по категориям и история операций пункта."
      items={['остатки вещей по категориям и состоянию', 'история приёмов, выдач и списаний', 'карточка вещи']}
    />
  );
}

export function OrganizerChatPage() {
  return (
    <ComingSoon
      badge="Организатор"
      title="Чат команды"
      text="Общение с волонтёрами пункта."
      items={['общий чат команды пункта', 'личные сообщения с волонтёрами', 'список участников чата']}
    />
  );
}

export function OrganizerReportsPage() {
  return (
    <ComingSoon
      badge="Организатор"
      title="Отчёты пункта"
      text="Сколько вещей принято и выдано, сколько смен проведено."
      items={['приём и выдача по периодам', 'экоэффект пункта', 'посещаемость смен волонтёрами']}
    />
  );
}
