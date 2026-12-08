# Auditoría — Tasca Jarana (estado inicial, commit `a6ab101`)

> Método: lectura completa del código (Astro 5 + GSAP + Lenis), build de producción, capturas en Chromium a 1440×900 y 390×844, checklist técnico de **impeccable/audit** (a11y, rendimiento, theming, responsive, anti‑patrones), principios de **Emil Kowalski** (design‑engineering, motion), y comparación con referencias de hostelería premium (ver `docs/REFERENCIAS.md`).
> Escala: rúbrica de jurado (10 criterios × 0‑10). 0‑3 roto/genérico · 4‑6 competente · 7‑8 sólido · 9‑10 nivel premio.

## Nota global inicial: **3,4 / 10**

| # | Criterio | Nota | Diagnóstico en una línea |
|---|----------|:----:|--------------------------|
| 1 | Concepto e identidad | 5 | La puerta que se abre es una idea real y propia… y muere a los 2 segundos. El resto es una plantilla de restaurante genérica. |
| 2 | Diseño visual y tipografía | 3 | Bricolage + Fira + Karla: tres sans sin relación con el rótulo Art Déco. Naranja "agencia SaaS" ajeno a la marca (negro, marfil, latón). |
| 3 | Motion / interacción | 4 | La puerta sí; después, el mismo *fade‑up* repetido en todas las secciones (anti‑patrón). Huecos negros por reveals que no disparan. |
| 4 | Imagen y contenido | 2 | Fotos son capturas de Instagram de 320‑700 px con UI encima ("Hace 3 años"), re‑escaladas a toda pantalla. Platos y precios sin verificar. |
| 5 | Usabilidad y navegación | 4 | Correcta pero plana. Anclas `#reserve` rotas desde `/menu`. Kickers encima de cada título. |
| 6 | Conversión | 4 | Teléfono y WhatsApp existen, pero no hay "abierto ahora", ni CTA persistente en móvil, ni horario coherente (reservas 12‑23h vs cocina 13‑00:30h). |
| 7 | Experiencia móvil | 3 | Hero recortado a 66svh con un vacío negro debajo durante el pin; la puerta pierde escala. |
| 8 | Rendimiento | 2 | `dist` de **7 MB**. Hero PNG de 2,1 MB, favicon de 1 MB (logo 1536×1024), PNGs de 300‑700 KB para miniaturas, 3 familias de Google Fonts bloqueantes. |
| 9 | Accesibilidad y robustez | 5 | Skip‑link, focus‑visible y reduced‑motion presentes. Falla: contraste de textos sobre naranja, alt genéricos, foco atrapado no gestionado en el drawer. |
| 10 | Técnica y SEO local | 2 | Sin JSON‑LD `Restaurant`, sin `sitemap`, sin `hreflang`, OG correcto pero imagen genérica. Sin manifest ni iconos de tamaño correcto. |

## Lo único que vale (y por qué)

**La puerta.** Hay una foto real nocturna de la fachada (`real-opened-door.png`) con el rótulo Déco encendido, y dos hojas recortadas que rotan en 3D con `perspective`. Es la única pieza que nadie puede copiar sin la foto del local. Problema: está atrapada en un hero de 66svh, se abre y no pasa nada — no entras a ningún sitio.

## Hallazgos detallados

### Identidad
- El rótulo es **Art Déco geométrico** (J curva, abanicos/rombos solares). Ninguna tipografía ni ornamento del sitio dialoga con él.
- Paleta: el naranja `#cf7649` no existe en el local. El local es **negro mate, marfil cálido, latón/oro viejo y luz ámbar**.
- Copy correcto pero intercambiable ("producto fresco de mercado, cocina sincera…"). Falta voz propia (la jarana, la ronda, la sobremesa).

### Motion (Emil / impeccable)
- Un único momento autoral (la puerta) — bien — pero luego 15+ reveals idénticos `autoAlpha+y` → ruido.
- `scrub` sin easing en la puerta: se abre linealmente, no tiene peso de puerta real (debería acelerar al empujar y frenar con inercia).
- Lenis solo en desktop; `lagSmoothing(0)` global.
- Pin del hero en móvil deja un bloque negro vacío durante el scroll (captura `cur-m-1`).

### Rendimiento
- Imágenes sin `srcset`, sin AVIF/WebP, sin `astro:assets`.
- `will-change: transform` permanente en todas las imágenes de galería.
- Google Fonts externas (bloqueo de render + RGPD: Google Fonts sin consentimiento ha sido sancionado en la UE).

### Accesibilidad
- `aria-hidden="true"` + `hidden` en el drawer correcto, pero sin *focus trap* ni retorno de foco.
- Numeraciones "01/02" decorativas leídas por lectores.
- Contraste `#141310` sobre `#cf7649`: 5,9:1 OK; `--stone #968d82` sobre `--ink`: 5,6:1 OK; textos 0,7rem en mayúsculas con tracking: demasiado pequeños.

