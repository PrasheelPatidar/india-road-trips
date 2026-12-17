// Smooth, inertial scrolling for mouse wheels and trackpads. Phones keep their native touch scrolling, and visitors who ask
// for reduced motion keep the browser's own scrolling. Every scroll effect reads the same smoothed position, so nothing trails.
import Lenis from 'lenis';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lenis = reduced ? null : new Lenis({ autoRaf: true, lerp: .085, wheelMultiplier: .9, anchors: true, allowNestedScroll: true });

/** Glide to a page position (number) or element. */
export function glide(to) {
  if (lenis) return lenis.scrollTo(to, { duration: 1.6 });
  const y = typeof to === 'number' ? to : to.getBoundingClientRect().top + scrollY;
  scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
}
