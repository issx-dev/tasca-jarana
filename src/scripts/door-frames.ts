/**
 * The door sequence: 105 frames of the walk from Calle Faura to the bar
 * (sampled every other frame from the 24 fps source and cross‑faded on draw,
 * so the scrub stays smooth at a fraction of the weight).
 *
 * Two sets:
 *   /door/l/NNN.webp  1920×1080 for landscape screens
 *   /door/p/NNN.webp   720×1036 portrait crop centred on the doorway
 *
 * One loader is shared by every painter on the page (portal and exit), so the
 * frames are fetched once.
 */
export const DOOR = {
  count: 105,
  /** The lit sign plate in frame 0, as % of the landscape frame. */
  plate: { x: 31.8, y: 2.6, w: 36.7, h: 18.2 },
  /** Horizontal band (% of frame width) that must stay visible on narrow screens: sign + doorway. */
  safe: { l: { x: 30.5, w: 39 }, p: { x: 3, w: 94 } },
  /** Portrait crop window inside the landscape frame, as % (crop=1000:1440:780:0 of 2560). */
  crop: { x: 30.46875, w: 39.0625 },
} as const;

type Orientation = 'l' | 'p';

const pad = (n: number) => String(n + 1).padStart(3, '0');

export const doorFrameSrc = (i: number, o: Orientation) => `/door/${o}/${pad(i)}.webp`;

class FrameLoader {
  readonly o: Orientation;
  readonly imgs: Array<HTMLImageElement | undefined> = new Array(DOOR.count);
  readonly ready: boolean[] = new Array(DOOR.count).fill(false);
  private listeners = new Set<(i: number) => void>();
  private queued = false;

  constructor(o: Orientation) {
    this.o = o;
  }

  onLoad(fn: (i: number) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  load(i: number) {
    if (i < 0 || i >= DOOR.count || this.imgs[i]) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = doorFrameSrc(i, this.o);
    this.imgs[i] = img;
    const done = () => {
      this.ready[i] = true;
      this.listeners.forEach((fn) => fn(i));
    };
    img
      .decode()
      .then(done)
      .catch(() => img.complete && img.naturalWidth > 0 && done());
  }

  /** Keyframes first (every 8th), then fill the gaps in idle batches. */
  loadAll() {
    if (this.queued) return;
    this.queued = true;
    this.load(0);
    this.load(DOOR.count - 1);
    const order: number[] = [];
    for (let step = 8; step >= 1; step = step >> 1) {
      for (let i = 0; i < DOOR.count; i += step) if (!order.includes(i)) order.push(i);
    }
    const idle = (cb: () => void) =>
      'requestIdleCallback' in window ? window.requestIdleCallback(cb, { timeout: 400 }) : setTimeout(cb, 40);
    let k = 0;
    const batch = () => {
      for (let n = 0; n < 6 && k < order.length; n++, k++) this.load(order[k]);
      if (k < order.length) idle(batch);
    };
    idle(batch);
  }

  nearest(i: number) {
    if (this.ready[i]) return i;
    for (let d = 1; d < DOOR.count; d++) {
      if (i - d >= 0 && this.ready[i - d]) return i - d;
      if (i + d < DOOR.count && this.ready[i + d]) return i + d;
    }
    return -1;
  }
}

const loaders: Partial<Record<Orientation, FrameLoader>> = {};
export const doorFrames = (o: Orientation) => (loaders[o] ??= new FrameLoader(o));

export const currentOrientation = (): Orientation =>
  window.innerWidth / window.innerHeight < 1 ? 'p' : 'l';

export interface PaintState {
  /** Frame position, 0 … count-1, fractional values cross‑fade. */
  frame: number;
  /** 0 = fit the doorway (narrow screens letterbox), 1 = cover the viewport. */
  zoom: number;
  /** 0 = sign lit as filmed, 1 = sign switched off. */
  signOff: number;
}

/**
 * Paints the sequence into a canvas that covers its parent. Redraws only when
 * asked; call `paint()` from scroll updates.
 */
export const createDoorPainter = (canvas: HTMLCanvasElement, bg = '#0b0a09') => {
  const ctx = canvas.getContext('2d', { alpha: false })!;
  let o = currentOrientation();
  let frames = doorFrames(o);
  const state: PaintState = { frame: 0, zoom: 0, signOff: 0 };
  let last = '';

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const next = currentOrientation();
    if (next !== o) {
      o = next;
      frames = doorFrames(o);
      frames.loadAll();
      bind();
    }
    last = '';
  };

