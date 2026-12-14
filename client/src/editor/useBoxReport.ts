import { useCallback } from 'react';
import type { Rect } from '../model/types';

const sameBox = (a: Rect, b: Rect) => a.x0 === b.x0 && a.y0 === b.y0 && a.x1 === b.x1 && a.y1 === b.y1;

/**
 * A ref callback that tells `onBox` where an element sits inside its positioned parent, in the parent's pixels. It reports
 * again whenever the element or the parent changes size (a card pinned to the right moves when the parent gets wider),
 * and reports `null` once the element is gone.
 */
export function useBoxReport(onBox: (box: Rect | null) => void) {
  return useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      let last: Rect | null = null;
      const report = () => {
        const box = { x0: el.offsetLeft, y0: el.offsetTop, x1: el.offsetLeft + el.offsetWidth, y1: el.offsetTop + el.offsetHeight };
        if (last && sameBox(last, box)) return;
        last = box;
        onBox(box);
      };

      const observer = new ResizeObserver(report);
      observer.observe(el);
      if (el.offsetParent) observer.observe(el.offsetParent);
      report();
      return () => {
        observer.disconnect();
        onBox(null);
      };
    },
    [onBox],
  );
}
