import { useState } from 'react';
import { Alert, Button } from '@mui/material';

import { isVkConfigured, startVkLogin } from './vkId.ts';

function VkLogo() {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#0077FF" />
      <path
        fill="#fff"
        d="M25.5 34.6c-10.9 0-17.1-7.5-17.4-19.9h5.5c.2 9.1 4.2 13 7.4 13.8V14.7h5.2v7.9c3.2-.3 6.5-3.9 7.6-7.9H39c-.9 4.8-4.4 8.4-6.9 9.9 2.5 1.2 6.6 4.3 8.1 10H34.5c-1.2-3.8-4.2-6.7-8.2-7.1v7.1h-.8Z"
      />
    </svg>
  );
}

/** Кнопка «Войти через VK ID». Если приложение VK не настроено, кнопка не показывается */
export function VkLoginButton({ next }: { next: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!isVkConfigured) return null;

  const handleClick = async () => {
    setError(null);
    setPending(true);
    try {
      await startVkLogin(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось открыть VK ID');
      setPending(false);
    }
  };

  return (
    <>
      <div className="auth-card__divider">
        <span>или</span>
      </div>
      <Button
        variant="outlined"
        size="large"
        fullWidth
        startIcon={<VkLogo />}
        onClick={handleClick}
        disabled={pending}
        sx={{ borderColor: '#0077FF', color: '#0077FF' }}
      >
        {pending ? 'Открываем VK ID...' : 'Войти через VK ID'}
      </Button>
      {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
      <p className="auth-card__note">Входя через VK, вы соглашаетесь на обработку персональных данных.</p>
    </>
  );
}
