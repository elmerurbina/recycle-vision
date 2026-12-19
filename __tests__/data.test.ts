import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { CHALLENGES, LESSONS } from '../src/content';
import { transaction, type Database } from '../src/db/database';
import { migrate, MIGRATIONS } from '../src/db/migrations';
import {
  achievementRepo,
  activityRepo,
  defaultPreferences,
  guidanceRepo,
  preferencesRepo,
} from '../src/db/repositories';
import { seedContent } from '../src/db/seed';
import { periodFor, startOfDay } from '../src/domain/dates';
import type { Material, WasteActivity } from '../src/domain/types';
import {
  completeLesson,
  confirmActivity,
  deleteActivity,
  deleteAllActivities,
  eraseAllData,
  reportChallengeDone,
} from '../src/services/activities';
import { challengeTotals, listChallenges, pickDaily } from '../src/services/challenges';
import { buildExport } from '../src/services/export';
import { planNotifications } from '../src/services/notificationPlan';
import { getStatistics } from '../src/services/statistics';
import { openTestDb } from './helpers/testDb';

const NOW = new Date(2026, 11, 16, 12); // a Wednesday, local time
const day = (offset: number) => new Date(2026, 11, 16 + offset, 12);

let db: Database;
let nextId = 0;
beforeEach(async () => {
  ({ db } = await openTestDb());
});

const scan = (material: Material, now = NOW, detected: Material | null = material) =>
  confirmActivity(
    db,
    { objectClass: 'plastic_item', material, detected: { material: detected, confidence: 0.9 } },
    { id: `a${nextId++}`, region: 'general', now },
  );
const progressOf = async (id: string, now = NOW) => (await listChallenges(db, now)).find((c) => c.id === id);

describe('database', () => {
  it('migrates once and keeps data between sessions', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'recyclevision-'));
    try {
      const path = join(dir, 'app.db');
      const first = await openTestDb(path);
      await confirmActivity(first.db, { objectClass: 'glass_jar', material: 'GLASS' }, { id: 'x', region: 'general' });
      first.sqlite.close();

      const second = await openTestDb(path);
      expect(await activityRepo.list(second.db)).toHaveLength(1);
      const version = await second.db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
      expect(version?.user_version).toBe(MIGRATIONS.length);
      second.sqlite.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('refuses a database from a newer version', async () => {
    await db.execAsync('PRAGMA user_version = 999');
    await expect(migrate(db)).rejects.toThrow('newer');
  });
  it('rolls back a write that fails half way', async () => {
    await expect(
      transaction(db, async () => {
        await activityRepo.insert(db, activity('lost'));
        throw new Error('interrupted');
      }),
    ).rejects.toThrow('interrupted');
    expect(await activityRepo.list(db)).toEqual([]);
    await scan('PAPER'); // the queue still works afterwards
    expect(await activityRepo.list(db)).toHaveLength(1);
  });
  it('skips damaged records', async () => {
    await scan('PAPER');
    await activityRepo.insert(db, { ...activity('bad-date'), activityDate: 'not a date' });
    await activityRepo.insert(db, { ...activity('bad-material'), materialCategory: 'CHEESE' as Material });
    expect(await activityRepo.list(db)).toHaveLength(1);
  });
  it('stores preferences and repairs invalid ones', async () => {
    const saved = { ...defaultPreferences('es'), reminderTime: '07:30', notificationsEnabled: true };
    await preferencesRepo.save(db, saved);
    expect(await preferencesRepo.load(db, defaultPreferences('en'))).toEqual(saved);
    await db.runAsync("UPDATE user_preferences SET reminder_time = '99:99', language = 'xx'", []);
    expect(await preferencesRepo.load(db, defaultPreferences('en'))).toMatchObject({
      reminderTime: '18:00',
      language: 'en',
    });
  });
});

function activity(id: string): WasteActivity {
  return {
    id,
    objectClass: 'paper_item',
    materialCategory: 'PAPER',
    confidence: 0.9,
    correctedCategory: null,
    activityDate: NOW.toISOString(),
    guidanceId: null,
    challengeId: null,
  };
}

describe('guidance', () => {
  const find = async (object: string, material: Material, region: string) =>
    (await guidanceRepo.find(db, object, material, region))?.id;

  it('prefers the exact object, then the whole material', async () => {
    expect(await find('plastic_bottle', 'PLASTIC', 'general')).toBe('general:plastic:plastic_bottle');
    expect(await find('plastic_item', 'PLASTIC', 'general')).toBe('general:plastic:*');
  });
  it('prefers the region and falls back to general rules', async () => {
    expect(await find('glass_jar', 'GLASS', 'limited')).toBe('limited:glass:glass_jar');
    expect(await find('glass_item', 'GLASS', 'limited')).toBe('limited:glass:*');
    expect(await find('aluminum_can', 'METAL', 'limited')).toBe('general:metal:aluminum_can');
    expect(await find('aluminum_can', 'METAL', 'nowhere')).toBe('general:metal:aluminum_can');
  });
});

