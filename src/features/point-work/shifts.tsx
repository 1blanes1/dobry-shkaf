import { useMemo, useState, type FormEvent } from 'react';
import { Alert, Button, Chip, IconButton, MenuItem, TextField } from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  cancelShiftSignup,
  checkIn,
  checkOut,
  createShift,
  deleteShift,
  getMyShifts,
  getShifts,
  signUpForShift,
  type Shift,
} from '../../entities/point-work/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { getErrorMessage } from '../../shared/api/http.ts';

import './point-work.css';

// Отметиться о приходе можно за 30 минут до начала смены (так же проверяет сервер)
const CHECK_IN_EARLY_MS = 30 * 60 * 1000;
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export interface ShiftPoint {
  id: number;
  name: string;
}

function isoDate(date: Date) {
  return date.toLocaleDateString('sv-SE'); // ГГГГ-ММ-ДД в местном времени
}

function timeOf(value: string) {
  return new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function dayKey(value: string | Date) {
  return isoDate(new Date(value));
}

/** Состояние смены для цвета в календаре — как в легенде макета */
function shiftState(shift: Shift, userId: number | undefined, now: number) {
  const mine = shift.volunteers.find((volunteer) => volunteer.user_id === userId);
  if (mine?.checked_in_at) return 'present';
  if (mine) return 'mine';
  if (new Date(shift.ends_at).getTime() <= now) return 'past';
  if (shift.volunteers.length >= shift.capacity) return 'full';
  return 'open';
}

const STATE_LABELS: Record<string, string> = {
  present: 'Присутствие отмечено',
  mine: 'Вы записаны',
  open: 'Открыта запись',
  full: 'Мест нет',
  past: 'Прошла',
};

export function ShiftCard({
  shift,
  canManage,
  now,
  onChanged,
}: {
  shift: Shift;
  canManage: boolean;
  now: number;
  onChanged: () => void;
}) {
  const { user } = useAuth();
  const me = shift.volunteers.find((volunteer) => volunteer.user_id === user?.id);
  const started = new Date(shift.starts_at).getTime() <= now;
  const ended = new Date(shift.ends_at).getTime() <= now;
  const checkInOpen = new Date(shift.starts_at).getTime() - CHECK_IN_EARLY_MS <= now;
  const freeSlots = shift.capacity - shift.volunteers.length;

  const action = useMutation({
    mutationFn: async (kind: 'signup' | 'cancel' | 'in' | 'out' | 'delete') => {
      const actions = { signup: signUpForShift, cancel: cancelShiftSignup, in: checkIn, out: checkOut, delete: deleteShift };
      await actions[kind](shift.id);
    },
    onSuccess: onChanged,
  });

  return (
    <article className={me ? 'shift-card shift-card--mine' : 'shift-card'}>
      <div className="shift-card__time">
        {timeOf(shift.starts_at)}–{timeOf(shift.ends_at)}
      </div>
      <div className="shift-card__body">
        <strong>{shift.note || 'Смена'}</strong>
        <span className="work-muted shift-card__point">{shift.point_name}</span>
        <div className="shift-card__people">
          {shift.volunteers.map((volunteer) => (
            <Chip
              key={volunteer.user_id}
              size="small"
              label={`${volunteer.first_name}${volunteer.checked_in_at ? ' ✓' : ''}`}
              color={volunteer.checked_in_at ? 'success' : 'default'}
            />
          ))}
          <span className="work-muted">{freeSlots > 0 ? `свободно мест: ${freeSlots}` : 'все места заняты'}</span>
        </div>
        {action.isError && <Alert severity="error" sx={{ mt: 1 }}>{getErrorMessage(action.error)}</Alert>}
      </div>
      <div className="shift-card__actions">
        {!me && !ended && freeSlots > 0 && (
          <Button size="small" variant="contained" disabled={action.isPending} onClick={() => action.mutate('signup')}>
            Записаться
          </Button>
        )}
        {me && !started && (
          <Button size="small" color="inherit" disabled={action.isPending} onClick={() => action.mutate('cancel')}>
            Отписаться
          </Button>
        )}
        {me && !me.checked_in_at && !ended && checkInOpen && (
          <Button size="small" variant="outlined" disabled={action.isPending} onClick={() => action.mutate('in')}>
            Отметить присутствие
          </Button>
        )}
        {me?.checked_in_at && !me.checked_out_at && (
          <Button size="small" variant="outlined" disabled={action.isPending} onClick={() => action.mutate('out')}>
            Отметить уход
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

function CreateShiftForm({ points, defaultDate, onCreated }: { points: ShiftPoint[]; defaultDate: string; onCreated: () => void }) {
  const [pointId, setPointId] = useState(points[0]?.id ?? 0);
  const [date, setDate] = useState(defaultDate);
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
    <form className="panel shift-create" onSubmit={handleSubmit}>
      <h2>Новая смена</h2>
      <div className="work-row">
        {points.length > 1 && (
          <TextField select size="small" label="Пункт" value={pointId} onChange={(e) => setPointId(Number(e.target.value))} sx={{ minWidth: 200 }}>
            {points.map((point) => (
              <MenuItem key={point.id} value={point.id}>{point.name}</MenuItem>
            ))}
          </TextField>
        )}
        <TextField type="date" size="small" label="Дата" value={date} onChange={(e) => setDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField type="time" size="small" label="Начало" value={start} onChange={(e) => setStart(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField type="time" size="small" label="Конец" value={end} onChange={(e) => setEnd(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField type="number" size="small" label="Человек" value={capacity} onChange={(e) => setCapacity(e.target.value)} sx={{ width: 100 }} />
        <TextField size="small" label="Что делаем" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Приём и сортировка" sx={{ flex: 1, minWidth: 180 }} />
        <Button type="submit" variant="contained" disabled={create.isPending || !pointId}>
          Создать
        </Button>
      </div>
      {create.isError && <Alert severity="error" sx={{ mt: 1 }}>{getErrorMessage(create.error)}</Alert>}
    </form>
  );
}

/** Календарь смен на месяц: «Мои смены», сетка дней, смены выбранного дня */
export function ShiftCalendar({ points, canManage }: { points: ShiftPoint[]; canManage: boolean }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [now, setNow] = useState(() => Date.now());
  const [month, setMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [selected, setSelected] = useState(() => isoDate(new Date()));

  const gridStart = useMemo(() => {
    const start = new Date(month);
    start.setDate(1 - ((start.getDay() + 6) % 7)); // с понедельника
    return start;
  }, [month]);
  const days = useMemo(
    () =>
      Array.from({ length: 42 }, (_, index) => {
        const day = new Date(gridStart);
        day.setDate(gridStart.getDate() + index);
        return day;
      }),
    [gridStart],
  );
  const dateFrom = isoDate(days[0]);
  const dateTo = isoDate(days[days.length - 1]);

  const shiftQueries = useQueries({
    queries: points.map((point) => ({
      queryKey: ['shifts', point.id, dateFrom, dateTo],
      queryFn: () => getShifts(point.id, dateFrom, dateTo),
    })),
  });
  const myShifts = useQuery({ queryKey: ['my-shifts'], queryFn: getMyShifts });

  const allShifts = shiftQueries.flatMap((query) => query.data ?? []);
  const byDay = new Map<string, Shift[]>();
  for (const shift of allShifts) {
    const key = dayKey(shift.starts_at);
    byDay.set(key, [...(byDay.get(key) ?? []), shift].sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
  }
  const selectedShifts = byDay.get(selected) ?? [];
  const loadError = shiftQueries.find((query) => query.isError)?.error;

  const refresh = () => {
    setNow(Date.now());
    queryClient.invalidateQueries({ queryKey: ['shifts'] });
    queryClient.invalidateQueries({ queryKey: ['my-shifts'] });
  };

  const shiftMonth = (delta: number) => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  const todayKey = isoDate(new Date(now));

  return (
    <div className="shift-calendar">
      {canManage && <CreateShiftForm points={points} defaultDate={selected >= todayKey ? selected : todayKey} onCreated={refresh} />}

      <div className="shift-calendar__layout">
        <aside className="panel shift-calendar__mine">
          <h2>Мои смены</h2>
          <p className="panel-muted">Отметьте присутствие по прибытии на смену.</p>
          {myShifts.data?.length === 0 && <p className="panel-muted">Вы пока не записаны на смены. Выберите день в календаре.</p>}
          {myShifts.data?.map((shift) => {
            const me = shift.volunteers.find((volunteer) => volunteer.user_id === user?.id);
            return (
              <button key={shift.id} type="button" className="mine-item" onClick={() => setSelected(dayKey(shift.starts_at))}>
                <span className="mine-item__date">
                  {new Date(shift.starts_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
                <span>{timeOf(shift.starts_at)} – {timeOf(shift.ends_at)}</span>
                <span className="work-muted">{shift.point_name}</span>
                <span className={me?.checked_in_at ? 'mine-item__status mine-item__status--done' : 'mine-item__status'}>
                  {me?.checked_in_at ? '✓ Отмечено' : 'Отметить присутствие'}
                </span>
              </button>
            );
          })}
        </aside>

        <div className="panel shift-calendar__month">
          <div className="month-head">
            <IconButton size="small" onClick={() => shiftMonth(-1)} aria-label="Предыдущий месяц"><ChevronLeftRoundedIcon /></IconButton>
            <div className="month-head__title">
              <strong>{month.toLocaleDateString('ru-RU', { month: 'long' })}</strong>
              <span>{month.getFullYear()}</span>
            </div>
            <IconButton size="small" onClick={() => shiftMonth(1)} aria-label="Следующий месяц"><ChevronRightRoundedIcon /></IconButton>
          </div>

          <div className="month-grid">
            {WEEKDAYS.map((weekday) => (
              <div key={weekday} className="month-grid__weekday">{weekday}</div>
            ))}
            {days.map((day) => {
              const key = isoDate(day);
              const list = byDay.get(key) ?? [];
              const classes = ['month-day'];
              if (day.getMonth() !== month.getMonth()) classes.push('month-day--other');
              if (key === selected) classes.push('month-day--selected');
              if (key === todayKey) classes.push('month-day--today');
              return (
                <button key={key} type="button" className={classes.join(' ')} onClick={() => setSelected(key)}>
                  <span className="month-day__number">{day.getDate()}</span>
                  {list.slice(0, 2).map((shift) => (
                    <span key={shift.id} className={`month-chip month-chip--${shiftState(shift, user?.id, now)}`}>
                      <span>{shift.point_name}</span>
                      <span>{timeOf(shift.starts_at)}–{timeOf(shift.ends_at)}</span>
                    </span>
                  ))}
                  {list.length > 2 && <span className="month-more">ещё {list.length - 2}</span>}
                </button>
              );
            })}
          </div>

          <div className="month-legend">
            {Object.entries(STATE_LABELS).map(([state, label]) => (
              <span key={state}><i className={`month-dot month-chip--${state}`} />{label}</span>
            ))}
          </div>
        </div>
      </div>

      {loadError && <Alert severity="error">{getErrorMessage(loadError)}</Alert>}

      <section className="shift-day-details">
        <h2>
          Смены на {new Date(`${selected}T12:00`).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}
        </h2>
        {selectedShifts.length === 0 && <p className="panel-muted">В этот день смен нет.</p>}
        {selectedShifts.map((shift) => (
          <ShiftCard key={shift.id} shift={shift} canManage={canManage} now={now} onChanged={refresh} />
        ))}
      </section>
    </div>
  );
}
