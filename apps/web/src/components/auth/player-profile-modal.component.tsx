import { Button } from '@atomic/atm.button';
import { TextInput } from '@atomic/atm.text-input';
import { InputLabel } from '@atomic/atm.typography';
import { Modal } from '@atomic/obj.modal';
import { ApiError } from '@core/http/http-client';
import type { AvatarIcon, Player, UpdatePlayerInput } from '@domain/model/player.model';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { AVATAR_ICON_OPTIONS } from './avatar-icons';
import { style } from './player-profile-modal.component.style';

interface PlayerProfileModalProps {
  player: Player;
  opened: boolean;
  onClose: () => void;
  onSave: (input: UpdatePlayerInput) => Promise<Player>;
}

export function PlayerProfileModal({ player, opened, onClose, onSave }: PlayerProfileModalProps) {
  const [displayName, setDisplayName] = useState(player.displayName);
  const [avatarIcon, setAvatarIcon] = useState<AvatarIcon>(player.avatarIcon);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (opened) {
      setDisplayName(player.displayName);
      setAvatarIcon(player.avatarIcon);
      setSubmitAttempted(false);
      setApiError(null);
    }
  }, [opened, player]);

  const nameError = submitAttempted && !displayName.trim() ? 'Informe o nome do herói.' : undefined;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitAttempted(true);
    setApiError(null);

    if (!displayName.trim()) {
      nameRef.current?.focus();
      return;
    }

    setIsSaving(true);
    try {
      await onSave({ displayName: displayName.trim(), avatarIcon });
      onClose();
    } catch (error) {
      setApiError(error instanceof ApiError ? error.message : 'Falha ao atualizar o perfil.');
    } finally {
      setIsSaving(false);
    }
  };

  const classes = style();

  return (
    <Modal opened={opened} onClose={onClose} title="Perfil do Herói" small>
      <form onSubmit={handleSubmit} noValidate className={classes.form()}>
        <div>
          <InputLabel htmlFor="profile-display-name">Nome do herói</InputLabel>
          <TextInput
            ref={nameRef}
            id="profile-display-name"
            value={displayName}
            onChange={eventOrValue =>
              setDisplayName(typeof eventOrValue === 'string' ? eventOrValue : eventOrValue.target.value)
            }
            maxLength={100}
            required
            invalid={!!nameError}
            aria-invalid={!!nameError}
            aria-describedby={nameError ? 'profile-display-name-error' : undefined}
          />
          {nameError && (
            <p id="profile-display-name-error" className={classes.fieldError()}>
              {nameError}
            </p>
          )}
        </div>

        <div>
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
          <p role="alert" className={classes.formError()}>
            {apiError}
          </p>
        )}

        <div className={classes.actions()}>
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" variant="cta" loading={isSaving}>
            Salvar perfil
          </Button>
        </div>
      </form>
    </Modal>
  );
}
