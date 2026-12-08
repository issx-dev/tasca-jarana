/**
 * Live "open now" for every [data-open-status] element.
 * Children: [data-open-label] and [data-open-detail]. Sets data-open="true|false"
 * on the host. Re-evaluates every minute. Hours are computed in Europe/Madrid.
 */
import { openState } from '../lib/hours';

const paint = () => {
  const state = openState();
  document.querySelectorAll<HTMLElement>('[data-open-status]').forEach((el) => {
    el.dataset.open = String(state.open);
    const label = el.querySelector<HTMLElement>('[data-open-label]');
    const detail = el.querySelector<HTMLElement>('[data-open-detail]');
    if (label) label.textContent = state.label;
    if (detail) detail.textContent = state.detail;
  });
};

paint();
setInterval(paint, 60_000);
