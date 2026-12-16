/** Pixels of an RGBA image. */
export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/**
 * The image at 1/`factor` of the size: every pixel is the average of the `factor` x `factor` pixels it replaces (a box
 * filter), which is what keeps a texture free of aliasing when it is sampled once per pixel at a far lower resolution.
 * `factor` must divide both sides.
 */
export function boxDownscale(src: Pixels, factor: number): Pixels {
  if (!Number.isInteger(factor) || factor < 1 || src.width % factor !== 0 || src.height % factor !== 0) {
    throw new RangeError(`Cannot shrink ${src.width}x${src.height} by ${factor}`);
  }
  const width = src.width / factor;
  const height = src.height / factor;
  const data = new Uint8ClampedArray(width * height * 4);
  const count = factor * factor;
  const sum = [0, 0, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      sum.fill(0);
      for (let v = 0; v < factor; v++) {
        let i = ((y * factor + v) * src.width + x * factor) * 4;
        for (let u = 0; u < factor; u++, i += 4) {
          sum[0]! += src.data[i]!;
          sum[1]! += src.data[i + 1]!;
          sum[2]! += src.data[i + 2]!;
          sum[3]! += src.data[i + 3]!;
        }
      }
      const o = (y * width + x) * 4;
      for (let c = 0; c < 4; c++) data[o + c] = Math.floor((sum[c]! + count / 2) / count);
    }
  }
  return { data, width, height };
}
