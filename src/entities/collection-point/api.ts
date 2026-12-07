import { http } from '../../shared/api/http.ts';
import type { CollectionPoint, PointExchangeType } from './types.ts';

/** Пункт в том виде, как его отдаёт сервер (docs/openapi.yaml, схема Point) */
interface ApiPoint {
  id: number;
  name: string;
  city?: string;
  address: string;
  description?: string;
  phone?: string;
  latitude: number;
  longitude: number;
  work_hours?: string;
  has_ramp?: boolean;
  has_parking?: boolean;
  exchange_formats?: string[];
  categories?: string[];
}

const SUPPORTED_EXCHANGE_TYPES: PointExchangeType[] = ['free', 'points', 'barter'];

function fromApi(point: ApiPoint): CollectionPoint {
  return {
    id: String(point.id),
    name: point.name,
    city: point.city || undefined,
    address: point.address,
    description: point.description || undefined,
    latitude: point.latitude,
    longitude: point.longitude,
    categories: point.categories ?? [],
    exchangeTypes: (point.exchange_formats ?? []).filter(
      (format): format is PointExchangeType =>
        SUPPORTED_EXCHANGE_TYPES.includes(format as PointExchangeType),
    ),
    workingHours: point.work_hours || undefined,
    phone: point.phone || undefined,
    hasRamp: point.has_ramp,
    hasParking: point.has_parking,
    allFormats: point.exchange_formats ?? [],
  };
}

export async function getPoints(): Promise<CollectionPoint[]> {
  const response = await http.get<ApiPoint[]>('/points');
  return response.data.map(fromApi);
}

export async function getPointById(
  id: string,
): Promise<CollectionPoint> {
  const response = await http.get<ApiPoint>(`/points/${id}`);
  return fromApi(response.data);
}
