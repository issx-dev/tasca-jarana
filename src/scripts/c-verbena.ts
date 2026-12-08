/**
 * Verbena — client behaviour: hero type fitting, nav reveal, scroll-velocity marquee,
 * rotating sunbursts, the round builder, pointer-springy collage, people stepper.
 */
import { motion, gsap, ScrollTrigger } from './motion';

const { reduced } = motion();
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

/* ---------------- Hero: set the type to the full width ---------------- */
const fitHero = () => {
  const h1 = $<HTMLElement>('[data-fit]');
  const box = h1?.parentElement;
  if (!h1 || !box) return;
  const avail = box.clientWidth;
  const mobile = window.matchMedia('(max-width: 719px)').matches;
  const measure = (el: HTMLElement, fontTarget: HTMLElement) => {
    const prev = el.style.width;
    el.style.width = 'max-content';
    fontTarget.style.fontSize = '100px';
    const w = el.getBoundingClientRect().width;
    el.style.width = prev;
    return (100 * avail) / w;
  };
  if (mobile) {
    h1.style.fontSize = '';
    $$('.hline', h1).forEach((l) => (l.style.fontSize = `${Math.floor(measure(l, l) * 100) / 100}px`));
  } else {
    $$('.hline', h1).forEach((l) => (l.style.fontSize = ''));
    h1.style.fontSize = `${Math.floor(measure(h1, h1) * 100) / 100}px`;
  }
};
fitHero();
document.fonts?.ready.then(fitHero);
let rz = 0;
window.addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(fitHero); });

/* ---------------- Nav / bottom bar: appear after the portal, hide during camera scenes ---------------- */
const chrome = $$('[data-cnav], [data-cbar]');
const hide = new Set<string>();
const sync = (inPortal: boolean) => chrome.forEach((c) => c.classList.toggle('is-on', !inPortal && hide.size === 0));
let afterPortal = window.scrollY > window.innerHeight * 3;
sync(!afterPortal);
const setHide = (key: string, on: boolean) => { on ? hide.add(key) : hide.delete(key); sync(!afterPortal); };

if (reduced) {
  afterPortal = true; sync(false);
} else {
  ScrollTrigger.create({
    trigger: '#portal-after',
    start: 'top 90%',
    onToggle: (self) => { afterPortal = self.isActive || self.progress > 0; sync(!afterPortal); },
  });
  $$('[data-shot]').forEach((el, i) =>
    ScrollTrigger.create({
      trigger: el, start: 'top 70%',
      end: () => `+=${Math.round(window.innerHeight * (Number(el.dataset.length || 1.6) + 0.35))}`,
      onToggle: (self) => setHide(`shot${i}`, self.isActive),
    }),
  );
  $$('[data-exit]').forEach((el, i) =>
    ScrollTrigger.create({ trigger: el, start: 'top 85%', end: 'max', onToggle: (self) => setHide(`exit${i}`, self.isActive) }),
  );
}

/* ---------------- Marquee reacting to scroll velocity ---------------- */
const marquee = $<HTMLElement>('[data-marquee]');
if (marquee && !reduced) {
  const track = $<HTMLElement>('[data-marquee-track]', marquee)!;
  const set = $<HTMLElement>('.marquee-set', track)!;
  const vel = ScrollTrigger.create({ start: 0, end: 'max' });
  let x = 0;
  let dir = -1;
  let boost = 0;
  let visible = true;
  new IntersectionObserver((e) => (visible = e[0].isIntersecting), { rootMargin: '200px' }).observe(marquee);
  gsap.ticker.add(() => {
    if (!visible) return;
    const dt = Math.min(gsap.ticker.deltaRatio(60) / 60, 0.05);
    const v = vel.getVelocity();
    const want = Math.abs(v) > 30 ? -Math.sign(v) : dir; // scroll down: leftwards; up: rightwards
    dir += (want - dir) * 0.07;
    boost += (Math.min(Math.abs(v), 3500) * 0.55 - boost) * 0.1;
    const w = set.offsetWidth;
    x += dir * (70 + boost) * dt;
    x = ((x % w) - w) % w; // keep in [-w, 0)
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
  });
}

/* ---------------- Sunbursts turn slowly with the scroll ---------------- */
if (!reduced) {
  $$('.ronda-sun').forEach((el) =>
    gsap.fromTo(el, { rotation: -20 }, { rotation: 110, ease: 'none', scrollTrigger: { trigger: el.closest('section')!, start: 'top bottom', end: 'bottom top', scrub: 0.6 } }),
  );
  $$('.reservar-sun').forEach((el) =>
    gsap.fromTo(el, { rotation: 40 }, { rotation: -80, ease: 'none', scrollTrigger: { trigger: el.closest('section')!, start: 'top bottom', end: 'bottom top', scrub: 0.6 } }),
  );
}

/* ---------------- La ronda ---------------- */
type Line = { name: string; price: number | null; qty: number };
const round = new Map<string, Line>();
const rows = $$('[data-dish]');
const tray = $<HTMLElement>('[data-tray]');
const form = $<HTMLFormElement>('form[data-round-form]');
const eur = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;

