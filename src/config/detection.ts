import type { ConfidenceLevel, Material } from '../domain/types';

/**
 * Values from SRS 6.6; they fit the current model (98 % right from 0.85 on the test photos). Calibrate them against the reports that
 * ml/export_model.py writes whenever the model changes.
 */
export const CONFIDENCE_THRESHOLDS = { high: 0.85, uncertain: 0.6 } as const;

/**
 * Below this, the exact item is not clear. If the material is, the app names the material ("plastic item")
 * instead of guessing. 0 turns it off.
 */
export const EXACT_ITEM_FROM = 0.5;
export const GENERAL_ITEMS: Partial<Record<Material, string>> = {
  PLASTIC: 'plastic_item',
  PAPER: 'paper_item',
  GLASS: 'glass_item',
  METAL: 'metal_item',
};

/** Candidates below this are noise and never leave post-processing. */
export const MIN_CANDIDATE_SCORE = 0.25;
export const NMS_IOU_THRESHOLD = 0.45;
export const MAX_DETECTIONS = 20;

export function confidenceLevel(confidence: number): ConfidenceLevel {
  if (confidence >= CONFIDENCE_THRESHOLDS.high) return 'high';
  if (confidence >= CONFIDENCE_THRESHOLDS.uncertain) return 'uncertain';
  return 'low';
}
