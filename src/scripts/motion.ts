import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    __jaranaMotion?: { lenis: Lenis | null; reduced: boolean };
  }
}

/** Shared motion runtime: one Lenis, one GSAP ticker, one reduced‑motion flag. */
export const motion = () => {
  if (window.__jaranaMotion) return window.__jaranaMotion;

  const root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) root.classList.add('reduced-motion');

  let lenis: Lenis | null = null;
  if (!reduced) {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1,
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis!.raf(time * 1000));
    gsap.ticker.lagSmoothing(500, 33);

    // In‑page anchors glide instead of jumping.
    document.addEventListener('click', (event) => {
      const a = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href*="#"]');
      if (!a || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash) return;
      const target = document.querySelector<HTMLElement>(decodeURIComponent(url.hash));
      if (!target) return;
      event.preventDefault();
      lenis!.scrollTo(target, { offset: -8, duration: 1.6 });
      history.pushState(null, '', url.hash);
    });
  }

  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  window.__jaranaMotion = { lenis, reduced };
  return window.__jaranaMotion;
};

export { gsap, ScrollTrigger };
