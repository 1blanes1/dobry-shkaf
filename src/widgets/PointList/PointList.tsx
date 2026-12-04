
import { useEffect, useState } from 'react';

import type { CollectionPoint } from '../../entities/collection-point/types.ts';
import { isPointOpen } from '../../entities/collection-point/lib/isPointOpen.ts';

import { PointCard } from './PointCard/PointCard.tsx';

import './PointList.css';

interface PointListProps {
  points: CollectionPoint[];
  onPointSelect: (pointId: string) => void;
}

const FAVORITES_STORAGE_KEY = 'dobry-shkaf:favorite-point-ids';

function getSavedFavorites(): string[] {
  try {
    const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);

    if (!saved) {
      return [];
    }

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (id): id is string => typeof id === 'string',
    );
  } catch {
    return [];
  }
}

export function PointList({ points, onPointSelect }: PointListProps) {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  const [favoritePointIds, setFavoritePointIds] =
    useState<string[]>(getSavedFavorites);

  // Обновляем время каждую минуту.
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 60_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  // Сохраняем избранное в localStorage.
  useEffect(() => {
    try {
      localStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(favoritePointIds),
      );
    } catch {
      // Продолжаем работу, даже если хранилище недоступно.
    }
  }, [favoritePointIds]);

  const handleToggleFavorite = (pointId: string) => {
    setFavoritePointIds((current) =>
      current.includes(pointId)
        ? current.filter((id) => id !== pointId)
        : [...current, pointId],
    );
  };

  return (
    <div className="points-list">
      {points.map((point) => (
        <PointCard
          key={point.id}
          point={point}
          isOpen={isPointOpen(point.workingHours, currentTime)}
          isFavorite={favoritePointIds.includes(point.id)}
          onToggleFavorite={handleToggleFavorite}
          onSelect={onPointSelect}
        />
      ))}
    </div>
  );
}
