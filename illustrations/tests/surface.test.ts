import { describe, expect, it } from 'vitest';
import { context2d, gpuContext2d } from '../kit';

/** A canvas that records how it was asked for a context, and gives `context` back (null: the browser refuses). */
function canvasGiving(context: unknown) {
  const asked: unknown[][] = [];
  const canvas = {
    getContext: (...args: unknown[]) => {
      asked.push(args);
      return context;
    },
  } as unknown as HTMLCanvasElement;
  return { canvas, asked };
}

describe('gpuContext2d', () => {
  it('says out loud that the canvas is not for reading back, so that it stays on the GPU', () => {
    const { canvas, asked } = canvasGiving({});
    expect(gpuContext2d(canvas)).toEqual({});
    expect(asked).toEqual([['2d', { willReadFrequently: false }]]);
  });

  it('is the opposite of a readback context', () => {
    const { canvas, asked } = canvasGiving({});
    context2d(canvas, true);
    expect(asked).toEqual([['2d', { willReadFrequently: true }]]);
  });

  it('throws when the browser has no context to give', () => {
    expect(() => gpuContext2d(canvasGiving(null).canvas)).toThrow(/2D canvas context/);
  });
});
