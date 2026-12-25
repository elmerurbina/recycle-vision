import { confidenceLevel, EXACT_ITEM_FROM, GENERAL_ITEMS } from '../config/detection';
import { CLASS_MAP, type ClassMap } from '../content';
import type { Detection, RawDetection } from '../domain/types';

/**
 * When no single item is clear, adds up the evidence for all items of the same material. A torn package may be
 * 40 % bag and 40 % container, and still be plastic for sure.
 */
function byMaterial(d: RawDetection, labels: readonly string[], map: ClassMap) {
  const material = map[labels[d.classIndex]]?.material;
  const general = material && GENERAL_ITEMS[material];
  if (!general || !d.scores || d.confidence >= EXACT_ITEM_FROM) return null;
  const none = d.scores.reduce((p, s, i) => (map[labels[i]]?.material === material ? p * (1 - s) : p), 1);
  return 1 - none > d.confidence ? { objectClass: general, confidence: 1 - none } : null;
}

/** Object-to-material mapping. `labels` is the model's own class list, in output order. */
export function classify(raw: RawDetection[], labels: readonly string[], map: ClassMap = CLASS_MAP): Detection[] {
  return raw
    .map((d) => {
      const label = labels[d.classIndex];
      const entry = label === undefined ? undefined : map[label];
      const general = byMaterial(d, labels, map);
      const confidence = general?.confidence ?? d.confidence;
      return {
        objectClass: general?.objectClass ?? entry?.objectClass ?? label ?? 'unknown',
        material: entry?.material ?? null,
        mapping: !entry ? ('unknown' as const) : entry.material ? ('identified' as const) : ('unsupported' as const),
        confidence,
        level: confidenceLevel(confidence),
        box: d.box,
      };
    })
    .sort((a, b) => b.confidence - a.confidence)
    .map((d, i) => ({ id: String(i), ...d }));
}
