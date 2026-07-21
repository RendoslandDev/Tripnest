/** mm:ss for elapsed/remaining counters. Lives outside the component file so
 *  React Fast Refresh keeps working (a component module must export only components). */
export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
