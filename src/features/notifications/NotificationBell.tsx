import { useState } from 'react';
import { Badge, Popover } from '@mui/material';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getNotifications, markNotificationsRead, type NotificationsInfo } from '../../entities/notifications/api.ts';

import './NotificationBell.css';

const POLL_MS = 30_000;

/** Колокольчик в шапке: число непрочитанных и последние уведомления */
export function NotificationBell() {
  const queryClient = useQueryClient();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const info = useQuery({ queryKey: ['notifications'], queryFn: getNotifications, refetchInterval: POLL_MS });
  const read = useMutation({
    mutationFn: markNotificationsRead,
    onSuccess: (data) => queryClient.setQueryData<NotificationsInfo>(['notifications'], data),
  });

  const unread = info.data?.unread ?? 0;
  const items = info.data?.items ?? [];

  const close = () => {
    setAnchor(null);
    if (unread > 0) read.mutate();
  };

  return (
    <>
      <button
        type="button"
        className="header-icon bell-button"
        title="Уведомления"
        aria-label={unread ? `Уведомления: ${unread} новых` : 'Уведомления'}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <Badge badgeContent={unread} color="error" max={99}>
          <NotificationsNoneRoundedIcon />
        </Badge>
      </button>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: 'bell-panel' } }}
      >
        <div className="bell-panel__head">Уведомления</div>
        {items.length === 0 && <p className="bell-panel__empty">Пока ничего нового.</p>}
        <ul className="bell-panel__list">
          {items.map((item) => (
            <li key={item.id} className={item.is_read ? undefined : 'bell-item--new'}>
              <span>{item.text}</span>
              <time>
                {new Date(item.created_at).toLocaleString('ru-RU', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </time>
            </li>
          ))}
        </ul>
      </Popover>
    </>
  );
}
