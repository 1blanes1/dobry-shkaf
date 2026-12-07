import { useState, type FormEvent } from 'react';
import { Alert, Button, Checkbox, FormControlLabel, TextField } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { CollectionPoint } from '../../entities/collection-point/types.ts';
import { listingCategoryOptions } from '../../entities/listing/constants.ts';
import { createPoint, updatePoint, type PointWriteDto } from '../../entities/point-work/api.ts';
import { getErrorMessage } from '../../shared/api/http.ts';

import './point-work.css';

const FORMATS = [
  { value: 'free', label: 'Бесплатно' },
  { value: 'points', label: 'За баллы' },
  { value: 'barter', label: 'Обмен' },
  { value: 'container', label: 'Контейнер' },
  { value: 'charity', label: 'Благотворительность' },
];

const YANDEX_KEY = import.meta.env.VITE_YANDEX_MAPS_API_KEY?.trim() ?? '';

interface GeocodeApi {
  ready: (callback: () => void) => void;
  geocode: (
    query: string,
    options: { results: number },
  ) => Promise<{ geoObjects: { get: (index: number) => { geometry: { getCoordinates: () => [number, number] } } | null } }>;
}

/** JavaScript API Яндекс Карт (тот же скрипт и ключ, что у карты пунктов) */
function loadYandexMaps(): Promise<GeocodeApi> {
  const existing = (window as unknown as { ymaps?: GeocodeApi }).ymaps;
  if (existing) return new Promise((resolve) => existing.ready(() => resolve(existing)));
  if (!YANDEX_KEY) return Promise.reject(new Error('Не задан ключ Яндекс Карт'));

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(YANDEX_KEY)}&lang=ru_RU`;
    script.async = true;
    script.onload = () => {
      const api = (window as unknown as { ymaps?: GeocodeApi }).ymaps;
      if (api) api.ready(() => resolve(api));
      else reject(new Error('Яндекс Карты не загрузились'));
    };
    script.onerror = () => reject(new Error('Яндекс Карты не загрузились'));
    document.head.appendChild(script);
  });
}

const NOT_FOUND = 'Адрес не найден — уточните его или введите координаты вручную';

/** Геокодер OpenStreetMap (Nominatim): бесплатный, без ключа, для редких запросов из админки */
async function geocodeOsm(query: string): Promise<{ lat: number; lng: number }> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=ru&q=${encodeURIComponent(query)}`,
  );
  if (!response.ok) throw new Error(NOT_FOUND);
  const [first] = (await response.json()) as { lat: string; lon: string }[];
  if (!first) throw new Error(NOT_FOUND);
  return { lat: Number(first.lat), lng: Number(first.lon) };
}

/**
 * Координаты по адресу: сначала геокодер Яндекс Карт (если ключ его разрешает),
 * иначе OpenStreetMap.
 */
async function geocode(query: string): Promise<{ lat: number; lng: number }> {
  try {
    const ymaps = await loadYandexMaps();
    const result = await ymaps.geocode(query, { results: 1 });
    const first = result.geoObjects.get(0);
    if (first) {
      const [lat, lng] = first.geometry.getCoordinates();
      return { lat, lng };
    }
  } catch {
    // ключ без доступа к геокодеру Яндекса — пробуем OpenStreetMap
  }
  return geocodeOsm(query);
}

interface PointFormProps {
  point?: CollectionPoint;
  onSaved: (pointId: number) => void;
  onCancel?: () => void;
}

