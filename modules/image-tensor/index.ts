import { requireOptionalNativeModule } from 'expo';

export interface ImageTensorModule {
  getSize(uri: string): Promise<{ width: number; height: number }>;
  /** `data` holds little-endian float32 values, 1×3×size×size. */
  toTensor(
    uri: string,
    size: number,
    width: number,
    height: number,
    padX: number,
    padY: number,
  ): Promise<{ data: Uint8Array; brightness: number }>;
}

/** null where the native code is missing: Expo Go, web, and iOS until a Swift version exists. */
export default requireOptionalNativeModule<ImageTensorModule>('ImageTensor');
