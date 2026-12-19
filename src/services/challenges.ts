import { ACHIEVEMENTS, LESSONS, type AchievementMetric } from '../content';
import type { Database } from '../db/database';
import { achievementRepo, activityRepo, lessonRepo } from '../db/repositories';
import { dayNumber, periodFor, type Period } from '../domain/dates';
import type { Challenge, ChallengeView, Material } from '../domain/types';

const DAILY_CHALLENGES_SHOWN = 2;

interface ChallengeRow {
  id: string;
  title: string;
  description: string;
  category: string;
  target: number;
  points: number;
  frequency: Challenge['frequency'];
  rule: string;
}

/** Each day moves on by as many challenges as are shown, so all of them come round. */
export function pickDaily<T>(all: T[], now: Date, count = DAILY_CHALLENGES_SHOWN): T[] {
  if (all.length <= count) return all;
  const start = (dayNumber(now) * count) % all.length;
  return Array.from({ length: count }, (_, i) => all[(start + i) % all.length]);
}

async function currentChallenges(db: Database, now: Date): Promise<Challenge[]> {
  const rows = await db.getAllAsync<ChallengeRow>(
    `SELECT id, title, description, category, target, points, frequency, rule
     FROM challenge WHERE active = 1 ORDER BY rowid`,
    [],
  );
  const all = rows.map(
    (r): Challenge => ({
      ...r,
      title: JSON.parse(r.title),
      description: JSON.parse(r.description),
      rule: JSON.parse(r.rule),
      active: true,
    }),
  );
  const of = (f: Challenge['frequency']) => all.filter((c) => c.frequency === f);
  return [...pickDaily(of('daily'), now), ...of('weekly'), ...of('permanent')];
}

/** Current value of a challenge, or null when only the user can tell. */
async function measure(db: Database, { rule }: Challenge, { from, to }: Period): Promise<number | null> {
  switch (rule.type) {
    case 'count_activities':
      return activityRepo.count(db, from, to, rule.material);
    case 'distinct_materials': {
      const counts = await activityRepo.countByMaterial(db, from, to);
      return Object.values(counts).filter((n) => n > 0).length;
    }
    case 'read_lessons': {
      const read = await lessonRepo.readIds(db, from, to);
      return LESSONS.filter((l) => read.includes(l.id) && (!rule.material || l.material === rule.material)).length;
    }
    case 'self_report':
      return null;
  }
}

/** Stores progress and, the first time the target is met in a period, the reward. */
async function record(db: Database, c: Challenge, period: Period, value: number, now: Date): Promise<boolean> {
  const progress = Math.min(value, c.target);
  await db.runAsync(
    `INSERT INTO challenge_progress (id, challenge_id, period_key, progress) VALUES (?, ?, ?, ?)
     ON CONFLICT (challenge_id, period_key) DO UPDATE SET progress = excluded.progress WHERE completed = 0`,
    [`${c.id}|${period.key}`, c.id, period.key, progress],
  );
  if (progress < c.target) return false;
  // The "completed = 0" guard is what makes a second reward impossible.
  const { changes } = await db.runAsync(
    `UPDATE challenge_progress SET completed = 1, completed_at = ?, points_awarded = ?
     WHERE challenge_id = ? AND period_key = ? AND completed = 0`,
    [now.toISOString(), c.points, c.id, period.key],
  );
  return changes > 0;
}

export interface Rewards {
  challenges: Challenge[];
  /** Achievement codes. */
  achievements: string[];
}

/** Recomputes progress from stored events. Call inside a transaction after any event. */
export async function syncProgress(db: Database, now: Date): Promise<Rewards> {
  const challenges: Challenge[] = [];
  for (const c of await currentChallenges(db, now)) {
    const period = periodFor(c.frequency, now);
    const value = await measure(db, c, period);
    if (value !== null && (await record(db, c, period, value, now))) challenges.push(c);
  }
  return { challenges, achievements: await awardAchievements(db, now) };
}

/** For habits the app cannot observe. Anything else must be earned through events. */
export async function selfReport(db: Database, challengeId: string, now: Date): Promise<Rewards> {
  const c = (await currentChallenges(db, now)).find((x) => x.id === challengeId);
  if (c?.rule.type !== 'self_report') return { challenges: [], achievements: [] };
  const done = await record(db, c, periodFor(c.frequency, now), c.target, now);
  return { challenges: done ? [c] : [], achievements: await awardAchievements(db, now) };
}

export async function challengeTotals(db: Database): Promise<{ completed: number; points: number }> {
  const row = await db.getFirstAsync<{ completed: number; points: number }>(
    `SELECT COUNT(*) AS completed, COALESCE(SUM(points_awarded), 0) AS points
     FROM challenge_progress WHERE completed = 1`,
    [],
  );
  return row ?? { completed: 0, points: 0 };
}

async function awardAchievements(db: Database, now: Date): Promise<string[]> {
  const byMaterial = Object.values(await activityRepo.countByMaterial(db));
  const totals = await challengeTotals(db);
  const metrics: Record<AchievementMetric, number> = {
    activities: byMaterial.reduce((a, b) => a + b, 0),
    materials: byMaterial.filter((n) => n > 0).length,
    corrections: await activityRepo.countCorrections(db),
    challenges: totals.completed,
    points: totals.points,
    lessons: (await lessonRepo.readIds(db)).length,
  };
  const earned: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (metrics[a.metric] < a.threshold) continue;
    const title = JSON.stringify(a.title);
    const description = JSON.stringify(a.description);
    if (await achievementRepo.award(db, a.code, title, description, now.toISOString())) earned.push(a.code);
  }
  return earned;
}

export async function listChallenges(db: Database, now: Date): Promise<ChallengeView[]> {
  const rows = await db.getAllAsync<{
    id: string;
    progress: number;
    completed: number;
    completed_at: string | null;
  }>('SELECT id, progress, completed, completed_at FROM challenge_progress', []);
  const byId = new Map(rows.map((r) => [r.id, r]));
  return (await currentChallenges(db, now)).map((c) => {
    const periodKey = periodFor(c.frequency, now).key;
    const p = byId.get(`${c.id}|${periodKey}`);
    return {
      ...c,
      periodKey,
      progress: p?.progress ?? 0,
      completed: p?.completed === 1,
      completedAt: p?.completed_at ?? null,
    };
  });
}

/** The first open challenge that a new activity counts towards, if any. */
export async function matchingChallenge(db: Database, material: Material, now: Date): Promise<string | null> {
  const match = (await listChallenges(db, now)).find(
    ({ rule, completed }) =>
      !completed && rule.type === 'count_activities' && (!rule.material || rule.material === material),
  );
  return match?.id ?? null;
}
