// Chapter 1, the drive: scroll from Leh to Munnar. The next place opens as a window, then fills the screen.
import { $, $$, clamp, lerp, smooth, reduced, journey, dwell, photos, panels, intro } from './common.js';
import { strip } from './strip.js';

// km are approximate road distances from the start
const S = [
  { en: 'Leh', km: 0, map: [177.6, 61] }, { en: 'Amritsar', km: 430, map: [127.4, 111.4] }, { en: 'Agra', km: 880, map: [186.2, 200.6] },
  { en: 'Jaipur', km: 1120, map: [145.6, 204.4] }, { en: 'Udaipur', km: 1510, map: [105.9, 252.4] }, { en: 'Hampi', km: 2650, map: [156.9, 437.4] },
  { en: 'Munnar', km: 3480, map: [168, 542.2] }
], N = S.length;
const sec = $('#drive'), stage = $('.stage', sec), pics = photos($('.photos', sec)), panel = panels($$('.stop', sec));

const route = $('#route'), done = $('#route-done'), dot = $('#map-car'), P = S.map(s => s.map);
const lens = [0]; let d = `M${P[0]}`;
for (let i = 0; i < N - 1; i++) {
  const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(N - 1, i + 2)], k = .16;
  d += `C${b[0] + (c[0] - a[0]) * k} ${b[1] + (c[1] - a[1]) * k} ${c[0] - (e[0] - b[0]) * k} ${c[1] - (e[1] - b[1]) * k} ${c[0]} ${c[1]}`;
  route.setAttribute('d', d); lens.push(route.getTotalLength());
}
done.setAttribute('d', d); done.style.strokeDasharray = lens[N - 1];

const odo = $('#odo'), tag = $('.portal-tag');
let film;
const { go } = journey(sec, N, ({ s, v }) => {
  const e = dwell(s, .2, .8), i = Math.min(N - 1, Math.floor(e)), f = e - i, W = stage.clientWidth, por = W < 760;
  const port = por ? [22, 6, 40, 40] : [18, 6, 30, 58];
  pics.near(s);
  pics.figs.forEach((p, k) => {
    const g = clamp(e - k + 1), on = g > 0 && e - k < 1;
    p.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
    const im = p.lastElementChild;
    if (k && g < 1) {
      const q = reduced ? (g > .5 ? 1 : 0) : smooth(0, 1, g);
      p.style.clipPath = `inset(${port.map(a => `${(a * (1 - q)).toFixed(2)}%`).join(' ')} round ${(1 - q) * 14}px)`;
      im.style.transform = reduced ? '' : `scale(${1.34 - .22 * q})`;
      im.style.filter = '';
    } else {
      p.style.clipPath = 'none';
      // the place you are leaving drifts, zooms and dims behind the opening window
      im.style.transform = reduced ? '' : `translate3d(${-(e - k) * 6}%,0,0) scale(${1.12 + (e - k) * .14})`;
      im.style.filter = e - k > .02 ? `brightness(${1 - (e - k) * .35})` : '';
    }
  });
  const nx = S[Math.min(N - 1, i + 1)];
  tag.style.opacity = f > .02 && f < .5 && i < N - 1 ? 1 : 0;
  tag.textContent = `${nx.en} · ${(nx.km - S[i].km).toLocaleString('en-IN')} km`;
  tag.style.left = `${port[3] + 1.4}%`; tag.style.top = `${port[0] + 2.2}%`;
  panel(s, q => `translate3d(${-q * 8}vw,0,0)`);
  stage.style.setProperty('--wdth', `${clamp(100 - Math.abs(v) * 30, 75, 100)}%`);
  const len = lerp(lens[i], lens[Math.min(N - 1, i + 1)], f);
  done.style.strokeDashoffset = lens[N - 1] - len; const pt = route.getPointAtLength(len); dot.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
  odo.textContent = Math.round(lerp(S[i].km, S[Math.min(N - 1, i + 1)].km, f)).toLocaleString('en-IN');
  film?.(e);
});
film = strip($('.film', stage), go);
$$('.map [data-stop]').forEach(b => b.addEventListener('click', () => go(+b.dataset.stop)));
intro(stage);
