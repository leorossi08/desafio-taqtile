import { Button } from '@atomic/atm.button';
import { Body } from '@atomic/atm.typography';
import { Col, Grid } from '@atomic/obj.grid';
import { PlayerProfileModal } from '@components/auth/player-profile-modal.component';
import { useOptionalAuth } from '@core/auth/auth.context';
import { useTheme } from '@core/theme/use-theme';
import type { Quest, QuestDifficulty, QuestInput, QuestStatus, UpdateQuestInput } from '@domain/model/quest.model';
import { useCreateQuest } from '@domain/quests/use-create-quest.use-case';
import { useDeleteQuest } from '@domain/quests/use-delete-quest.use-case';
import { useListQuests } from '@domain/quests/use-list-quests.use-case';
import { useUpdateQuest } from '@domain/quests/use-update-quest.use-case';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CreateQuestModal } from './create-quest-modal.component';
import { DeleteQuestModal } from './delete-quest-modal.component';
import { EditQuestModal } from './edit-quest-modal.component';
import { LevelUpModal } from './level-up-modal.component';
import { QuestBoardHeader } from './quest-board-header.component';
import { style } from './quest-board.page.style';
import { QuestColumn } from './quest-column.component';
import { QuestPlayerHud } from './quest-player-hud.component';
import {
  NEXT_STATUS,
  PREVIOUS_STATUS,
  QUEST_STATUS_COLUMNS,
  STATUS_COLUMN_TITLE,
  calculatePlayerProgress,
  sortQuestsByXp,
  type XpSortOrder,
} from './quest-presentation';

