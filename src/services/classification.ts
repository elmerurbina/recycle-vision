import { confidenceLevel } from '../config/detection';
import { CLASS_MAP, type ClassMap } from '../content';
import type { Detection, RawDetection } from '../domain/types';

/** Object-to-material mapping. `labels` is the model's own class list, in output order. */
export function classify(raw: RawDetection[], labels: readonly string[], map: ClassMap = CLASS_MAP): Detection[] {
  return raw.map((d, i) => {
    const label = labels[d.classIndex];
    const entry = label === undefined ? undefined : map[label];
    return {
      id: String(i),
      objectClass: entry?.objectClass ?? label ?? 'unknown',
      material: entry?.material ?? null,
      mapping: !entry ? 'unknown' : entry.material ? 'identified' : 'unsupported',
      confidence: d.confidence,
      level: confidenceLevel(d.confidence),
      box: d.box,
    };
  });
}
