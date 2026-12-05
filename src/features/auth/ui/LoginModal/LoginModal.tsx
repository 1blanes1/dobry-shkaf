
import { useState } from 'react';

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
} from '@mui/material';

import { startVkLogin } from '../../api/vkId.ts';

import './LoginModal.css';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
}

export function LoginModal({
  open,
  onClose,
}: LoginModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    setIsLoading(true);

    try {
      await startVkLogin();
    } catch (loginError) {
      console.error('VK ID authorization error:', loginError);

      setError(
        'Не удалось начать авторизацию через ВКонтакте. Попробуйте ещё раз.',
      );

      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (isLoading) {
      return;
    }

    setError('');
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      className="vk-login-dialog"
      maxWidth={false}
      aria-labelledby="vk-login-title"
    >
      <div className="vk-login-dialog__header">
        <div className="vk-login-dialog__featured-icon">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M10 17L15 12L10 7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <path
              d="M15 12H3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />

            <path
              d="M12 3H19C20.1 3 21 3.9 21 5V19C21 20.1 20.1 21 19 21H12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="vk-login-dialog__heading">
          <h2 id="vk-login-title">
            Вход или регистрация
          </h2>

          <p>
            Продолжите с помощью ВКонтакте
          </p>
        </div>

        <IconButton
          className="vk-login-dialog__close"
          onClick={handleClose}
          disabled={isLoading}
          aria-label="Закрыть окно"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6 6L18 18M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </IconButton>
      </div>

      <DialogContent className="vk-login-dialog__content">
        <p className="vk-login-dialog__description">
          Авторизуйтесь через VK ID, чтобы пользоваться
          возможностями «Доброго Шкафа».
        </p>

        {error && (
          <Alert severity="error">
            {error}
          </Alert>
        )}
      </DialogContent>

      <DialogActions className="vk-login-dialog__actions">
        <Button
          variant="contained"
          fullWidth
          disabled={isLoading}
          onClick={handleLogin}
          className="vk-login-dialog__button"
        >
          <span className="vk-login-dialog__vk-icon">
            VK
          </span>

          {isLoading
            ? 'Переход к VK ID...'
            : 'Войти через ВКонтакте'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
