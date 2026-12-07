import { useState } from 'react';
import { MenuItem, TextField } from '@mui/material';
import { useQuery } from '@tanstack/react-query';

import { getMyShifts, getStock } from '../../entities/point-work/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { IntakeForm } from '../../features/point-work/IntakeForm.tsx';
import { ShiftCalendar } from '../../features/point-work/shifts.tsx';
import { TeamChat } from '../../features/point-work/TeamChat.tsx';
import { IssueForm, OperationsList, PointPicker } from '../../features/point-work/warehouse.tsx';
import { RoleHero } from '../../shared/ui/RoleHero.tsx';

function useMyPoints() {
  const { user } = useAuth();
  return (user?.memberships ?? []).map((membership) => ({ id: membership.point_id, name: membership.point_name }));
}

export function VolunteerShiftsPage() {
  const points = useMyPoints();
  const myShifts = useQuery({ queryKey: ['my-shifts'], queryFn: getMyShifts });

  return (
    <section>
      <RoleHero
        badge="Волонтёр"
        title="Календарь смен"
        text="Записывайтесь на смены в своих пунктах и отмечайте присутствие, когда пришли."
        stats={[
          { label: 'Ближайших смен', value: myShifts.data?.length ?? '—' },
          { label: 'Пунктов', value: points.length },
        ]}
      />
      <ShiftCalendar points={points} canManage={false} />
    </section>
  );
}

export function VolunteerIntakePage() {
  const points = useMyPoints();
  const [pointId, setPointId] = useState<number | null>(null);
  const current = points.find((point) => point.id === pointId) ?? points[0];

  return (
    <section>
      <RoleHero
        badge={current ? `Пункт «${current.name}»` : 'Волонтёр'}
        title="Приёмка товаров в пункт"
        text="Осмотр и регистрация поступающих вещей, начисление эко-баллов сдатчикам."
        action={
          points.length > 1 ? (
            <TextField
              select
              size="small"
              value={current?.id ?? ''}
              onChange={(event) => setPointId(Number(event.target.value))}
              sx={{ minWidth: 220, background: '#ffffff', borderRadius: '12px' }}
            >
              {points.map((point) => (
                <MenuItem key={point.id} value={point.id}>
                  {point.name}
                </MenuItem>
              ))}
            </TextField>
          ) : undefined
        }
      />
      {current && <IntakeForm key={current.id} pointId={current.id} />}
    </section>
  );
}

export function VolunteerIssuePage() {
  const points = useMyPoints();
  const [pointId, setPointId] = useState<number | null>(null);
  const current = points.find((point) => point.id === pointId) ?? points[0];
  const stock = useQuery({
    queryKey: ['stock', current?.id],
    queryFn: () => getStock(current!.id),
    enabled: Boolean(current),
  });
  const left = (stock.data ?? []).reduce((sum, row) => sum + row.items_left, 0);

  return (
    <section>
      <RoleHero
        badge={current ? `Пункт «${current.name}»` : 'Волонтёр'}
        title="Выдача товаров из пункта"
        text="Выдавайте вещи со склада участникам — бесплатно или за эко-баллы."
        stats={[{ label: 'Вещей на складе', value: stock.data ? left : '—' }]}
        action={<PointPicker points={points} value={current?.id} onChange={setPointId} />}
      />
      {current && (
        <div className="panels">
          <IssueForm key={current.id} pointId={current.id} />
          <OperationsList pointId={current.id} limit={15} />
        </div>
      )}
    </section>
  );
}

export function VolunteerChatPage() {
  const points = useMyPoints();
  const [pointId, setPointId] = useState<number | null>(null);
  const current = points.find((point) => point.id === pointId) ?? points[0];

  return (
    <section>
      <RoleHero
        badge="Волонтёр"
        title="Чат волонтёров"
        text="Общий чат команды пункта: договаривайтесь о сменах и приёме вещей."
        action={<PointPicker points={points} value={current?.id} onChange={setPointId} />}
      />
      {current && <TeamChat key={current.id} pointId={current.id} pointName={current.name} />}
    </section>
  );
}
