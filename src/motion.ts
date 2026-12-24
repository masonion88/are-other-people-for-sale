/**
 * Whether anything on the page may move. Starts from the visitor's system
 * setting; the "Hold still" button overrides it until the page is refreshed.
 */
const system = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const listeners = new Set<() => void>();
let choice: boolean | null = null;

const tell = () => listeners.forEach((run) => run());
system?.addEventListener('change', () => {
  choice = null; // a new system setting wins
  tell();
});

export const systemStill = () => system?.matches ?? false;
export const isStill = () => choice ?? systemStill();

export function setStill(still: boolean) {
  choice = still;
  tell();
}

export function onMotionChange(run: () => void): () => void {
  listeners.add(run);
  return () => void listeners.delete(run);
}
