import { transaction, type Database } from '../db/database';
import { activityRepo, guidanceRepo, lessonRepo } from '../db/repositories';
import { localDay } from '../domain/dates';
import type { Material, WasteActivity } from '../domain/types';
import { matchingChallenge, selfReport, syncProgress, type Rewards } from './challenges';

export interface ConfirmedItem {
  /** What the user accepted as the object. */
  objectClass: string;
  /** What the user accepted as the material. */
  material: Material;
  /** What the model said. Absent when the category was picked by hand. */
  detected?: { material: Material | null; confidence: number };
}

/** Keeps the model's answer and the user's answer apart, so corrections stay visible. */
export function buildActivity(
  item: ConfirmedItem,
  context: { id: string; now: Date; guidanceId: string | null; challengeId: string | null },
): WasteActivity {
  const detected = item.detected?.material ?? null;
  return {
    id: context.id,
    objectClass: item.objectClass,
    materialCategory: detected,
    confidence: item.detected?.confidence ?? null,
    correctedCategory: detected === item.material ? null : item.material,
    activityDate: context.now.toISOString(),
    guidanceId: context.guidanceId,
    challengeId: context.challengeId,
  };
}

/** Activity, challenge progress and rewards are stored together or not at all. */
export function confirmActivity(
  db: Database,
  item: ConfirmedItem,
  { id, region, now = new Date() }: { id: string; region: string; now?: Date },
): Promise<Rewards> {
  return transaction(db, async () => {
    const guidance = await guidanceRepo.find(db, item.objectClass, item.material, region);
    const challengeId = await matchingChallenge(db, item.material, now);
    await activityRepo.insert(db, buildActivity(item, { id, now, guidanceId: guidance?.id ?? null, challengeId }));
    return syncProgress(db, now);
  });
}

export function deleteActivity(db: Database, id: string, now = new Date()): Promise<void> {
  return transaction(db, async () => {
    await activityRepo.remove(db, id);
    await syncProgress(db, now);
  });
}

export function deleteAllActivities(db: Database, now = new Date()): Promise<void> {
  return transaction(db, async () => {
    await activityRepo.removeAll(db);
    await syncProgress(db, now);
  });
}

/** Erases everything the user created, settings included. Bundled content stays. */
export function eraseAllData(db: Database): Promise<void> {
  return transaction(db, async () => {
    for (const table of ['waste_activity', 'challenge_progress', 'achievement', 'lesson_read', 'user_preferences']) {
      await db.runAsync(`DELETE FROM ${table}`, []);
    }
  });
}

export function completeLesson(db: Database, lessonId: string, now = new Date()): Promise<Rewards> {
  return transaction(db, async () => {
    await lessonRepo.markRead(db, lessonId, localDay(now), now.toISOString());
    return syncProgress(db, now);
  });
}

export function reportChallengeDone(db: Database, challengeId: string, now = new Date()): Promise<Rewards> {
  return transaction(db, () => selfReport(db, challengeId, now));
}
