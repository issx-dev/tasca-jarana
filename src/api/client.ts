import type {
  Availability, Features, Menu, OpeningSlot, Order, OrderRequest,
  ReservationOutcome, ReservationRequest, Table, Venue,
} from './contracts';

/**
 * Everything the website needs from the outside world.
 * Two implementations: `staticApi` (today, data in the repo) and `httpApi`
 * (tomorrow, `jarana-api`). Pages never know which one they are talking to.
 */
export interface JaranaApi {
  readonly kind: 'static' | 'http';
  features(): Promise<Features>;
  venue(): Promise<Venue>;
  hours(): Promise<OpeningSlot[]>;
  menu(): Promise<Menu>;
  availability(date: string, people: number): Promise<Availability>;
  reserve(request: ReservationRequest): Promise<ReservationOutcome>;
  table(token: string): Promise<Table>;
  order(request: OrderRequest): Promise<Order>;
}
