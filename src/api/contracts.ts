/**
 * REST contracts shared by the website, the future API (`jarana-api`) and the
 * staff panel (`jarana-panel`). Keep in sync with docs/api/openapi.yaml.
 *
 * Conventions
 *  - Money in integer cents (EUR). `null` = "según mercado".
 *  - Times "HH:MM" Europe/Madrid; dates "YYYY-MM-DD".
 *  - Every list response is `{ data: T[] }`, every item `{ data: T }`.
 *  - Errors: `{ error: { code, message, field? } }` with a proper HTTP status.
 */

export type Id = string;

export interface Venue {
  id: Id;
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  address: { street: string; postalCode: string; city: string; region: string; country: 'ES' };
  geo: { lat: number; lng: number };
  mapsUrl: string;
}

export interface OpeningSlot {
  /** 0 = Sunday … 6 = Saturday */
  day: number;
  open: string;
  /** May be earlier than `open` when the slot crosses midnight. */
  close: string;
}

export type Allergen =
  | 'gluten' | 'crustaceos' | 'huevo' | 'pescado' | 'cacahuete' | 'soja' | 'lacteos'
  | 'frutos-cascara' | 'apio' | 'mostaza' | 'sesamo' | 'sulfitos' | 'altramuces' | 'moluscos';

export interface MenuItem {
  id: Id;
  name: string;
  description: string;
  /** cents, or null when priced by market */
  price: number | null;
  /** Human label as printed ("18,50", "S/M", "3,80 / 22,00"). */
  priceLabel: string;
  note?: string;
  image?: string;
  allergens: Allergen[];
  available: boolean;
  /** Can be ordered from the table (QR) once ordering is enabled. */
  orderable: boolean;
}

export interface MenuSection {
  id: Id;
  name: string;
  intro: string;
  items: MenuItem[];
}

export interface Menu {
  updatedAt: string;
  provisional: boolean;
  sections: MenuSection[];
}

export type ReservationStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'seated' | 'no_show';

export interface ReservationRequest {
  people: number;
  date: string;
  time: string;
  name: string;
  phone: string;
  note?: string;
  /** Spam honeypot; must be empty. */
  website?: string;
}

export interface Reservation extends ReservationRequest {
  id: Id;
  status: ReservationStatus;
  createdAt: string;
}

/** What the site gets back when asking for a reservation. */
export type ReservationOutcome =
  | { kind: 'created'; reservation: Reservation }
  /** No API yet: hand the guest over to WhatsApp with a composed message. */
  | { kind: 'handoff'; channel: 'whatsapp' | 'phone'; url: string };

export interface Availability {
  date: string;
  slots: Array<{ time: string; available: boolean }>;
}

/** A physical table, reached by scanning its QR (`/carta?mesa={token}`). */
export interface Table {
  id: Id;
  label: string;
  token: string;
  zone: 'barra' | 'sala' | 'terraza';
}

export interface OrderLine {
  itemId: Id;
  quantity: number;
  note?: string;
}

export interface OrderRequest {
  tableToken: string;
  lines: OrderLine[];
  note?: string;
}

export type OrderStatus = 'received' | 'preparing' | 'served' | 'cancelled';

export interface Order {
  id: Id;
  tableId: Id;
  lines: Array<OrderLine & { name: string; price: number | null }>;
  status: OrderStatus;
  total: number;
  createdAt: string;
}

export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string; field?: string };
}

export type ApiErrorCode =
  | 'network'
  | 'timeout'
  | 'not_found'
  | 'validation'
  | 'conflict'
  | 'rate_limited'
  | 'unavailable'
  | 'not_enabled'
  | 'unauthorized'
  | 'forbidden'
  | 'server';

export interface Features {
  reservations: boolean;
  qrMenu: boolean;
  ordering: boolean;
}
