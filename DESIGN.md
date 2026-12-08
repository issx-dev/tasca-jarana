# DESIGN.md — Lonja (`/lonja`)

The door sequence (DoorPortal / DoorExit) is the product's core and sits outside this system. This file describes what comes after the door on `/lonja`.

## World: the façade's materials

Everything on the page comes from the Calle Faura 16 façade the visitor has just walked through:

| Material | Role | Token |
|---|---|---|
| Lacquered black sign | Plates: arrival, bodega, carta board, reservation, number 16 | `--lacquer #0b0b0d`, gradient to `#19181c` |
| Brass hairline + engraved inner line | Plate edge (1px border + outline at -9px) | `--hair`, `--hair-lo` |
| Lime wall under two street lamps | Light reading chapters (`.lime`): two lamp pools at the top corners | `--lime #e6dccd`, `--lime-hi`, `--lime-lo` |
| Wall in shadow | Night chapters (`.night`) | `--night #2a211b` |
| Brown granite zócalo (cropped from the façade photo, bookmatched) | `.zocalo` band ending every lime chapter, `.marble` ground for the carta and footer | `/img/marmol.webp`, `/img/marmol-tile.webp` |
| Brass | Prices, labels, primary action, italic accents on dark | `--brass #c19a62`, `--brass-hi #dcbb87` |
| Bronze | The same accent on lime (contrast ≥ 4.5:1) | `--bronze #74552b` |
| Sign white | Text on dark | `--sign #f6f1e8`, `--sign-2` |

Each ground sets `--text`, `--text-2` and `--accent`, so shared components (menu lines, labels, buttons) adapt without variants.

## Type

- **Bodoni Moda** (variable, optical size axis): headings, dish names, the arrival line, address, the number 16. Italic carries the second half of each heading in brass/bronze. Display max 5.5rem; tracking no tighter than -0.02em.
- **Familjen Grotesk** (variable): everything the visitor operates or reads at length: body, descriptions, prices (tabular lining numerals), labels, buttons, phone numbers.
- Labels: Familjen 600, 0.75rem, 0.16em tracking, uppercase, in `--accent`. Used for form fields and column heads only, never above a section heading.

## Components

- `.plate`: lacquer gradient, 1px brass border, engraved outline 9px inside, offset soft shadow.
- `.btn--brass` (primary) and `.btn--line` (secondary): rectangular, 3rem tall, no radius.
- Menu line: Bodoni name, dotted brass leader, brass tabular price, Familjen description, Bodoni italic note.
- Chips (day, time): rectangular, brass hairline; selected = brass fill with lacquer text.
- Photos: hung in a 6px lacquer mat with a brass hairline, slight desaturation, caption in Familjen.
- Status: text only (date, "Abierto ahora", hours detail), computed live in Europe/Madrid. No status dot.

## Page order

Door → arrival plate → la casa (lime) → zócalo → bodega shot with plate → line on night → carta (lacquer board on granite) → photos + reservation (lime) → zócalo → number 16, hours, contact (night) → door closes → footer on granite.

## Motion

The door is the authored moment. After it: the top bar slides in, hover underlines grow from the left, and presses scale buttons to 0.97. Nothing fades in by section.

## Image provenance

- `marmol.webp` / `marmol-tile.webp`: cropped from `facade-3200.webp` (left zócalo), lighting flattened, mirrored horizontally (and vertically for the tile). Real photograph, no generation.
- The other photos are the venue's own (team, cook, dishes, interior).