const summary = () => {
  let count = 0, total = 0, sm = false;
  const parts: string[] = [];
  round.forEach((l) => {
    count += l.qty;
    if (l.price == null) sm = true; else total += l.price * l.qty;
    parts.push(l.qty > 1 ? `${l.qty} × ${l.name}` : l.name);
  });
  return { count, total, sm, parts };
};

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const writeNote = () => {
  if (!form) return;
  const hidden = $<HTMLInputElement>('[data-round-note]', form)!;
  const extra = ($<HTMLTextAreaElement>('[name="extra"]', form)?.value ?? '').trim();
  const people = Number(($<HTMLInputElement>('[name="people"]', form)?.value) || 2);
  const { count, total, sm, parts } = summary();
  let note = '';
  if (count) {
    note = `Seremos ${people}, nos apetece: ${parts.map(lower).join(', ')}. Unos ${eur(total)} sin contar lo que va a S/M.`;
    if (!sm) note = note.replace(' sin contar lo que va a S/M', '');
  }
  if (extra) note = note ? `${note} ${extra}` : extra;
  if (hidden.value !== note) {
    hidden.value = note;
    form.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const line = $<HTMLElement>('[data-round-line]', form);
  if (line) {
    line.hidden = !count;
    line.innerHTML = count ? `Tu ronda va en la reserva: <b>${count} ${count === 1 ? 'cosa' : 'cosas'}</b> · unos ${eur(total)}.` : '';
  }
};

const render = (announce?: string) => {
  const { count, total, sm, parts } = summary();
  rows.forEach((row) => {
    const l = round.get(row.dataset.id!);
    const qty = l?.qty ?? 0;
    row.dataset.in = String(qty > 0);
    const add = $<HTMLButtonElement>('[data-add]', row)!;
    add.setAttribute('aria-pressed', String(qty > 0));
    const minus = $<HTMLElement>('[data-minus]', row)!;
    const out = $<HTMLElement>('[data-qty]', row)!;
    minus.hidden = qty === 0;
    out.hidden = qty === 0;
    out.textContent = String(qty);
    add.setAttribute('aria-label', qty ? `Una más de ${row.dataset.name}, llevas ${qty}` : `Añadir ${row.dataset.name} a tu ronda`);
  });
  if (tray) {
    tray.dataset.empty = String(count === 0);
    $('[data-tray-count]', tray)!.textContent = String(count);
    $('[data-tray-unit]', tray)!.textContent = count === 1 ? 'cosa' : 'cosas';
    $('[data-tray-total]', tray)!.textContent = eur(total);
    $('[data-tray-list]', tray)!.textContent = count ? parts.join(', ') : 'Vacía. Toca un + y la armamos.';
    ($('[data-tray-sm]', tray) as HTMLElement).hidden = !sm;
    ($('[data-tray-clear]', tray) as HTMLElement).hidden = count === 0;
    $('[data-tray-cta]', tray)!.textContent = count ? 'Reservar con esta ronda' : 'Reservar mesa';
  }
  const live = $('[data-tray-live]');
  if (live && announce) live.textContent = `${announce}. Tu ronda: ${count} ${count === 1 ? 'cosa' : 'cosas'}, unos ${eur(total)}${sm ? ' más lo que va a S/M' : ''}.`;
  writeNote();
};

rows.forEach((row) => {
  const id = row.dataset.id!;
  const price = row.dataset.price === '' ? null : Number(row.dataset.price);
  const name = row.dataset.name!;
  const change = (d: number) => {
    const cur = round.get(id) ?? { name, price, qty: 0 };
    cur.qty = Math.max(0, Math.min(20, cur.qty + d));
    if (cur.qty === 0) round.delete(id); else round.set(id, cur);
    render(d > 0 ? `${name} añadido` : `${name} quitado`);
  };
  const add = $<HTMLButtonElement>('[data-add]', row)!;
  add.addEventListener('click', () => {
    change(1);
    if (!reduced) { add.classList.remove('pop'); void add.offsetWidth; add.classList.add('pop'); }
  });
  $('[data-minus]', row)!.addEventListener('click', () => {
    change(-1);
    // keep keyboard focus useful when the minus button disappears
    if (!round.has(id)) add.focus({ preventScroll: true });
  });
});
$('[data-tray-clear]')?.addEventListener('click', () => { round.clear(); render('Ronda vaciada'); });
$('[data-tray-clear]')?.addEventListener('click', () => $<HTMLElement>('[data-add]', rows[0])?.focus({ preventScroll: true }));

/* ---------------- Form: people stepper keeps the note in step ---------------- */
if (form) {
  const people = $<HTMLInputElement>('[name="people"]', form)!;
  $$('[data-step]', form).forEach((b) =>
    b.addEventListener('click', () => {
      const v = Math.max(1, Math.min(12, (Number(people.value) || 2) + Number(b.dataset.step)));
      people.value = String(v);
      people.dispatchEvent(new Event('change', { bubbles: true }));
      people.dispatchEvent(new Event('input', { bubbles: true }));
    }),
  );
  people.addEventListener('change', () => { people.value = String(Math.max(1, Math.min(12, Number(people.value) || 2))); });
  form.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'people' || t.name === 'extra') writeNote();
  });
  writeNote();
}

/* ---------------- Collage: springy pointer parallax ---------------- */
const collage = $<HTMLElement>('[data-collage]');
if (collage && !reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const items = $$('.print', collage).map((p) => ({ in: $<HTMLElement>('[data-print-in]', p)!, d: Number(p.dataset.depth || 1), x: 0, y: 0 }));
  const target = { x: 0, y: 0 };
  const stage = collage.closest<HTMLElement>('.shot-panel') ?? collage;
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  stage.addEventListener('pointerleave', () => { target.x = 0; target.y = 0; });
  let vx = 0, vy = 0, cx = 0, cy = 0;
  gsap.ticker.add(() => {
    // critically-underdamped spring toward the pointer
    vx += (target.x - cx) * 0.035; vy += (target.y - cy) * 0.035;
    vx *= 0.82; vy *= 0.82;
    cx += vx; cy += vy;
    if (Math.abs(vx) + Math.abs(vy) + Math.abs(target.x - cx) + Math.abs(target.y - cy) < 0.0005) return;
    items.forEach((it) => { it.in.style.translate = `${(cx * it.d * -22).toFixed(2)}px ${(cy * it.d * -16).toFixed(2)}px`; });
  });
}
