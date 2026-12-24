import type { Plugin } from 'vite';
import { figures, unverified, type Figure } from '../src/data.ts';

/** Stops `vite build`, wherever it runs, while any number is unverified. `vite dev` still works. */
export function requireVerified(all: Record<string, Figure> = figures): Plugin {
  return {
    name: 'require-verified',
    apply: 'build',
    buildStart() {
      const open = unverified(all);
      if (open.length)
        this.error(
          `${open.length} number(s) in src/data.ts are not verified:\n` +
            open.map((id) => `  - ${id}: ${all[id].what} (${all[id].where})`).join('\n') +
            `\nCheck each one against its source, then set verified: true.`,
        );
    },
  };
}
