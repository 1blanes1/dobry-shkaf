import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Alert, Button, TextField } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useChatSocket } from '../../entities/chat/useChatSocket.ts';
import { getTeamMessages, sendTeamMessage, type TeamMessage } from '../../entities/point-work/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { getErrorMessage } from '../../shared/api/http.ts';

import './point-work.css';

/** Общий чат команды пункта: волонтёры и организаторы. Новые сообщения приходят по WebSocket */
export function TeamChat({ pointId, pointName }: { pointId: number; pointName: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const connected = useChatSocket(true);
  const [text, setText] = useState('');
  const bottom = useRef<HTMLDivElement>(null);

  const messages = useQuery({ queryKey: ['team-chat', pointId], queryFn: () => getTeamMessages(pointId) });

  const send = useMutation({
    mutationFn: () => sendTeamMessage(pointId, text.trim()),
    onSuccess: (message) => {
      setText('');
      queryClient.setQueryData<TeamMessage[]>(['team-chat', pointId], (current) =>
        !current || current.some((item) => item.id === message.id) ? current : [...current, message],
      );
    },
  });

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [messages.data?.length]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim()) send.mutate();
  };

  return (
    <div className="panel team-chat">
      <div className="team-chat__head">
        <h2>Команда «{pointName}»</h2>
        <span className="team-chat__status">{connected ? '● онлайн' : 'подключаемся...'}</span>
      </div>
      <div className="team-chat__messages">
        {messages.isError && <Alert severity="error">{getErrorMessage(messages.error)}</Alert>}
        {messages.isSuccess && messages.data.length === 0 && (
          <p className="panel-muted">Сообщений пока нет — напишите команде первым.</p>
        )}
        {(messages.data ?? []).map((message) => {
          const mine = message.sender_id === user?.id;
          return (
            <div key={message.id} className={mine ? 'team-msg team-msg--mine' : 'team-msg'}>
              {!mine && <span className="team-msg__author">{message.sender_name}</span>}
              <span className="team-msg__text">{message.text}</span>
              <span className="team-msg__time">
                {new Date(message.created_at).toLocaleString('ru-RU', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <form className="team-chat__form" onSubmit={handleSubmit}>
        <TextField
          fullWidth
          size="small"
          placeholder="Сообщение команде"
          value={text}
          onChange={(event) => setText(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 4000 } }}
        />
        <Button type="submit" variant="contained" disabled={!text.trim() || send.isPending}>
          Отправить
        </Button>
      </form>
      {send.isError && <Alert severity="error">{getErrorMessage(send.error)}</Alert>}
    </div>
  );
}
