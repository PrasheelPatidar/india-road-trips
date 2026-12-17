// A row of real photo thumbnails along the bottom of a stage: shows where you are and jumps to any stop.
import { $$, smooth } from './common.js';
export function strip(root, go) {
  const items = $$('button', root);
  items.forEach((b, i) => b.addEventListener('click', () => go(i)));
  return s => items.forEach((b, i) => {
    b.style.setProperty('--p', (1 - smooth(0, 1, Math.abs(s - i))).toFixed(3));
    b.setAttribute('aria-current', Math.round(s) === i);
  });
}
