// Shared by every page: smoothed scroll journeys, photo loading, text reveals, enquiry form.
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/** Drives a sticky stage. Calls frame({s, v, dt, t}) where s runs 0..n-1 across the section. */
export function journey(section, n, frame) {
  section.style.height = `${n * 150 + 30}vh`;
  let cur = null, last = performance.now(), v = 0;
  const tick = now => {
    requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const r = section.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) return;
    const to = clamp(-r.top / (r.height - innerHeight)) * (n - 1);
    if (cur === null) cur = to;
    const prev = cur;
    cur = reduced ? to : lerp(cur, to, 1 - Math.exp(-dt * 5));
    v = lerp(v, dt ? (cur - prev) / dt : 0, .15);
    frame({ s: cur, v, dt, t: now / 1000 });
  };
  requestAnimationFrame(tick);
  return {
    go(i) {
      const top = section.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + (section.offsetHeight - innerHeight) * i / (n - 1), behavior: reduced ? 'auto' : 'smooth' });
    }
  };
}

/** Holds near each stop, moves between them. */
export const dwell = (s, a = .2, b = .8) => { const i = Math.floor(s); return i + smooth(a, b, s - i); };

/** The first photo is in the markup; the rest load near their turn, then in idle order after page load. */
export function photos(root) {
  const figs = $$('picture', root), done = new Set([0]);
  const load = i => {
    if (done.has(i) || !figs[i]) return Promise.resolve();
    done.add(i);
    $$('[data-srcset]', figs[i]).forEach(e => { e.srcset = e.dataset.srcset; });
    const im = $('img', figs[i]); im.src = im.dataset.src;
    return im.decode().catch(() => {});
  };
  addEventListener('load', async () => { for (let i = 1; i < figs.length; i++) await load(i); });
  return { figs, near: s => { const i = Math.round(s); load(i); load(i + 1); load(i + 2); } };
}

/** Splits headings into letters so they can rise in one by one. */
function split(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<span class="c">${c}</span>`).join('')}</span>`).join(' ');
  return $$('.c', el);
}

/** Text panels over a stage: letters rise as a stop arrives and fall away as it leaves. */
export function panels(els) {
  const parts = els.map(el => ({ el, chars: split($('h1,h2', el)), rest: $$('p,.btn', el) }));
  return (s, shift) => parts.forEach(({ el, chars, rest }, i) => {
    const d = s - i, p = 1 - smooth(.12, .42, Math.abs(d));
    el.style.visibility = p > .001 ? 'visible' : 'hidden';
    if (p <= .001) return;
    el.style.transform = reduced ? '' : shift(d);
    const n = chars.length;
    chars.forEach((c, k) => {
      const q = reduced ? (p > .5 ? 1 : 0) : clamp(p * 1.6 - (d < 0 ? k : n - k) / n * .6);
      c.style.transform = `translate3d(0,${(1 - q) * 105 * Math.sign(d || 1) * (d < 0 ? 1 : -1)}%,0)`;
    });
    rest.forEach((r, k) => { r.style.opacity = clamp(p * 2 - 1 - k * .15); r.style.transform = `translate3d(0,${(1 - p) * 24}px,0)`; });
  });
}

/** Paragraph whose words darken one after another as it scrolls through the view. */
function statements() {
  $$('[data-words]').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
    const ws = $$('span', el);
    const f = () => {
      const r = el.getBoundingClientRect(), p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35));
      ws.forEach((w, i) => w.classList.toggle('lit', reduced || i / ws.length < p));
    };
    addEventListener('scroll', f, { passive: true }); f();
  });
}

/** Pinned row of postcards that slides sideways while the page scrolls down. */
function postcards() {
  $$('.cards').forEach(sec => {
    const track = $('.cards-track', sec), imgs = $$('img', track);
    const size = () => { sec.style.height = `${track.scrollWidth - innerWidth + innerHeight * 1.1}px`; };
    new ResizeObserver(size).observe(track); size();
    const f = () => {
      const r = sec.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight)), x = (track.scrollWidth - innerWidth) * p;
      track.style.transform = `translate3d(${-x}px,0,0)`;
      if (!reduced) imgs.forEach(im => { const b = im.parentElement.getBoundingClientRect(); im.style.transform = `translate3d(${(b.left + b.width / 2 - innerWidth / 2) / innerWidth * -9}%,0,0) scale(1.2)`; });
    };
    addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
  });
}

function trips() {
  const peek = $$('.trip-photo img'), rows = $$('.trips li');
  rows.forEach((r, i) => ['pointerenter', 'focusin'].forEach(ev => r.addEventListener(ev, () => {
    peek.forEach((p, j) => p.classList.toggle('on', j === i)); rows.forEach((q, j) => q.classList.toggle('on', j === i));
  })));
}

function form() {
  const f = $('#plan form'); if (!f) return;
  const C = window.SITE || {}, err = $('.form-error', f);
  $$('[data-trip]').forEach(b => b.addEventListener('click', () => {
    f.trip.value = b.dataset.trip;
    $('#plan').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    setTimeout(() => f.elements.name.focus({ preventScroll: true }), reduced ? 0 : 900);
  }));
  f.addEventListener('submit', e => {
    e.preventDefault();
    const bad = !f.elements.name.value.trim() ? ['name', 'Add your name so we know who to reply to.']
      : f.phone.value.replace(/\D/g, '').length < 10 ? ['phone', 'That phone number looks short. Enter all 10 digits.'] : null;
    $$('[aria-invalid]', f).forEach(x => x.removeAttribute('aria-invalid'));
    err.textContent = bad ? bad[1] : '';
    if (bad) { f.elements[bad[0]].setAttribute('aria-invalid', 'true'); f.elements[bad[0]].focus(); return; }
    const d = new FormData(f);
    const msg = ['Hello, I would like to plan a trip.', `Name: ${d.get('name')}`, `Phone: ${d.get('phone')}`, `Trip: ${d.get('trip')}`,
      `Month: ${d.get('month')}`, `Travellers: ${d.get('people')}`, d.get('notes') && `Notes: ${d.get('notes')}`].filter(Boolean).join('\n');
    open(`https://wa.me/${(C.whatsapp || '').replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    $('.form-done', f).hidden = false;
  });
  $$('[data-contact]').forEach(a => {
    const k = a.dataset.contact, v = C[k];
    if (!v) { a.remove(); return; }
    a.textContent = v; a.href = (k === 'email' ? 'mailto:' : 'tel:') + v.replace(/\s/g, '');
  });
}

function season() {
  const m = new Date().getMonth();
  $$('.season tr').forEach(r => r.children[m + 1]?.classList.add('now'));
}

function nav() {
  const h = $('header'), st = $('.journey');
  const f = () => h.classList.toggle('solid', st ? st.getBoundingClientRect().bottom < 70 : true);
  addEventListener('scroll', f, { passive: true }); f();
}

/** Opening move: the first photo grows from a framed window to the full screen. */
export function intro(stage) {
  if (reduced) { stage.classList.add('opened'); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('opened')));
}

statements(); postcards(); trips(); form(); season(); nav();
