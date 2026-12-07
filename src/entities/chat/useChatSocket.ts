import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { TeamMessage } from '../point-work/api.ts';
import { chatSocketUrl, type ChatMessage, type MessageNewEvent } from './api.ts';

/** Событие WebSocket: новое сообщение в чате команды пункта */
interface TeamMessageEvent {
  type: 'team.message';
  point_id: number;
  message: TeamMessage;
}

const RECONNECT_DELAY_MS = 3000;

/**
 * Держит WebSocket /ws/chat/ открытым, пока пользователь на странице чатов.
 * Новое сообщение сразу добавляется в историю диалога; после обрыва связи
 * история и список диалогов перезапрашиваются (как в контракте API).
 */
export function useChatSocket(enabled: boolean) {
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let socket: WebSocket | null = null;
    let reconnectTimer: number | undefined;
    let stopped = false;
    let wasConnected = false;

    const connect = () => {
      const url = chatSocketUrl();
      if (!url || stopped) {
        return;
      }

      socket = new WebSocket(url);

      socket.onopen = () => {
        setConnected(true);
        if (wasConnected) {
          // Пока связи не было, могли прийти сообщения — забираем историю заново
          queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
          queryClient.invalidateQueries({ queryKey: ['chats'] });
          queryClient.invalidateQueries({ queryKey: ['team-chat'] });
        }
        wasConnected = true;
      };

      socket.onmessage = (event) => {
        let data: MessageNewEvent | TeamMessageEvent;
        try {
          data = JSON.parse(event.data);
        } catch {
          return;
        }
        if (data.type === 'team.message') {
          const { point_id: pointId, message } = data;
          queryClient.setQueryData<TeamMessage[]>(['team-chat', pointId], (current) => {
            if (!current) return current;
            if (current.some((item) => item.id === message.id)) return current;
            return [...current, message];
          });
          return;
        }
        if (data.type !== 'message.new') {
          return;
        }

        queryClient.setQueryData<ChatMessage[]>(['chat-messages', data.chat_id], (current) => {
          if (!current) return current;
          if (current.some((message) => message.id === data.message.id)) return current;
          return [...current, data.message];
        });
        queryClient.invalidateQueries({ queryKey: ['chats'] });
      };

      socket.onclose = () => {
        setConnected(false);
        if (!stopped) {
          reconnectTimer = window.setTimeout(connect, RECONNECT_DELAY_MS);
        }
      };
    };

    connect();

    return () => {
      stopped = true;
      window.clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [enabled, queryClient]);

  return connected;
}
