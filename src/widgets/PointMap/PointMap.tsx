
import { useEffect, useMemo, useRef, useState } from 'react';

import type { CollectionPoint, PointExchangeType } from '../../entities/collection-point/types.ts';
import { listingCategoryOptions } from '../../entities/listing/constants.ts';

import './PointMap.css';

interface PointMapProps {
  points: CollectionPoint[];
  initialSelectedPointId: string | null;
  onInitialSelectionHandled: () => void;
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

interface YandexProjection {
  toGlobalPixels(
    coordinates: Coordinates,
    zoom: number,
  ): number[];
}

interface YandexOptionManager {
  get(name: string): unknown;
}

interface YandexMapContainer {
  getSize(): number[];
}

interface YandexMap {
  geoObjects: YandexGeoObjects;
  events: YandexEventManager;
  options: YandexOptionManager;
  container: YandexMapContainer;

  getGlobalPixelCenter(): number[];
  getZoom(): number;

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

const exchangeTypeLabels: Record<PointExchangeType, string> = {
  free: 'Бесплатно',
  points: 'Баллы',
  barter: 'Обмен',
};

interface ExpandableInfoRowProps {
  label?: string;
  value: string;
  maxLines: 1 | 2;
  variant?: 'normal' | 'highlight';
  href?: string;
}

function ExpandableInfoRow({
  label,
  value,
  maxLines,
  variant = 'normal',
  href,
}: ExpandableInfoRowProps) {
  const textRef = useRef<HTMLSpanElement>(null);

  const [isOverflowing, setIsOverflowing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // Проверяем, помещается ли текст в отведённое место
  useEffect(() => {
    const element = textRef.current;

    if (!element) {
      return;
    }

    const checkOverflow = () => {
      setIsOverflowing(
        element.scrollHeight > element.clientHeight + 1 ||
        element.scrollWidth > element.clientWidth + 1,
      );
    };

    checkOverflow();

    const observer = new ResizeObserver(checkOverflow);
    observer.observe(element);

    return () => observer.disconnect();
  }, [value, label, maxLines]);

  const content = (
    <>
      {label && <strong>{label}</strong>}
      {label && ' '}
      {href ? (
        <a href={href}>{value}</a>
      ) : (
        value
      )}
    </>
  );

  return (
    <div
      className={`point-map__card-info-row point-map__card-info-row--${variant} point-map__card-info-row--${maxLines}-lines`}
    >
      <span
        ref={textRef}
        className="point-map__card-info-text"
        style={{ WebkitLineClamp: maxLines }}
      >
        {content}
      </span>

      {isOverflowing && (
        <button
          type="button"
          className="point-map__card-info-toggle"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((current) => !current)}
        >
          {isExpanded ? 'Свернуть' : 'Ещё'}
        </button>
      )}

      {isExpanded && (
        <div className="point-map__card-info-popover">
          <div className="point-map__card-info-popover-content">
            {content}
          </div>

          <button
            type="button"
            className="point-map__card-info-popover-close"
            onClick={() => setIsExpanded(false)}
            aria-label="Закрыть полный текст"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}


export function PointMap({
  points,
  initialSelectedPointId,
  onInitialSelectionHandled,
}: PointMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // Текущий выбранный пункт
  const selectedPointRef = useRef<PointWithCoordinates | null>(null);

  // Запоминаем первоначальный выбор до завершения инициализации карты
  const initialSelectedPointIdRef = useRef(initialSelectedPointId);

  // Положение карточки относительно контейнера карты
  const [cardPosition, setCardPosition] = useState<{
    left: number;
    top: number;
  } | null>(null);

  const [mapStatus, setMapStatus] = useState<MapStatus>(
    apiKey ? 'loading' : 'missing-key',
  );

  const [mapError, setMapError] = useState('');

  const [selection, setSelection] = useState<{
    pointId: string;
    points: PointWithCoordinates[];
  } | null>(null);

  const pointsWithCoordinates = useMemo(
    () => points.filter(hasCoordinates),
    [points],
  );

  const firstPoint = pointsWithCoordinates[0];

  // Выбор действителен только для текущего набора пунктов.
  const selectedPointId =
    selection?.points === pointsWithCoordinates
      ? selection.pointId
      : null;

  const selectedPoint = selectedPointId
    ? pointsWithCoordinates.find(
        (point) => point.id === selectedPointId,
      )
    : undefined;

  // Сбрасываем ссылку на выбранный пункт,
  // если изменился набор результатов фильтрации.
  useEffect(() => {
    if (selection && selection.points !== pointsWithCoordinates) {
      selectedPointRef.current = null;
    }
  }, [selection, pointsWithCoordinates]);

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

        // Позиционирование карточки непосредственно под маркером
        const updateCardPosition = () => {
          const selected = selectedPointRef.current;

          if (!selected || !map) {
            return;
          }

          const zoom = map.getZoom();

          const projection = map.options.get(
            'projection',
          ) as YandexProjection;

          if (!projection) {
            return;
          }

          // Географические координаты маркера переводим
          // в глобальные пиксельные координаты карты
          const pointPixels = projection.toGlobalPixels(
            [selected.latitude, selected.longitude],
            zoom,
          );

          const centerPixels = map.getGlobalPixelCenter();
          const mapSize = map.container.getSize();

          const markerX =
            pointPixels[0] - centerPixels[0] + mapSize[0] / 2;

          const markerY =
            pointPixels[1] - centerPixels[1] + mapSize[1] / 2;

          // Ограничиваем положение карточки по горизонтали
          const cardWidth = Math.min(466, mapSize[0] - 24);

          const minLeft = 12 + cardWidth / 2;
          const maxLeft = mapSize[0] - 12 - cardWidth / 2;

          const left = Math.min(
            Math.max(markerX, minLeft),
            maxLeft,
          );

          setCardPosition({
            left,
            top: markerY + 18,
          });
        };

        // Проверяем, нужно ли открыть пункт, выбранный в списке
        const requestedPointId = initialSelectedPointIdRef.current;

        const requestedPoint = requestedPointId
          ? pointsWithCoordinates.find(
              (point) => point.id === requestedPointId,
            )
          : undefined;

        // Первоначальный выбор обрабатывается только один раз
        if (requestedPointId) {
          initialSelectedPointIdRef.current = null;
        }

        // Закрепляем выбранный пункт за информационной карточкой
        if (requestedPoint) {
          selectedPointRef.current = requestedPoint;

          setSelection({
            pointId: requestedPoint.id,
            points: pointsWithCoordinates,
          });
        }

        // Обновляем положение карточки при движении карты,
        // масштабировании и изменении размеров контейнера
        map.events.add('boundschange', updateCardPosition);
        map.events.add('sizechange', updateCardPosition);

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

            // Закрепляем карточку за выбранным пунктом
            selectedPointRef.current = point;

            setSelection({
              pointId: point.id,
              points: pointsWithCoordinates,
            });

            // Сбрасываем старую позицию карточки.
            setCardPosition(null);

            // Рассчитываем положение карточки под маркером
            // без перемещения камеры.
            window.requestAnimationFrame(updateCardPosition);
          });

          map?.geoObjects.add(placemark);
        });

