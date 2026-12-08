/**
 * Camera engine for the Jarana experience.
 *
 *  initPortals()  façade → doors → walk through → inside           ([data-portal])
 *  initShots()    from inside the bar, push into a detail → panel   ([data-shot])
 *  initExits()    walking out: pull back, doors close, sign by hours ([data-exit])
 *
 * Only transform / opacity / clip-path are animated. Geometry comes from
 * data/geometry.ts (percentages of the real photographs).
 */
import { motion, gsap, ScrollTrigger } from './motion';
import { FACADE, INTERIOR, type Rect } from '../data/geometry';
import { openState } from '../lib/hours';

const vw = () => window.innerWidth;
const vh = () => window.innerHeight;

/* ------------------------------------------------------------------ */
/* Sign ignition (runs on load, not on scroll)                         */
/* ------------------------------------------------------------------ */
export const igniteSign = (svg: SVGElement | null, opts: { delay?: number; reduced?: boolean } = {}) => {
  if (!svg) return gsap.timeline();
  const parts = Array.from(svg.querySelectorAll<SVGElement>('[data-part]'));
  const order = ['diamL', 'J', 'A1', 'R', 'A2', 'N', 'A3', 'diamR', 'tasca'];
  parts.sort((a, b) => order.indexOf(a.dataset.part!) - order.indexOf(b.dataset.part!));

  const tl = gsap.timeline({ delay: opts.delay ?? 0.35 });
  if (opts.reduced) return tl;

  gsap.set(parts, { opacity: 0.1 });
  parts.forEach((part, i) => {
    const at = 0.08 * i + Math.random() * 0.12;
    const stubborn = part.dataset.part === 'R' || part.dataset.part === 'tasca';
    tl.to(part, { opacity: 1, duration: 0.04, ease: 'none' }, at)
      .to(part, { opacity: 0.18, duration: 0.05, ease: 'none' }, at + 0.07)
      .to(part, { opacity: 1, duration: 0.04, ease: 'none' }, at + 0.16);
    if (stubborn) {
      tl.to(part, { opacity: 0.25, duration: 0.03, ease: 'none' }, at + 0.42)
        .to(part, { opacity: 1, duration: 0.03, ease: 'none' }, at + 0.5)
        .to(part, { opacity: 0.4, duration: 0.03, ease: 'none' }, at + 0.62)
        .to(part, { opacity: 1, duration: 0.2, ease: 'power2.out' }, at + 0.68);
    }
  });
  return tl;
};

