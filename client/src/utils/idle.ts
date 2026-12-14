/** Runs `job` once the browser has nothing better to do (after a short delay where `requestIdleCallback` is missing, e.g. Safari). */
export function whenIdle(job: () => void): void {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(job, { timeout: 4000 });
  else setTimeout(job, 1500);
}
