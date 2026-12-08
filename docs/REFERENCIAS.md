# Tasca Jarana: design research brief

Caveat: WebFetch was blocked (awwwards.com and tympanus.net do not resolve in this session). Only WebSearch snippets were available. "Verified" means it appeared in search results. "Knowledge" means from my own knowledge and not re-checked. Open the sites in a browser before copying any detail.

## 1. Reference sites

| # | Site | URL | What makes it feel premium | Status |
|---|---|---|---|---|
| 1 | Völlerei Restaurant & Bar (Awwwards SOTD, Dec 2017) | https://www.awwwards.com/sites/vollerei-restaurant-bar | All-black canvas (#000), almost no UI chrome, food and room photography does the work. Matches your black storefront. | Verified |
| 2 | Luckyfolks (Paris, games and bar) | https://awwwards.com/sites/luckyfolks | Black background, bold mood-setting copy, a venue with a strong "room" personality. | Verified |
| 3 | La Revoltosa (Spanish-soul bar, Awwwards) | https://www.awwwards.com/sites/la-revoltosa | Spanish bar with warm, casual voice; the closest cultural cousin. Study the copy tone and menu handling. | Verified (listing only) |
| 4 | Siamais (Birmingham cocktail bar and restaurant) | https://www.awwwards.com/sites/siamais | Cocktail-bar mood, Awwwards-nominated. | Verified (listing only) |
| 5 | Amici (Beaucoup Studio) | https://beaucoup.studio/en/projects/amici/ | Restaurant chain, Awwwards SOTD and Developer Award. Look at how brand illustration and motion carry a casual venue. | Verified |
| 6 | The Bank Brasserie & Bar | https://awwwards.com/sites/the-bank-brasserie-bar | Brasserie in a historic space. Study how it sells architecture and atmosphere. | Verified (listing only) |
| 7 | Tigermilk | https://awwwards.com/sites/tigermilk | Fast, punchy, brand-led food site. | Verified (listing only) |
| 8 | Brandsummit (Valencia) | https://www.awwwards.com/brandsummit/ | Spanish food-design studio with several Awwwards SOTD/SOTM wins (for example Ricard Camarena Restaurant). A direct Spanish benchmark. | Verified |
| 9 | Boqueria (Red Dot brand design) | https://www.red-dot.org/project/boqueria-15351-15348 | Tapas identity with a tone of voice built on Spanish food idioms. Steal the copywriting idea. | Verified |
| 10 | Calle Ocho (Frame) | https://frameweb.com/project/calle-ocho | Hand-painted murals unify interior and exterior into one identity. Same idea as your storefront sign carrying into the room. | Verified |
| 11 | Death & Co | https://www.deathandcompany.com | One literary identity with a palette per location. | Verified in roundups |
| 12 | Fiola DC | https://www.fioladc.com | Refined type, generous spacing, polished food photos. | Verified in roundups |
| 13 | Apple AirPods Pro / Mac Pro product pages | https://www.apple.com/airpods-pro/ | The reference for scroll-scrubbed camera pushes: pinned section, frame sequence or video scrubbed by scroll, text beats between. | Knowledge |
| 14 | Unseen Studio | https://unseen.co | Scroll-driven 3D camera path. Discussed on the three.js forum: https://discourse.threejs.org/t/how-is-the-scrolling-animation-implemented-on-the-unseen-studio-website/87789 | Knowledge, forum thread verified |
| 15 | Awwwards "Bars and Restaurants" collection | https://www.awwwards.com/kota/collections/bars-restaurants/ | Curated list to mine further. | Verified |

Common patterns across these: a dark or single-colour field, one display face plus one quiet text face, photography first, UI chrome minimal, and the reserve action always reachable.

## 2. "Door opens, camera walks in" techniques

