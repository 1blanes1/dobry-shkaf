import { useEffect, useRef, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { loginWithVk } from '../../entities/session/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { getErrorMessage } from '../../shared/api/http.ts';
import { clearVkCallback, exchangeVkCode, readVkCallback, takeVkNext } from './vkId.ts';

/** Обрабатывает возврат с VK ID (?code=…&device_id=…) на любой странице сайта */
export function VkCallbackHandler() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const handled = useRef(false);
  const [callback] = useState(readVkCallback);
  const [error, setError] = useState<string | null>(() => (callback && 'error' in callback ? callback.error : null));
  const [busy, setBusy] = useState(() => Boolean(callback && !('error' in callback)));

  useEffect(() => {
    if (!callback || handled.current) return;
    handled.current = true;
    clearVkCallback();
    if ('error' in callback) return;

    exchangeVkCode(callback.code, callback.deviceId)
      .then(loginWithVk)
      .then((result) => {
        signIn(result);
        navigate(takeVkNext(), { replace: true });
      })
      .catch((reason) => setError(getErrorMessage(reason)))
      .finally(() => setBusy(false));
  }, [callback, navigate, signIn]);

  return (
    <>
      <Snackbar open={busy} message="Входим через ВКонтакте..." anchorOrigin={{ vertical: 'top', horizontal: 'center' }} />
      <Snackbar
        open={Boolean(error)}
        autoHideDuration={8000}
        onClose={() => setError(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity="error" onClose={() => setError(null)}>
          Не удалось войти через VK: {error}
        </Alert>
      </Snackbar>
    </>
  );
}
