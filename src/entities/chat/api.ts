import { API_URL, getToken, http } from '../../shared/api/http.ts';

/** Диалог = пара «объявление — пользователь, который пишет владельцу» */
export interface Chat {
  id: number;
  listing_id: number;
  partner_name: string;
  last_message: string;
}

export interface ChatMessage {
  id: number;
  sender_id: number;
  text: string;
  created_at: string;
}

/** Событие WebSocket: новое сообщение в одном из моих диалогов */
export interface MessageNewEvent {
  type: 'message.new';
  chat_id: number;
  message: ChatMessage;
}

const HISTORY_SIZE = 100;

export async function getChats(): Promise<Chat[]> {
  const response = await http.get<Chat[]>('/chats');
  return response.data;
}

/** Открывает диалог с владельцем объявления (существующий или новый) */
export async function startChat(listingId: string | number): Promise<Chat> {
  const response = await http.post<Chat>('/chats', { listing_id: Number(listingId) });
  return response.data;
}

/** Последние сообщения диалога в хронологическом порядке */
export async function getMessages(chatId: number): Promise<ChatMessage[]> {
  const response = await http.get<ChatMessage[]>(`/chats/${chatId}/messages`, {
    params: { page_size: HISTORY_SIZE },
  });
  return [...response.data].reverse();
}

export async function sendMessage(chatId: number, text: string): Promise<ChatMessage> {
  const response = await http.post<ChatMessage>(`/chats/${chatId}/messages`, { text });
  return response.data;
}

/** ws://…/ws/chat/?token=… — на том же хосте, что и API */
export function chatSocketUrl(): string | null {
  const token = getToken();
  if (!token) {
    return null;
  }

  const api = new URL(API_URL, window.location.href);
  const protocol = api.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${api.host}/ws/chat/?token=${encodeURIComponent(token)}`;
}
