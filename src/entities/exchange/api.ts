import { http } from '../../shared/api/http.ts';

export type ExchangeStatus = 'in_progress' | 'completed' | 'cancelled';

/** Обмен по объявлению (docs/openapi.yaml, схема Exchange). Брони нет. */
export interface Exchange {
  id: number;
  listing_id: number;
  listing_title: string;
  giver_id: number;
  giver_name: string;
  receiver_id: number;
  receiver_name: string;
  status: ExchangeStatus;
  confirmed_by_giver: boolean;
  confirmed_by_receiver: boolean;
  price_points: number | null;
  created_at: string;
}

/** «Хочу забрать»: создаёт обмен (или возвращает уже открытый) */
export async function startExchange(listingId: string): Promise<Exchange> {
  const response = await http.post<Exchange>(
    `/listings/${listingId}/exchanges`,
  );
  return response.data;
}

export async function getMyExchanges(): Promise<Exchange[]> {
  const response = await http.get<Exchange[]>('/me/exchanges');
  return response.data;
}

export async function confirmExchange(id: number): Promise<Exchange> {
  const response = await http.post<Exchange>(`/exchanges/${id}/confirm`);
  return response.data;
}

export async function cancelExchange(id: number): Promise<Exchange> {
  const response = await http.post<Exchange>(`/exchanges/${id}/cancel`);
  return response.data;
}
