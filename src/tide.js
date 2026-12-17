// Chapter 3, the coast: a wave-shaped edge rises up the screen and uncovers the next beach, like the tide coming in.
import { $, $$, clamp, smooth, reduced, journey, photos, panels, intro } from './common.js';
import { strip } from './strip.js';

const sec = $('#tide'), stage = $('.stage', sec), pics = photos($('.photos', sec)), copy = $$('.stop', sec), N = copy.length, panel = panels(copy);
const foam = $('#foam');
const edge = (q, t, amp) => {
  const pts = [];
  for (let k = 0; k <= 48; k++) {
    const x = k / 48 * 100;
    pts.push([x, q + amp * (Math.sin(x * .09 + t * 1.2) * .55 + Math.sin(x * .23 - t * 1.7) * .25 + Math.sin(x * .04 + t * .5) * .6)]);
  }
  return pts;
};
let film;
const { go } = journey(sec, N, ({ s, v, t }) => {
  if (reduced) t = 0;
  const i = Math.min(N - 1, Math.floor(s)), f = s - i;
  pics.near(s);
  const g = i < N - 1 ? smooth(.18, .86, f) : 0, q = 108 - g * 122, amp = 2.2 + 3 * Math.sin(g * Math.PI) + Math.min(2, Math.abs(v) * 3);
  const P = edge(q, t, amp);
  pics.figs.forEach((p, k) => {
    const on = k === i || (k === i + 1 && g > 0);
    p.style.visibility = on ? 'visible' : 'hidden'; p.style.zIndex = k; if (!on) return;
    const im = p.lastElementChild;
    if (k === i + 1 && g < 1) {
      p.style.clipPath = `polygon(${P.map(([x, y]) => `${x}% ${y.toFixed(2)}%`).join(',')},100% 100%,0% 100%)`;
      if (!reduced) im.style.transform = `translate3d(0,${(1 - g) * 12}%,0) scale(${1.2 - .08 * g})`;
    } else {
      p.style.clipPath = 'none';
      if (!reduced) im.style.transform = `translate3d(0,${-g * 6}%,0) scale(${1.12 + .06 * g})`;
    }
  });
  foam.setAttribute('d', 'M' + P.map(([x, y]) => `${x * 10} ${y * 10}`).join('L'));
  foam.style.opacity = g > .001 && g < .999 ? 1 : 0;
  panel(s, k => `translate3d(0,${-k * 20}vh,0)`);
  stage.style.setProperty('--wdth', `${clamp(100 - Math.abs(v) * 30, 75, 100)}%`);
  film?.(i + g);
});
film = strip($('.film', stage), go);
intro(stage);
