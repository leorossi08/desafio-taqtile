import { Button } from '@atomic/atm.button';
import { Col, Grid } from '@atomic/obj.grid';
import { Modal } from '@atomic/obj.modal';
import { useI18n } from '@core/i18n/i18n.context';
import type { Quest } from '@domain/model/quest.model';
import { style } from './quest-modal.component.style';

interface DeleteQuestModalProps {
  quest: Quest | null;
  opened: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<boolean>;
  isLoading: boolean;
  errorMessage?: string | null;
}

export function DeleteQuestModal(props: DeleteQuestModalProps) {
  const { t } = useI18n();
  if (!props.quest) {
    return null;
  }

  const classes = style();

  const handleConfirm = async () => {
    if (props.quest) {
      await props.onConfirm(props.quest.id);
    }
  };

  return (
    <Modal opened={props.opened} onClose={props.onClose} title={t.quest.delete.title} small>
      <div className={classes.deleteContent()}>
        <p className={classes.deleteMessage()}>
          {t.quest.delete.confirm} <strong className={classes.deleteHighlight()}>"{props.quest.title}"</strong>?
        </p>
        <p className={classes.deleteHint()}>{t.quest.delete.hint}</p>

        {props.errorMessage && (
          <p role="alert" className={classes.formError()}>
            {props.errorMessage}
          </p>
        )}

        <Grid className={classes.deleteActions()}>
          <Col sm={6} className={classes.deleteCancelCol()}>
            <Button
              type="button"
              variant="neutral"
              outlined
              expanded
              onClick={props.onClose}
              disabled={props.isLoading}>
              {t.common.cancel}
            </Button>
          </Col>
          <Col sm={6}>
            <Button type="button" variant="danger" expanded loading={props.isLoading} onClick={handleConfirm}>
              {t.quest.delete.submit}
            </Button>
          </Col>
        </Grid>
      </div>
    </Modal>
  );
}
