import { useState, type FormEvent } from 'react';
import { Alert, Button, Chip, TextField } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  cancelShiftSignup,
  checkIn,
  checkOut,
  createShift,
  deleteShift,
  getShifts,
  signUpForShift,
  type Shift,
} from '../../entities/point-work/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { getErrorMessage } from '../../shared/api/http.ts';

// Отметиться о приходе можно за 30 минут до начала смены (так же проверяет сервер)
const CHECK_IN_EARLY_MS = 30 * 60 * 1000;

function dayTitle(value: string) {
  return new Date(value).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
}

function timeOf(value: string) {
  return new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toLocaleDateString('sv-SE'); // ГГГГ-ММ-ДД в местном времени
}

interface ShiftCardProps {
  shift: Shift;
  canManage: boolean;
  now: number;
  onChanged: () => void;
}

function ShiftCard({ shift, canManage, now, onChanged }: ShiftCardProps) {
  const { user } = useAuth();
  const me = shift.volunteers.find((volunteer) => volunteer.user_id === user?.id);
  const started = new Date(shift.starts_at).getTime() <= now;
  const ended = new Date(shift.ends_at).getTime() <= now;
  const freeSlots = shift.capacity - shift.volunteers.length;

  const action = useMutation({
    mutationFn: async (kind: 'signup' | 'cancel' | 'in' | 'out' | 'delete') => {
      const actions = {
        signup: signUpForShift,
        cancel: cancelShiftSignup,
        in: checkIn,
        out: checkOut,
        delete: deleteShift,
      };
      await actions[kind](shift.id);
    },
    onSuccess: onChanged,
  });

  return (
    <article className={shift.signed_up ? 'shift-card shift-card--mine' : 'shift-card'}>
      <div className="shift-card__time">
        {timeOf(shift.starts_at)}–{timeOf(shift.ends_at)}
      </div>
      <div className="shift-card__body">
        {shift.note && <strong>{shift.note}</strong>}
        <div className="shift-card__people">
          {shift.volunteers.map((volunteer) => (
            <Chip
              key={volunteer.user_id}
              size="small"
              label={`${volunteer.first_name}${volunteer.checked_in_at ? ' ✓' : ''}`}
              color={volunteer.checked_in_at ? 'success' : 'default'}
              title={volunteer.checked_in_at ? 'Отметился о приходе' : undefined}
            />
          ))}
          <span className="work-muted">
            {freeSlots > 0 ? `свободно мест: ${freeSlots}` : 'все места заняты'}
          </span>
        </div>
        {action.isError && <Alert severity="error" sx={{ mt: 1 }}>{getErrorMessage(action.error)}</Alert>}
      </div>
      <div className="shift-card__actions">
        {!shift.signed_up && !ended && freeSlots > 0 && (
          <Button size="small" variant="contained" disabled={action.isPending} onClick={() => action.mutate('signup')}>
            Записаться
          </Button>
        )}
        {me && !started && (
          <Button size="small" color="inherit" disabled={action.isPending} onClick={() => action.mutate('cancel')}>
            Отписаться
          </Button>
        )}
        {me && !me.checked_in_at && !ended && new Date(shift.starts_at).getTime() - CHECK_IN_EARLY_MS <= now && (
          <Button size="small" variant="outlined" disabled={action.isPending} onClick={() => action.mutate('in')}>
            Я пришёл
          </Button>
        )}
        {me?.checked_in_at && !me.checked_out_at && (
          <Button size="small" variant="outlined" disabled={action.isPending} onClick={() => action.mutate('out')}>
            Я ушёл
          </Button>
        )}
        {canManage && (
          <Button size="small" color="error" disabled={action.isPending} onClick={() => action.mutate('delete')}>
            Удалить
          </Button>
        )}
      </div>
    </article>
  );
}

function CreateShiftForm({ pointId, onCreated }: { pointId: number; onCreated: () => void }) {
  const [date, setDate] = useState(tomorrow);
  const [start, setStart] = useState('10:00');
  const [end, setEnd] = useState('14:00');
  const [capacity, setCapacity] = useState('2');
  const [note, setNote] = useState('');

  const create = useMutation({
    mutationFn: () =>
      createShift(pointId, {
        starts_at: new Date(`${date}T${start}`).toISOString(),
        ends_at: new Date(`${date}T${end}`).toISOString(),
        capacity: Number(capacity),
        note: note.trim(),
      }),
    onSuccess: () => {
      setNote('');
      onCreated();
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate();
  };

  return (
    <form className="work-card work-card--soft" onSubmit={handleSubmit}>
      <h2>Новая смена</h2>
      <div className="work-row">
        <TextField type="date" size="small" label="Дата" value={date} onChange={(e) => setDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField type="time" size="small" label="Начало" value={start} onChange={(e) => setStart(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField type="time" size="small" label="Конец" value={end} onChange={(e) => setEnd(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField type="number" size="small" label="Человек" value={capacity} onChange={(e) => setCapacity(e.target.value)} sx={{ width: 100 }} />
        <TextField size="small" label="Что делаем" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Приём и сортировка" sx={{ flex: 1, minWidth: 180 }} />
        <Button type="submit" variant="contained" disabled={create.isPending}>
          Создать
        </Button>
      </div>
      {create.isError && <Alert severity="error" sx={{ mt: 1 }}>{getErrorMessage(create.error)}</Alert>}
    </form>
  );
}

/** График смен пункта на две недели вперёд */
export function ShiftsTab({ pointId, canManage }: { pointId: number; canManage: boolean }) {
  const queryClient = useQueryClient();
  const shifts = useQuery({ queryKey: ['shifts', pointId], queryFn: () => getShifts(pointId) });
  // Время, с которым сравниваем начало и конец смен; обновляется после каждого действия
  const [now, setNow] = useState(() => Date.now());

  const refresh = () => {
    setNow(Date.now());
    queryClient.invalidateQueries({ queryKey: ['shifts', pointId] });
    queryClient.invalidateQueries({ queryKey: ['my-shifts'] });
  };

  const byDay = new Map<string, Shift[]>();
  for (const shift of shifts.data ?? []) {
    const day = new Date(shift.starts_at).toDateString();
    byDay.set(day, [...(byDay.get(day) ?? []), shift]);
  }

  return (
    <div className="work-shifts">
      {canManage && <CreateShiftForm pointId={pointId} onCreated={refresh} />}

      {shifts.isPending && <p>Загружаем график...</p>}
      {shifts.isError && <Alert severity="error">{getErrorMessage(shifts.error)}</Alert>}
      {shifts.data?.length === 0 && (
        <p className="work-muted">
          На ближайшие две недели смен нет.{canManage ? ' Создайте первую в форме выше.' : ''}
        </p>
      )}

      {[...byDay.entries()].map(([day, list]) => (
        <section key={day} className="shift-day">
          <h3>{dayTitle(list[0].starts_at)}</h3>
          {list.map((shift) => (
            <ShiftCard key={shift.id} shift={shift} canManage={canManage} now={now} onChanged={refresh} />
          ))}
        </section>
      ))}
    </div>
  );
}
