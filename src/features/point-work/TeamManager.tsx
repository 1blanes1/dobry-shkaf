import { useState, type FormEvent } from 'react';
import { Alert, Button, Chip, MenuItem, TextField } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { addTeamMember, getTeam, removeTeamMember } from '../../entities/point-work/api.ts';
import { ME_QUERY_KEY } from '../../entities/session/queryKeys.ts';
import type { TeamRole } from '../../entities/session/types.ts';
import { getErrorMessage } from '../../shared/api/http.ts';

import './point-work.css';

const roleLabels: Record<TeamRole, string> = { volunteer: 'Волонтёр', organizer: 'Организатор' };

interface TeamManagerProps {
  pointId: number;
  isAdmin: boolean;
  currentUserId: number;
}

/** Выдача ролей: организатор добавляет волонтёров, администратор — ещё и организаторов */
export function TeamManager({ pointId, isAdmin, currentUserId }: TeamManagerProps) {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<TeamRole>('volunteer');

  const team = useQuery({ queryKey: ['team', pointId], queryFn: () => getTeam(pointId) });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['team', pointId] });
    queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
  };

  const add = useMutation({
    mutationFn: () => addTeamMember(pointId, Number(userId), role),
    onSuccess: () => {
      setUserId('');
      refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (memberId: number) => removeTeamMember(pointId, memberId),
    onSuccess: refresh,
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (Number(userId) > 0) add.mutate();
  };

  return (
    <div className="work-team">
      <form className="work-card work-card--soft" onSubmit={handleSubmit}>
        <h2>Добавить в команду</h2>
        <p className="work-muted">
          Попросите человека зарегистрироваться и назвать ID из профиля. Права на приём вещей
          в этом пункте он получит сразу.
        </p>
        <div className="work-row">
          <TextField
            label="ID участника"
            size="small"
            type="number"
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
          />
          <TextField
            select
            label="Роль"
            size="small"
            value={role}
            onChange={(event) => setRole(event.target.value as TeamRole)}
            sx={{ minWidth: 170 }}
          >
            <MenuItem value="volunteer">Волонтёр</MenuItem>
            {isAdmin && <MenuItem value="organizer">Организатор</MenuItem>}
          </TextField>
          <Button type="submit" variant="contained" disabled={!userId || add.isPending}>
            Добавить
          </Button>
        </div>
        {!isAdmin && (
          <p className="work-muted work-muted--small">Назначить организатора может только администратор.</p>
        )}
        {add.isError && <Alert severity="error" sx={{ mt: 1 }}>{getErrorMessage(add.error)}</Alert>}
        {add.isSuccess && (
          <Alert severity="success" sx={{ mt: 1 }}>
            {add.data.first_name} теперь {roleLabels[add.data.role].toLowerCase()} пункта.
          </Alert>
        )}
      </form>

      <div className="work-card">
        <h2>Команда пункта</h2>
        {team.isPending && <p>Загружаем...</p>}
        {team.isError && <Alert severity="error">{getErrorMessage(team.error)}</Alert>}
        {team.data?.length === 0 && <p className="work-muted">В команде пока никого нет.</p>}
        <ul className="work-team__list">
          {team.data?.map((member) => {
            const canRemove = member.user_id !== currentUserId && (isAdmin || member.role === 'volunteer');
            return (
              <li key={member.user_id}>
                <span>
                  {member.first_name} <span className="work-muted">· ID {member.user_id}</span>
                </span>
                <span className="work-team__actions">
                  <Chip
                    size="small"
                    label={roleLabels[member.role]}
                    color={member.role === 'organizer' ? 'success' : 'default'}
                  />
                  {canRemove && (
                    <Button
                      size="small"
                      color="error"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(member.user_id)}
                    >
                      Убрать
                    </Button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        {remove.isError && <Alert severity="error">{getErrorMessage(remove.error)}</Alert>}
      </div>
    </div>
  );
}
