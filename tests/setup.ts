// jsdom has no canvas. The page is written to run without one, so say so quietly.
HTMLCanvasElement.prototype.getContext = (() => null) as never;

// Tests run as if the visitor asked for reduced motion, so nothing waits for a walk.
window.matchMedia = ((query: string) => ({
  matches: query.includes('reduce'),
  addEventListener() {},
  removeEventListener() {},
})) as never;