        if (!cancelled) {
          setMapStatus('ready');

          // Сообщаем странице, что первоначальный выбор обработан
          if (requestedPointId) {
            onInitialSelectionHandled();
          }

          // Открываем карточку под выбранным маркером
          if (requestedPoint) {
            window.requestAnimationFrame(updateCardPosition);
          }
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
      }, [
        firstPoint,
        pointsWithCoordinates,
        onInitialSelectionHandled,
      ]);

  // Если координат нет
  if (!firstPoint) {
    return (
      <div className="point-map__empty">
        <p>Нет пунктов с координатами для отображения на карте.</p>
      </div>
    );
  }

  const selectedExchangeLabel =
    selectedPoint?.exchangeTypes?.length
      ? selectedPoint.exchangeTypes
          .map((type) => exchangeTypeLabels[type])
          .join(' / ')
      : 'Не указан';

  const selectedCategoryLabel =
    selectedPoint?.categories?.length
      ? selectedPoint.categories
          .map(
            (value) =>
              listingCategoryOptions.find(
                (category) => category.value === value,
              )?.label ?? value,
          )
          .join(', ')
      : 'Не указаны';

  const yandexMapsLink = selectedPoint
    ? `https://yandex.ru/maps/?text=${encodeURIComponent(
        `${selectedPoint.name}, ${selectedPoint.address}`,
      )}`
    : '';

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
      {selectedPoint && cardPosition && mapStatus === 'ready' && (
        <div
          className="point-map__card"
          role="dialog"
          aria-label={`Информация о пункте ${selectedPoint.name}`}
          style={{
            left: `${cardPosition.left}px`,
            top: `${cardPosition.top}px`,
          }}
        >
          {/* Заголовок и закрытие */}
          <div className="point-map__card-header">
            <h3>{selectedPoint.name}</h3>

            <button
              type="button"
              className="point-map__card-close"
              aria-label="Закрыть карточку"
              onClick={() => {
                selectedPointRef.current = null;
                setSelection(null);
                setCardPosition(null);
              }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M6 6L18 18M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          {/* Информация о пункте */}
          <div className="point-map__card-details">
            {/* Левая колонка */}
            <div className="point-map__card-column">
              <ExpandableInfoRow
                label="Формат:"
                value={selectedExchangeLabel}
                maxLines={2}
                variant="highlight"
              />

              <ExpandableInfoRow
                value={selectedPoint.address}
                maxLines={1}
              />

              {selectedPoint.phone && (
                <ExpandableInfoRow
                  label="Контакты:"
                  value={selectedPoint.phone}
                  href={`tel:${selectedPoint.phone}`}
                  maxLines={2}
                />
              )}
            </div>

            {/* Правая колонка */}
            <div className="point-map__card-column">
              <ExpandableInfoRow
                label="Категория вещей:"
                value={selectedCategoryLabel}
                maxLines={2}
                variant="highlight"
              />

              {selectedPoint.workingHours && (
                <ExpandableInfoRow
                  value={selectedPoint.workingHours}
                  maxLines={1}
                />
              )}

              {selectedPoint.email && (
                <ExpandableInfoRow
                  label="Email:"
                  value={selectedPoint.email}
                  maxLines={2}
                  href={`mailto:${selectedPoint.email}`}
                />
              )}
            </div>
          </div>

          {/* Кнопка перехода в Яндекс Карты */}
          <a
            className="point-map__card-button"
            href={yandexMapsLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            Открыть в Картах
          </a>
        </div>
      )}
    </div>
  );
}
