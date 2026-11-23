import { Button } from '@atomic/atm.button';
import { PasswordInput, TextInput } from '@atomic/atm.text-input';
import { Body, H1, InputLabel } from '@atomic/atm.typography';
import { useAuth } from '@core/auth/auth.context';
import { ApiError } from '@core/http/http-client';
import { type FormEvent, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { style } from './auth-page.component.style';

export function LoginPage() {
  const { player, isLoading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  if (!authLoading && player) {
    return <Navigate to="/" replace />;
  }

  const emailError = submitAttempted && !email.trim() ? 'Informe seu e-mail.' : undefined;
  const passwordError = submitAttempted && !password ? 'Informe sua senha.' : undefined;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitAttempted(true);
    setApiError(null);

    if (!email.trim()) {
      emailRef.current?.focus();
      return;
    }
    if (!password) {
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate('/', { replace: true });
    } catch (error) {
      setApiError(error instanceof ApiError ? error.message : 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  const classes = style();

  return (
    <div className={classes.page()}>
      <section className={classes.card()} aria-labelledby="login-heading">
        <span className={classes.eyebrow()}>QUADRO DA GUILDA</span>
        <H1 id="login-heading" className={classes.title()}>
          Entrar na Taverna
        </H1>
        <Body className={classes.subtitle()}>Acesse seu quadro de missões e continue sua jornada.</Body>

        <form onSubmit={handleSubmit} noValidate className={classes.form()}>
          <div className={classes.fieldGroup()}>
            <InputLabel htmlFor="login-email">E-mail</InputLabel>
            <TextInput
              ref={emailRef}
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={eventOrValue =>
                setEmail(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              placeholder="heroi@guilda.com"
              required
              invalid={!!emailError}
              aria-invalid={!!emailError}
              aria-describedby={emailError ? 'login-email-error' : undefined}
            />
            {emailError && (
              <p id="login-email-error" className={classes.fieldError()}>
                {emailError}
              </p>
            )}
          </div>

          <div className={classes.fieldGroup()}>
            <InputLabel htmlFor="login-password">Senha</InputLabel>
            <PasswordInput
              ref={passwordRef}
              id="login-password"
              value={password}
              onChange={eventOrValue =>
                setPassword(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              placeholder="Sua senha"
              required
              invalid={!!passwordError}
              aria-invalid={!!passwordError}
              aria-describedby={passwordError ? 'login-password-error' : undefined}
            />
            {passwordError && (
              <p id="login-password-error" className={classes.fieldError()}>
                {passwordError}
              </p>
            )}
          </div>

          {apiError && (
            <p role="alert" className={classes.alert()}>
              {apiError}
            </p>
          )}

          <Button type="submit" variant="cta" expanded loading={submitting}>
            Entrar
          </Button>
        </form>

        <p className={classes.footer()}>
          Ainda não tem ficha na guilda?{' '}
          <Link to="/register" className={classes.link()}>
            Criar conta
          </Link>
        </p>
      </section>
    </div>
  );
}
