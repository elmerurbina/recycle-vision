import type { Database } from '../db/database';
import { achievementRepo, activityRepo, lessonRepo } from '../db/repositories';
import { challengeTotals } from './challenges';

/** Everything the user created, as one portable JSON document. */
export async function buildExport(db: Database, appVersion: string, now = new Date()) {
  const progress = await db.getAllAsync<{
    challenge_id: string;
    period_key: string;
    progress: number;
    completed: number;
    completed_at: string | null;
    points_awarded: number;
  }>('SELECT * FROM challenge_progress ORDER BY period_key', []);
  const activities = await activityRepo.list(db);
  const totals = await challengeTotals(db);
  return {
    app: 'RecycleVision',
    format: 1,
    appVersion,
    exportedAt: now.toISOString(),
    summary: {
      totalActivities: activities.length,
      byMaterial: await activityRepo.countByMaterial(db),
      points: totals.points,
      completedChallenges: totals.completed,
    },
    activities,
    challengeProgress: progress.map((p) => ({
      challengeId: p.challenge_id,
      period: p.period_key,
      progress: p.progress,
      completed: p.completed === 1,
      completedAt: p.completed_at,
      points: p.points_awarded,
    })),
    achievements: (await achievementRepo.list(db)).map(({ code, earnedAt }) => ({ code, earnedAt })),
    lessonsRead: await lessonRepo.readIds(db),
  };
}
