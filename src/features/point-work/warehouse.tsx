import { useState, type FormEvent } from 'react';
import { Alert, Button, IconButton, MenuItem, TextField } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createIssue,
  createWriteOff,
  getOperations,
  getReport,
  getStock,
  lookupUser,
  type OperationKind,
  type PublicUser,
  type StockItem,
} from '../../entities/point-work/api.ts';
import { getErrorMessage } from '../../shared/api/http.ts';

import './point-work.css';

const kg = (value: number) => value.toLocaleString('ru-RU', { maximumFractionDigits: 2 });

function useStock(pointId: number) {
  return useQuery({ queryKey: ['stock', pointId], queryFn: () => getStock(pointId) });
}

/** Переключатель пункта для тех, кто работает в нескольких */
export function PointPicker({
  points,
  value,
  onChange,
}: {
  points: { id: number; name: string }[];
  value: number | undefined;
  onChange: (id: number) => void;
}) {
  if (points.length < 2) return null;
  return (
    <TextField
      select
      size="small"
      value={value ?? ''}
      onChange={(event) => onChange(Number(event.target.value))}
      sx={{ minWidth: 220, background: '#ffffff', borderRadius: '12px' }}
    >
      {points.map((point) => (
        <MenuItem key={point.id} value={point.id}>
          {point.name}
        </MenuItem>
      ))}
    </TextField>
  );
}

// --- Остатки -----------------------------------------------------------------

