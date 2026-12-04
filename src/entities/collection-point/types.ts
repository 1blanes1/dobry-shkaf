export type PointExchangeType = 'free' | 'points' | 'barter';

export interface CollectionPoint {
  id: string;
  name: string;
  city?: string;
  address: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  categories?: string[];
  exchangeTypes?: PointExchangeType[];
  workingHours?: string;
  phone?: string;
  email?: string;
}