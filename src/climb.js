// Chapter 2, the Himalaya: each valley sinks away behind a ridge line as you climb to the next.
import { $, $$, clamp, lerp, reduced, journey, dwell, photos, panels, intro } from './common.js';
import { strip } from './strip.js';

const ALT = [1585, 2042, 3600, 3710, 5430], N = ALT.length;
const sec = $('#climb'), stage = $('.stage', sec), pics = photos($('.photos', sec)), panel = panels($$('.stop', sec));
const rnd = k => { const x = Math.sin(k * 127.1) * 43758.5453; return x - Math.floor(x); };
const ridge = k => {
  const pts = []; const r = (a, b, h, seed, depth) => { if (!depth) return; const m = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2 + (rnd(seed) - .62) * h, p = [m, y]; r(a, p, h * .52, seed * 2 + 1, depth - 1); pts.push(p); r(p, b, h * .52, seed * 2 + 2, depth - 1); };
  const a = [-1, 2 + rnd(k + 9) * 8], b = [101, 2 + rnd(k + 5) * 8]; pts.push(a); r(a, b, 26, k * 100 + 3, 6); pts.push(b); return pts;
};
const R = ALT.map((_, k) => ridge(k + 2)), line = $('#ridge'), altE = $('#alt'), bar = $('#alt-bar'), ticks = $$('.alt-ticks button');
let film;
const { go } = journey(sec, N, ({ s, v }) => {
  const e = dwell(s, .22, .8), i = Math.min(N - 1, Math.floor(e)), f = e - i, j = Math.min(N - 1, i + 1);
  pics.near(s);
  pics.figs.forEach((p, k) => {
    const g = clamp(e - k), on = Math.abs(e - k) < 1; p.style.visibility = on ? 'visible' : 'hidden'; p.style.zIndex = N - k; if (!on) return;
    const base = -32 + g * 142;
    p.style.clipPath = g > 0 ? `polygon(${R[k].map(([x, y]) => `${x}% ${(y + base).toFixed(2)}%`).join(',')},101% 101%,-1% 101%)` : 'none';
    if (!reduced) p.lastElementChild.style.transform = `translate3d(0,${g * 14 - clamp(k - e) * 10}%,0) scale(${1.14 + .08 * clamp(k - e)})`;
    if (g > 0) line.setAttribute('d', 'M' + R[k].map(([x, y]) => `${x * 10} ${(y + base) * 10}`).join('L'));
  });
  line.style.opacity = f > .002 && f < .998 ? .9 : 0;
  panel(s, q => `translate3d(0,${q * 30}vh,0)`);
  stage.style.setProperty('--wdth', `${clamp(100 - Math.abs(v) * 30, 75, 100)}%`);
  altE.textContent = Math.round(lerp(ALT[i], ALT[j], f)).toLocaleString('en-IN');
  bar.style.transform = `scaleY(${(i + f) / (N - 1)})`;
  ticks.forEach((b, k) => b.setAttribute('aria-current', Math.round(s) === k));
  film?.(e);
});
film = strip($('.film', stage), go);
$$('.alt-ticks [data-stop]').forEach(b => b.addEventListener('click', () => go(+b.dataset.stop)));
intro(stage);