describe('activities', () => {
  it('records the model answer, its confidence and the guidance', async () => {
    await scan('PLASTIC');
    expect((await activityRepo.list(db))[0]).toMatchObject({
      materialCategory: 'PLASTIC',
      confidence: 0.9,
      correctedCategory: null,
      guidanceId: 'general:plastic:*',
      activityDate: NOW.toISOString(),
    });
  });
  it('keeps the wrong answer next to the correction and counts the correction', async () => {
    await scan('GLASS', NOW, 'PLASTIC');
    expect((await activityRepo.list(db))[0]).toMatchObject({ materialCategory: 'PLASTIC', correctedCategory: 'GLASS' });
    expect((await getStatistics(db, NOW)).byMaterial).toMatchObject({ PLASTIC: 0, GLASS: 1 });
    expect(await activityRepo.countCorrections(db)).toBe(1);
  });
  it('does not call a category chosen by hand a correction', async () => {
    await confirmActivity(db, { objectClass: 'glass_jar', material: 'GLASS' }, { id: 'm', region: 'general', now: NOW });
    expect((await activityRepo.list(db))[0]).toMatchObject({ confidence: null, correctedCategory: 'GLASS' });
    expect(await activityRepo.countCorrections(db)).toBe(0);
  });
  it('deletes one or all', async () => {
    await scan('PAPER');
    await scan('GLASS');
    await deleteActivity(db, (await activityRepo.list(db))[0].id, NOW);
    expect(await activityRepo.list(db)).toHaveLength(1);
    await deleteAllActivities(db, NOW);
    expect(await activityRepo.list(db)).toEqual([]);
  });
  it('erases everything but the bundled content', async () => {
    await scan('PAPER');
    await preferencesRepo.save(db, defaultPreferences('es'));
    await eraseAllData(db);
    const data = await buildExport(db, '1.0.0', NOW);
    expect(data).toMatchObject({ activities: [], challengeProgress: [], achievements: [], lessonsRead: [] });
    expect((await listChallenges(db, NOW)).length).toBeGreaterThan(0);
  });
});

describe('challenges', () => {
  it('completes Paper Guardian on the fifth paper item, once', async () => {
    const done: string[] = [];
    for (let i = 0; i < 7; i++) done.push(...(await scan('PAPER')).challenges.map((c) => c.id));
    expect(done.filter((id) => id === 'weekly-paper-guardian')).toHaveLength(1);
    expect(await progressOf('weekly-paper-guardian')).toMatchObject({ completed: true, progress: 5 });
  });
  it('never pays twice, even after deleting and scanning again', async () => {
    for (let i = 0; i < 5; i++) await scan('PAPER');
    const { points } = await challengeTotals(db);
    await deleteAllActivities(db, NOW);
    for (let i = 0; i < 5; i++) await scan('PAPER');
    expect((await challengeTotals(db)).points).toBe(points);
  });
  it('pays once when two writes arrive together', async () => {
    for (let i = 0; i < 4; i++) await scan('PAPER');
    const results = await Promise.all([scan('PAPER'), scan('PAPER')]);
    const ids = results.flatMap((r) => r.challenges.map((c) => c.id));
    expect(ids.filter((id) => id === 'weekly-paper-guardian')).toHaveLength(1);
  });
  it('starts again in the next period', async () => {
    for (let i = 0; i < 5; i++) await scan('PAPER');
    expect(await progressOf('weekly-paper-guardian', day(7))).toMatchObject({ completed: false, progress: 0 });
  });
  it('lowers unfinished progress when an activity is deleted', async () => {
    await scan('PAPER');
    await scan('PAPER');
    await deleteActivity(db, (await activityRepo.list(db))[0].id, NOW);
    expect((await progressOf('weekly-paper-guardian'))?.progress).toBe(1);
  });
  it('completes Recycling Explorer with all five categories', async () => {
    for (const m of ['PLASTIC', 'PAPER', 'GLASS', 'METAL'] as const) await scan(m);
    expect((await progressOf('explorer'))?.progress).toBe(4);
    const rewards = await scan('ORGANIC');
    expect(rewards.challenges.map((c) => c.id)).toContain('explorer');
    expect(rewards.achievements).toContain('five_materials');
  });
  it('counts the lessons on organic waste', async () => {
    for (const l of LESSONS.filter((x) => x.material === 'ORGANIC')) await completeLesson(db, l.id, NOW);
    expect((await progressOf('weekly-organic'))?.completed).toBe(true);
  });
  it('accepts only habits as self-reported, once per day', async () => {
    const habit = CHALLENGES.find((c) => c.id === 'daily-plastic-free')!;
    const daily = CHALLENGES.filter((c) => c.frequency === 'daily');
    const offset = [0, 1, 2, 3, 4].find((d) => pickDaily(daily, day(d)).includes(habit))!;
    expect((await reportChallengeDone(db, habit.id, day(offset))).challenges).toHaveLength(1);
    expect((await reportChallengeDone(db, habit.id, day(offset))).challenges).toHaveLength(0);
    expect((await reportChallengeDone(db, 'explorer', NOW)).challenges).toHaveLength(0);
  });
  it('rotates through every daily challenge', () => {
    const seen = new Set([0, 1, 2, 3, 4].flatMap((d) => pickDaily(['a', 'b', 'c', 'd', 'e'], day(d))));
    expect(seen.size).toBe(5);
  });
  it('awards each achievement once', async () => {
    expect((await scan('PAPER')).achievements).toContain('first_step');
    expect((await scan('PAPER')).achievements).not.toContain('first_step');
    expect((await achievementRepo.list(db)).filter((a) => a.code === 'first_step')).toHaveLength(1);
  });
});

