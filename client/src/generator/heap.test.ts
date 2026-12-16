import { describe, expect, it } from 'vitest';
import { MinHeap } from './heap';

describe('MinHeap', () => {
  it('hands out the smallest key first', () => {
    const heap = new MinHeap();
    [[5, 50], [1, 10], [3, 30], [2, 20], [4, 40]].forEach(([key, item]) => heap.push(key!, item!));
    expect(heap.size).toBe(5);
    const order: number[] = [];
    while (heap.size > 0) order.push(heap.pop());
    expect(order).toEqual([10, 20, 30, 40, 50]);
  });

  it('keeps ordering when pushes and pops are mixed and keys repeat', () => {
    const heap = new MinHeap();
    const model: number[] = [];
    let seed = 12345;
    const next = () => Math.floor(((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) % 1000) / 10);
    const push = () => {
      const key = next();
      heap.push(key, key);
      model.push(key);
    };
    const pop = () => {
      const smallest = Math.min(...model);
      model.splice(model.indexOf(smallest), 1);
      expect(heap.pop()).toBe(smallest);
    };
    for (let i = 0; i < 300; i++) push();
    for (let i = 0; i < 100; i++) pop();
    for (let i = 0; i < 100; i++) push();
    while (heap.size > 0) pop();
    expect(model).toHaveLength(0);
  });

  it('can be emptied and used again', () => {
    const heap = new MinHeap();
    heap.push(2, 2);
    heap.push(1, 1);
    heap.clear();
    expect(heap.size).toBe(0);
    heap.push(9, 9);
    expect(heap.pop()).toBe(9);
  });
});
