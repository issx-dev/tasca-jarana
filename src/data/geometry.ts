/**
 * Measured geometry of the real photographs, in percentages of each image.
 * Everything in the camera engine is expressed in these units, so swapping
 * in a higher‑resolution photo with the same framing needs no code change.
 */

/** real-opened-door photo, 1672 × 941 (served upscaled ×2). */
export const FACADE = {
  ratio: 1672 / 941,
  /** Doorway opening the camera travels through (between the painted open leaves). */
  hole: { x: 37.8, y: 36.1, w: 24.5, h: 54.3 },
  /** Where the closed 3D leaves sit. */
  leafLeft: { x: 31.82, y: 36.13, w: 19.62, h: 55.79 },
  leafRight: { x: 51.44, y: 36.13, w: 19.62, h: 55.79 },
  /** Interior crop that is served as its own ×4 upscaled plate. */
  interiorRect: { x: 35.885, y: 34.007, w: 28.708, h: 59.511 },
  /** Black sign plate and the lit lettering inside it. */
  plate: { x: 31.8, y: 2.6, w: 36.5, h: 18.1 },
  letters: { x: 33.43, y: 4.25, w: 33.5, h: 12.96 },
  lampLeft: { x: 27.7, y: 35.2 },
  lampRight: { x: 72.25, y: 35.2 },
} as const;

/** Interior plate (crop of the facade), percentages of the plate. */
export const INTERIOR = {
  ratio: 1920 / 2240,
  tv: { x: 27.3, y: 22.0, w: 16.5, h: 8.2 },
  pizarra: { x: 68.2, y: 26.0, w: 9.1, h: 13.0 },
  shelf: { x: 50.0, y: 20.5, w: 12.5, h: 20.5 },
  bar: { x: 17.5, y: 44.0, w: 52.5, h: 21.0 },
  taps: { x: 33.0, y: 34.5, w: 11.0, h: 9.5 },
  /** Region worth framing when "standing inside" (no door leaves). */
  room: { x: 8.0, y: 4.0, w: 83.0, h: 74.0 },
} as const;

export type Rect = { x: number; y: number; w: number; h: number };
