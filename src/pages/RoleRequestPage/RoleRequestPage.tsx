import { useState, type FormEvent } from 'react';
import '../../features/point-work/point-work.css';
import { Alert, Button, Chip, MenuItem, TextField } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getPoints } from '../../entities/collection-point/api.ts';
import { createRoleRequest, getMyRoleRequests, type RoleRequest } from '../../entities/point-work/api.ts';
import type { TeamRole } from '../../entities/session/types.ts';
import { getErrorMessage } from '../../shared/api/http.ts';
import { RoleHero } from '../../shared/ui/RoleHero.tsx';

const ROLE_TEXT: Record<TeamRole, { title: string; text: string }> = {
  volunteer: {
    title: 'Волонтёр',
    text: 'Принимает и выдаёт вещи в пункте, записывается на смены.',
  },
  organizer: {
    title: 'Организатор',
    text: 'Ведёт пункт: склад, смены, команда волонтёров, отчёты.',
  },
};

const REQUEST_STATUS: Record<RoleRequest['status'], { label: string; color: 'info' | 'success' | 'default' }> = {
  pending: { label: 'На рассмотрении', color: 'info' },
  approved: { label: 'Одобрена', color: 'success' },
  rejected: { label: 'Отклонена', color: 'default' },
};

/** Участник просит роль волонтёра или организатора пункта — заявку рассматривает администратор */
export function RoleRequestPage() {
  const queryClient = useQueryClient();
  const points = useQuery({ queryKey: ['collection-points'], queryFn: getPoints });
  const requests = useQuery({ queryKey: ['my-role-requests'], queryFn: getMyRoleRequests });

  const [pointId, setPointId] = useState('');
  const [role, setRole] = useState<TeamRole>('volunteer');
  const [message, setMessage] = useState('');

  const create = useMutation({
    mutationFn: () => createRoleRequest(Number(pointId), role, message.trim()),
    onSuccess: () => {
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['my-role-requests'] });
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate();
  };

  return (
    <section>
      <RoleHero
        title="Стать волонтёром или организатором"
        text="Выберите пункт приёма и роль. Заявку рассмотрит администратор — ответ придёт в уведомления, а новый режим появится в меню аккаунта."
      />
      <div className="panels">
        <form className="panel" onSubmit={handleSubmit}>
          <h2>Новая заявка</h2>
          <div className="role-choice">
            {(Object.keys(ROLE_TEXT) as TeamRole[]).map((key) => (
              <button
                key={key}
                type="button"
                className={key === role ? 'role-choice__item role-choice__item--active' : 'role-choice__item'}
                onClick={() => setRole(key)}
                aria-pressed={key === role}
              >
                <strong>{ROLE_TEXT[key].title}</strong>
                <span>{ROLE_TEXT[key].text}</span>
              </button>
            ))}
          </div>
          <TextField
            select
            fullWidth
            label="Пункт приёма"
            value={pointId}
            onChange={(event) => setPointId(event.target.value)}
            sx={{ mt: 2 }}
          >
            {(points.data ?? []).map((point) => (
              <MenuItem key={point.id} value={point.id}>
                {point.name} — {point.address}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Пара слов о себе"
            placeholder="Например: свободна по выходным, есть опыт в благотворительном фонде"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
            sx={{ mt: 2 }}
          />
          <Button type="submit" variant="contained" sx={{ mt: 2 }} disabled={!pointId || create.isPending}>
            {create.isPending ? 'Отправляем...' : 'Отправить заявку'}
          </Button>
          {create.isSuccess && <Alert severity="success" sx={{ mt: 2 }}>Заявка отправлена администратору.</Alert>}
          {create.isError && <Alert severity="error" sx={{ mt: 2 }}>{getErrorMessage(create.error)}</Alert>}
        </form>

        <div className="panel">
          <h2>Мои заявки</h2>
          {requests.isSuccess && requests.data.length === 0 && <p className="panel-muted">Заявок пока не было.</p>}
          <ul className="ops-list">
            {(requests.data ?? []).map((item) => (
              <li key={item.id}>
                <div className="ops-main">
                  <span>
                    {ROLE_TEXT[item.role].title} · {item.point_name}
                  </span>
                  <span className="panel-muted ops-meta">
                    {new Date(item.created_at).toLocaleDateString('ru-RU')}
                    {item.comment && ` · ответ: ${item.comment}`}
                  </span>
                </div>
                <Chip size="small" label={REQUEST_STATUS[item.status].label} color={REQUEST_STATUS[item.status].color} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
