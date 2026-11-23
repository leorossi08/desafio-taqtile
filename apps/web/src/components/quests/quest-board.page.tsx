import { Button } from '@atomic/atm.button';
import { Body } from '@atomic/atm.typography';
import { Col, Grid } from '@atomic/obj.grid';
import { PlayerProfileModal } from '@components/auth/player-profile-modal.component';
import { useOptionalAuth } from '@core/auth/auth.context';
import { useI18n } from '@core/i18n/i18n.context';
import { useOptionalPomodoro } from '@core/pomodoro/pomodoro.context';
import { useRealtimeRefresh } from '@core/realtime/realtime.context';
import { useToast } from '@core/toast/toast.context';
import type { Achievement, Quest, QuestInput, QuestStatus, UpdateQuestInput } from '@domain/model/quest.model';
import { usePlayerProgress } from '@domain/player/use-player-progress.use-case';
import { copyStepsToQuest, loadStepTitles } from '@domain/quests/duplicate-quest-steps';
import { useCreateQuest } from '@domain/quests/use-create-quest.use-case';
import { useDeleteQuest } from '@domain/quests/use-delete-quest.use-case';
import { useQuestBoardColumns } from '@domain/quests/use-quest-board-columns.use-case';
import { useRestoreQuest } from '@domain/quests/use-restore-quest.use-case';
import { useUpdateQuest } from '@domain/quests/use-update-quest.use-case';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CreateQuestModal } from './create-quest-modal.component';
import { DeleteQuestModal } from './delete-quest-modal.component';
import { EditQuestModal } from './edit-quest-modal.component';
import { LevelUpModal } from './level-up-modal.component';
import { QuestBoardHeader } from './quest-board-header.component';
import { style } from './quest-board.page.style';
import { QuestColumn } from './quest-column.component';
import { QuestDetailDrawer } from './quest-detail-drawer.component';
import { QuestPlayerHud } from './quest-player-hud.component';
import {
  NEXT_STATUS,
  PREVIOUS_STATUS,
  QUEST_STATUS_COLUMNS,
  progressFromTotalXp,
  questXpDelta,
} from './quest-presentation';
import { QuestTrashDrawer } from './quest-trash-drawer.component';
import { useBoardShortcuts } from './use-board-shortcuts';
import { useBoardUrlFilters } from './use-board-url-filters';

