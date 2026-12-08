# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Gente de Berja y alrededores: clientela que repite. Entra desde el móvil para ver si está abierto, qué hay hoy y reservar rápido.
- Visitantes de Almería y la Alpujarra: buscan dónde comer bien y deciden por el ambiente, las fotos y la carta.
- Grupos y celebraciones (cumpleaños, cenas de empresa, familias): necesitan contacto directo con la casa.
- Noche y copas: gente que va a tomar algo después de cenar y valora el ambiente.

## Product Purpose

Web de Tasca Jarana, en Berja (Almería). Primero sirve para que el visitante quiera venir y reserve mesa, y para que tenga a mano el horario, la dirección y la carta. Más adelante (después de la beta, si el local lo aprueba) añadirá reservas con API propia, carta por QR por mesa y comandas, con un panel aparte.

## Positioning

Una tasca de calidad a precio medio, de unos 20–35 € por persona. La web debe estar a la altura de un restaurante de alta gama, pero el texto no puede prometer servicio de mantel ni precios de alta cocina. Lo que la distingue a la vez, y que otro bar de la zona no podría copiar sin mentir:

- pescado y marisco de la lonja almeriense, comprado a diario;
- el local: fachada con rótulo luminoso art déco, barra, noche;
- el equipo que lo lleva, con caras conocidas;
- la barra y las copas: caña bien tirada, vermut de barril, vinos de la Contraviesa.

## Operating Context

La reserva se cierra por WhatsApp con un mensaje ya escrito; el teléfono es para grupos. El estado de abierto o cerrado se calcula con el horario real en hora de Madrid. La carta cambia según lo que trae la lonja.

## Capabilities and Constraints

- Astro estático en Cloudflare Pages, con GSAP y Lenis.
- La animación de la puerta es el núcleo de la web y no se sustituye. Es una secuencia filmada (`public/door/`) que el scroll recorre desde la calle hasta la barra, y al final se cierra al salir.
- Capa de API REST preparada en `src/api` y documentada en `docs/api/openapi.yaml`, con adaptador estático activo.
- Carta y precios provisionales, heredados y sin validar con el local.

## Brand Commitments

- Nombre: Tasca Jarana. Lema en uso: «Hoy toca Jarana».
- Rótulo real: letras art déco blancas sobre placa negra, con dos rombos de rayos.
- Dirección: Calle Faura 16, 04760 Berja. Teléfono +34 697 494 222. Instagram @tascajarana.
- Horario: mar–sáb 13:00–16:30 y 20:30–00:30; dom 13:00–17:30; lunes cerrado.

## Evidence on Hand

- Vídeo de la puerta: 209 fotogramas, de la fachada a la barra.
- Fotos reales en `public/img`: interior, equipo, cocinero, grifo, feria, fachada de día, mesa y tres platos. Son de móvil o de Instagram.
- No hay reseñas, premios ni prensa. No se inventan.

## Product Principles

1. La puerta es la entrada: todo lo demás ocurre dentro del local.
2. Útil en diez segundos desde el móvil: abierto o cerrado, qué hay hoy, reservar.
3. Producto y personas reales; nada de stock ni de frases de restaurante genérico.
4. Cercano en el tono, exigente en el oficio.

## Accessibility & Inclusion

WCAG AA, `prefers-reduced-motion` con una versión estática completa, y táctiles de 44 px como mínimo.
