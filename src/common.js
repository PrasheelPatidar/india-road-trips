// Shared page helpers: letter splitting, word-by-word statements, postcards, trip list, enquiry form, season table, header.
import { glide } from './smooth.js';
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/** Splits headings into letters so they can rise in one by one. */
export function split(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<span class="c">${c}</span>`).join('')}</span>`).join(' ');
  return $$('.c', el);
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
    glide($('#plan'));
    setTimeout(() => f.elements.name.focus({ preventScroll: true }), reduced ? 0 : 1600);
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

/** Header turns solid once the photo journey has scrolled away; the section in view is marked in the menu. */
function nav() {
  const h = $('header'), stage = $('.journey'), secs = $$('[data-ch]'), links = $$('header nav a');
  const f = () => {
    const r = stage?.getBoundingClientRect();
    h.classList.toggle('solid', !r || !(r.top <= 1 && r.bottom > 70));
    let on = null;
    secs.forEach(s => { const b = s.getBoundingClientRect(); if (b.top <= innerHeight / 2 && b.bottom > innerHeight / 2) on = s.dataset.ch; });
    links.forEach(a => a.dataset.ch === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', f, { passive: true }); f();
}

statements(); postcards(); trips(); form(); season(); nav();