const QuestBoardPage = () => {
  const auth = useOptionalAuth();
  const { t } = useI18n();
  const localizedColumns = useMemo(
    () =>
      QUEST_STATUS_COLUMNS.map(column => ({
        status: column.status,
        title: t.board.columns[column.status].title,
        subtitle: t.board.columns[column.status].subtitle,
      })),
    [t],
  );
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const filters = useBoardUrlFilters();
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  const [openQuestId, setOpenQuestId] = useState<string | null>(null);
  const [clonedStepTitles, setClonedStepTitles] = useState<string[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const { columns, isLoading, error, refetch, loadMore } = useQuestBoardColumns({
    search: debouncedSearch,
    difficulties: filters.difficulties,
    tag: filters.tag || undefined,
    dueFilter: filters.dueFilter,
    sortBy: filters.sortBy,
  });
  const { progress, refetch: refetchProgress } = usePlayerProgress();
  const { showToast } = useToast();
  const pomodoro = useOptionalPomodoro();
  const focusQuest = pomodoro
    ? (quest: { id: string; title: string }) => pomodoro.focusQuest({ id: quest.id, title: quest.title })
    : undefined;
  const { restoreQuest } = useRestoreQuest();
  const { createQuest, isLoading: isCreating, error: createError } = useCreateQuest();
  const { updateQuest, isLoading: isUpdating, error: updateError } = useUpdateQuest();
  const { deleteQuest, isLoading: isDeleting, error: deleteError } = useDeleteQuest();
  const [boardActionError, setBoardActionError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [clonedQuest, setClonedQuest] = useState<Quest | null>(null);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [deletingQuest, setDeletingQuest] = useState<Quest | null>(null);
  interface PendingMove {
    from: QuestStatus;
    to: QuestStatus;
    xpReward: number;
  }
  const [moves, setMoves] = useState<Record<string, PendingMove>>({});
  const allLoadedQuests = useMemo(
    () => [...columns.open.quests, ...columns.in_progress.quests, ...columns.resolved.quests],
    [columns],
  );
  // Only the first load replaces the board with a spinner; refetches keep the current columns on screen.
  const isInitialLoading = isLoading && allLoadedQuests.length === 0;

  const effectiveStatus = useCallback((quest: Quest): QuestStatus => moves[quest.id]?.to ?? quest.status, [moves]);

  const refetchAll = useCallback(async () => {
    await Promise.all([refetch(), refetchProgress()]);
  }, [refetch, refetchProgress]);

  // The HUD comes from the server (all quests, not only the loaded pages); in-flight moves add an optimistic delta.
  const displayProgress = useMemo(() => {
    if (!progress) {
      return null;
    }
    const delta = Object.values(moves).reduce((sum, m) => sum + questXpDelta(m.from, m.to, m.xpReward), 0);
    return progressFromTotalXp(progress.totalXp + delta);
  }, [progress, moves]);
  const playerLevel = displayProgress?.level ?? null;
  const [levelUpData, setLevelUpData] = useState<number | null>(null);
  const prevLevelRef = useRef<number | null>(null);

  useEffect(() => {
    if (playerLevel === null) {
      return;
    }
    if (prevLevelRef.current !== null && playerLevel > prevLevelRef.current) {
      setLevelUpData(playerLevel);
    }
    prevLevelRef.current = playerLevel;
  }, [playerLevel]);

  // Live updates from other tabs/devices: refresh the columns, the HUD and the open detail drawer.
  const [realtimeTick, setRealtimeTick] = useState(0);
  useRealtimeRefresh(() => {
    void refetchAll();
    setRealtimeTick(tick => tick + 1);
  });

  const announceAchievements = useCallback(
    (unlocked?: Achievement[]) => {
      for (const achievement of unlocked ?? []) {
        showToast({
          message: t.board.achievementUnlocked(t.achievements.catalog[achievement.code]?.title ?? achievement.title),
          durationMs: 8000,
        });
      }
    },
    [showToast, t],
  );

  const clearMove = (questId: string) =>
    setMoves(prev => {
      const { [questId]: _removed, ...rest } = prev;
      return rest;
    });

  const moveQuestOptimistically = async (questId: string, targetStatus: QuestStatus) => {
    const quest = allLoadedQuests.find(q => q.id === questId);
    if (!quest) {
      return;
    }
    const previousStatus = effectiveStatus(quest);
    if (previousStatus === targetStatus) {
      return;
    }

    setBoardActionError(null);
    setMoves(prev => ({ ...prev, [questId]: { from: quest.status, to: targetStatus, xpReward: quest.xpReward } }));

    const rollback = () => {
      clearMove(questId);
      setBoardActionError(t.board.moveFailed);
      setLiveAnnouncement(t.board.moveFailed);
    };

    try {
      const updated = await updateQuest(questId, { status: targetStatus });
      if (!updated) {
        rollback();
      } else {
        setLiveAnnouncement(t.board.moved(quest.title, t.board.columns[targetStatus].title));
        announceAchievements(updated.newlyUnlockedAchievements);
        // Keep the optimistic position until the server state (columns + progress) has caught up.
        await refetchAll();
        clearMove(questId);
      }
    } catch {
      rollback();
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

  // Tags are remembered across filter changes so selecting one doesn't collapse the selector to a single option.
  const [knownTags, setKnownTags] = useState<string[]>([]);
  useEffect(() => {
    setKnownTags(prev => {
      const set = new Set(prev);
      for (const quest of allLoadedQuests) {
        for (const tag of quest.tags ?? []) {
          set.add(tag);
        }
      }
      return set.size === prev.length ? prev : Array.from(set).sort();
    });
  }, [allLoadedQuests]);
  const availableTags = knownTags;

  const displayColumns = useMemo(
    () =>
      localizedColumns.map(column => {
        const server = columns[column.status];
        const own = server.quests.filter(quest => effectiveStatus(quest) === column.status);
        const movedIn = allLoadedQuests
          .filter(quest => quest.status !== column.status && effectiveStatus(quest) === column.status)
          .map(quest => ({ ...quest, status: column.status }));
        const movedOut = server.quests.length - own.length;
        return {
          ...column,
          quests: [...movedIn, ...own.map(quest => ({ ...quest, status: column.status }))],
          count: Math.max(0, server.count - movedOut + movedIn.length),
          hasNextPage: server.hasNextPage,
          isLoadingMore: server.isLoadingMore,
        };
      }),
    [localizedColumns, columns, allLoadedQuests, effectiveStatus],
  );

  const handleCreateQuest = async (input: QuestInput) => {
    const created = await createQuest(input);
    if (created) {
      if (clonedStepTitles.length > 0) {
        try {
          await copyStepsToQuest(created.id, clonedStepTitles);
        } catch {
          setBoardActionError(t.board.duplicateStepsFailed);
        }
      }
      setIsCreateModalOpen(false);
      setClonedQuest(null);
      setClonedStepTitles([]);
      void refetchAll();
    }
    return Boolean(created);
  };

  const handleDuplicateQuest = (quest: Quest) => {
    setClonedQuest(quest);
    setClonedStepTitles([]);
    setIsCreateModalOpen(true);
    if ((quest.stepsCount ?? 0) > 0) {
      loadStepTitles(quest.id)
        .then(setClonedStepTitles)
        .catch(() => setClonedStepTitles([]));
    }
  };

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
    setClonedQuest(null);
    setClonedStepTitles([]);
  };

  const handleEditQuest = async (id: string, input: UpdateQuestInput) => {
    const updated = await updateQuest(id, input);
    if (updated) {
      setEditingQuest(null);
      void refetchAll();
    }
    return Boolean(updated);
  };

  const handleUndoDelete = async (questId: string) => {
    const restored = await restoreQuest(questId);
    if (restored) {
      void refetchAll();
      setLiveAnnouncement(t.board.restored);
    } else {
      setBoardActionError(t.board.undoFailed);
    }
  };

  const handleDeleteQuest = async (id: string) => {
    const title = deletingQuest?.title ?? t.board.quest;
    const success = await deleteQuest(id);
    if (success) {
      setDeletingQuest(null);
      void refetchAll();
      showToast({
        message: t.board.sentToGraveyard(title),
        actionLabel: t.board.undo,
        onAction: () => void handleUndoDelete(id),
      });
    }
    return success;
  };

  useBoardShortcuts({
    onNewQuest: () => setIsCreateModalOpen(true),
    onFocusSearch: () => searchInputRef.current?.focus(),
    onTrash: () => setIsTrashOpen(true),
    onEscape: () => filters.setSearch(''),
  });

  const classes = style();

  return (
    <Grid className={classes.page()}>
      <Col sm={12} className={classes.section()}>
        <QuestBoardHeader
          onCreateClick={() => setIsCreateModalOpen(true)}
          searchValue={filters.search}
          onSearchChange={filters.setSearch}
          searchInputRef={searchInputRef}
          selectedDifficulties={filters.difficulties}
          onDifficultyToggle={filters.toggleDifficulty}
          sortBy={filters.sortBy}
          onSortChange={filters.setSortBy}
          dueFilter={filters.dueFilter}
          onDueFilterChange={filters.setDueFilter}
          onTrashClick={() => setIsTrashOpen(true)}
          availableTags={availableTags}
          selectedTag={filters.tag}
          onTagChange={filters.setTag}
        />
      </Col>

      <Col sm={12} className={classes.section()}>
        <QuestPlayerHud
          progress={displayProgress}
          streakDays={progress?.currentStreakDays}
          achievements={progress?.achievements}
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
              {t.board.dismiss}
            </button>
          </div>
        </Col>
      )}

      {isInitialLoading && (
        <Col sm={12}>
          <div className={classes.columnsGrid()}>
            {localizedColumns.map(column => (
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
          <Button variant="secondary" onClick={() => void refetchAll()} className={classes.retryButton()}>
            {t.board.retry}
          </Button>
        </Col>
      )}

      {!isInitialLoading && !error && (
        <Col sm={12}>
          <nav aria-label={t.board.columnsNav} className={classes.jumpBar()}>
            {displayColumns.map(column => (
              <button
                key={column.status}
                type="button"
                className={classes.jumpPill()}
                onClick={() =>
                  document
                    .querySelector(`[data-status="${column.status}"]`)
                    ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
                }>
                {column.title} ({column.count})
              </button>
            ))}
          </nav>
          <div className={classes.columnsGrid()}>
            {displayColumns.map(column => (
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
                count={column.count}
                hasNextPage={column.hasNextPage}
                isLoadingMore={column.isLoadingMore}
                onLoadMore={status => void loadMore(status)}
                onOpenQuest={quest => setOpenQuestId(quest.id)}
                onFocusQuest={focusQuest}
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
                title: `${clonedQuest.title} ${t.quest.copySuffix}`,
                description: clonedQuest.description,
                difficulty: clonedQuest.difficulty,
                tags: clonedQuest.tags,
                dueDate: clonedQuest.dueDate,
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

      <QuestDetailDrawer
        questId={openQuestId}
        refreshKey={realtimeTick}
        onFocus={focusQuest}
        onClose={() => setOpenQuestId(null)}
        onChanged={unlocked => {
          announceAchievements(unlocked);
          void refetchAll();
        }}
      />

      <QuestTrashDrawer
        opened={isTrashOpen}
        onClose={() => setIsTrashOpen(false)}
        onRestored={() => void refetchAll()}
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
