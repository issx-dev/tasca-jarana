/**
 * Camera engine for the Jarana experience.
 *
 *  initPortals()  façade → doors → walk down the entrance → inside   ([data-portal])
 *  initShots()    from inside the bar, push into a detail → panel   ([data-shot])
 *  initExits()    the walk in reverse: doors close, sign by hours    ([data-exit])
 *
 * Only transform / opacity / clip-path are animated. Geometry comes from
 * data/geometry.ts (percentages of the real photographs).
 */
import { motion, gsap, ScrollTrigger } from './motion';
import { INTERIOR, type Rect } from '../data/geometry';
import { DOOR, createDoorPainter, currentOrientation, doorFrames } from './door-frames';
import { openState } from '../lib/hours';

const vw = () => window.innerWidth;
const vh = () => window.innerHeight;

/* ------------------------------------------------------------------ */
/* Portal                                                              */
/* ------------------------------------------------------------------ */
const setupPortal = (root: HTMLElement) => {
  const { reduced } = motion();
  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s);
  const qa = <T extends Element = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));

  const pin = q('[data-portal-pin]')!;
  const canvas = q<HTMLCanvasElement>('[data-portal-canvas]')!;
  const shade = q('[data-portal-shade]');
  const bloom = q('[data-portal-bloom]');
  const veil = q('[data-portal-veil]');
  const arrival = q('[data-portal-arrival]')!;
  const arrive = qa('[data-arrive]');
  const cue = q('[data-portal-cue]');
  const hud = q('[data-portal-hud]');

  root.classList.add('is-ready');
  const painter = createDoorPainter(canvas);
  const cam = painter.state;

  if (reduced) {
    // Inside, at rest: last frame of the walk, content readable.
    cam.frame = DOOR.count - 1;
    cam.zoom = 1;
    doorFrames(currentOrientation()).load(DOOR.count - 1);
    painter.paint();
    root.classList.add('is-painted');
    gsap.set(veil, { opacity: 0.85 });
    gsap.set(arrival, { autoAlpha: 1 });
    gsap.set(cue, { autoAlpha: 0 });
    return;
  }

  /* Night on Calle Faura: the street settles, the sign flickers on. */
  cam.signOff = 1;
  gsap.set(shade, { opacity: 1 });
  gsap.set(arrive, { autoAlpha: 0, y: 28 });

  const intro = gsap.timeline({ paused: true, onUpdate: () => painter.paint() });
  intro
    .to(cam, { signOff: 0.15, duration: 0.05, ease: 'none' }, 0.3)
    .to(cam, { signOff: 0.85, duration: 0.05, ease: 'none' }, 0.4)
    .to(cam, { signOff: 0.05, duration: 0.04, ease: 'none' }, 0.52)
    .to(cam, { signOff: 0.6, duration: 0.03, ease: 'none' }, 0.78)
    .to(cam, { signOff: 0, duration: 0.25, ease: 'power2.out' }, 0.86)
    .to(shade, { opacity: 0, duration: 1.6, ease: 'power2.out' }, 0.2)
    .from(hud, { y: 12, duration: 0.9, ease: 'power3.out' }, 0.9);

  const firstPaint = doorFrames(currentOrientation()).onLoad((i) => {
    if (i !== 0) return;
    painter.paint();
    root.classList.add('is-painted');
    intro.play();
    firstPaint();
  });
  painter.loadFirst();
  // The rest of the walk streams in once the page has settled.
  if (document.readyState === 'complete') painter.load();
  else window.addEventListener('load', () => painter.load(), { once: true });

  const isMobile = vw() < 768;
  const length = Number(root.dataset.length || 3.2) * (isMobile ? 0.85 : 1);
  const last = DOOR.count - 1;

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    onUpdate: () => painter.paint(),
    scrollTrigger: {
      trigger: root,
      pin,
      start: 'top top',
      end: () => `+=${Math.round(vh() * length)}`,
      scrub: isMobile ? 0.5 : 0.8,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onRefresh: () => painter.resize(),
      onUpdate: (self) => {
        root.toggleAttribute('data-inside', self.progress > 0.86);
        // Scrolling in before the intro ends: the sign is simply on.
        if (self.progress > 0.01 && intro.progress() < 1) intro.progress(1);
      },
    },
  });

  tl.to(cue, { autoAlpha: 0, y: 12, duration: 0.05 }, 0)
    // The walk: doors open, the camera goes down the entrance to the bar.
    .to(cam, { frame: last, duration: 0.84, ease: 'power1.inOut' }, 0.02)
    // Narrow screens start on the whole doorway and end filling the screen.
    .to(cam, { zoom: 1, duration: 0.7, ease: 'power2.inOut' }, 0.14)
    // Crossing into the bar: a breath of warm light, eyes adjust.
    .to(bloom, { opacity: 0.32, duration: 0.14, ease: 'power2.in' }, 0.66)
    .to(bloom, { opacity: 0, duration: 0.14, ease: 'power2.out' }, 0.82)
    .to(veil, { opacity: 1, duration: 0.12, ease: 'power1.out' }, 0.85)
    .set(arrival, { visibility: 'visible' }, 0.86)
    .to(arrive, { autoAlpha: 1, y: 0, duration: 0.1, stagger: 0.025, ease: 'power3.out' }, 0.88);

  let raf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => painter.resize());
  });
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
    // Push towards the detail, but never past what the photograph can hold:
    // the frame is never magnified beyond ~1.25 source pixels per device pixel.
    // The rest of the move is a focus pull, then the panel grows out of the detail.
    const fill = Math.min(vw() / ((W * rect.w) / 100), vh() / ((H * rect.h) / 100)) * 0.62;
    const density = 1920 / W / Math.min(window.devicePixelRatio || 1, 2);
    // …but always enough to keep the photo covering the screen once the detail is centred.
    const rx = (W * (rect.x + rect.w / 2)) / 100;
    const ry = (H * (rect.y + rect.h / 2)) / 100;
    const cover = Math.max(vw() / 2 / Math.min(rx, W - rx), vh() / 2 / Math.min(ry, H - ry)) * 1.02;
    cam.s = Math.max(cover, 1.15, Math.min(fill, density * 1.25 * 1.6));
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
    .to(frame, { scale: () => cam.s * 1.08, filter: 'blur(14px) brightness(0.7)', duration: 0.34, ease: 'power2.in' }, 0.6)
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
  const pin = root.querySelector<HTMLElement>('[data-exit-pin]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-exit-canvas]')!;
  const message = root.querySelectorAll<HTMLElement>('[data-exit-message]');
  const statusEl = root.querySelector<HTMLElement>('[data-exit-status]');
  const shade = root.querySelector<HTMLElement>('[data-exit-shade]');

  const state = openState();
  root.dataset.open = String(state.open);
  if (statusEl) statusEl.textContent = state.open ? `Abierto ${state.detail}` : `Cerrado · ${state.detail}`;

  const painter = createDoorPainter(canvas);
  const cam = painter.state;
  const last = DOOR.count - 1;

  // Frames are only needed near the end of the page.
  ScrollTrigger.create({
    trigger: root,
    start: 'top 300%',
    once: true,
    onEnter: () => {
      painter.load();
      painter.paint();
    },
  });
  doorFrames(currentOrientation()).onLoad(() => painter.paint());

  if (reduced) {
    cam.frame = 0;
    cam.signOff = state.open ? 0 : 1;
    gsap.set(message, { autoAlpha: 1 });
    if (!state.open) gsap.set(shade, { opacity: 1 });
    return;
  }

  cam.frame = Math.round(last * 0.55);
  cam.zoom = 1;
  gsap.set(message, { autoAlpha: 0, y: 24 });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    onUpdate: () => painter.paint(),
    scrollTrigger: {
      trigger: root,
      pin,
      start: 'top top',
      end: () => `+=${Math.round(vh() * 1.8)}`,
      scrub: 1,
      invalidateOnRefresh: true,
      onRefresh: () => painter.resize(),
    },
  });

  // Walking back out: the entrance recedes, the doors swing shut.
  tl.fromTo(cam, { frame: () => Math.round(last * 0.55) }, { frame: 0, duration: 0.68, ease: 'power1.inOut' }, 0)
    .fromTo(cam, { zoom: 1 }, { zoom: 0, duration: 0.5, ease: 'power2.inOut' }, 0.2);

  if (!state.open) {
    // Closing time: the sign stutters and goes out, the street gets darker.
    tl.to(cam, { signOff: 0.7, duration: 0.02 }, 0.72)
      .to(cam, { signOff: 0.1, duration: 0.02 }, 0.75)
      .to(cam, { signOff: 1, duration: 0.03 }, 0.79)
      .to(shade, { opacity: 1, duration: 0.2 }, 0.76);
  }
  tl.to(message, { autoAlpha: 1, y: 0, duration: 0.12, stagger: 0.04, ease: 'power3.out' }, 0.8);

  window.addEventListener('resize', () => requestAnimationFrame(() => painter.resize()));
};

export const initExits = () => {
  const run = () => document.querySelectorAll<HTMLElement>('[data-exit]').forEach(setupExit);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
};

export { ScrollTrigger };
