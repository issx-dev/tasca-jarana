# Brief común de los 3 diseños

Cliente: **Tasca Jarana** — tasca & copas, Calle Faura 16, Berja (Almería). Producto de la lonja almeriense, raciones al centro, caña bien tirada, vermut, vinos de la Contraviesa, sobremesa sin prisa. Fachada negra con rótulo **Art Déco** iluminado (rombos con abanico solar), puertas dobles negras con el logo, barra negra acanalada con luz ámbar, taburetes, estantería de botellas, pizarra en la pared, pantalla con el logo.

Objetivo: una web que se pueda **vender** — que no se replique en una tarde. La firma es la **cámara que entra por la puerta del local** y sigue dentro.

## Motor compartido (NO editar; si necesitas un cambio, descríbelo en tu informe)
- `src/components/shared/DoorPortal.astro` — escena de entrada. Slots: `arrival` (contenido que aparece ya dentro; marca los hijos con `data-arrive` para que entren escalonados) y `hud` (esquina inferior durante la escena). Props: `length` (vh de scroll, por defecto 3.2), `cue`. Personaliza con variables CSS en `.portal`: `--portal-bloom` (color del deslumbramiento al cruzar el umbral), `--portal-veil` (velo sobre el interior al llegar), `--portal-neon`, `--portal-neon-glow`, `--portal-bg`.
- `src/components/shared/InteriorShot.astro` — desde dentro del bar, la cámara empuja hacia un detalle real (`target`: `pizarra` | `tv` | `shelf` | `bar` | `taps`) y el detalle se abre en un panel (slot `panel`, a pantalla completa). Props `label`, `length`. Tras el plano pon una sección normal con el mismo fondo que el panel para que continúe sin corte.
- `src/components/shared/DoorExit.astro` — escena final: sales a la calle, las puertas se cierran y el rótulo se apaga letra a letra si el local está cerrado según el horario real. Slot por defecto: mensaje (hijos con `data-exit-message`). Elementos con `data-exit-status` reciben el texto de estado.
- `src/components/shared/JaranaSign.astro` — el rótulo vectorizado (cada letra `[data-part]`). Úsalo como logotipo (`<JaranaSign class="…" />`), color por `currentColor`.
- `src/components/shared/DesignSwitcher.astro` — pastilla flotante para cambiar de propuesta. Inclúyela con `current`.
- `src/layouts/BaseLayout.astro` — props `title`, `description`, `design` ('a'|'b'|'c'), `themeColor`. Ya incluye JSON‑LD, OG, reset (`src/styles/base.css`).

## Datos: SIEMPRE por la capa API (asíncrona, lista para REST)
```astro
---
import { api } from '../api';
const [menu, venue, hours] = await Promise.all([api().menu(), api().venue(), api().hours()]);
---
```
- Tipos en `src/api/contracts.ts`. `menu.provisional === true` → muestra un aviso discreto "Carta orientativa, pregunta en barra por el día".
- Textos de horario legibles: `hoursSummary` de `src/data/site.ts`.
- **Estado abierto/cerrado en vivo**: cualquier elemento `[data-open-status]` con hijos `[data-open-label]` y `[data-open-detail]`; recibe `data-open="true|false"`. Carga `<script>import '../scripts/status';</script>`.
- **Reservas**: formulario con el contrato documentado en `src/scripts/reserve.ts` (`form[data-reserve]`, `[data-reserve-days]`, `[data-reserve-times]`, chips `.reserve-chip`, campo `people`, `name`, `note`, honeypot `website` oculto, `[data-reserve-whatsapp]`, `[data-reserve-preview]`, `[data-reserve-feedback]`). Carga `<script>import '../scripts/reserve';</script>`. Estiliza `.reserve-chip input:checked + span` etc. con `:global()`. Hoy abre WhatsApp con el mensaje compuesto; mañana hará POST a la API sin cambiar el markup.
- Llamar / WhatsApp / Maps / Instagram: `venue.phone`, `site.phoneHref`, `venue.whatsapp`, `venue.mapsUrl`, `venue.instagram`.

## Fotos disponibles (`/public/img`, reescaladas con IA)
`cook` (cocinero con pescados, B/N), `tap` (tirando caña, B/N), `feria` (equipo en la feria), `team` (equipo dentro), `door-day` (puerta abierta con gente), `dish-chanquetes`, `dish-tosta`, `dish-pulpo`, `mesa` (mesa con cañas, cenital) — cada una en `.webp` (≈ 640–1400 px) y `-sm.webp` (480 px). Son fotos de móvil de calidad media: trátalas con criterio (tamaños contenidos, recortes, duotono, grano, marcos tipo copia fotográfica) — **nunca** a pantalla completa. Interior HD: `/img/interior-1920.webp`. Fachada: `/img/facade-1600.webp`.

## Reglas de oficio (impeccable + Emil Kowalski) — obligatorias
- Lee `.claude/skills/impeccable/reference/craft-floor.md` y `.claude/skills/emil-design-eng/SKILL.md` antes de escribir CSS.
- Prohibido: kicker/eyebrow encima de cada título, numeración de secciones 01/02, grids de tarjetas idénticas, texto con degradado, glassmorphism decorativo, emoji como iconos, bordes laterales de color, sombras duras.
- Un único momento de motion autoral (la cámara). Nada de fade‑up idéntico en cada sección. Microinteracciones: `transform`/`opacity`, 150–250 ms, `cubic-bezier(0.23, 1, 0.32, 1)`, `:active { scale: .97 }` en botones, hover solo con `@media (hover: hover)`.
- Tipografía autoalojada con Fontsource (`import '@fontsource-variable/…';` en el frontmatter). Medida 60–72ch, display ≤ 6rem salvo un momento hero justificado, tracking ≥ −0.04em, `font-variant-numeric: tabular-nums` en precios y horas.
- Contraste AA, foco visible con color de la paleta, `::selection` tematizada, objetivos táctiles ≥ 44 px, `prefers-reduced-motion` respetado (el motor ya lo hace), sin scroll horizontal a 360 px.
- Móvil primero: CTA de reserva persistente en móvil (barra inferior) que no tape la pastilla del switcher (el switcher sube 64 px en móvil).
- Copy en español de España, voz de la casa: cercana, de barra, con gracia, sin clichés de agencia ("experiencia gastronómica única"). No inventes datos (premios, años, reseñas, nombres).
- Rendimiento: imágenes con `width/height`, `loading="lazy"` fuera del primer pantallazo, sin librerías nuevas.

## Verificación
`npx astro dev --port <tu puerto>` y capturas con Playwright (Chromium preinstalado: `require('playwright')`). Helper de capturas en `/tmp/claude-0/s/249525544744/scratchpad/scrub.cjs` (`node scrub.cjs URL prefijo ancho alto y1,y2,…` con y en alturas de viewport) y `grid.py` para hacer mosaicos. Revisa a 1440×900 y 390×844. Itera hasta que esté a nivel Awwwards. `npx astro check` sin errores.
