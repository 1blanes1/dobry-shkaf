import { useState, type FormEvent } from 'react';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { login } from '../../entities/session/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { VkLoginButton } from '../../features/vk-auth/VkLoginButton.tsx';
import { getErrorMessage } from '../../shared/api/http.ts';
import { normalizePhone, safeNext } from './authHelpers.ts';

import './AuthPage.css';

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));

  const [phone, setPhone] = useState('+7');
  const [password, setPassword] = useState('');

  const mutation = useMutation({
    mutationFn: () => login({ phone: normalizePhone(phone), password }),
    onSuccess: (result) => {
      signIn(result);
      navigate(next, { replace: true });
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate();
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <h1>Вход</h1>
        <p className="auth-card__subtitle">
          Войдите, чтобы создавать объявления и забирать вещи.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <Stack spacing={2}>
            <TextField
              label="Номер телефона"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+79001234567"
              fullWidth
              required
            />

            <TextField
              label="Пароль"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              fullWidth
              required
            />

            {mutation.isError && (
              <Alert severity="error">
                {getErrorMessage(mutation.error)}
              </Alert>
            )}

            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Входим...' : 'Войти'}
            </Button>
          </Stack>
        </form>
        <VkLoginButton next={next} />

        <p className="auth-card__switch">
          Нет аккаунта?{' '}
          <Link to={`/register?next=${encodeURIComponent(next)}`}>
            Зарегистрироваться
          </Link>
        </p>
      </div>
    </section>
  );
}
