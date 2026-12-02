
import { useEffect, useMemo, useRef, useState } from 'react';

import type { CollectionPoint } from '../../entities/collection-point/types.ts';

import './PointMap.css';

interface PointMapProps {
  points: CollectionPoint[];
}

type PointWithCoordinates = CollectionPoint & {
  latitude: number;
  longitude: number;
};

type Coordinates = [number, number];

interface YandexEventManager {
  add(eventName: string, handler: () => void): void;
}

interface YandexPlacemark {
  events: YandexEventManager;
}

interface YandexGeoObjects {
  add(object: YandexPlacemark): void;
}

interface YandexMap {
  geoObjects: YandexGeoObjects;

  setCenter(
    center: Coordinates,
    zoom?: number,
    options?: { duration?: number },
  ): void;

  destroy(): void;
}

interface YandexMapState {
  center?: Coordinates;
  zoom?: number;
  bounds?: [Coordinates, Coordinates];
  controls?: string[];
}

interface YandexMapsApi {
  ready(callback: () => void): void;

  Map: new (
    container: HTMLElement,
    state: YandexMapState,
  ) => YandexMap;

  Placemark: new (
    coordinates: Coordinates,
    properties?: Record<string, unknown>,
    options?: Record<string, unknown>,
  ) => YandexPlacemark;
}

declare global {
  interface Window {
    ymaps?: YandexMapsApi;
  }
}

type MapStatus = 'loading' | 'ready' | 'missing-key' | 'error';

const apiKey = import.meta.env.VITE_YANDEX_MAPS_API_KEY?.trim() ?? '';

const API_SCRIPT_ID = 'yandex-maps-api-2-1';

let yandexMapsPromise: Promise<YandexMapsApi> | null = null;

// Проверка наличия и корректности координат
function hasCoordinates(
  point: CollectionPoint,
): point is PointWithCoordinates {
  return (
    typeof point.latitude === 'number' &&
    Number.isFinite(point.latitude) &&
    point.latitude >= -90 &&
    point.latitude <= 90 &&
    typeof point.longitude === 'number' &&
    Number.isFinite(point.longitude) &&
    point.longitude >= -180 &&
    point.longitude <= 180
  );
}

// Ожидание готовности API
function waitForYandexReady(
  maps: YandexMapsApi,
): Promise<YandexMapsApi> {
  return new Promise((resolve) => {
    maps.ready(() => resolve(maps));
  });
}

// Однократная загрузка Яндекс Карт 2.1
function loadYandexMaps(): Promise<YandexMapsApi> {
  if (window.ymaps) {
    return waitForYandexReady(window.ymaps);
  }

  if (yandexMapsPromise) {
    return yandexMapsPromise;
  }

  yandexMapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');

    script.id = API_SCRIPT_ID;
    script.src =
      `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(apiKey)}&lang=ru_RU`;
    script.async = true;

    script.onload = () => {
      const maps = window.ymaps;

      if (!maps) {
        yandexMapsPromise = null;
        script.remove();

        reject(
          new Error('Яндекс Карты загрузились, но API не инициализирован.'),
        );

        return;
      }

      void waitForYandexReady(maps)
        .then(resolve)
        .catch((error: unknown) => {
          yandexMapsPromise = null;
          script.remove();
          reject(error);
        });
    };

    script.onerror = () => {
      yandexMapsPromise = null;
      script.remove();

      reject(
        new Error('Не удалось загрузить скрипт Яндекс Карт 2.1.'),
      );
    };

    document.head.appendChild(script);
  });

  return yandexMapsPromise;
}

// Собственный значок зелёного маркера
const markerIcon = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20">
    <circle
      cx="10"
      cy="10"
      r="8.5"
      fill="#00695C"
      stroke="#FFFFFF"
      stroke-width="3"
    />
  </svg>
`)}`;

