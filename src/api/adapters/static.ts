/**
 * Static adapter: serves the facts committed in src/data. Used for the beta
 * (no backend) and as the offline fallback of the HTTP adapter.
 */
import { site, hours as hoursData, menu as menuData } from '../../data/site';
import type { JaranaApi } from '../client';
import type { Menu, OpeningSlot, Venue, ReservationRequest } from '../contracts';
import { ApiError } from '../errors';

export const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const toCents = (label: string): number | null => {
  const m = label.match(/(\d+)(?:,(\d{1,2}))?/);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '0').padEnd(2, '0'));
};

const venue: Venue = {
  id: 'jarana-berja',
  name: site.name,
  tagline: site.tagline,
  phone: site.phone,
  whatsapp: site.whatsappHref,
  instagram: site.instagramHref,
  address: { street: site.street, postalCode: site.postalCode, city: site.city, region: site.region, country: 'ES' },
  geo: site.geo,
  mapsUrl: site.mapsHref,
};

const menu: Menu = {
  updatedAt: '2026-12-08',
  provisional: site.menuIsProvisional,
  sections: menuData.map((section) => ({
    id: section.id,
    name: section.name,
    intro: section.intro,
    items: section.items.map((item) => ({
      id: `${section.id}-${slug(item.name)}`,
      name: item.name,
      description: item.description,
      price: toCents(item.price),
      priceLabel: item.price,
      note: item.note,
      image: item.image ? `/img/${item.image}.webp` : undefined,
      allergens: [],
      available: true,
      orderable: false,
    })),
  })),
};

const slots: OpeningSlot[] = Object.entries(hoursData).flatMap(([day, list]) =>
  list.map((s) => ({ day: Number(day), open: s.open, close: s.close })),
);

/** Message the bar receives on WhatsApp when there is no API yet. */
export const composeReservationMessage = (r: Partial<ReservationRequest> & { dayLabel?: string }) => {
  const want = ['Quería reservar mesa'];
  if (r.people) want.push(`para ${r.people} ${r.people === 1 ? 'persona' : 'personas'}`);
  if (r.dayLabel || r.date) want.push(r.dayLabel ?? `el ${r.date}`);
  if (r.time) want.push(`a las ${r.time}`);
  const parts = ['¡Hola, Jarana!', want.join(' ') + '.'];
  if (r.note) parts.push(r.note);
  if (r.name) parts.push(`Soy ${r.name}.`);
  parts.push('¡Gracias!');
  return parts.join(' ');
};

const whatsappNumber = site.whatsappHref.match(/wa\.me\/(\d+)/)?.[1] ?? '';

export const staticApi: JaranaApi = {
  kind: 'static',
  async features() {
    return { reservations: false, qrMenu: true, ordering: false };
  },
  async venue() {
    return venue;
  },
  async hours() {
    return slots;
  },
  async menu() {
    return menu;
  },
  async availability(date) {
    const day = new Date(`${date}T12:00:00`).getDay();
    const times: string[] = [];
    for (const s of slots.filter((x) => x.day === day)) {
      const [oh, om] = s.open.split(':').map(Number);
      let [ch, cm] = s.close.split(':').map(Number);
      if (ch < oh) ch += 24;
      // last seating 90 minutes before closing, every 30 minutes
      for (let t = oh * 60 + om; t <= ch * 60 + cm - 90; t += 30) {
        times.push(`${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
      }
    }
    return { date, slots: times.map((time) => ({ time, available: true })) };
  },
  async reserve(request) {
    if (request.website) throw new ApiError('validation', 'Solicitud no válida');
    const text = composeReservationMessage(request);
    return { kind: 'handoff', channel: 'whatsapp', url: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}` };
  },
  async table(token) {
    // Beta: any printed QR resolves to a table label so the menu can greet it.
    if (!/^[a-z0-9-]{1,24}$/i.test(token)) throw new ApiError('not_found', 'Mesa no encontrada', 404);
    return { id: token, token, label: `Mesa ${token.replace(/^mesa-/i, '')}`, zone: 'sala' };
  },
  async order() {
    throw new ApiError('not_enabled', 'Los pedidos desde la mesa todavía no están activos');
  },
};
