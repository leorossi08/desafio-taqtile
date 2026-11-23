import { addQuestStep, getQuest } from '@data/quests/quests.datasource';

/** Returns the step titles of a quest, in order, so they can be copied to a duplicate. */
export async function loadStepTitles(questId: string): Promise<string[]> {
  const detail = await getQuest(questId);
  return detail.steps.map(step => step.title);
}

/** Adds the given steps (all pending) to a freshly created quest, preserving order. */
export async function copyStepsToQuest(questId: string, titles: string[]): Promise<void> {
  for (const title of titles) {
    await addQuestStep(questId, title);
  }
}
