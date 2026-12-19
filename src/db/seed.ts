import { CHALLENGES, GUIDANCE } from '../content';
import { transaction, type Database } from './database';

const UPSERT_CHALLENGE = `
  INSERT INTO challenge (id, title, description, category, target, points, frequency, rule, active)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT (id) DO UPDATE SET
    title = excluded.title, description = excluded.description, category = excluded.category,
    target = excluded.target, points = excluded.points, frequency = excluded.frequency,
    rule = excluded.rule, active = excluded.active`;

/**
 * Copies bundled content into SQLite at every start. Upserts keep challenge
 * progress intact, and content can change without touching the AI model.
 */
export function seedContent(db: Database): Promise<void> {
  return transaction(db, async () => {
    await db.runAsync('DELETE FROM recycling_guidance', []);
    for (const g of GUIDANCE) {
      await db.runAsync(
        `INSERT INTO recycling_guidance
           (id, object_class, material_category, recyclability, instructions, preparation, warnings, region, version)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          g.id,
          g.objectClass,
          g.material,
          g.recyclability,
          JSON.stringify(g.instructions),
          JSON.stringify(g.preparation),
          JSON.stringify(g.warnings),
          g.region,
          g.version,
        ],
      );
    }
    // Challenges dropped from the bundle stay for history, but are no longer offered.
    await db.runAsync('UPDATE challenge SET active = 0', []);
    for (const c of CHALLENGES) {
      await db.runAsync(UPSERT_CHALLENGE, [
        c.id,
        JSON.stringify(c.title),
        JSON.stringify(c.description),
        c.category,
        c.target,
        c.points,
        c.frequency,
        JSON.stringify(c.rule),
        c.active ? 1 : 0,
      ]);
    }
  });
}
