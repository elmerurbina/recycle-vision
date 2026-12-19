import { Asset } from 'expo-asset';
import { InferenceSession, Tensor } from 'onnxruntime-react-native';

import modelInfo from '../../assets/model/model.json';
import ImageTensor from '../../modules/image-tensor';
import { AppError, guarded } from '../domain/errors';
import type { Detection } from '../domain/types';
import { classify } from '../services/classification';
import { computeLetterbox } from './letterbox';
import { postprocess } from './postprocess';

export const MODEL = modelInfo;

export interface ScanResult {
  detections: Detection[];
  width: number;
  height: number;
  /** Mean brightness of the photo, 0 (black) to 1 (white). */
  brightness: number;
  durationMs: number;
}

let session: Promise<InferenceSession> | null = null;

/** Loads the model once per app session. A failed load is retried on the next call. */
export function loadModel(): Promise<InferenceSession> {
  session ??= guarded('model_load_failed', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro assets need require
    const asset = Asset.fromModule(require('../../assets/model/waste.onnx'));
    // Copies the bundled file to disk the first time; no network in release builds.
    await asset.downloadAsync();
    if (!asset.localUri) throw new AppError('model_load_failed');
    return InferenceSession.create(asset.localUri.replace(/^file:\/\//, ''), {
      executionProviders: ['cpu'],
      graphOptimizationLevel: 'all',
    });
  }).catch((e) => {
    session = null;
    throw e;
  });
  return session;
}

/** Float32Array needs 4-byte alignment; copy only when the native buffer lacks it. */
function asFloats(bytes: Uint8Array): Float32Array {
  const aligned = bytes.byteOffset % 4 === 0 ? bytes : bytes.slice();
  return new Float32Array(aligned.buffer as ArrayBuffer, aligned.byteOffset, aligned.byteLength / 4);
}

/** Decoding and inference both run on native threads, so the interface stays responsive. */
export async function detect(uri: string): Promise<ScanResult> {
  const model = await loadModel();
  const size = MODEL.inputSize;
  const start = Date.now();

  const { letterbox, pixels } = await guarded('image_invalid', async () => {
    if (!ImageTensor) throw new AppError('model_load_failed');
    const { width, height } = await ImageTensor.getSize(uri);
    const letterbox = computeLetterbox(width, height, size);
    const { padX, padY } = letterbox;
    return {
      letterbox,
      pixels: await ImageTensor.toTensor(uri, size, letterbox.width, letterbox.height, padX, padY),
    };
  });

  return guarded('inference_failed', async () => {
    const input = new Tensor('float32', asFloats(pixels.data), [1, 3, size, size]);
    let output: Tensor | undefined;
    try {
      const results = await model.run({ [model.inputNames[0]]: input });
      output = results[model.outputNames[0]] as Tensor;
      const raw = postprocess(output.data as Float32Array, output.dims, letterbox);
      const durationMs = Date.now() - start;
      console.info(`[scan] ${durationMs} ms, ${raw.length} found`); // for device speed tests (SRS: under 1 s)
      return {
        detections: classify(raw, MODEL.labels),
        width: letterbox.sourceWidth,
        height: letterbox.sourceHeight,
        brightness: pixels.brightness,
        durationMs,
      };
    } finally {
      input.dispose();
      output?.dispose();
    }
  });
}
