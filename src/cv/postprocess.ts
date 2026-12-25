import { MAX_DETECTIONS, MIN_CANDIDATE_SCORE, NMS_IOU_THRESHOLD } from '../config/detection';
import type { Box, RawDetection } from '../domain/types';
import type { Letterbox } from './letterbox';

export function iou(a: Box, b: Box): number {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  if (w <= 0 || h <= 0) return 0;
  const inter = w * h;
  return inter / (a.width * a.height + b.width * b.height - inter);
}

/**
 * Greedy NMS across classes: one physical object should yield one answer, so a
 * weaker "glass" box on top of a stronger "plastic" one is dropped.
 */
export function nonMaxSuppression(
  detections: RawDetection[],
  threshold = NMS_IOU_THRESHOLD,
  limit = MAX_DETECTIONS,
): RawDetection[] {
  const kept: RawDetection[] = [];
  for (const d of [...detections].sort((a, b) => b.confidence - a.confidence)) {
    if (kept.length >= limit) break;
    if (kept.every((k) => iou(k.box, d.box) <= threshold)) kept.push(d);
  }
  return kept;
}

function toSourceBox(cx: number, cy: number, w: number, h: number, lb: Letterbox): Box | null {
  const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max);
  const x1 = clamp((cx - w / 2 - lb.padX) / lb.scale, lb.sourceWidth);
  const y1 = clamp((cy - h / 2 - lb.padY) / lb.scale, lb.sourceHeight);
  const x2 = clamp((cx + w / 2 - lb.padX) / lb.scale, lb.sourceWidth);
  const y2 = clamp((cy + h / 2 - lb.padY) / lb.scale, lb.sourceHeight);
  return x2 - x1 < 1 || y2 - y1 < 1 ? null : { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

/** Decodes a YOLOv8/YOLO11 head: [1, 4 + classes, anchors], scores already sigmoided. */
export function decodeYolo(
  data: Float32Array,
  dims: readonly number[],
  letterbox: Letterbox,
  minScore = MIN_CANDIDATE_SCORE,
): RawDetection[] {
  if (dims.length !== 3 || dims[0] !== 1 || dims[1] < 5 || data.length !== dims[1] * dims[2]) {
    throw new RangeError(`Unexpected model output shape [${dims.join(', ')}]`);
  }
  const classes = dims[1] - 4;
  const anchors = dims[2];
  const result: RawDetection[] = [];
  for (let i = 0; i < anchors; i++) {
    let best = 0;
    let score = -Infinity;
    for (let c = 0; c < classes; c++) {
      const s = data[(4 + c) * anchors + i];
      if (s > score) {
        score = s;
        best = c;
      }
    }
    if (!(score >= minScore)) continue;
    const box = toSourceBox(data[i], data[anchors + i], data[2 * anchors + i], data[3 * anchors + i], letterbox);
    if (!box) continue;
    const scores = Array.from({ length: classes }, (_, c) => data[(4 + c) * anchors + i]);
    result.push({ classIndex: best, confidence: Math.min(score, 1), box, scores });
  }
  return result;
}

export function postprocess(data: Float32Array, dims: readonly number[], letterbox: Letterbox): RawDetection[] {
  return nonMaxSuppression(decodeYolo(data, dims, letterbox));
}
