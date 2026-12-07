import { useState, type FormEvent } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  ListSubheader,
  MenuItem,
  TextField,
} from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';

import { getCategories } from '../../entities/listing/api.ts';
import { createIntake, lookupUser, type PublicUser } from '../../entities/point-work/api.ts';
import { getErrorMessage } from '../../shared/api/http.ts';

import './point-work.css';

interface ItemRow {
  key: number;
  categoryId: string;
  weight: string;
  forRecycling: boolean;
}

let nextKey = 1;
const emptyRow = (): ItemRow => ({ key: nextKey++, categoryId: '', weight: '', forRecycling: false });

/** Приём вещей: участник называет свой ID, волонтёр взвешивает вещи — баллы начисляются сразу */
export function IntakeForm({ pointId }: { pointId: number }) {
  const [userIdInput, setUserIdInput] = useState('');
  const [member, setMember] = useState<PublicUser | null>(null);
  const [rows, setRows] = useState<ItemRow[]>([emptyRow()]);

  const categories = useQuery({ queryKey: ['categories'], queryFn: getCategories });

  const lookup = useMutation({
    mutationFn: () => lookupUser(Number(userIdInput)),
    onSuccess: setMember,
    onError: () => setMember(null),
  });

  const intake = useMutation({
    mutationFn: () =>
      createIntake(
        pointId,
        member!.id,
        rows.map((row) => ({
          category_id: Number(row.categoryId),
          weight_kg: Number(row.weight.replace(',', '.')),
          for_recycling: row.forRecycling,
        })),
      ),
  });

  const updateRow = (key: number, patch: Partial<ItemRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const rowsValid = rows.every((row) => row.categoryId && Number(row.weight.replace(',', '.')) > 0);
  const totalWeight = rows.reduce((sum, row) => sum + (Number(row.weight.replace(',', '.')) || 0), 0);

  const handleLookup = (event: FormEvent) => {
    event.preventDefault();
    intake.reset();
    if (Number(userIdInput) > 0) lookup.mutate();
  };

  const startOver = () => {
    intake.reset();
    lookup.reset();
    setMember(null);
    setUserIdInput('');
    setRows([emptyRow()]);
  };

  if (intake.isSuccess) {
    return (
      <div className="work-card">
        <Alert severity="success">
          Приём оформлен. {member?.first_name} получает <strong>{intake.data.points_added}</strong> эко-баллов.
        </Alert>
        <Button variant="contained" sx={{ mt: 2 }} onClick={startOver}>
          Принять вещи у следующего участника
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

      <h2>2. Вещи</h2>
      <p className="work-muted">Взвесьте вещи и выберите категорию каждой. Баллы считаются по весу и категории.</p>

      {rows.map((row, index) => (
        <div key={row.key} className="work-item">
          <TextField
            select
            size="small"
            label="Категория"
            value={row.categoryId}
            onChange={(event) => updateRow(row.key, { categoryId: event.target.value })}
            sx={{ minWidth: 240, flex: 1 }}
          >
            {(categories.data ?? []).flatMap((category) => [
              <ListSubheader key={`h-${category.id}`}>{category.name}</ListSubheader>,
              <MenuItem key={category.id} value={String(category.id)}>
                {category.name} — без уточнения
              </MenuItem>,
              ...category.subcategories.map((sub) => (
                <MenuItem key={sub.id} value={String(sub.id)} sx={{ pl: 4 }}>
                  {sub.name}
                </MenuItem>
              )),
            ])}
          </TextField>
          <TextField
            size="small"
            label="Вес, кг"
            value={row.weight}
            onChange={(event) => updateRow(row.key, { weight: event.target.value })}
            inputMode="decimal"
            sx={{ width: 110 }}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={row.forRecycling}
                onChange={(event) => updateRow(row.key, { forRecycling: event.target.checked })}
              />
            }
            label="На переработку"
          />
          {rows.length > 1 && (
            <IconButton
              aria-label={`Убрать вещь ${index + 1}`}
              onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}
            >
              ✕
            </IconButton>
          )}
        </div>
      ))}

      <Button onClick={() => setRows((current) => [...current, emptyRow()])}>+ Ещё вещь</Button>

      <div className="work-submit">
        <span className="work-muted">Всего: {totalWeight.toLocaleString('ru-RU', { maximumFractionDigits: 3 })} кг</span>
        <Button
          variant="contained"
          size="large"
          disabled={!member || !rowsValid || intake.isPending}
          onClick={() => intake.mutate()}
        >
          {intake.isPending ? 'Оформляем...' : 'Принять вещи и начислить баллы'}
        </Button>
      </div>
      {intake.isError && <Alert severity="error" sx={{ mt: 2 }}>{getErrorMessage(intake.error)}</Alert>}
    </div>
  );
}
