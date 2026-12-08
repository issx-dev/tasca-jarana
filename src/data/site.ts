/**
 * Single source of truth for Tasca Jarana's facts.
 * Every design reads from here so hours, phone and menu never drift apart.
 *
 * NOTE: dishes and prices are PROVISIONAL (inherited from the previous site,
 * not verified with the owners). `menuIsProvisional` drives a visible notice.
 */

export const site = {
  name: 'Tasca Jarana',
  tagline: 'Tasca & copas en el corazón de Berja',
  phone: '+34 697 494 222',
  phoneHref: 'tel:+34697494222',
  whatsappHref:
    'https://wa.me/34697494222?text=Hola%2C%20quiero%20reservar%20una%20mesa%20en%20Tasca%20Jarana',
  instagram: '@tascajarana',
  instagramHref: 'https://www.instagram.com/tascajarana/',
  street: 'Calle Faura, 16',
  postalCode: '04760',
  city: 'Berja',
  region: 'Almería',
  mapsHref:
    'https://www.google.com/maps/search/?api=1&query=Calle+Faura+16%2C+04760+Berja%2C+Almer%C3%ADa',
  geo: { lat: 36.8469, lng: -2.9496 },
  menuIsProvisional: true,
} as const;

/** 0 = Sunday … 6 = Saturday. Times in Europe/Madrid, "HH:MM", close may pass midnight. */
export type Slot = { open: string; close: string };
export const hours: Record<number, Slot[]> = {
  0: [{ open: '13:00', close: '17:30' }],
  1: [],
  2: [{ open: '13:00', close: '16:30' }, { open: '20:30', close: '00:30' }],
  3: [{ open: '13:00', close: '16:30' }, { open: '20:30', close: '00:30' }],
  4: [{ open: '13:00', close: '16:30' }, { open: '20:30', close: '00:30' }],
  5: [{ open: '13:00', close: '16:30' }, { open: '20:30', close: '00:30' }],
  6: [{ open: '13:00', close: '16:30' }, { open: '20:30', close: '00:30' }],
};

export const hoursSummary = [
  { days: 'Martes a sábado', time: '13:00–16:30 · 20:30–00:30' },
  { days: 'Domingo', time: '13:00–17:30' },
  { days: 'Lunes', time: 'Cerrado' },
];

export type Dish = {
  name: string;
  description: string;
  price: string;
  note?: string;
  image?: string;
};

export type MenuSection = { id: string; name: string; intro: string; items: Dish[] };

export const menu: MenuSection[] = [
  {
    id: 'lonja',
    name: 'De la lonja',
    intro: 'Pescado y marisco de la costa almeriense. Lo que entra por la mañana, sale por la noche.',
    items: [
      { name: 'Pescado de lonja a la espalda', description: 'Captura del día al horno, AOVE, ajo tierno y guindilla dulce.', price: 'S/M', note: 'Según mercado' },
      { name: 'Gambón de la costa a la sal', description: 'El punto justo para que el mar siga sabiendo a mar.', price: '18,50', note: 'De la casa' },
      { name: 'Chanquetes fritos con limón', description: 'Crujientes, dorados, con sal gorda y limón de la tierra.', price: '14,50', image: 'dish-chanquetes' },
      { name: 'Pulpo a la brasa', description: 'Sobre parmentier al carbón, pimentón de la Vera y escamas de sal.', price: '21,00', image: 'dish-pulpo' },
      { name: 'Calamar de potera a la andaluza', description: 'Harina de trigo duro y aceite de oliva limpio. Nada más.', price: '16,50' },
    ],
  },
  {
    id: 'barra',
    name: 'De la barra',
    intro: 'Raciones de siempre para el centro de la mesa. Se piden de dos en dos.',
    items: [
      { name: 'Tosta de lomo en manteca', description: 'Pan de pueblo al sarmiento, lomo confitado, patatas de la casa.', price: '12,00', image: 'dish-tosta' },
      { name: 'Croquetas de jamón de bellota', description: 'Bechamel de leche fresca, hechas cada mañana.', price: '11,50' },
      { name: 'Alcachofas confitadas con ibérico', description: 'Baja temperatura y crujiente de jamón.', price: '15,50' },
      { name: 'Quesos de la Alpujarra', description: 'Cabra y oveja curados, mermelada casera de higo.', price: '16,00' },
      { name: 'Solomillo de vaca madurada', description: 'Al carbón, con pimientos de Padrón y sal en escamas.', price: '24,00' },
    ],
  },
  {
    id: 'copas',
    name: 'Copas y bodega',
    intro: 'La caña bien tirada es una forma de respeto.',
    items: [
      { name: 'Caña de grifo', description: 'Copa helada, dos dedos de espuma.', price: '2,50' },
      { name: 'Vermut de barril', description: 'Hielo, piel de naranja y aceituna gordal.', price: '3,50' },
      { name: 'Vino de la Contraviesa', description: 'Tinto o blanco de pequeñas bodegas alpujarreñas.', price: '3,80 / 22,00', note: 'Copa / botella' },
      { name: 'Cerveza artesana de Almería', description: 'Rotación de microcervecerías locales.', price: '4,20' },
    ],
  },
];

/** Image manifest. `src` points at /public/img (AI‑upscaled originals). */
export const photos = {
  facade: { src: '/img/facade', w: 3344, h: 1882, alt: 'Fachada nocturna de Tasca Jarana con el rótulo encendido y las puertas abiertas' },
  interior: { src: '/img/interior', w: 1920, h: 2240, alt: 'La barra de Tasca Jarana vista desde la puerta' },
  cook: { src: '/img/cook', alt: 'Cocinero de Jarana con dos pescados recién llegados de la lonja' },
  tap: { src: '/img/tap', alt: 'Caña tirándose en el grifo de la barra' },
  feria: { src: '/img/feria', alt: 'El equipo de Jarana en la feria de Berja' },
  team: { src: '/img/team', alt: 'Parte del equipo de Jarana dentro del local' },
  door: { src: '/img/door-day', alt: 'La puerta de Jarana abierta con gente dentro' },
  chanquetes: { src: '/img/dish-chanquetes', alt: 'Chanquetes fritos con limón y una caña' },
  tosta: { src: '/img/dish-tosta', alt: 'Tostas de lomo en manteca con patatas fritas' },
  pulpo: { src: '/img/dish-pulpo', alt: 'Pulpo a la brasa con pimentón' },
  mesa: { src: '/img/mesa', alt: 'Mesa llena de cañas, vino y raciones a mitad de la noche' },
} as const;