Sources I could confirm exist (via search):
- Codrops, How to Build Cinematic 3D Scroll Experiences with GSAP (Nov 2025): https://tympanus.net/codrops/2025/11/19/how-to-build-cinematic-3d-scroll-experiences-with-gsap/ (ScrollTrigger and ScrollSmoother drive camera moves, lighting and shader effects; companion repo https://github.com/JosephASG/codrops-cinematic-scroll-animations).
- Codrops, Building a Scroll-Driven 3D Gallery Using a Blender Camera Path with Three.js and GSAP: https://tympanus.net/codrops/?p=117076 (camera travels along a path, advanced a bit per scroll).
- Codrops, Animate a Camera Fly-through on Scroll Using Theatre.js and React Three Fiber: https://tympanus.net/codrops/?p=70449
- Codrops, Scroll-Based Layout Animations (ScrollTrigger plus Flip): https://tympanus.net/codrops/2023/07/20/scroll-based-layout-animations
- Codrops, Consecutive Scroll Animations with One Element: https://tympanus.net/codrops/2024/11/20/consecutive-scroll-animations-with-one-element

I found no Codrops tutorial specific to a door. The recipe below is my own synthesis of the standard techniques.

Recommended recipe (cheap and robust, no WebGL required):
1. **Pin and scrub.** One pinned section, a single GSAP timeline with `scrub: 0.6` and a long scroll distance (about 400 to 600vh). Never animate on scroll events yourself.
2. **Stage 1, doors open.** Keep your existing CSS 3D: `perspective: 1200px` on the stage, each leaf `transform-origin` on its outer hinge edge, `rotateY(+-95deg)`. Animate with transforms only.
3. **Stage 2, the push.** Scale the whole facade wrapper from the door centre (`transform-origin` at the door opening, for example 50% 62%) from 1 to about 6. Scaling from the opening gives the "pulled through" feel. The sign and walls fly outward past the viewport edges for free.
4. **Reveal the interior behind the opening** with a layered scene: a back plate (bar and shelves photo), a mid plate (stools and bar edge as a transparent PNG or WebP cutout), and a front plate. Move the layers at different scales (back 1.0 to 1.15, mid 1.0 to 1.5, front 1.0 to 2.2) for parallax depth during the push.
5. **Clip-path mask as the doorway.** Put the interior inside a `clip-path: inset()` or `path()` shaped like the door gap, then animate the clip to `inset(0)` as the doors open. This keeps the interior hidden until the leaves part and avoids drawing it behind the facade.
6. **Light bloom.** An absolutely positioned radial-gradient warm layer (amber, `mix-blend-mode: screen`) whose opacity ramps up as the doors open, plus a brief overexposure at the threshold, then settles. This sells the "warm interior" contrast against the black exterior.
7. **Blur as depth of field.** Animate `filter: blur()` from about 12px to 0 on the interior as it arrives, and the reverse on the facade as it passes. Only blur one or two layers; blur on large layers is expensive on phones.
8. **Beats.** After arrival, hand off to normal scroll sections (menu, bar, hours) that continue the dolly with slow `translateZ` or scale drifts between pinned sections.
9. **Optional upgrade.** If you want a true 3D walk, a Three.js scene or a Blender-authored camera path per the Codrops gallery tutorial above. Treat that as phase 2: it costs weight and mobile risk.

Practical guardrails: transforms and opacity only, `will-change` on the pinned layers only, poster-based layers sized for mobile (under about 200KB each), `prefers-reduced-motion` fallback that shows a static open-door image, and a visible "Skip intro" or "Reserve" control during the animation.

## 3. Art Deco typography (all on Google Fonts, from my knowledge; confirm in the Google Fonts catalogue before shipping)

Candidates: Poiret One, Limelight, Federo, Josefin Sans, Marcellus, Bodoni Moda, Italiana, Big Shoulders Display, Jost, Cormorant Garamond, Playfair Display (confirmed used by a Framer fine-dining template in search results).

Recommended pairings:
1. **Poiret One (display) + Jost (body).** Poiret One is the quintessential 1920s geometric thin face (circles, low-contrast stroke) and Jost is a Futura-style geometric sans, so both come from the same era. Use Poiret only at 40px and above, since its hairlines break down small. Safest "sign" match.
2. **Limelight (display) + Josefin Sans (body).** Limelight is heavy, high-contrast Deco with real marquee character, so it suits the lit sign and short headings (hours, the name). Josefin Sans has the vintage geometric proportions and an elegant small-caps feel. Use Limelight sparingly: one or two words per section.
3. **Bodoni Moda (display) + Marcellus or Jost (body).** The refined, premium route: high-contrast didone with Deco-era elegance, set in all caps with wide tracking for headings. Best for menu section titles and dish names where readability matters. Italiana is a lighter alternative to Marcellus for subheads.

