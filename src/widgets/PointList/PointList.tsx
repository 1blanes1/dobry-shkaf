
import { useEffect, useState } from 'react';

import type { CollectionPoint } from '../../entities/collection-point/types.ts';
import { isPointOpen } from '../../entities/collection-point/model/isPointOpen.ts';
import { usePointFavorites } from '../../entities/collection-point/model/usePointFavorites.ts';

import { PointCard } from './PointCard/PointCard.tsx';

import './PointList.css';

interface PointListProps {
  points: CollectionPoint[];
  onPointSelect: (pointId: string) => void;
}

export function PointList({ points, onPointSelect }: PointListProps) {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  const {
    isFavorite,
    toggleFavorite,
  } = usePointFavorites();

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 60_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <div className="points-list">
      {points.map((point) => (
        <PointCard
          key={point.id}
          point={point}
          isOpen={isPointOpen(point.workingHours, currentTime)}
          isFavorite={isFavorite(point.id)}
          onToggleFavorite={toggleFavorite}
          onSelect={onPointSelect}
        />
      ))}
    </div>
  );
}
