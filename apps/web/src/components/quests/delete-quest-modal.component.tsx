import { Button } from '@atomic/atm.button';
import { Col, Grid } from '@atomic/obj.grid';
import { Modal } from '@atomic/obj.modal';
import type { Quest } from '@domain/model/quest.model';

interface DeleteQuestModalProps {
  quest: Quest | null;
  opened: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<boolean>;
  isLoading: boolean;
  errorMessage?: string | null;
}

export function DeleteQuestModal(props: DeleteQuestModalProps) {
  if (!props.quest) {
    return null;
  }

  const handleConfirm = async () => {
    if (props.quest) {
      await props.onConfirm(props.quest.id);
    }
  };

  return (
    <Modal opened={props.opened} onClose={props.onClose} title="Excluir missão" small>
      <div className="flex flex-col gap-md">
        <p className="font-primary text-neutral-strong text-base">
          Tem certeza de que deseja excluir a missão{' '}
          <strong className="font-semibold text-primary">"{props.quest.title}"</strong>?
        </p>
        <p className="font-primary text-tinta-2 text-sm italic">
          O pergaminho será arquivado e não aparecerá mais no quadro.
        </p>

        {props.errorMessage && (
          <p role="alert" className="text-feedback-danger text-sm">
            {props.errorMessage}
          </p>
        )}

        <Grid className="mt-sm">
          <Col sm={6} className="mb-xs sm:mb-0">
            <Button
              type="button"
              variant="neutral"
              outlined
              expanded
              onClick={props.onClose}
              disabled={props.isLoading}>
              Cancelar
            </Button>
          </Col>
          <Col sm={6}>
            <Button type="button" variant="danger" expanded loading={props.isLoading} onClick={handleConfirm}>
              Excluir
            </Button>
          </Col>
        </Grid>
      </div>
    </Modal>
  );
}
