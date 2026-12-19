package com.recyclevision.imagetensor

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder

private class ImageDecodeException : CodedException("ERR_IMAGE_DECODE", "The image could not be decoded", null)

/**
 * Turns a photo into the float tensor the detector expects. Runs on a
 * background thread, and decodes at reduced resolution so a 50 MP photo never
 * sits in memory at full size.
 */
class ImageTensorModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ImageTensor")

    /** Size of the photo as displayed, i.e. after EXIF rotation. */
    AsyncFunction("getSize") { uri: String ->
      val (width, height) = bounds(uri)
      if (swapsSides(orientation(uri))) mapOf("width" to height, "height" to width)
      else mapOf("width" to width, "height" to height)
    }

    /** The letterbox geometry comes from JS (src/cv/letterbox.ts), its only source of truth. */
    AsyncFunction("toTensor") { uri: String, size: Int, width: Int, height: Int, padX: Int, padY: Int ->
      require(width in 1..size && height in 1..size && padX >= 0 && padY >= 0)
      require(padX + width <= size && padY + height <= size)
      val bitmap = decodeUpright(uri, width, height)
      try {
        toTensor(bitmap, size, padX, padY)
      } finally {
        bitmap.recycle()
      }
    }
  }

  private fun open(uri: String): InputStream {
    val resolver = appContext.reactContext?.contentResolver ?: throw ImageDecodeException()
    return resolver.openInputStream(Uri.parse(uri)) ?: throw ImageDecodeException()
  }

  private fun bounds(uri: String): Pair<Int, Int> {
    val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    open(uri).use { BitmapFactory.decodeStream(it, null, options) }
    if (options.outWidth <= 0 || options.outHeight <= 0) throw ImageDecodeException()
    return options.outWidth to options.outHeight
  }

  private fun orientation(uri: String): Int = try {
    open(uri).use {
      ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
    }
  } catch (_: java.io.IOException) {
    ExifInterface.ORIENTATION_NORMAL
  }

  private fun swapsSides(orientation: Int) = orientation in
    setOf(
      ExifInterface.ORIENTATION_ROTATE_90,
      ExifInterface.ORIENTATION_ROTATE_270,
      ExifInterface.ORIENTATION_TRANSPOSE,
      ExifInterface.ORIENTATION_TRANSVERSE,
    )

  private fun exifMatrix(orientation: Int) = Matrix().apply {
    when (orientation) {
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> postScale(-1f, 1f)
      ExifInterface.ORIENTATION_ROTATE_180 -> postRotate(180f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> postScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> { postRotate(90f); postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_90 -> postRotate(90f)
      ExifInterface.ORIENTATION_TRANSVERSE -> { postRotate(-90f); postScale(-1f, 1f) }
      ExifInterface.ORIENTATION_ROTATE_270 -> postRotate(-90f)
    }
  }

  private fun decodeUpright(uri: String, targetWidth: Int, targetHeight: Int): Bitmap {
    val (sourceWidth, sourceHeight) = bounds(uri)
    val orientation = orientation(uri)
    val longest = maxOf(sourceWidth, sourceHeight)
    val targetLongest = maxOf(targetWidth, targetHeight)
    var sample = 1
    while (longest / (sample * 2) >= targetLongest) sample *= 2

    val options = BitmapFactory.Options().apply {
      inSampleSize = sample
      inPreferredConfig = Bitmap.Config.ARGB_8888
    }
    val decoded = open(uri).use { BitmapFactory.decodeStream(it, null, options) } ?: throw ImageDecodeException()

    // One draw does rotation and scaling, over white so transparent PNGs do not turn black.
    val output = Bitmap.createBitmap(targetWidth, targetHeight, Bitmap.Config.ARGB_8888)
    val matrix = exifMatrix(orientation)
    val area = android.graphics.RectF(0f, 0f, decoded.width.toFloat(), decoded.height.toFloat())
    matrix.mapRect(area)
    matrix.postTranslate(-area.left, -area.top)
    matrix.postScale(targetWidth / area.width(), targetHeight / area.height())
    Canvas(output).apply {
      drawColor(android.graphics.Color.WHITE)
      drawBitmap(decoded, matrix, Paint(Paint.FILTER_BITMAP_FLAG))
    }
    decoded.recycle()
    return output
  }

  /** Planar RGB float32, 0..1, padded with YOLO's mid grey, plus the mean brightness (0..1). */
  private fun toTensor(bitmap: Bitmap, size: Int, padX: Int, padY: Int): Map<String, Any> {
    val width = bitmap.width
    val height = bitmap.height
    val pixels = IntArray(width * height)
    bitmap.getPixels(pixels, 0, width, 0, 0, width, height)

    val plane = size * size
    val tensor = FloatArray(3 * plane) { 114f / 255f }
    var luminance = 0.0
    for (y in 0 until height) {
      var target = (y + padY) * size + padX
      for (x in 0 until width) {
        val pixel = pixels[y * width + x]
        val r = (pixel shr 16 and 0xff) / 255f
        val g = (pixel shr 8 and 0xff) / 255f
        val b = (pixel and 0xff) / 255f
        tensor[target] = r
        tensor[target + plane] = g
        tensor[target + 2 * plane] = b
        luminance += 0.299 * r + 0.587 * g + 0.114 * b
        target++
      }
    }
    val bytes = ByteBuffer.allocate(tensor.size * 4).order(ByteOrder.LITTLE_ENDIAN)
    bytes.asFloatBuffer().put(tensor)
    return mapOf("data" to bytes.array(), "brightness" to luminance / pixels.size)
  }
}