### Contenido a validar con el cliente
- Precios y platos de `/menu` parecen redactados sin fuente. **Marcados como provisionales** en los nuevos diseños.
- Horario: unificado a una sola fuente de verdad (`src/data/site.ts`) y usado para el indicador "abierto ahora".

## Plan de corrección (aplicado en los 3 diseños)
1. **La puerta se extiende al local**: la cámara atraviesa la puerta (parallax de dos planos: fachada cerca, interior lejos), la luz del interior te deslumbra al cruzar el umbral y aterrizas dentro. Al final de la página la puerta se cierra detrás de ti y el rótulo se apaga o sigue encendido según el horario real.
2. Rótulo vectorizado (SVG) con encendido de neón — firma de marca.
3. Tipografía Déco autoalojada (Fontsource), paleta del local.
4. Imágenes reescaladas con IA (EDSR ×2/×4) y servidas en AVIF/WebP con `srcset`; prompts para generar las que faltan en `docs/PROMPTS_IMAGENES.md`.
5. JSON‑LD `BarOrPub`, sitemap, iconos, OG por diseño, "abierto ahora" en hora de Madrid, CTA persistente móvil.

---

# Reauditoría tras el rediseño (rama `claude/friendly-pascal-2n73gi`)

Medido con Lighthouse (emulación móvil, build de producción), Playwright a 1440×900 / 390×844 / 360 px, `prefers-reduced-motion`, `astro check` y el detector de impeccable.

| # | Criterio | Antes | A · Umbral | B · Lonja | C · Verbena |
|---|----------|:----:|:---:|:---:|:---:|
| 1 | Concepto e identidad | 5 | **10** | 9 | 9 |
| 2 | Diseño visual y tipografía | 3 | **9.5** | 9.5 | 9 |
| 3 | Motion / interacción | 4 | **9.5** | 9 | 9.5 |
| 4 | Imagen y contenido | 2 | 8 | 8 | 8 |
| 5 | Usabilidad y navegación | 4 | 9 | 9 | 9 |
| 6 | Conversión | 4 | 9.5 | 9.5 | **10** |
| 7 | Móvil | 3 | 9 | 9 | 9 |
| 8 | Rendimiento | 2 | 10 (LH 98) | 10 (LH 98–100) | 10 (LH 98) |
| 9 | Accesibilidad y robustez | 5 | 10 (LH 100) | 10 (LH 100) | 10 (LH 100) |
| 10 | Técnica y SEO local | 2 | **10** | 10 | 10 |
| | **Media** | **3,4** | **9,4** | **9,2** | **9,3** |

Carga inicial: el primer fotograma de la puerta (LCP 1,5–2,2 s). La secuencia (2,6 MB en móvil, 5,4 MB en escritorio) llega después de la carga. CLS 0 en las tres. SEO 100 y Buenas prácticas 100 en todas.

## Qué sube la nota

- **La puerta entra al local.** Es la secuencia filmada de `design/color-fonts-redesign`, ligada al scroll: el rótulo parpadea al encenderse, las puertas se abren y la cámara llega hasta la barra. Ya dentro, la cámara se acerca a la pizarra, que se abre en la carta, y a la tele, que se abre en el ambiente. Al salir, la secuencia va al revés, las puertas se cierran y el rótulo se apaga si el local está cerrado según el horario real de Madrid.
- **Rótulo vectorizado** a partir de la foto real, con cada letra por separado y encendido de neón al cargar.
- **Imagen reescalada con IA** (EDSR ×2/×4) y servida en WebP con `srcset`.
- **Datos vivos.** Muestra "Abierto ahora / abrimos a las…". La reserva compone el WhatsApp con día y hora válidos según el horario. La carta QR saluda a la mesa con `/carta?mesa=12`.
- **Preparada para API REST**:
  - `src/api` contiene los contratos, un adaptador estático y otro HTTP con timeouts, reintentos e Idempotency-Key.
  - `docs/api/openapi.yaml` y `docs/ARQUITECTURA.md` describen los repos `jarana-api` y `jarana-panel`.
- JSON‑LD `BarOrPub` con horario, sitemap, robots, manifest e iconos.

## Lo que impide el 10 (honesto)

- **Imagen (8):** las fotos siguen siendo de móvil o Instagram, aunque estén tratadas y reescaladas. Con las imágenes de `docs/PROMPTS_IMAGENES.md`, sobre todo `interior-hd`, este criterio sube a 9,5 y el plano interior del portal gana nitidez.
- **Carta provisional:** platos y precios están heredados y sin verificar con el local. Se marcan como "orientativa".
