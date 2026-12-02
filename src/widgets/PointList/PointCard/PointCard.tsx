import { Card, CardContent, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

import type { CollectionPoint } from '../../../entities/collection-point/types.ts';

import './PointCard.css';

interface PointCardProps {
  point: CollectionPoint;
}

export function PointCard({ point }: PointCardProps) {
  return (
    <Card
      component={Link}
      to={`/points/${point.id}`}
      className="point-card"
      elevation={0}
    >
      <CardContent className="point-card__content">
        <div className="point-card__header">
          <Typography
            component="h3"
            className="point-card__title"
          >
            {point.name}
          </Typography>
        </div>

        <div className="point-card__info">
          <Typography className="point-card__value">
            {point.city ? `${point.city}, ${point.address}` : point.address}
          </Typography>

          {point.workingHours && (
            <Typography className="point-card__value">
              {point.workingHours}
            </Typography>
          )}
        </div>
      </CardContent>
    </Card>
  );
}