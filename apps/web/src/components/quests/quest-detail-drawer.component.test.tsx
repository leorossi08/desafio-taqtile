import type { QuestDetail, QuestEvent } from '@domain/model/quest.model';
import { useQuestDetail } from '@domain/quests/use-quest-detail.use-case';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuestDetailDrawer } from './quest-detail-drawer.component';

vi.mock('@domain/quests/use-quest-detail.use-case', () => ({ useQuestDetail: vi.fn() }));
const useQuestDetailMock = vi.mocked(useQuestDetail);

const QUEST: QuestDetail = {
  id: 'q_1',
  title: 'Enfrentar o dragão',
  description: '# Plano\n\nUse **fogo** [guia](https://example.com) e [mal](javascript:alert(1))',
  status: 'in_progress',
  difficulty: 'high',
  xpReward: 50,
  tags: ['boss'],
  dueDate: '2030-05-20T23:59:59.000Z',
  createdAt: '2026-01-01T12:30:00.000Z',
  stepsCount: 2,
  completedStepsCount: 1,
  steps: [
    { id: 'qs_1', title: 'Afiar a espada', done: true, position: 0, createdAt: '2026-01-01T12:31:00.000Z' },
    { id: 'qs_2', title: 'Beber a poção', done: false, position: 1, createdAt: '2026-01-01T12:32:00.000Z' },
  ],
};

const EVENTS: QuestEvent[] = [
  { id: 'qe_1', questId: 'q_1', type: 'created', payload: {}, createdAt: '2026-01-01T12:30:00.000Z' },
  {
    id: 'qe_2',
    questId: 'q_1',
    type: 'status_changed',
    payload: { from: 'open', to: 'in_progress' },
    createdAt: '2026-01-01T12:40:00.000Z',
  },
];

const addStep = vi.fn();
const toggleStep = vi.fn();
const removeStep = vi.fn();
const updateDueDate = vi.fn();

beforeEach(() => {
  addStep.mockReset().mockResolvedValue(true);
  toggleStep.mockReset().mockResolvedValue(true);
  removeStep.mockReset().mockResolvedValue(true);
  updateDueDate.mockReset().mockResolvedValue(true);
  useQuestDetailMock.mockReturnValue({
    quest: QUEST,
    events: EVENTS,
    isLoading: false,
    error: null,
    addStep,
    toggleStep,
    removeStep,
    updateDueDate,
  });
});

