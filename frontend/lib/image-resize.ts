/**
 * Profile pictures are compressed in the browser before the upload: the phone decodes the
 * full photo (it has the memory for it), and only a small square is sent. The server then
 * re-encodes that small square once more and stores nothing else.
 */

export const AVATAR_UPLOAD_SIZE = 512;
/** Sanity limit on the original file (a camera RAW or a video picked by mistake). */
export const AVATAR_SOURCE_MAX_BYTES = 40 * 1024 * 1024;

export class ImageDecodeError extends Error {}

type Source = { image: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: Blob): Promise<Source> {
  if (typeof createImageBitmap === "function") {
    try {
      // Applies the EXIF rotation of phone photos.
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // Some browsers (older Safari) cannot: fall back to an <img>.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => undefined };
  } catch {
    throw new ImageDecodeError("decode");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Centred square (a bit above the middle, where faces usually are), 512 px, WebP or JPEG. */
export async function compressAvatar(file: Blob): Promise<Blob> {
  const source = await decode(file);
  try {
    const side = Math.min(source.width, source.height);
    if (!side) throw new ImageDecodeError("empty");
    const sx = (source.width - side) / 2;
    const sy = (source.height - side) * 0.4;
    const out = Math.min(AVATAR_UPLOAD_SIZE, side);
    const canvas = document.createElement("canvas");
    canvas.width = out;
    canvas.height = out;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new ImageDecodeError("canvas");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source.image, sx, sy, side, side, 0, 0, out, out);
    // Browsers without WebP encoding return a PNG instead: use JPEG then.
    const webp = await toBlob(canvas, "image/webp", 0.88);
    if (webp && webp.type === "image/webp") return webp;
    const jpeg = await toBlob(canvas, "image/jpeg", 0.88);
    if (!jpeg) throw new ImageDecodeError("encode");
    return jpeg;
  } finally {
    source.close();
  }
}