const QuestBoardPage = () => {
  const auth = useOptionalAuth();
  const { isDark, toggleTheme } = useTheme();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedDifficulties, setSelectedDifficulties] = useState<QuestDifficulty[]>([]);
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [xpSort, setXpSort] = useState<XpSortOrder>('default');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const handleDifficultyToggle = (diff: QuestDifficulty) => {
    setSelectedDifficulties(prev => (prev.includes(diff) ? prev.filter(d => d !== diff) : [...prev, diff]));
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const { quests, isLoading, error, refetch } = useListQuests({ search: debouncedSearch });
  const { createQuest, isLoading: isCreating, error: createError } = useCreateQuest();
  const { updateQuest, isLoading: isUpdating, error: updateError } = useUpdateQuest();
  const { deleteQuest, isLoading: isDeleting, error: deleteError } = useDeleteQuest();
  const [boardActionError, setBoardActionError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [clonedQuest, setClonedQuest] = useState<Quest | null>(null);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [deletingQuest, setDeletingQuest] = useState<Quest | null>(null);
  const [statusOverrides, setStatusOverrides] = useState<Record<string, QuestStatus>>({});
  // Only the first load replaces the board with a spinner; refetches keep the current columns on screen.
  const isInitialLoading = isLoading && quests.length === 0;

  const effectiveStatus = useCallback(
    (quest: Quest): QuestStatus => statusOverrides[quest.id] ?? quest.status,
    [statusOverrides],
  );

  const effectiveQuests = useMemo(
    () => quests.map(quest => ({ ...quest, status: effectiveStatus(quest) })),
    [quests, effectiveStatus],
  );
  const { level: playerLevel } = useMemo(() => calculatePlayerProgress(effectiveQuests), [effectiveQuests]);
  const [levelUpData, setLevelUpData] = useState<number | null>(null);
  const prevLevelRef = useRef<number | null>(null);

  useEffect(() => {
    if (prevLevelRef.current !== null && playerLevel > prevLevelRef.current) {
      setLevelUpData(playerLevel);
    }
    prevLevelRef.current = playerLevel;
  }, [playerLevel]);

  const moveQuestOptimistically = async (questId: string, targetStatus: QuestStatus) => {
    const quest = quests.find(q => q.id === questId);
    if (!quest) {
      return;
    }
    const previousStatus = effectiveStatus(quest);
    if (previousStatus === targetStatus) {
      return;
    }

    setBoardActionError(null);
    setStatusOverrides(prev => ({ ...prev, [questId]: targetStatus }));

    try {
      const updated = await updateQuest(questId, { status: targetStatus });
      if (!updated) {
        setStatusOverrides(prev => ({ ...prev, [questId]: previousStatus }));
        setBoardActionError('Falha ao mover a missão. A posição foi revertida.');
        setLiveAnnouncement('Falha ao mover a missão. A posição foi revertida.');
      } else {
        setLiveAnnouncement(`Missão "${quest.title}" movida para ${STATUS_COLUMN_TITLE[targetStatus]}.`);
        refetch();
      }
    } catch {
      setStatusOverrides(prev => ({ ...prev, [questId]: previousStatus }));
      setBoardActionError('Falha ao mover a missão. A posição foi revertida.');
      setLiveAnnouncement('Falha ao mover a missão. A posição foi revertida.');
    }
  };

  const handleAdvance = async (quest: Quest) => {
    const next = NEXT_STATUS[effectiveStatus(quest)];
    if (!next) {
      return;
    }
    await moveQuestOptimistically(quest.id, next);
  };

  const handleMoveBackward = async (quest: Quest) => {
    const prev = PREVIOUS_STATUS[effectiveStatus(quest)];
    if (!prev) {
      return;
    }
    await moveQuestOptimistically(quest.id, prev);
  };

  const handleMoveForward = async (quest: Quest) => {
    const next = NEXT_STATUS[effectiveStatus(quest)];
    if (!next) {
      return;
    }
    await moveQuestOptimistically(quest.id, next);
  };

  const handleDropQuest = async (questId: string, targetStatus: QuestStatus) => {
    await moveQuestOptimistically(questId, targetStatus);
  };

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const q of quests) {
      for (const t of q.tags ?? []) {
        set.add(t);
      }
    }
    return Array.from(set).sort();
  }, [quests]);

  const columns = useMemo(() => {
    let filteredQuests =
      selectedDifficulties.length === 0
        ? quests
        : quests.filter(quest => selectedDifficulties.includes(quest.difficulty));

    if (selectedTag) {
      filteredQuests = filteredQuests.filter(quest => quest.tags?.includes(selectedTag));
    }

    return QUEST_STATUS_COLUMNS.map(column => {
      const columnQuests = filteredQuests.filter(quest => effectiveStatus(quest) === column.status);
      return {
        ...column,
        quests: sortQuestsByXp(columnQuests, xpSort),
      };
    });
  }, [quests, selectedDifficulties, selectedTag, effectiveStatus, xpSort]);

  const handleCreateQuest = async (input: QuestInput) => {
    const created = await createQuest(input);
    if (created) {
      setIsCreateModalOpen(false);
      setClonedQuest(null);
      refetch();
    }
    return Boolean(created);
  };

  const handleDuplicateQuest = (quest: Quest) => {
    setClonedQuest(quest);
    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
    setClonedQuest(null);
  };

  const handleEditQuest = async (id: string, input: UpdateQuestInput) => {
    const updated = await updateQuest(id, input);
    if (updated) {
      setEditingQuest(null);
      refetch();
    }
    return Boolean(updated);
  };

  const handleDeleteQuest = async (id: string) => {
    const success = await deleteQuest(id);
    if (success) {
      setDeletingQuest(null);
      refetch();
    }
    return success;
  };

  const classes = style();

  return (
    <Grid className={classes.page()}>
      <Col sm={12} className={classes.section()}>
        <QuestBoardHeader
          onCreateClick={() => setIsCreateModalOpen(true)}
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          selectedDifficulties={selectedDifficulties}
          onDifficultyToggle={handleDifficultyToggle}
          xpSort={xpSort}
          onXpSortChange={setXpSort}
          availableTags={availableTags}
          selectedTag={selectedTag}
          onTagChange={setSelectedTag}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      </Col>

      <Col sm={12} className={classes.section()}>
        <QuestPlayerHud
          quests={effectiveQuests}
          player={auth?.player}
          onEditProfile={auth?.player ? () => setIsProfileModalOpen(true) : undefined}
          onLogout={auth?.player ? () => void auth.logout() : undefined}
        />
      </Col>

      {boardActionError && (
        <Col sm={12} className={classes.alertCol()}>
          <div role="alert" className={classes.alertBanner()}>
            <span>{boardActionError}</span>
            <button type="button" onClick={() => setBoardActionError(null)} className={classes.alertDismiss()}>
              Fechar
            </button>
          </div>
        </Col>
      )}

      {isInitialLoading && (
        <Col sm={12}>
          <div className={classes.columnsGrid()}>
            {QUEST_STATUS_COLUMNS.map(column => (
              <QuestColumn
                key={column.status}
                status={column.status}
                title={column.title}
                subtitle={column.subtitle}
                quests={[]}
                onAdvance={() => {}}
                isLoading={true}
              />
            ))}
          </div>
        </Col>
      )}

      {!isLoading && error && (
        <Col sm={12} className={classes.errorState()}>
          <Body role="alert">{error.message}</Body>
          <Button variant="secondary" onClick={refetch} className={classes.retryButton()}>
            Tentar de novo
          </Button>
        </Col>
      )}

      {!isInitialLoading && !error && (
        <Col sm={12}>
          <div className={classes.columnsGrid()}>
            {columns.map(column => (
              <QuestColumn
                key={column.status}
                status={column.status}
                title={column.title}
                subtitle={column.subtitle}
                quests={column.quests}
                onAdvance={handleAdvance}
                onEdit={setEditingQuest}
                onDelete={setDeletingQuest}
                onDuplicate={handleDuplicateQuest}
                onMoveBackward={handleMoveBackward}
                onMoveForward={handleMoveForward}
                onDropQuest={handleDropQuest}
                isLoading={isLoading}
              />
            ))}
          </div>
        </Col>
      )}

      <div aria-live="polite" aria-atomic="true" className={classes.liveRegion()}>
        {liveAnnouncement}
      </div>

      <CreateQuestModal
        opened={isCreateModalOpen}
        onClose={handleCloseCreateModal}
        onSubmit={handleCreateQuest}
        isLoading={isCreating}
        errorMessage={createError?.message}
        initialValues={
          clonedQuest
            ? {
                title: `${clonedQuest.title} (Cópia)`,
                description: clonedQuest.description,
                difficulty: clonedQuest.difficulty,
              }
            : null
        }
      />

      <EditQuestModal
        quest={editingQuest}
        opened={Boolean(editingQuest)}
        onClose={() => setEditingQuest(null)}
        onSubmit={handleEditQuest}
        isLoading={isUpdating}
        errorMessage={updateError?.message}
      />

      <DeleteQuestModal
        quest={deletingQuest}
        opened={Boolean(deletingQuest)}
        onClose={() => setDeletingQuest(null)}
        onConfirm={handleDeleteQuest}
        isLoading={isDeleting}
        errorMessage={deleteError?.message}
      />

      {levelUpData !== null && (
        <LevelUpModal opened={levelUpData !== null} onClose={() => setLevelUpData(null)} level={levelUpData} />
      )}

      {auth?.player && (
        <PlayerProfileModal
          player={auth.player}
          opened={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          onSave={auth.updateProfile}
        />
      )}
    </Grid>
  );
};

export default QuestBoardPage;