describe('QuestDetailDrawer', () => {
  it('stays closed without a quest id', () => {
    render(<QuestDetailDrawer questId={null} onClose={vi.fn()} />);
    expect(screen.queryByText('Etapas da Missão')).not.toBeInTheDocument();
  });

  it('renders the markdown description safely, dates and the localized timeline', () => {
    render(<QuestDetailDrawer questId="q_1" onClose={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Enfrentar o dragão' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Plano' })).toBeInTheDocument();
    expect(screen.getByText('fogo').tagName).toBe('STRONG');
    expect(screen.getByRole('link', { name: 'guia' })).toHaveAttribute('href', 'https://example.com');
    expect(screen.queryByRole('link', { name: 'mal' })).not.toBeInTheDocument();
    expect(screen.getByText(/Prazo: 20\/05\/2030/)).toBeInTheDocument();
    expect(screen.getByText('Histórico da Missão')).toBeInTheDocument();
    expect(screen.getByText('Missão afixada no quadro.')).toBeInTheDocument();
    expect(screen.getByText('Movida de Pergaminhos Novos para Em Jornada.')).toBeInTheDocument();
  });

  it('lists steps with progress and toggles them using the auto-complete preference', async () => {
    const user = userEvent.setup();
    render(<QuestDetailDrawer questId="q_1" onClose={vi.fn()} />);

    expect(screen.getByText('1/2 etapas')).toBeInTheDocument();
    expect(screen.getByLabelText('Afiar a espada')).toBeChecked();

    await user.click(screen.getByLabelText('Beber a poção'));
    expect(toggleStep).toHaveBeenCalledWith('qs_2', true, true);

    await user.click(screen.getByLabelText('Concluir a missão ao marcar a última etapa'));
    await user.click(screen.getByLabelText('Afiar a espada'));
    expect(toggleStep).toHaveBeenLastCalledWith('qs_1', false, false);
  });

  it('adds a step and clears the input, ignoring blank titles', async () => {
    const user = userEvent.setup();
    render(<QuestDetailDrawer questId="q_1" onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));
    expect(addStep).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Título da nova etapa'), '  Reunir aliados ');
    await user.click(screen.getByRole('button', { name: 'Adicionar etapa' }));

    expect(addStep).toHaveBeenCalledWith('Reunir aliados');
    expect(screen.getByLabelText('Título da nova etapa')).toHaveValue('');
  });

  it('removes a step', async () => {
    const user = userEvent.setup();
    render(<QuestDetailDrawer questId="q_1" onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Remover etapa Beber a poção' }));

    expect(removeStep).toHaveBeenCalledWith('qs_2');
  });

  it('shows errors and closes via the close button', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    useQuestDetailMock.mockReturnValue({
      quest: null,
      events: [],
      isLoading: false,
      error: new Error('Missão não encontrada.') as never,
      addStep,
      toggleStep,
      removeStep,
      updateDueDate,
    });
    render(<QuestDetailDrawer questId="q_1" onClose={onClose} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Missão não encontrada.');
    await user.click(screen.getByRole('button', { name: 'Fechar detalhes' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the due time and lets the user quick-edit date and time', async () => {
    const user = userEvent.setup();
    useQuestDetailMock.mockReturnValue({
      quest: { ...QUEST, dueDate: '2030-05-20T14:30:00.000Z' },
      events: [],
      isLoading: false,
      error: null,
      addStep,
      toggleStep,
      removeStep,
      updateDueDate,
    });
    render(<QuestDetailDrawer questId="q_1" onClose={vi.fn()} />);

    expect(screen.getByText('Prazo: 20/05/2030 às 14:30')).toBeInTheDocument();
    expect(screen.getByLabelText('Prazo da missão')).toHaveValue('20/05/2030');
    expect(screen.getByLabelText('Horário do prazo da missão')).toHaveValue('14:30');

    const time = screen.getByLabelText('Horário do prazo da missão');
    await user.clear(time);
    await user.type(time, '0915');
    await user.click(screen.getByRole('button', { name: 'Salvar prazo' }));

    expect(updateDueDate).toHaveBeenCalledWith('2030-05-20T09:15:00.000Z');
  });

  it('rejects an invalid time or a time without date', async () => {
    const user = userEvent.setup();
    useQuestDetailMock.mockReturnValue({
      quest: { ...QUEST, dueDate: null },
      events: [],
      isLoading: false,
      error: null,
      addStep,
      toggleStep,
      removeStep,
      updateDueDate,
    });
    render(<QuestDetailDrawer questId="q_1" onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Horário do prazo da missão'), '1000');
    await user.click(screen.getByRole('button', { name: 'Salvar prazo' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Informe uma data válida no formato dd/mm/aaaa.');

    await user.type(screen.getByLabelText('Prazo da missão'), '01012031');
    await user.clear(screen.getByLabelText('Horário do prazo da missão'));
    await user.type(screen.getByLabelText('Horário do prazo da missão'), '2599');
    await user.click(screen.getByRole('button', { name: 'Salvar prazo' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Informe um horário válido no formato hh:mm.');
    expect(updateDueDate).not.toHaveBeenCalled();
  });

  it('saves a date-only deadline as end of day and clears the deadline', async () => {
    const user = userEvent.setup();
    useQuestDetailMock.mockReturnValue({
      quest: { ...QUEST, dueDate: '2030-05-20T23:59:59.000Z' },
      events: [],
      isLoading: false,
      error: null,
      addStep,
      toggleStep,
      removeStep,
      updateDueDate,
    });
    render(<QuestDetailDrawer questId="q_1" onClose={vi.fn()} />);

    expect(screen.getByText('Prazo: 20/05/2030')).toBeInTheDocument();
    expect(screen.getByLabelText('Horário do prazo da missão')).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Salvar prazo' }));
    expect(updateDueDate).toHaveBeenCalledWith('2030-05-20T23:59:59.000Z');

    await user.click(screen.getByRole('button', { name: 'Limpar prazo' }));
    expect(updateDueDate).toHaveBeenLastCalledWith(null);
  });
});