/* ------------------------------------------------------------------ */
/* Portal                                                              */
/* ------------------------------------------------------------------ */
const setupPortal = (root: HTMLElement) => {
  const { reduced } = motion();
  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s);
  const qa = <T extends Element = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));

  const pin = q('[data-portal-pin]')!;
  const box = q('[data-portal-box]')!;
  const near = q('[data-portal-near]')!;
  const far = q('[data-portal-far]')!;
  const interior = q('[data-portal-interior]');
  const interiorSoft = q('[data-portal-interior-soft]');
  const leftLeaf = q('[data-portal-leaf="left"]')!;
  const rightLeaf = q('[data-portal-leaf="right"]')!;
  const shade = q('[data-portal-shade]');
  const lamps = qa('[data-portal-lamp]');
  const bloom = q('[data-portal-bloom]');
  const veil = q('[data-portal-veil]');
  const arrival = q('[data-portal-arrival]')!;
  const arrive = qa('[data-arrive]');
  const cue = q('[data-portal-cue]');
  const hud = q('[data-portal-hud]');
  const sign = q<SVGElement>('.portal-sign');

  root.classList.add('is-ready');

  if (reduced) {
    gsap.set([leftLeaf, rightLeaf], { autoAlpha: 0 });
    gsap.set(interior, { opacity: 1 });
    gsap.set(veil, { opacity: 0.85 });
    gsap.set(arrival, { autoAlpha: 1 });
    gsap.set(cue, { autoAlpha: 0 });
    return;
  }

  /* Night falls → sign and lamps come on. */
  gsap.set(shade, { opacity: 1 });
  gsap.set(lamps, { opacity: 0.15 });
  const intro = igniteSign(sign);
  intro
    .to(shade, { opacity: 0, duration: 1.6, ease: 'power2.out' }, 0.25)
    .to(lamps, { opacity: 1, duration: 0.08, ease: 'none', stagger: 0.18 }, 0.5)
    .from(hud, { autoAlpha: 0, y: 12, duration: 0.9, ease: 'power3.out' }, 0.9);

  gsap.set(leftLeaf, { rotateY: 0, transformOrigin: 'left center' });
  gsap.set(rightLeaf, { rotateY: 0, transformOrigin: 'right center' });
  gsap.set(arrive, { autoAlpha: 0, y: 28 });

  /* Camera maths, recomputed on every refresh (resize / orientation). */
  const cam = { sNear: 6, sFar: 5, dx: 0, dy: 0 };
  const measure = () => {
    const W = box.offsetWidth;
    const H = box.offsetHeight;
    const top = box.offsetTop;
    const left = box.offsetLeft - W / 2; // box is translated -50%
    const h = FACADE.hole;
    const r = FACADE.interiorRect;
    const holeW = (W * h.w) / 100;
    const holeH = (H * h.h) / 100;
    // Aim slightly above the hole centre: more bar and shelves, less doormat.
    const focusY = h.y + h.h / 2 - 5;
    const cx = left + (W * (h.x + h.w / 2)) / 100;
    const cy = top + (H * focusY) / 100;
    cam.sNear = Math.max(vw() / holeW, vh() / holeH) * 1.35;
    // The far plane scales around the hole centre, which then sits at the viewport centre:
    // every edge of the sharp interior crop must stay beyond the matching viewport edge.
    const hcx = h.x + h.w / 2;
    const hcy = focusY;
    const reach = Math.min(hcx - r.x, r.x + r.w - hcx) / 100;
    const reachY = Math.min(hcy - r.y, r.y + r.h - hcy) / 100;
    const cover = Math.max(vw() / 2 / (W * reach), vh() / 2 / (H * reachY)) * 1.04;
    cam.sFar = Math.max(cam.sNear * 0.8, cover);
    cam.dx = vw() / 2 - cx;
    cam.dy = vh() / 2 - cy;
  };
  measure();

  const isMobile = vw() < 768;
  const length = Number(root.dataset.length || 3.2) * (isMobile ? 0.8 : 1);

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root,
      pin,
      start: 'top top',
      end: () => `+=${Math.round(vh() * length)}`,
      scrub: isMobile ? 0.6 : 1,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onRefreshInit: measure,
      onUpdate: (self) => {
        root.toggleAttribute('data-inside', self.progress > 0.86);
      },
    },
  });

  tl.to(cue, { autoAlpha: 0, y: 12, duration: 0.05 }, 0)
    // Doors: a push has weight — slow start, swing, settle.
    .to(leftLeaf, { rotateY: -84, '--shade': 0.55, duration: 0.3, ease: 'power2.inOut' }, 0.03)
    .to(rightLeaf, { rotateY: 84, '--shade': 0.55, duration: 0.3, ease: 'power2.inOut' }, 0.05)
    // The real photo already has the leaves open: hand over to it as the 3D leaves arrive.
    .to([leftLeaf, rightLeaf], { autoAlpha: 0, duration: 0.06 }, 0.29)
    .to(interior, { opacity: 1, duration: 0.12 }, 0.14)
    // Walk in: near plane (door frame) outruns the far plane (the bar) → parallax.
    .to(near, { scale: () => cam.sNear, x: () => cam.dx, y: () => cam.dy, duration: 0.62, ease: 'power2.in' }, 0.26)
    .to(far, { scale: () => cam.sFar, x: () => cam.dx, y: () => cam.dy, duration: 0.62, ease: 'power2.in' }, 0.26)
    .to(near, { autoAlpha: 0, duration: 0.06 }, 0.8)
    // Crossing the threshold: the bar light floods the lens, eyes adjust.
    .to(bloom, { opacity: 1, duration: 0.18, ease: 'power3.in' }, 0.66)
    .to(interiorSoft, { opacity: 0.6, duration: 0.08 }, 0.76)
    .to(interiorSoft, { opacity: 0, duration: 0.12 }, 0.86)
    .to(bloom, { opacity: 0, duration: 0.16, ease: 'power2.out' }, 0.84)
    .to(veil, { opacity: 1, duration: 0.14, ease: 'power1.out' }, 0.86)
    .set(arrival, { visibility: 'visible' }, 0.86)
    .to(arrive, { autoAlpha: 1, y: 0, duration: 0.1, stagger: 0.025, ease: 'power3.out' }, 0.88);
};

