/** Whether anything on the page may move. */
const system = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

export const isStill = () => system?.matches ?? false;

export function onMotionChange(run: () => void): () => void {
  system?.addEventListener('change', run);
  return () => system?.removeEventListener('change', run);
}
