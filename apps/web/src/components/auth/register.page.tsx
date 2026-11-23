import { Button } from '@atomic/atm.button';
import { PasswordInput, TextInput } from '@atomic/atm.text-input';
import { Body, H1, InputLabel } from '@atomic/atm.typography';
import { LanguageSwitcher } from '@components/common/language-switcher.component';
import { useAuth } from '@core/auth/auth.context';
import { ApiError } from '@core/http/http-client';
import { useI18n } from '@core/i18n/i18n.context';
import type { AvatarIcon } from '@domain/model/player.model';
import { type FormEvent, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { style } from './auth-page.component.style';
import { AVATAR_ICON_OPTIONS } from './avatar-icons';

const MIN_PASSWORD_LENGTH = 6;

export function RegisterPage() {
  const { t } = useI18n();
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

  const nameError = submitAttempted && !displayName.trim() ? t.auth.register.heroNameRequired : undefined;
  const emailError = submitAttempted && !email.trim() ? t.auth.emailRequired : undefined;
  const passwordError =
    submitAttempted && password.length < MIN_PASSWORD_LENGTH
      ? t.auth.register.passwordTooShort(MIN_PASSWORD_LENGTH)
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
      setApiError(error instanceof ApiError ? error.message : t.auth.register.failed);
    } finally {
      setSubmitting(false);
    }
  };

  const classes = style();

  return (
    <div className={classes.page()}>
      <section className={classes.card()} aria-labelledby="register-heading">
        <div className="qb-auth-lang">
          <LanguageSwitcher />
        </div>
        <span className={classes.eyebrow()}>{t.auth.eyebrow}</span>
        <H1 id="register-heading" className={classes.title()}>
          {t.auth.register.title}
        </H1>
        <Body className={classes.subtitle()}>{t.auth.register.subtitle}</Body>

        <form onSubmit={handleSubmit} noValidate className={classes.form()}>
          <div className={classes.fieldGroup()}>
            <InputLabel htmlFor="register-name">{t.auth.register.heroName}</InputLabel>
            <TextInput
              ref={displayNameRef}
              id="register-name"
              value={displayName}
              onChange={eventOrValue =>
                setDisplayName(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              maxLength={100}
              placeholder={t.auth.register.heroNamePlaceholder}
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
            <InputLabel htmlFor="register-email">{t.auth.email}</InputLabel>
            <TextInput
              ref={emailRef}
              id="register-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={eventOrValue =>
                setEmail(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              placeholder={t.auth.emailPlaceholder}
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
            <InputLabel htmlFor="register-password">{t.auth.password}</InputLabel>
            <PasswordInput
              ref={passwordRef}
              id="register-password"
              value={password}
              onChange={eventOrValue =>
                setPassword(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
              }
              placeholder={t.auth.register.passwordPlaceholder}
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
            <InputLabel>{t.auth.register.crest}</InputLabel>
            <fieldset className={classes.avatarGrid()} aria-label={t.auth.register.crest}>
              {AVATAR_ICON_OPTIONS.map(({ value, Icon }) => {
                const isSelected = avatarIcon === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAvatarIcon(value)}
                    aria-pressed={isSelected}
                    className={classes.avatarOption({ selected: isSelected })}>
                    <Icon className={classes.avatarIcon()} aria-hidden="true" />
                    <span>{t.auth.avatars[value]}</span>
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
            {t.auth.register.submit}
          </Button>
        </form>

        <p className={classes.footer()}>
          {t.auth.register.hasAccount}{' '}
          <Link to="/login" className={classes.link()}>
            {t.auth.register.login}
          </Link>
        </p>
      </section>
    </div>
  );
}
