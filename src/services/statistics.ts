import type { Database } from '../db/database';
import { activityRepo } from '../db/repositories';
import { startOfDay, startOfMonth, startOfWeek } from '../domain/dates';
import type { Material } from '../domain/types';
import { challengeTotals } from './challenges';

export interface PeriodSummary {
  total: number;
  previousTotal: number;
  /** One entry per day (week view) or per calendar week (month view). */
  buckets: { start: Date; count: number }[];
}
export interface Statistics {
  total: number;
  byMaterial: Record<Material, number>;
  completedChallenges: number;
  points: number;
  week: PeriodSummary;
  month: PeriodSummary;
}

async function summarize(db: Database, edges: Date[], previousStart: Date): Promise<PeriodSummary> {
  const count = (a: Date, b: Date) => activityRepo.count(db, a.toISOString(), b.toISOString());
  const buckets = [];
  for (let i = 0; i < edges.length - 1; i++) {
    buckets.push({ start: edges[i], count: await count(edges[i], edges[i + 1]) });
  }
  return {
    buckets,
    total: buckets.reduce((sum, b) => sum + b.count, 0),
    previousTotal: await count(previousStart, edges[0]),
  };
}

/** Counts of activities only. The app makes no claim about pollution or CO₂ avoided (SRS 3.8). */
export async function getStatistics(db: Database, now = new Date()): Promise<Statistics> {
  const byMaterial = await activityRepo.countByMaterial(db);
  const totals = await challengeTotals(db);
  const week = Array.from({ length: 8 }, (_, i) => startOfDay(startOfWeek(now), i));

  const month = [startOfMonth(now)];
  const monthEnd = startOfMonth(now, 1);
  for (let d = startOfWeek(month[0], 1); d < monthEnd; d = startOfDay(d, 7)) month.push(d);
  month.push(monthEnd);

  return {
    total: Object.values(byMaterial).reduce((a, b) => a + b, 0),
    byMaterial,
    completedChallenges: totals.completed,
    points: totals.points,
    week: await summarize(db, week, startOfWeek(now, -1)),
    month: await summarize(db, month, startOfMonth(now, -1)),
  };
}
