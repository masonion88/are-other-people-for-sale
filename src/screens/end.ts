import { h } from '../dom';
import type { ScreenMaker } from '../flow';

/** Screen 7: what this doesn't prove, sources, essay. */
export const end: ScreenMaker = ({ restart }) => ({
  el: h(
    'section',
    { class: 'screen' },
    h('h1', { tabindex: -1 }, 'What this doesn’t prove'),
    h('p', { class: 'body' }, 'Limits, sources and the essay link go here.'),
    h('div', { class: 'bar' }, h('button', { type: 'button', click: restart }, 'Start again')),
  ),
});
