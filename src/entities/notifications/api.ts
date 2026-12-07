/** Уведомления (колокольчик в шапке): GET /me/notifications */
import { http } from '../../shared/api/http.ts';

export interface AppNotification {
  id: number;
  kind: 'moderation' | 'exchange' | 'complaint' | 'point';
  text: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationsInfo {
  unread: number;
  items: AppNotification[];
}

export async function getNotifications(): Promise<NotificationsInfo> {
  return (await http.get<NotificationsInfo>('/me/notifications')).data;
}

export async function markNotificationsRead(): Promise<NotificationsInfo> {
  return (await http.post<NotificationsInfo>('/me/notifications/read')).data;
}
