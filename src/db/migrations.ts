import { transaction, type Database } from './database';

/**
 * Append only: never edit a migration that has shipped. The array index + 1 is
 * stored in PRAGMA user_version. See docs/DATABASE.md.
 */
export const MIGRATIONS: string[] = [
  // 1 – initial schema
  `
  CREATE TABLE recycling_guidance (
    id TEXT PRIMARY KEY NOT NULL,
    object_class TEXT NOT NULL,
    material_category TEXT NOT NULL,
    recyclability TEXT NOT NULL,
    instructions TEXT NOT NULL,
    preparation TEXT NOT NULL,
    warnings TEXT NOT NULL,
    region TEXT NOT NULL,
    version TEXT NOT NULL
  );
  CREATE INDEX idx_guidance_lookup ON recycling_guidance (region, material_category, object_class);

  CREATE TABLE challenge (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    target INTEGER NOT NULL CHECK (target > 0),
    points INTEGER NOT NULL CHECK (points >= 0),
    frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'permanent')),
    rule TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE waste_activity (
    id TEXT PRIMARY KEY NOT NULL,
    object_class TEXT NOT NULL,
    material_category TEXT,
    confidence REAL CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
    corrected_category TEXT,
    activity_date TEXT NOT NULL,
    guidance_id TEXT,
    challenge_id TEXT REFERENCES challenge (id) ON DELETE SET NULL,
    CHECK (material_category IS NOT NULL OR corrected_category IS NOT NULL)
  );
  CREATE INDEX idx_activity_date ON waste_activity (activity_date);

  CREATE TABLE challenge_progress (
    id TEXT PRIMARY KEY NOT NULL,
    challenge_id TEXT NOT NULL REFERENCES challenge (id) ON DELETE CASCADE,
    period_key TEXT NOT NULL,
    progress INTEGER NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    points_awarded INTEGER NOT NULL DEFAULT 0,
    UNIQUE (challenge_id, period_key)
  );

  CREATE TABLE achievement (
    id TEXT PRIMARY KEY NOT NULL,
    achievement_code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    earned_at TEXT NOT NULL
  );

  CREATE TABLE lesson_read (
    lesson_id TEXT NOT NULL,
    read_on TEXT NOT NULL,
    read_at TEXT NOT NULL,
    PRIMARY KEY (lesson_id, read_on)
  );

  CREATE TABLE user_preferences (
    id TEXT PRIMARY KEY NOT NULL,
    language TEXT NOT NULL,
    theme TEXT NOT NULL,
    region TEXT NOT NULL,
    notifications_enabled INTEGER NOT NULL,
    reminder_time TEXT NOT NULL,
    notify_daily INTEGER NOT NULL,
    notify_challenges INTEGER NOT NULL,
    notify_incomplete INTEGER NOT NULL,
    onboarding_completed INTEGER NOT NULL
  );
  `,
];

export async function migrate(db: Database): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;
  if (current > MIGRATIONS.length) throw new Error('Database was created by a newer app version');
  for (let v = current; v < MIGRATIONS.length; v++) {
    // The version is bumped in the same transaction, so a crash leaves either both or neither.
    await transaction(db, () => db.execAsync(`${MIGRATIONS[v]}\nPRAGMA user_version = ${v + 1};`));
  }
}
