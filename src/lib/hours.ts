import { hours, type Slot } from '../data/site';

const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Wall-clock time in Madrid regardless of the visitor's timezone. */
export const madridNow = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')) };
};

export type OpenState =
  | { open: true; label: string; detail: string; closesAt: string }
  | { open: false; label: string; detail: string; opensAt?: string };

/** Expand slots so ones crossing midnight also count on the following day. */
const intervalsFor = (day: number) => {
  const out: Array<{ start: number; end: number; slot: Slot }> = [];
  for (const slot of hours[day] ?? []) {
    const start = toMin(slot.open);
    let end = toMin(slot.close);
    if (end <= start) end += 24 * 60;
    out.push({ start, end, slot });
  }
  const prev = (day + 6) % 7;
  for (const slot of hours[prev] ?? []) {
    const start = toMin(slot.open);
    const end = toMin(slot.close);
    if (end <= start) out.push({ start: -1, end, slot });
  }
  return out;
};

export const openState = (date = new Date()): OpenState => {
  const { day, minutes } = madridNow(date);
  for (const it of intervalsFor(day)) {
    const start = it.start < 0 ? 0 : it.start;
    if (minutes >= start && minutes < it.end) {
      return { open: true, label: 'Abierto ahora', detail: `hasta las ${it.slot.close}`, closesAt: it.slot.close };
    }
  }
  // next opening
  for (let offset = 0; offset < 7; offset++) {
    const d = (day + offset) % 7;
    const slots = (hours[d] ?? []).filter((s) => offset > 0 || toMin(s.open) > minutes);
    if (slots.length) {
      const when = offset === 0 ? 'hoy' : offset === 1 ? 'mañana' : `el ${DAY_NAMES[d]}`;
      return { open: false, label: 'Ahora cerrado', detail: `abrimos ${when} a las ${slots[0].open}`, opensAt: slots[0].open };
    }
  }
  return { open: false, label: 'Ahora cerrado', detail: '' };
};
