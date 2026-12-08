/**
 * Reservation form controller. Works today (WhatsApp hand‑off) and tomorrow
 * (POST /v1/reservations) without touching the markup.
 *
 * Markup contract — style it however you like:
 *   <form data-reserve>
 *     fields named: people, date (YYYY-MM-DD), time, name, phone, note, website (honeypot, hidden)
 *     optional data-day-label="…" on the checked date input (e.g. "este viernes")
 *     <a data-reserve-whatsapp>          live WhatsApp link (fallback / no‑JS‑ish)
 *     <output data-reserve-preview>      live message preview
 *     <p data-reserve-feedback aria-live="polite">
 *     <button type="submit">
 *   </form>
 *     <div data-reserve-days>   (optional) filled with the next opening days as radio chips
 *     <div data-reserve-times>  (optional) filled with time chips for the chosen day
 *       chips: <label class="reserve-chip"><input type="radio" …><span>…</span></label>
 * Form gets data-state = idle | sending | done | error.
 */
import { api, ApiError, composeReservationMessage, type ReservationRequest } from '../api';
import { site } from '../data/site';
import { madridNow } from '../lib/hours';

const number = site.whatsappHref.match(/wa\.me\/(\d+)/)?.[1] ?? '';

const read = (form: HTMLFormElement) => {
  const d = new FormData(form);
  const dateInput = form.querySelector<HTMLInputElement>('[name="date"]:checked') ?? form.querySelector<HTMLInputElement>('[name="date"]');
  const req: ReservationRequest & { dayLabel?: string } = {
    people: Number(d.get('people') || 2),
    date: String(d.get('date') || ''),
    time: String(d.get('time') || ''),
    name: String(d.get('name') || '').trim(),
    phone: String(d.get('phone') || '').trim(),
    note: String(d.get('note') || '').trim() || undefined,
    website: String(d.get('website') || ''),
    dayLabel: dateInput?.dataset.dayLabel,
  };
  return req;
};

const madridToday = () => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return new Date(`${p}T12:00:00`);
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const WD = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const WD_LONG = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const chip = (name: string, value: string, html: string, extra = '') =>
  `<label class="reserve-chip"><input type="radio" name="${name}" value="${value}" ${extra}><span>${html}</span></label>`;

const fillDays = async (form: HTMLFormElement) => {
  const host = form.querySelector<HTMLElement>('[data-reserve-days]');
  if (!host) return;
  const hours = await api().hours();
  const openDays = new Set(hours.map((h) => h.day));
  const start = madridToday();
  const out: string[] = [];
  for (let i = 0; out.length < 7 && i < 14; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    if (!openDays.has(d.getDay())) continue;
    const label = i === 0 ? 'hoy' : i === 1 ? 'mañana' : `el ${WD_LONG[d.getDay()]} ${d.getDate()}`;
    const top = i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : WD[d.getDay()];
    out.push(chip('date', iso(d), `<small>${top}</small><b>${d.getDate()}</b>`, `data-day-label="${label}" ${out.length === 0 ? 'checked' : ''}`));
  }
  host.innerHTML = out.join('');
};

const fillTimes = async (form: HTMLFormElement) => {
  const host = form.querySelector<HTMLElement>('[data-reserve-times]');
  if (!host) return;
  const date = (form.querySelector<HTMLInputElement>('[name="date"]:checked')?.value) ?? '';
  if (!date) return;
  const people = Number(new FormData(form).get('people') || 2);
  const previous = form.querySelector<HTMLInputElement>('[name="time"]:checked')?.value;
  const { slots } = await api().availability(date, people);
  const nowMin = date === iso(madridToday()) ? madridNow().minutes : -1;
  const usable = slots.filter((s) => {
    const [h, m] = s.time.split(':').map(Number);
    const t = (h < 6 ? h + 24 : h) * 60 + m;
    return s.available && t > nowMin + 30;
  });
  host.innerHTML = usable.length
    ? usable.map((s, i) => chip('time', s.time, s.time, (previous ? s.time === previous : i === 0) ? 'checked' : '')).join('')
    : '<p class="reserve-empty">No quedan horas ese día. Elige otro o llámanos.</p>';
};

document.querySelectorAll<HTMLFormElement>('form[data-reserve]').forEach(async (form) => {
  await fillDays(form);
  await fillTimes(form);
  form.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'date' || t.name === 'people') fillTimes(form).then(() => form.dispatchEvent(new Event('input')));
  });
  const link = form.querySelector<HTMLAnchorElement>('[data-reserve-whatsapp]');
  const preview = form.querySelector<HTMLElement>('[data-reserve-preview]');
  const feedback = form.querySelector<HTMLElement>('[data-reserve-feedback]');
  form.dataset.state = 'idle';

  const update = () => {
    const text = composeReservationMessage(read(form));
    if (link) link.href = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
    if (preview) preview.textContent = text;
  };

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (form.dataset.state === 'sending') return;
    form.dataset.state = 'sending';
    if (feedback) feedback.textContent = '';
    // Open the tab synchronously (popup blockers), fill it once we know the URL.
    const win = api().kind === 'static' ? window.open('', '_blank') : null;
    try {
      const outcome = await api().reserve(read(form));
      if (outcome.kind === 'handoff') {
        if (win) win.location.href = outcome.url;
        else window.location.href = outcome.url;
        form.dataset.state = 'idle';
        if (feedback) feedback.textContent = 'Te abrimos WhatsApp con el mensaje listo. Solo tienes que enviarlo.';
      } else {
        form.dataset.state = 'done';
        if (feedback) feedback.textContent = `Recibido, ${outcome.reservation.name}. Te confirmamos por teléfono en breve.`;
      }
    } catch (err) {
      win?.close();
      form.dataset.state = 'error';
      if (feedback) feedback.textContent = err instanceof ApiError ? err.friendly : 'Algo ha fallado. Llámanos.';
    }
  });

  update();
});
