import { confidenceLevel } from '../src/config/detection';
import { computeLetterbox } from '../src/cv/letterbox';
import { decodeYolo, iou, nonMaxSuppression, postprocess } from '../src/cv/postprocess';
import type { RawDetection } from '../src/domain/types';
import { classify } from '../src/services/classification';

/** Builds a [1, 4 + classes, anchors] tensor from readable rows. */
function head(rows: { box: [number, number, number, number]; scores: number[] }[]) {
  const channels = 4 + rows[0].scores.length;
  const data = new Float32Array(channels * rows.length);
  rows.forEach((r, i) => [...r.box, ...r.scores].forEach((v, c) => (data[c * rows.length + i] = v)));
  return { data, dims: [1, channels, rows.length] };
}

describe('letterbox', () => {
  it('keeps the aspect ratio and centres the picture', () => {
    expect(computeLetterbox(4000, 3000, 512)).toMatchObject({ width: 512, height: 384, padX: 0, padY: 64 });
    expect(computeLetterbox(3000, 4000, 512)).toMatchObject({ width: 384, height: 512, padX: 64, padY: 0 });
  });
  it('survives extreme shapes and rejects empty images', () => {
    expect(computeLetterbox(5000, 2, 512).height).toBe(1);
    expect(() => computeLetterbox(0, 100, 512)).toThrow(RangeError);
  });
});

describe('YOLO output', () => {
  const letterbox = computeLetterbox(1024, 768, 512); // scale 0.5, padY 64

  it('maps boxes back to the original photo', () => {
    const { data, dims } = head([{ box: [256, 256, 100, 50], scores: [0.1, 0.9] }]);
    const [d] = decodeYolo(data, dims, letterbox);
    expect(d.classIndex).toBe(1);
    expect(d.confidence).toBeCloseTo(0.9);
    expect(d.box).toEqual({ x: 412, y: 334, width: 200, height: 100 });
  });
  it('clips boxes to the photo and drops those outside it', () => {
    const { data, dims } = head([
      { box: [10, 256, 100, 100], scores: [0.9] },
      { box: [256, 20, 30, 30], scores: [0.9] }, // entirely in the padding
    ]);
    const result = decodeYolo(data, dims, letterbox);
    expect(result).toHaveLength(1);
    expect(result[0].box.x).toBe(0);
    expect(result[0].box.width).toBe(120);
  });
  it('ignores weak candidates and NaN', () => {
    const { data, dims } = head([
      { box: [256, 256, 50, 50], scores: [0.1] },
      { box: [256, 256, 50, 50], scores: [NaN] },
    ]);
    expect(decodeYolo(data, dims, letterbox)).toEqual([]);
  });
  it('rejects an unexpected shape instead of inventing results', () => {
    expect(() => decodeYolo(new Float32Array(10), [1, 10], letterbox)).toThrow(RangeError);
    expect(() => decodeYolo(new Float32Array(10), [1, 6, 5], letterbox)).toThrow(RangeError);
  });
  it('keeps one answer per object and all separate objects', () => {
    const { data, dims } = head([
      { box: [150, 256, 100, 100], scores: [0.9, 0.1] },
      { box: [152, 256, 100, 100], scores: [0.1, 0.7] }, // same object, other class
      { box: [400, 256, 80, 80], scores: [0.2, 0.8] },
    ]);
    expect(postprocess(data, dims, letterbox).map((d) => d.classIndex)).toEqual([0, 1]);
  });
});

describe('non-maximum suppression', () => {
  const det = (x: number, confidence: number): RawDetection => ({
    classIndex: 0,
    confidence,
    box: { x, y: 0, width: 10, height: 10 },
  });
  it('computes overlap', () => {
    expect(iou(det(0, 1).box, det(0, 1).box)).toBe(1);
    expect(iou(det(0, 1).box, det(5, 1).box)).toBeCloseTo(1 / 3);
    expect(iou(det(0, 1).box, det(10, 1).box)).toBe(0);
  });
  it('limits the number of results, strongest first', () => {
    const many = Array.from({ length: 30 }, (_, i) => det(i * 20, i / 30));
    const kept = nonMaxSuppression(many, 0.45, 5);
    expect(kept).toHaveLength(5);
    expect(kept[0].confidence).toBeCloseTo(29 / 30);
  });
});

describe('classification', () => {
  const raw = (classIndex: number, confidence = 0.9): RawDetection => ({
    classIndex,
    confidence,
    box: { x: 0, y: 0, width: 1, height: 1 },
  });

  it('applies the thresholds of SRS 6.6', () => {
    expect([1, 0.85, 0.849, 0.6, 0.599, 0].map(confidenceLevel)).toEqual([
      'high',
      'high',
      'uncertain',
      'uncertain',
      'low',
      'low',
    ]);
  });
  it('names the material when the exact item is not clear', () => {
    const labels = ['plastic_bottle', 'plastic_bag', 'glass_bottle', 'battery'];
    const one = (classIndex: number, scores: number[]) =>
      classify([{ ...raw(classIndex, scores[classIndex]), scores }], labels)[0];
    const torn = one(0, [0.45, 0.45, 0.1, 0]);
    expect([torn.objectClass, torn.material]).toEqual(['plastic_item', 'PLASTIC']);
    expect(torn.confidence).toBeCloseTo(0.6975);
    // A clear item keeps its name, another material adds nothing, and a battery has no general item.
    expect(one(0, [0.9, 0.5, 0.1, 0]).objectClass).toBe('plastic_bottle');
    expect(one(2, [0.3, 0.3, 0.4, 0]).objectClass).toBe('glass_bottle');
    expect(one(3, [0.3, 0.3, 0.1, 0.4]).objectClass).toBe('battery');
  });
  it('tells identified, unsupported and unknown objects apart', () => {
    const map = {
      can: { objectClass: 'aluminum_can', material: 'METAL' as const },
      battery: { objectClass: 'battery', material: null },
    };
    const result = classify([raw(0), raw(1), raw(2), raw(9)], ['can', 'battery', 'shoe'], map);
    expect(result.map((d) => [d.mapping, d.material])).toEqual([
      ['identified', 'METAL'],
      ['unsupported', null],
      ['unknown', null],
      ['unknown', null],
    ]);
  });
});
