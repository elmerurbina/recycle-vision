export type ErrorCode =
  | 'camera_failed'
  | 'gallery_failed'
  | 'model_load_failed'
  | 'inference_failed'
  | 'image_invalid'
  | 'database_failed'
  | 'export_failed'
  | 'notifications_failed';

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    options?: { cause?: unknown },
  ) {
    super(code);
    this.name = 'AppError';
    this.cause = options?.cause;
  }
}

/** Wraps anything thrown by `fn` so screens only ever deal with AppError codes. */
export async function guarded<T>(code: ErrorCode, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    const error = e instanceof AppError ? e : new AppError(code, { cause: e });
    logError(error);
    throw error;
  }
}

/** Development only, and never prints file paths or user content in release builds. */
export function logError(error: unknown): void {
  if (typeof __DEV__ !== 'undefined' && __DEV__) console.warn(error, (error as AppError)?.cause ?? '');
}

export function errorCode(e: unknown, fallback: ErrorCode): ErrorCode {
  return e instanceof AppError ? e.code : fallback;
}
