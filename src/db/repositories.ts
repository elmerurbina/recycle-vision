import { DEFAULT_REGION } from '../content';
import {
  MATERIALS,
  type EarnedAchievement,
  type Guidance,
  type Language,
  type Material,
  type Preferences,
  type WasteActivity,
} from '../domain/types';
import type { Database } from './database';

const isMaterial = (v: unknown): v is Material => MATERIALS.includes(v as Material);

// ---------------------------------------------------------------- activities
interface ActivityRow {
  id: string;
  object_class: string;
  material_category: string | null;
  confidence: number | null;
  corrected_category: string | null;
  activity_date: string;
  guidance_id: string | null;
  challenge_id: string | null;
}

/** Returns null for a damaged record, so one bad row cannot break the history. */
export function parseActivity(r: ActivityRow): WasteActivity | null {
  const material = isMaterial(r.material_category) ? r.material_category : null;
  const corrected = isMaterial(r.corrected_category) ? r.corrected_category : null;
  if ((!material && !corrected) || Number.isNaN(Date.parse(r.activity_date))) return null;
  return {
    id: r.id,
    objectClass: r.object_class,
    materialCategory: material,
    confidence: r.confidence,
    correctedCategory: corrected,
    activityDate: r.activity_date,
    guidanceId: r.guidance_id,
    challengeId: r.challenge_id,
  };
}

export const activityRepo = {
  async insert(db: Database, a: WasteActivity): Promise<void> {
    await db.runAsync(
      `INSERT INTO waste_activity
         (id, object_class, material_category, confidence, corrected_category, activity_date, guidance_id, challenge_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        a.id,
        a.objectClass,
        a.materialCategory,
        a.confidence,
        a.correctedCategory,
        a.activityDate,
        a.guidanceId,
        a.challengeId,
      ],
    );
  },
  async list(db: Database, limit = -1): Promise<WasteActivity[]> {
    const rows = await db.getAllAsync<ActivityRow>(
      'SELECT * FROM waste_activity ORDER BY activity_date DESC, rowid DESC LIMIT ?',
      [limit],
    );
    return rows.map(parseActivity).filter((a) => a !== null);
  },
  async remove(db: Database, id: string): Promise<void> {
    await db.runAsync('DELETE FROM waste_activity WHERE id = ?', [id]);
  },
  async removeAll(db: Database): Promise<void> {
    await db.runAsync('DELETE FROM waste_activity', []);
  },
  async count(db: Database, from: string, to: string, material?: Material): Promise<number> {
    const row = await db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM waste_activity
       WHERE activity_date >= ? AND activity_date < ?
         AND (? IS NULL OR COALESCE(corrected_category, material_category) = ?)`,
      [from, to, material ?? null, material ?? null],
    );
    return row?.n ?? 0;
  },
  async countByMaterial(db: Database, from = '', to = '9999'): Promise<Record<Material, number>> {
    const rows = await db.getAllAsync<{ material: string; n: number }>(
      `SELECT COALESCE(corrected_category, material_category) AS material, COUNT(*) AS n
       FROM waste_activity WHERE activity_date >= ? AND activity_date < ? GROUP BY 1`,
      [from, to],
    );
    const result = Object.fromEntries(MATERIALS.map((m) => [m, 0])) as Record<Material, number>;
    for (const r of rows) if (isMaterial(r.material)) result[r.material] = r.n;
    return result;
  },
  /** Only answers the model got wrong; items picked by hand are not corrections. */
  async countCorrections(db: Database): Promise<number> {
    const row = await db.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM waste_activity WHERE corrected_category IS NOT NULL AND confidence IS NOT NULL',
      [],
    );
    return row?.n ?? 0;
  },
};

// ------------------------------------------------------------------ guidance
interface GuidanceRow {
  id: string;
  object_class: string;
  material_category: Material;
  recyclability: Guidance['recyclability'];
  instructions: string;
  preparation: string;
  warnings: string;
  region: string;
  version: string;
}

