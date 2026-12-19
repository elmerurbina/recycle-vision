import { DatabaseSync } from 'node:sqlite';

import type { Database } from '../../src/db/database';
import { migrate } from '../../src/db/migrations';
import { seedContent } from '../../src/db/seed';

/** The app's Database interface on real SQLite, so tests run the real SQL. */
export function wrap(sqlite: DatabaseSync): Database {
  return {
    execAsync: async (sql) => sqlite.exec(sql),
    runAsync: async (sql, params) => ({ changes: Number(sqlite.prepare(sql).run(...params).changes) }),
    getAllAsync: async <T>(sql: string, params: (string | number | null)[]) =>
      sqlite.prepare(sql).all(...params) as T[],
    getFirstAsync: async <T>(sql: string, params: (string | number | null)[]) =>
      (sqlite.prepare(sql).get(...params) as T | undefined) ?? null,
  };
}

export async function openTestDb(path = ':memory:'): Promise<{ db: Database; sqlite: DatabaseSync }> {
  const sqlite = new DatabaseSync(path);
  const db = wrap(sqlite);
  await migrate(db);
  await seedContent(db);
  return { db, sqlite };
}