describe('statistics', () => {
  it('splits activity by local day, week and month', async () => {
    await scan('PAPER', day(0));
    await scan('PAPER', day(-2)); // Monday
    await scan('GLASS', day(-3)); // Sunday, previous week
    await scan('METAL', new Date(2026, 10, 30, 23, 59)); // previous month
    const s = await getStatistics(db, NOW);
    expect(s.total).toBe(4);
    expect(s.week).toMatchObject({ total: 2, previousTotal: 1 });
    expect(s.week.buckets.map((b) => b.count)).toEqual([1, 0, 1, 0, 0, 0, 0]);
    expect(s.month).toMatchObject({ total: 3, previousTotal: 1 });
  });
  it('covers each month completely, without gaps or overlaps', async () => {
    for (let m = 0; m < 12; m++) {
      for (const d of [1, 15, 28]) {
        const { buckets } = (await getStatistics(db, new Date(2026, m, d))).month;
        expect(buckets[0].start).toEqual(new Date(2026, m, 1));
        buckets.slice(1).forEach((b, i) => expect(b.start > buckets[i].start).toBe(true));
      }
    }
  });
  it('gives periods that include now and end where the next begins', () => {
    const today = periodFor('daily', NOW);
    expect(today.from <= NOW.toISOString() && NOW.toISOString() < today.to).toBe(true);
    expect(periodFor('daily', startOfDay(NOW, 1)).from).toBe(today.to);
    expect(periodFor('weekly', day(4)).key).toBe(periodFor('weekly', day(-2)).key);
    expect(periodFor('weekly', day(5)).key).not.toBe(periodFor('weekly', NOW).key);
  });
});

describe('notifications', () => {
  const on = { ...defaultPreferences('es'), notificationsEnabled: true, reminderTime: '07:30' };

  it('plans nothing when reminders are off', async () => {
    expect(planNotifications(defaultPreferences('es'), await listChallenges(db, NOW), NOW)).toEqual([]);
  });
  it('uses the chosen time and never plans in the past', async () => {
    const plan = planNotifications(on, await listChallenges(db, NOW), NOW);
    expect(plan.find((n) => n.id === 'daily')?.when).toEqual({ hour: 7, minute: 30 });
    for (const n of plan) if ('date' in n.when) expect(n.when.date > NOW).toBe(true);
    expect(plan.filter((n) => n.id.startsWith('challenge-'))).toHaveLength(6); // today's 9:00 has passed
  });
  it('reminds about a started weekly challenge on Sunday', async () => {
    await scan('PAPER');
    const n = planNotifications(on, await listChallenges(db, NOW), NOW).find((x) => x.id === 'incomplete');
    expect(n?.when).toEqual({ date: new Date(2026, 11, 20, 17) });
    expect(n?.body).toContain('1 de 5');
  });
});

it('seeding again keeps progress', async () => {
  await scan('PAPER');
  await seedContent(db);
  expect((await progressOf('weekly-paper-guardian'))?.progress).toBe(1);
});