export const guidanceRepo = {
  /** Best match first: exact object before whole material, then the user's region before general. */
  async find(db: Database, objectClass: string, material: Material, region: string): Promise<Guidance | null> {
    const r = await db.getFirstAsync<GuidanceRow>(
      `SELECT * FROM recycling_guidance
       WHERE material_category = ? AND object_class IN (?, '*') AND region IN (?, ?)
       ORDER BY (region = ?) DESC, (object_class = ?) DESC`,
      [material, objectClass, region, DEFAULT_REGION, region, objectClass],
    );
    return (
      r && {
        id: r.id,
        objectClass: r.object_class,
        material: r.material_category,
        recyclability: r.recyclability,
        instructions: JSON.parse(r.instructions),
        preparation: JSON.parse(r.preparation),
        warnings: JSON.parse(r.warnings),
        region: r.region,
        version: r.version,
      }
    );
  },
};

// ------------------------------------------------------------------- lessons
export const lessonRepo = {
  async markRead(db: Database, lessonId: string, day: string, at: string): Promise<void> {
    await db.runAsync('INSERT OR IGNORE INTO lesson_read (lesson_id, read_on, read_at) VALUES (?, ?, ?)', [
      lessonId,
      day,
      at,
    ]);
  },
  async readIds(db: Database, from = '', to = '9999'): Promise<string[]> {
    const rows = await db.getAllAsync<{ lesson_id: string }>(
      'SELECT DISTINCT lesson_id FROM lesson_read WHERE read_at >= ? AND read_at < ?',
      [from, to],
    );
    return rows.map((r) => r.lesson_id);
  },
};

// -------------------------------------------------------------- achievements
export const achievementRepo = {
  async list(db: Database): Promise<EarnedAchievement[]> {
    const rows = await db.getAllAsync<{ id: string; achievement_code: string; earned_at: string }>(
      'SELECT id, achievement_code, earned_at FROM achievement ORDER BY earned_at',
      [],
    );
    return rows.map((r) => ({ id: r.id, code: r.achievement_code, earnedAt: r.earned_at }));
  },
  async award(db: Database, code: string, title: string, description: string, at: string): Promise<boolean> {
    const { changes } = await db.runAsync(
      'INSERT OR IGNORE INTO achievement (id, achievement_code, title, description, earned_at) VALUES (?, ?, ?, ?, ?)',
      [`achievement:${code}`, code, title, description, at],
    );
    return changes > 0;
  },
};

// --------------------------------------------------------------- preferences
const PROFILE = 'local';
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function defaultPreferences(language: Language): Preferences {
  return {
    language,
    theme: 'system',
    region: DEFAULT_REGION,
    notificationsEnabled: false,
    reminderTime: '18:00',
    notifyDaily: true,
    notifyChallenges: true,
    notifyIncomplete: true,
    onboardingCompleted: false,
  };
}

interface PreferencesRow {
  language: string;
  theme: string;
  region: string;
  notifications_enabled: number;
  reminder_time: string;
  notify_daily: number;
  notify_challenges: number;
  notify_incomplete: number;
  onboarding_completed: number;
}

export const preferencesRepo = {
  async load(db: Database, fallback: Preferences): Promise<Preferences> {
    const r = await db.getFirstAsync<PreferencesRow>('SELECT * FROM user_preferences WHERE id = ?', [PROFILE]);
    if (!r) return fallback;
    return {
      language: r.language === 'es' || r.language === 'en' ? r.language : fallback.language,
      theme: r.theme === 'light' || r.theme === 'dark' ? r.theme : 'system',
      region: r.region,
      notificationsEnabled: r.notifications_enabled === 1,
      reminderTime: TIME_PATTERN.test(r.reminder_time) ? r.reminder_time : fallback.reminderTime,
      notifyDaily: r.notify_daily === 1,
      notifyChallenges: r.notify_challenges === 1,
      notifyIncomplete: r.notify_incomplete === 1,
      onboardingCompleted: r.onboarding_completed === 1,
    };
  },
  async save(db: Database, p: Preferences): Promise<void> {
    await db.runAsync(
      `INSERT OR REPLACE INTO user_preferences
         (id, language, theme, region, notifications_enabled, reminder_time,
          notify_daily, notify_challenges, notify_incomplete, onboarding_completed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        PROFILE,
        p.language,
        p.theme,
        p.region,
        Number(p.notificationsEnabled),
        p.reminderTime,
        Number(p.notifyDaily),
        Number(p.notifyChallenges),
        Number(p.notifyIncomplete),
        Number(p.onboardingCompleted),
      ],
    );
  },
};
