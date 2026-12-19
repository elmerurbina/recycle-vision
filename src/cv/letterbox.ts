export interface Letterbox {
  scale: number;
  padX: number;
  padY: number;
  /** Size of the resized picture inside the square model input. */
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
}

/** Fits a picture into a size × size square, keeping its aspect ratio. */
export function computeLetterbox(sourceWidth: number, sourceHeight: number, size: number): Letterbox {
  if (!(sourceWidth > 0) || !(sourceHeight > 0)) throw new RangeError('Image has no pixels');
  const scale = Math.min(size / sourceWidth, size / sourceHeight);
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  return {
    scale,
    width,
    height,
    padX: Math.floor((size - width) / 2),
    padY: Math.floor((size - height) / 2),
    sourceWidth,
    sourceHeight,
  };
}