export function PointForm({ point, onSaved, onCancel }: PointFormProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: point?.name ?? '',
    city: point?.city ?? 'Екатеринбург',
    address: point?.address ?? '',
    description: point?.description ?? '',
    phone: point?.phone ?? '',
    latitude: point?.latitude?.toString() ?? '',
    longitude: point?.longitude?.toString() ?? '',
    work_hours: point?.workingHours ?? '',
    has_ramp: point?.hasRamp ?? false,
    has_parking: point?.hasParking ?? false,
    exchange_formats: point?.allFormats ?? ['free'],
    categories: point?.categories ?? listingCategoryOptions.map((option) => option.value),
  });
  const [geoError, setGeoError] = useState('');

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const toggle = (key: 'exchange_formats' | 'categories', value: string) =>
    setForm((current) => ({
      ...current,
      [key]: current[key].includes(value as never)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));

  const findCoordinates = async () => {
    setGeoError('');
    try {
      const { lat, lng } = await geocode(`${form.city}, ${form.address}`);
      setForm((current) => ({ ...current, latitude: lat.toFixed(6), longitude: lng.toFixed(6) }));
    } catch (error) {
      setGeoError(error instanceof Error ? error.message : 'Не удалось найти адрес');
    }
  };

  const save = useMutation({
    mutationFn: () => {
      const payload: PointWriteDto = {
        ...form,
        latitude: Number(form.latitude.replace(',', '.')),
        longitude: Number(form.longitude.replace(',', '.')),
        exchange_formats: [...form.exchange_formats],
        categories: [...form.categories],
      };
      return point ? updatePoint(Number(point.id), payload) : createPoint(payload);
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['collection-points'] });
      await queryClient.invalidateQueries({ queryKey: ['collection-point'] });
      onSaved(saved.id);
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <form className="panel point-form" onSubmit={handleSubmit}>
      <h2>{point ? `Пункт «${point.name}»` : 'Новый пункт'}</h2>

      <div className="point-form__grid">
        <TextField label="Название" value={form.name} onChange={(e) => set('name', e.target.value)} required size="small" />
        <TextField label="Телефон" value={form.phone} onChange={(e) => set('phone', e.target.value)} size="small" />
        <TextField label="Город" value={form.city} onChange={(e) => set('city', e.target.value)} size="small" />
        <TextField label="Адрес" value={form.address} onChange={(e) => set('address', e.target.value)} required size="small" />
        <TextField label="Широта" value={form.latitude} onChange={(e) => set('latitude', e.target.value)} required size="small" />
        <TextField label="Долгота" value={form.longitude} onChange={(e) => set('longitude', e.target.value)} required size="small" />
      </div>
      <div className="work-row point-form__geo">
        <Button variant="outlined" size="small" onClick={findCoordinates} disabled={!form.address.trim()}>
          Найти координаты по адресу
        </Button>
        {geoError && <span className="point-form__error">{geoError}</span>}
      </div>

      <TextField
        label="Часы работы"
        value={form.work_hours}
        onChange={(e) => set('work_hours', e.target.value)}
        placeholder="Пн–Пт: 10:00–19:00"
        size="small"
        fullWidth
        sx={{ mt: 2 }}
      />
      <TextField
        label="Описание"
        value={form.description}
        onChange={(e) => set('description', e.target.value)}
        size="small"
        fullWidth
        multiline
        minRows={2}
        sx={{ mt: 2 }}
      />

      <div className="point-form__checks">
        <div>
          <strong>Принимает</strong>
          {listingCategoryOptions.map((option) => (
            <FormControlLabel
              key={option.value}
              control={<Checkbox size="small" checked={form.categories.includes(option.value)} onChange={() => toggle('categories', option.value)} />}
              label={option.label}
            />
          ))}
        </div>
        <div>
          <strong>Формат обмена</strong>
          {FORMATS.map((option) => (
            <FormControlLabel
              key={option.value}
              control={<Checkbox size="small" checked={form.exchange_formats.includes(option.value as never)} onChange={() => toggle('exchange_formats', option.value)} />}
              label={option.label}
            />
          ))}
        </div>
        <div>
          <strong>Доступность</strong>
          <FormControlLabel control={<Checkbox size="small" checked={form.has_ramp} onChange={(e) => set('has_ramp', e.target.checked)} />} label="Есть пандус" />
          <FormControlLabel control={<Checkbox size="small" checked={form.has_parking} onChange={(e) => set('has_parking', e.target.checked)} />} label="Есть парковка" />
        </div>
      </div>

      {save.isError && <Alert severity="error" sx={{ mt: 2 }}>{getErrorMessage(save.error)}</Alert>}

      <div className="work-row" style={{ marginTop: 16 }}>
        <Button type="submit" variant="contained" disabled={save.isPending}>
          {save.isPending ? 'Сохраняем...' : point ? 'Сохранить' : 'Создать пункт'}
        </Button>
        {onCancel && (
          <Button onClick={onCancel} disabled={save.isPending}>
            Отмена
          </Button>
        )}
      </div>
    </form>
  );
}
