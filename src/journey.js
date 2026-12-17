// The journey: one sticky stage through every place on the page, with one way of moving between them.
// The next place slides up over the current one (its picture held back for a parallax reveal) while the current one
// sinks back and darkens. Only transforms and opacity change, and only when the page scrolls, so the browser can keep it on the GPU.
import { $, $$, clamp, lerp, reduced, split } from './common.js';
import { lenis, glide } from './smooth.js';

const sec = $('#journey'), stage = $('.stage', sec);
const frames = $$('.frame', stage), stops = $$('.stop', stage), N = frames.length;
const media = frames.map(f => f.firstElementChild), dims = frames.map(f => $('.dim', f));
sec.style.height = `${N * 140 + 20}vh`;

// Headings split into letters; CSS lifts them in when their stop becomes current.
stops.forEach(st => $$('h1,h2', st).forEach(h => split(h).forEach((c, i) => c.style.setProperty('--i', i))));

// Pictures and videos load just before their turn. Videos: the sharpest version on large dense screens, 1080p elsewhere
// (phones included, to spare mobile data), and only the poster photo when the visitor asks to save data or reduce motion.
const big = innerWidth >= 1000 && Math.max(screen.width, screen.height) * (devicePixelRatio || 1) >= 2400;
const still = reduced || navigator.connection?.saveData;
const AV1 = { hi: 'av01.0.12M.08', lo: 'av01.0.08M.08' };
const loaded = new Set();
// AV1 files are smaller, but only worth it where the device decodes AV1 in hardware; elsewhere H.264 leaves the processor free for the scroll.
const fast = {};
function av1(r) {
  if (!navigator.mediaCapabilities) return Promise.resolve(false);
  return fast[r] ||= navigator.mediaCapabilities.decodingInfo({
    type: 'file', video: { contentType: `video/mp4; codecs="${AV1[r]}"`, width: r === 'hi' ? 3840 : 1920, height: r === 'hi' ? 2160 : 1080, bitrate: 6e6, framerate: 30 }
  }).then(i => i.supported && i.smooth && i.powerEfficient).catch(() => false);
}
function load(k) {
  const f = frames[k];
  if (!f || loaded.has(k)) return;
  loaded.add(k);
  const v = $('video', f);
  if (v) {
    if (still) return;
    const r = big ? 'hi' : 'lo', b = `assets/video/${v.dataset.clip}-${r}`;
    av1(r).then(ok => {
      v.innerHTML = (ok ? `<source src="${b}.av1.mp4" type='video/mp4; codecs="${AV1[r]}"'>` : '') + `<source src="${b}.mp4" type="video/mp4">`;
      v.load();
      if (playing.has(k)) v.play().catch(() => {});
    });
    return;
  }
  $$('[data-srcset]', f).forEach(e => { e.srcset = e.dataset.srcset; e.removeAttribute('data-srcset'); });
  const im = $('img[data-src]', f);
  // decode ahead of time so the first frame it appears in doesn't stall
  if (im) { im.src = im.dataset.src; im.removeAttribute('data-src'); return im.decode().catch(() => {}); }
}
// Once the page has loaded, fetch and decode the remaining photos one at a time in the background,
// so even a fast scroll never meets a photo for the first time. Videos still wait until they are near.
addEventListener('load', async () => {
  for (let k = 0; k < N; k++) if (!$('video', frames[k])) await load(k);
});

// Map: a route through every place that has a pin; frames without one (the opener, the move to the sea) sit on the route where they fall.
const route = $('#route'), done = $('#route-done'), dot = $('#map-dot');
const pts = frames.map(f => f.dataset.map && f.dataset.map.split(',').map(Number));
const P = pts.filter(Boolean), at = [];
let d = `M${P[0]}`, n = 0;
for (let i = 0; i < P.length - 1; i++) {
  const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], k = .16;
  d += `C${b[0] + (c[0] - a[0]) * k} ${b[1] + (c[1] - a[1]) * k} ${c[0] - (e[0] - b[0]) * k} ${c[1] - (e[1] - b[1]) * k} ${c[0]} ${c[1]}`;
}
route.setAttribute('d', d); done.setAttribute('d', d);
// route length reached at each pinned place, rebuilt one segment at a time
const lens = [0];
for (let i = 1; i < P.length; i++) { const t = document.createElementNS('http://www.w3.org/2000/svg', 'path'); t.setAttribute('d', d.split('C').slice(0, i + 1).join('C')); route.parentNode.append(t); lens.push(t.getTotalLength()); t.remove(); }
const total = lens[lens.length - 1];
frames.forEach((f, k) => { if (pts[k]) n++; at.push(lens[Math.max(0, n - 1)]); });
done.style.strokeDasharray = total;

