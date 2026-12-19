import type { ConfidenceLevel } from '../domain/types';

/**
 * Values from SRS 6.6; they fit the current model (97.7 % right above 0.85). Calibrate them against the reports that
 * ml/export_model.py writes whenever the model changes.
 */
export const CONFIDENCE_THRESHOLDS = { high: 0.85, uncertain: 0.6 } as const;

/** Candidates below this are noise and never leave post-processing. */
export const MIN_CANDIDATE_SCORE = 0.25;
export const NMS_IOU_THRESHOLD = 0.45;
export const MAX_DETECTIONS = 20;

export function confidenceLevel(confidence: number): ConfidenceLevel {
  if (confidence >= CONFIDENCE_THRESHOLDS.high) return 'high';
  if (confidence >= CONFIDENCE_THRESHOLDS.uncertain) return 'uncertain';
  return 'low';
}