export const initPortals = () => {
  const run = () => document.querySelectorAll<HTMLElement>('[data-portal]').forEach(setupPortal);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
};

/* ------------------------------------------------------------------ */
/* Interior shots: push into a detail of the bar, reveal a panel       */
/* ------------------------------------------------------------------ */
const targets: Record<string, Rect> = {
  tv: INTERIOR.tv,
  pizarra: INTERIOR.pizarra,
  shelf: INTERIOR.shelf,
  bar: INTERIOR.bar,
  taps: INTERIOR.taps,
};

const setupShot = (root: HTMLElement) => {
  const { reduced } = motion();
  const frame = root.querySelector<HTMLElement>('[data-shot-frame]')!;
  const panel = root.querySelector<HTMLElement>('[data-shot-panel]')!;
  const pin = root.querySelector<HTMLElement>('[data-shot-pin]')!;
  const label = root.querySelector<HTMLElement>('[data-shot-label]');
  const rect = targets[root.dataset.target || 'pizarra'] ?? INTERIOR.pizarra;

  if (reduced) {
    gsap.set(panel, { autoAlpha: 1, clipPath: 'inset(0% 0% 0% 0%)' });
    return;
  }

  const cam = { s: 4, dx: 0, dy: 0, clip: 'inset(40% 40% 40% 40%)' };
  const measure = () => {
    const W = frame.offsetWidth;
    const H = frame.offsetHeight;
    const left = (vw() - W) / 2;
    const top = (vh() - H) / 2;
    const cx = left + (W * (rect.x + rect.w / 2)) / 100;
    const cy = top + (H * (rect.y + rect.h / 2)) / 100;
    // Push until the detail fills ~55% of the screen (the photo stays legible),
    // then the panel grows out of the detail's on-screen rectangle.
    cam.s = Math.min(vw() / ((W * rect.w) / 100), vh() / ((H * rect.h) / 100)) * 0.62;
    cam.dx = vw() / 2 - cx;
    cam.dy = vh() / 2 - cy;
    gsap.set(frame, { transformOrigin: `${rect.x + rect.w / 2}% ${rect.y + rect.h / 2}%` });
    const pw = (((W * rect.w) / 100) * cam.s) / vw() * 100;
    const ph = (((H * rect.h) / 100) * cam.s) / vh() * 100;
    const ix = Math.max(0, (100 - pw) / 2);
    const iy = Math.max(0, (100 - ph) / 2);
    cam.clip = `inset(${iy}% ${ix}% ${iy}% ${ix}% round 2px)`;
  };
  measure();

  gsap.set(panel, { autoAlpha: 0 });
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root,
      pin,
      start: 'top top',
      end: () => `+=${Math.round(vh() * Number(root.dataset.length || 1.6))}`,
      scrub: 1,
      invalidateOnRefresh: true,
      onRefreshInit: measure,
    },
  });

  tl.fromTo(label, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -20, duration: 0.15 }, 0.05)
    .to(frame, { scale: () => cam.s, x: () => cam.dx, y: () => cam.dy, duration: 0.6, ease: 'power3.inOut' }, 0)
    .fromTo(
      panel,
      { autoAlpha: 0, clipPath: () => cam.clip },
      { autoAlpha: 1, duration: 0.06, immediateRender: false },
      0.56,
    )
    .to(panel, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 0.34, ease: 'expo.inOut' }, 0.6)
    .to(frame, { scale: () => cam.s * 1.6, duration: 0.34, ease: 'power2.in' }, 0.6)
    .set(frame, { autoAlpha: 0 }, 0.95);
};

