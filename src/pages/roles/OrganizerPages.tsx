import { useState } from 'react';
import { Alert } from '@mui/material';
import { useQuery } from '@tanstack/react-query';

import { getPointById } from '../../entities/collection-point/api.ts';
import { getStock } from '../../entities/point-work/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { PointForm } from '../../features/point-work/PointForm.tsx';
import { ShiftCalendar } from '../../features/point-work/shifts.tsx';
import { TeamManager } from '../../features/point-work/TeamManager.tsx';
import { TeamChat } from '../../features/point-work/TeamChat.tsx';
import { OperationsList, PointPicker, PointReportView, StockTable, WriteOffForm } from '../../features/point-work/warehouse.tsx';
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

function usePickedPoint() {
  const points = useOrganizerPoints();
  const [pointId, setPointId] = useState<number | null>(null);
  const current = points.find((point) => point.id === pointId) ?? points[0];
  return { points, current, picker: <PointPicker points={points} value={current?.id} onChange={setPointId} /> };
}

export function OrganizerWarehousePage() {
  const { current, picker } = usePickedPoint();
  const stock = useQuery({
    queryKey: ['stock', current?.id],
    queryFn: () => getStock(current!.id),
    enabled: Boolean(current),
  });
  const left = (stock.data ?? []).reduce((sum, row) => sum + row.items_left, 0);
  const weight = (stock.data ?? []).reduce((sum, row) => sum + row.weight_left_kg, 0);

  return (
    <section>
      <RoleHero
        badge={current ? `Пункт «${current.name}»` : 'Организатор'}
        title="Учёт вещей и склад"
        text="Остатки по категориям, история приёмов, выдач и списаний."
        stats={[
          { label: 'Вещей на складе', value: stock.data ? left : '—' },
          { label: 'Вес, кг', value: stock.data ? weight.toLocaleString('ru-RU', { maximumFractionDigits: 1 }) : '—' },
        ]}
        action={picker}
      />
      {current && (
        <div className="report" key={current.id}>
          <StockTable pointId={current.id} />
          <div className="panels">
            <OperationsList pointId={current.id} />
            <WriteOffForm pointId={current.id} />
          </div>
        </div>
      )}
    </section>
  );
}

export function OrganizerChatPage() {
  const { current, picker } = usePickedPoint();
  return (
    <section>
      <RoleHero
        badge="Организатор"
        title="Чат команды"
        text="Общение с волонтёрами пункта. Сообщения приходят сразу, без перезагрузки страницы."
        action={picker}
      />
      {current && <TeamChat key={current.id} pointId={current.id} pointName={current.name} />}
    </section>
  );
}

export function OrganizerReportsPage() {
  const { current, picker } = usePickedPoint();
  return (
    <section>
      <RoleHero
        badge={current ? `Пункт «${current.name}»` : 'Организатор'}
        title="Отчёты пункта"
        text="Сколько вещей принято и выдано, сколько смен проведено и какой экоэффект."
        action={picker}
      />
      {current && <PointReportView key={current.id} pointId={current.id} />}
    </section>
  );
}
