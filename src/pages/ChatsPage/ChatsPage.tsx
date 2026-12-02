import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Alert, Button, TextField } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';

import {
  getChats,
  getMessages,
  sendMessage,
  type Chat,
  type ChatMessage,
} from '../../entities/chat/api.ts';
import { useChatSocket } from '../../entities/chat/useChatSocket.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { getErrorMessage } from '../../shared/api/http.ts';

import './ChatsPage.css';

function formatTime(value: string) {
  const date = new Date(value);
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  return sameDay
    ? date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function Dialog({ chat, userId }: { chat: Chat; userId: number }) {
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const messages = useQuery({
    queryKey: ['chat-messages', chat.id],
    queryFn: () => getMessages(chat.id),
  });

  const send = useMutation({
    mutationFn: (value: string) => sendMessage(chat.id, value),
    onSuccess: (message) => {
      setText('');
      queryClient.setQueryData<ChatMessage[]>(['chat-messages', chat.id], (current) =>
        current && !current.some((item) => item.id === message.id) ? [...current, message] : current,
      );
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.data?.length]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (value && !send.isPending) {
      send.mutate(value);
    }
  };

  return (
    <div className="chat-dialog">
      <header className="chat-dialog__header">
        <span className="chat-avatar">{chat.partner_name.slice(0, 1).toUpperCase()}</span>
        <div>
          <strong>{chat.partner_name}</strong>
          <Link to={`/listings/${chat.listing_id}`} className="chat-dialog__listing">
            Открыть объявление
          </Link>
        </div>
      </header>

      <div className="chat-dialog__messages">
        {messages.isPending && <p className="chat-muted">Загружаем сообщения...</p>}
        {messages.isError && <Alert severity="error">{getErrorMessage(messages.error)}</Alert>}
        {messages.data?.length === 0 && (
          <p className="chat-muted">Сообщений пока нет. Договоритесь о месте и времени передачи.</p>
        )}
        {messages.data?.map((message) => (
          <div
            key={message.id}
            className={message.sender_id === userId ? 'chat-message chat-message--mine' : 'chat-message'}
          >
            <span className="chat-message__text">{message.text}</span>
            <span className="chat-message__time">{formatTime(message.created_at)}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form className="chat-dialog__form" onSubmit={handleSubmit}>
        <TextField
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Сообщение..."
          size="small"
          fullWidth
          multiline
          maxRows={4}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              handleSubmit(event);
            }
          }}
        />
        <Button type="submit" variant="contained" disabled={!text.trim() || send.isPending}>
          Отправить
        </Button>
      </form>
      {send.isError && <Alert severity="error">{getErrorMessage(send.error)}</Alert>}
    </div>
  );
}

export function ChatsPage() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const connected = useChatSocket(Boolean(user));

  const chats = useQuery({ queryKey: ['chats'], queryFn: getChats });
  const activeChat = chats.data?.find((chat) => String(chat.id) === id);

  if (!user) {
    return null;
  }

  return (
    <section className="chats-page">
      <aside className={activeChat ? 'chats-list chats-list--hidden-mobile' : 'chats-list'}>
        <div className="chats-list__heading">
          <h1>Сообщения</h1>
          <span className={connected ? 'chats-status chats-status--online' : 'chats-status'}>
            {connected ? 'онлайн' : 'подключаемся...'}
          </span>
        </div>

        {chats.isPending && <p className="chat-muted">Загружаем...</p>}
        {chats.isError && <Alert severity="error">{getErrorMessage(chats.error)}</Alert>}
        {chats.data?.length === 0 && (
          <p className="chat-muted">
            Диалогов пока нет. Откройте объявление в <Link to="/listings">каталоге</Link> и нажмите
            «Написать владельцу».
          </p>
        )}

        {chats.data?.map((chat) => (
          <button
            key={chat.id}
            type="button"
            className={chat.id === activeChat?.id ? 'chats-item chats-item--active' : 'chats-item'}
            onClick={() => navigate(`/chats/${chat.id}`)}
          >
            <span className="chat-avatar">{chat.partner_name.slice(0, 1).toUpperCase()}</span>
            <span className="chats-item__body">
              <strong>{chat.partner_name}</strong>
              <span className="chats-item__last">{chat.last_message || 'Нет сообщений'}</span>
            </span>
          </button>
        ))}
      </aside>

      <div className={activeChat ? 'chats-main' : 'chats-main chats-main--hidden-mobile'}>
        {activeChat ? (
          <>
            <Link to="/chats" className="chats-back">← Все диалоги</Link>
            <Dialog key={activeChat.id} chat={activeChat} userId={user.id} />
          </>
        ) : (
          <div className="chats-empty">Выберите диалог слева</div>
        )}
      </div>
    </section>
  );
}