export function StockTable({ pointId }: { pointId: number }) {
  const stock = useStock(pointId);
  const rows = (stock.data ?? []).filter((row) => row.items_in > 0);

  return (
    <div className="panel">
      <h2>Остатки на складе</h2>
      {stock.isError && <Alert severity="error">{getErrorMessage(stock.error)}</Alert>}
      {stock.isSuccess && rows.length === 0 && <p className="panel-muted">Склад пуст — вещи появятся после приёма.</p>}
      {rows.length > 0 && (
        <table className="stock-table">
          <thead>
            <tr>
              <th>Категория</th>
              <th>Принято</th>
              <th>Выдано</th>
              <th>Списано</th>
              <th>Осталось</th>
              <th>Вес, кг</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.category_id}>
                <td>{row.category_name}</td>
                <td>{row.items_in}</td>
                <td>{row.items_issued}</td>
                <td>{row.items_written_off}</td>
                <td>
                  <strong>{row.items_left}</strong>
                </td>
                <td>{kg(row.weight_left_kg)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// --- История операций --------------------------------------------------------

const KIND_LABELS: Record<OperationKind, string> = {
  intake: 'Приём',
  issue: 'Выдача',
  writeoff: 'Списание',
};

export function OperationsList({ pointId, limit }: { pointId: number; limit?: number }) {
  const operations = useQuery({ queryKey: ['operations', pointId], queryFn: () => getOperations(pointId) });
  const items = limit ? (operations.data ?? []).slice(0, limit) : (operations.data ?? []);

  return (
    <div className="panel">
      <h2>История операций</h2>
      {operations.isError && <Alert severity="error">{getErrorMessage(operations.error)}</Alert>}
      {operations.isSuccess && items.length === 0 && <p className="panel-muted">Операций пока не было.</p>}
      <ul className="ops-list">
        {items.map((op) => (
          <li key={`${op.kind}-${op.id}`}>
            <span className={`ops-kind ops-kind--${op.kind}`}>{KIND_LABELS[op.kind]}</span>
            <div className="ops-main">
              <span>
                {op.items_count} шт.
                {op.weight_kg > 0 && ` · ${kg(op.weight_kg)} кг`}
                {op.user_name && ` · ${op.user_name}`}
                {op.description && ` · ${op.description}`}
              </span>
              <span className="panel-muted ops-meta">
                {new Date(op.created_at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}
                {op.staff_name && ` · оформил(а) ${op.staff_name}`}
              </span>
            </div>
            {op.points !== 0 && (
              <span className={op.points > 0 ? 'ops-points ops-points--plus' : 'ops-points'}>
                {op.points > 0 ? `+${op.points}` : op.points} б.
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

// --- Строки вещей (выдача и списание) ----------------------------------------

interface Row {
  key: number;
  categoryId: string;
  count: string;
}

let nextKey = 1;
const emptyRow = (): Row => ({ key: nextKey++, categoryId: '', count: '1' });

function toItems(rows: Row[]) {
  return rows.flatMap((row) =>
    Array.from({ length: Math.max(0, Number(row.count) || 0) }, () => ({ category_id: Number(row.categoryId) })),
  );
}

function ItemRows({ rows, setRows, stock }: { rows: Row[]; setRows: (rows: Row[]) => void; stock: StockItem[] }) {
  const available = stock.filter((row) => row.items_left > 0);
  const update = (key: number, patch: Partial<Row>) =>
    setRows(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  if (available.length === 0) {
    return <Alert severity="info">На складе нет вещей.</Alert>;
  }
  return (
    <>
      {rows.map((row) => {
        const left = stock.find((item) => String(item.category_id) === row.categoryId)?.items_left;
        return (
          <div key={row.key} className="work-item">
            <TextField
              select
              size="small"
              label="Категория"
              value={row.categoryId}
              onChange={(event) => update(row.key, { categoryId: event.target.value })}
              sx={{ minWidth: 240, flex: 1 }}
            >
              {available.map((item) => (
                <MenuItem key={item.category_id} value={String(item.category_id)}>
                  {item.category_name} (есть {item.items_left})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              size="small"
              label="Штук"
              type="number"
              value={row.count}
              onChange={(event) => update(row.key, { count: event.target.value })}
              slotProps={{ htmlInput: { min: 1, max: left } }}
              sx={{ width: 100 }}
            />
            {rows.length > 1 && (
              <IconButton aria-label="Убрать строку" onClick={() => setRows(rows.filter((item) => item.key !== row.key))}>
                ✕
              </IconButton>
            )}
          </div>
        );
      })}
      <Button onClick={() => setRows([...rows, emptyRow()])}>+ Ещё категория</Button>
    </>
  );
}

function useInvalidateStock(pointId: number) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['stock', pointId] });
    queryClient.invalidateQueries({ queryKey: ['operations', pointId] });
  };
}

// --- Выдача ------------------------------------------------------------------

/** Выдача: участник называет ID, волонтёр выбирает вещи со склада и при необходимости списывает баллы */
export function IssueForm({ pointId }: { pointId: number }) {
  const stock = useStock(pointId);
  const invalidate = useInvalidateStock(pointId);
  const [userIdInput, setUserIdInput] = useState('');
  const [member, setMember] = useState<PublicUser | null>(null);
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [cost, setCost] = useState('0');

  const lookup = useMutation({
    mutationFn: () => lookupUser(Number(userIdInput)),
    onSuccess: setMember,
    onError: () => setMember(null),
  });

  const issue = useMutation({
    mutationFn: () => createIssue(pointId, member!.id, toItems(rows), Number(cost) || 0),
    onSuccess: invalidate,
  });

  const items = toItems(rows);
  const rowsValid = rows.every((row) => row.categoryId && Number(row.count) > 0);

  const handleLookup = (event: FormEvent) => {
    event.preventDefault();
    issue.reset();
    if (Number(userIdInput) > 0) lookup.mutate();
  };

  const startOver = () => {
    issue.reset();
    lookup.reset();
    setMember(null);
    setUserIdInput('');
    setRows([emptyRow()]);
    setCost('0');
  };

  if (issue.isSuccess) {
    return (
      <div className="work-card">
        <Alert severity="success">
          Выдача оформлена: {items.length} шт. для {member?.first_name}
          {issue.data.points_spent > 0 && `, списано ${issue.data.points_spent} эко-баллов`}.
        </Alert>
        <Button variant="contained" sx={{ mt: 2 }} onClick={startOver}>
          Оформить следующую выдачу
        </Button>
      </div>
    );
  }

  return (
    <div className="work-card">
      <h2>1. Участник</h2>
      <p className="work-muted">Попросите участника назвать ID из его профиля.</p>
      <form className="work-row" onSubmit={handleLookup}>
        <TextField
          label="ID участника"
          size="small"
          type="number"
          value={userIdInput}
          onChange={(event) => {
            setUserIdInput(event.target.value);
            setMember(null);
          }}
        />
        <Button type="submit" variant="outlined" disabled={!userIdInput || lookup.isPending}>
          Найти
        </Button>
        {member && <span className="work-found">✓ {member.first_name}</span>}
      </form>
      {lookup.isError && <Alert severity="warning" sx={{ mt: 1 }}>{getErrorMessage(lookup.error)}</Alert>}

      <h2>2. Вещи со склада</h2>
      <ItemRows rows={rows} setRows={setRows} stock={stock.data ?? []} />

      <h2>3. Эко-баллы</h2>
      <p className="work-muted">Сколько баллов списать у участника. 0 — вещи выдаются бесплатно.</p>
      <TextField
        size="small"
        label="Баллов"
        type="number"
        value={cost}
        onChange={(event) => setCost(event.target.value)}
        slotProps={{ htmlInput: { min: 0 } }}
        sx={{ width: 140 }}
      />

      <div className="work-submit">
        <span className="work-muted">Всего: {items.length} шт.</span>
        <Button
          variant="contained"
          size="large"
          disabled={!member || !rowsValid || items.length === 0 || Number(cost) < 0 || issue.isPending}
          onClick={() => issue.mutate()}
        >
          {issue.isPending ? 'Оформляем...' : 'Выдать вещи'}
        </Button>
      </div>
      {issue.isError && <Alert severity="error" sx={{ mt: 2 }}>{getErrorMessage(issue.error)}</Alert>}
    </div>
  );
}

// --- Списание ----------------------------------------------------------------

export function WriteOffForm({ pointId }: { pointId: number }) {
  const stock = useStock(pointId);
  const invalidate = useInvalidateStock(pointId);
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [reason, setReason] = useState('');

  const writeOff = useMutation({
    mutationFn: () => createWriteOff(pointId, toItems(rows), reason.trim()),
    onSuccess: () => {
      invalidate();
      setRows([emptyRow()]);
      setReason('');
    },
  });

  const rowsValid = rows.every((row) => row.categoryId && Number(row.count) > 0);

  return (
    <div className="panel">
      <h2>Списание</h2>
      <p className="panel-muted">Испорченные вещи или переданные на переработку после приёма.</p>
      <ItemRows rows={rows} setRows={setRows} stock={stock.data ?? []} />
      <TextField
        fullWidth
        size="small"
        label="Причина"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        sx={{ mt: 2 }}
      />
      <Button
        variant="outlined"
        color="warning"
        sx={{ mt: 2 }}
        disabled={!rowsValid || !reason.trim() || writeOff.isPending}
        onClick={() => writeOff.mutate()}
      >
        Списать
      </Button>
      {writeOff.isSuccess && <Alert severity="success" sx={{ mt: 2 }}>Списание оформлено.</Alert>}
      {writeOff.isError && <Alert severity="error" sx={{ mt: 2 }}>{getErrorMessage(writeOff.error)}</Alert>}
    </div>
  );
}

// --- Отчёт -------------------------------------------------------------------

const isoDate = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

export function PointReportView({ pointId }: { pointId: number }) {
  const today = new Date();
  const [dateFrom, setDateFrom] = useState(isoDate(new Date(today.getTime() - 29 * 86400000)));
  const [dateTo, setDateTo] = useState(isoDate(today));
  const report = useQuery({
    queryKey: ['report', pointId, dateFrom, dateTo],
    queryFn: () => getReport(pointId, dateFrom, dateTo),
    enabled: Boolean(dateFrom && dateTo),
  });
  const data = report.data;

  const groups = data
    ? [
        {
          title: 'Приём',
          cards: [
            { label: 'Приёмов', value: data.intakes },
            { label: 'Вещей', value: data.intake_items },
            { label: 'Килограммов', value: kg(data.intake_kg) },
            { label: 'Начислено баллов', value: data.points_awarded },
          ],
        },
        {
          title: 'Выдача и списание',
          cards: [
            { label: 'Выдач', value: data.issues },
            { label: 'Выдано вещей', value: data.issued_items },
            { label: 'Списано баллов', value: data.points_spent },
            { label: 'Списаний', value: data.writeoffs },
          ],
        },
        {
          title: 'Волонтёры',
          cards: [
            { label: 'Смен', value: data.shifts },
            { label: 'Записей на смены', value: data.shift_signups },
            { label: 'Отметок прихода', value: data.check_ins },
          ],
        },
        {
          title: 'Экоэффект',
          cards: [
            { label: 'Текстиля, кг', value: kg(data.eco_mass_kg) },
            { label: 'CO₂, кг', value: kg(data.eco_co2_kg) },
            { label: 'Воды, л', value: kg(data.eco_water_l) },
          ],
        },
      ]
    : [];

  return (
    <div className="report">
      <div className="panel work-row">
        <TextField
          type="date"
          size="small"
          label="С"
          value={dateFrom}
          onChange={(event) => setDateFrom(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          type="date"
          size="small"
          label="По"
          value={dateTo}
          onChange={(event) => setDateTo(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </div>
      {report.isError && <Alert severity="error">{getErrorMessage(report.error)}</Alert>}
      {groups.map((group) => (
        <div key={group.title} className="panel">
          <h2>{group.title}</h2>
          <div className="stat-cards">
            {group.cards.map((card) => (
              <div key={card.label} className="stat-card">
                <span className="stat-card__value">{card.value}</span>
                <span className="stat-card__label">{card.label}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
