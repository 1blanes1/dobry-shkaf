import { useState } from 'react';
import { MenuItem, TextField } from '@mui/material';
import { useQuery } from '@tanstack/react-query';

import { getMyShifts } from '../../entities/point-work/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { IntakeForm } from '../../features/point-work/IntakeForm.tsx';
import { ShiftCalendar } from '../../features/point-work/shifts.tsx';
import { ComingSoon } from '../../shared/ui/ComingSoon.tsx';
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
  return (
    <ComingSoon
      badge="Волонтёр"
      title="Выдача товаров из пункта"
      text="Оформление выдачи вещей участникам за эко-баллы и бесплатно."
      items={[
        'регистрация заказов на выдачу и поиск участника по ID',
        'выбор вещей со склада пункта и списание баллов',
        'список выданного за смену',
      ]}
    />
  );
}

export function VolunteerChatPage() {
  return (
    <ComingSoon
      badge="Волонтёр"
      title="Чат волонтёров"
      text="Общий чат команды пункта и личные сообщения с организатором."
      items={['чат команды пункта', 'личные сообщения с организатором', 'уведомления о новых сообщениях']}
    />
  );
}