export function PointMap({ points }: PointMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const [mapStatus, setMapStatus] = useState<MapStatus>(
    apiKey ? 'loading' : 'missing-key',
  );

  const [mapError, setMapError] = useState('');

  const [selectedPointId, setSelectedPointId] = useState<string | null>(
    null,
  );

  const pointsWithCoordinates = useMemo(
    () => points.filter(hasCoordinates),
    [points],
  );

  const firstPoint = pointsWithCoordinates[0];

  // Если выбранный пункт исчез из результатов фильтрации, find вернёт undefined
  // и карточка закроется сама — отдельно сбрасывать состояние не нужно
  const selectedPoint = pointsWithCoordinates.find(
    (point) => point.id === selectedPointId,
  );

  // Инициализация карты и маркеров
  useEffect(() => {
    if (!firstPoint || !mapContainerRef.current || !apiKey) {
      return;
    }

    let cancelled = false;
    let map: YandexMap | null = null;

    const initializeMap = async () => {
      try {
        const maps = await loadYandexMaps();

        if (cancelled || !mapContainerRef.current) {
          return;
        }

        const latitudes = pointsWithCoordinates.map(
          (point) => point.latitude,
        );

        const longitudes = pointsWithCoordinates.map(
          (point) => point.longitude,
        );

        const minLatitude = Math.min(...latitudes);
        const maxLatitude = Math.max(...latitudes);
        const minLongitude = Math.min(...longitudes);
        const maxLongitude = Math.max(...longitudes);

        const canFitBounds =
          pointsWithCoordinates.length > 1 &&
          minLatitude < maxLatitude &&
          minLongitude < maxLongitude;

        // API 2.1 использует порядок [широта, долгота]
        const center: Coordinates = [
          (minLatitude + maxLatitude) / 2,
          (minLongitude + maxLongitude) / 2,
        ];

        const mapState: YandexMapState = canFitBounds
          ? {
              bounds: [
                [minLatitude, minLongitude],
                [maxLatitude, maxLongitude],
              ],
              controls: ['zoomControl'],
            }
          : {
              center,
              zoom: 14,
              controls: ['zoomControl'],
            };

        map = new maps.Map(mapContainerRef.current, mapState);

        // Создаём маркеры всех пунктов
        pointsWithCoordinates.forEach((point) => {
          const coordinates: Coordinates = [
            point.latitude,
            point.longitude,
          ];

          const placemark = new maps.Placemark(
            coordinates,
            {
              hintContent: point.name,
            },
            {
              iconLayout: 'default#image',
              iconImageHref: markerIcon,
              iconImageSize: [20, 20],
              iconImageOffset: [-10, -10],
              openBalloonOnClick: false,
              zIndex: 100,
            },
          );

          // Нажатие на маркер открывает карточку пункта
          placemark.events.add('click', () => {
            if (cancelled) {
              return;
            }

            setSelectedPointId(point.id);

            map?.setCenter(coordinates, 15, {
              duration: 300,
            });
          });

          map?.geoObjects.add(placemark);
        });

        if (!cancelled) {
          setMapStatus('ready');
        }
      } catch (error) {
        if (!cancelled) {
          setMapError(
            error instanceof Error
              ? error.message
              : 'Неизвестная ошибка при загрузке карты.',
          );

          setMapStatus('error');
        }
      }
    };

    void initializeMap();

    return () => {
      cancelled = true;
      map?.destroy();
    };
  }, [firstPoint, pointsWithCoordinates]);

  // Если координат нет
  if (!firstPoint) {
    return (
      <div className="point-map__empty">
        <p>Нет пунктов с координатами для отображения на карте.</p>
      </div>
    );
  }

  const linkPoint = selectedPoint ?? firstPoint;

  const yandexMapsLink = `https://yandex.ru/maps/?text=${encodeURIComponent(
    `${linkPoint.name}, ${linkPoint.city ? `${linkPoint.city}, ` : ''}${linkPoint.address}`,
  )}`;

  return (
    <div className="point-map">
      {/* Контейнер Яндекс Карты */}
      <div
        ref={mapContainerRef}
        className="point-map__container"
      />

      {/* Загрузка */}
      {mapStatus === 'loading' && (
        <div className="point-map__overlay" role="status">
          <span className="point-map__loader" />
          <p>Загружаем Яндекс Карты...</p>
        </div>
      )}

      {/* Отсутствует API-ключ */}
      {mapStatus === 'missing-key' && (
        <div className="point-map__overlay">
          <p>
            Не найден API-ключ Яндекс Карт.
            Проверь переменную VITE_YANDEX_MAPS_API_KEY в .env.local.
          </p>
        </div>
      )}

      {/* Ошибка загрузки */}
      {mapStatus === 'error' && (
        <div className="point-map__overlay point-map__overlay--error">
          <p>Не удалось загрузить Яндекс Карты.</p>
          <p>{mapError}</p>
          <p>
            Проверь API-ключ и ограничения по HTTP Referer.
          </p>
        </div>
      )}

      {/* Карточка выбранного пункта */}
      {selectedPoint && mapStatus === 'ready' && (
        <div
          className="point-map__card"
          role="dialog"
          aria-label={`Информация о пункте ${selectedPoint.name}`}
        >
          <button
            type="button"
            className="point-map__card-close"
            aria-label="Закрыть карточку"
            onClick={() => setSelectedPointId(null)}
          >
            ×
          </button>

          <h3>{selectedPoint.name}</h3>

          <div className="point-map__card-content">
            <p>
              <strong>Адрес:</strong>{' '}
              {selectedPoint.city
                ? `${selectedPoint.city}, ${selectedPoint.address}`
                : selectedPoint.address}
            </p>

            {selectedPoint.description && (
              <p>{selectedPoint.description}</p>
            )}

            {selectedPoint.workingHours && (
              <p>
                <strong>График работы:</strong>{' '}
                {selectedPoint.workingHours}
              </p>
            )}

            {selectedPoint.phone && (
              <p>
                <strong>Телефон:</strong>{' '}
                <a href={`tel:${selectedPoint.phone}`}>
                  {selectedPoint.phone}
                </a>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Переход в Яндекс Карты */}
      {mapStatus === 'ready' && (
        <a
          className="point-map__external-link"
          href={yandexMapsLink}
          target="_blank"
          rel="noopener noreferrer"
        >
          Открыть в Картах
        </a>
      )}
    </div>
  );
}