  let unbind: (() => void) | null = null;
  const bind = () => {
    unbind?.();
    unbind = frames.onLoad((i) => {
      const f = Math.floor(state.frame);
      if (Math.abs(i - f) <= 1 || frames.nearest(f) === i) {
        last = '';
        paint();
      }
    });
  };
  bind();

  const paint = (next?: Partial<PaintState>) => {
    if (next) Object.assign(state, next);
    const f = Math.max(0, Math.min(DOOR.count - 1, state.frame));
    const key = `${f.toFixed(3)}|${state.zoom.toFixed(3)}|${state.signOff.toFixed(3)}|${canvas.width}x${canvas.height}`;
    if (key === last) return;

    const base = Math.floor(f);
    const idx = frames.nearest(base);
    if (idx < 0) return;
    const img = frames.imgs[idx]!;
    last = key;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const cover = Math.max(cw / iw, ch / ih);
    const safe = DOOR.safe[o];
    const fit = Math.min(cover, cw / ((iw * safe.w) / 100));
    const s = fit + (cover - fit) * state.zoom;
    const dw = iw * s;
    const dh = ih * s;
    // Horizontally: centre the safe band. Vertically: keep the sign when cropping, centre when letterboxed.
    const safeCx = ((safe.x + safe.w / 2) / 100) * dw;
    const dx = dw >= cw ? Math.min(0, Math.max(cw - dw, cw / 2 - safeCx)) : (cw - dw) / 2;
    const dy = dh >= ch ? (ch - dh) * 0.3 : (ch - dh) * 0.42;

    ctx.globalAlpha = 1;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);

    const t = f - base;
    const nextIdx = base + 1;
    if (idx === base && t > 0.01 && nextIdx < DOOR.count && frames.ready[nextIdx]) {
      ctx.globalAlpha = t;
      ctx.drawImage(frames.imgs[nextIdx]!, dx, dy, dw, dh);
      ctx.globalAlpha = 1;
    }

    // Switched-off sign: only meaningful while the camera is on the street (first frames).
    if (state.signOff > 0 && f < 6) {
      const p = DOOR.plate;
      const px = o === 'l' ? p.x : ((p.x - DOOR.crop.x) / DOOR.crop.w) * 100;
      const pw = o === 'l' ? p.w : (p.w / DOOR.crop.w) * 100;
      ctx.globalAlpha = state.signOff * 0.9 * (1 - f / 6);
      ctx.fillStyle = '#060606';
      ctx.fillRect(dx + (dw * px) / 100, dy + (dh * p.y) / 100, (dw * pw) / 100, (dh * p.h) / 100);
      ctx.globalAlpha = 1;
    }

    // Letterbox: melt the frame edges into the night.
    const fade = (x0: number, y0: number, x1: number, y1: number) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, bg);
      g.addColorStop(1, 'rgba(11,10,9,0)');
      ctx.fillStyle = g;
    };
    const band = Math.min(dh, dw) * 0.18;
    if (dy > 0.5) {
      fade(0, dy, 0, dy + band);
      ctx.fillRect(0, dy, cw, band);
      fade(0, dy + dh, 0, dy + dh - band);
      ctx.fillRect(0, dy + dh - band, cw, band);
    }
    if (dx > 0.5) {
      fade(dx, 0, dx + band, 0);
      ctx.fillRect(dx, 0, band, ch);
      fade(dx + dw, 0, dx + dw - band, 0);
      ctx.fillRect(dx + dw - band, 0, band, ch);
    }
  };

  resize();
  return {
    state,
    paint,
    resize: () => {
      resize();
      paint();
    },
    load: () => frames.loadAll(),
    loadFirst: () => {
      frames.load(0);
    },
  };
};