const count = $('#count'), dash = $('.dash', stage), bar = $('.progress i', stage);
const shown = frames.map((_, k) => k === 0), playing = new Set();
let raf = 0, last = -1, current = -1;
// smootherstep: eases in and out more gently than smoothstep
const soft = t => t * t * t * (t * (6 * t - 15) + 10);

function measure() {
  const r = sec.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight)) * (N - 1);
}
function show(k, on) {
  if (shown[k] === on) return;
  shown[k] = on; frames[k].style.visibility = on ? 'visible' : 'hidden';
  if (!on) { frames[k].style.transform = media[k].style.transform = ''; dims[k].style.opacity = 0; }
}
function play(k, on) {
  const v = media[k];
  if (v.tagName !== 'VIDEO' || still) return;
  if (on && !playing.has(k)) { playing.add(k); v.play().catch(() => {}); }
  if (!on && playing.has(k)) { playing.delete(k); v.pause(); }
}

function render() {
  raf = 0;
  const s = measure();
  if (s === last) return;
  last = s;
  const i = Math.min(N - 1, Math.floor(s)), f = s - i;
  // hold briefly around each place, then glide to the next with a soft start and a soft landing
  const q = i >= N - 1 ? 0 : reduced ? (f > .5 ? 1 : 0) : soft(clamp((f - .08) / .84));
  for (let k = 0; k < N; k++) show(k, k === i || (k === i + 1 && q > 0));
  for (let k = i - 1; k <= i + 3; k++) load(k);

  // the current place sinks back and darkens
  frames[i].style.transform = `translate3d(0,${(-q * 22).toFixed(3)}%,0)`;
  media[i].style.transform = `scale(${(1.04 + q * .06).toFixed(4)})`;
  dims[i].style.opacity = (q * .6).toFixed(3);
  // the next one slides up over it, its picture held back so it reads as a reveal
  if (q > 0 && i + 1 < N) {
    frames[i + 1].style.transform = `translate3d(0,${((1 - q) * 100).toFixed(3)}%,0)`;
    media[i + 1].style.transform = `translate3d(0,${(-(1 - q) * 55).toFixed(3)}%,0) scale(1.04)`;
    dims[i + 1].style.opacity = 0;
  }
  frames.forEach((_, k) => play(k, shown[k]));

  const cur = q < .5 ? i : i + 1;
  if (cur !== current) {
    stops[current]?.classList.remove('on'); stops[cur].classList.add('on'); current = cur;
    const no = frames[cur].dataset.n;
    dash.style.opacity = no ? 1 : 0;
    if (no) count.textContent = no.padStart(2, '0');
  }
  const len = lerp(at[i], at[Math.min(N - 1, i + 1)], q);
  done.style.strokeDashoffset = total - len;
  const pt = route.getPointAtLength(len);
  dot.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
  bar.style.transform = `scaleX(${(s / (N - 1)).toFixed(4)})`;
}

const ask = () => { raf ||= requestAnimationFrame(render); };
// with smooth scrolling, draw in the same frame the position moves; otherwise on the next frame after a scroll
if (lenis) lenis.on('scroll', () => { cancelAnimationFrame(raf); render(); });
else addEventListener('scroll', ask, { passive: true });
addEventListener('resize', () => { last = -1; ask(); });
for (let k = 0; k < 3; k++) load(k);
render();

function go(k) {
  const top = sec.getBoundingClientRect().top + scrollY;
  glide(top + (sec.offsetHeight - innerHeight) * k / (N - 1));
}
$$('.map [data-stop]').forEach(b => b.addEventListener('click', () => go(+b.dataset.stop)));