export const initShots = () => {
  const run = () => document.querySelectorAll<HTMLElement>('[data-shot]').forEach(setupShot);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
};

/* ------------------------------------------------------------------ */
/* Exit: step back into the street, doors close, sign follows the hours */
/* ------------------------------------------------------------------ */
const setupExit = (root: HTMLElement) => {
  const { reduced } = motion();
  const box = root.querySelector<HTMLElement>('[data-exit-box]')!;
  const pin = root.querySelector<HTMLElement>('[data-exit-pin]')!;
  const left = root.querySelector<HTMLElement>('[data-exit-leaf="left"]')!;
  const right = root.querySelector<HTMLElement>('[data-exit-leaf="right"]')!;
  const sign = root.querySelector<SVGElement>('.exit-sign');
  const message = root.querySelectorAll<HTMLElement>('[data-exit-message]');
  const statusEl = root.querySelector<HTMLElement>('[data-exit-status]');
  const shade = root.querySelector<HTMLElement>('[data-exit-shade]');

  const state = openState();
  root.dataset.open = String(state.open);
  if (statusEl) statusEl.textContent = state.open ? `Abierto ${state.detail}` : `Cerrado · ${state.detail}`;

  if (reduced) {
    gsap.set([left, right], { rotateY: 0 });
    gsap.set(message, { autoAlpha: 1 });
    return;
  }

  gsap.set(left, { rotateY: -84, transformOrigin: 'left center' });
  gsap.set(right, { rotateY: 84, transformOrigin: 'right center' });
  gsap.set(message, { autoAlpha: 0, y: 24 });

  const cam = { s: 2.4, dy: 0 };
  const measure = () => {
    const H = box.offsetHeight;
    const top = box.offsetTop;
    const h = FACADE.hole;
    cam.s = 2.6;
    cam.dy = vh() / 2 - (top + (H * (h.y + h.h / 2)) / 100);
    gsap.set(box, { transformOrigin: `${h.x + h.w / 2}% ${h.y + h.h / 2}%` });
  };
  measure();

  const parts = sign ? Array.from(sign.querySelectorAll<SVGElement>('[data-part]')) : [];

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root,
      pin,
      start: 'top top',
      end: () => `+=${Math.round(vh() * 1.8)}`,
      scrub: 1,
      invalidateOnRefresh: true,
      onRefreshInit: measure,
    },
  });

  tl.fromTo(box, { scale: () => cam.s, y: () => cam.dy }, { scale: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 0)
    .to(left, { rotateY: 0, duration: 0.3, ease: 'power2.inOut' }, 0.42)
    .to(right, { rotateY: 0, duration: 0.3, ease: 'power2.inOut' }, 0.45);

  if (!state.open) {
    // Closing time: letters go out one by one, street gets darker.
    tl.to(parts, { opacity: 0.08, duration: 0.03, stagger: { each: 0.025, from: 'random' } }, 0.74).to(
      shade,
      { opacity: 1, duration: 0.2 },
      0.74,
    );
  }
  tl.to(message, { autoAlpha: 1, y: 0, duration: 0.12, stagger: 0.04, ease: 'power3.out' }, 0.8);
};

export const initExits = () => {
  const run = () => document.querySelectorAll<HTMLElement>('[data-exit]').forEach(setupExit);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
};

export { ScrollTrigger };
