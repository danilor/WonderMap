import { describe, expect, it } from 'vitest';
import { pictureSize } from './pictureSize';

type Part = number | number[] | string;
const bytes = (...parts: Part[]) => Uint8Array.from(parts.flatMap((part) => (typeof part === 'string' ? [...part].map((char) => char.charCodeAt(0)) : part)));
const be16 = (n: number) => [n >> 8, n & 0xff];
const be32 = (n: number) => [n >>> 24, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const le16 = (n: number) => [n & 0xff, n >> 8];
const le24 = (n: number) => [n & 0xff, (n >> 8) & 0xff, n >> 16];
const le32 = (n: number) => [...le24(n), n >>> 24];

/** SOI, an APP0 segment, whatever else is asked for, the frame header and the start of the scan. */
function jpeg(width: number, height: number, { frame = 0xc0, before = [] as number[][] } = {}) {
  const app0 = [0xff, 0xe0, ...be16(16), ...bytes('JFIF'), 0, ...new Array<number>(9).fill(0)];
  const sof = [0xff, frame, ...be16(17), 8, ...be16(height), ...be16(width), 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1];
  const sos = [0xff, 0xda, ...be16(12), 3, 1, 0, 2, 0x11, 3, 0x11, 0, 63, 0];
  return bytes([0xff, 0xd8], app0, ...before, sof, sos, [1, 2, 3]);
}

const png = (width: number, height: number) => bytes([0x89], 'PNG', [0x0d, 0x0a, 0x1a, 0x0a], be32(13), 'IHDR', be32(width), be32(height), [8, 6, 0, 0, 0]);

/** A RIFF file with one chunk, padded so that the header is as long as a real one. */
const webp = (chunk: string, data: number[]) => bytes('RIFF', le32(12 + data.length), 'WEBP', chunk, le32(data.length), data, new Array<number>(Math.max(0, 10 - data.length)).fill(0));

describe('pictureSize', () => {
  it('reads a baseline JPEG', () => {
    expect(pictureSize(jpeg(1000, 360))).toEqual({ width: 1000, height: 360 });
  });

  it('reads a progressive JPEG', () => {
    expect(pictureSize(jpeg(1554, 1236, { frame: 0xc2 }))).toEqual({ width: 1554, height: 1236 });
  });

  it('passes the segments in front of the frame, even a Huffman table whose marker is close to a frame marker', () => {
    const table = [0xff, 0xc4, ...be16(5), 1, 2, 3];
    const exif = [0xff, 0xe1, ...be16(300), ...new Array<number>(298).fill(7)];
    expect(pictureSize(jpeg(800, 420, { before: [exif, table] }))).toEqual({ width: 800, height: 420 });
  });

  it('reads a PNG', () => {
    expect(pictureSize(png(1600, 1000))).toEqual({ width: 1600, height: 1000 });
  });

  it('reads a lossy WebP and ignores its scaling bits', () => {
    const lossy = webp('VP8 ', [0x30, 0x01, 0x00, 0x9d, 0x01, 0x2a, ...le16(1280 | (2 << 14)), ...le16(720)]);
    expect(pictureSize(lossy)).toEqual({ width: 1280, height: 720 });
  });

  it('reads a lossless WebP', () => {
    const lossless = webp('VP8L', [0x2f, ...le32(16000 - 1 + ((9000 - 1) << 14))]);
    expect(pictureSize(lossless)).toEqual({ width: 16000, height: 9000 });
  });

  it('reads an extended WebP, whose canvas is stored in three bytes', () => {
    const extended = webp('VP8X', [0x10, 0, 0, 0, ...le24(70000 - 1), ...le24(4000 - 1)]);
    expect(pictureSize(extended)).toEqual({ width: 70000, height: 4000 });
  });

  it('reads a file that is a window into a larger buffer, as Node hands out files', () => {
    const file = png(900, 520);
    const buffer = new Uint8Array(file.length + 40);
    buffer.set(file, 17);
    expect(pictureSize(buffer.subarray(17, 17 + file.length))).toEqual({ width: 900, height: 520 });
  });

  it('gives up on anything it cannot read, without throwing', () => {
    const noFrame = bytes([0xff, 0xd8, 0xff, 0xda], be16(2));
    const unknown = [bytes('GIF89a', new Array<number>(30).fill(0)), bytes('This is a text and not a picture at all.'), new Uint8Array(), noFrame];
    for (const file of unknown) expect(pictureSize(file)).toBeNull();
  });

  it('gives up on a file cut short or without any size', () => {
    expect(pictureSize(jpeg(1000, 360).slice(0, 26))).toBeNull();
    expect(pictureSize(png(1000, 360).slice(0, 20))).toBeNull();
    expect(pictureSize(png(0, 360))).toBeNull();
    expect(pictureSize(jpeg(1000, 0))).toBeNull();
  });
});
