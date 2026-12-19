# Database

SQLite file `recyclevision.db`, in the app's private storage. Schema: [src/db/migrations.ts](../src/db/migrations.ts).

## Tables

| Table | Contents | Source |
|---|---|---|
| `waste_activity` | Confirmed identifications | User |
| `challenge_progress` | Progress, completion and points per challenge **and period** | User |
| `achievement` | Earned badges | User |
| `lesson_read` | Lessons read, once per day | User |
| `user_preferences` | One row of settings | User |
| `challenge` | Challenge definitions | Bundled JSON |
| `recycling_guidance` | Disposal rules by object, material and region | Bundled JSON |

Differences from SRS section 7.2:

- `waste_activity.confidence` and `material_category` can be null, for items the user picked by hand.
- `challenge_progress` has `period_key` (`daily:2026-12-18`, `weekly:2026-12-14`, `always`) and `points_awarded`. `UNIQUE (challenge_id, period_key)` plus a `completed = 0` guard prevents duplicate rewards.
- `recycling_guidance` has a separate `preparation` column.
- `user_preferences` has the region and one switch per kind of notification.
- `lesson_read` is new: learning challenges need an event to count.

Texts in bundled tables are JSON objects with `en` and `es`.

## Rules

- **Dates** are stored as UTC ISO strings. Days, weeks (from Monday) and months follow the phone's time zone.
- **Writes** go through `transaction()` in `src/db/database.ts`, which runs them one at a time and rolls back on failure. Never nest it.
- **Bundled content** is copied in again at every start, so changing the JSON is enough to update it.
- **Deleting activities** keeps points already earned. "Erase everything" removes all user tables.

## Adding a migration

1. Append one SQL string to `MIGRATIONS`. Never edit or reorder the existing ones.
2. The schema version (`PRAGMA user_version`) is raised in the same transaction.
3. Run `npm test`.
