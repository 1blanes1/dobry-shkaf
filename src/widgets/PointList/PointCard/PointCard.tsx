
import { useEffect, useId, useRef, useState } from 'react';

import { Card, Typography } from '@mui/material';

import type {
  CollectionPoint,
  PointExchangeType,
} from '../../../entities/collection-point/types.ts';

import './PointCard.css';

interface PointCardProps {
  point: CollectionPoint;
  isOpen: boolean;
  isFavorite: boolean;
  onToggleFavorite: (pointId: string) => void;
  onSelect: (pointId: string) => void;
}

interface ExpandableTextProps {
  value: string;
  maxLines: 1 | 2;
}

const exchangeTypeLabels: Record<PointExchangeType, string> = {
  free: 'Бесплатно',
  points: 'Баллы',
  barter: 'Обмен',
};

// Компонент текста с возможностью просмотра полного содержимого

function ExpandableText({
  value,
  maxLines,
}: ExpandableTextProps) {
  const textRef = useRef<HTMLSpanElement>(null);
  const popoverId = useId();

  const [isOverflowing, setIsOverflowing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const element = textRef.current;

    if (!element) {
      return;
    }

    const checkOverflow = () => {
      const hasOverflow =
        element.scrollHeight > element.clientHeight + 1 ||
        element.scrollWidth > element.clientWidth + 1;

      setIsOverflowing((current) =>
        current === hasOverflow ? current : hasOverflow,
      );

      if (!hasOverflow) {
        setIsExpanded(false);
      }
    };

    const observer = new ResizeObserver(checkOverflow);

    observer.observe(element);

    const frameId = window.requestAnimationFrame(checkOverflow);

    return () => {
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [value, maxLines]);

  return (
    <span
      className={`point-card__expandable point-card__expandable--${maxLines}-lines`}
    >
      <span
        ref={textRef}
        className={`point-card__expandable-text point-card__expandable-text--${maxLines}-lines`}
      >
        {value}
      </span>

      {isOverflowing && (
        <>
          {/* Отдельное некликабельное многоточие */}
          <span
            className="point-card__expandable-ellipsis"
            aria-hidden="true"
          >
            ...
          </span>

          {/* Кнопка просмотра полного текста */}
          <button
            type="button"
            className="point-card__expandable-toggle"
            aria-expanded={isExpanded}
            aria-controls={popoverId}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();

              setIsExpanded((current) => !current);
            }}
          >
            {isExpanded ? 'Свернуть' : 'Ещё'}
          </button>
        </>
      )}

      {isExpanded && (
        <span
          id={popoverId}
          className="point-card__expandable-popover"
          role="dialog"
          aria-label="Полный текст"
        >
          <span className="point-card__expandable-popover-text">
            {value}
          </span>

          <button
            type="button"
            className="point-card__expandable-close"
            aria-label="Закрыть полный текст"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();

              setIsExpanded(false);
            }}
          >
            ×
          </button>
        </span>
      )}
    </span>
  );
}

export function PointCard({
  point,
  isOpen,
  isFavorite,
  onToggleFavorite,
  onSelect,
}: PointCardProps) {
  const exchangeFormats =
    point.exchangeTypes
      ?.map((type) => exchangeTypeLabels[type])
      .join(' · ') || 'Формат не указан';

  return (
    <Card
      component="article"
      className="point-card"
      elevation={0}
    >
      {/* Ссылка на страницу пункта */}
      <button
        type="button"
        className="point-card__link"
        onClick={() => onSelect(point.id)}
        aria-label={`Показать пункт «${point.name}» на карте`}
      />

      <div className="point-card__content">
        {/* Название, формат обмена и статус */}
        <div className="point-card__header">
          <div className="point-card__heading">
            <Typography
              component="h3"
              className="point-card__title"
            >
              <ExpandableText
                value={point.name}
                maxLines={1}
              />
            </Typography>

            <Typography
              component="p"
              className="point-card__exchange"
            >
              <ExpandableText
                value={exchangeFormats}
                maxLines={1}
              />
            </Typography>
          </div>

          <div
            className={`point-card__status ${
              isOpen
                ? 'point-card__status--open'
                : 'point-card__status--closed'
            }`}
          >
            <span className="point-card__status-dot" />

            <span>{isOpen ? 'Открыт' : 'Закрыт'}</span>
          </div>
        </div>

        {/* Адрес и график работы */}
        <div className="point-card__footer">
          <div className="point-card__info">
            <Typography
              component="p"
              className="point-card__value point-card__address"
            >
              <ExpandableText
                value={point.address}
                maxLines={2}
              />
            </Typography>

            {point.workingHours && (
              <Typography
                component="p"
                className="point-card__value point-card__working-hours"
              >
                <ExpandableText
                  value={point.workingHours}
                  maxLines={1}
                />
              </Typography>
            )}
          </div>
        </div>
      </div>

      {/* Избранное */}
      <button
        type="button"
        className={`point-card__favorite ${
          isFavorite ? 'point-card__favorite--active' : ''
        }`}
        onClick={() => onToggleFavorite(point.id)}
        aria-label={
          isFavorite
            ? `Убрать пункт «${point.name}» из избранного`
            : `Добавить пункт «${point.name}» в избранное`
        }
        aria-pressed={isFavorite}
        title={isFavorite ? 'Убрать из избранного' : 'В избранное'}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"
            fill={isFavorite ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </Card>
  );
}