Notes: Federo and Big Shoulders Display are more condensed or industrial; use Big Shoulders only for tiny labels (prices, tags). Self-host through Fontsource (`@fontsource/poiret-one`, `@fontsource/jost`, `@fontsource-variable/josefin-sans`, `@fontsource/limelight`, `@fontsource-variable/bodoni-moda`) with `font-display: swap` and subset to latin plus latin-ext (Spanish accents and the enye).

Palette: near-black (#0B0B0B), warm brass or gold (#C9A258 was a gold seen on a black luxury concept in search results), cream (#F3E9D2), and a single warm amber accent. Ornaments: the sunburst and diamond from the sign as SVG dividers, one motif per section.

## 4. What converts for a small restaurant

- **Sticky "Reserve" CTA** on mobile (bottom bar) and desktop (header). In a bar like this, make the primary action a tap-to-call or WhatsApp, not a form.
- **WhatsApp**: `https://wa.me/34XXXXXXXXX?text=Hola,%20quiero%20reservar...` with a prefilled message. Very high conversion in Spain.
- **"Open now" indicator** computed in the browser from structured hours in `Europe/Madrid` time (not the visitor's zone). Show "Abierto hasta las 00:00" or "Abre hoy a las 19:00".
- **Google Maps**: a tap-to-navigate link (`geo:` or the Maps URL), plus a lightweight static map or embed loaded on click, not on page load.
- **Instagram**: link and a small static grid. Avoid heavy embeds.
- **Menu readability on mobile**: real HTML text, never a PDF or image. One column, 16px+ text, prices right-aligned with a leader dots line, allergens as small icons, sticky category chips. Offer a downloadable PDF as a secondary link only.
- **Schema.org JSON-LD** `Restaurant` (or `BarOrPub`): `name`, `address`, `geo`, `telephone`, `openingHoursSpecification`, `servesCuisine` (Tapas, Spanish), `priceRange`, `hasMenu`, `acceptsReservations`, `image`, `sameAs` (Instagram). Keep it in sync with the visible hours.
- **Google Business Profile** consistency (name, address, phone), a Spanish-first page with `lang="es"` and `hreflang` for an English version, and fast LCP (the hero must not block on 3D assets: show a poster instantly).
- **Cookie and privacy basics** (LOPD/GDPR), with no third-party scripts before consent.

## 5. Jury scoring rubric (each 0 to 10; total /100)

1. **Concept and identity**: a single clear idea that is unmistakably this venue (the sign, doors and Deco motifs, not a template).
2. **Visual design and typography**: hierarchy, type pairing, palette discipline, ornament used with restraint.
3. **Motion and interaction craft**: the scroll story is purposeful, smooth, and tied to the concept (doors to interior), with easing and timing that feel physical.
4. **Imagery and content**: photography and copy quality, authentic food and room, and a distinct tone of voice.
5. **Usability and navigation**: clarity, a findable menu, hours and map in two taps, and no trapped scroll.
6. **Conversion**: visible, low-friction reserve, WhatsApp and call paths, and an accurate "open now".
7. **Mobile experience**: thumb reach, readable menu, and an animation that works on a mid-range phone.
8. **Performance**: LCP under 2.5s, no layout shift, a sensible weight budget, and lazy-loaded heavy assets.
9. **Accessibility and robustness**: contrast, focus states, `prefers-reduced-motion`, semantic HTML, keyboard access, and a no-JS fallback.
10. **Technical quality and findability**: clean code, JSON-LD, meta and social cards, local SEO, and correct `lang` handling.

Scoring guide: 0 to 3 broken or generic, 4 to 6 competent, 7 to 8 strong, 9 to 10 award-level. A site needs 8 or more on criteria 1 to 3 to be a realistic Awwwards contender.
