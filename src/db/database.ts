/** The slice of expo-sqlite the app uses. Tests implement it on Node's SQLite. */
export type SqlValue = string | number | null;
export interface Database {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: SqlValue[]): Promise<{ changes: number }>;
  getAllAsync<T>(sql: string, params: SqlValue[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params: SqlValue[]): Promise<T | null>;
}

const queues = new WeakMap<Database, Promise<unknown>>();

/**
 * All writes go through here. Transactions on one connection run strictly one
 * after another, so two taps cannot interleave and reward a challenge twice.
 * Do not nest calls: the inner one would wait for the outer one forever.
 */
export function transaction<T>(db: Database, work: () => Promise<T>): Promise<T> {
  const previous = queues.get(db) ?? Promise.resolve();
  const next = previous.then(async () => {
    await db.execAsync('BEGIN IMMEDIATE');
    try {
      const result = await work();
      await db.execAsync('COMMIT');
      return result;
    } catch (e) {
      await db.execAsync('ROLLBACK');
      throw e;
    }
  });
  queues.set(
    db,
    next.catch(() => undefined),
  );
  return next;
}
