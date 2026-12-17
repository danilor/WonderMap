/**
 * Reads the size of a picture from the first bytes of its file (JPEG, PNG or WebP). The build uses it on the pictures of
 * STORY.md (see `vite.config.ts`) so the Legend page can reserve the room a picture takes before the picture arrives;
 * nothing of this runs in the browser.
 */

export interface PictureSize {
  width: number;
  height: number;
}

const ascii = (bytes: Uint8Array, at: number, length: number) => String.fromCharCode(...bytes.subarray(at, at + length));
const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const sized = (width: number, height: number): PictureSize | null => (width > 0 && height > 0 ? { width, height } : null);

/** A PNG starts with an 8-byte signature and the IHDR chunk: its length, its name, then the width and the height. */
function png(bytes: Uint8Array): PictureSize | null {
  if (bytes.length < 24 || ascii(bytes, 1, 3) !== 'PNG' || ascii(bytes, 12, 4) !== 'IHDR') return null;
  const view = viewOf(bytes);
  return sized(view.getUint32(16), view.getUint32(20));
}

/** A JPEG is a run of marked segments; the size sits in the first "start of frame" one, ahead of the pixel data. */
function jpeg(bytes: Uint8Array): PictureSize | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const view = viewOf(bytes);
  let at = 2;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    if (marker === 0xff) at++; // fill byte before a marker
    else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) at += 2; // markers without a length
    else if (marker === 0xd9 || marker === 0xda) return null; // the pixels begin, and no frame has been seen
    else if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return at + 9 <= bytes.length ? sized(view.getUint16(at + 7), view.getUint16(at + 5)) : null;
    } else at += 2 + view.getUint16(at + 2);
  }
  return null;
}

/** A WebP is a RIFF file whose first chunk says how the picture is coded: lossy, lossless or extended. */
function webp(bytes: Uint8Array): PictureSize | null {
  if (bytes.length < 30 || ascii(bytes, 0, 4) !== 'RIFF' || ascii(bytes, 8, 4) !== 'WEBP') return null;
  const view = viewOf(bytes);
  switch (ascii(bytes, 12, 4)) {
    case 'VP8 ':
      return sized(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff);
    case 'VP8L': {
      const bits = view.getUint32(21, true);
      return sized((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
    }
    case 'VP8X':
      return sized(1 + (view.getUint16(24, true) | (bytes[26] << 16)), 1 + (view.getUint16(27, true) | (bytes[29] << 16)));
    default:
      return null;
  }
}

/** The size in pixels, or `null` for anything that is not a JPEG, PNG or WebP with a readable header. */
export function pictureSize(bytes: Uint8Array): PictureSize | null {
  return jpeg(bytes) ?? png(bytes) ?? webp(bytes);
}
