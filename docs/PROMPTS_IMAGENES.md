# Imágenes a generar (Higgsfield u otro)

Las fotos actuales son capturas de Instagram de 320–700 px. Las he reescalado con IA (EDSR ×2/×4) y funcionan con tratamientos (marcos, duotono, tamaños contenidos), pero **para venderla al cliente** conviene sustituirlas. Cada imagen tiene nombre de archivo, dónde va y su prompt. Basta con dejarlas en `public/img/` con ese nombre (WebP o JPG; si es JPG, cambia la extensión en `src/data/site.ts` o en el componente).

> Regla para todas: **no inventar el local**. Usa como referencia `public/img/interior-1920.webp` (la barra real) y `public/img/facade-3200.webp` (la fachada real) en modo *image reference / structure*. Colores y materiales reales: barra negra acanalada con tira LED ámbar bajo la encimera, paredes estucadas color hueso, suelo de baldosa gris claro, taburetes metálicos negros con asiento de madera, estantería negra con botellas, pizarra negra en la pared derecha, pantalla con el logo JARANA.

| # | Archivo | Dónde se usa | Prioridad |
|---|---------|--------------|-----------|
| 1 | `interior-hd.webp` 2400×2800 | Plano lejano del portal e InteriorShots (sustituye a `interior-1920.webp`) | **Alta** — es la imagen que más se amplía |
| 2 | `pizarra-hd.webp` 1600×2300 | Zoom a la pizarra → carta | Alta |
| 3 | `barra-noche.webp` 2400×1600 | Fondo de "La casa"/llegada | Media |
| 4 | `dish-chanquetes.webp` 1600×2000 | Platos | Alta |
| 5 | `dish-pulpo.webp` 1600×2000 | Platos | Alta |
| 6 | `dish-tosta.webp` 1600×2000 | Platos | Alta |
| 7 | `cana.webp` 1600×2000 | Ambiente / barra | Media |
| 8 | `vermut.webp` 1600×2000 | Copas | Media |
| 9 | `mesa-cenital.webp` 2400×1600 | Ambiente | Media |
| 10 | `lonja-manana.webp` 2400×1600 | Diseño "Lonja" | Baja |

---

### 1. interior-hd — la barra vista desde la puerta (CRÍTICA)
Referencia: `public/img/interior-1920.webp` (mismo encuadre exacto, mismo punto de vista, mismas proporciones 6:7).
```
Photorealistic interior photograph of a small Spanish tapas bar seen straight on from the open front door at night, eye level, symmetrical one-point perspective. Exactly the same layout as the reference: black vertically ribbed bar counter in the center with a warm amber LED strip under the wooden countertop, beer taps and an espresso machine on the counter, black wall shelf with liquor bottles to the right of the counter, a wall-mounted TV above the back bar showing a white Art Deco "JARANA" logo with diamond sunburst ornaments, a small black chalkboard menu on the right wall, bone-white textured stucco walls, light grey floor tiles, black metal bar stools with round wooden seats, recessed ceiling downlights. Warm tungsten light, deep shadows, empty room, 35mm lens, f/4, high dynamic range, crisp detail, editorial hospitality photography, no people, no text other than the logo.
```
Negativo: `people, extra furniture, windows, plants, neon colours, fisheye, cartoon, blurry`

### 2. pizarra-hd — la pizarra de la pared
```
Close-up photograph of a small black chalkboard hanging on a bone-white stucco wall in a Spanish tapas bar, handwritten white chalk menu in Spanish (headings "DE LA LONJA", "DE LA BARRA", dish names with prices), slightly smudged chalk texture, a warm amber light raking from the left, shallow depth of field on the wall edges, photorealistic, 50mm.
```

### 3. barra-noche — la barra con vida
```
Photorealistic night photo inside the same small Spanish tapas bar (reference image), black ribbed bar counter with amber under-light, three friends leaning on the bar with cañas of beer, a bartender pouring a beer from the tap, motion blur on hands, warm tungsten light, candid documentary style, faces not in sharp focus, 35mm, grain.
```

### 4. dish-chanquetes
```
Overhead three-quarter food photograph of fried chanquetes (tiny Mediterranean whitebait) piled on a white ceramic plate with a navy geometric rim, half a lemon, coarse salt, on a dark walnut bar table; a glass of golden lager beer with two fingers of foam behind, out of focus; moody warm side light from a tapas bar at night, dark background, photorealistic, 85mm, f/2.8.
```

### 5. dish-pulpo
```
Grilled octopus tentacle with charred edges and smoked paprika over a smooth potato parmentier, drizzled with olive oil and flaky salt, served on a rectangular white plate on a dark wooden table, a wall of wine corks softly out of focus behind, warm low light, dark moody food photography, photorealistic, 85mm.
```

### 6. dish-tosta
```
Two thick slices of rustic village bread toasted over vine shoots, topped with pork loin confit in lard ("lomo en manteca"), glossy, served with thin homemade chips on a slate board over kraft paper, a glass of red vermouth with orange peel beside, dark wooden bar, warm tavern light, photorealistic, editorial food photography.
```

### 7. cana
```
Macro photograph of a perfectly poured Spanish caña of lager in a thin stemmed glass with two fingers of dense white foam, condensation droplets, on a black bar counter with a warm amber light strip glowing underneath, dark background, photorealistic.
```

### 8. vermut
```
Red vermouth on ice in a short tumbler with an orange slice and a big green gordal olive on a pick, on a black bar counter, bottles blurred behind, warm amber bar light, photorealistic, moody.
```

### 9. mesa-cenital
```
Top-down photograph of a crowded wooden table in a Spanish tapas bar at night: plates of fried fish, croquetas, grilled octopus, bread, several cañas and a bottle of local red wine, hands reaching in, napkins, warm light, documentary style, photorealistic.
```

### 10. lonja-manana (para el diseño "Lonja")
```
Early morning at a small Mediterranean fish market in Almería, Spain: wooden crates of fresh fish on crushed ice, a fishmonger's hands, soft blue dawn light mixing with warm bulbs, shallow depth of field, editorial documentary photography, photorealistic.
```

---

## Vídeo opcional (si Higgsfield lo permite)
**`interior-loop.mp4`** (6 s, bucle, 1080×1260): mismo encuadre que #1, la tira LED ámbar respira muy suavemente y alguien cruza fuera de foco al fondo. Se usaría como plano lejano del portal en escritorio en lugar de la foto fija.
