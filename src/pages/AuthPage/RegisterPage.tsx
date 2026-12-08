import { useState, type FormEvent } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  FormControlLabel,
  Stack,
  TextField,
} from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { register } from '../../entities/session/api.ts';
import { useAuth } from '../../entities/session/AuthProvider.tsx';
import { VkLoginButton } from '../../features/vk-auth/VkLoginButton.tsx';
import { getErrorMessage } from '../../shared/api/http.ts';
import { normalizePhone, safeNext } from './authHelpers.ts';

import './AuthPage.css';

export function RegisterPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));

  const [firstName, setFirstName] = useState('');
  const [phone, setPhone] = useState('+7');
  const [password, setPassword] = useState('');
  const [agree, setAgree] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      register({
        first_name: firstName.trim(),
        phone: normalizePhone(phone),
        password,
        agree_personal_data: agree,
      }),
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
        <h1>Регистрация</h1>
        <p className="auth-card__subtitle">
          Аккаунт нужен, чтобы отдавать и забирать вещи и копить эко-баллы.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <Stack spacing={2}>
            <TextField
              label="Имя"
              autoComplete="given-name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              fullWidth
              required
            />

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
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              helperText="Не короче 8 символов, не только цифры"
              fullWidth
              required
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={agree}
                  onChange={(event) => setAgree(event.target.checked)}
                />
              }
              label="Согласен на обработку персональных данных"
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
              disabled={mutation.isPending || !agree}
            >
              {mutation.isPending ? 'Создаём аккаунт...' : 'Зарегистрироваться'}
            </Button>
          </Stack>
        </form>
        <VkLoginButton next={next} />

        <p className="auth-card__switch">
          Уже есть аккаунт?{' '}
          <Link to={`/login?next=${encodeURIComponent(next)}`}>Войти</Link>
        </p>
      </div>
    </section>
  );
}
