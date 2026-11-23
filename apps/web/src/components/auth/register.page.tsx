import { Button } from '@atomic/atm.button';
import { PasswordInput, TextInput } from '@atomic/atm.text-input';
import { Body, H1, InputLabel } from '@atomic/atm.typography';
import { useAuth } from '@core/auth/auth.context';
import { ApiError } from '@core/http/http-client';
import type { AvatarIcon } from '@domain/model/player.model';
import { type FormEvent, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { style } from './auth-page.component.style';
import { AVATAR_ICON_OPTIONS } from './avatar-icons';

const MIN_PASSWORD_LENGTH = 6;

export function RegisterPage() {
  const { player, isLoading: authLoading, register } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatarIcon, setAvatarIcon] = useState<AvatarIcon>('shield');
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const displayNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  if (!authLoading && player) {
    return <Navigate to="/" replace />;
  }

  const nameError = submitAttempted && !displayName.trim() ? 'Informe o nome do herói.' : undefined;
  const emailError = submitAttempted && !email.trim() ? 'Informe seu e-mail.' : undefined;
  const passwordError =
    submitAttempted && password.length < MIN_PASSWORD_LENGTH
      ? `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`
      : undefined;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitAttempted(true);
    setApiError(null);

    if (!displayName.trim()) {
      displayNameRef.current?.focus();
      return;
    }
    if (!email.trim()) {
      emailRef.current?.focus();
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await register({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
        avatarIcon,
      });
      navigate('/', { replace: true });
    } catch (error) {
      setApiError(error instanceof ApiError ? error.message : 'Não foi possível criar sua conta.');
    } finally {
      setSubmitting(false);
    }
  };

  const classes = style();

  return (
    <div className={classes.page()}>
      <section className={classes.card()} aria-labelledby="register-heading">
        <span className={classes.eyebrow()}>QUADRO DA GUILDA</span>
        <H1 id="register-heading" className={classes.title()}>
          Alistar-se na Guilda
        </H1>
        <Body className={classes.subtitle()}>Crie sua ficha de herói para gerenciar missões e ganhar XP.</Body>

        <form onSubmit={handleSubmit} noValidate className={classes.form()}>
          <div className={classes.fieldGroup()}>
            <InputLabel htmlFor="register-name">Nome do herói</InputLabel>
            <TextInput
              ref={displayNameRef}
              id="register-name"
              value={displayName}
              onChange={eventOrValue =>
                setDisplayName(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              maxLength={100}
              placeholder="Aldric, o Valente"
              required
              invalid={!!nameError}
              aria-invalid={!!nameError}
              aria-describedby={nameError ? 'register-name-error' : undefined}
            />
            {nameError && (
              <p id="register-name-error" className={classes.fieldError()}>
                {nameError}
              </p>
            )}
          </div>

          <div className={classes.fieldGroup()}>
            <InputLabel htmlFor="register-email">E-mail</InputLabel>
            <TextInput
              ref={emailRef}
              id="register-email"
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
              aria-describedby={emailError ? 'register-email-error' : undefined}
            />
            {emailError && (
              <p id="register-email-error" className={classes.fieldError()}>
                {emailError}
              </p>
            )}
          </div>

          <div className={classes.fieldGroup()}>
            <InputLabel htmlFor="register-password">Senha</InputLabel>
            <PasswordInput
              ref={passwordRef}
              id="register-password"
              value={password}
              onChange={eventOrValue =>
                setPassword(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              placeholder="Mínimo 6 caracteres"
              required
              invalid={!!passwordError}
              aria-invalid={!!passwordError}
              aria-describedby={passwordError ? 'register-password-error' : undefined}
            />
            {passwordError && (
              <p id="register-password-error" className={classes.fieldError()}>
                {passwordError}
              </p>
            )}
          </div>

          <div className={classes.fieldGroup()}>
            <InputLabel>Brasão do herói</InputLabel>
            <fieldset className={classes.avatarGrid()} aria-label="Brasão do herói">
              {AVATAR_ICON_OPTIONS.map(({ value, label, Icon }) => {
                const isSelected = avatarIcon === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAvatarIcon(value)}
                    aria-pressed={isSelected}
                    className={classes.avatarOption({ selected: isSelected })}>
                    <Icon className={classes.avatarIcon()} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </fieldset>
          </div>

          {apiError && (
            <p role="alert" className={classes.alert()}>
              {apiError}
            </p>
          )}

          <Button type="submit" variant="cta" expanded loading={submitting}>
            Criar conta
          </Button>
        </form>

        <p className={classes.footer()}>
          Já possui conta?{' '}
          <Link to="/login" className={classes.link()}>
            Entrar
          </Link>
        </p>
      </section>
    </div>
  );
}
