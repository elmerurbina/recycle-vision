import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { Database } from '../db/database';
import { localDay } from '../domain/dates';
import { guarded, logError } from '../domain/errors';
import { buildExport } from './export';

/**
 * Removes a temporary photo. Both the camera and the picker hand over copies in
 * the cache folder; anything outside it belongs to the user and is left alone.
 */
export function discardPhoto(uri: string): void {
  if (!uri.startsWith(Paths.cache.uri)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (e) {
    logError(e); // the system clears the cache folder anyway
  }
}

/** Writes the export to the cache and opens the share sheet, so the user picks where it goes. */
export function exportData(db: Database, appVersion: string): Promise<void> {
  return guarded('export_failed', async () => {
    const now = new Date();
    const content = JSON.stringify(await buildExport(db, appVersion, now), null, 2);
    const file = new File(Paths.cache, `recyclevision-${localDay(now)}.json`);
    file.create({ overwrite: true });
    await file.write(content);
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json' });
  });
}
